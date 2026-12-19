import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search teams, players, leagues and articles across Soccer Beacon.',
  alternates: { canonical: '/search' },
  openGraph: { title: 'Search · Soccer Beacon', description: 'Search teams, players, leagues and articles across Soccer Beacon.', url: '/search' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
