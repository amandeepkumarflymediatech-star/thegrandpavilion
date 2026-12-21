'use client';

import { useEffect, useState } from 'react';
import { Save, Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { cateringData, homeData, offersData } from '@/lib/data';
import { Pagination } from '@/components/admin/Pagination';

type SubTab = 'home' | 'catering' | 'offers';
type HomeSection = 'slides' | 'specials' | 'faqs';

export default function AdminSectionsPage() {
  const [subTab, setSubTab] = useState<SubTab>('home');
  const [homePart, setHomePart] = useState<HomeSection>('slides');
  const [slidePage, setSlidePage] = useState(1);
  const [specialPage, setSpecialPage] = useState(1);
  const [faqPage, setFaqPage] = useState(1);
  const [pkgPage, setPkgPage] = useState(1);
  const [offerPage, setOfferPage] = useState(1);

  const [home, setHome] = useState<typeof homeData | null>(null);
  const [catering, setCatering] = useState<typeof cateringData | null>(null);
  const [offers, setOffers] = useState<typeof offersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    fetch('/api/admin/sections/')
      .then((r) => r.json())
      .then((d) => {
        setHome(d.home);
        setCatering(d.catering);
        setOffers(d.offers);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function saveSection(key: 'home_config' | 'catering_config' | 'offers_config', value: unknown) {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/sections/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      const data = await res.json();
      if (!res.ok) notify('err', data.error || 'Failed to save section');
      else notify('ok', 'Section updated live!');
    } catch {
      notify('err', 'Network error saving section');
    }
    setSaving(false);
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-neutral-500">Loading sections...</p>;
  }

  const pagedSlides = home ? home.heroSlides.slice((slidePage - 1) * 1, slidePage * 1) : [];
  const pagedSpecials = home ? home.specials.items.slice((specialPage - 1) * 3, specialPage * 3) : [];
  const pagedFaqs = home ? home.faqs.slice((faqPage - 1) * 3, faqPage * 3) : [];
  const pagedPackages = catering ? catering.packages.slice((pkgPage - 1) * 2, pkgPage * 2) : [];
  const pagedOffers = offers ? offers.banners.slice((offerPage - 1) * 2, offerPage * 2) : [];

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

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'home' as SubTab, label: 'Home Page Sections' },
          { id: 'catering' as SubTab, label: 'Catering Packages' },
          { id: 'offers' as SubTab, label: 'Offers Banners' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              subTab === t.id
                ? 'bg-[#af872f] text-white shadow-xs'
                : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-amber-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* HOME EDITOR */}
      {subTab === 'home' && home && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'slides' as HomeSection, label: `Hero Slides (${home.heroSlides.length})` },
                { id: 'specials' as HomeSection, label: `Daily Specials (${home.specials.items.length})` },
                { id: 'faqs' as HomeSection, label: `FAQs (${home.faqs.length})` },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setHomePart(p.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    homePart === p.id
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-amber-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveSection('home_config', home)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-[#c79a39]"
            >
              <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Home'}
            </button>
          </div>

          {homePart === 'slides' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-600">Hero Slider</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextLen = home.heroSlides.length + 1;
                    setHome({
                      ...home,
                      heroSlides: [
                        ...home.heroSlides,
                        { backgroundImage: '/wp-content/uploads/2026/06/85871-2.png', title: '', subtitle: '', description: '' },
                      ],
                    });
                    setSlidePage(nextLen);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#af872f]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Slide
                </button>
              </div>

              {pagedSlides.map((slide, localIdx) => {
                const idx = (slidePage - 1) * 1 + localIdx;
                return (
                  <div key={idx} className="space-y-3 rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-[#af872f]">Slide #{idx + 1}</span>
                      {home.heroSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setHome({ ...home, heroSlides: home.heroSlides.filter((_, i) => i !== idx) });
                            setSlidePage(1);
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Slide Headline"
                      value={slide.title}
                      onChange={(e) => {
                        const next = [...home.heroSlides];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setHome({ ...home, heroSlides: next });
                      }}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Background Image Path (/wp-content/...)"
                      value={slide.backgroundImage || ''}
                      onChange={(e) => {
                        const next = [...home.heroSlides];
                        next[idx] = { ...next[idx], backgroundImage: e.target.value };
                        setHome({ ...home, heroSlides: next });
                      }}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={3}
                      placeholder="Slide Description"
                      value={slide.description}
                      onChange={(e) => {
                        const next = [...home.heroSlides];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setHome({ ...home, heroSlides: next });
                      }}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                );
              })}

              <Pagination
                page={slidePage}
                totalItems={home.heroSlides.length}
                perPage={1}
                onPageChange={setSlidePage}
                label="slides"
              />
            </div>
          )}

          {homePart === 'specials' && (
            <div>
              <div className="grid gap-3 md:grid-cols-3">
                {pagedSpecials.map((sp, localIdx) => {
                  const idx = (specialPage - 1) * 3 + localIdx;
                  return (
                    <div key={idx} className="space-y-2 rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5">
                      <input
                        type="text"
                        value={sp.title}
                        onChange={(e) => {
                          const next = [...home.specials.items];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setHome({ ...home, specials: { ...home.specials, items: next } });
                        }}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-semibold"
                      />
                      <textarea
                        rows={4}
                        value={sp.description}
                        onChange={(e) => {
                          const next = [...home.specials.items];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setHome({ ...home, specials: { ...home.specials, items: next } });
                        }}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={specialPage}
                totalItems={home.specials.items.length}
                perPage={3}
                onPageChange={setSpecialPage}
                label="specials"
              />
            </div>
          )}

          {homePart === 'faqs' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-600">Homepage FAQs</h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextFaqs = [...home.faqs, { question: '', answer: '' }];
                    setHome({ ...home, faqs: nextFaqs });
                    setFaqPage(Math.ceil(nextFaqs.length / 3));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#af872f]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </button>
              </div>
              <div className="space-y-3">
                {pagedFaqs.map((f, localIdx) => {
                  const idx = (faqPage - 1) * 3 + localIdx;
                  return (
                    <div key={idx} className="space-y-2 rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Question"
                          value={f.question}
                          onChange={(e) => {
                            const next = [...home.faqs];
                            next[idx] = { ...next[idx], question: e.target.value };
                            setHome({ ...home, faqs: next });
                          }}
                          className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setHome({ ...home, faqs: home.faqs.filter((_, i) => i !== idx) });
                            setFaqPage(1);
                          }}
                          className="rounded-lg bg-red-50 p-2 text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Answer"
                        value={f.answer}
                        onChange={(e) => {
                          const next = [...home.faqs];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setHome({ ...home, faqs: next });
                        }}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={faqPage}
                totalItems={home.faqs.length}
                perPage={3}
                onPageChange={setFaqPage}
                label="FAQs"
              />
            </div>
          )}
        </div>
      )}

      {/* CATERING EDITOR */}
      {subTab === 'catering' && catering && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Title</label>
              <input
                type="text"
                value={catering.title}
                onChange={(e) => setCatering({ ...catering, title: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-neutral-600">Subtitle</label>
              <input
                type="text"
                value={catering.subtitle}
                onChange={(e) => setCatering({ ...catering, subtitle: e.target.value })}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {pagedPackages.map((pkg, localIdx) => {
              const idx = (pkgPage - 1) * 2 + localIdx;
              return (
                <div key={idx} className="space-y-2 rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={pkg.name}
                      onChange={(e) => {
                        const next = [...catering.packages];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setCatering({ ...catering, packages: next });
                      }}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-bold"
                    />
                    <input
                      type="text"
                      value={pkg.price}
                      onChange={(e) => {
                        const next = [...catering.packages];
                        next[idx] = { ...next[idx], price: e.target.value };
                        setCatering({ ...catering, packages: next });
                      }}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-bold text-[#af872f]"
                    />
                  </div>
                  {pkg.rows.map((r, rIdx) => (
                    <div key={rIdx} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={r.label}
                        onChange={(e) => {
                          const next = [...catering.packages];
                          const rows = [...next[idx].rows];
                          rows[rIdx] = { ...rows[rIdx], label: e.target.value };
                          next[idx] = { ...next[idx], rows };
                          setCatering({ ...catering, packages: next });
                        }}
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={r.detail}
                        placeholder="Detail"
                        onChange={(e) => {
                          const next = [...catering.packages];
                          const rows = [...next[idx].rows];
                          rows[rIdx] = { ...rows[rIdx], detail: e.target.value };
                          next[idx] = { ...next[idx], rows };
                          setCatering({ ...catering, packages: next });
                        }}
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs"
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <Pagination
            page={pkgPage}
            totalItems={catering.packages.length}
            perPage={2}
            onPageChange={setPkgPage}
            label="packages"
          />

          <button
            type="button"
            disabled={saving}
            onClick={() => saveSection('catering_config', catering)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase text-white hover:bg-[#c79a39]"
          >
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Catering Packages'}
          </button>
        </div>
      )}

      {/* OFFERS EDITOR */}
      {subTab === 'offers' && offers && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-neutral-900">Offer Flyers ({offers.banners.length})</h2>
            <button
              type="button"
              onClick={() => {
                const next = [...offers.banners, { src: '', alt: 'New Special Offer' }];
                setOffers({ ...offers, banners: next });
                setOfferPage(Math.ceil(next.length / 2));
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#af872f]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Banner
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {pagedOffers.map((b, localIdx) => {
              const idx = (offerPage - 1) * 2 + localIdx;
              return (
                <div key={idx} className="space-y-2.5 rounded-xl border border-neutral-200 bg-[#fcfaf5] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#af872f]">Offer #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOffers({ ...offers, banners: offers.banners.filter((_, i) => i !== idx) });
                        setOfferPage(1);
                      }}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Offer Title / Alt Text"
                    value={b.alt}
                    onChange={(e) => {
                      const next = [...offers.banners];
                      next[idx] = { ...next[idx], alt: e.target.value };
                      setOffers({ ...offers, banners: next });
                    }}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Image URL (/wp-content/uploads/...)"
                    value={b.src}
                    onChange={(e) => {
                      const next = [...offers.banners];
                      next[idx] = { ...next[idx], src: e.target.value };
                      setOffers({ ...offers, banners: next });
                    }}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs"
                  />
                </div>
              );
            })}
          </div>

          <Pagination
            page={offerPage}
            totalItems={offers.banners.length}
            perPage={2}
            onPageChange={setOfferPage}
            label="offers"
          />

          <button
            type="button"
            disabled={saving}
            onClick={() => saveSection('offers_config', offers)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#af872f] px-5 py-2.5 text-xs font-bold uppercase text-white hover:bg-[#c79a39]"
          >
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Offers'}
          </button>
        </div>
      )}
    </div>
  );
}
