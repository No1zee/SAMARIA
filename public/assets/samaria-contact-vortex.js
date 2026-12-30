/**
 * Samaria Tech — Start a Conversation Foreground Vortex & Confirmation Overlay
 * Mirrors pure state machine and kinematics from src/lib/contactVortex.ts.
 * Keeps SAMARIA's overarching marble shader background visible underneath.
 */
(function () {
  'use strict';

  var VORTEX_DURATION_MS = 1450;
  var VORTEX_REDUCED_DURATION_MS = 180;
  var VORTEX_SWALLOW_THRESHOLD = 0.62;
  var VORTEX_OVERLAY_TRIGGER = 0.70;

  var INK_COLORS = ['22, 25, 32', '52, 56, 68'];
  var GOLD_COLORS = ['176, 135, 43', '212, 174, 82'];
  var BURGUNDY_COLORS = ['125, 21, 56', '164, 36, 79'];

  function clamp01(value) {
    if (!isFinite(value)) return 0;
    return Math.max(0, Math.min(1, value));
  }

  function smoothstep(u) {
    var c = clamp01(u);
    return c * c * (3 - 2 * c);
  }

  function transitionContactVortexState(state, event) {
    if (!event || !event.type) return state;
    switch (event.type) {
      case 'SUBMIT_START':
        return state === 'idle' ? 'submitting' : state;
      case 'SUBMIT_SUCCESS':
        return state === 'idle' || state === 'submitting' ? 'vortex' : state;
      case 'SUBMIT_ERROR':
        return state === 'submitting' ? 'idle' : state;
      case 'VORTEX_COMPLETE':
        return state === 'vortex' ? 'confirmed' : state;
      case 'RESET':
        return state === 'submitting' || state === 'vortex' || state === 'confirmed'
          ? 'idle'
          : state;
      default:
        return state;
    }
  }

  function computeVortexElementTransform(dx0, dy0, maxRadius, progress, stagger) {
    var safeDx = isFinite(dx0) ? dx0 : 0;
    var safeDy = isFinite(dy0) ? dy0 : 0;
    var safeMaxR = Math.max(1, isFinite(maxRadius) ? maxRadius : 1);
    var safeStagger = Math.max(0, Math.min(0.25, isFinite(stagger) ? stagger : 0));
    var clampedProgress = clamp01(progress);

    var span = Math.max(0.1, VORTEX_SWALLOW_THRESHOLD - safeStagger);
    var p = clamp01((clampedProgress - safeStagger) / span);

    if (p <= 0) {
      return {
        tx: 0,
        ty: 0,
        rotDeg: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        blurPx: 0,
        swallowed: false,
      };
    }

    if (p >= 1) {
      return {
        tx: -safeDx,
        ty: -safeDy,
        rotDeg: 185,
        scaleX: 0.08,
        scaleY: 0.06,
        opacity: 0,
        blurPx: 10,
        swallowed: true,
      };
    }

    var r0 = Math.hypot(safeDx, safeDy);
    var theta0 = Math.atan2(safeDy, safeDx);
    var rNorm = Math.min(1, r0 / safeMaxR);

    var rScale = 1 - Math.pow(p, 3.2);
    var swirl = (2.85 + 0.65 * rNorm) * Math.pow(p, 1.85);
    var currX = r0 * rScale * Math.cos(theta0 + swirl);
    var currY = r0 * rScale * Math.sin(theta0 + swirl);

    var tx = currX - safeDx;
    var ty = currY - safeDy;
    var rotDeg = swirl * (180 / Math.PI) * 0.68;
    var scaleX = Math.max(
      0.06,
      (1 - 0.88 * Math.pow(p, 1.6)) * (1 + 0.22 * Math.sin(p * Math.PI)),
    );
    var scaleY = Math.max(0.05, 1 - 0.92 * Math.pow(p, 1.45));
    var blurPx = 10 * Math.pow(p, 2.1);
    var opacity =
      p < 0.72
        ? 1 - 0.25 * Math.pow(p / 0.72, 2)
        : Math.max(0, 0.75 * (1 - (p - 0.72) / 0.28));

    return {
      tx: tx,
      ty: ty,
      rotDeg: rotDeg,
      scaleX: scaleX,
      scaleY: scaleY,
      opacity: opacity,
      blurPx: blurPx,
      swallowed: false,
    };
  }

  function computeVortexPhases(progress) {
    var t = clamp01(progress);

    var swirlIntensity = 0;
    if (t > 0 && t < 0.74) {
      if (t < 0.22) {
        swirlIntensity = smoothstep(t / 0.22);
      } else if (t <= 0.56) {
        swirlIntensity = 1;
      } else {
        swirlIntensity = smoothstep(1 - (t - 0.56) / 0.18);
      }
    }

    var coreBloom = 0;
    if (t > 0.48 && t < 0.78) {
      if (t <= 0.62) {
        coreBloom = smoothstep((t - 0.48) / 0.14);
      } else {
        coreBloom = smoothstep(1 - (t - 0.62) / 0.16);
      }
    }

    var rippleProgress = t <= 0.58 ? 0 : clamp01((t - 0.58) / 0.42);

    return {
      swirlIntensity: swirlIntensity,
      coreBloom: coreBloom,
      rippleProgress: rippleProgress,
      shouldSwallowForeground: t >= VORTEX_SWALLOW_THRESHOLD,
      shouldRevealOverlay: t >= VORTEX_OVERLAY_TRIGGER,
    };
  }

  // Probe real transitionable discrete `display` support (handles Firefox 129+ bug 1882408)
  var supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (
      !window.CSS ||
      typeof window.CSS.supports !== 'function' ||
      !window.CSS.supports('transition-behavior', 'allow-discrete') ||
      !document.body
    ) {
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    var initialDisplay = window.getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition =
      initialDisplay === 'block' && window.getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function pick(arr, idx) {
    return arr[idx % arr.length];
  }

  function seededRandom(seed) {
    var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function buildVortexParticles(canvasRect, cx, cy, elements, form) {
    var particles = [];
    var seed = 1;

    function addParticle(px, py, rgb, size, alpha) {
      var dx = px - cx;
      var dy = py - cy;
      var r0 = Math.max(8, Math.hypot(dx, dy));
      var theta0 = Math.atan2(dy, dx);
      var randA = seededRandom(seed++);
      var randB = seededRandom(seed++);
      particles.push({
        r0: r0,
        theta0: theta0,
        rgb: rgb,
        size: size,
        alpha: alpha,
        swirlMul: 0.85 + randA * 0.55,
        pullExp: 2.3 + randB * 1.15,
        stagger: randA * 0.14,
        sparkAngle: theta0 + (randA - 0.5) * 0.9,
        sparkDist: 45 + randB * 165,
      });
    }

    var typedCount = 0;
    if (form) {
      var inputs = form.querySelectorAll('input[type="text"], input[type="email"], textarea');
      for (var fi = 0; fi < inputs.length; fi++) {
        typedCount += (inputs[fi].value || '').trim().length;
      }
    }

    for (var ei = 0; ei < elements.length; ei++) {
      var el = elements[ei];
      var rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      var isHeading = el.tagName === 'H2';
      var isButton = el.classList.contains('action-button');
      var isField = el.classList.contains('form-field-group');
      var count = isHeading ? 36 : isButton ? 28 : isField ? 26 : 16;

      if (isField && typedCount > 0) {
        count += Math.min(18, Math.round(typedCount / 6));
      }

      for (var p = 0; p < count; p++) {
        var rx = seededRandom(seed++);
        var ry = seededRandom(seed++);
        var px = rect.left - canvasRect.left + rx * rect.width;
        var py = rect.top - canvasRect.top + (isField ? (0.45 + ry * 0.55) : ry) * rect.height;

        var rgb;
        if (isButton) {
          rgb = p % 4 === 0 ? pick(GOLD_COLORS, p) : pick(BURGUNDY_COLORS, p);
        } else if (isField) {
          rgb = p % 5 === 0 ? pick(GOLD_COLORS, p) : p % 7 === 0 ? pick(BURGUNDY_COLORS, p) : pick(INK_COLORS, p);
        } else if (isHeading) {
          rgb = p % 6 === 0 ? pick(GOLD_COLORS, p) : pick(INK_COLORS, p);
        } else {
          rgb = p % 3 === 0 ? pick(BURGUNDY_COLORS, p) : pick(GOLD_COLORS, p);
        }

        var size = 1.2 + seededRandom(seed++) * (isButton ? 2.2 : 1.9);
        var alpha = 0.55 + seededRandom(seed++) * 0.4;
        addParticle(px, py, rgb, size, alpha);
      }
    }

    // Add 24 golden spark motes for the post-collapse release ripple
    var releaseMotes = [];
    for (var mi = 0; mi < 24; mi++) {
      var a = (mi / 24) * Math.PI * 2 + (seededRandom(seed++) - 0.5) * 0.22;
      releaseMotes.push({
        angle: a,
        dist: 70 + seededRandom(seed++) * Math.min(canvasRect.width, canvasRect.height) * 0.42,
        size: 1.2 + seededRandom(seed++) * 1.8,
        rgb: mi % 3 === 0 ? pick(BURGUNDY_COLORS, mi) : pick(GOLD_COLORS, mi),
      });
    }

    return {
      particles: particles,
      releaseMotes: releaseMotes,
    };
  }

  function resetFormFields(form) {
    if (!form) return;
    form.reset();
    var groups = form.querySelectorAll('.form-field-group.is-error');
    for (var i = 0; i < groups.length; i++) {
      groups[i].classList.remove('is-error');
    }
    var fields = form.querySelectorAll('input, textarea');
    for (var j = 0; j < fields.length; j++) {
      fields[j].removeAttribute('aria-invalid');
    }
    var wrapper = form.closest('.w-form');
    if (wrapper) {
      var failEl = wrapper.querySelector('.w-form-fail');
      if (failEl) failEl.style.display = 'none';
      var doneEl = wrapper.querySelector('.w-form-done');
      if (doneEl) doneEl.style.display = 'none';
    }
    form.hidden = false;
    form.style.display = '';
  }

  function mountContactVortex() {
    var stage = document.querySelector('[data-contact-vortex-stage]');
    if (!stage) return;

    var foreground = stage.querySelector('[data-contact-vortex-foreground]');
    var canvas = stage.querySelector('[data-contact-vortex-canvas]');
    var overlay = stage.querySelector('[data-contact-vortex-overlay]');
    if (!foreground || !canvas || !overlay) return;

    var ctx = canvas.getContext ? canvas.getContext('2d') : null;
    var refEl = overlay.querySelector('[data-overlay-ref]');
    var resetBtn = overlay.querySelector('[data-overlay-reset]');
    var defaultForm = foreground.querySelector('form');
    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    var state = 'idle';
    var rafId = 0;
    var reducedTimer = 0;
    var restoreTimer = 0;
    var activeForm = defaultForm;

    function isReducedMotion() {
      return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    }

    function setStageState(nextState) {
      state = nextState;
      stage.dataset.vortexState = nextState;
    }

    function collectForegroundElements() {
      return Array.prototype.slice.call(
        foreground.querySelectorAll(
          '.contact-title h2, .samaria-contact-audit-line, .form-field-group, .action-button.is-s',
        ),
      );
    }

    function clearInlineElementStyles(elements) {
      for (var i = 0; i < elements.length; i++) {
        elements[i].style.transform = '';
        elements[i].style.opacity = '';
        elements[i].style.filter = '';
        elements[i].style.transformOrigin = '';
      }
    }

    function clearCanvas() {
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      canvas.classList.remove('is-active');
    }

    function stopActiveAnimation() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (reducedTimer) {
        clearTimeout(reducedTimer);
        reducedTimer = 0;
      }
      if (restoreTimer) {
        clearTimeout(restoreTimer);
        restoreTimer = 0;
      }
      clearCanvas();
    }

    function showOverlay(referenceCode) {
      if (refEl) {
        var cleanRef = typeof referenceCode === 'string' ? referenceCode.trim() : '';
        if (cleanRef) {
          refEl.textContent = 'Reference: ' + cleanRef;
          refEl.hidden = false;
        } else {
          refEl.textContent = '';
          refEl.hidden = true;
        }
      }
      overlay.removeAttribute('data-closing');
      overlay.hidden = false;
      try {
        overlay.focus({ preventScroll: true });
      } catch (e) {
        if (e) overlay.focus();
      }
    }

    function hideOverlay(onDone) {
      if (overlay.hidden) {
        if (onDone) onDone();
        return;
      }
      if (canTransitionDisplay()) {
        overlay.hidden = true;
      } else {
        overlay.setAttribute('data-closing', '');
      }

      var anims = typeof overlay.getAnimations === 'function' ? overlay.getAnimations() : [];
      if (anims.length > 0 && typeof Promise !== 'undefined' && typeof Promise.allSettled === 'function') {
        var finished = anims.map(function (a) { return a.finished; });
        Promise.race([
          Promise.allSettled(finished),
          new Promise(function (resolve) { setTimeout(resolve, 650); }),
        ]).then(function () {
          if (overlay.hasAttribute('data-closing')) {
            overlay.removeAttribute('data-closing');
            overlay.hidden = true;
          }
          if (onDone) onDone();
        });
      } else {
        setTimeout(function () {
          if (overlay.hasAttribute('data-closing')) {
            overlay.removeAttribute('data-closing');
            overlay.hidden = true;
          }
          if (onDone) onDone();
        }, isReducedMotion() ? 200 : 480);
      }
    }

    function drawVortexFrame(canvasW, canvasH, cx, cy, maxR, progress, phases, bundle) {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvasW, canvasH);

      // 1. Soft translucent gravitational well depth (marble shader shows cleanly underneath)
      if (phases.swirlIntensity > 0.005) {
        var wellR = maxR * (0.28 + 0.56 * phases.swirlIntensity);
        var well = ctx.createRadialGradient(cx, cy, 4, cx, cy, wellR);
        well.addColorStop(0, 'rgba(125, 21, 56, ' + (0.14 * phases.swirlIntensity).toFixed(3) + ')');
        well.addColorStop(0.42, 'rgba(176, 135, 43, ' + (0.065 * phases.swirlIntensity).toFixed(3) + ')');
        well.addColorStop(1, 'rgba(250, 249, 246, 0)');
        ctx.fillStyle = well;
        ctx.beginPath();
        ctx.arc(cx, cy, wellR, 0, Math.PI * 2);
        ctx.fill();

        // 2. Six rotating logarithmic spiral arms in hairline burgundy & sovereign gold
        var spinBase = progress * Math.PI * 4.2;
        var armReach = maxR * (0.18 + 0.68 * (1 - 0.35 * smoothstep(progress / 0.74)));
        ctx.lineCap = 'round';
        for (var ai = 0; ai < 6; ai++) {
          var isGold = ai % 2 === 1;
          var baseTheta = spinBase + (ai / 6) * Math.PI * 2;
          ctx.beginPath();
          var steps = 32;
          for (var s = 0; s <= steps; s++) {
            var u = s / steps;
            var radius = armReach * Math.pow(u, 1.35);
            var theta = baseTheta + (1 - u) * 2.45;
            var x = cx + Math.cos(theta) * radius;
            var y = cy + Math.sin(theta) * radius;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = isGold
            ? 'rgba(176, 135, 43, ' + (0.28 * phases.swirlIntensity).toFixed(3) + ')'
            : 'rgba(125, 21, 56, ' + (0.24 * phases.swirlIntensity).toFixed(3) + ')';
          ctx.lineWidth = isGold ? 1.15 : 1.35;
          ctx.stroke();
        }
      }

      // 3. Swirling foreground particles pulled inward with velocity tails
      if (progress < 0.66) {
        var list = bundle.particles;
        for (var pi = 0; pi < list.length; pi++) {
          var pt = list[pi];
          var localSpan = Math.max(0.14, 0.64 - pt.stagger);
          var lp = clamp01((progress - pt.stagger) / localSpan);
          if (lp <= 0 || lp >= 1) continue;

          var rScale = 1 - Math.pow(lp, pt.pullExp);
          var swirl = (3.4 * pt.swirlMul) * Math.pow(lp, 1.75);
          var rNow = pt.r0 * rScale;
          var thetaNow = pt.theta0 + swirl;
          var px = cx + Math.cos(thetaNow) * rNow;
          var py = cy + Math.sin(thetaNow) * rNow;

          var lpPrev = Math.max(0, lp - 0.055);
          var rPrev = pt.r0 * (1 - Math.pow(lpPrev, pt.pullExp));
          var thetaPrev = pt.theta0 + (3.4 * pt.swirlMul) * Math.pow(lpPrev, 1.75);
          var tx = cx + Math.cos(thetaPrev) * rPrev;
          var ty = cy + Math.sin(thetaPrev) * rPrev;

          var fade = lp < 0.78 ? 1 : (1 - (lp - 0.78) / 0.22);
          var alpha = pt.alpha * fade;

          ctx.strokeStyle = 'rgba(' + pt.rgb + ', ' + (alpha * 0.58).toFixed(3) + ')';
          ctx.lineWidth = Math.max(0.8, pt.size * 0.72);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.fillStyle = 'rgba(' + pt.rgb + ', ' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, pt.size * (0.65 + 0.35 * (1 - lp)), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Single luminous gold-burgundy event-horizon bloom (smooth bell, WCAG 2.3.1 safe)
      if (phases.coreBloom > 0.005) {
        var coreR = 26 + 74 * phases.coreBloom;
        var core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
        core.addColorStop(0, 'rgba(255, 250, 240, ' + (0.72 * phases.coreBloom).toFixed(3) + ')');
        core.addColorStop(0.28, 'rgba(212, 174, 82, ' + (0.48 * phases.coreBloom).toFixed(3) + ')');
        core.addColorStop(0.62, 'rgba(125, 21, 56, ' + (0.24 * phases.coreBloom).toFixed(3) + ')');
        core.addColorStop(1, 'rgba(125, 21, 56, 0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Expanding concentric hairline release ripples and dissolving golden motes
      if (phases.rippleProgress > 0.005) {
        var rp = phases.rippleProgress;
        var eased1 = 1 - Math.pow(1 - rp, 3);
        var ringAlpha1 = (1 - rp) * 0.42;
        ctx.strokeStyle = 'rgba(125, 21, 56, ' + ringAlpha1.toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + eased1 * maxR * 0.85, 0, Math.PI * 2);
        ctx.stroke();

        var rp2 = clamp01((rp - 0.14) / 0.86);
        if (rp2 > 0) {
          var eased2 = 1 - Math.pow(1 - rp2, 3);
          ctx.strokeStyle = 'rgba(176, 135, 43, ' + ((1 - rp2) * 0.36).toFixed(3) + ')';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(cx, cy, 12 + eased2 * maxR * 0.68, 0, Math.PI * 2);
          ctx.stroke();
        }

        var motes = bundle.releaseMotes;
        for (var mi = 0; mi < motes.length; mi++) {
          var m = motes[mi];
          var md = eased1 * m.dist;
          var mx = cx + Math.cos(m.angle) * md;
          var my = cy + Math.sin(m.angle) * md;
          var ma = (1 - rp) * 0.65;
          ctx.fillStyle = 'rgba(' + m.rgb + ', ' + ma.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(mx, my, m.size * (1 - 0.4 * rp), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function setSubmitting(isSubmitting) {
      var event = isSubmitting ? { type: 'SUBMIT_START' } : { type: 'SUBMIT_ERROR' };
      var next = transitionContactVortexState(state, event);
      if (next !== state) {
        setStageState(next);
      }
    }

    function trigger(options) {
      var opts = options || {};
      var referenceCode = opts.referenceCode || '';
      var form = opts.form || defaultForm;
      activeForm = form;

      var next = transitionContactVortexState(state, {
        type: 'SUBMIT_SUCCESS',
        referenceCode: referenceCode,
      });
      if (next !== 'vortex') return false;

      stopActiveAnimation();
      setStageState('vortex');

      if (document.activeElement && foreground.contains(document.activeElement)) {
        document.activeElement.blur();
      }

      if (isReducedMotion()) {
        foreground.classList.add('is-reduced-fading');
        reducedTimer = setTimeout(function () {
          reducedTimer = 0;
          foreground.classList.remove('is-reduced-fading');
          foreground.classList.add('is-swallowed');
          foreground.inert = true;
          foreground.setAttribute('aria-hidden', 'true');
          resetFormFields(activeForm);
          setStageState(transitionContactVortexState(state, { type: 'VORTEX_COMPLETE' }));
          showOverlay(referenceCode);
        }, VORTEX_REDUCED_DURATION_MS);
        return true;
      }

      var stageRect = stage.getBoundingClientRect();
      var canvasRect = canvas.getBoundingClientRect();
      var cssW = Math.max(1, Math.round(canvasRect.width));
      var cssH = Math.max(1, Math.round(canvasRect.height));
      var dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      canvas.classList.add('is-active');

      var centerPageX = stageRect.left + stageRect.width * 0.5;
      var centerPageY = stageRect.top + stageRect.height * 0.48;
      var cx = centerPageX - canvasRect.left;
      var cy = centerPageY - canvasRect.top;
      var maxRadius = Math.max(120, Math.hypot(stageRect.width * 0.5, stageRect.height * 0.5));

      var elements = collectForegroundElements();
      var snapshots = elements.map(function (el) {
        var r = el.getBoundingClientRect();
        var elCx = r.left + r.width * 0.5;
        var elCy = r.top + r.height * 0.5;
        var dx0 = elCx - centerPageX;
        var dy0 = elCy - centerPageY;
        var distRatio = Math.min(1, Math.hypot(dx0, dy0) / maxRadius);
        el.style.transformOrigin = 'center center';
        return {
          el: el,
          dx0: dx0,
          dy0: dy0,
          stagger: distRatio * 0.08,
        };
      });

      var particleBundle = buildVortexParticles(canvasRect, cx, cy, elements, activeForm);
      var foregroundSwallowed = false;
      var overlayRevealed = false;
      var startTime = performance.now();

      function tick(now) {
        if (state !== 'vortex' && state !== 'confirmed') {
          clearInlineElementStyles(elements);
          clearCanvas();
          rafId = 0;
          return;
        }

        var progress = clamp01((now - startTime) / VORTEX_DURATION_MS);
        var phases = computeVortexPhases(progress);

        if (!foregroundSwallowed) {
          if (phases.shouldSwallowForeground) {
            foregroundSwallowed = true;
            foreground.classList.add('is-swallowed');
            foreground.inert = true;
            foreground.setAttribute('aria-hidden', 'true');
            clearInlineElementStyles(elements);
            resetFormFields(activeForm);
          } else {
            for (var si = 0; si < snapshots.length; si++) {
              var snap = snapshots[si];
              var tr = computeVortexElementTransform(
                snap.dx0,
                snap.dy0,
                maxRadius,
                progress,
                snap.stagger,
              );
              snap.el.style.transform =
                'translate3d(' +
                tr.tx.toFixed(2) +
                'px, ' +
                tr.ty.toFixed(2) +
                'px, 0) rotate(' +
                tr.rotDeg.toFixed(2) +
                'deg) scale(' +
                tr.scaleX.toFixed(3) +
                ', ' +
                tr.scaleY.toFixed(3) +
                ')';
              snap.el.style.opacity = tr.opacity.toFixed(3);
              snap.el.style.filter = 'blur(' + tr.blurPx.toFixed(2) + 'px)';
            }
          }
        }

        if (!overlayRevealed && phases.shouldRevealOverlay) {
          overlayRevealed = true;
          setStageState(transitionContactVortexState(state, { type: 'VORTEX_COMPLETE' }));
          showOverlay(referenceCode);
        }

        drawVortexFrame(cssW, cssH, cx, cy, maxRadius, progress, phases, particleBundle);

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
          clearCanvas();
        }
      }

      rafId = requestAnimationFrame(tick);
      return true;
    }

    function reset() {
      var next = transitionContactVortexState(state, { type: 'RESET' });
      if (next !== state) {
        setStageState(next);
      }

      stopActiveAnimation();
      clearInlineElementStyles(collectForegroundElements());
      foreground.classList.remove('is-reduced-fading');
      resetFormFields(activeForm);

      hideOverlay(function () {
        if (state !== 'idle') return;
        foreground.classList.remove('is-swallowed');
        foreground.inert = false;
        foreground.removeAttribute('aria-hidden');
        foreground.classList.add('is-restoring');
        restoreTimer = setTimeout(function () {
          restoreTimer = 0;
          foreground.classList.remove('is-restoring');
        }, 480);

        var nameInput = activeForm
          ? activeForm.querySelector('#name, input[name="name"]')
          : document.getElementById('name');
        if (nameInput && typeof nameInput.focus === 'function') {
          try {
            nameInput.focus({ preventScroll: true });
          } catch (e) {
            if (e) nameInput.focus();
          }
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', reset);
    }

    overlay.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        reset();
      }
    });

    document.addEventListener('samaria:contact-submitted', function (e) {
      var detail = (e && e.detail) || {};
      trigger({
        referenceCode: detail.referenceCode || '',
        form: detail.form || defaultForm,
      });
    });

    window.__samariaContactVortex = {
      trigger: trigger,
      reset: reset,
      setSubmitting: setSubmitting,
      getState: function () { return state; },
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountContactVortex);
  } else {
    mountContactVortex();
  }
})();
