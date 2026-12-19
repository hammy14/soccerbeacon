const express = require('express');
const router = express.Router();
const articleController = require('../controllers/articleController');
const { verifyToken, isAdminOrEditor } = require('../middleware/auth');
const { validateArticle, validatePagination } = require('../middleware/validation');

// Public routes
router.get('/', validatePagination, articleController.getAllArticles);
router.get('/search', articleController.searchArticles);
router.get('/league/:league_id', articleController.getArticlesByLeague);
router.get('/:slug', articleController.getArticleBySlug);

// Admin/editor routes
router.post('/', verifyToken, isAdminOrEditor, validateArticle, articleController.createArticle);
router.put('/:id', verifyToken, isAdminOrEditor, articleController.updateArticle);
router.delete('/:id', verifyToken, isAdminOrEditor, articleController.deleteArticle);

module.exports = router;
