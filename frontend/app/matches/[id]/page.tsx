'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { generateEventSchema } from '@/lib/seo';
import { ArrowLeft, Clock, MapPin, Users } from 'lucide-react';

interface Match {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_team_name: string;
  away_team_name: string;
  home_team_logo?: string;
  away_team_logo?: string;
  match_date: string;
  status: string;
  home_score?: number;
  away_score?: number;
  league_id?: number;
  league_name?: string;
  stadium_name?: string;
  referee?: string;
  attendance?: number;
}

interface Player {
  id: number;
  name: string;
  position: string;
  number: number;
  photo_url?: string;
}

interface Lineup {
  team_id: number;
  team_name: string;
  formation: string;
  players: Player[];
}

interface MatchEvent {
  id: number;
  minute: number;
  type: string;
  player_name: string;
  team_name: string;
  description?: string;
}

interface MatchStats {
  home_team: {
    possession: number;
    shots: number;
    shots_on_target: number;
    passes: number;
    tackles: number;
    fouls: number;
  };
  away_team: {
    possession: number;
    shots: number;
    shots_on_target: number;
    passes: number;
    tackles: number;
    fouls: number;
  };
}

interface H2HMatch {
  id: number;
  home_team_name: string;
  away_team_name: string;
  home_score: number;
  away_score: number;
  match_date: string;
}

