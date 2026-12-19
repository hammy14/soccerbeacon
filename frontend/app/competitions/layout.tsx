import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Competitions',
  description: 'Cups and tournaments from across world football, with participants and results.',
  alternates: { canonical: '/competitions' },
  openGraph: { title: 'Competitions · Soccer Beacon', description: 'Cups and tournaments from across world football, with participants and results.', url: '/competitions' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
