// Pure URL deep-linking & Scope Architect preset serialization logic.

export const CASE_STUDY_IDS = ['hems', 'kinetic', 'bambino', 'national-sports'] as const;
export type CaseStudyId = (typeof CASE_STUDY_IDS)[number];

export const ENGAGEMENT_PRESET_IDS = [
  'turnkey-build',
  'managed-it',
  'sprint-capacity',
  'dpo-compliance',
  'hardware-office',
] as const;
export type EngagementPresetId = (typeof ENGAGEMENT_PRESET_IDS)[number];

export type ScopePresetId = CaseStudyId | EngagementPresetId;
export const ALL_SCOPE_PRESET_IDS: readonly ScopePresetId[] = [
  ...CASE_STUDY_IDS,
  ...ENGAGEMENT_PRESET_IDS,
];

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
  preset: ScopePresetId;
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
    caps: ['websockets', 'auth-rbac', 'audit-sec'],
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
  'national-sports': {
    preset: 'national-sports',
    label: 'National Sports Ecosystem',
    platform: 'fullstack-saas',
    caps: ['billing', 'auth-rbac', 'audit-sec'],
    vel: 'enterprise',
  },
};

export const ALL_SCOPE_PRESETS: Record<ScopePresetId, ScopePresetDefinition> = {
  ...CASE_STUDY_SCOPE_PRESETS,
  'turnkey-build': {
    preset: 'turnkey-build',
    label: 'Turnkey Project Build',
    platform: 'fullstack-saas',
    caps: ['auth-rbac', 'billing'],
    vel: 'production',
  },
  'managed-it': {
    preset: 'managed-it',
    label: 'Managed IT Retainer',
    platform: 'automation-erp',
    caps: ['audit-sec', 'auth-rbac'],
    vel: 'enterprise',
  },
  'sprint-capacity': {
    preset: 'sprint-capacity',
    label: 'Dedicated Sprint Capacity',
    platform: 'fullstack-saas',
    caps: ['ai-pipeline', 'websockets'],
    vel: 'production',
  },
  'dpo-compliance': {
    preset: 'dpo-compliance',
    label: 'Statutory DPO Retainer',
    platform: 'automation-erp',
    caps: ['audit-sec'],
    vel: 'mvp',
  },
  'hardware-office': {
    preset: 'hardware-office',
    label: 'Hardware & Office Deployment',
    platform: 'web-flagship',
    caps: ['audit-sec'],
    vel: 'mvp',
  },
};

export interface ParsedScopeQuery {
  hasParams: boolean;
  platformKey: ScopePlatformKey;
  capabilities: ScopeCapabilityKey[];
  velocityKey: ScopeVelocityKey;
  step: number;
  preset: ScopePresetId | '';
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

export function buildScopePresetUrl(id: ScopePresetId): string {
  const def = ALL_SCOPE_PRESETS[id];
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
  const preset: ScopePresetId | '' = (ALL_SCOPE_PRESET_IDS as readonly string[]).includes(rawPreset)
    ? (rawPreset as ScopePresetId)
    : '';

  const presetDef = preset ? ALL_SCOPE_PRESETS[preset] : null;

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

  if (input.preset && (ALL_SCOPE_PRESET_IDS as readonly string[]).includes(input.preset)) {
    params.set('preset', input.preset);
  }

  return `?${params.toString()}`;
}
