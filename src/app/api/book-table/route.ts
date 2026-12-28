import { NextResponse } from 'next/server';
import { escapeHtml, isValidEmail, sendMailNotification } from '@/lib/mailer';
import { insertBooking, isMysqlConfigured, markBookingEmailSent } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import { verifyTurnstileToken } from '@/lib/turnstile';
import site from '@/data/site.json';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const branch = String(body?.branch || 'Warners Bay').trim();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();
    const phone = String(body?.phone || '').trim();
    const date = String(body?.date || '').trim();
    const time = String(body?.time || '').trim();
    const guestsNum = Math.max(1, parseInt(String(body?.guests || '2'), 10) || 2);
    const notes = String(body?.notes || '').trim();
    const turnstileToken = body?.turnstileToken;

    if (!name || !email || !phone || !date || !time) {
      return NextResponse.json(
        { error: 'Please complete all required reservation fields.' },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    const lunchSlots = new Set([
      '11:30am', '11:45am', '12:00pm', '12:15pm', '12:30pm',
      '12:45pm', '01:00pm', '01:15pm', '01:30pm', '01:45pm',
    ]);
    const dateParts = date.split('-').map(Number);
    if (dateParts.length === 3 && lunchSlots.has(time.toLowerCase())) {
      const bookingDay = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).getDay();
      if (bookingDay >= 1 && bookingDay <= 3) {
        return NextResponse.json(
          { error: 'Lunch service runs Thursday to Sunday (11:30 AM – 2:00 PM). Please pick a dinner time or choose Thu–Sun.' },
          { status: 400 }
        );
      }
    }

    // 1. Verify Cloudflare Turnstile CAPTCHA if configured
    const forwardedFor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
    const captchaCheck = await verifyTurnstileToken(turnstileToken, forwardedFor);
    if (!captchaCheck.ok) {
      return NextResponse.json({ error: captchaCheck.error }, { status: 400 });
    }

    // 2. Persist booking in MySQL (or local store fallback)
    let bookingId: number;
    if (isMysqlConfigured()) {
      bookingId = await insertBooking({
        branch,
        name,
        email,
        phone,
        date,
        time,
        guests: guestsNum,
        notes,
      });
    } else {
      const store = readLocalStore();
      bookingId = store.bookings.length + 1;
      store.bookings.unshift({
        id: bookingId,
        branch,
        name,
        email,
        phone,
        booking_date: date,
        booking_time: time,
        guests: guestsNum,
        notes: notes || null,
        email_sent: 0,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
      writeLocalStore(store);
    }

    // 3. Send notification & customer confirmation via Nodemailer
    const subject = `New Table Booking #${bookingId} (${branch}) - ${name} on ${date} at ${time}`;
    const text = [
      `New Table Reservation #${bookingId} - ${site.name}`,
      `Branch: ${branch}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Date: ${date}`,
      `Time: ${time}`,
      `Guests: ${guestsNum}`,
      `Special Requests: ${notes || 'None'}`,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5d8b8;border-radius:8px;overflow:hidden;">
        <div style="background:#191919;color:#e0b85c;padding:18px 24px;">
          <h2 style="margin:0;font-size:20px;">New Table Booking #${bookingId} — ${escapeHtml(branch)}</h2>
        </div>
        <div style="padding:20px 24px;color:#262626;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;font-weight:bold;width:150px;">Booking ID:</td><td>#${bookingId}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Name:</td><td>${escapeHtml(name)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Email:</td><td>${escapeHtml(email)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Phone:</td><td>${escapeHtml(phone)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Date:</td><td>${escapeHtml(date)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Time:</td><td>${escapeHtml(time)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Guests:</td><td>${guestsNum}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;vertical-align:top;">Notes:</td><td>${escapeHtml(notes || 'None')}</td></tr>
          </table>
        </div>
      </div>
    `;

    const customerSubject = `Booking Request #${bookingId} Received — ${site.name} (${branch})`;
    const customerText = [
      `Hi ${name},`,
      '',
      `Thank you for your table reservation request (#${bookingId}) at ${site.name} (${branch}).`,
      `Date: ${date}`,
      `Time: ${time}`,
      `Guests: ${guestsNum}`,
      '',
      `For same-day bookings after 12:00 PM or urgent changes, please call ${site.branch.phones[0]}.`,
      '',
      `Warm regards,`,
      site.name,
      site.branch.address,
    ].join('\n');

    const customerHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5d8b8;border-radius:8px;overflow:hidden;">
        <div style="background:#191919;color:#e0b85c;padding:18px 24px;">
          <h2 style="margin:0;font-size:20px;">${escapeHtml(site.name)}</h2>
        </div>
        <div style="padding:20px 24px;color:#262626;line-height:1.6;">
          <p>Hi ${escapeHtml(name)},</p>
          <p>Thank you for your table booking request (<strong>#${bookingId}</strong>) at <strong>${escapeHtml(branch)}</strong>. Here are your details:</p>
          <ul>
            <li><strong>Date:</strong> ${escapeHtml(date)}</li>
            <li><strong>Time:</strong> ${escapeHtml(time)}</li>
            <li><strong>Guests:</strong> ${guestsNum}</li>
          </ul>
          <p>For same-day bookings after 12:00 PM or any changes, please call <a href="tel:${escapeHtml(site.branch.phones[0])}">${escapeHtml(site.branch.phones[0])}</a>.</p>
          <p>Warm regards,<br/><strong>${escapeHtml(site.name)}</strong><br/>${escapeHtml(site.branch.address)}</p>
        </div>
      </div>
    `;

    const info = await sendMailNotification({
      subject,
      replyTo: email,
      text,
      html,
      customerEmail: email,
      customerSubject,
      customerText,
      customerHtml,
    });

    if (isMysqlConfigured()) {
      await markBookingEmailSent(bookingId, info.messageId);
    }

    return NextResponse.json({
      ok: true,
      bookingId,
      messageId: info.messageId,
      booking: {
        id: bookingId,
        branch,
        name,
        email,
        phone,
        date,
        time,
        guests: String(guestsNum),
        receivedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process table booking.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
