const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');

// Seluruh endpoint user memerlukan login
router.use(authenticate);

// Dashboard
router.get('/dashboard', userController.getUserDashboard);

// Pesanan
router.get('/orders', userController.getUserOrders);

// E-tickets
router.get('/tickets', userController.getUserTickets);

// Favorit
router.get('/favorites', userController.getUserFavorites);
router.post('/favorites', userController.addFavorite);
router.post('/favorites/:concertId', userController.addFavorite);
router.delete('/favorites/:concertId', userController.removeFavorite);

// Profil
router.get('/profile', userController.getUserProfile);
router.put('/profile', userController.updateUserProfile);
router.patch('/profile', userController.updateUserProfile);

module.exports = router;
