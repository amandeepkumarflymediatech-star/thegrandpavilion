import Link from 'next/link';
import { siteData } from '@/lib/data';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PageBanner({
  title,
  breadcrumbs = [],
}: {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
}) {
  return (
    <section
      className="breadcream_list relative overflow-hidden bg-[#191919] py-[85px] text-center text-white sm:py-[100px]"
      style={{
        backgroundImage: `url('${siteData.internalBanner}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="bg_color_cream absolute inset-0 bg-black/55" />
      <div className="relative z-10 mx-auto max-w-5xl px-4">
        <h1 className="font-display text-[40px] font-normal capitalize tracking-[1px] text-white sm:text-[48px]">
          {title}
        </h1>
        {breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[18px] tracking-[1px] text-white sm:text-[20px]"
          >
            <Link href="/" className="text-white no-underline hover:text-[#f4a01b]">
              Home
            </Link>
            {breadcrumbs.map((b, idx) => (
              <span key={idx} className="inline-flex items-center gap-2">
                <span className="text-white">&raquo;</span>
                {b.href ? (
                  <Link href={b.href} className="text-white no-underline hover:text-[#f4a01b]">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-white">{b.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
