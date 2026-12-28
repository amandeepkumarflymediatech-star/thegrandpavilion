import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { ensureTables, getPool, isMysqlConfigured } from '@/lib/db';
import {
  getAllFaqSectionsDynamic,
  getHomeDynamic,
  getSettingRaw,
  invalidateContentCache,
  type FaqItem,
  type FaqSectionConfig,
} from '@/lib/content';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';

async function saveFaqSectionsMap(
  sectionSlug: string,
  updater: (current: FaqSectionConfig) => FaqSectionConfig
) {
  const all = await getAllFaqSectionsDynamic();
  const target = all[sectionSlug] || {
    slug: sectionSlug,
    label: sectionSlug,
    path: sectionSlug === 'home' ? '/' : `/${sectionSlug}/`,
    enabled: true,
    eyebrow: 'Need Answers?',
    heading: 'Frequently Asked Questions',
    items: [],
  };

  const nextSection = updater(target);

  // Read existing page_faqs override map
  let pageFaqsMap: Record<string, Partial<FaqSectionConfig>> = {};
  const raw = await getSettingRaw('page_faqs');
  if (raw) {
    try {
      pageFaqsMap = JSON.parse(raw);
    } catch {}
  }

  pageFaqsMap[sectionSlug] = {
    enabled: nextSection.enabled,
    eyebrow: nextSection.eyebrow,
    heading: nextSection.heading,
    items: nextSection.items,
  };

  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    store.settings.page_faqs = JSON.stringify(pageFaqsMap);
    if (sectionSlug === 'home') {
      const home = await getHomeDynamic();
      store.settings.home_config = JSON.stringify({ ...home, faqs: nextSection.items });
    }
    writeLocalStore(store);
  } else {
    await ensureTables();
    const pool = getPool();
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES ('page_faqs', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(pageFaqsMap)]
    );
    if (sectionSlug === 'home') {
      const home = await getHomeDynamic();
      await pool.execute(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES ('home_config', ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [JSON.stringify({ ...home, faqs: nextSection.items })]
      );
    }
  }

  invalidateContentCache();
  revalidatePath(nextSection.path, 'page');
  revalidatePath('/', 'page');
  return nextSection;
}

export async function GET(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const url = new URL(req.url);
  const section = url.searchParams.get('section');
  const all = await getAllFaqSectionsDynamic();

  if (section) {
    const sec = all[section];
    return NextResponse.json({
      section: sec || null,
      faqs: sec?.items || [],
      sections: Object.values(all),
    });
  }

  return NextResponse.json({
    faqs: all.home?.items || [],
    sections: Object.values(all),
  });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const section = String(body?.section || 'home').trim();
    const question = String(body?.question || '').trim();
    const answer = String(body?.answer || '').trim();

    if (!question || !answer) {
      return NextResponse.json(
        { error: 'Both question and answer are required.' },
        { status: 400 }
      );
    }

    const updated = await saveFaqSectionsMap(section, (cur) => ({
      ...cur,
      enabled: true,
      items: [...cur.items, { question, answer }],
    }));

    return NextResponse.json({ ok: true, section: updated, faqs: updated.items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to add FAQ.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const section = String(body?.section || 'home').trim();

    // Update section metadata (eyebrow, heading, enabled)
    if (body?.kind === 'section_meta') {
      const updated = await saveFaqSectionsMap(section, (cur) => ({
        ...cur,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : cur.enabled,
        eyebrow: typeof body.eyebrow === 'string' ? body.eyebrow.trim() : cur.eyebrow,
        heading: typeof body.heading === 'string' && body.heading.trim() ? body.heading.trim() : cur.heading,
      }));
      return NextResponse.json({ ok: true, section: updated, faqs: updated.items });
    }

    // Reorder FAQ item
    if (body?.move === 'up' || body?.move === 'down') {
      const idx = Number(body?.index);
      const all = await getAllFaqSectionsDynamic();
      const curItems: FaqItem[] = [...(all[section]?.items || [])];
      const targetIdx = body.move === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || idx >= curItems.length || targetIdx < 0 || targetIdx >= curItems.length) {
        return NextResponse.json({ error: 'Cannot move FAQ outside bounds.' }, { status: 400 });
      }
      const [item] = curItems.splice(idx, 1);
      curItems.splice(targetIdx, 0, item);
      const updated = await saveFaqSectionsMap(section, (cur) => ({ ...cur, items: curItems }));
      return NextResponse.json({ ok: true, section: updated, faqs: updated.items });
    }

    // Update FAQ item
    const idx = Number(body?.index);
    const question = String(body?.question || '').trim();
    const answer = String(body?.answer || '').trim();

    const all = await getAllFaqSectionsDynamic();
    const curItems: FaqItem[] = [...(all[section]?.items || [])];
    if (!Number.isFinite(idx) || idx < 0 || idx >= curItems.length || !question || !answer) {
      return NextResponse.json(
        { error: 'Valid index, question, and answer are required.' },
        { status: 400 }
      );
    }

    curItems[idx] = { question, answer };
    const updated = await saveFaqSectionsMap(section, (cur) => ({ ...cur, items: curItems }));
    return NextResponse.json({ ok: true, section: updated, faqs: updated.items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update FAQ.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const section = url.searchParams.get('section') || 'home';
    const idx = Number(url.searchParams.get('index'));

    const all = await getAllFaqSectionsDynamic();
    const curItems: FaqItem[] = [...(all[section]?.items || [])];

    if (!Number.isFinite(idx) || idx < 0 || idx >= curItems.length) {
      return NextResponse.json({ error: 'Invalid FAQ index.' }, { status: 400 });
    }

    curItems.splice(idx, 1);
    const updated = await saveFaqSectionsMap(section, (cur) => ({ ...cur, items: curItems }));
    return NextResponse.json({ ok: true, section: updated, faqs: updated.items });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete FAQ.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
