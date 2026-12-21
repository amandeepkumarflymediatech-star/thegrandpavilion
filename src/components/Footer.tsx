'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Phone, Mail } from 'lucide-react';
import { siteData } from '@/lib/data';

const TIMINGS_LIST = [
  'Sunday - 11:30AM–2:00PM  &  5:00PM–10:00PM',
  'Monday to Wednesday – 5:00PM – 10:00PM',
  'Thursday 11:30AM – 2:00PM & 5:00PM – 10:00PM',
  'Friday to Saturday - 11:30AM – 2:00PM & 5:00PM – 10:30PM',
];

export function Footer({ site = siteData }: { site?: typeof siteData }) {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  const dishLinks = site.navigation.find((n) => n.label === 'Menu')?.children?.slice(1) || [];

  return (
    <footer
      id="new_footer"
      className="relative bg-[#191919] bg-cover bg-center text-white"
      style={{ backgroundImage: `url('/wp-content/uploads/2021/05/footerbg.jpg')` }}
    >
      <div className="bg-black/45 px-4 py-14 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 text-center md:grid-cols-3">
          {/* Column 1: Timings */}
          <div>
            <h3 className="font-display mb-5 text-4xl font-semibold text-white sm:text-5xl">
              Timings
            </h3>
            <ul className="space-y-3 text-sm text-neutral-100">
              {TIMINGS_LIST.map((line, i) => (
                <li
                  key={i}
                  className="border-b border-dotted border-white/15 pb-3 leading-relaxed"
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Centered Logo + Locations */}
          <div className="flex flex-col items-center">
            <Link href="/" className="mb-6 inline-block">
              <img
                src={site.logo}
                alt="The Grand Pavilion Logo"
                className="mx-auto h-16 w-auto object-contain"
              />
            </Link>
            <h3 className="font-display mb-3 text-4xl font-semibold text-white sm:text-5xl">
              Locations
            </h3>
            <ul className="space-y-2 text-sm text-white">
              {dishLinks.map((d) => (
                <li key={d.href}>
                  <Link href={d.href} className="transition-colors hover:text-[#c79a39]">
                    {d.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Warners Bay Address + Socials */}
          <div className="flex flex-col items-center">
            <h3 className="font-display mb-5 text-4xl font-semibold text-white sm:text-5xl">
              Warners Bay Address
            </h3>
            <ul className="space-y-3 text-sm text-neutral-100">
              <li className="flex items-start justify-center gap-2.5 text-center">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#c79a39]" />
                <span>{site.branch.address}</span>
              </li>
              <li className="flex items-center justify-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#c79a39]" />
                <span>
                  <a href={`tel:${site.branch.phones[0]}`} className="hover:text-[#c79a39]">
                    {site.branch.phones[0]}
                  </a>{' '}
                  /{' '}
                  <a href={`tel:${site.branch.phones[1]}`} className="hover:text-[#c79a39]">
                    {site.branch.phones[1]}
                  </a>
                </span>
              </li>
              <li className="flex items-center justify-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#c79a39]" />
                <a href={`mailto:${site.branch.email}`} className="hover:text-[#c79a39]">
                  {site.branch.email}
                </a>
              </li>
            </ul>

            <h3 className="font-display mb-4 mt-8 text-4xl font-semibold text-white sm:text-5xl">
              Connect With Us
            </h3>
            <div className="flex items-center justify-center gap-4">
              {site.socials[0] && (
                <a
                  href={site.socials[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="text-white transition-colors hover:text-[#c79a39]"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-9 w-9" aria-hidden="true">
                    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12Z" />
                  </svg>
                </a>
              )}
              {site.socials[1] && (
                <a
                  href={site.socials[1].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="text-white transition-colors hover:text-[#c79a39]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-9 w-9"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              )}
              {site.socials[2] && (
                <a
                  href={site.socials[2].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="text-white transition-colors hover:text-[#c79a39]"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-9 w-9" aria-hidden="true">
                    <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
                  </svg>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Helpful Site Navigation Strip */}
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-xs text-neutral-300">
          <Link href="/" className="hover:text-[#c79a39]">Home</Link>
          <Link href="/about-us/" className="hover:text-[#c79a39]">About Us</Link>
          <Link href="/our-menu/" className="hover:text-[#c79a39]">Our Menu</Link>
          <Link href="/warners-bay-menu/" className="hover:text-[#c79a39]">Warners Bay Menu</Link>
          <Link href="/catering/" className="hover:text-[#c79a39]">Catering</Link>
          <Link href="/offers/" className="hover:text-[#c79a39]">Offers</Link>
          <Link href="/blog/" className="hover:text-[#c79a39]">Blog</Link>
          <Link href="/book-a-table/" className="hover:text-[#c79a39]">Book A Table</Link>
          <Link href="/contact-us/" className="hover:text-[#c79a39]">Contact Us</Link>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div id="site-footer" className="bg-[#101010] px-4 py-3.5 text-xs text-neutral-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {site.name} Indian Restaurant. All rights reserved.
          </p>
          <a href="#" className="text-neutral-200 hover:text-[#c79a39]">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
