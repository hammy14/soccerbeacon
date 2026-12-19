const express = require('express');
const router = express.Router({ mergeParams: true });
const leagueSeasonController = require('../controllers/leagueSeasonController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// Public routes
router.get('/', leagueSeasonController.getLeagueSeasons);
router.get('/:season', leagueSeasonController.getLeagueSeason);
router.get('/:season/standings', leagueSeasonController.getLeagueSeasonStandings);
router.get('/:season/matches', leagueSeasonController.getLeagueSeasonMatches);

// Admin routes
router.post('/', verifyToken, isAdmin, leagueSeasonController.createLeagueSeason);
router.put('/:season', verifyToken, isAdmin, leagueSeasonController.updateLeagueSeason);
router.delete('/:season', verifyToken, isAdmin, leagueSeasonController.deleteLeagueSeason);

module.exports = router;
