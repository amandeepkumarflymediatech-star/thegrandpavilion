'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Files,
  UtensilsCrossed,
  CalendarCheck,
  Code2,
  Plus,
} from 'lucide-react';
import { Pagination } from '@/components/admin/Pagination';

interface OverviewData {
  mysqlConfigured: boolean;
  counts: {
    posts: number;
    pages: number;
    menuCategories: number;
    menuItems: number;
    bookings: number;
    inquiries: number;
    hasHeaderScripts: boolean;
    hasFooterScripts: boolean;
  };
  recentPosts: Array<{ id: number; slug: string; title: string; date: string }>;
  recentBookings: Array<{
    id: number;
    name: string;
    booking_date: string;
    booking_time: string;
    guests: number;
    status: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [postPage, setPostPage] = useState(1);
  const [bookingPage, setBookingPage] = useState(1);

  useEffect(() => {
    fetch('/api/admin/overview/')
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl border border-neutral-200 bg-white p-5" />
        ))}
      </div>
    );
  }

  const c = data?.counts;
  const recentPosts = data?.recentPosts || [];
  const recentBookings = data?.recentBookings || [];

  const pagedPosts = recentPosts.slice((postPage - 1) * 4, postPage * 4);
  const pagedBookings = recentBookings.slice((bookingPage - 1) * 4, bookingPage * 4);

  const stats = [
    { label: 'Blog Posts', value: c?.posts ?? 0, href: '/admin/posts/', icon: FileText, color: 'text-amber-700 bg-amber-100' },
    { label: 'Site Pages', value: c?.pages ?? 0, href: '/admin/pages/', icon: Files, color: 'text-indigo-700 bg-indigo-100' },
    { label: 'Menu Dishes', value: c?.menuItems ?? 0, href: '/admin/menu/', icon: UtensilsCrossed, color: 'text-emerald-700 bg-emerald-100' },
    { label: 'Table Bookings', value: c?.bookings ?? 0, href: '/admin/leads/', icon: CalendarCheck, color: 'text-rose-700 bg-rose-100' },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Welcome Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#191919] via-[#241e14] to-[#191919] p-5 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#e0b85c]">Welcome Back</p>
          <h2 className="mt-0.5 text-lg font-bold sm:text-xl">The Grand Pavilion Control Center</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/posts/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#af872f] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#c79a39]"
          >
            <Plus className="h-3.5 w-3.5" /> New Post
          </Link>
          <Link
            href="/admin/scripts/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-[#e0b85c]"
          >
            <Code2 className="h-3.5 w-3.5" /> Global Scripts
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="flex items-center justify-between rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-xs transition hover:border-[#af872f]"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{s.label}</p>
                <p className="mt-1 text-2xl font-extrabold text-neutral-900">{s.value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Paginated Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-neutral-900">Latest Blog Posts</h3>
            <Link href="/admin/posts/" className="text-xs font-semibold text-[#af872f] hover:underline">
              Manage all →
            </Link>
          </div>
          <ul className="divide-y divide-neutral-100 text-sm">
            {pagedPosts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-neutral-900">{p.title}</p>
                  <p className="truncate text-xs text-neutral-500">/{p.slug}/</p>
                </div>
                <span className="shrink-0 text-xs text-neutral-400">
                  {new Date(p.date).toLocaleDateString('en-AU')}
                </span>
              </li>
            ))}
          </ul>
          <Pagination
            page={postPage}
            totalItems={recentPosts.length}
            perPage={4}
            onPageChange={setPostPage}
            label="posts"
          />
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-neutral-900">Recent Bookings</h3>
            <Link href="/admin/leads/" className="text-xs font-semibold text-[#af872f] hover:underline">
              Manage all →
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-500">
              No table bookings in MySQL yet.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-neutral-100 text-sm">
                {pagedBookings.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="font-medium text-neutral-900">{b.name} ({b.guests} guests)</p>
                      <p className="text-xs text-neutral-500">
                        {String(b.booking_date).slice(0, 10)} at {b.booking_time}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-900">
                      {b.status}
                    </span>
                  </li>
                ))}
              </ul>
              <Pagination
                page={bookingPage}
                totalItems={recentBookings.length}
                perPage={4}
                onPageChange={setBookingPage}
                label="bookings"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
