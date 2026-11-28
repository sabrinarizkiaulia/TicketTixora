const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.use(authenticate);

router.get('/', userController.getUserFavorites);
router.post('/', userController.addFavorite);
router.post('/:concertId', userController.addFavorite);
router.delete('/:concertId', userController.removeFavorite);

module.exports = router;
