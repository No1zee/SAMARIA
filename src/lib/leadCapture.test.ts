import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReferenceCode,
  sanitizeContactInquiry,
  sanitizeScopeBrief,
  LEAD_CONSTRAINTS,
} from './leadCapture';

test('generateReferenceCode produces valid INQ and SPEC codes', () => {
  const inq = generateReferenceCode('INQ', () => 0.25);
  const spec = generateReferenceCode('SPEC', () => 0.75);
  assert.match(inq, LEAD_CONSTRAINTS.INQUIRY_REF_REGEX);
  assert.match(spec, LEAD_CONSTRAINTS.SCOPE_REF_REGEX);
});

test('sanitizeContactInquiry rejects missing name or malformed email', () => {
  const badName = sanitizeContactInquiry({ name: 'A', email: 'test@samariatech.com' });
  assert.equal(badName.ok, false);

  const badEmail = sanitizeContactInquiry({ name: 'Ada Lovelace', email: 'not-an-email' });
  assert.equal(badEmail.ok, false);
});

test('sanitizeContactInquiry truncates oversized message and normalizes fields', () => {
  const res = sanitizeContactInquiry({
    name: '  Ada Lovelace  ',
    email: '  ADA@Example.COM ',
    message: 'x'.repeat(5000),
    source: 'home-modal',
    pagePath: '/blog',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.name, 'Ada Lovelace');
    assert.equal(res.data.email, 'ada@example.com');
    assert.equal(res.data.message.length, LEAD_CONSTRAINTS.MESSAGE_MAX);
    assert.equal(res.data.source, 'home-modal');
    assert.equal(res.data.status, 'new');
    assert.match(res.data.referenceCode, LEAD_CONSTRAINTS.INQUIRY_REF_REGEX);
  }
});

test('sanitizeScopeBrief filters invalid capabilities and clamps bounds', () => {
  const res = sanitizeScopeBrief({
    name: 'Grace Hopper',
    email: 'grace@navy.mil',
    company: 'USN',
    kickoff: 'Q3 2026',
    notes: 'High-throughput telemetry',
    platformKey: 'spatial-iot',
    platformLabel: 'Spatial & Telemetry',
    capabilities: ['websockets', 'root-shell', 'websockets', 'audit-sec'],
    velocityKey: 'enterprise',
    velocityLabel: 'Enterprise Scale',
    estimatedSprints: 99,
    estimatedWeeks: 180,
    complexity: 'Enterprise',
    estimatedBudget: '$32k – $50k+',
    presetOrigin: 'hems',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.data.capabilities, ['websockets', 'audit-sec']);
    assert.equal(res.data.estimatedSprints, 40);
    assert.equal(res.data.estimatedWeeks, 80);
    assert.equal(res.data.presetOrigin, 'hems');
    assert.equal(res.data.status, 'new');
    assert.match(res.data.referenceCode, LEAD_CONSTRAINTS.SCOPE_REF_REGEX);
  }
});
