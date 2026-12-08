import { NextResponse } from 'next/server';
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  isValidEmail,
  sendLeadEmail,
} from '@/lib/mailer';

function asTrimmedString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON payload.' },
      { status: 400 }
    );
  }

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid request body.' },
      { status: 400 }
    );
  }

  const body = rawBody as Record<string, unknown>;

  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  if (!checkRateLimit(getClientIp(request))) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Too many requests. Please wait a few minutes and try again.',
      },
      { status: 429 }
    );
  }

  const name = asTrimmedString(body.name, 120);
  const email = asTrimmedString(body.email, 254);
  const message = asTrimmedString(body.message, 5000);
  const source = asTrimmedString(body.source, 200) || '/';

  if (!name) {
    return NextResponse.json(
      { ok: false, error: 'Please provide your name.' },
      { status: 400 }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a valid email address.' },
      { status: 400 }
    );
  }

  const safeSubjectName = name.replace(/[\r\n]+/g, ' ');
  const subject = `[Samaria Tech] New inquiry from ${safeSubjectName}`;

  const text = [
    'New Samaria Tech Contact Inquiry',
    '================================',
    `Name: ${name}`,
    `Email: ${email}`,
    `Source: ${source}`,
    '',
    'Message:',
    message || '(No message provided)',
  ].join('\n');

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #111; line-height: 1.5; max-width: 640px;">
      <h2 style="margin-bottom: 16px;">New Samaria Tech Contact Inquiry</h2>
      <table style="border-collapse: collapse; width: 100%; margin-bottom: 16px;">
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: 600; width: 120px;">Name</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(name)}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: 600;">Email</td>
          <td style="padding: 8px; border: 1px solid #ddd;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd; font-weight: 600;">Source</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(source)}</td>
        </tr>
      </table>
      <h3 style="margin-bottom: 8px;">Message</h3>
      <p style="white-space: pre-wrap; background: #f8f8f8; padding: 12px; border: 1px solid #e5e5e5; border-radius: 6px;">${escapeHtml(message || '(No message provided)')}</p>
    </div>
  `.trim();

  const result = await sendLeadEmail({
    subject,
    replyTo: email,
    text,
    html,
  });

  if (!result.ok) {
    if (result.code === 'NOT_CONFIGURED') {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Email delivery is not configured yet. Please email contact@samariatech.com directly.',
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        error:
          'We could not send your message right now. Please try again or email contact@samariatech.com directly.',
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, id: result.messageId },
    { status: 200 }
  );
}
