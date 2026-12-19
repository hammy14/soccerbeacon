import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/matches/${p.id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'Match' };
    const j = await res.json();
    const d = j?.match ?? j?.data ?? j;
    const name = (d?.home_team_name && d?.away_team_name) ? (d.home_team_name + ' vs ' + d.away_team_name) : 'Match';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} — live score, lineups and match details on Soccer Beacon.`,
      alternates: { canonical: `/matches/${p.id}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/matches/${p.id}` },
    };
  } catch {
    return { title: 'Match' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
