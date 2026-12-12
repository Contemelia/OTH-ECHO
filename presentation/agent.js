// Pixel art: pixels() draws the agent's own scene with small pixels over a finished picture, size() lets the pixels grow out of the sharp logo.
// The helper "Guardian": the symbol of the logo turns into the agent. Pure function of (k, live, talk, alpha, open).
const AGENT = { make(THREE, kit) {
  const { COLOR, OUTLINES, wx, CY, K } = kit, WD = OUTLINES.wd, X0 = wx(112.8);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const span = (k, a, b) => clamp((k - a) / (b - a));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
  const settle = t => { const c = 0.95; const u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : mix(ease(t), 1 + (c + 1) * u * u * u + c * u * u, ease(t)); };
  const group = new THREE.Group(); group.position.set(X0, CY, 0);
  const L = p => [(p[0] - 112.8) * K, (33.65 - p[1]) * K];              // logo units -> local world units
  const uniAlpha = { value: 1 }, uniMask = AGENT.mask;                     // mask 1: every part writes its number instead of its colour
  const PX = 108 / 480, whole = v => Math.round(v) * PX;                  // one small pixel in world units: at rest everything moves by whole pixels

  // ---------- soft solid made from a ring of arcs {c, n, r} ----------
  const RINGS = 9;
  const solid = (color, count, order, parent = group) => {
    const V = (RINGS + 1) * count + 1, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), idx = [];
    for (let i = 0; i < count; i++) { const j = (i + 1) % count; idx.push(V - 1, i, j);
      for (let r = 0; r < RINGS; r++) { const a = r * count, b = a + count; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const uniforms = { uColor: { value: new THREE.Color(color) }, uAlpha: uniAlpha, uMask: uniMask, uId: { value: order / 16 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, transparent: true, side: THREE.DoubleSide,
      vertexShader: `varying vec3 n; varying vec3 v; varying vec3 q; void main(){ n = normalMatrix * normal; q = position; vec4 p = modelViewMatrix * vec4(position,1.); v = -p.xyz; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uAlpha, uMask, uId; varying vec3 n; varying vec3 v; varying vec3 q;
        void main(){ if (uMask > .5) { gl_FragColor = vec4(uId, 0., 0., 1.); return; }
          gl_FragColor = vec4(uColor, uAlpha); }` }));
    mesh.renderOrder = order; mesh.frustumCulled = false; parent.add(mesh);
    mesh.shape = (pts, z, half, bevel, shade) => {
      let cx = 0, cy = 0; const top = z + half;
      for (let i = 0; i < count; i++) { const p = pts[i], b = Math.min(bevel, p.r); cx += p.x; cy += p.y;
        for (let r = 0; r <= RINGS; r++) { const o = (r * count + i) * 3, last = r === RINGS, a = last ? Math.PI / 2 : r / (RINGS - 1) * Math.PI / 2, s = Math.sin(a), w = p.r - b * (1 - s);
          pos[o] = p.x + p.nx * w; pos[o + 1] = p.y + p.ny * w; pos[o + 2] = last ? z - half : top + (bevel * (Math.cos(a) - 1));
          const h = bevel > 0.001 ? s : 0; nor[o] = p.nx * h; nor[o + 1] = p.ny * h; nor[o + 2] = Math.max(0.0001, bevel > 0.001 ? Math.cos(a) : 1); } }
      const o = (V - 1) * 3; pos[o] = cx / count; pos[o + 1] = cy / count; pos[o + 2] = top; nor[o] = nor[o + 1] = 0; nor[o + 2] = 1;
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
    mesh.u = uniforms; return mesh;
  };
  const ARC = 14;
  const corner = (p, n1, n2, r, room) => {                               // round corner between two edge normals
    const d = clamp(n1[0] * n2[0] + n1[1] * n2[1], -0.98, 1), tan = Math.sqrt((1 - d) / (1 + d)); r = Math.min(r, room / Math.max(tan, 1e-4));
    const x = p[0] - (n1[0] + n2[0]) / (1 + d) * r, y = p[1] - (n1[1] + n2[1]) / (1 + d) * r;
    let a = Math.atan2(n1[1], n1[0]), b = Math.atan2(n2[1], n2[0]); while (b - a > Math.PI) b -= 2 * Math.PI; while (b - a < -Math.PI) b += 2 * Math.PI;
    return Array.from({ length: ARC }, (_, i) => { const q = mix(a, b, i / (ARC - 1)); return { x, y, r, nx: Math.cos(q), ny: Math.sin(q) }; });
  };
  const poly = (P, radius) => {
    const n = P.length; let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }); const s = Math.sign(area);
    const E = P.map((p, i) => { const q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return { n: [dy / l * s, -dx / l * s], l }; });
    return P.flatMap((p, i) => { const a = E[(i + n - 1) % n], b = E[i]; return corner(p, a.n, b.n, radius, 0.49 * Math.min(a.l, b.l)); });
  };
  const capsule = (a, b, r, m = 24) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return Array.from({ length: m * 2 }, (_, i) => { const e = i < m, q = t + (e ? -Math.PI / 2 : Math.PI / 2) + (i % m) / (m - 1) * Math.PI, p = e ? b : a; return { x: p[0], y: p[1], r, nx: Math.cos(q), ny: Math.sin(q) }; }); };

  // ---------- flat pictures drawn in the shader ----------
  const picture = (w, h, body, uniforms, order, parent = group) => {
    const u = Object.assign({ uAlpha: uniAlpha, uMask: uniMask }, uniforms), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 p; uniform float uAlpha, uMask; float box(vec2 q, vec2 b, float r){ vec2 d = abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; } float cov(float d){ return clamp(.5-d/fwidth(d),0.,1.); }\n` + body.replace('void main(){', 'void main(){ if (uMask > .5) discard; ') }));
    m.renderOrder = order; m.frustumCulled = false; m.u = u; parent.add(m); return m; };
  const num = v => ({ value: v });
  const shadow = picture(46, 9, `uniform float uK; uniform vec3 uC; void main(){ float d = length(p/vec2(15.,1.9)); float a = d < .55 ? .42 : d < .80 ? .28 : d < 1. ? .14 : 0.; gl_FragColor = vec4(uC, uAlpha*uK*a); }`, { uK: num(0), uC: { value: new THREE.Color(COLOR.dark) } }, 1);

  const M = { light: COLOR.light, blue: COLOR.blue, dark: COLOR.dark };
  const armL = solid(M.light, 48, 2), armR = solid(M.dark, 48, 2);
  const w3 = solid(M.dark, 3 * ARC, 3), w1 = solid(M.light, 4 * ARC, 4), w2 = solid(M.blue, 4 * ARC, 5);
  const head = new THREE.Group(); group.add(head);
  const ear = solid(M.blue, 48, 6, head), DOME = 61, skull = solid(M.dark, DOME + 2 * ARC, 7, head);
  const face = picture(22, 13, `uniform float uOpen, uLine, uEye, uBlink, uHappy; uniform vec2 uLook; uniform vec3 uLight;
    void main(){ vec2 w = fwidth(p), g = floor(p/w+.5);                                            // g: whole small pixels counted from the middle of the face
      vec2 b = floor(vec2(mix(1.2,8.1,uLine), mix(.2,4.1,uOpen))/w+.5), m = abs(g); vec2 r = max(m-b+min(b.y,11.), 0.); float R = min(b.y,11.);
      float inside = step(length(r), R+.3)*step(m.x,b.x)*step(m.y,b.y); if (inside*uLine < .02) discard;
      float rim = 1.-step(length(r), R-.9)*step(m.x,b.x-1.)*step(m.y,b.y-1.);
      vec3 c = vec3(.004,.085,.14);
      if (rim > .5) c = uLight;
      vec2 q = g-floor(uLook*clamp((b.x-22.)/4.,0.,1.)+.5); q.x = abs(q.x)-14.; float h = floor(8.*uEye*(1.-uBlink)+.5), x = abs(q.x), y = abs(q.y);
      float eye = step(x,5.)*step(y,h); if (h > 3. && x+(y-h) > 3.5) eye = 0.;                           // corners cut in steps
      
      vec3 white = vec3(.97,.995,1.);
      if (uHappy > .5) { float v = q.y - 3. + floor(x*x*.12+.3); eye = step(x,6.)*step(abs(v),1.5); }
      if (uEye > .06 && rim < .5) { if (eye > .5) c = white; }
      gl_FragColor = vec4(c, uAlpha); }`, { uOpen: num(0), uLine: num(0), uEye: num(0), uBlink: num(0), uHappy: num(0), uLook: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(COLOR.light) } }, 8, head);
  const glow = picture(26, 26, `uniform float uG; uniform vec3 uC; void main(){ float d = length(p); float a = d < 4.1 ? .62 : d < 5.4 ? .36 : d < 6.9 ? .17 : 0.; gl_FragColor = vec4(uC, uAlpha*uG*a); }`, { uG: num(0), uC: { value: new THREE.Color(COLOR.lime) } }, 5.5);
  const dot = solid(COLOR.lime, 64, 9);
  const waves = picture(60, 26, `uniform float uT, uLive; uniform vec3 uC; void main(){ vec2 q = vec2(abs(p.x)-9.5,p.y); float r = length(q), a = abs(atan(q.y,q.x)), s = 0.;
      for(int i=0;i<3;i++){ float f = float(i), R = 6.6+f*2.5+.25*sin(uLive*5.-f*1.1), w = .40; float lim = .62;
        vec2 e = vec2(cos(lim),sin(lim))*R; float d = a<lim ? abs(r-R)-w : length(vec2(q.x,abs(q.y))-e)-w;
        s = max(s, cov(d)*smoothstep(f*.22,f*.22+.5,uT)*(.50+.40*sin(uLive*5.-f*1.1))*(1.-f*.16)); }
      gl_FragColor = vec4(uC, uAlpha*s); }`, { uT: num(0), uLive: num(0), uC: { value: new THREE.Color(COLOR.blue) } }, 2);

  // ---------- the opening behind the W and the heart in it, all in whole small pixels ----------
  const hole = solid(0x001f33, 4 * ARC, 2);
  const core = picture(14, 14, `uniform float uShow, uBeat, uTurn, uHeart; uniform vec3 uLime, uLight, uBlue;
    void main(){ vec2 g = floor(p/fwidth(p)+.5), c = floor((g+2.)/5.), m = g+2.-c*5.; float l = length(c), dia = abs(c.x)+abs(c.y);       // squares of 4 pixels, 1 pixel apart
      vec4 o = vec4(0.); float on = step(max(m.x, m.y), 3.5);
      if (l < 3.3 && uShow > .45) o = vec4(uLime, (dia < 2.5 ? .50 : .26)*(.8+.1*floor(uBeat*2.+.5)));                                      // stepped light
      if (l < 1.5 || (dia < 2.5 && uBeat > .3) || (l < 2.3 && uBeat > .7)) { if (on*step(dia*.16, uShow) > .5) o = vec4(uLime, 1.); }
      if (l > 3.4 && l < 4.5 && on*step(.4+.4*fract((atan(c.y,c.x)+3.1416)/6.2832+.25), uShow) > .5) o = vec4(uLight, 1.);
      for (int i = 0; i < 3; i++) { float a = uTurn+float(i)*2.0944; vec2 d = abs(g-floor(vec2(cos(a),sin(a))*27.+.5)); if (uShow > .9 && max(d.x,d.y) < (i == 0 ? 2.5 : 1.5)) o = vec4(i == 0 ? uLime : vec3(1.), 1.); }
      o.a *= uAlpha*uHeart; if (o.a < .01) discard; gl_FragColor = o; }`, { uShow: num(0), uBeat: num(0), uTurn: num(0), uHeart: num(1), uLime: { value: new THREE.Color(COLOR.lime) }, uLight: { value: new THREE.Color(COLOR.light) }, uBlue: { value: new THREE.Color(COLOR.blue) } }, 2.5);
  const DOOR = 34, HEART = [-1.8, -6.3], heart = { x: X0 + HEART[0], y: CY + HEART[1], r: 29 * PX };

  // ---------- start (logo) and end (agent) of every part, local units, y up ----------
  const A1 = WD.w1.map(L), A2 = WD.w2.map(L), A3 = WD.w3.map(L), R0 = 33.65 * K;
  const B1 = [[-15.6, 2.6], [-5.6, -18.2], [0.2, -8.6], [-5.4, 3.4]];
  const B2 = [[-6.6, 3.4], [5.6, -18.2], [10.6, -7.6], [5.4, 3.4]];
  const B3 = [[15.6, 2.6], [4.2, 3.4], [9.6, -7.4]];
  const dotA = [(WD.dot.cx - 112.8) * K, (33.65 - WD.dot.cy) * K], dotR = WD.dot.r * K;
  const HY = 12.2, HR = 10.6, HH = 6.4, SIDE = 11.3;                       // dome centre, dome radius, straight part, place of the light
  const travel = (P, Q, k, a, b, lift) => P.map((p, i) => { const t = ease(span(k, a + i * 0.008, b + i * 0.008 - 0.024)); return [mix(p[0], Q[i][0], t), mix(p[1], Q[i][1], t) + Math.sin(Math.PI * t) * lift]; });

  const update = (k, live = 0, talk = 0, alpha = 1, open = 0) => {
    k = clamp(k); talk = clamp(talk); uniAlpha.value = clamp(alpha); group.visible = alpha > 0.001;
    const idle = ease(span(k, 0.88, 1)), bump = v => Math.sin(Math.PI * clamp(v)), vol = ease(span(k, 0.08, 0.62));
    const gap = ease(clamp(open)) * idle, door = gap * DOOR * PX;                       // the two halves of the W slide apart like doors
    // breathing in whole small pixels: first the chest, a little later the head
    const beat = Math.sin(live * 1.7) * idle, lift = whole(1.35 * Math.sin(live * 1.7 - 0.5) * idle), chest = whole(0.9 * beat);
    const breathe = (P, side) => P.map(([x, y]) => [x + side * door, y + chest * clamp((y + 18) / 12)]);
    const rad = 0.35 * vol, bev = 0, half = mix(0.025, 1.9, vol);
    w3.shape(poly(breathe(travel(A3, B3, k, 0.16, 0.72, -1.4), 1), rad), mix(0.5, -0.5, vol), half, bev, vol);
    w1.shape(poly(breathe(travel(A1, B1, k, 0.18, 0.74, -1.4), -1), rad), mix(0.52, 0.2, vol), half, bev, vol);
    w2.shape(poly(breathe(travel(A2, B2, k, 0.17, 0.73, -1.4), 1), rad), mix(0.54, 1.0, vol), half, bev, vol);
   
    hole.visible = core.visible = gap > 0.002;
    if (hole.visible) { const low = mix(-7, -14.6, ease(span(gap, 0, 0.35))), cut = y => (3.4 - y) / 21.6 * 12.2 - 6.6;
      hole.shape(poly([[-6.6 - door, 2.6], [-4.4 - door, low], [cut(low) + 1.4 + door, low], [cut(2.6) + 1.4 + door, 2.6]].map(([x, y]) => [x, y + chest]), 0.2), -1.9, 0.1, 0, 1); }
    const hb = live % 1.5, hit = (a, w) => bump(span(hb, a, a + w));                                              // a slow double beat
    core.position.set(HEART[0], HEART[1] + chest, -1.7); core.u.uShow.value = ease(span(gap, 0.25, 1)); core.u.uBeat.value = Math.max(hit(0.1, 0.42), 0.75 * hit(0.5, 0.5)); core.u.uTurn.value = live * 1.1; core.u.uHeart.value = clamp(api.heartAlpha);
    heart.x = group.position.x + HEART[0]; heart.y = group.position.y + HEART[1] + chest;
    // arms slide out from behind the chest; the left one waves once
    const ar = ease(span(k, 0.66, 0.95)), wt = api.wave || live, hi = ease(span(wt, 2.45, 2.95)) * (1 - ease(span(wt, 4.35, 4.95))) * ease(span(k, 0.86, 0.97)) * (api.wave ? 1 : 1 - gap); armL.visible = armR.visible = ar > 0.002;
    const swing = 0.30 * Math.sin((wt - 2.95) * 8.4) * ease(span(wt, 2.8, 3.1)) * (1 - ease(span(wt, 4.2, 4.5)));
    [[armL, -1], [armR, 1]].forEach(([m, s]) => { const o = mix(-6.2, 0, ar), g = mix(0.55, 1, ar), w = s < 0 ? hi : 0, x = s * (16.2 + o + door) - 0.5 * w, y = -3.6 + chest + 0.9 * w, q = -1.139 - 3.05 * w - swing * w, len = 8.37 * g;
      const dir = s < 0 ? Math.cos(q) : -Math.cos(q); m.shape(capsule([x, y], [x + dir * len, y + Math.sin(q) * len], 1.75 * g), mix(-3.4, -1.2, ar), 1.3, 1.7 * g, 1); });
    // head: the D slides up along its slanted gap first and turns when it is free
    const t = ease(span(k, 0.24, 0.72)), up = settle(span(k, 0.02, 0.56)), R = mix(R0, HR, t), H = mix(38.8 * K, HH, t), HB = mix(0, HH, t);
    const rise = HY * up + 6 * Math.sin(Math.PI * ease(span(k, 0.04, 0.74))), bow = Math.sin(Math.PI * t);
    head.position.set(0.72 * rise * (1 - t), rise + lift, mix(0.54, 1.6, vol) + bow * 5);
    head.rotation.set(-0.10 * bow, 0.22 * bow, 0);
    const turn = Math.PI / 2 * t, co = Math.cos(turn), si = Math.sin(turn), rot = p => [p[0] * co - p[1] * si, p[0] * si + p[1] * co];
    const ring = Array.from({ length: DOME }, (_, i) => { const q = Math.PI / 2 - Math.PI * i / (DOME - 1) + turn; return { x: 0, y: 0, r: R, nx: Math.cos(q), ny: Math.sin(q) }; });
    const PA = [-H, -R], PB = [-HB, R], ex = PB[0] - PA[0], ey = PB[1] - PA[1], el = Math.hypot(ex, ey), nAB = rot([-ey / el, ex / el]), hr = 1.1 * vol;
    const pts = [...ring, ...corner(rot(PA), rot([0, -1]), nAB, hr, H * 0.98), ...corner(rot(PB), nAB, rot([0, 1]), hr, HB * 0.98)];
    skull.shape(pts, 0, mix(0.025, 3.1, vol), 0, vol);
    // ear pad on the other side, comes out from behind the head
    const eo = ease(span(k, 0.68, 0.92)); ear.visible = eo > 0.002; ear.shape(capsule([-mix(7, SIDE - 0.5, eo), -2.4], [-mix(7, SIDE - 0.5, eo), 1.2], 1.6), 0, 1.6, 1.5, 1);
    // visor and eyes, everything in whole small pixels
    const u = face.u; face.position.set(0, -0.3, mix(0.025, 3.1, vol) + 0.06); face.visible = k > 0.6;
    u.uLine.value = ease(span(k, 0.64, 0.78)); u.uOpen.value = ease(span(k, 0.73, 0.89)); u.uEye.value = ease(span(k, 0.83, 0.97));
    const c1 = (live + 0.4) % 3.7, c2 = (live + 1.3) % 8.9, bl = c => c > 2.6 && c < 2.84 ? Math.sin((c - 2.6) / 0.24 * Math.PI) : 0;
    u.uHappy.value = (api.smile > 0.5 || live > 3.25 && live < 4.35) && idle > 0.99 ? 1 : 0; u.uBlink.value = Math.max(bl(c1), bl(c2), bump((live - 3.13) / 0.24), bump((live - 4.23) / 0.24), bump(api.smile)) * idle;
    const gaze = (a, b) => ease(span(live % 9.7, a, a + 0.18)) * (1 - ease(span(live % 9.7, b, b + 0.18)));   // a look to the name, later one to the other side
    u.uLook.value.set(Math.round(4 * gaze(5.3, 6.7) - 3 * gaze(7.7, 8.6)) * idle, Math.round(1 * gaze(5.3, 6.7)));
    // the light: lifts off first, flies over the head, lands at its side
    const s = ease(span(k, 0, 0.74)), pulse = 0.5 + 0.5 * Math.sin(live * 2.4), dr = mix(dotR, 2.75, s);
    const a = [dotA[0] + 22, 28], b = [SIDE + 18, HY + 10], e = [SIDE, HY - 0.6 + lift], v = 1 - s;
    const dx = v * v * v * dotA[0] + 3 * v * v * s * a[0] + 3 * v * s * s * b[0] + s * s * s * e[0], dy = v * v * v * dotA[1] + 3 * v * v * s * a[1] + 3 * v * s * s * b[1] + s * s * s * e[1];
    const dz = mix(0.54, 6.6, ease(span(k, 0, 0.4))), dv = ease(span(k, 0, 0.35));
    dot.shape(Array.from({ length: 64 }, (_, i) => { const q = i / 64 * Math.PI * 2; return { x: dx, y: dy, r: dr, nx: Math.cos(q), ny: Math.sin(q) }; }), dz, mix(0.025, 1.3, dv), 2.3 * dv, dv);
    { const g = (122.6 + 2.5) / (122.6 - dz - 1.3); glow.position.set(24 + (dx - 24) * g, 3 + (dy - 3) * g, -2.5); }        // seen from the camera exactly behind the light
    glow.u.uG.value = ease(span(k, 0.8, 1)) * (0.7 + 0.15 * Math.round(2 * pulse) + 0.2 * talk);
    waves.position.set(0, HY - 0.6, -3); waves.u.uT.value = talk * idle * 1.0; waves.u.uLive.value = live; waves.visible = talk * idle > 0.002;
    shadow.position.set(0, -20.2, -4); shadow.u.uK.value = ease(span(k, 0.3, 0.9));
  };
  const api = { group, update, heart, heartAlpha: 1, smile: 0, wave: 0 };                    // heart: middle and radius in world units when the chest is open; heartAlpha 0: the film has taken it out
  update(0, 0, 0, 1);
  return api;
},
  mask: { value: 0 },
  // screen pixels per small pixel (at 1080 lines) on the way k from the sharp logo to the agent
  size(k) { return k < 0.03 ? 1 : k < 0.09 ? 2 : k < 0.15 ? 3 : 4; },
  // draws a scene that holds only the agent over target, in small pixels, with a dark line of one small pixel
  pixels(THREE, renderer) {
    const make = () => new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), small = make(), part = make();
    const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true,
      uniforms: { img: { value: small.texture }, ids: { value: part.texture }, px: { value: new THREE.Vector2() }, line: { value: 1 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D img, ids; uniform vec2 px; uniform float line;
        float id(vec2 p){ return floor(texture2D(ids, p).r * 16. + .5); }
        void main(){ vec2 p = (floor(u / px) + .5) * px; vec4 c = texture2D(img, p); float m = id(p);
          if (m > .5) { float l = id(p - vec2(px.x, 0.)), r = id(p + vec2(px.x, 0.)), o = id(p + vec2(0., px.y)), b = id(p - vec2(0., px.y));
            float rim = min(min(l, r), min(o, b)) < .5 ? 1. : 0., over = max(max(l, r), max(o, b)) > m + .5 ? 1. : 0.;     // the line lies at the outside and on the part that is behind
            c.rgb = mix(c.rgb, vec3(0., .085, .14), line * max(rim, over)); }
          gl_FragColor = c; }` });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), page = new THREE.Scene(), flat = new THREE.Camera(); quad.frustumCulled = false; page.add(quad);
    const before = new THREE.Color();
    return { draw(target, scene, camera, w, h, size = 4) {
      const was = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha(), s = Math.max(1, Math.round(size * h / 1080)); renderer.getClearColor(before); renderer.autoClear = false;
      if (size <= 1) { renderer.setRenderTarget(target || null); renderer.clearDepth(); renderer.render(scene, camera); }       // the sharp logo, smooth edges like the rest of the film
      else {
        const W = Math.max(1, Math.ceil(w / s)), H = Math.max(1, Math.ceil(h / s)); [small, part].forEach(q => { if (q.width !== W || q.height !== H) q.setSize(W, H); });
        renderer.setClearColor(0x000000, 0);
        AGENT.mask.value = 1; renderer.setRenderTarget(part); renderer.clear(); renderer.render(scene, camera);
        AGENT.mask.value = 0; renderer.setRenderTarget(small); renderer.clear(); renderer.render(scene, camera);
        mat.uniforms.px.value.set(1 / W, 1 / H); mat.uniforms.line.value = Math.min(1, (size - 1) / 3);
        renderer.setRenderTarget(target || null); renderer.render(page, flat);
      }
      renderer.setClearColor(before, alpha); renderer.autoClear = auto; renderer.setRenderTarget(was);
    } };
  } };
