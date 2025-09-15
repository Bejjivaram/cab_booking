const mongoose = require('mongoose');
const Driver = require('../models/Driver');
const User = require('../models/User');
require('dotenv').config();

const sampleDrivers = [
  {
    email: 'driver1@example.com',
    password: 'password123',
    firstName: 'John',
    lastName: 'Driver',
    phone: '+1234567890',
    role: 'driver',
    licenseNumber: 'DL123456789',
    licenseExpiry: new Date('2025-12-31'),
    vehicle: {
      make: 'Toyota',
      model: 'Camry',
      year: 2020,
      color: 'White',
      plateNumber: 'ABC123',
      type: 'economy',
      capacity: 4
    },
    location: {
      type: 'Point',
      coordinates: [77.2090, 28.6139], // Delhi coordinates [lng, lat]
      address: 'Connaught Place, New Delhi'
    },
    status: 'online',
    isApproved: true
  },
  {
    email: 'driver2@example.com',
    password: 'password123',
    firstName: 'Mike',
    lastName: 'Wilson',
    phone: '+1234567891',
    role: 'driver',
    licenseNumber: 'DL987654321',
    licenseExpiry: new Date('2025-12-31'),
    vehicle: {
      make: 'Honda',
      model: 'Accord',
      year: 2021,
      color: 'Black',
      plateNumber: 'XYZ789',
      type: 'premium',
      capacity: 4
    },
    location: {
      type: 'Point',
      coordinates: [77.2310, 28.6270], // Delhi coordinates [lng, lat]
      address: 'India Gate, New Delhi'
    },
    status: 'online',
    isApproved: true
  },
  {
    email: 'driver3@example.com',
    password: 'password123',
    firstName: 'Sarah',
    lastName: 'Johnson',
    phone: '+1234567892',
    role: 'driver',
    licenseNumber: 'DL456789123',
    licenseExpiry: new Date('2025-12-31'),
    vehicle: {
      make: 'BMW',
      model: 'X5',
      year: 2022,
      color: 'Silver',
      plateNumber: 'LUX001',
      type: 'luxury',
      capacity: 4
    },
    location: {
      type: 'Point',
      coordinates: [77.1910, 28.6440], // Delhi coordinates [lng, lat]
      address: 'Karol Bagh, New Delhi'
    },
    status: 'online',
    isApproved: true
  }
];

async function seedDrivers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cabbook');
    console.log('Connected to MongoDB');

    // Clear existing drivers
    await Driver.deleteMany({});
    await User.deleteMany({ role: 'driver' });
    console.log('Cleared existing drivers');

    // Create driver users and drivers
    for (const driverData of sampleDrivers) {
      // Create user first
      const user = new User({
        email: driverData.email,
        password: driverData.password,
        firstName: driverData.firstName,
        lastName: driverData.lastName,
        phone: driverData.phone,
        role: driverData.role
      });
      await user.save();

      // Create driver profile
      const driver = new Driver({
        user: user._id,
        licenseNumber: driverData.licenseNumber,
        licenseExpiry: driverData.licenseExpiry,
        vehicle: driverData.vehicle,
        location: driverData.location,
        status: driverData.status,
        isApproved: driverData.isApproved
      });
      await driver.save();

      console.log(`Created driver: ${driverData.firstName} ${driverData.lastName}`);
    }

    console.log('✅ Sample drivers created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding drivers:', error);
    process.exit(1);
  }
}

seedDrivers();
