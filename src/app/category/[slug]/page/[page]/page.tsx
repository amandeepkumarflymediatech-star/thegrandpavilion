import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPostsByCategory, taxonomiesData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView, POSTS_PER_PAGE } from '@/components/BlogListView';

export function generateStaticParams() {
  const params: Array<{ slug: string; page: string }> = [];
  for (const cat of taxonomiesData.categories) {
    const count = getPostsByCategory(cat.slug).length;
    const totalPages = Math.max(1, Math.ceil(count / POSTS_PER_PAGE));
    for (let p = 2; p <= totalPages; p++) {
      params.push({ slug: cat.slug, page: String(p) });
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
  const cat = taxonomiesData.categories.find((c) => c.slug === slug);
  if (!cat) return {};
  return buildMetadata(null, {
    title: `${cat.name} - Page ${page} | The Grand Pavilion`,
    path: `/category/${slug}/page/${page}/`,
  });
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  const cat = taxonomiesData.categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const allPosts = await getAllPostsDynamic();
  const posts = allPosts.filter((p) => p.categories.some((c) => c.slug === slug));
  const pageNum = parseInt(page, 10);
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  if (!Number.isFinite(pageNum) || pageNum < 2 || pageNum > totalPages) notFound();

  return (
    <>
      <PageBanner
        title={`${cat.name} — Page ${pageNum}`}
        breadcrumbs={[
          { label: 'Blog', href: '/blog/' },
          { label: cat.name, href: `/category/${slug}/` },
          { label: `Page ${pageNum}` },
        ]}
      />
      <BlogListView posts={posts} currentPage={pageNum} basePath={`/category/${slug}`} />
    </>
  );
}
