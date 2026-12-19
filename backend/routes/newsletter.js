/**
 * Newsletter Routes
 * Handles newsletter subscriptions and management
 */

const express = require('express');
const router = express.Router();
const newsletter = require('../services/newsletter');

/**
 * POST /api/newsletter/subscribe
 * Subscribe to newsletter
 */
router.post('/subscribe', async (req, res) => {
  try {
    const { email, preferences } = req.body;

    if (!email || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const result = await newsletter.subscribe(email, preferences || {});
    res.json(result);
  } catch (err) {
    console.error('Error subscribing to newsletter:', err);
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

/**
 * POST /api/newsletter/unsubscribe
 * Unsubscribe from newsletter
 */
router.post('/unsubscribe', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const result = await newsletter.unsubscribe(email);
    res.json(result);
  } catch (err) {
    console.error('Error unsubscribing from newsletter:', err);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

/**
 * GET /api/newsletter/stats
 * Get newsletter statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await newsletter.getStats();
    res.json(stats);
  } catch (err) {
    console.error('Error getting newsletter stats:', err);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * POST /api/newsletter/send
 * Send newsletter (admin only)
 */
router.post('/send', async (req, res) => {
  try {
    const { subject, htmlContent, textContent } = req.body;

    if (!subject || !htmlContent) {
      return res.status(400).json({ error: 'Subject and content are required' });
    }

    const result = await newsletter.sendNewsletter(subject, htmlContent, textContent);
    res.json(result);
  } catch (err) {
    console.error('Error sending newsletter:', err);
    res.status(500).json({ error: 'Failed to send newsletter' });
  }
});

/**
 * POST /api/newsletter/template
 * Create newsletter template (admin only)
 */
router.post('/template', async (req, res) => {
  try {
    const { name, subject, htmlContent, textContent } = req.body;

    if (!name || !subject || !htmlContent) {
      return res.status(400).json({ error: 'Name, subject, and content are required' });
    }

    const result = await newsletter.createTemplate(name, subject, htmlContent, textContent);
    res.json(result);
  } catch (err) {
    console.error('Error creating newsletter template:', err);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

module.exports = router;
