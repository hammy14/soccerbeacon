'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import Image from 'next/image';

interface Team {
  id: number;
  name: string;
  league_id: number;
  league_name?: string;
  city?: string;
  stadium?: string;
  manager?: string;
  founded_year?: number;
  logo_url?: string;
}

interface League {
  id: number;
  name: string;
  country: string;
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teamsRes, leaguesRes] = await Promise.all([
          api.get('/teams'),
          api.get('/leagues'),
        ]);
        setTeams(teamsRes.data.teams || teamsRes.data);
        setLeagues(leaguesRes.data?.data ?? leaguesRes.data ?? []);
      } catch (err) {
        setError('Failed to load teams');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = selectedLeague
    ? teams.filter(t => String(t.league_id) === selectedLeague)
    : teams;

  if (loading) return <div className="container py-12 text-center">Loading teams...</div>;
  if (error) return <div className="container py-12 text-center text-red-600">{error}</div>;

  return (
    <div>
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-2">Teams</h1>
          <p className="text-lg text-brand-100">{teams.length} clubs across {leagues.length} leagues</p>
        </div>
      </section>

      <section className="container py-8">
        <div className="flex gap-3 flex-wrap mb-8">
          <button
            onClick={() => setSelectedLeague('')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${!selectedLeague ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}
          >
            All Leagues
          </button>
          {leagues.map(l => (
            <button
              key={l.id}
              onClick={() => setSelectedLeague(String(l.id))}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedLeague === String(l.id) ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}
            >
              {l.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map(team => (
            <Link key={team.id} href={`/teams/${team.id}`} className="block h-full">
              <div className="h-full flex flex-col border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 p-5 cursor-pointer hover:shadow-lg hover:border-brand-300 dark:hover:border-brand-700 transition">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-full bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {team.logo_url ? (
                      <Image
                        src={team.logo_url}
                        alt={team.name}
                        width={32}
                        height={32}
                        className="w-8 h-8 object-contain"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                      />
                    ) : (
                      <span className="text-lg">⚽</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm leading-tight truncate">{team.name}</h3>
                    {team.city && <p className="text-xs text-gray-500 truncate">{team.city}</p>}
                  </div>
                </div>
                <div className="mt-auto space-y-1">
                  {team.stadium && <p className="text-xs text-gray-500 truncate">🏟 {team.stadium}</p>}
                  {team.manager && <p className="text-xs text-gray-500 truncate">👔 {team.manager}</p>}
                  {team.founded_year && <p className="text-xs text-gray-400">Est. {team.founded_year}</p>}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="text-center text-gray-500 py-12">No teams found.</p>
        )}
      </section>
    </div>
  );
}
