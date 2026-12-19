import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/competitions/${p.id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'Competition' };
    const j = await res.json();
    const d = j?.competition ?? j?.data ?? j;
    const name = d?.name || 'Competition';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} participants, results and details on Soccer Beacon.`,
      alternates: { canonical: `/competitions/${p.id}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/competitions/${p.id}` },
    };
  } catch {
    return { title: 'Competition' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
