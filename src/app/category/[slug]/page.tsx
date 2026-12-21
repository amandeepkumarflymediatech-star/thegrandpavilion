import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { taxonomiesData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView } from '@/components/BlogListView';

export function generateStaticParams() {
  return taxonomiesData.categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = taxonomiesData.categories.find((c) => c.slug === slug);
  if (!cat) return {};
  return buildMetadata(null, {
    title: `${cat.name} Articles | The Grand Pavilion`,
    description: cat.description || `Browse all ${cat.name} articles and culinary stories from The Grand Pavilion.`,
    path: `/category/${slug}/`,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = taxonomiesData.categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const allPosts = await getAllPostsDynamic();
  const posts = allPosts.filter((p) => p.categories.some((c) => c.slug === slug));

  return (
    <>
      <PageBanner
        title={`Category: ${cat.name}`}
        breadcrumbs={[{ label: 'Blog', href: '/blog/' }, { label: cat.name }]}
      />
      <BlogListView posts={posts} currentPage={1} basePath={`/category/${slug}`} />
    </>
  );
}
