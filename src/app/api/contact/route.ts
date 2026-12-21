import { NextResponse } from 'next/server';
import { escapeHtml, isValidEmail, sendMailNotification } from '@/lib/mailer';
import { insertContactInquiry, isMysqlConfigured, markInquiryEmailSent } from '@/lib/db';
import { readLocalStore, writeLocalStore } from '@/lib/local-store';
import { verifyTurnstileToken } from '@/lib/turnstile';
import site from '@/data/site.json';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim();
    const phone = String(body?.phone || '').trim();
    const branch = String(body?.branch || 'Warners Bay').trim();
    const message = String(body?.message || '').trim();
    const turnstileToken = body?.turnstileToken;

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Please provide your name and email address.' },
        { status: 400 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    // 1. Verify Cloudflare Turnstile CAPTCHA if configured
    const forwardedFor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;
    const captchaCheck = await verifyTurnstileToken(turnstileToken, forwardedFor);
    if (!captchaCheck.ok) {
      return NextResponse.json({ error: captchaCheck.error }, { status: 400 });
    }

    // 2. Persist inquiry in MySQL (or local store fallback)
    let inquiryId: number;
    if (isMysqlConfigured()) {
      inquiryId = await insertContactInquiry({ branch, name, email, phone, message });
    } else {
      const store = readLocalStore();
      inquiryId = store.inquiries.length + 1;
      store.inquiries.unshift({
        id: inquiryId,
        branch,
        name,
        email,
        phone: phone || null,
        message: message || null,
        email_sent: 0,
        status: 'new',
        created_at: new Date().toISOString(),
      });
      writeLocalStore(store);
    }

    // 3. Send notification & customer confirmation via Nodemailer
    const subject = `New Website Inquiry #${inquiryId} (${branch}) - ${name}`;
    const text = [
      `New Contact / Catering Inquiry #${inquiryId} - ${site.name}`,
      `Branch: ${branch}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || 'Not provided'}`,
      `Message:`,
      message || '(No message)',
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5d8b8;border-radius:8px;overflow:hidden;">
        <div style="background:#191919;color:#e0b85c;padding:18px 24px;">
          <h2 style="margin:0;font-size:20px;">New Website Inquiry #${inquiryId} — ${escapeHtml(branch)}</h2>
        </div>
        <div style="padding:20px 24px;color:#262626;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;font-weight:bold;width:130px;">Inquiry ID:</td><td>#${inquiryId}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Name:</td><td>${escapeHtml(name)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Email:</td><td>${escapeHtml(email)}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Phone:</td><td>${escapeHtml(phone || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 0;font-weight:bold;">Branch:</td><td>${escapeHtml(branch)}</td></tr>
          </table>
          <div style="margin-top:14px;padding:12px;background:#fcfaf5;border:1px solid #eee4cc;border-radius:6px;">
            <strong>Message:</strong><br/>
            ${escapeHtml(message || '(No message)').replace(/\n/g, '<br/>')}
          </div>
        </div>
      </div>
    `;

    const customerSubject = `We Received Your Message (#${inquiryId}) — ${site.name}`;
    const customerText = [
      `Hi ${name},`,
      '',
      `Thank you for contacting ${site.name}. We have received your inquiry (#${inquiryId}) and our team will get back to you shortly.`,
      '',
      `Warm regards,`,
      site.name,
      site.branch.address,
      `Phone: ${site.branch.phones[0]}`,
    ].join('\n');

    const customerHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5d8b8;border-radius:8px;overflow:hidden;">
        <div style="background:#191919;color:#e0b85c;padding:18px 24px;">
          <h2 style="margin:0;font-size:20px;">${escapeHtml(site.name)}</h2>
        </div>
        <div style="padding:20px 24px;color:#262626;line-height:1.6;">
          <p>Hi ${escapeHtml(name)},</p>
          <p>Thank you for getting in touch with <strong>${escapeHtml(site.name)}</strong>. Your inquiry (<strong>#${inquiryId}</strong>) has been received and our team will reply shortly.</p>
          <p>Warm regards,<br/><strong>${escapeHtml(site.name)}</strong><br/>${escapeHtml(site.branch.address)}<br/>${escapeHtml(site.branch.phones[0])}</p>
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
      await markInquiryEmailSent(inquiryId, info.messageId);
    }

    return NextResponse.json({
      ok: true,
      inquiryId,
      messageId: info.messageId,
      inquiry: {
        id: inquiryId,
        name,
        email,
        phone,
        branch,
        message,
        receivedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to process inquiry.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
