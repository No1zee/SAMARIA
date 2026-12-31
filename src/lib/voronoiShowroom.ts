// Bounded Weighted Power Voronoi geometry engine ported from No1zee/Partner-section.

export interface Point {
  x: number;
  y: number;
}

export interface WeightedSite {
  x: number;
  y: number;
  weight: number;
}

export interface VoronoiCellGeometry {
  polygon: Point[];
  centroid: Point;
  area: number;
  inscribedRadius: number;
  path: string;
}

/**
 * Clips a convex polygon against the half-plane:
 *   (p - planePt) · normal >= 0
 */
export function clipPolygonHalfPlane(
  polygon: Point[],
  planePt: Point,
  normal: Point,
): Point[] {
  const count = polygon.length;
  if (count === 0) return [];

  const output: Point[] = [];
  let prev = polygon[count - 1];
  let prevDist = (prev.x - planePt.x) * normal.x + (prev.y - planePt.y) * normal.y;

  for (let i = 0; i < count; i++) {
    const curr = polygon[i];
    const currDist = (curr.x - planePt.x) * normal.x + (curr.y - planePt.y) * normal.y;

    const prevInside = prevDist >= 0;
    const currInside = currDist >= 0;

    if (currInside) {
      if (!prevInside) {
        const denom = prevDist - currDist;
        const t = Math.abs(denom) > 1e-9 ? prevDist / denom : 0.5;
        output.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
      output.push(curr);
    } else if (prevInside) {
      const denom = prevDist - currDist;
      const t = Math.abs(denom) > 1e-9 ? prevDist / denom : 0.5;
      output.push({
        x: prev.x + (curr.x - prev.x) * t,
        y: prev.y + (curr.y - prev.y) * t,
      });
    }

    prev = curr;
    prevDist = currDist;
  }

  return output;
}

/**
 * Computes area-weighted centroid, unsigned area, and inscribed radius of a simple polygon.
 */
export function computePolygonMetrics(polygon: Point[]): {
  centroid: Point;
  area: number;
  inscribedRadius: number;
} {
  const n = polygon.length;
  if (n < 3) {
    const fallback = polygon[0] ?? { x: 0, y: 0 };
    return { centroid: fallback, area: 0, inscribedRadius: 0 };
  }

  let signedArea2 = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    const cross = a.x * b.y - b.x * a.y;
    signedArea2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }

  const area = Math.abs(signedArea2) * 0.5;
  if (area < 1e-3) {
    let ax = 0;
    let ay = 0;
    for (let i = 0; i < n; i++) {
      ax += polygon[i].x;
      ay += polygon[i].y;
    }
    return { centroid: { x: ax / n, y: ay / n }, area: 0, inscribedRadius: 0 };
  }

  const centroid = {
    x: cx / (3 * signedArea2),
    y: cy / (3 * signedArea2),
  };

  let minEdgeDist = Infinity;
  for (let i = 0; i < n; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const edgeLen = Math.hypot(dx, dy);
    if (edgeLen < 1e-5) continue;
    const dist =
      Math.abs((centroid.x - a.x) * dy - (centroid.y - a.y) * dx) / edgeLen;
    if (dist < minEdgeDist) {
      minEdgeDist = dist;
    }
  }

  return {
    centroid,
    area,
    inscribedRadius: Number.isFinite(minEdgeDist) ? minEdgeDist : 0,
  };
}

/**
 * Converts a convex polygon into a smooth filleted SVG path using clamped
 * quadratic Bezier corners so adjacent facets never self-intersect.
 */
