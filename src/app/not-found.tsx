import Link from 'next/link';
import { PageBanner } from '@/components/PageBanner';

export default function NotFound() {
  return (
    <>
      <PageBanner title="Page Not Found" breadcrumbs={[{ label: '404' }]} />
      <section className="bg-[#fcfaf5] py-20 text-center">
        <div className="mx-auto max-w-lg px-4">
          <p className="font-display text-6xl text-[#af872f]">404</p>
          <h2 className="mt-2 text-2xl font-bold text-neutral-900">
            We couldn&apos;t find that page
          </h2>
          <p className="mt-3 text-sm text-neutral-600">
            Explore our authentic Indian menu, book a table in Warners Bay, or return home.
          </p>
          <div className="mt-7 flex justify-center gap-4">
            <Link
              href="/"
              className="rounded-md bg-[#af872f] px-6 py-2.5 text-sm font-bold uppercase text-white hover:bg-[#c79a39]"
            >
              Go Home
            </Link>
            <Link
              href="/our-menu/"
              className="rounded-md border border-[#af872f] px-6 py-2.5 text-sm font-bold uppercase text-[#af872f] hover:bg-[#af872f] hover:text-white"
            >
              View Menu
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
