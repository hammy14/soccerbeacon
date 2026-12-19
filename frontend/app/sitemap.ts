/**
 * Dynamic sitemap for Next.js (served at /sitemap.xml).
 * Includes static pages plus live leagues/teams/articles pulled from the API.
 * Falls back to static-only if the API is unreachable at generation time.
 */

import { MetadataRoute } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

// Regenerate at most hourly (ISR for the sitemap route).
export const revalidate = 3600;

async function fetchJson(path: string): Promise<any> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://soccerbeacon.com';
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/leagues`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/teams`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/players`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/matches`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/fixtures`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/results`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/leaderboards`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/articles`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/competitions`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/search`, lastModified: now, changeFrequency: 'monthly', priority: 0.3 },
  ];

  const dynamic: MetadataRoute.Sitemap = [];

  const [leagues, teams, articles, competitions] = await Promise.all([
    fetchJson('/leagues'),
    fetchJson('/teams?limit=1000'),
    fetchJson('/articles?limit=1000'),
    fetchJson('/competitions'),
  ]);

  const asArray = (v: any, key: string) => (Array.isArray(v) ? v : v?.[key] || v?.data || []);

  for (const l of asArray(leagues, 'leagues')) {
    dynamic.push({ url: `${baseUrl}/leagues/${l.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 });
  }
  for (const t of asArray(teams, 'teams')) {
    dynamic.push({ url: `${baseUrl}/teams/${t.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 });
  }
  for (const c of asArray(competitions, 'competitions')) {
    dynamic.push({ url: `${baseUrl}/competitions/${c.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 });
  }
  for (const a of asArray(articles, 'articles')) {
    dynamic.push({
      url: `${baseUrl}/articles/${a.slug || a.id}`,
      lastModified: a.updated_at ? new Date(a.updated_at) : now,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  return [...staticPages, ...dynamic];
}
