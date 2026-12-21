import type { Metadata } from 'next';
import site from '@/data/site.json';

export interface ExportedSeo {
  title?: string | null;
  metaDescription?: string | null;
  robots?: string | null;
  canonical?: string | null;
  keywords?: string | null;
  googleSiteVerification?: string | null;
  openGraph?: Record<string, string>;
  twitter?: Record<string, string>;
  article?: Record<string, string>;
  jsonLd?: Array<Record<string, unknown>>;
}

function toAbsoluteUrl(urlOrPath?: string | null): string | undefined {
  if (!urlOrPath) return undefined;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return `${site.url}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

export function buildMetadata(
  seo: ExportedSeo | null | undefined,
  fallback: { title: string; description?: string; path?: string; image?: string | null }
): Metadata {
  const title = seo?.title || fallback.title;
  const description = seo?.metaDescription || fallback.description || site.tagline;
  const canonicalPath = seo?.canonical || fallback.path || '/';
  const canonicalUrl = toAbsoluteUrl(canonicalPath);

  const ogImage =
    toAbsoluteUrl(seo?.openGraph?.['og:image']) ||
    toAbsoluteUrl(fallback.image) ||
    toAbsoluteUrl('/wp-content/uploads/2021/05/gallery-image-5-1.jpg');

  const ogTitle = seo?.openGraph?.['og:title'] || title;
  const ogDescription = seo?.openGraph?.['og:description'] || description;
  const twTitle = seo?.twitter?.['twitter:title'] || ogTitle;
  const twDescription = seo?.twitter?.['twitter:description'] || ogDescription;
  const twImage = toAbsoluteUrl(seo?.twitter?.['twitter:image']) || ogImage;

  const noIndex = seo?.robots?.toLowerCase().includes('noindex') ?? false;

  return {
    title,
    description,
    keywords: seo?.keywords || undefined,
    robots: {
      index: !noIndex,
      follow: !(seo?.robots?.toLowerCase().includes('nofollow') ?? false),
    },
    alternates: canonicalUrl ? { canonical: canonicalUrl } : undefined,
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: site.name,
      locale: 'en_AU',
      type: seo?.article && Object.keys(seo.article).length > 0 ? 'article' : 'website',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: twTitle,
      description: twDescription,
      images: twImage ? [twImage] : undefined,
    },
  };
}
