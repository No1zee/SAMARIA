import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VORTEX_OVERLAY_TRIGGER,
  VORTEX_SWALLOW_THRESHOLD,
  computeVortexElementTransform,
  computeVortexPhases,
  transitionContactVortexState,
} from './contactVortex';

test('transitionContactVortexState covers happy path, error recovery, and reset', () => {
  let state = transitionContactVortexState('idle', { type: 'SUBMIT_START' });
  assert.equal(state, 'submitting');

  state = transitionContactVortexState(state, { type: 'SUBMIT_ERROR' });
  assert.equal(state, 'idle');

  state = transitionContactVortexState(state, { type: 'SUBMIT_START' });
  assert.equal(state, 'submitting');

  state = transitionContactVortexState(state, { type: 'SUBMIT_SUCCESS', referenceCode: 'SAMARIA-INQ-ABC123' });
  assert.equal(state, 'vortex');

  state = transitionContactVortexState(state, { type: 'VORTEX_COMPLETE' });
  assert.equal(state, 'confirmed');

  state = transitionContactVortexState(state, { type: 'RESET' });
  assert.equal(state, 'idle');

  // Direct success from idle supports fallback submit path
  assert.equal(
    transitionContactVortexState('idle', { type: 'SUBMIT_SUCCESS' }),
    'vortex',
  );
  // Reset cancels an in-flight vortex cleanly
  assert.equal(
    transitionContactVortexState('vortex', { type: 'RESET' }),
    'idle',
  );
});

test('transitionContactVortexState blocks duplicate submits and invalid transitions', () => {
  assert.equal(transitionContactVortexState('submitting', { type: 'SUBMIT_START' }), 'submitting');
  assert.equal(transitionContactVortexState('vortex', { type: 'SUBMIT_START' }), 'vortex');
  assert.equal(transitionContactVortexState('confirmed', { type: 'SUBMIT_START' }), 'confirmed');
  assert.equal(transitionContactVortexState('vortex', { type: 'SUBMIT_SUCCESS' }), 'vortex');
  assert.equal(transitionContactVortexState('confirmed', { type: 'SUBMIT_SUCCESS' }), 'confirmed');
  assert.equal(transitionContactVortexState('idle', { type: 'VORTEX_COMPLETE' }), 'idle');
  assert.equal(transitionContactVortexState('submitting', { type: 'VORTEX_COMPLETE' }), 'submitting');
  assert.equal(transitionContactVortexState('idle', { type: 'SUBMIT_ERROR' }), 'idle');
  assert.equal(transitionContactVortexState('idle', { type: 'RESET' }), 'idle');
});

test('computeVortexElementTransform starts at identity, spirals inward monotonically, and swallows cleanly', () => {
  const dx0 = 180;
  const dy0 = -120;
  const maxR = 400;

  const start = computeVortexElementTransform(dx0, dy0, maxR, 0, 0);
  assert.equal(start.tx, 0);
  assert.equal(start.ty, 0);
  assert.equal(start.rotDeg, 0);
  assert.equal(start.scaleX, 1);
  assert.equal(start.scaleY, 1);
  assert.equal(start.opacity, 1);
  assert.equal(start.blurPx, 0);
  assert.equal(start.swallowed, false);

  let prevRadius = Math.hypot(dx0, dy0);
  for (const prog of [0.12, 0.24, 0.36, 0.48, 0.56]) {
    const step = computeVortexElementTransform(dx0, dy0, maxR, prog, 0);
    const radius = Math.hypot(dx0 + step.tx, dy0 + step.ty);
    assert.ok(radius < prevRadius, `expected radius at ${prog} (${radius.toFixed(2)}) < ${prevRadius.toFixed(2)}`);
    assert.ok(step.rotDeg > 0);
    assert.ok(step.opacity >= 0 && step.opacity <= 1);
    assert.ok(step.blurPx >= 0);
    assert.equal(step.swallowed, false);
    prevRadius = radius;
  }

  const swallowed = computeVortexElementTransform(dx0, dy0, maxR, VORTEX_SWALLOW_THRESHOLD, 0.04);
  assert.equal(swallowed.tx, -dx0);
  assert.equal(swallowed.ty, -dy0);
  assert.equal(swallowed.opacity, 0);
  assert.equal(swallowed.swallowed, true);
});

test('computeVortexPhases sequences swallow before overlay reveal and clamps invalid inputs', () => {
  const p0 = computeVortexPhases(0);
  assert.equal(p0.swirlIntensity, 0);
  assert.equal(p0.coreBloom, 0);
  assert.equal(p0.rippleProgress, 0);
  assert.equal(p0.shouldSwallowForeground, false);
  assert.equal(p0.shouldRevealOverlay, false);

  const pMid = computeVortexPhases(0.4);
  assert.equal(pMid.swirlIntensity, 1);
  assert.equal(pMid.shouldSwallowForeground, false);
  assert.equal(pMid.shouldRevealOverlay, false);

  const pBloom = computeVortexPhases(0.62);
  assert.ok(Math.abs(pBloom.coreBloom - 1) < 1e-9, `expected peak coreBloom ~1, got ${pBloom.coreBloom}`);
  assert.equal(pBloom.shouldSwallowForeground, true);
  assert.equal(pBloom.shouldRevealOverlay, false);

  const pReveal = computeVortexPhases(VORTEX_OVERLAY_TRIGGER);
  assert.equal(pReveal.shouldSwallowForeground, true);
  assert.equal(pReveal.shouldRevealOverlay, true);
  assert.ok(pReveal.rippleProgress > 0 && pReveal.rippleProgress < 1);

  const pEnd = computeVortexPhases(1);
  assert.equal(pEnd.swirlIntensity, 0);
  assert.equal(pEnd.coreBloom, 0);
  assert.equal(pEnd.rippleProgress, 1);

  for (const invalid of [Number.NaN, -5, 42]) {
    const out = computeVortexPhases(invalid);
    assert.ok(Number.isFinite(out.swirlIntensity) && out.swirlIntensity >= 0 && out.swirlIntensity <= 1);
    assert.ok(Number.isFinite(out.coreBloom) && out.coreBloom >= 0 && out.coreBloom <= 1);
    assert.ok(Number.isFinite(out.rippleProgress) && out.rippleProgress >= 0 && out.rippleProgress <= 1);
  }
});
