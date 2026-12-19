/**
 * Affiliate Links Routes
 * Handles affiliate link management and tracking
 */

const express = require('express');
const router = express.Router();
const affiliates = require('../services/affiliates');

/**
 * GET /api/affiliates
 * Get all affiliate links
 */
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const links = await affiliates.getAffiliateLinks(category);
    res.json(links);
  } catch (err) {
    console.error('Error fetching affiliate links:', err);
    res.status(500).json({ error: 'Failed to fetch affiliate links' });
  }
});

/**
 * GET /api/affiliates/categories
 * Get affiliate categories
 */
router.get('/categories', async (req, res) => {
  try {
    const categories = await affiliates.getCategories();
    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

/**
 * GET /api/affiliates/:id
 * Get specific affiliate link
 */
router.get('/:id', async (req, res) => {
  try {
    const link = await affiliates.getAffiliateLink(req.params.id);

    if (!link) {
      return res.status(404).json({ error: 'Affiliate link not found' });
    }

    res.json(link);
  } catch (err) {
    console.error('Error fetching affiliate link:', err);
    res.status(500).json({ error: 'Failed to fetch affiliate link' });
  }
});

/**
 * POST /api/affiliates/:id/click
 * Track affiliate click
 */
router.post('/:id/click', async (req, res) => {
  try {
    const { userId, source } = req.body;
    const result = await affiliates.trackClick(req.params.id, userId, source);
    res.json(result);
  } catch (err) {
    console.error('Error tracking click:', err);
    res.status(500).json({ error: 'Failed to track click' });
  }
});

/**
 * GET /api/affiliates/stats
 * Get affiliate statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await affiliates.getStats();
    res.json(stats);
  } catch (err) {
    console.error('Error getting stats:', err);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * POST /api/affiliates
 * Create affiliate link (admin only)
 */
router.post('/', async (req, res) => {
  try {
    const { name, category, url, commissionRate, description } = req.body;

    if (!name || !category || !url) {
      return res.status(400).json({ error: 'Name, category, and URL are required' });
    }

    const result = await affiliates.createAffiliateLink({
      name,
      category,
      url,
      commissionRate,
      description,
    });

    res.json(result);
  } catch (err) {
    console.error('Error creating affiliate link:', err);
    res.status(500).json({ error: 'Failed to create affiliate link' });
  }
});

module.exports = router;
