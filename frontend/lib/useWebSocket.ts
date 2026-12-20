/**
 * WebSocket Hook for Live Score Updates
 * Manages real-time connection to backend WebSocket server
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import io, { Socket } from 'socket.io-client';

interface UseWebSocketOptions {
  url?: string;
  autoConnect?: boolean;
}

interface MatchUpdate {
  matchId: number;
  type: 'goal' | 'card' | 'substitution' | 'status-change' | 'score-update';
  event?: any;
  status?: string;
  homeScore?: number;
  awayScore?: number;
  timestamp: string;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const {
    // Same-origin in production (NEXT_PUBLIC_API_URL is baked to https://soccerbeacon.com
    // at build time); nginx routes /socket.io straight to the Node backend. Falls back to
    // the local backend in dev.
    url = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002',
    autoConnect = true,
  } = options;

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [matchUpdates, setMatchUpdates] = useState<MatchUpdate[]>([]);
  const [liveScores, setLiveScores] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Initialize WebSocket connection
  useEffect(() => {
    if (!autoConnect) return;

    socketRef.current = io(url, {
      // Prefer a native WebSocket; fall back to HTTP long-polling if the upgrade fails.
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);
    });

    socketRef.current.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setIsConnected(false);
    });

    // Listen for match updates
    socketRef.current.on('match:update', (update: MatchUpdate) => {
      console.log('📊 Match update received:', update);
      setMatchUpdates((prev) => [update, ...prev.slice(0, 49)]);
    });

    // Listen for live scores
    socketRef.current.on('live-scores', (scores: any[]) => {
      console.log('⚽ Live scores received:', scores);
      setLiveScores(scores);
    });

    // Listen for notifications
    socketRef.current.on('notification:goal', (notification: any) => {
      console.log('🎉 Goal notification:', notification);
      setNotifications((prev) => [notification, ...prev.slice(0, 9)]);
      
      // Show browser notification if available
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`⚽ GOAL! ${notification.playerName}`, {
          body: `${notification.homeTeamName} vs ${notification.awayTeamName}`,
          icon: '/soccer-icon.png',
        });
      }
    });

    // Listen for subscription confirmations
    socketRef.current.on('subscribed', (data: any) => {
      console.log('✅ Subscribed to match:', data.matchId);
    });

    socketRef.current.on('unsubscribed', (data: any) => {
      console.log('❌ Unsubscribed from match:', data.matchId);
    });

    // Listen for errors
    socketRef.current.on('error', (error: any) => {
      console.error('⚠️ WebSocket error:', error);
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [url, autoConnect]);

  // Subscribe to a specific match
  const subscribeToMatch = useCallback((matchId: number) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('subscribe:match', matchId);
    }
  }, []);

  // Unsubscribe from a specific match
  const unsubscribeFromMatch = useCallback((matchId: number) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('unsubscribe:match', matchId);
    }
  }, []);

  // Request live scores
  const requestLiveScores = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('request:live-scores');
    }
  }, []);

  // Request match details
  const requestMatchDetails = useCallback((matchId: number) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('request:match-details', matchId);
    }
  }, []);

  return {
    isConnected,
    matchUpdates,
    liveScores,
    notifications,
    subscribeToMatch,
    unsubscribeFromMatch,
    requestLiveScores,
    requestMatchDetails,
    socket: socketRef.current,
  };
}
