'use client';

import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import type { FaqItem } from '@/lib/content';

export function FaqSection({
  eyebrow,
  heading = 'FAQ',
  items = [],
  enabled = true,
}: {
  eyebrow?: string;
  heading?: string;
  items: FaqItem[];
  enabled?: boolean;
  emitSchema?: boolean;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (!enabled || !items || items.length === 0) return null;

  const mid = Math.ceil(items.length / 2);
  const leftItems = items.slice(0, mid).map((faq, i) => ({ faq, idx: i }));
  const rightItems = items.slice(mid).map((faq, i) => ({ faq, idx: mid + i }));

  const renderItem = ({ faq, idx }: { faq: FaqItem; idx: number }) => {
    const isOpen = openFaq === idx;
    return (
      <div
        key={idx}
        className="overflow-hidden rounded border border-neutral-200 bg-white shadow-xs transition-colors"
      >
        <button
          type="button"
          onClick={() => setOpenFaq(isOpen ? null : idx)}
          className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-[15px] font-medium transition-colors ${
            isOpen
              ? 'bg-[#f8f5ee] text-[#464646]'
              : 'bg-neutral-50/70 text-[#333] hover:bg-neutral-100'
          }`}
        >
          <span>{faq.question}</span>
          {isOpen ? (
            <Minus className="h-4 w-4 shrink-0 text-[#af872f]" />
          ) : (
            <Plus className="h-4 w-4 shrink-0 text-[#af872f]" />
          )}
        </button>
        {isOpen && (
          <div className="border-t border-neutral-100 bg-white px-5 py-4 text-sm leading-relaxed text-neutral-600">
            {faq.answer}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-10 text-center">
          {eyebrow && eyebrow !== 'Need Answers?' && (
            <span className="mb-1 block text-xs font-bold uppercase tracking-[0.2em] text-[#af872f]">
              {eyebrow}
            </span>
          )}
          <h2 className="font-display text-4xl font-semibold text-[#464646] sm:text-5xl">
            {heading}
          </h2>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          <div className="space-y-3">{leftItems.map(renderItem)}</div>
          <div className="space-y-3">{rightItems.map(renderItem)}</div>
        </div>
      </div>
    </section>
  );
}
