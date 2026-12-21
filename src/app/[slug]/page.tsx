import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, Clock, Tag } from 'lucide-react';
import {
  getPageBySlug,
  pagesData,
  postsData,
  formatDateAU,
} from '@/lib/data';
import {
  getAllPostsDynamic,
  getDynamicPageBySlug,
  getDynamicPageSeo,
  getFaqSectionDynamic,
  getPostBySlugDynamic,
} from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { ContactForm } from '@/components/ContactForm';
import { FaqSection } from '@/components/FaqSection';

const LANDING_PAGE_SLUGS = [
  'warners-bay',
  'best-chicken-in-warners-bay',
  'best-lamb-in-warners-bay',
  'best-paneer-dish-in-warners-bay',
  'best-vegetable-in-warners-bay',
  'best-prawn-in-warners-bay',
  'chicken-tikka-masala-in-warners-bay',
  'theme-options',
];

export function generateStaticParams() {
  const postSlugs = postsData.map((p) => ({ slug: p.slug }));
  const landingSlugs = LANDING_PAGE_SLUGS.filter((s) => pagesData[s]).map((slug) => ({ slug }));
  return [...landingSlugs, ...postSlugs];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const post = await getPostBySlugDynamic(slug);
  if (post && !LANDING_PAGE_SLUGS.includes(slug)) {
    return buildMetadata(post.seo, {
      title: post.title,
      description: post.excerpt,
      path: `/${post.slug}/`,
      image: post.featuredImage,
    });
  }

  const dynamicPage = await getDynamicPageBySlug(slug);
  if (dynamicPage) {
    const seo = await getDynamicPageSeo(slug, dynamicPage.seo);
    return buildMetadata(seo, {
      title: dynamicPage.h1 || slug,
      path: `/${slug}/`,
    });
  }

  const staticLanding = getPageBySlug(slug);
  if (staticLanding) {
    const seo = await getDynamicPageSeo(slug, staticLanding.seo);
    return buildMetadata(seo, {
      title: staticLanding.h1 || slug,
      path: `/${slug}/`,
    });
  }

  return {};
}

export default async function DynamicSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // 1. Existing Landing Page OR Custom Admin Page
  const dynamicPage = await getDynamicPageBySlug(slug);
  if (dynamicPage && (LANDING_PAGE_SLUGS.includes(slug) || !(await getPostBySlugDynamic(slug)))) {
    const faqSection = await getFaqSectionDynamic(slug);
    return (
      <>
        <PageBanner
          title={dynamicPage.h1 || dynamicPage.seo?.title || slug}
          breadcrumbs={[{ label: dynamicPage.h1 || slug }]}
        />
        <section className="bg-[#fcfaf5] py-12 sm:py-16">
          <div className="mx-auto max-w-5xl px-4">
            <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm sm:p-10">
              <div
                className="wp-prose location-prose"
                dangerouslySetInnerHTML={{ __html: dynamicPage.contentHtml }}
              />
            </div>
          </div>
        </section>
        {faqSection?.enabled && faqSection.items.length > 0 && (
          <FaqSection
            eyebrow={faqSection.eyebrow}
            heading={faqSection.heading}
            items={faqSection.items}
            enabled={faqSection.enabled}
          />
        )}
      </>
    );
  }

  // 2. Blog Post (MySQL + JSON fallback)
  const post = await getPostBySlugDynamic(slug);
  if (!post) notFound();

  const allPosts = await getAllPostsDynamic();
  const related = allPosts
    .filter(
      (p) =>
        p.slug !== post.slug &&
        p.categories.some((c) => post.categories.some((pc) => pc.id === c.id))
    )
    .slice(0, 3);

  return (
    <>
      <PageBanner
        title={post.title}
        breadcrumbs={[{ label: 'Blog', href: '/blog/' }, { label: post.title }]}
      />

      <section className="bg-[#fcfaf5] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Article */}
            <article className="lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm">
                {post.featuredImage && (
                  <div className="aspect-[16/9] overflow-hidden bg-neutral-100">
                    <img
                      src={post.featuredImage}
                      alt={post.featuredAlt || post.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-10">
                  <div className="mb-6 flex flex-wrap items-center gap-4 border-b border-neutral-100 pb-4 text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#af872f]" />
                      {formatDateAU(post.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#af872f]" />
                      {post.readingTimeMinutes} min read
                    </span>
                    {post.categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.slug}/`}
                        className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>

                  <div
                    className="wp-prose"
                    dangerouslySetInnerHTML={{ __html: post.contentHtml }}
                  />

                  {post.tags.length > 0 && (
                    <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-6">
                      <Tag className="h-4 w-4 text-[#af872f]" />
                      {post.tags.map((tag) => (
                        <Link
                          key={tag.id}
                          href={`/tag/${tag.slug}/`}
                          className="rounded-md border border-amber-200 bg-amber-50/50 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-[#af872f] hover:text-white"
                        >
                          #{tag.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Related Posts */}
              {related.length > 0 && (
                <div className="mt-10">
                  <h2 className="font-display mb-5 text-4xl text-neutral-900">Related Posts</h2>
                  <div className="grid gap-6 sm:grid-cols-3">
                    {related.map((rp) => (
                      <Link
                        key={rp.id}
                        href={`/${rp.slug}/`}
                        className="group overflow-hidden rounded-xl border border-amber-100 bg-white shadow-sm transition hover:shadow-md"
                      >
                        {rp.featuredImage && (
                          <img
                            src={rp.featuredImage}
                            alt={rp.title}
                            loading="lazy"
                            className="aspect-[16/10] w-full object-cover"
                          />
                        )}
                        <div className="p-4">
                          <h3 className="line-clamp-2 text-sm font-bold text-neutral-900 group-hover:text-[#af872f]">
                            {rp.title}
                          </h3>
                          <p className="mt-1 text-xs text-neutral-500">{formatDateAU(rp.date)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </article>

            {/* Sticky Sidebar */}
            <aside className="lg:col-span-4">
              <div className="sticky top-28 space-y-6">
                <div className="rounded-2xl bg-[#191919] p-6 text-center text-white">
                  <h3 className="font-display text-3xl text-[#e0b85c]">Craving Indian Food?</h3>
                  <p className="mt-2 text-sm text-neutral-300">
                    Dine in at Warners Bay or order fresh Indian dishes online.
                  </p>
                  <div className="mt-4 flex flex-col gap-2.5">
                    <Link
                      href="/book-a-table/"
                      className="rounded-md bg-[#af872f] px-4 py-2.5 text-sm font-bold uppercase text-white hover:bg-[#c79a39]"
                    >
                      Book A Table
                    </Link>
                    <Link
                      href="/our-menu/"
                      className="rounded-md border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:border-[#e0b85c]"
                    >
                      View Our Menu
                    </Link>
                  </div>
                </div>

                <div>
                  <h3 className="font-display mb-3 text-3xl text-neutral-900">Get in Touch</h3>
                  <ContactForm defaultSubject={post.title} />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
