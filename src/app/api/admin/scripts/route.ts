import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { getGlobalScripts, invalidateContentCache } from '@/lib/content';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const scripts = await getGlobalScripts();
  return NextResponse.json(scripts);
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const headerScripts = String(body?.headerScripts ?? '');
    const footerScripts = String(body?.footerScripts ?? '');

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      store.settings.global_header_scripts = headerScripts;
      store.settings.global_footer_scripts = footerScripts;
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, headerScripts, footerScripts });
    }

    await ensureTables();
    const pool = getPool();

    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES ('global_header_scripts', ?), ('global_footer_scripts', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [headerScripts, footerScripts]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, headerScripts, footerScripts });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save global scripts.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
