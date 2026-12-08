import nodemailer, { type Transporter } from 'nodemailer';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();
let cachedTransporter: Transporter | null = null;
let cachedTransportKey = '';

export function isMailerConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmail(email: string): boolean {
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

export function checkRateLimit(
  ip: string,
  limit = 10,
  windowMs = 15 * 60 * 1000
): boolean {
  const now = Date.now();

  if (rateLimitStore.size > 500) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }

  const current = rateLimitStore.get(ip);
  if (!current || current.resetAt <= now) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (current.count >= limit) {
    return false;
  }

  current.count += 1;
  return true;
}

function getTransporter(): Transporter {
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || '587');
  const secure =
    process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!;
  const transportKey = `${host}:${port}:${secure}:${user}`;

  if (!cachedTransporter || cachedTransportKey !== transportKey) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
    cachedTransportKey = transportKey;
  }

  return cachedTransporter;
}

export type SendLeadEmailResult =
  | { ok: true; messageId: string }
  | { ok: false; code: 'NOT_CONFIGURED' | 'SEND_FAILED'; error: string };

export async function sendLeadEmail(params: {
  subject: string;
  replyTo: string;
  text: string;
  html: string;
}): Promise<SendLeadEmailResult> {
  if (!isMailerConfigured()) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      error: 'SMTP mailer is not configured.',
    };
  }

  const to =
    process.env.CONTACT_TO_EMAIL?.trim() || 'contact@samariatech.com';
  const from =
    process.env.SMTP_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    'Samaria Tech <no-reply@samariatech.co.zw>';

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from,
      to,
      replyTo: params.replyTo,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return { ok: true, messageId: info.messageId || 'sent' };
  } catch {
    return {
      ok: false,
      code: 'SEND_FAILED',
      error: 'Failed to dispatch email via SMTP.',
    };
  }
}
