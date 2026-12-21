'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { siteData } from '@/lib/data';

export function FloatingActions({
  orderOnlineUrl = siteData.orderOnlineUrl,
}: {
  orderOnlineUrl?: string;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-6 left-5 z-40 flex flex-col gap-3">
      <Link
        href="/book-a-table/"
        className="rounded-[10px] bg-[#f4a01b] px-5 py-2.5 text-center text-xs font-semibold text-white shadow-[0_0_12px_rgba(244,160,27,0.75)] transition-transform hover:scale-105 hover:bg-[#af872f]"
      >
        Book A Table
      </Link>
      <a
        href={orderOnlineUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-[10px] bg-[#f4a01b] px-5 py-2.5 text-center text-xs font-semibold text-white shadow-[0_0_12px_rgba(244,160,27,0.75)] transition-transform hover:scale-105 hover:bg-[#af872f]"
      >
        Order Online
      </a>
    </div>
  );
}
