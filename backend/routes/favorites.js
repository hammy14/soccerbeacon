const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const favoriteController = require('../controllers/favoriteController');

// All favorites endpoints require an authenticated user.
router.get('/', verifyToken, favoriteController.listFavorites);
router.get('/ids', verifyToken, favoriteController.listFavoriteIds);
router.post('/', verifyToken, favoriteController.addFavorite);
router.delete('/:type/:id', verifyToken, favoriteController.removeFavorite);

module.exports = router;
