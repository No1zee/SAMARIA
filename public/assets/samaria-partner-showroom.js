/**
 * Samaria Tech — Zero-Text, Transparent-Ground Weighted Power Voronoi Showroom
 * Ported from No1zee/Partner-section. Lets SAMARIA's overarching marble shader
 * and scroll-driven canvas flow undisturbed through the Voronoi channels.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  var CLIENTS = [
    {
      id: 'hems',
      name: 'HEMS',
      domain: 'hems.co.zw',
      url: 'https://www.hems.co.zw',
      sector: 'Emergency Medical Services',
      accentColor: '#C81E32',
      logoSrc: '/assets/clients/hems.png',
      logoMode: 'transparent-wide',
    },
    {
      id: 'shamwari-yerwendo',
      name: 'Shamwari YeRwendo',
      domain: 'shamwariyerwendo.org',
      url: 'https://shamwariyerwendo.org',
      sector: 'Counselling & Mental Health',
      accentColor: '#14442A',
      logoSrc: '/assets/clients/shamwari-yerwendo.png',
    },
    {
      id: 'cg-gas',
      name: 'CG Gas Zimbabwe',
      domain: 'cggaszimbabwe.com',
      url: 'https://cggaszimbabwe.com',
      sector: 'Energy & Water Heating',
      accentColor: '#D96B27',
      logoSrc: '/assets/clients/cg-gas.png',
    },
    {
      id: 'connectlink-properties',
      name: 'Connectlink Properties',
      domain: 'connectlinkproperties.co.zw',
      url: 'https://connectlinkproperties.co.zw',
      sector: 'Construction & Fitted Interiors',
      accentColor: '#B0872B',
      logoSrc: '/assets/clients/connectlink.svg',
    },
    {
      id: 'wayne-grey',
      name: 'Wayne Grey',
      domain: 'waynegrey.co.zw',
      url: 'https://waynegrey.co.zw',
      sector: 'Construction & Engineering',
      accentColor: '#3D5A80',
      logoSrc: '/assets/clients/wayne-grey.png',
    },
    {
      id: 'disability-digest',
      name: 'Disability Digest',
      domain: 'disabilitydigest.co.zw',
      url: 'https://disabilitydigest.co.zw',
      sector: 'Accessibility & Advocacy',
      accentColor: '#2A6F97',
      emblem: 'disability-digest',
    },
    {
      id: 'gabe-ram',
      name: 'Gabe Remote Asset Management',
      domain: 'gaberam.com',
      url: 'https://gaberam.com',
      sector: 'Fleet Telemetry & Security',
      accentColor: '#1F7A8C',
      logoSrc: '/assets/clients/gabe-ram.webp',
      logoMode: 'transparent-wide',
    },
    {
      id: 'tepo-industrial',
      name: 'Tepo Industrial Services',
      domain: 'tepoindustrial.com',
      url: 'https://www.tepoindustrial.com',
      sector: 'Industrial Inspection & NDT',
      accentColor: '#148573',
      logoSrc: '/assets/clients/tepo-industrial.svg',
    },
    {
      id: 'yakontent',
      name: 'Yakontent',
      domain: 'yakontent.com',
      url: 'https://www.yakontent.com',
      sector: 'Creative Storytelling Studio',
      accentColor: '#9A6B2F',
      logoSrc: '/assets/clients/yakontent.svg',
      logoMode: 'transparent-wide',
    },
  ];

  // Single translucent frosted-alabaster palette so SAMARIA's overarching background shows straight through
  var PALETTE = {
    facetFill: 'rgba(255, 255, 255, 0.48)',
    facetHoverFill: 'rgba(255, 255, 255, 0.86)',
    facetDimFill: 'rgba(255, 255, 255, 0.24)',
    facetStroke: 'rgba(22, 25, 32, 0.11)',
    lightStart: 'rgba(255, 255, 255, 0.56)',
    lightMid: 'rgba(255, 255, 255, 0.14)',
    accentGlowOpacity: 0.13,
  };

  /* ------------------------------------------------------------------------
   * Bounded Weighted Power Voronoi Geometry Engine
   * (Mirrors src/lib/voronoiShowroom.ts)
   * ------------------------------------------------------------------------ */
  function clipPolygonHalfPlane(polygon, planePt, normal) {
    var count = polygon.length;
    if (count === 0) return [];
    var output = [];
    var prev = polygon[count - 1];
    var prevDist = (prev.x - planePt.x) * normal.x + (prev.y - planePt.y) * normal.y;

    for (var i = 0; i < count; i++) {
      var curr = polygon[i];
      var currDist = (curr.x - planePt.x) * normal.x + (curr.y - planePt.y) * normal.y;
      var prevInside = prevDist >= 0;
      var currInside = currDist >= 0;

      if (currInside) {
        if (!prevInside) {
          var denom = prevDist - currDist;
          var t = Math.abs(denom) > 1e-9 ? prevDist / denom : 0.5;
          output.push({
            x: prev.x + (curr.x - prev.x) * t,
            y: prev.y + (curr.y - prev.y) * t,
          });
        }
        output.push(curr);
      } else if (prevInside) {
        var denom2 = prevDist - currDist;
        var t2 = Math.abs(denom2) > 1e-9 ? prevDist / denom2 : 0.5;
        output.push({
          x: prev.x + (curr.x - prev.x) * t2,
          y: prev.y + (curr.y - prev.y) * t2,
        });
      }

      prev = curr;
      prevDist = currDist;
    }
    return output;
  }

  function computePolygonMetrics(polygon) {
    var n = polygon.length;
    if (n < 3) {
      var fallback = polygon[0] || { x: 0, y: 0 };
      return { centroid: fallback, area: 0, inscribedRadius: 0 };
    }

    var signedArea2 = 0;
    var cx = 0;
    var cy = 0;

    for (var i = 0; i < n; i++) {
      var a = polygon[i];
      var b = polygon[(i + 1) % n];
      var cross = a.x * b.y - b.x * a.y;
      signedArea2 += cross;
      cx += (a.x + b.x) * cross;
      cy += (a.y + b.y) * cross;
    }

    var area = Math.abs(signedArea2) * 0.5;
    if (area < 1e-3) {
      var ax = 0;
      var ay = 0;
      for (var k = 0; k < n; k++) {
        ax += polygon[k].x;
        ay += polygon[k].y;
      }
      return { centroid: { x: ax / n, y: ay / n }, area: 0, inscribedRadius: 0 };
    }

    var centroid = {
      x: cx / (3 * signedArea2),
      y: cy / (3 * signedArea2),
    };

    var minEdgeDist = Infinity;
    for (var j = 0; j < n; j++) {
      var p1 = polygon[j];
      var p2 = polygon[(j + 1) % n];
      var dx = p2.x - p1.x;
      var dy = p2.y - p1.y;
      var edgeLen = Math.hypot(dx, dy);
      if (edgeLen < 1e-5) continue;
      var dist = Math.abs((centroid.x - p1.x) * dy - (centroid.y - p1.y) * dx) / edgeLen;
      if (dist < minEdgeDist) minEdgeDist = dist;
    }

    return {
      centroid: centroid,
      area: area,
      inscribedRadius: isFinite(minEdgeDist) ? minEdgeDist : 0,
    };
  }

  function polygonToRoundedPath(polygon, cornerRadius) {
    var n = polygon.length;
    if (n < 3) return '';

    var clean = [];
    for (var i = 0; i < n; i++) {
      var curr = polygon[i];
      var prev = clean[clean.length - 1];
      if (!prev || Math.hypot(curr.x - prev.x, curr.y - prev.y) > 0.75) {
        clean.push(curr);
      }
    }
    if (
      clean.length > 2 &&
      Math.hypot(clean[0].x - clean[clean.length - 1].x, clean[0].y - clean[clean.length - 1].y) <= 0.75
    ) {
      clean.pop();
    }

    var m = clean.length;
    if (m < 3) return '';

    var segments = [];
    for (var k = 0; k < m; k++) {
      var pPrev = clean[(k - 1 + m) % m];
      var pCurr = clean[k];
      var pNext = clean[(k + 1) % m];

      var v1x = pPrev.x - pCurr.x;
      var v1y = pPrev.y - pCurr.y;
      var len1 = Math.hypot(v1x, v1y);

      var v2x = pNext.x - pCurr.x;
      var v2y = pNext.y - pCurr.y;
      var len2 = Math.hypot(v2x, v2y);

      if (len1 < 1e-4 || len2 < 1e-4) continue;

      var r = Math.min(cornerRadius, len1 * 0.42, len2 * 0.42);
      var startX = pCurr.x + (v1x / len1) * r;
      var startY = pCurr.y + (v1y / len1) * r;
      var endX = pCurr.x + (v2x / len2) * r;
      var endY = pCurr.y + (v2y / len2) * r;

      if (segments.length === 0) {
        segments.push('M ' + startX.toFixed(2) + ' ' + startY.toFixed(2));
      } else {
        segments.push('L ' + startX.toFixed(2) + ' ' + startY.toFixed(2));
      }
      segments.push(
        'Q ' + pCurr.x.toFixed(2) + ' ' + pCurr.y.toFixed(2) + ' ' + endX.toFixed(2) + ' ' + endY.toFixed(2),
      );
    }

    segments.push('Z');
    return segments.join(' ');
  }

  function computePowerVoronoiCells(sites, width, height, padding, gap, cornerRadius) {
    var count = sites.length;
    if (count === 0 || width <= padding * 2 || height <= padding * 2) return [];

    var halfGap = gap * 0.5;
    var bounds = [
      { x: padding, y: padding },
      { x: width - padding, y: padding },
      { x: width - padding, y: height - padding },
      { x: padding, y: height - padding },
    ];

    var cells = new Array(count);

    for (var i = 0; i < count; i++) {
      var si = sites[i];
      var poly = bounds;

      for (var j = 0; j < count; j++) {
        if (i === j) continue;
        var sj = sites[j];
        var dx = sj.x - si.x;
        var dy = sj.y - si.y;
        var dist = Math.hypot(dx, dy);
        if (dist < 1e-4) continue;

        var ux = dx / dist;
        var uy = dy / dist;

        var rawShift = (si.weight - sj.weight) / (2 * dist);
        var maxShift = dist * 0.24;
        var shift = Math.max(-maxShift, Math.min(maxShift, rawShift));

        var midX = (si.x + sj.x) * 0.5;
        var midY = (si.y + sj.y) * 0.5;

        var planePt = {
          x: midX + (shift - halfGap) * ux,
          y: midY + (shift - halfGap) * uy,
        };

        poly = clipPolygonHalfPlane(poly, planePt, { x: -ux, y: -uy });
        if (poly.length < 3) break;
      }

      var metrics = computePolygonMetrics(poly);
      cells[i] = {
        polygon: poly,
        centroid: poly.length >= 3 ? metrics.centroid : { x: si.x, y: si.y },
        area: metrics.area,
        inscribedRadius: metrics.inscribedRadius,
        path: polygonToRoundedPath(poly, cornerRadius),
      };
    }

    return cells;
  }

  function generateBalancedHomePositions(count, width, height, padding) {
    if (count <= 0) return [];

    var innerW = Math.max(100, width - padding * 2);
    var innerH = Math.max(100, height - padding * 2);
    var aspect = innerW / innerH;

    var cols = Math.max(1, Math.min(count, Math.round(Math.sqrt(count * aspect))));
    var rows = Math.max(1, Math.ceil(count / cols));

    var positions = [];
    var placed = 0;

    for (var r = 0; r < rows; r++) {
      var remaining = count - placed;
      var rowsLeft = rows - r;
      var itemsInRow = Math.ceil(remaining / rowsLeft);

      var cellH = innerH / rows;
      var cellW = innerW / itemsInRow;
      var rowShear = r % 2 === 0 ? -0.075 : 0.075;

      for (var c = 0; c < itemsInRow; c++) {
        var angle = placed * 2.399963229728653;
        var jitterX = Math.cos(angle) * cellW * 0.12;
        var jitterY = Math.sin(angle) * cellH * 0.12;

        var x = padding + (c + 0.5 + rowShear) * cellW + jitterX;
        var y = padding + (r + 0.5) * cellH + jitterY;

        positions.push({
          x: Math.max(padding + cellW * 0.22, Math.min(width - padding - cellW * 0.22, x)),
          y: Math.max(padding + cellH * 0.22, Math.min(height - padding - cellH * 0.22, y)),
        });
        placed++;
      }
    }

    return positions;
  }

  /* ------------------------------------------------------------------------
   * SVG Helpers & Clean Zero-Text Emblems
   * ------------------------------------------------------------------------ */
  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return el;
  }

  function buildGeometricEmblem(kind) {
    var svg = createSvgEl('svg', {
      viewBox: '0 0 80 80',
      fill: 'none',
      class: 'samaria-voronoi-emblem',
      'aria-hidden': 'true',
    });

    if (kind === 'disability-digest') {
      // Open accessible editorial pages forming a rising arc & beacon dot
      svg.appendChild(createSvgEl('path', {
        d: 'M14 26C25 22 33 25 38 31V60C33 55 24 52 14 55V26Z',
        fill: 'currentColor',
      }));
      svg.appendChild(createSvgEl('path', {
        d: 'M66 26C55 22 47 25 42 31V60C47 55 56 52 66 55V26Z',
        fill: 'currentColor',
        class: 'samaria-emblem-accent',
      }));
      svg.appendChild(createSvgEl('circle', {
        cx: '40',
        cy: '16',
        r: '6.5',
        fill: 'currentColor',
        class: 'samaria-emblem-accent',
      }));
    } else {
      svg.appendChild(createSvgEl('rect', {
        x: '20',
        y: '20',
        width: '40',
        height: '40',
        rx: '8',
        stroke: 'currentColor',
        'stroke-width': '6',
      }));
      svg.appendChild(createSvgEl('circle', {
        cx: '40',
        cy: '40',
        r: '8',
        fill: 'currentColor',
        class: 'samaria-emblem-accent',
      }));
    }

    return svg;
  }

  function buildGleamArrow() {
    var svg = createSvgEl('svg', {
      viewBox: '0 0 16 16',
      fill: 'none',
      class: 'samaria-voronoi-gleam',
      'aria-hidden': 'true',
    });
    svg.appendChild(createSvgEl('path', {
      d: 'M4.5 11.5L11.5 4.5M11.5 4.5H6M11.5 4.5V10',
      stroke: 'currentColor',
      'stroke-width': '1.6',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }));
    return svg;
  }

  function buildPauseIcon(paused) {
    var svg = createSvgEl('svg', {
      viewBox: '0 0 16 16',
      width: '12',
      height: '12',
      fill: 'currentColor',
      'aria-hidden': 'true',
    });
    if (paused) {
      svg.appendChild(createSvgEl('path', { d: 'M5 3.2L12.5 8L5 12.8V3.2Z' }));
    } else {
      svg.appendChild(createSvgEl('rect', { x: '3.5', y: '3', width: '3', height: '10', rx: '0.75' }));
      svg.appendChild(createSvgEl('rect', { x: '9.5', y: '3', width: '3', height: '10', rx: '0.75' }));
    }
    return svg;
  }

  /* ------------------------------------------------------------------------
   * Showroom Controller
   * ------------------------------------------------------------------------ */
  function mountShowroom() {
    var stage = document.getElementById('samaria-partner-showroom');
    if (!stage) return;

    var frame = stage.closest('.samaria-showroom-frame');
    var motionBtn = frame ? frame.querySelector('[data-showroom-motion-toggle]') : null;

    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    var prefersReduced = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    var userPaused = false;
    var isVisible = true;
    var tabHidden = document.hidden;

    var width = 1120;
    var height = 500;
    var activeIndex = null;
    var pointer = { x: 560, y: 250, inside: false };
    var shockwave = null;
    var rafId = 0;
    var prevTime = 0;
    var simElapsed = 0;

    var svg = createSvgEl('svg', {
      class: 'samaria-voronoi-svg',
      role: 'group',
      'aria-label': 'Client portfolio logos',
    });

    var defs = createSvgEl('defs');
    var spotlight = createSvgEl('radialGradient', {
      id: 'samaria-voronoi-spotlight',
      gradientUnits: 'userSpaceOnUse',
      cx: width * 0.5,
      cy: height * 0.45,
      r: Math.max(width, height) * 0.52,
    });
    spotlight.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': PALETTE.lightStart }));
    spotlight.appendChild(createSvgEl('stop', { offset: '48%', 'stop-color': PALETTE.lightMid }));
    spotlight.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': 'rgba(255,255,255,0)' }));
    defs.appendChild(spotlight);

    var clipPaths = [];
    var linkEls = [];
    var fillPaths = [];
    var glowCircles = [];
    var strokePaths = [];
    var logoEls = [];

    for (var ci = 0; ci < CLIENTS.length; ci++) {
      var clip = createSvgEl('clipPath', { id: 'samaria-voronoi-clip-' + ci });
      var clipPath = createSvgEl('path');
      clip.appendChild(clipPath);
      defs.appendChild(clip);
      clipPaths.push(clipPath);
    }

    svg.appendChild(defs);

    var logoOverlay = document.createElement('div');
    logoOverlay.className = 'samaria-voronoi-logo-layer';
    logoOverlay.setAttribute('aria-hidden', 'true');

    CLIENTS.forEach(function (client, i) {
      var link = createSvgEl('a', {
        href: client.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        class: 'samaria-voronoi-link',
        'data-client-id': client.id,
        'aria-label': client.name + ' — ' + client.sector + ' (' + client.domain + ')',
      });
      link.style.setProperty('--facet-accent', client.accentColor);

      var fillPath = createSvgEl('path', {
        class: 'samaria-voronoi-fill',
        fill: PALETTE.facetFill,
      });
      link.appendChild(fillPath);

      var clipped = createSvgEl('g', {
        'clip-path': 'url(#samaria-voronoi-clip-' + i + ')',
        class: 'samaria-voronoi-clipped',
      });
      var spotRect = createSvgEl('rect', {
        x: 0,
        y: 0,
        width: width,
        height: height,
        fill: 'url(#samaria-voronoi-spotlight)',
        class: 'samaria-voronoi-spot-rect',
      });
      var glow = createSvgEl('circle', {
        cx: 0,
        cy: 0,
        r: 90,
        fill: client.accentColor,
        opacity: '0',
        class: 'samaria-voronoi-glow',
      });
      clipped.appendChild(spotRect);
      clipped.appendChild(glow);
      link.appendChild(clipped);

      var strokePath = createSvgEl('path', {
        class: 'samaria-voronoi-stroke',
        fill: 'none',
        stroke: PALETTE.facetStroke,
        'stroke-width': '1',
      });
      link.appendChild(strokePath);

      link.addEventListener('mouseenter', function () { setActive(i); });
      link.addEventListener('focus', function () { setActive(i); });
      link.addEventListener('blur', function () {
        if (activeIndex === i) setActive(null);
      });
      link.addEventListener('click', function () {
        triggerShockwave(i);
      });

      svg.appendChild(link);
      linkEls.push(link);
      fillPaths.push(fillPath);
      glowCircles.push(glow);
      strokePaths.push(strokePath);

      var logoNode = document.createElement('div');
      logoNode.className = 'samaria-voronoi-logo';
      logoNode.setAttribute('data-client-id', client.id);
      if (client.logoMode) logoNode.setAttribute('data-logo-mode', client.logoMode);
      logoNode.style.setProperty('--facet-accent', client.accentColor);

      if (client.logoSrc) {
        var img = document.createElement('img');
        img.src = client.logoSrc;
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.className = 'samaria-voronoi-logo-img';
        img.decoding = 'async';
        img.loading = 'eager';
        img.addEventListener('error', function () {
          if (img.parentNode) {
            img.parentNode.replaceChild(buildGeometricEmblem('fallback'), img);
          }
        });
        logoNode.appendChild(img);
      } else {
        logoNode.appendChild(buildGeometricEmblem(client.emblem));
      }

      logoNode.appendChild(buildGleamArrow());
      logoOverlay.appendChild(logoNode);
      logoEls.push(logoNode);
    });

    var shockwaveCircle = createSvgEl('circle', {
      cx: 0,
      cy: 0,
      r: 0,
      fill: 'none',
      'stroke-width': '1.25',
      opacity: '0',
      class: 'samaria-voronoi-shockwave',
    });
    svg.appendChild(shockwaveCircle);

    var spotRects = Array.prototype.slice.call(svg.querySelectorAll('.samaria-voronoi-spot-rect'));

    stage.textContent = '';
    stage.appendChild(svg);
    stage.appendChild(logoOverlay);

    var sites = [];

    function getGap() { return width < 640 ? 7 : 10; }
    function getPadding() { return width < 640 ? 4 : 6; }
    function getCornerRadius() { return width < 640 ? 14 : 20; }

    function initOrRescaleSites(resetPositions) {
      var padding = getPadding();
      var homes = generateBalancedHomePositions(CLIENTS.length, width, height, padding);
      var cx = width * 0.5;
      var cy = height * 0.5;
      var phi = 1.61803398875;

      sites = homes.map(function (home, i) {
        var existing = !resetPositions && sites[i];
        if (existing) {
          existing.homeX = home.x;
          existing.homeY = home.y;
          return existing;
        }
        var shouldUnfurl = !prefersReduced && !userPaused;
        return {
          x: shouldUnfurl ? cx + (home.x - cx) * 0.78 : home.x,
          y: shouldUnfurl ? cy + (home.y - cy) * 0.78 : home.y,
          vx: shouldUnfurl ? (home.x - cx) * 0.28 : 0,
          vy: shouldUnfurl ? (home.y - cy) * 0.28 : 0,
          homeX: home.x,
          homeY: home.y,
          weight: 0,
          weightVel: 0,
          lastCentroidX: home.x,
          lastCentroidY: home.y,
          smoothedRadius: Math.min(width, height) * 0.14,
          freqX: 0.24 + ((i * phi) % 1) * 0.14,
          freqY: 0.21 + (((i + 3) * phi) % 1) * 0.15,
          freqX2: 0.11 + (((i + 7) * phi) % 1) * 0.08,
          freqY2: 0.13 + (((i + 5) * phi) % 1) * 0.09,
          phaseX: i * 2.399963229728653,
          phaseY: i * 3.883222077450933,
        };
      });
    }

    function applyVisualStates() {
      for (var i = 0; i < CLIENTS.length; i++) {
        var isActive = activeIndex === i;
        var isDimmed = activeIndex !== null && !isActive;
        var accent = CLIENTS[i].accentColor;

        fillPaths[i].setAttribute(
          'fill',
          isActive ? PALETTE.facetHoverFill : isDimmed ? PALETTE.facetDimFill : PALETTE.facetFill,
        );
        strokePaths[i].setAttribute('stroke', isActive ? accent : PALETTE.facetStroke);
        strokePaths[i].setAttribute('stroke-opacity', isActive ? '0.62' : '1');
        strokePaths[i].setAttribute('stroke-width', isActive ? '1.5' : '1');
        glowCircles[i].setAttribute('opacity', isActive ? String(PALETTE.accentGlowOpacity) : '0');

        logoEls[i].classList.toggle('is-active', isActive);
        logoEls[i].classList.toggle('is-dimmed', isDimmed);
        linkEls[i].classList.toggle('is-active', isActive);
      }
    }

    function setActive(idx) {
      if (activeIndex === idx) return;
      activeIndex = idx;
      applyVisualStates();
      if (!rafId) {
        stepAndRender(0.016, false, true);
        if (shouldRunLoop()) startLoop();
      }
    }

    function updateMotionButton() {
      if (!motionBtn) return;
      if (prefersReduced) {
        motionBtn.hidden = true;
        return;
      }
      motionBtn.hidden = false;
      motionBtn.textContent = '';
      motionBtn.appendChild(buildPauseIcon(userPaused));
      motionBtn.setAttribute(
        'aria-label',
        userPaused ? 'Resume showroom animation' : 'Pause showroom animation',
      );
    }

    function triggerShockwave(index) {
      var origin = sites[index];
      if (!origin) return;
      shockwave = {
        x: origin.lastCentroidX,
        y: origin.lastCentroidY,
        elapsed: 0,
        color: CLIENTS[index].accentColor,
      };
      if (prefersReduced || userPaused) return;
      for (var j = 0; j < sites.length; j++) {
        if (j === index) continue;
        var other = sites[j];
        var dx = other.x - origin.x;
        var dy = other.y - origin.y;
        var dist = Math.max(90, Math.hypot(dx, dy));
        var impulse = 19000 / dist;
        other.vx += (dx / dist) * impulse;
        other.vy += (dy / dist) * impulse;
      }
    }

    function stepAndRender(dt, advanceAmbient, snapToRest) {
      var count = sites.length;
      if (count === 0) return;

      var effGap = getGap();
      var effPadding = getPadding();
      var effRadius = getCornerRadius();
      var avgCellArea = ((width - effPadding * 2) * (height - effPadding * 2)) / count;
      var avgSpacing = Math.sqrt(Math.max(100, avgCellArea));
      var allowMotion = advanceAmbient && !prefersReduced && !userPaused;
      var driftAmp = allowMotion ? avgSpacing * 0.088 : 0;
      var targetActiveWeight = avgCellArea * 0.54;
      var targetPassiveWeight = -avgCellArea * 0.075;

      if (allowMotion) simElapsed += dt;

      for (var i = 0; i < count; i++) {
        var s = sites[i];
        var isActive = activeIndex === i;

        var driftX = allowMotion
          ? driftAmp * (Math.sin(simElapsed * s.freqX + s.phaseX) + 0.42 * Math.cos(simElapsed * s.freqX2 + s.phaseY))
          : 0;
        var driftY = allowMotion
          ? driftAmp * (Math.cos(simElapsed * s.freqY + s.phaseY) + 0.42 * Math.sin(simElapsed * s.freqY2 + s.phaseX))
          : 0;

        var targetX = allowMotion ? (s.homeX + driftX) * 0.78 + s.lastCentroidX * 0.22 : s.homeX;
        var targetY = allowMotion ? (s.homeY + driftY) * 0.78 + s.lastCentroidY * 0.22 : s.homeY;

        if (activeIndex !== null && activeIndex !== i && sites[activeIndex]) {
          var activeSite = sites[activeIndex];
          var pdx = s.x - activeSite.x;
          var pdy = s.y - activeSite.y;
          var pdist = Math.hypot(pdx, pdy);
          if (pdist > 1 && pdist < avgSpacing * 1.95) {
            var influence = 1 - pdist / (avgSpacing * 1.95);
            var push = avgSpacing * 0.12 * influence * influence;
            targetX += (pdx / pdist) * push;
            targetY += (pdy / pdist) * push;
          }
        }

        var margin = effPadding + avgSpacing * 0.22;
        targetX = Math.max(margin, Math.min(width - margin, targetX));
        targetY = Math.max(margin, Math.min(height - margin, targetY));

        var desiredWeight = activeIndex === null ? 0 : isActive ? targetActiveWeight : targetPassiveWeight;

        if (snapToRest) {
          s.x = targetX;
          s.y = targetY;
          s.vx = 0;
          s.vy = 0;
          s.weight = desiredWeight * 0.72;
          s.weightVel = 0;
        } else {
          var repulseX = 0;
          var repulseY = 0;
          var minDist = avgSpacing * 0.68;
          for (var j = 0; j < count; j++) {
            if (i === j) continue;
            var other = sites[j];
            var rdx = s.x - other.x;
            var rdy = s.y - other.y;
            var rdist = Math.hypot(rdx, rdy);
            if (rdist > 0.5 && rdist < minDist) {
              var force = ((minDist - rdist) / minDist) * 260;
              repulseX += (rdx / rdist) * force;
              repulseY += (rdy / rdist) * force;
            }
          }

          var posStiffness = 22;
          var posDamping = 7.4;
          var ax = (targetX - s.x) * posStiffness + repulseX - s.vx * posDamping;
          var ay = (targetY - s.y) * posStiffness + repulseY - s.vy * posDamping;
          s.vx += ax * dt;
          s.vy += ay * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          var wStiffness = 105;
          var wDamping = 15.5;
          var wa = (desiredWeight - s.weight) * wStiffness - s.weightVel * wDamping;
          s.weightVel += wa * dt;
          s.weight += s.weightVel * dt;
        }
      }

      var cells = computePowerVoronoiCells(sites, width, height, effPadding, effGap, effRadius);

      var lx = pointer.inside
        ? pointer.x
        : width * 0.5 + (allowMotion ? Math.cos(simElapsed * 0.25) * width * 0.18 : 0);
      var ly = pointer.inside
        ? pointer.y
        : height * 0.42 + (allowMotion ? Math.sin(simElapsed * 0.2) * height * 0.14 : 0);
      spotlight.setAttribute('cx', lx.toFixed(1));
      spotlight.setAttribute('cy', ly.toFixed(1));

      for (var k = 0; k < cells.length; k++) {
        var cell = cells[k];
        var site = sites[k];
        var cellActive = activeIndex === k;

        site.lastCentroidX = cell.centroid.x;
        site.lastCentroidY = cell.centroid.y;

        var targetRadius = Math.max(24, cell.inscribedRadius);
        if (snapToRest) {
          site.smoothedRadius = targetRadius;
        } else {
          site.smoothedRadius += (targetRadius - site.smoothedRadius) * Math.min(1, dt * 10);
        }

        fillPaths[k].setAttribute('d', cell.path);
        clipPaths[k].setAttribute('d', cell.path);
        strokePaths[k].setAttribute('d', cell.path);

        glowCircles[k].setAttribute('cx', cell.centroid.x.toFixed(1));
        glowCircles[k].setAttribute('cy', cell.centroid.y.toFixed(1));
        glowCircles[k].setAttribute('r', Math.max(58, site.smoothedRadius * 1.45).toFixed(1));

        var px = 0;
        var py = 0;
        if (cellActive && pointer.inside && !prefersReduced && !userPaused) {
          px = Math.max(-7, Math.min(7, (pointer.x - cell.centroid.x) * 0.065));
          py = Math.max(-7, Math.min(7, (pointer.y - cell.centroid.y) * 0.065));
        }

        var isWide = Boolean(CLIENTS[k].logoMode === 'transparent-wide');
        var basePx = Math.max(44, Math.min(isWide ? 108 : 88, site.smoothedRadius * (isWide ? 1.14 : 1.0)));
        var scaleFactor = (basePx / 82) * (cellActive ? 1.14 : activeIndex !== null ? 0.94 : 1);

        logoEls[k].style.transform =
          'translate3d(' +
          (cell.centroid.x + px).toFixed(2) +
          'px, ' +
          (cell.centroid.y + py).toFixed(2) +
          'px, 0) translate(-50%, -50%) scale(' +
          scaleFactor.toFixed(4) +
          ')';
      }

      if (shockwave) {
        shockwave.elapsed += dt;
        var progress = shockwave.elapsed / 0.68;
        if (progress >= 1) {
          shockwave = null;
          shockwaveCircle.setAttribute('opacity', '0');
        } else {
          var eased = 1 - Math.pow(1 - progress, 3);
          var radius = 24 + eased * Math.min(width, height) * 0.48;
          shockwaveCircle.setAttribute('cx', shockwave.x.toFixed(1));
          shockwaveCircle.setAttribute('cy', shockwave.y.toFixed(1));
          shockwaveCircle.setAttribute('r', radius.toFixed(1));
          shockwaveCircle.setAttribute('stroke', shockwave.color);
          shockwaveCircle.setAttribute('opacity', ((1 - progress) * 0.35).toFixed(3));
        }
      }
    }

    function measureAndLayout(reset) {
      var rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = Math.round(rect.width);
      height = Math.round(rect.height);

      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));
      spotlight.setAttribute('r', String(Math.round(Math.max(width, height) * 0.52)));
      for (var i = 0; i < spotRects.length; i++) {
        spotRects[i].setAttribute('width', String(width));
        spotRects[i].setAttribute('height', String(height));
      }

      initOrRescaleSites(Boolean(reset));
      stepAndRender(0.016, false, prefersReduced || userPaused);
    }

    function shouldRunLoop() {
      return isVisible && !tabHidden && !prefersReduced && !userPaused;
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tick(now) {
      if (!shouldRunLoop()) {
        stopLoop();
        return;
      }
      var dt = prevTime ? Math.min(0.032, Math.max(0.004, (now - prevTime) / 1000)) : 0.016;
      prevTime = now;
      stepAndRender(dt, true, false);
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId || !shouldRunLoop()) return;
      prevTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    stage.addEventListener('pointermove', function (e) {
      var rect = stage.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside = true;
      if (!shouldRunLoop()) {
        spotlight.setAttribute('cx', pointer.x.toFixed(1));
        spotlight.setAttribute('cy', pointer.y.toFixed(1));
      }
    }, { passive: true });

    stage.addEventListener('pointerleave', function () {
      pointer.inside = false;
      setActive(null);
    }, { passive: true });

    if (motionBtn) {
      motionBtn.addEventListener('click', function () {
        if (prefersReduced) return;
        userPaused = !userPaused;
        updateMotionButton();
        if (userPaused) {
          stopLoop();
          stepAndRender(0.016, false, true);
        } else {
          startLoop();
        }
      });
    }

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', function (e) {
        prefersReduced = Boolean(e.matches);
        updateMotionButton();
        if (prefersReduced) {
          stopLoop();
          stepAndRender(0.016, false, true);
        } else if (shouldRunLoop()) {
          startLoop();
        }
      });
    }

    document.addEventListener('visibilitychange', function () {
      tabHidden = document.hidden;
      if (tabHidden) {
        stopLoop();
      } else if (shouldRunLoop()) {
        startLoop();
      }
    });

    if (typeof IntersectionObserver !== 'undefined') {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          isVisible = entries[i].isIntersecting;
        }
        if (shouldRunLoop()) startLoop();
        else stopLoop();
      }, { rootMargin: '120px 0px' });
      io.observe(stage);
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        measureAndLayout(false);
      });
      ro.observe(stage);
    } else {
      window.addEventListener('resize', function () {
        measureAndLayout(false);
      }, { passive: true });
    }

    applyVisualStates();
    updateMotionButton();
    measureAndLayout(true);
    if (shouldRunLoop()) startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountShowroom);
  } else {
    mountShowroom();
  }
})();
