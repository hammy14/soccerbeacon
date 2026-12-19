'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Trophy, TrendingUp, Shield } from 'lucide-react';

interface TopScorer {
  id: number;
  player_name: string;
  team_name: string;
  goals: number;
  matches_played: number;
  league_name: string;
}

interface TopAssister {
  id: number;
  player_name: string;
  team_name: string;
  assists: number;
  matches_played: number;
  league_name: string;
}

interface CleanSheetLeader {
  id: number;
  player_name: string;
  team_name: string;
  clean_sheets: number;
  matches_played: number;
  league_name: string;
}

interface League {
  id: number;
  name: string;
}

interface Season {
  id: number;
  name: string;
}

export default function LeaderboardsPage() {
  const [topScorers, setTopScorers] = useState<TopScorer[]>([]);
  const [topAssisters, setTopAssisters] = useState<TopAssister[]>([]);
  const [cleanSheetLeaders, setCleanSheetLeaders] = useState<CleanSheetLeader[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState('');
  const [selectedSeason, setSelectedSeason] = useState('');
  const [activeTab, setActiveTab] = useState<'scorers' | 'assists' | 'cleansheets'>('scorers');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const params: Record<string, string> = { limit: '20' };
        if (selectedLeague) params.league_id = selectedLeague;
        if (selectedSeason) params.season_id = selectedSeason;

        const [scorersRes, assistersRes, cleanSheetsRes, leaguesRes, seasonsRes] = await Promise.all([
          api.get('/leaderboards/top-scorers', { params }).catch(() => ({ data: [] })),
          api.get('/leaderboards/top-assists', { params }).catch(() => ({ data: [] })),
          api.get('/leaderboards/clean-sheets', { params }).catch(() => ({ data: [] })),
          api.get('/leagues').catch(() => ({ data: [] })),
          api.get('/seasons').catch(() => ({ data: [] })),
        ]);

        setTopScorers(scorersRes.data || []);
        setTopAssisters(assistersRes.data || []);
        setCleanSheetLeaders(cleanSheetsRes.data || []);
        setLeagues(leaguesRes.data || []);
        setSeasons(seasonsRes.data || []);
      } catch (err) {
        console.error('Error fetching leaderboards:', err);
        setError('Failed to load leaderboards');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedLeague, selectedSeason]);

  const getMedalEmoji = (position: number) => {
    if (position === 1) return '🥇';
    if (position === 2) return '🥈';
    if (position === 3) return '🥉';
    return `${position}`;
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-purple-600 to-purple-800 dark:from-purple-900 dark:to-purple-950 text-white py-12">
        <div className="container">
          <div className="flex items-center gap-3 mb-2">
            <Trophy size={32} />
            <h1 className="text-4xl font-bold">Leaderboards</h1>
          </div>
          <p className="text-lg text-purple-100">Top performers across all leagues and competitions</p>
        </div>
      </section>

      {/* Filters Section */}
      <section className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6">
        <div className="container">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                League
              </label>
              <select
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Leagues</option>
                {leagues.map((league) => (
                  <option key={league.id} value={String(league.id)}>
                    {league.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Season
              </label>
              <select
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Seasons</option>
                {seasons.map((season) => (
                  <option key={season.id} value={String(season.id)}>
                    {season.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded m-4">
          {error}
        </div>
      )}

      {/* Tabs */}
      <section className="container py-8">
        <div className="flex gap-2 mb-8 border-b">
          {(['scorers', 'assists', 'cleansheets'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab === 'scorers' && '⚽ Top Scorers'}
              {tab === 'assists' && '🎯 Top Assists'}
              {tab === 'cleansheets' && '🛡️ Clean Sheets'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading leaderboards...</p>
          </div>
        ) : (
          <>
            {/* Top Scorers */}
            {activeTab === 'scorers' && (
              <div className="space-y-3">
                {topScorers.length === 0 ? (
                  <p className="text-center text-gray-500 dark:text-gray-400 py-8">No data available</p>
                ) : (
                  topScorers.map((scorer, index) => (
                    <Link key={scorer.id} href={`/players/${scorer.id}`}>
                      <div className="card p-4 hover:shadow-md transition cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 w-12 text-center">
                              {getMedalEmoji(index + 1)}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 dark:text-white">{scorer.player_name}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {scorer.team_name} • {scorer.league_name}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <TrendingUp size={18} className="text-green-600 dark:text-green-400" />
                              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                {scorer.goals}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {scorer.matches_played} matches
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}

            {/* Top Assists */}
            {activeTab === 'assists' && (
              <div className="space-y-3">
                {topAssisters.length === 0 ? (
                  <p className="text-center text-gray-500 dark:text-gray-400 py-8">No data available</p>
                ) : (
                  topAssisters.map((assister, index) => (
                    <Link key={assister.id} href={`/players/${assister.id}`}>
                      <div className="card p-4 hover:shadow-md transition cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 w-12 text-center">
                              {getMedalEmoji(index + 1)}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 dark:text-white">{assister.player_name}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {assister.team_name} • {assister.league_name}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <TrendingUp size={18} className="text-blue-600 dark:text-blue-400" />
                              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                {assister.assists}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {assister.matches_played} matches
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}

            {/* Clean Sheets */}
            {activeTab === 'cleansheets' && (
              <div className="space-y-3">
                {cleanSheetLeaders.length === 0 ? (
                  <p className="text-center text-gray-500 dark:text-gray-400 py-8">No data available</p>
                ) : (
                  cleanSheetLeaders.map((leader, index) => (
                    <Link key={leader.id} href={`/players/${leader.id}`}>
                      <div className="card p-4 hover:shadow-md transition cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="text-2xl font-bold text-green-600 dark:text-green-400 w-12 text-center">
                              {getMedalEmoji(index + 1)}
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900 dark:text-white">{leader.player_name}</p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {leader.team_name} • {leader.league_name}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-2">
                              <Shield size={18} className="text-green-600 dark:text-green-400" />
                              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                                {leader.clean_sheets}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {leader.matches_played} matches
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </section>

      {/* Info Section */}
      <section className="bg-gray-50 dark:bg-gray-800 py-12 mt-12">
        <div className="container">
          <h2 className="text-2xl font-bold mb-6">About Leaderboards</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card p-6">
              <div className="text-3xl mb-3">⚽</div>
              <h3 className="font-semibold mb-2">Top Scorers</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Track the best goal scorers across all leagues and seasons
              </p>
            </div>
            <div className="card p-6">
              <div className="text-3xl mb-3">🎯</div>
              <h3 className="font-semibold mb-2">Top Assists</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                See who's creating the most goal-scoring opportunities
              </p>
            </div>
            <div className="card p-6">
              <div className="text-3xl mb-3">🛡️</div>
              <h3 className="font-semibold mb-2">Clean Sheets</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Discover the best defensive players and goalkeepers
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
