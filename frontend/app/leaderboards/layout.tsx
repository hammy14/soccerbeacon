import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Leaderboards',
  description: 'Top scorers and assist leaders across the biggest football leagues.',
  alternates: { canonical: '/leaderboards' },
  openGraph: { title: 'Leaderboards · Soccer Beacon', description: 'Top scorers and assist leaders across the biggest football leagues.', url: '/leaderboards' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
