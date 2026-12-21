/**
 * Pure visual & editorial math for Samaria Tech aesthetic polish:
 * - Scroll-synced 3D sovereign coin studio lighting interpolation
 * - Sidebar chapter index rail active section resolution
 * - Monograph essay reading time & scroll progress calculations
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export type CoinLightingMode = 'champagne' | 'steel-silver' | 'burgundy-gold';

export interface CoinStudioLighting {
  mode: CoinLightingMode;
  hemiSky: RgbColor;
  hemiGround: RgbColor;
  keyColor: RgbColor;
  keyIntensity: number;
  fillColor: RgbColor;
  fillIntensity: number;
  rimColor: RgbColor;
  rimIntensity: number;
  gleamColor: RgbColor;
  gleamIntensity: number;
}

export interface ChapterBounds {
  id: string;
  top: number;
  bottom: number;
}

export interface ActiveChapterState {
  activeIndex: number;
  activeId: string;
  indicatorRatio: number;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  return {
    r: Math.round(lerp(a.r, b.r, t)),
    g: Math.round(lerp(a.g, b.g, t)),
    b: Math.round(lerp(a.b, b.b, t)),
  };
}

export function rgbToHex(c: RgbColor): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
}

// Act 1: Hero & Work — warm champagne daylight
const CHAMPAGNE = {
  hemiSky: { r: 255, g: 248, b: 234 },
  hemiGround: { r: 68, g: 51, b: 27 },
  keyColor: { r: 255, g: 250, b: 232 },
  keyIntensity: 3.05,
  fillColor: { r: 255, g: 232, b: 170 },
  fillIntensity: 1.8,
  rimColor: { r: 255, g: 255, b: 255 },
  rimIntensity: 2.45,
  gleamColor: { r: 255, g: 245, b: 216 },
  gleamIntensity: 2.0,
};

// Act 2: Team Steel-Mist Wash — cool architectural steel-silver reflection
const STEEL_SILVER = {
  hemiSky: { r: 221, g: 234, b: 247 },
  hemiGround: { r: 43, g: 54, b: 68 },
  keyColor: { r: 237, g: 244, b: 252 },
  keyIntensity: 2.95,
  fillColor: { r: 198, g: 216, b: 235 },
  fillIntensity: 1.95,
  rimColor: { r: 212, g: 230, b: 250 },
  rimIntensity: 2.85,
  gleamColor: { r: 235, g: 244, b: 255 },
  gleamIntensity: 2.15,
};

// Act 3: Contact — deep royal burgundy rim kiss & warm champagne-gold glint
const BURGUNDY_GOLD = {
  hemiSky: { r: 247, g: 234, b: 230 },
  hemiGround: { r: 58, g: 19, b: 32 },
  keyColor: { r: 255, g: 242, b: 220 },
  keyIntensity: 3.15,
  fillColor: { r: 212, g: 155, b: 106 },
  fillIntensity: 1.9,
  rimColor: { r: 201, g: 81, b: 114 },
  rimIntensity: 3.1,
  gleamColor: { r: 246, g: 207, b: 119 },
  gleamIntensity: 2.45,
};

/**
 * Computes studio light colors & intensities for the 3D sovereign coin
 * from the live Team steel-mist wash progress and Contact entry progress.
 */
