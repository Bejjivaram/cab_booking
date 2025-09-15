const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null
  },
  pickupLocation: {
    address: {
      type: String,
      required: true
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    }
  },
  dropoffLocation: {
    address: {
      type: String,
      required: true
    },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    }
  },
  rideType: {
    type: String,
    enum: ['economy', 'premium', 'luxury', 'shared'],
    default: 'economy'
  },
  status: {
    type: String,
    enum: ['requested', 'accepted', 'driver_assigned', 'driver_arrived', 'in_progress', 'completed', 'cancelled'],
    default: 'requested'
  },
  scheduledTime: {
    type: Date,
    default: null
  },
  estimatedDuration: {
    type: Number, // in minutes
    required: true
  },
  estimatedDistance: {
    type: Number, // in kilometers
    required: true
  },
  estimatedFare: {
    type: Number,
    required: true
  },
  actualFare: {
    type: Number,
    default: null
  },
  paymentMethod: {
    type: String,
    enum: ['card', 'cash', 'wallet'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  rating: {
    userRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    driverRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    userReview: {
      type: String,
      default: ''
    },
    driverReview: {
      type: String,
      default: ''
    }
  },
  timeline: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    location: {
      lat: Number,
      lng: Number
    }
  }],
  route: [{
    lat: Number,
    lng: Number,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  cancellationReason: {
    type: String,
    default: null
  },
  specialRequests: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Regular indexes for coordinate queries (not geospatial since we use lat/lng format)
rideSchema.index({ "pickupLocation.coordinates.lat": 1, "pickupLocation.coordinates.lng": 1 });
rideSchema.index({ "dropoffLocation.coordinates.lat": 1, "dropoffLocation.coordinates.lng": 1 });

// Index for efficient queries
rideSchema.index({ user: 1, createdAt: -1 });
rideSchema.index({ driver: 1, createdAt: -1 });
rideSchema.index({ status: 1 });

module.exports = mongoose.model('Ride', rideSchema);
