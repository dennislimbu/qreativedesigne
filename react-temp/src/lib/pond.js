/*
 * Interactive pond for the home page (no libraries).
 *
 * Layers, bottom to top:
 *   1. "Under water": a 2D canvas with the paper texture and the project cards,
 *      which drift around like koi and swim away from the cursor.
 *   2. "Surface": a WebGL shader that bends (refracts) layer 1 through the
 *      ripples and adds moving caustic light and highlights.
 *   3. Normal page elements (title, project labels, stickers) on top.
 *
 * The ripples come from a small wave simulation on a low-resolution grid:
 * moving the cursor or a finger leaves a wake, clicking/tapping splashes,
 * floating stickers bob, and raindrops fall now and then.
 *
 * Visitors who prefer reduced motion get slow cards, no rain and no ambient
 * waves, but ripples still answer their own clicks. Without WebGL the under
 * water layer is shown directly, so the page still works.
 */

const DEFAULTS = {
  cell: 4,             // screen pixels per wave-grid cell (bigger = faster, softer)
  damping: 0.978,      // 0.95 = ripples die fast, 0.99 = ripples travel far
  trailStrength: 60,   // wake behind the cursor
  dropStrength: 360,   // click / tap splash
  rain: true,          // occasional raindrops
  refraction: 0.035,   // how much the waves bend what's underneath
  cardSpeed: 20,       // cruising speed of the cards, px per second
  fleeRadius: 150,     // cards drift away from the cursor inside this distance
                       // (not while the cursor is on a card or its label)
  // What's under the water: a tiling paper texture (falls back to paperColor)
  paperImage: '/images/theme/paper.webp',
  paperColor: '#f5f2ec',
  paperTileSize: 512,          // CSS px, same as the page background
  tint: 'rgba(214, 228, 226, 0.08)', // faint cool wash so the cards read as submerged
  cardShadow: 'rgba(20, 35, 60, 0.26)',
  cardBorder: '#fbf9f5',
  // Surface lighting (tuned for light paper; raise caustics for darker water)
  caustics: 0.025,   // strength of the moving light lines
  highlight: 0.45,  // brightness on ripple slopes facing the light
  shadow: 0.30,     // shade on slopes facing away
  vignette: 0.08,
};

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uHeight;
uniform sampler2D uScene;
uniform vec2 uTexel;
uniform vec2 uResolution;
uniform float uTime;
uniform float uRefraction;
uniform float uAmbient;
uniform float uCaustics;
uniform float uHighlight;
uniform float uShadow;
uniform float uVignette;

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// Animated cell pattern; bright thin lines between cells look like the
// light patterns on the bottom of a pool.
float caustic(vec2 p, float t) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash2(cell + g);
      o = 0.5 + 0.42 * sin(t + 6.2831 * o);
      float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return 1.0 - smoothstep(0.0, 0.14, d2 - d1);
}

