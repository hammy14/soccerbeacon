'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import ArticleCard from '@/components/ArticleCard';

interface Article {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  published_at: string;
  league_id?: number;
  league_name?: string;
}

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const PAGE_SIZE = 12;

  // Debounce search input.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let active = true;
    const fetchArticles = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ status: 'published', page: String(page), limit: String(PAGE_SIZE) });
        if (search) params.set('search', search);
        const response = await api.get(`/articles?${params.toString()}`);
        if (!active) return;
        setArticles(response.data.articles ?? response.data ?? []);
        setTotal(response.data.pagination?.total ?? 0);
      } catch (err) {
        if (!active) return;
        console.error('Error fetching articles:', err);
        setError('Failed to load articles');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchArticles();
    return () => {
      active = false;
    };
  }, [reloadKey, page, search]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const showFeatured = page === 1 && !search && articles.length > 0;
  const featured = showFeatured ? articles[0] : null;
  const rest = showFeatured ? articles.slice(1) : articles;

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-2">Football Articles</h1>
          <p className="text-lg">Read the latest news and analysis</p>
        </div>
      </section>

      {/* Search */}
      <section className="container pt-8">
        <input
          type="text"
          placeholder="Search articles..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full max-w-md px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
        />
      </section>

      {/* Articles */}
      <section className="container py-8">
        {loading ? (
          <div className="text-center py-12">Loading articles...</div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
            <button onClick={() => setReloadKey((k) => k + 1)} className="btn btn-primary">Try again</button>
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {search ? 'No articles match your search.' : 'No articles published yet. Check back soon.'}
          </div>
        ) : (
          <>
            {featured && (
              <div className="mb-8">
                <span className="inline-block mb-3 px-3 py-1 rounded-full text-xs font-semibold bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200">
                  Featured
                </span>
                <ArticleCard article={featured} />
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rest.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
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
                <span className="text-sm text-gray-600 dark:text-gray-300">Page {page} of {totalPages}</span>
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
