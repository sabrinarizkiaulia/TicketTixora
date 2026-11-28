const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Seluruh endpoint admin memerlukan login dengan role ADMIN
router.use(authenticate, authorize('ADMIN'));

// Dashboard statistik
router.get('/dashboard', adminController.getDashboard);

// Manajemen Pengguna
router.get('/customer', adminController.getUsers);
router.get('/customer/:id', adminController.getUserById);
router.patch('/customer/:id/status', adminController.updateUserStatus);
router.patch('/customer/:id/role', adminController.updateUserStatus);

// Verifikasi Event Organizer
router.get('/eo-applications', adminController.getEOApplications);
router.get('/eo-applications/:id', adminController.getEOApplicationDetail);
router.patch('/eo-applications/:id/review', adminController.reviewEOApplication);

// Manajemen Transaksi & Pesanan
router.get('/orders', adminController.getAllOrders);

// Log Aktivitas Audit Platform
router.get('/audit-logs', adminController.getAuditLogs);

module.exports = router;
