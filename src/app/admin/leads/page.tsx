'use client';

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import { Pagination } from '@/components/admin/Pagination';

interface BookingRow {
  id: number;
  branch: string;
  name: string;
  email: string;
  phone: string;
  booking_date: string;
  booking_time: string;
  guests: number;
  notes: string | null;
  email_sent: number;
  status: string;
  created_at: string;
}

interface InquiryRow {
  id: number;
  branch: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  email_sent: number;
  status: string;
  created_at: string;
}

export default function AdminLeadsPage() {
  const [tab, setTab] = useState<'bookings' | 'inquiries'>('bookings');
  const [query, setQuery] = useState('');
  const [bookingPage, setBookingPage] = useState(1);
  const [inquiryPage, setInquiryPage] = useState(1);

  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/leads/');
      if (res.ok) {
        const d = await res.json();
        setBookings(d.bookings || []);
        setInquiries(d.inquiries || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  async function updateStatus(type: 'booking' | 'inquiry', id: number, status: string) {
    const res = await fetch('/api/admin/leads/', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, status }),
    });
    if (res.ok) {
      notify('ok', `Updated #${id} status to ${status}`);
      await loadLeads();
    } else {
      notify('err', 'Failed to update status');
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-neutral-500">Loading bookings &amp; inquiries...</p>;
  }

  const perPage = 6;
  const filteredBookings = bookings.filter(
    (b) =>
      !query.trim() ||
      b.name.toLowerCase().includes(query.toLowerCase()) ||
      b.email.toLowerCase().includes(query.toLowerCase()) ||
      b.phone.toLowerCase().includes(query.toLowerCase())
  );
  const pagedBookings = filteredBookings.slice((bookingPage - 1) * perPage, bookingPage * perPage);

  const filteredInquiries = inquiries.filter(
    (i) =>
      !query.trim() ||
      i.name.toLowerCase().includes(query.toLowerCase()) ||
      i.email.toLowerCase().includes(query.toLowerCase()) ||
      (i.message || '').toLowerCase().includes(query.toLowerCase())
  );
  const pagedInquiries = filteredInquiries.slice((inquiryPage - 1) * perPage, inquiryPage * perPage);

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            toast.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {toast.text}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              tab === 'bookings' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            Table Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('inquiries')}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider ${
              tab === 'inquiries' ? 'bg-[#af872f] text-white' : 'border border-neutral-200 bg-white text-neutral-700'
            }`}
          >
            Inquiries ({inquiries.length})
          </button>
        </div>

        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setBookingPage(1);
              setInquiryPage(1);
            }}
            placeholder="Search name, email, phone..."
            className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#af872f]"
          />
        </div>
      </div>

      {tab === 'bookings' ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-5">
          {filteredBookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-500">No table bookings recorded in MySQL yet.</p>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {pagedBookings.map((b) => (
                  <div key={b.id} className="rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900">#{b.id} • {b.name}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {b.guests} guests
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-neutral-600">{b.email} • {b.phone}</p>
                    <p className="mt-1 text-xs font-semibold text-[#af872f]">
                      {String(b.booking_date).slice(0, 10)} at {b.booking_time}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-neutral-200 pt-2">
                      <span className="text-xs text-neutral-500">Email: {b.email_sent ? 'Sent' : 'Pending'}</span>
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus('booking', b.id, e.target.value)}
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block">
                <table className="w-full table-fixed text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                      <th className="w-[10%] py-2.5 pr-2">ID</th>
                      <th className="w-[30%] py-2.5 pr-2">Customer</th>
                      <th className="w-[22%] py-2.5 pr-2">Date &amp; Time</th>
                      <th className="w-[10%] py-2.5 pr-2">Guests</th>
                      <th className="w-[12%] py-2.5 pr-2">Email</th>
                      <th className="w-[16%] py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {pagedBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2.5 pr-2 font-mono text-xs">#{b.id}</td>
                        <td className="py-2.5 pr-2">
                          <div className="truncate font-semibold">{b.name}</div>
                          <div className="truncate text-xs text-neutral-500">{b.email} • {b.phone}</div>
                        </td>
                        <td className="py-2.5 pr-2 text-xs">{String(b.booking_date).slice(0, 10)} at {b.booking_time}</td>
                        <td className="py-2.5 pr-2">{b.guests}</td>
                        <td className="py-2.5 pr-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.email_sent ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {b.email_sent ? 'Sent' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <select
                            value={b.status}
                            onChange={(e) => updateStatus('booking', b.id, e.target.value)}
                            className="rounded-lg border border-neutral-300 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={bookingPage}
                totalItems={filteredBookings.length}
                perPage={perPage}
                onPageChange={setBookingPage}
                label="bookings"
              />
            </>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:p-5">
          {filteredInquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-neutral-500">No inquiries recorded in MySQL yet.</p>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {pagedInquiries.map((inq) => (
                  <div key={inq.id} className="rounded-xl border border-neutral-200 bg-[#fcfaf5] p-3.5 text-sm">
                    <div className="font-bold text-neutral-900">#{inq.id} • {inq.name}</div>
                    <p className="text-xs text-neutral-500">{inq.email} {inq.phone ? `• ${inq.phone}` : ''}</p>
                    <p className="mt-1.5 line-clamp-3 text-xs text-neutral-700">{inq.message || '—'}</p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-neutral-200 pt-2">
                      <span className="text-xs text-neutral-500">Email: {inq.email_sent ? 'Sent' : 'Pending'}</span>
                      <select
                        value={inq.status}
                        onChange={(e) => updateStatus('inquiry', inq.id, e.target.value)}
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block">
                <table className="w-full table-fixed text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                      <th className="w-[10%] py-2.5 pr-2">ID</th>
                      <th className="w-[28%] py-2.5 pr-2">Customer</th>
                      <th className="w-[34%] py-2.5 pr-2">Message</th>
                      <th className="w-[12%] py-2.5 pr-2">Email</th>
                      <th className="w-[16%] py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {pagedInquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td className="py-2.5 pr-2 font-mono text-xs">#{inq.id}</td>
                        <td className="py-2.5 pr-2">
                          <div className="truncate font-semibold">{inq.name}</div>
                          <div className="truncate text-xs text-neutral-500">{inq.email}</div>
                        </td>
                        <td className="truncate py-2.5 pr-2 text-xs text-neutral-700">{inq.message || '—'}</td>
                        <td className="py-2.5 pr-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${inq.email_sent ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {inq.email_sent ? 'Sent' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <select
                            value={inq.status}
                            onChange={(e) => updateStatus('inquiry', inq.id, e.target.value)}
                            className="rounded-lg border border-neutral-300 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="new">New</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={inquiryPage}
                totalItems={filteredInquiries.length}
                perPage={perPage}
                onPageChange={setInquiryPage}
                label="inquiries"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
