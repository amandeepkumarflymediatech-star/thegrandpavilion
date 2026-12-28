import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { getAllPostsDynamic, getCategoriesDynamic, invalidateContentCache } from '@/lib/content';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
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

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [posts, categories] = await Promise.all([
    getAllPostsDynamic(),
    getCategoriesDynamic(),
  ]);

  return NextResponse.json({
    posts,
    categories,
    tags: taxonomiesData.tags,
  });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title || '').trim();
    const rawSlug = String(body?.slug || '').trim();
    const slug = slugify(rawSlug || title);
    const excerpt = String(body?.excerpt || '').trim();
    const contentHtml = String(body?.contentHtml || '').trim();
    const featuredImage = body?.featuredImage ? String(body.featuredImage).trim() : null;
    const featuredAlt = String(body?.featuredAlt || title).trim();
    const categoryIds: number[] = Array.isArray(body?.categoryIds) ? body.categoryIds.map(Number).filter(Boolean) : [];
    const tagNames: string[] = Array.isArray(body?.tagNames) ? body.tagNames.map((t: unknown) => String(t).trim()).filter(Boolean) : [];
    const seo = body?.seo || {};

    if (!title || !slug || !contentHtml) {
      return NextResponse.json(
        { error: 'Title, slug, and content are required.' },
        { status: 400 }
      );
    }

    const plainText = contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;
    const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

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

    const existingPosts = await getAllPostsDynamic();
    if (existingPosts.some((p) => p.slug === slug)) {
      return NextResponse.json(
        { error: `A blog post with slug "/${slug}/" already exists. Please use a unique slug.` },
        { status: 409 }
      );
    }

    const jsonMaxId = postsData.reduce((m, p) => Math.max(m, p.id), 10000);

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      const storeMaxId = store.posts.reduce((m, p) => Math.max(m, p.id), 10000);
      const nextId = Math.max(jsonMaxId, storeMaxId, 10000) + 1;
      const nowIso = body?.date ? new Date(body.date).toISOString() : new Date().toISOString();

      const newPost: PostItem = {
        id: nextId,
        slug,
        title,
        date: nowIso,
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

      store.posts = [newPost, ...store.posts];
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, id: nextId, slug });
    }

    await ensureTables();
    const pool = getPool();

    const [maxRows] = await pool.query<RowDataPacket[]>(`SELECT COALESCE(MAX(id), 10000) AS maxId FROM posts`);
    const nextId = Math.max(Number(maxRows[0]?.maxId || 10000), jsonMaxId, 10000) + 1;
    const nowSql = toMysqlDateTime(body?.date);

    await pool.execute(
      `INSERT INTO posts (id, slug, title, excerpt, content_html, featured_image, featured_alt, reading_time_minutes, published_at, modified_at, seo_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nextId,
        slug,
        title,
        excerpt || plainText.slice(0, 200),
        contentHtml,
        featuredImage,
        featuredAlt,
        readingTimeMinutes,
        nowSql,
        nowSql,
        JSON.stringify(seoPayload),
      ]
    );

    for (const cid of categoryIds) {
      const catMeta = taxonomiesData.categories.find((c) => c.id === cid);
      if (catMeta) {
        await pool.execute(
          `INSERT IGNORE INTO categories (id, name, slug, description, post_count) VALUES (?, ?, ?, ?, ?)`,
          [catMeta.id, catMeta.name, catMeta.slug, catMeta.description || '', catMeta.count || 0]
        );
      }
      await pool.execute(
        `INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)`,
        [nextId, cid]
      );
    }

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
      await pool.execute(`INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)`, [nextId, tagId]);
    }

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, id: nextId, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create post.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
