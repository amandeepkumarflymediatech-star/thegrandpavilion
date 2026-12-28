'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { homeData } from '@/lib/data';
import type { FaqSectionConfig } from '@/lib/content';
import { FaqSection } from './FaqSection';

const TESTIMONIAL_AVATARS = [
  '/wp-content/uploads/2021/05/testimonail.webp',
  '/wp-content/uploads/2021/05/testimonail-2.webp',
  '/wp-content/uploads/2021/05/testimonail-3.webp',
];

function getMobileHeroVariant(src: string): string | null {
  if (src.includes('Gemini_Generated_Image_olyqjxolyqjxolyq-scaled.webp')) {
    return src.replace('scaled.webp', 'scaled-mobile.webp');
  }
  if (src.includes('85871-2.webp')) {
    return src.replace('85871-2.webp', '85871-2-mobile.webp');
  }
  return null;
}

function cleanQuoteText(raw: string, author?: string): string {
  if (!author) return raw;
  const escaped = author.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return raw.replace(new RegExp(`\\s*${escaped}\\s*$`), '').trim();
}

export function HomeClient({
  home = homeData,
  faqSection,
}: {
  home?: typeof homeData;
  orderOnlineUrl?: string;
  faqSection?: FaqSectionConfig | null;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [loadExtraSlides, setLoadExtraSlides] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  const slides = home.heroSlides;

  useEffect(() => {
    if (slides.length <= 1) return;
    const deferTimer = setTimeout(() => setLoadExtraSlides(true), 3500);
    const t = setInterval(() => {
      setLoadExtraSlides(true);
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => {
      clearTimeout(deferTimer);
      clearInterval(t);
    };
  }, [slides.length]);

  const activeSlide = slides[slideIdx] || slides[0];

  return (
    <div className="bg-white">
      {/* 1. FULL-HEIGHT HERO SLIDER */}
      <section className="relative flex min-h-[78vh] items-center justify-center overflow-hidden bg-[#141414] text-white sm:min-h-[86vh]">
        {slides.map((s, idx) => {
          if (idx > 0 && !loadExtraSlides && slideIdx !== idx) return null;
          const mobileSrc = getMobileHeroVariant(s.backgroundImage);

          return (
            <picture
              key={idx}
              className={`absolute inset-0 block h-full w-full transition-opacity duration-1000 ${
                idx === slideIdx ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              {mobileSrc && <source media="(max-width: 767px)" srcSet={mobileSrc} />}
              <img
                src={s.backgroundImage}
                alt={s.title || 'The Grand Pavilion Warners Bay Indian Restaurant'}
                width={1600}
                height={893}
                fetchPriority={idx === 0 ? 'high' : 'low'}
                loading="eager"
                decoding={idx === 0 ? 'sync' : 'async'}
                className="h-full w-full object-cover object-center"
              />
            </picture>
          );
        })}
        <div className="absolute inset-0 bg-black/45" />

        <div className="relative z-10 mx-auto max-w-4xl px-6 pb-20 pt-32 text-center sm:px-12">
          <h1 className="font-display mx-auto max-w-[760px] text-[40px] font-bold leading-[1.2] text-white drop-shadow sm:text-[60px] lg:text-[70px] lg:leading-[1.15]">
            {activeSlide?.title ||
              'Experience the True Taste of India at The Grand Pavilion'}
          </h1>
          <p className="mx-auto mt-6 max-w-[760px] text-[15px] leading-[28px] text-white/95 sm:text-[18px] sm:leading-[30px]">
            {activeSlide?.description}
          </p>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                setLoadExtraSlides(true);
                setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
              }}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-2.5 text-white transition hover:bg-[#af872f] sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => {
                setLoadExtraSlides(true);
                setSlideIdx((prev) => (prev + 1) % slides.length);
              }}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full bg-black/35 p-2.5 text-white transition hover:bg-[#af872f] sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 gap-3">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-[2px] transition-all ${
                    idx === slideIdx ? 'w-7 bg-white' : 'w-5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* 2. ABOUT / STORY SECTION */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <h2 className="font-display text-[32px] font-semibold leading-snug text-[#464646] sm:text-[42px]">
              {home.about.heading}
            </h2>
            <p className="mt-5 text-[15px] leading-[32px] text-[#555] sm:text-[16px] sm:leading-[34px]">
              {home.about.intro}
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {home.about.cards.map((card, idx) => (
              <div key={idx} className="group text-center">
                {card.image && (
                  <div className="aspect-[4/3] overflow-hidden bg-neutral-100">
                    <img
                      src={card.image}
                      alt={card.heading || 'The Grand Pavilion'}
                      width={421}
                      height={250}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="px-3 pb-4 pt-6">
                  {card.subheading && (
                    <p className="font-display text-2xl text-[#af872f]">{card.subheading}</p>
                  )}
                  <h3 className="text-[20px] font-bold text-[#464646]">{card.heading}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#666]">
                    {card.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CHECK OUR DAILY SPECIALS (White Framed Menu on Food Pattern) */}
      <section
        className="relative py-14 sm:py-20"
        style={{
          backgroundImage: `url('${home.specials.backgroundImage || '/wp-content/uploads/2021/05/bgfoodicon.webp'}')`,
          backgroundSize: '626px',
          backgroundRepeat: 'repeat',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-[#434343]/90" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="font-display mb-10 text-center text-[36px] font-semibold text-white sm:text-[46px]">
            {home.specials.heading}
          </h2>

          <div className="bg-white px-6 py-10 shadow-2xl sm:px-14 sm:py-12">
            <ul className="space-y-8 text-center">
              {home.specials.items.map((item, idx) => (
                <li key={idx}>
                  {item.price && (
                    <div className="font-display mb-1 text-3xl font-bold text-[#c79a39]">
                      {item.price}
                    </div>
                  )}
                  <h3 className="font-display text-[36px] font-semibold leading-tight text-[#464646] sm:text-[44px]">
                    {item.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[600px] text-[15px] leading-relaxed text-[#666]">
                    {item.description}
                  </p>
                  <img
                    src="/wp-content/uploads/2021/05/line.png"
                    alt=""
                    width={149}
                    height={11}
                    loading="lazy"
                    decoding="async"
                    className="mx-auto mt-5 h-[11px] w-[149px] object-contain"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. OUR GALLERY (Edge-to-Edge 3-Column Mosaic) */}
      <section className="bg-white pt-14 sm:pt-16">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="font-display text-[36px] font-semibold text-[#464646] sm:text-[46px]">
            {home.gallery.heading}
          </h2>
          {home.gallery.subtitle && (
            <p className="mt-3 text-[15px] leading-relaxed text-[#555] sm:text-[16px]">
              {home.gallery.subtitle}
            </p>
          )}
        </div>

        <div className="mt-10 grid w-full grid-cols-2 gap-0 sm:grid-cols-3">
          {home.gallery.images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setLightboxImg(img)}
              className="group relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 focus:outline-none"
            >
              <img
                src={img.src}
                alt={img.alt}
                width={458}
                height={339}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-[#c79a39]/0 transition-colors duration-300 group-hover:bg-[#c79a39]/60">
                <Plus className="h-9 w-9 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5. FAQ ACCORDION (2-Column Grid) */}
      {(faqSection?.enabled ?? true) && (faqSection?.items ?? home.faqs).length > 0 && (
        <FaqSection
          eyebrow={faqSection?.eyebrow}
          heading={
            faqSection?.heading === 'Frequently Asked Questions'
              ? 'FAQ'
              : faqSection?.heading ?? 'FAQ'
          }
          items={faqSection?.items ?? home.faqs}
          enabled={faqSection?.enabled ?? true}
          emitSchema={false}
        />
      )}

      {/* 6. OUR GUESTBOOK (White Quote Cards on Food Pattern) */}
      {home.testimonials.items.length > 0 && (
        <section
          className="relative mb-10 py-14 sm:py-20"
          style={{
            backgroundImage: `url('/wp-content/uploads/2021/05/bgfoodicon.webp')`,
            backgroundSize: '626px',
            backgroundRepeat: 'repeat',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-[#434343]/90" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display mb-10 text-center text-[36px] font-semibold text-white sm:text-[46px]">
              {home.testimonials.heading}
            </h2>

            <div className="grid gap-6 md:grid-cols-3">
              {home.testimonials.items.map((t, idx) => {
                const avatar = TESTIMONIAL_AVATARS[idx % TESTIMONIAL_AVATARS.length];
                const quoteText = cleanQuoteText(t.quote, t.author);
                return (
                  <div
                    key={idx}
                    className="flex min-h-[380px] flex-col justify-between rounded bg-[#fefefe] px-6 py-10 text-center shadow-xl sm:px-8 sm:py-12"
                  >
                    <div>
                      <div className="font-display text-6xl font-bold leading-none text-[#c79a39]">
                        &ldquo;
                      </div>
                      <p className="font-display mt-2 text-[24px] leading-[1.45] text-[#464646] sm:text-[26px]">
                        {quoteText}
                      </p>
                    </div>

                    <div className="mt-6">
                      <img
                        src={avatar}
                        alt={t.author || 'Guest'}
                        width={119}
                        height={119}
                        loading="lazy"
                        decoding="async"
                        className="mx-auto mb-3 h-20 w-20 rounded-full object-cover shadow"
                      />
                      {t.author && (
                        <p className="text-[18px] font-semibold text-[#464646]">
                          {t.author}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* LIGHTBOX */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Close image"
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={lightboxImg.src}
            alt={lightboxImg.alt}
            className="max-h-[85vh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