export function polygonToRoundedPath(polygon: Point[], cornerRadius: number): string {
  const n = polygon.length;
  if (n < 3) return '';

  const clean: Point[] = [];
  for (let i = 0; i < n; i++) {
    const curr = polygon[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(curr.x - prev.x, curr.y - prev.y) > 0.75) {
      clean.push(curr);
    }
  }
  if (
    clean.length > 2 &&
    Math.hypot(
      clean[0].x - clean[clean.length - 1].x,
      clean[0].y - clean[clean.length - 1].y,
    ) <= 0.75
  ) {
    clean.pop();
  }

  const m = clean.length;
  if (m < 3) return '';

  const segments: string[] = [];

  for (let i = 0; i < m; i++) {
    const prev = clean[(i - 1 + m) % m];
    const curr = clean[i];
    const next = clean[(i + 1) % m];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1e-4 || len2 < 1e-4) continue;

    const r = Math.min(cornerRadius, len1 * 0.42, len2 * 0.42);
    const startX = curr.x + (v1x / len1) * r;
    const startY = curr.y + (v1y / len1) * r;
    const endX = curr.x + (v2x / len2) * r;
    const endY = curr.y + (v2y / len2) * r;

    if (segments.length === 0) {
      segments.push(`M ${startX.toFixed(2)} ${startY.toFixed(2)}`);
    } else {
      segments.push(`L ${startX.toFixed(2)} ${startY.toFixed(2)}`);
    }
    segments.push(
      `Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`,
    );
  }

  segments.push('Z');
  return segments.join(' ');
}

/**
 * Computes exact bounded Weighted Power Voronoi cells with uniform architectural
 * channel gaps between every pair of neighboring facets.
 */
export function computePowerVoronoiCells(
  sites: WeightedSite[],
  width: number,
  height: number,
  padding: number,
  gap: number,
  cornerRadius: number,
): VoronoiCellGeometry[] {
  const count = sites.length;
  if (count === 0 || width <= padding * 2 || height <= padding * 2) {
    return [];
  }

  const halfGap = gap * 0.5;
  const bounds: Point[] = [
    { x: padding, y: padding },
    { x: width - padding, y: padding },
    { x: width - padding, y: height - padding },
    { x: padding, y: height - padding },
  ];

  const cells: VoronoiCellGeometry[] = new Array(count);

  for (let i = 0; i < count; i++) {
    const si = sites[i];
    let poly = bounds;

    for (let j = 0; j < count; j++) {
      if (i === j) continue;
      const sj = sites[j];
      const dx = sj.x - si.x;
      const dy = sj.y - si.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1e-4) continue;

      const ux = dx / dist;
      const uy = dy / dist;

      const rawShift = (si.weight - sj.weight) / (2 * dist);
      const maxShift = dist * 0.24;
      const shift = Math.max(-maxShift, Math.min(maxShift, rawShift));

      const midX = (si.x + sj.x) * 0.5;
      const midY = (si.y + sj.y) * 0.5;

      const planePt = {
        x: midX + (shift - halfGap) * ux,
        y: midY + (shift - halfGap) * uy,
      };

      const normal = { x: -ux, y: -uy };
      poly = clipPolygonHalfPlane(poly, planePt, normal);
      if (poly.length < 3) break;
    }

    const { centroid, area, inscribedRadius } = computePolygonMetrics(poly);
    const path = polygonToRoundedPath(poly, cornerRadius);

    cells[i] = {
      polygon: poly,
      centroid: poly.length >= 3 ? centroid : { x: si.x, y: si.y },
      area,
      inscribedRadius,
      path,
    };
  }

  return cells;
}

/**
 * Generates an organic, aspect-aware staggered architectural seed layout
 * so the showroom stays balanced across desktop, tablet, and mobile viewports.
 */
