'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface Match {
  id: number;
  home_team_name: string;
  away_team_name: string;
  home_team_logo?: string;
  away_team_logo?: string;
  match_date: string;
  status: string;
  league_name?: string;
  league_id?: number;
  stadium_name?: string;
}

interface League {
  id: number;
  name: string;
}

export default function FixturesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedLeague, setSelectedLeague] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [currentDate, setCurrentDate] = useState(new Date());

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const params: Record<string, string> = {
          status: 'scheduled',
          limit: '100',
        };

        if (selectedLeague) params.league_id = selectedLeague;
        if (selectedDate) params.date = selectedDate;

        const [matchesRes, leaguesRes] = await Promise.all([
          api.get('/matches', { params }).catch(() => ({ data: [] })),
          api.get('/leagues').catch(() => ({ data: [] })),
        ]);

        setMatches(matchesRes.data.matches || matchesRes.data || []);
        setLeagues(leaguesRes.data?.data ?? leaguesRes.data ?? []);
      } catch (err) {
        console.error('Error fetching fixtures:', err);
        setError('Failed to load fixtures');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedLeague, selectedDate]);

  // Group matches by date
  const matchesByDate = matches.reduce((acc: Record<string, Match[]>, match) => {
    const date = new Date(match.match_date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(match);
    return acc;
  }, {});

  const sortedDates = Object.keys(matchesByDate).sort();

  // Calendar view
  const getDaysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const getFirstDayOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const calendarDays = [];
  const firstDay = getFirstDayOfMonth(currentDate);
  const daysInMonth = getDaysInMonth(currentDate);

  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(i);
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading fixtures...</p>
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
            <Calendar className="w-8 h-8" />
            <h1 className="text-4xl font-bold">Upcoming Fixtures</h1>
          </div>
          <p className="text-brand-100">Browse upcoming matches from your favorite leagues</p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6">
        <div className="container">
          <div className="flex flex-wrap gap-4 items-center mb-4">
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

            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  viewMode === 'list'
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
              >
                List
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  viewMode === 'calendar'
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
              >
                Calendar
              </button>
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

        {viewMode === 'list' ? (
          // List View
          <div>
            {sortedDates.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-400">No upcoming fixtures found</p>
              </div>
            ) : (
              <div className="space-y-8">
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
                      {matchesByDate[date].map((match) => (
                        <Link
                          key={match.id}
                          href={`/matches/${match.id}`}
                          className="block bg-white dark:bg-gray-800 rounded-lg p-4 hover:shadow-md transition border border-gray-200 dark:border-gray-700"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                {match.league_name}
                                {match.stadium_name && ` • ${match.stadium_name}`}
                              </p>
                              <div className="flex items-center justify-between">
                                <div className="flex-1 text-right pr-4">
                                  <p className="font-bold text-gray-900 dark:text-white">{match.home_team_name}</p>
                                </div>
                                <div className="text-center px-4">
                                  <p className="text-gray-600 dark:text-gray-400">vs</p>
                                </div>
                                <div className="flex-1 text-left pl-4">
                                  <p className="font-bold text-gray-900 dark:text-white">{match.away_team_name}</p>
                                </div>
                              </div>
                            </div>
                            <div className="text-right ml-4">
                              <p className="text-sm font-semibold text-brand-600 dark:text-brand-400">
                                {new Date(match.match_date).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          // Calendar View
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center font-semibold text-gray-600 dark:text-gray-400 py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day, index) => {
                const dateStr = day
                  ? new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
                      .toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })
                  : null;

                const dayMatches = dateStr ? matchesByDate[dateStr] || [] : [];

                return (
                  <div
                    key={index}
                    className={`p-2 rounded-lg border ${
                      day
                        ? 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700'
                        : 'border-transparent'
                    }`}
                  >
                    {day && (
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white mb-1">{day}</p>
                        {dayMatches.length > 0 && (
                          <div className="space-y-1">
                            {dayMatches.slice(0, 2).map((match) => (
                              <Link
                                key={match.id}
                                href={`/matches/${match.id}`}
                                className="block text-xs bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200 p-1 rounded hover:bg-brand-200 dark:hover:bg-brand-800 transition truncate"
                              >
                                {match.home_team_name.substring(0, 3)} vs {match.away_team_name.substring(0, 3)}
                              </Link>
                            ))}
                            {dayMatches.length > 2 && (
                              <p className="text-xs text-gray-600 dark:text-gray-400">+{dayMatches.length - 2} more</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
