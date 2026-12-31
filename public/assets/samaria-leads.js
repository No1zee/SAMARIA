/* ============================================================================
 * SAMARIA TECH — REAL FIRESTORE LEAD CAPTURE RUNTIME
 * Connects Contact Forms (Home, Blog, Essays) and Scope Architect RFPs to
 * Firebase Firestore using the provisioned Web Modular SDK.
 * Validation constants mirror firebase-blueprint.json & firestore.rules verbatim.
 * ============================================================================ */
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  doc,
  getDocFromServer,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

const CONSTRAINTS = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  INQUIRY_REF_REGEX: /^SAMARIA-INQ-[A-Z0-9]{6,10}$/,
  SCOPE_REF_REGEX: /^SAMARIA-SPEC-[A-Z0-9]{6,10}$/,
  NAME_MIN: 2,
  NAME_MAX: 120,
  EMAIL_MIN: 5,
  EMAIL_MAX: 160,
  MESSAGE_MAX: 4000,
  COMPANY_MAX: 140,
  KICKOFF_MAX: 80,
  PAGE_PATH_MAX: 200,
  LABEL_MAX: 80,
  BUDGET_MAX: 40,
  PRESET_MAX: 40,
  CAPABILITIES_MAX: 6,
  ALLOWED_SOURCES: ['home-inline', 'home-modal', 'blog-modal', 'essay-modal'],
  ALLOWED_PLATFORMS: ['web-flagship', 'fullstack-saas', 'automation-erp', 'spatial-iot'],
  ALLOWED_CAPABILITIES: ['webgl-3d', 'websockets', 'billing', 'auth-rbac', 'ai-pipeline', 'audit-sec'],
  ALLOWED_VELOCITIES: ['mvp', 'production', 'enterprise'],
  ALLOWED_COMPLEXITIES: ['Standard', 'Vanguard', 'Enterprise'],
};

let dbInstance = null;
let authInstance = null;
let initPromise = null;

function generateRefCode(prefix) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = new Uint8Array(6);
  if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `SAMARIA-${prefix}-${suffix}`;
}

function cleanText(raw, maxLen) {
  return String(raw == null ? '' : raw).trim().slice(0, maxLen);
}

function handleFirestoreError(error, operationType, path) {
  const user = authInstance ? authInstance.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user ? user.uid : null,
      email: user ? user.email : null,
      emailVerified: user ? user.emailVerified : null,
      isAnonymous: user ? user.isAnonymous : null,
      tenantId: user ? user.tenantId : null,
      providerInfo: user && Array.isArray(user.providerData)
        ? user.providerData.map((p) => ({
            providerId: p.providerId,
            email: p.email,
          }))
        : [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function ensureFirebase() {
  if (dbInstance) return { db: dbInstance, auth: authInstance };
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const res = await fetch('/firebase-applet-config.json', { cache: 'default' });
    if (!res.ok) {
      throw new Error('Unable to load Firebase configuration.');
    }
    const cfg = await res.json();
    const app = getApps().length ? getApp() : initializeApp(cfg);
    authInstance = getAuth(app);
    dbInstance = getFirestore(app, cfg.firestoreDatabaseId);

    // Startup connection validation
    try {
      await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    }

    document.documentElement.dataset.leadsReady = 'true';
    return { db: dbInstance, auth: authInstance };
  })();

  return initPromise;
}

function detectContactSource(form) {
  const path = window.location.pathname || '/';
  const isModal = Boolean(form.closest('.contact-modal, .modal-form'));
  if (isModal) {
    if (path.startsWith('/blog-posts')) return 'essay-modal';
    if (path.startsWith('/blog')) return 'blog-modal';
    return 'home-modal';
  }
  return 'home-inline';
}

