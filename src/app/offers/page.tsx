import type { Metadata } from 'next';
import { offersData } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic, getOffersDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { OffersClient } from '@/components/OffersClient';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getDynamicPageSeo('offers', offersData.seo);
  return buildMetadata(seo, {
    title: 'Offers on Indian Food In Warners Bay, Sydney | Dine In Or Order Indian Food Online',
    path: '/offers/',
  });
}

export default async function OffersPage() {
  const [offers, faqSection] = await Promise.all([
    getOffersDynamic(),
    getFaqSectionDynamic('offers'),
  ]);

  return (
    <>
      <PageBanner title={offers.h1 || 'Offers'} breadcrumbs={[{ label: 'Offers' }]} />
      <OffersClient banners={offers.banners} />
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