export function generateBalancedHomePositions(
  count: number,
  width: number,
  height: number,
  padding: number,
): Point[] {
  if (count <= 0) return [];

  const innerW = Math.max(100, width - padding * 2);
  const innerH = Math.max(100, height - padding * 2);
  const aspect = innerW / innerH;

  const cols = Math.max(1, Math.min(count, Math.round(Math.sqrt(count * aspect))));
  const rows = Math.max(1, Math.ceil(count / cols));

  const positions: Point[] = [];
  let placed = 0;

  for (let r = 0; r < rows; r++) {
    const remaining = count - placed;
    const rowsLeft = rows - r;
    const itemsInRow = Math.ceil(remaining / rowsLeft);

    const cellH = innerH / rows;
    const cellW = innerW / itemsInRow;

    const rowShear = r % 2 === 0 ? -0.075 : 0.075;

    for (let c = 0; c < itemsInRow; c++) {
      const idx = placed;
      const angle = idx * 2.399963229728653;
      const jitterX = Math.cos(angle) * cellW * 0.12;
      const jitterY = Math.sin(angle) * cellH * 0.12;

      const x = padding + (c + 0.5 + rowShear) * cellW + jitterX;
      const y = padding + (r + 0.5) * cellH + jitterY;

      positions.push({
        x: Math.max(padding + cellW * 0.22, Math.min(width - padding - cellW * 0.22, x)),
        y: Math.max(padding + cellH * 0.22, Math.min(height - padding - cellH * 0.22, y)),
      });
      placed++;
    }
  }

  return positions;
}

export const AFTERGLOW_HOLD_SECONDS = 0.75;
export const AFTERGLOW_FADE_SECONDS = 1.65;
export const TWINKLE_MIN_DURATION = 1.35;
export const TWINKLE_MAX_DURATION = 1.85;

export interface TwinkleSample {
  colorBoost: number;
  glint: number;
}

/**
 * Computes the delayed fade-out (afterglow) color level after a pointer leaves
 * or a touch ends. Holds at full intensity for `holdDuration`, then smoothly
 * decays to 0 over `fadeDuration` via a cubic smoothstep curve.
 */
export function computeAfterglowLevel(
  elapsedSinceRelease: number,
  holdDuration: number = AFTERGLOW_HOLD_SECONDS,
  fadeDuration: number = AFTERGLOW_FADE_SECONDS,
): number {
  if (!Number.isFinite(elapsedSinceRelease) || elapsedSinceRelease <= 0) {
    return 1;
  }
  const safeHold = Math.max(0, Number.isFinite(holdDuration) ? holdDuration : 0);
  if (elapsedSinceRelease <= safeHold) {
    return 1;
  }
  if (!Number.isFinite(fadeDuration) || fadeDuration <= 0) {
    return 0;
  }
  const u = (elapsedSinceRelease - safeHold) / fadeDuration;
  if (u >= 1) {
    return 0;
  }
  const rem = 1 - u;
  return rem * rem * (3 - 2 * rem);
}

/**
 * Samples an asymmetric smoothstep twinkle pulse (quick luminous rise over
 * the first 34%, gentle tail decay over the remaining 66%) returning color
 * reveal boost and optical sparkle glint intensities in [0, 1].
 */
export function computeTwinkleEnvelope(
  elapsed: number,
  duration: number,
): TwinkleSample {
  if (
    !Number.isFinite(elapsed) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    elapsed <= 0 ||
    elapsed >= duration
  ) {
    return { colorBoost: 0, glint: 0 };
  }
  const t = elapsed / duration;
  let wave: number;
  if (t < 0.34) {
    const r = t / 0.34;
    wave = r * r * (3 - 2 * r);
  } else {
    const f = (t - 0.34) / 0.66;
    const inv = 1 - f;
    wave = inv * inv * (3 - 2 * inv);
  }
  return {
    colorBoost: Math.pow(wave, 0.75),
    glint: Math.pow(wave, 1.8),
  };
}

/**
 * Combines active hover/focus/touch state, delayed afterglow decay, and
 * ambient twinkle color boost into a unified color reveal clamped to [0, 1].
 */
export function computeLogoColorReveal(
  isActive: boolean,
  afterglowLevel: number,
  twinkleColorBoost: number,
): number {
  const safeAfterglow = Number.isFinite(afterglowLevel) ? afterglowLevel : 0;
  const safeTwinkle = Number.isFinite(twinkleColorBoost) ? twinkleColorBoost : 0;
  const raw = isActive ? 1 : Math.max(safeAfterglow, safeTwinkle);
  return Math.max(0, Math.min(1, raw));
}

