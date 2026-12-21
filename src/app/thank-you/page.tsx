import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { getPageBySlug, siteData } from '@/lib/data';
import { getDynamicPageSeo } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';

export async function generateMetadata(): Promise<Metadata> {
  const page = getPageBySlug('thank-you');
  const seo = await getDynamicPageSeo('thank-you', page?.seo);
  return buildMetadata(seo, {
    title: 'Thank You | The Grand Pavilion',
    description: 'Your table booking at The Grand Pavilion Warners Bay has been confirmed.',
    path: '/thank-you/',
  });
}

export default function ThankYouPage() {
  return (
    <>
      <PageBanner title="Thank You" breadcrumbs={[{ label: 'Thank You' }]} />
      <section className="bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <div className="rounded-[10px] bg-white p-8 shadow-[0_0_10px_rgba(0,0,0,0.2)] sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#27ae60]/10 text-[#27ae60]">
              <Check className="h-9 w-9 stroke-[3]" />
            </div>
            <h2 className="font-display mt-4 text-5xl font-medium text-black">Thank You!</h2>
            <p className="mt-3 text-lg text-black">Your booking has been confirmed.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href="/our-menu/"
                className="rounded bg-[#af872f] px-6 py-3 text-sm font-bold uppercase text-white hover:bg-[#c79a39]"
              >
                Explore Menu
              </Link>
              <a
                href={siteData.orderOnlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded border border-[#af872f] px-6 py-3 text-sm font-bold uppercase text-[#af872f] hover:bg-[#af872f] hover:text-white"
              >
                Order Online
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
