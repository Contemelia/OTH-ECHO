/* NEWS: three pixel-art TV news reports that switch on above their date on the timeline. Pure function of (k, live, alpha). */
const NEWS = (() => {
  const W = 34, H = 21, D = 0.8, CW = 272, CH = 168, PB = 83;      // PB = lower edge of the picture
  const ITEMS = [
    { kind: 'door', date: '6 October 2026', place: 'Kufstein',
      head: ['78-year-old hands money', 'and jewellery to scammers'],
      text: ['They invented an accident of her grandson', 'and kept her on the phone.'],
      source: 'Reported by Tiroler Tageszeitung and 5min' },
    { kind: 'coins', date: '27 November 2025', place: 'Innsbruck',
      head: ['87-year-old hands her', 'gold coins to a stranger'],
      text: ['Callers said they were the police', 'and her daughter needed bail.'],
      source: 'Reported by MeinBezirk' },
    { kind: 'numbers', date: '2025', place: 'Austria',
      head: ['Shock calls in Austria', 'in one year'],
      text: ['Cases and losses in 2025,', 'counted by the Interior Ministry.'],
      source: 'Source: Austrian Interior Ministry, July 2026' }
  ];
  const F = {
    A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', B: '####.|#...#|#...#|####.|#...#|#...#|####.', C: '.###.|#...#|#....|#....|#....|#...#|.###.',
    E: '#####|#....|#....|####.|#....|#....|#####', I: '###|.#.|.#.|.#.|.#.|.#.|###', J: '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
    K: '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', M: '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N: '#...#|##..#|##..#|#.#.#|#..##|#..##|#...#',
    O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#', S: '.####|#....|#....|.###.|....#|....#|####.',
    T: '#####|..#..|..#..|..#..|..#..|..#..|..#..', W: '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
    a: '.....|.....|.###.|....#|.####|#...#|.####', b: '#....|#....|#.##.|##..#|#...#|#...#|####.', c: '.....|.....|.###.|#....|#....|#...#|.###.',
    d: '....#|....#|.##.#|#..##|#...#|#...#|.####', e: '.....|.....|.###.|#...#|#####|#....|.###.', f: '..##|.#..|####|.#..|.#..|.#..|.#..',
    g: '.....|.....|.####|#...#|#...#|.####|....#|.###.', h: '#....|#....|#.##.|##..#|#...#|#...#|#...#', i: '#|.|#|#|#|#|#', j: '..#|...|..#|..#|..#|..#|#.#|.#.',
    k: '#...|#...|#..#|#.#.|##..|#.#.|#..#', l: '#.|#.|#.|#.|#.|#.|.#', m: '.......|.......|#.##.#.|##.##.#|#..#..#|#..#..#|#..#..#', n: '.....|.....|#.##.|##..#|#...#|#...#|#...#',
    o: '.....|.....|.###.|#...#|#...#|#...#|.###.', p: '.....|.....|#.##.|##..#|#...#|####.|#....|#....', r: '....|....|#.##|##..|#...|#...|#...', s: '.....|.....|.####|#....|.###.|....#|####.',
    t: '.#..|.#..|###.|.#..|.#..|.#.#|..#.', u: '.....|.....|#...#|#...#|#...#|#..##|.##.#', v: '.....|.....|#...#|#...#|#...#|.#.#.|..#..', w: '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.',
    y: '.....|.....|#...#|#...#|#...#|.####|....#|.###.', z: '.....|.....|#####|...#.|..#..|.#...|#####',
    ' ': '..', ':': '.|.|#|.|#|.|.', '.': '.|.|.|.|.|.|#', ',': '..|..|..|..|..|.#|.#|#.', '-': '...|...|...|###|...|...|...',
    0: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.', 2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 5: '#####|#....|####.|....#|....#|#...#|.###.',
    6: '.###.|#....|####.|#...#|#...#|#...#|.###.', 7: '#####|....#|...#.|...#.|..#..|..#..|..#..', 8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.'
  };
  Object.keys(F).forEach((c) => { F[c] = F[c].split('|'); });
  const clamp = (x) => Math.min(1, Math.max(0, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const soft = (x) => x * x * x * (x * (x * 6 - 15) + 10), out = (x) => 1 - Math.pow(1 - x, 3), wave = (t) => 0.5 - 0.5 * Math.cos(t);
  const INK = '#00263F', GOLD = '#E9B949', GOLD_L = '#FFE3A0', GOLD_D = '#A8741F', WARM = '#FFD58A', SKIN = '#F0C9A6', SKIN_D = '#C9966F', HOOD = '#071521', RIM = '#3B6C93';

  function make(THREE, kit) {
    const C = Object.assign({ light: '#6EA1CF', blue: '#006EAD', dark: '#003A5D' }, (kit || {}).colors || {});
    const longOf = (t, s) => [...t].reduce((n, c) => n + F[c][0].length * s + (s > 1 ? s - 1 : 1), 0) - (s > 1 ? s - 1 : 1);
    const pen = (g) => {                                         // whole pixels only, no soft edges
      const o = {
        r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
        p(pts, c) {
          g.fillStyle = c; let a = 1e9, b = -1e9; pts.forEach((q) => { a = Math.min(a, q[1]); b = Math.max(b, q[1]); });
          for (let y = Math.floor(a); y < b; y++) {
            const xs = []; for (let i = 0; i < pts.length; i++) { const u = pts[i], v = pts[(i + 1) % pts.length], m = y + 0.5; if ((u[1] <= m) !== (v[1] <= m)) xs.push(u[0] + (m - u[1]) / (v[1] - u[1]) * (v[0] - u[0])); }
            xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]); g.fillRect(l, y, Math.max(1, Math.round(xs[i + 1]) - l), 1); }
          }
        },
        e(x, y, a, b, c) { g.fillStyle = c; for (let j = -Math.ceil(b); j <= b; j++) { const q = 1 - j * j / ((b + 0.3) * (b + 0.3)); if (q > 0) { const h = Math.round(a * Math.sqrt(q)); g.fillRect(Math.round(x) - h, Math.round(y) + j, 2 * h + 1, 1); } } },
        l(x0, y0, x1, y1, w, c) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) o.r(x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, c); },
        t(t, x, y, c, s = 1) { g.fillStyle = c; [...t].forEach((q) => { const m = F[q]; m.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i * s, y + j * s, s, s); }); x += m[0].length * s + (s > 1 ? s - 1 : 1); }); }
      };
      return o;
    };
    const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(pen(c.getContext('2d'))); return c; };
    const sky = (o, cols) => cols.forEach((c, i) => { const h = PB / cols.length, y = Math.round(i * h); o.r(0, y, CW, h + 1, c); if (i) for (let x = 0; x < CW; x += 2) o.r(x, y - 1, 1, 1, c); });
    const alps = (o, base, pts, c, snow, shade) => pts.forEach(([x, y, w]) => {
      o.p([[x - w, base], [x, y], [x + w, base]], c); o.p([[x, y], [x + w, base], [x + w * 0.25, base]], shade);
      const s = (base - y) * 0.36, q = w * 0.36; o.p([[x, y], [x + q, y + s], [x + q * 0.5, y + s * 0.75], [x + q * 0.1, y + s * 1.15], [x - q * 0.4, y + s * 0.7], [x - q, y + s]], snow);
    });

    const still = {
      door(o) {
        sky(o, ['#0A2A47', '#0F3A5E', '#175078', '#246A96', '#3F86B2']);
        [[70, 24], [92, 30], [20, 27], [48, 35], [116, 22], [8, 40]].forEach((q) => o.r(q[0], q[1], 1, 1, '#CFE4F5'));
        alps(o, 72, [[18, 38, 40], [62, 30, 44], [104, 42, 34]], '#2B628D', '#C9E0F2', '#1C4D75');
        o.r(0, 70, CW, 13, '#0B2E4A'); for (let i = 0; i < 9; i++) { const x = i * 16 - 4; o.p([[x, 72], [x + 5, 58 + (i * 5) % 7], [x + 10, 72]], '#0C3350'); }
        o.r(0, 74, CW, 9, '#123F62');
        // house: wall, wooden gable floor, balcony with flowers
        o.r(140, 16, 132, 60, '#D4E3F0'); o.r(140, 16, 132, 14, '#1F4562'); for (let x = 144; x < 272; x += 6) o.r(x, 16, 1, 14, '#17364F');
        o.r(134, 29, 138, 3, '#0F2C43'); o.r(140, 32, 132, 2, '#A9C5DD'); o.r(140, 34, 2, 42, '#F2F8FD'); o.r(140, 70, 132, 6, '#8FB0CC');
        for (let i = 0; i < 2; i++) { const x = 206 + i * 34; o.r(x - 7, 41, 6, 22, C.blue); o.r(x + 18, 41, 6, 22, C.blue); for (let y = 43; y < 62; y += 3) { o.r(x - 6, y, 4, 1, C.dark); o.r(x + 19, y, 4, 1, C.dark); }
          o.r(x - 1, 40, 19, 24, '#FFFFFF'); o.r(x + 1, 42, 15, 20, WARM); o.r(x + 1, 42, 15, 5, GOLD_L); o.r(x + 8, 42, 1, 20, '#FFFFFF'); o.r(x + 1, 51, 15, 1, '#FFFFFF');
          o.r(x - 2, 64, 21, 4, '#24506F'); for (let q = 0; q < 10; q++) o.r(x - 1 + q * 2, 62 + q % 2, 2, 2, q % 3 ? '#FFFFFF' : C.light); }
        o.r(159, 35, 36, 41, '#24506F'); o.r(162, 38, 30, 38, WARM); o.r(162, 38, 30, 9, GOLD_L); o.r(186, 38, 6, 38, '#1B4867'); o.r(188, 57, 2, 2, GOLD);
        o.r(155, 76, 44, 3, '#E6F0F8'); o.r(150, 79, 54, 4, '#A9C5DD');
        o.p([[150, 76], [156, 76], [150, 83], [96, 83]], '#4F6F7E'); o.r(149, 42, 5, 7, GOLD_L); o.r(148, 41, 7, 1, '#0F2C43'); o.r(148, 49, 7, 1, '#0F2C43');
      },
      coins(o) {
        sky(o, ['#0F3A5E', '#17527C', '#24709F', '#4A90BD', '#86B8DB']);
        alps(o, 66, [[30, 30, 46], [84, 20, 56], [140, 27, 50], [196, 18, 58], [250, 29, 46]], '#3C78A6', '#EAF4FC', '#29618D');
        const cs = ['#BFD8EC', '#6EA1CF', '#E6F0F8', '#4E8AB9', '#9CC1DF', '#D4E3F0', '#3B7CAD'];
        for (let i = 0; i < 18; i++) { const x = i * 16 - 4, h = 20 + (i * 7) % 9, y = 78 - h; o.r(x, y, 16, h, cs[i % 7]); o.p([[x - 1, y], [x + 8, y - 8], [x + 17, y]], i % 2 ? '#17486B' : '#1F5A84');
          for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) o.r(x + 3 + a * 4, y + 3 + b * 6, 2, 3, (i * 5 + a * 3 + b * 7) % 4 ? '#17486B' : WARM); }
        o.r(0, 76, CW, 7, '#1B6796'); for (let i = 0; i < 24; i++) o.r((i * 37) % 268, 77 + i % 5, 7, 1, '#4E94C2');
      },
      numbers(o) {
        o.r(0, 0, CW, PB, '#06263E'); for (let y = 2; y < PB; y += 6) for (let x = 4; x < CW; x += 6) o.r(x, y, 1, 1, '#0D3D5F');
        const M = [9.6, 47.5, 10.1, 47.4, 10.45, 47.55, 10.9, 47.45, 11.3, 47.42, 11.7, 47.58, 12.2, 47.68, 12.75, 47.65, 13.05, 47.5, 13, 47.8, 12.85, 48, 12.9, 48.2, 13.4, 48.4, 13.5, 48.55, 14.05, 48.62, 14.7, 48.6, 14.95, 48.8, 15.1, 49, 15.6, 48.9, 16.1, 48.75, 16.9, 48.72, 16.85, 48.3, 17.1, 48.1, 17.1, 47.85, 16.5, 47.7, 16.45, 47.4, 16.5, 47.05, 16, 46.85, 15.95, 46.7, 15.5, 46.6, 14.9, 46.6, 14.55, 46.4, 13.7, 46.53, 12.75, 46.63, 12.4, 46.7, 12.15, 47.05, 11.5, 47, 11.1, 46.8, 10.5, 46.85, 10.3, 46.95, 9.9, 46.9, 9.6, 47.05], P = [];
        for (let i = 0; i < M.length; i += 2) P.push([8 + (M[i] - 9.5) * 17, 24 + (49 - M[i + 1]) * 21.5]);
        o.p(P.map((q) => [q[0] + 1, q[1] + 2]), '#031725'); o.p(P, C.blue); P.forEach((q, i) => { const n = P[(i + 1) % P.length]; o.l(q[0], q[1], n[0], n[1], 1, C.light); });
        o.t('About', 145, 24, '#BFD8EC'); o.t('700', 145, 33, '#FFFFFF', 3); o.t('cases', 200, 40, '#FFFFFF', 2);
        o.t('About', 145, 57, '#BFD8EC'); o.t('10', 145, 66, GOLD, 2); o.t('million', 172, 66, GOLD, 2); o.t('euros', 230, 65, '#FFFFFF'); o.t('lost', 230, 74, '#FFFFFF');
      }
    };
    const coin = (o, x, y, turn) => { const a = Math.max(1, Math.round(5 * Math.abs(Math.cos(turn)))); o.e(x, y, a + 1, 6, GOLD_D); o.e(x, y, a, 5, GOLD); if (a > 2) { o.e(x, y, a - 2, 3, GOLD_L); o.e(x, y, Math.max(0, a - 3), 2, GOLD); } };
    const moving = {
      door(o, t) {
        const b = Math.round(wave(t * 1.6)), q = Math.round(4 * soft(wave(t * 0.9)));
        // the old lady in the light of her door
        o.r(171, 68, 3, 8, SKIN_D); o.r(177, 68, 3, 8, SKIN_D); o.r(169, 74, 5, 2, C.dark); o.r(176, 74, 5, 2, C.dark);
        o.p([[170, 52], [181, 52], [185, 70], [166, 70]], C.dark); o.r(167, 68, 17, 1, C.light);
        o.p([[170, 43 + b], [180, 43 + b], [183, 60], [168, 60]], C.blue); o.r(174, 44 + b, 1, 16, C.light);
        o.e(177, 33 + b, 5, 4, '#FFFFFF'); o.e(182, 31 + b, 2, 2, '#DDEAF5'); o.e(175, 36 + b, 4, 5, SKIN); o.r(171, 32 + b, 9, 2, '#FFFFFF'); o.r(172, 36 + b, 2, 1, INK); o.r(171, 35 + b, 1, 3, INK); o.r(172, 39 + b, 2, 1, SKIN_D);
        o.l(181, 47 + b, 185, 51 + b, 4, '#1B86C4'); o.l(185, 50 + b, 181, 41 + b, 3, '#1B86C4'); o.r(179, 34 + b, 3, 8, INK); o.r(179, 38 + b, 3, 3, SKIN);
        // stranger in a hood, warm edge on the side of the door
        o.r(116, 66, 6, 15, HOOD); o.r(126, 66, 6, 15, HOOD); o.r(115, 79, 8, 3, '#03090F'); o.r(126, 79, 8, 3, '#03090F');
        o.p([[115, 40], [131, 40], [135, 70], [112, 70]], HOOD); o.l(131, 42, 134, 68, 1, '#B98A45'); o.l(114, 42, 112, 68, 1, RIM);
        o.e(124, 33, 8, 8, HOOD); o.p([[116, 27], [122, 22], [130, 26], [126, 34]], HOOD); o.e(127, 34, 4, 5, '#12283A'); o.r(131, 29, 1, 10, '#B98A45'); o.l(116, 28, 121, 23, 1, RIM); o.r(128, 33, 2, 1, '#BFD8EC');
        // the bag between them
        const x = 146 + q * -1, y = 53 + b;
        o.l(170, 47 + b, x + 3, y - 1, 4, '#1B86C4'); o.r(x + 1, y - 3, 4, 4, SKIN);
        o.l(129, 47, x - 5, y + 1, 5, HOOD); o.l(130, 45, x - 6, y - 2, 1, '#B98A45'); o.r(x - 6, y - 1, 4, 4, '#1B3A52');
        o.r(x - 4, y, 1, 4, GOLD_D); o.r(x + 4, y, 1, 4, GOLD_D); o.r(x - 3, y, 7, 1, GOLD_D); o.r(x - 7, y + 4, 15, 12, GOLD_D); o.r(x - 6, y + 5, 13, 10, GOLD); o.r(x - 6, y + 5, 13, 2, GOLD_L); o.r(x - 1, y + 8, 3, 3, GOLD_D);
      },
      coins(o, t) {
        // falling coins, one after the other
        for (let i = 0; i < 4; i++) { const u = ((t * 0.55 + i / 4) % 1 + 1) % 1; if (u < 0.92) { const v = u / 0.92; coin(o, 133 + v * 14, 43 + v * v * 25, t * 2.5 + i * 1.3); } }
        // old hand from the left
        const a = Math.round(wave(t * 1.3)), y = 30 + a;
        o.p([[0, y - 10], [52, y - 5], [52, y + 17], [0, y + 22]], C.dark); o.p([[0, y - 8], [50, y - 4], [50, y + 14], [0, y + 18]], C.blue); for (let x = 5; x < 50; x += 7) o.r(x, y - 5, 1, 20, '#2C8DC7'); o.r(50, y - 6, 8, 24, C.light); o.r(56, y - 6, 2, 24, '#BFD8EC');
        o.p([[58, y - 3], [92, y - 4], [112, y + 2], [112, y + 14], [88, y + 18], [58, y + 14]], SKIN_D); o.p([[58, y - 2], [92, y - 3], [111, y + 3], [108, y + 11], [86, y + 14], [58, y + 11]], SKIN);
        [[0, 132, 5], [5, 136, 8], [10, 133, 12]].forEach(([d, e, f]) => { o.l(104, y + 3 + d, e - 8, y + 2 + f, 6, SKIN_D); o.l(104, y + 2 + d, e - 8, y + 1 + f, 5, SKIN); o.r(e - 8, y + 1 + f - 1, 3, 2, '#FFE9D6'); });
        o.l(84, y + 10, 112, y + 19, 6, SKIN_D); o.l(84, y + 9, 112, y + 18, 5, SKIN); o.l(72, y + 2, 84, y + 4, 1, SKIN_D); o.l(74, y + 6, 88, y + 7, 1, SKIN_D); o.r(107, y, 3, 8, GOLD);
        // dark glove from the right
        const g = 62 - Math.round(wave(t * 1.3 + 1));
        o.p([[272, g - 8], [222, g - 4], [222, g + 18], [272, g + 22]], HOOD); o.l(272, g - 8, 222, g - 4, 1, RIM); o.r(212, g - 5, 11, 24, '#0F2A3E'); o.r(212, g - 5, 11, 1, C.light);
        o.p([[212, g - 2], [180, g + 1], [150, g + 5], [146, g + 11], [172, g + 18], [212, g + 16]], '#0C2030');
        o.l(180, g + 4, 138, g + 8, 6, '#0C2030'); o.l(176, g + 11, 141, g + 13, 6, '#102A3F'); o.l(190, g, 168, g - 9, 6, '#0C2030'); o.l(189, g - 3, 168, g - 12, 1, C.light); o.l(160, g + 3, 137, g + 5, 1, RIM); o.l(212, g - 3, 188, g - 1, 1, RIM);
        for (let i = 0; i < 4; i++) { o.e(150 + i * 8, g + 2 - i % 2, 5, 2, GOLD_D); o.e(150 + i * 8, g + 1 - i % 2, 4, 1, GOLD); }
      },
      numbers(o, t) {
        const n = 13, p = [[9.9, 47.25], [11.4, 47.25], [12.2, 47.5], [13.05, 47.72], [14.3, 48.25], [16.35, 48.2], [15.45, 47.07], [14.3, 46.65], [16.3, 47.8], [15.6, 48.3], [14.1, 47.5], [13.2, 46.9], [15.2, 47.6]];
        for (let i = 0; i < n; i++) { const u = soft(wave(t * 1.5 - i * 1.9)), x = 8 + (p[i][0] - 9.5) * 17, y = 24 + (49 - p[i][1]) * 21.5;
          o.r(x - 1, y - 1, 3, 3, u > 0.5 ? GOLD_L : GOLD_D); if (u > 0.3) { o.r(x, y - 3, 1, 7, GOLD); o.r(x - 3, y, 7, 1, GOLD); } if (u > 0.5) o.r(x - 1, y - 1, 3, 3, '#FFFFFF'); }
      }
    };
    const basic = (q) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, toneMapped: false, fog: false }, q));

    return ITEMS.map((it) => {
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d'), o = pen(g);
      const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8;
      const group = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(W - 0.25, H - 0.25, D).translate(0, 0, -D / 2 - 0.03), basic({ color: C.dark }));
      box.position.y = H / 2; box.renderOrder = 2; group.add(box);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), basic({ map: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 })); face.position.y = H / 2; face.renderOrder = 4; group.add(face);
      const back = sheet(CW, PB, still[it.kind]);
      const top = sheet(CW, 24, (q) => {
        q.r(7, 6, 54, 17, C.blue); q.r(7, 6, 54, 1, C.light); q.t('NEWS', 12, 8, '#FFFFFF', 2);
        const a = longOf(it.place, 1), b = longOf(it.date, 1); q.r(61, 6, a + 12, 17, '#FFFFFF'); q.t(it.place, 67, 11, C.dark);
        q.r(CW - 19 - b, 6, b + 12, 17, C.dark); q.r(CW - 19 - b, 22, b + 12, 1, C.light); q.t(it.date, CW - 13 - b, 11, '#FFFFFF');
      });
      const head = sheet(CW, 37, (q) => { q.r(0, 0, CW, 37, '#FFFFFF'); q.r(3, 0, 4, 37, C.blue); it.head.forEach((l, i) => q.t(l, 11, 3 + i * 17, C.dark, 2)); });
      const text = sheet(CW, 34, (q) => { q.r(0, 0, CW, 34, C.dark); q.r(3, 0, 4, 34, C.light); it.text.forEach((l, i) => q.t(l, 11, 3 + i * 10, '#FFFFFF')); q.t(it.source, 11, 24, '#C4E2FA'); });
      const line = it.source + '   -   ' + it.place + ', ' + it.date + '   -   ', lw = longOf(line, 1) + 1, tick = sheet(lw, 9, (q) => q.t(line, 0, 0, '#FFFFFF'));
      let last = '';

      function paint(k, live) {
        const wide = out(seg(k, 0.06, 0.3)), high = soft(seg(k, 0.28, 0.56)), hw = Math.round(CW / 2 * wide), hh = Math.max(1, Math.round(CH / 2 * high));
        g.clearRect(0, 0, CW, CH); if (hw < 1) return;
        g.save(); g.beginPath(); g.rect(CW / 2 - hw, CH / 2 - hh, hw * 2, hh * 2); g.clip();
        g.drawImage(back, 0, 0); moving[it.kind](o, live);
        const slide = (a, b) => Math.round((1 - out(seg(k, a, b))) * CW);
        o.r(0, PB, CW, CH - PB, '#06263E');
        g.drawImage(top, 0, -Math.round((1 - out(seg(k, 0.5, 0.7))) * 24));
        g.drawImage(head, -slide(0.52, 0.8), PB); g.drawImage(text, -slide(0.6, 0.88), PB + 37);
        const ty = CH - 14 + Math.round((1 - out(seg(k, 0.7, 0.92))) * 14); o.r(0, ty, CW, 14, C.blue);
        for (let x = -((((Math.floor(live * 24)) % lw) + lw) % lw); x < CW; x += lw) g.drawImage(tick, x, ty + 2);
        // the screen frame
        o.r(0, 0, CW, 3, '#021A2B'); o.r(0, CH - 3, CW, 3, '#021A2B'); o.r(0, 0, 3, CH, '#021A2B'); o.r(CW - 3, 0, 3, CH, '#021A2B');
        o.r(2, 0, CW - 4, 1, C.light); o.r(2, CH - 1, CW - 4, 1, C.light); o.r(0, 2, 1, CH - 4, C.light); o.r(CW - 1, 2, 1, CH - 4, C.light); o.r(1, 1, 1, 1, C.light); o.r(CW - 2, 1, 1, 1, C.light); o.r(1, CH - 2, 1, 1, C.light); o.r(CW - 2, CH - 2, 1, 1, C.light);
        [[0, 0], [1, 0], [0, 1]].forEach(([x, y]) => [[x, y], [CW - 1 - x, y], [x, CH - 1 - y], [CW - 1 - x, CH - 1 - y]].forEach((q) => g.clearRect(q[0], q[1], 1, 1)));
        const glow = 1 - soft(seg(k, 0.34, 0.6)); if (glow > 0) { g.globalAlpha = glow; o.r(0, 0, CW, CH, '#DCEEFB'); g.globalAlpha = 1; }
        g.restore();
      }
      function update(k, live, alpha) {
        k = clamp(k == null ? 1 : k); live = live || 0; alpha = clamp(alpha == null ? 1 : alpha);
        group.visible = k > 0.06 && alpha > 0.002; if (!group.visible) return;
        const key = k + '|' + Math.floor(live * 24); if (key !== last) { last = key; paint(k, Math.floor(live * 24) / 24); tex.needsUpdate = true; }
        const high = soft(seg(k, 0.28, 0.56)); box.visible = high > 0.01; box.scale.y = Math.max(0.001, high);
        face.material.opacity = alpha; box.material.opacity = alpha;
      }
      update(0, 0, 1);
      return { group, width: W, height: H, update };
    });
  }
  return { make };
})();
if (typeof window !== 'undefined') window.NEWS = NEWS;
