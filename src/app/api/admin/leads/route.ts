import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return NextResponse.json({
      bookings: store.bookings,
      inquiries: store.inquiries,
      mysqlConfigured: false,
    });
  }

  try {
    await ensureTables();
    const pool = getPool();
    const [bookings] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200`
    );
    const [inquiries] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 200`
    );
    return NextResponse.json({ bookings, inquiries, mysqlConfigured: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load leads.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const type = String(body?.type || '');
    const id = Number(body?.id);
    const status = String(body?.status || '').trim();

    if (!id || !status || !['booking', 'inquiry'].includes(type)) {
      return NextResponse.json({ error: 'Invalid status update payload.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      const list = type === 'booking' ? store.bookings : store.inquiries;
      const item = list.find((x) => Number(x.id) === id);
      if (item) item.status = status;
      writeLocalStore(store);
      return NextResponse.json({ ok: true, id, status });
    }

    await ensureTables();
    const pool = getPool();
    if (type === 'booking') {
      await pool.execute(`UPDATE bookings SET status = ? WHERE id = ?`, [status, id]);
    } else {
      await pool.execute(`UPDATE contact_inquiries SET status = ? WHERE id = ?`, [status, id]);
    }

    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update status.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
