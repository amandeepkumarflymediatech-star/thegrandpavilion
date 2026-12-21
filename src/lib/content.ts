import type { RowDataPacket } from 'mysql2/promise';
import { ensureTables, getPool, isMysqlConfigured } from './db';
import { readLocalStore } from './local-store';
import {
  siteData,
  postsData,
  pagesData,
  homeData,
  ourMenuData,
  warnersBayMenuData,
  cateringData,
  offersData,
  taxonomiesData,
  type PostItem,
  type PageItem,
} from './data';
import type { ExportedSeo } from './seo';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqSectionConfig {
  slug: string;
  label: string;
  path: string;
  enabled: boolean;
  eyebrow: string;
  heading: string;
  items: FaqItem[];
}

export interface GlobalScripts {
  headerScripts: string;
  footerScripts: string;
}

export interface SeoPageSummary {
  slug: string;
  path: string;
  label: string;
  seo: ExportedSeo;
  isCustom?: boolean;
}

export interface DynamicPageRecord {
  slug: string;
  path: string;
  h1: string;
  contentHtml: string;
  seo: ExportedSeo;
  isCustom?: boolean;
  updatedAt?: string | null;
}

function parseJsonSafe<T>(val: unknown, fallback: T): T {
  if (!val) return fallback;
  if (typeof val === 'object') return val as T;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export async function getSettingRaw(key: string): Promise<string | null> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return key in store.settings ? store.settings[key] : null;
  }
  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1`,
      [key]
    );
    if (rows.length > 0) return String(rows[0].setting_value ?? '');
  } catch {}
  return null;
}

async function getSettingValue<T>(key: string, fallback: T): Promise<T> {
  const raw = await getSettingRaw(key);
  if (raw === null) return fallback;
  return parseJsonSafe<T>(raw, fallback);
}

export async function getAllFaqSectionsDynamic(): Promise<Record<string, FaqSectionConfig>> {
  const [home, allPages, savedMap] = await Promise.all([
    getHomeDynamic(),
    getAllPagesDynamic(),
    getSettingValue<Record<string, Partial<FaqSectionConfig>>>('page_faqs', {}),
  ]);

  const result: Record<string, FaqSectionConfig> = {};

  for (const p of allPages) {
    if (p.slug === 'theme-options' || p.slug === 'thank-you') continue;
    const saved = savedMap[p.slug];
    const isHome = p.slug === 'home';
    result[p.slug] = {
      slug: p.slug,
      label: isHome ? 'Home Page' : p.h1 || p.slug,
      path: p.path,
      enabled: saved?.enabled ?? true,
      eyebrow: saved?.eyebrow ?? 'Need Answers?',
      heading: saved?.heading ?? 'Frequently Asked Questions',
      items: isHome ? (saved?.items ?? home.faqs ?? []) : (saved?.items ?? []),
    };
  }

  return result;
}

export async function getFaqSectionDynamic(slug: string): Promise<FaqSectionConfig | null> {
  const all = await getAllFaqSectionsDynamic();
  return all[slug] || null;
}

export function buildFaqPageSchema(faqSection?: FaqSectionConfig | null): Record<string, unknown> | null {
  if (!faqSection?.enabled || !faqSection.items || faqSection.items.length === 0) {
    return null;
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqSection.items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export async function getHeadJsonLdForPathname(
  pathname: string
): Promise<Array<Record<string, unknown>>> {
  const clean = pathname.split('?')[0].replace(/^\/+|\/+$/g, '');
  const segments = clean ? clean.split('/').filter(Boolean) : [];
  if (segments[0] === 'admin' || segments.length > 1) {
    return [];
  }

  const slug = segments[0] || 'home';
  const [faqSection, dynamicPage] = await Promise.all([
    getFaqSectionDynamic(slug),
    getDynamicPageBySlug(slug),
  ]);

  let pageOrPostSchemas: Array<Record<string, unknown>> = [];
  if (dynamicPage?.seo?.jsonLd && Array.isArray(dynamicPage.seo.jsonLd)) {
    pageOrPostSchemas = dynamicPage.seo.jsonLd;
  } else if (slug !== 'home') {
    const post = await getPostBySlugDynamic(slug);
    if (post?.seo?.jsonLd && Array.isArray(post.seo.jsonLd)) {
      pageOrPostSchemas = post.seo.jsonLd;
    }
  }

  const nonFaqSchemas = pageOrPostSchemas.filter(
    (item) => item && item['@type'] !== 'FAQPage'
  );
  const faqSchema = buildFaqPageSchema(faqSection);
  return faqSchema ? [...nonFaqSchemas, faqSchema] : nonFaqSchemas;
}

export async function getGlobalScripts(): Promise<GlobalScripts> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return {
      headerScripts: store.settings.global_header_scripts || '',
      footerScripts: store.settings.global_footer_scripts || '',
    };
  }
  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('global_header_scripts', 'global_footer_scripts')`
    );
    let headerScripts = '';
    let footerScripts = '';
    for (const r of rows) {
      if (r.setting_key === 'global_header_scripts') headerScripts = String(r.setting_value || '');
      if (r.setting_key === 'global_footer_scripts') footerScripts = String(r.setting_value || '');
    }
    return { headerScripts, footerScripts };
  } catch {
    return { headerScripts: '', footerScripts: '' };
  }
}

