import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'News & Articles',
  description: 'Football news, analysis and features from Soccer Beacon.',
  alternates: { canonical: '/articles' },
  openGraph: { title: 'News & Articles · Soccer Beacon', description: 'Football news, analysis and features from Soccer Beacon.', url: '/articles' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
