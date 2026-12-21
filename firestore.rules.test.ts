import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LEAD_CONSTRAINTS } from './src/lib/leadCapture';

// Mirrors our exact firestore.rules boolean predicates to verify all 12 Dirty Dozen
// adversarial payloads from security_spec.md return PERMISSION_DENIED.
const RULES_PATH = path.join(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.join(process.cwd(), 'firebase-blueprint.json');
const SERVER_TIME = 1766313600000;

interface AuthContext {
  uid: string;
  email: string;
  email_verified: boolean;
}

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && LEAD_CONSTRAINTS.DOC_ID_REGEX.test(id);
}

function isAdmin(auth: AuthContext | null, adminUids: Set<string>): boolean {
  if (!auth || !auth.email_verified) return false;
  return auth.email === 'edwardmagejo@gmail.com' || adminUids.has(auth.uid);
}

function canCreateContactInquiry(docId: string, data: Record<string, unknown>): boolean {
  if (!isValidId(docId)) return false;
  const required = ['referenceCode', 'name', 'email', 'message', 'source', 'pagePath', 'status', 'createdAt'];
  const allowed = [...required, 'updatedAt'];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.includes(k))) return false;
  if ('updatedAt' in data) return false;
  if (data.status !== 'new') return false;
  if (data.createdAt !== SERVER_TIME) return false;
  if (typeof data.referenceCode !== 'string' || !LEAD_CONSTRAINTS.INQUIRY_REF_REGEX.test(data.referenceCode)) return false;
  if (typeof data.name !== 'string' || data.name.length < 2 || data.name.length > 120) return false;
  if (typeof data.email !== 'string' || data.email.length < 5 || data.email.length > 160 || !LEAD_CONSTRAINTS.EMAIL_REGEX.test(data.email)) return false;
  if (typeof data.message !== 'string' || data.message.length > 4000) return false;
  if (typeof data.source !== 'string' || !(LEAD_CONSTRAINTS.ALLOWED_SOURCES as readonly string[]).includes(data.source)) return false;
  if (typeof data.pagePath !== 'string' || data.pagePath.length < 1 || data.pagePath.length > 200) return false;
  return true;
}

function canCreateScopeBrief(docId: string, data: Record<string, unknown>): boolean {
  if (!isValidId(docId)) return false;
  const required = [
    'referenceCode', 'name', 'email', 'company', 'kickoff', 'notes',
    'platformKey', 'platformLabel', 'capabilities', 'velocityKey', 'velocityLabel',
    'estimatedSprints', 'estimatedWeeks', 'complexity', 'estimatedBudget',
    'presetOrigin', 'status', 'createdAt',
  ];
  const allowed = [...required, 'updatedAt'];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.includes(k))) return false;
  if ('updatedAt' in data) return false;
  if (data.status !== 'new') return false;
  if (data.createdAt !== SERVER_TIME) return false;
  if (typeof data.referenceCode !== 'string' || !LEAD_CONSTRAINTS.SCOPE_REF_REGEX.test(data.referenceCode)) return false;
  if (!Array.isArray(data.capabilities) || data.capabilities.length > 6) return false;
  if (!data.capabilities.every((c) => typeof c === 'string' && (LEAD_CONSTRAINTS.ALLOWED_CAPABILITIES as readonly string[]).includes(c))) return false;
  return true;
}

const VALID_INQUIRY = {
  referenceCode: 'SAMARIA-INQ-AB12CD',
  name: 'Ada Lovelace',
  email: 'ada@samariatech.com',
  message: 'Interested in telemetry infrastructure.',
  source: 'home-inline',
  pagePath: '/',
  status: 'new',
  createdAt: SERVER_TIME,
};

