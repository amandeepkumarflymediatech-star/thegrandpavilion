'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Slide {
  index: number;
  id: string;
  images: string[];
  texts: string[];
}

export function WebStoryViewer({ title, slides }: { title: string; slides: Slide[] }) {
  const [idx, setIdx] = useState(0);
  const current = slides[idx] || slides[0];

  return (
    <div className="flex min-h-[82vh] flex-col items-center justify-center bg-[#101010] px-4 py-10 text-white">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/30 bg-black shadow-2xl">
        {/* Progress Bars */}
        <div className="absolute left-0 right-0 top-3 z-20 flex gap-1.5 px-4">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1 flex-1 rounded-full transition-all ${
                i <= idx ? 'bg-[#e0b85c]' : 'bg-white/30'
              }`}
            />
          ))}
        </div>

        <div className="relative aspect-[9/16] w-full overflow-hidden">
          {current?.images[0] && (
            <img
              src={current.images[0]}
              alt={current.texts[0] || title}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40" />

          <div className="absolute bottom-0 left-0 right-0 z-10 p-6">
            {current?.texts.map((t, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? 'text-xl font-bold leading-snug text-white'
                    : 'mt-2 text-sm leading-relaxed text-neutral-200'
                }
              >
                {t}
              </p>
            ))}
          </div>
        </div>

        {/* Navigation controls */}
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx((p) => Math.max(0, p - 1))}
          aria-label="Previous story slide"
          className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          disabled={idx === slides.length - 1}
          onClick={() => setIdx((p) => Math.min(slides.length - 1, p + 1))}
          aria-label="Next story slide"
          className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-6 flex items-center gap-4 text-sm">
        <span className="text-neutral-400">
          Slide {idx + 1} of {slides.length}
        </span>
        <Link href="/web-stories/" className="font-semibold text-[#e0b85c] hover:underline">
          ← All Stories
        </Link>
      </div>
    </div>
  );
}
