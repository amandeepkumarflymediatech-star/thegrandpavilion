import type { Metadata } from 'next';
import { getPageBySlug } from '@/lib/data';
import { getAllPostsDynamic, getDynamicPageSeo } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView } from '@/components/BlogListView';

export async function generateMetadata(): Promise<Metadata> {
  const page = getPageBySlug('blog');
  const seo = await getDynamicPageSeo('blog', page?.seo);
  return buildMetadata(seo, {
    title: 'Blog: The Grand Pavilion',
    path: '/blog/',
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, allPosts] = await Promise.all([
    searchParams,
    getAllPostsDynamic(),
  ]);

  const query = (q || '').trim();
  const filteredPosts = query
    ? allPosts.filter(
        (p) =>
          p.title.toLowerCase().includes(query.toLowerCase()) ||
          p.excerpt.toLowerCase().includes(query.toLowerCase())
      )
    : allPosts;

  return (
    <>
      <PageBanner title="Blog" breadcrumbs={[{ label: 'Blog' }]} />
      <BlogListView
        posts={filteredPosts}
        recentPosts={allPosts}
        currentPage={1}
        basePath="/blog"
        searchQuery={query}
      />
    </>
  );
}
