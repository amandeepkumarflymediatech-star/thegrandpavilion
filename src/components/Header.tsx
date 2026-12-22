'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { siteData } from '@/lib/data';

const LIVE_NAV_LINKS = [
  { label: 'Home', href: '/', external: false },
  { label: 'About Us', href: '/about-us/', external: false },
  { label: 'Our Menu', href: '/our-menu/', external: false },
  { label: 'Blog', href: '/blog/', external: false },
  { label: 'Catering', href: '/catering/', external: false },
  { label: 'Offers', href: '/offers/', external: false },
];

export function Header({ site = siteData }: { site?: typeof siteData }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname?.startsWith('/admin')) return null;

  const isHome = pathname === '/';

  return (
    <header
      id="site-header"
      className={
        isHome
          ? 'absolute left-0 top-0 z-[250] w-full bg-[#191919]/30 text-white transition-all duration-300'
          : 'relative z-[250] w-full bg-black text-white transition-all duration-300'
      }
    >
      <div className="mx-auto flex max-w-[1680px] items-center justify-between px-5 py-5 sm:px-10 lg:py-7">
        <Link href="/" className="flex shrink-0 items-center">
          <img
            src={site.logo}
            alt="The Grand Pavilion Indian Restaurant"
            className="h-[52px] w-auto object-contain sm:h-[57px]"
          />
        </Link>

        {/* Desktop Nav — matches live TwentyTwenty primary-menu */}
        <nav className="hidden items-center lg:flex" aria-label="Horizontal">
          <ul className="flex flex-wrap items-center justify-end gap-x-7 xl:gap-x-11">
            {LIVE_NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname?.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`text-[16px] font-medium leading-tight tracking-normal text-white transition-colors hover:text-[#f4a01b] hover:underline ${
                      isActive ? 'underline' : 'no-underline'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}

            <li>
              <a
                href={site.orderOnlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[16px] font-medium leading-tight tracking-normal text-white no-underline transition-colors hover:text-[#f4a01b] hover:underline"
              >
                Order Online
              </a>
            </li>
          </ul>
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="inline-flex items-center justify-center p-2 text-white hover:text-[#f4a01b] lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer — matches TwentyTwenty modal menu styling */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#141414] px-5 pb-6 pt-3 lg:hidden">
          <nav aria-label="Mobile">
            <ul className="flex flex-col divide-y divide-white/10">
              {LIVE_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block py-3 text-[19px] font-normal tracking-wide text-[#af872f] hover:text-[#f4a01b]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={site.orderOnlineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="block py-3 text-[19px] font-normal tracking-wide text-[#af872f] hover:text-[#f4a01b]"
                >
                  Order Online
                </a>
              </li>
            </ul>
          </nav>
        </div>
      )}

      {/* Christmas Header Garland Lights (matches live xmas3-header-lights) */}
      <div className="xmas3-header-lights" aria-hidden="true">
        <svg className="xmas3-header-wire" viewBox="0 0 1200 20" preserveAspectRatio="none">
          <path d="M0 2 Q150 23 300 2 T600 2 T900 2 T1200 2" />
        </svg>
        {Array.from({ length: 34 }, (_, i) => {
          const left = `${(1 + (i / 33) * 98).toFixed(2)}%`;
          const top = `${(3 + Math.abs(Math.sin(i * 0.55) * 7)).toFixed(2)}px`;
          return (
            <span
              key={i}
              className="xmas3-bulb"
              style={{ left, top }}
            />
          );
        })}
      </div>
    </header>
  );
}
