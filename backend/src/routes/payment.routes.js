const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// ==========================================
// WEBHOOK MIDTRANS (TANPA AUTH)
// ==========================================
router.post('/notification', paymentController.handleNotification);

// ==========================================
// ROUTES UNTUK USER
// ==========================================
router.post('/create', authenticate, authorize('USER'), paymentController.createPayment);
router.get('/status/:orderId', authenticate, authorize('USER'), paymentController.getPaymentStatus);
router.get('/my-tickets', authenticate, authorize('USER'), paymentController.getMyTickets);

// ==========================================
// MANUAL SYNC (SOLUSI 502 BAD GATEWAY)
// ==========================================
// Bisa diakses via GET atau POST, pastikan fungsinya ada di controller
router.get('/sync/:orderId', authenticate, paymentController.syncPaymentStatus);
router.post('/sync/:orderId', authenticate, paymentController.syncPaymentStatus);

module.exports = router;