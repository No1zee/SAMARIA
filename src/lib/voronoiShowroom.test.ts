import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFTERGLOW_FADE_SECONDS,
  AFTERGLOW_HOLD_SECONDS,
  TWINKLE_MAX_DURATION,
  TWINKLE_MIN_DURATION,
  computeAfterglowLevel,
  computeCellLogoScale,
  computeLogoColorReveal,
  computeOpticalLogoBox,
  computePowerVoronoiCells,
  computeTwinkleEnvelope,
  generateBalancedHomePositions,
  selectNextTwinkleIndex,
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

test('computeAfterglowLevel holds full color then smoothly fades to zero', () => {
  const hold = AFTERGLOW_HOLD_SECONDS;
  const fade = AFTERGLOW_FADE_SECONDS;

  assert.equal(computeAfterglowLevel(-0.2, hold, fade), 1);
  assert.equal(computeAfterglowLevel(0, hold, fade), 1);
  assert.equal(computeAfterglowLevel(hold * 0.5, hold, fade), 1);
  assert.equal(computeAfterglowLevel(hold, hold, fade), 1);

  const q1 = computeAfterglowLevel(hold + fade * 0.25, hold, fade);
  const mid = computeAfterglowLevel(hold + fade * 0.5, hold, fade);
  const q3 = computeAfterglowLevel(hold + fade * 0.75, hold, fade);
  assert.ok(q1 < 1 && q1 > mid);
  assert.ok(Math.abs(mid - 0.5) < 1e-9, `expected midpoint smoothstep ~0.5, got ${mid}`);
  assert.ok(q3 < mid && q3 > 0);

  assert.equal(computeAfterglowLevel(hold + fade, hold, fade), 0);
  assert.equal(computeAfterglowLevel(hold + fade + 1, hold, fade), 0);
  assert.equal(computeAfterglowLevel(hold + 0.01, hold, 0), 0);
});

test('computeTwinkleEnvelope produces smooth bounded asymmetric flash well below strobing rates', () => {
  assert.ok(TWINKLE_MIN_DURATION >= 1.0 && TWINKLE_MAX_DURATION >= TWINKLE_MIN_DURATION);

  const dur = 1.6;
  assert.deepEqual(computeTwinkleEnvelope(-0.1, dur), { colorBoost: 0, glint: 0 });
  assert.deepEqual(computeTwinkleEnvelope(0, dur), { colorBoost: 0, glint: 0 });
  assert.deepEqual(computeTwinkleEnvelope(dur, dur), { colorBoost: 0, glint: 0 });
  assert.deepEqual(computeTwinkleEnvelope(dur + 0.5, dur), { colorBoost: 0, glint: 0 });
  assert.deepEqual(computeTwinkleEnvelope(0.5, 0), { colorBoost: 0, glint: 0 });

  const rise = computeTwinkleEnvelope(dur * 0.17, dur);
  const peak = computeTwinkleEnvelope(dur * 0.34, dur);
  const fallEarly = computeTwinkleEnvelope(dur * 0.55, dur);
  const fallLate = computeTwinkleEnvelope(dur * 0.85, dur);

  assert.ok(Math.abs(peak.colorBoost - 1) < 1e-9);
  assert.ok(Math.abs(peak.glint - 1) < 1e-9);
  assert.ok(rise.colorBoost > 0 && rise.colorBoost < peak.colorBoost);
  assert.ok(fallEarly.colorBoost < peak.colorBoost && fallEarly.colorBoost > fallLate.colorBoost);
  assert.ok(fallLate.colorBoost > 0);

  for (let step = 1; step < 20; step++) {
    const sample = computeTwinkleEnvelope((dur * step) / 20, dur);
    assert.ok(sample.colorBoost >= 0 && sample.colorBoost <= 1);
    assert.ok(sample.glint >= 0 && sample.glint <= 1);
    assert.ok(sample.colorBoost >= sample.glint);
  }
});

