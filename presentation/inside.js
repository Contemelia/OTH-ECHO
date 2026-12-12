// The scenes inside the two triangles: an evening living room as fine pixel art, and a sharp phone in front of it.
const INSIDE = (() => {
  const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const noise = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];

  // ---------------------------------------------------------------- the room
  function buildRoom(THREE) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), scene = new THREE.Scene();
    const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
    const glow = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
    const add = (p, g, m, x = 0, y = 0, z = 0, cast = true) => {
      const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
    const ball = (r, n = 24) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
    const round = (w, h, d, r) => {
      const x = w / 2 - r, y = h / 2 - r, s = new THREE.Shape(), q = Math.min(r, 0.5 * Math.min(x, y));
      s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y);
      s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
      const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 5, curveSegments: 6 });
      g.translate(0, 0, -(d - 2 * r) / 2); return g;
    };
    const lathe = (p, n = 32, a = 0, l = 2 * PI) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n, a, l);
    const WALL = -1.7;

    // floor, wall, panelling
    const fc = canvas(1024, 1024), f = fc.getContext('2d');
    for (let r = 0; r < 8; r++) {
      let x = -noise(r) * 300;
      for (let i = 0; x < 1024; i++) {
        const w = 300 + noise(r * 9 + i) * 260, k = noise(r * 31 + i * 7);
        f.fillStyle = `rgb(${128 + k * 26},${82 + k * 20},${50 + k * 14})`; f.fillRect(x, r * 128, w, 128);
        f.fillStyle = 'rgba(48,26,14,.6)'; f.fillRect(x, r * 128, 5, 128); f.fillRect(x, r * 128, w, 7); x += w;
      }
    }
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(14, 14); ft.anisotropy = 8;
    const floor = add(scene, new THREE.PlaneGeometry(32, 32), mat(0xffffff, { map: ft }), 0, 0, 6, false); floor.rotation.x = -PI / 2;
    add(scene, box(32, 16, 0.1), mat(0x8fa3ac), 0, 8, WALL - 0.05, false);
    const wood = mat(0x7a4e31), woodDark = mat(0x55341f), woodLight = mat(0x9c6a43), white = mat(0xe9e4d8);
    add(scene, box(32, 0.78, 0.04), mat(0xd3cec0), 0, 0.39, WALL + 0.02, false);
    add(scene, box(32, 0.05, 0.08), white, 0, 0.8, WALL + 0.04); add(scene, box(32, 0.12, 0.07), white, 0, 0.06, WALL + 0.035);
    for (let i = -20; i <= 20; i++) add(scene, box(0.025, 0.6, 0.03), white, i * 0.5 + 0.1, 0.44, WALL + 0.045, false);
    for (let i = -4; i <= 4; i++) add(scene, box(0.22, 0.22, 14), woodDark, i * 1.7 + 0.2, 3.05, 5.4, false);
    add(scene, box(32, 0.1, 14), mat(0xb9b6ab), 0, 3.22, 5.4, false);

    // carpet
    const rug = add(scene, cyl(1.5, 1.5, 0.02, 64), mat(0x7d3a38), 0.0, 0.01, 0.35, false); rug.scale.z = 0.62;
    [[1.38, 0xc2a67e], [1.31, 0x7d3a38], [0.95, 0xc2a67e], [0.9, 0x2c4d66]].forEach((q, i) => { const r = add(scene, cyl(q[0], q[0], 0.02, 64), mat(q[1]), 0, 0.014 + i * 0.005, 0.35, false); r.scale.z = 0.6; });

    // window with night and mountains
    const wc = canvas(512, 512), w = wc.getContext('2d'), sky = w.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#0a2346'); sky.addColorStop(0.65, '#2c5c8c'); sky.addColorStop(1, '#5d8fb8'); w.fillStyle = sky; w.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 34; i++) { w.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * noise(i)})`; w.fillRect(noise(i + 50) * 512, noise(i + 90) * 210, 5, 5); }
    w.fillStyle = '#f4efd8'; w.beginPath(); w.arc(125, 92, 25, 0, 7); w.fill();
    const ridge = (pts, body, snow) => {
      w.fillStyle = body; w.beginPath(); w.moveTo(0, 512); pts.forEach(p => w.lineTo(p[0], p[1])); w.lineTo(512, 512); w.fill();
      if (!snow) return; w.fillStyle = snow;
      for (let i = 1; i < pts.length - 1; i++) if (pts[i][1] < pts[i - 1][1] && pts[i][1] < pts[i + 1][1]) {
        const [x, y] = pts[i], a = pts[i - 1], b = pts[i + 1], at = (p, k) => [mix(x, p[0], k), mix(y, p[1], k)];
        w.beginPath(); w.moveTo(x, y); [at(b, 0.62), [x + 26, y + 58], [x + 6, y + 92], [x - 16, y + 56], at(a, 0.62)].forEach(p => w.lineTo(p[0], p[1])); w.fill();
      }
    };
    ridge([[0, 290], [80, 215], [150, 290], [262, 150], [360, 280], [430, 205], [512, 300]], '#4b7499', '#eaf4fb');
    ridge([[0, 400], [110, 330], [220, 400], [340, 340], [512, 410]], '#1e4465');
    w.fillStyle = '#dbe9f3'; w.beginPath(); w.moveTo(0, 450); w.quadraticCurveTo(250, 400, 512, 455); w.lineTo(512, 512); w.lineTo(0, 512); w.fill();
    w.fillStyle = '#15344c'; for (let i = 0; i < 12; i++) { const x = i * 46 + noise(i) * 20, h = 45 + noise(i + 4) * 35; w.beginPath(); w.moveTo(x, 450 - h); w.lineTo(x + 18, 452); w.lineTo(x - 18, 452); w.fill(); }
    const WX = 0.62, WY = 1.5, sill = mat(0xf0ebdf);
    add(scene, new THREE.PlaneGeometry(1.2, 1.2), glow(0xffffff, { map: new THREE.CanvasTexture(wc) }), WX, WY, WALL + 0.02, false);
    [[0, 0.63, 1.34, 0.08], [0, -0.63, 1.34, 0.08], [-0.63, 0, 0.08, 1.34], [0.63, 0, 0.08, 1.34], [0, 0, 0.045, 1.2], [0, 0.2, 1.2, 0.035]].forEach(q => add(scene, box(q[2], q[3], 0.07), sill, WX + q[0], WY + q[1], WALL + 0.05));
    add(scene, box(1.5, 0.05, 0.2), sill, WX, WY - 0.69, WALL + 0.1);
    const drape = side => {
      const g = new THREE.PlaneGeometry(0.42, 1.95, 48, 10), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (0.975 - y) / 1.95; p.setZ(i, 0.035 * Math.sin(p.getX(i) * 75)); p.setX(i, p.getX(i) * (1 - 0.22 * Math.sin(k * PI))); }
      g.computeVertexNormals(); add(scene, g, mat(0x2e6080, { side: THREE.DoubleSide }), WX + side * 0.8, 1.33, WALL + 0.17);
    };
    drape(-1); drape(1);
    const rod = add(scene, cyl(0.018, 0.018, 2.15), woodDark, WX, 2.31, WALL + 0.17); rod.rotation.z = PI / 2;
    [-1, 1].forEach(s => add(scene, ball(0.04), woodDark, WX + s * 1.09, 2.31, WALL + 0.17));

    // pictures and clock
    const frame = (x, y, pw, ph, c, kind) => {
      const pc = canvas(96, 96), p = pc.getContext('2d'); p.fillStyle = c[0]; p.fillRect(0, 0, 96, 96);
      p.fillStyle = c[1];
      if (kind) { p.beginPath(); p.arc(34, 38, 12, 0, 7); p.arc(62, 42, 11, 0, 7); p.fill(); p.fillStyle = c[2]; p.beginPath(); p.ellipse(34, 80, 19, 30, 0, 0, 7); p.ellipse(64, 82, 17, 28, 0, 0, 7); p.fill(); }
      else { p.beginPath(); p.moveTo(0, 75); p.lineTo(34, 26); p.lineTo(55, 55); p.lineTo(70, 38); p.lineTo(96, 72); p.lineTo(96, 96); p.lineTo(0, 96); p.fill(); p.fillStyle = c[2]; p.fillRect(0, 74, 96, 22); }
      add(scene, box(pw + 0.07, ph + 0.07, 0.04), woodDark, x, y, WALL + 0.02);
      add(scene, new THREE.PlaneGeometry(pw + 0.02, ph + 0.02), white, x, y, WALL + 0.042, false);
      add(scene, new THREE.PlaneGeometry(pw - 0.04, ph - 0.04), mat(0xffffff, { map: new THREE.CanvasTexture(pc) }), x, y, WALL + 0.047, false);
    };
    frame(-1.0, 1.95, 0.4, 0.3, ['#bcd3dd', '#5b7f95', '#6f8a52']); frame(-0.52, 2.0, 0.22, 0.28, ['#cdbb9a', '#e3b592', '#4a6178'], 1);
    frame(2.2, 1.7, 0.5, 0.65, ['#c9d5d0', '#6d8c8a', '#8a7350']); frame(-3.35, 1.7, 0.6, 0.45, ['#d8c9a5', '#8a6a52', '#5c7a56']);
    const dial = add(scene, cyl(0.14, 0.14, 0.04, 32), woodDark, -0.98, 1.5, WALL + 0.03); dial.rotation.x = PI / 2;
    const face = add(scene, cyl(0.115, 0.115, 0.045, 32), white, -0.98, 1.5, WALL + 0.032, false); face.rotation.x = PI / 2;
    const hand = (a, l) => { const h = add(scene, box(0.014, l, 0.006), glow(0x2a2018), -0.98 + Math.sin(a) * l / 2, 1.5 + Math.cos(a) * l / 2, WALL + 0.062, false); h.rotation.z = -a; };
    hand(3.246, 0.06); hand(1.26, 0.095);

    // bookshelf
    const shelf = new THREE.Group(); shelf.position.set(-2.05, 0, WALL + 0.17); scene.add(shelf);
    add(shelf, box(1.1, 2.1, 0.03), woodDark, 0, 1.05, -0.14); [-0.55, 0.55].forEach(x => add(shelf, box(0.04, 2.12, 0.3), wood, x, 1.06, 0));
    const spines = [0x8c3b37, 0x2f5d7c, 0xcaa45c, 0x4d6b4a, 0xd8cdb6, 0x5a4468, 0x27455c, 0xa8643c];
    for (let r = 0; r < 6; r++) {
      add(shelf, box(1.1, 0.035, 0.3), wood, 0, 0.06 + r * 0.405, 0); if (r > 4) continue;
      let x = -0.51; for (let i = 0; x < 0.44; i++) {
        const k = noise(r * 17 + i * 3), bw = 0.035 + k * 0.035, bh = 0.23 + noise(r * 5 + i * 11) * 0.09;
        if (noise(r * 3 + i * 19) > 0.12) add(shelf, box(bw - 0.004, bh, 0.19), mat(spines[Math.floor(noise(r * 23 + i * 7) * 8)]), x + bw / 2, 0.08 + r * 0.405 + bh / 2, 0.02); x += bw;
      }
    }
    // tiled stove and cabinet outside the frame
    const stove = new THREE.Group(); stove.position.set(3.7, 0, -1.2); scene.add(stove); const tile = mat(0x3f7466);
    add(stove, box(1.2, 0.3, 0.9), white, 0, 0.15, 0);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) add(stove, round(0.26, 0.3, 0.8, 0.02), tile, -0.405 + x * 0.27, 0.47 + y * 0.31, 0);
    add(stove, box(1.2, 0.08, 0.9), white, 0, 1.92, 0);
    add(scene, round(1.5, 0.75, 0.45, 0.02), wood, -3.6, 0.45, -1.4);

    // floor lamp
    const lampX = -1.22, lampZ = -0.75;
    add(scene, cyl(0.15, 0.17, 0.03), woodDark, lampX, 0.03, lampZ); add(scene, cyl(0.014, 0.014, 1.45), mat(0xb08a4a), lampX, 0.75, lampZ);
    const shade = add(scene, lathe([[0.23, 0], [0.135, 0.28]]), glow(0xffd791, { side: THREE.DoubleSide }), lampX, 1.36, lampZ, false);
    [[0.232, 1.36], [0.137, 1.64]].forEach(q => { const r = add(scene, new THREE.TorusGeometry(q[0], 0.009, 8, 40), mat(0x9a6c36), lampX, q[1], lampZ, false); r.rotation.x = PI / 2; });

    // plant
    const plant = new THREE.Group(); plant.position.set(1.42, 0, -1.15); scene.add(plant);
    add(plant, lathe([[0, 0], [0.13, 0], [0.18, 0.3], [0.15, 0.3], [0.14, 0.26], [0, 0.26]]), mat(0xb9c7cc));
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, l = 0.4 + noise(i) * 0.35, leaf = new THREE.Group(); leaf.position.y = 0.26; leaf.rotation.set(0, a, 0); plant.add(leaf);
      const s = add(leaf, ball(0.5, 12), mat(i % 3 ? 0x3f6f46 : 0x5c8c50), 0, 0, 0); s.scale.set(0.13, l, 0.025); const b = 0.2 + noise(i + 8) * 0.6; s.rotation.x = b; s.position.set(0, Math.cos(b) * l * 0.5, Math.sin(b) * l * 0.5);
    }

    // side table and cup
    const TX = 0.37, TZ = 0.16, TY = 0.56;
    add(scene, cyl(0.25, 0.25, 0.03, 40), woodLight, TX, TY - 0.015, TZ); add(scene, cyl(0.022, 0.03, 0.5), wood, TX, 0.28, TZ); add(scene, cyl(0.14, 0.16, 0.03), wood, TX, 0.045, TZ);
    const cup = new THREE.Group(); cup.position.set(TX + 0.12, TY, TZ - 0.06); scene.add(cup);
    add(cup, cyl(0.065, 0.045, 0.012), white, 0, 0.006, 0); add(cup, lathe([[0, 0.012], [0.026, 0.012], [0.04, 0.08], [0.035, 0.08], [0.03, 0.065], [0, 0.065]]), mat(0x6ea1cf));
    add(cup, new THREE.TorusGeometry(0.02, 0.006, 8, 16), mat(0x6ea1cf), 0.046, 0.047, 0);

    // armchair and the woman share one turned group
    const seat = new THREE.Group(); seat.position.set(-0.42, 0, -0.05); seat.rotation.y = 0.3; scene.add(seat);
    const cloth = mat(0x46708a), clothLight = mat(0x55839e);
    add(seat, round(0.66, 0.26, 0.64, 0.05), cloth, 0, 0.25, 0.04); add(seat, round(0.54, 0.15, 0.58, 0.06), clothLight, 0, 0.4, 0.09);
    const back = add(seat, round(0.72, 0.92, 0.18, 0.08), cloth, 0, 0.74, -0.31); back.rotation.x = -0.12;
    const pad = add(seat, round(0.52, 0.6, 0.1, 0.045), clothLight, 0, 0.78, -0.22); pad.rotation.x = -0.12;
    [-1, 1].forEach(s => {
      add(seat, round(0.14, 0.4, 0.68, 0.055), cloth, s * 0.35, 0.39, 0.03); const wing = add(seat, round(0.1, 0.42, 0.26, 0.045), cloth, s * 0.34, 0.95, -0.23); wing.rotation.x = -0.12;
      [0.28, -0.22].forEach(z => add(seat, cyl(0.026, 0.018, 0.14), woodDark, s * 0.27, 0.07, z));
    });
    const skin = mat(0xe8bb9c, { emissive: 0x4a3024 }), hair = mat(0xc9ced3), knit = mat(0xa8505a, { side: THREE.DoubleSide }), blouse = mat(0xf1e9dc), skirt = mat(0x39465f), hose = mat(0xcaa58c), dark = mat(0x2a2430), felt = mat(0x8c6d58);
    const limb = (p, m, a, b) => {
      const c = add(p, cyl(b, a, 1, 18), m), s = add(p, ball(a, 18), m), e = add(p, ball(b, 18), m);
      return (A, B) => { const d = B.clone().sub(A), l = d.length(); c.position.copy(A).addScaledVector(d, 0.5); c.scale.y = l; c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); s.position.copy(A); e.position.copy(B); };
    };
    [-1, 1].forEach(s => {
      limb(seat, skirt, 0.098, 0.082)(V(s * 0.085, 0.53, -0.06), V(s * 0.08, 0.53, 0.35)); limb(seat, hose, 0.046, 0.034)(V(s * 0.08, 0.36, 0.385), V(s * 0.085, 0.09, 0.4));
      const sl = add(seat, ball(0.05), felt, s * 0.09, 0.052, 0.45); sl.scale.set(0.95, 0.75, 2.1); const tuft = add(seat, ball(0.02), blouse, s * 0.09, 0.094, 0.48); tuft.scale.y = 0.7;
    });
    const hem = add(seat, lathe([[0.125, 0], [0.118, 0.12], [0.1, 0.27], [0, 0.31]]), skirt, 0, 0.25, 0.365); hem.scale.set(1.5, 1, 0.82);
    add(seat, round(0.33, 0.17, 0.5, 0.08), skirt, 0, 0.528, 0.19);                // the skirt stretched over both knees
    const lap = add(seat, ball(0.17), skirt, 0, 0.5, 0.12); lap.scale.set(1.08, 0.62, 1.6);
    // upper body, turns at the hip
    const torso = new THREE.Group(); torso.position.set(0, 0.47, -0.09); seat.add(torso);
    const shape = [[0.0, 0], [0.165, 0.0], [0.17, 0.1], [0.155, 0.2], [0.162, 0.32], [0.17, 0.42], [0.145, 0.49], [0.08, 0.525], [0.045, 0.545]];
    const inner = add(torso, lathe(shape), blouse); inner.scale.z = 0.78;
    const outer = add(torso, lathe(shape.slice(1, 8).map(p => [p[0] + 0.013, p[1]]), 32, 0.3, 2 * PI - 0.6), knit); outer.scale.z = 0.8;
    for (let i = 0; i < 4; i++) add(torso, ball(0.009, 10), dark, 0.058, 0.1 + i * 0.08, 0.137, false);
    add(torso, cyl(0.04, 0.046, 0.1), skin, 0, 0.565, 0.012);
    [-1, 1].forEach(s => { const c = add(torso, ball(0.04), blouse, s * 0.04, 0.535, 0.045); c.scale.set(1.1, 0.4, 0.8); c.rotation.z = -s * 0.5; });
    const head = new THREE.Group(); head.position.set(0, 0.6, 0.02); head.scale.setScalar(1.1); torso.add(head);
    const skull = add(head, ball(0.1, 32), skin, 0, 0.1, 0.01); skull.scale.set(0.86, 1.1, 0.95);
    const jaw = add(head, ball(0.07), skin, 0, 0.045, 0.028); jaw.scale.set(0.9, 0.85, 0.9);
    const cap = add(head, new THREE.SphereGeometry(0.106, 32, 20, 0, 2 * PI, 0, PI * 0.56), hair, 0, 0.113, -0.012); cap.scale.set(0.93, 1.06, 1); cap.rotation.x = -0.55;
    const nape = add(head, ball(0.085), hair, 0, 0.08, -0.035); nape.scale.set(0.98, 1.05, 0.85);
    add(head, ball(0.047), hair, 0, 0.222, -0.062); const tie = add(head, new THREE.TorusGeometry(0.03, 0.008, 8, 20), knit, 0, 0.195, -0.052, false); tie.rotation.x = PI / 2 - 0.4;
    [-1, 1].forEach(s => { const e = add(head, ball(0.02), skin, s * 0.086, 0.09, 0.0); e.scale.set(0.5, 1.1, 0.8); add(head, ball(0.007, 8), glow(0xe9d9a8), s * 0.09, 0.066, 0.004, false); });
    const nose = add(head, ball(0.015), mat(0xe2ae8e, { emissive: 0x4a2e22 }), 0, 0.083, 0.109, false); nose.scale.set(0.8, 1.15, 1);
    const eyes = [], brows = [];
    [-1, 1].forEach(s => {
      eyes.push(add(head, ball(0.0095, 12), glow(0x2c2a35), s * 0.035, 0.108, 0.097, false));
      const rim = add(head, new THREE.TorusGeometry(0.025, 0.0038, 8, 28), glow(0x54404a), s * 0.035, 0.106, 0.108, false); rim.rotation.y = s * 0.2;
      add(head, box(0.004, 0.004, 0.1), glow(0x54404a), s * 0.074, 0.11, 0.055, false);
      brows.push(add(head, box(0.032, 0.006, 0.006), mat(0x9ba0a6), s * 0.036, 0.142, 0.1, false));
      const ch = add(head, ball(0.018), mat(0xe6a68e, { emissive: 0x5e3428 }), s * 0.05, 0.066, 0.076, false); ch.scale.set(1, 0.8, 0.5);
    });
    add(head, box(0.02, 0.004, 0.004), glow(0x54404a), 0, 0.11, 0.112, false);
    const mouth = new THREE.Group(); mouth.position.set(0, 0.046, 0.094); head.add(mouth);
    const lip = add(mouth, new THREE.TorusGeometry(0.02, 0.0042, 8, 18, PI * 0.8), glow(0x9a4a48), 0, 0.012, 0, false); lip.rotation.z = PI * 1.1;
    // two-bone arms
    const arm = s => {
      const up = limb(seat, knit, 0.056, 0.047), low = limb(seat, knit, 0.047, 0.037), palm = new THREE.Group(); seat.add(palm);
      const p = add(palm, ball(0.036), skin, 0, 0.03, 0); p.scale.set(0.95, 1.2, 0.55);
      for (let i = 0; i < 4; i++) limb(palm, skin, 0.0095, 0.008)(V(-0.023 + i * 0.0155, 0.058, 0.002), V(-0.025 + i * 0.016, 0.1 - Math.abs(i - 1.4) * 0.007, 0.014));
      limb(palm, skin, 0.011, 0.009)(V(-s * 0.028, 0.025, 0.004), V(-s * 0.047, 0.06, 0.014));
      return { palm, set(S, H, pole, dir, n) {
        const a = 0.275, b = 0.255, d = H.clone().sub(S), l = Math.min(d.length(), (a + b) * 0.995); d.normalize();
        const W = S.clone().addScaledVector(d, l), c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1);
        const o = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), E = S.clone().addScaledVector(d, a * c).addScaledVector(o, a * Math.sqrt(1 - c * c)); up(S, E); low(E, W);
        const y = dir.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = y.clone().cross(z);
        palm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); palm.position.copy(W);
      } };
    };
    const near = arm(1), far = arm(-1);

    // the small phone
    const phone = new THREE.Group(); scene.add(phone); add(phone, round(0.078, 0.155, 0.012, 0.005), mat(0x20262e));
    const lit = add(phone, new THREE.PlaneGeometry(0.068, 0.144), glow(0x9fd0f5), 0, 0, 0.0072, false);

    // light
    scene.add(new THREE.HemisphereLight(0x9db9d6, 0x6b4a38, 0.5));
    const spot = new THREE.SpotLight(0xffc47e, 1, 9, 1.25, 0.9, 1); spot.position.set(lampX + 0.12, 2.35, lampZ + 1.15); spot.target.position.set(-0.1, 0.3, 0.1); spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.3; spot.shadow.camera.far = 9; spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.02; spot.shadow.radius = 4; scene.add(spot, spot.target);
    const bulb = new THREE.PointLight(0xffb866, 1, 4.5, 1.3); bulb.position.set(lampX, 1.5, lampZ + 0.05); scene.add(bulb);
    const moon = new THREE.DirectionalLight(0x7fb2e6, 0.3); moon.position.set(2.5, 2.4, 1.2); scene.add(moon);
    const ring = new THREE.PointLight(0x9fd0f5, 0, 1.2, 1.5); ring.position.set(TX - 0.1, TY + 0.2, TZ + 0.1); scene.add(ring);
    const fill = new THREE.PointLight(0xffdcb4, 0.5, 4.6, 1.2); fill.position.set(-0.15, 1.45, 2.3); scene.add(fill);
    const red = new THREE.PointLight(0xe8261f, 0, 6, 1); red.position.set(1.7, 1.25, 1.1); scene.add(red);

    const home = V(TX - 0.12, TY + 0.008, TZ + 0.06), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0.35));
    const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.5, 40);
    return { scene, camera, pose(t, live, stop) {
      const breath = Math.sin(live * 1.7) * 0.5, look = ease(t, 0.85, 1.6), answer = stop ? 0 : 1, go = stop ? ease(t, 1.25, 2.85) : ease(t, 1.25, 2.2);
      const lift = answer * ease(t, 2.2, 3.0), mood = answer * ease(t, 2.6, 3.8), hold = answer * ease(t, 2.12, 2.28);
      torso.rotation.set(0.03 + 0.2 * go * (1 - lift) + 0.17 * mood + breath * 0.012, 0.18 * go * (1 - lift), -0.16 * go * (1 - lift) - 0.02 * mood);
      head.rotation.set(0.1 + 0.16 * look * (1 - lift) + 0.2 * mood + breath * 0.012, mix(-0.12, 0.62, look) * (1 - lift) + 0.06 * lift, -0.06 * look - 0.06 * lift);
      const bl = live - Math.floor(live / 2.9) * 2.9, shut = 1 - Math.exp(-Math.pow((bl - 1.9) / 0.07, 2)) * 0.92;
      eyes.forEach(e => { e.scale.y = shut * (1 + 0.15 * mood); });
      brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * mix(-0.12, 0.5, mood); b.position.y = 0.142 + 0.004 * look + 0.003 * mood; });
      mouth.scale.y = mix(mix(1, 0.6, look), -0.9, mood); mouth.position.y = 0.046 + 0.014 * mood;
      seat.updateMatrixWorld(true); const loc = v => seat.worldToLocal(v.clone());
      const sL = loc(torso.localToWorld(V(0.168, 0.44, 0))), sR = loc(torso.localToWorld(V(-0.168, 0.44, 0)));
      const table = loc(home).add(V(-0.035, stop ? 0.125 : 0.055, stop ? -0.035 : -0.045)), rest = V(0.1, 0.655, 0.2), ear = loc(head.localToWorld(V(0.132, -0.012, 0.035)));
      const H = rest.clone().lerp(table, go); H.y += 0.1 * Math.sin(go * PI); H.lerp(ear, lift); H.z += 0.13 * Math.sin(lift * PI); H.x += 0.05 * Math.sin(lift * PI);
      const dir = V(-0.75, -0.12, 0.6).lerp(V(0.6, -0.35, 0.55), go).lerp(V(-0.12, 1, 0.08), lift), nor = V(0.1, -1, 0.1).lerp(V(-0.95, -0.1, 0.1), lift);
      near.set(sL, H, V(0.75, -1, -0.35).lerp(V(0.5, -0.45, 1), lift), dir, nor);
      const chest = loc(torso.localToWorld(V(-0.03, 0.335, 0.165))), R = V(-0.1, 0.655, 0.2).lerp(chest, mood); R.z += 0.06 * Math.sin(mood * PI);
      far.set(sR, R, V(-0.8, -1, -0.1), V(0.75, -0.12, 0.6).lerp(V(0.9, 0.32, 0.05), mood), V(-0.1, -1, 0.1).lerp(V(0, -0.1, -1), mood));
      // phone: on the table, then in the hand
      seat.updateMatrixWorld(true); const q = near.palm.getWorldQuaternion(new THREE.Quaternion());
      const P = near.palm.localToWorld(V(0, 0.055, 0.026)), ringing = 1 - answer * ease(t, 2.5, 2.7), buzz = ringing * Math.pow(Math.max(0, Math.sin(live * 4.2)), 2);
      phone.position.copy(home).lerp(P, hold); phone.quaternion.copy(flat).slerp(q, Math.max(hold * 0.15, lift)); phone.position.x += Math.sin(live * 70) * 0.0015 * buzz * (1 - hold);
      lit.material.color.setRGB(0.5 + 0.2 * buzz, 0.75 + 0.15 * buzz, 0.95); ring.intensity = (0.5 + 0.6 * buzz) * (1 - lift * 0.7);
      const flick = 1 + 0.012 * Math.sin(live * 9.1) * Math.sin(live * 2.3), L = mix(1, 0.34, mood) * flick;
      spot.intensity = 0.95 * L; bulb.intensity = 1.05 * L; shade.material.color.setRGB(mix(0.72, 1, L), mix(0.46, 0.85, L), mix(0.27, 0.58, L)); fill.intensity = 0.62 * mix(1, 0.45, mood); red.intensity = 0.62 * mood * (1 + 0.06 * Math.sin(live * 2.2)); moon.intensity = 0.32 + 0.1 * mood;
      const push = ease(t, -0.5, 3.2); camera.position.set(0.36 + 0.02 * push, 1.2, 4.35 - 0.16 * push); camera.lookAt(0.36, 0.95, 0); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    } };
  }

  // ---------------------------------------------------------------- the big phone
  function buildPhone(THREE, kit) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 16 / 9, 0.1, 60); camera.position.set(0, 0, 10);
    const limeRGB = new THREE.Color((kit.colors || {}).lime === undefined ? 0xafca0b : kit.colors.lime), NAME = kit.font || 'Titillium Web', FONT = `"${NAME}", sans-serif`;
    const rgba = a => `rgba(${Math.round(limeRGB.r * 255)},${Math.round(limeRGB.g * 255)},${Math.round(limeRGB.b * 255)},${a})`;
    const W = 1.24, H = 2.62, RAD = 0.2, EDGE = 0.036, SW = W - 2 * EDGE, SH = H - 2 * EDGE, CW = 1024, CH = Math.round(CW * SH / SW), U = SW / CW;
    const rr = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, 1.5 * PI); return s; };
    const body = new THREE.Group(); body.position.set(1.8, 0.1, 0); scene.add(body);
    const metal = new THREE.ShaderMaterial({ uniforms: { red: { value: 0 }, grey: { value: 0 } },
      vertexShader: 'varying vec3 n; varying vec3 p; void main(){ n = normalize(normalMatrix * normal); p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 n; varying vec3 p; uniform float red, grey; void main(){ vec3 m = normalize(n); float a = smoothstep(-0.2, 1.0, m.y * 0.55 - m.x * 0.6 + 0.25); float s = smoothstep(0.55, 0.75, m.z) * (1.0 - smoothstep(0.8, 1.0, m.z)); vec3 c = mix(vec3(0.16, 0.21, 0.27), vec3(0.74, 0.81, 0.88), a) + 0.22 * s; c *= 0.86 + 0.2 * smoothstep(-1.3, 1.3, p.y); c = mix(c, c * vec3(1.15, 0.55, 0.55), red * 0.7); float l = dot(c, vec3(0.3, 0.59, 0.11)); gl_FragColor = vec4(mix(c, l * vec3(0.85, 0.97, 1.06), grey), 1.0); }' });
    const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(W, H, RAD), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 6, curveSegments: 32 }), metal); shell.position.z = -0.09; body.add(shell);
    [[W / 2 + 0.018, 0.45, 0.34], [-W / 2 - 0.018, 0.62, 0.2], [-W / 2 - 0.018, 0.34, 0.2]].forEach(k => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, k[2], 0.03), metal); b.position.set(k[0], k[1], -0.055); body.add(b); });
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(rr(W, H, RAD), 32), new THREE.MeshBasicMaterial({ color: 0x05080c })); glass.position.z = 0.003; body.add(glass);
    const cv = canvas(CW, CH), g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); screen.position.z = 0.007; screen.renderOrder = 2; body.add(screen);

    const handset = (c, x, y, s, turn) => {
      c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s); c.fillStyle = '#fff'; c.beginPath();
      c.moveTo(-1, 0.1); c.bezierCurveTo(-0.95, -0.55, 0.95, -0.55, 1, 0.1); c.lineTo(1, 0.3); c.quadraticCurveTo(1, 0.46, 0.84, 0.43); c.lineTo(0.56, 0.37); c.quadraticCurveTo(0.43, 0.34, 0.43, 0.21); c.lineTo(0.42, 0.02);
      c.quadraticCurveTo(0, -0.12, -0.42, 0.02); c.lineTo(-0.43, 0.21); c.quadraticCurveTo(-0.43, 0.34, -0.56, 0.37); c.lineTo(-0.84, 0.43); c.quadraticCurveTo(-1, 0.46, -1, 0.3); c.closePath(); c.fill(); c.restore();
    };
    const R = 112, BY = CH - 330, LX = 258, RX = CW - 258;
    const paint = (call, sec, cold, mood) => {
      const tint = (h, a = 1) => { const [r, gr, b] = hex(h), l = 0.3 * r + 0.59 * gr + 0.11 * b; return `rgba(${Math.round(mix(r, l * 0.86, cold))},${Math.round(mix(gr, l * 0.97, cold))},${Math.round(mix(b, Math.min(255, l * 1.07), cold))},${a})`; };
      g.save(); g.clearRect(0, 0, CW, CH); g.beginPath(); g.roundRect(0, 0, CW, CH, (RAD - EDGE) / U); g.clip();
      const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, tint(0x0a4a73)); bg.addColorStop(0.55, tint(0x053a5c)); bg.addColorStop(1, tint(0x02243a)); g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
      const cloud = (x, y, q, h, a) => { const s = g.createRadialGradient(x, y, 0, x, y, q); for (let i = 0; i <= 8; i++) { const k = i / 8; s.addColorStop(k, tint(h, a * (1 + Math.cos(PI * k)) / 2)); } g.fillStyle = s; g.fillRect(0, 0, CW, CH); };
      cloud(150, 260, 900, 0x6ea1cf, 0.75); cloud(960, 900, 820, 0x006ead, 0.85); cloud(200, 1650, 800, 0x0a5f92, 0.55); if (mood > 0) cloud(CW, CH * 0.45, 1300, 0xb0222c, 0.6 * mood);
      g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `600 44px ${FONT}`; g.fillText('18:12', 180, 92);
      for (let i = 0; i < 4; i++) { const h = 12 + i * 8; g.beginPath(); g.roundRect(762 + i * 14, 108 - h, 9, h, 3); g.fill(); }
      g.lineWidth = 3.5; g.globalAlpha = 0.75; g.beginPath(); g.roundRect(834, 74, 66, 34, 10); g.stroke(); g.beginPath(); g.roundRect(904, 84, 5, 14, 3); g.fill(); g.globalAlpha = 1; g.beginPath(); g.roundRect(840, 80, 42, 22, 5); g.fill();
      g.fillStyle = '#04070b'; g.beginPath(); g.roundRect(CW / 2 - 130, 52, 260, 76, 38); g.fill(); g.fillStyle = '#122436'; g.beginPath(); g.arc(CW / 2 + 88, 90, 17, 0, 7); g.fill(); g.fillStyle = '#2a4d70'; g.beginPath(); g.arc(CW / 2 + 84, 86, 6, 0, 7); g.fill();
      // caller
      const ay = mix(590, 440, call), ar = mix(168, 130, call); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(CW / 2, ay, ar, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.38)'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 11 * ar / 168; g.lineCap = 'round'; g.beginPath(); g.arc(CW / 2, ay - ar * 0.22, ar * 0.27, 0, 7); g.stroke(); g.beginPath(); g.arc(CW / 2, ay + ar * 0.72, ar * 0.52, PI * 1.06, PI * 1.94); g.stroke();
      const ty = ay + ar + 130; g.fillStyle = '#fff'; g.font = `600 100px ${FONT}`; g.fillText('Unknown number', CW / 2, ty);
      g.font = `400 54px ${FONT}`; g.globalAlpha = 0.8 * clamp(1 - call * 2); g.fillText('Incoming call', CW / 2, ty + 98); g.globalAlpha = 0.9 * clamp(call * 2 - 1); g.fillText(`${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`, CW / 2, ty + 98); g.globalAlpha = 1;
      // controls of the running call
      const on = clamp(call * 1.6 - 0.6); if (on > 0) ['Mute', 'Keypad', 'Speaker', 'Add call', 'Video', 'Contacts'].forEach((name, i) => {
        const x = CW / 2 + (i % 3 - 1) * 270, y = 1060 + Math.floor(i / 3) * 300 + 50 * (1 - on); g.globalAlpha = on; g.fillStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.arc(x, y, 88, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `400 38px ${FONT}`; g.fillText(name, x, y + 128);
        g.save(); g.translate(x, y); g.strokeStyle = '#fff'; g.lineWidth = 6.5; g.lineJoin = 'round'; g.beginPath();
        if (i === 0) { g.roundRect(-13, -38, 26, 48, 13); g.moveTo(-25, -4); g.arc(0, -4, 25, PI, 0, true); g.moveTo(0, 21); g.lineTo(0, 36); g.moveTo(-32, -34); g.lineTo(32, 32); g.stroke(); }
        else if (i === 1) { for (let k = 0; k < 9; k++) { const u = (k % 3 - 1) * 25, v = (Math.floor(k / 3) - 1) * 25; g.moveTo(u + 6, v); g.arc(u, v, 6, 0, 7); } g.fill(); }
        else if (i === 2) { g.moveTo(-34, -11); g.lineTo(-19, -11); g.lineTo(0, -27); g.lineTo(0, 27); g.lineTo(-19, 11); g.lineTo(-34, 11); g.closePath(); g.moveTo(2 + 18 * Math.cos(0.8), -18 * Math.sin(0.8)); g.arc(2, 0, 18, -0.8, 0.8); g.moveTo(2 + 35 * Math.cos(0.76), -35 * Math.sin(0.76)); g.arc(2, 0, 35, -0.76, 0.76); g.stroke(); }
        else if (i === 3) { g.moveTo(-28, 0); g.lineTo(28, 0); g.moveTo(0, -28); g.lineTo(0, 28); g.stroke(); }
        else if (i === 4) { g.roundRect(-36, -21, 47, 42, 10); g.moveTo(17, -5); g.lineTo(36, -18); g.lineTo(36, 18); g.lineTo(17, 5); g.stroke(); }
        else { g.arc(0, -15, 15, 0, 7); g.moveTo(-28, 32); g.arc(0, 32, 28, PI, 0); g.stroke(); }
        g.restore();
      }); g.globalAlpha = 1;
      const rx = mix(LX, CW / 2, call); g.fillStyle = tint(0xe5383b); g.beginPath(); g.arc(rx, BY, R, 0, 7); g.fill(); handset(g, rx, BY, 56, 0);
      g.fillStyle = '#fff'; g.font = `400 46px ${FONT}`; g.globalAlpha = clamp(1 - 2 * call); g.fillText('Decline', LX, BY + 168); g.fillText('Accept', RX, BY + 168); g.globalAlpha = clamp(2 * call - 1); g.fillText('End call', CW / 2, BY + 168); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.roundRect(CW / 2 - 170, CH - 46, 340, 11, 6); g.fill();
      const sh = g.createLinearGradient(CW, 0, CW * 0.2, CH * 0.36); sh.addColorStop(0, 'rgba(255,255,255,.15)'); sh.addColorStop(0.6, 'rgba(255,255,255,.04)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, CW, CH); g.restore(); tex.needsUpdate = true;
    };
    // Accept button: its own mesh
    const soft = stops => { const c = canvas(256, 256), x = c.getContext('2d'), q = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(s => q.addColorStop(s[0], s[1])); x.fillStyle = q; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
    const sheet = (map, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    const bc = canvas(512, 512), b = bc.getContext('2d'); b.fillStyle = rgba(1); b.beginPath(); b.arc(256, 256, 250, 0, 7); b.fill(); handset(b, 256 - 12, 256 + 12, 125, -PI * 0.75); const bt = new THREE.CanvasTexture(bc); bt.anisotropy = 8;
    const radius = R * U, button = sheet(bt, 2.048 * radius, 2.048 * radius); button.position.set((RX - CW / 2) * U, (CH / 2 - BY) * U, 0.014); button.renderOrder = 4; body.add(button);
    const halo = sheet(soft([[0, rgba(0.8)], [0.42, rgba(0.6)], [0.65, rgba(0.2)], [1, rgba(0)]]), radius * 4.6, radius * 4.6); halo.position.z = -0.003; halo.renderOrder = 3; button.add(halo);
    // shadow, red light, ringing light, pause
    const blurBox = (rgb, a) => { const c = canvas(256, 384), x = c.getContext('2d'); x.filter = 'blur(24px)'; x.fillStyle = `rgba(${rgb},${a})`; x.beginPath(); x.roundRect(66, 66, 124, 252, 24); x.fill(); return new THREE.CanvasTexture(c); };
    const shadow = sheet(blurBox('0,8,16', 0.8), 2.6, 4.0); shadow.position.set(-0.07, -0.12, -0.3); shadow.renderOrder = -3; body.add(shadow);
    const redGlow = sheet(blurBox('229,56,59', 0.8), 2.9, 4.3); redGlow.position.z = -0.25; redGlow.renderOrder = -2; body.add(redGlow);
    const rings = [0, 1].map(() => {
      const n = 200, pos = new Float32Array(n * 6), idx = []; for (let i = 0; i < n; i++) { const c = (i + 1) % n; idx.push(i, c, i + n, c, c + n, i + n); }
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xbfe0fb, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.geometry.setIndex(idx); m.frustumCulled = false; m.position.z = -0.1; m.renderOrder = -1; body.add(m);
      return { m, set(d, th) { [d, d + th].forEach((e, k) => { for (let i = 0; i < n; i++) { // four corners with 50 points each
        const c = Math.floor(i / 50), a = c * PI / 2 + (i % 50) / 49 * PI / 2, r = RAD + e, cx = (c === 0 || c === 3 ? 1 : -1) * (W / 2 - RAD), cy = (c < 2 ? 1 : -1) * (H / 2 - RAD), o = (k * n + i) * 3; pos[o] = cx + r * Math.cos(a); pos[o + 1] = cy + r * Math.sin(a); } }); m.geometry.attributes.position.needsUpdate = true; } };
    });
    const pause = new THREE.Group(); pause.position.set(0.52, 0.42, 0.5); scene.add(pause); const bars = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
    const dim = sheet(soft([[0, 'rgba(2,18,30,.62)'], [0.5, 'rgba(2,18,30,.34)'], [1, 'rgba(2,18,30,0)']]), 1.5, 1.5); pause.add(dim);
    [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.ShapeGeometry(rr(0.125, 0.48, 0.045), 16), bars); m.position.set(s * 0.125, 0, 0.01); m.renderOrder = 6; pause.add(m); });
    const anchor = new THREE.Vector3(); let last = '';
    if (document.fonts) ['400', '600'].forEach(k => document.fonts.load(`${k} 50px "${NAME}"`).then(() => { last = ''; }, () => {}));
    return { scene, camera, anchor, radius, button, pose(t, live, frozen, stop) {
      const call = stop ? 0 : ease(t, 2.5, 3.05), mood = stop ? 0 : ease(t, 2.6, 3.8), still = 1 - frozen, sec = call > 0 ? Math.max(0, Math.floor(live - 2.6)) : 0;
      const state = [Math.round(call * 60) / 60, sec, Math.round(frozen * 30) / 30, Math.round(mood * 40) / 40], key = state.join(); if (key !== last) { paint(...state); last = key; }
      const ringing = (1 - call) * still, beat = Math.pow(Math.max(0, Math.sin(live * 4.2)), 2) * ringing;
      body.rotation.set(0.02 + 0.006 * Math.sin(live * 0.8) * still, -0.3 + 0.014 * Math.sin(live * 0.6) * still, 0.005 * Math.sin(live * 46) * beat); body.position.x = 1.8 + 0.004 * Math.sin(live * 53) * beat;
      rings.forEach((r, i) => { const k = ((live * 0.55 + i * 0.5) % 1 + 1) % 1; r.set(0.03 + 0.2 * k, 0.012); r.m.material.opacity = 0.6 * Math.sin(PI * k) * ringing; r.m.visible = ringing > 0.002; });
      metal.uniforms.red.value = mood; metal.uniforms.grey.value = frozen; redGlow.material.opacity = mood * (0.75 + 0.08 * Math.sin(live * 2.2)); redGlow.visible = mood > 0.002;
      button.material.opacity = clamp(1 - call * 1.8); halo.material.opacity = button.material.opacity * mix(0.3 + 0.35 * beat, 0.95, frozen); const s = 1 + 0.03 * beat; button.scale.set(s, s, 1);
      pause.visible = frozen > 0.002; bars.opacity = frozen; dim.material.opacity = frozen; pause.scale.setScalar(0.9 + 0.1 * ease(frozen, 0, 1));
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true); button.getWorldPosition(anchor);
    } };
  }

  return {
    make(THREE, kit) {
      const one = (stop, length) => {
        const room = buildRoom(THREE), big = buildPhone(THREE, kit);
        const update = (t, live = t, frozen = 0) => {
          t = clamp(t, -2, length); const L = stop ? Math.min(live, 3.0) : live, fz = stop ? clamp(frozen) : 0; room.pose(t, L, stop); big.pose(t, L, fz, stop);
          return { phase: fz > 0 ? 'frozen' : t < 1.2 ? 'ringing' : t < 2.6 || stop ? 'reaching' : 'call' };
        };
        update(-2, -2, 0);
        return { scene: room.scene, camera: room.camera, front: big.scene, frontCamera: big.camera, length, update, anchor: big.anchor, anchorRadius: big.radius, button: big.button };
      };
      return { without: one(false, 5.0), with: one(true, 3.1) };
    },
    pixels(THREE, renderer) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const small = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      small.depthTexture = new THREE.DepthTexture(480, 270); small.depthTexture.type = THREE.UnsignedIntType;
      const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { img: { value: small.texture }, dep: { value: small.depthTexture }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, grey: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `varying vec2 u; uniform sampler2D img, dep; uniform vec2 px, nf; uniform float grey;
          float z(vec2 p){ float d = texture2D(dep, p).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
          void main(){
            vec2 p = (floor(u / px) + 0.5) * px; vec3 c = texture2D(img, p).rgb; float m = z(p);
            float l = z(p - vec2(px.x, 0.0)), r = z(p + vec2(px.x, 0.0)), o = z(p + vec2(0.0, px.y)), b = z(p - vec2(0.0, px.y));
            float e = max(max(m - l, m - r), max(m - o, m - b)), bend = max(abs(l + r - 2.0 * m), abs(o + b - 2.0 * m));
            float line = smoothstep(0.035, 0.09, e) * smoothstep(0.03, 0.07, bend);
            float lum = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.004), n = lum * 18.0, q = (floor(n) + smoothstep(0.3, 0.7, fract(n))) / 18.0;
            c *= mix(1.0, q / lum, 0.7); c = mix(c, c * vec3(0.4, 0.42, 0.52), line * 0.85);
            float k = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, pow(k, 0.92) * vec3(0.7, 0.86, 1.0), grey * 0.94);
            gl_FragColor = vec4(c, 1.0); }` });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), page = new THREE.Scene(), flat = new THREE.Camera(); quad.frustumCulled = false; page.add(quad);
      return { draw(target, scene, camera, w, h, grey = 0) {
        const s = Math.max(1, Math.round(h / 270)), W = Math.max(1, Math.ceil(w / s)), H = Math.max(1, Math.ceil(h / s)); if (small.width !== W || small.height !== H) small.setSize(W, H);
        const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(small); renderer.clear(true, true, true); renderer.render(scene, camera);
        mat.uniforms.px.value.set(1 / W, 1 / H); mat.uniforms.nf.value.set(camera.near, camera.far); mat.uniforms.grey.value = grey;
        renderer.setRenderTarget(target || null); renderer.render(page, flat); renderer.autoClear = auto;
      } };
    },
  };
})();
