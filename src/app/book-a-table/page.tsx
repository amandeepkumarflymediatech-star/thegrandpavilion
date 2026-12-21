import type { Metadata } from 'next';
import { getPageBySlug } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BookingForm } from '@/components/BookingForm';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const page = getPageBySlug('book-a-table');
  const seo = await getDynamicPageSeo('book-a-table', page?.seo);
  return buildMetadata(seo, {
    title: 'Book A Table | The Grand Pavilion Warners Bay',
    path: '/book-a-table/',
  });
}

export default async function BookATablePage() {
  const faqSection = await getFaqSectionDynamic('book-a-table');
  return (
    <>
      <PageBanner title="Book A Table" breadcrumbs={[{ label: 'Book A Table' }]} />
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-8 text-center text-2xl font-extrabold leading-relaxed text-[#006400] sm:text-[28px]">
            Book Online On Same Day Before 12:00 pm. After That You Can Call On Our Helpline Number
          </h2>

          {/* Branch Tab Bar */}
          <div className="border-b border-neutral-200">
            <span className="inline-block rounded-t bg-[#006400] px-6 py-2.5 text-sm font-semibold text-white">
              Warners Bay
            </span>
          </div>

          <div className="pt-6">
            <BookingForm />
          </div>
        </div>
      </section>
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
