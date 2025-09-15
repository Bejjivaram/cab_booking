const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  licenseNumber: {
    type: String,
    required: true,
    unique: true
  },
  licenseExpiry: {
    type: Date,
    required: true
  },
  vehicle: {
    make: {
      type: String,
      required: true
    },
    model: {
      type: String,
      required: true
    },
    year: {
      type: Number,
      required: true
    },
    color: {
      type: String,
      required: true
    },
    plateNumber: {
      type: String,
      required: true,
      unique: true
    },
    type: {
      type: String,
      enum: ['economy', 'premium', 'luxury', 'shared'],
      default: 'economy'
    },
    capacity: {
      type: Number,
      default: 4
    }
  },
  documents: {
    license: {
      url: String,
      verified: { type: Boolean, default: false }
    },
    registration: {
      url: String,
      verified: { type: Boolean, default: false }
    },
    insurance: {
      url: String,
      verified: { type: Boolean, default: false }
    },
    photo: {
      url: String,
      verified: { type: Boolean, default: false }
    }
  },
  status: {
    type: String,
    enum: ['offline', 'online', 'busy', 'break'],
    default: 'offline'
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    },
    address: String,
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  rating: {
    average: {
      type: Number,
      default: 5.0,
      min: 1,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  earnings: {
    today: { type: Number, default: 0 },
    thisWeek: { type: Number, default: 0 },
    thisMonth: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  stats: {
    totalRides: { type: Number, default: 0 },
    completedRides: { type: Number, default: 0 },
    cancelledRides: { type: Number, default: 0 },
    totalDistance: { type: Number, default: 0 }, // in kilometers
    totalHours: { type: Number, default: 0 }
  },
  availability: {
    schedule: [{
      day: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      },
      startTime: String, // HH:MM format
      endTime: String,   // HH:MM format
      available: { type: Boolean, default: true }
    }],
    breaks: [{
      startTime: Date,
      endTime: Date,
      reason: String
    }]
  },
  bankDetails: {
    accountNumber: String,
    routingNumber: String,
    accountHolderName: String,
    bankName: String
  },
  isApproved: {
    type: Boolean,
    default: false
  },
  approvedAt: Date,
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index for geospatial queries
driverSchema.index({ location: "2dsphere" });

// Index for efficient queries
driverSchema.index({ status: 1 });
driverSchema.index({ isApproved: 1 });
driverSchema.index({ "rating.average": -1 });

module.exports = mongoose.model('Driver', driverSchema);
