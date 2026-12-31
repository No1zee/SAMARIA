import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import {
  sanitizeContactInquiry,
  sanitizeScopeBrief,
  type ContactInquiryInput,
  type ScopeBriefInput,
} from '@/lib/leadCapture';

export const runtime = 'nodejs';

interface NotifyPayload {
  kind?: 'contact' | 'scope';
  data?: ContactInquiryInput | ScopeBriefInput;
}

function buildTextSummary(
  kind: 'contact' | 'scope',
  sanitized: Record<string, unknown>,
): string {
  if (kind === 'contact') {
    return [
      `New Samaria Tech Contact Inquiry (${sanitized.referenceCode})`,
      `Name: ${sanitized.name}`,
      `Email: ${sanitized.email}`,
      `Source: ${sanitized.source} (${sanitized.pagePath})`,
      `Message: ${sanitized.message || '(none)'}`,
    ].join('\n');
  }

  return [
    `New Samaria Tech Scope Brief (${sanitized.referenceCode})`,
    `Name: ${sanitized.name}`,
    `Email: ${sanitized.email}`,
    `Company: ${sanitized.company || '(none)'}`,
    `Platform: ${sanitized.platformLabel} (${sanitized.platformKey})`,
    `Capabilities: ${Array.isArray(sanitized.capabilities) ? sanitized.capabilities.join(', ') : ''}`,
    `Velocity: ${sanitized.velocityLabel} (${sanitized.velocityKey})`,
    `Estimate: ${sanitized.estimatedBudget} | ${sanitized.estimatedSprints} sprints / ${sanitized.estimatedWeeks} weeks (${sanitized.complexity})`,
    `Kickoff: ${sanitized.kickoff}`,
    `Notes: ${sanitized.notes || '(none)'}`,
  ].join('\n');
}

export async function POST(request: Request) {
  let body: NotifyPayload;
  try {
    body = (await request.json()) as NotifyPayload;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const kind = body.kind === 'scope' ? 'scope' : body.kind === 'contact' ? 'contact' : null;
  if (!kind || !body.data || typeof body.data !== 'object') {
    return NextResponse.json(
      { ok: false, error: 'Expected { kind: "contact" | "scope", data: object }.' },
      { status: 400 },
    );
  }

  const result =
    kind === 'contact'
      ? sanitizeContactInquiry(body.data as ContactInquiryInput)
      : sanitizeScopeBrief(body.data as ScopeBriefInput);

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  const sanitized = result.data as unknown as Record<string, unknown>;
  const channels: string[] = [];
  const errors: string[] = [];

  // Optional webhook notification (Slack, Discord, Zapier, Make, etc.)
  const webhookUrl = process.env.LEAD_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const text = buildTextSummary(kind, sanitized);
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: kind === 'contact' ? 'samaria.contact_inquiry' : 'samaria.scope_brief',
          referenceCode: sanitized.referenceCode,
          text,
          lead: sanitized,
          receivedAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        channels.push('webhook');
      } else {
        errors.push(`webhook_http_${res.status}`);
      }
    } catch {
      errors.push('webhook_failed');
    }
  }

  // Optional SMTP email notification via nodemailer (already in dependencies)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const notifyTo = process.env.LEAD_NOTIFY_TO?.trim();

  if (smtpHost && smtpUser && smtpPass && notifyTo) {
    try {
      const smtpPort = Number(process.env.SMTP_PORT || '587');
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      const fromAddress = process.env.SMTP_FROM?.trim() || smtpUser;
      const subject =
        kind === 'contact'
          ? `[Samaria Lead] Contact Inquiry ${sanitized.referenceCode}`
          : `[Samaria Lead] Scope Brief ${sanitized.referenceCode}`;

      await transporter.sendMail({
        from: fromAddress,
        to: notifyTo,
        replyTo: String(sanitized.email || ''),
        subject,
        text: buildTextSummary(kind, sanitized),
      });
      channels.push('email');
    } catch {
      errors.push('email_failed');
    }
  }

  return NextResponse.json({
    ok: true,
    notified: channels.length > 0,
    channels,
    ...(errors.length > 0 ? { warnings: errors } : {}),
  });
}
