'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import api from '@/lib/api';

interface Stats {
  totalLeagues: number;
  totalTeams: number;
  totalMatches: number;
  totalArticles: number;
}

export default function AdminPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is authenticated and is admin
    if (!user || user.role !== 'admin') {
      router.push('/login');
      return;
    }

    const fetchStats = async () => {
      try {
        const [leaguesRes, teamsRes, matchesRes, articlesRes] = await Promise.all([
          api.get('/leagues?limit=1'),
          api.get('/teams?limit=1'),
          api.get('/matches?limit=1'),
          api.get('/articles?limit=1'),
        ]);

        // Read the real row count from pagination.total (falls back to any
        // wrapper array length) rather than the length of a 1-row page.
        const total = (r: any, key: string) =>
          r.data?.pagination?.total ?? r.data?.total ??
          (Array.isArray(r.data) ? r.data.length : r.data?.[key]?.length ?? 0);

        setStats({
          totalLeagues: total(leaguesRes, 'data'),
          totalTeams: total(teamsRes, 'teams'),
          totalMatches: total(matchesRes, 'matches'),
          totalArticles: total(articlesRes, 'articles'),
        });
      } catch (err) {
        console.error('Error fetching stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user, router]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="container py-12">
        <div className="text-center text-red-600">
          You do not have permission to access this page.
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-brand-200">Welcome, {user.email}</p>
        </div>
      </section>

      {/* Dashboard Content */}
      <section className="container py-16">
        {loading ? (
          <div className="text-center">Loading dashboard...</div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              <div className="card p-6 text-center">
                <div className="text-4xl font-bold text-brand-600 mb-2">
                  {stats?.totalLeagues || 0}
                </div>
                <p className="text-gray-600 dark:text-gray-400">Leagues</p>
              </div>
              <div className="card p-6 text-center">
                <div className="text-4xl font-bold text-brand-600 mb-2">
                  {stats?.totalTeams || 0}
                </div>
                <p className="text-gray-600 dark:text-gray-400">Teams</p>
              </div>
              <div className="card p-6 text-center">
                <div className="text-4xl font-bold text-brand-600 mb-2">
                  {stats?.totalMatches || 0}
                </div>
                <p className="text-gray-600 dark:text-gray-400">Matches</p>
              </div>
              <div className="card p-6 text-center">
                <div className="text-4xl font-bold text-brand-600 mb-2">
                  {stats?.totalArticles || 0}
                </div>
                <p className="text-gray-600 dark:text-gray-400">Articles</p>
              </div>
            </div>

            {/* Manage in Denick — content/CRUD lives in the Denick admin portal */}
            <div className="card p-8 mb-8">
              <h2 className="text-2xl font-bold mb-2">Manage Content</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Leagues, teams, players and articles are managed in the Denick admin portal.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ['Manage Leagues', 'https://denick.com/pp/leagues'],
                  ['Manage Teams', 'https://denick.com/pp/teams'],
                  ['Manage Players', 'https://denick.com/pp/players'],
                  ['Manage Articles', 'https://denick.com/pp/articles'],
                ].map(([label, href]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    {label} ↗
                  </a>
                ))}
              </div>
            </div>

            {/* View the public site */}
            <div className="card p-8">
              <h2 className="text-2xl font-bold mb-6">View Public Pages</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/leagues" className="btn btn-secondary">View Leagues</Link>
                <Link href="/teams" className="btn btn-secondary">View Teams</Link>
                <Link href="/matches" className="btn btn-secondary">View Matches</Link>
                <Link href="/articles" className="btn btn-secondary">View Articles</Link>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
