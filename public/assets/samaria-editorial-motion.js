/* ============================================================================
 * SAMARIA TECH — PASS B EDITORIAL CHOREOGRAPHY & TACTILE MOTION
 * Shared across Home (/), Blog (/blog), and Essay (/blog-posts/*) pages.
 * - Line-masked serif headline arrivals (expo.out, once: true)
 * - Architectural horizontal hairline drafting (scaleX 0 -> 1)
 * - Team portrait soft uncrop + credential ledger stagger (desktop)
 * - Silky height-interpolated Team accordions (mobile <= 991px)
 * - Subtle inner-frame optical parallax on "What We Do" project visuals
 * - Full prefers-reduced-motion compliance & zero stuck-invisible safety guard
 * ============================================================================ */
(function initSamariaEditorialMotion() {
  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var revealedCount = 0;

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function clamp(v, lo, hi) {
    return !Number.isFinite(v) ? lo : Math.max(lo, Math.min(hi, v));
  }

  function shouldRevealImmediately(el) {
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    var rect = el.getBoundingClientRect();
    return rect.top <= vh * 0.96;
  }

  function markRevealed(el) {
    if (!el || el.classList.contains('is-revealed')) return;
    el.classList.add('is-revealed');
    revealedCount += 1;
    root.dataset.editorialRevealed = String(revealedCount);
  }

  function createRevealObserver(onEnter, rootMargin) {
    if (!('IntersectionObserver' in window)) {
      return {
        observe: function (el) { onEnter(el); }
      };
    }
    return new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
          onEnter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: rootMargin || '0px 0px -6% 0px' });
  }

  /* --------------------------------------------------------------------------
   * 1. LINE-MASKED EDITORIAL HEADLINES
   * -------------------------------------------------------------------------- */
  function setupEditorialHeadlines() {
    var headings = document.querySelectorAll(
      '#teams .section-heading h2, #contact .contact-title h2, body.bg-blog .blog-intro .hero-name, body.is-essay-page .article-box h1.is-h-s'
    );
    if (!headings.length) return;

    var observer = createRevealObserver(function (heading) {
      markRevealed(heading);
    });

    headings.forEach(function (heading) {
      if (heading.dataset.samariaMasked === '1') return;
      heading.dataset.samariaMasked = '1';
      heading.classList.add('samaria-editorial-heading');

      if (isReducedMotion()) {
        markRevealed(heading);
        return;
      }

      // Wrap lines cleanly using GSAP SplitText if present, else single crisp mask
      var wrappedLines = [];
      if (typeof window.SplitText === 'function') {
        try {
          var split = new window.SplitText(heading, { type: 'lines' });
          if (split && split.lines && split.lines.length) {
            split.lines.forEach(function (lineEl, idx) {
              var mask = document.createElement('span');
              mask.className = 'samaria-mask-line';
              var inner = document.createElement('span');
              inner.className = 'samaria-mask-inner';
              inner.style.transitionDelay = (idx * 75) + 'ms';
              lineEl.parentNode.insertBefore(mask, lineEl);
              inner.appendChild(lineEl);
              mask.appendChild(inner);
              wrappedLines.push(inner);
            });
          }
        } catch {
          wrappedLines = [];
        }
      }

      if (!wrappedLines.length) {
        var mask = document.createElement('span');
        mask.className = 'samaria-mask-line';
        var inner = document.createElement('span');
        inner.className = 'samaria-mask-inner';
        while (heading.firstChild) {
          inner.appendChild(heading.firstChild);
        }
        mask.appendChild(inner);
        heading.appendChild(mask);
      }

      if (shouldRevealImmediately(heading)) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            markRevealed(heading);
          });
        });
      } else {
        observer.observe(heading);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * 2. ARCHITECTURAL HAIRLINE DRAFTING (scaleX 0 -> 1)
   * -------------------------------------------------------------------------- */
  function setupHairlineDrafting() {
    var rules = document.querySelectorAll(
      '#teams .title-li .line, #contact .title-li .line, body.is-essay-page .is-blog-container > .line, body.is-essay-page .post-intro .line'
    );
    if (!rules.length) return;

    var observer = createRevealObserver(function (rule) {
      markRevealed(rule);
    }, '0px 0px -4% 0px');

    rules.forEach(function (rule) {
      if (rule.dataset.samariaDrafted === '1') return;
      rule.dataset.samariaDrafted = '1';
      rule.classList.add('samaria-draft-rule');

      if (isReducedMotion() || shouldRevealImmediately(rule)) {
        requestAnimationFrame(function () { markRevealed(rule); });
      } else {
        observer.observe(rule);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * 3. TEAM PORTRAIT UNCROPPING & CREDENTIAL LEDGER STAGGER (DESKTOP)
   * -------------------------------------------------------------------------- */
  function setupTeamChoreography() {
    var members = document.querySelectorAll('#teams .ci_team');
    if (!members.length) return;

    var observer = createRevealObserver(function (card) {
      var photo = card.querySelector('.author-bio .author-photo');
      if (photo) markRevealed(photo);

      var rows = card.querySelectorAll('.author-bio [line-container] .item-numbers');
      rows.forEach(function (row) {
        markRevealed(row);
      });
    }, '0px 0px -8% 0px');

    members.forEach(function (card) {
      var photo = card.querySelector('.author-bio .author-photo');
      if (photo) {
        photo.classList.add('samaria-portrait-reveal');
      }

      var rows = card.querySelectorAll('.author-bio [line-container] .item-numbers');
      rows.forEach(function (row, idx) {
        row.classList.add('samaria-ledger-row');
        var delay = Math.min(420, 70 + idx * 55);
        row.style.transitionDelay = delay + 'ms';
      });

      if (isReducedMotion() || shouldRevealImmediately(card)) {
        if (photo) markRevealed(photo);
        rows.forEach(function (row) { markRevealed(row); });
      } else {
        observer.observe(card);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * 4. SILKY MOBILE TEAM ACCORDIONS (<= 991px)
   * -------------------------------------------------------------------------- */
  function setupMobileTeamAccordions() {
    var drops = document.querySelectorAll('#teams .ci_team .is-drop');
    if (!drops.length) return;

    function isMobileViewport() {
      return window.innerWidth <= 991;
    }

    function setAccordionState(drop, open) {
      var toggle = drop.querySelector('.is-toggle');
      var panel = drop.querySelector('.nav-team.w-dropdown-list');
      if (!toggle || !panel) return;

      toggle.classList.toggle('samaria-acc-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('samaria-acc-open', open);
      panel.classList.toggle('w--open', open);

      if (open) {
        var measured = panel.scrollHeight + 32;
        panel.style.setProperty('max-height', Math.max(measured, 120) + 'px', 'important');
      } else {
        panel.style.setProperty('max-height', '0px', 'important');
      }
    }

    drops.forEach(function (drop) {
      var toggle = drop.querySelector('.is-toggle');
      var panel = drop.querySelector('.nav-team.w-dropdown-list');
      if (!toggle || !panel || toggle.dataset.samariaAccBound === '1') return;
      toggle.dataset.samariaAccBound = '1';

      panel.classList.add('samaria-acc-enhanced');
      toggle.setAttribute('role', 'button');
      toggle.setAttribute('tabindex', '0');
      toggle.setAttribute('aria-expanded', 'false');

      function handleToggle(e) {
        if (!isMobileViewport()) return;
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }

        var willOpen = !toggle.classList.contains('samaria-acc-open');
        // Gently close sibling accordions for a composed single-focus reading flow
        if (willOpen) {
          drops.forEach(function (other) {
            if (other !== drop) setAccordionState(other, false);
          });
        }
        setAccordionState(drop, willOpen);
      }

      toggle.addEventListener('click', handleToggle, true);
      toggle.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          handleToggle(e);
        }
      });
    });

    window.addEventListener('resize', function () {
      if (!isMobileViewport()) return;
      drops.forEach(function (drop) {
        var panel = drop.querySelector('.nav-team.w-dropdown-list.samaria-acc-open');
        if (panel) {
          panel.style.setProperty('max-height', (panel.scrollHeight + 28) + 'px', 'important');
        }
      });
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
   * 5. INNER-FRAME OPTICAL PARALLAX ON "WHAT WE DO" PROJECT VISUALS
   * -------------------------------------------------------------------------- */
  function setupProjectFrameParallax() {
    var frames = document.querySelectorAll('.samaria-project-media');
    if (!frames.length) return;

    var MAX_SHIFT_PX = 15;
    var rafId = null;

    function updateFrames() {
      rafId = null;
      var reduced = isReducedMotion();
      var vh = window.innerHeight || document.documentElement.clientHeight || 900;

      frames.forEach(function (frame) {
        if (reduced) {
          frame.style.setProperty('--samaria-parallax-y', '0px');
          return;
        }
        var rect = frame.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;

        var frameCenter = rect.top + rect.height * 0.5;
        var viewportCenter = vh * 0.5;
        var halfSpan = (vh + rect.height) * 0.5;
        var normalized = clamp((frameCenter - viewportCenter) / halfSpan, -1, 1);
        var shift = normalized * MAX_SHIFT_PX;
        frame.style.setProperty('--samaria-parallax-y', shift.toFixed(2) + 'px');
      });
    }

    function schedule() {
      if (!rafId) {
        rafId = requestAnimationFrame(updateFrames);
      }
    }

    updateFrames();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    function hookLenis() {
      if (window.lenis && typeof window.lenis.on === 'function') {
        window.lenis.on('scroll', schedule);
      }
    }
    hookLenis();
    window.addEventListener('load', function () {
      hookLenis();
      schedule();
    });
  }

  /* --------------------------------------------------------------------------
   * 6. BLOG ARCHIVE & RELATED READING STAGGER
   * -------------------------------------------------------------------------- */
  function setupBlogArchiveStagger() {
    var items = document.querySelectorAll('body.bg-blog .blog-item, body.is-essay-page .blog-item');
    if (!items.length) return;

    var observer = createRevealObserver(function (item) {
      markRevealed(item);
    }, '0px 0px -4% 0px');

    items.forEach(function (item, idx) {
      item.classList.add('samaria-archive-row');
      var delay = Math.min(360, idx * 55);
      item.style.transitionDelay = delay + 'ms';

      if (isReducedMotion() || shouldRevealImmediately(item)) {
        requestAnimationFrame(function () { markRevealed(item); });
      } else {
        observer.observe(item);
      }
    });
  }

  /* --------------------------------------------------------------------------
   * 7. WORKING PRIVACY POLICY ARCHITECTURAL DRAWER
   * -------------------------------------------------------------------------- */
  function setupPrivacyPolicyDrawer() {
    var privacyLinks = Array.prototype.slice.call(document.querySelectorAll('a')).filter(function (a) {
      return /privacy\s*policy/i.test((a.textContent || '').trim());
    });
    if (!privacyLinks.length) return;

    var modalEl = document.querySelector('.samaria-privacy-modal');
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.className = 'samaria-privacy-modal';
      modalEl.setAttribute('role', 'dialog');
      modalEl.setAttribute('aria-modal', 'true');
      modalEl.setAttribute('aria-labelledby', 'samaria-privacy-heading');
      modalEl.setAttribute('aria-hidden', 'true');
      modalEl.innerHTML =
        '<div class="samaria-privacy-backdrop" data-privacy-close="1"></div>' +
        '<div class="samaria-privacy-drawer" tabindex="-1">' +
          '<div class="samaria-privacy-topbar">' +
            '<span class="samaria-privacy-kicker">Samaria Tech &middot; Legal Ledger</span>' +
            '<button type="button" class="samaria-privacy-close" data-privacy-close="1" aria-label="Close privacy policy">' +
              '<span>Close</span>' +
              '<span aria-hidden="true">&times;</span>' +
            '</button>' +
          '</div>' +
          '<div class="samaria-privacy-body">' +
            '<h2 class="samaria-privacy-title" id="samaria-privacy-heading">Privacy Policy</h2>' +
            '<p class="samaria-privacy-effective">Effective Date: January 2026 &middot; Samaria Tech</p>' +
            '<div class="samaria-privacy-section">' +
              '<h3>1. Information You Provide</h3>' +
              '<p>When you submit an inquiry through our Contact forms or dispatch an architectural brief through Scope Architect, we collect only the details you enter: your name, email address, optional organization, kickoff timing, project notes, and selected system parameters.</p>' +
            '</div>' +
            '<div class="samaria-privacy-section">' +
              '<h3>2. How We Use Inquiries</h3>' +
              '<p>We use your submission solely to evaluate your technical requirements, prepare an engineering proposal, and communicate directly with you. Samaria Tech never sells, rents, or brokers client contact data to third parties.</p>' +
            '</div>' +
            '<div class="samaria-privacy-section">' +
              '<h3>3. Storage &amp; Security</h3>' +
              '<p>Submitted inquiries and scope specifications are transmitted over encrypted HTTPS connections and stored in access-restricted Google Cloud Firestore infrastructure readable exclusively by authorized Samaria Tech administrators.</p>' +
            '</div>' +
            '<div class="samaria-privacy-section">' +
              '<h3>4. Retention &amp; Tracking</h3>' +
              '<p>We do not deploy invasive cross-site advertising trackers. Inquiry records are retained only for as long as needed to respond to your request, manage an active engagement, or fulfill legal obligations.</p>' +
            '</div>' +
            '<div class="samaria-privacy-section">' +
              '<h3>5. Access, Correction &amp; Deletion</h3>' +
              '<p>You may request a copy, correction, or complete deletion of any inquiry or project brief you have submitted by emailing <a href="mailto:contact@samariatech.com">contact@samariatech.com</a> with your reference code or email address.</p>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modalEl);
    }

    var drawerEl = modalEl.querySelector('.samaria-privacy-drawer');
    var isOpen = false;
    var triggerEl = null;
    var closeTimer = null;

    function lockPageScroll() {
      if (window.lenis && typeof window.lenis.stop === 'function') {
        window.lenis.stop();
      }
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    function unlockPageScroll() {
      if (document.body.classList.contains('cs-drawer-open')) return;
      if (window.lenis && typeof window.lenis.start === 'function') {
        window.lenis.start();
      }
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    function openPrivacyDrawer(sourceEl) {
      if (isOpen) return;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      isOpen = true;
      triggerEl = sourceEl || document.activeElement;
      privacyLinks.forEach(function (link) { link.setAttribute('aria-expanded', 'true'); });

      modalEl.classList.add('is-open');
      modalEl.setAttribute('aria-hidden', 'false');
      root.dataset.privacyDrawer = 'open';
      lockPageScroll();

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          modalEl.classList.add('is-visible');
          if (drawerEl) {
            drawerEl.scrollTop = 0;
            drawerEl.focus({ preventScroll: true });
          }
        });
      });
    }

    function closePrivacyDrawer() {
      if (!isOpen) return;
      isOpen = false;
      modalEl.classList.remove('is-visible');
      modalEl.setAttribute('aria-hidden', 'true');
      root.dataset.privacyDrawer = 'closed';
      privacyLinks.forEach(function (link) { link.setAttribute('aria-expanded', 'false'); });

      if (window.location.hash === '#privacy-policy' && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }

      var delay = isReducedMotion() ? 10 : 380;
      closeTimer = setTimeout(function () {
        modalEl.classList.remove('is-open');
        unlockPageScroll();
        if (triggerEl && typeof triggerEl.focus === 'function') {
          triggerEl.focus({ preventScroll: true });
        }
      }, delay);
    }

    privacyLinks.forEach(function (link) {
      link.setAttribute('href', '#privacy-policy');
      link.setAttribute('role', 'button');
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-expanded', 'false');
      link.addEventListener('click', function (e) {
        e.preventDefault();
        openPrivacyDrawer(link);
      });
      link.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPrivacyDrawer(link);
        }
      });
    });

    modalEl.querySelectorAll('[data-privacy-close="1"]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        closePrivacyDrawer();
      });
    });

    window.addEventListener('keydown', function (e) {
      if (isOpen && e.key === 'Escape') {
        closePrivacyDrawer();
      }
    });

    if (window.location.hash === '#privacy-policy') {
      openPrivacyDrawer(null);
    }

    window.openPrivacyDrawer = openPrivacyDrawer;
    window.closePrivacyDrawer = closePrivacyDrawer;
  }

  /* --------------------------------------------------------------------------
   * SAFETY SWEEP: Ensure nothing currently in/above viewport can ever stay hidden
   * -------------------------------------------------------------------------- */
  function runVisibilitySafetySweep() {
    var pending = document.querySelectorAll(
      '.samaria-editorial-heading:not(.is-revealed), .samaria-draft-rule:not(.is-revealed), .samaria-portrait-reveal:not(.is-revealed), .samaria-ledger-row:not(.is-revealed), .samaria-archive-row:not(.is-revealed)'
    );
    pending.forEach(function (el) {
      if (isReducedMotion() || shouldRevealImmediately(el)) {
        markRevealed(el);
      }
    });
  }

  function boot() {
    setupEditorialHeadlines();
    setupHairlineDrafting();
    setupTeamChoreography();
    setupMobileTeamAccordions();
    setupProjectFrameParallax();
    setupBlogArchiveStagger();
    setupPrivacyPolicyDrawer();

    root.dataset.editorialMotion = 'ready';

    window.addEventListener('scroll', runVisibilitySafetySweep, { passive: true });
    setTimeout(runVisibilitySafetySweep, 900);
    setTimeout(runVisibilitySafetySweep, 2200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

