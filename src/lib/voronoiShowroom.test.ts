import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePowerVoronoiCells,
  generateBalancedHomePositions,
} from './voronoiShowroom';

test('generateBalancedHomePositions produces 9 bounded separated seeds on desktop and mobile', () => {
  for (const [width, height, padding] of [
    [1200, 540, 16],
    [360, 540, 10],
  ]) {
    const pts = generateBalancedHomePositions(9, width, height, padding);
    assert.equal(pts.length, 9);
    for (let i = 0; i < pts.length; i++) {
      assert.ok(Number.isFinite(pts[i].x) && Number.isFinite(pts[i].y));
      assert.ok(pts[i].x >= padding && pts[i].x <= width - padding);
      assert.ok(pts[i].y >= padding && pts[i].y <= height - padding);
      for (let j = i + 1; j < pts.length; j++) {
        const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        assert.ok(dist > 40, `seeds ${i} and ${j} too close (${dist.toFixed(1)}px) on ${width}x${height}`);
      }
    }
  }
});

test('computePowerVoronoiCells returns 9 valid bounded convex cells with rounded SVG paths', () => {
  const width = 1200;
  const height = 540;
  const padding = 16;
  const seeds = generateBalancedHomePositions(9, width, height, padding);
  const cells = computePowerVoronoiCells(
    seeds.map((s) => ({ ...s, weight: 0 })),
    width,
    height,
    padding,
    10,
    22,
  );

  assert.equal(cells.length, 9);
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    assert.ok(c.polygon.length >= 3, `cell ${i} should have >= 3 vertices`);
    assert.ok(c.area > 0, `cell ${i} should have positive area`);
    assert.ok(c.inscribedRadius > 0, `cell ${i} should have positive inscribed radius`);
    assert.ok(c.centroid.x > padding && c.centroid.x < width - padding);
    assert.ok(c.centroid.y > padding && c.centroid.y < height - padding);
    assert.match(c.path, /^M .+ Q .+ Z$/);
  }
});

test('increasing a site power weight expands its Voronoi cell territory', () => {
  const width = 1200;
  const height = 540;
  const padding = 16;
  const seeds = generateBalancedHomePositions(9, width, height, padding);
  const avgArea = ((width - padding * 2) * (height - padding * 2)) / 9;

  const equalCells = computePowerVoronoiCells(
    seeds.map((s) => ({ ...s, weight: 0 })),
    width,
    height,
    padding,
    10,
    22,
  );
  const expandedCells = computePowerVoronoiCells(
    seeds.map((s, idx) => ({
      ...s,
      weight: idx === 4 ? avgArea * 0.56 : -avgArea * 0.08,
    })),
    width,
    height,
    padding,
    10,
    22,
  );

  assert.ok(
    expandedCells[4].area > equalCells[4].area,
    `expected weighted cell area (${expandedCells[4].area.toFixed(1)}) > equal area (${equalCells[4].area.toFixed(1)})`,
  );
});

test('computePowerVoronoiCells safely handles empty sites and tiny bounds', () => {
  assert.deepEqual(computePowerVoronoiCells([], 800, 400, 16, 10, 20), []);
  assert.deepEqual(
    computePowerVoronoiCells([{ x: 10, y: 10, weight: 0 }], 20, 20, 16, 10, 20),
    [],
  );
  assert.deepEqual(generateBalancedHomePositions(0, 800, 400, 16), []);
});
