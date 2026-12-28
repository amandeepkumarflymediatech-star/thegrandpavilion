import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import { invalidateContentCache } from '@/lib/content';
import { postsData, taxonomiesData, type PostItem } from '@/lib/data';

function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function toMysqlDateTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 19).replace('T', ' ');
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const postId = Number(id);
    if (!Number.isFinite(postId)) {
      return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
    }

    const body = await req.json();
    const title = String(body?.title || '').trim();
    const slug = slugify(String(body?.slug || title));
    const excerpt = String(body?.excerpt || '').trim();
    const contentHtml = String(body?.contentHtml || '').trim();
    const featuredImage = body?.featuredImage ? String(body.featuredImage).trim() : null;
    const featuredAlt = String(body?.featuredAlt || title).trim();
    const categoryIds: number[] = Array.isArray(body?.categoryIds) ? body.categoryIds.map(Number).filter(Boolean) : [];
    const tagNames: string[] = Array.isArray(body?.tagNames) ? body.tagNames.map((t: unknown) => String(t).trim()).filter(Boolean) : [];
    const seo = body?.seo || {};

    if (!title || !slug || !contentHtml) {
      return NextResponse.json({ error: 'Title, slug, and content are required.' }, { status: 400 });
    }

    const plainText = contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const readingTimeMinutes = Math.max(1, Math.ceil((plainText ? plainText.split(/\s+/).length : 0) / 200));
    const staticOrig = postsData.find((p) => p.id === postId);

    const seoPayload = {
      title: seo.title || `${title} - The Grand Pavilion`,
      metaDescription: seo.metaDescription || excerpt.slice(0, 160),
      robots: seo.robots || 'index, follow',
      canonical: seo.canonical || `/${slug}/`,
      keywords: seo.keywords || null,
      openGraph: {
        'og:title': seo.openGraph?.['og:title'] || seo.title || title,
        'og:description': seo.openGraph?.['og:description'] || seo.metaDescription || excerpt.slice(0, 160),
        ...(featuredImage || seo.openGraph?.['og:image']
          ? { 'og:image': seo.openGraph?.['og:image'] || featuredImage }
          : {}),
      },
      twitter: {
        'twitter:title': seo.twitter?.['twitter:title'] || seo.title || title,
        'twitter:description': seo.twitter?.['twitter:description'] || seo.metaDescription || excerpt.slice(0, 160),
      },
      jsonLd: Array.isArray(seo.jsonLd) ? seo.jsonLd : [],
    };

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      const updatedPost: PostItem = {
        id: postId,
        slug,
        title,
        date: body?.date ? new Date(body.date).toISOString() : staticOrig?.date || new Date().toISOString(),
        modified: new Date().toISOString(),
        excerpt: excerpt || plainText.slice(0, 200),
        readingTimeMinutes,
        featuredImage,
        featuredAlt,
        categories: categoryIds
          .map((cid) => taxonomiesData.categories.find((c) => c.id === cid))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
        tags: tagNames.map((tName, idx) => ({
          id: 20000 + idx,
          name: tName,
          slug: slugify(tName),
        })),
        contentHtml,
        seo: seoPayload,
      };
      const idx = store.posts.findIndex((p) => p.id === postId);
      if (idx >= 0) store.posts[idx] = updatedPost;
      else store.posts.unshift(updatedPost);
      store.deletedPostIds = store.deletedPostIds.filter((d) => d !== postId);
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, id: postId, slug });
    }

    await ensureTables();
    const pool = getPool();

    const publishedSql = toMysqlDateTime(body?.date || staticOrig?.date);
    const modifiedSql = toMysqlDateTime();

    await pool.execute(
      `INSERT INTO posts (id, slug, title, excerpt, content_html, featured_image, featured_alt, reading_time_minutes, published_at, modified_at, seo_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         slug = VALUES(slug),
         title = VALUES(title),
         excerpt = VALUES(excerpt),
         content_html = VALUES(content_html),
         featured_image = VALUES(featured_image),
         featured_alt = VALUES(featured_alt),
         reading_time_minutes = VALUES(reading_time_minutes),
         published_at = VALUES(published_at),
         modified_at = VALUES(modified_at),
         seo_json = VALUES(seo_json)`,
      [
        postId,
        slug,
        title,
        excerpt || plainText.slice(0, 200),
        contentHtml,
        featuredImage,
        featuredAlt,
        readingTimeMinutes,
        publishedSql,
        modifiedSql,
        JSON.stringify(seoPayload),
      ]
    );

    await pool.execute(`DELETE FROM post_categories WHERE post_id = ?`, [postId]);
    for (const cid of categoryIds) {
      const catMeta = taxonomiesData.categories.find((c) => c.id === cid);
      if (catMeta) {
        await pool.execute(
          `INSERT IGNORE INTO categories (id, name, slug, description, post_count) VALUES (?, ?, ?, ?, ?)`,
          [catMeta.id, catMeta.name, catMeta.slug, catMeta.description || '', catMeta.count || 0]
        );
      }
      await pool.execute(`INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)`, [postId, cid]);
    }

    await pool.execute(`DELETE FROM post_tags WHERE post_id = ?`, [postId]);
    for (const tName of tagNames) {
      const tSlug = slugify(tName);
      if (!tSlug) continue;
      const existingStatic = taxonomiesData.tags.find((t) => t.slug === tSlug);
      const [existingRows] = await pool.query<RowDataPacket[]>(`SELECT id FROM tags WHERE slug = ? LIMIT 1`, [tSlug]);
      let tagId: number;
      if (existingRows.length > 0) {
        tagId = Number(existingRows[0].id);
      } else if (existingStatic) {
        tagId = existingStatic.id;
        await pool.execute(
          `INSERT IGNORE INTO tags (id, name, slug, description, post_count) VALUES (?, ?, ?, ?, ?)`,
          [tagId, existingStatic.name, existingStatic.slug, existingStatic.description || '', existingStatic.count || 0]
        );
      } else {
        const [maxTag] = await pool.query<RowDataPacket[]>(`SELECT COALESCE(MAX(id), 20000) AS maxId FROM tags`);
        tagId = Math.max(Number(maxTag[0]?.maxId || 20000), 20000) + 1;
        await pool.execute(
          `INSERT INTO tags (id, name, slug, description, post_count) VALUES (?, ?, ?, '', 1)`,
          [tagId, tName, tSlug]
        );
      }
      await pool.execute(`INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)`, [postId, tagId]);
    }

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, id: postId, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update post.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const postId = Number(id);
    if (!Number.isFinite(postId)) {
      return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      store.posts = store.posts.filter((p) => p.id !== postId);
      if (!store.deletedPostIds.includes(postId)) store.deletedPostIds.push(postId);
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, deletedId: postId });
    }

    await ensureTables();
    const pool = getPool();
    await pool.execute(`DELETE FROM post_categories WHERE post_id = ?`, [postId]);
    await pool.execute(`DELETE FROM post_tags WHERE post_id = ?`, [postId]);
    await pool.execute(`DELETE FROM posts WHERE id = ?`, [postId]);

    // Also record in deleted_post_ids so unseeded static JSON posts stay deleted
    const [delRows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'deleted_post_ids' LIMIT 1`
    );
    let delList: number[] = [];
    if (delRows.length > 0 && delRows[0].setting_value) {
      try {
        delList = JSON.parse(String(delRows[0].setting_value));
      } catch {}
    }
    if (!delList.includes(postId)) delList.push(postId);
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value) VALUES ('deleted_post_ids', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(delList)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, deletedId: postId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete post.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
