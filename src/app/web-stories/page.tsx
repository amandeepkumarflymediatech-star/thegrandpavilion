import type { Metadata } from 'next';
import Link from 'next/link';
import { webStoriesData } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';

export const metadata: Metadata = buildMetadata(null, {
  title: 'Web Stories | The Grand Pavilion',
  description: 'Visual food stories and Indian culinary highlights from The Grand Pavilion.',
  path: '/web-stories/',
});

export default function WebStoriesIndexPage() {
  return (
    <>
      <PageBanner title="Web Stories" breadcrumbs={[{ label: 'Web Stories' }]} />
      <section className="bg-[#fcfaf5] py-14">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {webStoriesData.map((story) => {
              const cover = story.slides[0]?.images[0];
              return (
                <Link
                  key={story.id}
                  href={`/web-stories/${story.slug}/`}
                  className="group overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm transition hover:shadow-xl"
                >
                  {cover && (
                    <div className="aspect-[3/4] overflow-hidden bg-neutral-900">
                      <img
                        src={cover}
                        alt={story.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#af872f]">
                      {story.slides.length} Slides
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-neutral-900 group-hover:text-[#af872f]">
                      {story.title}
                    </h2>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
