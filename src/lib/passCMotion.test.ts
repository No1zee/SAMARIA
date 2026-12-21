import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReadingProgress,
  parseBudgetRange,
  interpolateBudgetLabel,
  interpolateCountLabel,
} from './passCMotion.ts';

test('computeReadingProgress maps scroll positions cleanly and clamps bounds', () => {
  assert.equal(computeReadingProgress(0, 2000, 800), 0);
  assert.equal(computeReadingProgress(600, 2000, 800), 0.5);
  assert.equal(computeReadingProgress(1200, 2000, 800), 1);
  assert.equal(computeReadingProgress(1500, 2000, 800), 1);
  assert.equal(computeReadingProgress(-40, 2000, 800), 0);
  // Non-scrollable content returns 0 instead of NaN/Infinity
  assert.equal(computeReadingProgress(0, 800, 800), 0);
  assert.equal(computeReadingProgress(0, 500, 800), 0);
  assert.equal(computeReadingProgress(Number.NaN, 2000, 800), 0);
});

test('parseBudgetRange parses standard and plus-tier Samaria budget brackets', () => {
  assert.deepEqual(parseBudgetRange('$8k – $14k'), { minK: 8, maxK: 14, plus: false });
  assert.deepEqual(parseBudgetRange('$32k – $50k+'), { minK: 32, maxK: 50, plus: true });
  assert.deepEqual(parseBudgetRange('$18k - $30k'), { minK: 18, maxK: 30, plus: false });
  assert.equal(parseBudgetRange('Custom'), null);
});

test('interpolateBudgetLabel rolls smoothly between brackets and reveals plus near completion', () => {
  const start = { minK: 8, maxK: 14, plus: false };
  const end = { minK: 32, maxK: 50, plus: true };

  assert.equal(interpolateBudgetLabel(start, end, 0), '$8k – $14k');
  assert.equal(interpolateBudgetLabel(start, end, 0.5), '$20k – $32k');
  assert.equal(interpolateBudgetLabel(start, end, 0.9), '$30k – $46k+');
  assert.equal(interpolateBudgetLabel(start, end, 1), '$32k – $50k+');
});

test('interpolateCountLabel interpolates counts with singular/plural grammar', () => {
  assert.equal(interpolateCountLabel(2, 6, 0, 'Sprint', 'Sprints'), '2 Sprints');
  assert.equal(interpolateCountLabel(2, 6, 0.5, 'Sprint', 'Sprints'), '4 Sprints');
  assert.equal(interpolateCountLabel(2, 6, 1, 'Sprint', 'Sprints'), '6 Sprints');
  assert.equal(interpolateCountLabel(1, 1, 1, 'Sprint', 'Sprints'), '1 Sprint');
});
