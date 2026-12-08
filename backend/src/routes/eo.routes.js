const express = require('express');
const router = express.Router();

const eoController = require('../controllers/eo.controller');
const concertController = require('../controllers/concert.controller');
const ticketController = require('../controllers/ticket.controller');

const { authenticate, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

// =====================================================
// HELPER: pastikan handler adalah function sebelum dipasang
// (mencegah TypeError: argument handler must be a function)
// =====================================================
function isFn(fn) {
  return typeof fn === 'function';
}

// Wrapper upload.array yang aman: jika upload.array bukan function,
// gunakan middleware no-op agar route tidak crash.
function safeUploadArray(field, maxCount) {
  if (upload && isFn(upload.array)) {
    const mw = upload.array(field, maxCount);
    if (isFn(mw)) return mw;
  }
  // no-op middleware
  return (req, res, next) => next();
}

// Semua endpoint EO wajib login
router.use(authenticate);

// =====================================================
// PENGAJUAN EO
// =====================================================

if (isFn(authorize) && isFn(eoController.submitApplication)) {
  router.post(
    '/applications',
    authorize('USER'),
    safeUploadArray('documents', 10),
    eoController.submitApplication
  );
}

if (isFn(authorize) && isFn(eoController.getMyApplication)) {
  router.get(
    '/applications/me',
    authorize('USER', 'EO'),
    eoController.getMyApplication
  );
}

if (isFn(authorize) && isFn(eoController.getMyExperiences)) {
  router.get(
    '/experiences/me',
    authorize('USER', 'EO'),
    eoController.getMyExperiences
  );
}

if (isFn(authorize) && isFn(eoController.updateApplication)) {
  router.put(
    '/applications/:id',
    authorize('USER', 'EO'),
    safeUploadArray('documents', 10),
    eoController.updateApplication
  );
}

// =====================================================
// DASHBOARD DAN PROFIL EO
// =====================================================

if (isFn(authorize) && isFn(eoController.getEODashboard)) {
  router.get(
    '/dashboard',
    authorize('EO'),
    eoController.getEODashboard
  );
}

if (isFn(authorize) && isFn(eoController.getEOProfile)) {
  router.get(
    '/profile',
    authorize('EO'),
    eoController.getEOProfile
  );
}

// =====================================================
// KONSER EO
// =====================================================

if (isFn(authorize) && isFn(concertController.getMyConcerts)) {
  router.get(
    '/concerts',
    authorize('EO'),
    concertController.getMyConcerts
  );
}

// =====================================================
// PESANAN DAN PENJUALAN TIKET
// =====================================================

if (isFn(authorize) && isFn(eoController.getEOOrders)) {
  router.get(
    '/orders',
    authorize('EO'),
    eoController.getEOOrders
  );
}

if (isFn(authorize) && isFn(eoController.getEOSalesTickets)) {
  router.get(
    '/sales/tickets',
    authorize('EO'),
    eoController.getEOSalesTickets
  );
}

if (isFn(authorize) && isFn(eoController.getEOSalesTicketDetail)) {
  router.get(
    '/sales/tickets/:id',
    authorize('EO'),
    eoController.getEOSalesTicketDetail
  );
}

// =====================================================
// PESERTA DAN CHECK-IN
// =====================================================

if (isFn(authorize) && isFn(eoController.getEOAttendees)) {
  router.get(
    '/attendees',
    authorize('EO'),
    eoController.getEOAttendees
  );
}

if (isFn(authorize) && isFn(eoController.getEOScanLogs)) {
  router.get(
    '/scan-logs',
    authorize('EO'),
    eoController.getEOScanLogs
  );
}

if (isFn(authorize) && isFn(ticketController.scanTicket)) {
  router.post(
    '/scan',
    authorize('EO'),
    ticketController.scanTicket
  );
}

// =====================================================
// PENDAPATAN DAN PENARIKAN
// =====================================================

if (isFn(authorize) && isFn(eoController.getRevenue)) {
  router.get(
    '/revenue',
    authorize('EO'),
    eoController.getRevenue
  );
}

if (isFn(authorize) && isFn(eoController.requestWithdrawal)) {
  router.post(
    '/withdrawals',
    authorize('EO'),
    eoController.requestWithdrawal
  );
}

if (isFn(authorize) && isFn(eoController.cancelWithdrawal)) {
  router.patch(
    '/withdrawals/:id/cancel',
    authorize('EO'),
    eoController.cancelWithdrawal
  );
}

// Endpoint hide hanya dipasang jika handler tersedia.
if (isFn(authorize) && isFn(eoController.hideWithdrawal)) {
  router.patch(
    '/withdrawals/:id/hide',
    authorize('EO'),
    eoController.hideWithdrawal
  );
}

module.exports = router;