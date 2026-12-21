import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFrameParallaxOffset,
  computeStaggerDelayMs,
  shouldRevealImmediately,
} from './editorialMotion';

test('computeFrameParallaxOffset maps viewport position cleanly within bounds', () => {
  const vh = 900;
  const h = 400;

  // Perfectly centered in viewport -> 0px offset
  assert.equal(computeFrameParallaxOffset(250, h, vh, 16), 0);

  // Entering from bottom -> positive downward shift clamped to +16px
  const entering = computeFrameParallaxOffset(700, h, vh, 16);
  assert.ok(entering > 8 && entering <= 16, `expected entering (${entering}) in (8, 16]`);

  // Exiting toward top -> negative upward shift clamped to -16px
  const exiting = computeFrameParallaxOffset(-200, h, vh, 16);
  assert.ok(exiting < -8 && exiting >= -16, `expected exiting (${exiting}) in [-16, -8)`);

  // Reduced motion always yields 0
  assert.equal(computeFrameParallaxOffset(700, h, vh, 16, true), 0);
});

test('computeStaggerDelayMs increments linearly and caps cleanly', () => {
  assert.equal(computeStaggerDelayMs(0, 60, 55, 420), 60);
  assert.equal(computeStaggerDelayMs(1, 60, 55, 420), 115);
  assert.equal(computeStaggerDelayMs(4, 60, 55, 420), 280);
  assert.equal(computeStaggerDelayMs(20, 60, 55, 420), 420);
});

test('shouldRevealImmediately protects elements already visible or scrolled past', () => {
  assert.equal(shouldRevealImmediately(120, 900), true);
  assert.equal(shouldRevealImmediately(-200, 900), true);
  assert.equal(shouldRevealImmediately(840, 900), true);
  assert.equal(shouldRevealImmediately(1100, 900), false);
});
