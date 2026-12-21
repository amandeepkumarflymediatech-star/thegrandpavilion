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

export default async function BlogPage() {
  const posts = await getAllPostsDynamic();
  return (
    <>
      <PageBanner title="Blog" breadcrumbs={[{ label: 'Blog' }]} />
      <BlogListView posts={posts} currentPage={1} basePath="/blog" />
    </>
  );
}
