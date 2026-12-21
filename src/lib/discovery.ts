import type { RowDataPacket } from 'mysql2/promise';
import { ensureTables, getPool, isMysqlConfigured } from './db';
import {
  getAllPagesDynamic,
  getAllPostsDynamic,
  getCateringDynamic,
  getOurMenuDynamic,
  getSettingRaw,
  getSiteConfigDynamic,
} from './content';

export interface DiscoverySettings {
  robotsTxt: string;
  llmsMode: 'auto' | 'custom';
  llmsCustomTxt: string;
}

export function buildDefaultRobotsTxt(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin/',
    'Disallow: /_wp_export/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
  ].join('\n');
}

export async function generateDynamicLlmsTxt(): Promise<string> {
  const [site, pages, posts, menu, catering] = await Promise.all([
    getSiteConfigDynamic(),
    getAllPagesDynamic(),
    getAllPostsDynamic(),
    getOurMenuDynamic(),
    getCateringDynamic(),
  ]);

  const base = site.url.replace(/\/+$/, '');
  const indexablePages = pages.filter(
    (p) => !p.seo?.robots?.toLowerCase().includes('noindex') && p.slug !== 'theme-options'
  );
  const indexablePosts = posts
    .filter((p) => !p.seo?.robots?.toLowerCase().includes('noindex'))
    .slice(0, 50);

  const lines: string[] = [
    `# ${site.name}`,
    '',
    `> ${site.tagline}. Authentic Indian dining, takeaway, delivery, and catering in Warners Bay, NSW, Australia.`,
    '',
    '## Business Information',
    `- **Address:** ${site.branch.address}`,
    `- **Phone:** ${site.branch.phones.join(' / ')}`,
    `- **Email:** ${site.branch.email}`,
    `- **Hours:** ${site.branch.hours}`,
    `- **Order Online:** ${site.orderOnlineUrl}`,
    `- **Website:** ${base}/`,
    `- **Sitemap:** ${base}/sitemap.xml`,
    '',
    '## Core Pages',
    ...indexablePages.map((p) => {
      const desc = p.seo?.metaDescription ? `: ${p.seo.metaDescription}` : '';
      return `- [${p.h1 || p.slug}](${base}${p.path})${desc}`;
    }),
    '',
    '## Menu Categories',
    ...menu.categories.map((cat) => {
      const count = cat.isBanquet ? cat.banquetRows.length : cat.items.length;
      const sample = cat.isBanquet
        ? cat.banquetRows.slice(0, 3).map((r) => r.dish).join(', ')
        : cat.items.slice(0, 5).map((i) => i.name).join(', ');
      return `- **${cat.title}** (${count} items): ${sample}`;
    }),
    '',
    '## Catering Packages',
    ...catering.packages.map(
      (pkg) =>
        `- **${pkg.name}** (${pkg.price} ${pkg.per}): ${pkg.rows.map((r) => `${r.label}${r.detail ? ` (${r.detail})` : ''}`).join(', ')}`
    ),
    '',
    `## Recent Blog Articles (Showing ${indexablePosts.length} of ${posts.length})`,
    ...indexablePosts.map((p) => `- [${p.title}](${base}/${p.slug}/)`),
    '',
  ];

  return lines.join('\n');
}

export async function getDiscoverySettings(): Promise<DiscoverySettings> {
  const site = await getSiteConfigDynamic();
  const defaultRobots = buildDefaultRobotsTxt(site.url);

  if (!isMysqlConfigured()) {
    const [rTxt, lMode, lCustom] = await Promise.all([
      getSettingRaw('robots_txt'),
      getSettingRaw('llms_mode'),
      getSettingRaw('llms_custom_txt'),
    ]);
    return {
      robotsTxt: rTxt?.trim() ? rTxt : defaultRobots,
      llmsMode: lMode === 'custom' ? 'custom' : 'auto',
      llmsCustomTxt: lCustom || '',
    };
  }

  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_key, setting_value FROM site_settings
       WHERE setting_key IN ('robots_txt', 'llms_mode', 'llms_custom_txt')`
    );

    let robotsTxt = defaultRobots;
    let llmsMode: 'auto' | 'custom' = 'auto';
    let llmsCustomTxt = '';

    for (const r of rows) {
      if (r.setting_key === 'robots_txt' && String(r.setting_value || '').trim()) {
        robotsTxt = String(r.setting_value);
      } else if (r.setting_key === 'llms_mode') {
        llmsMode = r.setting_value === 'custom' ? 'custom' : 'auto';
      } else if (r.setting_key === 'llms_custom_txt') {
        llmsCustomTxt = String(r.setting_value || '');
      }
    }

    return { robotsTxt, llmsMode, llmsCustomTxt };
  } catch {
    return {
      robotsTxt: defaultRobots,
      llmsMode: 'auto',
      llmsCustomTxt: '',
    };
  }
}

export async function getLiveLlmsTxt(): Promise<string> {
  const settings = await getDiscoverySettings();
  if (settings.llmsMode === 'custom' && settings.llmsCustomTxt.trim()) {
    return settings.llmsCustomTxt;
  }
  return generateDynamicLlmsTxt();
}
