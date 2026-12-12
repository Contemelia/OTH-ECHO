// The helper "Guardian": the symbol of the logo turns into the agent. Pure function of (k, live, talk, alpha).
const AGENT = { make(THREE, kit) {
  const { COLOR, OUTLINES, wx, CY, K } = kit, WD = OUTLINES.wd, X0 = wx(112.8);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const span = (k, a, b) => clamp((k - a) / (b - a));
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
  const settle = t => { const c = 0.95; const u = t - 1; return t <= 0 ? 0 : t >= 1 ? 1 : mix(ease(t), 1 + (c + 1) * u * u * u + c * u * u, ease(t)); };
  const group = new THREE.Group(); group.position.set(X0, CY, 0);
  const L = p => [(p[0] - 112.8) * K, (33.65 - p[1]) * K];              // logo units -> local world units
  const uniAlpha = { value: 1 };

  // ---------- soft solid made from a ring of arcs {c, n, r} ----------
  const RINGS = 9;
  const solid = (color, count, order, parent = group) => {
    const V = (RINGS + 1) * count + 1, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), idx = [];
    for (let i = 0; i < count; i++) { const j = (i + 1) % count; idx.push(V - 1, i, j);
      for (let r = 0; r < RINGS; r++) { const a = r * count, b = a + count; idx.push(a + i, b + i, b + j, a + i, b + j, a + j); } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const uniforms = { uColor: { value: new THREE.Color(color) }, uShade: { value: 0 }, uAlpha: uniAlpha, uGlow: { value: 0 }, uTop: { value: 0 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, transparent: true, side: THREE.DoubleSide,
      vertexShader: `varying vec3 n; varying vec3 v; varying vec3 q; void main(){ n = normalMatrix * normal; q = position; vec4 p = modelViewMatrix * vec4(position,1.); v = -p.xyz; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uShade, uAlpha, uGlow, uTop; varying vec3 n; varying vec3 v; varying vec3 q;
        void main(){ vec3 N = normalize(n), E = normalize(v); vec3 S = normalize(vec3(-.45,.75,.62));
          float d = dot(N,S)*.5+.5, f = pow(1.-clamp(N.z,0.,1.),2.2);
          vec3 c = uColor*mix(.66,1.06,smoothstep(.1,.95,d));
          c = mix(c, vec3(.80,.91,1.), f*(.10+.42*smoothstep(-.1,.9,N.y)));
          c += vec3(1.)*pow(max(dot(N,normalize(S+E)),0.),38.)*.30;
          c *= 1. - .38*uTop*smoothstep(-5.5,4.5,q.y)*exp(-q.x*q.x/75.);
          c = mix(c, uColor*1.04+.05, uGlow*.4);
          gl_FragColor = vec4(mix(uColor, c, uShade), uAlpha); }` }));
    mesh.renderOrder = order; mesh.frustumCulled = false; parent.add(mesh);
    mesh.shape = (pts, z, half, bevel, shade) => {
      let cx = 0, cy = 0; const top = z + half;
      for (let i = 0; i < count; i++) { const p = pts[i], b = Math.min(bevel, p.r); cx += p.x; cy += p.y;
        for (let r = 0; r <= RINGS; r++) { const o = (r * count + i) * 3, last = r === RINGS, a = last ? Math.PI / 2 : r / (RINGS - 1) * Math.PI / 2, s = Math.sin(a), w = p.r - b * (1 - s);
          pos[o] = p.x + p.nx * w; pos[o + 1] = p.y + p.ny * w; pos[o + 2] = last ? z - half : top + (bevel * (Math.cos(a) - 1));
          const h = bevel > 0.001 ? s : 0; nor[o] = p.nx * h; nor[o + 1] = p.ny * h; nor[o + 2] = Math.max(0.0001, bevel > 0.001 ? Math.cos(a) : 1); } }
      const o = (V - 1) * 3; pos[o] = cx / count; pos[o + 1] = cy / count; pos[o + 2] = top; nor[o] = nor[o + 1] = 0; nor[o + 2] = 1;
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; uniforms.uShade.value = shade; };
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
    const u = Object.assign({ uAlpha: uniAlpha }, uniforms), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 p; uniform float uAlpha; float box(vec2 q, vec2 b, float r){ vec2 d = abs(q)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; } float cov(float d){ return clamp(.5-d/fwidth(d),0.,1.); }\n` + body }));
    m.renderOrder = order; m.frustumCulled = false; m.u = u; parent.add(m); return m; };
  const num = v => ({ value: v });
  const shadow = picture(46, 9, `uniform float uK; uniform vec3 uC; void main(){ float d = length(p/vec2(17.,2.6)); gl_FragColor = vec4(uC, uAlpha*uK*.34*pow(1.-smoothstep(0.,1.12,d),1.5)); }`, { uK: num(0), uC: { value: new THREE.Color(COLOR.dark) } }, 1);

  const M = { light: COLOR.light, blue: COLOR.blue, dark: COLOR.dark };
  const armL = solid(M.light, 48, 2), armR = solid(M.dark, 48, 2);
  const w3 = solid(M.dark, 3 * ARC, 3), w1 = solid(M.light, 4 * ARC, 4), w2 = solid(M.blue, 4 * ARC, 5);
  const head = new THREE.Group(); group.add(head);
  const ear = solid(M.blue, 48, 6, head), DOME = 61, skull = solid(M.dark, DOME + 2 * ARC, 7, head);
  const face = picture(22, 13, `uniform float uOpen, uLine, uEye, uTalk, uBlink; uniform vec2 uLook; uniform vec3 uLight;
    void main(){ vec2 b = vec2(mix(1.2,8.3,uLine), mix(.13,4.1,uOpen)); float d = box(p,b,min(b.y,3.7)); float a = cov(d)*smoothstep(0.,.12,uLine);
      vec3 c = mix(vec3(.002,.052,.088), vec3(.010,.125,.195), smoothstep(-4.5,4.5,p.y));
      float g = smoothstep(.05,-.05,abs(p.x*.86+p.y*.5+4.6)-1.15)*smoothstep(-1.,3.8,p.y); c += vec3(.10,.17,.22)*g*uOpen*.55;
      float rim = smoothstep(.32,.0,abs(d+.16)); c = mix(c, uLight, rim*(.20+.45*smoothstep(-3.,4.,p.y)));
      vec2 q = p-uLook; q.x = abs(q.x)-3.35; float h = max(.16, 1.95*uEye*(1.-uBlink));
      float e = box(q, vec2(1.42+.15*uBlink+.06*uTalk,h), min(h,1.40)); float on = smoothstep(.02,.25,uEye)*step(d,0.);
      c += vec3(.30,.55,.72)*exp(-max(e,0.)*1.15)*.42*on; c = mix(c, vec3(.965,.99,1.), cov(e)*on);
      gl_FragColor = vec4(c, a*uAlpha); }`, { uOpen: num(0), uLine: num(0), uEye: num(0), uTalk: num(0), uBlink: num(0), uLook: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(COLOR.light) } }, 8, head);
  const glow = picture(26, 26, `uniform float uG; uniform vec3 uC; void main(){ float d = length(p); gl_FragColor = vec4(uC, uAlpha*uG*pow(1.-smoothstep(1.5,9.,d),2.4)); }`, { uG: num(0), uC: { value: new THREE.Color(COLOR.lime) } }, 5.5);
  const dot = solid(COLOR.lime, 64, 9);
  const waves = picture(60, 26, `uniform float uT, uLive; uniform vec3 uC; void main(){ vec2 q = vec2(abs(p.x)-9.5,p.y); float r = length(q), a = abs(atan(q.y,q.x)), s = 0.;
      for(int i=0;i<3;i++){ float f = float(i), R = 6.6+f*2.5+.25*sin(uLive*5.-f*1.1), w = .40; float lim = .62;
        vec2 e = vec2(cos(lim),sin(lim))*R; float d = a<lim ? abs(r-R)-w : length(vec2(q.x,abs(q.y))-e)-w;
        s = max(s, cov(d)*smoothstep(f*.22,f*.22+.5,uT)*(.50+.40*sin(uLive*5.-f*1.1))*(1.-f*.16)); }
      gl_FragColor = vec4(uC, uAlpha*s); }`, { uT: num(0), uLive: num(0), uC: { value: new THREE.Color(COLOR.blue) } }, 2);

  // ---------- start (logo) and end (agent) of every part, local units, y up ----------
  const A1 = WD.w1.map(L), A2 = WD.w2.map(L), A3 = WD.w3.map(L), R0 = 33.65 * K;
  const B1 = [[-15.6, 2.6], [-5.6, -18.2], [0.2, -8.6], [-5.4, 3.4]];
  const B2 = [[-6.6, 3.4], [5.6, -18.2], [10.6, -7.6], [5.4, 3.4]];
  const B3 = [[15.6, 2.6], [4.2, 3.4], [9.6, -7.4]];
  const dotA = [(WD.dot.cx - 112.8) * K, (33.65 - WD.dot.cy) * K], dotR = WD.dot.r * K;
  const HY = 12.2, HR = 10.6, HH = 6.4, SIDE = 11.3;                       // dome centre, dome radius, straight part, place of the light
  const travel = (P, Q, k, a, b, lift) => P.map((p, i) => { const t = ease(span(k, a + i * 0.008, b + i * 0.008 - 0.024)); return [mix(p[0], Q[i][0], t), mix(p[1], Q[i][1], t) + Math.sin(Math.PI * t) * lift]; });

  const update = (k, live = 0, talk = 0, alpha = 1) => {
    k = clamp(k); talk = clamp(talk); uniAlpha.value = clamp(alpha); group.visible = alpha > 0.001;
    const idle = ease(span(k, 0.88, 1)), br = Math.sin(live * 1.7) * idle, vol = ease(span(k, 0.08, 0.62));
    // body
    const breathe = P => P.map(([x, y]) => [x * (1 + 0.008 * br), y + 0.16 * br * (y + 18) / 21]);
    const rad = 2.5 * vol, bev = 1.55 * vol, half = mix(0.025, 1.9, vol);
    w3.shape(poly(breathe(travel(A3, B3, k, 0.16, 0.72, -1.4)), rad), mix(0.5, -0.5, vol), half, bev, vol);
    w1.shape(poly(breathe(travel(A1, B1, k, 0.18, 0.74, -1.4)), rad), mix(0.52, 0.2, vol), half, bev, vol);
    w2.shape(poly(breathe(travel(A2, B2, k, 0.17, 0.73, -1.4)), rad), mix(0.54, 1.0, vol), half, bev, vol);
    const neck = ease(span(k, 0.5, 0.85)); w1.u.uTop.value = w2.u.uTop.value = w3.u.uTop.value = neck;
    // arms slide out from behind the chest
    const ar = ease(span(k, 0.66, 0.95)); armL.visible = armR.visible = ar > 0.002;
    [[armL, -1], [armR, 1]].forEach(([m, s]) => { const sw = Math.sin(live * 1.7 + 0.6 + s * 0.3) * 0.22 * idle, o = mix(-6.2, 0, ar), g = mix(0.55, 1, ar);
      m.shape(capsule([s * (16.2 + o), -3.6 + sw + 0.3 * br], [s * (12.7 + o + sw * 0.6), -3.6 - 7.6 * g + sw], 1.75 * g), mix(-3.4, -1.2, ar), 1.3, 1.7 * g, 1); });
    // head: the D turns by a quarter and rises
    const t = ease(span(k, 0.07, 0.66)), up = settle(span(k, 0.07, 0.80)), R = mix(R0, HR, t), H = mix(38.8 * K, HH, t), HB = mix(0, HH, t);
    const nod = Math.sin(live * 0.9) * idle, tilt = Math.sin(live * 0.63 + 1) * idle, speak = Math.sin(live * 6.2) * talk * idle;
    head.position.set(Math.sin(Math.PI * t) * 5.2, HY * up + 0.32 * br + 0.14 * speak, mix(0.54, 1.6, vol) + Math.sin(Math.PI * t) * 5);
    const bow = Math.sin(Math.PI * t);
    head.rotation.set(0.035 * nod + 0.02 * speak - 0.12 * bow, 0.10 * tilt + 0.30 * bow, 0.022 * Math.sin(live * 0.8 + 2) * idle);
    const turn = Math.PI / 2 * t, co = Math.cos(turn), si = Math.sin(turn), rot = p => [p[0] * co - p[1] * si, p[0] * si + p[1] * co];
    const ring = Array.from({ length: DOME }, (_, i) => { const q = Math.PI / 2 - Math.PI * i / (DOME - 1) + turn; return { x: 0, y: 0, r: R, nx: Math.cos(q), ny: Math.sin(q) }; });
    const PA = [-H, -R], PB = [-HB, R], ex = PB[0] - PA[0], ey = PB[1] - PA[1], el = Math.hypot(ex, ey), nAB = rot([-ey / el, ex / el]), hr = 5.2 * vol;
    const pts = [...ring, ...corner(rot(PA), rot([0, -1]), nAB, hr, H * 0.98), ...corner(rot(PB), nAB, rot([0, 1]), hr, HB * 0.98)];
    skull.shape(pts, 0, mix(0.025, 3.1, vol), 4.3 * vol, vol);
    // ear pad on the other side, comes out from behind the head
    const eo = ease(span(k, 0.68, 0.92)); ear.visible = eo > 0.002; ear.shape(capsule([-mix(7, SIDE - 0.5, eo), -2.4], [-mix(7, SIDE - 0.5, eo), 1.2], 1.6), 0, 1.6, 1.5, 1);
    // visor and eyes
    const u = face.u; face.position.set(0, -0.3, mix(0.025, 3.1, vol) + 0.06); face.visible = k > 0.6;
    u.uLine.value = ease(span(k, 0.64, 0.78)); u.uOpen.value = ease(span(k, 0.73, 0.89)); u.uEye.value = ease(span(k, 0.83, 0.97)) * (1 + 0.07 * speak);
    const c1 = live % 3.7, c2 = (live + 1.3) % 8.9, bl = c => c > 2.6 && c < 2.84 ? Math.sin((c - 2.6) / 0.24 * Math.PI) : 0;
    u.uBlink.value = Math.max(bl(c1), bl(c2)) * idle; u.uTalk.value = talk; u.uLook.value.set(0.45 * tilt, 0.05 + 0.22 * nod + 0.1 * speak);
    // the light: lifts off first, flies over the head, lands at its side
    const s = ease(span(k, 0, 0.74)), pulse = 0.5 + 0.5 * Math.sin(live * 2.4), dr = mix(dotR, 2.75, s);
    const a = [dotA[0] + 3, 25], b = [SIDE + 12, HY + 12], e = [SIDE + head.position.x * idle, HY - 0.6 + (head.position.y - HY) * idle], v = 1 - s;
    const dx = v * v * v * dotA[0] + 3 * v * v * s * a[0] + 3 * v * s * s * b[0] + s * s * s * e[0], dy = v * v * v * dotA[1] + 3 * v * v * s * a[1] + 3 * v * s * s * b[1] + s * s * s * e[1];
    const dz = mix(0.54, 6.6, ease(span(k, 0, 0.4))), dv = ease(span(k, 0, 0.35));
    dot.shape(Array.from({ length: 64 }, (_, i) => { const q = i / 64 * Math.PI * 2; return { x: dx, y: dy, r: dr, nx: Math.cos(q), ny: Math.sin(q) }; }), dz, mix(0.025, 1.3, dv), 2.3 * dv, dv);
    dot.u.uGlow.value = idle * (0.35 * pulse + 0.4 * talk); glow.position.set(dx, dy, -2.5); glow.u.uG.value = ease(span(k, 0.8, 1)) * (0.42 + 0.2 * pulse + 0.25 * talk);
    waves.position.set(0, HY - 0.6, -3); waves.u.uT.value = talk * idle * 1.0; waves.u.uLive.value = live; waves.visible = talk * idle > 0.002;
    shadow.position.set(0, -20.2, -4); shadow.u.uK.value = ease(span(k, 0.3, 0.9)) * (1 - 0.05 * br);
  };
  update(0, 0, 0, 1);
  return { group, update };
} };
