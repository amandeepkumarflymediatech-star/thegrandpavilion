import nodemailer from 'nodemailer';
import site from '@/data/site.json';

export interface EmailMessage {
  subject: string;
  replyTo?: string;
  text: string;
  html: string;
  customerEmail?: string;
  customerSubject?: string;
  customerText?: string;
  customerHtml?: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function createTransporter() {
  if (process.env.SMTP_JSON_TRANSPORT === 'true') {
    return nodemailer.createTransport({ jsonTransport: true });
  }

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      'Email service is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables.'
    );
  }

  const port = Number(process.env.SMTP_PORT || '587');
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
}

export async function sendMailNotification(msg: EmailMessage) {
  const transporter = createTransporter();
  const from =
    process.env.SMTP_FROM ||
    `"${site.name}" <${process.env.SMTP_USER || site.branch.email}>`;
  const to = process.env.MAIL_TO || site.branch.email;

  const primaryInfo = await transporter.sendMail({
    from,
    to,
    replyTo: msg.replyTo,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  });

  if (
    process.env.SEND_CUSTOMER_CONFIRMATION !== 'false' &&
    msg.customerEmail &&
    msg.customerSubject &&
    msg.customerText &&
    msg.customerHtml
  ) {
    await transporter
      .sendMail({
        from,
        to: msg.customerEmail,
        replyTo: to,
        subject: msg.customerSubject,
        text: msg.customerText,
        html: msg.customerHtml,
      })
      .catch(() => null);
  }

  return primaryInfo;
}
