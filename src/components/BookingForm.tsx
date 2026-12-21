'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phone } from 'lucide-react';
import { siteData } from '@/lib/data';
import { TurnstileWidget } from './TurnstileWidget';

const TIME_SLOTS = [
  '05:00pm', '05:15pm', '05:30pm', '05:45pm',
  '06:00pm', '06:15pm', '06:30pm', '06:45pm',
  '07:00pm', '07:15pm', '07:30pm', '07:45pm',
  '08:00pm', '08:15pm', '08:30pm', '08:45pm',
  '09:00pm', '09:15pm', '09:30pm',
];

export function BookingForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('06:30pm');
  const [guests, setGuests] = useState('2');
  const [notes, setNotes] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/book-table/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch: 'Warners Bay',
          name,
          email,
          phone,
          date,
          time,
          guests,
          notes,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit booking.');
        setTurnstileToken('');
        setCaptchaResetKey((k) => k + 1);
        setSubmitting(false);
        return;
      }
      router.push('/thank-you/');
    } catch {
      setError('Network error submitting booking. Please call us directly.');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3 text-xs text-neutral-600">
        <span>Warners Bay — {siteData.branch.address}</span>
        <a
          href={`tel:${siteData.branch.phones[0]}`}
          className="inline-flex items-center gap-1 font-bold text-[#006400] hover:underline"
        >
          <Phone className="h-3.5 w-3.5" /> Helpline: {siteData.branch.phones[0]}
        </a>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="bk-name" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Your name*
          </label>
          <input
            id="bk-name"
            type="text"
            required
            placeholder="Your Name*"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>

        <div>
          <label htmlFor="bk-email" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Your email*
          </label>
          <input
            id="bk-email"
            type="email"
            required
            placeholder="Your Email*"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>

        <div>
          <label htmlFor="bk-phone" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Phone No*
          </label>
          <input
            id="bk-phone"
            type="tel"
            required
            placeholder="Phone No*"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>

        <div>
          <label htmlFor="bk-date" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Booking Date*
          </label>
          <input
            id="bk-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>

        <div>
          <label htmlFor="bk-time" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Booking Timing*
          </label>
          <select
            id="bk-time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full rounded border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          >
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="bk-guests" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            No of Guests*
          </label>
          <input
            id="bk-guests"
            type="number"
            min={1}
            max={40}
            required
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="bk-notes" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
          Your message (optional)
        </label>
        <textarea
          id="bk-notes"
          rows={3}
          placeholder="Dietary requirements, high chair, celebration notes..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
        />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

      {error && <p className="rounded bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}

      <div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-[5px] bg-black px-9 py-3 text-base font-bold tracking-wider text-white transition hover:bg-[#af872f] disabled:opacity-60"
        >
          {submitting ? 'Confirming Reservation...' : 'Confirm Booking'}
        </button>
      </div>
    </form>
  );
}