float h(vec2 uv) { return texture2D(uHeight, uv).r - 0.5; }

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;

  // ripple slope from the simulation
  float hl = h(uv - vec2(uTexel.x, 0.0));
  float hr = h(uv + vec2(uTexel.x, 0.0));
  float hd = h(uv - vec2(0.0, uTexel.y));
  float hu = h(uv + vec2(0.0, uTexel.y));
  vec2 slope = vec2(hl - hr, hd - hu) * 6.0;

  // plus a gentle, always-moving surface so the water never looks frozen
  vec2 p = uv * vec2(aspect, 1.0);
  slope += uAmbient * 0.035 * vec2(
    sin(p.x * 9.0 + uTime * 0.9) + sin(p.y * 13.0 - uTime * 0.7) * 0.6,
    cos(p.y * 8.0 + uTime * 0.8) + cos(p.x * 11.0 + uTime * 0.6) * 0.6);

  vec3 n = normalize(vec3(slope, 1.0));
  vec2 ruv = clamp(uv + n.xy * uRefraction, 0.001, 0.999);
  vec3 col = texture2D(uScene, vec2(ruv.x, 1.0 - ruv.y)).rgb;

  // caustic light, bent by the same waves
  vec2 cp = (ruv * vec2(aspect, 1.0)) * 5.0;
  float c = caustic(cp, uTime * 0.6) * 0.6 + caustic(cp * 1.9 + 3.7, uTime * 0.8) * 0.4;
  col += (c - 0.12) * uCaustics * vec3(0.95, 1.0, 1.0);

  // sun glints on ripple slopes
  vec3 light = normalize(vec3(-0.45, 0.6, 1.0));
  float lit = dot(n, light) - light.z;
  col += max(lit, 0.0) * uHighlight;
  col -= max(-lit, 0.0) * uShadow * vec3(1.0, 0.97, 0.92); // slightly cool shade

  // soft vignette
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * uVignette;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('Pond shader error:', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function makeTexture(gl) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function setupGL(canvas, opt) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  ['uHeight', 'uScene', 'uTexel', 'uResolution', 'uTime', 'uRefraction', 'uAmbient',
    'uCaustics', 'uHighlight', 'uShadow', 'uVignette'].forEach((k) => {
    u[k] = gl.getUniformLocation(prog, k);
  });
  gl.uniform1f(u.uCaustics, opt.caustics);
  gl.uniform1f(u.uHighlight, opt.highlight);
  gl.uniform1f(u.uShadow, opt.shadow);
  gl.uniform1f(u.uVignette, opt.vignette);
  gl.uniform1i(u.uHeight, 0);
  gl.uniform1i(u.uScene, 1);
  gl.uniform1f(u.uRefraction, opt.refraction);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  gl.activeTexture(gl.TEXTURE1);
  const sceneTex = makeTexture(gl);
  gl.activeTexture(gl.TEXTURE0);
  const heightTex = makeTexture(gl);
  return { gl, u, sceneTex, heightTex };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * @param {object} args
 * @param {HTMLElement} args.container  element the pond fills
 * @param {{src: string, label?: HTMLElement}[]} args.cards  images that swim; label follows its card
 * @param {HTMLElement[]} [args.floaters]  elements floating on the surface (they make small ripples)
 * @returns {() => void} cleanup
 */
export function createPond({ container, cards = [], floaters = [], onSelect, options = {} }) {
  const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const opt = { ...DEFAULTS, ...options };
  if (reduced) { opt.rain = false; opt.cardSpeed *= 0.3; }

  // ---- canvases ----
  const display = document.createElement('canvas');
  display.className = 'pond-canvas';
  display.setAttribute('aria-hidden', 'true');
  const glState = setupGL(display, opt);

  // Without WebGL we show the under-water canvas itself (no ripples).
  const scene = glState ? document.createElement('canvas') : display;
  const ctx = scene.getContext('2d');
  const backdrop = document.createElement('canvas');
  container.prepend(display);
  container.classList.add('pond-ready', glState ? 'pond-gl' : 'pond-2d');

  // ---- size ----
  let W = 0, H = 0, scale = 1, gw = 0, gh = 0;
  let cur, prev, bytes;
  let drawn = false; // true once the first frame is on screen

  const paper = new Image();
  if (opt.paperImage) {
    paper.src = opt.paperImage;
    paper.addEventListener('load', () => { if (W) drawBackdrop(); });
  }

  function drawBackdrop() {
    backdrop.width = scene.width;
    backdrop.height = scene.height;
    const b = backdrop.getContext('2d');
    b.fillStyle = opt.paperColor;
    b.fillRect(0, 0, backdrop.width, backdrop.height);
    if (paper.complete && paper.naturalWidth) {
      // tile the paper at the same size as the page background, so they match
      const tile = opt.paperTileSize * scale;
      for (let y = 0; y < backdrop.height; y += tile) {
        for (let x = 0; x < backdrop.width; x += tile) b.drawImage(paper, x, y, tile, tile);
      }
    }
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = window.devicePixelRatio || 1;
    W = rect.width;
    H = rect.height;
    readSafeArea();
    scale = Math.min(dpr, 1.5);
    scene.width = Math.round(W * scale);
    scene.height = Math.round(H * scale);
    drawBackdrop();
    layoutCards();
    if (!glState) return;

    const { gl, u } = glState;
    display.width = Math.round(W * Math.min(dpr, 2));
    display.height = Math.round(H * Math.min(dpr, 2));
    gl.viewport(0, 0, display.width, display.height);
    gl.uniform2f(u.uResolution, display.width, display.height);
    const nw = Math.max(8, Math.ceil(W / opt.cell));
    const nh = Math.max(8, Math.ceil(H / opt.cell));
    if (nw !== gw || nh !== gh) {
      gw = nw; gh = nh;
      cur = new Float32Array(gw * gh);
      prev = new Float32Array(gw * gh);
      bytes = new Uint8Array(gw * gh);
      gl.uniform2f(u.uTexel, 1 / gw, 1 / gh);
    }
    // resizing clears the canvas; redraw right away so it never flashes black
    if (drawn) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ---- cards (the "koi") ----
  const fish = cards.map((c, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = c.src;
    return {
      img, label: c.label || null,
      x: 0, y: 0, vx: 0, vy: 0, w: 120, h: 150,
      heading: Math.random() * Math.PI * 2,
      phase: i * 1.7 + Math.random(),
      placed: false,
      lift: 0,
    };
  });

  function layoutCards() {
    const base = Math.max(96, Math.min(190, Math.min(W, H) * 0.24));
    fish.forEach((f, i) => {
      const ratio = f.img.naturalWidth ? f.img.naturalHeight / f.img.naturalWidth : 1.2;
      f.w = base * (0.85 + 0.3 * ((i * 0.53) % 1));
      f.h = f.w * Math.min(1.4, Math.max(0.65, ratio));
      if (!f.placed) {
        // start spread around the edges, away from the title in the middle
        const a = (i / fish.length) * Math.PI * 2 + 0.4;
        f.x = W / 2 + Math.cos(a) * W * 0.36;
        f.y = H / 2 + Math.sin(a) * H * 0.34;
        f.heading = a + Math.PI / 2;
        f.placed = true;
      }
      f.x = Math.min(Math.max(f.x, 0), W);
      f.y = Math.min(Math.max(f.y, 0), H);
    });
  }
  fish.forEach((f) => f.img.addEventListener('load', () => { if (W) layoutCards(); }));

  const pointer = { x: -9999, y: -9999, has: false };
  let hover = -1;        // index of the card under the cursor/finger, or -1
  let focusIndex = -1;   // card whose label has keyboard focus
  let safeTop = 0, safeBottom = 0; // space kept clear for a floating navbar/footer

  function readSafeArea() {
    const cs = getComputedStyle(container);
    safeTop = parseFloat(cs.getPropertyValue('--pond-safe-top')) || 0;
    safeBottom = parseFloat(cs.getPropertyValue('--pond-safe-bottom')) || 0;
  }

  // Which card is the pointer on? Checks the label and the card itself,
  // topmost (last drawn) first.
  function findHover() {
    if (!pointer.has) return -1;
    const c = container.getBoundingClientRect();
    for (let i = fish.length - 1; i >= 0; i--) {
      const f = fish[i];
      const pad = 10;
      if (Math.abs(pointer.x - f.x) < f.w / 2 + pad && Math.abs(pointer.y - f.y) < f.h / 2 + pad) return i;
      if (f.label) {
        const r = f.label.getBoundingClientRect();
        const x = pointer.x + c.left, y = pointer.y + c.top;
        if (x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad) return i;
      }
    }
    return -1;
  }

  function setHover(i) {
    if (i === hover) return;
    if (hover >= 0) fish[hover].label?.classList.remove('is-active');
    hover = i;
    if (hover >= 0) fish[hover].label?.classList.add('is-active');
    container.style.cursor = hover >= 0 && onSelect ? 'pointer' : '';
  }

  function moveCards(dt, t) {
    const cruise = opt.cardSpeed;
    const aiming = hover >= 0 || focusIndex >= 0;
    fish.forEach((f, idx) => {
      // ease the "lift" of the card you're pointing at
      const held = idx === hover || idx === focusIndex;
      f.lift += ((held ? 1 : 0) - f.lift) * Math.min(1, dt * 8);
      if (held) {
        // stop so it's easy to click
        f.vx -= f.vx * Math.min(1, dt * 6);
        f.vy -= f.vy * Math.min(1, dt * 6);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        return;
      }
      // wander: slowly turn left and right
      f.heading += Math.sin(t * 0.25 + f.phase) * 0.6 * dt;
      let ax = (Math.cos(f.heading) * cruise - f.vx) * 0.8;
      let ay = (Math.sin(f.heading) * cruise - f.vy) * 0.8;

      // keep inside the pond, clear of the floating navbar and footer
      const mx = f.w * 0.45, top = safeTop + f.h * 0.5 + 34, bottom = H - safeBottom - f.h * 0.5;
      if (f.x < mx) ax += (mx - f.x) * 2;
      if (f.x > W - mx) ax -= (f.x - (W - mx)) * 2;
      if (f.y < top) ay += (top - f.y) * 2;
      if (f.y > bottom) ay -= (f.y - bottom) * 2;

      // drift away from the cursor, unless the visitor is aiming at a card
      if (pointer.has && !aiming) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < opt.fleeRadius) {
          const k = (opt.fleeRadius - d) * 5 / d;
          ax += dx * k; ay += dy * k;
        }
      }
      // don't pile on top of each other
      for (const o of fish) {
        if (o === f) continue;
        const dx = f.x - o.x, dy = f.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        const min = (f.w + o.w) * 0.55;
        if (d < min) { ax += dx / d * (min - d) * 3; ay += dy / d * (min - d) * 3; }
      }

      f.vx += ax * dt;
      f.vy += ay * dt;
      const sp = Math.hypot(f.vx, f.vy), max = cruise * 7;
      if (sp > max) { f.vx *= max / sp; f.vy *= max / sp; }
      // turn the wander direction toward where the card is actually going
      if (sp > 1) {
        const target = Math.atan2(f.vy, f.vx);
        let diff = target - f.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        f.heading += diff * Math.min(1, dt * 1.5);
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    });
  }

  function drawScene(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(backdrop, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    for (const f of fish) {
      if (!f.img.complete || !f.img.naturalWidth) continue;
      const tilt = Math.sin(t * 0.5 + f.phase) * 0.08 + Math.max(-0.25, Math.min(0.25, f.vx * 0.004));
      const bob = (1 + Math.sin(t * 0.7 + f.phase) * 0.02) * (1 + f.lift * 0.07);
      const w = f.w * bob, h = f.h * bob, pad = Math.max(5, w * 0.05);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(tilt);
      // shadow on the pond floor
      ctx.shadowColor = opt.cardShadow;
      ctx.shadowBlur = 24 + f.lift * 14;
      ctx.shadowOffsetX = 10 + f.lift * 6;
      ctx.shadowOffsetY = 16 + f.lift * 10;
      ctx.fillStyle = opt.cardBorder;
      roundRect(ctx, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, pad * 1.4);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.save();
      roundRect(ctx, -w / 2, -h / 2, w, h, pad * 0.8);
      ctx.clip();
      // cover-fit the image into the card
      const ir = f.img.naturalWidth / f.img.naturalHeight, cr = w / h;
      const dw = ir > cr ? h * ir : w, dh = ir > cr ? h : w / ir;
      ctx.drawImage(f.img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      ctx.restore();
    }
    // tint so the cards read as under water
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = opt.tint;
    ctx.fillRect(0, 0, scene.width, scene.height);
  }

  function placeLabels() {
    for (const f of fish) {
      if (!f.label) continue;
      // keep the label fully inside the pond so it can always be clicked
      const half = (f.label.offsetWidth || 120) / 2 + 8;
      const lx = Math.min(Math.max(f.x + f.w * 0.15, half), W - half);
      const ly = Math.min(Math.max(f.y - f.h * 0.5 - 22, safeTop + 24), H - safeBottom - 24);
      f.label.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  // ---- waves ----
  function disturb(x, y, radius, strength) {
    if (!glState || !gw) return;
    const cx = x / opt.cell, cy = (H - y) / opt.cell; // texture row 0 is the bottom
    const r = Math.ceil(radius);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const px = Math.round(cx + i), py = Math.round(cy + j);
        if (px < 1 || py < 1 || px >= gw - 1 || py >= gh - 1) continue;
        const dist = Math.hypot(i, j);
        if (dist > radius) continue;
        cur[py * gw + px] -= strength * (0.5 + 0.5 * Math.cos(Math.PI * dist / radius));
      }
    }
  }

  function step() {
    const w = gw, last = gw * (gh - 1), damping = opt.damping;
    for (let y = w; y < last; y += w) {
      for (let i = y + 1, end = y + w - 1; i < end; i++) {
        prev[i] = ((cur[i - 1] + cur[i + 1] + cur[i - w] + cur[i + w]) * 0.5 - prev[i]) * damping;
      }
    }
    const tmp = cur; cur = prev; prev = tmp;
  }

  // ---- input ----
  let lastInput = 0;
  function local(e) {
    const r = container.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function onMove(e) {
    const [x, y] = local(e);
    if (pointer.has) {
      const dx = x - pointer.x, dy = y - pointer.y;
      const steps = Math.min(20, Math.ceil(Math.hypot(dx, dy) / (opt.cell * 2)));
      for (let s = 1; s <= steps; s++) {
        disturb(pointer.x + dx * s / steps, pointer.y + dy * s / steps, 3, opt.trailStrength / steps + 8);
      }
    }
    pointer.x = x; pointer.y = y; pointer.has = true;
    lastInput = performance.now();
  }
  let down = null;
  function onDown(e) {
    const [x, y] = local(e);
    disturb(x, y, 6, opt.dropStrength);
    pointer.x = x; pointer.y = y; pointer.has = true;
    lastInput = performance.now();
    container.classList.add('pond-touched');
    setHover(findHover());
    down = { x, y, card: hover, time: performance.now() };
  }
  // A tap or click on a card (not a drag) opens its project. Clicks on the
  // label itself are handled by the link.
  function onUp(e) {
    if (!down || !onSelect) return;
    const [x, y] = local(e);
    const isTap = Math.hypot(x - down.x, y - down.y) < 12 && performance.now() - down.time < 600;
    const onLink = e.target.closest?.('a, button');
    if (isTap && !onLink && down.card >= 0 && findHover() === down.card) onSelect(down.card);
    down = null;
  }
  function onLeave(e) {
    // touch: the finger lifting also "leaves"; keep the hover for the tap check first
    if (e.pointerType === 'touch') { setTimeout(() => { pointer.has = false; setHover(-1); }, 0); return; }
    pointer.has = false;
    setHover(-1);
  }
  function onFocus(e) {
    const i = fish.findIndex((f) => f.label === e.target);
    focusIndex = i;
  }
  function onBlur() { focusIndex = -1; }
  container.addEventListener('pointerup', onUp);
  container.addEventListener('focusin', onFocus);
  container.addEventListener('focusout', onBlur);
  container.addEventListener('pointermove', onMove, { passive: true });
  container.addEventListener('pointerdown', onDown, { passive: true });
  container.addEventListener('pointerleave', onLeave);
  container.addEventListener('pointercancel', onLeave);

  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ---- loop ----
  const SIM_DT = 1000 / 60;
  let raf = 0, running = false, acc = 0, lastFrame = 0, nextRain = 0, nextBob = 0;
  const start = performance.now();

  function frame(now) {
    if (!running) return;
    const elapsed = Math.min(now - (lastFrame || now), 100);
    lastFrame = now;
    const t = (now - start) / 1000;

    if (W) {
      setHover(findHover());
      moveCards(elapsed / 1000, t);
      placeLabels();
      drawScene(t);
    }

    if (glState && gw) {
      if (opt.rain && now > nextRain && now - lastInput > 1500) {
        disturb(Math.random() * W, Math.random() * H, 3, 90 + Math.random() * 110);
        nextRain = now + 500 + Math.random() * 1400;
      }
      if (!reduced && floaters.length && now > nextBob) {
        const el = floaters[Math.floor(Math.random() * floaters.length)];
        const r = el.getBoundingClientRect(), c = container.getBoundingClientRect();
        if (r.width) disturb(r.left - c.left + r.width / 2, r.top - c.top + r.height / 2, 5, 60);
        nextBob = now + 1800 + Math.random() * 1800;
      }
      acc += elapsed;
      while (acc >= SIM_DT) { step(); acc -= SIM_DT; }

      for (let i = 0, n = cur.length; i < n; i++) {
        const v = cur[i] * 0.5 + 128;
        bytes[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      const { gl, u, sceneTex, heightTex } = glState;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, heightTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gw, gh, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uAmbient, reduced ? 0 : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!drawn) { drawn = true; container.classList.add('pond-drawn'); }
    } else if (W && !drawn) {
      drawn = true; // 2D fallback draws straight into the visible canvas
      container.classList.add('pond-drawn');
    }
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (running) return;
    running = true; lastFrame = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }
  function onVisibility() { if (document.hidden) pause(); else play(); }
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  play();

  return function destroy() {
    pause();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    container.removeEventListener('pointermove', onMove);
    container.removeEventListener('pointerdown', onDown);
    container.removeEventListener('pointerleave', onLeave);
    container.removeEventListener('pointercancel', onLeave);
    container.removeEventListener('pointerup', onUp);
    container.removeEventListener('focusin', onFocus);
    container.removeEventListener('focusout', onBlur);
    container.style.cursor = '';
    container.classList.remove('pond-ready', 'pond-gl', 'pond-2d', 'pond-touched', 'pond-drawn');
    glState?.gl.getExtension('WEBGL_lose_context')?.loseContext();
    display.remove();
  };
}
