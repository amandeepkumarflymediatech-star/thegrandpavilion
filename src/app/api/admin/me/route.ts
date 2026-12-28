import { NextResponse } from 'next/server';
import { getCurrentAdminSession } from '@/lib/admin-auth';
import { isMysqlConfigured } from '@/lib/db';

export async function GET() {
  const session = await getCurrentAdminSession();
  return NextResponse.json({
    authenticated: session.authenticated,
    ...(session.authenticated ? { username: session.username, role: session.role } : {}),
    mysqlConfigured: isMysqlConfigured(),
  });
}
