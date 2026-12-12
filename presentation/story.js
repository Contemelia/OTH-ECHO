'use strict';
// The logo story: OTH-ECHO -> small timeline -> START points at 2026 -> 2036 without Guardian -> back, into the past with three news reports -> second 2036 with Guardian -> both triangles merge -> World Direct logo -> the agent.
// Every picture is calculated from the story time t, so the live page and the film show exactly the same thing.

// ---------- what happens when (seconds; a name in third place = the story waits here for the next key press) ----------
const PICK_UP = 0.45, JUMP = 1.15;                                        // she needs 0.45 s to lift the phone to her ear; Guardian lands 1.15 s after he starts to jump
const FIRST = typeof VOICES === 'undefined' ? 5 : 5.0 + VOICES.first.lines[VOICES.first.lines.length - 1].end;
const SCAMMER = typeof VOICES === 'undefined' ? 5 : Math.round((PICK_UP + VOICES.step.lines.find(l => l.who === 'guardian').begin - JUMP) * 100) / 100, CHART = typeof VOICES === 'undefined' ? 9 : 1.75 + VOICES.chart.lines[VOICES.chart.lines.length - 1].end;      // so he lands on his first words
const BEATS = [
  ['build', 0.8, 'OTH-ECHO'],
  ['fall', 1.2, 'Small timeline'],
  ['turn', 0.6], ['disc', 0.35], ['words', 0.45, 'START points at today'],
  ['run', 1.6], ['tri1', 0.7, '2036, first triangle'],
  ['in1', 1.1], ['scene1', FIRST, 'Inside: without our solution'],
  ['out1', 0.95], ['back', 1.25, 'Back at START'],
  ['past1', 2.4, 'Past: October 2026'], ['past2', 1.9, 'Past: November 2025'], ['past3', 1.9, 'Past: 2025 in numbers'], ['home', 2.4, 'Today again'],
  ['fork', 1.5], ['tri2', 0.7, '2036, second triangle'],
  ['in2', 1.1], ['scene2', 2.8], ['freeze', 0.3, 'Inside: paused before the pick-up'], ['pickup', SCAMMER], ['guard', 2.9, 'Inside: Guardian steps in'],
  ['leave', 3.4, 'The house from outside'], ['chart', CHART, 'How Guardian works'],
  ['out2', 1.05, 'Both triangles, the first one grey'],
  ['reel', 0.55], ['land', 1.0], ['dee', 0.65], ['name', 0.9, 'World Direct logo'],
  ['agent', 1.5, 'The agent'], ['open', 3.45], ['glide', 1.5], ['mind', 1.75, 'Guardian protects the valley'], ['thanks', 2.7, 'Thank you'],
];
const START_OF = {}, END_OF = {}, STOPS = [], moment = (name, k) => lerp(START_OF[name], END_OF[name], k);      // moment: story time at a share k of a beat
let total = 0;
BEATS.forEach(([name, seconds, stop]) => { START_OF[name] = total; total += seconds; END_OF[name] = total; if (stop) STOPS.push({ t: total, name: stop }); });

// next to the flowchart the same call stops after every step of the detection, so each step can be explained
const STEPS = typeof VOICES === 'undefined' ? [] : ['Step 1: who is calling', 'Step 2: what he says', 'Step 3: sure enough, Guardian takes over'].map((name, n) => ({ name, t: START_OF.chart + 0.25 + VOICES.chart.lines[n].end + 0.55 }));
STOPS.push(...STEPS); STOPS.sort((a, b) => a.t - b.t);

// ---------- small maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const part = (k, a, b) => clamp((k - a) / (b - a)), bump = k => Math.sin(Math.PI * clamp(k));
const ease = k => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); };
const slow = k => 1 - Math.pow(1 - clamp(k), 3), fast = k => Math.pow(clamp(k), 2);
const pop = k => { k = clamp(k) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };
const rad = d => d * Math.PI / 180;
function random(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- sizes: one world unit = one square of the InnValley logo, y = 0 is the timeline, x = 0 is today ----------
const R = 9, CY = -16, S = R / 30.275, K = R / 33.65;                     // START disc, its centre, START and World Direct scale
const sx = x => (x - 30.275) * S, sy = y => CY + (45.013 - y) * S;           // START logo -> world
const FX = 85 * Math.cos(rad(15)), FY = 2;                                 // the World Direct logo forms between the two triangles
const wx = x => FX + (x - 53.3) * K, wy = y => FY + (33.65 - y) * K;             // World Direct logo -> world
const YEAR = 8.5, FUTURE = 10 * YEAR, TIP = FUTURE + 7, HALF = 28.755, ANGLE = rad(15), THICK = 1.15;
const COLOR = { white: '#ffffff', light: '#6EA1CF', blue: '#006EAD', dark: '#003A5D', lime: '#AFCA0B', grey: '#8794a0', greyFill: '#46555f', greyEdge: '#6f7f8b', greyLine: '#5d6f7d', hole: '#062a42', black: '#000000' };
const PAST = [-62, -118, -174], MINOR = YEAR / 4;                            // the three news reports on the way into the past; small marks
const CURVED = true, SPLIT = 0;                                            // the line to 2036 divides at START: true = two soft curves, false = two straight lines; SPLIT = how far they run together first
const BRACKET = { H: 4, W: 3.5, f: 0.7, px: 1 }, HEAD = { H: 4.6, W: 2.9, f: 0.72, px: 0 }, LINE = 0.5, ARROW = { H: 36.126 * S, W: 16.79 * S, f: 0.697, px: 0 }, TRIANGLE = { H: 67.3 * K, W: 38.5 * K, f: 0, px: 0 };

// ---------- look of solid things: the front keeps its exact colour, the sides are darker ----------
const NONE = 1e6;
const PULSE = { speed: 20, gap: 46 };                                       // pulses of light in the timeline: units per second, distance between two of them
const voice = (d, time, i) => { const f = (d - time * PULSE.speed) / PULSE.gap, g = f - Math.floor(f); return 1 + (0.3 + 0.85 * Math.abs(Math.sin(i * 2.39))) * Math.exp(-(((g - 0.9) / 0.085) ** 2)) + 0.1 * Math.sin(time * 3.1 + i * 1.7); };      // the small marks move like a voice when a pulse comes by
function solid(color, side) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uSide: { value: new THREE.Color(side || color) }, uAlpha: { value: 1 }, uCut: { value: new THREE.Vector4(NONE, -NONE, -NONE, NONE) }, uSlant: { value: new THREE.Vector2(0, 0) } },
    vertexShader: `varying vec3 vN, vW; varying float vFront;
      void main() { vec4 p = vec4(position, 1.0); vec3 n = normal; vFront = normal.z;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = normalize(mat3(instanceMatrix) * n); vFront = n.z;
        #endif
        vec4 w = modelMatrix * p; vW = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor, uSide; uniform float uAlpha; uniform vec4 uCut; uniform vec2 uSlant; varying vec3 vN, vW; varying float vFront;
      void main() { if (vW.x - uSlant.x * (vW.y - uSlant.y) > uCut.x || vW.x < uCut.y || vW.y < uCut.z || vW.y > uCut.w) discard;
        float l = dot(normalize(vN), normalize(vec3(-0.45, 0.8, 0.4)));
        vec3 side = uSide * (0.62 + 0.42 * l);
        gl_FragColor = vec4(mix(side, uColor, smoothstep(0.86, 0.97, vFront)), uAlpha); }`,
  });
}
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
const mix = (a, b, k) => tmp.set(a).lerp(tmp2.set(b), clamp(k));
function paint(mesh, color, alpha = 1, side) {
  const m = mesh.material, u = m.uniforms;
  u.uColor.value.copy(color.isColor ? color : tmp.set(color));
  if (side) u.uSide.value.set(side); else { const c = u.uColor.value, white = Math.min(c.r, c.g, c.b); u.uSide.value.setRGB(c.r * (1 - 0.46 * white) * 0.8, c.g * (1 - 0.24 * white) * 0.84, c.b * 0.92); }
  u.uAlpha.value = alpha; m.transparent = alpha < 0.999; mesh.visible = alpha > 0.002;
}

