// Pure URL deep-linking & Scope Architect preset serialization logic.

export const CASE_STUDY_IDS = ['hems', 'kinetic', 'bambino'] as const;
export type CaseStudyId = (typeof CASE_STUDY_IDS)[number];

export const VALID_PLATFORMS = ['web-flagship', 'fullstack-saas', 'automation-erp', 'spatial-iot'] as const;
export type ScopePlatformKey = (typeof VALID_PLATFORMS)[number];

export const VALID_CAPABILITIES = [
  'webgl-3d',
  'websockets',
  'billing',
  'auth-rbac',
  'ai-pipeline',
  'audit-sec',
] as const;
export type ScopeCapabilityKey = (typeof VALID_CAPABILITIES)[number];

export const VALID_VELOCITIES = ['mvp', 'production', 'enterprise'] as const;
export type ScopeVelocityKey = (typeof VALID_VELOCITIES)[number];

export interface ScopePresetDefinition {
  preset: CaseStudyId;
  label: string;
  platform: ScopePlatformKey;
  caps: ScopeCapabilityKey[];
  vel: ScopeVelocityKey;
}

export const CASE_STUDY_SCOPE_PRESETS: Record<CaseStudyId, ScopePresetDefinition> = {
  hems: {
    preset: 'hems',
    label: 'HEMS Architecture',
    platform: 'spatial-iot',
    caps: ['websockets', 'audit-sec'],
    vel: 'enterprise',
  },
  kinetic: {
    preset: 'kinetic',
    label: 'Kinetic Engine',
    platform: 'automation-erp',
    caps: ['ai-pipeline', 'websockets'],
    vel: 'production',
  },
  bambino: {
    preset: 'bambino',
    label: 'Bambino Spatial World',
    platform: 'spatial-iot',
    caps: ['webgl-3d', 'billing'],
    vel: 'production',
  },
};

export interface ParsedScopeQuery {
  hasParams: boolean;
  platformKey: ScopePlatformKey;
  capabilities: ScopeCapabilityKey[];
  velocityKey: ScopeVelocityKey;
  step: number;
  preset: CaseStudyId | '';
}

export function parseCaseStudyHash(hash: string): CaseStudyId | null {
  if (!hash) return null;
  const cleaned = hash.replace(/^#/, '').trim().toLowerCase();
  const match = cleaned.match(/^case-study=([a-z0-9-]+)$/);
  if (!match) return null;
  const id = match[1];
  return (CASE_STUDY_IDS as readonly string[]).includes(id) ? (id as CaseStudyId) : null;
}

export function buildCaseStudyHash(id: CaseStudyId): string {
  return `#case-study=${id}`;
}

export function buildScopePresetUrl(id: CaseStudyId): string {
  const def = CASE_STUDY_SCOPE_PRESETS[id];
  const params = new URLSearchParams();
  params.set('platform', def.platform);
  if (def.caps.length > 0) {
    params.set('caps', def.caps.join(','));
  }
  params.set('vel', def.vel);
  params.set('preset', def.preset);
  return `/scope?${params.toString()}`;
}

export function parseScopeQuery(search: string): ParsedScopeQuery {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const rawPreset = (params.get('preset') || '').trim().toLowerCase();
  const preset: CaseStudyId | '' = (CASE_STUDY_IDS as readonly string[]).includes(rawPreset)
    ? (rawPreset as CaseStudyId)
    : '';

  const presetDef = preset ? CASE_STUDY_SCOPE_PRESETS[preset] : null;

  const rawPlatform = (params.get('platform') || '').trim().toLowerCase();
  const platformKey: ScopePlatformKey = (VALID_PLATFORMS as readonly string[]).includes(rawPlatform)
    ? (rawPlatform as ScopePlatformKey)
    : presetDef
      ? presetDef.platform
      : 'web-flagship';

  const rawCapsParam = params.get('caps');
  const capabilities: ScopeCapabilityKey[] = [];
  if (rawCapsParam !== null) {
    for (const token of rawCapsParam.split(',')) {
      const key = token.trim().toLowerCase();
      if (
        (VALID_CAPABILITIES as readonly string[]).includes(key) &&
        !capabilities.includes(key as ScopeCapabilityKey)
      ) {
        capabilities.push(key as ScopeCapabilityKey);
      }
    }
  } else if (presetDef) {
    capabilities.push(...presetDef.caps);
  }

  const rawVel = (params.get('vel') || '').trim().toLowerCase();
  const velocityKey: ScopeVelocityKey = (VALID_VELOCITIES as readonly string[]).includes(rawVel)
    ? (rawVel as ScopeVelocityKey)
    : presetDef
      ? presetDef.vel
      : 'mvp';

  const rawStep = parseInt(params.get('step') || '1', 10);
  const step = Number.isFinite(rawStep) ? Math.max(1, Math.min(4, rawStep)) : 1;

  const hasParams =
    params.has('platform') ||
    params.has('caps') ||
    params.has('vel') ||
    params.has('step') ||
    params.has('preset');

  return {
    hasParams,
    platformKey,
    capabilities,
    velocityKey,
    step,
    preset,
  };
}

export function serializeScopeQuery(input: {
  platformKey: string;
  capabilities: string[];
  velocityKey: string;
  step?: number;
  preset?: string;
}): string {
  const params = new URLSearchParams();
  const platform = (VALID_PLATFORMS as readonly string[]).includes(input.platformKey)
    ? input.platformKey
    : 'web-flagship';
  params.set('platform', platform);

  const validCaps = Array.isArray(input.capabilities)
    ? input.capabilities.filter((c, i, arr) =>
        (VALID_CAPABILITIES as readonly string[]).includes(c) && arr.indexOf(c) === i
      )
    : [];
  if (validCaps.length > 0) {
    params.set('caps', validCaps.join(','));
  }

  const vel = (VALID_VELOCITIES as readonly string[]).includes(input.velocityKey)
    ? input.velocityKey
    : 'mvp';
  params.set('vel', vel);

  if (typeof input.step === 'number' && input.step >= 2 && input.step <= 4) {
    params.set('step', String(Math.round(input.step)));
  }

  if (input.preset && (CASE_STUDY_IDS as readonly string[]).includes(input.preset)) {
    params.set('preset', input.preset);
  }

  return `?${params.toString()}`;
}
