const express = require('express');
const User = require('../models/User');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const { authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(authorize('admin'));

// Get dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalDrivers = await Driver.countDocuments();
    const totalRides = await Ride.countDocuments();
    const activeRides = await Ride.countDocuments({ 
      status: { $in: ['requested', 'accepted', 'in_progress'] } 
    });

    res.json({
      totalUsers,
      totalDrivers,
      totalRides,
      activeRides
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all drivers for approval
router.get('/drivers/pending', async (req, res) => {
  try {
    const pendingDrivers = await Driver.find({ isApproved: false })
      .populate('user', 'firstName lastName email phone');
    
    res.json({ drivers: pendingDrivers });
  } catch (error) {
    console.error('Get pending drivers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve driver
router.patch('/drivers/:driverId/approve', async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.driverId);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    driver.isApproved = true;
    driver.approvedAt = new Date();
    driver.approvedBy = req.user.userId;
    await driver.save();

    res.json({ message: 'Driver approved successfully' });
  } catch (error) {
    console.error('Approve driver error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
