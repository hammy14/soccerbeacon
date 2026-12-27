'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import Image from 'next/image';

interface Player {
  id: number;
  name: string;
  position: string;
  nationality: string;
  number: number;
  team_name: string;
  team_logo: string;
  league_name: string;
  photo_url?: string;
}

const PAGE_SIZE = 24;

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Raw input vs the debounced value actually sent to the API.
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState('');

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Any filter change resets to page 1.
  useEffect(() => {
    setPage(1);
  }, [search, position]);

  useEffect(() => {
    let active = true;
    const fetchPlayers = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (position) params.set('position', position);
        params.set('page', String(page));
        params.set('limit', String(PAGE_SIZE));
        const response = await api.get(`/players?${params.toString()}`);
        if (!active) return;
        setPlayers(response.data.players ?? []);
        setTotal(response.data.total ?? 0);
      } catch (err) {
        if (!active) return;
        console.error('Error fetching players:', err);
        setError('Failed to load players. Please try again.');
        setPlayers([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchPlayers();
    return () => {
      active = false;
    };
  }, [search, position, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-4">Players</h1>
          <p className="text-lg">Browse players across all leagues</p>
        </div>
      </section>

      <section className="container py-8">
        <div className="flex flex-wrap gap-4 mb-4">
          <input
            type="text"
            placeholder="Search players..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="px-4 py-2 border rounded-lg flex-1 min-w-[200px]"
          />
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="">All Positions</option>
            <option value="Goalkeeper">Goalkeeper</option>
            <option value="Defender">Defender</option>
            <option value="Midfielder">Midfielder</option>
            <option value="Forward">Forward</option>
          </select>
        </div>

        {!loading && !error && (
          <p className="text-sm text-gray-500 mb-6">
            {total.toLocaleString()} player{total === 1 ? '' : 's'}
            {total > 0 && ` · page ${page} of ${totalPages}`}
          </p>
        )}

        {loading ? (
          <div className="text-center py-12">Loading players...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-600">{error}</div>
        ) : players.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No players found.</div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {players.map((player) => {
                const initials = player.name
                  .split(' ')
                  .map((p) => p[0])
                  .filter(Boolean)
                  .slice(0, 2)
                  .join('')
                  .toUpperCase();
                return (
                <Link key={player.id} href={`/players/${player.id}`} className="block h-full">
                  <div className="h-full flex items-center gap-4 p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-lg hover:border-brand-300 dark:hover:border-brand-700 transition cursor-pointer">
                    <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-900/40 flex items-center justify-center text-sm font-bold text-brand-700 dark:text-brand-300 flex-shrink-0 overflow-hidden">
                      {player.photo_url ? (
                        <Image src={player.photo_url} alt={player.name} width={48} height={48} className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        initials || '?'
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold truncate">{player.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {player.position && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200">
                            {player.position}
                          </span>
                        )}
                        {player.number != null && (
                          <span className="text-xs text-gray-400">#{player.number}</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate mt-1">{player.team_name}</p>
                      {player.nationality && <p className="text-xs text-gray-400 truncate">{player.nationality}</p>}
                    </div>
                  </div>
                </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-10">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
