import Link from 'next/link';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { formatDateAU, taxonomiesData, type PostItem } from '@/lib/data';
import { ContactForm } from './ContactForm';

export const POSTS_PER_PAGE = 10;

export function BlogListView({
  posts,
  currentPage,
  basePath,
}: {
  posts: PostItem[];
  currentPage: number;
  basePath: string; // e.g. '/blog' or '/category/indian-food'
}) {
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * POSTS_PER_PAGE;
  const pagePosts = posts.slice(start, start + POSTS_PER_PAGE);

  function pageHref(p: number) {
    if (p <= 1) return `${basePath}/`;
    return `${basePath}/page/${p}/`;
  }

  return (
    <section className="bg-[#fcfaf5] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Posts Column */}
          <div className="lg:col-span-8">
            {pagePosts.length === 0 ? (
              <div className="rounded-2xl border border-amber-200 bg-white p-10 text-center">
                <p className="text-neutral-700">No articles found in this section.</p>
              </div>
            ) : (
              <div className="grid gap-8 sm:grid-cols-2">
                {pagePosts.map((post) => (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm transition-shadow hover:shadow-lg"
                  >
                    <Link href={`/${post.slug}/`} className="block aspect-[16/10] overflow-hidden bg-neutral-100">
                      {post.featuredImage ? (
                        <img
                          src={post.featuredImage}
                          alt={post.featuredAlt || post.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-amber-50 text-sm font-medium text-amber-800">
                          The Grand Pavilion
                        </div>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-[#af872f]" />
                            {formatDateAU(post.date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#af872f]" />
                            {post.readingTimeMinutes} min read
                          </span>
                        </div>
                        <h2 className="mt-2.5 text-lg font-bold leading-snug text-neutral-900 group-hover:text-[#af872f]">
                          <Link href={`/${post.slug}/`}>{post.title}</Link>
                        </h2>
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-neutral-600">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                        <Link
                          href={`/${post.slug}/`}
                          className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#af872f] hover:underline"
                        >
                          Read More <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        {post.categories[0] && (
                          <Link
                            href={`/category/${post.categories[0].slug}/`}
                            className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
                          >
                            {post.categories[0].name}
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                {safePage > 1 && (
                  <Link
                    href={pageHref(safePage - 1)}
                    className="rounded-md border border-amber-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-[#af872f] hover:text-white"
                  >
                    ← Prev
                  </Link>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    return (
                      <span key={p} className="inline-flex items-center gap-2">
                        {prev && p - prev > 1 && <span className="px-1 text-neutral-400">…</span>}
                        <Link
                          href={pageHref(p)}
                          className={`rounded-md px-3.5 py-2 text-xs font-semibold ${
                            p === safePage
                              ? 'bg-[#af872f] text-white'
                              : 'border border-amber-200 bg-white text-neutral-800 hover:bg-amber-50'
                          }`}
                        >
                          {p}
                        </Link>
                      </span>
                    );
                  })}
                {safePage < totalPages && (
                  <Link
                    href={pageHref(safePage + 1)}
                    className="rounded-md border border-amber-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:bg-[#af872f] hover:text-white"
                  >
                    Next →
                  </Link>
                )}
              </nav>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-8 lg:col-span-4">
            <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
              <h3 className="font-display text-3xl text-neutral-900">Categories</h3>
              <ul className="mt-4 space-y-2 text-sm">
                {taxonomiesData.categories
                  .filter((c) => c.count > 0)
                  .map((cat) => (
                    <li key={cat.id} className="flex items-center justify-between border-b border-neutral-100 pb-2">
                      <Link href={`/category/${cat.slug}/`} className="font-medium text-neutral-700 hover:text-[#af872f]">
                        {cat.name}
                      </Link>
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {cat.count}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="sticky top-28">
              <h3 className="font-display mb-3 text-3xl text-neutral-900">Quick Inquiry</h3>
              <ContactForm />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
