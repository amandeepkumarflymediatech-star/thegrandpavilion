import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { taxonomiesData } from '@/lib/data';
import { getAllPostsDynamic } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';
import { PageBanner } from '@/components/PageBanner';
import { BlogListView } from '@/components/BlogListView';

export function generateStaticParams() {
  return taxonomiesData.dateArchives.map((d) => ({
    slug: d.year,
    month: d.month,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; month: string }>;
}): Promise<Metadata> {
  const { slug: year, month } = await params;
  return buildMetadata(null, {
    title: `Archive: ${year}/${month} | The Grand Pavilion`,
    description: `Blog posts published in ${year}/${month} at The Grand Pavilion.`,
    path: `/${year}/${month}/`,
  });
}

export default async function MonthlyArchivePage({
  params,
}: {
  params: Promise<{ slug: string; month: string }>;
}) {
  const { slug: year, month } = await params;
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month)) {
    notFound();
  }
  const allPosts = await getAllPostsDynamic();
  const posts = allPosts.filter((p) => {
    const d = new Date(p.date);
    return String(d.getFullYear()) === year && String(d.getMonth() + 1).padStart(2, '0') === month;
  });
  if (posts.length === 0) notFound();

  const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-AU', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <PageBanner
        title={`Archive: ${label}`}
        breadcrumbs={[{ label: 'Blog', href: '/blog/' }, { label: label }]}
      />
      <BlogListView posts={posts} currentPage={1} basePath={`/${year}/${month}`} />
    </>
  );
}
