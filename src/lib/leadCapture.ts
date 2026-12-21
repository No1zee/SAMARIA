// Pure validation, sanitization & reference code logic synchronized verbatim
// with firebase-blueprint.json and firestore.rules.

export const LEAD_CONSTRAINTS = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  INQUIRY_REF_REGEX: /^SAMARIA-INQ-[A-Z0-9]{6,10}$/,
  SCOPE_REF_REGEX: /^SAMARIA-SPEC-[A-Z0-9]{6,10}$/,
  DOC_ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  NAME_MIN: 2,
  NAME_MAX: 120,
  EMAIL_MIN: 5,
  EMAIL_MAX: 160,
  MESSAGE_MAX: 4000,
  COMPANY_MAX: 140,
  KICKOFF_MAX: 80,
  PAGE_PATH_MAX: 200,
  LABEL_MAX: 80,
  BUDGET_MAX: 40,
  PRESET_MAX: 40,
  CAPABILITIES_MAX: 6,
  ALLOWED_SOURCES: ['home-inline', 'home-modal', 'blog-modal', 'essay-modal'] as const,
  ALLOWED_PLATFORMS: ['web-flagship', 'fullstack-saas', 'automation-erp', 'spatial-iot'] as const,
  ALLOWED_CAPABILITIES: ['webgl-3d', 'websockets', 'billing', 'auth-rbac', 'ai-pipeline', 'audit-sec'] as const,
  ALLOWED_VELOCITIES: ['mvp', 'production', 'enterprise'] as const,
  ALLOWED_COMPLEXITIES: ['Standard', 'Vanguard', 'Enterprise'] as const,
  ALLOWED_STATUSES: ['new', 'reviewed', 'archived'] as const,
} as const;

export type InquirySource = (typeof LEAD_CONSTRAINTS.ALLOWED_SOURCES)[number];
export type PlatformKey = (typeof LEAD_CONSTRAINTS.ALLOWED_PLATFORMS)[number];
export type CapabilityKey = (typeof LEAD_CONSTRAINTS.ALLOWED_CAPABILITIES)[number];
export type VelocityKey = (typeof LEAD_CONSTRAINTS.ALLOWED_VELOCITIES)[number];
export type ComplexityTier = (typeof LEAD_CONSTRAINTS.ALLOWED_COMPLEXITIES)[number];

export interface ContactInquiryInput {
  name: string;
  email: string;
  message?: string;
  source?: string;
  pagePath?: string;
  referenceCode?: string;
}

export interface SanitizedContactInquiry {
  referenceCode: string;
  name: string;
  email: string;
  message: string;
  source: InquirySource;
  pagePath: string;
  status: 'new';
}

export interface ScopeBriefInput {
  name: string;
  email: string;
  company?: string;
  kickoff?: string;
  notes?: string;
  platformKey: string;
  platformLabel: string;
  capabilities: string[];
  velocityKey: string;
  velocityLabel: string;
  estimatedSprints: number;
  estimatedWeeks: number;
  complexity: string;
  estimatedBudget: string;
  presetOrigin?: string;
  referenceCode?: string;
}

export interface SanitizedScopeBrief {
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  kickoff: string;
  notes: string;
  platformKey: PlatformKey;
  platformLabel: string;
  capabilities: CapabilityKey[];
  velocityKey: VelocityKey;
  velocityLabel: string;
  estimatedSprints: number;
  estimatedWeeks: number;
  complexity: ComplexityTier;
  estimatedBudget: string;
  presetOrigin: string;
  status: 'new';
}

export function generateReferenceCode(prefix: 'INQ' | 'SPEC', rand = Math.random): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rand())) * alphabet.length);
    suffix += alphabet[idx];
  }
  return `SAMARIA-${prefix}-${suffix}`;
}

function cleanText(raw: unknown, maxLen: number): string {
  return String(raw ?? '').trim().slice(0, maxLen);
}

