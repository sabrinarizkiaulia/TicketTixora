const express = require('express');
const router = express.Router();

const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
// Semua endpoint order wajib login
router.use(authenticate);

// Rute Statis (Harus di atas rute dinamis /:id)
router.post('/', orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);

// Rute Dinamis
router.get('/:id', orderController.getOrderById);
router.patch('/:id/cancel', orderController.cancelOrder);
router.post('/:id/check-ticket', authenticate, authorize('USER'), orderController.checkAndCreateTickets);
module.exports = router;