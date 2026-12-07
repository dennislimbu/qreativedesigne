/*
 * Water ripple effect (no libraries).
 *
 * A small wave simulation runs on a low-resolution grid in JavaScript. Each
 * frame, a WebGL shader draws a "scene" (the section's paper background and
 * its text, copied from the page) bent by the waves and lit like a water
 * surface, so the real title looks like it sits under water.
 *
 * createWaterRipple() returns a cleanup function, or null when the effect
 * can't or shouldn't run (no WebGL, or the visitor prefers reduced motion).
 * In that case nothing is changed and the normal page shows.
 */

const DEFAULTS = {
  cell: 4,              // screen pixels per simulation cell (bigger = faster, softer waves)
  damping: 0.975,       // 0.95 = waves die quickly, 0.99 = waves travel far
  trailStrength: 70,    // wake left behind the cursor
  dropStrength: 320,    // click / tap splash
  idleDrops: true,      // gentle random drops while nobody is interacting
  refraction: 0.03,     // how much the waves bend what is underneath
  background: '#f7f5ef',
  dotColor: 'rgba(0, 0, 0, 0.018)', // the subtle paper dots
  dotSpacing: 5,
};

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uHeight;
uniform sampler2D uScene;
uniform vec2 uTexel;
uniform float uRefraction;
float h(vec2 uv) { return texture2D(uHeight, uv).r - 0.5; }
void main() {
  vec2 uv = vUv;
  float hl = h(uv - vec2(uTexel.x, 0.0));
  float hr = h(uv + vec2(uTexel.x, 0.0));
  float hd = h(uv - vec2(0.0, uTexel.y));
  float hu = h(uv + vec2(0.0, uTexel.y));
  vec3 n = normalize(vec3((hl - hr) * 6.0, (hd - hu) * 6.0, 1.0));

  vec2 ruv = clamp(uv + n.xy * uRefraction, 0.0, 1.0);
  vec3 col = texture2D(uScene, vec2(ruv.x, 1.0 - ruv.y)).rgb;

  // light from the top left: bright on slopes facing it, shaded on the others
  vec3 light = normalize(vec3(-0.5, 0.7, 1.0));
  float lit = dot(n, light) - light.z;
  col += max(lit, 0.0) * 0.6;
  col -= max(-lit, 0.0) * 0.35;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('Water ripple shader error:', gl.getShaderInfoLog(s));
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

/**
 * Copy every visible character inside `textRoot` onto a 2D canvas at exactly
 * the place the browser drew it (one character at a time, so letter-spacing
 * and line wrapping match).
 */
function drawText(ctx, textRoot, originRect, scale) {
  const walker = document.createTreeWalker(textRoot, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    const el = node.parentElement;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    // the page hides the real text with -webkit-text-fill-color, so `color` still holds its colour
    ctx.fillStyle = style.color;
    ctx.textBaseline = 'alphabetic';
    const text = node.textContent;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!ch.trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      const m = ctx.measureText(ch);
      const ascent = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
      ctx.fillText(ch, (r.left - originRect.left) * scale, (r.top - originRect.top) * scale + ascent);
    }
  }
}

