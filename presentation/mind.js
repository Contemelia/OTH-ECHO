// How the helper works: his heart flies out, bursts into small squares, and the squares build the network of our system.
// Painted on a picture of 480 x 270 small pixels that always fills the screen. Pure function of (k, live, from).
const MIND = { make(THREE, kit) {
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

  // ---------- the network ----------
  const N = [], add = (col, x, y, r, label, at) => { N.push({ col, x, y, r, label, at, end: x + r, key: label.join(' ') }); return N.length - 1; };
  const call = add(0, 160, 150, 19, ['Call'], 0.46);
  const seen = ['Family', 'Emergency', 'Money', 'Urgency', 'Courier', 'Secrecy'].map((t, i) => add(1, 216, 88 + 25 * i, 7, [t], 0.5 + 0.018 * i));
  const scam = add(2, 334, 150, 24, ['Scam'], 0.6);
  const acts = [['Takes over', 'the call'], ['Warns the', 'family'], ['Alerts the', 'police'], ['Saves the', 'evidence']].map((t, i) => add(3, 386, 96 + 36 * i, 7, t, 0.64 + 0.018 * i));
  N.forEach(n => { if (n.col === 1) n.end = n.x + 12 + wide(n.label[0], SMALL) + 3; });
  const HEAD = [['Listens', 160 - R(wide('Listens', BIG) / 2), 56, 0.46], ['Looks for', 209, 20, 0.5], ['scam', 209, 38, 0.53], ['patterns', 209, 56, 0.56], ['Decides', 334 - R(wide('Decides', BIG) / 2), 56, 0.6], ['Protects', 379, 56, 0.64]];
  const line = (a, b, stage, i) => { const A = N[a], B = N[b], y0 = A.y, x0 = A.end, pts = []; const d = Math.hypot(B.x - A.x, B.y - A.y), s = A.col === 1 ? [x0, y0] : [A.x + (B.x - A.x) / d * A.r, A.y + (B.y - A.y) / d * A.r];
    const L = Math.hypot(B.x - s[0], B.y - s[1]), e = [B.x - (B.x - s[0]) / L * B.r, B.y - (B.y - s[1]) / L * B.r], n = Math.ceil(Math.max(Math.abs(e[0] - s[0]), Math.abs(e[1] - s[1])));
    for (let j = 0; j <= n; j++) pts.push([R(mix(s[0], e[0], j / n)), R(mix(s[1], e[1], j / n))]); return { pts, stage, late: i, from: A, to: B }; };
  const LINES = [...seen.map((n, i) => line(call, n, 0, (i * 5 % 6) / 6)), ...seen.map((n, i) => line(n, scam, 1, (i * 5 % 6) / 6)), ...acts.map((n, i) => line(scam, n, 2, i / 4))];
  const CELLS = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const l = Math.hypot(x, y), core = l < 2.3; if (core || (l > 3.4 && l < 4.5)) CELLS.push({ x, y, l, color: l < 0.5 ? C.white : core ? C.lime : C.light }); }
  const BITS = []; N.forEach((n, q) => { const m = n.r > 10 ? 26 : 13; for (let j = 0; j < m; j++) { const a = j / m * 6.2832, i = BITS.length, o = CELLS[i * 7 % CELLS.length], w = Math.floor(i / CELLS.length); BITS.push({ n, a, i, bend: (rnd(i) - 0.5) * 90, late: rnd(i + 400) * 0.05, ox: o.x + (w % 2 ? 0.25 : -0.25), oy: o.y + (w > 1 ? 0.25 : -0.25), color: o.color === C.white ? C.lime : rnd(i + 900) < 0.3 ? C.blue : o.color }); } });

  // a wave runs through the three stages; the next one starts before the last one is through
  const CYCLE = 1.8, RUN = 2.7, when = [[0.05, 0.5], [0.85, 0.5], [1.75, 0.5]];
  const hit = (n, time) => { const t0 = n.col === 0 ? 0 : n.col === 1 ? when[0][0] + when[0][1] + 0.16 : n.col === 2 ? when[1][0] + when[1][1] + 0.2 : when[2][0] + when[2][1] + 0.1, t = time - t0; return t < 0 ? ease(span(t, -0.12, 0)) : 1 - ease(span(t, 0.25, 0.95)); };

  const heart = (x, y, c, beat, a = 1, back = 1) => {                   // the squares of his heart, c = size of one square with its gap; back 0 to 1: dark round ground
    x = R(x); y = R(y); c = R(c); const gap = Math.max(1, R(c / 6)), s = c - gap; disc(x, y, c * 6.3 + 2 * beat, C.lime, 0.16 * a * back); disc(x, y, c * 5.6 + beat, C.lime, 0.3 * a * back); disc(x, y, c * 5 * back, '#001f33', a);
    g.globalAlpha = a; CELLS.forEach(o => { g.fillStyle = o.color; g.fillRect(x + o.x * c - (s >> 1), y + o.y * c - (s >> 1), s, s); }); g.globalAlpha = 1; };

  const lit = t => t < -0.1 ? 0 : t < 0 ? ease(span(t, -0.1, 0)) : mix(1, 0.6, ease(span(t, 0.35, 1)));      // a flash when the word is spoken, then it stays lit
  const VOICE = { scammer: '#ff4148', maria: '#C4E2FA', guardian: C.lime, ai: C.lime };
  function phone(x, y, heard, live) {                                       // the call itself, in place of the first point
    const s = out(span(heard.time, 0, 0.35)), w = R(21 * s), h = R(36 * s), c = VOICE[heard.who]; if (w < 3) return; const box = (a, b, d, e, f) => { g.fillStyle = f; g.fillRect(x - a + 2, y - b, 2 * a - 4, 2 * b); g.fillRect(x - a, y - b + 2, 2 * a, 2 * b - 4); };
    g.globalAlpha = 0.35 + 0.4 * heard.level; box(w + 3, h + 3, 0, 0, c); g.globalAlpha = 1; box(w, h, 0, 0, C.light); box(w - 2, h - 2, 0, 0, '#001f33'); if (s < 0.9) return;
    text('Call', x - R(wide('Call', SMALL) / 2), y - 27, C.white, SMALL); g.fillStyle = c;
    for (let i = -4; i <= 4; i++) { const b = 2 + R((0.35 + 0.65 * Math.abs(Math.sin(live * 9 + i * 2.1))) * heard.level * (17 - 2.2 * Math.abs(i))); g.fillRect(x + i * 4 - 1, y + 2 - b, 2, 2 * b); }
    disc(x, y + 26, 5, heard.who === 'scammer' || heard.who === 'maria' ? '#d6252b' : C.lime); }

  function update(k, live, from) {
    g.clearRect(0, 0, W, H);
    const v = from.view || { x: kit.x0 + kit.width / 2, y: kit.y0 + kit.height / 2, w: kit.width }, px = W / v.w, fx = R(W / 2 + (from.x - v.x) * px), fy = R(H / 2 - (from.y - v.y) * px), fr = 2.6 * px;
    const beat = 0.5 + 0.5 * Math.sin(live * 4.4), run = ease(span(k, 0.76, 0.86)), heard = k >= 1 && from.heard || null, since = key => heard && key in heard.at ? heard.time - heard.at[key] : -9, waves = heard ? [] : [0, 1].map(i => (live + i * CYCLE) % (2 * CYCLE)).filter(t => t < RUN + 0.9);

    // 1 lines, and the ones that carry a signal glow
    const tie = ease(span(k, 0.66, 0.8)), x1 = N[call].x - N[call].r - 2, x0 = fx + 14;
    g.fillStyle = C.lime; for (let x = x0; x < mix(x0, x1, tie); x += 4) g.fillRect(x, R(mix(fy, N[call].y, (x - x0) / Math.max(1, x1 - x0))), 2, 2);
    const runs = [];
    LINES.forEach((l, i) => {
      const grow = ease(span(k, [0.56, 0.64, 0.68][l.stage] + l.late * 0.04, [0.7, 0.76, 0.8][l.stage] + l.late * 0.04)), n = Math.floor(grow * l.pts.length); if (!n) return;
      let glow = 0; waves.forEach(t => { const s = span(t, when[l.stage][0] + l.late * 0.16, when[l.stage][0] + l.late * 0.16 + when[l.stage][1]); if (s > 0) glow = Math.max(glow, s < 1 ? ease(span(s, 0, 0.3)) : 1 - ease(span(t, when[l.stage][0] + l.late * 0.16 + when[l.stage][1], when[l.stage][0] + l.late * 0.16 + when[l.stage][1] + 0.5))); if (s > 0 && s < 1) runs.push([l, s]); });
      if (heard) { const q = since(l.stage === 1 ? l.from.key : l.to.key) - (l.stage === 1 ? 0.7 : 0), s = span(q, -0.55, 0); if (s > 0) glow = lit(q + 0.45); if (s > 0 && s < 1) runs.push([l, s]); }      // the call is playing: the signals follow the words
      g.fillStyle = C.light; for (let j = 0; j < n; j++) g.fillRect(l.pts[j][0], l.pts[j][1], 2, 2);
      if (glow * run > 0) { g.globalAlpha = glow * run; g.fillStyle = l.stage === 2 ? C.lime : C.blue; for (let j = 0; j < n; j++) g.fillRect(l.pts[j][0], l.pts[j][1], 2, 2); g.globalAlpha = 1; }
    });
    runs.forEach(([l, s]) => { const at = q => l.pts[clamp(R(q * (l.pts.length - 1)), 0, l.pts.length - 1)]; [2, 1, 0].forEach(q => { const p = at(clamp(s - q * 0.09)); square(p[0] + 1, p[1] + 1, 5 - q, C.dark, run * (1 - q * 0.3)); square(p[0] + 1, p[1] + 1, 3 - q, C.lime, run); }); });

    // 2 points and labels
    N.forEach(n => {
      const s = out(span(k, n.at, n.at + 0.1)), big = n.r > 10; if (s <= 0) return; let h = 0; waves.forEach(t => { h = Math.max(h, hit(n, t)); }); if (heard) h = n.col === 0 ? heard.level : Math.max(lit(since(n.key)), n === N[scam] ? 0.09 * N.filter(m => m.col === 1 && since(m.key) > 0.6).length : 0); h *= run;
      disc(n.x, n.y, n.r + (big ? 7 : 5) * h, C.lime, 0.5 * h);
      const r = n.r * s; disc(n.x, n.y, r, C.dark); disc(n.x, n.y, r - 2, C.white);
      if (big) { disc(n.x, n.y, r - 4, C.blue); disc(n.x, n.y, r - 4, C.dark, h); } else { disc(n.x, n.y, r - 3, C.blue); disc(n.x, n.y, r - 3, C.lime, h); }
      const t = span(k, n.at + 0.04, n.at + 0.16); if (t <= 0) return;
      if (big) text(n.label[0], n.x - R(wide(n.label[0], SMALL) / 2), n.y - 5, C.white, SMALL, t);
      else n.label.forEach((w, i) => text(w, n.x + 12, n.y - (n.label.length > 1 ? 12 : 5) + 13 * i, C.dark, SMALL, t));
    });
    if (heard) phone(N[call].x, N[call].y, heard, live);
    HEAD.forEach(([t, x, y, at]) => { const a = span(k, at, at + 0.14); if (a > 0) text(t, x, y, C.blue, BIG, a); });

    // 3 the heart flies out, grows and comes apart; a small core stays in the chest
    const go = ease(span(k, 0.05, 0.25)), hx = mix(fx, 262, go), hy = mix(fy, 138, go) - 10 * Math.sin(Math.PI * go), size = mix(5, 11, ease(span(k, 0.06, 0.25))), apart = span(k, 0.28, 0.33);
    const badge = ease(span(k, 0.44, 0.54)); if (badge > 0) { disc(fx, fy, 11 + beat, C.lime, 0.28 * badge); disc(fx, fy, 8, '#001f33', badge); disc(fx, fy, 5, C.lime, badge); square(fx, fy, 4, C.white, badge); }
    if (k > 0.04 && apart < 1) heart(hx, hy, size, beat * (1 - go), k > 0.28 ? 0 : 1, 1);
    if (k > 0.28) { disc(R(hx), R(hy), 55 * (1 - ease(apart)), '#001f33'); BITS.forEach(b => {
      const t = ease(span(k, 0.28 + b.late, b.n.at + 0.05 + b.late * 0.5)), gone = 1 - span(k, b.n.at + 0.06, b.n.at + 0.12); if (gone <= 0) return;
      const sx = R(hx) + b.ox * 11, sy = R(hy) + b.oy * 11, ex = b.n.x + Math.cos(b.a) * (b.n.r - 1), ey = b.n.y + Math.sin(b.a) * (b.n.r - 1), q = Math.sin(Math.PI * t) * b.bend, l = Math.hypot(ex - sx, ey - sy) || 1;
      square(mix(sx, ex, t) - (ey - sy) / l * q, mix(sy, ey, t) + (ex - sx) / l * q, mix(6, 2.6, t), b.color, gone); }); }
    tex.needsUpdate = true;
  }
  return { scene, update };
} };
