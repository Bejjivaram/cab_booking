const express = require('express');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Driver registration
router.post('/register', [
  body('licenseNumber').notEmpty().withMessage('License number is required'),
  body('licenseExpiry').isISO8601().withMessage('Valid license expiry date is required'),
  body('vehicle.make').notEmpty().withMessage('Vehicle make is required'),
  body('vehicle.model').notEmpty().withMessage('Vehicle model is required'),
  body('vehicle.year').isInt({ min: 2000 }).withMessage('Valid vehicle year is required'),
  body('vehicle.color').notEmpty().withMessage('Vehicle color is required'),
  body('vehicle.plateNumber').notEmpty().withMessage('Plate number is required'),
  body('vehicle.type').isIn(['economy', 'premium', 'luxury', 'shared']).withMessage('Valid vehicle type is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if driver already exists
    const existingDriver = await Driver.findOne({ user: req.user.userId });
    if (existingDriver) {
      return res.status(400).json({ message: 'Driver profile already exists' });
    }

    const driver = new Driver({
      user: req.user.userId,
      ...req.body
    });

    await driver.save();

    res.status(201).json({
      message: 'Driver registration submitted for approval',
      driver
    });
  } catch (error) {
    console.error('Driver registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get driver profile
router.get('/profile', async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user.userId })
      .populate('user', 'firstName lastName email phone');

    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    res.json({ driver });
  } catch (error) {
    console.error('Get driver profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update driver status
router.patch('/status', [
  body('status').isIn(['offline', 'online', 'busy', 'break']).withMessage('Valid status is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const driver = await Driver.findOne({ user: req.user.userId });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    if (!driver.isApproved) {
      return res.status(403).json({ message: 'Driver not approved yet' });
    }

    driver.status = req.body.status;
    await driver.save();

    res.json({ message: 'Status updated successfully', status: driver.status });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update driver location
router.patch('/location', [
  body('coordinates.lat').isNumeric().withMessage('Valid latitude is required'),
  body('coordinates.lng').isNumeric().withMessage('Valid longitude is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const driver = await Driver.findOne({ user: req.user.userId });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    driver.location.coordinates = req.body.coordinates;
    driver.location.address = req.body.address || driver.location.address;
    driver.location.lastUpdated = new Date();
    await driver.save();

    res.json({ message: 'Location updated successfully' });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept ride request
router.post('/rides/:rideId/accept', async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user.userId });
    if (!driver || !driver.isApproved || driver.status !== 'online') {
      return res.status(403).json({ message: 'Driver not available' });
    }

    const ride = await Ride.findById(req.params.rideId);
    if (!ride || ride.status !== 'requested') {
      return res.status(400).json({ message: 'Ride not available' });
    }

    // Check if ride is already assigned
    if (ride.driver) {
      return res.status(400).json({ message: 'Ride already assigned' });
    }

    ride.driver = driver._id;
    ride.status = 'accepted';
    ride.timeline.push({
      status: 'accepted',
      timestamp: new Date()
    });

    await ride.save();

    // Update driver status
    driver.status = 'busy';
    await driver.save();

    // Notify user
    req.io.to(`user_${ride.user}`).emit('ride-accepted', {
      rideId: ride._id,
      driver: {
        name: driver.user.firstName + ' ' + driver.user.lastName,
        phone: driver.user.phone,
        vehicle: driver.vehicle,
        rating: driver.rating,
        location: driver.location
      }
    });

    res.json({ message: 'Ride accepted successfully', ride });
  } catch (error) {
    console.error('Accept ride error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update ride status
router.patch('/rides/:rideId/status', [
  body('status').isIn(['driver_assigned', 'driver_arrived', 'in_progress', 'completed']).withMessage('Valid status is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const driver = await Driver.findOne({ user: req.user.userId });
    const ride = await Ride.findById(req.params.rideId);

    if (!ride || ride.driver.toString() !== driver._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    ride.status = req.body.status;
    ride.timeline.push({
      status: req.body.status,
      timestamp: new Date(),
      location: req.body.location
    });

    // If ride is completed, update driver status and earnings
    if (req.body.status === 'completed') {
      driver.status = 'online';
      driver.stats.completedRides += 1;
      driver.stats.totalRides += 1;
      
      if (ride.actualFare) {
        const driverEarning = ride.actualFare * 0.8; // 80% to driver
        driver.earnings.today += driverEarning;
        driver.earnings.thisWeek += driverEarning;
        driver.earnings.thisMonth += driverEarning;
        driver.earnings.total += driverEarning;
      }
      
      await driver.save();
    }

    await ride.save();

    // Notify user
    req.io.to(`user_${ride.user}`).emit('ride-status-update', {
      rideId: ride._id,
      status: ride.status,
      location: req.body.location
    });

    res.json({ message: 'Ride status updated successfully', ride });
  } catch (error) {
    console.error('Update ride status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get driver's rides
router.get('/rides', async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const driver = await Driver.findOne({ user: req.user.userId });
    
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    const query = { driver: driver._id };
    if (status) {
      query.status = status;
    }

    const rides = await Ride.find(query)
      .populate('user', 'firstName lastName phone')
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
    console.error('Get driver rides error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get driver earnings
router.get('/earnings', async (req, res) => {
  try {
    const driver = await Driver.findOne({ user: req.user.userId });
    if (!driver) {
      return res.status(404).json({ message: 'Driver profile not found' });
    }

    res.json({ earnings: driver.earnings, stats: driver.stats });
  } catch (error) {
    console.error('Get earnings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
