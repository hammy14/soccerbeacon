import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Players',
  description: 'Player profiles, positions and statistics from across world football.',
  alternates: { canonical: '/players' },
  openGraph: { title: 'Players · Soccer Beacon', description: 'Player profiles, positions and statistics from across world football.', url: '/players' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
