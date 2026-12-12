/* NEWS: three news cards that grow out of their date on the timeline. Pure function of (k, live, alpha). */
const NEWS = (() => {
  const W = 34, H = 21, D = 0.8, R = 1.5, PX = 60;          // 34 units * 60 = 2040 px
  const WHITE = '#FFFFFF', INK = '#003A5D', TINT = '#D3E3F1', TINT2 = '#BAD3E8';
  const GOLD = '#E9B949', GOLD_L = '#F6D57E', GOLD_D = '#C08F2A';
  const ITEMS = [
    { kind: 'door', date: '6 October 2026', place: 'Kufstein',
      head: '78-year-old hands money and jewellery to scammers',
      text: 'They invented an accident of her grandson and kept her on the phone.',
      source: 'Reported by Tiroler Tageszeitung and 5min' },
    { kind: 'coins', date: '27 November 2025', place: 'Innsbruck',
      head: '87-year-old hands her gold coins to a stranger',
      text: 'Callers said they were the police and her daughter needed bail.',
      source: 'Reported by MeinBezirk' },
    { kind: 'numbers', date: '2025', place: 'Austria',
      head: 'About 700 cases. About 10 million euros lost.',
      text: 'Shock calls in one year, counted by the Interior Ministry.',
      source: 'Source: Austrian Interior Ministry, July 2026' }
  ];
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const seg = (x, a, b) => clamp((x - a) / (b - a));
  const soft = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  const out = (x) => 1 - Math.pow(1 - x, 4);

  function make(THREE, kit) {
    kit = kit || {};
    const C = Object.assign({ light: '#6EA1CF', blue: '#006EAD', dark: '#003A5D' }, kit.colors || {});
    const FONT = '"' + (kit.font || 'Titillium Web') + '", sans-serif';
    const font = (g, w, s) => { g.font = w + ' ' + s + 'px ' + FONT; };

    function rr(g, x, y, w, h, r) {
      g.beginPath(); g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    }
    function wrap2(g, s) {                                     // the most even break into two lines
      const w = s.split(' '); let best = null;
      for (let i = 1; i < w.length; i++) {
        const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
        const m = Math.max(g.measureText(a).width, g.measureText(b).width);
        if (!best || m < best.m) best = { m, l: [a, b] };
      }
      return best;
    }
    function twoLines(g, s, weight, size, pitch, x, y, maxW, col) {
      font(g, weight, size); let b = wrap2(g, s);
      if (b.m > maxW) { size *= maxW / b.m; font(g, weight, size); b = wrap2(g, s); }
      g.fillStyle = col; b.l.forEach((t, i) => g.fillText(t, x, y + i * pitch));
    }
    function clipBand(g, h) {                                  // picture area, rounded like the card on top
      g.beginPath(); g.moveTo(0, h); g.lineTo(0, R); g.arcTo(0, 0, R, 0, R); g.lineTo(W - R, 0);
      g.arcTo(W, 0, W, R, R); g.lineTo(W, h); g.closePath(); g.clip();
    }
    function coin(g, x, y, r) {
      const e = r * 0.34, t = r * 0.3;
      g.fillStyle = GOLD_D; g.beginPath(); g.ellipse(x, y, r, e, 0, 0, Math.PI); g.lineTo(x - r, y - t);
      g.ellipse(x, y - t, r, e, 0, Math.PI, 0, true); g.closePath(); g.fill();
      g.fillStyle = GOLD; g.beginPath(); g.ellipse(x, y - t, r, e, 0, 0, 7); g.fill();
      g.strokeStyle = GOLD_L; g.lineWidth = r * 0.07; g.beginPath(); g.ellipse(x, y - t, r * 0.74, e * 0.7, 0, 0, 7); g.stroke();
    }
    function stack(g, x, y, r, n) {
      for (let i = 0; i < n; i++) coin(g, x + Math.sin(i * 2.3 + x) * r * 0.06, y - i * r * 0.33, r);
    }
    function faceCoin(g, x, y, r) {
      g.fillStyle = GOLD_D; g.beginPath(); g.arc(x + r * 0.13, y, r, 0, 7); g.fill();
      g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = GOLD_L; g.lineWidth = r * 0.09; g.beginPath(); g.arc(x, y, r * 0.76, 0, 7); g.stroke();
    }
    function handset(g) {                                      // around 0,0, about 8 wide
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.fillStyle = C.dark;
      g.beginPath(); g.moveTo(-4.1, 0.5); g.bezierCurveTo(-3.9, -2.9, 3.9, -2.9, 4.1, 0.5);
      g.lineTo(2.1, 0.5); g.bezierCurveTo(1.7, -0.9, -1.7, -0.9, -2.1, 0.5); g.closePath(); g.fill();
      [-1, 1].forEach((s) => {
        g.save(); g.translate(s * 3.15, 0.75); g.rotate(s * 0.1);
        g.fillStyle = C.dark; rr(g, -1.3, -0.95, 2.6, 1.75, 0.5); g.fill();
        g.fillStyle = C.blue; rr(g, -1.5, 0.45, 3, 0.75, 0.36); g.fill(); g.restore();
      });
      g.strokeStyle = C.light; g.lineWidth = 0.2; g.beginPath(); g.moveTo(-2.2, -1.2);
      g.quadraticCurveTo(0, -2.05, 2.2, -1.2); g.stroke();
    }

    // each layer: [x0, y0, x1, y1] in card units (y down from the top edge), draw(g), start, end, slide distance
    function layersOf(it) {
      const num = it.kind === 'numbers', band = num ? 13.7 : 8.5, L = [];
      L.push({ box: [0, 0, W, H], t: [0, 1], dy: 0, plate: true, draw(g) { g.fillStyle = WHITE; rr(g, 0, 0, W, H, R); g.fill(); } });
      L.push({ box: [0, 0, W, band], t: [0.3, 0.5], dy: 0, draw(g) {
        clipBand(g, band);
        if (num) {
          g.fillStyle = C.dark; g.fillRect(0, 0, W, band);
          g.fillStyle = '#06466C'; g.beginPath(); g.arc(30, 14.5, 12.5, 0, 7); g.fill();
          return;
        }
        g.fillStyle = TINT; g.fillRect(0, 0, W, band);
        g.fillStyle = TINT2; g.beginPath(); g.arc(it.kind === 'door' ? 25 : 24, 9.2, it.kind === 'door' ? 10.5 : 9.5, 0, 7); g.fill();
        if (it.kind === 'door') { g.fillStyle = C.light; g.fillRect(0, 7.75, W, 1); }
        else { g.fillStyle = C.light; g.fillRect(0, 7.3, W, 2); }
      } });
      if (it.kind === 'door') {
        L.push({ box: [24, 0, 33, band], t: [0.38, 0.62], dy: 0.9, draw(g) {
          g.beginPath(); g.rect(24, 0, 9, 7.76); g.clip();
          g.fillStyle = WHITE; g.fillRect(25.2, 0.75, 6.2, 8);
          g.fillStyle = C.blue; g.fillRect(25.75, 1.3, 5.1, 7);
          g.fillStyle = C.dark; g.globalAlpha = 0.32;
          rr(g, 26.4, 1.95, 1.65, 2.3, 0.15); g.fill(); rr(g, 28.55, 1.95, 1.65, 2.3, 0.15); g.fill();
          rr(g, 26.4, 5.2, 1.65, 2.1, 0.15); g.fill(); rr(g, 28.55, 5.2, 1.65, 2.1, 0.15); g.fill();
          g.globalAlpha = 1; g.fillStyle = WHITE;
          g.beginPath(); g.arc(26.4, 4.75, 0.24, 0, 7); g.fill(); rr(g, 26.35, 4.65, 0.95, 0.2, 0.1); g.fill();
        } });
        L.push({ box: [13, 0, 25, band], t: [0.44, 0.7], dy: 0.9, draw(g) {
          g.strokeStyle = C.dark; g.lineWidth = 0.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
          for (let i = 0; i <= 260; i++) {                     // the coiled cord
            const u = i / 260, a = u * Math.PI * 2 * 11;
            const x = 16.2 + u * 6.4 + Math.sin(a) * 0.34, y = 5.6 + Math.sin(u * Math.PI) * 1.2 + u * 0.9 - Math.cos(a) * 0.36 + 0.3;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
          g.save(); g.translate(18.9, 3.9); g.rotate(-0.2); g.scale(1.06, 1.06); handset(g); g.restore();
        } });
      }
      if (it.kind === 'coins') L.push({ box: [15, 0, 33, band], t: [0.4, 0.68], dy: 0.9, draw(g) {
        g.fillStyle = 'rgba(0,58,93,0.16)'; g.beginPath(); g.ellipse(24.2, 7.85, 7.8, 0.55, 0, 0, 7); g.fill();
        stack(g, 21.9, 6.75, 1.85, 5); stack(g, 26, 6.75, 1.85, 8);
        stack(g, 19.2, 7.45, 1.85, 2); stack(g, 23.9, 7.6, 1.85, 3); stack(g, 28.7, 7.5, 1.85, 4);
      } });
      // date pill and place
      L.push({ box: num ? [1, 0.6, 22, 3.8] : [1, 1.2, 16, 7], t: [0.46, 0.7], dy: 0.9, draw(g) {
        font(g, 600, 1.4); const w = g.measureText(it.date).width, y = num ? 1.1 : 1.7;
        g.fillStyle = num ? C.light : C.blue; rr(g, 1.5, y, w + 1.8, 2.2, 1.1); g.fill();
        g.fillStyle = num ? C.dark : WHITE; g.fillText(it.date, 2.4, y + 1.59);
        g.fillStyle = num ? WHITE : INK; font(g, 600, num ? 1.7 : 2);
        if (num) g.fillText(it.place, w + 4.2, y + 1.68); else g.fillText(it.place, 1.6, 6.1);
      } });
      if (num) {
        L.push({ box: [0, 3.6, 13.2, 13.6], t: [0.56, 0.8], dy: 1, draw(g) {
          g.fillStyle = C.light; font(g, 600, 1.7); g.fillText('About', 1.6, 5.7);
          g.fillStyle = WHITE; font(g, 700, 6.6); g.fillText('700', 1.3, 10.65);
          font(g, 700, 2.1); g.fillText('cases.', 1.6, 12.9);
        } });
        L.push({ box: [13.2, 3.6, 34, 13.6], t: [0.63, 0.87], dy: 1, draw(g) {
          g.fillStyle = C.light; font(g, 600, 1.7); g.fillText('About', 14.4, 5.7);
          g.fillStyle = WHITE; font(g, 700, 6.6); g.fillText('10', 14.1, 10.65);
          const x = 14.1 + g.measureText('10').width + 0.6;
          font(g, 700, 2.75); g.fillText('million', x, 8.0); g.fillText('euros', x, 10.65);
          font(g, 700, 2.1); g.fillText('lost.', 14.4, 12.9);
          stack(g, 31.3, 11.6, 1.2, 5); stack(g, 29.6, 12.5, 1.2, 3); stack(g, 32.1, 12.9, 1.2, 2);
        } });
      } else {
        L.push({ box: [1, 8.7, 33, 14.9], t: [0.54, 0.8], dy: 1, draw(g) {
          twoLines(g, it.head, 700, 2.42, 2.5, 1.5, 11.2, 31, INK);
        } });
      }
      L.push({ box: [1, 14.4, 33, 18.5], t: [0.68, 0.92], dy: 0.9, draw(g) {
        if (num) twoLines(g, it.text, 400, 1.42, 1.65, 1.5, 15.8, 31, INK);
        else twoLines(g, it.text, 400, 1.42, 1.65, 1.5, 15.95, 31, INK);
      } });
      L.push({ box: [1, 18.2, 33, 20.8], t: [0.76, 1], dy: 0.7, draw(g) {
        font(g, 600, 1.08); g.fillStyle = C.blue; g.fillText(it.source, 1.5, 19.75);
      } });
      return L;
    }

    function canvasTex(w, h) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const t = new THREE.CanvasTexture(c);
      t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 16;
      return { c, t };
    }
    // shared: soft shadow, light point, body shape
    const sh = canvasTex(512, 340); {
      const g = sh.c.getContext('2d'); g.shadowColor = 'rgba(0,10,20,0.75)'; g.shadowBlur = 34; g.fillStyle = 'rgba(0,10,20,0.75)';
      rr(g, 50, 50, 412, 240, 24); g.fill();
    }
    const gl = canvasTex(128, 128); {
      const g = gl.c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(225,240,252,0.95)');
      r.addColorStop(0.3, 'rgba(110,161,207,0.45)'); r.addColorStop(1, 'rgba(110,161,207,0)');
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    }
    const b = 0.14, s = new THREE.Shape(), x0 = -W / 2 + b, x1 = W / 2 - b, y0 = b, y1 = H - b, r = R - b;
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
    s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
    const bodyGeo = new THREE.ExtrudeGeometry(s, { depth: D - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 20 });
    bodyGeo.translate(0, 0, -D + b);                          // front face at z = 0

    return ITEMS.map((it) => {
      const group = new THREE.Group(), hinge = new THREE.Group(); group.add(hinge);
      const basic = (o) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, toneMapped: false, fog: false }, o));
      const face = basic({ color: WHITE }), side = basic({ color: C.light });
      const body = new THREE.Mesh(bodyGeo, [face, side]); body.renderOrder = 2; hinge.add(body);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 512 / 412, H * 340 / 240), basic({ map: sh.t, depthWrite: false }));
      shadow.position.set(0.1, H / 2 - 0.5, -D - 0.1); shadow.renderOrder = 1; hinge.add(shadow);
      const stem = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1).translate(0, 0.5, 0), basic({ color: C.light, depthWrite: false }));
      stem.position.z = -D - 0.2; stem.renderOrder = 1; group.add(stem);
      const point = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), basic({ map: gl.t, depthWrite: false }));
      point.position.z = 0.3; point.renderOrder = 20; group.add(point);

      const layers = layersOf(it).map((L, i) => {
        const [a, t, c, d] = L.box, { c: cv, t: tex } = canvasTex(Math.round((c - a) * PX), Math.round((d - t) * PX));
        const m = new THREE.Mesh(new THREE.PlaneGeometry(c - a, d - t),
          basic({ map: tex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - i * 0.5, polygonOffsetUnits: -4 - i * 2 }));
        const y = H - (t + d) / 2;
        m.position.set((a + c) / 2 - W / 2, y, 0.02 + i * 0.012); m.renderOrder = 3 + i; hinge.add(m);
        const paint = () => {
          const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
          g.save(); g.setTransform(PX, 0, 0, PX, -a * PX, -t * PX); g.textBaseline = 'alphabetic'; L.draw(g); g.restore(); tex.needsUpdate = true;
        };
        paint();
        return { L, m, y, paint };
      });
      if (document.fonts && document.fonts.load) {            // paint once more when the typeface is ready
        Promise.all([400, 600, 700].map((w) => document.fonts.load(w + ' 40px ' + FONT))).then(() => layers.forEach((l) => l.paint())).catch(() => {});
      }

      function update(k, live, alpha) {
        k = clamp(k == null ? 1 : k); live = live || 0; alpha = clamp(alpha == null ? 1 : alpha);
        group.visible = k > 0.0005 && alpha > 0.002; if (!group.visible) return;
        const p = soft(seg(k, 0, 0.12)), st = soft(seg(k, 0.04, 0.24)), open = soft(seg(k, 0.1, 0.56)), gone = soft(seg(k, 0.4, 0.66));
        point.scale.setScalar(Math.max(0.001, p * (1 - 0.25 * gone))); point.material.opacity = alpha * p * (1 - gone);
        stem.scale.y = Math.max(0.001, st * 8 * (1 - 0.94 * soft(seg(k, 0.2, 0.38)))); stem.material.opacity = alpha * st * (1 - gone);
        hinge.visible = open > 0.0005;
        hinge.scale.setScalar(Math.max(0.001, open));
        const f = soft(seg(k, 0.8, 1));
        hinge.rotation.set(-(1 - soft(seg(k, 0.12, 0.6))) * 1.25 + f * 0.006 * Math.sin(live * 0.7), f * 0.012 * Math.sin(live * 0.5), 0);
        hinge.position.y = f * 0.1 * (1 - Math.cos(live * 0.9));
        const ba = alpha * seg(open, 0, 0.04);
        face.opacity = side.opacity = ba; shadow.material.opacity = ba * 0.8;
        for (const l of layers) {
          if (l.L.plate) { l.m.material.opacity = ba; continue; }
          const u = seg(k, l.L.t[0], l.L.t[1]), e = out(u);
          l.m.visible = u > 0; l.m.material.opacity = alpha * soft(seg(u, 0, 0.75)); l.m.position.y = l.y - (1 - e) * l.L.dy;
        }
      }
      update(0, 0, 1);
      return { group, width: W, height: H, update };
    });
  }
  return { make };
})();
if (typeof window !== 'undefined') window.NEWS = NEWS;