export async function getSiteConfigDynamic() {
  const override = await getSettingValue<Partial<typeof siteData> | null>('site_config', null);
  if (!override) return siteData;
  return {
    ...siteData,
    ...override,
    branch: { ...siteData.branch, ...(override.branch || {}) },
    socials: override.socials || siteData.socials,
    navigation: override.navigation || siteData.navigation,
  };
}

export async function getHomeDynamic() {
  const override = await getSettingValue<Partial<typeof homeData> | null>('home_config', null);
  if (!override) return homeData;
  return {
    ...homeData,
    ...override,
    about: { ...homeData.about, ...(override.about || {}) },
    specials: { ...homeData.specials, ...(override.specials || {}) },
    gallery: { ...homeData.gallery, ...(override.gallery || {}) },
    testimonials: { ...homeData.testimonials, ...(override.testimonials || {}) },
  };
}

export async function getCateringDynamic() {
  const override = await getSettingValue<Partial<typeof cateringData> | null>('catering_config', null);
  if (!override) return cateringData;
  return { ...cateringData, ...override };
}

export async function getOffersDynamic() {
  const override = await getSettingValue<Partial<typeof offersData> | null>('offers_config', null);
  if (!override) return offersData;
  return { ...offersData, ...override };
}

export async function getOurMenuDynamic() {
  if (!isMysqlConfigured()) return ourMenuData;
  try {
    await ensureTables();
    const pool = getPool();
    const [catRows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM menu_categories ORDER BY sort_order ASC, id ASC`
    );
    if (catRows.length === 0) return ourMenuData;

    const [itemRows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC`
    );

    const itemsByCat = new Map<number, RowDataPacket[]>();
    for (const item of itemRows) {
      const cid = Number(item.category_id);
      if (!itemsByCat.has(cid)) itemsByCat.set(cid, []);
      itemsByCat.get(cid)!.push(item);
    }

    const categories = catRows.map((c) => {
      const isBanquet = Boolean(c.is_banquet);
      const rawItems = itemsByCat.get(Number(c.id)) || [];
      if (isBanquet) {
        return {
          dbId: Number(c.id),
          id: String(c.slug),
          eyebrow: String(c.eyebrow || ''),
          title: String(c.title),
          meta: String(c.meta || ''),
          isBanquet: true,
          banquetRows: rawItems.map((r) => {
            const parts = String(r.name || '').split(':');
            const course = parts.length > 1 ? parts[0].trim() : 'Course';
            const dish = parts.length > 1 ? parts.slice(1).join(':').trim() : String(r.name || '');
            return {
              dbId: Number(r.id),
              course,
              dish,
              note: r.description ? String(r.description) : null,
            };
          }),
          items: [],
        };
      }

      return {
        dbId: Number(c.id),
        id: String(c.slug),
        eyebrow: String(c.eyebrow || ''),
        title: String(c.title),
        meta: String(c.meta || ''),
        isBanquet: false,
        banquetRows: [],
        items: rawItems.map((r) => ({
          dbId: Number(r.id),
          name: String(r.name),
          price: r.price ? String(r.price) : null,
          tags: parseJsonSafe<string[]>(r.tags_json, []),
          description: String(r.description || ''),
          isGf: Boolean(r.is_gf),
          spice: r.spice ? String(r.spice) : null,
        })),
      };
    });

    return {
      ...ourMenuData,
      categories,
    };
  } catch {
    return ourMenuData;
  }
}

