import path from 'node:path';
import { readMediaFile } from '@/lib/media-storage';

export const dynamic = 'force-dynamic';

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new Response('Not found', { status: 404 });
  }

  if (
    segments.some(
      (seg) => !seg || seg === '.' || seg === '..' || seg.includes('/') || seg.includes('\\')
    )
  ) {
    return new Response('Forbidden', { status: 403 });
  }

  try {
    const data = await readMediaFile(segments);
    if (!data) {
      return new Response('Not found', { status: 404 });
    }

    const ext = path.extname(segments[segments.length - 1]).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || 'application/octet-stream';

    return new Response(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
