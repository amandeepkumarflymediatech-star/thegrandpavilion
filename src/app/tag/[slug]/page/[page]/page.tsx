import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPostsByTag, taxonomiesData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView, POSTS_PER_PAGE } from '@/components/BlogListView';

export function generateStaticParams() {
  const params: Array<{ slug: string; page: string }> = [];
  for (const tag of taxonomiesData.tags) {
    const count = getPostsByTag(tag.slug).length;
    const totalPages = Math.max(1, Math.ceil(count / POSTS_PER_PAGE));
    for (let p = 2; p <= totalPages; p++) {
      params.push({ slug: tag.slug, page: String(p) });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;
  const tag = taxonomiesData.tags.find((t) => t.slug === slug);
  if (!tag) return {};
  return buildMetadata({ robots: 'noindex, follow' }, {
    title: `#${tag.name} - Page ${page} | The Grand Pavilion`,
    path: `/tag/${slug}/page/${page}/`,
  });
}

export default async function TagPaginatedPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  const tag = taxonomiesData.tags.find((t) => t.slug === slug);
  if (!tag) notFound();

  const allPosts = await getAllPostsDynamic();
  const posts = allPosts.filter((p) => p.tags.some((t) => t.slug === slug));
  const pageNum = parseInt(page, 10);
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  if (!Number.isFinite(pageNum) || pageNum < 2 || pageNum > totalPages) notFound();

  return (
    <>
      <PageBanner
        title={`#${tag.name} — Page ${pageNum}`}
        breadcrumbs={[
          { label: 'Blog', href: '/blog/' },
          { label: `#${tag.name}`, href: `/tag/${slug}/` },
          { label: `Page ${pageNum}` },
        ]}
      />
      <BlogListView posts={posts} currentPage={pageNum} basePath={`/tag/${slug}`} />
    </>
  );
}
