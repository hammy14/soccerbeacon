/**
 * Analytics Routes
 * Handles analytics tracking and reporting
 */

const express = require('express');
const router = express.Router();
const analytics = require('../services/analytics');

/**
 * POST /api/analytics/pageview
 * Track page view
 */
router.post('/pageview', async (req, res) => {
  try {
    const { pagePath, referrer, userAgent, ipAddress } = req.body;

    if (!pagePath) {
      return res.status(400).json({ error: 'Page path is required' });
    }

    const result = await analytics.trackPageView({
      pagePath,
      referrer,
      userAgent,
      ipAddress: ipAddress || req.ip,
    });

    res.json(result);
  } catch (err) {
    console.error('Error tracking page view:', err);
    res.status(500).json({ error: 'Failed to track page view' });
  }
});

/**
 * POST /api/analytics/event
 * Track event
 */
router.post('/event', async (req, res) => {
  try {
    const { eventName, eventCategory, eventValue, pagePath } = req.body;

    if (!eventName) {
      return res.status(400).json({ error: 'Event name is required' });
    }

    const result = await analytics.trackEvent({
      eventName,
      eventCategory,
      eventValue,
      pagePath,
    });

    res.json(result);
  } catch (err) {
    console.error('Error tracking event:', err);
    res.status(500).json({ error: 'Failed to track event' });
  }
});

/**
 * GET /api/analytics/summary
 * Get summary statistics
 */
router.get('/summary', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const stats = await analytics.getSummaryStats(parseInt(days));
    res.json(stats);
  } catch (err) {
    console.error('Error getting summary stats:', err);
    res.status(500).json({ error: 'Failed to get summary stats' });
  }
});

/**
 * GET /api/analytics/daily
 * Get daily statistics
 */
router.get('/daily', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const stats = await analytics.getDailyStats(parseInt(days));
    res.json(stats);
  } catch (err) {
    console.error('Error getting daily stats:', err);
    res.status(500).json({ error: 'Failed to get daily stats' });
  }
});

/**
 * GET /api/analytics/top-pages
 * Get top pages
 */
router.get('/top-pages', async (req, res) => {
  try {
    const { limit = 10, days = 30 } = req.query;
    const pages = await analytics.getTopPages(parseInt(limit), parseInt(days));
    res.json(pages);
  } catch (err) {
    console.error('Error getting top pages:', err);
    res.status(500).json({ error: 'Failed to get top pages' });
  }
});

/**
 * GET /api/analytics/referrers
 * Get referrer statistics
 */
router.get('/referrers', async (req, res) => {
  try {
    const { limit = 10, days = 30 } = req.query;
    const referrers = await analytics.getReferrerStats(parseInt(limit), parseInt(days));
    res.json(referrers);
  } catch (err) {
    console.error('Error getting referrer stats:', err);
    res.status(500).json({ error: 'Failed to get referrer stats' });
  }
});

/**
 * GET /api/analytics/pageviews
 * Get page view statistics
 */
router.get('/pageviews', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const stats = await analytics.getPageViewStats(parseInt(days));
    res.json(stats);
  } catch (err) {
    console.error('Error getting page view stats:', err);
    res.status(500).json({ error: 'Failed to get page view stats' });
  }
});

/**
 * GET /api/analytics/events
 * Get event statistics
 */
router.get('/events', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const stats = await analytics.getEventStats(parseInt(days));
    res.json(stats);
  } catch (err) {
    console.error('Error getting event stats:', err);
    res.status(500).json({ error: 'Failed to get event stats' });
  }
});

module.exports = router;
