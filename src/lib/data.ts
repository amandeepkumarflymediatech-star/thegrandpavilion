import site from '@/data/site.json';
import home from '@/data/home.json';
import ourMenu from '@/data/our-menu.json';
import warnersBayMenu from '@/data/warners-bay-menu.json';
import catering from '@/data/catering.json';
import offers from '@/data/offers.json';
import pages from '@/data/pages.json';
import posts from '@/data/posts.json';
import taxonomies from '@/data/taxonomies.json';
import webStories from '@/data/web-stories.json';
import type { ExportedSeo } from './seo';

export interface PostItem {
  id: number;
  slug: string;
  title: string;
  date: string;
  modified: string;
  excerpt: string;
  readingTimeMinutes: number;
  featuredImage: string | null;
  featuredAlt: string;
  categories: Array<{ id: number; name: string; slug: string }>;
  tags: Array<{ id: number; name: string; slug: string }>;
  contentHtml: string;
  seo: ExportedSeo;
}

export interface PageItem {
  slug: string;
  path: string;
  seo: ExportedSeo | null;
  h1: string;
  breadcrumbs: Array<{ text: string; href: string | null }>;
  contentHtml: string;
  contentText: string;
  images: Array<{ src: string; alt: string }>;
  iframes: Array<{ src: string; title: string }>;
}

export const siteData = site;
export const homeData = home;
export const ourMenuData = ourMenu;
export const warnersBayMenuData = warnersBayMenu;
export const cateringData = catering;
export const offersData = offers;
export const pagesData = pages as unknown as Record<string, PageItem>;
export const postsData = posts as unknown as PostItem[];
export const taxonomiesData = taxonomies as unknown as {
  categories: Array<{ id: number; name: string; slug: string; description: string; count: number; seo: ExportedSeo | null }>;
  tags: Array<{ id: number; name: string; slug: string; description: string; count: number; seo: ExportedSeo | null }>;
  dateArchives: Array<{ year: string; month: string; seo: ExportedSeo | null }>;
};
export const webStoriesData = webStories as unknown as Array<{
  id: number;
  slug: string;
  title: string;
  date: string;
  modified: string;
  slides: Array<{ index: number; id: string; images: string[]; texts: string[] }>;
  seo: ExportedSeo | null;
}>;

export function getPostBySlug(slug: string): PostItem | undefined {
  return postsData.find((p) => p.slug === slug);
}

export function getPageBySlug(slug: string): PageItem | undefined {
  return pagesData[slug];
}

export function getPostsByCategory(categorySlug: string): PostItem[] {
  return postsData.filter((p) => p.categories.some((c) => c.slug === categorySlug));
}

export function getPostsByTag(tagSlug: string): PostItem[] {
  return postsData.filter((p) => p.tags.some((t) => t.slug === tagSlug));
}

export function getPostsByMonth(year: string, month: string): PostItem[] {
  return postsData.filter((p) => {
    const d = new Date(p.date);
    const y = String(d.getFullYear());
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return y === year && m === month;
  });
}

export function formatDateAU(isoDate: string): string {
  try {
    return new Date(isoDate).toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return isoDate;
  }
}
