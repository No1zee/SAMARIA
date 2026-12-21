import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCoinStudioLighting,
  resolveActiveChapterIndex,
  estimateReadingMinutes,
  computeEssayReadingProgress,
  rgbToHex,
} from './aestheticPolish.ts';

test('computeCoinStudioLighting transitions cleanly across champagne, steel-silver, and burgundy-gold acts', () => {
  const hero = computeCoinStudioLighting(0, 0);
  assert.equal(hero.mode, 'champagne');
  assert.equal(rgbToHex(hero.rimColor), '#ffffff');

  const team = computeCoinStudioLighting(1, 0);
  assert.equal(team.mode, 'steel-silver');
  assert.ok(team.rimColor.b > team.rimColor.r, 'steel-silver rim should skew cool blue-silver');
  assert.ok(team.rimIntensity > hero.rimIntensity);

  const contact = computeCoinStudioLighting(0, 1);
  assert.equal(contact.mode, 'burgundy-gold');
  assert.ok(contact.rimColor.r > contact.rimColor.g, 'burgundy-gold rim should carry warm burgundy hue');
  assert.ok(contact.gleamIntensity > hero.gleamIntensity, 'contact gleam should intensify into champagne gold');
});

test('resolveActiveChapterIndex tracks anchor threshold and locks onto final chapter near page bottom', () => {
  const chapters = [
    { id: 'top', top: -1200, bottom: -300 },
    { id: 'what-we-do', top: -280, bottom: 900 },
    { id: 'teams', top: 920, bottom: 2100 },
    { id: 'contact', top: 2120, bottom: 3000 },
  ];

  const work = resolveActiveChapterIndex(chapters, 900, false);
  assert.equal(work.activeIndex, 1);
  assert.equal(work.activeId, 'what-we-do');

  const bottom = resolveActiveChapterIndex(chapters, 900, true);
  assert.equal(bottom.activeIndex, 3);
  assert.equal(bottom.activeId, 'contact');
  assert.equal(bottom.indicatorRatio, 1);
});

test('estimateReadingMinutes strips HTML and computes honest minimum 1-minute reading stamps', () => {
  assert.equal(estimateReadingMinutes(''), 1);
  const sample = Array(420).fill('engineering').join(' ');
  assert.equal(estimateReadingMinutes(`<p>${sample}</p>`, 200), 2);
});

test('computeEssayReadingProgress clamps cleanly between 0 and 1', () => {
  assert.equal(computeEssayReadingProgress(0, 2400, 900), 0);
  assert.equal(computeEssayReadingProgress(750, 2400, 900), 0.5);
  assert.equal(computeEssayReadingProgress(9999, 2400, 900), 1);
  assert.equal(computeEssayReadingProgress(100, 800, 900), 0);
});
