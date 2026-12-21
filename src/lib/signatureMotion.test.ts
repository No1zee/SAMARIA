import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFooterRevealVisuals,
  computeTouchPullProgress,
  createInitialCoinState,
  stepCoinChoreography,
} from './signatureMotion';

test('computeTouchPullProgress applies monotonic rubber-band resistance', () => {
  assert.equal(computeTouchPullProgress(0), 0);
  assert.equal(computeTouchPullProgress(-40), 0);

  const light = computeTouchPullProgress(45);
  const medium = computeTouchPullProgress(135);
  const strong = computeTouchPullProgress(360);

  assert.ok(light > 0.2 && light < 0.35, `expected light pull (${light}) in gentle range`);
  assert.ok(medium > 0.6 && medium < 0.66, `expected medium pull (${medium}) near 1 - 1/e`);
  assert.ok(strong > 0.9 && strong <= 1.0, `expected strong pull (${strong}) near 1`);
});

test('computeFooterRevealVisuals maps progress to curtain lift, parallax, and opacity', () => {
  const closed = computeFooterRevealVisuals(0, 140);
  assert.equal(closed.wrapTranslateY, 0);
  assert.equal(closed.svgTranslateY, 14);
  assert.equal(closed.svgOpacity, 0.12);

  const open = computeFooterRevealVisuals(1, 140);
  assert.equal(open.wrapTranslateY, -140);
  assert.equal(open.svgTranslateY, 0);
  assert.equal(open.svgOpacity, 0.28);

  const mid = computeFooterRevealVisuals(0.5, 140);
  assert.ok(mid.wrapTranslateY < -70 && mid.wrapTranslateY > -140);
  assert.ok(mid.svgOpacity > 0.2 && mid.svgOpacity < 0.28);
});

test('stepCoinChoreography injects clamped scroll torque and decays cleanly', () => {
  let state = createInitialCoinState();
  state = stepCoinChoreography(
    state,
    {
      scrollDeltaPx: 200,
      pointerNormX: 0,
      pointerNormY: 0,
      pointerEnabled: false,
      pulseStrength: 0,
      reducedMotion: false,
    },
    1 / 60
  );

  assert.ok(state.scrollTorque > 0.04 && state.scrollTorque <= 0.11);

  for (let i = 0; i < 90; i++) {
    state = stepCoinChoreography(
      state,
      {
        scrollDeltaPx: 0,
        pointerNormX: 0,
        pointerNormY: 0,
        pointerEnabled: false,
        pulseStrength: 0,
        reducedMotion: false,
      },
      1 / 60
    );
  }

  assert.ok(state.scrollTorque < 0.002, `expected torque (${state.scrollTorque}) to decay near 0`);
});

test('stepCoinChoreography tracks desktop pointer tilt and ceremonial pulse cleanly', () => {
  let state = createInitialCoinState();
  state = stepCoinChoreography(
    state,
    {
      scrollDeltaPx: 0,
      pointerNormX: 1,
      pointerNormY: -1,
      pointerEnabled: true,
      pulseStrength: 1,
      reducedMotion: false,
    },
    1 / 30
  );

  assert.ok(state.gleamBoost > 1.0 && state.gleamBoost <= 1.6);
  assert.ok(state.pulseTorque > 0.04);
  assert.ok(state.tiltY > 0 && state.tiltY <= 0.14);
  assert.ok(state.tiltX < 0 && state.tiltX >= -0.14);
});

test('stepCoinChoreography zeroes secondary motion under prefers-reduced-motion', () => {
  const active = stepCoinChoreography(
    createInitialCoinState(),
    {
      scrollDeltaPx: 180,
      pointerNormX: 0.8,
      pointerNormY: 0.5,
      pointerEnabled: true,
      pulseStrength: 1,
      reducedMotion: true,
    },
    1 / 60
  );

  assert.deepEqual(active, createInitialCoinState());
});
