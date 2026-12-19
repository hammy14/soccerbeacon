import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Matches',
  description: 'Fixtures, results and live scores from the major football competitions.',
  alternates: { canonical: '/matches' },
  openGraph: { title: 'Matches · Soccer Beacon', description: 'Fixtures, results and live scores from the major football competitions.', url: '/matches' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
