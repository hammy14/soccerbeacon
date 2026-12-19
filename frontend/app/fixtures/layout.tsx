import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fixtures',
  description: 'Upcoming football fixtures and kickoff times across the top leagues.',
  alternates: { canonical: '/fixtures' },
  openGraph: { title: 'Fixtures · Soccer Beacon', description: 'Upcoming football fixtures and kickoff times across the top leagues.', url: '/fixtures' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
