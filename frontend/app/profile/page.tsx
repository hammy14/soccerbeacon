'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';

interface UserProfile {
  id: number;
  email: string;
  first_name: string;
  role: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordMsg, setPasswordMsg] = useState({ text: '', type: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchProfile = async () => {
      try {
        const response = await api.get('/auth/me');
        setUser(response.data);
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [router]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg({ text: '', type: '' });

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg({ text: 'New passwords do not match', type: 'error' });
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordMsg({ text: 'New password must be at least 8 characters', type: 'error' });
      return;
    }

    setChangingPassword(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordMsg({ text: 'Password changed successfully', type: 'success' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setPasswordMsg({ text: err.response?.data?.error || 'Failed to change password', type: 'error' });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  if (loading) return <div className="container py-12 text-center">Loading...</div>;
  if (!user) return null;

  return (
    <div className="container py-12 max-w-2xl">
      <h1 className="text-3xl font-bold mb-8">My Profile</h1>

      {/* Profile Info */}
      <div className="card p-6 mb-6">
        <h2 className="font-bold text-lg mb-4">Account Information</h2>
        <dl className="space-y-3">
          <div className="flex justify-between py-2 border-b">
            <dt className="text-gray-500">Email</dt>
            <dd className="font-medium">{user.email}</dd>
          </div>
          <div className="flex justify-between py-2 border-b">
            <dt className="text-gray-500">Display Name</dt>
            <dd className="font-medium">{user.first_name || 'Not set'}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-gray-500">Role</dt>
            <dd>
              <span className="bg-brand-100 text-brand-800 text-xs px-2 py-1 rounded capitalize">
                {user.role}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      {/* Change Password */}
      <div className="card p-6 mb-6">
        <h2 className="font-bold text-lg mb-4">Change Password</h2>

        {passwordMsg.text && (
          <div className={`p-3 rounded-lg mb-4 text-sm ${passwordMsg.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
            {passwordMsg.text}
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input
              type="password"
              required
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Min 8 characters"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <button type="submit" disabled={changingPassword} className="btn btn-primary">
            {changingPassword ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>

      {/* Quick Links */}
      <div className="card p-6 mb-6">
        <h2 className="font-bold text-lg mb-4">Quick Links</h2>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/leagues" className="p-3 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
            🏆 Leagues
          </Link>
          <Link href="/teams" className="p-3 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
            👕 Teams
          </Link>
          <Link href="/matches" className="p-3 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
            ⚽ Matches
          </Link>
          <Link href="/players" className="p-3 bg-gray-50 rounded-lg text-center hover:bg-gray-100 transition-colors">
            🧑 Players
          </Link>
        </div>
      </div>

      {/* Logout */}
      <button onClick={handleLogout} className="w-full btn btn-secondary">
        Log Out
      </button>
    </div>
  );
}
