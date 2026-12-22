import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import SftpClient, { type FileInfo } from 'ssh2-sftp-client';

export const ALLOWED_UPLOAD_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif']);

export interface MediaFileItem {
  name: string;
  url: string;
  size: number;
  updatedAt: string;
}

interface SftpState {
  client: SftpClient | null;
  queue: Promise<unknown>;
}

const globalForMedia = globalThis as unknown as {
  __tgpSftpState?: SftpState;
};

function getSftpState(): SftpState {
  if (!globalForMedia.__tgpSftpState) {
    globalForMedia.__tgpSftpState = {
      client: null,
      queue: Promise.resolve(),
    };
  }
  return globalForMedia.__tgpSftpState;
}

export function isWhmSftpConfigured(): boolean {
  return Boolean(
    process.env.WHM_SFTP_HOST?.trim() &&
      process.env.WHM_SFTP_USER?.trim() &&
      (process.env.WHM_SFTP_PASSWORD || process.env.WHM_SFTP_PRIVATE_KEY)
  );
}

export function getLocalUploadsRoot(): string {
  return path.resolve(process.cwd(), 'public', 'uploads');
}

function getCacheRoot(): string {
  const custom = process.env.WHM_UPLOAD_CACHE_DIR?.trim();
  return path.resolve(/*turbopackIgnore: true*/ custom || path.join(os.tmpdir(), 'tgp-whm-uploads-cache'));
}

function getRemoteBaseDir(): string {
  const raw = (process.env.WHM_SFTP_BASE_DIR || 'uploads').trim().replace(/\\/g, '/');
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed || 'uploads';
}

function validateSegments(segments: string[]): string[] | null {
  if (!segments || segments.length === 0) return null;
  const clean: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.includes('/') || seg.includes('\\') || seg.includes('\0')) {
      return null;
    }
    clean.push(seg);
  }
  return clean;
}

function resolveSafeLocalPath(rootDir: string, segments: string[]): string | null {
  const clean = validateSegments(segments);
  if (!clean) return null;
  const root = path.resolve(/*turbopackIgnore: true*/ rootDir);
  const target = path.resolve(/*turbopackIgnore: true*/ root, ...clean);
  if (!target.startsWith(root + path.sep)) return null;
  return target;
}

function resolveRemotePosixPath(segments: string[]): string | null {
  const clean = validateSegments(segments);
  if (!clean) return null;
  const base = getRemoteBaseDir();
  return path.posix.join(base, ...clean);
}

function getPrivateKey(): string | undefined {
  const raw = process.env.WHM_SFTP_PRIVATE_KEY;
  if (!raw) return undefined;
  return raw.includes('\\n') ? raw.replace(/\\n/g, '\n') : raw;
}

async function createConnectedClient(): Promise<SftpClient> {
  const client = new SftpClient();
  const host = process.env.WHM_SFTP_HOST!.trim();
  const port = Number(process.env.WHM_SFTP_PORT || '22');
  const username = process.env.WHM_SFTP_USER!.trim();
  const password = process.env.WHM_SFTP_PASSWORD || undefined;
  const privateKey = getPrivateKey();
  const passphrase = process.env.WHM_SFTP_PASSPHRASE || undefined;

  await client.connect({
    host,
    port: Number.isFinite(port) && port > 0 ? port : 22,
    username,
    password,
    privateKey,
    passphrase,
    readyTimeout: 15000,
  });

  return client;
}

function isSftpConnectionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '');
  const message = String((err as { message?: unknown }).message || '');
  return (
    code === 'ERR_NOT_CONNECTED' ||
    code === 'ECONNRESET' ||
    code === 'EPIPE' ||
    code === 'ETIMEDOUT' ||
    /not connected|connection lost|socket closed|ended/i.test(message)
  );
}

function isSftpNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const message = String((err as { message?: unknown }).message || '');
  return code === 2 || code === 'ENOENT' || /no such file/i.test(message);
}

async function withSftp<T>(fn: (sftp: SftpClient) => Promise<T>): Promise<T> {
  const state = getSftpState();

  const run = async (): Promise<T> => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (!state.client) {
        state.client = await createConnectedClient();
      }
      try {
        return await fn(state.client);
      } catch (err) {
        if (attempt === 0 && isSftpConnectionError(err)) {
          try {
            await state.client.end();
          } catch {
            // ignore close error on broken socket
          }
          state.client = null;
          continue;
        }
        throw err;
      }
    }
    throw new Error('SFTP operation failed after retry.');
  };

  // Serialize SFTP calls on the shared connection to avoid concurrent socket/reconnect races
  const resultPromise = state.queue.then(run, run);
  state.queue = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

async function writeCacheFile(segments: string[], bytes: Buffer): Promise<void> {
  const cachePath = resolveSafeLocalPath(getCacheRoot(), segments);
  if (!cachePath) return;
  try {
    await fs.mkdir(path.dirname(cachePath), { recursive: true });
    await fs.writeFile(cachePath, bytes);
  } catch {
    // Non-fatal: cache write failure should not break upload/serving
  }
}

async function removeCacheFile(segments: string[]): Promise<void> {
  const cachePath = resolveSafeLocalPath(getCacheRoot(), segments);
  if (!cachePath) return;
  try {
    await fs.unlink(cachePath);
  } catch {
    // Ignore if not cached
  }
}

