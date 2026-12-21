/* ============================================================================
 * SAMARIA TECH — LIVING CALACATTA GOLD MARBLE CANVAS
 * Procedural domain-warped FBM stone shader that gently morphs its natural
 * mineral clouds, dove-slate veining, and hairline sovereign-gold fissures as
 * you scroll across Home, Blog, and Essay pages.
 * - On-demand WebGL rendering (zero idle GPU loop; redraws only during scroll/transition)
 * - Software-WebGL aware resolution cap
 * - Automatic 2D Canvas fallback if WebGL is unavailable
 * - Full prefers-reduced-motion support (serene static slab)
 * ============================================================================ */
(function initSamariaMarbleCanvas() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  var root = document.documentElement;
  var reducedMotionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function clamp01(v) {
    return !Number.isFinite(v) ? 0 : Math.max(0, Math.min(1, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpVec3(a, b, t, out) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  var PALETTES = {
    hero: {
      cloud: [0.875, 0.855, 0.822],
      slate: [0.625, 0.658, 0.702],
      gold: [0.805, 0.605, 0.215],
      goldIntensity: 1.0,
      veinOpacity: 0.92
    },
    team: {
      cloud: [0.715, 0.772, 0.828],
      slate: [0.475, 0.542, 0.614],
      gold: [0.735, 0.662, 0.475],
      goldIntensity: 0.56,
      veinOpacity: 0.86
    },
    contact: {
      cloud: [0.882, 0.846, 0.826],
      slate: [0.585, 0.365, 0.435],
      gold: [0.835, 0.620, 0.205],
      goldIntensity: 1.15,
      veinOpacity: 0.96
    }
  };

  var VERT_SRC = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}'
  ].join('\n');

  // Domain-warped FBM Calacatta marble with organic dove-slate clouds & hairline sovereign-gold fissures
  var FRAG_SRC = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform vec2 uResolution;',
    'uniform float uWarpPhase;',
    'uniform float uDriftY;',
    'uniform vec3 uCloudColor;',
    'uniform vec3 uSlateColor;',
    'uniform vec3 uGoldColor;',
    'uniform float uGoldIntensity;',
    'uniform float uVeinOpacity;',
    '',
    'float hash(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  float a = hash(i);',
    '  float b = hash(i + vec2(1.0, 0.0));',
    '  float c = hash(i + vec2(0.0, 1.0));',
    '  float d = hash(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
    '}',
    '',
    'const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);',
    '',
    'float fbm(vec2 p) {',
    '  float value = 0.0;',
    '  float amp = 0.5;',
    '  for (int i = 0; i < 5; i++) {',
    '    value += amp * noise(p);',
    '    p = ROT * p * 2.03 + vec2(17.1, 31.7);',
    '    amp *= 0.5;',
    '  }',
    '  return value;',
    '}',
    '',
    'float ridgedFbm(vec2 p) {',
    '  float value = 0.0;',
    '  float amp = 0.55;',
    '  for (int i = 0; i < 4; i++) {',
    '    float n = 1.0 - abs(noise(p) * 2.0 - 1.0);',
    '    value += amp * n * n;',
    '    p = ROT * p * 2.12 + vec2(9.4, 23.8);',
    '    amp *= 0.48;',
    '  }',
    '  return value;',
    '}',
    '',
    'void main() {',
    '  float aspect = uResolution.x / max(uResolution.y, 1.0);',
    '  vec2 uv = (vUv - 0.5) * vec2(aspect, 1.0);',
    '',
    '  // Gentle diagonal quarry cut + scroll-driven spatial morph',
    '  float angle = 0.44 + uWarpPhase * 0.08;',
    '  float ca = cos(angle);',
    '  float sa = sin(angle);',
    '  vec2 p = mat2(ca, -sa, sa, ca) * (uv * 2.15) + vec2(uWarpPhase * 0.16, -uDriftY * 0.95);',
    '',
    '  // Two-stage domain warp so veining genuinely reshapes as you scroll',
    '  vec2 q = vec2(',
    '    fbm(p + vec2(0.0, uWarpPhase * 0.24)),',
    '    fbm(p + vec2(5.2, 1.3 - uWarpPhase * 0.19))',
    '  );',
    '  vec2 r = vec2(',
    '    fbm(p + 2.4 * q + vec2(1.7 + uWarpPhase * 0.15, 9.2)),',
    '    fbm(p + 2.4 * q + vec2(8.3, 2.8 + uWarpPhase * 0.22))',
    '  );',
    '  float f = fbm(p + 1.95 * r);',
    '',
    '  // 1. Soft mineral alabaster / slate clouds (large low-frequency washes)',
    '  float cloudField = smoothstep(0.32, 0.82, f);',
    '  float cloudAlpha = cloudField * 0.24;',
    '',
    '  // 2. Broad organic dove-slate marble veins',
    '  float primaryWave = sin(p.x * 2.75 + 4.8 * f + 2.2 * q.y + uWarpPhase * 0.65);',
    '  float slateRibbon = pow(1.0 - abs(primaryWave), 5.5);',
    '  float secondaryWave = sin(p.x * 5.2 - p.y * 1.4 + 5.6 * r.x - uWarpPhase * 0.45);',
    '  float slateFine = pow(1.0 - abs(secondaryWave), 9.0) * 0.65;',
    '  float slateMask = clamp(slateRibbon * 0.75 + slateFine, 0.0, 1.0);',
    '  float slateAlpha = slateMask * 0.19;',
    '',
    '  // 3. Razor-thin kintsugi / Calacatta sovereign-gold hairline fissures',
    '  float fissureSource = abs(sin(p.x * 2.75 + 4.8 * f + 2.2 * q.y + uWarpPhase * 0.65 + 0.045));',
    '  float microCrack = ridgedFbm(p * 1.85 + r * 2.2);',
    '  float goldFilament = pow(1.0 - fissureSource, 30.0) * smoothstep(0.42, 0.78, microCrack);',
    '  float secondaryGoldSource = abs(sin(p.x * 4.4 - p.y * 1.15 + 5.2 * f + 1.6 * r.y - uWarpPhase * 0.55));',
    '  float goldBranch = pow(1.0 - secondaryGoldSource, 38.0) * smoothstep(0.48, 0.84, q.x) * 0.72;',
    '  float goldMask = clamp((goldFilament + goldBranch) * uGoldIntensity, 0.0, 1.0);',
    '  float goldAlpha = goldMask * 0.38;',
    '',
    '  // Subtle editorial breathing vignette: keep central reading column extra calm',
    '  float edgeBias = smoothstep(0.10, 0.92, length((vUv - vec2(0.56, 0.5)) * vec2(1.15, 0.95)));',
    '  float calmness = mix(0.68, 1.08, edgeBias);',
    '',
    '  // Composite mineral layers over transparent canvas (lets alabaster / team steel wash shine through)',
    '  vec3 col = uCloudColor;',
    '  float a = cloudAlpha * calmness;',
    '',
    '  float sA = slateAlpha * calmness;',
    '  col = mix(col, uSlateColor, clamp(sA / max(a + sA, 0.0001), 0.0, 1.0));',
    '  a = a + sA * (1.0 - a);',
    '',
    '  float gA = goldAlpha * mix(0.76, 1.12, edgeBias);',
    '  col = mix(col, uGoldColor, clamp(gA * 2.1, 0.0, 1.0));',
    '  a = a + gA * (1.0 - a);',
    '',
    '  a = clamp(a * uVeinOpacity, 0.0, 0.44);',
    '  gl_FragColor = vec4(col * a, a);',
    '}'
  ].join('\n');

  function detectSoftwareWebGL(gl) {
    try {
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      var gpu = String(gl.getParameter(param) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  function compileShader(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createWebGLRenderer(canvas) {
    var gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'low-power'
    });
    if (!gl) return null;

    var vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return null;

    var prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }

    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    var aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var uniforms = {
      res: gl.getUniformLocation(prog, 'uResolution'),
      warp: gl.getUniformLocation(prog, 'uWarpPhase'),
      drift: gl.getUniformLocation(prog, 'uDriftY'),
      cloud: gl.getUniformLocation(prog, 'uCloudColor'),
      slate: gl.getUniformLocation(prog, 'uSlateColor'),
      gold: gl.getUniformLocation(prog, 'uGoldColor'),
      goldInt: gl.getUniformLocation(prog, 'uGoldIntensity'),
      veinOp: gl.getUniformLocation(prog, 'uVeinOpacity')
    };

    var isSoft = detectSoftwareWebGL(gl);
    gl.clearColor(0, 0, 0, 0);

    return {
      backend: 'webgl',
      isSoftware: isSoft,
      resize: function (cssW, cssH) {
        var scale = isSoft ? 0.55 : Math.min(window.devicePixelRatio || 1, 1.35);
        var w = Math.max(320, Math.round(cssW * scale));
        var h = Math.max(240, Math.round(cssH * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
      },
      render: function (state) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uniforms.res, canvas.width, canvas.height);
        gl.uniform1f(uniforms.warp, state.warpPhase);
        gl.uniform1f(uniforms.drift, state.verticalDrift);
        gl.uniform3f(uniforms.cloud, state.cloud[0], state.cloud[1], state.cloud[2]);
        gl.uniform3f(uniforms.slate, state.slate[0], state.slate[1], state.slate[2]);
        gl.uniform3f(uniforms.gold, state.gold[0], state.gold[1], state.gold[2]);
        gl.uniform1f(uniforms.goldInt, state.goldIntensity);
        gl.uniform1f(uniforms.veinOp, state.veinOpacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  function createFallback2DRenderer(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    function toRgba(vec, alpha) {
      return 'rgba(' + Math.round(vec[0] * 255) + ',' + Math.round(vec[1] * 255) + ',' + Math.round(vec[2] * 255) + ',' + alpha.toFixed(3) + ')';
    }

    return {
      backend: 'canvas2d',
      isSoftware: false,
      resize: function (cssW, cssH) {
        var w = Math.max(320, Math.round(cssW * 0.75));
        var h = Math.max(240, Math.round(cssH * 0.75));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      },
      render: function (state) {
        var w = canvas.width;
        var h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Soft mineral cloud wash
        var g1 = ctx.createRadialGradient(
          w * (0.28 + Math.sin(state.warpPhase) * 0.14),
          h * (0.3 + state.verticalDrift * 0.25),
          w * 0.05,
          w * 0.35,
          h * 0.35,
          w * 0.75
        );
        g1.addColorStop(0, toRgba(state.cloud, 0.22));
        g1.addColorStop(1, toRgba(state.cloud, 0));
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        // Organic flowing slate & sovereign-gold hairline veins
        for (var i = 0; i < 4; i += 1) {
          ctx.beginPath();
          var baseY = h * (0.14 + i * 0.24) - state.verticalDrift * h * 0.14;
          for (var x = -20; x <= w + 20; x += 24) {
            var nx = x / w;
            var y = baseY +
              Math.sin(nx * 4.2 + state.warpPhase * (1.1 + i * 0.22) + i * 1.7) * h * 0.08 +
              Math.cos(nx * 8.5 - state.warpPhase * 0.8 + i) * h * 0.025;
            if (x === -20) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = toRgba(state.slate, 0.12);
          ctx.lineWidth = 10 + i * 3;
          ctx.stroke();

          ctx.strokeStyle = toRgba(state.gold, 0.18 * state.goldIntensity);
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }
    };
  }

  function mount() {
    var host = document.querySelector('main.main-wrapper.side-wrapper') || document.body;
    if (!host || document.querySelector('.samaria-marble-canvas')) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'samaria-marble-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    var engine = createWebGLRenderer(canvas) || createFallback2DRenderer(canvas);
    if (!engine) {
      canvas.remove();
      return;
    }

    var currentScroll = 0;
    var targetScroll = 0;
    var currentTeam = 0;
    var targetTeam = 0;
    var currentContact = 0;
    var targetContact = 0;
    var rafId = null;
    var lastTime = 0;

    var tmpCloud = [0, 0, 0];
    var tmpSlate = [0, 0, 0];
    var tmpGold = [0, 0, 0];
    var finalCloud = [0, 0, 0];
    var finalSlate = [0, 0, 0];
    var finalGold = [0, 0, 0];

    function sampleTargets() {
      var vh = window.innerHeight || document.documentElement.clientHeight || 900;
      var docH = Math.max(
        document.body.scrollHeight || 0,
        document.documentElement.scrollHeight || 0
      );
      var maxScroll = Math.max(1, docH - vh);
      var y = window.scrollY || window.pageYOffset || 0;
      targetScroll = clamp01(y / maxScroll);
      targetTeam = typeof window.__samariaTeamWashProgress === 'number'
        ? clamp01(window.__samariaTeamWashProgress)
        : 0;
      targetContact = typeof window.__samariaContactProgress === 'number'
        ? clamp01(window.__samariaContactProgress)
        : 0;
    }

    function drawCurrent() {
      var reduced = isReducedMotion();
      var effScroll = reduced ? 0.18 : currentScroll;
      var warpPhase = 0.35 + effScroll * 2.45;
      var verticalDrift = effScroll * 0.65;

      lerpVec3(PALETTES.hero.cloud, PALETTES.team.cloud, currentTeam, tmpCloud);
      lerpVec3(tmpCloud, PALETTES.contact.cloud, currentContact, finalCloud);

      lerpVec3(PALETTES.hero.slate, PALETTES.team.slate, currentTeam, tmpSlate);
      lerpVec3(tmpSlate, PALETTES.contact.slate, currentContact, finalSlate);

      lerpVec3(PALETTES.hero.gold, PALETTES.team.gold, currentTeam, tmpGold);
      lerpVec3(tmpGold, PALETTES.contact.gold, currentContact, finalGold);

      var goldIntensity = lerp(
        lerp(PALETTES.hero.goldIntensity, PALETTES.team.goldIntensity, currentTeam),
        PALETTES.contact.goldIntensity,
        currentContact
      );
      var veinOpacity = lerp(
        lerp(PALETTES.hero.veinOpacity, PALETTES.team.veinOpacity, currentTeam),
        PALETTES.contact.veinOpacity,
        currentContact
      );

      engine.render({
        warpPhase: warpPhase,
        verticalDrift: verticalDrift,
        cloud: finalCloud,
        slate: finalSlate,
        gold: finalGold,
        goldIntensity: goldIntensity,
        veinOpacity: veinOpacity
      });

      var regime = currentContact >= 0.45
        ? 'imperial-vein'
        : (currentTeam >= 0.45 ? 'carrara-slate' : 'calacatta-gold');

      root.dataset.marbleMode = regime;
      root.dataset.marbleBackend = engine.backend;
      window.__samariaMarbleState = {
        backend: engine.backend,
        isSoftware: engine.isSoftware,
        regime: regime,
        scrollProgress: Number(effScroll.toFixed(4)),
        warpPhase: Number(warpPhase.toFixed(4)),
        teamWash: Number(currentTeam.toFixed(3)),
        contactProgress: Number(currentContact.toFixed(3))
      };
    }

    function tick(now) {
      sampleTargets();
      var reduced = isReducedMotion();
      var dt = lastTime ? Math.max(0.004, Math.min(0.12, (now - lastTime) * 0.001)) : 1 / 60;
      lastTime = now;

      if (reduced) {
        currentScroll = targetScroll;
        currentTeam = targetTeam;
        currentContact = targetContact;
      } else {
        var alpha = 1 - Math.exp(-dt * 9.5);
        currentScroll += (targetScroll - currentScroll) * alpha;
        currentTeam += (targetTeam - currentTeam) * alpha;
        currentContact += (targetContact - currentContact) * alpha;

        if (Math.abs(targetScroll - currentScroll) < 0.0006) currentScroll = targetScroll;
        if (Math.abs(targetTeam - currentTeam) < 0.001) currentTeam = targetTeam;
        if (Math.abs(targetContact - currentContact) < 0.001) currentContact = targetContact;
      }

      drawCurrent();

      var stillMoving =
        Math.abs(targetScroll - currentScroll) >= 0.0006 ||
        Math.abs(targetTeam - currentTeam) >= 0.001 ||
        Math.abs(targetContact - currentContact) >= 0.001;

      if (stillMoving && !reduced) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastTime = 0;
      }
    }

    function schedule() {
      sampleTargets();
      if (isReducedMotion()) {
        currentScroll = targetScroll;
        currentTeam = targetTeam;
        currentContact = targetContact;
        drawCurrent();
        return;
      }
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function handleResize() {
      var w = window.innerWidth || document.documentElement.clientWidth || 1440;
      var h = window.innerHeight || document.documentElement.clientHeight || 900;
      engine.resize(w, h);
      schedule();
    }

    // Initial render
    sampleTargets();
    currentScroll = targetScroll;
    currentTeam = targetTeam;
    currentContact = targetContact;
    engine.resize(
      window.innerWidth || document.documentElement.clientWidth || 1440,
      window.innerHeight || document.documentElement.clientHeight || 900
    );
    drawCurrent();

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    function hookLenis() {
      if (window.lenis && typeof window.lenis.on === 'function') {
        window.lenis.on('scroll', schedule);
      }
    }
    hookLenis();
    window.addEventListener('load', function () {
      hookLenis();
      handleResize();
    });

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', schedule);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
