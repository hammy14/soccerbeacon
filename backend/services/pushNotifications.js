/**
 * Push Notifications Service
 * Handles browser push notifications for live match events
 */

class PushNotificationsService {
  constructor() {
    this.subscriptions = new Map(); // userId -> Set of push subscriptions
  }

  /**
   * Register a push subscription for a user
   */
  registerSubscription(userId, subscription) {
    if (!this.subscriptions.has(userId)) {
      this.subscriptions.set(userId, new Set());
    }
    this.subscriptions.get(userId).add(JSON.stringify(subscription));
    console.log(`✅ Push subscription registered for user ${userId}`);
  }

  /**
   * Unregister a push subscription
   */
  unregisterSubscription(userId, subscription) {
    const userSubs = this.subscriptions.get(userId);
    if (userSubs) {
      userSubs.delete(JSON.stringify(subscription));
      if (userSubs.size === 0) {
        this.subscriptions.delete(userId);
      }
    }
  }

  /**
   * Send push notification for a goal
   */
  async sendGoalNotification(matchData, goalData) {
    const title = `⚽ GOAL! ${matchData.home_team_name} vs ${matchData.away_team_name}`;
    const options = {
      body: `${goalData.playerName} scored! ${matchData.home_score}-${matchData.away_score}`,
      icon: '/soccer-icon.png',
      badge: '/soccer-badge.png',
      tag: `goal-${matchData.id}`,
      requireInteraction: true,
    };

    return this.broadcastNotification(title, options);
  }

  /**
   * Send push notification for match start
   */
  async sendMatchStartNotification(matchData) {
    const title = `🏟️ Match Starting: ${matchData.home_team_name} vs ${matchData.away_team_name}`;
    const options = {
      body: `${matchData.league_name} - ${new Date(matchData.match_date).toLocaleString()}`,
      icon: '/soccer-icon.png',
      badge: '/soccer-badge.png',
      tag: `match-start-${matchData.id}`,
    };

    return this.broadcastNotification(title, options);
  }

  /**
   * Send push notification for match end
   */
  async sendMatchEndNotification(matchData) {
    const result = matchData.home_score > matchData.away_score 
      ? `${matchData.home_team_name} wins`
      : matchData.home_score < matchData.away_score
      ? `${matchData.away_team_name} wins`
      : 'Draw';

    const title = `🏁 Match Finished: ${matchData.home_team_name} ${matchData.home_score}-${matchData.away_score} ${matchData.away_team_name}`;
    const options = {
      body: result,
      icon: '/soccer-icon.png',
      badge: '/soccer-badge.png',
      tag: `match-end-${matchData.id}`,
    };

    return this.broadcastNotification(title, options);
  }

  /**
   * Send push notification for card event
   */
  async sendCardNotification(matchData, cardData) {
    const cardType = cardData.cardType === 'red' ? '🔴 RED CARD' : '🟨 YELLOW CARD';
    const title = `${cardType}: ${cardData.playerName}`;
    const options = {
      body: `${matchData.home_team_name} vs ${matchData.away_team_name}`,
      icon: '/soccer-icon.png',
      badge: '/soccer-badge.png',
      tag: `card-${matchData.id}-${cardData.playerId}`,
    };

    return this.broadcastNotification(title, options);
  }

  /**
   * Broadcast notification to all subscribed users
   */
  async broadcastNotification(title, options) {
    const notifications = [];
    
    for (const [userId, subscriptions] of this.subscriptions.entries()) {
      for (const subStr of subscriptions) {
        try {
          const subscription = JSON.parse(subStr);
          // In a real implementation, you would send the notification here
          // using a service like web-push
          notifications.push({
            userId,
            title,
            options,
            status: 'queued',
          });
        } catch (err) {
          console.error(`Error parsing subscription for user ${userId}:`, err.message);
        }
      }
    }

    console.log(`📢 Broadcast notification: "${title}" to ${notifications.length} subscribers`);
    return notifications;
  }

  /**
   * Get notification statistics
   */
  getStats() {
    let totalSubscriptions = 0;
    for (const subs of this.subscriptions.values()) {
      totalSubscriptions += subs.size;
    }

    return {
      totalUsers: this.subscriptions.size,
      totalSubscriptions,
    };
  }
}

module.exports = new PushNotificationsService();
