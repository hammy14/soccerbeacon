const express = require('express');
const router = express.Router({ mergeParams: true });
const competitionParticipantController = require('../controllers/competitionParticipantController');

// Public routes
router.get('/', competitionParticipantController.getTeamCompetitions);

module.exports = router;
