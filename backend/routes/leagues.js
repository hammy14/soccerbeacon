const express = require('express');
const router = express.Router();
const leagueController = require('../controllers/leagueController');
const leagueSeasonRoutes = require('./leagueSeasons');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validateLeague, validatePagination } = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, leagueController.getAllLeagues);
router.get('/by-confederation/:confederation', leagueController.getLeaguesByConfederation);
router.get('/by-country/:country', leagueController.getLeaguesByCountry);
router.get('/by-level/:level', leagueController.getLeaguesByLevel);
router.get('/professional', leagueController.getProfessionalLeagues);
router.get('/:id', leagueController.getLeagueById);
router.get('/:id/teams', leagueController.getLeagueTeams);
router.get('/:id/standings', leagueController.getLeagueStandings);

// League seasons routes (nested under leagues)
router.use('/:id/seasons', leagueSeasonRoutes);

// Admin routes
router.post('/', verifyToken, isAdmin, validateLeague, leagueController.createLeague);
router.put('/:id', verifyToken, isAdmin, leagueController.updateLeague);
router.delete('/:id', verifyToken, isAdmin, leagueController.deleteLeague);

module.exports = router;