export async function getDynamicPageSeo(
  slug: string,
  fallbackSeo?: ExportedSeo | null
): Promise<ExportedSeo | null> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const local = store.pages[slug];
    if (local?.seo) return { ...(fallbackSeo || {}), ...local.seo };
    return fallbackSeo || null;
  }
  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT seo_json FROM pages WHERE slug = ? LIMIT 1`,
      [slug]
    );
    if (rows.length > 0 && rows[0].seo_json) {
      const dbSeo = parseJsonSafe<ExportedSeo | null>(rows[0].seo_json, null);
      if (dbSeo) {
        return { ...(fallbackSeo || {}), ...dbSeo };
      }
    }
  } catch {}
  return fallbackSeo || null;
}

export async function getDynamicPageBySlug(slug: string): Promise<PageItem | undefined> {
  const staticPage = pagesData[slug];

  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    if (store.deletedPageSlugs.includes(slug)) return undefined;
    const local = store.pages[slug];
    if (local) {
      if (staticPage) {
        return {
          ...staticPage,
          h1: local.h1 || staticPage.h1,
          contentHtml: local.contentHtml || staticPage.contentHtml,
          seo: local.seo ? { ...(staticPage.seo || {}), ...local.seo } : staticPage.seo,
        };
      }
      return {
        slug: local.slug,
        path: local.path || `/${local.slug}/`,
        seo: local.seo,
        h1: local.h1 || local.slug,
        breadcrumbs: [],
        contentHtml: local.contentHtml || '',
        contentText: (local.contentHtml || '').replace(/<[^>]+>/g, ' ').trim(),
        images: [],
        iframes: [],
      };
    }
    return staticPage;
  }

  try {
    const deletedSlugs = await getSettingValue<string[]>('deleted_page_slugs', []);
    if (deletedSlugs.includes(slug)) return undefined;

    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM pages WHERE slug = ? LIMIT 1`,
      [slug]
    );
    if (rows.length > 0) {
      const r = rows[0];
      const dbSeo = parseJsonSafe<ExportedSeo | null>(r.seo_json, null);
      const dbHtml = String(r.content_html || '').trim();
      const dbH1 = String(r.h1 || '').trim();
      if (staticPage) {
        return {
          ...staticPage,
          h1: dbH1 || staticPage.h1,
          contentHtml: dbHtml || staticPage.contentHtml,
          seo: dbSeo ? { ...(staticPage.seo || {}), ...dbSeo } : staticPage.seo,
        };
      }
      if (dbHtml || dbH1) {
        return {
          slug: String(r.slug),
          path: String(r.path || `/${r.slug}/`),
          seo: dbSeo,
          h1: dbH1 || String(r.slug),
          breadcrumbs: parseJsonSafe(r.breadcrumbs_json, []),
          contentHtml: dbHtml,
          contentText: dbHtml.replace(/<[^>]+>/g, ' ').trim(),
          images: [],
          iframes: parseJsonSafe(r.iframes_json, []),
        };
      }
    }
  } catch {}
  return staticPage;
}

