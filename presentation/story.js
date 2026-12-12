'use strict';
// The logo story: InnValley logo -> small timeline -> START points at 2026 -> 2036 -> two triangles -> World Direct logo.
// Every picture is calculated from the story time t, so the live page and the film show exactly the same thing.

// ---------- what happens when (seconds; a name in third place = the story waits here for the next key press) ----------
const BEATS = [
  ['build', 1.5, 'InnValley logo'],
  ['fall', 2.0, 'Small timeline'],
  ['turn', 1.15], ['disc', 0.7], ['words', 0.75, 'START points at today'],
  ['run', 3.0], ['tri1', 1.35, '2036, first triangle'],
  ['in1', 2.0], ['scene1', 5.0, 'Inside: without our solution'],
  ['out1', 1.7], ['back', 2.3, 'Back at START'],
  ['fork', 2.6], ['tri2', 1.25, '2036, second triangle'],
  ['in2', 2.0], ['scene2', 2.8], ['freeze', 0.3, 'Inside: paused before the pick-up'],
  ['out2', 1.9, 'Both triangles, the first one grey'],
  ['reel', 1.1], ['land', 1.7], ['dee', 1.5], ['name', 1.9, 'World Direct logo'],
];
const START_OF = {}, END_OF = {}, STOPS = [];
let total = 0;
BEATS.forEach(([name, seconds, stop]) => { START_OF[name] = total; total += seconds; END_OF[name] = total; if (stop) STOPS.push({ t: total, name: stop }); });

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
const wx = x => (x - 112.8) * K, wy = y => CY + (33.65 - y) * K;             // World Direct logo -> world
const YEAR = 8.5, FUTURE = 10 * YEAR, TIP = FUTURE + 7, HALF = 28.755, ANGLE = rad(15), THICK = 1.15;
const COLOR = { white: '#ffffff', light: '#6EA1CF', blue: '#006EAD', dark: '#003A5D', lime: '#AFCA0B', grey: '#8794a0', greyFill: '#46555f', greyEdge: '#6f7f8b', greyLine: '#5d6f7d', hole: '#062a42', black: '#000000' };
const CURVED = false, SPLIT = 0;                                            // the line to 2036 divides at START: true = two soft curves, false = two straight lines; SPLIT = how far they run together first
const BRACKET = { H: 4, W: 3.5, f: 0.7, px: 1 }, ARROW = { H: 36.126 * S, W: 16.79 * S, f: 0.697, px: 0 }, TRIANGLE = { H: 67.3 * K, W: 38.5 * K, f: 0, px: 0 };

