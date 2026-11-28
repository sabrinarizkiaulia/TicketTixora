const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticket.controller');
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Preview validasi QR Code dapat diakses tanpa login penuh untuk scanner handheld
router.get('/qr/:qrToken', ticketController.verifyQRToken);

// Endpoint terotentikasi
router.use(authenticate);

// Daftar tiket milik user yang sedang login
router.get('/my-tickets', userController.getUserTickets);

// Scan QR Code & Check-In oleh EO atau ADMIN
router.post('/scan', authorize('EO', 'ADMIN'), ticketController.scanTicket);

// Detail tiket tertentu
router.get('/:id', ticketController.getTicketById);

module.exports = router;
