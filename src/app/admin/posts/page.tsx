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
import type { PostItem } from '@/lib/data';
import { Pagination } from '@/components/admin/Pagination';
import { OgImageField } from '@/components/admin/OgImageField';

const RichTextEditor = dynamic(
  () => import('@/components/admin/RichTextEditor').then((m) => m.RichTextEditor),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-neutral-200 p-4 text-xs text-neutral-500">
        Loading CKEditor...
      </div>
    ),
  }
);

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

type EditorStep = 'all' | 'content' | 'media' | 'seo';

function slugify(str: string) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function toDateTimeLocal(rawDate?: string | null): string {
  if (!rawDate) return new Date().toISOString().slice(0, 16);
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 16);
  return parsed.toISOString().slice(0, 16);
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [previewHtml, setPreviewHtml] = useState(false);
  const [editorStep, setEditorStep] = useState<EditorStep>('all');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<{
    id: number | null;
    title: string;
    slug: string;
    date: string;
    excerpt: string;
    contentHtml: string;
    featuredImage: string;
    featuredAlt: string;
    categoryIds: number[];
    tagNamesText: string;
    seoTitle: string;
    metaDescription: string;
    canonical: string;
    robots: string;
    keywords: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterTitle: string;
    twitterDescription: string;
    jsonLdText: string;
  } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/posts/', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  function startNew() {
    setPreviewHtml(false);
    setEditorStep('all');
    setEditing({
      id: null,
      title: '',
      slug: '',
      date: new Date().toISOString().slice(0, 16),
      excerpt: '',
      contentHtml: '<p>Start writing your authentic culinary story here...</p>',
      featuredImage: '',
      featuredAlt: '',
      categoryIds: categories[0] ? [categories[0].id] : [],
      tagNamesText: '',
      seoTitle: '',
      metaDescription: '',
      canonical: '',
      robots: 'index, follow',
      keywords: '',
      ogTitle: '',
      ogDescription: '',
      ogImage: '',
      twitterTitle: '',
      twitterDescription: '',
      jsonLdText: '[]',
    });
  }

  function startEdit(p: PostItem) {
    setPreviewHtml(false);
    setEditorStep('all');
    const s = p.seo || {};
    setEditing({
      id: p.id,
      title: p.title,
      slug: p.slug,
      date: toDateTimeLocal(p.date),
      excerpt: p.excerpt || '',
      contentHtml: p.contentHtml || '',
      featuredImage: p.featuredImage || '',
      featuredAlt: p.featuredAlt || '',
      categoryIds: (p.categories || []).map((c) => c.id),
      tagNamesText: (p.tags || []).map((t) => t.name).join(', '),
      seoTitle: s.title || '',
      metaDescription: s.metaDescription || '',
      canonical: s.canonical || `/${p.slug}/`,
      robots: s.robots || 'index, follow',
      keywords: s.keywords || '',
      ogTitle: s.openGraph?.['og:title'] || '',
      ogDescription: s.openGraph?.['og:description'] || '',
      ogImage: s.openGraph?.['og:image'] || '',
      twitterTitle: s.twitter?.['twitter:title'] || '',
      twitterDescription: s.twitter?.['twitter:description'] || '',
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
      notify('err', 'Invalid JSON-LD format.');
      setSaving(false);
      return;
    }

    const payload = {
      title: editing.title,
      slug: editing.slug || slugify(editing.title),
      date: editing.date,
      excerpt: editing.excerpt,
      contentHtml: editing.contentHtml,
      featuredImage: editing.featuredImage || null,
      featuredAlt: editing.featuredAlt,
      categoryIds: editing.categoryIds,
      tagNames: editing.tagNamesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      seo: {
        title: editing.seoTitle,
        metaDescription: editing.metaDescription,
        canonical: editing.canonical,
        robots: editing.robots,
        keywords: editing.keywords || null,
        openGraph: {
          'og:title': editing.ogTitle,
          'og:description': editing.ogDescription,
          'og:image': editing.ogImage,
        },
        twitter: {
          'twitter:title': editing.twitterTitle,
          'twitter:description': editing.twitterDescription,
        },
        jsonLd: parsedJsonLd,
      },
    };

    try {
      const url = editing.id ? `/api/admin/posts/${editing.id}/` : '/api/admin/posts/';
      const method = editing.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) notify('err', data.error || 'Failed to save blog post.');
      else {
        notify('ok', editing.id ? 'Blog post updated!' : 'Blog post published!');
        setEditing(null);
        await loadPosts();
      }
    } catch {
      notify('err', 'Network error saving post.');
    }
    setSaving(false);
  }

  async function handleDelete(p: PostItem) {
    if (!confirm(`Delete "${p.title}"?`)) return;
    const res = await fetch(`/api/admin/posts/${p.id}/`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Failed to delete post.');
      return;
    }
    notify('ok', 'Post deleted.');
    await loadPosts();
  }

  const filtered = posts.filter(
    (p) =>
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.slug.toLowerCase().includes(query.toLowerCase())
  );
  const perPage = 8;
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  const showContent = editorStep === 'all' || editorStep === 'content';
  const showMedia = editorStep === 'all' || editorStep === 'media';
  const showSeo = editorStep === 'all' || editorStep === 'seo';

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
          {toast.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:px-6">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-neutral-900">
                {editing.id ? `Edit Blog Post #${editing.id}` : 'New Blog Post'}
              </h2>
              {editing.slug && (
                <p className="truncate text-xs text-neutral-500">/{editing.slug}/</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'All Details' },
                  { id: 'content', label: 'Content' },
                  { id: 'media', label: 'Images & Tags' },
                  { id: 'seo', label: 'SEO & OG Image' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setEditorStep(st.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    editorStep === st.id
                      ? 'bg-[#af872f] text-white'
                      : 'border border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-amber-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}

              {editing.id && editing.slug && (
                <Link
                  href={`/${editing.slug}/`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#8f6b1e]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </Link>
              )}

              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                ← Back
              </button>
            </div>
          </div>

          {/* 1. Core Details & Article Content */}
          {showContent && (
            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
              <div className="border-b border-neutral-100 pb-2.5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-800">
                  1. Basic Details &amp; Article Content
                </h3>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                    Title*
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => {
                      const v = e.target.value;
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: v,
                              slug: prev.id === null ? slugify(v) : prev.slug,
                            }
                          : null
                      );
                    }}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#af872f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                    Slug*
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: slugify(e.target.value) })
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#af872f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                    Publish Date
                  </label>
                  <input
                    type="datetime-local"
                    value={editing.date}
                    onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                  Excerpt / Summary
                </label>
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  placeholder="Short summary shown on the blog listing page..."
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-[#af872f]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-neutral-600">
                    Article Content (CKEditor 5)*
                  </label>
                  <button
                    type="button"
                    onClick={() => setPreviewHtml(!previewHtml)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                  >
                    {previewHtml ? (
                      <Code className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    {previewHtml ? 'Back to Editor' : 'Live Preview'}
                  </button>
                </div>
                {previewHtml ? (
                  <div
                    className="wp-prose rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4"
                    dangerouslySetInnerHTML={{ __html: editing.contentHtml }}
                  />
                ) : (
                  <RichTextEditor
                    key={editing.id ?? 'new-post'}
                    value={editing.contentHtml}
                    onChange={(html) =>
                      setEditing((prev) => (prev ? { ...prev, contentHtml: html } : null))
                    }
                  />
                )}
              </div>
            </div>
          )}

          {/* 2. Featured Image Local Upload + Categories & Tags */}
          {showMedia && (
            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
              <div className="border-b border-neutral-100 pb-2.5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-800">
                  2. Featured Image Upload, Categories &amp; Tags
                </h3>
              </div>

              <OgImageField
                label="Featured Image (URL or Local Computer Upload)"
                folder="blog"
                value={editing.featuredImage}
                placeholder="/wp-content/uploads/... or upload from your computer"
                onChange={(nextUrl) =>
                  setEditing((prev) => (prev ? { ...prev, featuredImage: nextUrl } : null))
                }
              />

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                    Featured Image Alt Text
                  </label>
                  <input
                    type="text"
                    value={editing.featuredAlt}
                    onChange={(e) =>
                      setEditing({ ...editing, featuredAlt: e.target.value })
                    }
                    placeholder="Descriptive alt text for accessibility & image SEO"
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editing.tagNamesText}
                    onChange={(e) =>
                      setEditing({ ...editing, tagNamesText: e.target.value })
                    }
                    placeholder="e.g. Indian Food, Warners Bay, Curry"
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-neutral-600">
                  Categories
                </label>
                <div className="flex flex-wrap gap-2 rounded-xl border border-neutral-200 p-3">
                  {categories.map((c) => {
                    const checked = editing.categoryIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editing.categoryIds, c.id]
                              : editing.categoryIds.filter((id) => id !== c.id);
                            setEditing({ ...editing, categoryIds: next });
                          }}
                        />
                        {c.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. SEO, OG Image Local Upload & Schema */}
          {showSeo && (
            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
              <div className="border-b border-neutral-100 pb-2.5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-800">
                  3. SEO Metadata, Social OG Image &amp; JSON-LD Schema
                </h3>
              </div>

              <OgImageField
                label="SEO OG Image (URL or Local Computer Upload)"
                folder="og"
                value={editing.ogImage}
                onChange={(nextUrl) =>
                  setEditing((prev) => (prev ? { ...prev, ogImage: nextUrl } : null))
                }
              />

              <div className="grid gap-3 md:grid-cols-2">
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
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Canonical URL
                  </label>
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
                    onChange={(e) =>
                      setEditing({ ...editing, metaDescription: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Robots
                  </label>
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
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    SEO Keywords
                  </label>
                  <input
                    type="text"
                    value={editing.keywords}
                    onChange={(e) => setEditing({ ...editing, keywords: e.target.value })}
                    placeholder="Optional focus keywords"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    OpenGraph (OG) Title
                  </label>
                  <input
                    type="text"
                    value={editing.ogTitle}
                    onChange={(e) => setEditing({ ...editing, ogTitle: e.target.value })}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Twitter Title
                  </label>
                  <input
                    type="text"
                    value={editing.twitterTitle}
                    onChange={(e) =>
                      setEditing({ ...editing, twitterTitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    OpenGraph (OG) Description
                  </label>
                  <textarea
                    rows={2}
                    value={editing.ogDescription}
                    onChange={(e) =>
                      setEditing({ ...editing, ogDescription: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Twitter Description
                  </label>
                  <textarea
                    rows={2}
                    value={editing.twitterDescription}
                    onChange={(e) =>
                      setEditing({ ...editing, twitterDescription: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    JSON-LD Schema Array
                  </label>
                  <textarea
                    rows={4}
                    value={editing.jsonLdText}
                    onChange={(e) =>
                      setEditing({ ...editing, jsonLdText: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 p-2.5 font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Save Bar */}
          <div className="flex flex-wrap justify-end gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:px-6">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Blog Post'}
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
                  setPage(1);
                }}
                placeholder="Search posts by title or slug..."
                className="w-full rounded-xl border border-neutral-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#af872f]"
              />
            </div>
            <button
              type="button"
              onClick={startNew}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#af872f] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
            >
              <Plus className="h-4 w-4" /> Add Blog Post
            </button>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-neutral-500">Loading posts...</p>
          ) : (
            <>
              {/* Mobile / Tablet Cards */}
              <div className="space-y-2.5 md:hidden">
                {pageItems.map((p) => (
                  <div key={p.id} className="rounded-xl border border-neutral-200 p-3.5">
                    <p className="text-sm font-semibold text-neutral-900">{p.title}</p>
                    <p className="mt-0.5 truncate text-xs text-neutral-500">/{p.slug}/</p>
                    <div className="mt-2 flex items-center justify-between text-xs text-neutral-500">
                      <span>{new Date(p.date).toLocaleDateString('en-AU')}</span>
                      <span>{p.categories.map((c) => c.name).join(', ') || 'Uncategorized'}</span>
                    </div>
                    <div className="mt-2.5 flex gap-2 border-t border-neutral-100 pt-2.5">
                      <Link
                        href={`/${p.slug}/`}
                        target="_blank"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 py-1.5 text-xs font-semibold text-neutral-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> View
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-50 py-1.5 text-xs font-semibold text-[#af872f]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block">
                <table className="w-full table-fixed text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                      <th className="w-[48%] py-2.5 pr-3">Title &amp; Slug</th>
                      <th className="w-[22%] py-2.5 pr-3">Categories</th>
                      <th className="w-[14%] py-2.5 pr-3">Date</th>
                      <th className="w-[16%] py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {pageItems.map((p) => (
                      <tr key={p.id} className="hover:bg-amber-50/40">
                        <td className="py-2.5 pr-3">
                          <p className="truncate font-semibold text-neutral-900">{p.title}</p>
                          <p className="truncate text-xs text-neutral-500">/{p.slug}/</p>
                        </td>
                        <td className="truncate py-2.5 pr-3 text-xs text-neutral-600">
                          {p.categories.map((c) => c.name).join(', ') || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-xs text-neutral-500">
                          {new Date(p.date).toLocaleDateString('en-AU')}
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/${p.slug}/`}
                              target="_blank"
                              className="rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100"
                              title="View"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => startEdit(p)}
                              className="rounded-lg border border-amber-200 bg-amber-50 p-1.5 text-[#af872f] hover:bg-amber-100"
                              title="Edit"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p)}
                              className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={page}
                totalItems={filtered.length}
                perPage={perPage}
                onPageChange={setPage}
                label="posts"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
