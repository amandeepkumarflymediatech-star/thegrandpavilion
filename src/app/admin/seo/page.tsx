'use client';

import { useEffect, useState, useCallback } from 'react';
import { Save, Search, Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { SeoPageSummary } from '@/lib/content';
import type { ExportedSeo } from '@/lib/seo';
import { Pagination } from '@/components/admin/Pagination';
import { OgImageField } from '@/components/admin/OgImageField';

type SeoMode = 'pages' | 'posts';
type SeoTab = 'basic' | 'social' | 'schema';

interface PostSeoSummary {
  id: number;
  slug: string;
  title: string;
  path: string;
  seo: ExportedSeo;
}

export default function AdminSeoPage() {
  const [mode, setMode] = useState<SeoMode>('pages');
  const [pages, setPages] = useState<SeoPageSummary[]>([]);
  const [posts, setPosts] = useState<PostSeoSummary[]>([]);
  const [query, setQuery] = useState('');
  const [selectorPage, setSelectorPage] = useState(1);
  const [selectedPageSlug, setSelectedPageSlug] = useState('home');
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newPageLabel, setNewPageLabel] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  const [seoTab, setSeoTab] = useState<SeoTab>('basic');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [form, setForm] = useState({
    title: '',
    metaDescription: '',
    robots: 'index, follow',
    canonical: '',
    keywords: '',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    twitterTitle: '',
    twitterDescription: '',
    jsonLdText: '[]',
  });

  const loadData = useCallback(async () => {
    try {
      const r = await fetch('/api/admin/seo/');
      if (r.ok) {
        const d = await r.json();
        setPages(d.pages || []);
        setPosts(d.posts || []);
        if (!selectedPostId && d.posts?.[0]?.id) {
          setSelectedPostId(d.posts[0].id);
        }
      }
    } catch {}
  }, [selectedPostId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (creatingNew) return;
    let s: ExportedSeo = {};
    let fallbackPath = '/';
    if (mode === 'pages') {
      const found = pages.find((p) => p.slug === selectedPageSlug) || pages[0];
      if (!found) return;
      s = found.seo || {};
      fallbackPath = found.path;
    } else {
      const found = posts.find((p) => p.id === selectedPostId) || posts[0];
      if (!found) return;
      s = found.seo || {};
      fallbackPath = found.path;
    }
    setForm({
      title: s.title || '',
      metaDescription: s.metaDescription || '',
      robots: s.robots || 'index, follow',
      canonical: s.canonical || fallbackPath,
      keywords: s.keywords || '',
      ogTitle: s.openGraph?.['og:title'] || '',
      ogDescription: s.openGraph?.['og:description'] || '',
      ogImage: s.openGraph?.['og:image'] || '',
      twitterTitle: s.twitter?.['twitter:title'] || '',
      twitterDescription: s.twitter?.['twitter:description'] || '',
      jsonLdText: JSON.stringify(s.jsonLd || [], null, 2),
    });
  }, [mode, selectedPageSlug, selectedPostId, pages, posts, creatingNew]);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  function startNewSeoPage() {
    setMode('pages');
    setCreatingNew(true);
    setSeoTab('basic');
    setNewPageLabel('');
    setNewPageSlug('');
    setForm({
      title: '',
      metaDescription: '',
      robots: 'index, follow',
      canonical: '',
      keywords: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      twitterTitle: '',
      twitterDescription: '',
      jsonLdText: '[]',
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    try {
      parsedJsonLd = JSON.parse(form.jsonLdText || '[]');
    } catch {
      notify('err', 'Invalid JSON-LD JSON syntax.');
      setSaving(false);
      return;
    }

    const seoPayload = {
      title: form.title || null,
      metaDescription: form.metaDescription || null,
      robots: form.robots || 'index, follow',
      canonical: form.canonical || null,
      keywords: form.keywords || null,
      openGraph: {
        'og:title': form.ogTitle,
        'og:description': form.ogDescription,
        'og:image': form.ogImage,
      },
      twitter: {
        'twitter:title': form.twitterTitle,
        'twitter:description': form.twitterDescription,
      },
      jsonLd: parsedJsonLd,
    };

    try {
      if (creatingNew) {
        const res = await fetch('/api/admin/seo/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: newPageLabel,
            slug: newPageSlug || newPageLabel,
            seo: seoPayload,
          }),
        });
        const data = await res.json();
        if (!res.ok) notify('err', data.error || 'Failed to create SEO page.');
        else {
          notify('ok', `Created SEO page ${data.path}`);
          setCreatingNew(false);
          setSelectedPageSlug(data.slug);
          await loadData();
        }
      } else if (mode === 'posts') {
        const target = posts.find((p) => p.id === selectedPostId);
        if (!target) {
          setSaving(false);
          return;
        }
        const res = await fetch('/api/admin/seo/', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'post', id: target.id, seo: seoPayload }),
        });
        const data = await res.json();
        if (!res.ok) notify('err', data.error || 'Failed to update post SEO.');
        else {
          notify('ok', `Saved SEO for post ${target.path}`);
          await loadData();
        }
      } else {
        const target = pages.find((p) => p.slug === selectedPageSlug);
        if (!target) {
          setSaving(false);
          return;
        }
        const res = await fetch('/api/admin/seo/', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'page',
            slug: target.slug,
            path: target.path,
            label: target.label,
            seo: seoPayload,
          }),
        });
        const data = await res.json();
        if (!res.ok) notify('err', data.error || 'Failed to update page SEO.');
        else {
          notify('ok', `Saved SEO for ${target.path}`);
          await loadData();
        }
      }
    } catch {
      notify('err', 'Network error saving SEO.');
    }
    setSaving(false);
  }

  async function handleDeletePageSeo(slug: string, resetOnly: boolean) {
    const msg = resetOnly
      ? `Reset custom SEO override for "/${slug}/" back to defaults?`
      : `Delete custom SEO page "/${slug}/"?`;
    if (!confirm(msg)) return;
    const res = await fetch(
      `/api/admin/seo/?slug=${encodeURIComponent(slug)}${resetOnly ? '&reset=1' : ''}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      notify('ok', resetOnly ? `Reset SEO override for /${slug}/` : `Deleted /${slug}/`);
      if (!resetOnly) setSelectedPageSlug('home');
      await loadData();
    } else {
      const d = await res.json();
      notify('err', d.error || 'Failed to delete SEO entry');
    }
  }

  async function handleResetPostSeo(postId: number) {
    if (!confirm('Reset this post SEO back to default?')) return;
    const res = await fetch(`/api/admin/seo/?kind=post&id=${postId}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Post SEO reset to default.');
      await loadData();
    } else {
      const d = await res.json();
      notify('err', d.error || 'Failed to reset post SEO');
    }
  }

  const filteredItems =
    mode === 'pages'
      ? pages.filter(
          (p) =>
            !query.trim() ||
            p.label.toLowerCase().includes(query.toLowerCase()) ||
            p.path.toLowerCase().includes(query.toLowerCase())
        )
      : posts.filter(
          (p) =>
            !query.trim() ||
            p.title.toLowerCase().includes(query.toLowerCase()) ||
            p.path.toLowerCase().includes(query.toLowerCase())
        );

  const pagedItems = filteredItems.slice((selectorPage - 1) * 5, selectorPage * 5);
  const currentPageTarget = pages.find((p) => p.slug === selectedPageSlug);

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

      {/* Mode Switch + Create Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('pages');
              setCreatingNew(false);
              setSelectorPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              mode === 'pages' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            Pages SEO ({pages.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('posts');
              setCreatingNew(false);
              setSelectorPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              mode === 'posts' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            Blog Posts SEO ({posts.length})
          </button>
        </div>

        <button
          type="button"
          onClick={startNewSeoPage}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
        >
          <Plus className="h-4 w-4" /> New SEO Page
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Paginated Selector */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs lg:col-span-4">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectorPage(1);
              }}
              placeholder={mode === 'pages' ? 'Filter pages...' : 'Filter blog posts...'}
              className="w-full rounded-lg border border-neutral-300 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#af872f]"
            />
          </div>

          <div className="space-y-1.5">
            {mode === 'pages'
              ? (pagedItems as SeoPageSummary[]).map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      setSelectedPageSlug(p.slug);
                    }}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      !creatingNew && selectedPageSlug === p.slug
                        ? 'bg-[#af872f] font-semibold text-white'
                        : 'bg-neutral-50 text-neutral-700 hover:bg-amber-50'
                    }`}
                  >
                    <div className="truncate">{p.label}</div>
                    <div className={`truncate text-xs ${!creatingNew && selectedPageSlug === p.slug ? 'text-amber-100' : 'text-neutral-400'}`}>
                      {p.path}
                    </div>
                  </button>
                ))
              : (pagedItems as PostSeoSummary[]).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      setSelectedPostId(p.id);
                    }}
                    className={`w-full rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      selectedPostId === p.id
                        ? 'bg-[#af872f] font-semibold text-white'
                        : 'bg-neutral-50 text-neutral-700 hover:bg-amber-50'
                    }`}
                  >
                    <div className="truncate">{p.title}</div>
                    <div className={`truncate text-xs ${selectedPostId === p.id ? 'text-amber-100' : 'text-neutral-400'}`}>
                      {p.path}
                    </div>
                  </button>
                ))}
          </div>

          <Pagination
            page={selectorPage}
            totalItems={filteredItems.length}
            perPage={5}
            onPageChange={setSelectorPage}
            label={mode === 'pages' ? 'pages' : 'posts'}
          />
        </div>

        {/* Tabbed SEO Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <h2 className="text-base font-bold text-neutral-900">
              {creatingNew
                ? 'Create New Page + SEO'
                : mode === 'pages'
                ? `SEO — ${currentPageTarget?.path || '/'}`
                : `Post SEO — ${posts.find((p) => p.id === selectedPostId)?.path || ''}`}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'basic' as SeoTab, label: 'Meta & Robots' },
                { id: 'social' as SeoTab, label: 'OpenGraph & Twitter' },
                { id: 'schema' as SeoTab, label: 'JSON-LD' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSeoTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    seoTab === t.id
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-amber-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {creatingNew && (
            <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Page Name*</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Private Events"
                  value={newPageLabel}
                  onChange={(e) => setNewPageLabel(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">URL Slug</label>
                <input
                  type="text"
                  placeholder="private-events"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {seoTab === 'basic' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                  Meta Title ({form.title.length} chars)
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm outline-none focus:border-[#af872f]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                  Meta Description ({form.metaDescription.length}/160)
                </label>
                <textarea
                  rows={3}
                  value={form.metaDescription}
                  onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm outline-none focus:border-[#af872f]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Robots</label>
                  <select
                    value={form.robots}
                    onChange={(e) => setForm({ ...form, robots: e.target.value })}
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                  >
                    <option value="index, follow">index, follow</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="noindex, nofollow">noindex, nofollow</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Canonical URL</label>
                  <input
                    type="text"
                    value={form.canonical}
                    onChange={(e) => setForm({ ...form, canonical: e.target.value })}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {seoTab === 'social' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <OgImageField
                  label="OG Image (URL or Local Upload)"
                  folder="og"
                  value={form.ogImage}
                  onChange={(nextUrl) => setForm((prev) => ({ ...prev, ogImage: nextUrl }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">OG Title</label>
                <input
                  type="text"
                  value={form.ogTitle}
                  onChange={(e) => setForm({ ...form, ogTitle: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">OG Description</label>
                <textarea
                  rows={2}
                  value={form.ogDescription}
                  onChange={(e) => setForm({ ...form, ogDescription: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Twitter Title</label>
                <input
                  type="text"
                  value={form.twitterTitle}
                  onChange={(e) => setForm({ ...form, twitterTitle: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Twitter Description</label>
                <input
                  type="text"
                  value={form.twitterDescription}
                  onChange={(e) => setForm({ ...form, twitterDescription: e.target.value })}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {seoTab === 'schema' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">JSON-LD Schema Array</label>
              <textarea
                rows={9}
                value={form.jsonLdText}
                onChange={(e) => setForm({ ...form, jsonLdText: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 p-3 font-mono text-xs"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
            {!creatingNew && mode === 'pages' && currentPageTarget ? (
              <button
                type="button"
                onClick={() => handleDeletePageSeo(currentPageTarget.slug, !currentPageTarget.isCustom)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {currentPageTarget.isCustom ? 'Delete SEO Page' : 'Reset SEO Override'}
              </button>
            ) : !creatingNew && mode === 'posts' && selectedPostId ? (
              <button
                type="button"
                onClick={() => handleResetPostSeo(selectedPostId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" /> Reset Post SEO
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-2">
              {creatingNew && (
                <button
                  type="button"
                  onClick={() => setCreatingNew(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : creatingNew ? 'Create SEO Page' : 'Save SEO'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
