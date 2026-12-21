import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { isAdminAuthenticated } from '@/lib/admin-auth';

const ALLOWED_FOLDERS = new Set(['og', 'blog', 'pages', 'general']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

const ALLOWED_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif']);

function sanitizeFolder(input?: string | null): string {
  const clean = String(input || 'og').trim().toLowerCase();
  return ALLOWED_FOLDERS.has(clean) ? clean : 'og';
}

function sanitizeBaseName(filename: string): string {
  const rawBase = filename.replace(/\.[^/.]+$/, '');
  const slug = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return slug || 'og-image';
}

function getUploadsRoot() {
  return path.join(process.cwd(), 'public', 'uploads');
}

export async function GET(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const folder = sanitizeFolder(url.searchParams.get('folder'));
    const dir = path.join(getUploadsRoot(), folder);

    let entries: string[] = [];
    try {
      entries = await fs.readdir(dir);
    } catch {
      return NextResponse.json({ folder, files: [] });
    }

    const items = await Promise.all(
      entries
        .filter((name) => {
          const ext = path.extname(name).slice(1).toLowerCase();
          return ALLOWED_EXTS.has(ext);
        })
        .map(async (name) => {
          const full = path.join(dir, name);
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
    return NextResponse.json({
      folder,
      files: items.map(({ mtimeMs: _m, ...rest }) => rest),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list uploads';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const folder = sanitizeFolder(
      typeof formData.get('folder') === 'string' ? String(formData.get('folder')) : 'og'
    );

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'Uploaded file is empty.' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Image size exceeds the 5 MB limit.' },
        { status: 400 }
      );
    }

    const rawExt = path.extname(file.name || '').slice(1).toLowerCase();
    const mimeExt = MIME_TO_EXT[file.type.toLowerCase()];
    const ext = mimeExt || (ALLOWED_EXTS.has(rawExt) ? (rawExt === 'jpeg' ? 'jpg' : rawExt) : '');

    if (!ext || !ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: 'Unsupported image format. Please upload PNG, JPG, WEBP, GIF, or AVIF.' },
        { status: 400 }
      );
    }

    const baseName = sanitizeBaseName(file.name || 'image');
    const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const filename = `${baseName}-${uniqueSuffix}.${ext}`;

    const targetDir = path.join(getUploadsRoot(), folder);
    await fs.mkdir(targetDir, { recursive: true });
    const targetPath = path.join(targetDir, filename);

    const bytes = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(targetPath, bytes);

    return NextResponse.json({
      ok: true,
      url: `/uploads/${folder}/${filename}`,
      filename,
      folder,
      size: file.size,
      contentType: file.type || `image/${ext}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to upload image.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const targetUrl = String(url.searchParams.get('url') || '').trim();
    if (!targetUrl.startsWith('/uploads/')) {
      return NextResponse.json({ error: 'Invalid upload path.' }, { status: 400 });
    }

    const relative = targetUrl.replace(/^\/uploads\//, '');
    const uploadsRoot = path.resolve(getUploadsRoot());
    const resolvedTarget = path.resolve(uploadsRoot, relative);

    if (!resolvedTarget.startsWith(uploadsRoot + path.sep)) {
      return NextResponse.json({ error: 'Invalid upload path.' }, { status: 400 });
    }

    await fs.unlink(resolvedTarget);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete uploaded image.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
