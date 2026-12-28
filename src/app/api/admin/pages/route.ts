import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { getAllPagesDynamic, invalidateContentCache } from '@/lib/content';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const pages = await getAllPagesDynamic();
  return NextResponse.json({ pages });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const h1 = String(body?.h1 || '').trim();
    const slug = slugify(String(body?.slug || h1));
    const pagePath = `/${slug}/`;
    const contentHtml = String(body?.contentHtml || '').trim();
    const seo = body?.seo || {};

    if (!h1 || !slug) {
      return NextResponse.json({ error: 'Page title and slug are required.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      if (store.pages[slug]) {
        return NextResponse.json({ error: `Page "/${slug}/" already exists.` }, { status: 409 });
      }
      store.pages[slug] = {
        slug,
        path: pagePath,
        h1,
        contentHtml,
        seo,
        isCustom: true,
        updatedAt: new Date().toISOString(),
      };
      store.deletedPageSlugs = store.deletedPageSlugs.filter((s) => s !== slug);
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, slug, path: pagePath });
    }

    await ensureTables();
    const pool = getPool();

    await pool.execute(
      `INSERT INTO pages (slug, path, h1, content_html, seo_json, breadcrumbs_json, iframes_json)
       VALUES (?, ?, ?, ?, ?, '[]', '[]')`,
      [slug, pagePath, h1, contentHtml, JSON.stringify(seo)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, slug, path: pagePath });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create page.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const slug = String(body?.slug || '').trim();
    const h1 = String(body?.h1 || '').trim();
    const pagePath = String(body?.path || (slug === 'home' ? '/' : `/${slug}/`)).trim();
    const contentHtml = String(body?.contentHtml || '');
    const seo = body?.seo || {};

    if (!slug) {
      return NextResponse.json({ error: 'Slug is required.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      const prev = store.pages[slug];
      store.pages[slug] = {
        slug,
        path: pagePath,
        h1: h1 || slug,
        contentHtml,
        seo,
        isCustom: prev?.isCustom,
        updatedAt: new Date().toISOString(),
      };
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, slug });
    }

    await ensureTables();
    const pool = getPool();

    await pool.execute(
      `INSERT INTO pages (slug, path, h1, content_html, seo_json, breadcrumbs_json, iframes_json)
       VALUES (?, ?, ?, ?, ?, '[]', '[]')
       ON DUPLICATE KEY UPDATE
         h1 = VALUES(h1),
         content_html = VALUES(content_html),
         seo_json = VALUES(seo_json)`,
      [slug, pagePath, h1 || slug, contentHtml, JSON.stringify(seo)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update page.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug') || '';
    if (!slug) {
      return NextResponse.json({ error: 'Missing slug parameter.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      delete store.pages[slug];
      if (!store.deletedPageSlugs.includes(slug)) store.deletedPageSlugs.push(slug);
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, deletedSlug: slug });
    }

    await ensureTables();
    const pool = getPool();
    await pool.execute(`DELETE FROM pages WHERE slug = ?`, [slug]);

    const [delRows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'deleted_page_slugs' LIMIT 1`
    );
    let delList: string[] = [];
    if (delRows.length > 0 && delRows[0].setting_value) {
      try {
        delList = JSON.parse(String(delRows[0].setting_value));
      } catch {}
    }
    if (!delList.includes(slug)) delList.push(slug);
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value) VALUES ('deleted_page_slugs', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(delList)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, deletedSlug: slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete page.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
