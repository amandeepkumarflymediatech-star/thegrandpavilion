'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight } from 'lucide-react';

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid password.');
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError('Network error signing in.');
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#121212] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/20 bg-[#1a1a1a] p-6 text-white shadow-2xl sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#af872f]/20 text-[#e0b85c]">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-center text-2xl font-bold tracking-tight">
          The Grand Pavilion CMS
        </h1>
        <p className="mt-1.5 text-center text-sm text-neutral-400">
          Sign in to manage dynamic pages, blog posts, menus, SEO, scripts, and leads.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-300">
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter ADMIN_PASSWORD"
              className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#e0b85c]"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#af872f] py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-[#c79a39] disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Enter Admin Panel'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
