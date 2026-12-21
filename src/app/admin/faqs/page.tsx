'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Save,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  Eye,
  EyeOff,
  HelpCircle,
} from 'lucide-react';
import { Pagination } from '@/components/admin/Pagination';

interface FaqItem {
  question: string;
  answer: string;
}

interface FaqSectionConfig {
  slug: string;
  label: string;
  path: string;
  enabled: boolean;
  eyebrow: string;
  heading: string;
  items: FaqItem[];
}

const SECTIONS_PER_PAGE = 5;
const FAQS_PER_PAGE = 4;

export default function AdminFaqsPage() {
  const [sections, setSections] = useState<FaqSectionConfig[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('home');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [sectionSearch, setSectionSearch] = useState('');
  const [sectionPage, setSectionPage] = useState(1);

  const [faqSearch, setFaqSearch] = useState('');
  const [faqPage, setFaqPage] = useState(1);

  const [editingMeta, setEditingMeta] = useState({
    enabled: true,
    eyebrow: '',
    heading: '',
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newFaq, setNewFaq] = useState<FaqItem>({ question: '', answer: '' });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<FaqItem>({ question: '', answer: '' });
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  function notify(type: 'ok' | 'err', msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }

  const syncSelectedState = useCallback(
    (allSections: FaqSectionConfig[], targetSlug: string) => {
      const active =
        allSections.find((s) => s.slug === targetSlug) || allSections[0] || null;
      if (active) {
        setSelectedSlug(active.slug);
        setEditingMeta({
          enabled: active.enabled,
          eyebrow: active.eyebrow,
          heading: active.heading,
        });
      }
    },
    [],
  );

  const loadFaqs = useCallback(
    async (slugOverride?: string) => {
      setLoading(true);
      try {
        const target = slugOverride || selectedSlug || 'home';
        const res = await fetch(
          `/api/admin/faqs/?section=${encodeURIComponent(target)}`,
          { cache: 'no-store' },
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load FAQs');
        const list: FaqSectionConfig[] = Array.isArray(data.sections)
          ? data.sections
          : [];
        setSections(list);
        syncSelectedState(list, target);
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Failed to load FAQs');
      } finally {
        setLoading(false);
      }
    },
    [selectedSlug, syncSelectedState],
  );

  useEffect(() => {
    void loadFaqs('home');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentSection = useMemo(
    () => sections.find((s) => s.slug === selectedSlug) || sections[0] || null,
    [sections, selectedSlug],
  );

  function selectSection(sec: FaqSectionConfig) {
    setSelectedSlug(sec.slug);
    setEditingMeta({
      enabled: sec.enabled,
      eyebrow: sec.eyebrow,
      heading: sec.heading,
    });
    setFaqSearch('');
    setFaqPage(1);
    setEditingIndex(null);
    setShowAddForm(false);
  }

  function applyApiSectionUpdate(
    updatedSection: FaqSectionConfig | null | undefined,
    fallbackSlug: string,
  ) {
    if (!updatedSection) return;
    setSections((prev) =>
      prev.map((s) => (s.slug === updatedSection.slug ? updatedSection : s)),
    );
    if (updatedSection.slug === fallbackSlug) {
      setEditingMeta({
        enabled: updatedSection.enabled,
        eyebrow: updatedSection.eyebrow,
        heading: updatedSection.heading,
      });
    }
  }

  async function handleSaveSectionMeta(e?: React.FormEvent, nextEnabled?: boolean) {
    if (e) e.preventDefault();
    if (!currentSection) return;
    const enabledVal = nextEnabled !== undefined ? nextEnabled : editingMeta.enabled;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/faqs/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'section_meta',
          section: currentSection.slug,
          enabled: enabledVal,
          eyebrow: editingMeta.eyebrow.trim() || 'FAQ',
          heading: editingMeta.heading.trim() || `${currentSection.label} FAQs`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save section settings');
      applyApiSectionUpdate(data.section, currentSection.slug);
      notify(
        'ok',
        nextEnabled !== undefined
          ? `${currentSection.label} FAQ section ${enabledVal ? 'enabled' : 'hidden'}.`
          : `Saved section settings for ${currentSection.label}.`,
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSection) return;
    if (!newFaq.question.trim() || !newFaq.answer.trim()) {
      notify('err', 'Question and answer are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/faqs/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: currentSection.slug,
          question: newFaq.question.trim(),
          answer: newFaq.answer.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add FAQ');
      applyApiSectionUpdate(data.section, currentSection.slug);
      const nextCount = data.section?.items?.length || 1;
      setNewFaq({ question: '', answer: '' });
      setShowAddForm(false);
      setFaqPage(Math.max(1, Math.ceil(nextCount / FAQS_PER_PAGE)));
      notify('ok', `FAQ added to ${currentSection.label}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Add failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(index: number) {
    if (!currentSection) return;
    if (!editDraft.question.trim() || !editDraft.answer.trim()) {
      notify('err', 'Question and answer cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/faqs/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: currentSection.slug,
          index,
          question: editDraft.question.trim(),
          answer: editDraft.answer.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      applyApiSectionUpdate(data.section, currentSection.slug);
      setEditingIndex(null);
      notify('ok', `FAQ #${index + 1} updated in ${currentSection.label}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(index: number, move: 'up' | 'down') {
    if (!currentSection) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/faqs/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: currentSection.slug,
          index,
          move,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reorder failed');
      applyApiSectionUpdate(data.section, currentSection.slug);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Reorder failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(index: number) {
    if (!currentSection) return;
    if (!confirm(`Delete FAQ #${index + 1} from ${currentSection.label}?`)) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/faqs/?section=${encodeURIComponent(currentSection.slug)}&index=${index}`,
        { method: 'DELETE' },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      applyApiSectionUpdate(data.section, currentSection.slug);
      const nextCount = data.section?.items?.length || 0;
      const maxPage = Math.max(1, Math.ceil(nextCount / FAQS_PER_PAGE));
      if (faqPage > maxPage) setFaqPage(maxPage);
      notify('ok', `FAQ deleted from ${currentSection.label}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setSaving(false);
    }
  }

  const filteredSections = useMemo(() => {
    const q = sectionSearch.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.path.toLowerCase().includes(q),
    );
  }, [sections, sectionSearch]);

  const totalSectionPages = Math.max(
    1,
    Math.ceil(filteredSections.length / SECTIONS_PER_PAGE),
  );
  const safeSectionPage = Math.min(sectionPage, totalSectionPages);
  const paginatedSections = filteredSections.slice(
    (safeSectionPage - 1) * SECTIONS_PER_PAGE,
    safeSectionPage * SECTIONS_PER_PAGE,
  );

  const sectionItems = currentSection?.items || [];
  const indexedFaqs = sectionItems
    .map((item, idx) => ({ item, idx }))
    .filter(
      ({ item }) =>
        !faqSearch.trim() ||
        item.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
        item.answer.toLowerCase().includes(faqSearch.toLowerCase()),
    );

  const totalFaqPages = Math.max(
    1,
    Math.ceil(indexedFaqs.length / FAQS_PER_PAGE),
  );
  const safeFaqPage = Math.min(faqPage, totalFaqPages);
  const paginatedFaqs = indexedFaqs.slice(
    (safeFaqPage - 1) * FAQS_PER_PAGE,
    safeFaqPage * FAQS_PER_PAGE,
  );

  const totalFaqCount = sections.reduce((acc, s) => acc + s.items.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#141414] dark:text-stone-100">
            FAQ Manager
          </h1>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Select any page section to configure its heading, toggle visibility, and manage
            its dynamic FAQ accordion +{' '}
            <code className="text-xs">FAQPage</code> schema ({sections.length} pages,{' '}
            {totalFaqCount} total FAQs).
          </p>
        </div>
        {currentSection && (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setEditingIndex(null);
            }}
            className="inline-flex items-center justify-center gap-2 bg-[#4A321F] hover:bg-[#3A2515] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add FAQ to {currentSection.label}
          </button>
        )}
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm border ${
            toast.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-900'
              : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {loading && sections.length === 0 ? (
        <div className="bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-8 text-center text-sm text-stone-500">
          Loading FAQ sections...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Page / Section Selector */}
          <div className="lg:col-span-4 bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                <Layers className="w-3.5 h-3.5 text-[#8A5A32]" />
                <span>Page FAQ Sections ({filteredSections.length})</span>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter pages..."
                value={sectionSearch}
                onChange={(e) => {
                  setSectionSearch(e.target.value);
                  setSectionPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#8A5A32]/30"
              />
            </div>

            <div className="space-y-1.5">
              {paginatedSections.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  No matching pages.
                </p>
              ) : (
                paginatedSections.map((sec) => {
                  const isActive = currentSection?.slug === sec.slug;
                  return (
                    <button
                      key={sec.slug}
                      type="button"
                      onClick={() => selectSection(sec)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4A321F] text-white border-[#4A321F]'
                          : 'bg-stone-50/70 dark:bg-stone-900/50 text-[#141414] dark:text-stone-100 border-stone-200 dark:border-stone-800 hover:border-[#8A5A32]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{sec.label}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-medium shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : sec.items.length > 0
                                ? 'bg-[#F5EDE4] dark:bg-stone-800 text-[#4A321F] dark:text-amber-300'
                                : 'bg-stone-200/70 dark:bg-stone-800 text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {sec.items.length} FAQ{sec.items.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span
                          className={`text-[11px] font-mono truncate ${
                            isActive
                              ? 'text-stone-200'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {sec.path}
                        </span>
                        <span
                          className={`text-[10px] uppercase tracking-wider font-semibold ${
                            isActive
                              ? 'text-stone-100'
                              : sec.enabled
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-stone-400'
                          }`}
                        >
                          {sec.enabled ? 'Visible' : 'Hidden'}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <Pagination
              page={safeSectionPage}
              totalItems={filteredSections.length}
              perPage={SECTIONS_PER_PAGE}
              onPageChange={setSectionPage}
              label="pages"
            />
          </div>

          {/* Right Panel: Selected Section Settings + FAQ Items */}
          <div className="lg:col-span-8 space-y-5">
            {currentSection && (
              <>
                {/* Section Header & Settings Form */}
                <form
                  onSubmit={(e) => handleSaveSectionMeta(e)}
                  className="bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-serif font-semibold text-[#141414] dark:text-stone-100">
                          {currentSection.label}
                        </h2>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400">
                          {currentSection.path}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Customize how this page&apos;s FAQ section appears and toggle whether it renders on the live site.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          const next = !editingMeta.enabled;
                          setEditingMeta((prev) => ({ ...prev, enabled: next }));
                          void handleSaveSectionMeta(undefined, next);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          editingMeta.enabled
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        {editingMeta.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                        {editingMeta.enabled ? 'Section Enabled' : 'Section Hidden'}
                      </button>

                      <a
                        href={currentSection.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-[#8A5A32]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View Page
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Section Eyebrow
                      </label>
                      <input
                        type="text"
                        value={editingMeta.eyebrow}
                        onChange={(e) =>
                          setEditingMeta((prev) => ({
                            ...prev,
                            eyebrow: e.target.value,
                          }))
                        }
                        placeholder="FAQ"
                        className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Section Heading
                      </label>
                      <input
                        type="text"
                        value={editingMeta.heading}
                        onChange={(e) =>
                          setEditingMeta((prev) => ({
                            ...prev,
                            heading: e.target.value,
                          }))
                        }
                        placeholder="Frequently Asked Questions"
                        className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#8A5A32] hover:bg-[#704624] text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      Save Section Settings
                    </button>
                  </div>
                </form>

                {/* Add FAQ Form */}
                {showAddForm && (
                  <form
                    onSubmit={handleAdd}
                    className="bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-5 space-y-4"
                  >
                    <h3 className="text-base font-semibold text-[#141414] dark:text-stone-100">
                      Add New FAQ to {currentSection.label}
                    </h3>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Question *
                      </label>
                      <input
                        type="text"
                        value={newFaq.question}
                        onChange={(e) =>
                          setNewFaq((p) => ({ ...p, question: e.target.value }))
                        }
                        placeholder="e.g. Do you accommodate large catering orders?"
                        className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Answer *
                      </label>
                      <textarea
                        rows={3}
                        value={newFaq.answer}
                        onChange={(e) =>
                          setNewFaq((p) => ({ ...p, answer: e.target.value }))
                        }
                        placeholder="Clear, accurate answer for guests and search engines..."
                        className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-4 py-2 rounded-lg text-sm text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[#4A321F] text-white hover:bg-[#3A2515] disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Save FAQ
                      </button>
                    </div>
                  </form>
                )}

                {/* Search FAQs within Section */}
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={`Search FAQs in ${currentSection.label}...`}
                    value={faqSearch}
                    onChange={(e) => {
                      setFaqSearch(e.target.value);
                      setFaqPage(1);
                    }}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-white dark:bg-[#171412] text-[#141414] dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#8A5A32]/30"
                  />
                </div>

                {/* FAQ List */}
                {indexedFaqs.length === 0 ? (
                  <div className="bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-8 text-center space-y-2">
                    <HelpCircle className="w-7 h-7 text-stone-400 mx-auto" />
                    <p className="text-sm text-stone-600 dark:text-stone-300 font-medium">
                      {sectionItems.length === 0
                        ? `No FAQs configured for ${currentSection.label} yet.`
                        : 'No FAQs match your search.'}
                    </p>
                    {sectionItems.length === 0 && (
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Click &ldquo;Add FAQ to {currentSection.label}&rdquo; above to add the first question for this page.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {paginatedFaqs.map(({ item, idx }) => {
                      const isEditing = editingIndex === idx;
                      return (
                        <div
                          key={`${currentSection.slug}-${idx}`}
                          className="bg-white dark:bg-[#171412] rounded-xl border border-stone-200 dark:border-stone-800 p-5"
                        >
                          {isEditing ? (
                            <div className="space-y-3">
                              <div>
                                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                                  Question
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.question}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({
                                      ...p,
                                      question: e.target.value,
                                    }))
                                  }
                                  className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                                  Answer
                                </label>
                                <textarea
                                  rows={3}
                                  value={editDraft.answer}
                                  onChange={(e) =>
                                    setEditDraft((p) => ({
                                      ...p,
                                      answer: e.target.value,
                                    }))
                                  }
                                  className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-lg bg-stone-50 dark:bg-stone-900 text-[#141414] dark:text-stone-100"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingIndex(null)}
                                  className="px-3 py-1.5 rounded-lg text-xs border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleSaveEdit(idx)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#4A321F] text-white hover:bg-[#3A2515] disabled:opacity-50 cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  Save Changes
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400">
                                    #{idx + 1}
                                  </span>
                                  <h3 className="text-sm font-semibold text-[#141414] dark:text-stone-100">
                                    {item.question}
                                  </h3>
                                </div>
                                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                                  {item.answer}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 self-end sm:self-start">
                                <button
                                  type="button"
                                  disabled={saving || idx === 0}
                                  onClick={() => handleMove(idx, 'up')}
                                  title="Move Up"
                                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={saving || idx === sectionItems.length - 1}
                                  onClick={() => handleMove(idx, 'down')}
                                  title="Move Down"
                                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingIndex(idx);
                                    setEditDraft({
                                      question: item.question,
                                      answer: item.answer,
                                    });
                                    setShowAddForm(false);
                                  }}
                                  title="Edit FAQ"
                                  className="p-2 rounded-lg text-stone-500 hover:text-[#4A321F] hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleDelete(idx)}
                                  title="Delete FAQ"
                                  className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <Pagination
                      page={safeFaqPage}
                      totalItems={indexedFaqs.length}
                      perPage={FAQS_PER_PAGE}
                      onPageChange={setFaqPage}
                      label={`FAQs in ${currentSection.label}`}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
