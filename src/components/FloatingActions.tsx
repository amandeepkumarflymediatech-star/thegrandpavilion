'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Phone, CalendarCheck, ShoppingBag } from 'lucide-react';
import { siteData } from '@/lib/data';

export function FloatingActions({
  orderOnlineUrl = siteData.orderOnlineUrl,
  phone = siteData.branch.phones[0],
}: {
  orderOnlineUrl?: string;
  phone?: string;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <>
      {/* Desktop: Classic orange <-> dark blue glowing stack */}
      <div className="bookatablebtn hidden md:flex">
        <Link href="/book-a-table/" className="online_menu1">
          Book A Table
        </Link>
        <a
          href={orderOnlineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="online_menu1"
        >
          Order Online
        </a>
      </div>

      {/* Mobile: Slim bottom action bar (Call · Book · Order) — never obstructs booking/contact fields */}
      <nav
        aria-label="Quick Mobile Actions"
        className="fixed inset-x-0 bottom-0 z-[9999] grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 bg-[#121212]/95 text-white shadow-[0_-4px_20px_rgba(0,0,0,0.35)] backdrop-blur-md md:hidden"
      >
        <a
          href={`tel:${phone}`}
          className="flex items-center justify-center gap-1.5 py-3 text-xs font-bold uppercase tracking-wide text-white transition hover:text-[#f4a01b]"
        >
          <Phone className="h-3.5 w-3.5 text-[#f4a01b]" />
          <span>Call</span>
        </a>
        <Link
          href="/book-a-table/"
          className="flex items-center justify-center gap-1.5 bg-[#f4a01b] py-3 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#c79a39]"
        >
          <CalendarCheck className="h-3.5 w-3.5" />
          <span>Book</span>
        </Link>
        <a
          href={orderOnlineUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 bg-[#00008b] py-3 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#1a1ab2]"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-[#f4a01b]" />
          <span>Order</span>
        </a>
      </nav>
    </>
  );
}
