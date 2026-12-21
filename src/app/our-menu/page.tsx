import type { Metadata } from 'next';
import { ourMenuData } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic, getOurMenuDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { OurMenuClient } from '@/components/OurMenuClient';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getDynamicPageSeo('our-menu', ourMenuData.seo);
  return buildMetadata(seo, {
    title: 'Our Menu - The Grand Pavilion',
    path: '/our-menu/',
  });
}

export default async function OurMenuPage() {
  const [menu, faqSection] = await Promise.all([
    getOurMenuDynamic(),
    getFaqSectionDynamic('our-menu'),
  ]);

  return (
    <>
      <PageBanner title="Our Menu" breadcrumbs={[{ label: 'Our Menu' }]} />
      <OurMenuClient categories={menu.categories} />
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
