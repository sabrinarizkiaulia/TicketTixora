const express = require('express');
const router = express.Router();
const eoController = require('../controllers/eo.controller');
const concertController = require('../controllers/concert.controller');
const ticketController = require('../controllers/ticket.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

// Public / User pengajuan pendaftaran EO
router.post(
  '/applications',
  authenticate,
  authorize('USER', 'EO'),
  upload.array('documents', 10),
  eoController.submitApplication
);

// Data pengajuan dan profil milik akun yang login
router.get('/applications/me', authenticate, authorize('USER', 'EO'), eoController.getMyApplication);
router.get('/experiences/me', authenticate, authorize('USER', 'EO'), eoController.getMyExperiences);
router.put('/applications/:id', authenticate, authorize('USER', 'EO'), eoController.updateApplication);

// Fitur Khusus Event Organizer Terverifikasi (Role: EO atau ADMIN)
router.get('/dashboard', authenticate, authorize('EO', 'ADMIN'), eoController.getEODashboard);
router.get('/profile', authenticate, authorize('EO', 'ADMIN'), eoController.getEOProfile);
router.get('/concerts', authenticate, authorize('EO', 'ADMIN'), concertController.getMyConcerts);
router.get('/orders', authenticate, authorize('EO', 'ADMIN'), eoController.getEOOrders);
router.get('/attendees', authenticate, authorize('EO', 'ADMIN'), eoController.getEOAttendees);
router.get('/scan-logs', authenticate, authorize('EO', 'ADMIN'), eoController.getEOScanLogs);

// Check-in tiket konser oleh EO
router.post('/scan', authenticate, authorize('EO', 'ADMIN'), ticketController.scanTicket);

module.exports = router;
