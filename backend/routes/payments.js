const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Ride = require('../models/Ride');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Create payment intent
router.post('/create-intent', [
  body('rideId').notEmpty().withMessage('Ride ID is required'),
  body('amount').isNumeric().withMessage('Valid amount is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rideId, amount } = req.body;

    // Verify ride belongs to user
    const ride = await Ride.findById(rideId);
    if (!ride || ride.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        rideId: rideId,
        userId: req.user.userId
      }
    });

    res.json({
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    console.error('Payment intent error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Confirm payment
router.post('/confirm', [
  body('rideId').notEmpty().withMessage('Ride ID is required'),
  body('paymentIntentId').notEmpty().withMessage('Payment intent ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { rideId, paymentIntentId } = req.body;

    const ride = await Ride.findById(rideId);
    if (!ride || ride.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    ride.paymentStatus = 'paid';
    await ride.save();

    res.json({ message: 'Payment confirmed successfully' });
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
