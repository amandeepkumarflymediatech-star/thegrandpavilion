'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page,
  totalItems,
  perPage,
  onPageChange,
  label = 'items',
}: {
  page: number;
  totalItems: number;
  perPage: number;
  onPageChange: (nextPage: number) => void;
  label?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * perPage + 1;
  const end = Math.min(totalItems, safePage * perPage);

  if (totalItems === 0) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1
  );

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-neutral-100 pt-3.5 text-xs sm:flex-row">
      <span className="text-neutral-500">
        Showing <strong className="text-neutral-800">{start}–{end}</strong> of{' '}
        <strong className="text-neutral-800">{totalItems}</strong> {label}
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>

        <div className="hidden items-center gap-1 sm:flex">
          {pageNumbers.map((p, idx) => {
            const prev = pageNumbers[idx - 1];
            return (
              <span key={p} className="inline-flex items-center gap-1">
                {prev && p - prev > 1 && <span className="px-1 text-neutral-400">…</span>}
                <button
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={`min-w-[30px] rounded-lg px-2.5 py-1.5 font-semibold transition ${
                    p === safePage
                      ? 'bg-[#af872f] text-white'
                      : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-amber-50'
                  }`}
                >
                  {p}
                </button>
              </span>
            );
          })}
        </div>

        <span className="px-2 font-semibold text-neutral-700 sm:hidden">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
