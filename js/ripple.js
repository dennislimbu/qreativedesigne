/*
 * Water ripple background for the home page.
 *
 * A small wave simulation runs on a low-resolution grid in JavaScript and is
 * drawn full screen with a WebGL shader that refracts and lights the page's
 * brand colours. No libraries needed.
 *
 * - Moving the mouse / finger leaves a wake; clicking or tapping drops a stone.
 * - Gentle random drops keep the surface alive when nobody is interacting.
 * - Pauses when the tab is hidden, and does nothing for visitors who prefer
 *   reduced motion or whose browser has no WebGL (the plain CSS background
 *   and cursor blob stay in place for them).
 */
(function () {
  'use strict';

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---- Settings you can tweak ----------------------------------------------
  var CELL = 4;            // screen pixels per simulation cell (bigger = faster, softer waves)
  var DAMPING = 0.975;     // 0.95 = waves die quickly, 0.99 = waves travel far
  var TRAIL_STRENGTH = 70; // wake left behind the cursor
  var DROP_STRENGTH = 420; // click / tap splash
  var IDLE_DROPS = true;   // random raindrops while idle
  var COLORS = {
    water: [0x54 / 255, 0xC7 / 255, 0xE0 / 255],  // #54C7E0 brand blue
    deep: [0x2F / 255, 0xA4 / 255, 0xC4 / 255],   // slightly deeper blue for the gradient
    glow: [0xFE / 255, 0xFD / 255, 0xBF / 255]    // #FEFDBF brand yellow (the old cursor blob)
  };
  // ---------------------------------------------------------------------------

  var canvas = document.createElement('canvas');
  canvas.className = 'ripple-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  var gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false }) ||
           canvas.getContext('experimental-webgl');
  if (!gl) return;

  var VERT = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + 0.5;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAG = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'uniform sampler2D uHeight;',
    'uniform vec2 uTexel;',      // 1 / grid size
    'uniform vec2 uResolution;', // canvas size in pixels
    'uniform vec2 uGlowPos;',    // 0..1, origin bottom-left
    'uniform float uTime;',
    'uniform vec3 uWater;',
    'uniform vec3 uDeep;',
    'uniform vec3 uGlow;',
    'float h(vec2 uv) { return texture2D(uHeight, uv).r - 0.5; }',
    'void main() {',
    '  vec2 uv = vUv;',
    '  float hl = h(uv - vec2(uTexel.x, 0.0));',
    '  float hr = h(uv + vec2(uTexel.x, 0.0));',
    '  float hd = h(uv - vec2(0.0, uTexel.y));',
    '  float hu = h(uv + vec2(0.0, uTexel.y));',
    '  vec3 n = normalize(vec3((hl - hr) * 6.0, (hd - hu) * 6.0, 1.0));',
    // refract: look up the "floor" slightly displaced by the surface slope
    '  vec2 ruv = uv + n.xy * 0.035;',
    '  float aspect = uResolution.x / uResolution.y;',
    // base gradient + a slow, soft shimmer so the water never looks flat
    '  float g = clamp(ruv.y * 0.7 + ruv.x * 0.3, 0.0, 1.0);',
    '  vec3 col = mix(uDeep, uWater, g);',
    '  float shimmer = sin(ruv.x * 9.0 + uTime * 0.6) * sin(ruv.y * 7.0 - uTime * 0.45);',
    '  col += shimmer * 0.018;',
    // warm yellow glow that follows the cursor (replaces the CSS blob)
    '  vec2 d = (ruv - uGlowPos) * vec2(aspect, 1.0);',
    '  float glow = exp(-dot(d, d) * 7.0);',
    '  col = mix(col, uGlow, glow * 0.55);',
    // lighting: highlights on wave crests, slight shade in troughs
    '  vec3 light = normalize(vec3(-0.4, 0.6, 1.0));',
    '  float spec = pow(max(dot(n, light), 0.0), 60.0);',
    '  float flatSpec = pow(dot(vec3(0.0, 0.0, 1.0), light), 60.0);',
    '  col += max(spec - flatSpec, 0.0) * 0.9;',
    '  col -= (1.0 - n.z) * 0.6;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('Ripple shader error:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var u = {};
  ['uHeight', 'uTexel', 'uResolution', 'uGlowPos', 'uTime', 'uWater', 'uDeep', 'uGlow'].forEach(function (name) {
    u[name] = gl.getUniformLocation(prog, name);
  });
  gl.uniform1i(u.uHeight, 0);
  gl.uniform3fv(u.uWater, COLORS.water);
  gl.uniform3fv(u.uDeep, COLORS.deep);
  gl.uniform3fv(u.uGlow, COLORS.glow);

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  // ---- Simulation -----------------------------------------------------------
  var gw, gh, cur, prev, bytes;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uResolution, canvas.width, canvas.height);

    gw = Math.max(8, Math.ceil(w / CELL));
    gh = Math.max(8, Math.ceil(h / CELL));
    cur = new Float32Array(gw * gh);
    prev = new Float32Array(gw * gh);
    bytes = new Uint8Array(gw * gh);
    gl.uniform2f(u.uTexel, 1 / gw, 1 / gh);
  }

  // Push the water down in a soft circle around (x, y) in CSS pixels.
  function disturb(x, y, radius, strength) {
    var cx = x / CELL, cy = (window.innerHeight - y) / CELL; // flip: texture row 0 is the bottom
    var r = Math.ceil(radius);
    for (var j = -r; j <= r; j++) {
      for (var i = -r; i <= r; i++) {
        var px = Math.round(cx + i), py = Math.round(cy + j);
        if (px < 1 || py < 1 || px >= gw - 1 || py >= gh - 1) continue;
        var dist = Math.sqrt(i * i + j * j);
        if (dist > radius) continue;
        var falloff = 0.5 + 0.5 * Math.cos(Math.PI * dist / radius);
        cur[py * gw + px] -= strength * falloff;
      }
    }
  }

  function step() {
    var w = gw, last = gw * (gh - 1);
    for (var y = w; y < last; y += w) {
      for (var i = y + 1, end = y + w - 1; i < end; i++) {
        var v = (cur[i - 1] + cur[i + 1] + cur[i - w] + cur[i + w]) * 0.5 - prev[i];
        prev[i] = v * DAMPING;
      }
    }
    var t = cur; cur = prev; prev = t;
  }

  function upload() {
    for (var i = 0, n = cur.length; i < n; i++) {
      var v = cur[i] * 0.5 + 128;
      bytes[i] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gw, gh, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
  }

  // ---- Input ----------------------------------------------------------------
  var pointer = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5, has: false };
  var glow = { x: pointer.x, y: pointer.y };
  var lastInput = 0;

  function onMove(e) {
    var x = e.clientX, y = e.clientY;
    if (pointer.has) {
      // fill in the gap between events so fast moves leave a smooth wake
      var dx = x - pointer.x, dy = y - pointer.y;
      var steps = Math.min(20, Math.ceil(Math.sqrt(dx * dx + dy * dy) / (CELL * 2)));
      for (var s = 1; s <= steps; s++) {
        disturb(pointer.x + dx * s / steps, pointer.y + dy * s / steps, 3, TRAIL_STRENGTH / steps + 8);
      }
    }
    pointer.x = x; pointer.y = y; pointer.has = true;
    lastInput = performance.now();
  }

  function onDown(e) {
    disturb(e.clientX, e.clientY, 6, DROP_STRENGTH);
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.has = true;
    lastInput = performance.now();
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerleave', function () { pointer.has = false; });
  window.addEventListener('resize', resize);

  // ---- Loop -----------------------------------------------------------------
  var running = false, start = performance.now(), nextDrop = 0, acc = 0, lastFrame = 0;
  var SIM_DT = 1000 / 60; // simulate at a fixed 60 steps/s so speed is the same on 120 Hz screens

  function frame(now) {
    if (!running) return;
    acc += Math.min(now - (lastFrame || now), 100);
    lastFrame = now;

    if (IDLE_DROPS && now > nextDrop && now - lastInput > 2500) {
      disturb(Math.random() * window.innerWidth, Math.random() * window.innerHeight, 4, 120 + Math.random() * 120);
      nextDrop = now + 900 + Math.random() * 1600;
    }

    while (acc >= SIM_DT) { step(); acc -= SIM_DT; }
    upload();

    glow.x += (pointer.x - glow.x) * 0.08;
    glow.y += (pointer.y - glow.y) * 0.08;
    gl.uniform2f(u.uGlowPos, glow.x / window.innerWidth, 1 - glow.y / window.innerHeight);
    gl.uniform1f(u.uTime, (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    requestAnimationFrame(frame);
  }

  function play() {
    if (running) return;
    running = true; lastFrame = 0;
    requestAnimationFrame(frame);
  }
  function pause() { running = false; }

  document.addEventListener('visibilitychange', function () {
    document.hidden ? pause() : play();
  });

  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    pause();
    document.documentElement.classList.remove('has-ripple');
    canvas.remove();
  });

  function init() {
    document.body.insertBefore(canvas, document.body.firstChild);
    document.documentElement.classList.add('has-ripple');
    resize();
    play();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
