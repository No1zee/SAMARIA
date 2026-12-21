import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContactShadow,
  createInitialFlipState,
  triggerCoinFlip,
  stepCoinFlip,
} from './coinPhysics';

test('computeContactShadow narrows horizontally when coin turns edge-on and darkens when lower', () => {
  const flatLow = computeContactShadow(-0.036, 0, 0, 0);
  const flatHigh = computeContactShadow(0.036, 0, 0, 0);
  const edgeOn = computeContactShadow(0, Math.PI / 2, 0, 0);

  assert.ok(flatLow.opacity > flatHigh.opacity, 'lower bob produces denser contact shadow');
  assert.ok(edgeOn.scaleX < flatLow.scaleX, 'edge-on coin casts narrower horizontal shadow');
  assert.ok(edgeOn.opacity < flatLow.opacity, 'edge-on coin casts lighter shadow');
});

test('triggerCoinFlip + stepCoinFlip completes a smooth 180-degree flip to reverse seal', () => {
  let state = createInitialFlipState();
  state = triggerCoinFlip(state, false);
  assert.equal(state.active, true);
  assert.equal(state.flipCount, 1);

  let face: 'obverse' | 'reverse' = 'obverse';
  for (let i = 0; i < 60; i += 1) {
    const stepped = stepCoinFlip(state, 1 / 60, false);
    state = stepped.state;
    face = stepped.face;
  }

  assert.equal(state.active, false);
  assert.equal(face, 'reverse');
  assert.ok(Math.abs(state.currentAngle - Math.PI) < 1e-6);

  // Flip back to obverse
  state = triggerCoinFlip(state, false);
  assert.equal(state.flipCount, 2);
  const reducedSnap = stepCoinFlip(state, 1 / 60, true);
  assert.equal(reducedSnap.state.active, false);
  assert.equal(reducedSnap.face, 'obverse');
  assert.ok(Math.abs(reducedSnap.state.currentAngle - Math.PI * 2) < 1e-6);
});
