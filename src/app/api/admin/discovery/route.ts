import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import {
  buildDefaultRobotsTxt,
  generateDynamicLlmsTxt,
  getDiscoverySettings,
} from '@/lib/discovery';
import {
  getAllPagesDynamic,
  getAllPostsDynamic,
  getCategoriesDynamic,
  getSiteConfigDynamic,
} from '@/lib/content';
import { taxonomiesData, webStoriesData } from '@/lib/data';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [settings, generatedLlmsTxt, site, pages, posts, categories] = await Promise.all([
    getDiscoverySettings(),
    generateDynamicLlmsTxt(),
    getSiteConfigDynamic(),
    getAllPagesDynamic(),
    getAllPostsDynamic(),
    getCategoriesDynamic(),
  ]);

  const indexablePages = pages.filter(
    (p) => !p.seo?.robots?.toLowerCase().includes('noindex') && p.slug !== 'theme-options' && p.slug !== 'thank-you'
  );
  const indexablePosts = posts.filter((p) => !p.seo?.robots?.toLowerCase().includes('noindex'));

  return NextResponse.json({
    settings,
    defaultRobotsTxt: buildDefaultRobotsTxt(site.url),
    generatedLlmsTxt,
    sitemapStats: {
      pages: indexablePages.length,
      posts: indexablePosts.length,
      categories: categories.length,
      tags: taxonomiesData.tags.length,
      webStories: webStoriesData.length + 1,
      total: indexablePages.length + indexablePosts.length + categories.length + taxonomiesData.tags.length + webStoriesData.length + 1,
    },
  });
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const robotsTxt = String(body?.robotsTxt || '');
    const llmsMode = body?.llmsMode === 'custom' ? 'custom' : 'auto';
    const llmsCustomTxt = String(body?.llmsCustomTxt || '');

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      store.settings.robots_txt = robotsTxt;
      store.settings.llms_mode = llmsMode;
      store.settings.llms_custom_txt = llmsCustomTxt;
      writeLocalStore(store);
      revalidatePath('/robots.txt');
      revalidatePath('/llms.txt');
      revalidatePath('/llms.text');
      revalidatePath('/sitemap.xml');
      return NextResponse.json({ ok: true });
    }

    await ensureTables();
    const pool = getPool();

    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES ('robots_txt', ?), ('llms_mode', ?), ('llms_custom_txt', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [robotsTxt, llmsMode, llmsCustomTxt]
    );

    revalidatePath('/robots.txt');
    revalidatePath('/llms.txt');
    revalidatePath('/llms.text');
    revalidatePath('/sitemap.xml');

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save discovery settings.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
