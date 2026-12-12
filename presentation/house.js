'use strict';
// The house from outside and, next to it, the flowchart of Guardian. The room with grandma goes on in the window.
// The flowchart is Marshal's architecture in five steps; signs, weights and the limit of 85 come from prototype/public/detector.js.
// Coordinates: x to the right, y down, in small pixels (the picture is 480 x 270). Every picture depends only on the numbers given to draw().
const HOUSE = { make(THREE) {
  const W = 480, H = 270, WIN = { x: 118, y: 150, w: 110, h: 98 }, LIME = '#AFCA0B', RED = '#ff4148', LIGHT = '#6EA1CF', BLUE = '#006EAD', NAVY = '#001f33', DARK = '#003A5D';
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x, a, b) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); }, pop = (x, a, b) => { x = cl((x - a) / (b - a)); return x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
  const room = new THREE.WebGLRenderTarget(16, 9, { samples: 4 }), view = new THREE.WebGLRenderTarget(16, 9, { samples: 4 });

  // ---------- the house, drawn once ----------
  function art() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 380; const g = c.getContext('2d'); g.translate(80, 55);
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const fir = (x, y, h) => { r(x - 2, y - 5, 4, 8, '#33241f'); for (let i = 0; i < h; i++) { const k = i % 12, w = 1.5 + i * 0.3 * (0.6 + 0.4 * k / 11), Y = y - 5 - h + i; r(x - w, Y, 2 * w, 1, k > 8 ? '#0f2c39' : '#1a4250'); if (k < 4) r(x - w * 0.9, Y, w * (1.5 - k * 0.2), 1, k < 2 ? '#e3effa' : '#a5c3dc'); } };
    fir(-34, 236, 104); fir(-4, 240, 74); fir(236, 234, 66); fir(262, 238, 44);
    for (let x = -80; x < 560; x++) { const y = 235 + 4 * Math.sin(x * 0.021 + 1) + 2 * Math.sin(x * 0.053); r(x, y, 1, 100, '#b4cce3'); r(x, y, 1, 3, '#edf6ff'); r(x, y + 17 + 3 * Math.sin(x * 0.04), 1, 90, '#98b7d3'); if (rnd(x, 3) > 0.9) r(x, y + 6 + 22 * rnd(x, 5), 2, 1, '#dcebf8'); }
    r(162, -6, 18, 46, '#8a6b62'); for (let y = -4; y < 38; y += 5) { r(162, y, 18, 1, '#6d534c'); r(162 + (y % 2 ? 5 : 11), y, 1, 5, '#6d534c'); } r(160, -9, 22, 4, '#56433e'); r(160, -13, 22, 4, '#edf6ff');
    for (let y = 8; y < 88; y++) { const hw = Math.min(94, (y - 6) / 0.6); r(118 - hw, y, 2 * hw, 1, '#74492f'); }
    for (let x = 26; x < 211; x += 7) { const top = 10 + Math.abs(x - 118) * 0.6; r(x, top, 1, 88 - top, '#553220'); if (rnd(x, 1) > 0.5) r(x + 3, top + 8 + rnd(x, 2) * 30, 1, 7, '#8a5a3c'); }
    r(26, 88, 184, 152, '#d8d2cb'); for (let i = 0; i < 420; i++) r(27 + rnd(i, 1) * 181, 90 + rnd(i, 2) * 130, 2, 1, rnd(i, 3) > 0.5 ? '#e6e1da' : '#c6c0bb'); r(198, 88, 12, 152, '#b8b3b1');
    r(26, 221, 184, 19, '#7f8a98'); for (let y = 0; y < 3; y++) for (let x = 0; x < 13; x++) r(27 + x * 14 + (y % 2) * 7, 222 + y * 6, 12, 5, ['#8f9aa8', '#75808e', '#9aa5b2'][Math.floor(rnd(x, y) * 3)]);
    r(99, 40, 38, 38, '#3d2417'); r(102, 43, 32, 35, '#ffce74'); r(117, 43, 2, 35, '#3d2417'); r(102, 58, 32, 2, '#3d2417'); r(102, 43, 32, 4, '#ffe7ae');
    r(18, 76, 200, 16, '#40261a'); r(18, 76, 200, 3, '#83583c'); r(18, 89, 200, 3, '#83583c'); for (let x = 22; x < 215; x += 8) { r(x, 79, 5, 10, '#6b4630'); r(x + 2, 82, 1, 3, '#40261a'); } r(17, 72, 202, 4, '#edf6ff'); for (let x = 20; x < 216; x += 3) if (rnd(x, 9) > 0.55) r(x, 76, 2, 1 + 2 * rnd(x, 8), '#edf6ff');
    for (let x = 2; x < 235; x++) { const top = -4 + Math.abs(x - 118) * 0.6, deep = 10 + 1.6 * Math.sin(x * 0.11) + (Math.abs(x - 118) > 108 ? 2 : 0); r(x, top + deep, 1, 6, '#3a2217'); r(x, top + deep + 1, 1, 1, '#8a5a3c'); r(x, top, 1, deep, '#cfe1f1'); r(x, top, 1, deep * 0.55, '#f4faff'); if (x % 13 === 5 && Math.abs(x - 118) > 30) r(x, top + deep + 5, 1, 3 + 4 * rnd(x, 4), '#d5e8f7'); }
    g.globalCompositeOperation = 'source-atop'; r(-80, -55, 640, 380, 'rgba(6,26,64,.36)');                          // night over everything
    for (let i = 0; i < 5; i++) r(52 - i * 7, 92 - i * 4, 132 + i * 14, 118 + i * 8, 'rgba(255,196,110,.045)'); for (let y = 236; y < 272; y++) { const h = 58 + (y - 236) * 1.1; r(118 - h, y, 2 * h, 1, `rgba(255,205,125,${0.34 - (y - 236) * 0.008})`); }
    g.globalCompositeOperation = 'source-over';
    [31, 181].forEach(x => { r(x, 99, 24, 104, DARK); r(x + 2, 101, 20, 100, '#00568a'); for (let y = 126; y < 198; y += 5) { r(x + 4, y, 16, 3, BLUE); r(x + 4, y + 3, 16, 1, '#00406a'); } ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(x + 8 + i, 109 + j, 1, 1, '#ffd98a'); })); });
    r(56, 94, 124, 112, '#2f1c13'); r(58, 96, 120, 108, '#f0e7d9'); r(60, 98, 116, 104, '#bfae95'); r(54, 91, 128, 4, '#edf6ff'); r(52, 203, 132, 5, '#e2d7c5'); r(58, 208, 120, 10, '#4d2f20'); r(58, 208, 120, 2, '#7b5238');
    for (let x = 56; x < 180; x += 2) { const h = 3 + 5 * rnd(x, 6); r(x, 206 - h, 2, h + 3, rnd(x, 7) > 0.5 ? '#1f5a45' : '#2c7457'); if (rnd(x, 11) > 0.82) r(x, 203, 2, 2, '#e5383b'); if (rnd(x, 12) > 0.6) r(x, 205 - h, 2, 1, '#edf6ff'); }
    g.clearRect(63, 101, 110, 98); r(63, 101, 110, 3, 'rgba(10,8,14,.4)'); r(63, 101, 3, 98, 'rgba(10,8,14,.28)'); r(171, 101, 2, 98, 'rgba(10,8,14,.2)'); r(63, 101, 110, 98, 'rgba(255,214,150,.05)');
    return c;
  }
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, W, 0, -H, -10, 10), flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const pic = (w, h, map, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };
  const wallMap = new THREE.CanvasTexture(art()); wallMap.magFilter = THREE.NearestFilter; wallMap.minFilter = THREE.LinearFilter; wallMap.generateMipmaps = false;
  const inside = pic(1, 1, room.texture, 1), wall = pic(640, 380, wallMap, 2); inside.material.transparent = false;
  const paper = document.createElement('canvas'), q = paper.getContext('2d'), S = 4; paper.width = 312 * S; paper.height = H * S; const chartMap = new THREE.CanvasTexture(paper); chartMap.minFilter = THREE.LinearFilter; chartMap.generateMipmaps = false; const chart = pic(312, H, chartMap, 3); chart.position.set(324, -H / 2, 0);
  const copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: view.texture, depthTest: false, depthWrite: false })); flat.add(copy);

  // ---------- the flowchart ----------
  const words = typeof VOICES === 'undefined' ? [] : VOICES.chart.lines.flatMap((l, n) => l.parts.flat().map(([w, at]) => ({ n, at, w: w.toLowerCase().replace(/[^\p{L}]/gu, '') }))), said = (n, w) => (words.find(x => x.n === n && x.w === w) || { at: 1e3 }).at;
  // the prototype's values: fake number 20, cloned voice 10 more, family 14, courier 18, money 22 and 12 more together with a courier, secrecy 18; Guardian takes over from 85
  const SIGNS = [['Fake number', 0.15, 20], ['Cloned voice', said(0, 'its'), 10], ['Family', said(0, 'lukas'), 14], ['Accident', said(1, 'crashed'), 16], ['Money', said(1, 'thousand'), 22], ['Courier', said(2, 'courier'), 30]];
  const TAKE = said(2, 'cash') + 0.3, OVER = words.length ? VOICES.chart.lines[VOICES.chart.lines.length - 1].end : 8, EVIDENCE = [['Recording', said(3, 'its')], ['Grey Skoda', said(5, 'skoda')]], REPORT = [['Police', OVER + 0.3], ['Bank', OVER + 0.6], ['Family', OVER + 0.9]];
  const score = (now, before) => Math.min(99, SIGNS.reduce((n, [, at, w, early]) => n + w * sm(early ? before : now, at, at + 0.3), 0));
  const box = (x, y, w, h, fill, edge, line = 1.25) => { const st = (X, Y, A, B, col) => { q.fillStyle = col; q.fillRect(X + 2, Y, A - 4, B); q.fillRect(X + 1, Y + 1, A - 2, B - 2); q.fillRect(X, Y + 2, A, B - 4); }; st(x, y, w, h, edge); st(x + line, y + line, w - 2 * line, h - 2 * line, fill); };
  const text = (s, x, y, size, col = '#fff', align = 'left', weight = 700, room = 0) => { q.font = `${weight} ${size}px "Titillium Web"`; if (room && q.measureText(s).width > room) q.font = `${weight} ${size * room / q.measureText(s).width}px "Titillium Web"`; q.textAlign = align; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(s, x, y); };
  const grown = (x, y, k, f) => { if (k <= 0) return; q.save(); q.translate(x, y); q.scale(k, k); q.translate(-x, -y); q.globalAlpha = cl(k * 1.6); f(); q.restore(); };
  // a line with small squares that run along it; k = how much of it is there
  const wire = (pts, k, col, live, speed = 26) => { if (k <= 0) return; const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = seg.reduce((a, b) => a + b, 0), long = all * cl(k), at = d => { let i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const f = cl(d / seg[i]); return [mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)]; };
    q.strokeStyle = col; q.globalAlpha = 0.42; q.lineWidth = 1.5; q.beginPath(); q.moveTo(...pts[0]); let d = 0; for (let i = 0; i < seg.length; i++) { if (d + seg[i] >= long) { q.lineTo(...at(long)); break; } d += seg[i]; q.lineTo(...pts[i + 1]); } q.stroke(); q.globalAlpha = 1; q.fillStyle = col;
    if (speed) for (let s = ((live * speed) % 13 + 13) % 13; s < long; s += 13) { const [x, y] = at(s); q.fillRect(x - 1.5, y - 1.5, 3, 3); } };
  const guardian = (x, y, s, ear) => { const r = (a, b, w, h, c) => { q.fillStyle = c; q.fillRect(x + a * s, y + b * s, w * s, h * s); }; r(4, 0, 8, 1, '#0b527d'); r(2, 1, 12, 1, '#0b527d'); r(1, 2, 14, 7, '#0b527d'); r(2, 9, 12, 1, '#0b527d'); r(-1, 4, 2, 4, BLUE); r(3, 3, 10, 5, '#04101c'); r(5, 4, 2, 3, '#fff'); r(9, 4, 2, 3, '#fff'); if (ear > 0) { q.globalAlpha = 0.3 * ear; r(13, 2, 7, 8, LIME); q.globalAlpha = 1; } r(15, 4, 3, 4, ear > 0 ? LIME : '#54620f'); for (let i = 0; i < 7; i++) { r(2 + i * 0.8, 11 + i, 5, 1, LIGHT); if (i < 6) r(8 + i * 0.55, 11 + i, 6 - i, 1, BLUE); } };
  const hood = (x, y, s) => { const r = (a, b, w, h, c) => { q.fillStyle = c; q.fillRect(x + a * s, y + b * s, w * s, h * s); }; r(4, 0, 6, 1, RED); r(2, 1, 10, 2, RED); r(1, 3, 12, 6, RED); r(0, 9, 14, 4, RED); r(4, 3, 6, 6, '#16060a'); r(5, 5, 1.6, 1.4, '#fff'); r(7.6, 5, 1.6, 1.4, '#fff'); };
  const sign = (name, hot, since, x, y, w, h, warm, size = 8.2) => { const k = hot ? 1 + 0.14 * (1 - sm(since, 0, 0.35)) : 1, red = warm === RED; q.save(); q.translate(x + w / 2, y + h / 2); q.scale(k, k); q.translate(-x - w / 2, -y - h / 2); box(x, y, w, h, hot ? warm : '#062a44', hot ? red ? '#ffb3b6' : '#e4f28a' : '#1d4c70', 0.8); text(name, x + w / 2, y + h / 2 + 0.2, size, hot ? red ? '#fff' : NAVY : '#7fa5c4', 'center', 700, w - 5); q.restore(); };
  function plan(build, before, now, live, level) {
    q.setTransform(S, 0, 0, S, -168 * S, 0); q.clearRect(168, 0, 312, H); q.globalAlpha = 1; if (build <= 0) return;
    const on = now >= TAKE, take = sm(now, TAKE, TAKE + 0.45), sure = score(now, before), b = i => pop(build, 0.42 + i * 0.07, 0.68 + i * 0.07), talk = now > -0.2, found = before > 0, panel = 'rgba(0,24,41,.93)', dim = '#3d6d94';
    // the lines: before Guardian takes over, the call runs past him to the house; then he has both ends
    wire([[396, 27], [372, 27]], b(1), RED, live, talk ? 26 : 9); wire([[248, 27], [232, 27], [232, 165], [178, 165]], b(2) * (1 - take), RED, live, talk ? 26 : 9);
    [[44, 52, found], [109, 116, before > 0.3], [148, 155, now > TAKE - 0.15], [195, 202, now > EVIDENCE[0][1] - 0.2]].forEach(([y0, y1, lit], i) => wire([[310, y0], [310, y1]], b(i + 1), lit ? i > 1 ? LIME : LIGHT : dim, live, lit ? 16 : 0));
    wire([[248, 175], [178, 175]], take, LIME, live, 30); wire([[372, 175], [379, 175], [379, 49], [435, 49], [435, 44]], take, LIME, live, 30);
    grown(435, 27, b(0), () => { box(396, 10, 78, 34, panel, RED); hood(401, 19, 1.25); text('Scammer', 422, 22.5, 10); text('cloned voice', 422, 34, 7.5, '#ff9a9e', 'left', 600); });
    grown(310, 27, b(1), () => { box(248, 10, 124, 34, panel, talk ? LIGHT : dim); text('Listens to the call', 254, 20, 10); for (let i = 0; i < 28; i++) { const h = 1 + (talk && now < 1e2 ? level * 13 : 0.6) * Math.abs(Math.sin(i * 1.7 + live * 9) * Math.sin(i * 0.6 - live * 5)); q.fillStyle = LIGHT; q.fillRect(255 + i * 4, 35 - h / 2, 2.4, h); } });
    grown(310, 80, b(2), () => { box(248, 52, 124, 57, panel, found ? LIGHT : dim); text(words.length && now < VOICES.chart.lines[1].begin - 0.3 ? 'Checks number and voice' : 'Checks every sentence', 254, 60.5, 9); SIGNS.forEach(([name, at, , early], i) => { const clock = early ? before : now; sign(name, clock >= at, clock - at, 251.5 + (i % 2) * 59.5, 66.5 + Math.floor(i / 2) * 13.6, 57.5, 12.4, RED); }); });
    grown(310, 132, b(3), () => { const hit = on || now > TAKE - 0.1; box(248, 116, 124, 32, panel, hit ? LIME : found ? LIGHT : dim); text('Confidence', 254, 126, 10); { const s = SIGNS.filter(s => now >= s[1]).pop(); if (s && now - s[1] < 1.6) text('+ ' + s[2], 326, 126, 11, '#ff8a8f', 'right'); } text(Math.round(sure) + ' %', 366, 126, 14, hit ? LIME : sure > 1 ? '#fff' : '#7fa5c4', 'right'); q.fillStyle = '#062a44'; q.fillRect(254, 136, 112, 7); q.fillStyle = hit ? LIME : sure > 50 ? RED : LIGHT; q.fillRect(254, 136, 112 * sure / 100, 7); q.fillStyle = '#fff'; q.fillRect(254 + 112 * 0.85, 134, 1.4, 11); });
    grown(310, 175, b(4), () => { const s = 1 + 0.12 * Math.sin(Math.PI * cl((now - TAKE) / 0.4)); q.translate(310, 175); q.scale(s, s); q.translate(-310, -175); if (on) { q.globalAlpha = 0.16 + 0.07 * Math.sin(live * 4); q.fillStyle = LIME; q.fillRect(243, 150, 134, 50); q.globalAlpha = 1; } box(248, 155, 124, 40, panel, on ? LIME : dim, on ? 2 : 1.25); guardian(256, 162, 1.35, on ? 1 : 0); text('Takes over', 286, 169.5, 12.5, on ? LIME : '#7fa5c4'); text('speaks as Maria', 286, 183, 8.6, on ? '#fff' : '#587f9f', 'left', 600); });
    grown(310, 230, b(5), () => { const go = now > EVIDENCE[0][1]; box(248, 202, 124, 56, panel, go ? LIME : dim); text('Saves the evidence', 254, 210.5, 9); [[EVIDENCE[0], 252, 51], [EVIDENCE[1], 305, 63]].forEach(([[name, at], x, w]) => sign(name, now >= at, now - at, x, 217.5, w, 14, LIME)); text('Alerts', 254, 245, 9, now > REPORT[0][1] ? '#fff' : '#7fa5c4'); [[REPORT[0], 281, 30], [REPORT[1], 313, 25], [REPORT[2], 340, 29]].forEach(([[name, at], x, w]) => sign(name, now >= at, now - at, x, 237.5, w, 14, LIME)); });
  }

  // out = 0..1 the camera leaves the house, now = seconds of the call next to the flowchart (below 0: not yet), spot = the part of the picture that is left while the triangle gets small
  function draw(renderer, orb, look, flow, target, width, height, { out, before, now, live, level, spot }) {
    const e = sm(out, 0, 0.92), Zw = Math.exp(mix(Math.log(10), 0, e)), far = 0.8, d = 1 / Zw, Zr = (0.1 + far) / (d + far), cx = mix(W / 2, WIN.x, e), cy = mix(H / 2, WIN.y, e), rx = mix(W / 2, 194, e), ry = mix(H / 2, 164, e);
    wall.scale.set(Zw, Zw, 1); wall.position.set(cx + (240 - WIN.x) * Zw, -(cy + (135 - WIN.y) * Zw), 0);
    const w = WIN.w * Zw / 2 + 1, h = WIN.h * Zw / 2 + 1, p = inside.geometry.attributes.position, uv = inside.geometry.attributes.uv; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c], i) => { p.setXYZ(i, cx + a * w, -(cy + c * h), 0); uv.setXY(i, (rx + a * w / Zr) / W, 1 - (ry + c * h / Zr) / H); }); p.needsUpdate = uv.needsUpdate = true;
    plan(out, now, now, live, level); chartMap.needsUpdate = true; chart.visible = out > 0.4;
    const whole = spot.s === 1 && !spot.x && !spot.y, into = whole ? target : view; renderer.setRenderTarget(into); renderer.clear(); orb.draw(into, look, flow); renderer.setRenderTarget(into); renderer.render(scene, camera);
    if (!whole) { renderer.setRenderTarget(target); renderer.clear(); copy.scale.set(spot.s, spot.s, 1); copy.position.set(spot.x, spot.y, 0); renderer.render(flat, eye); }
  }
  return { room, draw, size: (w, h) => { room.setSize(w, h); view.setSize(w, h); }, ear: { x: (256 + 16.5 * 1.35) / 240 - 1, y: 1 - (162 + 6 * 1.35) / 135, r: 2.2 * 1.35 / 135 } };
} };
