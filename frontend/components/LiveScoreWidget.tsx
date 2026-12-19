'use client';

import { useEffect, useState } from 'react';
import { useWebSocket } from '@/lib/useWebSocket';
import { Activity, AlertCircle } from 'lucide-react';

interface LiveMatch {
  id: number;
  home_team_name: string;
  away_team_name: string;
  home_score: number;
  away_score: number;
  status: string;
  league_name: string;
  match_date: string;
}

export default function LiveScoreWidget() {
  const { isConnected, liveScores, subscribeToMatch, requestLiveScores } = useWebSocket();
  const [displayScores, setDisplayScores] = useState<LiveMatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Request live scores on mount and when connected
  useEffect(() => {
    if (isConnected) {
      setLoading(true);
      requestLiveScores();
    }
  }, [isConnected, requestLiveScores]);

  // Update display scores when new data arrives
  useEffect(() => {
    if (liveScores.length > 0) {
      setDisplayScores(liveScores.slice(0, 5)); // Show top 5
      setLoading(false);
    }
  }, [liveScores]);

  // Subscribe to live matches
  useEffect(() => {
    displayScores.forEach((match) => {
      if (match.status === 'live') {
        subscribeToMatch(match.id);
      }
    });
  }, [displayScores, subscribeToMatch]);

  if (!isConnected) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
          <AlertCircle size={18} />
          <span className="text-sm">Connecting to live scores...</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <div className="flex items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
          <Activity size={18} className="animate-spin" />
          <span className="text-sm">Loading live scores...</span>
        </div>
      </div>
    );
  }

  if (displayScores.length === 0) {
    return (
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">No live matches at the moment</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-4">
        <Activity size={18} className="text-red-500 animate-pulse" />
        <h3 className="font-semibold text-gray-900 dark:text-white">Live Scores</h3>
        <span className="text-xs bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 px-2 py-1 rounded-full">
          {displayScores.filter((m) => m.status === 'live').length} LIVE
        </span>
      </div>

      <div className="space-y-2">
        {displayScores.map((match) => (
          <div
            key={match.id}
            className={`p-3 rounded-lg border transition-colors ${
              match.status === 'live'
                ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">{match.league_name}</span>
              <span
                className={`text-xs px-2 py-1 rounded-full font-medium ${
                  match.status === 'live'
                    ? 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                {match.status === 'live' ? '🔴 LIVE' : 'FT'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1 text-right">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {match.home_team_name}
                </p>
              </div>

              <div className="px-3 text-center">
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {match.home_score} - {match.away_score}
                </p>
              </div>

              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {match.away_team_name}
                </p>
              </div>
            </div>

            {match.status !== 'live' && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                {new Date(match.match_date).toLocaleTimeString()}
              </p>
            )}
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
        Updates in real-time • {displayScores.length} matches shown
      </p>
    </div>
  );
}
