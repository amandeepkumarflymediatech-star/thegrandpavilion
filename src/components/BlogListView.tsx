import Link from 'next/link';
import { Calendar, Eye } from 'lucide-react';
import { formatDateAU, taxonomiesData, type PostItem } from '@/lib/data';
import { ContactForm } from './ContactForm';

export const POSTS_PER_PAGE = 10;

export function BlogListView({
  posts,
  currentPage,
  basePath,
  recentPosts,
  searchQuery = '',
}: {
  posts: PostItem[];
  currentPage: number;
  basePath: string;
  recentPosts?: PostItem[];
  searchQuery?: string;
}) {
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * POSTS_PER_PAGE;
  const pagePosts = posts.slice(start, start + POSTS_PER_PAGE);
  const topRecent = (recentPosts || posts).slice(0, 5);

  function pageHref(p: number) {
    if (p <= 1) return `${basePath}/`;
    return `${basePath}/page/${p}/`;
  }

  return (
    <section className="blogpage bg-white py-[60px] sm:py-[70px]">
      <div className="mx-auto max-w-[1170px] px-4 sm:px-5">
        <div className="grid gap-9 lg:grid-cols-12">
          {/* Left Column (8 cols) — Vertical Stacked WordPress Post Cards */}
          <div className="lg:col-span-8">
            {searchQuery && (
              <div className="mb-8 flex items-center justify-between rounded-[12px] border border-amber-200 bg-[#fcfaf5] px-4 py-3 text-sm text-neutral-700">
                <span>
                  Search results for <strong>&ldquo;{searchQuery}&rdquo;</strong> ({posts.length}{' '}
                  {posts.length === 1 ? 'article' : 'articles'})
                </span>
                <Link href="/blog/" className="font-semibold text-[#c79a39] hover:underline">
                  Clear search
                </Link>
              </div>
            )}

            {pagePosts.length === 0 ? (
              <div className="rounded-[12px] border border-neutral-200 bg-neutral-50 p-10 text-center">
                <p className="text-neutral-700">No articles found in this section.</p>
              </div>
            ) : (
              <div className="space-y-10">
                {pagePosts.map((post) => (
                  <article key={post.id} className="post_content_image">
                    {post.featuredImage && (
                      <div className="post_content_image1">
                        <Link href={`/${post.slug}/`} className="block overflow-hidden rounded-[12px]">
                          <img
                            src={post.featuredImage}
                            alt={post.featuredAlt || post.title}
                            loading="lazy"
                            className="w-full rounded-[12px] object-cover shadow-[0_2px_8px_0_rgba(99,99,99,0.2)] transition-shadow hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
                          />
                        </Link>
                      </div>
                    )}

                    <div className="custom_blog_shadow pt-4">
                      <h3 className="text-[22px] font-semibold leading-[32px] text-black sm:text-[24px]">
                        <Link
                          href={`/${post.slug}/`}
                          className="text-black no-underline transition-colors hover:text-[#c79a39]"
                        >
                          {post.title}
                        </Link>
                      </h3>

                      <p className="mt-2.5 text-[15px] leading-relaxed text-[#333]">
                        {post.excerpt}
                      </p>

                      <div className="pav-blog-sect flex flex-wrap items-center gap-4 py-2.5 text-sm text-[#444]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#333]" />
                          {formatDateAU(post.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#555]">
                          <Eye className="h-3.5 w-3.5" />
                          {post.readingTimeMinutes} min read
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Bootstrap-style Segmented Pagination (.blog-wrap .pagination) */}
            {totalPages > 1 && (
              <nav aria-label="Pagination" className="blog-wrap mt-8">
                <ul className="inline-flex flex-wrap items-center overflow-hidden rounded border border-[#ddd] bg-white text-sm">
                  {safePage > 1 && (
                    <li>
                      <Link
                        href={pageHref(safePage - 1)}
                        className="block border-r border-[#ddd] px-3.5 py-2 text-[#337ab7] hover:bg-[#eee]"
                      >
                        &laquo; Previous
                      </Link>
                    </li>
                  )}
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      return (
                        <li key={p} className="inline-flex items-center">
                          {prev && p - prev > 1 && (
                            <span className="border-r border-[#ddd] px-3 py-2 text-neutral-400">
                              &hellip;
                            </span>
                          )}
                          <Link
                            href={pageHref(p)}
                            className={`block border-r border-[#ddd] px-3.5 py-2 ${
                              p === safePage
                                ? 'bg-[#337ab7] font-semibold text-white'
                                : 'text-[#337ab7] hover:bg-[#eee]'
                            }`}
                          >
                            {p}
                          </Link>
                        </li>
                      );
                    })}
                  {safePage < totalPages && (
                    <li>
                      <Link
                        href={pageHref(safePage + 1)}
                        className="block px-3.5 py-2 text-[#337ab7] hover:bg-[#eee]"
                      >
                        Next Page &raquo;
                      </Link>
                    </li>
                  )}
                </ul>
              </nav>
            )}
          </div>

          {/* Right Sidebar (4 cols) — Exact Live WordPress Layout */}
          <aside className="lg:col-span-4">
            {/* 1. Grey #e1e0e0 Contact Us Form Box */}
            <ContactForm variant="blogSidebar" heading="Contact Us" />

            {/* 2. Flat Search + Recent Categories + Recent Posts (.blog-id-sidebar) */}
            <div className="blog-id-sidebar space-y-9">
              {/* Search Form */}
              <div className="widget widget_search">
                <form action="/blog/" method="get" className="search-form flex items-stretch gap-2">
                  <input
                    type="search"
                    name="q"
                    defaultValue={searchQuery}
                    placeholder="Search …"
                    aria-label="Search for"
                    className="w-full rounded border border-[#dcd7ca] bg-white px-3.5 py-2.5 text-sm text-neutral-800 outline-none focus:border-[#f4a01b]"
                  />
                  <button
                    type="submit"
                    className="shrink-0 cursor-pointer rounded-[10px] bg-[#f4a01b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c79a39]"
                  >
                    Search
                  </button>
                </form>
              </div>

              {/* Recent Categories */}
              <div className="widget widget_categories">
                <h2 className="mb-4 text-[30px] font-semibold leading-tight text-black">
                  Recent Categories
                </h2>
                <ul className="space-y-2.5 text-left">
                  {taxonomiesData.categories
                    .filter((c) => c.count > 0)
                    .map((cat) => (
                      <li key={cat.id}>
                        <Link
                          href={`/category/${cat.slug}/`}
                          className="text-[17px] font-semibold text-[#c79a39] hover:underline"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Recent Posts */}
              <div className="widget widget_recent_entries">
                <h2 className="mb-4 text-[30px] font-semibold leading-tight text-black">
                  Recent Posts
                </h2>
                <ul className="space-y-4 text-left">
                  {topRecent.map((rp) => (
                    <li key={rp.id}>
                      <Link
                        href={`/${rp.slug}/`}
                        className="block text-[17px] font-semibold leading-snug text-[#c79a39] hover:underline"
                      >
                        {rp.title}
                      </Link>
                      <span className="mt-1 block text-xs text-[#6d6d6d]">
                        {formatDateAU(rp.date)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
