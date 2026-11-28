const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');

// Public
router.post('/register', authController.register);
router.post('/login', authController.login);

// Authenticated
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateProfile);
router.patch('/change-password', authenticate, authController.changePassword);

module.exports = router;
