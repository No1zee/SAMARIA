// Pure finite state machine and spiral vortex kinematics for the #contact
// "Start a conversation." foreground metamorphosis and confirmation overlay.

export const VORTEX_DURATION_MS = 1450;
export const VORTEX_REDUCED_DURATION_MS = 180;
export const VORTEX_SWALLOW_THRESHOLD = 0.62;
export const VORTEX_OVERLAY_TRIGGER = 0.70;

export type ContactVortexState = 'idle' | 'submitting' | 'vortex' | 'confirmed';

export type ContactVortexEvent =
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS'; referenceCode?: string }
  | { type: 'SUBMIT_ERROR' }
  | { type: 'VORTEX_COMPLETE' }
  | { type: 'RESET' };

export interface VortexElementTransform {
  tx: number;
  ty: number;
  rotDeg: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  blurPx: number;
  swallowed: boolean;
}

export interface VortexPhases {
  swirlIntensity: number;
  coreBloom: number;
  rippleProgress: number;
  shouldSwallowForeground: boolean;
  shouldRevealOverlay: boolean;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function smoothstep(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

/**
 * Transitions the contact vortex finite state machine cleanly while blocking
 * double-submissions and invalid out-of-order events.
 */
export function transitionContactVortexState(
  state: ContactVortexState,
  event: ContactVortexEvent,
): ContactVortexState {
  switch (event.type) {
    case 'SUBMIT_START':
      return state === 'idle' ? 'submitting' : state;
    case 'SUBMIT_SUCCESS':
      return state === 'idle' || state === 'submitting' ? 'vortex' : state;
    case 'SUBMIT_ERROR':
      return state === 'submitting' ? 'idle' : state;
    case 'VORTEX_COMPLETE':
      return state === 'vortex' ? 'confirmed' : state;
    case 'RESET':
      return state === 'submitting' || state === 'vortex' || state === 'confirmed'
        ? 'idle'
        : state;
    default:
      return state;
  }
}

/**
 * Computes the spiral inward transform for a single foreground element given
 * its initial offset `(dx0, dy0)` from the vortex singularity center.
 */
export function computeVortexElementTransform(
  dx0: number,
  dy0: number,
  maxRadius: number,
  progress: number,
  stagger: number = 0,
): VortexElementTransform {
  const safeDx = Number.isFinite(dx0) ? dx0 : 0;
  const safeDy = Number.isFinite(dy0) ? dy0 : 0;
  const safeMaxR = Math.max(1, Number.isFinite(maxRadius) ? maxRadius : 1);
  const safeStagger = Math.max(0, Math.min(0.25, Number.isFinite(stagger) ? stagger : 0));
  const clampedProgress = clamp01(progress);

  const span = Math.max(0.1, VORTEX_SWALLOW_THRESHOLD - safeStagger);
  const p = clamp01((clampedProgress - safeStagger) / span);

  if (p <= 0) {
    return {
      tx: 0,
      ty: 0,
      rotDeg: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      blurPx: 0,
      swallowed: false,
    };
  }

  if (p >= 1) {
    return {
      tx: -safeDx,
      ty: -safeDy,
      rotDeg: 185,
      scaleX: 0.08,
      scaleY: 0.06,
      opacity: 0,
      blurPx: 10,
      swallowed: true,
    };
  }

  const r0 = Math.hypot(safeDx, safeDy);
  const theta0 = Math.atan2(safeDy, safeDx);
  const rNorm = Math.min(1, r0 / safeMaxR);

  const rScale = 1 - Math.pow(p, 3.2);
  const swirl = (2.85 + 0.65 * rNorm) * Math.pow(p, 1.85);
  const currX = r0 * rScale * Math.cos(theta0 + swirl);
  const currY = r0 * rScale * Math.sin(theta0 + swirl);

  const tx = currX - safeDx;
  const ty = currY - safeDy;
  const rotDeg = swirl * (180 / Math.PI) * 0.68;
  const scaleX = Math.max(
    0.06,
    (1 - 0.88 * Math.pow(p, 1.6)) * (1 + 0.22 * Math.sin(p * Math.PI)),
  );
  const scaleY = Math.max(0.05, 1 - 0.92 * Math.pow(p, 1.45));
  const blurPx = 10 * Math.pow(p, 2.1);
  const opacity =
    p < 0.72
      ? 1 - 0.25 * Math.pow(p / 0.72, 2)
      : Math.max(0, 0.75 * (1 - (p - 0.72) / 0.28));

  return {
    tx,
    ty,
    rotDeg,
    scaleX,
    scaleY,
    opacity,
    blurPx,
    swallowed: false,
  };
}

/**
 * Maps normalized vortex progress `[0, 1]` to canvas energy phases and
 * choreography milestones (foreground swallow precedes overlay reveal).
 */
export function computeVortexPhases(progress: number): VortexPhases {
  const t = clamp01(progress);

  let swirlIntensity = 0;
  if (t > 0 && t < 0.74) {
    if (t < 0.22) {
      swirlIntensity = smoothstep(t / 0.22);
    } else if (t <= 0.56) {
      swirlIntensity = 1;
    } else {
      swirlIntensity = smoothstep(1 - (t - 0.56) / 0.18);
    }
  }

  let coreBloom = 0;
  if (t > 0.48 && t < 0.78) {
    if (t <= 0.62) {
      coreBloom = smoothstep((t - 0.48) / 0.14);
    } else {
      coreBloom = smoothstep(1 - (t - 0.62) / 0.16);
    }
  }

  const rippleProgress = t <= 0.58 ? 0 : clamp01((t - 0.58) / 0.42);

  return {
    swirlIntensity,
    coreBloom,
    rippleProgress,
    shouldSwallowForeground: t >= VORTEX_SWALLOW_THRESHOLD,
    shouldRevealOverlay: t >= VORTEX_OVERLAY_TRIGGER,
  };
}
