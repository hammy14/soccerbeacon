'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Star, Shield, Trophy } from 'lucide-react';
import api from '@/lib/api';
import Image from 'next/image';

interface Entity {
  id: number;
  name: string;
  logo_url?: string;
  country?: string;
  league_id?: number;
}
interface Favorite {
  id: number;
  entity_type: 'team' | 'league';
  entity_id: number;
  entity: Entity | null;
}

export default function FavoritesPage() {
  const router = useRouter();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      router.replace('/login');
      return;
    }
    api
      .get('/favorites')
      .then((res) => setFavorites(res.data?.favorites ?? []))
      .catch(() => setError('Could not load your favorites.'))
      .finally(() => setLoading(false));
  }, [router]);

  const unfollow = async (f: Favorite) => {
    const prev = favorites;
    setFavorites((list) => list.filter((x) => x.id !== f.id));
    try {
      await api.delete(`/favorites/${f.entity_type}/${f.entity_id}`);
    } catch {
      setFavorites(prev); // revert on failure
    }
  };

  const teams = favorites.filter((f) => f.entity_type === 'team' && f.entity);
  const leagues = favorites.filter((f) => f.entity_type === 'league' && f.entity);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-6">
        <div className="container">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Star className="w-7 h-7 fill-current" />
            My Favorites
          </h1>
          <p className="text-brand-100 mt-2">Teams and leagues you follow.</p>
        </div>
      </section>

      <section className="container py-8">
        {loading && <div className="py-12 text-center text-gray-500">Loading your favorites…</div>}
        {error && <div className="py-12 text-center text-red-600">{error}</div>}

        {!loading && !error && favorites.length === 0 && (
          <div className="py-16 text-center">
            <Star className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              You aren&apos;t following anything yet.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/teams" className="btn-primary">Browse Teams</Link>
              <Link href="/leagues" className="btn-secondary">Browse Leagues</Link>
            </div>
          </div>
        )}

        {!loading && leagues.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-brand-600" /> Leagues
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {leagues.map((f) => (
                <FavoriteCard key={f.id} href={`/leagues/${f.entity_id}`} entity={f.entity!} subtitle={f.entity!.country} onUnfollow={() => unfollow(f)} />
              ))}
            </div>
          </div>
        )}

        {!loading && teams.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-600" /> Teams
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {teams.map((f) => (
                <FavoriteCard key={f.id} href={`/teams/${f.entity_id}`} entity={f.entity!} onUnfollow={() => unfollow(f)} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function FavoriteCard({
  href,
  entity,
  subtitle,
  onUnfollow,
}: {
  href: string;
  entity: Entity;
  subtitle?: string;
  onUnfollow: () => void;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow flex items-center gap-4">
      <Link href={href} className="flex items-center gap-4 flex-1 min-w-0">
        {entity.logo_url ? (
          <Image src={entity.logo_url} alt={entity.name} width={48} height={48} className="h-12 w-12 object-contain" />
        ) : (
          <div className="h-12 w-12 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-lg">⚽</div>
        )}
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white truncate">{entity.name}</p>
          {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{subtitle}</p>}
        </div>
      </Link>
      <button
        type="button"
        onClick={onUnfollow}
        className="text-sm font-medium text-gray-500 hover:text-red-600 dark:text-gray-400 shrink-0"
        title="Unfollow"
      >
        Unfollow
      </button>
    </div>
  );
}
