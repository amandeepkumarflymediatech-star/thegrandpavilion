import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  authenticateAdminCredentials,
  checkLoginRateLimit,
  clearLoginAttempts,
  createAdminToken,
  createChallengeToken,
  getAdminAccounts,
  getDefaultAdminUsername,
  recordFailedLoginAttempt,
  verifyChallengeToken,
  verifyTotpCode,
} from '@/lib/admin-auth';

function getClientKey(req: Request, username: string): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = req.headers.get('x-real-ip')?.trim();
  const ip = forwarded || realIp || 'local';
  return `${ip}::${(username || 'default').toLowerCase()}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const challengeToken = body?.challengeToken ? String(body.challengeToken) : '';
    const totpCode = body?.totpCode ? String(body.totpCode) : '';
    const username = String(body?.username || getDefaultAdminUsername()).trim().toLowerCase();
    const password = String(body?.password || '');

    const clientKey = getClientKey(req, username);
    const rate = checkLoginRateLimit(clientKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        }
      );
    }

    const isHttps =
      req.headers.get('x-forwarded-proto') === 'https' ||
      req.url.startsWith('https://');

    // Step 2: Verify TOTP Two-Factor Code
    if (challengeToken) {
      const challenge = verifyChallengeToken(challengeToken);
      if (!challenge) {
        return NextResponse.json(
          { error: 'Verification session expired. Please sign in again.' },
          { status: 401 }
        );
      }

      const challengeKey = getClientKey(req, challenge.username);
      const challengeRate = checkLoginRateLimit(challengeKey);
      if (!challengeRate.allowed) {
        return NextResponse.json(
          {
            error: `Too many failed verification attempts. Try again in ${Math.ceil(
              challengeRate.retryAfterSeconds / 60
            )} minute(s).`,
            retryAfterSeconds: challengeRate.retryAfterSeconds,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(challengeRate.retryAfterSeconds) },
          }
        );
      }

      const accounts = await getAdminAccounts();
      const matchedAccount = accounts.find(
        (u) => u.username.toLowerCase() === challenge.username.toLowerCase()
      );
      const totpSecret = matchedAccount?.totpSecret || process.env.ADMIN_TOTP_SECRET || '';

      if (!totpSecret || !verifyTotpCode(totpSecret, totpCode)) {
        const fail = recordFailedLoginAttempt(challengeKey);
        return NextResponse.json(
          {
            error: fail.locked
              ? `Too many failed verification attempts. Locked for 15 minutes.`
              : `Invalid 6-digit verification code (${fail.remainingAttempts} attempt(s) remaining).`,
          },
          { status: fail.locked ? 429 : 401 }
        );
      }

      clearLoginAttempts(challengeKey);
      const token = createAdminToken(undefined, challenge.username, challenge.role);
      const res = NextResponse.json({ ok: true, username: challenge.username, role: challenge.role });
      res.cookies.set(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
        secure: isHttps,
      });
      return res;
    }

    // Step 1: Verify Username & Password
    const auth = await authenticateAdminCredentials(username, password);
    if (!auth.ok) {
      const fail = recordFailedLoginAttempt(clientKey);
      return NextResponse.json(
        {
          error: fail.locked
            ? 'Too many failed login attempts. Account locked for 15 minutes.'
            : `Invalid username or password (${fail.remainingAttempts} attempt(s) remaining).`,
          remainingAttempts: fail.remainingAttempts,
        },
        {
          status: fail.locked ? 429 : 401,
          ...(fail.locked ? { headers: { 'Retry-After': String(fail.retryAfterSeconds) } } : {}),
        }
      );
    }

    if (auth.totpEnabled && auth.totpSecret) {
      const nextChallenge = createChallengeToken(auth.username, auth.role);
      return NextResponse.json({
        ok: false,
        requiresTwoFactor: true,
        challengeToken: nextChallenge,
        username: auth.username,
      });
    }

    clearLoginAttempts(clientKey);
    const token = createAdminToken(undefined, auth.username, auth.role);
    const res = NextResponse.json({ ok: true, username: auth.username, role: auth.role });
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
