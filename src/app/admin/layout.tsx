import type { Metadata } from 'next';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { isMysqlConfigured } from '@/lib/db';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminLogin } from '@/components/admin/AdminLogin';

export const metadata: Metadata = {
  title: 'Admin Studio | The Grand Pavilion',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLogin />;
  }

  return (
    <AdminShell mysqlConfigured={isMysqlConfigured()}>
      {children}
    </AdminShell>
  );
}