function notifyLead(kind, data) {
  try {
    if (typeof fetch !== 'function') return;
    fetch('/api/lead-notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, data }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking notification must never interrupt user confirmation flow
  }
}

export async function submitContactInquiry(input) {
  const name = cleanText(input.name, CONSTRAINTS.NAME_MAX);
  const email = cleanText(input.email, CONSTRAINTS.EMAIL_MAX).toLowerCase();
  const message = cleanText(input.message, CONSTRAINTS.MESSAGE_MAX);

  if (name.length < CONSTRAINTS.NAME_MIN) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (email.length < CONSTRAINTS.EMAIL_MIN || !CONSTRAINTS.EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid email address.');
  }

  const rawSource = cleanText(input.source, 32);
  const source = CONSTRAINTS.ALLOWED_SOURCES.includes(rawSource) ? rawSource : 'home-inline';
  const pagePath = cleanText(input.pagePath || window.location.pathname || '/', CONSTRAINTS.PAGE_PATH_MAX) || '/';
  const candidateRef = cleanText(input.referenceCode, 32);
  const referenceCode = CONSTRAINTS.INQUIRY_REF_REGEX.test(candidateRef)
    ? candidateRef
    : generateRefCode('INQ');

  const { db } = await ensureFirebase();
  const collectionPath = 'contact_inquiries';
  const payload = {
    referenceCode,
    name,
    email,
    message,
    source,
    pagePath,
    status: 'new',
    createdAt: serverTimestamp(),
  };

  let timeoutId;
  try {
    const docRef = await Promise.race([
      addDoc(collection(db, collectionPath), payload),
      new Promise((_, reject) => {
        timeoutId = window.setTimeout(() => {
          reject(new Error('Request timed out. Please try again.'));
        }, 12000);
      }),
    ]);
    notifyLead('contact', { referenceCode, name, email, message, source, pagePath });
    return { id: docRef.id, referenceCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionPath);
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  }
}

export async function submitScopeBrief(input) {
  const name = cleanText(input.name, CONSTRAINTS.NAME_MAX);
  const email = cleanText(input.email, CONSTRAINTS.EMAIL_MAX).toLowerCase();
  const company = cleanText(input.company, CONSTRAINTS.COMPANY_MAX);
  const kickoff = cleanText(input.kickoff || 'Immediate', CONSTRAINTS.KICKOFF_MAX);
  const notes = cleanText(input.notes, CONSTRAINTS.MESSAGE_MAX);

  if (name.length < CONSTRAINTS.NAME_MIN) {
    throw new Error('Please enter your full name.');
  }
  if (email.length < CONSTRAINTS.EMAIL_MIN || !CONSTRAINTS.EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid work email address.');
  }

  const platformKey = CONSTRAINTS.ALLOWED_PLATFORMS.includes(input.platformKey)
    ? input.platformKey
    : 'web-flagship';
  const platformLabel = cleanText(input.platformLabel || 'Web Flagship', CONSTRAINTS.LABEL_MAX);

  const uniqueCaps = [];
  if (Array.isArray(input.capabilities)) {
    for (const c of input.capabilities) {
      if (
        CONSTRAINTS.ALLOWED_CAPABILITIES.includes(c) &&
        !uniqueCaps.includes(c) &&
        uniqueCaps.length < CONSTRAINTS.CAPABILITIES_MAX
      ) {
        uniqueCaps.push(c);
      }
    }
  }

  const velocityKey = CONSTRAINTS.ALLOWED_VELOCITIES.includes(input.velocityKey)
    ? input.velocityKey
    : 'mvp';
  const velocityLabel = cleanText(input.velocityLabel || 'Rapid MVP', CONSTRAINTS.LABEL_MAX);

  const estimatedSprints = Math.max(1, Math.min(40, Math.round(Number(input.estimatedSprints) || 2)));
  const estimatedWeeks = Math.max(2, Math.min(80, Math.round(Number(input.estimatedWeeks) || estimatedSprints * 2)));
  const complexity = CONSTRAINTS.ALLOWED_COMPLEXITIES.includes(input.complexity)
    ? input.complexity
    : 'Standard';
  const estimatedBudget = cleanText(input.estimatedBudget || '$8k – $14k', CONSTRAINTS.BUDGET_MAX);
  const presetOrigin = cleanText(input.presetOrigin, CONSTRAINTS.PRESET_MAX);

  const candidateRef = cleanText(input.referenceCode, 32);
  const referenceCode = CONSTRAINTS.SCOPE_REF_REGEX.test(candidateRef)
    ? candidateRef
    : generateRefCode('SPEC');

  const { db } = await ensureFirebase();
  const collectionPath = 'scope_briefs';
  const payload = {
    referenceCode,
    name,
    email,
    company,
    kickoff,
    notes,
    platformKey,
    platformLabel,
    capabilities: uniqueCaps,
    velocityKey,
    velocityLabel,
    estimatedSprints,
    estimatedWeeks,
    complexity,
    estimatedBudget,
    presetOrigin,
    status: 'new',
    createdAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, collectionPath), payload);
    notifyLead('scope', {
      referenceCode,
      name,
      email,
      company,
      kickoff,
      notes,
      platformKey,
      platformLabel,
      capabilities: uniqueCaps,
      velocityKey,
      velocityLabel,
      estimatedSprints,
      estimatedWeeks,
      complexity,
      estimatedBudget,
      presetOrigin,
    });
    return { id: docRef.id, referenceCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionPath);
  }
}

