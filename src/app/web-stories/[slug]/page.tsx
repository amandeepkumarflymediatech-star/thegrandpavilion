import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { webStoriesData } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { WebStoryViewer } from '@/components/WebStoryViewer';

export function generateStaticParams() {
  return webStoriesData.map((ws) => ({ slug: ws.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = webStoriesData.find((ws) => ws.slug === slug);
  if (!story) return {};
  return buildMetadata(story.seo, {
    title: story.title,
    path: `/web-stories/${slug}/`,
    image: story.slides[0]?.images[0],
  });
}

export default async function WebStoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = webStoriesData.find((ws) => ws.slug === slug);
  if (!story) notFound();

  return <WebStoryViewer title={story.title} slides={story.slides} />;
}
