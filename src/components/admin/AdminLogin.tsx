'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';

export function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isStepTwo = Boolean(challengeToken);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = isStepTwo
        ? { challengeToken, totpCode, username }
        : { username, password };

      const res = await fetch('/api/admin/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.requiresTwoFactor && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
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
          {isStepTwo ? <ShieldCheck className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
        </div>
        <h1 className="mt-5 text-center text-2xl font-bold tracking-tight">
          The Grand Pavilion CMS
        </h1>
        <p className="mt-1.5 text-center text-sm text-neutral-400">
          {isStepTwo
            ? `Enter the 6-digit code from your authenticator app for ${username}.`
            : 'Sign in with your account credentials. Protected against brute-force attempts.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {!isStepTwo ? (
            <>
              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-300"
                >
                  Username or Email
                </label>
                <input
                  id="admin-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or your@email.com"
                  className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#e0b85c]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-300"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#e0b85c]"
                />
              </div>
            </>
          ) : (
            <div>
              <label
                htmlFor="admin-totp"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-300"
              >
                6-Digit Authenticator Code
              </label>
              <div className="relative">
                <input
                  id="admin-totp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="w-full rounded-xl border border-white/15 bg-[#111111] px-4 py-3 pl-10 font-mono text-lg tracking-[0.35em] text-white placeholder-neutral-500 outline-none focus:border-[#e0b85c]"
                />
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              </div>
            </div>
          )}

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
            {loading
              ? 'Verifying...'
              : isStepTwo
              ? 'Verify & Enter CMS'
              : 'Continue'}
            <ArrowRight className="h-4 w-4" />
          </button>

          {isStepTwo && (
            <button
              type="button"
              onClick={() => {
                setChallengeToken('');
                setTotpCode('');
                setError('');
              }}
              className="w-full text-center text-xs font-medium text-neutral-400 hover:text-white"
            >
              Back to account sign in
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
