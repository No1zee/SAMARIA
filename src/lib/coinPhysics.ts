// Pure physics helpers for the 3D Sovereign Coin contact shadow and ceremonial 180-degree flip.

export interface CoinShadowMetrics {
  scaleX: number;
  scaleY: number;
  opacity: number;
  offsetX: number;
}

export interface CoinFlipState {
  active: boolean;
  elapsed: number;
  duration: number;
  fromAngle: number;
  toAngle: number;
  currentAngle: number;
  flipCount: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;
}

/**
 * Computes physical contact shadow metrics beneath the floating coin.
 * - As the coin floats higher (+bobY), shadow softens and expands slightly.
 * - As the coin turns edge-on (|cos(rotY)| -> 0), shadow narrows horizontally
 *   just like a real cylindrical disc overhead.
 */
export function computeContactShadow(
  bobY: number,
  rotY: number,
  tiltY: number,
  washAmt = 0,
): CoinShadowMetrics {
  const heightNorm = clamp(bobY / 0.04, -1, 1); // -1 lowest, +1 highest
  const faceProjection = Math.abs(Math.cos(rotY)); // 1 = flat face, 0 = edge-on
  const widthFactor = 0.56 + 0.44 * faceProjection;

  const scaleX = Number((widthFactor * (1 + heightNorm * 0.05)).toFixed(4));
  const scaleY = Number((0.94 + 0.06 * faceProjection + heightNorm * 0.04).toFixed(4));
  const baseOpacity = 0.24 - heightNorm * 0.045 - (1 - faceProjection) * 0.065;
  const washAdjustment = clamp(washAmt, 0, 1) * 0.03;
  const opacity = Number(clamp(baseOpacity + washAdjustment, 0.1, 0.34).toFixed(4));
  const offsetX = Number((clamp(tiltY, -0.3, 0.3) * 18).toFixed(2));

  return { scaleX, scaleY, opacity, offsetX };
}

export function createInitialFlipState(): CoinFlipState {
  return {
    active: false,
    elapsed: 0,
    duration: 0.82,
    fromAngle: 0,
    toAngle: 0,
    currentAngle: 0,
    flipCount: 0,
  };
}

export function triggerCoinFlip(state: CoinFlipState, reducedMotion = false): CoinFlipState {
  const nextCount = state.flipCount + 1;
  const target = nextCount * Math.PI;

  if (reducedMotion) {
    return {
      ...state,
      active: false,
      elapsed: state.duration,
      fromAngle: target,
      toAngle: target,
      currentAngle: target,
      flipCount: nextCount,
    };
  }

  return {
    ...state,
    active: true,
    elapsed: 0,
    fromAngle: state.currentAngle,
    toAngle: target,
    flipCount: nextCount,
  };
}

export function stepCoinFlip(
  state: CoinFlipState,
  dt: number,
  reducedMotion = false,
): { state: CoinFlipState; face: 'obverse' | 'reverse' } {
  const safeDt = clamp(dt, 0.001, 0.1);
  if (!state.active) {
    return {
      state,
      face: state.flipCount % 2 === 0 ? 'obverse' : 'reverse',
    };
  }

  if (reducedMotion) {
    const snapped: CoinFlipState = {
      ...state,
      active: false,
      elapsed: state.duration,
      currentAngle: state.toAngle,
    };
    return {
      state: snapped,
      face: snapped.flipCount % 2 === 0 ? 'obverse' : 'reverse',
    };
  }

  const nextElapsed = state.elapsed + safeDt;
  const t = clamp(nextElapsed / state.duration, 0, 1);
  // Ceremonial quintic-out easing with a gentle physical settle
  const eased = 1 - Math.pow(1 - t, 4);
  const currentAngle = state.fromAngle + (state.toAngle - state.fromAngle) * eased;
  const done = t >= 1;

  const nextState: CoinFlipState = {
    ...state,
    active: !done,
    elapsed: done ? state.duration : nextElapsed,
    currentAngle: done ? state.toAngle : currentAngle,
  };

  return {
    state: nextState,
    face: nextState.flipCount % 2 === 0 ? 'obverse' : 'reverse',
  };
}
