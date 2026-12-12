// The end of the story: the parts of the flowchart fly into Guardian's heart, then he protects the whole village.
// Painted on a picture of 480 x 270 small pixels that always fills the screen. Pure function of (k, live, from).
const ENDING = { make(THREE, kit) {
  const C = { dark: '#003A5D', blue: '#006EAD', light: '#6EA1CF', lime: '#AFCA0B', white: '#FFFFFF' }, W = 480, H = 270;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, span = (k, a, b) => clamp((k - a) / (b - a));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10), out = t => 1 - Math.pow(1 - t, 3), R = Math.round, rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const scene = new THREE.Scene(), page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { img: { value: tex } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D img; void main(){ gl_FragColor = texture2D(img, u); }' }));
  page.frustumCulled = false; scene.add(page);

  // ---------- letters: the square 5 x 7 letters of the film, drawn with strokes of two small pixels ----------
  const F = {
    A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', C: '.###.|#...#|#....|#....|#....|#...#|.###.', D: '####.|#...#|#...#|#...#|#...#|#...#|####.', E: '#####|#....|#....|####.|#....|#....|#####', F: '#####|#....|#....|####.|#....|#....|#....', I: '###|.#.|.#.|.#.|.#.|.#.|###', L: '#....|#....|#....|#....|#....|#....|#####',
    M: '#.....#|##...##|#.#.#.#|#..#..#|#.....#|#.....#|#.....#', P: '####.|#...#|#...#|####.|#....|#....|#....', S: '.####|#....|#....|.###.|....#|....#|####.', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..', U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', W: '#.....#|#.....#|#..#..#|#..#..#|#..#..#|#..#..#|.##.##.',
    a: '.....|.....|.###.|....#|.####|#...#|.####', c: '.....|.....|.###.|#....|#....|#...#|.###.', d: '....#|....#|.####|#...#|#...#|#...#|.####', e: '.....|.....|.###.|#...#|#####|#....|.###.', f: '..##|.#..|###.|.#..|.#..|.#..|.#..', g: '.....|.....|.####|#...#|#...#|.####|....#|.###.',
    h: '#....|#....|#.##.|##..#|#...#|#...#|#...#', i: '#|.|#|#|#|#|#', k: '#...|#...|#..#|#.#.|##..|#.#.|#..#', l: '#|#|#|#|#|#|#', m: '.......|.......|######.|#..#..#|#..#..#|#..#..#|#..#..#', n: '.....|.....|#.##.|##..#|#...#|#...#|#...#', o: '.....|.....|.###.|#...#|#...#|#...#|.###.',
    p: '.....|.....|####.|#...#|#...#|####.|#....|#....', r: '....|....|#.##|##..|#...|#...|#...', s: '.....|.....|.####|#....|.###.|....#|####.', t: '.#..|.#..|####|.#..|.#..|.#..|..##', u: '.....|.....|#...#|#...#|#...#|#..##|.##.#', v: '.....|.....|#...#|#...#|#...#|.#.#.|..#..', y: '.....|.....|#...#|#...#|#...#|.####|....#|.###.', ' ': '..' };
  Object.keys(F).forEach(q => { F[q] = F[q].split('|'); });
  const BIG = { col: (q, n) => q === 't' || q === 'f' ? [1, 2, 1, 2] : n === 7 ? [2, 1, 1, 2, 1, 1, 2] : [2, 1, 2, 1, 2].slice(0, n), row: [2, 2, 2, 2, 2, 2, 2, 2], gap: 2, fat: 0 };
  const SMALL = { col: (q, n) => Array(n).fill(1), row: [1, 2, 1, 2, 1, 2, 1, 1], gap: 2, fat: 1 };
  const wide = (t, S) => [...t].reduce((n, q) => n + S.col(q, F[q][0].length).reduce((a, b) => a + b, 0) + S.fat + S.gap, -S.gap);
  // k 0 to 1: the letters arrive one after the other, each slides up a little
  const text = (t, x, y, color, S, k = 1) => { const n = t.length; [...t].forEach((q, i) => { const m = F[q], col = S.col(q, m[0].length), a = k >= 1 ? 1 : ease(span(k, i / n * 0.6, i / n * 0.6 + 0.4));
    if (a > 0) { g.globalAlpha = a; g.fillStyle = color; let b = y + R((1 - a) * 4); m.forEach((row, j) => { let c = x; for (let z = 0; z < row.length; z++) { if (row[z] === '#') g.fillRect(c, b, col[z] + S.fat, S.row[j]); c += col[z]; } b += S.row[j]; }); }
    x += col.reduce((u, v) => u + v, 0) + S.fat + S.gap; }); g.globalAlpha = 1; };
  const disc = (x, y, r, color, a = 1) => { if (r < 0.5 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; for (let j = -Math.ceil(r); j < Math.ceil(r); j++) { const h = R(Math.sqrt(Math.max(0, r * r - (j + 0.5) * (j + 0.5)))); if (h) g.fillRect(x - h, y + j, 2 * h, 1); } g.globalAlpha = 1; };
  const square = (x, y, s, color, a = 1) => { s = R(s); if (s < 1 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; g.fillRect(R(x - s / 2), R(y - s / 2), s, s); g.globalAlpha = 1; };

  const CELLS = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const l = Math.hypot(x, y), core = l < 2.3; if (core || (l > 3.4 && l < 4.5)) CELLS.push({ x, y, l, color: l < 0.5 ? C.white : core ? C.lime : C.light }); }
  const heart = (x, y, c, beat, a = 1, back = 1) => {                   // the squares of his heart, c = size of one square with its gap; back 0 to 1: dark round ground
    x = R(x); y = R(y); c = R(c); const gap = Math.max(1, R(c / 6)), s = c - gap; disc(x, y, c * 6.3 + 2 * beat, C.lime, 0.16 * a * back); disc(x, y, c * 5.6 + beat, C.lime, 0.3 * a * back); disc(x, y, c * 5 * back, '#001f33', a);
    g.globalAlpha = a; CELLS.forEach(o => { g.fillStyle = o.color; g.fillRect(x + o.x * c - (s >> 1), y + o.y * c - (s >> 1), s, s); }); g.globalAlpha = 1; };


  F['9'] = '.###.|#...#|#...#|.####|....#|#...#|.###.'.split('|'); F['%'] = '##..#|##..#|...#.|..#..|.#...|#..##|#..##'.split('|');
  const RED = '#ff4148', box = (x, y, w, h, color, a = 1) => { w = R(w); h = R(h); if (w < 1 || h < 1 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; g.fillRect(R(x), R(y), w, h); g.globalAlpha = 1; };
  const ring = (x, y, r, color, a) => { if (a <= 0) return; const n = Math.ceil(r * 2.4); for (let i = 0; i < n; i++) { const v = i / n * 2 * Math.PI; square(x + Math.cos(v) * r, y + Math.sin(v) * r, 2, color, a); } };
  const bend = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]];

  // ---------- part 1: the boxes of the flowchart, in the order of the flow ----------
  const wideBox = wide('Emergency', SMALL) + 16, BOXES = ['Family', 'Emergency', 'Money', 'Courier', 'Secrecy'].map((t, i) => ({ text: [t], x: 254, y: 48 + 25 * i, w: wideBox, h: 20, color: RED, ink: C.white }));
  BOXES.push({ text: ['Confidence', '99 %'], x: 396, y: 73, w: wide('Confidence', SMALL) + 18, h: 38, color: C.blue, ink: C.white }, { text: ['Takes over'], x: 396, y: 136, w: wide('Takes over', SMALL) + 18, h: 24, color: C.lime, ink: C.dark });
  const SHOW = i => 0.015 + 0.016 * i, FLY = i => 0.17 + 0.03 * i, TRIP = 0.1;
  const label = (b, x, y, a) => { if (a <= 0) return; const n = b.text.length; b.text.forEach((t, j) => { const w = wide(t, SMALL); if (a >= 1) text(t, R(x - w / 2), R(y - (n > 1 ? 13 : 5) + 15 * j), b.ink, SMALL); }); };
  const card = (b, x, y, s) => { const w = b.w * s, h = b.h * s; if (w < 3) return; box(x - w / 2 + 2, y - h / 2, w - 4, h, b.color); box(x - w / 2, y - h / 2 + 2, w, h - 4, b.color); };

  // ---------- part 2: a village on a snowy hill ----------
  const hill = x => R(243 + 4 * Math.sin(x / 37) + 2 * Math.sin(x / 15 + 1) + 34 * (1 - ease(span(x, 92, 158))));
  const HOUSES = [160, 207, 254, 305, 356, 403, 450].map((x, i) => ({ x, y: hill(x) + 3, church: i === 3, rx: i === 3 ? 27 : 22, ry: i === 3 ? 58 : 38, at: 0.6 + 0.055 * i }));
  const FIRS = [134, 183, 231, 279, 331, 380, 427, 474].map((x, i) => ({ x, y: hill(x) + 2, h: 15 + (i * 5) % 7 }));
  const fir = (x, y, h) => { for (let j = 0; j < h; j++) { const tier = j % 5, half = 1 + Math.floor(j / 5) * 1.3 + tier * 0.8; box(x - half, y - h + j - 2, 2 * half, 1, '#1d5a52'); if (tier === 0) box(x - half, y - h + j - 2, 2 * half, 1, C.white); } box(x - 1, y - 2, 2, 3, '#4e2d19'); };
  const glass = (x, y, w, h, on) => { box(x - 1, y - 1, w + 2, h + 2, '#4e2d19'); box(x, y, w, h, '#2f4a60'); box(x, y, w, h, '#ffc63a', on); };
  function hut(x, y, on) {                                                   // plaster below, dark wood with a balcony above, a wide roof with snow
    box(x + 7, y - 33, 4, 8, '#8a5a44'); box(x + 6, y - 34, 6, 2, C.white); box(x - 14, y - 12, 28, 12, '#f6f0e4'); box(x - 14, y - 22, 28, 10, '#8a5430'); for (let i = -13; i < 14; i += 4) box(x + i, y - 22, 1, 10, '#74431f');
    for (let j = 0; j < 9; j++) { const half = 4 + j * 1.75; box(x - half - 1, y - 31 + j, 2 * half + 2, 1, '#7ba7c9'); box(x - half, y - 31 + j, 2 * half, 1, j < 7 ? C.white : '#d5e8f6'); } box(x - 18, y - 22, 36, 1, '#4e2d19');
    glass(x - 9, y - 19, 5, 4, on); glass(x + 4, y - 19, 5, 4, on); box(x - 16, y - 13, 32, 2, '#4e2d19'); glass(x - 11, y - 8, 5, 4, on); glass(x + 6, y - 8, 5, 4, on); box(x - 2, y - 8, 5, 8, '#5d3518'); }
  function church(x, y, on) {
    box(x - 3, y - 17, 23, 17, '#f6f0e4'); for (let j = 0; j < 9; j++) { box(x - 4 + j * 0.4, y - 26 + j, 17 + j, 1, '#7ba7c9'); box(x - 3 + j * 0.4, y - 26 + j, 15 + j, 1, C.white); } box(x - 4, y - 17, 25, 1, '#4e2d19'); [3, 10].forEach(i => glass(x + i, y - 12, 3, 7, on));
    box(x - 15, y - 34, 13, 34, '#fbf7ee'); box(x - 16, y - 35, 15, 2, '#4e2d19'); for (let j = 0; j < 14; j++) { const half = 0.7 + j * 0.5; box(x - 8.5 - half, y - 49 + j, 2 * half, 1, '#a5302f'); } box(x - 9, y - 53, 1, 5, '#e0b23c'); box(x - 10, y - 52, 3, 1, '#e0b23c');
    glass(x - 11, y - 29, 5, 5, on); box(x - 11, y - 8, 5, 8, '#5d3518'); }
  function dome(h, dy, s, flash, green) {                                    // the same light-blue shield as over her chair
    if (s <= 0) return; const rx = h.rx * s, ry = h.ry * s, n = 90; g.globalAlpha = 0.18 + 0.22 * flash; g.fillStyle = flash > 0.02 ? '#c4e2fa' : '#9cc8ec';
    for (let j = 0; j < ry; j++) { const half = R(rx * Math.sqrt(Math.max(0, 1 - Math.pow(j / ry, 2)))); g.fillRect(h.x - half, R(h.y + dy - j), 2 * half, 1); } g.globalAlpha = 1;
    for (let i = 0; i <= n; i++) { const v = Math.PI * i / n, x = h.x - Math.cos(v) * rx, y = h.y + dy - Math.sin(v) * ry; square(x, y, 3, C.blue, 0.9); } for (let i = 0; i <= n; i++) { const v = Math.PI * i / n; square(h.x - Math.cos(v) * (rx - 1), h.y + dy - Math.sin(v) * (ry - 1), 1, '#dff0fc'); }
    if (green > 0) for (let i = 0; i <= n; i++) { const v = Math.PI * i / n; square(h.x - Math.cos(v) * rx, h.y + dy - Math.sin(v) * ry, 3, C.lime, green); } }

  const FIRST = 4.7, EVERY = 1.2, TURN = [4, 1, 6, 3, 0, 5, 2];               // after the beat: a scam call every 1.2 seconds, each time at another house
  function update(k, live, from) {
    g.clearRect(0, 0, W, H);
    const v = from.view || { x: kit.x0 + kit.width / 2, y: kit.y0 + kit.height / 2, w: kit.width }, px = W / v.w, fx = R(W / 2 + (from.x - v.x) * px), fy = R(H / 2 - (from.y - v.y) * px), beat = 0.5 + 0.5 * Math.sin(live * 4.4);
    const calls = []; if (k >= 1) { const n = Math.floor((live - FIRST) / EVERY); for (let i = Math.max(0, n - 2); i <= n; i++) calls.push({ i, h: HOUSES[TURN[i % 7]], t: live - FIRST - i * EVERY }); }
    const HIT = 0.95, flash = h => Math.max(0, ...calls.filter(c => c.h === h && c.t > HIT).map(c => 1 - ease(span(c.t, HIT, HIT + 0.45)))), answer = h => Math.max(0, ...calls.filter(c => c.h === h && c.t > 1.45).map(c => 1 - ease(span(c.t, 1.45, 1.95))));

    // the village comes up
    const up = ease(span(k, 0.34, 0.5)), dy = R((1 - up) * 96), wire = (h, i) => [[fx + 9, fy], [mix(fx, h.x, 0.5), fy - 26 - (h.x - fx) * 0.2], [h.x, h.y - h.ry]];
    if (up > 0) {
      FIRS.forEach(f => fir(f.x, f.y + dy, f.h));
      HOUSES.forEach((h, i) => { const on = ease(span(k, h.at, h.at + 0.05)); if (on > 0 && !h.church) for (let q = 0; q < 3; q++) { const p = (live * 0.3 + i * 0.37 + q / 3) % 1; square(h.x + 9 + Math.sin(p * 5 + i) * 2, h.y - 36 - p * 13, 2 + 2 * p, C.white, 0.75 * (1 - p) * on); } (h.church ? church : hut)(h.x, h.y + dy, on); });
      HOUSES.forEach(h => { const s = span(k, h.at, h.at + 0.07), pop = s <= 0 ? 0 : out(s) * (1 + 0.12 * Math.sin(Math.PI * s)); dome(h, dy, pop, Math.max(s > 0 ? 1 - ease(span(k, h.at + 0.03, h.at + 0.13)) : 0, flash(h)), answer(h)); });
      for (let x = 88; x < W; x++) { const y = hill(x) + dy; box(x, y, 1, H - y, '#eef6fd'); box(x, y, 1, 1, '#a9cdeb'); box(x, y + 9 + (x % 2), 1, H, '#d5e8f6'); box(x, y + 18 + (x % 2), 1, H, '#bcd9ee'); }
      // the lines to the houses and the pulses on them
      HOUSES.forEach((h, i) => { const p = wire(h, i), grow = ease(span(k, 0.44 + 0.02 * i, 0.56 + 0.04 * i)), n = R(Math.hypot(h.x - fx, h.y - fy) / 4.5); for (let j = 3; j <= n * grow; j++) { const q = bend(...p, j / n); square(q[0], q[1], 2, C.blue, 0.75); }
        const run = (s, size = 1) => { if (s <= 0 || s >= 1) return; [3, 2, 1, 0].forEach(q => { const z = bend(...p, clamp(s - 0.035 * q)); square(z[0], z[1], 7 - q, C.dark, 1 - q * 0.22); square(z[0], z[1], 5 - q, C.lime); }); };
        run(span(k, h.at - 0.1, h.at)); calls.filter(c => c.h === h).forEach(c => run(span(c.t, 1.0, 1.45))); });
    }

    // scam calls come in and break at the shield
    calls.forEach(c => { const a = [W + 12, 26 + 46 * rnd(c.i + 3)], b = [c.h.x + c.h.rx * 0.72, c.h.y - c.h.ry * 0.74], m = [mix(a[0], b[0], 0.45), Math.min(a[1], b[1]) - 4], s = c.t / HIT;
      if (s < 1) [4, 3, 2, 1, 0].forEach(q => { const z = bend(a, m, b, clamp(s - 0.04 * q)); square(z[0], z[1], 8 - q, '#7d1218', 0.9 - q * 0.18); square(z[0], z[1], 6 - q, RED, 1 - q * 0.16); });
      else { const t = c.t - HIT; if (t < 0.7) for (let q = 0; q < 16; q++) { const w = -2.2 + 2.6 * rnd(c.i * 20 + q), f = 24 + 46 * rnd(c.i * 31 + q); square(b[0] + Math.cos(w) * f * t, b[1] + Math.sin(w) * f * t + 70 * t * t, 4 - 3 * t, RED, 1 - ease(span(t, 0.35, 0.7))); } } });

    // his heart: every box that arrives and every answer sends a ring
    const arrive = BOXES.map((b, i) => FLY(i) + TRIP), glow = Math.max(0, ...arrive.map(a => k > a ? 1 - ease(span(k, a, a + 0.07)) : 0), ...calls.map(c => c.t > 1 ? 1 - ease(span(c.t, 1, 1.5)) : 0));
    arrive.forEach((a, i) => { const s = span(k, a, a + 0.1); if (s > 0 && s < 1) ring(fx, fy, 14 + 26 * out(s), BOXES[i].color, 1 - s); }); calls.forEach(c => { const s = span(c.t, 1, 1.6); if (s > 0 && s < 1) ring(fx, fy, 14 + 20 * out(s), C.lime, 1 - s); });
    if (k > 0.04) { disc(fx, fy, 26 + 6 * glow, C.lime, 0.4 * glow); heart(fx, fy, 5, beat * 0.6 + glow, 1, 1); }

    // the flowchart, and its boxes on the way to the heart
    const gone = i => ease(span(k, FLY(i), FLY(i) + 0.03)), seen = i => out(span(k, SHOW(i), SHOW(i) + 0.05));
    BOXES.forEach((b, i) => { if (i > 5) return; const a = Math.min(seen(i), seen(i < 5 ? 5 : 6)) * (1 - gone(i)), x0 = b.x + b.w / 2, to = BOXES[i < 5 ? 5 : 6], x1 = to.x - to.w / 2, xm = R((x0 + x1) / 2); if (a <= 0) return; if (i === 5) { box(b.x - 1, b.y + b.h / 2, 2, to.y - to.h / 2 - b.y - b.h / 2, C.dark, a); return; } box(x0, b.y - 1, xm - x0, 2, C.dark, a); box(xm - 1, Math.min(b.y, to.y) - 1, 2, Math.abs(b.y - to.y) + 2, C.dark, a); box(xm, to.y - 1, x1 - xm, 2, C.dark, a); });
    BOXES.forEach((b, i) => { const s = seen(i), p = ease(span(k, FLY(i), FLY(i) + TRIP)); if (s <= 0 || p >= 1) return; const c = [mix(b.x, fx, 0.5), Math.min(b.y, fy) - 46], at = q => bend([b.x, b.y], c, [fx, fy], q), z = at(p);
      if (p > 0.1) [4, 3, 2, 1].forEach(q => { const w = at(clamp(p - 0.05 * q)); square(w[0], w[1], 9 - q * 1.5, b.color, 0.55 - 0.1 * q); }); card(b, z[0], z[1], s * mix(1, 0.1, ease(span(p, 0, 0.75)))); if (p < 0.04 && s > 0.9) label(b, z[0], z[1], 1); });
    tex.needsUpdate = true;
  }
  return { scene, update };
} };
