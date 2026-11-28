const express = require('express');
const router = express.Router();
const seatController = require('../controllers/seat.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Daftar kursi dapat dilihat publik
router.get('/', seatController.getSeats);

// EO/Admin membuat layout kursi
router.post('/', authenticate, authorize('EO', 'ADMIN'), seatController.createSeats);

// User melakukan reservasi atau melepas kursi untuk pesanannya
router.post('/reserve', authenticate, authorize('USER'), seatController.reserveSeats);
router.post('/release', authenticate, authorize('USER'), seatController.releaseSeats);

module.exports = router;
