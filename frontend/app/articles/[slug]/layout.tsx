import type { Metadata } from 'next';

const API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5002'}/api`;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await params;
  try {
    const res = await fetch(`${API}/articles/${p.slug}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: 'Article' };
    const j = await res.json();
    const d = j?.article ?? j?.data ?? j;
    const name = d?.title || 'Article';
    return {
      title: { absolute: `${name} · Soccer Beacon` },
      description: `${name} — read the full story on Soccer Beacon.`,
      alternates: { canonical: `/articles/${p.slug}` },
      openGraph: { title: name + ' · Soccer Beacon', url: `/articles/${p.slug}` },
    };
  } catch {
    return { title: 'Article' };
  }
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
