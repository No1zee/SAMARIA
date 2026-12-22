import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCaseStudyHash,
  buildCaseStudyHash,
  buildScopePresetUrl,
  parseScopeQuery,
  serializeScopeQuery,
} from './deepLinks';

test('parseCaseStudyHash accepts all 4 case studies and ignores unknown hashes', () => {
  assert.equal(parseCaseStudyHash('#case-study=hems'), 'hems');
  assert.equal(parseCaseStudyHash('#case-study=KINETIC'), 'kinetic');
  assert.equal(parseCaseStudyHash('#case-study=bambino'), 'bambino');
  assert.equal(parseCaseStudyHash('#case-study=national-sports'), 'national-sports');
  assert.equal(parseCaseStudyHash('#case-study=unknown'), null);
  assert.equal(parseCaseStudyHash('#contact'), null);
  assert.equal(buildCaseStudyHash('national-sports'), '#case-study=national-sports');
});

test('buildScopePresetUrl and parseScopeQuery round-trip case study and engagement model presets', () => {
  const url = buildScopePresetUrl('national-sports');
  assert.equal(
    url,
    '/scope?platform=fullstack-saas&caps=billing%2Cauth-rbac%2Caudit-sec&vel=enterprise&preset=national-sports',
  );

  const queryPart = url.slice(url.indexOf('?'));
  const parsed = parseScopeQuery(queryPart);
  assert.equal(parsed.hasParams, true);
  assert.equal(parsed.platformKey, 'fullstack-saas');
  assert.deepEqual(parsed.capabilities, ['billing', 'auth-rbac', 'audit-sec']);
  assert.equal(parsed.velocityKey, 'enterprise');
  assert.equal(parsed.preset, 'national-sports');
  assert.equal(parsed.step, 1);

  const dpoUrl = buildScopePresetUrl('dpo-compliance');
  const dpoParsed = parseScopeQuery(dpoUrl.slice(dpoUrl.indexOf('?')));
  assert.equal(dpoParsed.platformKey, 'automation-erp');
  assert.deepEqual(dpoParsed.capabilities, ['audit-sec']);
  assert.equal(dpoParsed.velocityKey, 'mvp');
  assert.equal(dpoParsed.preset, 'dpo-compliance');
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
    capabilities: ['websockets', 'auth-rbac', 'audit-sec'],
    velocityKey: 'enterprise',
    step: 1,
    preset: 'hems',
  });
  assert.equal(q1, '?platform=spatial-iot&caps=websockets%2Cauth-rbac%2Caudit-sec&vel=enterprise&preset=hems');

  const q3 = serializeScopeQuery({
    platformKey: 'fullstack-saas',
    capabilities: ['auth-rbac'],
    velocityKey: 'production',
    step: 3,
    preset: 'turnkey-build',
  });
  assert.equal(q3, '?platform=fullstack-saas&caps=auth-rbac&vel=production&step=3&preset=turnkey-build');
});