export function sanitizeContactInquiry(
  input: ContactInquiryInput,
): { ok: true; data: SanitizedContactInquiry } | { ok: false; error: string } {
  const name = cleanText(input.name, LEAD_CONSTRAINTS.NAME_MAX);
  const email = cleanText(input.email, LEAD_CONSTRAINTS.EMAIL_MAX).toLowerCase();
  const message = cleanText(input.message, LEAD_CONSTRAINTS.MESSAGE_MAX);

  if (name.length < LEAD_CONSTRAINTS.NAME_MIN) {
    return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  }
  if (email.length < LEAD_CONSTRAINTS.EMAIL_MIN || !LEAD_CONSTRAINTS.EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const rawSource = cleanText(input.source, 32);
  const source: InquirySource = (LEAD_CONSTRAINTS.ALLOWED_SOURCES as readonly string[]).includes(rawSource)
    ? (rawSource as InquirySource)
    : 'home-inline';

  const rawPath = cleanText(input.pagePath || '/', LEAD_CONSTRAINTS.PAGE_PATH_MAX);
  const pagePath = rawPath.length > 0 ? rawPath : '/';

  const candidateRef = cleanText(input.referenceCode, 32);
  const referenceCode = LEAD_CONSTRAINTS.INQUIRY_REF_REGEX.test(candidateRef)
    ? candidateRef
    : generateReferenceCode('INQ');

  return {
    ok: true,
    data: {
      referenceCode,
      name,
      email,
      message,
      source,
      pagePath,
      status: 'new',
    },
  };
}

export function sanitizeScopeBrief(
  input: ScopeBriefInput,
): { ok: true; data: SanitizedScopeBrief } | { ok: false; error: string } {
  const name = cleanText(input.name, LEAD_CONSTRAINTS.NAME_MAX);
  const email = cleanText(input.email, LEAD_CONSTRAINTS.EMAIL_MAX).toLowerCase();
  const company = cleanText(input.company, LEAD_CONSTRAINTS.COMPANY_MAX);
  const kickoff = cleanText(input.kickoff || 'Immediate', LEAD_CONSTRAINTS.KICKOFF_MAX);
  const notes = cleanText(input.notes, LEAD_CONSTRAINTS.MESSAGE_MAX);

  if (name.length < LEAD_CONSTRAINTS.NAME_MIN) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (email.length < LEAD_CONSTRAINTS.EMAIL_MIN || !LEAD_CONSTRAINTS.EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid work email address.' };
  }

  const platformKey: PlatformKey = (LEAD_CONSTRAINTS.ALLOWED_PLATFORMS as readonly string[]).includes(input.platformKey)
    ? (input.platformKey as PlatformKey)
    : 'web-flagship';
  const platformLabel = cleanText(input.platformLabel || 'Web Flagship', LEAD_CONSTRAINTS.LABEL_MAX);

  const uniqueCaps: CapabilityKey[] = [];
  if (Array.isArray(input.capabilities)) {
    for (const c of input.capabilities) {
      if (
        (LEAD_CONSTRAINTS.ALLOWED_CAPABILITIES as readonly string[]).includes(c) &&
        !uniqueCaps.includes(c as CapabilityKey) &&
        uniqueCaps.length < LEAD_CONSTRAINTS.CAPABILITIES_MAX
      ) {
        uniqueCaps.push(c as CapabilityKey);
      }
    }
  }

  const velocityKey: VelocityKey = (LEAD_CONSTRAINTS.ALLOWED_VELOCITIES as readonly string[]).includes(input.velocityKey)
    ? (input.velocityKey as VelocityKey)
    : 'mvp';
  const velocityLabel = cleanText(input.velocityLabel || 'Rapid MVP', LEAD_CONSTRAINTS.LABEL_MAX);

  const estimatedSprints = Math.max(1, Math.min(40, Math.round(Number(input.estimatedSprints) || 2)));
  const estimatedWeeks = Math.max(2, Math.min(80, Math.round(Number(input.estimatedWeeks) || estimatedSprints * 2)));

  const complexity: ComplexityTier = (LEAD_CONSTRAINTS.ALLOWED_COMPLEXITIES as readonly string[]).includes(input.complexity)
    ? (input.complexity as ComplexityTier)
    : 'Standard';

  const estimatedBudget = cleanText(input.estimatedBudget || '$8k – $14k', LEAD_CONSTRAINTS.BUDGET_MAX);
  const presetOrigin = cleanText(input.presetOrigin, LEAD_CONSTRAINTS.PRESET_MAX);

  const candidateRef = cleanText(input.referenceCode, 32);
  const referenceCode = LEAD_CONSTRAINTS.SCOPE_REF_REGEX.test(candidateRef)
    ? candidateRef
    : generateReferenceCode('SPEC');

  return {
    ok: true,
    data: {
      referenceCode,
      name,
      email,
      company,
      kickoff,
      notes,
      platformKey,
      platformLabel,
      capabilities: uniqueCaps,
      velocityKey,
      velocityLabel,
      estimatedSprints,
      estimatedWeeks,
      complexity,
      estimatedBudget,
      presetOrigin,
      status: 'new',
    },
  };
}
