'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { TurnstileWidget } from './TurnstileWidget';

export function ContactForm({
  defaultSubject = '',
  variant = 'default',
  heading,
}: {
  defaultSubject?: string;
  variant?: 'default' | 'blogSidebar';
  heading?: string;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState('Warners Bay');
  const [message, setMessage] = useState(
    defaultSubject ? `Inquiry regarding: ${defaultSubject}` : ''
  );
  const [turnstileToken, setTurnstileToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const isSidebar = variant === 'blogSidebar';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, branch, message, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setErrorMsg(data.error || 'Failed to send message.');
        setTurnstileToken('');
        setCaptchaResetKey((k) => k + 1);
        return;
      }
      setStatus('sent');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setTurnstileToken('');
      setCaptchaResetKey((k) => k + 1);
    } catch {
      setStatus('error');
      setErrorMsg('Network error sending message.');
    }
  }

  if (status === 'sent') {
    return (
      <div
        className={`rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center ${
          isSidebar ? 'rounded-[12px]' : ''
        }`}
      >
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h3 className="mt-3 text-xl font-bold text-emerald-900">Message Received!</h3>
        <p className="mt-2 text-sm text-emerald-800">
          Thank you for getting in touch with The Grand Pavilion. Our team will respond shortly.
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="mt-5 rounded-[10px] bg-[#f4a01b] px-5 py-2 text-sm font-semibold text-white"
        >
          Send Another Message
        </button>
      </div>
    );
  }

  if (isSidebar) {
    return (
      <div className="mb-8 rounded-[12px] bg-[#e1e0e0] p-5 sm:p-6">
        <h3 className="pb-6 pt-3 text-center text-[34px] font-semibold leading-none text-black">
          {heading || 'Contact Us'}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="cf-name" className="mb-1 block text-xs font-semibold text-neutral-800">
                Your name*
              </label>
              <input
                id="cf-name"
                type="text"
                required
                placeholder="Your Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#af872f]"
              />
            </div>
            <div>
              <label htmlFor="cf-email" className="mb-1 block text-xs font-semibold text-neutral-800">
                Your email
              </label>
              <input
                id="cf-email"
                type="email"
                required
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#af872f]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-phone" className="mb-1 block text-xs font-semibold text-neutral-800">
              Phone No
            </label>
            <input
              id="cf-phone"
              type="tel"
              placeholder="Phone No *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#af872f]"
            />
          </div>

          <div>
            <label htmlFor="cf-branch" className="mb-1 block text-xs font-semibold text-neutral-800">
              Booking Place*
            </label>
            <select
              id="cf-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#af872f]"
            >
              <option value="Warners Bay">Warners Bay</option>
            </select>
          </div>

          <div>
            <label htmlFor="cf-msg" className="mb-1 block text-xs font-semibold text-neutral-800">
              Your message (optional)
            </label>
            <textarea
              id="cf-msg"
              rows={3}
              placeholder="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#af872f]"
            />
          </div>

          <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

          {status === 'error' && (
            <p className="rounded bg-red-50 p-2.5 text-xs font-medium text-red-700">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="inline-block rounded-[10px] bg-[#f4a01b] px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c79a39] disabled:opacity-60"
          >
            {status === 'submitting' ? 'Sending...' : 'Submit'}
          </button>
          <p className="pt-1 text-[11px] text-neutral-600">
            Protected under our{' '}
            <Link href="/privacy-policy/" className="font-medium text-[#8f6b1e] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-white">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Your name*
          </label>
          <input
            id="cf-name"
            type="text"
            required
            placeholder="Your Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>
        <div>
          <label htmlFor="cf-email" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Your email
          </label>
          <input
            id="cf-email"
            type="email"
            required
            placeholder="Your Email *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>
        <div>
          <label htmlFor="cf-phone" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Phone No
          </label>
          <input
            id="cf-phone"
            type="tel"
            placeholder="Phone No"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          />
        </div>
        <div>
          <label htmlFor="cf-branch" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
            Booking Place*
          </label>
          <select
            id="cf-branch"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="w-full rounded border border-neutral-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
          >
            <option value="Warners Bay">Warners Bay</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cf-msg" className="font-display mb-1 block text-[26px] font-bold text-[#333]">
          Your message (optional)
        </label>
        <textarea
          id="cf-msg"
          rows={4}
          placeholder="How can we help you?"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#c79a39]"
        />
      </div>

      <TurnstileWidget onVerify={setTurnstileToken} resetKey={captchaResetKey} />

      {status === 'error' && (
        <p className="rounded bg-red-50 p-3 text-sm font-medium text-red-700">{errorMsg}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="rounded-[5px] bg-black px-9 py-3 text-base font-bold tracking-wider text-white transition hover:bg-[#af872f] disabled:opacity-60"
        >
          {status === 'submitting' ? 'Sending...' : 'Submit'}
        </button>
        <p className="text-xs text-neutral-500">
          By submitting, you agree to our{' '}
          <Link href="/privacy-policy/" className="font-medium text-[#af872f] underline hover:text-black">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
