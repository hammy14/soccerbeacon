'use client';

import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { useEffect, useState } from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const NAV_LINKS = [
  { href: '/leagues', label: 'Leagues' },
  { href: '/competitions', label: 'Competitions' },
  { href: '/teams', label: 'Teams' },
  { href: '/players', label: 'Players' },
  { href: '/matches', label: 'Matches' },
  { href: '/leaderboards', label: 'Leaderboards' },
  { href: '/articles', label: 'Articles' },
];

export default function Header() {
  const { user, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      useAuthStore.setState({
        token,
        user: JSON.parse(userStr),
        isAuthenticated: true,
      });
    }
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  if (!mounted) return null;

  return (
    <header className="bg-white dark:bg-gray-800 shadow-md relative z-50">
      <div className="container py-3 flex justify-between items-center">
        <Link href="/" className="flex items-center" onClick={() => setMobileOpen(false)}>
          <Logo width={180} height={42} variant="full" theme="light" />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex gap-8 items-center">
          {NAV_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
              {link.label}
            </Link>
          ))}
          <Link href="/search" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors" aria-label="Search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </Link>
        </nav>

        {/* Desktop auth + theme */}
        <div className="hidden md:flex gap-3 items-center">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/favorites" className="text-sm text-gray-600 hover:text-brand-600 dark:text-gray-300">
                Favorites
              </Link>
              <Link href="/profile" className="text-sm text-gray-600 hover:text-brand-600">
                {user.email}
              </Link>
              <button onClick={logout} className="btn btn-secondary text-sm">
                Logout
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <Link href="/login" className="btn btn-primary text-sm">
                Login
              </Link>
              <Link href="/register" className="btn btn-secondary text-sm">
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Hamburger button — mobile only */}
        <button
          className="md:hidden flex flex-col justify-center items-center w-10 h-10 rounded-lg hover:bg-gray-100 transition-colors"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
        >
          <span className={`block w-5 h-0.5 bg-gray-700 rounded transition-all duration-300 ${mobileOpen ? 'rotate-45 translate-y-[3px]' : ''}`} />
          <span className={`block w-5 h-0.5 bg-gray-700 rounded mt-1 transition-all duration-300 ${mobileOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-5 h-0.5 bg-gray-700 rounded mt-1 transition-all duration-300 ${mobileOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
        </button>
      </div>

      {/* Mobile menu overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 top-0 bg-black/40 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile menu drawer */}
      <nav
        className={`fixed top-0 right-0 h-full w-72 bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <Logo width={140} height={32} variant="full" theme="light" />
          <button
            onClick={() => setMobileOpen(false)}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Close menu"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="4" y1="4" x2="16" y2="16" />
              <line x1="16" y1="4" x2="4" y2="16" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col py-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="px-6 py-3 text-gray-800 hover:bg-brand-50 hover:text-brand-600 transition-colors text-lg font-medium"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="border-t mt-2 p-4">
          {user ? (
            <div className="space-y-3">
              <Link href="/favorites" onClick={() => setMobileOpen(false)} className="block text-sm text-gray-600 hover:text-brand-600 dark:text-gray-300">
                Favorites
              </Link>
              <Link href="/profile" onClick={() => setMobileOpen(false)} className="block text-sm text-gray-500 truncate hover:text-brand-600">
                {user.email}
              </Link>
              <button
                onClick={() => { logout(); setMobileOpen(false); }}
                className="w-full btn btn-secondary text-sm"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center btn btn-primary text-sm"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center btn btn-secondary text-sm"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
