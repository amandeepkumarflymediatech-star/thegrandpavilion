'use client';

import { useEffect, useState } from 'react';
import { Save, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function AdminScriptsPage() {
  const [tab, setTab] = useState<'header' | 'footer'>('header');
  const [headerScripts, setHeaderScripts] = useState('');
  const [footerScripts, setFooterScripts] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/scripts/')
      .then((r) => r.json())
      .then((d) => {
        setHeaderScripts(d.headerScripts || '');
        setFooterScripts(d.footerScripts || '');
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
      const res = await fetch('/api/admin/scripts/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headerScripts, footerScripts }),
      });
      const data = await res.json();
      if (!res.ok) notify('err', data.error || 'Failed to save global scripts.');
      else notify('ok', 'Global Header & Footer scripts updated live!');
    } catch {
      notify('err', 'Network error saving scripts.');
    }
    setSaving(false);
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
        className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900">Global Header &amp; Footer Scripts</h2>
            <p className="text-xs text-neutral-500">
              Injected automatically across all public pages.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('header')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase ${
                tab === 'header' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              Header (&lt;head&gt;)
            </button>
            <button
              type="button"
              onClick={() => setTab('footer')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase ${
                tab === 'footer' ? 'bg-[#af872f] text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              Footer (&lt;/body&gt;)
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-sm text-neutral-500">Loading saved scripts...</p>
        ) : tab === 'header' ? (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="global-head" className="text-xs font-bold uppercase text-neutral-600">
                Global Header Scripts (GA4, GTM, Meta Pixel, Verification Meta)
              </label>
              <button
                type="button"
                onClick={() =>
                  setHeaderScripts((prev) =>
                    `${prev ? prev + '\n' : ''}<!-- Google tag (gtag.js) -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-XXXXXXXXXX');\n</script>`
                  )
                }
                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
              >
                + Insert GA4 Template
              </button>
            </div>
            <textarea
              id="global-head"
              rows={11}
              value={headerScripts}
              onChange={(e) => setHeaderScripts(e.target.value)}
              placeholder={'<script async src="https://..."></script>\n<meta name="..." content="..." />'}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3.5 font-mono text-xs outline-none focus:border-[#af872f] focus:bg-white"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="global-footer" className="mb-2 block text-xs font-bold uppercase text-neutral-600">
              Global Footer Scripts (Chat Widgets, Conversion Pixels, Custom JS)
            </label>
            <textarea
              id="global-footer"
              rows={11}
              value={footerScripts}
              onChange={(e) => setFooterScripts(e.target.value)}
              placeholder={'<!-- Chat widget, conversion pixel, or custom footer script -->\n<script>\n  // your script\n</script>'}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3.5 font-mono text-xs outline-none focus:border-[#af872f] focus:bg-white"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Global Scripts'}
        </button>
      </form>
    </div>
  );
}
