import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMarbleUniforms } from './marbleShader.ts';

test('computeMarbleUniforms evolves warp phase and vertical drift smoothly across scroll', () => {
  const top = computeMarbleUniforms(0, 4000, 0, 0, false);
  const mid = computeMarbleUniforms(2000, 4000, 0, 0, false);
  const bot = computeMarbleUniforms(4000, 4000, 0, 0, false);

  assert.equal(top.regime, 'calacatta-gold');
  assert.ok(mid.warpPhase > top.warpPhase && bot.warpPhase > mid.warpPhase);
  assert.ok(mid.verticalDrift > top.verticalDrift && bot.verticalDrift > mid.verticalDrift);
});

test('computeMarbleUniforms shifts stone mineral palette across Hero, Team, and Contact acts', () => {
  const hero = computeMarbleUniforms(200, 4000, 0, 0, false);
  const team = computeMarbleUniforms(2200, 4000, 1, 0, false);
  const contact = computeMarbleUniforms(3800, 4000, 0, 1, false);

  assert.equal(hero.regime, 'calacatta-gold');
  assert.equal(team.regime, 'carrara-slate');
  assert.equal(contact.regime, 'imperial-vein');

  // Team slate clouds should skew cooler blue than Hero alabaster clouds
  assert.ok(team.cloudColor.b > team.cloudColor.r);
  assert.ok(team.goldIntensity < hero.goldIntensity);

  // Contact imperial veins should carry warm gold + subtle burgundy mineral undertone
  assert.ok(contact.slateVeinColor.r > contact.slateVeinColor.g);
  assert.ok(contact.goldIntensity > hero.goldIntensity);
});

test('computeMarbleUniforms freezes spatial warp under prefers-reduced-motion', () => {
  const a = computeMarbleUniforms(0, 4000, 0, 0, true);
  const b = computeMarbleUniforms(3500, 4000, 0, 0, true);
  assert.equal(a.warpPhase, b.warpPhase);
  assert.equal(a.verticalDrift, b.verticalDrift);
});
