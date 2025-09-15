const express = require('express');
const Ride = require('../models/Ride');
const Driver = require('../models/Driver');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Create a new ride request
router.post('/request', [
  body('pickupLocation.address').notEmpty().withMessage('Pickup address is required'),
  body('pickupLocation.coordinates.lat').isNumeric().withMessage('Valid pickup latitude is required'),
  body('pickupLocation.coordinates.lng').isNumeric().withMessage('Valid pickup longitude is required'),
  body('dropoffLocation.address').notEmpty().withMessage('Dropoff address is required'),
  body('dropoffLocation.coordinates.lat').isNumeric().withMessage('Valid dropoff latitude is required'),
  body('dropoffLocation.coordinates.lng').isNumeric().withMessage('Valid dropoff longitude is required'),
  body('rideType').isIn(['economy', 'premium', 'luxury', 'shared']).withMessage('Valid ride type is required'),
  body('paymentMethod').isIn(['card', 'cash', 'wallet']).withMessage('Valid payment method is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      pickupLocation,
      dropoffLocation,
      rideType,
      paymentMethod,
      scheduledTime,
      specialRequests
    } = req.body;

    // Calculate estimated fare, distance, and duration (simplified)
    const estimatedDistance = calculateDistance(
      pickupLocation.coordinates,
      dropoffLocation.coordinates
    );
    const estimatedDuration = Math.ceil(estimatedDistance * 2); // 2 minutes per km
    const estimatedFare = calculateFare(estimatedDistance, rideType);

    const ride = new Ride({
      user: req.user.userId,
      pickupLocation,
      dropoffLocation,
      rideType,
      paymentMethod,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : null,
      estimatedDistance,
      estimatedDuration,
      estimatedFare,
      specialRequests,
      timeline: [{
        status: 'requested',
        timestamp: new Date()
      }]
    });

    await ride.save();

    // Find nearby available drivers
    const nearbyDrivers = await findNearbyDrivers(
      pickupLocation.coordinates,
      rideType
    );

    // Emit ride request to nearby drivers
    nearbyDrivers.forEach(driver => {
      req.io.to(`driver_${driver._id}`).emit('ride-request', {
        rideId: ride._id,
        pickup: pickupLocation,
        dropoff: dropoffLocation,
        estimatedFare,
        rideType
      });
    });

    res.status(201).json({
      message: 'Ride requested successfully',
      ride
    });
  } catch (error) {
    console.error('Ride request error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's rides
router.get('/my-rides', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = { user: req.user.userId };
    
    if (status) {
      query.status = status;
    }

    const rides = await Ride.find(query)
      .populate('driver', 'user vehicle rating')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Ride.countDocuments(query);

    res.json({
      rides,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get rides error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get ride details
router.get('/:rideId', async (req, res) => {
  try {
    const ride = await Ride.findById(req.params.rideId)
      .populate('user', 'firstName lastName phone')
      .populate('driver', 'user vehicle rating location');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check if user is authorized to view this ride
    if (ride.user._id.toString() !== req.user.userId && 
        (!ride.driver || ride.driver.user.toString() !== req.user.userId) &&
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ ride });
  } catch (error) {
    console.error('Get ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Cancel ride
router.patch('/:rideId/cancel', [
  body('reason').notEmpty().withMessage('Cancellation reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const ride = await Ride.findById(req.params.rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check authorization
    if (ride.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if ride can be cancelled
    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({ message: 'Cannot cancel this ride' });
    }

    ride.status = 'cancelled';
    ride.cancellationReason = req.body.reason;
    ride.timeline.push({
      status: 'cancelled',
      timestamp: new Date()
    });

    await ride.save();

    // Notify driver if assigned
    if (ride.driver) {
      req.io.to(`driver_${ride.driver}`).emit('ride-cancelled', {
        rideId: ride._id,
        reason: req.body.reason
      });
    }

    res.json({ message: 'Ride cancelled successfully', ride });
  } catch (error) {
    console.error('Cancel ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Rate ride
router.patch('/:rideId/rate', [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('review').optional().isLength({ max: 500 }).withMessage('Review must be less than 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const ride = await Ride.findById(req.params.rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    // Check authorization and ride status
    if (ride.user.toString() !== req.user.userId || ride.status !== 'completed') {
      return res.status(403).json({ message: 'Cannot rate this ride' });
    }

    ride.rating.userRating = req.body.rating;
    ride.rating.userReview = req.body.review || '';
    await ride.save();

    // Update driver's rating
    if (ride.driver) {
      await updateDriverRating(ride.driver, req.body.rating);
    }

    res.json({ message: 'Ride rated successfully', ride });
  } catch (error) {
    console.error('Rate ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper functions
function calculateDistance(coord1, coord2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
  const dLon = (coord2.lng - coord1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function calculateFare(distance, rideType) {
  const baseFares = {
    economy: 2.5,
    premium: 3.5,
    luxury: 5.0,
    shared: 1.8
  };
  
  const perKmRates = {
    economy: 1.2,
    premium: 1.8,
    luxury: 2.5,
    shared: 0.9
  };

  return baseFares[rideType] + (distance * perKmRates[rideType]);
}

async function findNearbyDrivers(coordinates, rideType, radius = 5000) {
  return await Driver.find({
    status: 'online',
    isApproved: true,
    'vehicle.type': rideType,
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [coordinates.lng, coordinates.lat]
        },
        $maxDistance: radius
      }
    }
  }).limit(10);
}

async function updateDriverRating(driverId, newRating) {
  const driver = await Driver.findById(driverId);
  if (driver) {
    const totalRating = (driver.rating.average * driver.rating.count) + newRating;
    driver.rating.count += 1;
    driver.rating.average = totalRating / driver.rating.count;
    await driver.save();
  }
}

module.exports = router;
