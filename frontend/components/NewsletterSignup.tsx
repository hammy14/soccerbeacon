'use client';

import { useState } from 'react';
import { Mail, CheckCircle, AlertCircle } from 'lucide-react';
import api from '@/lib/api';

export default function NewsletterSignup() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus('idle');

    try {
      const response = await api.post('/newsletter/subscribe', {
        email,
        preferences: {
          frequency: 'weekly',
          categories: ['matches', 'news', 'leaderboards'],
        },
      });

      if (response.data.ok) {
        setStatus('success');
        setMessage('Successfully subscribed! Check your email for confirmation.');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(response.data.message || 'Already subscribed');
      }
    } catch (err) {
      setStatus('error');
      setMessage('Failed to subscribe. Please try again.');
      console.error('Newsletter subscription error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-brand-600 to-brand-800 dark:from-brand-900 dark:to-brand-950 text-white py-12 rounded-lg">
      <div className="max-w-md mx-auto px-4">
        <div className="flex items-center gap-3 mb-4">
          <Mail size={28} />
          <h3 className="text-2xl font-bold">Stay Updated</h3>
        </div>

        <p className="text-brand-100 mb-6">
          Get the latest soccer news, match previews, and analysis delivered to your inbox every week.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              className="flex-1 px-4 py-3 rounded-lg text-gray-900 dark:text-gray-100 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-50"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-white text-brand-600 font-semibold rounded-lg hover:bg-brand-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Subscribing...' : 'Subscribe'}
            </button>
          </div>

          {status === 'success' && (
            <div className="flex items-start gap-2 text-green-100 bg-green-900/30 p-3 rounded-lg">
              <CheckCircle size={18} className="flex-shrink-0 mt-0.5" />
              <p className="text-sm">{message}</p>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2 text-red-100 bg-red-900/30 p-3 rounded-lg">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <p className="text-sm">{message}</p>
            </div>
          )}
        </form>

        <p className="text-xs text-brand-200 mt-4">
          We respect your privacy. Unsubscribe at any time.
        </p>
      </div>
    </div>
  );
}
