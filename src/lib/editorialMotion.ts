/**
 * Pure math helpers for Samaria Tech's Pass B editorial choreography:
 * - Optical inner-frame parallax for project visuals
 * - Capped stagger scheduling for credential ledgers & archive rows
 * - Immediate-visibility guard so above-the-fold elements never stall hidden
 */

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Maps a frame's vertical center relative to the viewport center [-1, 1]
 * into a subtle inner-image vertical offset in pixels [-maxShiftPx, +maxShiftPx].
 */
export function computeFrameParallaxOffset(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
  maxShiftPx = 16,
  reducedMotion = false
): number {
  if (
    reducedMotion ||
    !Number.isFinite(rectTop) ||
    !Number.isFinite(rectHeight) ||
    !Number.isFinite(viewportHeight) ||
    viewportHeight <= 0 ||
    rectHeight <= 0
  ) {
    return 0;
  }

  const frameCenter = rectTop + rectHeight * 0.5;
  const viewportCenter = viewportHeight * 0.5;
  const halfSpan = (viewportHeight + rectHeight) * 0.5;
  const normalized = clamp((frameCenter - viewportCenter) / halfSpan, -1, 1);
  const shift = normalized * maxShiftPx;

  return Math.abs(shift) < 0.05 ? 0 : Number(shift.toFixed(2));
}

/**
 * Deterministic capped stagger delay in milliseconds for architectural rows.
 */
export function computeStaggerDelayMs(
  index: number,
  baseDelayMs = 60,
  stepMs = 55,
  maxDelayMs = 420
): number {
  const safeIndex = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
  return Math.min(maxDelayMs, Math.max(0, baseDelayMs + safeIndex * stepMs));
}

/**
 * Returns true if an element is already inside or above the reveal zone
 * on initial load, so it should reveal immediately without waiting for scroll.
 */
export function shouldRevealImmediately(
  rectTop: number,
  viewportHeight: number,
  revealThresholdRatio = 0.96
): boolean {
  if (!Number.isFinite(rectTop) || !Number.isFinite(viewportHeight) || viewportHeight <= 0) {
    return true;
  }
  return rectTop <= viewportHeight * revealThresholdRatio;
}
