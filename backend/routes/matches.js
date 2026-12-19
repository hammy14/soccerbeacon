const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');
const matchEventsController = require('../controllers/matchEventsController');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validateMatch, validatePagination } = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, matchController.getAllMatches);
router.get('/upcoming', matchController.getUpcomingMatches);
router.get('/recent', matchController.getRecentMatches);
router.get('/league/:league_id', matchController.getMatchesByLeague);
router.get('/:id', matchController.getMatchById);

// Match events & statistics (public read)
router.get('/:match_id/events', matchEventsController.getMatchEvents);
router.get('/:match_id/statistics', matchEventsController.getMatchStatistics);

// Admin routes
router.post('/', verifyToken, isAdmin, validateMatch, matchController.createMatch);
router.put('/:id', verifyToken, isAdmin, matchController.updateMatch);
router.delete('/:id', verifyToken, isAdmin, matchController.deleteMatch);

// Admin: match events & statistics
router.post('/:match_id/events', verifyToken, isAdmin, matchEventsController.createMatchEvent);
router.delete('/events/:event_id', verifyToken, isAdmin, matchEventsController.deleteMatchEvent);
router.put('/:match_id/statistics', verifyToken, isAdmin, matchEventsController.upsertMatchStatistics);

module.exports = router;
