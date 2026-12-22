import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';

const globalForMysql = globalThis as unknown as {
  __tgpMysqlPool?: Pool;
  __tgpTablesEnsured?: boolean;
};

export function isMysqlConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.MYSQL_HOST);
}

function getMysqlSslConfig() {
  if (process.env.MYSQL_SSL !== 'true') return undefined;
  const rejectUnauthorized = process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false';
  const rawCa = process.env.MYSQL_SSL_CA;
  const ca = rawCa ? (rawCa.includes('\\n') ? rawCa.replace(/\\n/g, '\n') : rawCa) : undefined;
  return ca ? { rejectUnauthorized, ca } : { rejectUnauthorized };
}

export function getPool(): Pool {
  if (!isMysqlConfigured()) {
    throw new Error(
      'MySQL is not configured. Set DATABASE_URL or MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE.'
    );
  }

  if (!globalForMysql.__tgpMysqlPool) {
    const ssl = getMysqlSslConfig();
    if (process.env.DATABASE_URL) {
      globalForMysql.__tgpMysqlPool = mysql.createPool({
        uri: process.env.DATABASE_URL,
        ...(ssl ? { ssl } : {}),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    } else {
      globalForMysql.__tgpMysqlPool = mysql.createPool({
        host: process.env.MYSQL_HOST || '127.0.0.1',
        port: Number(process.env.MYSQL_PORT || '3306'),
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'thegrandpavilion',
        ...(ssl ? { ssl } : {}),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
  }

  return globalForMysql.__tgpMysqlPool;
}

export async function ensureTables(): Promise<void> {
  if (globalForMysql.__tgpTablesEnsured) return;
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(191) NOT NULL UNIQUE,
      path VARCHAR(255) NOT NULL,
      h1 VARCHAR(255) NOT NULL,
      content_html LONGTEXT NOT NULL,
      seo_json JSON NULL,
      breadcrumbs_json JSON NULL,
      iframes_json JSON NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT PRIMARY KEY,
      slug VARCHAR(191) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      excerpt TEXT NOT NULL,
      content_html LONGTEXT NOT NULL,
      featured_image VARCHAR(500) NULL,
      featured_alt VARCHAR(255) NULL,
      reading_time_minutes INT NOT NULL DEFAULT 1,
      published_at DATETIME NOT NULL,
      modified_at DATETIME NOT NULL,
      seo_json JSON NULL,
      INDEX idx_posts_published (published_at DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      slug VARCHAR(191) NOT NULL UNIQUE,
      description TEXT NULL,
      post_count INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tags (
      id INT PRIMARY KEY,
      name VARCHAR(191) NOT NULL,
      slug VARCHAR(191) NOT NULL UNIQUE,
      description TEXT NULL,
      post_count INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_categories (
      post_id INT NOT NULL,
      category_id INT NOT NULL,
      PRIMARY KEY (post_id, category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_tags (
      post_id INT NOT NULL,
      tag_id INT NOT NULL,
      PRIMARY KEY (post_id, tag_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_categories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(191) NOT NULL UNIQUE,
      eyebrow VARCHAR(191) NULL,
      title VARCHAR(191) NOT NULL,
      meta VARCHAR(255) NULL,
      is_banquet TINYINT(1) NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      category_id INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      price VARCHAR(50) NULL,
      description TEXT NULL,
      tags_json JSON NULL,
      is_gf TINYINT(1) NOT NULL DEFAULT 0,
      spice VARCHAR(50) NULL,
      image VARCHAR(500) NULL,
      sort_order INT NOT NULL DEFAULT 0,
      INDEX idx_mi_cat (category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      branch VARCHAR(100) NOT NULL DEFAULT 'Warners Bay',
      name VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      booking_date DATE NOT NULL,
      booking_time VARCHAR(30) NOT NULL,
      guests INT NOT NULL DEFAULT 2,
      notes TEXT NULL,
      email_sent TINYINT(1) NOT NULL DEFAULT 0,
      email_message_id VARCHAR(255) NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_bookings_date (booking_date, booking_time)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      branch VARCHAR(100) NOT NULL DEFAULT 'Warners Bay',
      name VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL,
      phone VARCHAR(50) NULL,
      message TEXT NULL,
      email_sent TINYINT(1) NOT NULL DEFAULT 0,
      email_message_id VARCHAR(255) NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'new',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_inquiries_created (created_at DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  globalForMysql.__tgpTablesEnsured = true;
}

export async function insertBooking(data: {
  branch: string;
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  notes: string;
}): Promise<number> {
  await ensureTables();
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO bookings (branch, name, email, phone, booking_date, booking_time, guests, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.branch, data.name, data.email, data.phone, data.date, data.time, data.guests, data.notes || null]
  );
  return res.insertId;
}

export async function markBookingEmailSent(id: number, messageId: string): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE bookings SET email_sent = 1, email_message_id = ? WHERE id = ?`,
    [messageId, id]
  );
}

export async function insertContactInquiry(data: {
  branch: string;
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<number> {
  await ensureTables();
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO contact_inquiries (branch, name, email, phone, message)
     VALUES (?, ?, ?, ?, ?)`,
    [data.branch, data.name, data.email, data.phone || null, data.message || null]
  );
  return res.insertId;
}

export async function markInquiryEmailSent(id: number, messageId: string): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `UPDATE contact_inquiries SET email_sent = 1, email_message_id = ? WHERE id = ?`,
    [messageId, id]
  );
}

export async function checkMysqlHealth() {
  const pool = getPool();
  await pool.query('SELECT 1');
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT table_name, table_rows
     FROM information_schema.tables
     WHERE table_schema = DATABASE()`
  );
  return rows;
}
