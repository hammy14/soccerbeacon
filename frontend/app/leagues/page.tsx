'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import Image from 'next/image';
import { Search, Filter } from 'lucide-react';

interface League {
  id: number;
  name: string;
  country: string;
  confederation: string;
  level_in_pyramid: number;
  number_of_teams: number;
  professional_status: string;
  founded_year: number;
  logo_url?: string;
  description?: string;
}

interface PaginationData {
  total: number;
  limit: number;
  offset: number;
  pages: number;
}

const CONFEDERATIONS = ['UEFA', 'CONMEBOL', 'AFC', 'CAF', 'CONCACAF', 'OFC'];

export default function LeaguesPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [confederation, setConfederation] = useState('');
  const [country, setCountry] = useState('');
  const [level, setLevel] = useState('');
  const [professionalStatus, setProfessionalStatus] = useState('');
  const [sortBy, setSortBy] = useState('name');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationData>({
    total: 0,
    limit: 12,
    offset: 0,
    pages: 0,
  });

  // Fetch leagues
  useEffect(() => {
    const fetchLeagues = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (confederation) params.append('confederation', confederation);
        if (level) params.append('level', level);
        if (professionalStatus) params.append('professional_status', professionalStatus);

        params.append('limit', pagination.limit.toString());
        params.append('offset', ((currentPage - 1) * pagination.limit).toString());

        const response = await api.get(`/leagues?${params.toString()}`);
        const leaguesData = response.data?.data || response.data || [];
        // Hide empty-shell leagues (no teams synced yet) from the directory.
        const populated = (Array.isArray(leaguesData) ? leaguesData : []).filter(
          (l: any) => (l.team_count ?? 0) > 0
        );
        setLeagues(populated);
        if (response.data?.pagination) {
          setPagination(response.data.pagination);
        }
      } catch (err) {
        setError('Failed to fetch leagues');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchLeagues();
  }, [search, confederation, country, level, professionalStatus, currentPage]);

  // Sort leagues
  const sortedLeagues = [...leagues].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'founded':
        return (b.founded_year || 0) - (a.founded_year || 0);
      case 'teams':
        return (b.number_of_teams || 0) - (a.number_of_teams || 0);
      default:
        return 0;
    }
  });

  const handleClearFilters = () => {
    setSearch('');
    setConfederation('');
    setCountry('');
    setLevel('');
    setProfessionalStatus('');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    search || confederation || country || level || professionalStatus;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <h1 className="text-4xl font-bold mb-2">Leagues Directory</h1>
          <p className="text-brand-100">
            Explore football leagues from around the world
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 py-6">
        <div className="container">
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search leagues by name, country..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Filter Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            {/* Confederation Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Confederation
              </label>
              <select
                value={confederation}
                onChange={(e) => {
                  setConfederation(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Confederations</option>
                {CONFEDERATIONS.map((conf) => (
                  <option key={conf} value={conf}>
                    {conf}
                  </option>
                ))}
              </select>
            </div>

            {/* Level Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                League Level
              </label>
              <select
                value={level}
                onChange={(e) => {
                  setLevel(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Levels</option>
                <option value="1">Tier 1 (Top Division)</option>
                <option value="2">Tier 2</option>
                <option value="3">Tier 3</option>
              </select>
            </div>

            {/* Professional Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Professional Status
              </label>
              <select
                value={professionalStatus}
                onChange={(e) => {
                  setProfessionalStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Status</option>
                <option value="fully_professional">Fully Professional</option>
                <option value="semi_professional">Semi-Professional</option>
                <option value="amateur">Amateur</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="name">Name (A-Z)</option>
                <option value="founded">Founded Year</option>
                <option value="teams">Number of Teams</option>
              </select>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <div className="flex items-end">
                <button
                  onClick={handleClearFilters}
                  className="w-full px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {sortedLeagues.length} of {pagination.total} leagues
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="container py-12">
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6 text-red-800 dark:text-red-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading leagues...</p>
          </div>
        ) : sortedLeagues.length === 0 ? (
          <div className="text-center py-12">
            <Filter className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No leagues found matching your filters</p>
          </div>
        ) : (
          <>
            {/* League Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {sortedLeagues.map((league) => (
                <Link
                  key={league.id}
                  href={`/leagues/${league.id}`}
                  className="group bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition overflow-hidden"
                >
                  {/* Card Header — crest on a neutral background */}
                  <div className="h-32 flex items-center justify-center bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700">
                    {league.logo_url ? (
                      <Image
                        src={league.logo_url}
                        alt={league.name}
                        width={80}
                        height={80}
                        className="h-20 w-20 object-contain"
                      />
                    ) : (
                      <div className="text-gray-300 dark:text-gray-600 text-5xl font-bold">
                        {league.name.charAt(0)}
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-4">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition">
                      {league.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      {league.country}
                    </p>

                    {/* League Info */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Confederation:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {league.confederation}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Level:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          Tier {league.level_in_pyramid}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Teams:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {league.number_of_teams || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Founded:</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {league.founded_year || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Status:</span>
                        <span className="inline-block px-2 py-1 rounded text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-800 dark:text-brand-200">
                          {league.professional_status === 'fully_professional'
                            ? 'Professional'
                            : league.professional_status === 'semi_professional'
                            ? 'Semi-Pro'
                            : 'Amateur'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm text-brand-600 dark:text-brand-400 font-medium group-hover:underline">
                      View Details →
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  Previous
                </button>

                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-2 rounded-lg transition ${
                      currentPage === page
                        ? 'bg-brand-600 text-white'
                        : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage(Math.min(pagination.pages, currentPage + 1))}
                  disabled={currentPage === pagination.pages}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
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
