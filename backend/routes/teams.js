const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const teamCompetitionRoutes = require('./teamCompetitions');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validateTeam, validatePagination } = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, teamController.getAllTeams);
router.get('/:id', teamController.getTeamById);
router.get('/:id/players', teamController.getTeamPlayers);

// Nested routes for team competitions
router.use('/:id/competitions', teamCompetitionRoutes);

// Admin routes
router.post('/', verifyToken, isAdmin, validateTeam, teamController.createTeam);
router.put('/:id', verifyToken, isAdmin, teamController.updateTeam);
router.delete('/:id', verifyToken, isAdmin, teamController.deleteTeam);

module.exports = router;
