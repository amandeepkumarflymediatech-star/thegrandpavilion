import { NextResponse } from 'next/server';
import { getTurnstileConfig } from '@/lib/turnstile';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { siteKey } = await getTurnstileConfig();
  return NextResponse.json({
    enabled: Boolean(siteKey),
    siteKey: siteKey || null,
  });
}
