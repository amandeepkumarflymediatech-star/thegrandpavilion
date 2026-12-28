'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone } from 'lucide-react';
import { siteData } from '@/lib/data';

const LIVE_NAV_LINKS = [
  { label: 'Home', href: '/', external: false },
  { label: 'About Us', href: '/about-us/', external: false },
  { label: 'Our Menu', href: '/our-menu/', external: false },
  { label: 'Blog', href: '/blog/', external: false },
  { label: 'Catering', href: '/catering/', external: false },
  { label: 'Offers', href: '/offers/', external: false },
  { label: 'Contact Us', href: '/contact-us/', external: false },
];

export function Header({ site = siteData }: { site?: typeof siteData }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  if (pathname?.startsWith('/admin')) return null;

  const isHome = pathname === '/';

  return (
    <>
      <header
        id="site-header"
        className={
          isHome
            ? 'relative z-[250] w-full bg-black text-white transition-all duration-300 md:absolute md:left-0 md:top-0 md:bg-[#191919]/30'
            : 'relative z-[250] w-full bg-black text-white transition-all duration-300'
        }
      >
        <div className="mx-auto flex max-w-[1680px] items-center justify-between px-5 py-4 sm:px-10 md:py-5 lg:py-7">
          <Link href="/" className="flex shrink-0 items-center">
            <img
              src={site.logo}
              alt="The Grand Pavilion Indian Restaurant"
              width={169}
              height={57}
              decoding="sync"
              className="h-[46px] w-auto object-contain sm:h-[54px] lg:h-[57px]"
            />
          </Link>

          {/* Desktop Nav — matches live TwentyTwenty primary-menu */}
          <nav className="hidden items-center lg:flex" aria-label="Horizontal">
            <ul className="flex flex-wrap items-center justify-end gap-x-6 xl:gap-x-9">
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
                      className={`text-[15px] font-medium leading-tight tracking-normal text-white transition-colors hover:text-[#f4a01b] hover:underline xl:text-[16px] ${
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
                  className="text-[15px] font-medium leading-tight tracking-normal text-white no-underline transition-colors hover:text-[#f4a01b] hover:underline xl:text-[16px]"
                >
                  Order Online
                </a>
              </li>

              <li>
                <a
                  href={`tel:${site.branch.phones[0]}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#f4a01b]/55 bg-[#f4a01b]/15 px-3.5 py-1.5 text-[14px] font-semibold text-[#f6c670] transition hover:bg-[#f4a01b] hover:text-white"
                  aria-label="Call Warners Bay restaurant"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>02 4948 0092</span>
                </a>
              </li>
            </ul>
          </nav>

          {/* Mobile call shortcut + menu toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <a
              href={`tel:${site.branch.phones[0]}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#f4a01b]/60 bg-[#f4a01b]/20 px-2.5 py-1.5 text-xs font-semibold text-[#f6c670] transition hover:bg-[#f4a01b] hover:text-white"
              aria-label="Call Warners Bay restaurant"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>02 4948 0092</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu-modal"
              aria-label="Toggle Menu"
              className="toggle nav-toggle mobile-nav-toggle inline-flex items-center justify-center p-2 text-white transition-colors hover:text-[#f4a01b]"
            >
              <svg
                aria-hidden="true"
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="2" y="4" width="20" height="2.6" rx="1" />
                <rect x="2" y="10.7" width="20" height="2.6" rx="1" />
                <rect x="2" y="17.4" width="20" height="2.6" rx="1" />
              </svg>
            </button>
          </div>
        </div>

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

      {/* Mobile Full-Screen Modal — matches live TwentyTwenty .menu-modal */}
      {mobileOpen && (
        <div
          id="mobile-menu-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className="menu-modal fixed inset-0 z-[400] flex overflow-y-auto overflow-x-hidden bg-white text-[#191919] lg:hidden"
        >
          <div className="menu-modal-inner flex w-full flex-col bg-white">
            <div className="menu-wrapper flex w-full flex-col">
              <div className="menu-top w-full">
                <div className="flex w-full justify-end px-6 py-7 sm:px-10">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="close-nav-toggle inline-flex items-center justify-end gap-4 text-[16px] font-medium text-[#191919] transition-colors hover:text-[#af872f]"
                  >
                    <span className="toggle-text">Close Menu</span>
                    <svg
                      className="svg-icon h-4 w-4 shrink-0"
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                    >
                      <polygon
                        fillRule="evenodd"
                        points="6.852 7.649 .399 1.195 1.445 .149 7.899 6.602 14.352 .149 15.399 1.195 8.945 7.649 15.399 14.102 14.352 15.149 7.899 8.695 1.445 15.149 .399 14.102"
                      />
                    </svg>
                  </button>
                </div>

                <nav className="mobile-menu w-full" aria-label="Mobile">
                  <ul className="modal-menu w-full divide-y divide-[#dedfdf] border-y border-[#dedfdf]">
                    {LIVE_NAV_LINKS.map((item) => {
                      const isActive =
                        item.href === '/'
                          ? pathname === '/'
                          : pathname?.startsWith(item.href);

                      return (
                        <li
                          key={item.href}
                          className={isActive ? 'current-menu-item' : undefined}
                        >
                          <div className="ancestor-wrapper w-full">
                            <Link
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`block w-full px-6 py-[18px] text-[20px] font-medium leading-none tracking-[1px] text-[#af872f] transition-colors hover:underline focus:underline ${
                                isActive ? 'underline' : 'no-underline'
                              }`}
                            >
                              {item.label}
                            </Link>
                          </div>
                        </li>
                      );
                    })}

                    <li>
                      <div className="ancestor-wrapper w-full">
                        <a
                          href={site.orderOnlineUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileOpen(false)}
                          className="block w-full px-6 py-[18px] text-[20px] font-medium leading-none tracking-[1px] text-[#af872f] no-underline transition-colors hover:underline focus:underline"
                        >
                          Order Online
                        </a>
                      </div>
                    </li>
                  </ul>
                </nav>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