export async function getAllPagesDynamic(): Promise<DynamicPageRecord[]> {
  const defaults = getAllSeoPageDefaults();
  const baseMap = new Map<string, DynamicPageRecord>();

  for (const d of defaults) {
    const p = pagesData[d.slug];
    baseMap.set(d.slug, {
      slug: d.slug,
      path: d.path,
      h1: p?.h1 || d.label,
      contentHtml: p?.contentHtml || '',
      seo: d.seo,
      isCustom: false,
      updatedAt: null,
    });
  }

  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    for (const del of store.deletedPageSlugs) baseMap.delete(del);
    for (const [slug, local] of Object.entries(store.pages)) {
      const existing = baseMap.get(slug);
      if (existing) {
        baseMap.set(slug, {
          ...existing,
          h1: local.h1 || existing.h1,
          contentHtml: local.contentHtml || existing.contentHtml,
          seo: { ...existing.seo, ...(local.seo || {}) },
          updatedAt: local.updatedAt || null,
        });
      } else {
        baseMap.set(slug, {
          slug,
          path: local.path || `/${slug}/`,
          h1: local.h1 || slug,
          contentHtml: local.contentHtml || '',
          seo: local.seo || {},
          isCustom: true,
          updatedAt: local.updatedAt || null,
        });
      }
    }
    return [...baseMap.values()];
  }

  try {
    const deletedSlugs = await getSettingValue<string[]>('deleted_page_slugs', []);
    for (const del of deletedSlugs) baseMap.delete(del);

    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(`SELECT * FROM pages ORDER BY id ASC`);
    for (const r of rows) {
      const slug = String(r.slug);
      if (deletedSlugs.includes(slug)) continue;
      const existing = baseMap.get(slug);
      const dbSeo = parseJsonSafe<ExportedSeo>(r.seo_json, {});
      if (existing) {
        baseMap.set(slug, {
          ...existing,
          h1: String(r.h1 || existing.h1),
          contentHtml: String(r.content_html || '').trim() || existing.contentHtml,
          seo: { ...existing.seo, ...dbSeo },
          updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
        });
      } else {
        baseMap.set(slug, {
          slug,
          path: String(r.path || `/${slug}/`),
          h1: String(r.h1 || slug),
          contentHtml: String(r.content_html || ''),
          seo: dbSeo,
          isCustom: true,
          updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null,
        });
      }
    }
  } catch {}

  return [...baseMap.values()];
}

export function getAllSeoPageDefaults(): SeoPageSummary[] {
  const list: SeoPageSummary[] = [
    { slug: 'home', path: '/', label: 'Home Page', seo: (homeData.seo || {}) as ExportedSeo },
    { slug: 'our-menu', path: '/our-menu/', label: 'Our Menu', seo: (ourMenuData.seo || {}) as ExportedSeo },
    { slug: 'warners-bay-menu', path: '/warners-bay-menu/', label: 'Warners Bay Menu', seo: (warnersBayMenuData.seo || {}) as ExportedSeo },
    { slug: 'catering', path: '/catering/', label: 'Catering', seo: (cateringData.seo || {}) as ExportedSeo },
    { slug: 'offers', path: '/offers/', label: 'Offers', seo: (offersData.seo || {}) as ExportedSeo },
  ];

  for (const [slug, page] of Object.entries(pagesData)) {
    if (!list.some((l) => l.slug === slug)) {
      list.push({
        slug,
        path: page.path,
        label: page.h1 || slug,
        seo: (page.seo || {}) as ExportedSeo,
      });
    }
  }
  return list;
}

export async function getAllSeoPagesWithOverrides(): Promise<SeoPageSummary[]> {
  const all = await getAllPagesDynamic();
  return all.map((p) => ({
    slug: p.slug,
    path: p.path,
    label: p.h1 || p.slug,
    seo: p.seo,
    isCustom: p.isCustom,
  }));
}

function mapDbRowToPost(
  r: RowDataPacket,
  catsByPost: Map<number, Array<{ id: number; name: string; slug: string }>>,
  tagsByPost: Map<number, Array<{ id: number; name: string; slug: string }>>
): PostItem {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    title: String(r.title),
    date: new Date(r.published_at).toISOString(),
    modified: new Date(r.modified_at).toISOString(),
    excerpt: String(r.excerpt || ''),
    readingTimeMinutes: Number(r.reading_time_minutes || 1),
    featuredImage: r.featured_image ? String(r.featured_image) : null,
    featuredAlt: String(r.featured_alt || r.title || ''),
    categories: catsByPost.get(Number(r.id)) || [],
    tags: tagsByPost.get(Number(r.id)) || [],
    contentHtml: String(r.content_html || ''),
    seo: parseJsonSafe<ExportedSeo>(r.seo_json, {}),
  };
}

