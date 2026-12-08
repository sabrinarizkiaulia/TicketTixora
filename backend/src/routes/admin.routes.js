const express = require('express');
const router = express.Router();

const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Semua endpoint hanya dapat diakses oleh Admin.
router.use(authenticate, authorize('ADMIN'));

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// Manajemen customer
router.get('/customer', adminController.getUsers);
router.get('/customer/:id', adminController.getUserById);
router.patch('/customer/:id/status', adminController.updateUserStatus);

// Verifikasi Event Organizer
router.get('/eo-applications', adminController.getEOApplications);
router.get('/eo-applications/:id', adminController.getEOApplicationDetail);
router.patch('/eo-applications/:id/review', adminController.reviewEOApplication);

// Manajemen transaksi
router.get('/orders', adminController.getAllOrders);
router.get('/tickets', adminController.getAllTickets);


// Pendapatan platform
router.get('/revenue', adminController.getPlatformRevenue);

// Audit log
router.get('/audit-logs', adminController.getAuditLogs);

// Penarikan dana EO
router.get('/withdrawals', adminController.getAllWithdrawals);
router.put('/withdrawals/:id/review', adminController.reviewWithdrawal);

module.exports = router;