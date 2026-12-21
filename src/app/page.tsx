import type { Metadata } from 'next';
import { homeData } from '@/lib/data';
import {
  getDynamicPageSeo,
  getFaqSectionDynamic,
  getHomeDynamic,
  getSiteConfigDynamic,
} from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { HomeClient } from '@/components/HomeClient';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getDynamicPageSeo('home', homeData.seo);
  return buildMetadata(seo, {
    title: 'Indian Restaurant In Warners Bay, Sydney | Dine In Or Order Indian Food Online',
    path: '/',
  });
}

export default async function HomePage() {
  const [home, site, faqSection] = await Promise.all([
    getHomeDynamic(),
    getSiteConfigDynamic(),
    getFaqSectionDynamic('home'),
  ]);

  return (
    <HomeClient home={home} orderOnlineUrl={site.orderOnlineUrl} faqSection={faqSection} />
  );
}
