import type { Metadata } from 'next';
import Link from 'next/link';
import { warnersBayMenuData, siteData } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getDynamicPageSeo('warners-bay-menu', warnersBayMenuData.seo);
  return buildMetadata(seo, {
    title: 'Best Indian Food Menu Warners Bay | The Grand Pavilion',
    path: '/warners-bay-menu/',
  });
}

export default async function WarnersBayMenuPage() {
  const faqSection = await getFaqSectionDynamic('warners-bay-menu');
  return (
    <>
      <PageBanner
        title={warnersBayMenuData.h1}
        breadcrumbs={[{ label: 'Warners Bay Menu' }]}
      />

      <div className="mx-auto max-w-6xl px-4 py-12">
        {/* Category jump bar */}
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {warnersBayMenuData.sections.map((sec) => (
            <a
              key={sec.id || sec.title}
              href={`#${sec.id || encodeURIComponent(sec.title)}`}
              className="rounded-full border border-amber-200 bg-[#fcfaf5] px-4 py-1.5 text-xs font-semibold text-neutral-800 transition hover:bg-[#af872f] hover:text-white"
            >
              {sec.title}
            </a>
          ))}
        </div>

        <div className="space-y-12">
          {warnersBayMenuData.sections.map((sec) => (
            <section
              key={sec.id || sec.title}
              id={sec.id || encodeURIComponent(sec.title)}
              className="scroll-mt-32 rounded-2xl border border-amber-100 bg-white p-6 shadow-sm sm:p-8"
            >
              <h2 className="font-display mb-6 border-b border-amber-100 pb-3 text-4xl text-neutral-900">
                {sec.title}
              </h2>

              <div className="grid gap-6 md:grid-cols-2">
                {sec.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex gap-4 rounded-xl border border-neutral-100 bg-[#fcfaf5] p-4 transition hover:border-amber-300"
                  >
                    <img
                      src={item.image || '/wp-content/uploads/2022/12/grandlogo.png'}
                      alt={item.name}
                      loading="lazy"
                      className="h-20 w-20 shrink-0 rounded-lg bg-white object-contain p-1 shadow-sm"
                    />
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-neutral-900">{item.name}</h3>
                        {item.price && (
                          <span className="shrink-0 font-bold text-[#af872f]">{item.price}</span>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/our-menu/"
            className="rounded-md border border-[#af872f] px-6 py-3 text-sm font-bold uppercase text-[#af872f] hover:bg-[#af872f] hover:text-white"
          >
            Interactive Dietary &amp; Spice Menu
          </Link>
          <a
            href={siteData.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-[#af872f] px-6 py-3 text-sm font-bold uppercase text-white hover:bg-[#c79a39]"
          >
            Order Online Now
          </a>
        </div>
      </div>
      {faqSection?.enabled && faqSection.items.length > 0 && (
        <FaqSection
          eyebrow={faqSection.eyebrow}
          heading={faqSection.heading}
          items={faqSection.items}
          enabled={faqSection.enabled}
        />
      )}
    </>
  );
}
