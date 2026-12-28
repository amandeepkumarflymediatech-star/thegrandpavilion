'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { cateringData } from '@/lib/data';
import { TurnstileWidget } from './TurnstileWidget';

const VEG_STARTERS = [
  'Veg Samosa',
  'Cut Mirchi',
  'Onion Pakora',
  'Hara Bhara Kabab',
  'Veg Spring Roll',
  'Paneer 65 / Manchurian',
  'Mushroom 65 / Manchurian',
  'Aloo Tikki Chat / Samosa Chat',
  'Veg Manchurian / Chilli',
  'Baby Corn Fry / Manchurian',
  'Paneer Fingers',
  'Paneer Tikka / Malai Paneer',
];

const NON_VEG_STARTERS = [
  'Tandoori Chicken',
  'Pavilion Chicken Tikka',
  'Chicken Malai Kabab',
  'Pachimirchi Chicken Kabab',
  'Pavilion Chicken Pakoda',
  'Chicken Chilli / Manchurian',
  'Pavilion Chicken 65',
  'Chicken Lollipops',
  'Mutton Seekh Kabab',
  'Apollo Fish',
  'Vanjarm Fish Fry',
  'Boneless Fish Fry',
];

const CATERING_BADGES = [
  '+ Halal',
  '+ 100% Vegetable Oil',
  '+ All Dietary Needs Catered',
  '+ Add a Drinks Package',
];

