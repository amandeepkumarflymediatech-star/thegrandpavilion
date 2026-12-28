import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { getAllPagesDynamic, getAllPostsDynamic, getAllSeoPagesWithOverrides, invalidateContentCache } from '@/lib/content';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import { postsData } from '@/lib/data';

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
  const [pages, posts] = await Promise.all([
    getAllSeoPagesWithOverrides(),
    getAllPostsDynamic(),
  ]);
  return NextResponse.json({
    pages,
    posts: posts.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      path: `/${p.slug}/`,
      seo: p.seo || {},
    })),
  });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const label = String(body?.label || '').trim();
    const slug = slugify(String(body?.slug || label));
    const pagePath = `/${slug}/`;
    const seo = body?.seo || {};

    if (!label || !slug) {
      return NextResponse.json({ error: 'Page name and slug are required.' }, { status: 400 });
    }

    const existingPages = await getAllPagesDynamic();
    if (existingPages.some((p) => p.slug === slug)) {
      return NextResponse.json({ error: `SEO entry for "/${slug}/" already exists.` }, { status: 409 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      if (store.pages[slug]) {
        return NextResponse.json({ error: `SEO entry for "/${slug}/" already exists.` }, { status: 409 });
      }
      store.pages[slug] = {
        slug,
        path: pagePath,
        h1: label,
        contentHtml: `<h1>${label}</h1><p>Dynamic page created in SEO Manager.</p>`,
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
      [slug, pagePath, label, `<h1>${label}</h1><p>Dynamic page created in SEO Manager.</p>`, JSON.stringify(seo)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, slug, path: pagePath });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create SEO page.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const kind = body?.kind === 'post' ? 'post' : 'page';
    const seo = body?.seo || {};

    if (kind === 'post') {
      const postId = Number(body?.id);
      if (!postId) return NextResponse.json({ error: 'Post ID is required.' }, { status: 400 });

      if (!isMysqlConfigured()) {
        const store = readLocalStore();
        const existing = store.posts.find((p) => p.id === postId) || postsData.find((p) => p.id === postId);
        if (!existing) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
        const updated = { ...existing, seo, modified: new Date().toISOString() };
        const idx = store.posts.findIndex((p) => p.id === postId);
        if (idx >= 0) store.posts[idx] = updated;
        else store.posts.unshift(updated);
        writeLocalStore(store);
        invalidateContentCache();
    revalidatePath('/', 'layout');
        return NextResponse.json({ ok: true, id: postId });
      }

      await ensureTables();
      const pool = getPool();
      const [rows] = await pool.query<RowDataPacket[]>(`SELECT id FROM posts WHERE id = ? LIMIT 1`, [postId]);
      if (rows.length > 0) {
        await pool.execute(`UPDATE posts SET seo_json = ? WHERE id = ?`, [JSON.stringify(seo), postId]);
      } else {
        const staticOrig = postsData.find((p) => p.id === postId);
        if (!staticOrig) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
        const pubSql = new Date(staticOrig.date).toISOString().slice(0, 19).replace('T', ' ');
        const modSql = new Date().toISOString().slice(0, 19).replace('T', ' ');
        await pool.execute(
          `INSERT INTO posts (id, slug, title, excerpt, content_html, featured_image, featured_alt, reading_time_minutes, published_at, modified_at, seo_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            staticOrig.id,
            staticOrig.slug,
            staticOrig.title,
            staticOrig.excerpt || '',
            staticOrig.contentHtml || '',
            staticOrig.featuredImage || null,
            staticOrig.featuredAlt || '',
            staticOrig.readingTimeMinutes || 1,
            pubSql,
            modSql,
            JSON.stringify(seo),
          ]
        );
      }

      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, id: postId });
    }

    // Page SEO update
    const slug = String(body?.slug || '').trim();
    const pagePath = String(body?.path || (slug === 'home' ? '/' : `/${slug}/`)).trim();
    const label = String(body?.label || slug).trim();

    if (!slug) {
      return NextResponse.json({ error: 'Page slug is required.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      const prev = store.pages[slug];
      store.pages[slug] = {
        slug,
        path: pagePath,
        h1: prev?.h1 || label,
        contentHtml: prev?.contentHtml || '',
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
       VALUES (?, ?, ?, '', ?, '[]', '[]')
       ON DUPLICATE KEY UPDATE
         seo_json = VALUES(seo_json)`,
      [slug, pagePath, label, JSON.stringify(seo)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update SEO.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const kind = url.searchParams.get('kind') || 'page';
    const resetOnly = url.searchParams.get('reset') === '1';

    if (kind === 'post') {
      const postId = Number(url.searchParams.get('id'));
      if (!postId) return NextResponse.json({ error: 'Missing post id.' }, { status: 400 });
      const orig = postsData.find((p) => p.id === postId);
      if (!isMysqlConfigured()) {
        const store = readLocalStore();
        const idx = store.posts.findIndex((p) => p.id === postId);
        if (idx >= 0) {
          if (orig) store.posts[idx] = { ...store.posts[idx], seo: orig.seo };
          else store.posts[idx] = { ...store.posts[idx], seo: {} };
          writeLocalStore(store);
        }
        invalidateContentCache();
    revalidatePath('/', 'layout');
        return NextResponse.json({ ok: true, resetPostId: postId });
      }
      await ensureTables();
      const pool = getPool();
      await pool.execute(`UPDATE posts SET seo_json = ? WHERE id = ?`, [
        JSON.stringify(orig?.seo || {}),
        postId,
      ]);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, resetPostId: postId });
    }

    const slug = url.searchParams.get('slug') || '';
    if (!slug) {
      return NextResponse.json({ error: 'Missing slug parameter.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      delete store.pages[slug];
      if (!resetOnly && !store.deletedPageSlugs.includes(slug)) {
        store.deletedPageSlugs.push(slug);
      }
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, deletedSlug: slug, resetOnly });
    }

    await ensureTables();
    const pool = getPool();
    await pool.execute(`DELETE FROM pages WHERE slug = ?`, [slug]);

    if (!resetOnly) {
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
    }

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, deletedSlug: slug, resetOnly });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete SEO entry.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
