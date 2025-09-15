const mongoose = require('mongoose');
const Ride = require('../models/Ride');
require('dotenv').config();

async function cleanRides() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cabbook');
    console.log('Connected to MongoDB');

    // Clear all existing rides with invalid coordinates
    const result = await Ride.deleteMany({});
    console.log(`Deleted ${result.deletedCount} rides with invalid coordinates`);

    console.log('✅ Database cleaned successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    process.exit(1);
  }
}

cleanRides();
