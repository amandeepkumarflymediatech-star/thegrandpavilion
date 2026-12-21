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
      className="breadcream_list relative overflow-hidden bg-[#191919] py-14 text-center text-white sm:py-20"
      style={{
        backgroundImage: `url('${siteData.internalBanner}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="bg_color_cream absolute inset-0 bg-black/60" />
      <div className="relative z-10 mx-auto max-w-5xl px-4">
        <h1 className="font-display text-4xl font-semibold tracking-wide text-white drop-shadow sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-neutral-200"
          >
            <Link href="/" className="text-[#e0b85c] hover:underline">
              Home
            </Link>
            {breadcrumbs.map((b, idx) => (
              <span key={idx} className="inline-flex items-center gap-2">
                <span className="text-neutral-300">&raquo;</span>
                {b.href ? (
                  <Link href={b.href} className="text-[#e0b85c] hover:underline">
                    {b.label}
                  </Link>
                ) : (
                  <span className="font-medium text-white">{b.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
