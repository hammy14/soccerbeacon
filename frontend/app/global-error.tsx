'use client';

import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || '';

// Root error boundary (catches errors in the root layout). Must render its own
// <html>/<body>.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      fetch(`${API}/api/client-errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: error?.message,
          stack: error?.stack,
          digest: error?.digest,
          fatal: true,
          url: typeof location !== 'undefined' ? location.href : '',
        }),
      }).catch(() => {});
    } catch {}
  }, [error]);

  return (
    <html lang="en">
      <body style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#e5e7eb', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center', padding: '2rem', maxWidth: '28rem' }}>
          <div style={{ fontSize: '3rem' }}>⚽</div>
          <h1 style={{ fontSize: '1.5rem', margin: '1rem 0 0.5rem' }}>Something went wrong</h1>
          <p style={{ color: '#9ca3af' }}>An unexpected error occurred. Please reload the page.</p>
          <button
            onClick={reset}
            style={{ marginTop: '1.5rem', background: '#2563eb', color: '#fff', border: 0, borderRadius: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: 600, cursor: 'pointer' }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