function setFieldGroupError(input, hasError) {
  if (!input) return;
  const wrapper = input.closest('.form-field-group');
  if (wrapper) {
    wrapper.classList.toggle('is-error', hasError);
  }
  if (hasError) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
}

function renderModalConfirmation(doneEl, form, referenceCode) {
  if (!doneEl) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const card = document.createElement('div');
  card.className = 'samaria-modal-confirm-card';

  const seal = document.createElement('div');
  seal.className = 'samaria-modal-confirm-seal';
  seal.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'none');
  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('cx', '14');
  circle.setAttribute('cy', '14');
  circle.setAttribute('r', '12.5');
  circle.setAttribute('stroke', 'currentColor');
  circle.setAttribute('stroke-opacity', '0.38');
  circle.setAttribute('stroke-width', '1.25');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M9.2 14.3L12.5 17.6L19.1 10.8');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('stroke-width', '1.8');
  svg.appendChild(circle);
  svg.appendChild(path);
  seal.appendChild(svg);
  card.appendChild(seal);

  const eyebrow = document.createElement('div');
  eyebrow.className = 'samaria-modal-confirm-eyebrow';
  eyebrow.textContent = 'Inquiry received';
  card.appendChild(eyebrow);

  const title = document.createElement('h3');
  title.className = 'samaria-modal-confirm-title';
  title.textContent = 'Message received.';
  card.appendChild(title);

  const body = document.createElement('p');
  body.className = 'samaria-modal-confirm-body';
  body.textContent = 'We\u2019ll reply within one business day.';
  card.appendChild(body);

  if (referenceCode) {
    const refBadge = document.createElement('div');
    refBadge.className = 'samaria-lead-ref';
    refBadge.textContent = `Reference: ${referenceCode}`;
    card.appendChild(refBadge);
    doneEl.dataset.leadRef = referenceCode;
  } else {
    delete doneEl.dataset.leadRef;
  }

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'samaria-modal-reset-btn hoverable';
  resetBtn.textContent = 'Send another message';
  resetBtn.addEventListener('click', () => {
    doneEl.style.display = 'none';
    if (form) {
      form.reset();
      form.querySelectorAll('.form-field-group.is-error').forEach((grp) => {
        grp.classList.remove('is-error');
      });
      form.querySelectorAll('input, textarea').forEach((el) => {
        el.removeAttribute('aria-invalid');
      });
      form.hidden = false;
      const firstInput = form.querySelector('input[name="name"], input');
      if (firstInput) firstInput.focus();
    }
  });
  card.appendChild(resetBtn);

  doneEl.textContent = '';
  doneEl.setAttribute('role', 'status');
  doneEl.setAttribute('aria-live', 'polite');
  doneEl.appendChild(card);
  doneEl.style.display = 'block';
}

