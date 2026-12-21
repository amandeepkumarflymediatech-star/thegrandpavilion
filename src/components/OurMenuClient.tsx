'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Sparkles } from 'lucide-react';
import { ourMenuData, siteData } from '@/lib/data';

type FilterType = 'all' | 'gf' | 'mild' | 'med' | 'hot';

export interface MenuDish {
  dbId?: number;
  name: string;
  price: string | null;
  tags?: string[];
  description: string;
  isGf: boolean;
  spice: string | null;
}

export interface MenuCategory {
  dbId?: number;
  id: string;
  eyebrow: string;
  title: string;
  meta: string;
  isBanquet: boolean;
  banquetRows: Array<{ dbId?: number; course: string; dish: string; note: string | null }>;
  items: MenuDish[];
}

export function OurMenuClient({
  categories = ourMenuData.categories as MenuCategory[],
}: {
  categories?: MenuCategory[];
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [activeNavId, setActiveNavId] = useState<string>(categories[0]?.id || '');

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .map((cat) => {
        if (cat.isBanquet) {
          const matchesBanquet =
            filter === 'all' &&
            (!q ||
              cat.title.toLowerCase().includes(q) ||
              cat.banquetRows.some(
                (r) =>
                  r.course.toLowerCase().includes(q) ||
                  r.dish.toLowerCase().includes(q) ||
                  (r.note || '').toLowerCase().includes(q)
              ));
          return matchesBanquet ? cat : { ...cat, banquetRows: [] };
        }
        const items = cat.items.filter((item) => {
          const matchesQuery =
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q);
          const matchesFilter =
            filter === 'all' ||
            (filter === 'gf' && item.isGf) ||
            (filter === 'mild' && item.spice === 'mild') ||
            (filter === 'med' && item.spice === 'med') ||
            (filter === 'hot' && item.spice === 'hot');
          return matchesQuery && matchesFilter;
        });
        return { ...cat, items };
      })
      .filter((cat) => (cat.isBanquet ? cat.banquetRows.length > 0 : cat.items.length > 0));
  }, [query, filter, categories]);

  const filterButtons: Array<{ id: FilterType; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'gf', label: '*GF (Gluten Free)' },
    { id: 'mild', label: 'Mild' },
    { id: 'med', label: 'Medium' },
    { id: 'hot', label: 'Hot' },
  ];

  return (
    <div className="bg-[#f8f5ef] text-[#211d18]">
      {/* Sticky Top Category Jump Nav (.vs-nav-bar) */}
      <nav
        aria-label="Menu Categories"
        className="sticky top-[74px] z-30 border-b border-[#e5dccb] bg-white/95 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-[1300px] flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-1 sm:px-6">
          {categories.map((cat) => {
            const isActive = activeNavId === cat.id;
            return (
              <a
                key={cat.id}
                href={`#${cat.id}`}
                onClick={() => setActiveNavId(cat.id)}
                className={`relative px-3 py-3 text-[13px] transition-colors ${
                  isActive
                    ? 'font-semibold text-[#211d18] after:scale-x-100'
                    : 'font-medium text-[#595248] hover:text-[#211d18] after:scale-x-0'
                } after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:bg-[#f4a01b] after:transition-transform`}
              >
                {cat.title}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Main Menu Container */}
      <div className="mx-auto max-w-[1300px] px-4 py-10 sm:px-6 sm:py-14">
        {/* Search & Filter Toolbar (.vs-toolbar) */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3.5 rounded-[6px] border border-[#e5dccb] bg-white p-4">
          <div className="relative min-w-[240px] flex-1 sm:max-w-[380px]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes, ingredients, or curries..."
              aria-label="Search menu items"
              className="h-10 w-full rounded-[5px] border border-[#e5dccb] bg-[#f8f5ef] pl-3.5 pr-9 text-[13.5px] text-[#211d18] placeholder-[#887f72] outline-none transition focus:border-[#f4a01b] focus:bg-white"
            />
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#887f72]" />
          </div>

          <div className="flex flex-wrap gap-2">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`h-[34px] rounded-[5px] border px-3.5 text-xs font-medium transition-colors ${
                  filter === btn.id
                    ? 'border-[#191613] bg-[#191613] text-white'
                    : 'border-[#e5dccb] bg-[#f8f5ef] text-[#595248] hover:border-[#f4a01b] hover:text-[#211d18]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {filteredCategories.length === 0 && (
          <div className="rounded-[6px] border border-[#e5dccb] bg-white p-10 text-center">
            <p className="text-sm font-medium text-[#595248]">
              No menu items found matching your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 rounded-[5px] bg-[#191613] px-5 py-2 text-xs font-semibold text-white hover:bg-[#f4a01b]"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Category Boxes */}
        <div className="space-y-7">
          {filteredCategories.map((cat) => {
            const isChef =
              !cat.isBanquet && cat.title.toLowerCase().includes("today's special");

            return (
              <section
                key={cat.id}
                id={cat.id}
                className={`scroll-mt-36 rounded-[6px] border p-6 sm:px-9 sm:py-8 ${
                  cat.isBanquet
                    ? 'border-[rgba(244,160,27,0.45)] border-t-[3px] border-t-[#f4a01b] bg-[#191613] text-white'
                    : isChef
                    ? 'border-[#decba8] border-t-[3px] border-t-[#c47905] bg-[#fffdf9]'
                    : 'border-[#e5dccb] border-t-[3px] border-t-[#f4a01b] bg-white'
                }`}
              >
                <div
                  className={`mb-6 flex flex-wrap items-end justify-between gap-2.5 border-b pb-4 ${
                    cat.isBanquet ? 'border-white/15' : 'border-[#efe9dd]'
                  }`}
                >
                  <div>
                    {cat.eyebrow && (
                      <span
                        className={`mb-1 block text-[10.5px] font-bold uppercase tracking-[2.8px] ${
                          cat.isBanquet ? 'text-[#f4a01b]' : 'text-[#c47905]'
                        }`}
                      >
                        {cat.eyebrow}
                      </span>
                    )}
                    <h2
                      className={`text-2xl font-normal tracking-tight sm:text-3xl ${
                        cat.isBanquet ? 'text-white' : 'text-[#211d18]'
                      }`}
                    >
                      {cat.title}
                    </h2>
                  </div>
                  {cat.meta && (
                    <span
                      className={`text-xs font-medium ${
                        cat.isBanquet ? 'text-[#f6c670]' : 'text-[#887f72]'
                      }`}
                    >
                      {cat.meta}
                    </span>
                  )}
                </div>

                {cat.isBanquet ? (
                  <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
                    {cat.banquetRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="rounded-[5px] border border-white/10 bg-white/[0.03] px-4 py-3.5"
                      >
                        <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[2px] text-[#f4a01b]">
                          <Sparkles className="h-3 w-3" /> {row.course}
                        </span>
                        <h3 className="text-[15px] font-medium text-white">{row.dish}</h3>
                        {row.note && (
                          <p className="mt-1 text-[13px] leading-relaxed text-white/75">
                            {row.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
                    {cat.items.map((item, idx) => (
                      <article
                        key={idx}
                        className="border-b border-[#efe9dd] pb-3.5"
                      >
                        <div className="mb-1.5 flex items-baseline gap-2.5">
                          <h3 className="text-[14.5px] font-semibold leading-snug text-[#211d18]">
                            {item.name}
                          </h3>
                          <span className="min-w-[10px] flex-1 -translate-y-0.5 border-b border-dotted border-[#d4cab8]" />
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.price && (
                              <span className="text-xs font-bold text-[#c47905]">
                                {item.price}
                              </span>
                            )}
                            {item.isGf && (
                              <span className="rounded border border-[#f4a01b]/30 bg-[#f4a01b]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#c47905]">
                                *GF
                              </span>
                            )}
                            {item.spice && (
                              <span className="rounded border border-[#f4a01b]/30 bg-[#f4a01b]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#c47905]">
                                {item.spice}
                              </span>
                            )}
                          </div>
                        </div>
                        {item.description && (
                          <p className="text-[13.5px] leading-relaxed text-[#595248]">
                            {item.description}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Bottom CTAs */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 rounded-[6px] bg-[#191613] p-8 text-center text-white">
          <p className="w-full text-base font-medium">
            Ready to dine with us or order takeaway?
          </p>
          <Link
            href="/book-a-table/"
            className="rounded-[5px] bg-[#af872f] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#c79a39]"
          >
            Book A Table
          </Link>
          <a
            href={siteData.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-[5px] bg-[#f4a01b] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-amber-500"
          >
            Order Online
          </a>
        </div>
      </div>
    </div>
  );
}
