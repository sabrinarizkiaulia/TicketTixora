const express = require('express');
const router = express.Router();

const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middlewares/auth.middleware');

// Semua endpoint order wajib login
router.use(authenticate);

// Rute Statis (Harus di atas rute dinamis /:id)
router.post('/', orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);

// Rute Dinamis
router.get('/:id', orderController.getOrderById);
router.patch('/:id/cancel', orderController.cancelOrder);

module.exports = router;