/**
 * Pure physics & choreography math for Samaria Tech's Pass A signature moments:
 * 1. Bottom SAMARIATECH curtain reveal (desktop wheel overscroll + mobile touch pull-up)
 * 2. Living 3D Sovereign Coin choreography (scroll-velocity torque, pointer parallax, ceremonial pulse)
 */

export interface FooterRevealVisuals {
  progress: number;
  wrapTranslateY: number;
  svgTranslateY: number;
  svgOpacity: number;
}

export interface CoinChoreographyState {
  scrollTorque: number;
  pulseTorque: number;
  gleamBoost: number;
  tiltX: number;
  tiltY: number;
}

export interface CoinChoreographyInput {
  scrollDeltaPx: number;
  pointerNormX: number;
  pointerNormY: number;
  pointerEnabled: boolean;
  pulseStrength: number;
  reducedMotion: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/**
 * Tactile rubber-band curve for mobile bottom pull-up gestures.
 * Converts upward pull distance in CSS pixels into a damped [0, 1] reveal progress.
 */
export function computeTouchPullProgress(pullPx: number, resistance = 135): number {
  if (!Number.isFinite(pullPx) || pullPx <= 0) return 0;
  const safeRes = Math.max(40, Number.isFinite(resistance) ? resistance : 135);
  return clamp01(1 - Math.exp(-pullPx / safeRes));
}

/**
 * Computes eased visual transforms for the SAMARIATECH bottom curtain reveal.
 */
export function computeFooterRevealVisuals(
  rawProgress: number,
  logoHeight: number
): FooterRevealVisuals {
  const p = clamp01(rawProgress);
  const eased = 1 - Math.pow(1 - p, 3);
  const safeHeight = Math.max(0, Number.isFinite(logoHeight) ? logoHeight : 0);

  return {
    progress: eased,
    wrapTranslateY: eased === 0 ? 0 : -safeHeight * eased,
    // Subtle inner depth parallax: wordmark settles upward into place as curtain opens
    svgTranslateY: (1 - eased) * 14,
    // Architectural ink presence strengthens from subtle 0.12 watermark to crisp 0.28 emboss
    svgOpacity: Number((0.12 + eased * 0.16).toFixed(4)),
  };
}

export function createInitialCoinState(): CoinChoreographyState {
  return {
    scrollTorque: 0,
    pulseTorque: 0,
    gleamBoost: 0,
    tiltX: 0,
    tiltY: 0,
  };
}

/**
 * Frame-rate-independent step for the 3D Sovereign Coin's secondary motion:
 * - Clamped scroll-velocity torque impulse with metallic inertia decay
 * - Restrained desktop cursor parallax tilt (±0.14 rad max)
 * - Ceremonial hover/action gleam flare & angular impulse
 */
export function stepCoinChoreography(
  state: CoinChoreographyState,
  input: CoinChoreographyInput,
  dtSeconds = 1 / 60
): CoinChoreographyState {
  if (input.reducedMotion) {
    return createInitialCoinState();
  }

  const dt = clamp(dtSeconds, 0.004, 0.1);

  // 1. Scroll-velocity torque impulse (clamped so brisk scrolling feels weighty, never dizzying)
  const scrollKick = clamp(input.scrollDeltaPx * 0.00045, -0.055, 0.055);
  const scrollDecay = Math.exp(-dt * 4.8);
  let nextScrollTorque = clamp((state.scrollTorque + scrollKick) * scrollDecay, -0.11, 0.11);
  if (Math.abs(nextScrollTorque) < 0.0002) nextScrollTorque = 0;

  // 2. Ceremonial action pulse (hovering Start a Project / Send / opening modal)
  const pulse = clamp01(input.pulseStrength);
  const pulseDecay = Math.exp(-dt * 3.4);
  const gleamDecay = Math.exp(-dt * 2.8);

  let nextPulseTorque = clamp((state.pulseTorque + pulse * 0.065) * pulseDecay, 0, 0.12);
  if (nextPulseTorque < 0.0002) nextPulseTorque = 0;

  let nextGleamBoost = clamp((state.gleamBoost + pulse * 1.35) * gleamDecay, 0, 1.6);
  if (nextGleamBoost < 0.002) nextGleamBoost = 0;

  // 3. Restrained pointer parallax tilt (desktop fine pointer only)
  const maxTilt = 0.14;
  const targetTiltY = input.pointerEnabled ? clamp(input.pointerNormX, -1, 1) * maxTilt : 0;
  const targetTiltX = input.pointerEnabled ? clamp(input.pointerNormY, -1, 1) * (maxTilt * 0.78) : 0;
  const tiltAlpha = 1 - Math.exp(-dt * 6.5);

  const nextTiltX = state.tiltX + (targetTiltX - state.tiltX) * tiltAlpha;
  const nextTiltY = state.tiltY + (targetTiltY - state.tiltY) * tiltAlpha;

  return {
    scrollTorque: nextScrollTorque,
    pulseTorque: nextPulseTorque,
    gleamBoost: nextGleamBoost,
    tiltX: Math.abs(nextTiltX) < 0.0002 ? 0 : nextTiltX,
    tiltY: Math.abs(nextTiltY) < 0.0002 ? 0 : nextTiltY,
  };
}
