import type { Metadata } from 'next';
import { cateringData } from '@/lib/data';
import { getCateringDynamic, getDynamicPageSeo, getFaqSectionDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { CateringClient } from '@/components/CateringClient';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getDynamicPageSeo('catering', cateringData.seo);
  return buildMetadata(seo, {
    title: 'Catering Menu & Packages | The Grand Pavilion',
    description:
      'Authentic Indian catering packages for family gatherings, birthdays, weddings, and corporate events in Warners Bay & Lake Macquarie.',
    path: '/catering/',
  });
}

export default async function CateringPage() {
  const [catering, faqSection] = await Promise.all([
    getCateringDynamic(),
    getFaqSectionDynamic('catering'),
  ]);
  return (
    <>
      <PageBanner title="Catering" breadcrumbs={[{ label: 'Catering' }]} />
      <CateringClient catering={catering} />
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
