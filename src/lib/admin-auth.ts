import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { RowDataPacket } from 'mysql2/promise';
import { ensureTables, getPool, isMysqlConfigured } from './db';
import { readLocalStore, writeLocalStore } from './local-store';

export const ADMIN_COOKIE_NAME = 'tgp_admin_session';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export interface AdminUserRecord {
  id: string;
  username: string;
  displayName: string;
  role: 'owner' | 'editor';
  passwordHash: string;
  totpEnabled: boolean;
  totpSecret?: string;
  createdAt: string;
}

interface AttemptBucket {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const gAuth = globalThis as unknown as {
  __tgpLoginAttempts?: Map<string, AttemptBucket>;
};

function getAttemptStore(): Map<string, AttemptBucket> {
  if (!gAuth.__tgpLoginAttempts) {
    gAuth.__tgpLoginAttempts = new Map();
  }
  return gAuth.__tgpLoginAttempts;
}

function getSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    'tgp-local-dev-secret-change-me'
  );
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || 'admin123';
}

export function getDefaultAdminUsername(): string {
  return (process.env.ADMIN_USER || 'admin').trim().toLowerCase();
}

// ---------- Password Hashing (scrypt) ----------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!password || !stored) return false;
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// ---------- TOTP Two-Step Verification (RFC 6238) ----------

