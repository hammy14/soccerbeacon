'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { generatePersonSchema } from '@/lib/seo';
import Image from 'next/image';
import { ArrowLeft, Calendar, MapPin, Zap } from 'lucide-react';

interface PlayerDetail {
  id: number;
  name: string;
  position: string;
  number: number;
  nationality: string;
  date_of_birth: string;
  height: number;
  weight: number;
  photo_url?: string;
  team_id: number;
  team_name: string;
  team_logo: string;
  league_id: number;
  league_name: string;
  market_value?: number;
  market_value_currency?: string;
  contract_until?: string;
  recent_events: Array<{
    id: number;
    event_type: string;
    minute: number;
    match_date: string;
    home_team_name: string;
    away_team_name: string;
    home_score: number;
    away_score: number;
  }>;
}

interface CareerHistory {
  id: number;
  team_name: string;
  team_logo?: string;
  league_name: string;
  joined_date: string;
  left_date?: string;
  appearances: number;
  goals: number;
}

interface TransferHistory {
  id: number;
  from_team: string;
  to_team: string;
  transfer_date: string;
  transfer_fee?: number;
  transfer_fee_currency?: string;
  transfer_type: string;
}

interface PlayerStats {
  appearances: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
}

function calculateAge(dob: string): number {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function eventIcon(type: string): string {
  switch (type) {
    case 'goal': case 'penalty': return '⚽';
    case 'own_goal': return '🔴⚽';
    case 'yellow_card': return '🟨';
    case 'red_card': case 'second_yellow': return '🟥';
    case 'substitution': return '🔄';
    default: return '📋';
  }
}

export default function PlayerDetailPage() {
  const params = useParams();
  const [player, setPlayer] = useState<PlayerDetail | null>(null);
  const [careerHistory, setCareerHistory] = useState<CareerHistory[]>([]);
  const [transferHistory, setTransferHistory] = useState<TransferHistory[]>([]);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'career' | 'transfers' | 'events'>('overview');

  useEffect(() => {
    const fetchPlayer = async () => {
      try {
        setLoading(true);
        setError(null);

        const [playerRes, careerRes, transferRes, statsRes] = await Promise.all([
          api.get(`/players/${params.id}`).catch(() => ({ data: {} })),
          api.get(`/players/${params.id}/career`).catch(() => ({ data: [] })),
          api.get(`/players/${params.id}/transfers`).catch(() => ({ data: [] })),
          api.get(`/players/${params.id}/stats`).catch(() => ({ data: {} })),
        ]);

        setPlayer(playerRes.data);
        setCareerHistory(careerRes.data || []);
        setTransferHistory(transferRes.data || []);
        setStats(statsRes.data || null);
      } catch (err) {
        console.error('Error fetching player:', err);
        setError('Failed to load player details');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchPlayer();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading player details...</p>
        </div>
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container py-12">
          <Link
            href="/players"
            className="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Players
          </Link>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-red-800 dark:text-red-200">
            {error || 'Player not found'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <StructuredDataSchema data={generatePersonSchema({ name: player.name, image: player.photo_url, url: `https://soccerbeacon.com/players/${player.id}`, birthDate: (player as any).date_of_birth, nationality: player.nationality, position: player.position })} />
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-6">
        <div className="container">
          <Link
            href="/players"
            className="inline-flex items-center gap-2 text-brand-100 hover:text-white mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Players
          </Link>

          <div className="flex items-start gap-6">
            {player.photo_url ? (
              <Image
                src={player.photo_url}
                alt={player.name}
                width={128}
                height={128}
                className="h-32 w-32 rounded-lg object-cover bg-white/10"
              />
            ) : (
              <div className="h-32 w-32 rounded-lg bg-white/10 flex items-center justify-center text-4xl font-bold">
                {player.number || '?'}
              </div>
            )}

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-bold">{player.name}</h1>
                {player.number && (
                  <span className="inline-block w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold text-lg">
                    #{player.number}
                  </span>
                )}
              </div>

              <p className="text-brand-100 text-lg mb-3">{player.position}</p>

              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>{player.nationality}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>Age {calculateAge(player.date_of_birth)}</span>
                </div>
                {player.contract_until && (
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    <span>Contract until {new Date(player.contract_until).getFullYear()}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex gap-4">
                <Link href={`/teams/${player.team_id}`} className="btn btn-primary bg-white text-brand-600 hover:bg-brand-50">
                  {player.team_name}
                </Link>
                <Link href={`/leagues/${player.league_id}`} className="btn border border-white text-white hover:bg-brand-700">
                  {player.league_name}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Player Stats Cards */}
      <section className="container py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Height</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {player.height ? `${player.height} cm` : 'N/A'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Weight</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {player.weight ? `${player.weight} kg` : 'N/A'}
            </p>
          </div>

          {player.market_value && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Market Value</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {player.market_value_currency === 'EUR' ? '€' : '$'}
                {(player.market_value / 1000000).toFixed(1)}M
              </p>
            </div>
          )}

          {stats && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Goals</p>
              <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{stats.goals}</p>
            </div>
          )}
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
                onClick={() => setActiveTab('career')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'career'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Career
              </button>
              <button
                onClick={() => setActiveTab('transfers')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'transfers'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Transfers
              </button>
              <button
                onClick={() => setActiveTab('events')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'events'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Recent Events
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Player Information</h3>
                  <dl className="space-y-3">
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Nationality</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">{player.nationality}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Date of Birth</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {new Date(player.date_of_birth).toLocaleDateString()}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Age</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {calculateAge(player.date_of_birth)} years
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Height</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {player.height ? `${player.height} cm` : 'N/A'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Weight</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">
                        {player.weight ? `${player.weight} kg` : 'N/A'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Position</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">{player.position}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600 dark:text-gray-400">Jersey Number</dt>
                      <dd className="font-medium text-gray-900 dark:text-white">#{player.number}</dd>
                    </div>
                  </dl>
                </div>

                {stats && (
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Season Statistics</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Appearances</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.appearances}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Goals</p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.goals}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Assists</p>
                        <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{stats.assists}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Minutes</p>
                        <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {(stats.minutes_played / 60).toFixed(0)}h
                        </p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Yellow Cards</p>
                        <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.yellow_cards}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Red Cards</p>
                        <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.red_cards}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'career' && (
              <div>
                {careerHistory.length > 0 ? (
                  <div className="space-y-4">
                    {careerHistory.map((career) => (
                      <div key={career.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-start gap-4">
                          {career.team_logo && (
                            <img
                              src={career.team_logo}
                              alt={career.team_name}
                              className="h-12 w-12 object-contain"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 dark:text-white">{career.team_name}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{career.league_name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              {new Date(career.joined_date).getFullYear()}
                              {career.left_date ? ` - ${new Date(career.left_date).getFullYear()}` : ' - Present'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {career.appearances} apps
                            </p>
                            <p className="text-sm text-green-600 dark:text-green-400">
                              {career.goals} goals
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No career history available</p>
                )}
              </div>
            )}

            {activeTab === 'transfers' && (
              <div>
                {transferHistory.length > 0 ? (
                  <div className="space-y-4">
                    {transferHistory.map((transfer) => (
                      <div key={transfer.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {new Date(transfer.transfer_date).toLocaleDateString()}
                          </p>
                          <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200">
                            {transfer.transfer_type}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1 text-right">
                            <p className="font-semibold text-gray-900 dark:text-white">{transfer.from_team}</p>
                          </div>
                          <div className="text-gray-400">→</div>
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900 dark:text-white">{transfer.to_team}</p>
                          </div>
                        </div>
                        {transfer.transfer_fee && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                            Fee: {transfer.transfer_fee_currency === 'EUR' ? '€' : '$'}
                            {(transfer.transfer_fee / 1000000).toFixed(1)}M
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No transfer history available</p>
                )}
              </div>
            )}

            {activeTab === 'events' && (
              <div>
                {player.recent_events.length > 0 ? (
                  <div className="space-y-3">
                    {player.recent_events.map((event) => (
                      <div key={event.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-2xl">{eventIcon(event.event_type)}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {event.home_team_name} {event.home_score} - {event.away_score} {event.away_team_name}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {event.event_type.replace(/_/g, ' ')} · {event.minute}' · {new Date(event.match_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No recent events</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
