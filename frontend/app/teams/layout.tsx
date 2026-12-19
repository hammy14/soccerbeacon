import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Teams',
  description: 'Explore football clubs across the top leagues — squads, stadiums and results.',
  alternates: { canonical: '/teams' },
  openGraph: { title: 'Teams · Soccer Beacon', description: 'Explore football clubs across the top leagues — squads, stadiums and results.', url: '/teams' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
