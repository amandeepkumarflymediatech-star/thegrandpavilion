import type { Metadata } from 'next';
import { MapPin, Phone, Mail } from 'lucide-react';
import { getPageBySlug } from '@/lib/data';
import { getDynamicPageSeo, getFaqSectionDynamic, getSiteConfigDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { ContactForm } from '@/components/ContactForm';
import { FaqSection } from '@/components/FaqSection';

export async function generateMetadata(): Promise<Metadata> {
  const page = getPageBySlug('contact-us');
  const seo = await getDynamicPageSeo('contact-us', page?.seo);
  return buildMetadata(seo, {
    title: 'Contact Us: The Grand Pavilion',
    path: '/contact-us/',
  });
}

export default async function ContactUsPage() {
  const page = getPageBySlug('contact-us');
  const [siteData, faqSection] = await Promise.all([
    getSiteConfigDynamic(),
    getFaqSectionDynamic('contact-us'),
  ]);
  const mapIframe = page?.iframes?.[0];

  return (
    <>
      <PageBanner title="Contact Us" breadcrumbs={[{ label: 'Contact Us' }]} />

      <div className="bg-white">
        {/* 1. Gold Band Header: Our Branches */}
        <div className="bg-[#c79a39] px-4 py-8 text-center">
          <h2 className="font-display text-4xl font-normal text-white sm:text-5xl">
            Our Branches
          </h2>
        </div>

        {/* Elevated Centered Branch Card */}
        <div className="mx-auto max-w-2xl px-4">
          <div className="-mt-5 rounded-[10px] bg-white px-6 py-12 text-center shadow-[0_10px_35px_0_rgba(17,12,79,0.11)] sm:px-10">
            <h3 className="font-display text-4xl font-semibold text-[#464646]">
              {siteData.branch.name}
            </h3>

            <ul className="mt-6 space-y-3 text-sm text-neutral-700">
              <li className="flex items-center justify-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#c79a39]" />
                <span>{siteData.branch.address}</span>
              </li>
              <li className="flex items-center justify-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#c79a39]" />
                <span>
                  <a href={`tel:${siteData.branch.phones[0]}`} className="hover:text-[#c79a39]">
                    {siteData.branch.phones[0]}
                  </a>{' '}
                  /{' '}
                  <a href={`tel:${siteData.branch.phones[1]}`} className="hover:text-[#c79a39]">
                    {siteData.branch.phones[1]}
                  </a>
                </span>
              </li>
              <li className="flex items-center justify-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#c79a39]" />
                <a href={`mailto:${siteData.branch.email}`} className="hover:text-[#c79a39]">
                  {siteData.branch.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Full-Width Google Map */}
        {mapIframe?.src && (
          <div className="mt-12 w-full">
            <iframe
              src={mapIframe.src}
              title={mapIframe.title || 'The Grand Pavilion Warners Bay Location'}
              className="h-[450px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}

        {/* 2. Gold Band Header: Get in Touch With Us */}
        <div className="bg-[#c79a39] px-4 py-8 text-center">
          <h2 className="font-display text-4xl font-normal text-white sm:text-5xl">
            Get in Touch With Us
          </h2>
        </div>

        <div className="mx-auto max-w-5xl px-4 py-12">
          <ContactForm />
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