// ---------- the one shape behind all three logos: a bracket made of 7 slices ----------
// Tip at 0,0 and opening to the right, like <. H = length, W = half height, f = how open it is (0 = filled triangle), px = 1 pixel steps, 0 smooth.
class Chevron {
  constructor(name) {
    this.p = new Float32Array(7 * 8 * 18); this.n = new Float32Array(7 * 8 * 18);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
    this.mesh = new THREE.Mesh(g, solid('#fff')); this.mesh.frustumCulled = false; this.mesh.name = name; this.key = '';
  }
  set({ x = 0, y = 0, z = 0.5, turn = 0, tilt = 0, H, W, f, px, d = 1, color = COLOR.white, alpha = 1, side }) {
    const key = [H, W, f, px, d].map(v => v.toFixed(5)).join();
    if (key !== this.key) { this.key = key; this.shape(H, W, f, px, d); }
    this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, tilt, turn); paint(this.mesh, color, alpha, side);
  }
  shape(H, W, f, px, d) {
    let o = 0; const { p, n } = this, cell = 2 * W / 7;
    const quad = (a, b, c, e, nx, ny, nz) => { for (const q of [a, b, c, a, c, e]) { p[o] = q[0]; p[o + 1] = q[1]; p[o + 2] = q[2]; n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; o += 3; } };
    for (let k = -3; k <= 3; k++) {
      const y0 = (k - 0.5) * cell, y1 = (k + 0.5) * cell, ym = k === 0 ? 0 : clamp(Math.sign(k) * f * W, y0, y1), step = Math.abs(k) * cell;
      const rows = [y0, ym, y1].map(y => { const a = Math.abs(y) / W * H; return [lerp(a, step, px), lerp(Math.min(H, a + H * (1 - f)), step + cell, px), y]; });
      for (let j = 0; j < 2; j++) {
        const [l0, r0, a] = rows[j], [l1, r1, b] = rows[j + 1];
        quad([l0, a, 0], [r0, a, 0], [r1, b, 0], [l1, b, 0], 0, 0, 1);
        let s = Math.hypot(l1 - l0, b - a) || 1; quad([l0, a, 0], [l1, b, 0], [l1, b, -d], [l0, a, -d], -(b - a) / s, (l1 - l0) / s, 0);
        s = Math.hypot(r1 - r0, b - a) || 1; quad([r0, a, 0], [r1, b, 0], [r1, b, -d], [r0, a, -d], (b - a) / s, -(r1 - r0) / s, 0);
      }
      quad([rows[2][0], y1, 0], [rows[2][1], y1, 0], [rows[2][1], y1, -d], [rows[2][0], y1, -d], 0, 1, 0);
      quad([rows[0][0], y0, 0], [rows[0][1], y0, 0], [rows[0][1], y0, -d], [rows[0][0], y0, -d], 0, -1, 0);
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}

// ---------- one of the two futures: a straight trunk that bends softly up or down and is level again at 2036 ----------
class Branch {
  constructor(name) {
    const N = this.N = 160; this.p = new Float32Array(N * 18 * 3); this.n = new Float32Array(N * 18 * 3); this.at = [...Array(N + 1)].map(() => ({ x: 0, y: 0, a: 0, s: 0 })); this.key = '';
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
    this.mesh = new THREE.Mesh(g, solid('#fff')); this.mesh.frustumCulled = false; this.mesh.name = name;
  }
  bend(angle, thick, depth) {                                              // angle = how far the far end has turned away from the straight line
    const key = [angle, thick, depth].map(v => v.toFixed(6)).join(); if (key === this.key) return; this.key = key;
    const ex = FUTURE * Math.cos(angle), ey = FUTURE * Math.sin(angle), long = ex - SPLIT, c1 = SPLIT + 0.46 * long, c2 = SPLIT + 0.4 * long, trunk = 24;
    const bez = (a, b, c, d, k) => (1 - k) ** 3 * a + 3 * (1 - k) ** 2 * k * b + 3 * (1 - k) * k * k * c + k ** 3 * d, slope = (a, b, c, d, k) => 3 * ((1 - k) ** 2 * (b - a) + 2 * (1 - k) * k * (c - b) + k * k * (d - c));
    let len = 0; this.at.forEach((q, i) => {
      const k = (i - trunk) / (this.N - trunk), x0 = q.x, y0 = q.y;
      if (!CURVED) { const d = FUTURE * i / this.N; q.x = d * Math.cos(angle); q.y = d * Math.sin(angle); q.a = angle; }
      else if (k <= 0) { q.x = SPLIT * i / trunk; q.y = 0; q.a = 0; }
      else { q.x = bez(SPLIT, c1, c2, ex, k); q.y = bez(0, 0, ey, ey, k); q.a = Math.atan2(slope(0, 0, ey, ey, k), slope(SPLIT, c1, c2, ex, k)); }
      if (i) len += Math.hypot(q.x - this.at[i - 1].x, q.y - this.at[i - 1].y); q.s = len;
    });
    this.len = len; const { p, n } = this; let o = 0;
    const put = (x, y, z, nx, ny, nz) => { p[o] = x; p[o + 1] = y; p[o + 2] = z; n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; o += 3; };
    for (let i = 0; i < this.N; i++) {
      const a = this.at[i], b = this.at[i + 1], h = thick / 2, ax = -Math.sin(a.a), ay = Math.cos(a.a), bx = -Math.sin(b.a), by = Math.cos(b.a), z0 = depth / 2, z1 = -depth / 2;
      const A = [a.x + ax * h, a.y + ay * h], B = [b.x + bx * h, b.y + by * h], C = [b.x - bx * h, b.y - by * h], D = [a.x - ax * h, a.y - ay * h];
      for (const q of [A, B, C, A, C, D]) put(q[0], q[1], z0, 0, 0, 1);
      put(A[0], A[1], z0, ax, ay, 0); put(B[0], B[1], z0, bx, by, 0); put(B[0], B[1], z1, bx, by, 0); put(A[0], A[1], z0, ax, ay, 0); put(B[0], B[1], z1, bx, by, 0); put(A[0], A[1], z1, ax, ay, 0);
      put(D[0], D[1], z0, -ax, -ay, 0); put(C[0], C[1], z0, -bx, -by, 0); put(C[0], C[1], z1, -bx, -by, 0); put(D[0], D[1], z0, -ax, -ay, 0); put(C[0], C[1], z1, -bx, -by, 0); put(D[0], D[1], z1, -ax, -ay, 0);
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  on(d) {                                                                  // place and direction at d (0 = today, FUTURE = 2036, more = straight on)
    const want = Math.max(0, d) / FUTURE * this.len, last = this.at[this.N];
    if (want >= last.s) { const more = d - FUTURE; return { x: last.x + more * Math.cos(last.a), y: last.y + more * Math.sin(last.a), a: last.a }; }
    let lo = 0, hi = this.N; while (hi - lo > 1) { const m = (lo + hi) >> 1; this.at[m].s <= want ? lo = m : hi = m; }
    const a = this.at[lo], b = this.at[hi], k = (want - a.s) / (b.s - a.s || 1); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), a: lerp(a.a, b.a, k) };
  }
  show(to, color, alpha, z) {                                              // draws the branch from today to d = to
    this.mesh.position.z = z; paint(this.mesh, color, to > 0.01 ? alpha : 0);
    this.mesh.material.uniforms.uCut.value.set(to >= FUTURE - 1e-3 ? NONE : this.on(to).x, -NONE, -NONE, NONE);
  }
}

// ---------- a round spot: the green dot and the waves; px = size of its pixels on the screen (1 = smooth), ring = thickness (0 = full), glow = stepped light around it ----------
const spotPlane = new THREE.PlaneGeometry(5.6, 5.6);
function spot() {
  const m = new THREE.Mesh(spotPlane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uColor: { value: new THREE.Color('#fff') }, uSide: { value: new THREE.Color() }, uAlpha: { value: 0 }, uPx: { value: 1 }, uRing: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha, uPx, uRing, uGlow; varying vec2 vP;
      void main() { vec2 a = dFdx(vP), b = dFdy(vP), o = uPx > 1.5 ? mod(gl_FragCoord.xy, uPx) - 0.5 * uPx : vec2(0.0); float d = length(vP - a * o.x - b * o.y), e = 0.75 * max(length(a), length(b));
        float full = uPx > 1.5 ? step(d, 1.0) : 1.0 - smoothstep(1.0 - e, 1.0 + e, d); if (uRing > 0.0) full *= uPx > 1.5 ? step(1.0 - max(uRing, 1.35 * e * uPx), d) : smoothstep(1.0 - uRing - e, 1.0 - uRing + e, d);
        float g = uGlow * pow(clamp(1.0 - (d - 1.0) / 1.5, 0.0, 1.0), 2.0); g = uRing > 0.0 ? 0.0 : floor(g * 7.0 + 0.5) / 7.0;
        gl_FragColor = vec4(uColor, max(full, g) * uAlpha); if (gl_FragColor.a < 0.004) discard; }`,
  })); m.frustumCulled = false; return m;
}

// ---------- light along a line: a soft shine, pulses that run through it, a bright head where the line grows; all in the same small pixels as the living room ----------
class Shine {
  constructor(name, N = 150) {
    this.N = N; this.p = new Float32Array((N + 1) * 6); this.a = new Float32Array((N + 1) * 4); const index = [];
    for (let i = 0; i < N; i++) { const k = 2 * i; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('along', new THREE.BufferAttribute(this.a, 2)); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color('#3fa9ff') }, uFrom: { value: 0 }, uTo: { value: 0 }, uPower: { value: 0 }, uTime: { value: 0 }, uHead: { value: 0 }, uTail: { value: 0 }, uPx: { value: 4 } },
      vertexShader: 'attribute vec2 along; varying vec2 vA; void main() { vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform float uFrom, uTo, uPower, uTime, uHead, uTail, uPx; varying vec2 vA;
        void main() {
          float a = abs(vA.x), d = vA.y; float past = max(max(d - uTo, uFrom - d), 0.0); if (past > 3.0 || a > 1.0) discard;
          float f = fract((d - uTime * ${PULSE.speed.toFixed(1)}) / ${PULSE.gap.toFixed(1)}), pulse = pow(f, 7.0) * smoothstep(1.0, 0.97, f);
          float head = uHead * exp(-abs(d - uTo) / 6.0) + uTail * exp(-abs(uFrom - d) / 6.0), ends = smoothstep(0.0, 5.0, d - uFrom) * smoothstep(0.0, 5.0, uTo - d);
          float v = exp(-a * a * 16.0) * (0.30 + 0.6 * pulse + 0.8 * head) + exp(-a * a * 190.0) * (0.75 + 0.9 * pulse + 0.9 * head);
          float e = 0.8 * fwidth(vA.x), rail = smoothstep(0.011 + e, 0.011 - e, abs(a - 0.47)), dash = step(0.42, fract(d / 3.4 + uTime * 0.22 * sign(vA.x))) * (0.22 + 0.6 * pulse);
          v = v * smoothstep(1.0, 0.7, a) * exp(-past * past * 0.9) + rail * dash * ends;
          gl_FragColor = vec4(uColor * v * uPower, 1.0); }`,
    })); this.mesh.frustumCulled = false; this.mesh.name = name; this.mesh.renderOrder = -1;
  }
  follow(on, from, to, wide, z = -1) {                                      // on(d) = place and direction at d
    for (let i = 0; i <= this.N; i++) {
      const d = lerp(from - 3, to + 3, i / this.N), q = on(d), nx = -Math.sin(q.a) * wide, ny = Math.cos(q.a) * wide, o = i * 6, b = i * 4;
      this.p[o] = q.x + nx; this.p[o + 1] = q.y + ny; this.p[o + 2] = z; this.p[o + 3] = q.x - nx; this.p[o + 4] = q.y - ny; this.p[o + 5] = z; this.a[b] = 1; this.a[b + 1] = d; this.a[b + 2] = -1; this.a[b + 3] = d;
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.along.needsUpdate = true;
  }
  set(from, to, power, time, head, tail, px, color) {
    const u = this.mesh.material.uniforms; u.uFrom.value = from; u.uTo.value = to; u.uPower.value = power; u.uTime.value = time; u.uHead.value = head; u.uTail.value = tail; u.uPx.value = px; if (color) u.uColor.value.copy(color);
    this.mesh.visible = power > 0.003 && to > from + 0.01;
  }
}

