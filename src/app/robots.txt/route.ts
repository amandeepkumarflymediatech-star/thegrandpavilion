import { getDiscoverySettings } from '@/lib/discovery';

export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = await getDiscoverySettings();
  return new Response(settings.robotsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
