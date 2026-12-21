/**
 * Pure scroll-driven Team ambient wash calculations.
 * Maps the #teams section's viewport geometry into a smooth [0, 1]
 * atmospheric intensity that drives the unified canvas, top header frost,
 * and 3D sovereign coin lighting temperature.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface TeamWashThresholds {
  /** Fraction of viewport height where entry ramp begins (section top entering from bottom). */
  enterStartRatio: number;
  /** Fraction of viewport height where entry ramp reaches full intensity. */
  enterEndRatio: number;
  /** Fraction of viewport height where exit ramp begins (section bottom rising from bottom). */
  exitStartRatio: number;
  /** Fraction of viewport height where exit ramp completes back to alabaster. */
  exitEndRatio: number;
}

export type TeamWashState = 'alabaster' | 'transitioning' | 'team';

export const ALABASTER_RGB: RgbColor = { r: 250, g: 249, b: 246 };
export const TEAM_STEEL_RGB: RgbColor = { r: 217, g: 224, b: 230 };

export const DEFAULT_WASH_THRESHOLDS: TeamWashThresholds = {
  enterStartRatio: 0.86,
  enterEndRatio: 0.28,
  exitStartRatio: 0.62,
  exitEndRatio: 0.16,
};

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes target Team wash progress [0, 1] from the #teams section's
 * viewport-relative top/bottom coordinates and the current viewport height.
 */
export function computeTeamWashProgress(
  rectTop: number,
  rectBottom: number,
  viewportHeight: number,
  thresholds: TeamWashThresholds = DEFAULT_WASH_THRESHOLDS
): number {
  if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) {
    return 0;
  }

  const enterStart = viewportHeight * thresholds.enterStartRatio;
  const enterEnd = viewportHeight * thresholds.enterEndRatio;
  const exitStart = viewportHeight * thresholds.exitStartRatio;
  const exitEnd = viewportHeight * thresholds.exitEndRatio;

  // Ramps 0 -> 1 as section top rises from enterStart up to enterEnd
  const enterProgress = smoothstep(enterStart, enterEnd, rectTop);

  // Stays 1 while section bottom is below exitStart, then ramps 1 -> 0 as it rises to exitEnd
  const exitProgress = smoothstep(exitEnd, exitStart, rectBottom);

  return clamp01(Math.min(enterProgress, exitProgress));
}

export function getTeamWashState(progress: number): TeamWashState {
  const p = clamp01(progress);
  if (p <= 0.04) return 'alabaster';
  if (p >= 0.92) return 'team';
  return 'transitioning';
}

export function lerpRgb(from: RgbColor, to: RgbColor, t: number): RgbColor {
  const k = clamp01(t);
  return {
    r: Math.round(from.r + (to.r - from.r) * k),
    g: Math.round(from.g + (to.g - from.g) * k),
    b: Math.round(from.b + (to.b - from.b) * k),
  };
}

export function formatRgba(color: RgbColor, alpha: number): string {
  const a = clamp01(alpha);
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${Number(a.toFixed(3))})`;
}

export function stepDampedWash(
  current: number,
  target: number,
  dtSeconds = 1 / 60,
  speed = 12,
  reducedMotion = false
): number {
  const t = clamp01(target);
  if (reducedMotion) return t;
  const c = clamp01(current);
  const clampedDt = Math.max(0.004, Math.min(0.12, Number.isFinite(dtSeconds) ? dtSeconds : 1 / 60));
  const alpha = 1 - Math.exp(-clampedDt * speed);
  const next = c + (t - c) * alpha;
  if (Math.abs(t - next) < 0.0015) return t;
  return clamp01(next);
}