/**
 * Selects the next eligible client index to twinkle, avoiding immediate
 * repeats of `lastIndex` whenever another eligible candidate exists.
 */
export function selectNextTwinkleIndex(
  count: number,
  eligibleMask: boolean[],
  lastIndex: number,
  randomValue: number,
): number {
  const eligible: number[] = [];
  for (let i = 0; i < count; i++) {
    if (Boolean(eligibleMask[i])) {
      eligible.push(i);
    }
  }
  if (eligible.length === 0) {
    return -1;
  }
  const pool =
    eligible.length > 1
      ? eligible.filter((idx) => idx !== lastIndex)
      : eligible;
  const r = Number.isFinite(randomValue)
    ? Math.max(0, Math.min(0.999999, randomValue))
    : 0;
  return pool[Math.floor(r * pool.length)];
}

export interface OpticalLogoParams {
  aspect: number;
  fillDensity: number;
  contentSpan?: number;
  targetArea?: number;
}

export interface OpticalLogoBox {
  width: number;
  height: number;
  opticalScale: number;
}

/**
 * Computes a normalized outer logo box so marks with different aspect ratios,
 * ink fill densities, and internal viewBox whitespace read with equal visual
 * weight across Voronoi facets.
 */
export function computeOpticalLogoBox(params: OpticalLogoParams): OpticalLogoBox {
  const safeAspect = Number.isFinite(params.aspect)
    ? Math.max(0.5, Math.min(3.2, params.aspect))
    : 1;
  const safeFill = Number.isFinite(params.fillDensity)
    ? Math.max(0.1, Math.min(0.75, params.fillDensity))
    : 0.24;
  const safeSpan = Number.isFinite(params.contentSpan)
    ? Math.max(0.5, Math.min(1, params.contentSpan as number))
    : 0.9;
  const targetArea = Number.isFinite(params.targetArea) && (params.targetArea as number) > 0
    ? (params.targetArea as number)
    : 5200;

  const densityAdjust = Math.pow(0.24 / safeFill, 0.24);
  const aspectDamp = safeAspect > 1.25 ? Math.pow(safeAspect, -0.08) : 1;
  const effectiveArea = targetArea * densityAdjust * aspectDamp;
  const spanAdjust = Math.max(0.92, Math.min(1.32, 0.88 / safeSpan));

  const visibleWidth = Math.sqrt(effectiveArea * safeAspect);
  const visibleHeight = visibleWidth / safeAspect;
  const width = Math.round(visibleWidth * spanAdjust);
  const height = Math.round(visibleHeight * spanAdjust);

  return {
    width,
    height,
    opticalScale: Number((densityAdjust * aspectDamp * spanAdjust).toFixed(4)),
  };
}

/**
 * Computes a responsive transform scale for a normalized logo box so it scales
 * proportionally with its Voronoi cell while keeping its half-diagonal safely
 * inside `inscribedRadius * 0.84`.
 */
export function computeCellLogoScale(
  inscribedRadius: number,
  boxWidth: number,
  boxHeight: number,
): number {
  const safeRadius = Number.isFinite(inscribedRadius) ? Math.max(12, inscribedRadius) : 48;
  const safeW = Number.isFinite(boxWidth) ? Math.max(1, boxWidth) : 82;
  const safeH = Number.isFinite(boxHeight) ? Math.max(1, boxHeight) : 82;

  const baseRatio = Math.max(0.56, Math.min(1.06, safeRadius / 80));
  const halfDiag = Math.hypot(safeW * 0.5, safeH * 0.5);
  const maxFitScale = (safeRadius * 0.84) / halfDiag;
  return Math.min(baseRatio, maxFitScale);
}
