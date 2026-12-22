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
    <div className="bookatablebtn">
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
  );
}
