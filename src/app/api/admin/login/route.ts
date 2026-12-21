import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createAdminToken, getAdminPassword } from '@/lib/admin-auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const password = String(body?.password || '');

    if (!password || password !== getAdminPassword()) {
      return NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 });
    }

    const isHttps =
      req.headers.get('x-forwarded-proto') === 'https' ||
      req.url.startsWith('https://');
    const token = createAdminToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: isHttps,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
