'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  Files,
  UtensilsCrossed,
  Sparkles,
  Globe,
  Code2,
  CalendarCheck,
  Settings,
  Menu,
  X,
  ExternalLink,
  LogOut,
  Database,
  AlertTriangle,
  Bot,
  HelpCircle,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/admin/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/posts/', label: 'Blog Posts', icon: FileText },
  { href: '/admin/pages/', label: 'All Pages', icon: Files },
  { href: '/admin/menu/', label: 'Menu Manager', icon: UtensilsCrossed },
  { href: '/admin/faqs/', label: 'FAQs', icon: HelpCircle },
  { href: '/admin/sections/', label: 'Home, Catering & Offers', icon: Sparkles },
  { href: '/admin/seo/', label: 'SEO Manager', icon: Globe },
  { href: '/admin/discovery/', label: 'Sitemap, Robots & llms.txt', icon: Bot },
  { href: '/admin/scripts/', label: 'Header & Footer Scripts', icon: Code2 },
  { href: '/admin/leads/', label: 'Bookings & Inquiries', icon: CalendarCheck },
  { href: '/admin/settings/', label: 'Site Settings', icon: Settings },
];

function normalizePath(path?: string | null): string {
  if (!path) return '/';
  return path.endsWith('/') ? path : `${path}/`;
}

export function AdminShell({
  mysqlConfigured,
  children,
}: {
  mysqlConfigured: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const normPath = normalizePath(pathname);
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close mobile/tablet drawer on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const activeItem =
    NAV_ITEMS.find((item) =>
      item.exact ? normPath === item.href : normPath.startsWith(item.href)
    ) || NAV_ITEMS[0];

  async function handleLogout() {
    await fetch('/api/admin/logout/', { method: 'POST' });
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full w-full flex-col justify-between bg-[#121212] text-neutral-200">
      <div>
        {/* Brand Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <Link href="/admin/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#af872f] text-sm font-bold text-white">
              GP
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight text-white">
                Grand Pavilion
              </div>
              <div className="truncate text-[11px] font-medium text-[#e0b85c]">
                Admin Studio
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-0.5 px-2.5 py-2.5" aria-label="Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? normPath === item.href
              : normPath.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#af872f] text-white shadow-sm'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#e0b85c]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Status & Sign Out */}
      <div className="shrink-0 space-y-2 border-t border-white/10 p-2.5">
        <div
          className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium ${
            mysqlConfigured
              ? 'bg-emerald-500/10 text-emerald-300'
              : 'bg-amber-500/10 text-amber-300'
          }`}
        >
          <Database className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {mysqlConfigured ? 'MySQL Connected' : 'Local Store Mode'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-200 transition hover:border-red-500/40 hover:bg-red-500/20 hover:text-red-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#f6f4ef] text-neutral-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-neutral-800 bg-[#121212] lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet Slide-over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-dvh w-72 max-w-[85vw] bg-[#121212] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-amber-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-bold text-neutral-900 sm:text-lg">
              {activeItem.label}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#8f6b1e] transition hover:bg-amber-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Live Site</span>
              <span className="sm:hidden">Site</span>
            </Link>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6">
          {!mysqlConfigured && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <strong>Local Storage Mode active.</strong> All CRUD edits work immediately; configure{' '}
                <code>MYSQL_HOST</code>, <code>MYSQL_USER</code>, <code>MYSQL_PASSWORD</code>, and{' '}
                <code>MYSQL_DATABASE</code> in <code>.env.local</code> anytime to switch to MySQL.
              </div>
            </div>
          )}
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
