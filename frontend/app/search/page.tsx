'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { SkeletonRow } from '@/components/Skeleton';

interface SearchResult {
  type: 'team' | 'player' | 'article' | 'league';
  id: number;
  name: string;
  subtitle?: string;
  url: string;
}

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = useCallback(async (q: string) => {
    if (!q || q.length < 2) { setResults([]); setSearched(false); return; }
    setLoading(true);
    setSearched(true);

    try {
      // Search across multiple endpoints in parallel
      const [teamsRes, playersRes, articlesRes, leaguesRes] = await Promise.allSettled([
        api.get(`/teams?search=${encodeURIComponent(q)}&limit=10`),
        api.get(`/players?search=${encodeURIComponent(q)}&limit=10`),
        api.get(`/articles?search=${encodeURIComponent(q)}&limit=10`),
        api.get('/leagues'),
      ]);

      const combined: SearchResult[] = [];

      // Leagues (filter client-side)
      if (leaguesRes.status === 'fulfilled') {
        const leagues = leaguesRes.value.data || [];
        leagues
          .filter((l: any) => l.name.toLowerCase().includes(q.toLowerCase()))
          .slice(0, 5)
          .forEach((l: any) => combined.push({ type: 'league', id: l.id, name: l.name, subtitle: l.country, url: `/leagues/${l.id}` }));
      }

      // Teams
      if (teamsRes.status === 'fulfilled') {
        const teams = (teamsRes.value.data.teams || teamsRes.value.data || []);
        teams.slice(0, 8).forEach((t: any) => combined.push({ type: 'team', id: t.id, name: t.name, subtitle: t.league_name || t.city, url: `/teams/${t.id}` }));
      }

      // Players
      if (playersRes.status === 'fulfilled') {
        const players = (playersRes.value.data.players || []);
        players.slice(0, 8).forEach((p: any) => combined.push({ type: 'player', id: p.id, name: p.name, subtitle: `${p.position || ''} · ${p.team_name || ''}`, url: `/players/${p.id}` }));
      }

      // Articles
      if (articlesRes.status === 'fulfilled') {
        const articles = (articlesRes.value.data.articles || articlesRes.value.data || []);
        articles.slice(0, 5).forEach((a: any) => combined.push({ type: 'article', id: a.id, name: a.title, subtitle: a.excerpt?.slice(0, 80), url: `/articles/${a.slug || a.id}` }));
      }

      setResults(combined);
    } catch (err) {
      console.error('Search error:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search on initial load if query param exists
  useEffect(() => {
    if (initialQuery) search(initialQuery);
  }, [initialQuery, search]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => { if (query.length >= 2) search(query); }, 400);
    return () => clearTimeout(timer);
  }, [query, search]);

  const typeIcon: Record<string, string> = { league: '🏆', team: '👕', player: '🧑', article: '📰' };
  const typeLabel: Record<string, string> = { league: 'League', team: 'Team', player: 'Player', article: 'Article' };

  return (
    <div>
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-6">Search</h1>
          <div className="max-w-2xl">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search leagues, teams, players, articles..."
              className="w-full px-5 py-3 rounded-lg text-gray-900 text-lg focus:ring-2 focus:ring-brand-300 focus:outline-none"
              autoFocus
            />
          </div>
        </div>
      </section>

      <section className="container py-8">
        {loading ? (
          <div className="max-w-2xl space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : results.length > 0 ? (
          <div className="max-w-2xl">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{results.length} result{results.length !== 1 ? 's' : ''} for &ldquo;{query}&rdquo;</p>
            <div className="space-y-2">
              {results.map((result, i) => (
                <Link key={`${result.type}-${result.id}-${i}`} href={result.url}>
                  <div className="card p-4 flex items-center gap-4 cursor-pointer hover:shadow-lg transition-shadow">
                    <span className="text-xl flex-shrink-0">{typeIcon[result.type]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{result.name}</p>
                      {result.subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{result.subtitle}</p>}
                    </div>
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded flex-shrink-0">
                      {typeLabel[result.type]}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ) : searched ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <p className="text-lg">No results found for &ldquo;{query}&rdquo;</p>
            <p className="text-sm mt-2">Try a different search term</p>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-400">
            <p>Type at least 2 characters to search</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container py-8 text-gray-400">Loading search…</div>}>
      <SearchContent />
    </Suspense>
  );
}
