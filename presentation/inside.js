// The scenes inside the two triangles: an evening living room as fine pixel art, and a phone in the same small pixels in front of it.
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
    const outside = add(scene, new THREE.PlaneGeometry(1.2, 1.2), glow(0xffffff, { map: new THREE.CanvasTexture(wc) }), WX, WY, WALL + 0.02, false);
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
    return { scene, camera, pose(t, live, stop, picked = false, calm = 1) {      // stop 1 = the hand stops before the button; picked = she takes the call after the pause, stop goes to 0; calm 0 = the fear is gone
      const breath = Math.sin(live * 1.7) * 0.5, look = ease(t, 0.85, 1.6), w = +stop, answer = 1 - w, go = picked ? 1 : stop ? ease(t, 1.25, 2.85) : ease(t, 1.25, 2.2);
      const lift = answer * ease(t, 2.2, 3.35), mood = calm * answer * ease(t, 2.9, 4.0), hold = answer * ease(t, 2.12, 2.28);
      torso.rotation.set(0.03 + 0.2 * go * (1 - lift) + 0.17 * mood + breath * 0.012, 0.18 * go * (1 - lift), -0.16 * go * (1 - lift) - 0.02 * mood);
      head.rotation.set(0.1 + 0.16 * look * (1 - lift) + 0.2 * mood + breath * 0.012, mix(-0.12, 0.62, look) * (1 - lift) + 0.06 * lift, -0.06 * look - 0.06 * lift);
      const bl = live - Math.floor(live / 2.9) * 2.9, shut = 1 - Math.exp(-Math.pow((bl - 1.9) / 0.07, 2)) * 0.92;
      eyes.forEach(e => { e.scale.y = shut * (1 + 0.15 * mood); });
      brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * mix(-0.12, 0.5, mood); b.position.y = 0.142 + 0.004 * look + 0.003 * mood; });
      mouth.scale.y = mix(mix(1, 0.6, look), -0.9, mood); mouth.position.y = 0.046 + 0.014 * mood;
      seat.updateMatrixWorld(true); const loc = v => seat.worldToLocal(v.clone());
      const sL = loc(torso.localToWorld(V(0.168, 0.44, 0))), sR = loc(torso.localToWorld(V(-0.168, 0.44, 0)));
      const table = loc(home).add(V(-0.035, mix(0.055, 0.125, w), mix(-0.045, -0.035, w))), rest = V(0.1, 0.655, 0.2), ear = loc(head.localToWorld(V(0.132, -0.012, 0.035)));
      const H = rest.clone().lerp(table, go); H.y += 0.1 * Math.sin(go * PI); H.lerp(ear, lift); H.z += 0.13 * Math.sin(lift * PI); H.x += 0.05 * Math.sin(lift * PI);
      const dir = V(-0.75, -0.12, 0.6).lerp(V(0.6, -0.35, 0.55), go).lerp(V(-0.12, 1, 0.08), lift), nor = V(0.1, -1, 0.1).lerp(V(-0.95, -0.1, 0.1), lift);
      near.set(sL, H, V(0.75, -1, -0.35).lerp(V(0.5, -0.45, 1), lift), dir, nor);
      const chest = loc(torso.localToWorld(V(-0.03, 0.335, 0.165))), R = V(-0.1, 0.655, 0.2).lerp(chest, mood); R.z += 0.06 * Math.sin(mood * PI);
      far.set(sR, R, V(-0.8, -1, -0.1), V(0.75, -0.12, 0.6).lerp(V(0.9, 0.32, 0.05), mood), V(-0.1, -1, 0.1).lerp(V(0, -0.1, -1), mood));
      // phone: on the table, then in the hand
      seat.updateMatrixWorld(true); const q = near.palm.getWorldQuaternion(new THREE.Quaternion());
      const P = near.palm.localToWorld(V(0, 0.055, 0.026)), ringing = picked ? w : 1 - answer * ease(t, 2.5, 2.7), buzz = ringing * Math.pow(Math.max(0, Math.sin(live * 4.2)), 2);
      phone.position.copy(home).lerp(P, hold); phone.quaternion.copy(flat).slerp(q, Math.max(hold * 0.15, lift)); phone.position.x += Math.sin(live * 70) * 0.0015 * buzz * (1 - hold);
      const dark = 1 - 0.74 * answer * ease(t, 1.95, 2.3); lit.material.color.setRGB((0.5 + 0.2 * buzz) * dark, (0.75 + 0.15 * buzz) * dark, 0.95 * dark); ring.intensity = (0.5 + 0.6 * buzz) * (1 - lift * 0.7);
      const flick = 1 + 0.012 * Math.sin(live * 9.1) * Math.sin(live * 2.3), L = mix(1, 0.2, mood) * flick;
      spot.intensity = 0.95 * L; bulb.intensity = 1.05 * L; shade.material.color.setRGB(mix(0.72, 1, L), mix(0.46, 0.85, L), mix(0.27, 0.58, L)); fill.intensity = 0.62 * mix(1, 0.3, mood); red.intensity = mood * (0.86 + 0.14 * Math.sin(live * 2.2) + 0.06 * Math.sin(live * 5.1)); moon.intensity = 0.32 + 0.1 * mood; outside.material.color.setRGB(mix(1, 0.5, mood), mix(1, 0.32, mood), mix(1, 0.42, mood));
      const push = ease(picked ? 3.2 : t, -0.5, 3.2); camera.position.set(0.36 + 0.02 * push, 1.2, 4.35 - 0.16 * push); camera.lookAt(0.36, 0.95, 0); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    } };
  }

  // ---------------------------------------------------------------- the big phone: pixel art, one unit of this scene is one small pixel
  const FONT = {
    U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.', n: '.....|.....|#.##.|##..#|#...#|#...#|#...#', k: '#...|#...|#..#|#.#.|##..|#.#.|#..#', o: '.....|.....|.###.|#...#|#...#|#...#|.###.', w: '.....|.....|#...#|#...#|#.#.#|#.#.#|.#.#.',
    u: '.....|.....|#...#|#...#|#...#|#..##|.##.#', m: '.......|.......|#.##.#.|##.##.#|#..#..#|#..#..#|#..#..#', b: '#....|#....|#.##.|##..#|#...#|#...#|####.', e: '.....|.....|.###.|#...#|#####|#....|.###.', r: '....|....|#.##|##..|#...|#...|#...',
    I: '###|.#.|.#.|.#.|.#.|.#.|###', c: '.....|.....|.###.|#....|#....|#...#|.###.', i: '#|.|#|#|#|#|#', g: '.....|.....|.####|#...#|#...#|.####|....#|.###.', a: '.....|.....|.###.|....#|.####|#...#|.####', l: '#.|#.|#.|#.|#.|#.|.#',
    D: '####.|#...#|#...#|#...#|#...#|#...#|####.', A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', p: '.....|.....|#.##.|##..#|#...#|####.|#....|#....', t: '.#..|.#..|###.|.#..|.#..|.#.#|..#.', ' ': '..', ':': '.|.|#|.|#|.|.',
    0: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 1: '..#..|.##..|..#..|..#..|..#..|..#..|.###.', 2: '.###.|#...#|....#|...#.|..#..|.#...|#####', 3: '.###.|#...#|....#|..##.|....#|#...#|.###.', 4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
    5: '#####|#....|####.|....#|....#|#...#|.###.', 6: '.###.|#....|####.|#...#|#...#|#...#|.###.', 7: '#####|....#|...#.|...#.|..#..|..#..|..#..', 8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.', 9: '.###.|#...#|#...#|#...#|.####|....#|.###.',
  };
  Object.keys(FONT).forEach(k => { FONT[k] = FONT[k].split('|'); });
  const ICON = {
    down: ['....#########....', '..#############..', '.###############.', '#################', '######.....######', '#####.......#####', '.###.........###.'],
    up: ['..##.........', '.####........', '#####........', '#####........', '####.........', '####.........', '.####........', '.#####...#...', '..#####.###..', '...#########.', '....#########', '.....#######.', '.......####..'],
    keys: [['#...###....', '.#.#####...', '..#.####...', '...#.###...', '.#..#.##.#.', '.#...#.#.#.', '..#...#.#..', '...###.#...', '.....#..#..', '...#####.#.'],
      ['##..##..##', '##..##..##', '..........', '..........', '##..##..##', '##..##..##', '..........', '..........', '##..##..##', '##..##..##'],
      ['....#....#.', '...##..#..#', '#####...#.#', '#####.#.#.#', '#####.#.#.#', '#####.#.#.#', '#####...#.#', '...##..#..#', '....#....#.'],
      ['....##....', '....##....', '....##....', '....##....', '##########', '##########', '....##....', '....##....', '....##....', '....##....'],
      ['#######....', '########..#', '########.##', '###########', '###########', '########.##', '########..#', '#######....'],
      ['...####...', '..######..', '..######..', '..######..', '...####...', '..........', '..######..', '.########.', '##########', '##########']],
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // distance of a pixel centre to the edge of a rounded box, below 0 = inside
  const edgeOf = (x, y, bx, by, w, h, r) => { const a = Math.abs(x + 0.5 - bx - w / 2) - w / 2 + r, b = Math.abs(y + 0.5 - by - h / 2) - h / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };

  function buildPhone(THREE, kit) {
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-240, 240, 135, -135, 0.1, 40); camera.position.z = 10;
    const LIME = (kit.colors || {}).lime === undefined ? 0xafca0b : new THREE.Color(kit.colors.lime).getHex(), PW = 104, PH = 208, LEFT = 327, TOP = 27;
    // a picture made of pixels: left and top count from the upper left corner of the 480 x 270 picture (or of the parent)
    const sprite = (w, h, back = 0) => {
      const data = new Uint8Array(w * h * 4), tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      const wipe = () => { const [r, g, b] = hex(back); for (let i = 0; i < data.length; i += 4) { data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 0; } }; wipe();
      const put = (x, y, c, a = 1) => {
        if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return; const i = ((h - 1 - y) * w + x) * 4, o = data[i + 3] / 255, n = a + o * (1 - a), q = hex(c);
        for (let k = 0; k < 3; k++) data[i + k] = Math.round((q[k] * a + data[i + k] * o * (1 - a)) / n); data[i + 3] = Math.round(n * 255);
      };
      const each = f => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f(x, y); };
      const round = (bx, by, bw, bh, r, c, a = 1) => { for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) if (edgeOf(x, y, bx, by, bw, bh, r) < 0) put(x, y, c, a); };
      const rows = (m, x, y, c, a = 1, s = 1) => m.forEach((row, j) => { for (let i = 0; i < row.length * s; i++) if (row[Math.floor(i / s)] === '#') for (let k = 0; k < s; k++) put(x + i, y + j * s + k, c, a); });
      const long = (t, s = 1) => [...t].reduce((n, k) => n + (FONT[k][0].length + 1) * s, -s);
      const text = (t, x, y, c, a = 1, s = 1) => { [...t].forEach(k => { rows(FONT[k], x, y, c, a, s); x += (FONT[k][0].length + 1) * s; }); };
      const middle = (t, x, y, c, a = 1, s = 1) => text(t, Math.round(x - long(t, s) / 2), y, c, a, s);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); mesh.frustumCulled = false;
      tex.needsUpdate = true; return { mesh, tex, put, each, round, rows, text, middle, wipe, w, h };
    };
    const place = (p, s, x, y, order) => { s.mesh.position.set(x + s.w / 2, -y - s.h / 2, 0); s.mesh.renderOrder = order; p.add(s.mesh); return s; };
    const body = new THREE.Group(); body.position.set(LEFT - 240, 135 - TOP, 0); scene.add(body);

    // behind the phone: shadow, red light, two rings
    const M = 34, shadow = place(body, sprite(PW + 2 * M, PH + 2 * M, 0x04101c), -M - 3, -M + 5, 1), redGlow = place(body, sprite(PW + 2 * M, PH + 2 * M, 0xe5383b), -M, -M, 2);
    shadow.each((x, y) => { const d = edgeOf(x, y, M, M, PW, PH, 16); if (d < 10) shadow.put(x, y, 0x04101c, d < 0 ? 0.5 : [0.42, 0.33, 0.23, 0.14, 0.06][Math.floor(d / 2)]); });
    redGlow.each((x, y) => { const d = edgeOf(x, y, M, M, PW, PH, 16), k = Math.floor(Math.max(d, 0) / 4); if (k < 8) redGlow.put(x, y, 0xe5383b, 0.62 * Math.pow(1 - k / 8, 1.7)); });
    const ringOf = []; for (let d = 2; d <= 17; d++) { const s = sprite(PW + 2 * M, PH + 2 * M, 0xbfe0fb); s.each((x, y) => { const e = edgeOf(x, y, M - d, M - d, PW + 2 * d, PH + 2 * d, 16 + d); if (e < 0 && e >= -2) s.put(x, y, 0xbfe0fb); }); ringOf.push(s.tex); }
    const rings = [0, 1].map(() => place(body, sprite(PW + 2 * M, PH + 2 * M), -M, -M, 3).mesh);

    // the phone itself
    const P = 4, pic = place(body, sprite(PW + 2 * P, PH + 2 * P, 0x0a1320), -P, -P, 5), WALLPAPER = [0x5b93c3, 0x4583b5, 0x2d72a6, 0x146296, 0x075483, 0x05466f, 0x043a5d, 0x032e4b];
    const XD = 28.5, XA = 75.5, YB = 163.5, BR = 13.5;
    // the dark caller: hood without a face, two narrow red eyes (r = radius of the round picture)
    const NIGHT = [0x09060a, 0x10060b, 0x1a070d, 0x270912, 0x370b16, 0x4a0e1b, 0x601120, 0x771526];
    const hooded = (s, cx, cy, r, a) => { for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5) - r; if (d >= 0) continue; const k = 21 / r, X = Math.abs(x + 0.5) * k, Y = (y + 0.5) * k; let q = d > -1.5 ? 0xe5383b : [0x8e1a2a, 0x7a1524, 0x64111e, 0x4e0e19][Math.min(3, Math.floor((Y + 21) / 10.5))];
      if (d <= -1.5) {
        const w = Y < 5 ? (Y < -17 ? -1 : 13 * Math.pow((Y + 17) / 22, 0.52)) : 13 + (Y - 5) * 0.95; if (X < w) q = w - X < 1.6 * k ? 0x43101b : 0x1c080f;
        if (Math.hypot(X / 8.2, (Y + 0.5) / 10.5) < 1) q = 0x040205;
      }
      s.put(cx + x + P, cy + y + P, q, a);
    } };
    const eyesAt = (s, cx, cy, r, open, a) => { if (open <= 0 || a <= 0) return; const tall = open > 0.6 ? 2 : 1, w = r > 18 ? 6 : 4; [-1, 1].forEach(m => { for (let i = 0; i < w; i++) {
      const x = m > 0 ? cx + 1 + i : cx - 2 - i, y = cy - 1 - Math.floor(i / 2); for (let j = -1; j <= tall; j++) s.put(x + P, y + j + P, 0xb01020, 0.4 * open * a); for (let j = 0; j < tall + (r > 18 && open > 0.9 && i > 1 && i < 5 ? 1 : 0); j++) s.put(x + P, y + j + P, i === 2 || i === 3 ? 0xff8a70 : 0xff2a30, open * a);
    } }); };
    const paint = (call, sec, cold, mood, evil = 0) => {
      const tint = h => { const [r, g, b] = hex(h), l = 0.3 * r + 0.59 * g + 0.11 * b; return Math.round(mix(r, l * 0.86, cold)) << 16 | Math.round(mix(g, l * 0.97, cold)) << 8 | Math.round(mix(b, Math.min(255, l * 1.07), cold)); };
      const blend = (a, b, k) => { const p = hex(a), q = hex(b); return Math.round(mix(p[0], q[0], k)) << 16 | Math.round(mix(p[1], q[1], k)) << 8 | Math.round(mix(p[2], q[2], k)); };
      const O = P, warm = h => tint(blend(h, 0x8c3a44, mood * 0.45)), c = pic; c.wipe();
      const disc = (x, y, r, h, a = 1) => c.round(Math.round(x - r) + O, Math.round(y - r) + O, Math.round(2 * r), Math.round(2 * r), r, h, a);
      // side of the body, buttons, frame
      [[3, 2, 0x0b131d], [2, 1, 0x3a4858], [1, 1, 0x55677a]].forEach(k => c.round(O + k[0], O + k[1], PW, PH, 16, warm(k[2])));
      [[-1, 46, 16], [-1, 67, 16]].forEach(k => c.round(O + k[0], O + k[1], 2, k[2], 0.5, warm(0x8c9eb0)));
      c.round(O, O, PW, PH, 16, warm(0x2c3947));
      c.each((x, y) => {
        const X = x - O, Y = y - O, d = edgeOf(X, Y, 0, 0, PW, PH, 16); if (d >= -1) return;
        if (d >= -3) { const k = (PW - X) / PW * 0.55 + (PH - Y) / PH * 0.45; c.put(x, y, warm(d >= -2 ? (k > 0.72 ? 0xf2f7fb : k > 0.45 ? 0xcdd9e4 : k > 0.25 ? 0x9fb0c0 : 0x7d8fa1) : (k > 0.6 ? 0xa9bac9 : 0x71839a))); return; }
        const e = edgeOf(X, Y, 6, 6, PW - 12, PH - 12, 11); if (e >= 0) { c.put(x, y, 0x070b11); return; }
        const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16, v = clamp((Y - 6) / (PH - 12) * 0.86 + (X - 6) / (PW - 12) * 0.2 - 0.02) * 7, n = Math.floor(v), f = v - n, step = Math.min(7, n + (f > 0.62 + 0.38 * b ? 1 : 0));
        let q = WALLPAPER[step]; if (mood > 0) { const r = mood * clamp(1.15 - Math.hypot((X - PW) / 100, (Y - 105) / 120)) * 5, i = Math.floor(r) + (r - Math.floor(r) > 0.5 + 0.5 * b ? 1 : 0); q = blend(q, 0xa3222e, i * 0.14); }
        if (evil > 0) { const g = clamp((Y - 10) / (PH - 20) * 0.9 + (X - 52) / PW * 0.22) * 7, m = Math.floor(g); q = blend(q, NIGHT[Math.min(7, m + (g - m > 0.5 + 0.45 * b ? 1 : 0))], evil); }
        c.put(x, y, tint(q));
      });
      const white = 0xffffff, ink = tint(blend(0x03263f, 0x3a1020, mood * 0.6));
      // top line
      c.text('18:12', 13 + O, 12 + O, white); c.round(41 + O, 11 + O, 22, 9, 4.5, 0x05080d); c.round(56 + O, 14 + O, 3, 3, 1.5, 0x24425f); c.put(56 + O, 14 + O, 0x5d8db5);
      for (let i = 0; i < 4; i++) for (let j = 0; j <= 1 + i * 1.7; j++) c.put(67 + i * 2 + O, 18 - j + O, white);
      c.round(77 + O, 12 + O, 13, 7, 1.5, white); c.round(78 + O, 13 + O, 11, 5, 0.5, tint(0x2d72a6)); c.round(79 + O, 14 + O, 7, 3, 0, white); for (let j = 14; j < 17; j++) c.put(90 + O, j + O, white);
      // caller
      const ay = 47, ar = Math.round(mix(17, 21, call)), big = ar > 15; disc(52, ay, ar, white, 0.85); disc(52, ay, ar - 1, tint(0x3b7cae)); disc(52, ay, ar - 1, 0xa3222e, 0.3 * mood);
      for (let y = ay - ar; y < ay + ar; y++) for (let x = 52 - ar; x < 52 + ar; x++) {
        if (edgeOf(x, y, 52 - ar, ay - ar, 2 * ar, 2 * ar, ar) >= -2) continue; const s = ar / 17, h = edgeOf(x, y, 52 - Math.round(6 * s), ay - Math.round(10 * s), 2 * Math.round(6 * s), 2 * Math.round(6 * s), 6 * s), b = Math.hypot((x + 0.5 - 52) / (11 * s), (y + 0.5 - ay - 14 * s) / (10 * s));
        if (h < 0 || b < 1) c.put(x + O, y + O, white, x >= 52 + (h < 0 ? 3 : 6) * s ? 0.8 : 1);
      }
      if (evil > 0) hooded(c, 52, ay, ar, evil);
      const ny = 73; if (call <= 0) [['Unknown', ny], ['number', ny + 18]].forEach(k => { c.middle(k[0], 52 + O, k[1] + 1 + O, ink, 0.75, 2); c.middle(k[0], 52 + O, k[1] + O, white, 1, 2); });
      const off = clamp(1 - call * 2.4), on = clamp(call * 2 - 1); c.middle('Incoming call', 52 + O, 114 + O, ink, 0.6 * off); c.middle('Incoming call', 52 + O, 113 + O, 0xe4f0fa, off);
      if (on > 0) {
        const time = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; c.middle(time, 52 + O, 113 + O, 0x0a0306, 0.75 * on, 2); c.middle(time, 52 + O, 112 + O, 0xff4348, on, 2);
      }
      // red button
      const rx = Math.round(mix(15, 39, call)), ry = Math.round(mix(150, 165, call)); c.round(rx + O, ry + 1 + O, 27, 27, 13.5, tint(0x8f1d24)); c.round(rx + O, ry + O, 27, 27, 13.5, tint(0xe5383b)); c.rows(ICON.down, rx + 5 + O, ry + 10 + O, white);
      c.middle('Decline', XD + O, 183 + O, white, off * (1 - cold)); c.round(36 + O, 198 + O, 32, 2, 0, white, 0.7);
      c.tex.needsUpdate = true;
    };

    // what lives on the call screen: name with a short glitch, eyes, growling voice line (12 pictures a second)
    const act = place(body, sprite(PW + 2 * P, PH + 2 * P, 0x2a0710), -P, -P, 6), wave = (a, n) => { const v = Math.sin(a * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
    const perform = (tick, call, evil, hint) => {
      act.wipe(); const now = tick / 12, g = call >= 1 ? tick % 31 : 99, slip = g < 2 ? 1 : g === 3 ? -1 : 0;
      if (hint > 0) { hooded(act, 52, 47, 17, 0.9 * hint); eyesAt(act, 52, 46, 17, 1, hint); }
      if (call > 0) [['Unknown', 73, 4, 1], ['number', 91, 2, -1]].forEach(k => {
        const long = [...k[0]].reduce((n, q) => n + (FONT[q][0].length + 1) * 2, -2);
        [[0, 1, evil > 0.5 ? 0x0a0306 : 0x03263f, 0.75], ...(slip ? [[2 * slip, 0, 0xff2a30, 0.9]] : []), [0, 0, 0xffffff, 1]].forEach(l => { let x = Math.round(52 + P - long / 2); [...k[0]].forEach(q => { FONT[q].forEach((row, j) => { const dx = slip && (j === k[2] || j === k[2] + 1) ? 4 * slip * k[3] : 0; for (let i = 0; i < row.length; i++) if (row[i] === '#') for (let a = 0; a < 4; a++) act.put(x + i * 2 + (a & 1) + dx + l[0], k[1] + P + j * 2 + (a >> 1) + l[1], l[2], l[3]); }); x += (FONT[q][0].length + 1) * 2; }); });
      });
      if (evil > 0) {
        const open = clamp(evil * 2 - 1) * (tick % 67 < 2 ? 0.35 : 1); eyesAt(act, 52, 47, 21, open, 1);
        const loud = (0.55 + 0.45 * Math.sin(now * 2.1) * Math.sin(now * 5.3 + 1)) * evil, beat = Math.floor(tick / 2), high = n => { const x = n / 14, env = Math.pow(Math.sin(PI * clamp(x)), 0.8); return (n & 1 ? 1 : -1) * (2 + 13 * loud * wave(n, beat) + 3 * loud) * env; };
        for (let X = 11; X < 93; X++) { const u = (X - 11) / 82 * 14, n = Math.floor(u), y = mix(high(n), high(n + 1), u - n), z = mix(high(n), high(n + 1), Math.min(1, u - n + 14 / 82)), a = Math.round(Math.min(y, z)), b = Math.max(a + 1, Math.round(Math.max(y, z))), edge = clamp(Math.min(X - 10, 93 - X) / 8);
          for (let Y = a - 2; Y < b + 2; Y++) act.put(X + P, 146 + Y + P, 0xb3122a, 0.35 * evil * edge); for (let Y = a; Y < b; Y++) act.put(X + P, 146 + Y + P, Math.abs(Y) < 4 ? 0xff6a5c : 0xf02a36, evil * edge); }
      }
      act.tex.needsUpdate = true;
    };
    // dark smoke and thin red cracks that crawl from the phone into the room
    const gloom = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1800), new THREE.MeshBasicMaterial({ color: 0x0c0410, transparent: true, opacity: 0, depthTest: false, depthWrite: false })); gloom.renderOrder = 0; scene.add(gloom);
    const FW = 190, FH = 250, fume = place(body, sprite(FW, FH, 0x12040a), -FW + 30, -20, 4), cracks = [];
    [[26, 0.42, -0.1, 70], [62, 0.2, 0.15, 118], [104, -0.1, -0.12, 96], [139, 0.15, 0.2, 128], [183, -0.12, 0.1, 88], [208, 0.1, -0.2, 60]].forEach((k, n) => {
      const walk = (x, y, slope, size, from, seed) => { let v = slope; for (let i = 0; i < size; i++) { if (i % 7 === 0) v = slope + (wave(seed, i) - 0.5) * 2.6; y += clamp(v, -1.3, 1.3); x--; const at = from + i; cracks.push([x, Math.round(y), at / 128, i / size]); if (Math.abs(v) > 0.9) cracks.push([x, Math.round(y - Math.sign(v)), at / 128, i / size]); if (from === 0 && (i === 22 || i === 50) && i < size - 20) walk(x, y, i === 22 ? 0.9 : -0.8, size * 0.28, at, seed + i + 3); } };
      walk(FW - 29, k[0] + 18, k[1], k[3], 0, n * 17 + 5);
    });
    const smoulder = (tick, grow) => {
      fume.wipe(); const now = tick / 12, puffs = []; for (let i = 0; i < 22; i++) { const life = ((now * 0.09 + i * 0.618) % 1 + 1) % 1, r = 15 + 17 * life; puffs.push([FW - 24 - life * 105 * grow, 24 + wave(i, 3) * 190 - life * 16 + 5 * Math.sin(now * 0.7 + i * 2), r, Math.sin(PI * Math.pow(life, 0.45)) * grow * 0.6]); }
      fume.each((x, y) => { let d = 0; const sx = x + 7 * Math.sin(y * 0.13 + now * 0.5) + 3 * Math.sin(y * 0.37 - x * 0.1), sy = y + 6 * Math.sin(x * 0.11 - now * 0.4) + 2.5 * Math.sin(x * 0.31 + y * 0.12); for (const p of puffs) { const dx = (sx - p[0]) / (p[2] * 1.5), dy = (sy - p[1]) / (p[2] * 0.75), q = 1 - dx * dx - dy * dy; if (q > 0) d += q * p[3]; } const n = Math.min(4, Math.floor(d * 4.2 + 0.4)); if (n > 0) fume.put(x, y, 0x12040a, n * 0.15); });
      const pulse = 0.82 + 0.18 * Math.sin(now * 2.2); cracks.forEach(k => { const a = clamp((grow * 1.15 - k[2]) * 9); if (a > 0) { fume.put(k[0], k[1] + 1, 0x1a0308, 0.6 * a); fume.put(k[0], k[1], k[3] < 0.35 ? 0xff4a44 : k[3] < 0.7 ? 0xd92532 : 0x9a1826, a * pulse); } });
      fume.tex.needsUpdate = true;
    };

    // Accept: its own pictures, so that the film can take the lime disc over
    const button = new THREE.Group(); button.position.set(XA, -YB, 0); body.add(button);
    const halo = place(button, sprite(71, 71, LIME), -35.5, -35.5, 6), face = place(button, sprite(27, 27, LIME), -13.5, -13.5, 7), sign = place(button, sprite(45, 48, 0xffffff), -22.5, -13.5, 8);
    halo.each((x, y) => { const d = Math.hypot(x - 35, y - 35) - BR, k = Math.floor(Math.max(0, d) / 3); if (k < 6 && edgeOf(x + 40, y + 128, 6, 6, PW - 12, PH - 12, 11) < 0) halo.put(x, y, LIME, [0.62, 0.44, 0.3, 0.19, 0.1, 0.04][k]); });
    face.round(0, 0, 27, 27, 13.5, LIME); sign.each((x, y) => { if (edgeOf(x, y, 9, 0, 27, 27, 13.5) < 0 && edgeOf(x, y, 9, -1, 27, 27, 13.5) >= 0) sign.put(x, y, 0x6f8206); });
    sign.rows(ICON.up, 16, 7, 0xffffff); sign.middle('Accept', 22.5, 33, 0xffffff);

    // pause
    const pause = place(scene, sprite(60, 72, 0x03121f), 252 - 240, 66 - 135, 9);
    [[7, 8], [34, 8]].forEach(k => { pause.round(k[0], k[1] + 1, 19, 56, 5, 0x03121f, 0.35); pause.round(k[0] + 1, k[1] + 4, 19, 56, 5, 0x03121f, 0.4); });
    [[7, 8], [34, 8]].forEach(k => { pause.round(k[0], k[1], 19, 56, 5, 0x03121f); pause.round(k[0] + 2, k[1] + 2, 15, 52, 3.4, 0xb9cede); pause.round(k[0] + 2, k[1] + 2, 15, 50, 3.4, 0xffffff); });

    const anchor = new THREE.Vector3(); let last = '', lastAct = '', lastFume = '';
    return { scene, camera, anchor, radius: BR, button, sprite, place, body, pause: pause.mesh, pose(t, live, frozen, stop, calm = 1) {
      const call = stop ? 0 : ease(t, 2.5, 3.05), mood = stop ? 0 : ease(t, 2.9, 4.0), still = 1 - frozen, sec = call > 0 ? Math.max(0, Math.floor(live - 2.6)) : 0;
      const state = [Math.round(call * 60) / 60, sec, Math.round(frozen * 30) / 30, Math.round(mood * 40) / 40, stop ? 0 : Math.round(ease(t, 2.6, 3.45) * 30) / 30], key = state.join(); if (key !== last) { paint(...state); last = key; }
      const evil = state[4], tick = Math.floor(live * 12 + 0.001), hint = stop ? 0 : Math.round(6 * ease(t, 1.3, 1.45) * (1 - ease(t, 1.62, 1.85))) / 6, grow = stop ? 0 : Math.round(ease(t, 2.9, 4.7) * 60) / 60;
      act.mesh.visible = call > 0 || hint > 0; if (act.mesh.visible) { const k = [tick, state[0], evil, hint].join(); if (k !== lastAct) { perform(tick, state[0], evil, hint); lastAct = k; } }
      gloom.material.opacity = 0.34 * mood * calm; gloom.visible = gloom.material.opacity > 0.002;
      fume.mesh.visible = grow > 0 && calm > 0.002; fume.mesh.material.opacity = calm; if (fume.mesh.visible) { const k = tick + '/' + grow; if (k !== lastFume) { smoulder(tick, grow); lastFume = k; } }
      const ringing = (1 - call) * still, beat = Math.pow(Math.max(0, Math.sin(live * 4.2)), 2) * ringing;
      body.position.x = LEFT - 240 + Math.round(1.2 * Math.sin(live * 53) * beat);
      rings.forEach((m, i) => { const k = ((live * 0.55 + i * 0.5) % 1 + 1) % 1; m.material.map = ringOf[Math.min(ringOf.length - 1, Math.floor(k * ringOf.length))]; m.material.opacity = 0.75 * Math.sin(PI * k) * ringing; m.visible = ringing > 0.002; });
      redGlow.mesh.material.opacity = calm * mood * (0.85 + 0.08 * Math.sin(live * 2.2)); redGlow.mesh.visible = redGlow.mesh.material.opacity > 0.002;
      const there = clamp(1 - call * 1.8); face.mesh.material.opacity = there; halo.mesh.material.opacity = there * mix(0.3 + 0.5 * beat, 0.95, frozen); sign.mesh.material.opacity = clamp(1 - call * 2.4) * still; sign.mesh.visible = sign.mesh.material.opacity > 0.002;
      pause.mesh.visible = frozen > 0.002; pause.mesh.material.opacity = frozen;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true); button.getWorldPosition(anchor);
    } };
  }

  // ---------------------------------------------------------------- the Guardian jumps out of the call (second scene only); pixel coordinates of the phone's camera, time g runs 0 to 2.4 seconds
  FONT.G = FONT.G || '.###.|#...#|#....|#.###|#...#|#...#|.####'.split('|'); FONT.s = FONT.s || '.....|.....|.####|#....|.###.|....#|####.'.split('|'); FONT.C = FONT.C || '.###.|#...#|#....|#....|#....|#...#|.###.'.split('|'); FONT.d = FONT.d || '....#|....#|.##.#|#..##|#...#|#...#|.####'.split('|');
  function buildGuard(THREE, big) {
    const COLOR = { white: '#ffffff', light: '#6EA1CF', blue: '#006EAD', dark: '#003A5D', lime: '#AFCA0B' }, UP = 2.222, STAND = [15, -26], DOOR = [139, -12], DOME = [-80, -62, 148, 168], ACCEPT = [139.5, -70.5];
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-240, 240, 135, -135, 1, 9000); camera.position.z = 4500;
    const hero = AGENT.make(THREE, { COLOR, OUTLINES, wx: x => x * 9 / 33.65, wy: y => -y * 9 / 33.65, K: 9 / 33.65, CY: 0 }), rig = new THREE.Group(); rig.add(hero.group); scene.add(rig); hero.group.position.set(0, 0, 0);
    let glow = null, light = null; const arms = [];
    hero.group.traverse(m => { if (!m.isMesh) return; const u = m.material.uniforms || {}; if (u.uG) glow = m; if (m.renderOrder === 9) light = m; if (m.renderOrder === 2 && m.shape) arms.push(m);
      if (u.uLook) m.material.fragmentShader = m.material.fragmentShader.replace('fwidth(p)', 'vec2(.225)'); });           // the face keeps its proportions at every size
    const plane = (order, uniforms, body) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(720, 540), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms,
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 p; float rnd(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }\n' + body })); m.renderOrder = order; m.frustumCulled = false; big.scene.add(m); return m; };
    const num = v => ({ value: v }), dome = new THREE.Vector4(0, 0, 0.01, 0.01);
    // the shield: hexagons of thin lines, a bright edge, and the red waves that end at it
    const shield = plane(0, { uDome: num(dome), uOpen: num(0), uLive: num(0), uG: num(0) }, `uniform vec4 uDome; uniform float uOpen, uLive, uG;
      float far(vec2 q){ vec2 d = q - uDome.xy; if (d.y < -.62 * uDome.w) return 9.; if (d.y < 0.) d.y = 0.; return length(d / uDome.zw); }
      void over(inout vec4 a, vec3 c, float k){ float n = k + a.a * (1. - k); a.rgb = (c * k + a.rgb * a.a * (1. - k)) / max(n, .001); a.a = n; }
      void main(){ vec2 q = floor(p) + .5; vec4 o = vec4(0.); float d = far(q), w = 1. / uDome.z;
        for (int i = 0; i < 3; i++) { float t = (uG - 1.32 - float(i) * .24) / .62; if (t <= 0. || t >= 1.) continue;                        // red waves from the phone
          vec2 v = q - vec2(139., 4.); float R = 50. + 110. * t, r = length(v * vec2(1., .72)); 
          if (d > 1.015 && v.x < 0. && abs(r - R) < 3.2 && abs(v.y) < -v.x * 1.5) over(o, mix(vec3(.42,.02,.06), vec3(.90,.14,.18), step(abs(r - R), 1.3)), .95 * smoothstep(1., .72, t)); }
        if (uOpen > .01 && d < 1.) {
          vec2 h = q - vec2(-80., -62.), z = vec2(22., 38.), a = mod(h, z) - z * .5, b = mod(h - z * .5, z) - z * .5, c = dot(a, a) < dot(b, b) ? a : b, id = h - c; vec2 e = abs(c);
          float line = step(10., max(e.x, e.x * .5 + e.y * .866)), tw = .5 + .5 * sin(uLive * 1.1 + rnd(floor(id + .5)) * 6.283), near = smoothstep(.45, 1., d);
          over(o, vec3(.43,.63,.81), (.03 + .13 * near * near) * uOpen);
          over(o, vec3(.62,.84,1.), line * (.05 + .42 * near * near + .10 * tw * near) * uOpen);
          float hit = 0.; for (int i = 0; i < 3; i++) { float t = uG - 1.50 - float(i) * .24; hit += step(0., t) * exp(-max(t, 0.) * 7.) * exp(-length(q - vec2(66., -8. + float(i) * 22.)) / 26.); }
          over(o, vec3(.86,.96,1.), clamp(hit, 0., 1.) * (.35 + .5 * line));
          if (d > 1. - 4.2 * w) over(o, vec3(.43,.63,.81), .55 * uOpen); if (d > 1. - 2.1 * w) over(o, vec3(.80,.93,1.), .95 * uOpen); }
        if (o.a < .004) discard; gl_FragColor = o; }`);
    // the phone's screen bursts open: light squares, first from the middle to the edge, then back
    const door = plane(8.4, { uK: num(0), uLive: num(0) }, `uniform float uK; void main(){ vec2 q = floor(p) + .5 - vec2(139., 4.), b = abs(q) - vec2(46., 98.) + 11.; if (length(max(b, 0.)) + min(max(b.x, b.y), 0.) > 11.) discard;
      vec2 c = floor(q / 4.); float n = rnd(c), d = length((c * 4. + 2.) / vec2(50., 104.)), k = uK * 1.75 - d * .75 - n * .3; if (k <= 0.) discard;
      vec3 a = k > .62 ? (n > .80 - .5 * smoothstep(.25, 1., d) ? vec3(.80,.93,1.) : vec3(1.)) : k > .36 ? vec3(.80,.93,1.) : k > .16 ? vec3(.43,.63,.81) : vec3(0.,.43,.68); gl_FragColor = vec4(a, 1.); }`);
    // flying pixels: light ones out of the screen, red ones from the waves that break at the shield
    const COUNT = 150, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true }), COUNT), m4 = new THREE.Matrix4(), tone = new THREE.Color(), BLUES = ['#ffffff', '#cfe9ff', '#6EA1CF', '#006EAD'], REDS = ['#e5383b', '#a3222e', '#ff8a80'];
    bits.renderOrder = 8.6; bits.frustumCulled = false; for (let i = 0; i < COUNT; i++) bits.setColorAt(i, tone.set(i < 90 ? BLUES[i % 4] : REDS[i % 3])); big.scene.add(bits);
    // the dark screen at the end
    const off = big.sprite(92, 196, 0x050b14); off.round(0, 0, 92, 196, 11, 0x050b14); off.round(0, 0, 92, 196, 11, 0x0a1a2a); off.round(1, 1, 90, 194, 10, 0x050b14);
    off.each((x, y) => { const X = Math.abs(x + 0.5 - 46), Y = y - 48, half = Y < 24 ? 19 : 19 - (Y - 24) * 0.95, inner = Y < 23 ? 16 : 16 - (Y - 23) * 0.95; if (Y >= 0 && Y < 44 && X < half) off.put(x, y, Y >= 3 && X < inner ? 0x003a5d : 0x6ea1cf); });
    for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) off.put(37 + i, (i < 7 ? 64 + i : 76 - i) + j - 2, 0xafca0b);
    off.middle('Guardian', 46, 106, 0xffffff, 1, 2); off.middle('answers', 46, 124, 0xffffff, 1, 2); off.tex.needsUpdate = true; big.place(big.body, off, 6, 6, 8.3);
    const hero3 = new THREE.Vector3(), anchor = new THREE.Vector3(), sw = (g, a, b) => ease(g, a, b);
    let on = false, shown = true;
    const self = { scene, camera, dome, anchor, radius: 13.5, get active() { return on; }, show(v) { shown = v; if (light) light.visible = on && v; if (glow) glow.visible = on && v; }, pose(guard, live, voice = 0) {
      const g = clamp(guard) * 2.4; on = guard > 0; scene.visible = on; [shield, door, bits, off.mesh].forEach(m => { m.visible = on; }); dome.set(0, 0, 0.01, 0.01); self.show(true); if (!on) { big.button.getWorldPosition(anchor); self.radius = 13.5; return; }
      big.button.visible = false;
      // the jump: climbs up in the screen, then a small arc to his place, one soft landing
      const climb = sw(g, 0.28, 0.62), fly = sw(g, 0.5, 1.22), out = sw(g, 0.28, 1.16), land = Math.sin(PI * clamp((g - 1.14) / 0.3)), s = UP * mix(0.02, 1, out);
      const x = mix(DOOR[0], STAND[0], fly), y = mix(mix(DOOR[1] - 34, DOOR[1], climb), STAND[1], fly) + 62 * Math.sin(PI * fly) * (1 - 0.25 * fly) - 2.5 * land;
      rig.position.set(g > 1.5 ? STAND[0] : x, g > 1.5 ? STAND[1] : y, 0); rig.scale.set(s * (1 + 0.04 * land), s * (1 - 0.05 * land), s); rig.rotation.z = -0.22 * Math.sin(PI * fly) * (1 - fly * 0.4);
      hero.update(1, 5 + live, voice, 1); rig.updateMatrixWorld(true);
      // the arm that says stop
      const stop = sw(g, 1.0, 1.36), a = 2.12 * stop, px = 16.2, py = -3.6; if (arms[1]) { arms[1].rotation.z = a; arms[1].position.set(px - (px * Math.cos(a) - py * Math.sin(a)) + 1.2 * stop, py - (px * Math.sin(a) + py * Math.cos(a)) + 1.4 * stop, 0); }
      // the lime light: the red button turns lime and flies in a high arc to his ear
      const q = sw(g, 0, 1.18), G = 125.1 / 114.7, ex = glow ? 24 + (glow.position.x - 24) / G : 11.3, ey = glow ? 3 + (glow.position.y - 3) / G : 11.6;
      hero3.set(ex, ey, 0).applyMatrix4(hero.group.matrixWorld); const tx = mix(ACCEPT[0], hero3.x, q), ty = mix(ACCEPT[1], hero3.y, q) + 92 * Math.sin(PI * Math.pow(q, 0.8)), rr = mix(13.5, 2.75 * UP, q), k = rr / (2.75 * s);
      hero3.set(tx, ty, 0); hero.group.worldToLocal(hero3); anchor.set(tx, ty, 0); self.radius = rr;
      if (light) { light.scale.setScalar(k); light.position.set(hero3.x - ex * k, hero3.y - ey * k, q < 1 ? 60 / s : 0); } if (glow) { glow.scale.setScalar(k); glow.position.set(hero3.x, hero3.y, glow.position.z); }
      // shield, waves, sparks, screen
      const o = sw(g, 1.12, 1.72); dome.set(mix(STAND[0], DOME[0], o), mix(STAND[1], DOME[1], o), Math.max(0.01, DOME[2] * o), Math.max(0.01, DOME[3] * o)); shield.material.uniforms.uOpen.value = clamp(o * 3); shield.material.uniforms.uLive.value = live; shield.material.uniforms.uG.value = g;
      door.material.uniforms.uK.value = sw(g, 0.1, 0.5) * (1 - sw(g, 0.85, 1.4)); door.visible = door.material.uniforms.uK.value > 0.002;
      for (let i = 0; i < COUNT; i++) { const n = noise(i + 1), m = noise(i + 301), w = noise(i + 601); let X, Y, t, size;
        if (i < 90) { t = (g - 0.22 - 0.4 * n) / (0.6 + 0.35 * m); const b = (m - 0.5) * 2 * PI, e = 1 - Math.pow(1 - clamp(t), 2); X = 139 + Math.cos(b) * (30 + 85 * w * e + 20 * e); Y = 4 + Math.sin(b) * (70 + 60 * w * e) + 16 * e - 34 * e * e; size = 2 + Math.floor(w * 3); }
        else { const j = i % 3; t = (g - 1.5 - 0.24 * j - 0.06 * n) / (0.32 + 0.22 * m); const e = 1 - Math.pow(1 - clamp(t), 2), v = -30 + 110 * n, r = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, v - DOME[1]) / DOME[3], 2))); X = DOME[0] + DOME[2] * r + 2 + e * (6 + 22 * w); Y = v + e * (m - 0.4) * 34 - 12 * e * e; size = 2 + Math.floor(w * 2); }
        size = t <= 0 || t >= 1 ? 0 : Math.ceil(size * (1 - t * t)); const h = size % 2 / 2; m4.makeScale(size, size, 1); m4.setPosition(Math.round(X) + h, Math.round(Y) + h, 0); bits.setMatrixAt(i, m4); }
      bits.instanceMatrix.needsUpdate = true; off.mesh.material.opacity = sw(g, 0.5, 0.64); off.mesh.visible = off.mesh.material.opacity > 0.002;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
    } };
    return self;
  }

  return {
    make(THREE, kit) {
      const one = (stop, length) => {
        const room = buildRoom(THREE), big = buildPhone(THREE, kit), guardian = stop ? buildGuard(THREE, big) : null;
        const update = (t, live = t, frozen = 0, guard = 0, talk = 0, voice = 0) => {      // talk = seconds since she took the call after the pause, voice = how loud Guardian speaks
          t = clamp(t, -2, length); const picked = stop && talk > 0, T = picked ? 2.12 + 1.8 * Math.min(talk, 3) : t, L = picked ? 3 + talk : stop ? Math.min(live, 3.0) : live, fz = stop ? clamp(frozen) : 0, calm = picked ? 1 - ease(guard * 2.4, 0.55, 1.45) : 1;
          room.pose(T, L, picked ? 1 - ease(talk, 0, 0.22) : stop, picked, calm); big.pose(T, L, fz, stop && !picked, calm);
          if (guardian) { big.button.visible = true; guardian.pose(clamp(guard), live, voice); big.pause.material.opacity *= 1 - ease(guard * 2.4, 0, 0.3); big.pause.visible = big.pause.material.opacity > 0.002; }
          return { phase: fz > 0 ? 'frozen' : t < 1.2 ? 'ringing' : t < 2.6 || stop ? 'reaching' : 'call' };
        };
        update(-2, -2, 0);
        if (guardian) return { scene: room.scene, camera: room.camera, front: big.scene, frontCamera: big.camera, length, update, guard: guardian, phone: big.body, anchor: guardian.anchor, get anchorRadius() { return guardian.radius; },
          button: { get visible() { return big.button.visible; }, set visible(v) { if (!guardian.active) big.button.visible = v; guardian.show(v); } } };
        return { scene: room.scene, camera: room.camera, front: big.scene, frontCamera: big.camera, length, update, anchor: big.anchor, anchorRadius: big.radius, button: big.button };
      };
      return { without: one(false, 5.0), with: one(true, 3.1) };
    },
    pixels(THREE, renderer) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const small = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      small.depthTexture = new THREE.DepthTexture(480, 270); small.depthTexture.type = THREE.UnsignedIntType;
      const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { img: { value: small.texture }, dep: { value: small.depthTexture }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, grey: { value: 0 }, dome: { value: new THREE.Vector4(0, 0, 0.01, 0.01) }, back: { value: new THREE.Matrix4() } },
        vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `varying vec2 u; uniform sampler2D img, dep; uniform vec2 px, nf; uniform float grey; uniform vec4 dome; uniform mat4 back;      // dome: inside of the Guardian's shield the colours are back
          float z(vec2 p){ float d = texture2D(dep, p).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
          void main(){
            vec2 p = (floor(u / px) + 0.5) * px; vec3 c = texture2D(img, p).rgb; float m = z(p);
            float l = z(p - vec2(px.x, 0.0)), r = z(p + vec2(px.x, 0.0)), o = z(p + vec2(0.0, px.y)), b = z(p - vec2(0.0, px.y));
            float e = max(max(m - l, m - r), max(m - o, m - b)), bend = max(abs(l + r - 2.0 * m), abs(o + b - 2.0 * m));
            float line = smoothstep(0.035, 0.09, e) * smoothstep(0.03, 0.07, bend);
            float lum = max(dot(c, vec3(0.3, 0.59, 0.11)), 0.004), n = lum * 18.0, q = (floor(n) + smoothstep(0.3, 0.7, fract(n))) / 18.0;
            c *= mix(1.0, q / lum, 0.7); c = mix(c, c * vec3(0.4, 0.42, 0.52), line * 0.85);
            vec2 s = (back * vec4(p * 2.0 - 1.0, 0.0, 1.0)).xy - dome.xy; float safe = s.y < -0.62 * dome.w ? 9.0 : length(vec2(s.x, max(s.y, 0.0)) / dome.zw);
            float k = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, pow(k, 0.92) * vec3(0.7, 0.86, 1.0), grey * 0.94 * step(1.0, safe));
            gl_FragColor = vec4(c, 1.0); }` });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), page = new THREE.Scene(), flat = new THREE.Camera(); quad.frustumCulled = false; page.add(quad);
      // the finished small picture: room with outlines, then the phone on the same pixels, then everything in large
      const whole = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
      const copy = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { img: { value: whole.texture } }, vertexShader: mat.vertexShader, fragmentShader: 'varying vec2 u; uniform sampler2D img; void main(){ gl_FragColor = vec4(texture2D(img, u).rgb, 1.0); }' });
      return { draw(target, scene, camera, w, h, grey = 0, front = null, frontCamera = null, guard = null) {
        const H = 270, W = Math.max(1, Math.round(H * w / h)); if (small.width !== W || small.height !== H) { small.setSize(W, H); whole.setSize(W, H); }
        const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(small); renderer.clear(true, true, true); renderer.render(scene, camera);
        mat.uniforms.px.value.set(1 / W, 1 / H); mat.uniforms.nf.value.set(camera.near, camera.far); mat.uniforms.grey.value = grey;
        if (guard) { mat.uniforms.dome.value.copy(guard.dome); mat.uniforms.back.value.copy(frontCamera.projectionMatrixInverse); } else mat.uniforms.dome.value.set(0, 0, 0.01, 0.01);
        quad.material = mat; renderer.setRenderTarget(whole); renderer.render(page, flat); if (front) renderer.render(front, frontCamera);
        quad.material = copy; renderer.setRenderTarget(target || null); renderer.render(page, flat); renderer.autoClear = auto;
      } };
    },
  };
})();