// ---------- the START disc that becomes the D of World Direct ----------
class Disc {
  constructor() {
    const half = 64, slant = 43; this.round = []; this.dee = [];
    for (let i = 0; i < 2 * half; i++) {
      const a = rad(-90 + 180 * i / half), q = [Math.cos(a), Math.sin(a)]; this.round.push(q);
      const v = i - half; this.dee.push(v <= 0 ? q : v <= slant ? [lerp(0, -1.153, v / slant), lerp(1, -1, v / slant)] : [lerp(-1.153, 0, (v - slant) / (half - slant)), -1]);
    }
    const m = this.round.length; this.p = new Float32Array(m * 9 * 3); this.n = new Float32Array(m * 9 * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3));
    this.mesh = new THREE.Mesh(g, solid('#fff')); this.mesh.frustumCulled = false; this.key = '';
  }
  set({ x, y, z = 0.5, r, dee = 0, d = 1.2, color, alpha = 1 }) {
    const key = [r, dee, d].map(v => v.toFixed(5)).join();
    if (key !== this.key) {
      this.key = key; const { p, n } = this, at = this.round.map((q, i) => [lerp(q[0], this.dee[i][0], dee) * r, lerp(q[1], this.dee[i][1], dee) * r]); let o = 0;
      const put = (a, b, c, nx, ny, nz) => { p[o] = a; p[o + 1] = b; p[o + 2] = c; n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; o += 3; };
      at.forEach((a, i) => {
        const b = at[(i + 1) % at.length], s = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / s, ny = -(b[0] - a[0]) / s;
        put(0, 0, 0, 0, 0, 1); put(a[0], a[1], 0, 0, 0, 1); put(b[0], b[1], 0, 0, 0, 1);
        put(a[0], a[1], 0, nx, ny, 0); put(a[0], a[1], -d, nx, ny, 0); put(b[0], b[1], -d, nx, ny, 0); put(a[0], a[1], 0, nx, ny, 0); put(b[0], b[1], -d, nx, ny, 0); put(b[0], b[1], 0, nx, ny, 0);
      });
      this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.normal.needsUpdate = true;
    }
    this.mesh.position.set(x, y, z); paint(this.mesh, color, r > 0.01 ? alpha : 0);
  }
}

// ---------- official outlines (letters, final logo) ----------
function outline(glyph, mapX, mapY, depth) {
  const path = (points, target) => { points.forEach(([x, y], i) => i ? target.lineTo(mapX(x), mapY(y)) : target.moveTo(mapX(x), mapY(y))); return target; };
  const shape = path(glyph.outer || glyph, new THREE.Shape()); (glyph.holes || []).forEach(h => shape.holes.push(path(h, new THREE.Path())));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -depth);
  return g;
}

