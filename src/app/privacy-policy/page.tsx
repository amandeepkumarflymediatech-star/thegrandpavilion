import type { Metadata } from 'next';
import Link from 'next/link';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { getSiteConfigDynamic } from '@/lib/content';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata(null, {
    title: 'Privacy Policy | The Grand Pavilion Warners Bay',
    description:
      'Read how The Grand Pavilion Warners Bay collects, uses and protects your personal details across table bookings, contact forms and catering enquiries.',
    path: '/privacy-policy/',
  });
}

export default async function PrivacyPolicyPage() {
  const site = await getSiteConfigDynamic();

  return (
    <>
      <PageBanner title="Privacy Policy" breadcrumbs={[{ label: 'Privacy Policy' }]} />

      <section className="bg-[#fcfaf5] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4">
          <div className="wp-prose rounded-2xl border border-amber-100 bg-white p-6 shadow-sm sm:p-10">
            <p className="text-sm text-neutral-500">Last updated: December 2026</p>

            <h2>1. Who We Are</h2>
            <p>
              This Privacy Policy describes how <strong>{site.name}</strong> ({site.branch.address})
              collects, stores, and handles personal information submitted through{' '}
              <strong>thegrandpavilion.com.au</strong> in accordance with the Australian Privacy
              Principles (APPs) under the <em>Privacy Act 1988 (Cth)</em>.
            </p>

            <h2>2. Information We Collect</h2>
            <p>When you book a table, submit a contact form, or request catering, we may collect:</p>
            <ul>
              <li>Full name</li>
              <li>Email address</li>
              <li>Telephone number</li>
              <li>Booking preferences (date, dining time, number of guests, dietary or celebration notes)</li>
              <li>Security verification signals (such as Cloudflare Turnstile spam protection tokens and request IP addresses for abuse prevention)</li>
            </ul>

            <h2>3. How We Use Your Information</h2>
            <ul>
              <li>To confirm, manage, and respond to table reservations, dining questions, and catering enquiries.</li>
              <li>To send reservation or enquiry confirmations via email when requested.</li>
              <li>To protect our forms and administration tools against automated spam, bots, and unauthorised access.</li>
            </ul>
            <p>
              We do not sell, rent, or trade your personal contact details with unrelated third-party
              marketers.
            </p>

            <h2>4. Third-Party Services</h2>
            <p>
              Online ordering links direct to our ordering partner platform (Twirll), and spam
              verification is protected by Cloudflare Turnstile. Embedded maps on our contact page are
              provided by Google Maps. Those external providers handle data under their own privacy
              policies.
            </p>

            <h2>5. Data Storage &amp; Security</h2>
            <p>
              Reservation and enquiry records are stored in access-controlled databases and protected
              over HTTPS. Administrative access requires individual credential verification and
              rate-limited login controls.
            </p>

            <h2>6. Access, Correction &amp; Enquiries</h2>
            <p>
              You may request access to, correction of, or deletion of personal information we hold
              about you at any time by contacting us:
            </p>
            <ul>
              <li>
                <strong>Email:</strong>{' '}
                <a href={`mailto:${site.branch.email}`}>{site.branch.email}</a>
              </li>
              <li>
                <strong>Phone:</strong>{' '}
                <a href={`tel:${site.branch.phones[0]}`}>{site.branch.phones[0]}</a>
              </li>
              <li>
                <strong>Address:</strong> {site.branch.address}
              </li>
            </ul>

            <p className="mt-6">
              <Link href="/book-a-table/" className="font-semibold">
                Return to Table Bookings
              </Link>
              {' · '}
              <Link href="/contact-us/" className="font-semibold">
                Contact Us
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
