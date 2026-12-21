/**
 * Pure math for the living Calacatta Gold marble background shader.
 * Maps scroll position and 3-act atmospheric transitions (Hero/Work -> Team -> Contact)
 * into deterministic domain-warp phase, mineral cloud tint, dove-slate vein color,
 * and hairline sovereign-gold fissure accents.
 */

export interface MarbleVec3 {
  r: number;
  g: number;
  b: number;
}

export type MarbleRegime = 'calacatta-gold' | 'carrara-slate' | 'imperial-vein';

export interface MarbleUniformState {
  regime: MarbleRegime;
  scrollProgress: number;
  warpPhase: number;
  verticalDrift: number;
  cloudColor: MarbleVec3;
  slateVeinColor: MarbleVec3;
  goldVeinColor: MarbleVec3;
  goldIntensity: number;
  veinOpacity: number;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: MarbleVec3, b: MarbleVec3, t: number): MarbleVec3 {
  return {
    r: Number(lerp(a.r, b.r, t).toFixed(4)),
    g: Number(lerp(a.g, b.g, t).toFixed(4)),
    b: Number(lerp(a.b, b.b, t).toFixed(4)),
  };
}

// Normalized linear RGB (0..1) palettes tuned for high-legibility whisper-subtle honed stone
const CALACATTA_HERO = {
  cloud: { r: 0.875, g: 0.855, b: 0.822 }, // warm travertine alabaster cloud
  slate: { r: 0.635, g: 0.665, b: 0.705 }, // cool dove-gray mineral vein
  gold: { r: 0.795, g: 0.605, b: 0.225 },  // 22K sovereign gold hairline fissure
  goldIntensity: 1.0,
  veinOpacity: 0.92,
};

const CARRARA_TEAM = {
  cloud: { r: 0.725, g: 0.778, b: 0.832 }, // cool architectural steel-slate cloud
  slate: { r: 0.485, g: 0.548, b: 0.618 }, // deeper slate mineral vein
  gold: { r: 0.735, g: 0.665, b: 0.485 },  // muted champagne-silver mineral glint
  goldIntensity: 0.56,
  veinOpacity: 0.86,
};

const IMPERIAL_CONTACT = {
  cloud: { r: 0.882, g: 0.848, b: 0.828 }, // warm ivory-rose stone cloud
  slate: { r: 0.585, g: 0.365, b: 0.435 }, // whisper burgundy-slate mineral shadow
  gold: { r: 0.835, g: 0.625, b: 0.215 },  // richer sovereign gold fissure
  goldIntensity: 1.15,
  veinOpacity: 0.96,
};

export function computeMarbleUniforms(
  scrollY: number,
  maxScroll: number,
  teamWashProgress: number,
  contactProgress: number,
  reducedMotion = false
): MarbleUniformState {
  const scrollProgress = maxScroll > 1 ? clamp01(scrollY / maxScroll) : 0;
  const teamT = clamp01(teamWashProgress);
  const contactT = clamp01(contactProgress);

  // Under reduced motion, freeze spatial warp at a serene balanced composition
  const effectiveScroll = reducedMotion ? 0.18 : scrollProgress;
  const warpPhase = Number((0.35 + effectiveScroll * 2.45).toFixed(4));
  const verticalDrift = Number((effectiveScroll * 0.65).toFixed(4));

  const cloudColor = lerpVec3(
    lerpVec3(CALACATTA_HERO.cloud, CARRARA_TEAM.cloud, teamT),
    IMPERIAL_CONTACT.cloud,
    contactT
  );
  const slateVeinColor = lerpVec3(
    lerpVec3(CALACATTA_HERO.slate, CARRARA_TEAM.slate, teamT),
    IMPERIAL_CONTACT.slate,
    contactT
  );
  const goldVeinColor = lerpVec3(
    lerpVec3(CALACATTA_HERO.gold, CARRARA_TEAM.gold, teamT),
    IMPERIAL_CONTACT.gold,
    contactT
  );

  const goldIntensity = Number(
    lerp(lerp(CALACATTA_HERO.goldIntensity, CARRARA_TEAM.goldIntensity, teamT), IMPERIAL_CONTACT.goldIntensity, contactT).toFixed(3)
  );
  const veinOpacity = Number(
    lerp(lerp(CALACATTA_HERO.veinOpacity, CARRARA_TEAM.veinOpacity, teamT), IMPERIAL_CONTACT.veinOpacity, contactT).toFixed(3)
  );

  let regime: MarbleRegime = 'calacatta-gold';
  if (contactT >= 0.45) {
    regime = 'imperial-vein';
  } else if (teamT >= 0.45) {
    regime = 'carrara-slate';
  }

  return {
    regime,
    scrollProgress: Number(scrollProgress.toFixed(4)),
    warpPhase,
    verticalDrift,
    cloudColor,
    slateVeinColor,
    goldVeinColor,
    goldIntensity,
    veinOpacity,
  };
}
