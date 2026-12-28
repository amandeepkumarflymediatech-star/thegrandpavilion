import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import {
  getCateringDynamic,
  getHomeDynamic,
  getOffersDynamic,
  getSettingRaw,
  getSiteConfigDynamic,
  invalidateContentCache,
} from '@/lib/content';

const ALLOWED_KEYS = new Set([
  'home_config',
  'catering_config',
  'offers_config',
  'site_config',
  'turnstile_config',
]);

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [home, catering, offers, site, rawTurnstile] = await Promise.all([
    getHomeDynamic(),
    getCateringDynamic(),
    getOffersDynamic(),
    getSiteConfigDynamic(),
    getSettingRaw('turnstile_config'),
  ]);

  let turnstile = {
    siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '',
    secretKey: process.env.TURNSTILE_SECRET_KEY || '',
  };
  if (rawTurnstile) {
    try {
      const parsed = JSON.parse(rawTurnstile);
      turnstile = {
        siteKey: parsed.siteKey ?? turnstile.siteKey,
        secretKey: parsed.secretKey ?? turnstile.secretKey,
      };
    } catch {}
  }

  return NextResponse.json({ home, catering, offers, site, turnstile });
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const key = String(body?.key || '');
    const value = body?.value;

    if (!ALLOWED_KEYS.has(key) || !value || typeof value !== 'object') {
      return NextResponse.json({ error: 'Invalid section key or payload.' }, { status: 400 });
    }

    if (!isMysqlConfigured()) {
      const store = readLocalStore();
      store.settings[key] = JSON.stringify(value);
      writeLocalStore(store);
      invalidateContentCache();
    revalidatePath('/', 'layout');
      return NextResponse.json({ ok: true, key });
    }

    await ensureTables();
    const pool = getPool();
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, JSON.stringify(value)]
    );

    invalidateContentCache();
    revalidatePath('/', 'layout');
    return NextResponse.json({ ok: true, key });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save section settings.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
