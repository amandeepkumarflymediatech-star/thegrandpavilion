'use client';

import { useState } from 'react';
import Link from 'next/link';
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

        {/* Accessible Offer Summary & Terms in Text */}
        <div className="mt-10 rounded-[10px] border border-amber-200/80 bg-[#fcfaf5] p-6 sm:p-8">
          <h2 className="text-xl font-bold text-neutral-900">
            Warners Bay Dine-In &amp; Takeaway Specials — Terms &amp; Availability
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            Explore seasonal dishes including Veg Manchurian, Hariyali Chicken Tikka, Aloo Tikki Chaat, and selected evening takeaway bundles at The Grand Pavilion, 452 The Esplanade, Warners Bay NSW 2282.
          </p>
          <ul className="mt-4 grid gap-2 text-xs text-neutral-600 sm:grid-cols-2">
            <li>• Valid at The Grand Pavilion Warners Bay unless noted otherwise on the offer graphic.</li>
            <li>• Offers cannot be combined with other discounts, banquet packages, or third-party vouchers.</li>
            <li>• Subject to daily kitchen availability; please call (02) 4948 0092 to confirm current specials before ordering.</li>
            <li>
              •{' '}
              <Link href="/our-menu/" className="font-semibold text-[#af872f] underline">
                Browse Full Priced Menu
              </Link>{' '}
              or{' '}
              <Link href="/book-a-table/" className="font-semibold text-[#af872f] underline">
                Book a Table Online
              </Link>
              .
            </li>
          </ul>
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
