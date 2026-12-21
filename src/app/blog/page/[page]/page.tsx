import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { postsData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView, POSTS_PER_PAGE } from '@/components/BlogListView';

export function generateStaticParams() {
  const totalPages = Math.max(1, Math.ceil(postsData.length / POSTS_PER_PAGE));
  return Array.from({ length: totalPages - 1 }, (_, i) => ({
    page: String(i + 2),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  return buildMetadata(null, {
    title: `Blog - Page ${page} | The Grand Pavilion`,
    path: `/blog/page/${page}/`,
  });
}

export default async function BlogPaginatedPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const posts = await getAllPostsDynamic();
  const pageNum = parseInt(page, 10);
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  if (!Number.isFinite(pageNum) || pageNum < 2 || pageNum > totalPages) {
    notFound();
  }

  return (
    <>
      <PageBanner
        title={`Blog — Page ${pageNum}`}
        breadcrumbs={[{ label: 'Blog', href: '/blog/' }, { label: `Page ${pageNum}` }]}
      />
      <BlogListView posts={posts} currentPage={pageNum} basePath="/blog" />
    </>
  );
}
