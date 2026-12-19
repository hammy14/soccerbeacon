const express = require('express');
const router = express.Router({ mergeParams: true });
const competitionParticipantController = require('../controllers/competitionParticipantController');
const { verifyToken, isAdmin } = require('../middleware/auth');

// Public routes
router.get('/', competitionParticipantController.getCompetitionParticipants);
router.get('/:season', competitionParticipantController.getCompetitionParticipantsBySeason);

// Admin routes
router.post('/', verifyToken, isAdmin, competitionParticipantController.addCompetitionParticipant);
router.put('/:participantId', verifyToken, isAdmin, competitionParticipantController.updateCompetitionParticipant);
router.delete('/:participantId', verifyToken, isAdmin, competitionParticipantController.removeCompetitionParticipant);

module.exports = router;
