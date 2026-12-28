import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { taxonomiesData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView } from '@/components/BlogListView';

export function generateStaticParams() {
  return taxonomiesData.tags.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tag = taxonomiesData.tags.find((t) => t.slug === slug);
  if (!tag) return {};
  const seo = { robots: 'noindex, follow' };
  return buildMetadata(seo, {
    title: `#${tag.name} Articles | The Grand Pavilion`,
    description: tag.description || `Explore Indian food articles tagged with ${tag.name} at The Grand Pavilion.`,
    path: `/tag/${slug}/`,
  });
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tag = taxonomiesData.tags.find((t) => t.slug === slug);
  if (!tag) notFound();

  const allPosts = await getAllPostsDynamic();
  const posts = allPosts.filter((p) => p.tags.some((t) => t.slug === slug));

  return (
    <>
      <PageBanner
        title={`Tag: #${tag.name}`}
        breadcrumbs={[{ label: 'Blog', href: '/blog/' }, { label: `#${tag.name}` }]}
      />
      <BlogListView posts={posts} currentPage={1} basePath={`/tag/${slug}`} />
    </>
  );
}