export function CateringClient({
  catering = cateringData,
}: {
  catering?: typeof cateringData;
}) {
  const pkgOptions = catering.packages.map((p) => `${p.name} (${p.price} / person)`);
  const [selectedPkg, setSelectedPkg] = useState<string>(pkgOptions[0] || 'Classic ($24.99 / person)');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setErrorMsg('');
    try {
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          branch: 'Warners Bay',
          message: `[Catering Package: ${selectedPkg}]\n${message}`,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setErrorMsg(data.error || 'Failed to submit catering enquiry.');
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
      setErrorMsg('Network error submitting enquiry.');
    }
  }

  return (
    <section
      className="w-full bg-[#f8f1e1] px-5 py-16 text-[#1c1204] sm:py-20"
      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
      aria-label="Catering Menu and Packages"
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Architectural Editorial Header */}
        <header className="mb-9 text-center">
          <div className="mb-1.5 flex items-center justify-center gap-3.5 text-[13px] font-bold uppercase tracking-[5px] text-[#1c1204]">
            <span className="h-px w-9 bg-[#1c1204]/45 sm:w-[90px]" />
            <span>The Grand</span>
            <span className="h-px w-9 bg-[#1c1204]/45 sm:w-[90px]" />
          </div>
          <h2 className="text-[36px] font-bold uppercase leading-[1.05] tracking-[5px] text-[#1c1204] sm:text-[58px]">
            {catering.title || 'Pavilion'}
          </h2>
          <p className="font-display my-2 text-[28px] font-normal leading-tight text-[#2c1b06] sm:text-[40px]">
            {catering.subtitle || 'Introducing Our'}
          </p>
          <h3 className="text-[24px] font-bold uppercase leading-tight tracking-[2px] text-[#1c1204] sm:text-[38px]">
            Catering Menu &amp; Packages
          </h3>
          <p className="font-display mt-2.5 text-[22px] text-[#2c1b06] sm:text-[30px]">
            For family gatherings, birthdays &amp; celebrations · Minimum 30 guests
          </p>
          <div className="my-6 flex items-center justify-center gap-3 text-sm text-[#1c1204]">
            <span className="h-px max-w-[460px] flex-1 bg-[#1c1204]/35" />
            <span>✦</span>
            <span className="h-px max-w-[460px] flex-1 bg-[#1c1204]/35" />
          </div>
        </header>

        {/* Catering Packages Grid */}
        <h3 className="mb-6 text-center text-[20px] font-bold uppercase tracking-[4px] text-[#1c1204] sm:text-[26px]">
          Catering Packages
        </h3>

        <div className="grid grid-cols-1 border-b-2 border-t-2 border-[#1c1204] sm:grid-cols-2 lg:grid-cols-4">
          {catering.packages.map((pkg, idx) => {
            const isFeatured = pkg.featured || pkg.name.toLowerCase() === 'royal';
            const pkgLabel = `${pkg.name} (${pkg.price} / person)`;
            return (
              <article
                key={pkg.name}
                className={`flex flex-col border-b border-[#1c1204]/35 px-5 py-7 text-center sm:border-r lg:border-b-0 ${
                  idx === catering.packages.length - 1 ? 'lg:border-r-0' : ''
                } ${isFeatured ? 'bg-[#1c1204]/[0.09]' : 'bg-transparent'}`}
              >
                <h4 className="mb-1.5 text-[15px] font-bold uppercase tracking-[2.5px] text-[#1c1204]">
                  {pkg.name}
                </h4>
                <p className="text-[32px] font-bold leading-tight text-[#1c1204] sm:text-[40px]">
                  {pkg.price}
                </p>
                <p className="mb-4 mt-1 border-b border-[#1c1204]/35 pb-3 text-[11px] font-semibold uppercase tracking-[2px] text-[#2c1b06]">
                  {pkg.per}
                </p>

                <ul className="mb-6 flex flex-col gap-3.5 text-[14px] leading-snug text-[#2c1b06]">
                  {pkg.rows.map((r, i) => (
                    <li key={i}>
                      <strong className="block text-[15px] uppercase tracking-[1px] text-[#1c1204]">
                        {r.label}
                      </strong>
                      {r.detail && <span>{r.detail}</span>}
                    </li>
                  ))}
                </ul>

                <a
                  href="#gp-catering-contact"
                  onClick={() => setSelectedPkg(pkgLabel)}
                  className="mt-auto inline-block border-2 border-[#1c1204] px-4 py-2.5 text-xs font-bold uppercase tracking-[2px] text-[#1c1204] transition-colors hover:bg-[#1c1204] hover:text-[#f8f1e1]"
                >
                  Contact Us
                </a>
              </article>
            );
          })}
        </div>

        <p className="mt-6 text-center text-[15px] leading-relaxed text-[#1c1204]">
          <strong>Every package includes:</strong> Bread basket · White rice · Mirchi ka salan · Raita
          <br />
          Grand &amp; Royal also include Pappadums
        </p>

        <div className="my-7 flex items-center justify-center gap-3 text-sm text-[#1c1204]">
          <span className="h-px max-w-[460px] flex-1 bg-[#1c1204]/35" />
          <span>✦</span>
          <span className="h-px max-w-[460px] flex-1 bg-[#1c1204]/35" />
        </div>

        {/* Choose Your Starters */}
        <div className="pt-2">
          <h3 className="mb-6 text-center text-[20px] font-bold uppercase tracking-[4px] text-[#1c1204] sm:text-[26px]">
            Choose Your Starters
          </h3>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
            {/* Veg */}
            <div>
              <h4 className="mb-4 flex items-center gap-2.5 border-b-2 border-[#1c1204] pb-2.5 text-[17px] font-bold uppercase tracking-[2.5px] text-[#1c1204]">
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center border-2 border-[#1d7a36] bg-white">
                  <span className="h-2 w-2 rounded-full bg-[#1d7a36]" />
                </span>
                Veg
              </h4>
              <ul className="space-y-2">
                {VEG_STARTERS.map((item) => (
                  <li key={item} className="relative pl-5 text-[16px] font-medium text-[#1c1204]">
                    <span className="absolute left-0 top-0.5 text-[11px]">✦</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Non-Veg */}
            <div>
              <h4 className="mb-4 flex items-center gap-2.5 border-b-2 border-[#1c1204] pb-2.5 text-[17px] font-bold uppercase tracking-[2.5px] text-[#1c1204]">
                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center border-2 border-[#b52b1d] bg-white">
                  <span className="h-2 w-2 rounded-full bg-[#b52b1d]" />
                </span>
                Non-Veg
              </h4>
              <ul className="space-y-2">
                {NON_VEG_STARTERS.map((item) => (
                  <li key={item} className="relative pl-5 text-[16px] font-medium text-[#1c1204]">
                    <span className="absolute left-0 top-0.5 text-[11px]">✦</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Dietary Badges */}
        <div className="my-9 flex flex-wrap justify-center gap-3">
          {CATERING_BADGES.map((b) => (
            <span
              key={b}
              className="border border-[#1c1204] px-4 py-2 text-[13px] font-bold tracking-wide text-[#1c1204]"
            >
              {b}
            </span>
          ))}
        </div>

        {/* Catering Enquiry Form */}
        <div id="gp-catering-contact" className="scroll-mt-24 border-t-2 border-[#1c1204] pt-9 pb-10">
          <h3 className="mb-3 text-center text-[20px] font-bold uppercase tracking-[4px] text-[#1c1204] sm:text-[26px]">
            Catering Enquiry
          </h3>
          <p className="mb-7 text-center text-[15px] text-[#2c1b06]">
            Select your package and share your event details below.
          </p>

          {status === 'sent' ? (
            <div className="mx-auto max-w-2xl border border-[#1c1204] bg-white/75 p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#1d7a36]" />
              <h4 className="mt-3 text-xl font-bold text-[#1c1204]">Enquiry Received!</h4>
              <p className="mt-2 text-sm text-[#2c1b06]">
                Thank you for contacting The Grand Pavilion Catering team. We will get back to you shortly.
              </p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-5 border-2 border-[#1c1204] bg-[#1c1204] px-6 py-2.5 text-xs font-bold uppercase tracking-[2px] text-[#f8f1e1]"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mx-auto grid max-w-[920px] grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2"
            >
              <div className="flex flex-col gap-2">
                <label htmlFor="gp-name" className="text-[13px] font-bold uppercase tracking-[1.5px] text-[#1c1204]">
                  Your Name
                </label>
                <input
                  id="gp-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#1c1204] bg-white/60 px-3.5 py-3 text-[15px] text-[#1c1204] outline-none focus:bg-white focus:ring-1 focus:ring-[#1c1204]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="gp-email" className="text-[13px] font-bold uppercase tracking-[1.5px] text-[#1c1204]">
                  Your E-mail
                </label>
                <input
                  id="gp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#1c1204] bg-white/60 px-3.5 py-3 text-[15px] text-[#1c1204] outline-none focus:bg-white focus:ring-1 focus:ring-[#1c1204]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="gp-phone" className="text-[13px] font-bold uppercase tracking-[1.5px] text-[#1c1204]">
                  Phone Number
                </label>
                <input
                  id="gp-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-[#1c1204] bg-white/60 px-3.5 py-3 text-[15px] text-[#1c1204] outline-none focus:bg-white focus:ring-1 focus:ring-[#1c1204]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="gp-package" className="text-[13px] font-bold uppercase tracking-[1.5px] text-[#1c1204]">
                  Catering Package
                </label>
                <select
                  id="gp-package"
                  value={selectedPkg}
                  onChange={(e) => setSelectedPkg(e.target.value)}
                  className="w-full border border-[#1c1204] bg-white/75 px-3.5 py-3 text-[15px] text-[#1c1204] outline-none focus:bg-white focus:ring-1 focus:ring-[#1c1204]"
                >
                  {catering.packages.map((p) => {
                    const val = `${p.name} (${p.price} / person)`;
                    return (
                      <option key={p.name} value={val}>
                        {p.name} — {p.price} per person
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label htmlFor="gp-message" className="text-[13px] font-bold uppercase tracking-[1.5px] text-[#1c1204]">
                  Your Message
                </label>
                <textarea
                  id="gp-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#1c1204] bg-white/60 px-3.5 py-3 text-[15px] text-[#1c1204] outline-none focus:bg-white focus:ring-1 focus:ring-[#1c1204]"
                />
              </div>

              <div className="sm:col-span-2 flex justify-center">
                <TurnstileWidget
                  resetKey={captchaResetKey}
                  onVerify={(tok) => setTurnstileToken(tok)}
                />
              </div>

              {status === 'error' && errorMsg && (
                <p className="sm:col-span-2 text-center text-sm font-bold text-red-700">{errorMsg}</p>
              )}

              <div className="sm:col-span-2 mt-1 text-center">
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="border-2 border-[#1c1204] bg-[#1c1204] px-11 py-3.5 text-[13px] font-bold uppercase tracking-[2.5px] text-[#f8f1e1] transition-colors hover:bg-transparent hover:text-[#1c1204] disabled:opacity-60"
                >
                  {status === 'submitting' ? 'Submitting...' : 'Submit'}
                </button>
                <p className="mt-3 text-xs text-[#2c1b06]">
                  We handle your details securely in line with our{' '}
                  <Link href="/privacy-policy/" className="font-semibold underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </form>
          )}
        </div>

        {/* Catering Direct Footer Strip */}
        <div className="grid grid-cols-1 items-center gap-5 border-t-2 border-[#1c1204] pt-6 text-center md:grid-cols-3 md:text-left">
          <div className="text-[16px] font-semibold leading-snug text-[#1c1204]">
            452 The Esplanade,
            <br />
            Warners Bay NSW 2282
          </div>

          <div className="text-center">
            <a
              href="tel:0469791526"
              className="block text-[28px] font-bold leading-tight text-[#1c1204] hover:underline sm:text-[34px]"
            >
              0469 791 526
            </a>
            <span className="mt-1 block text-sm font-semibold text-[#2c1b06]">
              Restaurant: (02) 4948 0092 · 0093
            </span>
          </div>

          <div className="border-2 border-[#1c1204] bg-[#1c1204] px-4 py-3 text-center uppercase tracking-wider">
            <strong className="block text-[13px] text-[#f4a01b]">Catering Enquiries</strong>
            <span className="mt-0.5 block text-xs text-white">Call Venkat Direct</span>
          </div>
        </div>
      </div>
    </section>
  );
}