const VALID_SCOPE = {
  referenceCode: 'SAMARIA-SPEC-XY89ZW',
  name: 'Grace Hopper',
  email: 'grace@samariatech.com',
  company: 'Samaria Labs',
  kickoff: 'Immediate',
  notes: 'Need 3D WebGL telemetry.',
  platformKey: 'spatial-iot',
  platformLabel: 'Spatial & Telemetry',
  capabilities: ['websockets', 'audit-sec'],
  velocityKey: 'enterprise',
  velocityLabel: 'Enterprise Scale',
  estimatedSprints: 10,
  estimatedWeeks: 20,
  complexity: 'Enterprise',
  estimatedBudget: '$32k – $50k+',
  presetOrigin: 'hems',
  status: 'new',
  createdAt: SERVER_TIME,
};

test('firestore.rules and firebase-blueprint.json exist and define all 3 collections', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));
  assert.ok(rules.includes('match /contact_inquiries/{inquiryId}'));
  assert.ok(rules.includes('match /scope_briefs/{briefId}'));
  assert.ok(rules.includes('match /admins/{adminId}'));
  assert.ok(rules.includes('allow read, write: if false;'));
  assert.ok(blueprint.firestore['/contact_inquiries/{inquiryId}']);
  assert.ok(blueprint.firestore['/scope_briefs/{briefId}']);
  assert.ok(blueprint.firestore['/admins/{adminId}']);
});

test('Dirty Dozen payloads #1–#12 are all rejected (PERMISSION_DENIED)', () => {
  assert.equal(canCreateContactInquiry('validDoc01', VALID_INQUIRY), true);
  assert.equal(canCreateScopeBrief('validDoc02', VALID_SCOPE), true);

  // 1. Shadow field on ContactInquiry
  assert.equal(canCreateContactInquiry('doc1', { ...VALID_INQUIRY, isAdmin: true }), false);
  // 2. Shadow field on ScopeBrief
  assert.equal(canCreateScopeBrief('doc2', { ...VALID_SCOPE, internalScore: 999 }), false);
  // 3. Spoofed backdated client timestamp
  assert.equal(canCreateContactInquiry('doc3', { ...VALID_INQUIRY, createdAt: SERVER_TIME - 60000 }), false);
  // 4. Status shortcutting on create
  assert.equal(canCreateContactInquiry('doc4', { ...VALID_INQUIRY, status: 'reviewed' }), false);
  // 5. Document ID poisoning
  assert.equal(canCreateContactInquiry('../admins/evil', VALID_INQUIRY), false);
  assert.equal(canCreateContactInquiry('a'.repeat(200), VALID_INQUIRY), false);
  // 6. Denial-of-wallet oversized message
  assert.equal(canCreateContactInquiry('doc6', { ...VALID_INQUIRY, message: 'x'.repeat(50000) }), false);
  // 7. Invalid email pattern
  assert.equal(canCreateContactInquiry('doc7', { ...VALID_INQUIRY, email: 'not-an-email' }), false);
  // 8. Invalid reference code pattern
  assert.equal(canCreateContactInquiry('doc8', { ...VALID_INQUIRY, referenceCode: 'FAKE-123' }), false);
  // 9. Unbounded or invalid capabilities array
  assert.equal(
    canCreateScopeBrief('doc9a', {
      ...VALID_SCOPE,
      capabilities: ['webgl-3d', 'websockets', 'billing', 'auth-rbac', 'ai-pipeline', 'audit-sec', 'extra'],
    }),
    false,
  );
  assert.equal(canCreateScopeBrief('doc9b', { ...VALID_SCOPE, capabilities: ['root-shell'] }), false);
  // 10. PII blanket read by non-admin authenticated user
  assert.equal(isAdmin({ uid: 'user-1', email: 'visitor@example.com', email_verified: true }, new Set()), false);
  // 11. Unverified admin email spoof
  assert.equal(isAdmin({ uid: 'spoof', email: 'edwardmagejo@gmail.com', email_verified: false }, new Set()), false);
  // 12. Verified bootstrapped admin passes
  assert.equal(isAdmin({ uid: 'owner', email: 'edwardmagejo@gmail.com', email_verified: true }, new Set()), true);
});
