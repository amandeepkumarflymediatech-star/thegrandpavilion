import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { getOurMenuDynamic, invalidateContentCache } from '@/lib/content';
import { ourMenuData } from '@/lib/data';

async function ensureMenuSeededInMysql() {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM menu_categories`);
  if (Number(rows[0]?.cnt || 0) > 0) return;

  for (let i = 0; i < ourMenuData.categories.length; i++) {
    const cat = ourMenuData.categories[i];
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO menu_categories (slug, eyebrow, title, meta, is_banquet, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [cat.id || `cat-${i + 1}`, cat.eyebrow || null, cat.title, cat.meta || null, cat.isBanquet ? 1 : 0, i]
    );
    const catId = res.insertId;

    if (cat.isBanquet) {
      for (let j = 0; j < (cat.banquetRows || []).length; j++) {
        const row = cat.banquetRows[j];
        await pool.execute(
          `INSERT INTO menu_items (category_id, name, description, tags_json, is_gf, sort_order)
           VALUES (?, ?, ?, ?, 0, ?)`,
          [catId, `${row.course}: ${row.dish}`, row.note || null, JSON.stringify(['Banquet']), j]
        );
      }
    } else {
      for (let j = 0; j < (cat.items || []).length; j++) {
        const item = cat.items[j];
        await pool.execute(
          `INSERT INTO menu_items (category_id, name, price, description, tags_json, is_gf, spice, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            catId,
            item.name,
            item.price || null,
            item.description || null,
            JSON.stringify(item.tags || []),
            item.isGf ? 1 : 0,
            item.spice || null,
            j,
          ]
        );
      }
    }
  }
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const menu = await getOurMenuDynamic();
  return NextResponse.json({ categories: menu.categories });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isMysqlConfigured()) {
    return NextResponse.json({ error: 'MySQL is not configured.' }, { status: 503 });
  }

  try {
    await ensureTables();
    await ensureMenuSeededInMysql();
    const pool = getPool();
    const body = await req.json();

    if (body?.kind === 'category') {
      const title = String(body.title || '').trim();
      const slug = (String(body.slug || title)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-') || `cat-${Date.now()}`);
      if (!title) return NextResponse.json({ error: 'Category title is required.' }, { status: 400 });

      const [maxRow] = await pool.query<RowDataPacket[]>(`SELECT COALESCE(MAX(sort_order), 0) AS mx FROM menu_categories`);
      const [res] = await pool.execute<ResultSetHeader>(
        `INSERT INTO menu_categories (slug, eyebrow, title, meta, is_banquet, sort_order)
         VALUES (?, ?, ?, ?, 0, ?)`,
        [slug, body.eyebrow || '', title, body.meta || '', Number(maxRow[0]?.mx || 0) + 1]
      );
      invalidateContentCache();
    revalidatePath('/our-menu/', 'page');
      return NextResponse.json({ ok: true, id: res.insertId });
    }

    const categoryId = Number(body?.categoryId);
    const name = String(body?.name || '').trim();
    const price = body?.price ? String(body.price).trim() : null;
    const description = String(body?.description || '').trim();
    const isGf = Boolean(body?.isGf);
    const spice = body?.spice ? String(body.spice).trim() : null;

    if (!categoryId || !name) {
      return NextResponse.json({ error: 'Category and dish name are required.' }, { status: 400 });
    }

    const tags = isGf ? ['*GF'] : [];
    const [maxRow] = await pool.query<RowDataPacket[]>(`SELECT COALESCE(MAX(sort_order), 0) AS mx FROM menu_items WHERE category_id = ?`, [categoryId]);
    const [res] = await pool.execute<ResultSetHeader>(
      `INSERT INTO menu_items (category_id, name, price, description, tags_json, is_gf, spice, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [categoryId, name, price, description, JSON.stringify(tags), isGf ? 1 : 0, spice, Number(maxRow[0]?.mx || 0) + 1]
    );

    invalidateContentCache();
    revalidatePath('/our-menu/', 'page');
    return NextResponse.json({ ok: true, id: res.insertId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to add menu entry.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isMysqlConfigured()) {
    return NextResponse.json({ error: 'MySQL is not configured.' }, { status: 503 });
  }

  try {
    await ensureTables();
    await ensureMenuSeededInMysql();
    const pool = getPool();
    const body = await req.json();
    const id = Number(body?.id);
    const name = String(body?.name || '').trim();
    const price = body?.price ? String(body.price).trim() : null;
    const description = String(body?.description || '').trim();
    const isGf = Boolean(body?.isGf);
    const spice = body?.spice ? String(body.spice).trim() : null;

    if (!id || !name) {
      return NextResponse.json({ error: 'Dish ID and name are required.' }, { status: 400 });
    }

    await pool.execute(
      `UPDATE menu_items SET name = ?, price = ?, description = ?, tags_json = ?, is_gf = ?, spice = ? WHERE id = ?`,
      [name, price, description, JSON.stringify(isGf ? ['*GF'] : []), isGf ? 1 : 0, spice, id]
    );

    invalidateContentCache();
    revalidatePath('/our-menu/', 'page');
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update menu item.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isMysqlConfigured()) {
    return NextResponse.json({ error: 'MySQL is not configured.' }, { status: 503 });
  }

  try {
    await ensureTables();
    await ensureMenuSeededInMysql();
    const pool = getPool();
    const url = new URL(req.url);
    const id = Number(url.searchParams.get('id'));
    const kind = url.searchParams.get('kind') || 'item';

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    if (kind === 'category') {
      await pool.execute(`DELETE FROM menu_items WHERE category_id = ?`, [id]);
      await pool.execute(`DELETE FROM menu_categories WHERE id = ?`, [id]);
    } else {
      await pool.execute(`DELETE FROM menu_items WHERE id = ?`, [id]);
    }

    invalidateContentCache();
    revalidatePath('/our-menu/', 'page');
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete menu entry.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
