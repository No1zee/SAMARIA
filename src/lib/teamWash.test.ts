import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALABASTER_RGB,
  TEAM_STEEL_RGB,
  computeTeamWashProgress,
  formatRgba,
  getTeamWashState,
  lerpRgb,
  stepDampedWash,
} from './teamWash';

test('stays warm alabaster (0) while Team section is still below the viewport', () => {
  const vh = 900;
  assert.equal(computeTeamWashProgress(1200, 2600, vh), 0);
  assert.equal(computeTeamWashProgress(800, 2200, vh), 0);
  assert.equal(getTeamWashState(0), 'alabaster');
});

test('smoothly ramps from 0 to 1 as Team section enters the viewport', () => {
  const vh = 900;
  const early = computeTeamWashProgress(650, 2050, vh);
  const mid = computeTeamWashProgress(495, 1895, vh);
  const full = computeTeamWashProgress(180, 1580, vh);

  assert.ok(early > 0 && early < mid, `expected early (${early}) between 0 and mid (${mid})`);
  assert.ok(mid > 0.35 && mid < 0.65, `expected mid (${mid}) near 0.5`);
  assert.equal(full, 1);
  assert.equal(getTeamWashState(mid), 'transitioning');
  assert.equal(getTeamWashState(full), 'team');
});

test('holds full steel-mist intensity (1) throughout the middle of Team section', () => {
  const vh = 900;
  assert.equal(computeTeamWashProgress(-100, 1300, vh), 1);
  assert.equal(computeTeamWashProgress(-500, 900, vh), 1);
});

test('smoothly exits back to warm alabaster (0) as Contact rises into view', () => {
  const vh = 900;
  const leaving = computeTeamWashProgress(-900, 350, vh);
  const gone = computeTeamWashProgress(-1300, 120, vh);

  assert.ok(leaving > 0.25 && leaving < 0.75, `expected leaving (${leaving}) to be mid-transition`);
  assert.equal(gone, 0);
  assert.equal(getTeamWashState(gone), 'alabaster');
});

test('handles compact mobile Team sections cleanly', () => {
  const vh = 844;
  assert.equal(computeTeamWashProgress(900, 1500, vh), 0);
  // Compact 580px-tall mobile Team section centered in viewport stays full steel-mist
  assert.equal(computeTeamWashProgress(80, 660, vh), 1);
  assert.equal(computeTeamWashProgress(-520, 100, vh), 0);
});

test('interpolates frosted navigation RGBA accurately across wash progress', () => {
  assert.equal(formatRgba(lerpRgb(ALABASTER_RGB, TEAM_STEEL_RGB, 0), 0.9), 'rgba(250, 249, 246, 0.9)');
  assert.equal(formatRgba(lerpRgb(ALABASTER_RGB, TEAM_STEEL_RGB, 1), 0.9), 'rgba(217, 224, 230, 0.9)');
  const half = lerpRgb(ALABASTER_RGB, TEAM_STEEL_RGB, 0.5);
  assert.equal(half.r, 234);
  assert.equal(half.g, 237);
  assert.equal(half.b, 238);
});

test('stepDampedWash is frame-rate independent and respects reduced motion', () => {
  assert.equal(stepDampedWash(0, 1, 1 / 60, 12, true), 1);
  const step60 = stepDampedWash(0, 1, 1 / 60, 12, false);
  const step15 = stepDampedWash(0, 1, 1 / 15, 12, false);
  assert.ok(step60 > 0.15 && step60 < 0.25);
  assert.ok(step15 > 0.5 && step15 < 0.65);
  assert.equal(stepDampedWash(0.999, 1, 1 / 60, 12, false), 1);
});
