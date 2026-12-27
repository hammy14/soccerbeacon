'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import StructuredDataSchema from '@/components/StructuredDataSchema';
import { ArrowLeft, ExternalLink, Trophy, Calendar, Globe } from 'lucide-react';

interface Competition {
  id: number;
  name: string;
  competition_type: string;
  confederation: string;
  frequency: string;
  host_country?: string;
  qualifying_method?: string;
  founded_year: number;
  current_season_name: string;
  official_website_url?: string;
  logo_url?: string;
  description?: string;
}

interface Participant {
  id: number;
  team_id?: number;
  team_name?: string;
  team_logo?: string;
  status: string;
  seeding_position?: number;
}

export default function CompetitionDetailPage() {
  const params = useParams();
  const competitionId = params.id as string;

  const [competition, setCompetition] = useState<Competition | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [compRes, partRes] = await Promise.all([
          api.get(`/competitions/${competitionId}`),
          api.get(`/competitions/${competitionId}/participants`),
        ]);

        // /competitions/:id returns the competition object directly; the
        // participants endpoint returns a bare array (handle both shapes).
        setCompetition(compRes.data?.competition ?? compRes.data);
        const parts = partRes.data;
        setParticipants(Array.isArray(parts) ? parts : (parts?.data ?? parts?.participants ?? []));
      } catch (err) {
        setError('Failed to fetch competition details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (competitionId) {
      fetchData();
    }
  }, [competitionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading competition details...</p>
        </div>
      </div>
    );
  }

  if (error || !competition) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container py-12">
          <Link
            href="/competitions"
            className="inline-flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Competitions
          </Link>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-red-800 dark:text-red-200">
            {error || 'Competition not found'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <StructuredDataSchema data={{ '@context': 'https://schema.org', '@type': 'SportsOrganization', name: competition.name, sport: 'Soccer', url: `https://soccerbeacon.com/competitions/${competition.id}` }} />
      {/* Header */}
      <section className="bg-gradient-to-r from-brand-600 to-brand-800 text-white py-6">
        <div className="container">
          <Link
            href="/competitions"
            className="inline-flex items-center gap-2 text-brand-100 hover:text-white mb-4 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Competitions
          </Link>

          <div className="flex items-start gap-6">
            {competition.logo_url && (
              <img
                src={competition.logo_url}
                alt={competition.name}
                className="h-24 w-24 object-contain bg-white/10 rounded-lg p-2"
              />
            )}
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-2">{competition.name}</h1>
              <p className="text-brand-100 text-lg capitalize">{competition.competition_type}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Info Cards */}
      <section className="container py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Globe className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Confederation</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {competition.confederation || 'N/A'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Frequency</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {competition.frequency || 'N/A'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Founded</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {competition.founded_year || 'N/A'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-5 h-5 text-brand-600" />
              <span className="text-sm text-gray-600 dark:text-gray-400">Participants</span>
            </div>
            <p className="text-xl font-bold text-gray-900 dark:text-white">
              {participants.length}
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Competition Information
              </h2>

              <div className="space-y-4">
                {competition.description && (
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                      Description
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400">{competition.description}</p>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Qualifying Method
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {competition.qualifying_method || 'N/A'}
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                    Current Season
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {competition.current_season_name || 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Participants */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Participants ({participants.length})
              </h2>

              {participants.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {participants.map((participant) => (
                    <div
                      key={participant.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
                    >
                      <div className="flex items-start gap-3">
                        {participant.team_logo && (
                          <img
                            src={participant.team_logo}
                            alt={participant.team_name}
                            className="h-10 w-10 object-contain"
                          />
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {participant.team_name || 'N/A'}
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                            {participant.status}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No participants available</p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                Quick Links
              </h3>

              {competition.official_website_url && (
                <a
                  href={competition.official_website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:underline mb-4"
                >
                  <ExternalLink className="w-4 h-4" />
                  Official Website
                </a>
              )}

              <div className="bg-brand-50 dark:bg-brand-900/20 rounded-lg p-4 text-sm text-brand-900 dark:text-brand-200">
                <p className="font-semibold mb-2">Competition Stats</p>
                <ul className="space-y-1">
                  <li>Type: {competition.competition_type}</li>
                  <li>Founded: {competition.founded_year || 'N/A'}</li>
                  <li>Frequency: {competition.frequency || 'N/A'}</li>
                  <li>Participants: {participants.length}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
