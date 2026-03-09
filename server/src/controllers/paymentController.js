const Razorpay = require('razorpay');
const crypto = require('crypto');

const getRazorpayInstance = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
        throw new Error('Razorpay API keys are not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env');
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

/**
 * POST /api/payment/create-order
 * Body: { amount: <number in rupees>, receipt?: string }
 * Returns: { order_id, amount (paise), currency, key_id }
 */
const createRazorpayOrder = async (req, res, next) => {
    try {
        const instance = getRazorpayInstance();

        const amountRupees = parseFloat(req.body.amount || 0);
        if (!amountRupees || amountRupees <= 0) {
            return res.status(400).json({ message: 'amount must be a positive number in rupees' });
        }

        const amountPaise = Math.round(amountRupees * 100);
        const receipt = req.body.receipt || `rcpt_${Date.now()}`;

        const order = await instance.orders.create({
            amount: amountPaise,
            currency: 'INR',
            receipt,
            payment_capture: 1,
        });

        return res.json({
            order_id: order.id,
            amount: order.amount,
            currency: order.currency,
            key_id: process.env.RAZORPAY_KEY_ID,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/payment/verify
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * Returns: { success: true, payment_id } or 400
 */
const verifyPayment = (req, res, next) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                message: 'razorpay_order_id, razorpay_payment_id and razorpay_signature are all required',
            });
        }

        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        if (!keySecret) {
            return res.status(500).json({ message: 'Razorpay secret key is not configured' });
        }

        const body = `${razorpay_order_id}|${razorpay_payment_id}`;
        const expectedSignature = crypto
            .createHmac('sha256', keySecret)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ message: 'Payment signature verification failed. Do not proceed.' });
        }

        return res.json({ success: true, payment_id: razorpay_payment_id });
    } catch (error) {
        next(error);
    }
};

module.exports = { createRazorpayOrder, verifyPayment };
