import crypto from 'crypto';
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

function asStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function asScalarText(value: unknown, maxLen: number): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value).slice(0, maxLen);
  }
  return asTrimmedString(value, maxLen);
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
    return NextResponse.json(
      { ok: true, refCode: 'SAMARIA-SPEC-000000' },
      { status: 200 }
    );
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
  const platform = asTrimmedString(body.platform, 120);
  const company = asTrimmedString(body.company, 160);
  const kickoff = asTrimmedString(body.kickoff, 120);
  const notes = asTrimmedString(body.notes, 5000);
  const velocity = asTrimmedString(body.velocity, 120);
  const complexity = asTrimmedString(body.complexity, 80);
  const budget = asTrimmedString(body.budget, 80);
  const estimatedSprints = asScalarText(body.estimatedSprints, 20);
  const estimatedWeeks = asScalarText(body.estimatedWeeks, 20);
  const capabilities = asStringArray(body.capabilities, 20, 120);
  const stack = asStringArray(body.stack, 25, 80);

  if (!name) {
    return NextResponse.json(
      { ok: false, error: 'Please provide your full name.' },
      { status: 400 }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { ok: false, error: 'Please provide a valid work email address.' },
      { status: 400 }
    );
  }

  if (!platform) {
    return NextResponse.json(
      { ok: false, error: 'Please select a target platform.' },
      { status: 400 }
    );
  }

  const refCode = `SAMARIA-SPEC-${crypto.randomInt(100000, 1000000)}`;
  const safePlatform = platform.replace(/[\r\n]+/g, ' ');
  const safeName = name.replace(/[\r\n]+/g, ' ');
  const subject = `[Samaria Tech RFP] ${refCode} — ${safePlatform} (${safeName})`;

  const rows: Array<[string, string]> = [
    ['Reference Code', refCode],
    ['Full Name', name],
    ['Work Email', email],
    ['Organization / Company', company || '(Not provided)'],
    ['Target Kickoff', kickoff || '(Not specified)'],
    ['Platform', platform],
    ['Delivery Velocity', velocity || '(Not specified)'],
    ['Capabilities', capabilities.length ? capabilities.join(', ') : 'Standard Core Platform'],
    ['Recommended Stack', stack.length ? stack.join(', ') : '(Not specified)'],
    ['Complexity', complexity || '(Not specified)'],
    ['Estimated Sprints', estimatedSprints || '(Not specified)'],
    ['Estimated Weeks', estimatedWeeks || '(Not specified)'],
    ['Estimated Budget', budget || '(Not specified)'],
  ];

  const text = [
    'Samaria Tech Architecture Specification (RFP)',
    '============================================',
    ...rows.map(([label, val]) => `${label}: ${val}`),
    '',
    'Additional Engineering Requirements:',
    notes || '(None provided)',
  ].join('\n');

  const htmlRows = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding: 8px 10px; border: 1px solid #ddd; font-weight: 600; width: 200px;">${escapeHtml(label)}</td>
          <td style="padding: 8px 10px; border: 1px solid #ddd;">${escapeHtml(val)}</td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family: system-ui, -apple-system, sans-serif; color: #111; line-height: 1.5; max-width: 720px;">
      <h2 style="margin-bottom: 16px;">Samaria Tech Architecture Specification</h2>
      <table style="border-collapse: collapse; width: 100%; margin-bottom: 16px;">
        ${htmlRows}
      </table>
      <h3 style="margin-bottom: 8px;">Additional Engineering Requirements</h3>
      <p style="white-space: pre-wrap; background: #f8f8f8; padding: 12px; border: 1px solid #e5e5e5; border-radius: 6px;">${escapeHtml(notes || '(None provided)')}</p>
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
          'We could not dispatch your specification right now. Please try again or email contact@samariatech.com directly.',
      },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, refCode, id: result.messageId },
    { status: 200 }
  );
}
