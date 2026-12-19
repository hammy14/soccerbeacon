const express = require('express');
const router = express.Router();
const playerController = require('../controllers/playerController');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validatePlayer, validatePagination } = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, playerController.getAllPlayers);
router.get('/top-scorers', playerController.getTopScorers);
router.get('/top-scorers/:league_id', playerController.getLeagueTopScorers);
router.get('/:id', playerController.getPlayerById);

// Admin routes
router.post('/', verifyToken, isAdmin, validatePlayer, playerController.createPlayer);
router.put('/:id', verifyToken, isAdmin, playerController.updatePlayer);
router.delete('/:id', verifyToken, isAdmin, playerController.deletePlayer);

module.exports = router;
