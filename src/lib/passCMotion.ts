/**
 * Pure math & formatting helpers for Pass C:
 * - Case Study drawer reading progress hairline
 * - Scope Architect rolling tabular numeral interpolation
 */

export interface BudgetRange {
  minK: number;
  maxK: number;
  plus: boolean;
}

/**
 * Computes normalized reading progress in [0, 1] inside a scrollable container.
 */
export function computeReadingProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  if (
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(scrollHeight) ||
    !Number.isFinite(clientHeight)
  ) {
    return 0;
  }
  const maxScroll = scrollHeight - clientHeight;
  if (maxScroll <= 1) return 0;
  const ratio = scrollTop / maxScroll;
  return Math.max(0, Math.min(1, ratio));
}

/**
 * Parses Scope Architect budget strings such as "$8k – $14k" or "$32k – $50k+".
 */
export function parseBudgetRange(label: string): BudgetRange | null {
  if (typeof label !== 'string') return null;
  const match = label.match(/\$(\d+)k\s*[–-]\s*\$(\d+)k(\+)?/i);
  if (!match) return null;
  return {
    minK: Number.parseInt(match[1], 10),
    maxK: Number.parseInt(match[2], 10),
    plus: Boolean(match[3]),
  };
}

/**
 * Interpolates smoothly between two Scope Architect budget brackets at eased progress t in [0, 1].
 */
export function interpolateBudgetLabel(
  from: BudgetRange,
  to: BudgetRange,
  t: number
): string {
  const clamped = !Number.isFinite(t) ? 1 : Math.max(0, Math.min(1, t));
  const minK = Math.round(from.minK + (to.minK - from.minK) * clamped);
  const maxK = Math.round(from.maxK + (to.maxK - from.maxK) * clamped);
  const suffix = to.plus && clamped >= 0.85 ? '+' : '';
  return `$${minK}k – $${maxK}k${suffix}`;
}

/**
 * Interpolates smoothly between two integer counts (e.g. sprints or weeks) with proper pluralization.
 */
export function interpolateCountLabel(
  fromVal: number,
  toVal: number,
  t: number,
  unitSingular: string,
  unitPlural: string
): string {
  const clamped = !Number.isFinite(t) ? 1 : Math.max(0, Math.min(1, t));
  const current = Math.round(fromVal + (toVal - fromVal) * clamped);
  return `${current} ${current === 1 ? unitSingular : unitPlural}`;
}
