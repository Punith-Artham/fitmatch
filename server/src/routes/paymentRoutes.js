const express = require('express');
const { protect } = require('../middlewares/auth');
const { createRazorpayOrder, verifyPayment } = require('../controllers/paymentController');

const router = express.Router();

// POST /api/payment/create-order  — create a Razorpay order (returns order_id + key_id)
router.post('/create-order', protect, createRazorpayOrder);

// POST /api/payment/verify  — verify payment signature after Razorpay completes
router.post('/verify', protect, verifyPayment);

module.exports = router;