export async function listMediaFiles(folder: string): Promise<MediaFileItem[]> {
  if (!isWhmSftpConfigured()) {
    const dir = resolveSafeLocalPath(getLocalUploadsRoot(), [folder]);
    if (!dir) return [];
    let entries: string[] = [];
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ dir);
    } catch {
      return [];
    }

    const items = await Promise.all(
      entries
        .filter((name) => {
          const ext = path.extname(name).slice(1).toLowerCase();
          return ALLOWED_UPLOAD_EXTS.has(ext);
        })
        .map(async (name) => {
          const full = path.join(/*turbopackIgnore: true*/ dir, name);
          const stat = await fs.stat(full);
          return {
            name,
            url: `/uploads/${folder}/${name}`,
            size: stat.size,
            updatedAt: stat.mtime.toISOString(),
            mtimeMs: stat.mtimeMs,
          };
        })
    );

    items.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return items.map(({ mtimeMs: _m, ...rest }) => rest);
  }

  const remoteDir = resolveRemotePosixPath([folder]);
  if (!remoteDir) return [];

  return withSftp(async (sftp) => {
    let entries: FileInfo[] = [];
    try {
      entries = await sftp.list(remoteDir);
    } catch (err) {
      if (isSftpNotFoundError(err)) return [];
      throw err;
    }

    const items = entries
      .filter((entry) => {
        if (entry.type !== '-') return false;
        const ext = path.posix.extname(entry.name).slice(1).toLowerCase();
        return ALLOWED_UPLOAD_EXTS.has(ext);
      })
      .map((entry) => ({
        name: entry.name,
        url: `/uploads/${folder}/${entry.name}`,
        size: entry.size,
        updatedAt: new Date(entry.modifyTime).toISOString(),
        mtimeMs: entry.modifyTime,
      }));

    items.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return items.map(({ mtimeMs: _m, ...rest }) => rest);
  });
}

export async function saveMediaFile(
  folder: string,
  filename: string,
  bytes: Buffer
): Promise<void> {
  const segments = validateSegments([folder, filename]);
  if (!segments) {
    throw new Error('Invalid upload path.');
  }

  if (!isWhmSftpConfigured()) {
    const targetPath = resolveSafeLocalPath(getLocalUploadsRoot(), segments);
    if (!targetPath) throw new Error('Invalid upload path.');
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, bytes);
    return;
  }

  const remoteDir = resolveRemotePosixPath([folder]);
  const remotePath = resolveRemotePosixPath(segments);
  if (!remoteDir || !remotePath) {
    throw new Error('Invalid remote upload path.');
  }

  await withSftp(async (sftp) => {
    await sftp.mkdir(remoteDir, true);
    await sftp.put(bytes, remotePath);
  });

  await writeCacheFile(segments, bytes);
}

export async function readMediaFile(segments: string[]): Promise<Buffer | null> {
  const clean = validateSegments(segments);
  if (!clean) return null;

  if (!isWhmSftpConfigured()) {
    const localPath = resolveSafeLocalPath(getLocalUploadsRoot(), clean);
    if (!localPath) return null;
    try {
      return await fs.readFile(/*turbopackIgnore: true*/ localPath);
    } catch {
      return null;
    }
  }

  const cachePath = resolveSafeLocalPath(getCacheRoot(), clean);
  if (cachePath) {
    try {
      return await fs.readFile(/*turbopackIgnore: true*/ cachePath);
    } catch {
      // Cache miss; fetch from WHM SFTP
    }
  }

  const remotePath = resolveRemotePosixPath(clean);
  if (!remotePath) return null;

  try {
    const data = await withSftp(async (sftp) => {
      const result = await sftp.get(remotePath);
      return Buffer.isBuffer(result) ? result : Buffer.from(String(result));
    });
    await writeCacheFile(clean, data);
    return data;
  } catch (err) {
    if (!isSftpNotFoundError(err)) {
      throw err;
    }
  }

  // Fallback check for pre-existing local files in public/uploads
  const localFallback = resolveSafeLocalPath(getLocalUploadsRoot(), clean);
  if (localFallback) {
    try {
      return await fs.readFile(/*turbopackIgnore: true*/ localFallback);
    } catch {
      return null;
    }
  }

  return null;
}

export async function deleteMediaFile(segments: string[]): Promise<void> {
  const clean = validateSegments(segments);
  if (!clean) {
    throw new Error('Invalid upload path.');
  }

  if (!isWhmSftpConfigured()) {
    const localPath = resolveSafeLocalPath(getLocalUploadsRoot(), clean);
    if (!localPath) throw new Error('Invalid upload path.');
    await fs.unlink(localPath);
    return;
  }

  const remotePath = resolveRemotePosixPath(clean);
  if (!remotePath) {
    throw new Error('Invalid remote upload path.');
  }

  let deletedRemote = false;
  try {
    await withSftp(async (sftp) => {
      await sftp.delete(remotePath);
    });
    deletedRemote = true;
  } catch (err) {
    if (!isSftpNotFoundError(err)) {
      throw err;
    }
  }

  await removeCacheFile(clean);

  // Also remove local fallback copy if present
  const localPath = resolveSafeLocalPath(getLocalUploadsRoot(), clean);
  let deletedLocal = false;
  if (localPath) {
    try {
      await fs.unlink(localPath);
      deletedLocal = true;
    } catch {
      // ignore if absent locally
    }
  }

  if (!deletedRemote && !deletedLocal) {
    throw new Error('Uploaded file not found.');
  }
}
