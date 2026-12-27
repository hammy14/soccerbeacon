'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { generateTeamSchema } from '@/lib/seo';
import Image from 'next/image';
import { ArrowLeft, Users, Trophy, Calendar, MapPin } from 'lucide-react';
import dynamic from 'next/dynamic';
import FollowButton from '@/components/FollowButton';

// Leaflet touches window, so load the map client-side only.
const StadiumMap = dynamic(() => import('@/components/StadiumMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center text-gray-400">Loading map…</div>
  ),
});

interface Team {
  id: number;
  name: string;
  country?: string;
  city?: string;
  logo_url?: string;
  founded_year?: number;
  manager?: string;
  league_id?: number;
  stadium?: string;
  stadium_name?: string;
  stadium_capacity?: number;
  latitude?: number | null;
  longitude?: number | null;
  description?: string;
}

interface Player {
  id: number;
  name: string;
  position: string;
  number?: number;
  nationality?: string;
  date_of_birth?: string;
  photo_url?: string;
}

interface Match {
  id: number;
  home_team_id: number;
  away_team_id: number;
  home_team_name: string;
  away_team_name: string;
  match_date: string;
  status: string;
  home_score?: number;
  away_score?: number;
}

interface TeamStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  points: number;
}

export default function TeamDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [team, setTeam] = useState<Team | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'matches' | 'roster' | 'stats'>('matches');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [teamRes, playersRes, matchesRes, statsRes] = await Promise.all([
          api.get(`/teams/${id}`).catch(() => ({ data: {} })),
          api.get(`/teams/${id}/players`).catch(() => ({ data: [] })),
          api.get(`/matches?team_id=${id}&limit=10`).catch(() => ({ data: [] })),
          api.get(`/teams/${id}/stats`).catch(() => ({ data: {} })),
        ]);

        setTeam(teamRes.data.team || teamRes.data);
        setPlayers(playersRes.data || []);
        const allMatches = matchesRes.data.matches || matchesRes.data || [];
        setMatches(allMatches.filter((m: Match) => m.home_team_id === Number(id) || m.away_team_id === Number(id)));
        setStats(statsRes.data || null);
      } catch (err) {
        console.error('Error fetching team details:', err);
        setError('Failed to load team details');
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
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading team details...</p>
        </div>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container py-12">
          <Link
            href="/teams"
            className="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Teams
          </Link>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-red-800 dark:text-red-200">
            {error || 'Team not found'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <StructuredDataSchema data={generateTeamSchema({ name: team.name, image: team.logo_url, description: team.description, url: `https://soccerbeacon.com/teams/${team.id}`, founded: team.founded_year ? String(team.founded_year) : undefined, location: team.city })} />
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-6">
        <div className="container">
          <Link
            href="/teams"
            className="inline-flex items-center gap-2 text-brand-100 hover:text-white mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Teams
          </Link>
          <div className="flex items-start gap-6">
            {team.logo_url && (
              <Image
                src={team.logo_url}
                alt={team.name}
                width={96}
                height={96}
                className="h-24 w-24 object-contain bg-white/10 rounded-lg p-2"
              />
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-4xl font-bold mb-2">{team.name}</h1>
                <FollowButton entityType="team" entityId={team.id} />
              </div>
              {team.city && (
                <p className="text-brand-100 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {team.city}, {team.country}
                </p>
              )}
              {team.founded_year && (
                <p className="text-brand-100 flex items-center gap-2 mt-1">
                  <Calendar className="w-4 h-4" />
                  Founded {team.founded_year}
                </p>
              )}
              {team.manager && (
                <p className="text-brand-100 flex items-center gap-2 mt-1">
                  <Users className="w-4 h-4" />
                  Manager: {team.manager}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stadium location map (Leaflet / OpenStreetMap) */}
      {team.latitude != null && team.longitude != null && (
        <section className="container pt-8">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-600" /> Stadium Location
          </h2>
          <div className="h-72 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shadow">
            <StadiumMap lat={Number(team.latitude)} lng={Number(team.longitude)} label={team.stadium || team.stadium_name || team.name} />
          </div>
        </section>
      )}

      {/* Team Info Cards */}
      <section className="container py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(team.stadium_name || team.stadium) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Stadium</p>
              <p className="font-bold text-gray-900 dark:text-white">{team.stadium_name || team.stadium}</p>
              {team.stadium_capacity && (
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  Capacity: {team.stadium_capacity.toLocaleString()}
                </p>
              )}
            </div>
          )}

          {stats && (
            <>
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Matches Played</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.played}</p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Points</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.points}</p>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Goal Difference</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.goals_for - stats.goals_against}
                </p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Team Description */}
      {team.description && (
        <section className="container py-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">About</h2>
            <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{team.description}</p>
          </div>
        </section>
      )}

      {/* Tabs */}
      <section className="container py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex">
              <button
                onClick={() => setActiveTab('matches')}
                className={`flex-1 px-6 py-4 font-semibold transition flex items-center justify-center gap-2 ${
                  activeTab === 'matches'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Trophy className="w-4 h-4" />
                Matches ({matches.length})
              </button>
              <button
                onClick={() => setActiveTab('roster')}
                className={`flex-1 px-6 py-4 font-semibold transition flex items-center justify-center gap-2 ${
                  activeTab === 'roster'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                Roster ({players.length})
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
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'matches' && (
              <div>
                {matches.length > 0 ? (
                  <div className="space-y-4">
                    {matches.map((match) => (
                      <Link key={match.id} href={`/matches/${match.id}`}>
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition cursor-pointer">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {new Date(match.match_date).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                            <span className={`text-xs font-semibold px-2 py-1 rounded ${
                              match.status === 'live'
                                ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                                : match.status === 'finished'
                                ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                            }`}>
                              {match.status === 'live' ? '🔴 LIVE' : match.status === 'finished' ? 'Finished' : 'Upcoming'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex-1 text-right pr-4">
                              <p className="font-bold text-gray-900 dark:text-white">{match.home_team_name}</p>
                            </div>
                            <div className="text-center px-4">
                              {match.status === 'finished' || match.status === 'live' ? (
                                <div className="text-2xl font-bold text-gray-900 dark:text-white">
                                  {match.home_score} - {match.away_score}
                                </div>
                              ) : (
                                <div className="text-gray-600 dark:text-gray-400">vs</div>
                              )}
                            </div>
                            <div className="flex-1 text-left pl-4">
                              <p className="font-bold text-gray-900 dark:text-white">{match.away_team_name}</p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No matches available</p>
                )}
              </div>
            )}

            {activeTab === 'roster' && (
              <div>
                {players.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {players.map((player) => (
                      <Link key={player.id} href={`/players/${player.id}`}>
                        <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition cursor-pointer">
                          <div className="flex items-start gap-3">
                            {player.photo_url && (
                              <img
                                src={player.photo_url}
                                alt={player.name}
                                className="h-12 w-12 rounded-full object-cover"
                              />
                            )}
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                {player.number && (
                                  <span className="inline-block w-6 h-6 bg-brand-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                                    {player.number}
                                  </span>
                                )}
                                <h4 className="font-semibold text-gray-900 dark:text-white">
                                  {player.name}
                                </h4>
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {player.position}
                              </p>
                              {player.nationality && (
                                <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                  {player.nationality}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No players available</p>
                )}
              </div>
            )}

            {activeTab === 'stats' && stats && (
              <div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Wins</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.won}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Draws</p>
                    <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.drawn}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Losses</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.lost}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Goals For</p>
                    <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{stats.goals_for}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Goals Against</p>
                    <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.goals_against}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Goal Difference</p>
                    <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {stats.goals_for - stats.goals_against}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
