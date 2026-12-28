import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  buildOtpAuthUri,
  generateTotpSecret,
  getAdminAccounts,
  getCurrentAdminSession,
  hashPassword,
  saveAdminAccounts,
  verifyTotpCode,
  type AdminUserRecord,
} from '@/lib/admin-auth';

export async function GET() {
  const session = await getCurrentAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const accounts = await getAdminAccounts();
  return NextResponse.json({
    currentUser: session.username,
    currentRole: session.role,
    accounts: accounts.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      role: u.role,
      totpEnabled: Boolean(u.totpEnabled && u.totpSecret),
      createdAt: u.createdAt,
    })),
  });
}

export async function POST(req: Request) {
  const session = await getCurrentAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body?.action || 'create');
    const accounts = await getAdminAccounts();

    if (action === 'generate_totp') {
      const targetUser = String(body?.username || session.username || 'admin').trim().toLowerCase();
      const secret = generateTotpSecret();
      const uri = buildOtpAuthUri(targetUser, secret);
      return NextResponse.json({ secret, uri, username: targetUser });
    }

    if (action === 'enable_totp') {
      const username = String(body?.username || session.username || '').trim().toLowerCase();
      const secret = String(body?.secret || '').trim();
      const code = String(body?.code || '').trim();

      if (!verifyTotpCode(secret, code)) {
        return NextResponse.json(
          { error: 'Verification code did not match that secret. Check your authenticator app.' },
          { status: 400 }
        );
      }

      const idx = accounts.findIndex((u) => u.username.toLowerCase() === username);
      if (idx === -1) {
        return NextResponse.json(
          { error: 'Create an individual user account first before enabling 2FA.' },
          { status: 400 }
        );
      }

      accounts[idx] = {
        ...accounts[idx],
        totpSecret: secret,
        totpEnabled: true,
      };
      await saveAdminAccounts(accounts);
      return NextResponse.json({ ok: true });
    }

    if (action === 'disable_totp') {
      const username = String(body?.username || '').trim().toLowerCase();
      const idx = accounts.findIndex((u) => u.username.toLowerCase() === username);
      if (idx >= 0) {
        accounts[idx] = { ...accounts[idx], totpEnabled: false, totpSecret: undefined };
        await saveAdminAccounts(accounts);
      }
      return NextResponse.json({ ok: true });
    }

    // Create individual account
    const username = String(body?.username || '').trim().toLowerCase();
    const displayName = String(body?.displayName || username).trim();
    const password = String(body?.password || '');
    const role: 'owner' | 'editor' = body?.role === 'owner' ? 'owner' : 'editor';

    if (!username || username.length < 3) {
      return NextResponse.json({ error: 'Username must be at least 3 characters.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }
    if (accounts.some((u) => u.username.toLowerCase() === username)) {
      return NextResponse.json({ error: `Account "${username}" already exists.` }, { status: 409 });
    }

    const record: AdminUserRecord = {
      id: crypto.randomUUID(),
      username,
      displayName,
      role,
      passwordHash: hashPassword(password),
      totpEnabled: false,
      createdAt: new Date().toISOString(),
    };

    accounts.push(record);
    await saveAdminAccounts(accounts);

    return NextResponse.json({
      ok: true,
      account: {
        id: record.id,
        username: record.username,
        displayName: record.displayName,
        role: record.role,
        totpEnabled: false,
        createdAt: record.createdAt,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Security operation failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await getCurrentAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const id = url.searchParams.get('id') || '';
  const accounts = await getAdminAccounts();
  const target = accounts.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
  }
  if (target.username.toLowerCase() === String(session.username || '').toLowerCase()) {
    return NextResponse.json({ error: 'Cannot delete the currently signed-in account.' }, { status: 400 });
  }

  await saveAdminAccounts(accounts.filter((u) => u.id !== id));
  return NextResponse.json({ ok: true });
}