function wireContactForms() {
  const forms = document.querySelectorAll('.contact-form-block form, .modal-form form');
  if (!forms.length) return;

  forms.forEach((form) => {
    if (form.dataset.samariaLeadsBound === '1') return;
    form.dataset.samariaLeadsBound = '1';
    form.setAttribute('novalidate', '');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();

      if (form.dataset.submitting === '1') return;

      const nameInput = form.querySelector('input[name="name"], input[data-name="Name"]');
      const emailInput = form.querySelector('input[name="Email"], input[data-name="Email"]');
      const msgInput = form.querySelector('textarea[name="field"], textarea[data-name="Field"], textarea');

      const nameVal = cleanText(nameInput ? nameInput.value : '', CONSTRAINTS.NAME_MAX);
      const emailVal = cleanText(emailInput ? emailInput.value : '', CONSTRAINTS.EMAIL_MAX);
      const msgVal = cleanText(msgInput ? msgInput.value : '', CONSTRAINTS.MESSAGE_MAX);

      const nameValid = nameVal.length >= CONSTRAINTS.NAME_MIN;
      const emailValid = emailVal.length >= CONSTRAINTS.EMAIL_MIN && CONSTRAINTS.EMAIL_REGEX.test(emailVal);

      setFieldGroupError(nameInput, !nameValid);
      setFieldGroupError(emailInput, !emailValid);

      if (!nameValid || !emailValid) {
        const firstErr = form.querySelector('.form-field-group.is-error input');
        if (firstErr) firstErr.focus();
        return;
      }

      const wrapper = form.closest('.w-form');
      const doneEl = wrapper ? wrapper.querySelector('.w-form-done') : null;
      const failEl = wrapper ? wrapper.querySelector('.w-form-fail') : null;
      const submitBtn = form.querySelector('input[type="submit"], button[type="submit"]');
      const labelEl = form.querySelector('.action-button .is-b-l');
      const originalLabel = labelEl ? labelEl.textContent : null;
      const isVortexStage = Boolean(form.closest('[data-contact-vortex-stage]'));

      form.dataset.submitting = '1';
      if (submitBtn) submitBtn.disabled = true;
      if (labelEl) labelEl.textContent = 'Sending...';
      if (failEl) failEl.style.display = 'none';
      if (
        isVortexStage &&
        window.__samariaContactVortex &&
        typeof window.__samariaContactVortex.setSubmitting === 'function'
      ) {
        window.__samariaContactVortex.setSubmitting(true);
      }

      try {
        const result = await submitContactInquiry({
          name: nameVal,
          email: emailVal,
          message: msgVal,
          source: detectContactSource(form),
          pagePath: window.location.pathname || '/',
        });

        if (
          isVortexStage &&
          window.__samariaContactVortex &&
          typeof window.__samariaContactVortex.trigger === 'function'
        ) {
          if (doneEl) doneEl.dataset.leadRef = result.referenceCode;
          window.__samariaContactVortex.trigger({
            referenceCode: result.referenceCode,
            form,
          });
        } else {
          form.reset();
          form.querySelectorAll('.form-field-group.is-error').forEach((grp) => {
            grp.classList.remove('is-error');
          });
          form.querySelectorAll('input, textarea').forEach((el) => {
            el.removeAttribute('aria-invalid');
          });
          form.hidden = true;
          if (doneEl) {
            if (form.closest('.contact-modal')) {
              renderModalConfirmation(doneEl, form, result.referenceCode);
            } else {
              let refBadge = doneEl.querySelector('.samaria-lead-ref');
              if (!refBadge) {
                refBadge = document.createElement('div');
                refBadge.className = 'samaria-lead-ref';
                doneEl.appendChild(refBadge);
              }
              refBadge.textContent = `Reference: ${result.referenceCode}`;
              doneEl.style.display = 'block';
              doneEl.dataset.leadRef = result.referenceCode;
            }
          }
        }
      } catch {
        if (
          isVortexStage &&
          window.__samariaContactVortex &&
          typeof window.__samariaContactVortex.setSubmitting === 'function'
        ) {
          window.__samariaContactVortex.setSubmitting(false);
        }
        if (failEl) {
          failEl.style.display = 'block';
          const failText = failEl.querySelector('div') || failEl;
          failText.textContent = 'Unable to send your message right now. Please try again or email info@samariatech.co.zw.';
        }
      } finally {
        form.dataset.submitting = '0';
        if (submitBtn) submitBtn.disabled = false;
        if (labelEl && originalLabel !== null) labelEl.textContent = originalLabel;
      }
    }, true);
  });
}

window.__samariaModalConfirm = renderModalConfirmation;

window.__samariaLeads = {
  submitContactInquiry,
  submitScopeBrief,
  ensureFirebase,
};

function bootLeads() {
  wireContactForms();
  ensureFirebase().catch(() => {
    // Connection test failures are logged internally without breaking page rendering
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootLeads);
} else {
  bootLeads();
}
