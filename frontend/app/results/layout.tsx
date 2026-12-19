import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Results',
  description: 'Latest football results and final scores from the major leagues.',
  alternates: { canonical: '/results' },
  openGraph: { title: 'Results · Soccer Beacon', description: 'Latest football results and final scores from the major leagues.', url: '/results' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
