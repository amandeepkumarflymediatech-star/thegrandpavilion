'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { siteData } from '@/lib/data';

export function Header({ site = siteData }: { site?: typeof siteData }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuDropOpen, setMenuDropOpen] = useState(false);

  if (pathname?.startsWith('/admin')) return null;

  return (
    <header
      id="site-header"
      className="sticky top-0 z-50 border-b border-white/10 bg-[#141414]/92 text-white backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center">
          <img
            src={site.logo}
            alt="The Grand Pavilion Indian Restaurant"
            className="h-12 w-auto object-contain sm:h-14"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Horizontal">
          {site.navigation.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/' && pathname?.startsWith(item.href));

            if (item.children && item.children.length > 0) {
              return (
                <div key={item.label} className="group relative">
                  <Link
                    href={item.href}
                    className={`inline-flex items-center gap-1 rounded px-3 py-2 text-[14px] font-medium transition-colors ${
                      isActive ? 'text-[#e0b85c]' : 'text-white hover:text-[#e0b85c]'
                    }`}
                  >
                    {item.label}
                    <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
                  </Link>
                  <div className="invisible absolute left-0 top-full z-50 min-w-64 translate-y-1 rounded-lg border border-amber-500/20 bg-[#191919] p-2 opacity-0 shadow-2xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="block rounded px-3 py-2 text-sm text-neutral-200 transition-colors hover:bg-[#af872f]/25 hover:text-[#e0b85c]"
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded px-3 py-2 text-[14px] font-medium transition-colors ${
                  isActive ? 'text-[#e0b85c]' : 'text-white hover:text-[#e0b85c]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/book-a-table/"
            className="ml-2 rounded border border-[#af872f] px-3.5 py-2 text-[13px] font-semibold uppercase tracking-wide text-[#e0b85c] transition-colors hover:bg-[#af872f] hover:text-white"
          >
            Book Table
          </Link>

          <a
            href={site.orderOnlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 rounded bg-[#af872f] px-4 py-2 text-[13px] font-semibold uppercase tracking-wide text-white shadow transition-colors hover:bg-[#c79a39]"
          >
            Order Online
          </a>
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="inline-flex items-center justify-center rounded-md p-2 text-neutral-200 hover:bg-white/10 lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#141414] px-4 pb-6 pt-3 lg:hidden">
          <nav className="flex flex-col space-y-1">
            {site.navigation.map((item) => {
              if (item.children && item.children.length > 0) {
                return (
                  <div key={item.label} className="border-b border-white/5 pb-1">
                    <button
                      type="button"
                      onClick={() => setMenuDropOpen(!menuDropOpen)}
                      className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium text-neutral-200 hover:bg-white/5"
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          menuDropOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {menuDropOpen && (
                      <div className="ml-4 flex flex-col space-y-1 pb-2">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMobileOpen(false)}
                            className="rounded-md px-3 py-1.5 text-sm text-neutral-300 hover:text-[#e0b85c]"
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm font-medium text-neutral-200 hover:bg-white/5 hover:text-[#e0b85c]"
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="flex flex-col gap-2 pt-3">
              <Link
                href="/book-a-table/"
                onClick={() => setMobileOpen(false)}
                className="rounded border border-[#af872f] px-4 py-2.5 text-center text-sm font-semibold text-[#e0b85c]"
              >
                Book A Table
              </Link>
              <a
                href={site.orderOnlineUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded bg-[#af872f] px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Order Online
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
