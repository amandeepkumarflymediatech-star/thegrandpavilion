import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { isMysqlConfigured } from '@/lib/db';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    mysqlConfigured: isMysqlConfigured(),
  });
}
