import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2/promise';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import {
  getAllPagesDynamic,
  getAllPostsDynamic,
  getGlobalScripts,
  getOurMenuDynamic,
} from '@/lib/content';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [posts, pages, menu, scripts] = await Promise.all([
    getAllPostsDynamic(),
    getAllPagesDynamic(),
    getOurMenuDynamic(),
    getGlobalScripts(),
  ]);

  let bookingsCount = 0;
  let inquiriesCount = 0;
  let recentBookings: RowDataPacket[] = [];
  let recentInquiries: RowDataPacket[] = [];

  if (isMysqlConfigured()) {
    try {
      await ensureTables();
      const pool = getPool();
      const [bCnt] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM bookings`);
      const [iCnt] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS cnt FROM contact_inquiries`);
      const [rb] = await pool.query<RowDataPacket[]>(`SELECT * FROM bookings ORDER BY created_at DESC LIMIT 20`);
      const [ri] = await pool.query<RowDataPacket[]>(`SELECT * FROM contact_inquiries ORDER BY created_at DESC LIMIT 20`);
      bookingsCount = Number(bCnt[0]?.cnt || 0);
      inquiriesCount = Number(iCnt[0]?.cnt || 0);
      recentBookings = rb;
      recentInquiries = ri;
    } catch {}
  }

  const dishCount = menu.categories.reduce(
    (sum, c) => sum + (c.isBanquet ? c.banquetRows.length : c.items.length),
    0
  );

  return NextResponse.json({
    mysqlConfigured: isMysqlConfigured(),
    counts: {
      posts: posts.length,
      pages: pages.length,
      menuCategories: menu.categories.length,
      menuItems: dishCount,
      bookings: bookingsCount,
      inquiries: inquiriesCount,
      hasHeaderScripts: Boolean(scripts.headerScripts.trim()),
      hasFooterScripts: Boolean(scripts.footerScripts.trim()),
    },
    recentPosts: posts.slice(0, 20),
    recentBookings,
    recentInquiries,
  });
}
