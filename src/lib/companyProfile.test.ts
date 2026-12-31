import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OFFICIAL_COMPANY,
  CORE_CAPABILITIES,
  AGILE_DELIVERY_STAGES,
  SELECTED_CLIENTS,
  ENGAGEMENT_MODELS,
  getEngagementModel,
  isOfficialProfileAssetPath,
} from './companyProfile';
import { VALID_PLATFORMS, VALID_CAPABILITIES, VALID_VELOCITIES } from './deepLinks';

test('official company identity matches verified 17-page Company Profile', () => {
  assert.equal(OFFICIAL_COMPANY.legalName, 'Samaria Tech (Pvt) Ltd');
  assert.equal(OFFICIAL_COMPANY.email, 'info@samariatech.co.zw');
  assert.equal(OFFICIAL_COMPANY.websiteDisplay, 'samariatech.co.zw');
  assert.equal(OFFICIAL_COMPANY.headquarters, 'Harare, Zimbabwe');
  assert.equal(
    isOfficialProfileAssetPath('/assets/samaria-company-profile.pdf'),
    true,
  );
  // Legacy WhatsApp aistudio path and confidential HEMS quote PDF must never be treated as the official Company Profile
  assert.equal(
    isOfficialProfileAssetPath('/assets/aistudio/content_3A_2F_2Fcom.whatsapp.provider_d5fc19ea.pdf'),
    false,
  );
  assert.equal(
    isOfficialProfileAssetPath('/assets/aistudio/content_3A_2F_2Fcom.whatsapp.provider_0f8b7efe.pdf'),
    false,
  );
});

test('all 5 core capabilities and 5 delivery stages are uniquely numbered 01-05', () => {
  assert.equal(CORE_CAPABILITIES.length, 5);
  assert.deepEqual(
    CORE_CAPABILITIES.map((c) => c.number),
    ['01', '02', '03', '04', '05'],
  );

  assert.equal(AGILE_DELIVERY_STAGES.length, 5);
  assert.deepEqual(
    AGILE_DELIVERY_STAGES.map((s) => s.step),
    ['01', '02', '03', '04', '05'],
  );
  assert.match(AGILE_DELIVERY_STAGES[4].title, /Sovereign Handover/i);
});

test('all 9 selected clients have valid https URLs, unique ids, colors, and resolved domains', () => {
  assert.equal(SELECTED_CLIENTS.length, 9);
  const ids = new Set<string>();
  for (const client of SELECTED_CLIENTS) {
    assert.ok(client.id.length > 0, `${client.name} must have an id`);
    assert.ok(!ids.has(client.id), `duplicate client id: ${client.id}`);
    ids.add(client.id);
    assert.ok(client.url.startsWith('https://'), `${client.name} must use https`);
    assert.ok(client.url.includes(client.domain), `${client.name} url should contain domain`);
    assert.match(client.accentColor, /^#[0-9A-Fa-f]{6}$/, `${client.name} accentColor must be #RRGGBB`);
    if (client.logoSrc) {
      assert.ok(client.logoSrc.startsWith('/assets/clients/'), `${client.name} logoSrc must be local`);
    }
  }

  const domains = SELECTED_CLIENTS.map((c) => c.domain);
  for (const expected of [
    'hems.co.zw',
    'shamwariyerwendo.org',
    'cggaszimbabwe.com',
    'connectlinkproperties.co.zw',
    'waynegrey.co.zw',
    'disabilitydigest.co.zw',
  ]) {
    assert.ok(domains.includes(expected), `expected domain ${expected}`);
  }

  const urls = SELECTED_CLIENTS.map((c) => c.url);
  assert.ok(!urls.some((u) => u.includes('cggaszimbabwe.co.zw')), 'legacy broken cggaszimbabwe.co.zw must be absent');
  assert.ok(!urls.includes('https://www.waynegrey.co.zw'), 'legacy broken www.waynegrey.co.zw must be absent');
});

test('all 5 engagement models map strictly to Firestore-validated Scope Architect enums', () => {
  assert.equal(ENGAGEMENT_MODELS.length, 5);
  for (const model of ENGAGEMENT_MODELS) {
    assert.ok(
      (VALID_PLATFORMS as readonly string[]).includes(model.platform),
      `${model.id} platform must be valid`,
    );
    assert.ok(
      (VALID_VELOCITIES as readonly string[]).includes(model.vel),
      `${model.id} velocity must be valid`,
    );
    for (const cap of model.caps) {
      assert.ok(
        (VALID_CAPABILITIES as readonly string[]).includes(cap),
        `${model.id} capability ${cap} must be valid`,
      );
    }
  }
  assert.equal(getEngagementModel('dpo-compliance')?.platform, 'automation-erp');
  assert.equal(getEngagementModel('unknown-model'), null);
});
