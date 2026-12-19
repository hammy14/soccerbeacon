const express = require('express');
const router = express.Router();
const competitionController = require('../controllers/competitionController');
const { verifyToken } = require('../middleware/auth');

// Get all competitions
router.get('/', competitionController.getAllCompetitions);

// Get competition by ID
router.get('/:id', competitionController.getCompetitionById);

// Get competition participants
router.get('/:id/participants', competitionController.getCompetitionParticipants);

// Get competition matches
router.get('/:id/matches', competitionController.getCompetitionMatches);

// Create competition (admin only)
router.post('/', verifyToken, competitionController.createCompetition);

// Update competition (admin only)
router.put('/:id', verifyToken, competitionController.updateCompetition);

// Delete competition (admin only)
router.delete('/:id', verifyToken, competitionController.deleteCompetition);

module.exports = router;
