import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Favorites',
  description: 'Teams and leagues you follow on Soccer Beacon.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/favorites' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
