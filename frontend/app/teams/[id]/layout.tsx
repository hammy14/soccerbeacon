import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/teams/${p.id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'Team' };
    const j = await res.json();
    const d = j?.team ?? j?.data ?? j;
    const name = d?.name || 'Team';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} squad, fixtures, results and stats on Soccer Beacon.`,
      alternates: { canonical: `/teams/${p.id}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/teams/${p.id}` },
    };
  } catch {
    return { title: 'Team' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
