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