export async function getAllPostsDynamic(): Promise<PostItem[]> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const deleted = new Set(store.deletedPostIds);
    const localById = new Map(store.posts.map((p) => [p.id, p]));
    const localBySlug = new Map(store.posts.map((p) => [p.slug, p]));
    const merged = [
      ...store.posts.filter((p) => !deleted.has(p.id)),
      ...postsData.filter((p) => !deleted.has(p.id) && !localById.has(p.id) && !localBySlug.has(p.slug)),
    ];
    merged.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return merged;
  }

  try {
    const deletedIds = new Set(await getSettingValue<number[]>('deleted_post_ids', []));
    await ensureTables();
    const pool = getPool();
    const [postRows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM posts ORDER BY published_at DESC`
    );

    if (postRows.length === 0) {
      return postsData.filter((p) => !deletedIds.has(p.id));
    }

    const [catRows] = await pool.query<RowDataPacket[]>(
      `SELECT pc.post_id, c.id, c.name, c.slug
       FROM post_categories pc
       JOIN categories c ON c.id = pc.category_id`
    );
    const [tagRows] = await pool.query<RowDataPacket[]>(
      `SELECT pt.post_id, t.id, t.name, t.slug
       FROM post_tags pt
       JOIN tags t ON t.id = pt.tag_id`
    );

    const catsByPost = new Map<number, Array<{ id: number; name: string; slug: string }>>();
    for (const r of catRows) {
      const pid = Number(r.post_id);
      if (!catsByPost.has(pid)) catsByPost.set(pid, []);
      catsByPost.get(pid)!.push({ id: Number(r.id), name: String(r.name), slug: String(r.slug) });
    }

    const tagsByPost = new Map<number, Array<{ id: number; name: string; slug: string }>>();
    for (const r of tagRows) {
      const pid = Number(r.post_id);
      if (!tagsByPost.has(pid)) tagsByPost.set(pid, []);
      tagsByPost.get(pid)!.push({ id: Number(r.id), name: String(r.name), slug: String(r.slug) });
    }

    const dbPosts = postRows
      .map((r) => mapDbRowToPost(r, catsByPost, tagsByPost))
      .filter((p) => !deletedIds.has(p.id));

    if (dbPosts.length < 50) {
      const dbById = new Set(dbPosts.map((p) => p.id));
      const dbBySlug = new Set(dbPosts.map((p) => p.slug));
      const merged = [
        ...dbPosts,
        ...postsData.filter((p) => !deletedIds.has(p.id) && !dbById.has(p.id) && !dbBySlug.has(p.slug)),
      ];
      merged.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      return merged;
    }

    return dbPosts;
  } catch {
    return postsData;
  }
}

export async function getPostBySlugDynamic(slug: string): Promise<PostItem | undefined> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const deleted = new Set(store.deletedPostIds);
    const local = store.posts.find((p) => p.slug === slug && !deleted.has(p.id));
    if (local) return local;
    return postsData.find((p) => p.slug === slug && !deleted.has(p.id));
  }

  try {
    const deletedIds = new Set(await getSettingValue<number[]>('deleted_post_ids', []));
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM posts WHERE slug = ? LIMIT 1`,
      [slug]
    );
    if (rows.length > 0) {
      const pid = Number(rows[0].id);
      if (deletedIds.has(pid)) return undefined;
      const [catRows] = await pool.query<RowDataPacket[]>(
        `SELECT c.id, c.name, c.slug FROM post_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = ?`,
        [pid]
      );
      const [tagRows] = await pool.query<RowDataPacket[]>(
        `SELECT t.id, t.name, t.slug FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = ?`,
        [pid]
      );
      const catsMap = new Map([[pid, catRows.map((c) => ({ id: Number(c.id), name: String(c.name), slug: String(c.slug) }))]]);
      const tagsMap = new Map([[pid, tagRows.map((t) => ({ id: Number(t.id), name: String(t.name), slug: String(t.slug) }))]]);
      return mapDbRowToPost(rows[0], catsMap, tagsMap);
    }
    return postsData.find((p) => p.slug === slug && !deletedIds.has(p.id));
  } catch {}
  return postsData.find((p) => p.slug === slug);
}

export async function getCategoriesDynamic() {
  if (!isMysqlConfigured()) return taxonomiesData.categories;
  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(`SELECT * FROM categories ORDER BY name ASC`);
    if (rows.length > 0) {
      return rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name),
        slug: String(r.slug),
        description: String(r.description || ''),
        count: Number(r.post_count || 0),
        seo: null,
      }));
    }
  } catch {}
  return taxonomiesData.categories;
}
