'use client';

import { useEffect, useState } from 'react';
import {
  Save,
  ExternalLink,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Bot,
  Map as MapIcon,
  Sparkles,
} from 'lucide-react';
import { Pagination } from '@/components/admin/Pagination';

interface DiscoveryResponse {
  settings: {
    robotsTxt: string;
    llmsMode: 'auto' | 'custom';
    llmsCustomTxt: string;
  };
  defaultRobotsTxt: string;
  generatedLlmsTxt: string;
  sitemapStats: {
    pages: number;
    posts: number;
    categories: number;
    tags: number;
    webStories: number;
    total: number;
  };
}

type DiscTab = 'sitemap' | 'robots' | 'llms';

export default function AdminDiscoveryPage() {
  const [tab, setTab] = useState<DiscTab>('sitemap');
  const [data, setData] = useState<DiscoveryResponse | null>(null);
  const [robotsTxt, setRobotsTxt] = useState('');
  const [llmsMode, setLlmsMode] = useState<'auto' | 'custom'>('auto');
  const [llmsCustomTxt, setLlmsCustomTxt] = useState('');
  const [llmsPage, setLlmsPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/discovery/')
      .then((r) => r.json())
      .then((d: DiscoveryResponse) => {
        setData(d);
        setRobotsTxt(d.settings.robotsTxt);
        setLlmsMode(d.settings.llmsMode);
        setLlmsCustomTxt(d.settings.llmsCustomTxt || d.generatedLlmsTxt);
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
    setSaving(true);
    try {
      const res = await fetch('/api/admin/discovery/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ robotsTxt, llmsMode, llmsCustomTxt }),
      });
      const json = await res.json();
      if (!res.ok) notify('err', json.error || 'Failed to save discovery settings.');
      else notify('ok', 'Saved robots.txt and llms.txt settings live!');
    } catch {
      notify('err', 'Network error saving discovery settings.');
    }
    setSaving(false);
  }

  if (loading || !data) {
    return <p className="py-12 text-center text-sm text-neutral-500">Loading discovery settings...</p>;
  }

  const llmsLines = data.generatedLlmsTxt.split('\n');
  const llmsPerPage = 12;
  const pagedLlmsLines = llmsLines.slice((llmsPage - 1) * llmsPerPage, llmsPage * llmsPerPage);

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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sitemap' as DiscTab, label: 'sitemap.xml', icon: MapIcon },
          { id: 'robots' as DiscTab, label: 'robots.txt', icon: Bot },
          { id: 'llms' as DiscTab, label: 'llms.txt / llms.text', icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                tab === t.id
                  ? 'bg-[#af872f] text-white shadow-xs'
                  : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-amber-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'sitemap' && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-neutral-900">Dynamic sitemap.xml</h2>
              <p className="text-xs text-neutral-500">
                Automatically reflects new blog posts, custom pages, and excludes any <code>noindex</code> page.
              </p>
            </div>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-[#8f6b1e]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open /sitemap.xml
            </a>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total URLs', val: data.sitemapStats.total },
              { label: 'Pages', val: data.sitemapStats.pages },
              { label: 'Blog Posts', val: data.sitemapStats.posts },
              { label: 'Categories', val: data.sitemapStats.categories },
              { label: 'Tags', val: data.sitemapStats.tags },
              { label: 'Web Stories', val: data.sitemapStats.webStories },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5 text-center">
                <div className="text-2xl font-extrabold text-neutral-900">{s.val}</div>
                <div className="text-[11px] font-semibold uppercase text-neutral-500">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab !== 'sitemap' && (
        <form onSubmit={handleSave} className="space-y-4">
          {tab === 'robots' && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-neutral-900">Dynamic robots.txt</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRobotsTxt(data.defaultRobotsTxt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset Default
                  </button>
                  <a
                    href="/robots.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#8f6b1e]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> /robots.txt
                  </a>
                </div>
              </div>
              <textarea
                rows={9}
                value={robotsTxt}
                onChange={(e) => setRobotsTxt(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3.5 font-mono text-xs outline-none focus:border-[#af872f] focus:bg-white"
              />
            </div>
          )}

          {tab === 'llms' && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-neutral-900">Dynamic llms.txt (/llms.txt &amp; /llms.text)</h2>
                  <p className="text-xs text-neutral-500">Machine-readable restaurant, menu, and post index for LLMs.</p>
                </div>
                <div className="flex gap-2">
                  <a
                    href="/llms.txt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#8f6b1e]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> /llms.txt
                  </a>
                  <a
                    href="/llms.text"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> /llms.text
                  </a>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 bg-[#fcfaf5] px-4 py-2 text-xs font-semibold">
                  <input
                    type="radio"
                    name="llmsMode"
                    checked={llmsMode === 'auto'}
                    onChange={() => setLlmsMode('auto')}
                  />
                  Auto-generate from MySQL
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-200 bg-[#fcfaf5] px-4 py-2 text-xs font-semibold">
                  <input
                    type="radio"
                    name="llmsMode"
                    checked={llmsMode === 'custom'}
                    onChange={() => setLlmsMode('custom')}
                  />
                  Custom Override
                </label>
              </div>

              {llmsMode === 'auto' ? (
                <div>
                  <pre className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs text-neutral-700 whitespace-pre-wrap break-words">
                    {pagedLlmsLines.join('\n')}
                  </pre>
                  <Pagination
                    page={llmsPage}
                    totalItems={llmsLines.length}
                    perPage={llmsPerPage}
                    onPageChange={setLlmsPage}
                    label="lines"
                  />
                </div>
              ) : (
                <textarea
                  rows={11}
                  value={llmsCustomTxt}
                  onChange={(e) => setLlmsCustomTxt(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3.5 font-mono text-xs outline-none focus:border-[#af872f] focus:bg-white"
                />
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