export function createWaterRipple({ canvas, container, textRoot, options = {} }) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;

  const opt = { ...DEFAULTS, ...options };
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

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uTexel = gl.getUniformLocation(prog, 'uTexel');
  gl.uniform1i(gl.getUniformLocation(prog, 'uHeight'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uScene'), 1);
  gl.uniform1f(gl.getUniformLocation(prog, 'uRefraction'), opt.refraction);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  gl.activeTexture(gl.TEXTURE1);
  const sceneTex = makeTexture(gl);
  gl.activeTexture(gl.TEXTURE0);
  const heightTex = makeTexture(gl);

  const scene = document.createElement('canvas');
  const sceneCtx = scene.getContext('2d');

  // ---- simulation state ----
  let width = 0, height = 0, gw = 0, gh = 0;
  let cur, prev, bytes;

  function drawScene() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scene.width = canvas.width;
    scene.height = canvas.height;
    const ctx = sceneCtx;
    ctx.fillStyle = opt.background;
    ctx.fillRect(0, 0, scene.width, scene.height);

    // paper dots
    const dot = document.createElement('canvas');
    dot.width = dot.height = Math.max(1, Math.round(opt.dotSpacing * dpr));
    const dctx = dot.getContext('2d');
    dctx.fillStyle = opt.dotColor;
    dctx.beginPath();
    dctx.arc(dpr * 0.5, dpr * 0.5, dpr * 0.5, 0, Math.PI * 2);
    dctx.fill();
    ctx.fillStyle = ctx.createPattern(dot, 'repeat');
    ctx.fillRect(0, 0, scene.width, scene.height);

    if (textRoot) drawText(ctx, textRoot, container.getBoundingClientRect(), dpr);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
    gl.activeTexture(gl.TEXTURE0);
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const nw = Math.max(8, Math.ceil(width / opt.cell));
    const nh = Math.max(8, Math.ceil(height / opt.cell));
    if (nw !== gw || nh !== gh) {
      gw = nw; gh = nh;
      cur = new Float32Array(gw * gh);
      prev = new Float32Array(gw * gh);
      bytes = new Uint8Array(gw * gh);
      gl.uniform2f(uTexel, 1 / gw, 1 / gh);
    }
    drawScene();
  }

  // Push the water down in a soft circle around (x, y), in px from the container's top left.
  function disturb(x, y, radius, strength) {
    const cx = x / opt.cell, cy = (height - y) / opt.cell; // texture row 0 is the bottom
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
    const t = cur; cur = prev; prev = t;
  }

  function upload() {
    for (let i = 0, n = cur.length; i < n; i++) {
      const v = cur[i] * 0.5 + 128;
      bytes[i] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    gl.bindTexture(gl.TEXTURE_2D, heightTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gw, gh, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
  }

  // ---- input ----
  const pointer = { x: 0, y: 0, has: false };
  let lastInput = 0;

  function local(e) {
    const r = container.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  function onMove(e) {
    const [x, y] = local(e);
    if (pointer.has) {
      // fill the gap between events so fast moves leave a smooth wake
      const dx = x - pointer.x, dy = y - pointer.y;
      const steps = Math.min(20, Math.ceil(Math.hypot(dx, dy) / (opt.cell * 2)));
      for (let s = 1; s <= steps; s++) {
        disturb(pointer.x + dx * s / steps, pointer.y + dy * s / steps, 3, opt.trailStrength / steps + 8);
      }
    }
    pointer.x = x; pointer.y = y; pointer.has = true;
    lastInput = performance.now();
  }

  function onDown(e) {
    const [x, y] = local(e);
    disturb(x, y, 6, opt.dropStrength);
    pointer.x = x; pointer.y = y; pointer.has = true;
    lastInput = performance.now();
  }

  function onLeave() { pointer.has = false; }

  container.addEventListener('pointermove', onMove, { passive: true });
  container.addEventListener('pointerdown', onDown, { passive: true });
  container.addEventListener('pointerleave', onLeave);

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  if (textRoot) ro.observe(textRoot);

  // ---- loop ----
  const SIM_DT = 1000 / 60; // fixed 60 steps per second, so 120 Hz screens look the same
  let raf = 0, running = false, acc = 0, lastFrame = 0, nextDrop = 0;

  function frame(now) {
    if (!running) return;
    acc += Math.min(now - (lastFrame || now), 100);
    lastFrame = now;

    if (opt.idleDrops && now > nextDrop && now - lastInput > 2500) {
      disturb(Math.random() * width, Math.random() * height, 4, 120 + Math.random() * 120);
      nextDrop = now + 900 + Math.random() * 1600;
    }
    while (acc >= SIM_DT) { step(); acc -= SIM_DT; }
    upload();
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (running || !gw) return;
    running = true; lastFrame = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }
  function onVisibility() { if (document.hidden) pause(); else play(); }
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  // redraw the text once web fonts have loaded, so the copy matches the page
  document.fonts?.ready.then(() => { if (gw) drawScene(); });
  play();

  return function destroy() {
    pause();
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    container.removeEventListener('pointermove', onMove);
    container.removeEventListener('pointerdown', onDown);
    container.removeEventListener('pointerleave', onLeave);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
