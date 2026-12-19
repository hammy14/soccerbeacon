/**
 * Notifications Routes
 * Handles push notification subscriptions and management
 */

const express = require('express');
const router = express.Router();
const pushNotifications = require('../services/pushNotifications');

/**
 * POST /api/notifications/subscribe
 * Register a push notification subscription
 */
router.post('/subscribe', (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys) {
      return res.status(400).json({ error: 'Invalid subscription data' });
    }

    // In a real app, you'd get the user ID from the JWT token
    const userId = req.user?.id || 'anonymous';

    pushNotifications.registerSubscription(userId, req.body);

    res.json({
      ok: true,
      message: 'Subscription registered',
    });
  } catch (err) {
    console.error('Error registering subscription:', err);
    res.status(500).json({ error: 'Failed to register subscription' });
  }
});

/**
 * POST /api/notifications/unsubscribe
 * Unregister a push notification subscription
 */
router.post('/unsubscribe', (req, res) => {
  try {
    const userId = req.user?.id || 'anonymous';
    pushNotifications.unregisterSubscription(userId, req.body);

    res.json({
      ok: true,
      message: 'Subscription removed',
    });
  } catch (err) {
    console.error('Error unregistering subscription:', err);
    res.status(500).json({ error: 'Failed to unregister subscription' });
  }
});

/**
 * GET /api/notifications/stats
 * Get push notification statistics
 */
router.get('/stats', (req, res) => {
  try {
    const stats = pushNotifications.getStats();
    res.json(stats);
  } catch (err) {
    console.error('Error getting stats:', err);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * POST /api/notifications/test
 * Send a test notification (admin only)
 */
router.post('/test', async (req, res) => {
  try {
    const { title = 'Test Notification', body = 'This is a test' } = req.body;

    const result = await pushNotifications.broadcastNotification(title, {
      body,
      icon: '/soccer-icon.png',
      badge: '/soccer-badge.png',
    });

    res.json({
      ok: true,
      message: `Test notification sent to ${result.length} subscribers`,
      result,
    });
  } catch (err) {
    console.error('Error sending test notification:', err);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

module.exports = router;
