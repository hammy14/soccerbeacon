'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import LeagueCard from '@/components/LeagueCard';
import ArticleCard from '@/components/ArticleCard';
import MatchCard from '@/components/MatchCard';
import LiveScoreWidget from '@/components/LiveScoreWidget';
import PushNotificationSetup from '@/components/PushNotificationSetup';
import StructuredData from '@/components/StructuredData';
import Logo from '@/components/Logo';
import { organizationSchema, websiteSchema } from '@/lib/structured-data';

interface League {
  id: number;
  name: string;
  country: string;
  logo_url?: string;
}

interface Article {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  published_at: string;
}

interface Match {
  id: number;
  home_team_name: string;
  away_team_name: string;
  match_date: string;
  status: string;
  home_score?: number;
  away_score?: number;
}

interface Standings {
  position: number;
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
}

export default function Home() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [todayMatches, setTodayMatches] = useState<Match[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<Standings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [leaguesRes, articlesRes, todayRes, upcomingRes, standingsRes] = await Promise.all([
          api.get('/leagues').catch(() => ({ data: [] })),
          api.get('/articles?status=published&limit=6').catch(() => ({ data: { articles: [] } })),
          api.get('/matches/today?limit=5').catch(() => ({ data: [] })),
          api.get('/matches/upcoming?limit=5').catch(() => ({ data: [] })),
          api.get('/standings?limit=10').catch(() => ({ data: [] })),
        ]);

        setLeagues(leaguesRes.data?.data ?? leaguesRes.data ?? []);
        setArticles(articlesRes.data?.articles || []);
        setTodayMatches(todayRes.data || []);
        setUpcomingMatches(upcomingRes.data || []);
        setStandings(standingsRes.data || []);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load some content. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Refresh live scores every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="container py-12">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading Soccer Beacon...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <StructuredData data={organizationSchema} />
      <StructuredData data={websiteSchema} />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-brand-700 to-brand-900 dark:from-brand-900 dark:to-brand-950 text-white py-10">
        <div className="container">
          <div className="mb-6">
            <Logo width={320} height={75} variant="full" theme="dark" />
          </div>
          <p className="text-xl mb-8 text-green-100">
            Your beacon to global soccer — live scores, standings, and analysis from the world&apos;s top leagues
          </p>
          <div className="flex gap-4 flex-wrap">
            <Link href="/leagues" className="btn btn-primary bg-white text-green-800 hover:bg-green-50">
              Explore Leagues
            </Link>
            <Link href="/matches" className="btn border border-white text-white hover:bg-green-800">
              Live Scores
            </Link>
            <Link href="/articles" className="btn border border-white text-white hover:bg-green-800">
              Latest Articles
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Today's Matches - Live Scores Widget */}
      {todayMatches.length > 0 && (
        <section className="bg-brand-50 dark:bg-brand-900/20 py-12 border-b border-brand-200 dark:border-brand-800">
          <div className="container">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <span className="inline-block w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                Today&apos;s Matches
              </h2>
              <Link href="/matches?filter=today" className="text-brand-600 dark:text-brand-400 hover:underline text-sm">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayMatches.map((match) => (
                <Link key={match.id} href={`/matches/${match.id}`}>
                  <MatchCard match={match} />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Live Score Widget & Push Notifications */}
      <section className="bg-gray-50 dark:bg-gray-800 py-12 border-b border-gray-200 dark:border-gray-700">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold mb-6">Real-Time Live Scores</h2>
              <LiveScoreWidget />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-6">Notifications</h2>
              <PushNotificationSetup />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Leagues Section */}
      <section className="container py-16">
        <h2 className="text-3xl font-bold mb-8">Featured Leagues</h2>
        {leagues.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {leagues.slice(0, 5).map((league) => (
              <LeagueCard key={league.id} league={league} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No leagues available.</p>
        )}
      </section>

      {/* Standings Preview Section */}
      {standings.length > 0 && (
        <section className="bg-gray-50 dark:bg-gray-800 py-16">
          <div className="container">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold">League Standings Preview</h2>
              <Link href="/standings" className="text-brand-600 dark:text-brand-400 hover:underline">
                View All →
              </Link>
            </div>
            <div className="bg-white dark:bg-gray-700 rounded-lg shadow overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-600 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Pos</th>
                    <th className="px-4 py-3 text-left font-semibold">Team</th>
                    <th className="px-4 py-3 text-center font-semibold">P</th>
                    <th className="px-4 py-3 text-center font-semibold">W</th>
                    <th className="px-4 py-3 text-center font-semibold">D</th>
                    <th className="px-4 py-3 text-center font-semibold">L</th>
                    <th className="px-4 py-3 text-center font-semibold">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.slice(0, 10).map((row) => (
                    <tr key={row.position} className="border-b hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors">
                      <td className="px-4 py-3 font-bold text-center">{row.position}</td>
                      <td className="px-4 py-3 font-medium">{row.team_name}</td>
                      <td className="px-4 py-3 text-center">{row.played}</td>
                      <td className="px-4 py-3 text-center text-green-600 dark:text-green-400">{row.won}</td>
                      <td className="px-4 py-3 text-center text-yellow-600 dark:text-yellow-400">{row.drawn}</td>
                      <td className="px-4 py-3 text-center text-red-600 dark:text-red-400">{row.lost}</td>
                      <td className="px-4 py-3 text-center font-bold">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Matches Section */}
      <section className="container py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold">Upcoming Matches</h2>
          <Link href="/fixtures" className="text-brand-600 dark:text-brand-400 hover:underline">
            View Calendar →
          </Link>
        </div>
        {upcomingMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingMatches.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`}>
                <MatchCard match={match} />
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No upcoming matches scheduled.</p>
        )}
      </section>

      {/* Latest Articles Section */}
      {articles.length > 0 && (
        <section className="bg-gray-50 dark:bg-gray-800 py-16">
          <div className="container">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold">Latest Articles</h2>
              <Link href="/articles" className="text-brand-600 dark:text-brand-400 hover:underline">
                Read More →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.slice(0, 6).map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter Section */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-16">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-4">Stay Updated with Soccer Beacon</h2>
          <p className="text-lg mb-8 text-brand-100">
            Get the latest soccer news, match previews, and analysis delivered to your inbox
          </p>
          <form className="flex gap-2 max-w-md mx-auto flex-col sm:flex-row">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 rounded-lg text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-400"
              required
            />
            <button type="submit" className="btn btn-primary bg-white text-brand-600 hover:bg-brand-50 font-semibold">
              Subscribe
            </button>
          </form>
          <p className="text-sm text-brand-100 mt-4">We respect your privacy. Unsubscribe at any time.</p>
        </div>
      </section>

      {/* Quick Links Section */}
      <section className="bg-gray-100 dark:bg-gray-800 py-12">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <Link href="/leagues" className="p-4 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-colors">
              <div className="text-2xl mb-2">🏆</div>
              <div className="font-semibold">Leagues</div>
            </Link>
            <Link href="/teams" className="p-4 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-colors">
              <div className="text-2xl mb-2">⚽</div>
              <div className="font-semibold">Teams</div>
            </Link>
            <Link href="/players" className="p-4 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-colors">
              <div className="text-2xl mb-2">👤</div>
              <div className="font-semibold">Players</div>
            </Link>
            <Link href="/articles" className="p-4 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-colors">
              <div className="text-2xl mb-2">📰</div>
              <div className="font-semibold">Articles</div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
