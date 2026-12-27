'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { generateCanonical, generateBreadcrumbSchema } from '@/lib/seo';
import { ArrowLeft, ExternalLink, Trophy, Users, Calendar, Globe } from 'lucide-react';
import FollowButton from '@/components/FollowButton';

interface League {
  id: number;
  name: string;
  country: string;
  confederation: string;
  level_in_pyramid: number;
  number_of_teams: number;
  professional_status: string;
  founded_year: number;
  governing_body: string;
  season_format: string;
  promotion_relegation_rules: string;
  current_season_name: string;
  official_website_url: string;
  logo_url?: string;
  description?: string;
}

interface Team {
  id: number;
  name: string;
  logo_url?: string;
  founded_year?: number;
}

interface Standing {
  id: number;
  position: number;
  team_id: number;
  team_name: string;
  logo_url?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

export default function LeagueDetailPage() {
  const params = useParams();
  const leagueId = params.id as string;

  const [league, setLeague] = useState<League | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [topScorers, setTopScorers] = useState<any[]>([]);
  const [fixtures, setFixtures] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'standings' | 'teams' | 'scorers' | 'fixtures' | 'news'>('standings');

  useEffect(() => {
    const fetchLeagueData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [leagueRes, teamsRes, standingsRes, scorersRes, fixturesRes, newsRes] = await Promise.all([
          api.get(`/leagues/${leagueId}`),
          api.get(`/leagues/${leagueId}/teams`),
          api.get(`/leagues/${leagueId}/standings`),
          api.get(`/players/top-scorers/${leagueId}`).catch(() => ({ data: [] })),
          api.get(`/matches?league_id=${leagueId}&status=scheduled&limit=10`).catch(() => ({ data: { matches: [] } })),
          api.get(`/articles?league_id=${leagueId}&status=published&limit=5`).catch(() => ({ data: { articles: [] } })),
        ]);

        setLeague(leagueRes.data.league);
        setTeams(teamsRes.data);
        setStandings(standingsRes.data);
        setTopScorers(Array.isArray(scorersRes.data) ? scorersRes.data : (scorersRes.data?.scorers ?? []));
        setFixtures(fixturesRes.data?.matches ?? (Array.isArray(fixturesRes.data) ? fixturesRes.data : []));
        setNews(newsRes.data?.articles ?? (Array.isArray(newsRes.data) ? newsRes.data : []));
      } catch (err) {
        setError('Failed to fetch league details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (leagueId) {
      fetchLeagueData();
    }
  }, [leagueId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading league details...</p>
        </div>
      </div>
    );
  }

  if (error || !league) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container py-12">
          <Link
            href="/leagues"
            className="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Leagues
          </Link>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-red-800 dark:text-red-200">
            {error || 'League not found'}
          </div>
        </div>
      </div>
    );
  }

  // SEO metadata
  const seoDescription = `${league.name} standings, teams, fixtures and results. Follow ${league.country} football league on Soccer Beacon.`;
  const canonicalUrl = generateCanonical(`/leagues/${leagueId}`);
  const breadcrumbs = [
    { name: 'Home', url: generateCanonical('/') },
    { name: 'Leagues', url: generateCanonical('/leagues') },
    { name: league.name, url: canonicalUrl },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <StructuredDataSchema data={generateBreadcrumbSchema(breadcrumbs)} />
      <StructuredDataSchema
        data={{
          '@context': 'https://schema.org',
          '@type': 'SportsOrganization',
          name: league.name,
          url: canonicalUrl,
          image: league.logo_url,
          description: seoDescription,
          location: {
            '@type': 'Place',
            name: league.country,
          },
          sport: 'Soccer',
        }}
      />
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <Link
            href="/leagues"
            className="inline-flex items-center gap-2 text-brand-100 hover:text-white mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Leagues
          </Link>

          <div className="flex items-start gap-6">
            {league.logo_url && (
              <img
                src={league.logo_url}
                alt={league.name}
                className="h-24 w-24 object-contain bg-white/10 rounded-lg p-2"
              />
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="text-4xl font-bold mb-2">{league.name}</h1>
                <FollowButton entityType="league" entityId={league.id} />
              </div>
              <p className="text-brand-100 text-lg">{league.country}</p>
            </div>
          </div>
        </div>
      </section>

      {/* League Info Cards */}
      <section className="container py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Globe className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Confederation</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {league.confederation}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">League Level</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              Tier {league.level_in_pyramid}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Teams</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {league.number_of_teams || 'N/A'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Founded</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {league.founded_year || 'N/A'}
            </p>
          </div>
        </div>

        {/* League Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                League Information
              </h2>

              <div className="space-y-4">
                {league.description && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Description
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{league.description}</p>
                  </div>
                )}

                {league.governing_body && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Governing Body
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{league.governing_body}</p>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Professional Status
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {league.professional_status === 'fully_professional'
                      ? 'Fully Professional'
                      : league.professional_status === 'semi_professional'
                      ? 'Semi-Professional'
                      : 'Amateur'}
                  </p>
                </div>

                {league.season_format && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Season Format
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{league.season_format}</p>
                  </div>
                )}

                {league.promotion_relegation_rules && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Promotion & Relegation
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{league.promotion_relegation_rules}</p>
                  </div>
                )}

                {league.current_season_name && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Current Season
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{league.current_season_name}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                Quick Links
              </h3>

              {league.official_website_url && (
                <a
                  href={league.official_website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-4"
                >
                  <ExternalLink className="w-4 h-4" />
                  Official Website
                </a>
              )}

              <div className="bg-brand-50 dark:bg-brand-900/20 rounded-lg p-4 text-sm text-brand-900 dark:text-brand-200">
                <p className="font-semibold mb-2">League Stats</p>
                <ul className="space-y-1">
                  <li>Teams: {league.number_of_teams || 'N/A'}</li>
                  <li>Founded: {league.founded_year || 'N/A'}</li>
                  <li>Level: Tier {league.level_in_pyramid}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <div className="flex">
              <button
                onClick={() => setActiveTab('standings')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'standings'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Standings
              </button>
              <button
                onClick={() => setActiveTab('teams')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'teams'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Teams ({teams.length})
              </button>
              <button
                onClick={() => setActiveTab('scorers')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'scorers'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Top Scorers
              </button>
              <button
                onClick={() => setActiveTab('fixtures')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'fixtures'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Fixtures
              </button>
              <button
                onClick={() => setActiveTab('news')}
                className={`flex-1 px-6 py-4 font-semibold transition ${
                  activeTab === 'news'
                    ? 'text-brand-600 dark:text-brand-400 border-b-2 border-brand-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                News
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'standings' && (
              <div>
                {standings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            Pos
                          </th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            Team
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            P
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            W
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            D
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            L
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            GF
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            GA
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            GD
                          </th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">
                            Pts
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {standings.map((standing, index) => (
                          <tr
                            key={standing.id}
                            className={`border-b border-gray-200 dark:border-gray-700 ${
                              index % 2 === 0
                                ? 'bg-gray-50 dark:bg-gray-700/50'
                                : 'bg-white dark:bg-gray-800'
                            }`}
                          >
                            <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                              {standing.position}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                {standing.logo_url && (
                                  <img
                                    src={standing.logo_url}
                                    alt={standing.team_name}
                                    className="h-6 w-6 object-contain"
                                  />
                                )}
                                <span className="text-gray-900 dark:text-white font-medium">
                                  {standing.team_name}
                                </span>
                              </div>
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.played}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.won}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.drawn}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.lost}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.goals_for}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.goals_against}
                            </td>
                            <td className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">
                              {standing.goal_difference}
                            </td>
                            <td className="text-center py-3 px-4 font-bold text-gray-900 dark:text-white">
                              {standing.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No standings available</p>
                )}
              </div>
            )}

            {activeTab === 'scorers' && (
              <div>
                {topScorers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">#</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Player</th>
                          <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-white">Team</th>
                          <th className="text-center py-3 px-4 font-semibold text-gray-900 dark:text-white">Goals</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topScorers.map((s, i) => (
                          <tr key={s.id ?? i} className={`border-b border-gray-200 dark:border-gray-700 ${i % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/50' : 'bg-white dark:bg-gray-800'}`}>
                            <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">{i + 1}</td>
                            <td className="py-3 px-4 text-gray-900 dark:text-white font-medium">{s.player_name ?? s.name}</td>
                            <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{s.team_name ?? '—'}</td>
                            <td className="text-center py-3 px-4 font-bold text-gray-900 dark:text-white">{s.goals}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No top-scorer data available</p>
                )}
              </div>
            )}

            {activeTab === 'fixtures' && (
              <div>
                {fixtures.length > 0 ? (
                  <div className="space-y-3">
                    {fixtures.map((m) => (
                      <Link
                        key={m.id}
                        href={`/matches/${m.id}`}
                        className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition"
                      >
                        <span className="font-medium text-gray-900 dark:text-white truncate flex-1 text-right pr-3">{m.home_team_name}</span>
                        <span className="text-xs text-gray-500 px-2 whitespace-nowrap">
                          {m.match_date ? new Date(m.match_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'vs'}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white truncate flex-1 pl-3">{m.away_team_name}</span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No upcoming fixtures</p>
                )}
              </div>
            )}

            {activeTab === 'news' && (
              <div>
                {news.length > 0 ? (
                  <div className="space-y-4">
                    {news.map((a) => (
                      <Link
                        key={a.id}
                        href={`/articles/${a.slug}`}
                        className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:shadow-md transition"
                      >
                        <h4 className="font-semibold text-gray-900 dark:text-white">{a.title}</h4>
                        {a.excerpt && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">{a.excerpt}</p>}
                        {a.published_at && (
                          <p className="text-xs text-gray-400 mt-2">
                            {new Date(a.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                          </p>
                        )}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No news for this league yet.</p>
                )}
              </div>
            )}

            {activeTab === 'teams' && (
              <div>
                {teams.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {teams.map((team) => (
                      <div
                        key={team.id}
                        className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition"
                      >
                        <div className="flex items-start gap-3">
                          {team.logo_url && (
                            <img
                              src={team.logo_url}
                              alt={team.name}
                              className="h-12 w-12 object-contain"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 dark:text-white">
                              {team.name}
                            </h4>
                            {team.founded_year && (
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                Founded {team.founded_year}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-gray-400">No teams available</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
