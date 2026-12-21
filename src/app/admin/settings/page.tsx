'use client';

import { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { siteData } from '@/lib/data';

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<'general' | 'contact' | 'turnstile'>('general');
  const [site, setSite] = useState<typeof siteData | null>(null);
  const [turnstile, setTurnstile] = useState({ siteKey: '', secretKey: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/sections/')
      .then((r) => r.json())
      .then((d) => {
        setSite(d.site);
        if (d.turnstile) setTurnstile(d.turnstile);
        setLoading(false);
      })
      .catch(() => setLoading(false));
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

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : tab === 'turnstile' ? 'Save Turnstile Keys' : 'Save Site Settings'}
        </button>
      </form>
    </div>
  );
}
