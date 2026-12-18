/**
 * WebSocket Handler for Live Score Updates
 * Manages real-time connections and broadcasts live match data
 */

const liveScores = require('./liveScores');

class WebSocketHandler {
  constructor(io) {
    this.io = io;
    this.connectedClients = new Map();
    this.matchSubscriptions = new Map(); // matchId -> Set of socketIds
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`✅ Client connected: ${socket.id}`);
      this.connectedClients.set(socket.id, {
        id: socket.id,
        connectedAt: new Date(),
        subscriptions: new Set(),
      });

      // Handle client subscribing to match updates
      socket.on('subscribe:match', (matchId) => {
        this.subscribeToMatch(socket.id, matchId);
        socket.emit('subscribed', { matchId, status: 'success' });
      });

      // Handle client unsubscribing from match updates
      socket.on('unsubscribe:match', (matchId) => {
        this.unsubscribeFromMatch(socket.id, matchId);
        socket.emit('unsubscribed', { matchId, status: 'success' });
      });

      // Handle client requesting current live scores
      socket.on('request:live-scores', async () => {
        const liveScoresData = await liveScores.getLiveScores();
        socket.emit('live-scores', liveScoresData);
      });

      // Handle client requesting match details
      socket.on('request:match-details', async (matchId) => {
        const matchDetails = await liveScores.getMatchDetails(matchId);
        socket.emit('match-details', matchDetails);
      });

      // Handle client disconnect
      socket.on('disconnect', () => {
        this.handleClientDisconnect(socket.id);
        console.log(`❌ Client disconnected: ${socket.id}`);
      });

      // Handle errors
      socket.on('error', (error) => {
        console.error(`⚠️ Socket error for ${socket.id}:`, error);
      });
    });
  }

  subscribeToMatch(socketId, matchId) {
    const client = this.connectedClients.get(socketId);
    if (client) {
      client.subscriptions.add(matchId);
    }

    if (!this.matchSubscriptions.has(matchId)) {
      this.matchSubscriptions.set(matchId, new Set());
    }
    this.matchSubscriptions.get(matchId).add(socketId);
  }

  unsubscribeFromMatch(socketId, matchId) {
    const client = this.connectedClients.get(socketId);
    if (client) {
      client.subscriptions.delete(matchId);
    }

    const subscribers = this.matchSubscriptions.get(matchId);
    if (subscribers) {
      subscribers.delete(socketId);
      if (subscribers.size === 0) {
        this.matchSubscriptions.delete(matchId);
      }
    }
  }

  handleClientDisconnect(socketId) {
    const client = this.connectedClients.get(socketId);
    if (client) {
      // Unsubscribe from all matches
      client.subscriptions.forEach((matchId) => {
        this.unsubscribeFromMatch(socketId, matchId);
      });
    }
    this.connectedClients.delete(socketId);
  }

  /**
   * Broadcast live match update to all subscribed clients
   */
  broadcastMatchUpdate(matchId, updateData) {
    const subscribers = this.matchSubscriptions.get(matchId);
    if (subscribers && subscribers.size > 0) {
      subscribers.forEach((socketId) => {
        const socket = this.io.sockets.sockets.get(socketId);
        if (socket) {
          socket.emit('match:update', {
            matchId,
            ...updateData,
            timestamp: new Date(),
          });
        }
      });
    }
  }

  /**
   * Broadcast goal event
   */
  broadcastGoal(matchId, goalData) {
    this.broadcastMatchUpdate(matchId, {
      type: 'goal',
      event: goalData,
    });

    // Also broadcast to all connected clients for notifications
    this.io.emit('notification:goal', {
      matchId,
      ...goalData,
      timestamp: new Date(),
    });
  }

  /**
   * Broadcast card event (yellow/red)
   */
  broadcastCard(matchId, cardData) {
    this.broadcastMatchUpdate(matchId, {
      type: 'card',
      event: cardData,
    });
  }

  /**
   * Broadcast substitution event
   */
  broadcastSubstitution(matchId, subData) {
    this.broadcastMatchUpdate(matchId, {
      type: 'substitution',
      event: subData,
    });
  }

  /**
   * Broadcast match status change
   */
  broadcastMatchStatusChange(matchId, status) {
    this.broadcastMatchUpdate(matchId, {
      type: 'status-change',
      status,
    });
  }

  /**
   * Broadcast score update
   */
  broadcastScoreUpdate(matchId, homeScore, awayScore) {
    this.broadcastMatchUpdate(matchId, {
      type: 'score-update',
      homeScore,
      awayScore,
    });
  }

  /**
   * Get connection statistics
   */
  getStats() {
    return {
      connectedClients: this.connectedClients.size,
      activeMatches: this.matchSubscriptions.size,
      totalSubscriptions: Array.from(this.matchSubscriptions.values()).reduce(
        (sum, subs) => sum + subs.size,
        0
      ),
    };
  }
}

module.exports = WebSocketHandler;