export function computeCoinStudioLighting(
  teamWashProgress: number,
  contactProgress: number
): CoinStudioLighting {
  const teamT = clamp01(teamWashProgress);
  const contactT = clamp01(contactProgress);

  const hemiSky = lerpRgb(lerpRgb(CHAMPAGNE.hemiSky, STEEL_SILVER.hemiSky, teamT), BURGUNDY_GOLD.hemiSky, contactT);
  const hemiGround = lerpRgb(lerpRgb(CHAMPAGNE.hemiGround, STEEL_SILVER.hemiGround, teamT), BURGUNDY_GOLD.hemiGround, contactT);
  const keyColor = lerpRgb(lerpRgb(CHAMPAGNE.keyColor, STEEL_SILVER.keyColor, teamT), BURGUNDY_GOLD.keyColor, contactT);
  const fillColor = lerpRgb(lerpRgb(CHAMPAGNE.fillColor, STEEL_SILVER.fillColor, teamT), BURGUNDY_GOLD.fillColor, contactT);
  const rimColor = lerpRgb(lerpRgb(CHAMPAGNE.rimColor, STEEL_SILVER.rimColor, teamT), BURGUNDY_GOLD.rimColor, contactT);
  const gleamColor = lerpRgb(lerpRgb(CHAMPAGNE.gleamColor, STEEL_SILVER.gleamColor, teamT), BURGUNDY_GOLD.gleamColor, contactT);

  const keyIntensity = Number(
    lerp(lerp(CHAMPAGNE.keyIntensity, STEEL_SILVER.keyIntensity, teamT), BURGUNDY_GOLD.keyIntensity, contactT).toFixed(3)
  );
  const fillIntensity = Number(
    lerp(lerp(CHAMPAGNE.fillIntensity, STEEL_SILVER.fillIntensity, teamT), BURGUNDY_GOLD.fillIntensity, contactT).toFixed(3)
  );
  const rimIntensity = Number(
    lerp(lerp(CHAMPAGNE.rimIntensity, STEEL_SILVER.rimIntensity, teamT), BURGUNDY_GOLD.rimIntensity, contactT).toFixed(3)
  );
  const gleamIntensity = Number(
    lerp(lerp(CHAMPAGNE.gleamIntensity, STEEL_SILVER.gleamIntensity, teamT), BURGUNDY_GOLD.gleamIntensity, contactT).toFixed(3)
  );

  let mode: CoinLightingMode = 'champagne';
  if (contactT >= 0.45) {
    mode = 'burgundy-gold';
  } else if (teamT >= 0.45) {
    mode = 'steel-silver';
  }

  return {
    mode,
    hemiSky,
    hemiGround,
    keyColor,
    keyIntensity,
    fillColor,
    fillIntensity,
    rimColor,
    rimIntensity,
    gleamColor,
    gleamIntensity,
  };
}

/**
 * Determines which chapter in the sidebar rail is currently active based on
 * viewport-relative section bounds.
 */
export function resolveActiveChapterIndex(
  chapters: ChapterBounds[],
  viewportHeight: number,
  isNearPageBottom = false
): ActiveChapterState {
  if (!chapters.length) {
    return { activeIndex: 0, activeId: '', indicatorRatio: 0 };
  }
  if (isNearPageBottom) {
    const lastIdx = chapters.length - 1;
    return {
      activeIndex: lastIdx,
      activeId: chapters[lastIdx].id,
      indicatorRatio: 1,
    };
  }

  const anchorY = Math.max(120, viewportHeight * 0.36);
  let activeIndex = 0;

  for (let i = 0; i < chapters.length; i += 1) {
    if (chapters[i].top <= anchorY) {
      activeIndex = i;
    }
  }

  const ratio = chapters.length > 1 ? activeIndex / (chapters.length - 1) : 0;
  return {
    activeIndex,
    activeId: chapters[activeIndex].id,
    indicatorRatio: Number(ratio.toFixed(4)),
  };
}

/**
 * Computes calm, honest reading time for monograph essays.
 */
export function estimateReadingMinutes(text: string, wordsPerMinute = 200): number {
  const cleaned = String(text || '').replace(/<[^>]*>/g, ' ').trim();
  if (!cleaned) return 1;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / Math.max(120, wordsPerMinute)));
}

/**
 * Computes clamped 0..1 vertical reading progress for long-form essay pages.
 */
export function computeEssayReadingProgress(
  scrollY: number,
  docHeight: number,
  viewportHeight: number
): number {
  const maxScroll = Math.max(0, docHeight - viewportHeight);
  if (maxScroll <= 1) return 0;
  return Number(clamp01(scrollY / maxScroll).toFixed(4));
}
