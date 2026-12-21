import { getSettingRaw } from './content';

export interface TurnstileConfig {
  siteKey: string;
  secretKey: string;
}

export async function getTurnstileConfig(): Promise<TurnstileConfig> {
  let siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  let secretKey = process.env.TURNSTILE_SECRET_KEY || '';

  const raw = await getSettingRaw('turnstile_config');
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.siteKey) siteKey = String(parsed.siteKey).trim();
      if (parsed.secretKey) secretKey = String(parsed.secretKey).trim();
    } catch {}
  }

  return { siteKey, secretKey };
}

export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp?: string | null
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const { secretKey } = await getTurnstileConfig();

  if (!secretKey) {
    return { ok: true, skipped: true };
  }

  const trimmed = (token || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Please complete the Cloudflare Turnstile security check.',
    };
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', trimmed);
    if (remoteIp) formData.append('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });

    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!data.success) {
      return {
        ok: false,
        error: 'Cloudflare Turnstile verification failed. Please refresh and try again.',
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not verify Cloudflare Turnstile token. Please try again.',
    };
  }
}
