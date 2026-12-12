// The end of the story: the name turns into the boxes of the flowchart, they fly into Guardian's heart, he protects the valley, light writes THANK YOU.
// Painted on a picture of 480 x 270 small pixels that always fills the screen. Pure function of (u, live, from).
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
  const SMALL = { col: (q, n) => Array(n).fill(1), row: [1, 2, 1, 2, 1, 2, 1, 1], gap: 2, fat: 1 };
  const wide = (t, S) => [...t].reduce((n, q) => n + S.col(q, F[q][0].length).reduce((a, b) => a + b, 0) + S.fat + S.gap, -S.gap);
  // k 0 to 1: the letters arrive one after the other, each slides up a little
  const text = (t, x, y, color, S, k = 1) => { const n = t.length; [...t].forEach((q, i) => { const m = F[q], col = S.col(q, m[0].length), a = k >= 1 ? 1 : ease(span(k, i / n * 0.6, i / n * 0.6 + 0.4));
    if (a > 0) { g.globalAlpha = a; g.fillStyle = color; let b = y + R((1 - a) * 4); m.forEach((row, j) => { let c = x; for (let z = 0; z < row.length; z++) { if (row[z] === '#') g.fillRect(c, b, col[z] + S.fat, S.row[j]); c += col[z]; } b += S.row[j]; }); }
    x += col.reduce((u, v) => u + v, 0) + S.fat + S.gap; }); g.globalAlpha = 1; };
  const disc = (x, y, r, color, a = 1) => { if (r < 0.5 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; for (let j = -Math.ceil(r); j < Math.ceil(r); j++) { const h = R(Math.sqrt(Math.max(0, r * r - (j + 0.5) * (j + 0.5)))); if (h) g.fillRect(x - h, y + j, 2 * h, 1); } g.globalAlpha = 1; };
  const square = (x, y, s, color, a = 1) => { s = R(s); if (s < 1 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; g.fillRect(R(x - s / 2), R(y - s / 2), s, s); g.globalAlpha = 1; };

  F['9'] = '.###.|#...#|#...#|.####|....#|#...#|.###.'.split('|'); F['%'] = '##..#|##..#|...#.|..#..|.#...|#..##|#..##'.split('|'); F['6'] = '.###.|#....|#....|####.|#...#|#...#|.###.'.split('|'); F.b = '#....|#....|####.|#...#|#...#|#...#|####.'.split('|');
  const RED = '#ff4148', box = (x, y, w, h, color, a = 1) => { w = R(w); h = R(h); if (w < 1 || h < 1 || a <= 0) return; g.globalAlpha = a; g.fillStyle = color; g.fillRect(R(x), R(y), w, h); g.globalAlpha = 1; };
  const ring = (x, y, r, color, a) => { if (a <= 0) return; const n = Math.ceil(r * 2.4); for (let i = 0; i < n; i++) { const v = i / n * 2 * Math.PI; square(x + Math.cos(v) * r, y + Math.sin(v) * r, 2, color, a); } };
  const bend = (a, c, b, t) => [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]];


  const smooth = t => t * t * (3 - 2 * t), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), tint = (a, b, t) => `rgb(${a.map((v, i) => R(mix(v, b[i], t))).join()})`, DARK = rgb(C.dark), BLUE = rgb(C.blue), LIME = rgb(C.lime);
  const OPEN = 3.45, GLIDE = 1.5, LIGHT = 1.75, THANKS = 2.7;                // seconds of the beats open, glide, mind and thanks

  // ---------- part 1: the name turns into the boxes of the flowchart, they fly into his heart in the order of the flow ----------
  const BOXES = ['Fake number', 'Cloned voice', 'Family', 'Courier', 'Money'].map((t, i) => ({ text: [t], x: 316, y: 85 + 25 * i, w: 94, h: 20, color: RED, ink: C.white, grid: [10, 2] }));
  BOXES.push({ text: ['Confidence', '96 %'], x: 422, y: 110, w: 86, h: 38, color: C.blue, ink: C.white, grid: [6, 3] }, { text: ['Takes over'], x: 422, y: 167, w: 86, h: 24, color: C.lime, ink: C.dark, grid: [6, 2] });
  const label = (b, k) => b.text.forEach((t, j) => text(t, R(b.x - wide(t, SMALL) / 2), R(b.y - (b.text.length > 1 ? 13 : 5) + 15 * j), b.ink, SMALL, k));
  const card = (x, y, w, h, color) => { w = R(w); h = R(h); const c = Math.min(2, w >> 2, h >> 2), l = R(x - w / 2), o = R(y - h / 2); box(l + c, o, w - 2 * c, h, color); box(l, o + c, w, h - 2 * c, color); };
  BOXES.forEach(b => { g.clearRect(0, 0, W, H); label(b, 1); b.words = document.createElement('canvas'); b.words.width = b.w; b.words.height = b.h; b.words.getContext('2d').drawImage(canvas, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 0, 0, b.w, b.h); });
  // every small square of the name becomes one tile of a box
  const tiles = b => { const [n, m] = b.grid, L = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = R(b.w * i / n), y = R(b.h * j / m); L.push({ x: b.x - b.w / 2 + x, y: b.y - b.h / 2 + y, w: R(b.w * (i + 1) / n) - x, h: R(b.h * (j + 1) / m) - y, color: rgb(b.color) }); } return L; };
  const N = kit.name, np = W / N.view.w, rows = (p, q) => p.y - q.y || p.x - q.x, pair = (A, B) => { const n = Math.max(A.length, B.length); return Array.from({ length: n }, (_, i) => ({ a: A[Math.floor(i * A.length / n)], b: B[Math.floor(i * B.length / n)] })); };
  const DOTS = N.cells.map(([x, y]) => ({ x: R(W / 2 + (N.x + x * N.cell - N.view.x) * np - 2), y: R(H / 2 - (N.y + y * N.cell - N.view.y) * np - 2) })).sort((p, q) => p.x - q.x), first = DOTS[0].x, last = DOTS[DOTS.length - 1].x;
  const RT = BOXES.slice(0, 5).flatMap(tiles).sort(rows), BT = BOXES.slice(5).flatMap(tiles).sort(rows), share = R(DOTS.length * RT.length / (RT.length + BT.length));
  const FLIGHTS = [...pair(DOTS.slice(0, share).sort(rows), RT), ...pair(DOTS.slice(share).sort(rows), BT)].map((m, i) => ({ ...m, at: 0.03 + 0.3 * (m.a.x - first) / (last - first) + 0.07 * rnd(i) })), FULL = 0.96;
  const FLY = i => 1.95 + 0.14 * i, TRIP = 0.62;
  const cubic = (a, b, c, d, t) => { const s = 1 - t; return [0, 1].map(i => a[i] * s * s * s + 3 * b[i] * s * s * t + 3 * c[i] * s * t * t + d[i] * t * t * t); };

  function boxes(T, fx, fy) {
    if (T < FULL) {                                                          // squares on their way from the letters to the boxes
      const way = FLIGHTS.map(m => ({ m, p: span(T, m.at, m.at + 0.55) })); way.filter(o => o.p >= 1).forEach(({ m }) => { g.fillStyle = tint(m.b.color, m.b.color, 0); g.fillRect(m.b.x, m.b.y, m.b.w, m.b.h); });
      BOXES.forEach(b => [-1, 1].forEach(i => [-1, 1].forEach(j => g.clearRect(b.x + i * b.w / 2 - (i > 0 ? 2 : 0), b.y + j * b.h / 2 - (j > 0 ? 2 : 0), 2, 2))));
      way.filter(o => o.p < 1).forEach(({ m, p }) => { const e = ease(p), q = ease(span(p, 0.35, 1)), w = mix(4, m.b.w, q), h = mix(4, m.b.h, q), x = mix(m.a.x + 2, m.b.x + m.b.w / 2, e), y = mix(m.a.y + 2, m.b.y + m.b.h / 2, e) - 7 * Math.sin(Math.PI * e); g.fillStyle = tint(DARK, m.b.color, smooth(span(p, 0.25, 0.8))); g.fillRect(R(x - w / 2), R(y - h / 2), R(w), R(h)); });
      return;
    }
    const a = Math.min(ease(span(T, 1.2, 1.45)), 1 - ease(span(T, 1.75, 1.95))), hub = BOXES[5], end = BOXES[6], xm = 371;   // the lines of the flowchart
    if (a > 0) { BOXES.slice(0, 5).forEach(b => box(b.x + b.w / 2, b.y - 1, xm - b.x - b.w / 2, 2, C.dark, a)); box(xm - 1, 84, 2, 102, C.dark, a); box(xm, hub.y - 1, hub.x - hub.w / 2 - xm, 2, C.dark, a); box(hub.x - 1, hub.y + hub.h / 2, 2, end.y - end.h / 2 - hub.y - hub.h / 2, C.dark, a); }
    for (let i = BOXES.length - 1; i >= 0; i--) { const b = BOXES[i], p = smooth(span(T, FLY(i), FLY(i) + TRIP)); if (p >= 1) continue;
      if (p <= 0) { card(b.x, b.y, b.w, b.h, b.color); label(b, span(T, FULL + 0.05 * i, FULL + 0.2 + 0.05 * i)); continue; }
      // over his shoulder into the open chest: small before it reaches him, the words shrink with the box
      const at = q => cubic([b.x, b.y], [fx + 130, Math.min(b.y, fy - 64)], [fx + 15, fy - 70], [fx, fy], q), z = at(p), k = smooth(span(p, 0, 0.42)), low = 1 - 0.5 * ease(span(p, 0.85, 1)), w = mix(b.w, 8, k) * low, h = mix(b.h, 8, k) * low;
      if (p > 0.3) [3, 2, 1].forEach(q => { const v = at(Math.max(0.3, p - 0.055 * q)); square(v[0], v[1], 8 - 1.6 * q, b.color, 0.6 - 0.15 * q); });
      card(z[0], z[1], w, h, b.color); if (k < 0.98) { g.globalAlpha = 1 - span(k, 0.7, 0.98); g.imageSmoothingEnabled = k > 0.01; g.drawImage(b.words, R(z[0] - w / 2), R(z[1] - h / 2), R(w), R(h)); g.globalAlpha = 1; } }
  }

  // ---------- part 2: the valley, a village on a snowy hill ----------
  const hill = x => R(243 + 4 * Math.sin(x / 37) + 2 * Math.sin(x / 15 + 1) + 34 * (1 - ease(span(x, 128, 196))));
  const HOUSES = [214, 261, 312, 363, 410, 457].map((x, i) => ({ x, y: hill(x) + 3, church: i === 2, rx: i === 2 ? 27 : 22, ry: i === 2 ? 58 : 38, at: 0.36 + 0.1 * i }));
  const FIRS = [190, 237, 284, 340, 386, 433, 477].map((x, i) => ({ x, y: hill(x) + 2, h: 15 + (i * 5) % 7 }));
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

  // ---------- part 3: light from the houses and from his heart writes THANK YOU into the sky, in the letters of his name ----------
  const SKY = { T: '#####|..#..|..#..|..#..|..#..|..#..|..#..|..#..', H: '#...#|#...#|#...#|#####|#...#|#...#|#...#|#...#', A: '.###.|#...#|#...#|#...#|#####|#...#|#...#|#...#', N: '#...#|##..#|##..#|#.#.#|#.#.#|#..##|#..##|#...#', K: '#...#|#..#.|#.#..|##...|##...|#.#..|#..#.|#...#', Y: '#...#|#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', O: '.###.|#...#|#...#|#...#|#...#|#...#|#...#|.###.', U: '#...#|#...#|#...#|#...#|#...#|#...#|#...#|.###.' }, CELL = 6, LIGHTS = [];
  { let x = 0; [...'THANK YOU'].forEach(q => { if (q === ' ') { x += 2; return; } SKY[q].split('|').forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') LIGHTS.push({ u: x + i, x: 168 + (x + i) * CELL, y: 18 + j * CELL }); })); x += 6; }); }
  LIGHTS.forEach((c, i) => { const h = HOUSES.reduce((a, b) => Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a), v = (0.2 + 0.6 * rnd(i + 5)) * Math.PI; c.from = i % 3 || c.u > 30 ? [h.x - Math.cos(v) * h.rx, h.y - Math.sin(v) * h.ry] : null; c.at = 0.3 + 0.8 * c.u / 48 + 0.25 * rnd(i + 9); c.r = [rnd(i + 70), rnd(i + 33), rnd(i + 51), 14 + 12 * rnd(i + 17)]; });
  function thanks(s, live, fx, fy) {
    const calm = ease(span(s, 2.2, THANKS));
    LIGHTS.forEach(c => { const p = span(s, c.at, c.at + 0.85); if (p <= 0) return;
      // light from the heart goes along his shoulder and passes beside his face
      if (p < 1) { const a = c.from || [fx, fy], b = [c.x + CELL / 2, c.y + CELL / 2], m = c.from ? [mix(a[0], b[0], 0.15), b[1] - c.r[3]] : [fx + 112, fy - 33], e = ease(p); [2, 1, 0].forEach(q => { const z = bend(a, m, b, clamp(e - 0.035 * q)), w = mix(2, CELL, span(e, 0.45, 0.95)) - q * 0.7; square(z[0], z[1], w + 2, C.blue, (0.3 - 0.1 * q) * (1 - span(e, 0.9, 1))); square(z[0], z[1], w, C.lime, 1 - 0.35 * q); }); return; }
      // lime when it lands, then dark blue; afterwards some squares turn a little lighter and a few glint
      const wave = 0.5 + 0.5 * Math.sin(live * 1.5 - c.u * 0.22 + c.r[0] * 2.2), t = (live * 0.32 + c.r[1]) % 1, glint = c.r[2] < 0.4 && t < 0.2 ? Math.sin(Math.PI * t / 0.2) : 0, base = DARK.map((v, i) => mix(v, BLUE[i], calm * wave * wave));
      g.fillStyle = tint(base, LIME, Math.max(1 - ease(span(s, c.at + 0.85, c.at + 1.2)), calm * glint)); g.fillRect(c.x, c.y, CELL, CELL); });
  }

  const FIRST = LIGHT + 0.5, EVERY = 1.2, TURN = [4, 1, 5, 2, 0, 3];          // after the beat: a scam call every 1.2 seconds, each time at another house
  function update(u, live, from) {
    g.clearRect(0, 0, W, H);
    const v = from.view, px = W / v.w, fx = R(W / 2 + (from.x - v.x) * px), fy = R(H / 2 - (from.y - v.y) * px), T = OPEN * u.open + GLIDE * u.glide + LIGHT * u.mind, s = THANKS * u.thanks, k = u.mind, HIT = 0.95;
    const calls = []; if (k >= 1) { const n = Math.floor((live - FIRST) / EVERY); for (let i = Math.max(0, n - 2); i <= n; i++) calls.push({ i, h: HOUSES[TURN[i % TURN.length]], t: live - FIRST - i * EVERY }); }
    const flash = h => Math.max(0, ...calls.filter(c => c.h === h && c.t > HIT).map(c => 1 - ease(span(c.t, HIT, HIT + 0.45)))), answer = h => Math.max(0, ...calls.filter(c => c.h === h && c.t > 1.45).map(c => 1 - ease(span(c.t, 1.45, 1.95)))), give = 0.5 * Math.sin(Math.PI * span(s, 0.2, 1.6));

    // the valley comes up while the camera moves back
    if (u.glide > 0) {
      const dy = R((1 - ease(u.glide)) * 96), lines = 1 - ease(span(s, 0, 0.5)), wire = h => [[fx, fy], [mix(fx, h.x, 0.45), fy - 34 - (h.x - fx) * 0.17], [h.x, h.y - h.ry]];
      FIRS.forEach(f => fir(f.x, f.y + dy, f.h));
      HOUSES.forEach((h, i) => { const on = ease(span(k, h.at, h.at + 0.12)); if (on > 0 && !h.church) for (let q = 0; q < 3; q++) { const p = (live * 0.3 + i * 0.37 + q / 3) % 1; square(h.x + 9 + Math.sin(p * 5 + i) * 2, h.y - 36 - p * 13, 2 + 2 * p, C.white, 0.75 * (1 - p) * on); } (h.church ? church : hut)(h.x, h.y + dy, on); });
      HOUSES.forEach(h => dome(h, dy, ease(span(k, h.at, h.at + 0.14)), Math.max(k > h.at ? 1 - ease(span(k, h.at + 0.05, h.at + 0.3)) : 0, flash(h), give), answer(h)));
      for (let x = 100; x < W; x++) { const y = hill(x) + dy; box(x, y, 1, H - y, '#eef6fd'); box(x, y, 1, 1, '#a9cdeb'); box(x, y + 9 + (x % 2), 1, H, '#d5e8f6'); box(x, y + 18 + (x % 2), 1, H, '#bcd9ee'); }
      // the light lines from his heart to the houses: lime on his body, blue in the sky
      if (lines > 0) HOUSES.forEach((h, i) => { const p = wire(h), grow = ease(span(k, 0.02 + 0.03 * i, 0.36 + 0.07 * i)), n = R(Math.hypot(h.x - fx, h.y - fy) / 4.2); for (let j = 0; j <= n * grow; j++) { const q = bend(...p, j / n); if (grow > 0 && Math.hypot(q[0] - fx, q[1] - fy) > 23) square(q[0], q[1], 2, q[0] < fx + 92 ? C.lime : C.blue, (q[0] < fx + 92 ? 1 : 0.75) * lines); }
        const run = t => { if (t <= 0 || t >= 1) return; [3, 2, 1, 0].forEach(q => { const z = bend(...p, clamp(t - 0.035 * q)); square(z[0], z[1], 7 - q, C.dark, (1 - q * 0.22) * lines); square(z[0], z[1], 5 - q, C.lime, lines); }); };
        run(span(k, h.at - 0.24, h.at + 0.02)); calls.filter(c => c.h === h).forEach(c => run(span(c.t, 1.0, 1.45))); });
    }

    // scam calls come in low over the roofs and break at the shield
    calls.forEach(c => { const a = [W + 12, 100 + 36 * rnd(c.i + 3)], b = [c.h.x + c.h.rx * 0.72, c.h.y - c.h.ry * 0.74], m = [mix(a[0], b[0], 0.45), Math.min(a[1], b[1]) - 4], t = c.t / HIT;
      if (t < 1) [4, 3, 2, 1, 0].forEach(q => { const z = bend(a, m, b, clamp(t - 0.04 * q)); square(z[0], z[1], 8 - q, '#7d1218', 0.9 - q * 0.18); square(z[0], z[1], 6 - q, RED, 1 - q * 0.16); });
      else { const r = c.t - HIT; if (r < 0.7) for (let q = 0; q < 16; q++) { const w = -2.2 + 2.6 * rnd(c.i * 20 + q), f = 24 + 46 * rnd(c.i * 31 + q); square(b[0] + Math.cos(w) * f * r, b[1] + Math.sin(w) * f * r + 70 * r * r, 4 - 3 * r, RED, 1 - ease(span(r, 0.35, 0.7))); } } });

    // his heart: every box that arrives and every answer sends a soft ring
    const beats = [...BOXES.map((b, i) => T - FLY(i) - TRIP), ...calls.map(c => c.t - 1), s - 0.3], shine = Math.max(0, ...beats.map(t => t > 0 ? ease(span(t, 0, 0.08)) * (1 - ease(span(t, 0.08, 0.5))) : 0));
    if (shine > 0) disc(fx, fy, 22 + 3 * shine, C.lime, 0.22 * shine); beats.forEach(t => { const r = span(t, 0, 0.6); if (r > 0 && r < 1) ring(fx, fy, 22 + 14 * out(r), C.lime, 0.8 * (1 - r)); });

    if (u.glide <= 0) boxes(T, fx, fy); if (s > 0) thanks(s, live, fx, fy);
    tex.needsUpdate = true;
  }
  return { scene, update };
} };