// ---------- look of solid things: the front keeps its exact colour, the sides are darker ----------
const NONE = 1e6;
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
  const CELLS = parts.cells, rnd = random(11), cubes = [];
  CELLS.forEach((glyph, g) => {
    if ([0, 4, 5, 13].includes(g)) return;                                  // the four angle brackets are chevrons
    const top = g < 5 ? 0 : 10.551;
    glyph.cells.forEach(([c, r]) => cubes.push({ home: [glyph.x + c + 0.5 - HALF, 10.775 - top - r - 0.5, 0] }));
  });
  cubes.sort((a, b) => a.home[0] - b.home[0] || b.home[1] - a.home[1]);
  const SLOTS = 55, seen = {};
  cubes.forEach((c, i) => {
    const slot = Math.min(SLOTS - 1, Math.floor(i * SLOTS / cubes.length)), layer = seen[slot] = (seen[slot] ?? -1) + 1;
    c.line = [-HALF + 1 + (slot + 0.5) * (2 * HALF - 2) / SLOTS, 0, -layer * 1.0]; c.wave = slot / SLOTS;
    c.from = [c.home[0] * 1.5 + (rnd() - 0.5) * 34, c.home[1] * 1.6 + (rnd() - 0.5) * 30, -30 - rnd() * 50]; c.spin = [(rnd() - 0.5) * 5, (rnd() - 0.5) * 5]; c.late = rnd(); c.lift = 2 + rnd() * 6;
  });
  const cubeMesh = add(new THREE.InstancedMesh(box, solid('#fff'), cubes.length)); cubeMesh.frustumCulled = false;

  const L1 = new Chevron('L1'), L2 = new Chevron('L2'), R1 = new Chevron('R1'), R2 = new Chevron('R2'), C2 = new Chevron('C2'), E1 = new Chevron('E1'), E2 = new Chevron('E2'); [L1, L2, R1, R2, C2, E1, E2].forEach(c => scene.add(c.mesh));
  const disc = new Disc(), ink = new Disc(); scene.add(disc.mesh, ink.mesh);
  const bar = () => add(Object.assign(new THREE.Mesh(box, solid('#fff')), { frustumCulled: false }));
  const past = bar(), lineA = bar(), rest2 = bar(), under = bar(), today = bar(), future1 = new Branch('future 1'), future2 = new Branch('future 2'); scene.add(future1.mesh, future2.mesh);
  const ticksA = [...Array(10)].map(bar), ticksB = [...Array(10)].map(bar);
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
  const dot = add(new THREE.Mesh(new THREE.CircleGeometry(1, 96), solid(COLOR.lime))); dot.frustumCulled = false;

  // numbers
  function number(text) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 220px "Titillium Web", sans-serif'; x.font = font;
    const m = x.measureText(text), a = m.actualBoundingBoxAscent; c.width = Math.ceil(m.width) + 40; c.height = Math.ceil(a) + 40;
    x.font = font; x.fillStyle = '#fff'; x.fillText(text, 20, 20 + a);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return { t, w: c.width / a, h: c.height / a };
  }
  const YEARS = [...Array(11)].map((_, i) => number(String(2026 + i)));
  const tag = () => add(Object.assign(new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })), { renderOrder: 3, frustumCulled: false }));
  const tagNow = tag(), tagRun = tag(), tagA = tag(), tagB = tag();
  function write(mesh, i, x, y, cap, color, alpha, z = 0.6) {
    const n = YEARS[clamp(i, 0, 10)]; if (mesh.material.map !== n.t) { const first = !mesh.material.map; mesh.material.map = n.t; if (first) mesh.material.needsUpdate = true; }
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
    logo: { x: 0, y: 0, w: 90 }, small: { x: 0, y: -0.5, w: 84 }, start: { x: 17.6, y: -9.6, w: 122 }, back: { x: 34, y: -3, w: 140 }, future: { x: FUTURE - 7, y: 6.5, w: 74 }, wide: { x: FUTURE * 0.41, y: 5.5, w: 150 }, mark: { x: wx(82.4), y: CY, w: 92 }, full: { x: wx(290.45), y: wy(58.7), w: 188 },
  };
  const MOVES = [                                                           // from the start of one beat to the end of another: pose, then extra turn, tilt and zoom on the way
    ['build', 'build', POSE.logo], ['fall', 'fall', POSE.small, -20, 12, 0], ['turn', 'words', POSE.start, 12, 3, 0], ['run', 'run', POSE.future, -38, 9, -0.1], ['tri1', 'tri1', POSE.future, 0, 0, 0],
    ['back', 'back', POSE.back, 30, 8, 0.18], ['fork', 'fork', POSE.wide, -24, 6, -0.2], ['reel', 'land', POSE.mark, 9, 4, 0.12], ['name', 'name', POSE.full, 0, 0, 0],
  ];
  const focusOf = tri => ({ x: tri.x, y: tri.y + TRIANGLE.H * 0.78, w: 2 * TRIANGLE.W / 1.8 });        // the spot where a 16:9 picture fits into the triangle
  function view(t, u, A, B) {
    let pose = { x: 0, y: 0, w: 112 }, yaw = 0, pitch = 0;
    for (const [from, to, goal, turn = 0, tilt = 0, zoom = 0] of MOVES) {
      const k = part(t, START_OF[from] + (from === 'reel' ? 0.4 : from === 'name' ? -0.15 : 0), END_OF[to] - (to === 'name' ? 0.75 : 0)); if (k <= 0) break;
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
    ['run', 'run', { ...L.future, x: 0.34, y: 0.22, r: 1.05 }], ['tri1', 'tri1', { ...L.future, x: 0.34, y: 0.24, r: 0.92 }], ['back', 'back', { ...L.today, x: -0.82, y: -0.22, r: 0.72 }],
    ['fork', 'fork', { ...L.future, x: 0.5, y: 0.3, r: 1.05 }], ['tri2', 'tri2', { ...L.future, x: 1.12, y: 0.7, r: 0.46, glow: 1.2 }], ['reel', 'land', { ...L.today, x: 0.05, y: 0, r: 0.95, glow: (L.today.glow || 1) * 1.15 }], ['dee', 'dee', { ...L.final, x: 0, y: 0, r: 1.3 }], ['name', 'name', { ...L.final, x: -0.6, y: 0.1, r: 1.3 }],
  ];
  function glow(t) { let look = { ...L.calm, x: 0, y: -0.1, r: 0.6, glow: (L.calm.glow || 1) * 0.5 }; for (const [from, to, goal] of GLOW) { const dawn = from === 'dee', k = part(t, START_OF[from], dawn ? START_OF[from] + 2.2 : END_OF[to]); if (k <= 0) break; look = orb.mix(look, goal, dawn ? k : ease(k)); } return look; }      // it gets light slowly, a jump to white would dazzle in a dark room

  const q = new THREE.Quaternion(), e3 = new THREE.Euler(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const curve = (a, c, b, k) => lerp(lerp(a, c, k), lerp(c, b, k), k);
  const mixShape = (a, b, k) => ({ H: lerp(a.H, b.H, k), W: lerp(a.W, b.W, k), f: lerp(a.f, b.f, k), px: lerp(a.px, b.px, k) });
  let width = 0, height = 0;

  // each inner scene has its own clock; it runs on while the story waits at the stop
  const clocks = { without: 0, with: 0 };
  function clock(t, live, reset) {
    if (reset || t < END_OF.scene1) clocks.without = live - (Math.min(t, END_OF.scene1) - START_OF.scene1);
    if (reset || t < END_OF.scene2) clocks.with = live - (Math.min(t, END_OF.scene2) - START_OF.scene2);
    return { ...clocks };
  }

  function draw(t, live, flow, at0 = clocks) {
    const u = {}; BEATS.forEach(([name]) => { u[name] = part(t, START_OF[name], END_OF[name]); });
    const fall = u.fall, run = ease(u.run), idle = Math.sin(live * 1.7);

    // 1 InnValley letters -> line
    const cubesOn = u.run < 0.05, close = ease(part(u.run, 0, 0.045));
    cubeMesh.visible = cubesOn;
    if (cubesOn) {
      cubes.forEach((c, i) => {
        const b = slow(part(u.build, c.late * 0.45, c.late * 0.45 + 0.55)), k = part(fall, 0.06 + c.wave * 0.42, 0.5 + c.wave * 0.42), f = ease(k), drop = fast(k);
        const gap = lerp(1, 0.84, ease(part(fall, 0.5, 1)));
        v3.set(lerp(lerp(c.from[0], c.home[0], b), c.line[0], f), lerp(lerp(c.from[1], c.home[1], b), c.line[1], drop), lerp(lerp(c.from[2], c.home[2], b), c.line[2], f) + bump(k) * c.lift);
        e3.set(c.spin[0] * (1 - b), c.spin[1] * (1 - b) + Math.PI * f * (c.late > 0.5 ? 1 : -1), 0); q.setFromEuler(e3); s3.set(lerp(gap, 1.02, close) * b, lerp(gap, THICK, close) * b, lerp(gap, 1, close) * b);
        cubeMesh.setMatrixAt(i, m4.compose(v3, q, s3));
      });
      cubeMesh.instanceMatrix.needsUpdate = true; paint(cubeMesh, COLOR.white);
    }

    // 2 the four brackets
    const arrive = pop(part(u.build, 0.35, 1)), f = ease(part(fall, 0.1, 0.85)), logoY = [6.275, -5.276];
    const reel = ease(part(u.reel, 0.05, 0.9)), swing = ease(part(u.fork, 0, 0.45)), rise = ease(part(u.fork, 0.02, 0.5));
    future1.bend(-ANGLE * swing, lerp(THICK * 0.9, 0.85, swing), 0.6); future2.bend(ANGLE * rise, THICK, 1);              // both open together, from one line into two

    // left end of the line; later it opens the claim of World Direct
    const open = ease(part(u.name, 0.42, 0.95)), light = ease(part(u.dee, 0.12, 0.75));
    {
      const k = ease(part(u.name, 0.3, 0.5)), c = { H: 11.6 * K, W: 9.6 * K, f: 0.78, px: 0 }, sh = mixShape(BRACKET, c, u.name > 0 ? 1 : 0), x0 = lerp(-HALF, -2, reel);
      if (u.name <= 0) L2.set({ ...sh, x: x0 - (1 - arrive) * 14, y: lerp(logoY[1], 0, f) + lerp(0, CY, reel), z: lerp(0.5, -2, part(u.reel, 0.5, 0.9)), color: COLOR.white, alpha: part(u.build, 0.2, 0.5) * (1 - part(u.reel, 0.75, 0.95)) });
      else L2.set({ ...sh, x: wx(182.4), y: wy(101), d: 0.1, color: COLOR.black, alpha: k * (1 - part(u.name, 0.96, 1)) });
      C2.set({ ...sh, x: lerp(wx(209), wx(580.9), open), y: wy(101), d: 0.1, turn: Math.PI, color: COLOR.black, alpha: u.name > 0 ? k * (1 - part(u.name, 0.96, 1)) : 0 });
    }

    // second left bracket -> START arrow
    const turn = ease(part(u.turn, 0.05, 1)), sink = ease(part(u.disc, 0, 0.35)), shut = ease(part(u.dee, 0.05, 0.4));
    L1.set({
      ...mixShape(BRACKET, ARROW, ease(part(u.turn, 0.2, 1))), W: lerp(lerp(BRACKET.W, ARROW.W, ease(part(u.turn, 0.2, 1))), 0.02, shut), x: curve(-HALF - (1 - arrive) * 14, -17, 0, turn), y: curve(lerp(logoY[0], 0, f), -17, CY + 22.35 * S, turn), z: lerp(lerp(0.5 - 1.1 * f, 0.5, part(u.turn, 0, 0.3)) + 5 * bump(u.turn), 0.53, u.disc),
      turn: -Math.PI / 2 * ease(part(u.turn, 0.15, 0.95)), d: lerp(1, 0.02, sink), color: new THREE.Color(COLOR.white).lerp(new THREE.Color(COLOR.hole), sink), side: sink > 0 ? COLOR.hole : undefined, alpha: part(u.build, 0.2, 0.5) * (1 - part(u.dee, 0.34, 0.42)),
    });
    const grown = pop(part(u.disc, 0.15, 0.9));
    const body = { x: 0, y: CY, r: R * (u.disc > 0 ? grown : 0), dee: ease(part(u.dee, 0.2, 0.72)), d: lerp(1.2, 0.05, part(u.name, 0.6, 1)) }, pour = ease(part(u.dee, 0, 0.5));
    disc.set({ ...body, color: COLOR.white, alpha: pour < 1 ? 1 : 0 });
    ink.set({ ...body, z: 0.535, color: COLOR.dark, alpha: pour > 0 ? 1 : 0 }); ink.mesh.material.uniforms.uSlant.value.set(TRIANGLE.W / TRIANGLE.H, CY); ink.mesh.material.uniforms.uCut.value.x = pour < 1 ? lerp(-1.5 * R, 1.5 * R, pour) : NONE;

    // START letters: out after the disc, away for the run, back again at the second start
    const shown = ease(part(u.words, 0.1, 1)) - ease(part(u.run, 0, 0.16)) + ease(part(u.back, 0.72, 1)) - ease(part(u.fork, 0, 0.18));
    {
      const x = lerp(sx(52), sx(81), ease(part(shown, 0, 0.45))), edge = lerp(sx(81), sx(250), ease(part(shown, 0.3, 1))), slide = -2.4 * (1 - ease(part(shown, 0.3, 1)));
      startBar.scale.set(2.594 * S, 90 * S, 0.7); startBar.position.set(x, sy(45), 0.5 - 0.35 - 1.3 * (1 - part(shown, 0.3, 0.45))); paint(startBar, COLOR.white, part(shown, 0.02, 0.12));
      startWords.forEach(m => { m.position.set(slide, 0, 0.5); paint(m, COLOR.white, shown > 0.3 ? 1 : 0); m.material.uniforms.uCut.value.set(edge, sx(83), -NONE, NONE); });
    }

    // 3 the line to 2036, the way back, and the second line
    const pulse = FUTURE * run, home = ease(part(u.back, 0.18, 0.95)), again = ease(part(u.fork, 0.1, 0.98));
    const tipA = lerp(lerp(HALF, TIP, run), 9.4, home), tipB = lerp(9.4, TIP, again), lineGone = u.run < 0.05 ? 0 : 1;
    rod(past, lerp(-HALF + 1, 0, reel), 0.6, 0, COLOR.white, THICK, lineGone * (1 - part(u.reel, 0.55, 0.72)));
    rod(lineA, 0, u.fork > 0 ? 0 : Math.max(0, tipA - 0.9), 0, COLOR.white, THICK, lineGone);
    const greyOn = part(u.back, 0.05, 0.12);
    future1.show(FUTURE * (1 - reel), COLOR.greyLine, greyOn * (1 - part(u.reel, 0.55, 0.72)), -0.3);
    future2.show(u.fork > 0 ? Math.min(tipB - 0.9, FUTURE) * (1 - reel) : 0, COLOR.white, (u.fork > 0 ? 1 : 0) * (1 - part(u.reel, 0.55, 0.72)), 0);
    const over = u.fork > 0 ? lerp(tipB - 0.9, FUTURE + 0.4, ease(part(u.tri2, 0, 0.5))) - FUTURE : 0, far = future2.on(FUTURE);                    // the last piece up to the arrow, a little past 2036
    rest2.scale.set(Math.max(1e-3, over), THICK, 1); rest2.position.set(far.x + over / 2 * Math.cos(far.a), far.y + over / 2 * Math.sin(far.a), 0); rest2.rotation.z = far.a; paint(rest2, COLOR.white, over > 0.01 && reel <= 0 ? 1 : 0);
    const stem = 8 * slow(part(u.disc, 0.3, 1)) * (1 - ease(part(u.reel, 0.3, 0.8))); today.scale.set(1.15, stem + 1e-3, 1.1); today.position.set(0, CY + R + 1.1 + stem / 2, 0); paint(today, COLOR.white, part(u.disc, 0.2, 0.3) * (1 - part(u.reel, 0.55, 0.72)));
    ticksA.forEach((m, i) => {
      const d = (i + 1) * YEAR, up = pop(part(pulse, d - 7, d - 0.5)), grey = part(home, 1 - (d + 2) / TIP, 1 - (d - 6) / TIP), at = future1.on(d), hide = part(reel, 1 - d / FUTURE + 0.001, 1 - d / FUTURE + 0.04);
      m.scale.set(0.8, (i === 9 ? 4.2 : 2.9) * up + 1e-3, 1.1); m.position.set(at.x, at.y, -0.05 - 0.1 * grey); m.rotation.z = at.a; paint(m, mix(COLOR.white, COLOR.greyLine, grey), up > 0.01 ? 1 - hide : 0);
    });
    ticksB.forEach((m, i) => {
      const d = (i + 1) * YEAR, up = u.fork > 0 ? pop(part(tipB, d - 2, d + 5)) : 0, at = future2.on(d), hide = part(reel, 1 - d / FUTURE + 0.001, 1 - d / FUTURE + 0.04);
      m.scale.set(0.8, (i === 9 ? 4.2 : 2.9) * up + 1e-3, 1.1); m.position.set(at.x, at.y, 0); m.rotation.z = at.a; paint(m, COLOR.white, up > 0.01 ? 1 - hide : 0);
    });

    // numbers: above the line while they run, under the line when the triangle takes their place
    const CAP = 6, off = 1 - part(u.reel, 0, 0.35), drop1 = ease(part(u.tri1, 0, 0.36)), drop2 = ease(part(u.tri2, 0, 0.36));
    write(tagNow, 0, 0, 3.4 + CAP / 2 + (CURVED ? 0 : 1.3 * rise), CAP * lerp(0.6, 1, slow(part(u.words, 0, 0.6))), COLOR.white, part(u.words, 0, 0.4) * off);
    const back = u.back > 0.12 && u.fork <= 0, year = back ? lerp(10, 0, home) : u.fork > 0 ? tipB / YEAR : pulse / YEAR, runX = back ? Math.max(0, tipA - 5) : pulse;
    const runA = u.run > 0.02 && u.tri1 <= 0, runB = u.fork > 0.1 && u.tri2 <= 0, spotB = future2.on(Math.min(tipB, FUTURE));
    write(tagRun, Math.floor(year + 0.001), runB ? spotB.x : runX, runB ? spotB.y + 4.6 + CAP / 2 : 4.6 + CAP / 2, CAP, COLOR.white, runB ? part(tipB, 17, 24) : runA ? part(pulse, 17, 24) : back ? part(tipA, 22, 30) * (1 - part(tipA, FUTURE - 27, FUTURE - 20)) : 0);
    const a1 = future1.on(FUTURE), b1 = future2.on(FUTURE), greyed = ease(part(u.back, 0, 0.3));
    write(tagA, 10, a1.x, a1.y + lerp(4.6 + CAP / 2, -4.4 - CAP / 2, drop1), CAP, mix(COLOR.white, COLOR.grey, greyed), u.tri1 > 0 ? off * Math.abs(2 * clamp(drop1) - 1) : 0);
    write(tagB, 10, b1.x, b1.y + lerp(4.6 + CAP / 2, -4.4 - CAP / 2, drop2), CAP, COLOR.white, u.tri2 > 0 ? off * Math.abs(2 * clamp(drop2) - 1) : 0);

    // 4 the two triangles
    const bob = 0.28 * idle, lift = 2.9;
    const place = (n, base, k) => {                                         // flight to its place in the W
      const e = ease(k), x1 = wx(n === 1 ? 38.5 : 68.1), y1 = wy(67.3); return { x: curve(base.x, n === 1 ? 40 : 46, x1, e), y: curve(base.y, n === 1 ? -2 : 3, y1, e), z: lerp(0.5, n === 1 ? 0.5 : 0.75, e) + 12 * bump(e) };
    };
    const form = (u1) => ({ ...mixShape(BRACKET, { ...TRIANGLE, f: 0.7 }, ease(part(u1, 0.1, 0.62))), f: lerp(0.7, 0, ease(part(u1, 0.5, 0.95))), turn: lerp(Math.PI, Math.PI / 2, ease(part(u1, 0.05, 0.6))) });
    const color = (u1, c) => new THREE.Color(COLOR.white).lerp(new THREE.Color(c), ease(part(u1, 0.42, 0.85)));
    const spotA = { x: a1.x, y: a1.y + lift + bob * (1 - greyed) }, spotT = { x: b1.x, y: b1.y + lift + bob }, flyA = part(t, START_OF.reel + 0.45, START_OF.land + 1.3), flyB = part(t, START_OF.reel + 0.62, START_OF.land + 1.6), returned = ease(part(t, START_OF.reel + 0.5, START_OF.land + 0.5));
    const still = part(u.name, 0.5, 0.95), thin = lerp(1.3, 0.05, still);
    if (u.tri1 <= 0) R1.set({ ...BRACKET, x: lerp(2.501, HALF, f) + (u.run > 0 ? tipA - HALF : 0) + (1 - arrive) * 14, y: lerp(logoY[0], 0, f), z: 0.5 - 1.1 * ease(part(fall, 0.6, 1)) + 4 * bump(f), turn: Math.PI, color: COLOR.white, alpha: part(u.build, 0.2, 0.5) });
    else {
      const k = ease(part(u.tri1, 0, 0.75)), at = place(1, { x: curve(TIP, TIP + 4, spotA.x, k), y: curve(0, 20, spotA.y, k) }, flyA), c = color(u.tri1, COLOR.light).lerp(new THREE.Color(COLOR.greyFill), greyed * (1 - returned));
      R1.set({ ...form(u.tri1), ...at, z: at.z + 3 * bump(k), d: thin, color: c, alpha: 1 - part(u.name, 0.9, 0.98) });
    }
    const B = { x: spotT.x, y: spotT.y }, A = { x: spotA.x, y: spotA.y };
    const frame = (edge, mesh, on, tone, off, wide = 0.62) => {             // the same triangle, a little bigger, right behind
      const o = wide * on * (1 - off), m = mesh.position, tall = o + o / Math.sin(Math.atan(TRIANGLE.W / TRIANGLE.H)), H = TRIANGLE.H + tall;
      edge.set({ H, W: TRIANGLE.W * H / TRIANGLE.H, f: 0, px: 0, x: m.x, y: m.y - (tall - o), z: m.z - 0.04, turn: mesh.rotation.z, d: 1.25 * (1 - off) + 0.01, color: tone, alpha: o > 0.01 ? 1 : 0 });
    };
    if (u.tri2 <= 0) {
      const at = u.fork > 0 ? future2.on(tipB) : { x: tipA, y: lerp(logoY[1], 0, f), a: 0 };
      R2.set({ ...BRACKET, x: (u.run > 0 ? at.x : HALF) + (1 - arrive) * 14, y: at.y, z: 0.55, turn: Math.PI - Math.PI * ease(part(u.back, 0.04, 0.2)) + Math.PI * ease(part(u.fork, 0, 0.16)) + at.a, color: COLOR.white, alpha: part(u.build, 0.2, 0.5) });
    } else {
      const k = ease(part(u.tri2, 0, 0.75)), tip = future2.on(TIP), at = place(2, { x: curve(tip.x, tip.x + 4, spotT.x, k), y: curve(tip.y, tip.y + 20, spotT.y, k) }, flyB);
      R2.set({ ...form(u.tri2), ...at, turn: form(u.tri2).turn + tip.a * (1 - k), z: at.z + 3 * bump(k), d: thin, color: color(u.tri2, COLOR.blue), alpha: 1 - part(u.name, 0.9, 0.98) });
    }
    {
      const k = ease(part(u.land, 0.82, 1)), p = facetGeometry.attributes.position, c = [106.7, 0]; [[59.1, 0], [106.7, 0], [82.9, 41.5]].forEach(([x, y], i) => p.setXYZ(i, wx(lerp(c[0], x, k)), wy(lerp(c[1], y, k)), 0.78)); p.needsUpdate = true;
      paint(facet, COLOR.dark, k > 0 ? 1 - part(u.name, 0.9, 0.98) : 0);
    }
    frame(E1, R1.mesh, u.tri1 > 0 ? ease(part(u.tri1, 0.82, 1)) : 0, new THREE.Color(COLOR.white).lerp(new THREE.Color(COLOR.greyEdge), greyed * (1 - returned)), ease(part(flyA, 0.55, 0.95)));
    frame(E2, R2.mesh, u.tri2 > 0 ? ease(part(u.tri2, 0.82, 1)) : 0, COLOR.white, ease(part(flyB, 0.55, 0.95)), lerp(1.05, 0.62, ease(u.in2) - ease(u.out2)));
    official.forEach((m, i) => paint(m, [COLOR.dark, COLOR.light, COLOR.blue, COLOR.dark][i], part(u.name, 0.82, 0.9)));

    // 5 camera
    const c = view(t, u, A, B), calm = 1 - Math.max(u.freeze * (1 - part(u.out2, 0, 0.2)), part(u.name, 0.6, 1)), yaw = rad(c.yaw + 0.7 * Math.sin(live * 0.45) * calm), pitch = rad(c.pitch + 0.45 * Math.sin(live * 0.36 + 1) * calm);
    const dist = c.w / (16 / 9) / 2 / Math.tan(rad(14)); camera.near = Math.max(0.2, dist - 60); camera.far = dist + 400; camera.updateProjectionMatrix();
    camera.position.set(c.x + dist * Math.sin(yaw) * Math.cos(pitch), c.y + dist * Math.sin(pitch), 0.5 + dist * Math.cos(yaw) * Math.cos(pitch)); camera.lookAt(c.x, c.y, 0.5); camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

    // 6 what is inside the triangles
    const first = c.p1 > 0 || (u.in1 > 0 && u.back < 0.4), now = first ? inside.without : inside.with, p = Math.max(c.p1, c.p2), frozen = first ? 0 : ease(u.freeze);
    const mixIn = first ? ease(part(u.in1, 0.02, 0.42)) * (1 - ease(part(u.back, 0.05, 0.35))) : ease(part(u.in2, 0.02, 0.42)) * (1 - ease(part(u.out2, 0.62, 1)));
    let spot = { x: 0, y: 0, s: 1 };
    if (mixIn > 0) {
      const name = first ? 'scene1' : 'scene2', time = clamp(t - START_OF[name], -2, END_OF[name] - START_OF[name]);      // the phone already rings during the flight
      const ring = now.update(time, live - (first ? at0.without : at0.with), frozen); if (now.button && u.out2 > 0 && p < 0.9995) now.button.visible = false;
      let look = { ...L.safe, x: 0.28, y: 0.02, r: 0.98 }; if (first) look = orb.mix(look, { ...L.danger, x: 0.28, y: 0, r: 1.08 }, ease(part(t - START_OF.scene1, 2.5, 3.6)));
      if (p < 0.9995) { const F = focusOf(first ? A : B), o = new THREE.Vector3(F.x, F.y, 0.5).project(camera); spot = { x: o.x, y: o.y, s: Math.pow(clamp(2 * TRIANGLE.W / c.w / 1.8), 0.8) }; }
      now.camera.updateProjectionMatrix(); now.camera.projectionMatrix.premultiply(new THREE.Matrix4().set(spot.s, 0, 0, spot.x, 0, spot.s, 0, spot.y, 0, 0, 1, 0, 0, 0, 0, 1)); now.camera.projectionMatrixInverse.copy(now.camera.projectionMatrix).invert();
      look.x = look.x * spot.s + spot.x * 16 / 9; look.y = look.y * spot.s + spot.y; look.r *= spot.s;
      look.beat = ring.phase || 0; look.grey = frozen; orb.draw(innerOrb, look, flow); now.scene.background = innerOrb.texture;
      if (p < 0.9995) { renderer.setRenderTarget(innerView); renderer.clear(); renderer.render(now.scene, now.camera); renderer.setRenderTarget(null); }
    }

    // 7 the green button comes out of the paused picture and becomes the green dot
    {
      const goal = { x: wx(156.1), y: wy(8.7), r: 8.7 * K }, rest = { x: B.x + TRIANGLE.W + 2.6, y: B.y + TRIANGLE.H - 0.4, r: 2.327 }, k = ease(part(u.out2, 0.1, 0.97)), fly = ease(part(u.land, 0.2, 0.92));
      let x = rest.x, y = rest.y, r = rest.r;
      if (u.out2 > 0 && u.out2 < 1) {
        now.camera.updateMatrixWorld(true); const a = now.anchor.clone().project(now.camera), up = now.anchor.clone().add(new THREE.Vector3(0, now.anchorRadius, 0)).project(now.camera), h = c.w * 9 / 16, near = 1 - (Math.max(1.6, R2.mesh.position.z + 0.8) - 0.5) / dist;      // near: the dot is a little closer to the camera than the triangle
        x = lerp(c.x + a.x * c.w / 2 * near, rest.x, k); y = lerp(c.y + a.y * h / 2 * near, rest.y, k); r = lerp(Math.abs(up.y - a.y) * h / 2 * near, rest.r, k);
      }
      if (u.out2 >= 1) { x = R2.mesh.position.x + TRIANGLE.W + 2.6; y = R2.mesh.position.y + TRIANGLE.H - 0.4; }
      if (fly > 0) { x = lerp(x, goal.x, fly); y = lerp(y, goal.y, fly) + 5 * bump(fly); r = goal.r; }
      dot.position.set(x, y, u.name > 0.5 ? 0.56 : lerp(Math.max(1.6, R2.mesh.position.z + 0.8), 1.6, part(fly, 0.5, 1))); dot.scale.setScalar(r); paint(dot, COLOR.lime, u.out2 > 0 ? part(u.out2, 0.0, 0.04) : 0); dot.renderOrder = 6; dot.material.transparent = true; dot.material.depthTest = u.out2 >= 1;
    }

    // 8 the name rises out of the line
    {
      const y0 = wy(70.6), grow = ease(part(u.name, 0.02, 0.4)), away = ease(part(u.name, 0.55, 0.85)), x0 = wx(183), x1 = wx(580.9);
      under.scale.set(Math.max(1e-3, lerp(x0, x1, grow) - lerp(x0, x1, away)), 0.7, 0.6); under.position.set((lerp(x0, x1, grow) + lerp(x0, x1, away)) / 2, y0, 0.2); paint(under, COLOR.black, u.name > 0.02 && away < 0.999 ? 1 : 0);
      word.forEach((m, i) => { const k = pop(part(u.name, 0.12 + i * 0.03, 0.42 + i * 0.03)); m.position.set(0, -13 * (1 - k), 0.5); m.scale.z = lerp(1, 0.05, still); paint(m, COLOR.black, u.name > 0.1 ? 1 : 0); m.material.uniforms.uCut.value.set(NONE, -NONE, k < 1 || u.name < 0.8 ? y0 + 0.3 : -NONE, NONE); });
      const edge = lerp(wx(209), wx(582), open) - 11 * K * (1 - part(u.name, 0.93, 1)); claim.forEach(m => { m.position.z = 0.5; paint(m, COLOR.black, u.name > 0.42 ? 1 : 0); m.material.uniforms.uCut.value.set(edge, -NONE, -NONE, NONE); });
      claimEnds.forEach(m => { m.position.z = 0.5; paint(m, COLOR.black, part(u.name, 0.94, 1)); });
    }

    // 9 draw
    const at = renderer.getDrawingBufferSize(new THREE.Vector2()); pane.material.uniforms.uRes.value.copy(at);
    if (p >= 0.9995) { renderer.setRenderTarget(null); renderer.clear(); renderer.render(now.scene, now.camera); return; }
    if (mixIn > 0) {
      const T = first ? R1.mesh.position : R2.mesh.position, g = pane.geometry.attributes.position; g.setXYZ(0, T.x, T.y, T.z + 0.02); g.setXYZ(1, T.x - TRIANGLE.W, T.y + TRIANGLE.H, T.z + 0.02); g.setXYZ(2, T.x + TRIANGLE.W, T.y + TRIANGLE.H, T.z + 0.02); g.needsUpdate = true;
      pane.material.uniforms.uMix.value = mixIn; pane.material.uniforms.uGrey.value = first ? ease(part(u.back, 0, 0.2)) : 0;
    }
    pane.visible = mixIn > 0.002;
    const look = glow(t); renderer.setRenderTarget(null); renderer.clear(); orb.draw(null, look, flow); renderer.render(scene, camera);
  }

  function size(w, h) { if (w === width && h === height) return; width = w; height = h; renderer.setSize(w, h, false); innerOrb.setSize(w, h); innerView.setSize(w, h); }
  // draw one picture of every part once, so nothing has to be prepared while the story runs
  function warm() { [0.8, 3, 5, 6, 9, 10.2, START_OF.in1 + 1, START_OF.scene1 + 1, END_OF.scene1, START_OF.out1 + 0.9, START_OF.fork + 1, START_OF.in2 + 1, END_OF.freeze, START_OF.out2 + 1, START_OF.land + 1, START_OF.dee + 1, START_OF.name + 1, total].forEach(t => { clock(t, t, true); draw(t, t, t); }); }
  return { draw, size, clock, warm, renderer, inside };
}

// how fast the light in the background flows: backwards on the way back, still at the pause
function flowSpeed(t) {
  const in_ = name => t > START_OF[name] && t < END_OF[name];
  if (in_('back')) return -2.6; if (t > START_OF.freeze + 0.1 && t <= END_OF.freeze + 0.15) return 0; if (in_('run') || in_('fork')) return 1.8;
  return 1;
}