export function generateTotpSecret(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function decodeBase32(secret: string): Buffer {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function hotp(secretBuf: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac('sha1', secretBuf).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, code: string, windowSteps = 1): boolean {
  const cleanCode = String(code || '').replace(/\s+/g, '').trim();
  if (!/^\d{6}$/.test(cleanCode) || !secret) return false;
  const secretBuf = decodeBase32(secret);
  if (secretBuf.length === 0) return false;
  const step = Math.floor(Date.now() / 1000 / 30);
  for (let w = -windowSteps; w <= windowSteps; w++) {
    const candidate = hotp(secretBuf, step + w);
    if (timingSafeStringEqual(candidate, cleanCode)) {
      return true;
    }
  }
  return false;
}

export function buildOtpAuthUri(username: string, secret: string): string {
  const issuer = 'The Grand Pavilion CMS';
  const label = `${issuer}:${username}`;
  return `otpauth://totp/${encodeURIComponent(label)}?secret=${encodeURIComponent(
    secret
  )}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

// ---------- Brute-force Attempt Rate Limiting ----------

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const store = getAttemptStore();
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket) {
    return { allowed: true, retryAfterSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }
  if (bucket.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000)),
      remainingAttempts: 0,
    };
  }
  if (now - bucket.firstAttemptAt > LOCKOUT_WINDOW_MS) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - bucket.count),
  };
}

export function recordFailedLoginAttempt(key: string): {
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const store = getAttemptStore();
  const now = Date.now();
  const existing = store.get(key);

  let bucket: AttemptBucket;
  if (!existing || now - existing.firstAttemptAt > LOCKOUT_WINDOW_MS) {
    bucket = { count: 1, firstAttemptAt: now, lockedUntil: 0 };
  } else {
    bucket = { ...existing, count: existing.count + 1 };
  }

  if (bucket.count >= MAX_FAILED_ATTEMPTS) {
    bucket.lockedUntil = now + LOCKOUT_WINDOW_MS;
  }

  store.set(key, bucket);
  return {
    locked: bucket.lockedUntil > now,
    retryAfterSeconds: bucket.lockedUntil > now ? Math.ceil((bucket.lockedUntil - now) / 1000) : 0,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - bucket.count),
  };
}

export function clearLoginAttempts(key: string): void {
  getAttemptStore().delete(key);
}

// ---------- Individual Admin Accounts Storage ----------

export async function getAdminAccounts(): Promise<AdminUserRecord[]> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const raw = store.settings.admin_users;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  }

  try {
    await ensureTables();
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'admin_users' LIMIT 1`
    );
    if (rows.length > 0 && rows[0].setting_value) {
      const parsed = JSON.parse(String(rows[0].setting_value));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export async function saveAdminAccounts(users: AdminUserRecord[]): Promise<void> {
  const serialized = JSON.stringify(users);
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    store.settings.admin_users = serialized;
    writeLocalStore(store);
    return;
  }

  await ensureTables();
  const pool = getPool();
  await pool.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('admin_users', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [serialized]
  );
}

export async function authenticateAdminCredentials(
  usernameInput: string,
  password: string
): Promise<{
  ok: boolean;
  username: string;
  role: 'owner' | 'editor';
  totpEnabled: boolean;
  totpSecret?: string;
}> {
  const username = (usernameInput || getDefaultAdminUsername()).trim().toLowerCase();
  const accounts = await getAdminAccounts();

  if (accounts.length > 0) {
    const user = accounts.find((u) => u.username.toLowerCase() === username);
    if (user && verifyPassword(password, user.passwordHash)) {
      return {
        ok: true,
        username: user.username,
        role: user.role,
        totpEnabled: Boolean(user.totpEnabled && user.totpSecret),
        totpSecret: user.totpSecret,
      };
    }
    // Also allow fallback env owner ONLY if that username isn't yet created in accounts
    const defaultUser = getDefaultAdminUsername();
    if (
      username === defaultUser &&
      !accounts.some((u) => u.username.toLowerCase() === defaultUser) &&
      timingSafeStringEqual(password, getAdminPassword())
    ) {
      const envTotp = process.env.ADMIN_TOTP_SECRET || '';
      return {
        ok: true,
        username: defaultUser,
        role: 'owner',
        totpEnabled: Boolean(envTotp),
        totpSecret: envTotp || undefined,
      };
    }
    return { ok: false, username, role: 'editor', totpEnabled: false };
  }

  // Env-based single default owner when no individual accounts have been created yet
  const defaultUser = getDefaultAdminUsername();
  if (username === defaultUser && timingSafeStringEqual(password, getAdminPassword())) {
    const envTotp = process.env.ADMIN_TOTP_SECRET || '';
    return {
      ok: true,
      username: defaultUser,
      role: 'owner',
      totpEnabled: Boolean(envTotp),
      totpSecret: envTotp || undefined,
    };
  }

  return { ok: false, username, role: 'editor', totpEnabled: false };
}

// ---------- Signed Session & 2FA Challenge Tokens ----------

export function signSessionToken(payload: string): string {
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifySignedPayload(token: string | undefined): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf('.');
  if (dot === -1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createChallengeToken(
  username: string,
  role: 'owner' | 'editor',
  ttlMs = 5 * 60 * 1000
): string {
  const safeUser = Buffer.from(username, 'utf8').toString('base64url');
  return signSessionToken(`tfa:${safeUser}:${role}:${Date.now() + ttlMs}`);
}

export function verifyChallengeToken(
  token: string | undefined
): { username: string; role: 'owner' | 'editor' } | null {
  const payload = verifySignedPayload(token);
  if (!payload) return null;
  const [kind, safeUser, role, expStr] = payload.split(':');
  if (kind !== 'tfa' || !safeUser) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Date.now()) return null;
  const username = Buffer.from(safeUser, 'base64url').toString('utf8');
  return {
    username,
    role: role === 'owner' ? 'owner' : 'editor',
  };
}

export function createAdminToken(
  ttlMs = 1000 * 60 * 60 * 24 * 7,
  username = getDefaultAdminUsername(),
  role: 'owner' | 'editor' = 'owner'
): string {
  const safeUser = Buffer.from(username, 'utf8').toString('base64url');
  const payload = `admin2:${safeUser}:${role}:${Date.now() + ttlMs}`;
  return signSessionToken(payload);
}

export function verifySessionToken(token: string | undefined): boolean {
  return parseSessionToken(token).authenticated;
}

export function parseSessionToken(token: string | undefined): {
  authenticated: boolean;
  username: string | null;
  role: 'owner' | 'editor' | null;
} {
  const payload = verifySignedPayload(token);
  if (!payload) return { authenticated: false, username: null, role: null };

  const parts = payload.split(':');
  if (parts[0] === 'admin2' && parts.length === 4) {
    const [, safeUser, role, expStr] = parts;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp <= Date.now()) {
      return { authenticated: false, username: null, role: null };
    }
    return {
      authenticated: true,
      username: Buffer.from(safeUser, 'base64url').toString('utf8'),
      role: role === 'owner' ? 'owner' : 'editor',
    };
  }

  // Backward-compatible legacy token format: admin:<exp>
  if (parts[0] === 'admin' && parts.length === 2) {
    const exp = Number(parts[1]);
    if (Number.isFinite(exp) && exp > Date.now()) {
      return {
        authenticated: true,
        username: getDefaultAdminUsername(),
        role: 'owner',
      };
    }
  }

  return { authenticated: false, username: null, role: null };
}

export async function getCurrentAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return parseSessionToken(token);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getCurrentAdminSession();
  return session.authenticated;
}
