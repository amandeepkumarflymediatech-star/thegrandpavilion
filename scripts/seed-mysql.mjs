import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'src', 'data');

// Load .env.local or .env if present
for (const envFile of ['.env.local', '.env']) {
  const p = path.join(ROOT, envFile);
  if (fs.existsSync(p)) {
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
}

function toMysqlDateTime(iso) {
  const d = new Date(iso || Date.now());
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

async function main() {
  const dbName = process.env.MYSQL_DATABASE || 'thegrandpavilion';
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || '3306');
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';

  console.log(`Connecting to MySQL at ${user}@${host}:${port} (db: ${dbName})...`);

  const ssl =
    process.env.MYSQL_SSL === 'true'
      ? {
          rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false',
          ...(process.env.MYSQL_SSL_CA
            ? { ca: process.env.MYSQL_SSL_CA.replace(/\\n/g, '\n') }
            : {}),
        }
      : undefined;

  const conn = process.env.DATABASE_URL
    ? await mysql.createConnection({ uri: process.env.DATABASE_URL, ...(ssl ? { ssl } : {}), multipleStatements: true })
    : await mysql.createConnection({ host, port, user, password, ...(ssl ? { ssl } : {}), multipleStatements: true });

  try {
    if (!process.env.DATABASE_URL) {
      try {
        await conn.query(`USE \`${dbName}\`;`);
      } catch {
        await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await conn.query(`USE \`${dbName}\`;`);
      }
    }

    const schemaSql = fs.readFileSync(path.join(ROOT, 'db', 'schema.sql'), 'utf8');
    await conn.query(schemaSql);
    console.log('1. Applied db/schema.sql');

    // Seed Pages
    const pages = readJson('pages.json');
    for (const [slug, p] of Object.entries(pages)) {
      await conn.execute(
        `INSERT INTO pages (slug, path, h1, content_html, seo_json, breadcrumbs_json, iframes_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           path = VALUES(path),
           h1 = VALUES(h1),
           content_html = VALUES(content_html),
           seo_json = VALUES(seo_json),
           breadcrumbs_json = VALUES(breadcrumbs_json),
           iframes_json = VALUES(iframes_json)`,
        [
          slug,
          p.path,
          p.h1 || slug,
          p.contentHtml || '',
          JSON.stringify(p.seo || null),
          JSON.stringify(p.breadcrumbs || []),
          JSON.stringify(p.iframes || []),
        ]
      );
    }
    console.log(`2. Seeded ${Object.keys(pages).length} pages`);

    // Seed Categories & Tags
    const taxonomies = readJson('taxonomies.json');
    for (const c of taxonomies.categories) {
      await conn.execute(
        `INSERT INTO categories (id, name, slug, description, post_count)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), description = VALUES(description), post_count = VALUES(post_count)`,
        [c.id, c.name, c.slug, c.description || '', c.count || 0]
      );
    }
    for (const t of taxonomies.tags) {
      await conn.execute(
        `INSERT INTO tags (id, name, slug, description, post_count)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), slug = VALUES(slug), description = VALUES(description), post_count = VALUES(post_count)`,
        [t.id, t.name, t.slug, t.description || '', t.count || 0]
      );
    }
    console.log(`3. Seeded ${taxonomies.categories.length} categories and ${taxonomies.tags.length} tags`);

    // Seed Posts + Junctions
    const posts = readJson('posts.json');
    for (const post of posts) {
      await conn.execute(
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
          post.id,
          post.slug,
          post.title,
          post.excerpt || '',
          post.contentHtml || '',
          post.featuredImage || null,
          post.featuredAlt || null,
          post.readingTimeMinutes || 1,
          toMysqlDateTime(post.date),
          toMysqlDateTime(post.modified),
          JSON.stringify(post.seo || null),
        ]
      );

      for (const c of post.categories || []) {
        await conn.execute(
          `INSERT IGNORE INTO post_categories (post_id, category_id) VALUES (?, ?)`,
          [post.id, c.id]
        );
      }
      for (const t of post.tags || []) {
        await conn.execute(
          `INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)`,
          [post.id, t.id]
        );
      }
    }
    console.log(`4. Seeded ${posts.length} posts`);

    // Seed Our Menu
    const ourMenu = readJson('our-menu.json');
    await conn.query('DELETE FROM menu_items');
    await conn.query('DELETE FROM menu_categories');
    for (let i = 0; i < ourMenu.categories.length; i++) {
      const cat = ourMenu.categories[i];
      const [res] = await conn.execute(
        `INSERT INTO menu_categories (slug, eyebrow, title, meta, is_banquet, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [cat.id || `cat-${i + 1}`, cat.eyebrow || null, cat.title, cat.meta || null, cat.isBanquet ? 1 : 0, i]
      );
      const catId = res.insertId;

      if (cat.isBanquet) {
        for (let j = 0; j < (cat.banquetRows || []).length; j++) {
          const row = cat.banquetRows[j];
          await conn.execute(
            `INSERT INTO menu_items (category_id, name, description, tags_json, is_gf, sort_order)
             VALUES (?, ?, ?, ?, 0, ?)`,
            [catId, `${row.course}: ${row.dish}`, row.note || null, JSON.stringify(['Banquet']), j]
          );
        }
      } else {
        for (let j = 0; j < (cat.items || []).length; j++) {
          const item = cat.items[j];
          await conn.execute(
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
    console.log(`5. Seeded ${ourMenu.categories.length} menu categories`);

    // Seed Home & Global Scripts defaults if not already set
    const home = readJson('home.json');
    await conn.execute(
      `INSERT INTO pages (slug, path, h1, content_html, seo_json, breadcrumbs_json, iframes_json)
       VALUES ('home', '/', ?, '', ?, '[]', '[]')
       ON DUPLICATE KEY UPDATE seo_json = COALESCE(seo_json, VALUES(seo_json))`,
      [home.about?.heading || 'The Grand Pavilion', JSON.stringify(home.seo || null)]
    );

    const menuSeoTargets = [
      { slug: 'our-menu', path: '/our-menu/', h1: 'Our Menu', seo: ourMenu.seo },
      { slug: 'warners-bay-menu', path: '/warners-bay-menu/', h1: 'Warners Bay Menu', seo: readJson('warners-bay-menu.json').seo },
      { slug: 'catering', path: '/catering/', h1: 'Catering', seo: readJson('catering.json').seo },
      { slug: 'offers', path: '/offers/', h1: 'Offers', seo: readJson('offers.json').seo },
    ];
    for (const m of menuSeoTargets) {
      await conn.execute(
        `INSERT INTO pages (slug, path, h1, content_html, seo_json, breadcrumbs_json, iframes_json)
         VALUES (?, ?, ?, '', ?, '[]', '[]')
         ON DUPLICATE KEY UPDATE seo_json = COALESCE(seo_json, VALUES(seo_json))`,
        [m.slug, m.path, m.h1, JSON.stringify(m.seo || null)]
      );
    }

    await conn.execute(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('global_header_scripts', ''), ('global_footer_scripts', '')`
    );

    console.log('6. Seeded SEO page targets and global script settings');
    console.log('\nMySQL database seed completed successfully!');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('MySQL seed failed:', err.message);
  process.exit(1);
});
