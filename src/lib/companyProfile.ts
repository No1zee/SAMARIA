// Verified structured data & pure helpers distilled from the official
// Samaria Tech (Pvt) Ltd 17-page Company Profile and safe HEMS scope facts.

import type { ScopeCapabilityKey, ScopePlatformKey, ScopeVelocityKey } from './deepLinks';

export const OFFICIAL_COMPANY = {
  legalName: 'Samaria Tech (Pvt) Ltd',
  brandName: 'Samaria Tech',
  tagline: 'Next-Generation Software Engineering, AI Automation & Enterprise IT Solutions',
  headquarters: 'Harare, Zimbabwe',
  websiteDisplay: 'samariatech.co.zw',
  websiteUrl: 'https://samariatech.co.zw',
  email: 'info@samariatech.co.zw',
  officeHours: 'Mon–Fri, 08:00–17:00 CAT',
  auditOffer: 'Complimentary 30-minute IT Infrastructure & Compliance Audit',
  profilePdfPath: '/assets/aistudio/content_3A_2F_2Fcom.whatsapp.provider_d5fc19ea.pdf',
  profileDownloadName: 'Samaria-Tech-Company-Profile.pdf',
} as const;

export interface CapabilityPillar {
  number: string;
  title: string;
  summary: string;
  highlights: readonly string[];
}

export const CORE_CAPABILITIES: readonly CapabilityPillar[] = [
  {
    number: '01',
    title: 'Next-Gen Software & Web Platforms',
    summary:
      'Bespoke web & mobile portals, cloud databases (PostgreSQL, Supabase), and multi-currency checkouts engineered with Next.js, React, Node.js, and TypeScript.',
    highlights: ['Paynow, EcoCash & InnBucks', 'Offline-Resilient PWA', 'Role-Based Access Control'],
  },
  {
    number: '02',
    title: 'AI & Business Process Automation',
    summary:
      'Intelligent workflows linking email, WhatsApp, CRMs, and accounting platforms alongside document extraction for invoices, receipts, and executive BI dashboards.',
    highlights: ['WhatsApp & Web Assistants', 'Document OCR Pipelines', 'Executive BI Dashboards'],
  },
  {
    number: '03',
    title: 'Statutory DPO & Regulatory Compliance',
    summary:
      'Designated Data Protection Officer services fulfilling Zimbabwe’s Cyber and Data Protection Act [Chapter 12:07], corporate privacy audits, SOPs, and POTRAZ liaison.',
    highlights: ['Chapter 12:07 DPO', 'POTRAZ Regulatory Liaison', 'Corporate Privacy Audits'],
  },
  {
    number: '04',
    title: 'Enterprise IT Procurement & Infrastructure',
    summary:
      'Vetted sourcing of commercial laptops, servers, and UPS units paired with structured networking, VPNs, Google Workspace / Microsoft 365 setup, and automated cloud backups.',
    highlights: ['Hardware & Server Supply', 'Workspace & M365 Setup', 'Automated Disaster Recovery'],
  },
  {
    number: '05',
    title: 'Managed IT Support & Maintenance',
    summary:
      'SLA-backed remote and on-site helpdesk acting as your dedicated IT department, with proactive security patching, performance tuning, and full asset lifecycle oversight.',
    highlights: ['SLA-Backed Helpdesk', 'Proactive Patching', 'IT Asset Lifecycle'],
  },
] as const;

export interface DeliveryStage {
  step: string;
  title: string;
  detail: string;
}

export const AGILE_DELIVERY_STAGES: readonly DeliveryStage[] = [
  {
    step: '01',
    title: 'Discovery & Free IT Audit',
    detail: 'Operational bottlenecks, infrastructure review, and a transparent technical roadmap.',
  },
  {
    step: '02',
    title: 'Architecture & Prototype',
    detail: 'Clickable UI/UX mockups and database schemas signed off before engineering begins.',
  },
  {
    step: '03',
    title: 'AI-Assisted Sprints',
    detail: 'Clean, modular code delivered in bi-weekly sprints with private staging demos.',
  },
  {
    step: '04',
    title: 'Security & Privacy Audit',
    detail: 'Cross-device QA, vulnerability hardening, and statutory data protection verification.',
  },
  {
    step: '05',
    title: 'Sovereign Handover',
    detail: 'Production launch, team training, full source code & keys, plus 2-month post-launch warranty.',
  },
] as const;

export interface SelectedClient {
  id: string;
  name: string;
  shortName: string;
  domain: string;
  url: string;
  sector: string;
  scope: string;
  accentColor: string;
  logoSrc?: string;
}

