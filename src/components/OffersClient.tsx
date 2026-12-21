'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

interface OfferBanner {
  src: string;
  alt: string;
}

export function OffersClient({ banners }: { banners: OfferBanner[] }) {
  const [active, setActive] = useState<OfferBanner | null>(null);

  return (
    <section className="offer-banner bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-[1320px] px-4">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {banners.map((banner, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(banner)}
              className="group relative h-[340px] w-full overflow-hidden rounded-[10px] bg-[#111] shadow-md transition-transform duration-300 hover:-translate-y-1 focus:outline-none sm:h-[310px]"
            >
              <img
                src={banner.src}
                alt={banner.alt}
                className="h-full w-full object-contain object-center"
              />
            </button>
          ))}
        </div>
      </div>

      {active && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setActive(null)}
        >
          <button
            type="button"
            onClick={() => setActive(null)}
            aria-label="Close offer image"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={active.src}
            alt={active.alt}
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
