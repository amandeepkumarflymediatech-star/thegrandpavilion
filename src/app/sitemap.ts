import type { MetadataRoute } from 'next';
import { taxonomiesData, webStoriesData } from '@/lib/data';
import {
  getAllPagesDynamic,
  getAllPostsDynamic,
  getCategoriesDynamic,
  getSiteConfigDynamic,
} from '@/lib/content';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, pages, posts, categories] = await Promise.all([
    getSiteConfigDynamic(),
    getAllPagesDynamic(),
    getAllPostsDynamic(),
    getCategoriesDynamic(),
  ]);

  const base = site.url.replace(/\/+$/, '');
  const entries: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();

  for (const p of pages) {
    if (p.seo?.robots?.toLowerCase().includes('noindex')) continue;
    if (p.slug === 'theme-options' || p.slug === 'thank-you') continue;
    const url = `${base}${p.path}`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: p.updatedAt || undefined,
      changeFrequency: p.slug === 'home' ? 'daily' : 'weekly',
      priority: p.slug === 'home' ? 1.0 : 0.8,
    });
  }

  for (const post of posts) {
    if (post.seo?.robots?.toLowerCase().includes('noindex')) continue;
    const url = `${base}/${post.slug}/`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      lastModified: post.modified || post.date,
      changeFrequency: 'monthly',
      priority: 0.6,
    });
  }

  for (const cat of categories) {
    const url = `${base}/category/${cat.slug}/`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      changeFrequency: 'weekly',
      priority: 0.4,
    });
  }

  for (const tag of taxonomiesData.tags) {
    const url = `${base}/tag/${tag.slug}/`;
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      changeFrequency: 'monthly',
      priority: 0.3,
    });
  }

  entries.push({
    url: `${base}/web-stories/`,
    changeFrequency: 'monthly',
    priority: 0.5,
  });

  for (const ws of webStoriesData) {
    entries.push({
      url: `${base}/web-stories/${ws.slug}/`,
      lastModified: ws.modified || ws.date,
      changeFrequency: 'monthly',
      priority: 0.5,
    });
  }

  return entries;
}
