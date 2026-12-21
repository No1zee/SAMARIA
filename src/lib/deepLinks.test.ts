import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCaseStudyHash,
  buildCaseStudyHash,
  buildScopePresetUrl,
  parseScopeQuery,
  serializeScopeQuery,
} from './deepLinks';

test('parseCaseStudyHash accepts valid case studies and ignores unknown hashes', () => {
  assert.equal(parseCaseStudyHash('#case-study=hems'), 'hems');
  assert.equal(parseCaseStudyHash('#case-study=KINETIC'), 'kinetic');
  assert.equal(parseCaseStudyHash('#case-study=bambino'), 'bambino');
  assert.equal(parseCaseStudyHash('#case-study=unknown'), null);
  assert.equal(parseCaseStudyHash('#contact'), null);
  assert.equal(buildCaseStudyHash('kinetic'), '#case-study=kinetic');
});

test('buildScopePresetUrl and parseScopeQuery round-trip case study presets', () => {
  const url = buildScopePresetUrl('kinetic');
  assert.equal(url, '/scope?platform=automation-erp&caps=ai-pipeline%2Cwebsockets&vel=production&preset=kinetic');

  const queryPart = url.slice(url.indexOf('?'));
  const parsed = parseScopeQuery(queryPart);
  assert.equal(parsed.hasParams, true);
  assert.equal(parsed.platformKey, 'automation-erp');
  assert.deepEqual(parsed.capabilities, ['ai-pipeline', 'websockets']);
  assert.equal(parsed.velocityKey, 'production');
  assert.equal(parsed.preset, 'kinetic');
  assert.equal(parsed.step, 1);
});

test('parseScopeQuery clamps invalid step and drops unknown capabilities', () => {
  const parsed = parseScopeQuery('?platform=spatial-iot&caps=webgl-3d,bad-cap,billing,webgl-3d&vel=enterprise&step=9');
  assert.equal(parsed.platformKey, 'spatial-iot');
  assert.deepEqual(parsed.capabilities, ['webgl-3d', 'billing']);
  assert.equal(parsed.velocityKey, 'enterprise');
  assert.equal(parsed.step, 4);
});

test('serializeScopeQuery omits default step=1 and preserves preset', () => {
  const q1 = serializeScopeQuery({
    platformKey: 'spatial-iot',
    capabilities: ['websockets', 'audit-sec'],
    velocityKey: 'enterprise',
    step: 1,
    preset: 'hems',
  });
  assert.equal(q1, '?platform=spatial-iot&caps=websockets%2Caudit-sec&vel=enterprise&preset=hems');

  const q3 = serializeScopeQuery({
    platformKey: 'fullstack-saas',
    capabilities: ['auth-rbac'],
    velocityKey: 'production',
    step: 3,
  });
  assert.equal(q3, '?platform=fullstack-saas&caps=auth-rbac&vel=production&step=3');
});
