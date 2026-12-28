import { getLiveLlmsTxt } from '@/lib/discovery';

export const dynamic = 'force-dynamic';

export async function GET() {
  const content = await getLiveLlmsTxt();
  return new Response(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