export default function MatchDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [match, setMatch] = useState<Match | null>(null);
  const [lineups, setLineups] = useState<Lineup[]>([]);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [h2h, setH2h] = useState<H2HMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'lineups' | 'events' | 'stats' | 'h2h'>('overview');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [matchRes, lineupsRes, eventsRes, statsRes, h2hRes] = await Promise.all([
          api.get(`/matches/${id}`).catch(() => ({ data: {} })),
          api.get(`/matches/${id}/lineups`).catch(() => ({ data: [] })),
          api.get(`/matches/${id}/events`).catch(() => ({ data: [] })),
          api.get(`/matches/${id}/statistics`).catch(() => ({ data: null })),
          api.get(`/matches/${id}/h2h`).catch(() => ({ data: [] })),
        ]);

        setMatch(matchRes.data);
        setLineups(lineupsRes.data || []);
        setEvents(eventsRes.data || []);
        setStats(statsRes.data || null);
        setH2h(h2hRes.data || []);
      } catch (err) {
        console.error('Error fetching match details:', err);
        setError('Failed to load match details');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchData();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading match details...</p>
        </div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container py-12">
          <Link
            href="/matches"
            className="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Matches
          </Link>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-red-800 dark:text-red-200">
            {error || 'Match not found'}
          </div>
        </div>
      </div>
    );
  }

  const isLive = match.status === 'live';
  const isFinished = match.status === 'finished';
  const matchDateTime = new Date(match.match_date);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <StructuredDataSchema data={generateEventSchema({ name: `${match.home_team_name} vs ${match.away_team_name}`, startDate: match.match_date, homeTeam: match.home_team_name, awayTeam: match.away_team_name, url: `https://soccerbeacon.com/matches/${match.id}`, location: (match as any).venue })} />
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-6">
        <div className="container">
          <Link
            href="/matches"
            className="inline-flex items-center gap-2 text-brand-100 hover:text-white mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Matches
          </Link>

          {/* Match Score */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                {match.home_team_logo && (
                  <img src={match.home_team_logo} alt={match.home_team_name} className="h-16 w-16 object-contain" />
                )}
                <div>
                  <h1 className="text-3xl font-bold">{match.home_team_name}</h1>
                </div>
              </div>
            </div>

            <div className="text-center px-8">
              {isFinished || isLive ? (
                <div>
                  <div className="text-5xl font-bold mb-2">
                    {match.home_score} - {match.away_score}
                  </div>
                  <div className={`text-lg font-semibold ${isLive ? 'text-red-300' : 'text-brand-100'}`}>
                    {isLive ? '🔴 LIVE' : 'Final'}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-2xl font-bold mb-2">vs</div>
                  <div className="text-brand-100">
                    {matchDateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 text-right">
              <div className="flex items-center justify-end gap-4">
                <div>
                  <h1 className="text-3xl font-bold">{match.away_team_name}</h1>
                </div>
                {match.away_team_logo && (
                  <img src={match.away_team_logo} alt={match.away_team_name} className="h-16 w-16 object-contain" />
                )}
              </div>
            </div>
          </div>

          {/* Match Info */}
          <div className="flex flex-wrap gap-6 text-sm text-brand-100">
            {match.league_name && (
              <div className="flex items-center gap-2">
                <span>{match.league_name}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>{matchDateTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
            {match.stadium_name && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{match.stadium_name}</span>
              </div>
            )}
            {match.attendance && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>{match.attendance.toLocaleString()} attendance</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="container py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'overview'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('lineups')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'lineups'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Lineups
              </button>
              <button
                onClick={() => setActiveTab('events')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'events'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Events ({events.length})
              </button>
              {stats && (
                <button
                  onClick={() => setActiveTab('stats')}
                  className={`flex-1 px-6 py-4 font-semibold transition ${
                    activeTab === 'stats'
                      ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Statistics
                </button>
              )}
              {h2h.length > 0 && (
                <button
                  onClick={() => setActiveTab('h2h')}
                  className={`flex-1 px-6 py-4 font-semibold transition ${
                    activeTab === 'h2h'
                      ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  H2H
                </button>
              )}
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Match Information</h3>
                  <dl className="space-y-3">
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Date</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {matchDateTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Time</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {matchDateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </dd>
                    </div>
                    {match.league_name && (
                      <div className="flex justify-between">
                        <dt className="text-gray-600 dark:text-gray-400">League</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">{match.league_name}</dd>
                      </div>
                    )}
                    {match.stadium_name && (
                      <div className="flex justify-between">
                        <dt className="text-gray-600 dark:text-gray-400">Stadium</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">{match.stadium_name}</dd>
                      </div>
                    )}
                    {match.referee && (
                      <div className="flex justify-between">
                        <dt className="text-gray-600 dark:text-gray-400">Referee</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">{match.referee}</dd>
                      </div>
                    )}
                    {match.attendance && (
                      <div className="flex justify-between">
                        <dt className="text-gray-600 dark:text-gray-400">Attendance</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">{match.attendance.toLocaleString()}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Teams</h3>
                  <div className="space-y-3">
                    <Link href={`/teams/${match.home_team_id}`} className="block p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                      <p className="font-semibold text-gray-900 dark:text-white">{match.home_team_name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Home Team</p>
                    </Link>
                    <Link href={`/teams/${match.away_team_id}`} className="block p-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                      <p className="font-semibold text-gray-900 dark:text-white">{match.away_team_name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Away Team</p>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'lineups' && (
              <div>
                {lineups.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {lineups.map((lineup) => (
                      <div key={lineup.team_id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="mb-4">
                          <h4 className="font-bold text-gray-900 dark:text-white">{lineup.team_name}</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Formation: {lineup.formation}</p>
                        </div>
                        <div className="space-y-2">
                          {lineup.players.map((player) => (
                            <Link key={player.id} href={`/players/${player.id}`} className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded transition">
                              {player.photo_url && (
                                <img src={player.photo_url} alt={player.name} className="h-8 w-8 rounded-full object-cover" />
                              )}
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{player.name}</p>
                                <p className="text-xs text-gray-600 dark:text-gray-400">{player.position}</p>
                              </div>
                              <span className="inline-block w-6 h-6 bg-brand-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                                {player.number}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">Lineups not available</p>
                )}
              </div>
            )}

            {activeTab === 'events' && (
              <div>
                {events.length > 0 ? (
                  <div className="space-y-3">
                    {events.map((event) => (
                      <div key={event.id} className="flex items-start gap-4 p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                        <div className="text-2xl flex-shrink-0">
                          {event.type === 'goal' || event.type === 'penalty' ? '⚽' : 
                           event.type === 'yellow_card' ? '🟨' :
                           event.type === 'red_card' ? '🟥' :
                           event.type === 'substitution' ? '🔄' : '📋'}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white">{event.player_name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{event.team_name}</p>
                          {event.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{event.description}</p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-bold text-gray-900 dark:text-white">{event.minute}'</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{event.type.replace(/_/g, ' ')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No events recorded</p>
                )}
              </div>
            )}

            {activeTab === 'stats' && stats && (
              <div>
                <div className="space-y-6">
                  {[
                    { label: 'Possession', home: stats.home_team.possession, away: stats.away_team.possession, unit: '%' },
                    { label: 'Shots', home: stats.home_team.shots, away: stats.away_team.shots, unit: '' },
                    { label: 'Shots on Target', home: stats.home_team.shots_on_target, away: stats.away_team.shots_on_target, unit: '' },
                    { label: 'Passes', home: stats.home_team.passes, away: stats.away_team.passes, unit: '' },
                    { label: 'Tackles', home: stats.home_team.tackles, away: stats.away_team.tackles, unit: '' },
                    { label: 'Fouls', home: stats.home_team.fouls, away: stats.away_team.fouls, unit: '' },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{stat.label}</p>
                      <div className="flex items-center gap-4">
                        <div className="flex-1 text-right">
                          <p className="font-bold text-gray-900 dark:text-white">{stat.home}{stat.unit}</p>
                        </div>
                        <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-600"
                            style={{ width: `${(stat.home / (stat.home + stat.away)) * 100}%` }}
                          ></div>
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-gray-900 dark:text-white">{stat.away}{stat.unit}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'h2h' && (
              <div>
                {h2h.length > 0 ? (
                  <div className="space-y-3">
                    {h2h.map((m) => (
                      <div key={m.id} className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                        <div className="flex-1 text-right pr-4">
                          <p className="font-semibold text-gray-900 dark:text-white">{m.home_team_name}</p>
                        </div>
                        <div className="text-center px-4">
                          <p className="text-lg font-bold text-gray-900 dark:text-white">{m.home_score} - {m.away_score}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {new Date(m.match_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex-1 text-left pl-4">
                          <p className="font-semibold text-gray-900 dark:text-white">{m.away_team_name}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No head-to-head history available</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
