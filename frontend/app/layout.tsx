import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Analytics from '@/components/Analytics';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

export const metadata: Metadata = {
  metadataBase: new URL('https://soccerbeacon.com'),
  title: {
    default: 'Soccer Beacon - Global Football Coverage & Analysis',
    template: '%s · Soccer Beacon',
  },
  description: 'Your source for global football news, standings, analysis, and insights from Premier League, La Liga, Serie A, MLS, and Champions League.',
  keywords: ['football', 'soccer', 'Premier League', 'La Liga', 'Serie A', 'MLS', 'Champions League', 'standings', 'matches', 'news'],
  authors: [{ name: 'Soccer Beacon' }],
  creator: 'Soccer Beacon',
  publisher: 'Soccer Beacon',
  formatDetection: {
    email: false,
    telephone: false,
    address: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://soccerbeacon.com',
    siteName: 'Soccer Beacon',
    title: 'Soccer Beacon - Global Football Coverage & Analysis',
    description: 'Your source for global football news, standings, analysis, and insights from Premier League, La Liga, Serie A, MLS, and Champions League.',
    images: [
      {
        url: 'https://soccerbeacon.com/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Soccer Beacon - Global Football Coverage',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Soccer Beacon - Global Football Coverage & Analysis',
    description: 'Your source for global football news, standings, analysis, and insights from Premier League, La Liga, Serie A, MLS, and Champions League.',
    images: ['https://soccerbeacon.com/og-image.jpg'],
    creator: '@soccerbeacon',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://soccerbeacon.com',
  },
};

import { ThemeProvider } from '@/components/ThemeProvider';
import { ToastProvider } from '@/components/Toast';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1e40af" />
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.theme==='dark'||(!localStorage.theme&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}` }} />
      </head>
      <body className="bg-gray-50 dark:bg-gray-900 dark:text-gray-100 transition-colors">
        <ThemeProvider>
          <ToastProvider>
            <Analytics />
            <ServiceWorkerRegister />
            <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:top-2 focus:left-2 focus:bg-brand-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg">Skip to content</a>
            <Header />
            <main id="main-content" className="min-h-screen">{children}</main>
            <Footer />
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
