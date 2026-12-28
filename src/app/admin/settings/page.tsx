'use client';

import { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertTriangle, ShieldCheck, Users, Trash2, KeyRound } from 'lucide-react';
import type { siteData } from '@/lib/data';

interface AccountSummary {
  id: string;
  username: string;
  displayName: string;
  role: 'owner' | 'editor';
  totpEnabled: boolean;
  createdAt: string;
}

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<'general' | 'contact' | 'turnstile' | 'security'>('general');
  const [site, setSite] = useState<typeof siteData | null>(null);
  const [turnstile, setTurnstile] = useState({ siteKey: '', secretKey: '' });
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [currentUser, setCurrentUser] = useState<string>('');
  const [newUser, setNewUser] = useState({ username: '', displayName: '', password: '', role: 'editor' as 'owner' | 'editor' });
  const [totpSetup, setTotpSetup] = useState<{ username: string; secret: string; uri: string; code: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadSecurity = () => {
    fetch('/api/admin/security/')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.accounts)) setAccounts(d.accounts);
        if (d.currentUser) setCurrentUser(d.currentUser);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetch('/api/admin/sections/')
      .then((r) => r.json())
      .then((d) => {
        setSite(d.site);
        if (d.turnstile) setTurnstile(d.turnstile);
        setLoading(false);
      })
      .catch(() => setLoading(false));
    loadSecurity();
  }, []);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!site) return;
    setSaving(true);
    try {
      const payload =
        tab === 'turnstile'
          ? { key: 'turnstile_config', value: turnstile }
          : { key: 'site_config', value: site };

      const res = await fetch('/api/admin/sections/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) notify('err', data.error || 'Failed to save settings.');
      else notify('ok', tab === 'turnstile' ? 'Cloudflare Turnstile settings saved!' : 'Site settings updated live!');
    } catch {
      notify('err', 'Network error saving settings.');
    }
    setSaving(false);
  }

  async function handleCreateAccount() {
    const res = await fetch('/api/admin/security/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', ...newUser }),
    });
    const d = await res.json();
    if (!res.ok) notify('err', d.error || 'Could not create account.');
    else {
      notify('ok', `Created admin user "${newUser.username}".`);
      setNewUser({ username: '', displayName: '', password: '', role: 'editor' });
      loadSecurity();
    }
  }

  async function handleDeleteAccount(id: string) {
    const res = await fetch(`/api/admin/security/?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const d = await res.json();
    if (!res.ok) notify('err', d.error || 'Failed to delete user.');
    else {
      notify('ok', 'Account removed.');
      loadSecurity();
    }
  }

  async function handleStartTotp(username: string) {
    const res = await fetch('/api/admin/security/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate_totp', username }),
    });
    const d = await res.json();
    if (d.secret) setTotpSetup({ username, secret: d.secret, uri: d.uri, code: '' });
  }

  async function handleConfirmTotp() {
    if (!totpSetup) return;
    const res = await fetch('/api/admin/security/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'enable_totp',
        username: totpSetup.username,
        secret: totpSetup.secret,
        code: totpSetup.code,
      }),
    });
    const d = await res.json();
    if (!res.ok) notify('err', d.error || 'Invalid 2FA code.');
    else {
      notify('ok', `2-Step Authentication enabled for ${totpSetup.username}!`);
      setTotpSetup(null);
      loadSecurity();
    }
  }

  async function handleDisableTotp(username: string) {
    const res = await fetch('/api/admin/security/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'disable_totp', username }),
    });
    if (res.ok) {
      notify('ok', `2-Step Authentication disabled for ${username}.`);
      loadSecurity();
    }
  }

  if (loading || !site) {
    return <p className="py-12 text-center text-sm text-neutral-500">Loading settings...</p>;
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            toast.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {toast.text}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Site Settings &amp; Security</h2>
            <p className="text-xs text-neutral-500">Updates Header, Footer, Branch Info, and Cloudflare Turnstile CAPTCHA.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('general')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                tab === 'general' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              Brand &amp; Ordering
            </button>
            <button
              type="button"
              onClick={() => setTab('contact')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                tab === 'contact' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              Branch &amp; Hours
            </button>
            <button
              type="button"
              onClick={() => setTab('turnstile')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                tab === 'turnstile' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Turnstile CAPTCHA
            </button>
            <button
              type="button"
              onClick={() => setTab('security')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                tab === 'security' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Accounts &amp; 2FA
            </button>
          </div>
        </div>

        {tab === 'general' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Restaurant Name</label>
              <input
                type="text"
                value={site.name}
                onChange={(e) => setSite({ ...site, name: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Tagline</label>
              <input
                type="text"
                value={site.tagline}
                onChange={(e) => setSite({ ...site, tagline: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Order Online URL</label>
              <input
                type="url"
                value={site.orderOnlineUrl}
                onChange={(e) => setSite({ ...site, orderOnlineUrl: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Canonical Site URL</label>
              <input
                type="url"
                value={site.url}
                onChange={(e) => setSite({ ...site, url: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'contact' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Branch Address</label>
              <input
                type="text"
                value={site.branch.address}
                onChange={(e) => setSite({ ...site, branch: { ...site.branch, address: e.target.value } })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Primary Phone</label>
              <input
                type="text"
                value={site.branch.phones[0] || ''}
                onChange={(e) => {
                  const phones = [...site.branch.phones];
                  phones[0] = e.target.value;
                  setSite({ ...site, branch: { ...site.branch, phones } });
                }}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Secondary Phone</label>
              <input
                type="text"
                value={site.branch.phones[1] || ''}
                onChange={(e) => {
                  const phones = [...site.branch.phones];
                  phones[1] = e.target.value;
                  setSite({ ...site, branch: { ...site.branch, phones } });
                }}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Contact Email</label>
              <input
                type="email"
                value={site.branch.email}
                onChange={(e) => setSite({ ...site, branch: { ...site.branch, email: e.target.value } })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Opening Hours</label>
              <input
                type="text"
                value={site.branch.hours}
                onChange={(e) => setSite({ ...site, branch: { ...site.branch, hours: e.target.value } })}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'turnstile' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-[#fcfaf5] p-4 text-xs text-neutral-700">
              Protect your <strong>Contact Us</strong>, <strong>Catering Inquiry</strong>, and <strong>Book A Table</strong> forms with Cloudflare Turnstile. Leave both fields blank to disable CAPTCHA checks.
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                  Cloudflare Turnstile Site Key
                </label>
                <input
                  type="text"
                  placeholder="0x4AAAAAAA..."
                  value={turnstile.siteKey}
                  onChange={(e) => setTurnstile({ ...turnstile, siteKey: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                  Cloudflare Turnstile Secret Key
                </label>
                <input
                  type="password"
                  placeholder="0x4AAAAAAA..."
                  value={turnstile.secretKey}
                  onChange={(e) => setTurnstile({ ...turnstile, secretKey: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 font-mono text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-200 bg-[#fcfaf5] p-4 text-xs text-neutral-700">
              Signed in as <strong>{currentUser || 'admin'}</strong>. Add individual staff accounts below and enable 6-digit TOTP 2-step authentication (Google Authenticator, 1Password, Authy). Failed logins lock automatically for 15 minutes after 5 attempts.
            </div>

            <div className="grid gap-3 rounded-xl border border-neutral-200 p-4 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Username (e.g. anuj)"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Display Name"
                value={newUser.displayName}
                onChange={(e) => setNewUser({ ...newUser, displayName: e.target.value })}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
              />
              <input
                type="password"
                placeholder="Password (min 8 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value === 'owner' ? 'owner' : 'editor' })}
                  className="rounded-lg border border-neutral-300 bg-white px-2 py-2 text-xs"
                >
                  <option value="editor">Editor</option>
                  <option value="owner">Owner</option>
                </select>
                <button
                  type="button"
                  onClick={handleCreateAccount}
                  className="flex-1 rounded-lg bg-[#191919] px-3 py-2 text-xs font-bold text-white hover:bg-[#af872f]"
                >
                  Add User
                </button>
              </div>
            </div>

            {accounts.length > 0 && (
              <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
                {accounts.map((acc) => (
                  <div key={acc.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm">
                    <div>
                      <span className="font-bold text-neutral-900">{acc.displayName}</span>{' '}
                      <span className="text-xs text-neutral-500">@{acc.username} · {acc.role}</span>
                      {acc.totpEnabled && (
                        <span className="ml-2 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                          2FA On
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {acc.totpEnabled ? (
                        <button
                          type="button"
                          onClick={() => handleDisableTotp(acc.username)}
                          className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100"
                        >
                          Disable 2FA
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartTotp(acc.username)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#af872f]/15 px-2.5 py-1 text-xs font-semibold text-[#8f6b1e] hover:bg-[#af872f] hover:text-white"
                        >
                          <KeyRound className="h-3 w-3" /> Enable 2FA
                        </button>
                      )}
                      {acc.username !== currentUser && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          aria-label={`Remove ${acc.username}`}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {totpSetup && (
              <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs">
                <p className="font-bold text-neutral-900">
                  Set up 2FA for @{totpSetup.username}
                </p>
                <p className="text-neutral-700">
                  Add this secret key in your authenticator app: <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-neutral-900">{totpSetup.secret}</code>
                </p>
                <p className="break-all font-mono text-[11px] text-neutral-500">{totpSetup.uri}</p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Enter 6-digit code to verify"
                    value={totpSetup.code}
                    onChange={(e) => setTotpSetup({ ...totpSetup, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmTotp}
                    className="rounded-lg bg-emerald-700 px-4 py-1.5 font-bold text-white hover:bg-emerald-800"
                  >
                    Verify &amp; Activate
                  </button>
                  <button
                    type="button"
                    onClick={() => setTotpSetup(null)}
                    className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-neutral-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab !== 'security' && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : tab === 'turnstile' ? 'Save Turnstile Keys' : 'Save Site Settings'}
          </button>
        )}
      </form>
    </div>
  );
}
