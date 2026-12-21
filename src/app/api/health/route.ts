import { NextResponse } from 'next/server';
import { checkMysqlHealth, isMysqlConfigured } from '@/lib/db';

export async function GET() {
  if (!isMysqlConfigured()) {
    return NextResponse.json(
      { ok: false, mysql: 'not_configured', error: 'Set DATABASE_URL or MYSQL_HOST in .env.local' },
      { status: 503 }
    );
  }

  try {
    const tables = await checkMysqlHealth();
    return NextResponse.json({
      ok: true,
      mysql: 'connected',
      tables,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'MySQL connection failed';
    return NextResponse.json({ ok: false, mysql: 'error', error: message }, { status: 500 });
  }
}
