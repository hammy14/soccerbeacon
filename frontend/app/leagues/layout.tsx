import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Leagues',
  description: 'Browse football leagues from around the world with standings, teams and fixtures.',
  alternates: { canonical: '/leagues' },
  openGraph: { title: 'Leagues · Soccer Beacon', description: 'Browse football leagues from around the world with standings, teams and fixtures.', url: '/leagues' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
