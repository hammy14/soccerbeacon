import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/leagues/${p.id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'League' };
    const j = await res.json();
    const d = j?.league ?? j?.data ?? j;
    const name = d?.name || 'League';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} standings, teams, fixtures and results on Soccer Beacon.`,
      alternates: { canonical: `/leagues/${p.id}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/leagues/${p.id}` },
    };
  } catch {
    return { title: 'League' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