// ---------- stage ----------
function makeStory(canvas, parts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.autoClear = false; renderer.setPixelRatio(1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 3000), orb = parts.orb(THREE, renderer), inside = parts.inside(THREE);
  const add = m => { scene.add(m); return m; }, box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);

  // squares of the InnValley letters, each with its place in the logo and its place in the line
  const CELLS = parts.cells, cubes = [], H2 = (CELLS[CELLS.length - 1].x + 4) / 2, RIGHT1 = CELLS.find((g, i) => i > 0 && g.bracket).x + 4 - H2;
  CELLS.forEach((glyph, g) => {
    if (glyph.bracket) return;                                              // the four angle brackets are chevrons
    const top = glyph.line ? 10.551 : 0;
    glyph.cells.forEach(([c, r]) => cubes.push({ home: [glyph.x + c + 0.5 - H2, 10.775 - top - r - 0.5, 0] }));
  });
  const cubeMesh = add(new THREE.InstancedMesh(box, solid('#fff'), cubes.length)); cubeMesh.frustumCulled = false;

  const L1 = new Chevron('L1'), L2 = new Chevron('L2'), R1 = new Chevron('R1'), R2 = new Chevron('R2'), C2 = new Chevron('C2'), E1 = new Chevron('E1'), E2 = new Chevron('E2'); [L1, L2, R1, R2, C2, E1, E2].forEach(c => scene.add(c.mesh));
  const disc = new Disc(), ink = new Disc(); scene.add(disc.mesh, ink.mesh);
  const bar = () => add(Object.assign(new THREE.Mesh(box, solid('#fff')), { frustumCulled: false }));
  const past = bar(), lineA = bar(), rest2 = bar(), under = bar(), today = bar(), future1 = new Branch('future 1'), future2 = new Branch('future 2'); scene.add(future1.mesh, future2.mesh);
  const stemA = bar(), stemB = bar();                                         // the marks at 2036 that carry the triangles
  // the timeline: a white line, small marks, a round point for every year and the years below
  const marks = (n, name) => { const m = add(new THREE.InstancedMesh(box, solid('#fff'), n)); m.frustumCulled = false; m.name = name; return m; };
  const marksA = marks(40, 'marks 1'), marksB = marks(40, 'marks 2'), marksP = marks(94, 'marks past');
  const point = (_, i, all, front = 0) => {
    const m = add(new THREE.Mesh(spotPlane, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uEdge: { value: new THREE.Color() }, uFill: { value: new THREE.Color() }, uAlpha: { value: 0 }, uTime: { value: 0 }, uArc: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uEdge, uFill; uniform float uAlpha, uTime, uArc; varying vec2 vP;
        float band(float d, float at, float half_, float e) { return smoothstep(half_ + e, half_ - e, abs(d - at)); }
        void main() { float d = length(vP), e = 0.7 * fwidth(d), w = atan(vP.y, vP.x);
          float disc = smoothstep(1.0 + e, 1.0 - e, d), ring = band(d, 0.9, 0.1, e), core = smoothstep(0.46 + e, 0.46 - e, d);
          float turn = fract(w / 2.0943951 + uTime * 0.16), arc = band(d, 1.42, 0.05, e) * smoothstep(0.0, 0.03, turn) * smoothstep(0.62, 0.59, turn) * uArc;
          float halo = 0.5 * exp(-3.2 * max(d - 1.0, 0.0)) * uArc * smoothstep(2.6, 1.6, d) * step(1.0, d);
          vec3 c = mix(vec3(0.016, 0.102, 0.168), uFill, core); c = mix(c, uEdge, ring); float a = disc;
          c = mix(c, mix(vec3(0.25, 0.72, 1.0), uEdge, 0.35), step(1.0, d)); a = max(a, max(arc * 0.9, halo * (1.0 - disc)));
          gl_FragColor = vec4(c, a * uAlpha); if (gl_FragColor.a < 0.004) discard; }`,
    }))); m.frustumCulled = false; m.renderOrder = 1; const v = m.material.uniforms, white = new THREE.Color('#fff');
    return { set(x, y, r, edge, fill, alpha = 1, arcs = 1) { m.position.set(x, y, 0.62 + front); m.scale.setScalar(Math.max(r, 1e-3)); v.uEdge.value.copy(edge.isColor ? edge : tmp.set(edge)); v.uFill.value.copy(fill.isColor ? fill : tmp.set(fill)); v.uTime.value = beatTime + (i || 0) * 0.37; v.uArc.value = arcs; v.uAlpha.value = alpha; m.visible = r > 0.02 && alpha > 0.003; } };
  };
  const yearsA = [...Array(10)].map(point), yearsB = [...Array(10)].map((_, i) => point(0, i, 0, 0.12)), yearsP = PAST.map(point), yearsS = [1, 2].map(point);
  const shineP = new Shine('shine past'), shineA = new Shine('shine 1'), shineB = new Shine('shine 2'); scene.add(shineP.mesh, shineA.mesh, shineB.mesh); const straight = d => ({ x: d, y: 0, a: 0 });
  const pixel = () => Math.max(1, Math.round(height / 270));                  // one small pixel of the living room in screen pixels
  // a wave goes out from every point that the line reaches, and from today while START stands there
  const wave = () => { const m = add(spot()); m.renderOrder = -1; return (x, y, age, size = 6.5, power = 0.75, color = '#7fd0ff') => { const k = clamp(age), v = m.material.uniforms; m.position.set(x, y, -0.6); m.scale.setScalar(1.4 + size * (1 - (1 - k) ** 2.4)); v.uPx.value = 1; v.uRing.value = 0.02; v.uColor.value.set(color); v.uAlpha.value = power * (1 - k) ** 1.3; m.visible = age > 0 && age < 1 && v.uAlpha.value > 0.004; }; };
  const wavesA = [...Array(10)].map(wave), wavesB = [...Array(10)].map(wave), wavesP = PAST.map(wave), waveNow = wave(), waveNow2 = wave();
  const when = (f, goal) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; f(m) < goal ? a = m : b = m; } return (a + b) / 2; }, span = name => END_OF[name] - START_OF[name];
  const bornA = [...Array(10)].map((_, i) => START_OF.run + span('run') * when(k => FUTURE * ease(k), (i + 1) * YEAR - 1.5)), bornB = [...Array(10)].map((_, i) => START_OF.fork + span('fork') * when(k => lerp(6.2, TIP, ease(part(k, 0.08, 0.98))), (i + 1) * YEAR + 0.5));
  const bornP = PAST.map((x, i) => START_OF['past' + (i + 1)] + span('past' + (i + 1)) * when(k => lerp(i ? -PAST[i - 1] + 23 : HALF, -x + 23, ease(k)), -x + 1));
  // sparks: small squares that fall off the growing end of the line
  const sparkMesh = marks(150, 'sparks'), sparks = [...Array(150)].map((_, i) => { const r = random(100 + i), leg = i < 60 ? 'run' : i < 110 ? 'fork' : 'past' + (1 + i % 3); return { leg, k: 0.1 + 0.62 * r(), life: (0.45 + 0.5 * r()) * (i < 110 ? 0.6 : 1), back: 3 + 9 * r(), side: (r() - 0.5) * 2, size: 0.2 + 0.34 * r() }; });
  const news = parts.news ? parts.news(THREE) : []; news.forEach((c, i) => { c.group.position.set(PAST[i], 3.4, 0.4); scene.add(c.group); });
  const NAME = { G: '.###.#...##....#....#.####...##...#.###.', U: '#...##...##...##...##...##...##...#.###.', A: '.###.#...##...##...#######...##...##...#', R: '####.#...##...##...#####.#.#..#..#.#...#', D: '####.#...##...##...##...##...##...#####.', I: '###.#..#..#..#..#..#.###', N: '#...###..###..##.#.##.#.##..###..###...#' }, nameCells = []; let nameWide = 0;
  [...'GUARDIAN'].forEach((g, i) => { const w = NAME[g].length / 8; [...NAME[g]].forEach((c, j) => { if (c === '#') nameCells.push([nameWide + j % w + 0.5, 7.5 - Math.floor(j / w), i]); }); nameWide += w + 1.5; }); nameWide -= 1.5;
  const nameMesh = add(new THREE.InstancedMesh(box, solid(COLOR.dark), nameCells.length)); nameMesh.frustumCulled = false;
  const agent = parts.agent ? parts.agent(THREE, { COLOR, OUTLINES: parts.outlines, wx, wy, K, CY: FY }) : null; const stage = new THREE.Scene(), agentPixels = agent ? AGENT.pixels(THREE, renderer) : null; if (agent) stage.add(agent.group);
  const nameAt = { cells: nameCells, cell: 0.9, x: wx(112.8) + 24 + Math.round((26.5 - nameWide * 0.45) / 0.225) * 0.225, y: FY + 3 - 3.6, view: { x: wx(112.8) + 24, y: FY + 3, w: 108 } };      // on whole small pixels, the ending takes the letters over from here
  const mind = parts.mind ? parts.mind(THREE, { COLOR, name: nameAt }) : null;
  const pixels = parts.pixels ? parts.pixels(THREE, renderer) : null;
  function rod(mesh, x0, x1, angle, color, thick = THICK, alpha = 1, z = 0, depth = 1) {                 // a straight piece of line that starts at today
    const len = Math.max(0, x1 - x0), mid = (x0 + x1) / 2; mesh.scale.set(Math.max(len, 1e-3), thick, depth); mesh.position.set(mid * Math.cos(angle), mid * Math.sin(angle), z); mesh.rotation.set(0, 0, angle); paint(mesh, color, len > 0.01 ? alpha : 0);
  }

  // START letters and bar
  const startBar = add(new THREE.Mesh(box, solid('#fff')));
  const startWords = [...parts.outlines.start.word, ...parts.outlines.start.city].map(g => add(new THREE.Mesh(outline(g, sx, sy, 0.7), solid('#fff'))));

  // World Direct: exact outlines for the last picture
  const W = parts.outlines.wd, flat = (g, color, z) => { const m = add(new THREE.Mesh(outline(g, wx, wy, 0.05), solid(color))); m.position.z = z; return m; };
  const official = [flat(W.w3, COLOR.dark, 0.5), flat(W.w1, COLOR.light, 0.52), flat(W.w2, COLOR.blue, 0.54), flat(W.d, COLOR.dark, 0.54)];
  const facetGeometry = new THREE.BufferGeometry(); facetGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); facetGeometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  const facet = add(new THREE.Mesh(facetGeometry, solid(COLOR.dark))); facet.frustumCulled = false;
  const word = W.word.map(g => add(new THREE.Mesh(outline(g, wx, wy, 0.9), solid('#000')))), claim = W.claim.map(g => add(new THREE.Mesh(outline(g, wx, wy, 0.05), solid('#000'))));
  const claimEnds = [W.claimLeft, W.claimRight].map(g => add(new THREE.Mesh(outline(g, wx, wy, 0.05), solid('#000'))));
  const dot = add(spot());

  // numbers
  function number(text) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 220px "Titillium Web", sans-serif'; x.font = font;
    const m = x.measureText(text), a = m.actualBoundingBoxAscent; c.width = Math.ceil(m.width) + 40; c.height = Math.ceil(a) + 40;
    x.font = font; x.fillStyle = '#fff'; x.fillText(text, 20, 20 + a);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return { t, w: c.width / a, h: c.height / a };
  }
  const YEARS = [...[...Array(11)].map((_, i) => String(2026 + i)), 'Oct 2026', 'Nov 2025', '2025', 'Guardian'].map(number);
  const tag = () => add(Object.assign(new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })), { renderOrder: 3, frustumCulled: false }));
  const tagNow = tag(), tagRun = tag(), tagA = tag(), tagB = tag(), namesA = [...Array(9)].map(tag), namesB = [...Array(9)].map(tag), namesP = PAST.map(tag);
  function write(mesh, i, x, y, cap, color, alpha, z = 0.6) {
    const n = YEARS[clamp(i, 0, 14)]; if (mesh.material.map !== n.t) { const first = !mesh.material.map; mesh.material.map = n.t; if (first) mesh.material.needsUpdate = true; }
    mesh.scale.set(n.w * cap, n.h * cap, 1); mesh.position.set(x, y, z); mesh.material.color.copy(color.isColor ? color : tmp.set(color)); mesh.material.opacity = alpha; mesh.visible = alpha > 0.003;
  }

  // a triangle as a window into another scene: the picture inside stands still behind the frame and only grows slowly
  const innerOrb = new THREE.WebGLRenderTarget(16, 9, { depthBuffer: false }), innerView = new THREE.WebGLRenderTarget(16, 9, { samples: 4 });
  const pane = add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { tIn: { value: innerView.texture }, uMix: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uGrey: { value: 0 } },
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tIn; uniform vec2 uRes; uniform float uMix, uGrey;
      void main() { vec3 c = texture2D(tIn, gl_FragCoord.xy / uRes).rgb; gl_FragColor = vec4(mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))), uGrey), uMix); }`,
  }))); pane.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); pane.frustumCulled = false; pane.renderOrder = 4;

  // ---------- camera: where the picture looks at the end of each part ----------
  const POSE = {
    logo: { x: 0, y: 0, w: 78 }, small: { x: 0, y: -0.5, w: 80 }, start: { x: 17.6, y: -9.6, w: 122 }, back: { x: 34, y: -3, w: 140 }, future: { x: FUTURE - 7, y: 6.5, w: 74 }, wide: { x: FUTURE * 0.41, y: 5.5, w: 150 },
    mark: { x: wx(73.2), y: FY, w: 88 }, full: { x: wx(290.45), y: wy(58.7), w: 188 }, agent: { x: wx(112.8) + 24, y: FY + 3, w: 108 }, mind: { x: wx(112.8) + 44, y: FY + 3, w: 160 },
  };
  const MOVES = [                                                           // from the start of one beat to the end of another: pose, then extra turn, tilt and zoom on the way
    ['build', 'build', POSE.logo], ['fall', 'fall', POSE.small, -14, 10, 0], ['turn', 'words', POSE.start, 10, 3, 0], ['run', 'run', POSE.future, -34, 8, -0.1], ['tri1', 'tri1', POSE.future, 0, 0, 0],
    ['back', 'back', POSE.back, 26, 7, 0.15], ['past1', 'past1', { x: PAST[0], y: 9.1, w: 61 }, 24, 5, 0.1], ['past2', 'past2', { x: PAST[1], y: 9.1, w: 61 }, 16, 4, 0.12], ['past3', 'past3', { x: PAST[2], y: 9.1, w: 61 }, 16, 4, 0.12], ['home', 'home', POSE.back, -26, 6, 0.1],
    ['fork', 'fork', POSE.wide, -20, 6, -0.15], ['reel', 'reel', { x: POSE.mark.x, y: 8.5, w: 142 }, 0, 0, 0], ['land', 'land', POSE.mark, 0, 0, 0], ['name', 'name', POSE.full, 0, 0, 0], ['agent', 'agent', POSE.agent, 0, 0, 0], ['glide', 'glide', POSE.mind, 0, 0, 0],
  ];
  const focusOf = tri => ({ x: tri.x, y: tri.y + TRIANGLE.H * 0.78, w: 2 * TRIANGLE.W / 1.8 });        // the spot where a 16:9 picture fits into the triangle
  function view(t, u, A, B) {
    let pose = { x: 0, y: 0, w: 112 }, yaw = 0, pitch = 0;
    for (const [from, to, goal, turn = 0, tilt = 0, zoom = 0] of MOVES) {
      const k = part(t, moment(from, from === 'name' ? -0.08 : 0), moment(to, to === 'name' ? 0.5 : 1)); if (k <= 0) break;
      const e = ease(k); pose = { x: lerp(pose.x, goal.x, e), y: lerp(pose.y, goal.y, e), w: Math.exp(lerp(Math.log(pose.w), Math.log(goal.w), e) + zoom * bump(k)) }; yaw = turn * bump(e); pitch = tilt * bump(e);
    }
    const p1 = ease(u.in1) - ease(u.out1), p2 = ease(u.in2) - ease(u.out2), p = Math.max(p1, p2);
    if (p > 0) {
      const F = focusOf(p1 > 0 ? A : B), w = Math.exp(lerp(Math.log(pose.w), Math.log(F.w), p)), g = w / pose.w * (1 - ease(p));
      pose = { x: F.x + (pose.x - F.x) * g, y: F.y + (pose.y - F.y) * g, w };
    }
    return { ...pose, yaw, pitch, p1, p2 };
  }

  // ---------- background: which light, where, at the end of each part ----------
  const L = orb.LOOKS, GLOW = [
    ['build', 'build', { ...L.calm, x: 0, y: 0.02, r: 1.02 }], ['fall', 'fall', { ...L.calm, x: 0, y: 0, r: 0.72 }], ['turn', 'words', { ...L.today, x: -0.52, y: -0.16, r: 0.8 }],
    ['run', 'run', { ...L.future, x: 0.34, y: 0.22, r: 1.05 }], ['tri1', 'tri1', { ...L.future, x: 0.34, y: 0.24, r: 0.92 }], ['back', 'back', { ...L.today, x: -0.82, y: -0.22, r: 0.72 }], ['past1', 'past1', { ...L.calm, x: 0.5, y: 0.35, r: 0.95 }], ['past2', 'past2', { ...L.calm, x: -0.5, y: 0.3, r: 0.95 }], ['past3', 'past3', { ...L.calm, x: 0.35, y: 0.3, r: 1.05 }], ['home', 'home', { ...L.today, x: -0.82, y: -0.22, r: 0.72 }],
    ['fork', 'fork', { ...L.future, x: 0.5, y: 0.3, r: 1.05 }], ['tri2', 'tri2', { ...L.future, x: 1.12, y: 0.7, r: 0.46, glow: 1.2 }], ['reel', 'reel', { ...L.today, x: 0.05, y: 0, r: 0.95, glow: (L.today.glow || 1) * 1.15 }], ['land', 'dee', { ...L.final, x: 0, y: 0, r: 1.3 }], ['name', 'name', { ...L.final, x: -0.6, y: 0.1, r: 1.3 }], ['agent', 'agent', { ...L.final, x: -0.7, y: 0.05, r: 1.15 }],
  ];
  function glow(t) { let look = { ...L.calm, x: 0, y: -0.1, r: 0.6, glow: (L.calm.glow || 1) * 0.5 }; for (const [from, to, goal] of GLOW) { const dawn = from === 'land', k = part(t, moment(from, dawn ? 0.12 : 0), dawn ? moment('dee', 0.3) : END_OF[to]); if (k <= 0) break; look = orb.mix(look, goal, dawn ? k : ease(k)); } return look; }      // it gets light slowly, a jump to white would dazzle in a dark room

  const q = new THREE.Quaternion(), e3 = new THREE.Euler(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const curve = (a, c, b, k) => lerp(lerp(a, c, k), lerp(c, b, k), k);
  const mixShape = (a, b, k) => ({ H: lerp(a.H, b.H, k), W: lerp(a.W, b.W, k), f: lerp(a.f, b.f, k), px: lerp(a.px, b.px, k) });
  let width = 0, height = 0, beatTime = 0;

  // each inner scene has its own clock; it runs on while the story waits at the stop
  const house = parts.house ? parts.house(THREE) : null;
  const clocks = { without: 0, with: 0, talk: 0, agent: 0, mind: 0 };
  function clock(t, live, reset) {
    if (reset || t < END_OF.scene1) clocks.without = live - (Math.min(t, END_OF.scene1) - START_OF.scene1);
    if (reset || t < END_OF.scene2) clocks.with = live - (Math.min(t, END_OF.scene2) - START_OF.scene2);
    if (reset || t < END_OF.guard) clocks.talk = live - (clamp(t, START_OF.pickup, END_OF.guard) - START_OF.pickup);
    if (reset || t < END_OF.agent) clocks.agent = live - (Math.min(t, END_OF.agent) - START_OF.agent);
    if (reset || t < END_OF.mind) clocks.mind = live - (Math.min(t, END_OF.mind) - START_OF.mind);
    return { ...clocks };
  }

  function draw(t, live, flow, at0 = clocks) {
    beatTime = live; const u = {}; BEATS.forEach(([name]) => { u[name] = part(t, START_OF[name], END_OF[name]); });
    const fall = u.fall, run = ease(u.run), idle = Math.sin(live * 1.7);

    // 1 InnValley letters -> line
    const cubesOn = fall < 1, spread = ease(part(fall, 0.22, 0.82));          // the name folds flat onto the line, the line runs out to both sides
    cubeMesh.visible = cubesOn;
    if (cubesOn) {
      const wide = lerp(1, (HALF - 1) / H2, ease(part(fall, 0.1, 0.85)));
      cubes.forEach((c, i) => {
        const at = (c.home[0] + H2) / (2 * H2) * 0.5, b = slow(part(u.build, at, at + 0.5)), e = ease(part(fall, 0.02, 0.52));
        v3.set(c.home[0] * wide, c.home[1] * (1 - e), 0.2); s3.set(lerp(1, wide * 1.02, e) * b, lerp(1, LINE, e) * b, lerp(1, 0.6, e) * b); q.identity();
        cubeMesh.setMatrixAt(i, m4.compose(v3, q, s3));
      });
      cubeMesh.instanceMatrix.needsUpdate = true; paint(cubeMesh, COLOR.white);
    }

    // 2 the four brackets
    const arrive = pop(part(u.build, 0.35, 1)), f = ease(part(fall, 0.1, 0.85)), sleek = ease(part(fall, 0.3, 0.9)), logoY = [6.275, -5.276];
    const reel = ease(part(u.reel, 0.0, 0.95)), leftEnd = lerp(lerp(lerp(lerp(-H2, -HALF, f), PAST[0] - 23, ease(u.past1)), PAST[1] - 23, ease(u.past2)), PAST[2] - 23, ease(u.past3)), swing = ease(part(u.fork, 0, 0.45)), rise = ease(part(u.fork, 0.02, 0.5));
    future1.bend(-ANGLE * swing, LINE * 0.9, 0.6); future2.bend(ANGLE * rise, LINE, 1);              // both open together, from one line into two

    // left end of the line; later it opens the claim of World Direct
    const open = ease(part(u.name, 0.42, 0.95)), light = ease(part(u.dee, 0.12, 0.75));
    {
      const k = ease(part(u.name, 0.3, 0.5)), c = { H: 11.6 * K, W: 9.6 * K, f: 0.78, px: 0 }, sh = u.name > 0 ? c : mixShape(BRACKET, HEAD, sleek), x0 = leftEnd;
      if (u.name <= 0) L2.set({ ...sh, x: x0 - (1 - arrive) * 10, y: lerp(logoY[1], 0, f), z: 0.5, color: COLOR.white, alpha: part(u.build, 0.1, 0.4) });
      else L2.set({ ...sh, x: wx(182.4), y: wy(101), d: 0.1, color: COLOR.black, alpha: u.agent > 0 ? 0 : k * (1 - part(u.name, 0.96, 1)) });
      C2.set({ ...sh, x: lerp(wx(209), wx(580.9), open), y: wy(101), d: 0.1, turn: Math.PI, color: COLOR.black, alpha: u.name > 0 ? k * (1 - part(u.name, 0.96, 1)) : 0 });
    }

    // second left bracket -> START arrow
    const turn = ease(part(u.turn, 0.05, 1)), sink = ease(part(u.disc, 0.17, 0.42)), shut = 0;
    L1.set({
      ...mixShape(mixShape(BRACKET, HEAD, sleek), ARROW, ease(part(u.turn, 0.2, 1))), W: lerp(lerp(lerp(BRACKET.W, HEAD.W, sleek), ARROW.W, ease(part(u.turn, 0.2, 1))), 0.02, shut), x: curve(lerp(-H2, -HALF, f) - (1 - arrive) * 10, -17, 0, turn), y: curve(lerp(logoY[0], 0, f), -17, CY + 22.35 * S, turn), z: lerp(lerp(0.5 - 1.1 * f, 0.5, part(u.turn, 0, 0.3)) + 5 * bump(u.turn), 0.53, u.disc),
      turn: -Math.PI / 2 * ease(part(u.turn, 0.15, 0.95)), d: lerp(1, 0.02, sink), color: new THREE.Color(COLOR.white).lerp(new THREE.Color(COLOR.hole), sink), side: sink > 0 ? COLOR.hole : undefined, alpha: part(u.build, 0.1, 0.4),
    });
    const grown = pop(part(u.disc, 0.15, 0.9));
    disc.set({ x: 0, y: CY, r: R * (u.disc > 0 ? grown : 0), d: 1.2, color: COLOR.white });
    // the D unfolds to the right out of the dark triangle of the W
    const pour = ease(part(u.dee, 0, 0.92)), over2 = u.agent > 0 && agent ? 0 : 1;
    ink.set({ x: wx(112.8), y: FY, z: 0.49, r: R, dee: 1, d: 0.05, color: COLOR.dark, alpha: pour > 0 && over2 ? 1 - part(u.name, 0.9, 0.98) : 0 });
    ink.mesh.material.uniforms.uSlant.value.set(TRIANGLE.W / TRIANGLE.H, FY); ink.mesh.material.uniforms.uCut.value.x = pour < 1 ? lerp(wx(93.4), wx(178), pour) : NONE;

    // START letters: out after the disc, away for the run, back again at the second start
    const shown = ease(part(u.words, 0.1, 1)) - ease(part(u.run, 0, 0.16)) + ease(part(u.back, 0.72, 1)) - ease(part(u.past1, 0, 0.2)) + ease(part(u.home, 0.75, 1)) - ease(part(u.fork, 0, 0.18));
    {
      const x = lerp(sx(52), sx(81), ease(part(shown, 0, 0.45))), edge = lerp(sx(81), sx(250), ease(part(shown, 0.3, 1))), slide = -2.4 * (1 - ease(part(shown, 0.3, 1)));
      startBar.scale.set(2.594 * S, lerp(36, 90, ease(part(shown, 0.05, 0.45))) * S, 0.7); startBar.position.set(x, sy(45), 0.5 - 0.35 - 1.3 * (1 - part(shown, 0.3, 0.45))); paint(startBar, COLOR.white, part(shown, 0.02, 0.12));
      startWords.forEach(m => { m.position.set(slide, 0, 0.5); paint(m, COLOR.white, shown > 0.3 ? 1 : 0); m.material.uniforms.uCut.value.set(edge, sx(83), -NONE, NONE); });
    }

    // 3 the line to 2036, the way back, and the second line
    const pulse = FUTURE * run, home = ease(part(u.back, 0.18, 0.95)), again = ease(part(u.fork, 0.08, 0.98)), greyed = ease(part(u.back, 0, 0.3)), grown1 = (HALF - 0.9) * spread;
    const tipA = lerp(lerp(HALF, TIP, run), 6.2, home), tipB = lerp(6.2, TIP, again), gone = 1 - part(u.reel, 0.5, 0.95), drawn = u.fall > 0 ? 1 : 0;
    const line = u.run > 0 ? Math.max(0, tipA - 0.9) : grown1, left = u.past1 > 0 ? -leftEnd - 0.9 : grown1;
    rod(past, -left, 0, 0, COLOR.white, LINE, drawn); rod(lineA, 0, u.fork > 0 ? 0 : line, 0, COLOR.white, LINE, drawn);
    future1.show(FUTURE * (1 - reel), COLOR.greyLine, part(u.back, 0.05, 0.12) * gone, -0.3);
    future2.show(u.fork > 0 ? Math.min(tipB - 0.9, FUTURE) * (1 - reel) : 0, COLOR.white, (u.fork > 0 ? 1 : 0) * gone, 0);
    const over = u.fork > 0 ? lerp(tipB - 0.9, FUTURE + 0.4, ease(part(u.tri2, 0, 0.5))) - FUTURE : 0, far = future2.on(FUTURE);                    // the last piece up to the arrow, a little past 2036
    rest2.scale.set(Math.max(1e-3, over), LINE, 1); rest2.position.set(far.x + over / 2 * Math.cos(far.a), far.y + over / 2 * Math.sin(far.a), 0); rest2.rotation.z = far.a; paint(rest2, COLOR.white, over > 0.01 && reel <= 0 ? 1 : 0);
    // small marks: a quarter of a year each
    const mark = (mesh, i, x, y, a, up, sway = 1) => { q.setFromEuler(e3.set(0, 0, a)); v3.set(x, y, 0.2); s3.set(up > 0.01 ? 0.17 : 0, up > 0.01 ? (i % 4 === 1 ? 2.5 : 1.7) * up * sway : 0, 0.3); mesh.setMatrixAt(i, m4.compose(v3, q, s3)); };
    const leave = d => part(reel, Math.max(0.01, 0.93 - d / FUTURE), Math.max(0.07, 0.99 - d / FUTURE));
    const ready = d => pop(part(fall, 0.56 + 0.22 * d / HALF, 0.78 + 0.22 * d / HALF));
    for (let i = 0; i < 40; i++) {
      const d = (i + 1) * MINOR, a = future1.on(d), b = future2.on(d), year = (i + 1) % 4 === 0, left1 = leave(d);
      mark(marksA, i, a.x, a.y, a.a, year ? 0 : d < HALF - 3.4 ? ready(d) * (1 - left1) : pop(part(pulse, d - 4, d + 1)) * (1 - left1), lerp(voice(d, flow, i), 1, greyed));
      mark(marksB, i, b.x, b.y, b.a, u.fork > 0 && !year ? pop(part(tipB, d - 1, d + 4)) * (1 - left1) : 0, voice(d, flow, i));
    }
    for (let i = 0; i < 94; i++) { const d = i * MINOR; mark(marksP, i, -d, 0, 0, i === 0 || i === 4 || i === 8 ? 0 : d < HALF - 3.4 ? ready(d) : pop(part(-leftEnd, d, d + 5)), voice(-d, flow, -i)); }
    [marksA, marksB, marksP].forEach(m => { m.instanceMatrix.needsUpdate = true; }); paint(marksA, mix(COLOR.white, COLOR.greyLine, greyed), gone); paint(marksB, COLOR.white, gone); paint(marksP, COLOR.white, 1);
    // a round point and the number for every year
    const NAVY = '#2fb4ff';
    for (let i = 0; i < 10; i++) {
      const d = (i + 1) * YEAR, a = future1.on(d), b = future2.on(d), left1 = leave(d), upA = Math.max(i < 2 ? ready(d) : 0, pop(part(pulse, d - 5, d + 1))) * (1 - left1), upB = u.fork > 0 ? pop(part(tipB, d - 2, d + 5)) * (1 - left1) : 0, end = i === 9 ? 1.35 : 1;
      yearsA[i].set(a.x, a.y, 1.55 * end * Math.max(0, upA), mix(COLOR.white, COLOR.greyEdge, greyed).clone(), new THREE.Color('#ffffff').lerp(new THREE.Color(NAVY), i < 2 && u.run <= 0 ? 1 : part(t, bornA[i] + 0.05, bornA[i] + 0.4)).lerp(new THREE.Color(COLOR.greyFill), greyed), gone, 1 - greyed);
      yearsB[i].set(b.x, b.y, 1.55 * end * Math.max(0, upB), COLOR.white, new THREE.Color('#ffffff').lerp(new THREE.Color(i === 9 ? '#8fdcff' : NAVY), part(t, bornB[i] + 0.05, bornB[i] + 0.4)), gone);
      wavesA[i](a.x, a.y, (t - bornA[i]) / 0.6, i === 9 ? 10 : 6.5, 0.8 * (1 - greyed)); wavesB[i](b.x, b.y, (t - bornB[i]) / 0.6, i === 9 ? 10 : 6.5);
      if (i < 9) {
        write(namesA[i], i + 1, a.x, a.y - 4.4, 2.1, mix(COLOR.white, COLOR.grey, greyed), clamp(upA) * part(u.run, 0.12, 0.32) * (1 - greyed) * (i === 8 ? 1 - part(u.tri1, 0, 0.15) : i === 4 ? 1 - part(u.run, 0.8, 1) : 1), 0.5);
        write(namesB[i], i + 1, b.x + 0.6, b.y - 4.9, 2.8, COLOR.white, (i > 1 && i % 2 ? 1 : 0) * clamp(upB) * gone, 0.5);
      }
    }
    yearsS.forEach((y, i) => y.set(-(i + 1) * YEAR, 0, 1.55 * Math.max(0, ready((i + 1) * YEAR)), COLOR.white, NAVY));
    {
      const here = clamp(shown), beat = live / 2.8, g = beat - Math.floor(beat); waveNow(0, 0, here > 0.02 ? g : 0, 9, 0.75 * here); waveNow2(0, 0, here > 0.02 ? (g + 0.5) % 1 : 0, 9, 0.75 * here);
      const px = pixel(), on = ease(part(fall, 0.5, 1)) * gone, tip = u.run > 0 && u.back <= 0 ? 1 - ease(part(u.tri1, 0, 0.6)) : 0, tipF = u.fork > 0 ? 1 - ease(part(u.tri2, 0, 0.6)) : 0, pastRun = Math.max(bump(u.past1), bump(u.past2), bump(u.past3));
      shineP.follow(straight, leftEnd + 1, 0, 7); shineP.set(leftEnd + 1, 0, on, flow, 0, pastRun, px);
      if (u.back <= 0) { shineA.follow(straight, 0, Math.max(0.1, line), 7); shineA.set(0, line, on, flow, tip * bump(Math.min(0.5, u.run * 2)), 0, px); } else shineA.set(0, 0, 0, flow, 0, 0, px);
      if (u.fork > 0) { const end = Math.min(tipB - 0.9, FUTURE) * (1 - reel); shineB.follow(d => future2.on(d), 0, Math.max(0.1, end), 7, -0.9); shineB.set(0, end, on, flow, tipF, 0, px); } else shineB.set(0, 0, 0, flow, 0, 0, px);
      sparks.forEach((z, i) => {
        const age = (t - START_OF[z.leg] - z.k * span(z.leg)) / z.life; s3.set(0, 0, 0); v3.set(0, 0, 0); q.identity();
        if (age > 0 && age < 1) {
          let d, o, way = -1; if (z.leg === 'run') { d = lerp(HALF, TIP, ease(z.k)); o = straight(d); } else if (z.leg === 'fork') { d = lerp(6.2, TIP, ease(part(z.k, 0.08, 0.98))); o = future2.on(d); } else { const j = +z.leg[4] - 1; d = lerp(j ? PAST[j - 1] - 23 : -HALF, PAST[j] - 23, ease(z.k)); o = straight(d); way = 1; }
          const far = 1 - (1 - age) ** 2; v3.set(o.x + way * (1.5 + z.back * far), o.y + z.side * (1 + 6.5 * far) - 2.2 * age * age, 0.9 + z.size); s3.setScalar(z.size * (1 - age) ** 0.7);
        }
        sparkMesh.setMatrixAt(i, m4.compose(v3, q, s3));
      });
      sparkMesh.instanceMatrix.needsUpdate = true; paint(sparkMesh, '#d8f0ff');
    }
    PAST.forEach((x, i) => {
      wavesP[i](x, 0, (t - bornP[i]) / 0.62, 9);
      const up = pop(part(-leftEnd, -x - 2, -x + 8)); yearsP[i].set(x, 0, 2.0 * Math.max(0, up), COLOR.white, NAVY);
      write(namesP[i], 11 + i, x, -4.9, 2.9, COLOR.white, clamp(up), 0.5);
      if (news[i]) { const k = ease(part(u['past' + (i + 1)], 0.42, 1)); news[i].group.visible = k > 0.002 && u.fork < 0.5; if (k > 0.002) news[i].update(clamp(k), live, 1); }
    });
    const stem = 8 * slow(part(u.disc, 0.3, 1)); today.scale.set(LINE * 1.15, stem + 1e-3, 0.8); today.position.set(0, CY + R + 1.1 + stem / 2, 0.3); paint(today, COLOR.white, part(u.disc, 0.2, 0.3));
    const aEnd = future1.on(FUTURE), bEnd = future2.on(FUTURE), su = pop(part(u.tri1, 0.3, 0.8)), sb = u.tri2 > 0 ? pop(part(u.tri2, 0.3, 0.8)) : 0;
    [[stemA, aEnd, su, greyed], [stemB, bEnd, sb, 0]].forEach(([m, at, up, g]) => { const keep = 1 - ease(part(u.reel, 0, 0.2)); m.scale.set(LINE, Math.max(1e-3, 2.9 * up * keep), 0.6); m.position.set(at.x, at.y + 2.9 * up - 1.45 * up * keep, 0.1); m.rotation.z = 0; paint(m, mix(COLOR.white, COLOR.greyEdge, g), up * keep > 0.01 ? gone : 0); });

    // numbers: above the line while they run, under the line when the triangle takes their place
    const CAP = 6, off = 1 - part(u.reel, 0, 0.35), drop1 = ease(part(u.tri1, 0, 0.36)), drop2 = ease(part(u.tri2, 0, 0.36));
    write(tagNow, 0, 0, 4.8 + CAP / 2, CAP * lerp(0.6, 1, slow(part(fall, 0.72, 1))), COLOR.white, part(fall, 0.72, 0.92));
    const back = u.back > 0.12 && u.back < 1, year = back ? lerp(10, 0, home) : u.fork > 0 ? tipB / YEAR : pulse / YEAR, runX = back ? Math.max(0, tipA - 5) : pulse;
    const runA = u.run > 0.02 && u.tri1 <= 0, runB = u.fork > 0.1 && u.tri2 <= 0, spotB = future2.on(Math.min(tipB, FUTURE));
    write(tagRun, Math.floor(year + (back ? 0.001 : 0.15)), runB ? spotB.x : runX, runB ? spotB.y + 4.6 + CAP / 2 : 4.6 + CAP / 2, CAP, COLOR.white, runB ? part(tipB, 25, 31) : runA ? part(pulse, 25, 31) : back ? part(tipA, 22, 30) * (1 - part(tipA, FUTURE - 27, FUTURE - 20)) : 0);
    const a1 = future1.on(FUTURE), b1 = future2.on(FUTURE);
    write(tagA, 10, a1.x, a1.y + (drop1 < 0.5 ? 4.6 + CAP / 2 : -4.4 - CAP / 2), CAP, mix(COLOR.white, COLOR.grey, greyed), u.tri1 > 0 ? off * Math.abs(2 * clamp(drop1) - 1) : 0);
    write(tagB, 10, b1.x, b1.y + (drop2 < 0.5 ? 4.6 + CAP / 2 : -4.4 - CAP / 2), CAP, COLOR.white, u.tri2 > 0 ? off * Math.abs(2 * clamp(drop2) - 1) : 0);

    // 4 the two triangles
    const bob = 0.28 * idle, lift = 2.9;
    const place = (n, base, k) => {                                         // straight up and down towards each other, only at the end a little to the side, so that they overlap like in the W
      const e = ease(part(k, 0, 0.64)), side = ease(part(k, 0.62, 1)); return { x: lerp(base.x, wx(n === 1 ? 38.5 : 68.1), side), y: lerp(base.y, wy(67.3), e), z: lerp(0.5, n === 1 ? 0.5 : 0.75, e) };
    };
    const form = (u1) => ({ ...mixShape(HEAD, { ...TRIANGLE, f: 0.7 }, ease(part(u1, 0.1, 0.62))), f: lerp(HEAD.f, 0, ease(part(u1, 0.5, 0.95))), turn: lerp(Math.PI, Math.PI / 2, ease(part(u1, 0.05, 0.6))) });
    const color = (u1, c) => new THREE.Color(COLOR.white).lerp(new THREE.Color(c), ease(part(u1, 0.42, 0.85)));
    const spotA = { x: a1.x, y: a1.y + lift + bob * (1 - greyed) }, spotT = { x: b1.x, y: b1.y + lift + bob }, flyA = part(t, moment('reel', 0.88), moment('land', 0.98)), flyB = flyA, returned = ease(part(t, moment('reel', 0.25), moment('land', 0.33))), on = u.agent > 0 && agent ? 0 : 1;
    const still = part(u.name, 0.5, 0.95), thin = lerp(1.3, 0.05, still);
    if (u.tri1 <= 0) R1.set({ ...mixShape(BRACKET, HEAD, sleek), x: lerp(RIGHT1, HALF, f) + (u.run > 0 ? tipA - HALF : 0) + (1 - arrive) * 10, y: lerp(logoY[0], 0, f), z: 0.5 - 1.1 * ease(part(fall, 0.6, 1)) + 4 * bump(f), turn: Math.PI, color: COLOR.white, alpha: part(u.build, 0.2, 0.5) });
    else {
      const k = ease(part(u.tri1, 0, 0.75)), at = place(1, { x: curve(TIP, TIP + 4, spotA.x, k), y: curve(0, 8, spotA.y, k) }, flyA), c = color(u.tri1, COLOR.light).lerp(new THREE.Color(COLOR.greyFill), greyed * (1 - returned));
      R1.set({ ...form(u.tri1), ...at, z: at.z + 3 * bump(k), d: thin, color: c, alpha: on * (1 - part(u.name, 0.9, 0.98)) });
    }
    const B = { x: spotT.x, y: spotT.y }, A = { x: spotA.x, y: spotA.y };
    const frame = (edge, mesh, on, tone, off, wide = 0.62) => {             // the same triangle, a little bigger, right behind
      const o = wide * on * (1 - off), m = mesh.position, tall = o + o / Math.sin(Math.atan(TRIANGLE.W / TRIANGLE.H)), H = TRIANGLE.H + tall;
      edge.set({ H, W: TRIANGLE.W * H / TRIANGLE.H, f: 0, px: 0, x: m.x, y: m.y - (tall - o), z: m.z - 0.04, turn: mesh.rotation.z, d: 1.25 * (1 - off) + 0.01, color: tone, alpha: o > 0.01 ? 1 : 0 });
    };
    if (u.tri2 <= 0) {
      const at = u.fork > 0 ? future2.on(tipB) : { x: tipA, y: lerp(logoY[1], 0, f), a: 0 };
      R2.set({ ...mixShape(BRACKET, HEAD, sleek), x: (u.run > 0 ? at.x : lerp(H2, HALF, f)) + (1 - arrive) * 10, y: at.y, z: 0.55, turn: Math.PI - Math.PI * ease(part(u.back, 0.04, 0.2)) + Math.PI * ease(part(u.back, 0.74, 0.96)) + at.a, color: COLOR.white, alpha: part(u.build, 0.2, 0.5) });
    } else {
      const k = ease(part(u.tri2, 0, 0.75)), tip = future2.on(TIP), at = place(2, { x: curve(tip.x, tip.x + 4, spotT.x, k), y: curve(tip.y, tip.y + 8, spotT.y, k) }, flyB);
      R2.set({ ...form(u.tri2), ...at, turn: form(u.tri2).turn + tip.a * (1 - k), z: at.z + 3 * bump(k), d: thin, color: color(u.tri2, COLOR.blue), alpha: on * (1 - part(u.name, 0.9, 0.98)) });
    }
    {
      const k = ease(part(u.land, 0.82, 1)), p = facetGeometry.attributes.position, c = [106.7, 0]; [[59.1, 0], [106.7, 0], [82.9, 41.5]].forEach(([x, y], i) => p.setXYZ(i, wx(lerp(c[0], x, k)), wy(lerp(c[1], y, k)), 0.78)); p.needsUpdate = true;
      paint(facet, COLOR.dark, k > 0 ? on * (1 - part(u.name, 0.9, 0.98)) : 0);
    }
    frame(E1, R1.mesh, u.tri1 > 0 ? ease(part(u.tri1, 0.82, 1)) : 0, new THREE.Color(COLOR.white).lerp(new THREE.Color(COLOR.greyEdge), greyed * (1 - returned)), ease(part(flyA, 0.12, 0.5)));
    frame(E2, R2.mesh, u.tri2 > 0 ? ease(part(u.tri2, 0.82, 1)) : 0, COLOR.white, ease(part(flyB, 0.12, 0.5)), lerp(1.05, 0.62, ease(u.in2) - ease(u.out2)));
    official.forEach((m, i) => paint(m, [COLOR.dark, COLOR.light, COLOR.blue, COLOR.dark][i], on * part(u.name, 0.82, 0.9)));
    if (agent) { agent.group.visible = u.agent > 0; agent.smile = part(u.thanks, 0.12, 0.22); agent.wave = u.thanks > 0 ? 2.45 + 2.55 * u.thanks : 0; if (u.agent > 0) agent.update(part(u.agent, 0.08, 0.95), Math.max(0, live - at0.agent) + 0.9 * part(u.agent, 0.3, 1), 0, 1, part(u.open, 0.51, 0.71)); }
    nameMesh.visible = u.agent > 0.5 && u.open <= 0;
    if (nameMesh.visible) {
      const { cell, x: x0, y: y0 } = nameAt;
      nameCells.forEach(([x, y, i], j) => { const k = slow(part(u.agent, 0.56 + 0.036 * i + 0.006 * (j % 7), 0.74 + 0.036 * i)); v3.set(x0 + x * cell, y0 + y * cell - 3 * (1 - k), 0.49); s3.set(cell * k, cell * k, 0.02); q.identity(); nameMesh.setMatrixAt(j, m4.compose(v3, q, s3)); });
      nameMesh.instanceMatrix.needsUpdate = true; paint(nameMesh, COLOR.dark);
    }

    // 5 camera
    const c = view(t, u, A, B), calm = 1 - Math.max(u.freeze * (1 - part(u.out2, 0, 0.2)), part(u.name, 0.6, 1)), yaw = rad(c.yaw + 0.7 * Math.sin(live * 0.45) * calm), pitch = rad(c.pitch + 0.45 * Math.sin(live * 0.36 + 1) * calm);
    const dist = c.w / (16 / 9) / 2 / Math.tan(rad(14)); camera.near = Math.max(0.2, dist - 60); camera.far = dist + 400; camera.updateProjectionMatrix();
    camera.position.set(c.x + dist * Math.sin(yaw) * Math.cos(pitch), c.y + dist * Math.sin(pitch), 0.5 + dist * Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(c.x, c.y, 0.5); camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

    // 6 what is inside the triangles
    const first = c.p1 > 0 || (u.in1 > 0 && u.back < 0.4), now = first ? inside.without : inside.with, p = Math.max(c.p1, c.p2), talk = first || t <= START_OF.pickup ? 0 : t < END_OF.guard ? t - START_OF.pickup : Math.max(END_OF.guard - START_OF.pickup, live - at0.talk);
    const hold = first ? 0 : ease(u.freeze) * (1 - ease(part(talk, 0, 0.3))), frozen = first ? 0 : Math.max(hold, ease(part(u.guard, 0.46, 0.74)) * (1 - ease(part(u.leave, 0.04, 0.35)))), outside = !first && u.leave > 0 && parts.house;      // the pause ends when she picks up; later only the shield keeps its colours
    const mixIn = first ? ease(part(u.in1, 0.02, 0.42)) * (1 - ease(part(u.back, 0.05, 0.35))) : ease(part(u.in2, 0.02, 0.42)) * (1 - ease(part(u.out2, 0.62, 1)));
    let spot = { x: 0, y: 0, s: 1 };
    if (mixIn > 0) {
      const name = first ? 'scene1' : 'scene2', time = clamp(t - START_OF[name], -2, END_OF[name] - START_OF[name]);      // the phone already rings during the flight
      const ring = now.update(time, live - (first ? at0.without : at0.with), hold, first ? 0 : u.guard, talk, typeof CALL === 'undefined' ? 0 : CALL.speaks()); if (now.button && u.out2 > 0 && p < 0.9995) now.button.visible = false;
      let look = { ...L.safe, x: 0.28, y: 0.02, r: 0.98 }; if (first) look = orb.mix(look, { ...L.danger, x: 0.28, y: 0, r: 1.08 }, ease(part(t - START_OF.scene1, 2.5, 3.6)));
      if (p < 0.9995) { const F = focusOf(first ? A : B), o = new THREE.Vector3(F.x, F.y, 0.5).project(camera); spot = { x: o.x, y: o.y, s: Math.pow(clamp(2 * TRIANGLE.W / c.w / 1.8), 0.8) }; }
      if (outside && now.phone) { now.phone.position.x += 230 * ease(part(u.leave, 0, 0.28)); now.phone.updateMatrixWorld(true); }      // the phone stays behind while the camera leaves the house
      if (outside && p < 0.9995) {                                          // the picture stays just large enough to fill the triangle while it gets small
        const P = [[-1, 1], [1, 1], [0, 0]].map(([a, b]) => new THREE.Vector3(B.x + a * TRIANGLE.W, B.y + b * TRIANGLE.H, 0.5).project(camera)), lo = k => Math.max(-1, Math.min(...P.map(v => v[k]))), hi = k => Math.min(1, Math.max(...P.map(v => v[k])));
        spot.s = Math.max(hi('x') - spot.x, spot.x - lo('x'), hi('y') - spot.y, spot.y - lo('y')) * (1 + 0.02 * ease(part(u.out2, 0, 0.4)));
      }
      const shift = outside ? new THREE.Matrix4() : new THREE.Matrix4().set(spot.s, 0, 0, spot.x, 0, spot.s, 0, spot.y, 0, 0, 1, 0, 0, 0, 0, 1);
      [now.camera, now.frontCamera, now.guard && now.guard.camera].forEach(c => { if (!c) return; c.updateProjectionMatrix(); c.projectionMatrix.premultiply(shift); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); });
      if (!now.front) {
        look.x = look.x * spot.s + spot.x * 16 / 9; look.y = look.y * spot.s + spot.y; look.r *= spot.s;
        look.beat = ring.phase || 0; look.grey = frozen; orb.draw(innerOrb, look, flow); now.scene.background = innerOrb.texture;
      }
      now.show = goal => {
        const target = outside ? house.room : goal; renderer.setRenderTarget(target); renderer.clear();
        if (now.front) pixels.draw(target, now.scene, now.camera, width, height, frozen, now.front, now.frontCamera, now.guard); else renderer.render(now.scene, now.camera);
        if (now.guard && now.guard.active && agentPixels) agentPixels.draw(target, now.guard.scene, now.guard.camera, width, height, 4);
        if (outside) house.draw(renderer, orb, { ...glow(t), pan: c.x + 40 * (1 - ease(u.leave)), wide: 190 }, flow, goal, width, height, { out: clamp(u.leave * 3.4 / 2.6), before: t - START_OF.leave - 2.55, now: u.chart > 0 ? u.chart < 1 ? t - START_OF.chart - 0.25 : 900 : -1, live, level: typeof CALL === 'undefined' ? 0 : CALL.level(), spot });
      };
      if (p < 0.9995) { now.show(innerView); renderer.setRenderTarget(null); }
    }

    // 7 the green button comes out of the paused picture and becomes the green dot
    {
      const onD = u.agent > 0 && agent ? 0 : 1, goal = { x: wx(156.1), y: wy(8.7), r: 8.7 * K }, edge = 1.05 * (1 - ease(part(flyB, 0.12, 0.5))), besides = { x: TRIANGLE.W * (1 + (1.05 + 1.05 / Math.sin(Math.atan(TRIANGLE.W / TRIANGLE.H))) / TRIANGLE.H) + 0.7 + 2.327, y: TRIANGLE.H + edge - 2.327 }, rest = { x: B.x + besides.x, y: B.y + besides.y, r: 2.327 }, k = ease(part(u.out2, 0.1, 0.97)), fly = ease(part(t, moment('land', 0.5), moment('dee', 0.63)));
      let x = rest.x, y = rest.y, r = rest.r;
      if (u.out2 > 0 && u.out2 < 1) {
        const eye = now.frontCamera || now.camera; eye.updateMatrixWorld(true); const E = outside && house.ear, a = E ? { x: E.x * spot.s + spot.x, y: E.y * spot.s + spot.y } : now.anchor.clone().project(eye), up = E ? { y: a.y + E.r * spot.s } : now.anchor.clone().add(new THREE.Vector3(0, now.anchorRadius, 0)).project(eye), h = c.w * 9 / 16;
        x = lerp(c.x + a.x * c.w / 2, rest.x, k); y = lerp(c.y + a.y * h / 2, rest.y, k); r = lerp(Math.abs(up.y - a.y) * h / 2, rest.r, k);
      }
      if (u.out2 >= 1) { x = spotT.x + besides.x; y = R2.mesh.position.y + besides.y; }
      if (fly > 0) { x = lerp(x, goal.x, fly); y = lerp(y, goal.y, fly); r = goal.r; }
      const z = lerp(lerp(Math.max(1.6, R2.mesh.position.z + 0.8), 1.6, part(fly, 0.5, 1)), 0.56, ease(u.dee)), near = 1 - (z - 0.5) / dist, v = dot.material.uniforms;      // near: the dot is a little closer to the camera than the triangle, so it is drawn a little smaller and closer to the middle
      dot.position.set(c.x + (x - c.x) * near, c.y + (y - c.y) * near, z); dot.scale.setScalar(r * near); dot.visible = u.out2 > 0 && onD > 0; v.uColor.value.set(COLOR.lime); v.uAlpha.value = 1; dot.renderOrder = 6; dot.material.depthTest = u.out2 >= 1;
      v.uPx.value = u.out2 < 1 ? Math.max(1, Math.round(lerp(pixel(), 1, part(u.out2, 0.3, 0.8)))) : 1; v.uGlow.value = 0.62 * (1 - ease(part(u.out2, 0.05, 0.75)));
    }

    // 8 the name rises out of the line
    {
      const y0 = wy(70.6), grow = ease(part(u.name, 0.16, 0.5)), away = ease(part(u.name, 0.64, 0.92)), x0 = wx(183), x1 = wx(580.9);
      under.scale.set(Math.max(1e-3, lerp(x0, x1, grow) - lerp(x0, x1, away)), Math.max(1e-3, 0.7 * Math.min(1, (1 - away) * 8)), 0.6); under.position.set((lerp(x0, x1, grow) + lerp(x0, x1, away)) / 2, y0, 0.2); paint(under, COLOR.black, grow > 0.004 && away < 0.999 ? 1 : 0);
      word.forEach((m, i) => { const k = pop(part(u.name, 0.24 + i * 0.027, 0.54 + i * 0.027)) - ease(part(u.agent, i * 0.008, 0.2 + i * 0.008)); m.position.set(0, -13 * (1 - k), 0.5); m.scale.z = lerp(1, 0.05, still); paint(m, COLOR.black, u.name > 0.1 ? 1 : 0); m.material.uniforms.uCut.value.set(NONE, -NONE, k < 1 || u.name < 0.8 ? y0 + 0.3 : -NONE, NONE); if (u.agent > 0.35) m.visible = false; });
      const edge = lerp(lerp(wx(209), wx(582), open) - 11 * K * (1 - part(u.name, 0.93, 1)), wx(180), ease(part(u.agent, 0, 0.2))); claim.forEach(m => { m.position.z = 0.5; paint(m, COLOR.black, u.name > 0.42 ? 1 : 0); m.material.uniforms.uCut.value.set(edge, -NONE, -NONE, NONE); });
      claimEnds.forEach(m => { m.position.z = 0.5; paint(m, COLOR.black, part(u.name, 0.94, 1) * (1 - part(u.agent, 0, 0.1))); });
    }

    // 9 draw
    const at = renderer.getDrawingBufferSize(new THREE.Vector2()); pane.material.uniforms.uRes.value.copy(at);
    if (p >= 0.9995) { now.show(null); return; }
    if (mixIn > 0) {
      const T = first ? R1.mesh.position : R2.mesh.position, g = pane.geometry.attributes.position; g.setXYZ(0, T.x, T.y, T.z + 0.02); g.setXYZ(1, T.x - TRIANGLE.W, T.y + TRIANGLE.H, T.z + 0.02); g.setXYZ(2, T.x + TRIANGLE.W, T.y + TRIANGLE.H, T.z + 0.02); g.needsUpdate = true;
      pane.material.uniforms.uMix.value = mixIn; pane.material.uniforms.uGrey.value = first ? ease(part(u.back, 0, 0.2)) : 0;
    }
    pane.visible = mixIn > 0.002;
    const look = { ...glow(t), pan: c.x, wide: c.w }; renderer.setRenderTarget(null); renderer.clear(); orb.draw(null, look, flow); renderer.render(scene, camera);
    if (agent && u.agent > 0) agentPixels.draw(null, stage, camera, width, height, AGENT.size(part(u.agent, 0.08, 0.95)));
    if (mind && agent && u.open > 0) { mind.update(u, Math.max(0, live - at0.mind), { ...agent.heart, view: { x: c.x, y: c.y, w: c.w } }); renderer.render(mind.scene, camera); }
  }

  function size(w, h) { if (w === width && h === height) return; width = w; height = h; renderer.setSize(w, h, false); innerOrb.setSize(w, h); innerView.setSize(w, h); if (house) house.size(w, h); }
  // draw one picture of every part once, so nothing has to be prepared while the story runs
  function warm() { [moment('build', 0.6), moment('fall', 0.7), moment('disc', 0.5), moment('words', 0.6), moment('run', 0.7), moment('tri1', 0.5), END_OF.past1, END_OF.past2, END_OF.past3, moment('agent', 0.5), moment('in1', 0.5), moment('scene1', 0.2), END_OF.scene1, moment('out1', 0.5), moment('fork', 0.4), moment('in2', 0.5), END_OF.freeze, moment('pickup', 0.1), moment('pickup', 0.6), moment('guard', 0.2), moment('guard', 0.5), END_OF.guard, moment('leave', 0.2), moment('leave', 0.6), moment('chart', 0.3), END_OF.chart, moment('out2', 0.5), moment('land', 0.5), moment('dee', 0.7), moment('name', 0.5), moment('open', 0.1), moment('open', 0.75), moment('glide', 0.5), END_OF.mind, moment('thanks', 0.5), total].forEach(t => { clock(t, t, true); draw(t, t, t); }); }
  return { draw, size, clock, warm, renderer, inside };
}

// how fast the light in the background flows: backwards on the way back, still at the pause
function flowSpeed(t) {
  const in_ = name => t > START_OF[name] && t < END_OF[name];
  if (in_('back')) return -2.6; if (t > START_OF.freeze + 0.1 && t <= END_OF.freeze + 0.15) return 0; if (in_('run') || in_('fork')) return 1.8;
  return 1;
}
