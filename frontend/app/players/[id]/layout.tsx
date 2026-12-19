import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/players/${p.id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'Player' };
    const j = await res.json();
    const d = j?.player ?? j?.data ?? j;
    const name = d?.name || 'Player';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} profile and statistics on Soccer Beacon.`,
      alternates: { canonical: `/players/${p.id}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/players/${p.id}` },
    };
  } catch {
    return { title: 'Player' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
