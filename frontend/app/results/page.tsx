'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Trophy } from 'lucide-react';

interface Match {
  id: number;
  home_team_name: string;
  away_team_name: string;
  home_team_logo?: string;
  away_team_logo?: string;
  match_date: string;
  status: string;
  home_score?: number;
  away_score?: number;
  league_name?: string;
  league_id?: number;
  stadium_name?: string;
}

interface League {
  id: number;
  name: string;
}

export default function ResultsPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedLeague, setSelectedLeague] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'oldest'>('recent');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const params: Record<string, string> = {
          status: 'finished',
          limit: '100',
        };

        if (selectedLeague) params.league_id = selectedLeague;
        if (selectedDate) params.date = selectedDate;

        const [matchesRes, leaguesRes] = await Promise.all([
          api.get('/matches', { params }).catch(() => ({ data: [] })),
          api.get('/leagues').catch(() => ({ data: [] })),
        ]);

        let matchesData = matchesRes.data.matches || matchesRes.data || [];
        
        // Sort by date
        matchesData = matchesData.sort((a: Match, b: Match) => {
          const dateA = new Date(a.match_date).getTime();
          const dateB = new Date(b.match_date).getTime();
          return sortBy === 'recent' ? dateB - dateA : dateA - dateB;
        });

        setMatches(matchesData);
        setLeagues(leaguesRes.data?.data ?? leaguesRes.data ?? []);
        setCurrentPage(1);
      } catch (err) {
        console.error('Error fetching results:', err);
        setError('Failed to load results');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedLeague, selectedDate, sortBy]);

  // Pagination
  const totalPages = Math.ceil(matches.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedMatches = matches.slice(startIndex, startIndex + itemsPerPage);

  // Group matches by date
  const matchesByDate = paginatedMatches.reduce((acc: Record<string, Match[]>, match) => {
    const date = new Date(match.match_date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(match);
    return acc;
  }, {});

  const sortedDates = Object.keys(matchesByDate).sort((a, b) => {
    const dateA = new Date(a).getTime();
    const dateB = new Date(b).getTime();
    return sortBy === 'recent' ? dateB - dateA : dateA - dateB;
  });

  const getWinner = (match: Match) => {
    if (!match.home_score || !match.away_score) return null;
    if (match.home_score > match.away_score) return 'home';
    if (match.away_score > match.home_score) return 'away';
    return 'draw';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-6">
        <div className="container">
          <div className="flex items-center gap-3 mb-2">
            <Trophy className="w-8 h-8" />
            <h1 className="text-4xl font-bold">Match Results</h1>
          </div>
          <p className="text-brand-100">Browse completed matches and final scores</p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6">
        <div className="container">
          <div className="flex flex-wrap gap-4 items-end mb-4">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Filter by League
              </label>
              <select
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Leagues</option>
                {leagues.map((league) => (
                  <option key={league.id} value={league.id}>
                    {league.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Filter by Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'oldest')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="recent">Most Recent</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {(selectedLeague || selectedDate) && (
            <button
              onClick={() => {
                setSelectedLeague('');
                setSelectedDate('');
              }}
              className="text-sm text-brand-600 dark:text-brand-400 hover:underline"
            >
              Clear Filters
            </button>
          )}
        </div>
      </section>

      {/* Content */}
      <section className="container py-12">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6 text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {sortedDates.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">No results found</p>
          </div>
        ) : (
          <>
            <div className="space-y-8 mb-8">
              {sortedDates.map((date) => (
                <div key={date}>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    {new Date(date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </h3>
                  <div className="space-y-3">
                    {matchesByDate[date].map((match) => {
                      const winner = getWinner(match);
                      return (
                        <Link
                          key={match.id}
                          href={`/matches/${match.id}`}
                          className="block bg-white dark:bg-gray-800 rounded-lg p-4 hover:shadow-md transition border border-gray-200 dark:border-gray-700"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                {match.league_name}
                                {match.stadium_name && ` • ${match.stadium_name}`}
                              </p>

                              <div className="flex items-center justify-between">
                                {/* Home Team */}
                                <div className="flex-1 text-right pr-4">
                                  <p className={`font-bold ${
                                    winner === 'home'
                                      ? 'text-green-600 dark:text-green-400'
                                      : winner === 'draw'
                                      ? 'text-gray-900 dark:text-white'
                                      : 'text-gray-600 dark:text-gray-400'
                                  }`}>
                                    {match.home_team_name}
                                  </p>
                                </div>

                                {/* Score */}
                                <div className="text-center px-4">
                                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {match.home_score} - {match.away_score}
                                  </p>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Final</p>
                                </div>

                                {/* Away Team */}
                                <div className="flex-1 text-left pl-4">
                                  <p className={`font-bold ${
                                    winner === 'away'
                                      ? 'text-green-600 dark:text-green-400'
                                      : winner === 'draw'
                                      ? 'text-gray-900 dark:text-white'
                                      : 'text-gray-600 dark:text-gray-400'
                                  }`}>
                                    {match.away_team_name}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Result Badge */}
                            <div className="ml-4">
                              {winner === 'home' && (
                                <span className="inline-block px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full text-xs font-semibold">
                                  Home Win
                                </span>
                              )}
                              {winner === 'away' && (
                                <span className="inline-block px-3 py-1 bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200 rounded-full text-xs font-semibold">
                                  Away Win
                                </span>
                              )}
                              {winner === 'draw' && (
                                <span className="inline-block px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-full text-xs font-semibold">
                                  Draw
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition ${
                      currentPage === page
                        ? 'bg-brand-600 text-white'
                        : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Next
                </button>
              </div>
            )}

            {/* Results Summary */}
            <div className="mt-8 text-center text-sm text-gray-600 dark:text-gray-400">
              Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, matches.length)} of {matches.length} results
            </div>
          </>
        )}
      </section>
    </div>
  );
}
