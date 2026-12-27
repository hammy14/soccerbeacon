'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star } from 'lucide-react';
import api from '@/lib/api';

type EntityType = 'team' | 'league';

interface FollowButtonProps {
  entityType: EntityType;
  entityId: number;
  className?: string;
}

/**
 * Follow/unfollow toggle for a team or league. Uses the shared axios instance
 * (which attaches the bearer token). When signed out, it sends the user to the
 * login page. Renders nothing until its follow state is known to avoid a flash.
 */
export default function FollowButton({ entityType, entityId, className = '' }: FollowButtonProps) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [following, setFollowing] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setReady(true);
      return;
    }
    setLoggedIn(true);
    let active = true;
    api
      .get('/favorites/ids')
      .then((res) => {
        if (!active) return;
        const favs: { entity_type: string; entity_id: number }[] = res.data?.favorites ?? [];
        setFollowing(favs.some((f) => f.entity_type === entityType && f.entity_id === entityId));
      })
      .catch(() => {})
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, [entityType, entityId]);

  const toggle = async () => {
    if (!loggedIn) {
      router.push('/login');
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !following;
    setFollowing(next); // optimistic
    try {
      if (next) {
        await api.post('/favorites', { entity_type: entityType, entity_id: entityId });
      } else {
        await api.delete(`/favorites/${entityType}/${entityId}`);
      }
    } catch {
      setFollowing(!next); // revert on failure
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return null;

  const base =
    'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:opacity-60';
  const style = following
    ? 'bg-white text-brand-700 hover:bg-brand-50'
    : 'bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25';

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={`${base} ${style} ${className}`}
      title={loggedIn ? (following ? 'Unfollow' : 'Follow') : 'Log in to follow'}
    >
      <Star className={`w-4 h-4 ${following ? 'fill-current' : ''}`} />
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