export const SELECTED_CLIENTS: readonly SelectedClient[] = [
  {
    id: 'hems',
    name: 'HEMS',
    shortName: 'HEMS',
    domain: 'hems.co.zw',
    url: 'https://www.hems.co.zw',
    sector: 'Emergency Medical Services',
    scope: 'Emergency Telemetry & Public Web Platform',
    accentColor: '#C81E32',
    logoSrc: '/assets/clients/hems.png',
  },
  {
    id: 'shamwari-yerwendo',
    name: 'Shamwari YeRwendo',
    shortName: 'Shamwari YeRwendo',
    domain: 'shamwariyerwendo.org',
    url: 'https://shamwariyerwendo.org',
    sector: 'Counselling & Mental Health',
    scope: 'Web Platform & Digital Presence',
    accentColor: '#14442A',
    logoSrc: '/assets/clients/shamwari-yerwendo.png',
  },
  {
    id: 'cg-gas',
    name: 'CG Gas Zimbabwe',
    shortName: 'CG Gas',
    domain: 'cggaszimbabwe.com',
    url: 'https://cggaszimbabwe.com',
    sector: 'Energy & Water Heating',
    scope: 'Digital Platform & Product Catalog',
    accentColor: '#D96B27',
    logoSrc: '/assets/clients/cg-gas.png',
  },
  {
    id: 'connectlink-properties',
    name: 'Connectlink Properties',
    shortName: 'Connectlink Properties',
    domain: 'connectlinkproperties.co.zw',
    url: 'https://connectlinkproperties.co.zw',
    sector: 'Construction & Fitted Interiors',
    scope: 'Web Platform & Credit Campaigns',
    accentColor: '#B0872B',
    logoSrc: '/assets/clients/connectlink.svg',
  },
  {
    id: 'wayne-grey',
    name: 'Wayne Grey',
    shortName: 'Wayne Grey',
    domain: 'waynegrey.co.zw',
    url: 'https://waynegrey.co.zw',
    sector: 'Construction & Engineering',
    scope: 'Web Architecture, Brand & Campaigns',
    accentColor: '#3D5A80',
    logoSrc: '/assets/clients/wayne-grey.png',
  },
  {
    id: 'disability-digest',
    name: 'Disability Digest',
    shortName: 'Disability Digest',
    domain: 'disabilitydigest.co.zw',
    url: 'https://disabilitydigest.co.zw',
    sector: 'Accessibility & Advocacy',
    scope: 'Digital Publishing & Web Platform',
    accentColor: '#2A6F97',
  },
  {
    id: 'gabe-ram',
    name: 'Gabe Remote Asset Management',
    shortName: 'Gabe Remote Asset Management',
    domain: 'gaberam.com',
    url: 'https://gaberam.com',
    sector: 'Fleet Telemetry & Security',
    scope: 'Website Engineering & Brand Campaigns',
    accentColor: '#1F7A8C',
    logoSrc: '/assets/clients/gabe-ram.webp',
  },
  {
    id: 'tepo-industrial',
    name: 'Tepo Industrial Services',
    shortName: 'Tepo Industrial',
    domain: 'tepoindustrial.com',
    url: 'https://www.tepoindustrial.com',
    sector: 'Industrial Inspection & NDT',
    scope: 'Corporate Brand Collateral',
    accentColor: '#7D1538',
    logoSrc: '/assets/clients/tepo-industrial.svg',
  },
  {
    id: 'yakontent',
    name: 'Yakontent',
    shortName: 'Yakontent',
    domain: 'yakontent.com',
    url: 'https://www.yakontent.com',
    sector: 'Creative Storytelling Studio',
    scope: 'Visual Brand Content',
    accentColor: '#9A6B2F',
    logoSrc: '/assets/clients/yakontent.svg',
  },
] as const;

export const ENGAGEMENT_MODEL_IDS = [
  'turnkey-build',
  'managed-it',
  'sprint-capacity',
  'dpo-compliance',
  'hardware-office',
] as const;
export type EngagementModelId = (typeof ENGAGEMENT_MODEL_IDS)[number];

export interface EngagementModelPreset {
  id: EngagementModelId;
  shortLabel: string;
  title: string;
  bestFor: string;
  platform: ScopePlatformKey;
  caps: readonly ScopeCapabilityKey[];
  vel: ScopeVelocityKey;
}

export const ENGAGEMENT_MODELS: readonly EngagementModelPreset[] = [
  {
    id: 'turnkey-build',
    shortLabel: 'Turnkey Build',
    title: 'Turnkey Project Build',
    bestFor: 'Fixed-scope milestones, sign-off gates & 2-month post-launch warranty.',
    platform: 'fullstack-saas',
    caps: ['auth-rbac', 'billing'],
    vel: 'production',
  },
  {
    id: 'managed-it',
    shortLabel: 'Managed IT Retainer',
    title: 'Managed IT & Retainer Partnership',
    bestFor: 'Dependable SLA-backed outsourced IT department & proactive maintenance.',
    platform: 'automation-erp',
    caps: ['audit-sec', 'auth-rbac'],
    vel: 'enterprise',
  },
  {
    id: 'sprint-capacity',
    shortLabel: 'Sprint Capacity',
    title: 'Dedicated Engineering Sprint Capacity',
    bestFor: 'Monthly senior engineering & AI-assisted product velocity.',
    platform: 'fullstack-saas',
    caps: ['ai-pipeline', 'websockets'],
    vel: 'production',
  },
  {
    id: 'dpo-compliance',
    shortLabel: 'Statutory DPO',
    title: 'Statutory DPO & Compliance Retainer',
    bestFor: 'Chapter 12:07 compliance, legal audits, staff training & POTRAZ liaison.',
    platform: 'automation-erp',
    caps: ['audit-sec'],
    vel: 'mvp',
  },
  {
    id: 'hardware-office',
    shortLabel: 'Hardware & Office',
    title: 'Hardware Procurement & Office Deployment',
    bestFor: 'Commercial fleet sourcing, networking, VPNs & Workspace/M365 migration.',
    platform: 'web-flagship',
    caps: ['audit-sec'],
    vel: 'mvp',
  },
] as const;

export function getEngagementModel(id: string): EngagementModelPreset | null {
  const cleaned = String(id || '').trim().toLowerCase();
  return ENGAGEMENT_MODELS.find((m) => m.id === cleaned) || null;
}

export function isOfficialProfileAssetPath(path: string): boolean {
  return path === OFFICIAL_COMPANY.profilePdfPath;
}