test('computeLogoColorReveal prioritizes active state, maxes afterglow/twinkle, and clamps to [0, 1]', () => {
  assert.equal(computeLogoColorReveal(true, 0, 0), 1);
  assert.equal(computeLogoColorReveal(true, -0.5, 0.2), 1);
  assert.equal(computeLogoColorReveal(false, 0.65, 0.3), 0.65);
  assert.equal(computeLogoColorReveal(false, 0.2, 0.82), 0.82);
  assert.equal(computeLogoColorReveal(false, 1.5, 0.2), 1);
  assert.equal(computeLogoColorReveal(false, -0.3, -0.1), 0);
  assert.equal(computeLogoColorReveal(false, Number.NaN, 0.4), 0.4);
});

test('selectNextTwinkleIndex avoids repeating lastIndex when alternatives exist', () => {
  assert.equal(selectNextTwinkleIndex(4, [false, false, false, false], 1, 0.5), -1);
  assert.equal(selectNextTwinkleIndex(4, [false, true, false, false], 1, 0.5), 1);

  for (let i = 0; i < 10; i++) {
    const picked = selectNextTwinkleIndex(5, [true, true, true, true, true], 2, i / 10);
    assert.notEqual(picked, 2);
    assert.ok(picked >= 0 && picked < 5);
  }

  assert.equal(selectNextTwinkleIndex(3, [true, false, true], 0, 0.99), 2);
  assert.equal(selectNextTwinkleIndex(3, [true, false, true], 0, 1.5), 2);
});

test('computeOpticalLogoBox balances ink mass across heavy discs and airy marks', () => {
  const heavy = computeOpticalLogoBox({ aspect: 1.0, fillDensity: 0.5, contentSpan: 0.9 });
  const airy = computeOpticalLogoBox({ aspect: 1.0, fillDensity: 0.185, contentSpan: 0.9 });

  const heavyArea = heavy.width * heavy.height;
  const airyArea = airy.width * airy.height;
  assert.ok(heavyArea < airyArea, `expected heavy disc area (${heavyArea}) < airy mark area (${airyArea})`);

  const heavyMass = heavyArea * Math.sqrt(0.5);
  const airyMass = airyArea * Math.sqrt(0.185);
  const ratio = heavyMass / airyMass;
  assert.ok(ratio > 0.75 && ratio < 1.35, `expected balanced ink mass ratio, got ${ratio.toFixed(2)}`);
});

test('computeOpticalLogoBox lifts internally padded viewBoxes and preserves aspect ratio', () => {
  const tight = computeOpticalLogoBox({ aspect: 1.0, fillDensity: 0.24, contentSpan: 0.9 });
  const padded = computeOpticalLogoBox({ aspect: 1.0, fillDensity: 0.24, contentSpan: 0.65 });
  assert.ok(padded.width > tight.width && padded.height > tight.height);

  const wide = computeOpticalLogoBox({ aspect: 2.15, fillDensity: 0.217, contentSpan: 0.91 });
  const wideAspect = wide.width / wide.height;
  assert.ok(Math.abs(wideAspect - 2.15) < 0.08, `expected aspect ~2.15, got ${wideAspect.toFixed(2)}`);
});

test('computeCellLogoScale keeps wide and square logos inside inscribed cell radius', () => {
  const cases = [
    { r: 44, w: 108, h: 50 },
    { r: 62, w: 96, h: 96 },
    { r: 96, w: 108, h: 50 },
    { r: 112, w: 72, h: 72 },
  ];
  for (const c of cases) {
    const scale = computeCellLogoScale(c.r, c.w, c.h);
    assert.ok(Number.isFinite(scale) && scale > 0);
    const halfDiag = Math.hypot(c.w * scale * 0.5, c.h * scale * 0.5);
    assert.ok(
      halfDiag <= c.r * 0.84 + 1e-6,
      `halfDiag (${halfDiag.toFixed(1)}) exceeded limit (${(c.r * 0.84).toFixed(1)}) for r=${c.r}`,
    );
  }
});
