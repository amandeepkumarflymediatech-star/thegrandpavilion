'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Save,
  Eye,
  Code,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { DynamicPageRecord } from '@/lib/content';
import { Pagination } from '@/components/admin/Pagination';
import { OgImageField } from '@/components/admin/OgImageField';

const RichTextEditor = dynamic(
  () => import('@/components/admin/RichTextEditor').then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <div className="rounded-xl border border-neutral-200 p-4 text-xs text-neutral-500">Loading CKEditor...</div> }
);

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function AdminPagesManager() {
  const [pages, setPages] = useState<DynamicPageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [pageNum, setPageNum] = useState(1);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [editorTab, setEditorTab] = useState<'all' | 'content' | 'seo'>('all');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<{
    isNew: boolean;
    isCustom: boolean;
    slug: string;
    path: string;
    h1: string;
    contentHtml: string;
    seoTitle: string;
    metaDescription: string;
    robots: string;
    canonical: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    jsonLdText: string;
  } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/pages/');
      if (res.ok) {
        const data = await res.json();
        setPages(data.pages || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  function startNew() {
    setPreview(false);
    setEditorTab('all');
    setEditing({
      isNew: true,
      isCustom: true,
      slug: '',
      path: '/',
      h1: '',
      contentHtml: '<h2>New Page Section</h2>\n<p>Add dynamic page content here...</p>',
      seoTitle: '',
      metaDescription: '',
      robots: 'index, follow',
      canonical: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      jsonLdText: '[]',
    });
  }

  function startEdit(p: DynamicPageRecord) {
    setPreview(false);
    setEditorTab('all');
    const s = p.seo || {};
    setEditing({
      isNew: false,
      isCustom: Boolean(p.isCustom),
      slug: p.slug,
      path: p.path,
      h1: p.h1 || p.slug,
      contentHtml: p.contentHtml || '',
      seoTitle: s.title || '',
      metaDescription: s.metaDescription || '',
      robots: s.robots || 'index, follow',
      canonical: s.canonical || p.path,
      ogTitle: s.openGraph?.['og:title'] || '',
      ogDescription: s.openGraph?.['og:description'] || '',
      ogImage: s.openGraph?.['og:image'] || '',
      jsonLdText: JSON.stringify(s.jsonLd || [], null, 2),
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    try {
      parsedJsonLd = JSON.parse(editing.jsonLdText || '[]');
    } catch {
      notify('err', 'Invalid JSON-LD JSON syntax.');
      setSaving(false);
      return;
    }

    const finalSlug = editing.isNew ? slugify(editing.slug || editing.h1) : editing.slug;
    const payload = {
      slug: finalSlug,
      path: editing.isNew ? `/${finalSlug}/` : editing.path,
      h1: editing.h1,
      contentHtml: editing.contentHtml,
      seo: {
        title: editing.seoTitle || `${editing.h1} | The Grand Pavilion`,
        metaDescription: editing.metaDescription || null,
        robots: editing.robots || 'index, follow',
        canonical: editing.canonical || (editing.isNew ? `/${finalSlug}/` : editing.path),
        openGraph: {
          'og:title': editing.ogTitle || editing.seoTitle || editing.h1,
          'og:description': editing.ogDescription || editing.metaDescription,
          ...(editing.ogImage ? { 'og:image': editing.ogImage } : {}),
        },
        jsonLd: parsedJsonLd,
      },
    };

    try {
      const res = await fetch('/api/admin/pages/', {
        method: editing.isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) notify('err', data.error || 'Failed to save page.');
      else {
        notify('ok', editing.isNew ? `Created page /${finalSlug}/` : `Updated ${payload.path}`);
        setEditing(null);
        await loadPages();
      }
    } catch {
      notify('err', 'Network error saving page.');
    }
    setSaving(false);
  }

  async function handleDelete(slug: string) {
    if (!confirm(`Delete custom page /${slug}/?`)) return;
    const res = await fetch(`/api/admin/pages/?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Custom page deleted.');
      await loadPages();
    } else {
      const d = await res.json();
      notify('err', d.error || 'Failed to delete page.');
    }
  }

  const filtered = pages.filter(
    (p) =>
      !query.trim() ||
      p.h1.toLowerCase().includes(query.toLowerCase()) ||
      p.path.toLowerCase().includes(query.toLowerCase())
  );
  const perPage = 6;
  const pagedPages = filtered.slice((pageNum - 1) * perPage, pageNum * perPage);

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

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-3">
            <h2 className="text-lg font-bold text-neutral-900">
              {editing.isNew ? 'Create New Page' : `Edit Page: ${editing.path}`}
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditorTab('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editorTab === 'all' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-neutral-50'
                }`}
              >
                All Details
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('content')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editorTab === 'content' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-neutral-50'
                }`}
              >
                Content
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('seo')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editorTab === 'seo' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-neutral-50'
                }`}
              >
                SEO &amp; OG Image
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700"
              >
                ← Back
              </button>
            </div>
          </div>

          {(editorTab === 'all' || editorTab === 'content') && (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Heading (H1)*</label>
                  <input
                    type="text"
                    required
                    value={editing.h1}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing((prev) =>
                        prev ? { ...prev, h1: v, slug: prev.isNew ? slugify(v) : prev.slug } : null
                      );
                    }}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">URL Slug</label>
                  <input
                    type="text"
                    disabled={!editing.isNew}
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm disabled:bg-neutral-100"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-neutral-600">Page Content (CKEditor 5)</label>
                  <button
                    type="button"
                    onClick={() => setPreview(!preview)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                  >
                    {preview ? <Code className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {preview ? 'Back to Editor' : 'Live Preview'}
                  </button>
                </div>
                {preview ? (
                  <div
                    className="wp-prose rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4"
                    dangerouslySetInnerHTML={{ __html: editing.contentHtml }}
                  />
                ) : (
                  <RichTextEditor
                    key={editing.slug || 'new-page'}
                    value={editing.contentHtml}
                    onChange={(html) => setEditing((prev) => (prev ? { ...prev, contentHtml: html } : null))}
                  />
                )}
              </div>
            </div>
          )}

          {(editorTab === 'all' || editorTab === 'seo') && (
            <div className="grid gap-3 border-t border-neutral-100 pt-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  SEO Title ({editing.seoTitle.length} chars)
                </label>
                <input
                  type="text"
                  value={editing.seoTitle}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Canonical URL</label>
                <input
                  type="text"
                  value={editing.canonical}
                  onChange={(e) => setEditing({ ...editing, canonical: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Meta Description ({editing.metaDescription.length}/160)
                </label>
                <textarea
                  rows={2}
                  value={editing.metaDescription}
                  onChange={(e) => setEditing({ ...editing, metaDescription: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Robots</label>
                <select
                  value={editing.robots}
                  onChange={(e) => setEditing({ ...editing, robots: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="index, follow">index, follow</option>
                  <option value="noindex, follow">noindex, follow</option>
                  <option value="noindex, nofollow">noindex, nofollow</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">OG Title</label>
                <input
                  type="text"
                  value={editing.ogTitle}
                  onChange={(e) => setEditing({ ...editing, ogTitle: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">OG Description</label>
                <input
                  type="text"
                  value={editing.ogDescription}
                  onChange={(e) => setEditing({ ...editing, ogDescription: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <OgImageField
                  label="OG Image (URL or Local Upload)"
                  folder="og"
                  value={editing.ogImage}
                  onChange={(nextUrl) =>
                    setEditing((prev) => (prev ? { ...prev, ogImage: nextUrl } : null))
                  }
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-neutral-700">JSON-LD Schema</label>
                <textarea
                  rows={4}
                  value={editing.jsonLdText}
                  onChange={(e) => setEditing({ ...editing, jsonLdText: e.target.value })}
                  className="w-full rounded-lg border border-neutral-300 p-2.5 font-mono text-xs"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-neutral-100 pt-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-5 py-2 text-xs font-bold uppercase text-white hover:bg-[#c79a39]"
            >
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Page'}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPageNum(1);
                }}
                placeholder="Search pages..."
                className="w-full rounded-xl border border-neutral-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#af872f]"
              />
            </div>
            <button
              type="button"
              onClick={startNew}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#af872f] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
            >
              <Plus className="h-4 w-4" /> Create Custom Page
            </button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-neutral-500">Loading pages...</p>
          ) : (
            <>
              <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                {pagedPages.map((p) => (
                  <div
                    key={p.slug}
                    className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4 transition hover:border-[#af872f]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 font-bold text-neutral-900">{p.h1 || p.slug}</h3>
                        {p.isCustom && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-[#af872f]">{p.path}</p>
                      <p className="mt-1.5 line-clamp-2 text-xs text-neutral-600">
                        {p.seo?.title || '(No custom SEO title)'}
                      </p>
                    </div>
                    <div className="mt-3 flex gap-2 border-t border-neutral-200/70 pt-3">
                      <Link
                        href={p.path}
                        target="_blank"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#af872f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c79a39]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      {p.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p.slug)}
                          className="rounded-lg bg-red-50 px-2.5 py-1.5 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Pagination
                page={pageNum}
                totalItems={filtered.length}
                perPage={perPage}
                onPageChange={setPageNum}
                label="pages"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
