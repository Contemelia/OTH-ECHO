// Two stand-in scenes: the same scam call twice.
// "without": the call is picked up. "with": everything stops just before that.
// Every picture depends only on the values given to update(t, live, frozen).
const INSIDE = {
  make(THREE, kit) {
    const { light, blue, dark, lime } = kit.colors;
    const PERIOD = 1.3;   // one ring and the silence after it, in seconds
    const PRESS = 2.6;    // the button is touched
    const R = 0.7;        // radius of the two buttons
    const SCREEN = { w: 3.62, h: 7.36, r: 0.42, px: 220 };  // px = pixels per unit
    const SPOT = { x: 0.9, y: -1.75 };                      // lime button on the phone
    const RED = -0.8;                                       // red button, same height

    const clamp = (x) => Math.min(1, Math.max(0, x));
    const mix = (a, b, k) => a + (b - a) * k;
    const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const out = (a, b, x) => 1 - (1 - clamp((x - a) / (b - a))) ** 3;
    const pop = (x) => { const k = clamp(x) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k * k; };
    const ring = (c) => { const u = c - Math.floor(c / PERIOD) * PERIOD; return ease(0, 0.08, u) * (1 - ease(0.78, 1, u)); };

    // the old lady and her chair in the colours of the theme
    const LADY = {
      a: '#D3DCE6', h: blue, s: '#F6C29C', t: '#DF9C78', b: '#F09A88', k: '#0E2436', g: light, e: '#0E2436', w: '#FFFFFF',
      c: blue, C: '#005488', p: light, q: '#94BCE0', r: '#FFFFFF', R: '#C8504D', o: dark, m: '#FFFFFF', n: '#0E2436',
    };

    // ---------- materials ----------
    const COMMON = `
      uniform float drain;
      vec3 lit(vec3 c, vec3 n) {                       // front: exact colour, sides darker
        float side = .52 + .3 * dot(n.xy, vec2(-.5, .86));
        return c * mix(vec3(.22, .36, .5), vec3(1.), mix(side, 1., smoothstep(.55, .95, n.z)));
      }
      vec3 calm(vec3 c) {                              // drained: calm grey blue, warm colours darker
        float l = dot(c, vec3(.3, .32, .38)) * (1. - .1 * clamp((c.r - c.b) * 2.5, 0., 1.));
        return mix(c, mix(vec3(.1, .19, .28), vec3(.64, .74, .84), smoothstep(.1, 1., l)), drain);
      }
      float rounded(vec2 p, vec3 box) {                // distance to a rounded rectangle: half width, half height, corner
        vec2 q = abs(p) - box.xy + box.z;
        return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - box.z;
      }`;

    const solid = (color, drain) => new THREE.ShaderMaterial({
      uniforms: { drain, color: { value: new THREE.Color(color) } },
      vertexShader: `varying vec3 vN; void main() { vN = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `${COMMON} uniform vec3 color; varying vec3 vN;
        void main() { gl_FragColor = vec4(calm(lit(color, normalize(vN))), 1.); }`,
    });

    // One box per pixel: x, y, d (depth), color. For a second pose also color2, d2 and
    // kind: 0 stays, 1 leaves, 2 arrives; wait: when its turn comes (0 to 0.8).
    // part: 1 = eye (skin colour when she blinks), 2 = open mouth (skin colour when it closes).
    const cubes = (cells, size, drain, seam = 0.2) => {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const fx = new Float32Array(cells.length * 4), tint = new Float32Array(cells.length * 3);
      const uniforms = { drain, pose: { value: 0 }, blink: { value: 0 }, shut: { value: 0 },
        skin: { value: new THREE.Color(LADY.s) } };
      const mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `attribute vec4 fx; attribute vec3 tint; uniform float pose, blink, shut; uniform vec3 skin;
          varying vec3 vN, vC; varying vec2 vCell;
          void main() {
            float k = smoothstep(fx.y, fx.y + .2, pose);
            float s = fx.x > 1.5 ? k : fx.x > .5 ? 1. - k : 1., grow = mix(1., fx.w, k);
            vec4 p = instanceMatrix * vec4(position * s, 1.);
            p.z *= grow;
            float deep = length(instanceMatrix[2].xyz) * grow;
            vN = normal; vC = mix(mix(instanceColor, tint, k), skin, fx.z > 1.5 ? shut * k : fx.z * blink);
            vCell = uv * (abs(normal.x) > .5 ? vec2(deep, 1.) : abs(normal.y) > .5 ? vec2(1., deep) : vec2(1.));
            gl_Position = projectionMatrix * modelViewMatrix * p;
          }`,
        fragmentShader: `${COMMON} varying vec3 vN, vC; varying vec2 vCell;
          void main() {
            vec2 e = abs(fract(vCell - .5) - .5), w = fwidth(vCell);   // thin seams between the cubes
            vec2 seam = 1. - smoothstep(vec2(.02), vec2(.02) + w * 1.2, e);
            float line = max(seam.x, seam.y) * ${seam.toFixed(2)} * (1. - smoothstep(.08, .2, max(w.x, w.y)));
            gl_FragColor = vec4(calm(lit(vC, vN) * (1. - line)), 1.);
          }`,
      }), cells.length);
      const m = new THREE.Matrix4(), color = new THREE.Color();
      cells.forEach((c, i) => {
        mesh.setMatrixAt(i, m.makeScale(1, 1, c.d).setPosition(c.x, c.y, c.d / 2));
        mesh.setColorAt(i, color.set(c.color));
        color.set(c.color2 || c.color).toArray(tint, i * 3);
        fx.set([c.kind || 0, c.wait || 0, c.part || 0, (c.d2 || c.d) / c.d], i * 4);
      });
      geometry.setAttribute('fx', new THREE.InstancedBufferAttribute(fx, 4));
      geometry.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3));
      mesh.scale.setScalar(size);
      mesh.frustumCulled = false;
      return mesh;
    };

    // ---------- pictures for the phone ----------
    const canvas = (w, h, draw) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 8;
      return tex;
    };
    const write = (g, text, x, y, weight, size, color) => {
      g.font = `${weight} ${size}px "${kit.font}"`;
      g.textAlign = 'center';
      g.fillStyle = color;
      g.fillText(text, x, y);
    };
    const display = (color, small) => canvas(SCREEN.w * SCREEN.px, Math.round(SCREEN.h * SCREEN.px), (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(w / 2 - 140, -60, 280, 122, 40); g.fill();   // notch
      g.fillStyle = dark; g.beginPath(); g.roundRect(w / 2 - 50, 20, 100, 14, 7); g.fill();
      if (small) write(g, small, w / 2, 322, 600, 102, '#DCEBF8');
      write(g, 'Unknown', w / 2, 508, 700, 170, '#FFFFFF');
      write(g, 'number', w / 2, 672, 700, 170, '#FFFFFF');
    });
    const incoming = display(dark, 'Incoming call');
    const running = display(blue, '');

    const icon = (color, angle) => canvas(512, 512, (g, s) => {
      g.fillStyle = color; g.fillRect(0, 0, s, s);
      g.translate(s / 2, s / 2); g.rotate(angle); g.translate(0, -18);
      g.strokeStyle = g.fillStyle = '#FFFFFF';
      g.lineWidth = 62; g.beginPath(); g.arc(0, 128, 150, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      for (const k of [-1, 1]) {
        g.save(); g.translate(k * 124, 48); g.rotate(k * 0.22);
        g.beginPath(); g.roundRect(-46, -46, 92, 100, 22); g.fill(); g.restore();
      }
    });
    const icons = { red: icon('#E5383B', 0), lime: icon(lime, -Math.PI * 0.75) };

    const outline = (w, h, r) => {        // rounded rectangle, 15 points for each corner
      const points = [];
      for (let i = 0; i < 60; i++) {
        const c = Math.floor(i / 15), a = (c + (i % 15) / 14) * Math.PI / 2;
        points.push(new THREE.Vector2(
          (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(a),
          (c < 2 ? 1 : -1) * (h / 2 - r) + r * Math.sin(a)));
      }
      return new THREE.Shape(points);
    };

    // ---------- figures ----------
    // a hair, h band, s skin, t its shadow, b cheeks, g glasses, e pupil, c C chair, p dress, q sleeves, r slippers, m n small phone
    const sit = [
      '...........aaaa...........', '..........aaaaaa..........', '......ccccaaaaaacccc......', '....ccccaaahhhhaaacccc....',
      '...ccccaaaaaaaaaaaacccc...', '..ccccaaaaaaaaaaaaaacccc..', '..ccCCaaaassssssaaaaCCcc..', '..ccCCaassssssssssaaCCcc..',
      '..ccCCasgggssssgggsaCCcc..', '..ccCCagwweggggwwegaCCcc..', '..ccCCagwwegssgwwegaCCcc..', '..ccCCasgggsttsgggsaCCcc..',
      '..ccCCasbbssssssbbsaCCcc..', '..ccCCCsssRssssRsssCCCcc..', '..ccCCCCsssRRRRsssCCCCcc..', '..ccCCCCCssssssssCCCCCcc..',
      '.ccccCCCpwwttttwwpCCCcccc.', 'cccccqqpppwwttwwpppqqccccc', 'cccccqqqpppwwwwpppqqqccccc', 'ccCCcqqqppppppppppqqqcCCcc',
      'ccCCcqqqqppppppppqqqqcCCcc', 'ccCCcpqqqqssssssqqqqpcCCcc', 'ccCCccpqqqssttssqqqpccCCcc', 'ccCCccppppppppppppppccCCcc',
      'ccCCccppppppppppppppccCCcc', 'cccccccccsssccsssccccccccc', 'ccccccCCrrrrCCrrrrCCcccccc', '..ooo...rrrr..rrrr...ooo..',
    ];
    const call = sit.slice();             // with the small phone at her ear
    [
      '..ccccaaaaaaaaaaaaaanmmc..', '..ccCCaaaassssssaaaanmmc..', '..ccCCaassssssssssaanmmc..', '..ccCCasgggssssgggsanmmc..',
      '..ccCCagwewggggwewganmssss', '..ccCCagwewgssgwewganmttss', '..ccCCasgggsttsgggsanmssss', '..ccCCasbbssssssbbsanmttss',
      '..ccCCCssssRkkRssssCnmssss', '..ccCCCCsssRRRRsssCCnmssss', '..ccCCCCCssssssssCCCnmqqqq', '.ccccCCCpwwttttwwpCCCqqqqq',
      'cccccqqpppwwttwwpppqqqqqqq', 'cccccqqqpppwwwwpppqqqqqqqq', 'ccCCcqqqpppppppppppqqqqqqq', 'ccCCcqqqqppppppppppqqqqqqc',
      'ccCCcpqqqqssspppppppqqqqcc', 'ccCCccpqqqsstpppppppccCCcc',
    ].forEach((row, i) => { call[5 + i] = row; });

    const depth = (q, j, i) => {          // how far a pixel stands out, in cubes
      const skin = q === 's' || q === 't';
      if (q === 'c' || q === 'C') return j < 16 ? (q === 'c' ? 2.2 : 1.6) : (q === 'c' ? 4 : 3.7);
      if (j > 22) return { o: 2, r: 5.2, p: 4.8 }[q] || 4.2;                     // lap, legs, slippers
      if (i > 19 && j > 4) return skin ? 4.6 : 4;                               // arm with the small phone
      if (j > 15) return skin ? (j > 19 ? 4.9 : 2.9) : q === 'q' ? 4.3 : 3.2;     // hands, neck, sleeves, dress
      if (j > 7 && j < 12 && 'gwe'.includes(q)) return q === 'g' ? 4.2 : 3.8;   // glasses
      if (q === 'a' || q === 'h') return j < 4 ? 2.6 : 3.1;
      return 3.5;
    };
    const ladyCells = [];
    sit.forEach((row, j) => [...row].forEach((q, i) => {
      const o = call[j][i], first = q === '.' ? o : q, then = o === '.' ? q : o;
      if (first === '.') return;
      ladyCells.push({
        x: i - 12.5, y: 27.5 - j, d: depth(first, j, i), d2: depth(then, j, i), color: LADY[first], color2: LADY[then],
        kind: q === '.' ? 2 : o === '.' ? 1 : 0, wait: 0.8 * clamp((24 - j) / 20),
        part: 'we'.includes(q) && j < 12 ? 1 : 'Rk'.includes(o) && j === 13 ? 2 : 0,
      });
    }));

    // the hand: fingertip at the origin, the sleeve runs out of the picture
    const handRows = kit.SPRITES.figures.hand.rows.map((row) => row.replace(/p/g, 'q')).concat(Array(12).fill('..qqqqqqqq..'));
    const handCells = [];
    handRows.forEach((row, j) => [...row].forEach((q, i) => q !== '.' && handCells.push({
      x: i - 3.5, y: -0.5 - j, d: q === 'k' ? 2.4 : 3, color: j === 12 ? '#FFFFFF' : LADY[q],
    })));

    const pauseCells = [];
    for (let j = 0; j < 13; j++) for (const i of [0, 1, 2, 3, 7, 8, 9, 10]) {
      pauseCells.push({ x: i - 5, y: j - 6, d: 2, color: '#FFFFFF', kind: 2, wait: 0.6 * j / 12 });
    }

    // ---------- one scene ----------
    const build = (stops) => {
      const length = stops ? 2.8 : 5;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(26, 16 / 9, 1, 60);
      camera.position.z = 5 / Math.tan(Math.PI * 13 / 180);      // 10 units high at z = 0
      const drain = { value: 0 }, never = { value: 0 };

      const lady = new THREE.Group();
      const ladyCubes = cubes(ladyCells, 0.205, drain);
      lady.add(ladyCubes);
      lady.position.set(-4.35, -3.72, -0.4);
      scene.add(lady);

      // the phone
      const phone = new THREE.Group();
      phone.position.set(3.8, 0, 0);
      phone.rotation.y = -0.42;
      const rest = new THREE.Group();                            // shakes inside the phone group
      phone.add(rest);
      scene.add(phone);
      const W = SCREEN.w + 0.32, H = SCREEN.h + 0.38, edge = 0.08;
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(outline(W - 2 * edge, H - 2 * edge, 0.5), {
        depth: 0.5, bevelThickness: edge, bevelSize: edge, bevelSegments: 5,
      }).translate(0, 0, -0.5 - edge), solid('#FFFFFF', drain));
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.2).translate(W / 2, 1.5, -0.3), solid(light, drain));
      rest.add(body, key);

      const label = { text: '' };                                // only avoids drawing the same text again
      const time = canvas(560, 190, () => {});
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.ShaderMaterial({
        uniforms: {
          drain, before: { value: incoming }, after: { value: running }, time: { value: time },
          open: { value: 0 }, spot: { value: new THREE.Vector2(SPOT.x, SPOT.y) },
          size: { value: new THREE.Vector3(SCREEN.w / 2, SCREEN.h / 2, SCREEN.r) }, lime: { value: new THREE.Color(lime) },
        },
        vertexShader: `varying vec2 vUv, vP; void main() { vUv = uv; vP = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: `${COMMON} uniform sampler2D before, after, time; uniform float open; uniform vec2 spot;
          uniform vec3 size, lime; varying vec2 vUv, vP;
          void main() {
            vec3 c = texture2D(before, vUv).rgb, n = texture2D(after, vUv).rgb;
            vec2 q = (vP - vec2(0., -.07)) / vec2(2.55, .865) + .5;
            if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) n = mix(n, vec3(1.), texture2D(time, q).a);
            float d = open - distance(vP, spot);               // the new screen grows out of the button
            c = mix(c, lime, smoothstep(0., .03, d));
            c = mix(c, n, smoothstep(.3, .33, d));
            float s = rounded(vP, size);
            if (s > .06) discard;                              // the square corners of the plane
            gl_FragColor = vec4(calm(mix(c, vec3(1.), smoothstep(-fwidth(s), 0., s))), 1.);
          }`,
      }));
      screen.position.z = 0.006;
      rest.add(screen);

      const button = (color, map, x, how) => {
        const g = new THREE.Group();
        const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 72, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), solid(color, how));
        const cap = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.ShaderMaterial({
          uniforms: { drain: how, map: { value: map } },
          vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `${COMMON} uniform sampler2D map; varying vec2 vUv;
            void main() { gl_FragColor = vec4(calm(texture2D(map, vUv).rgb), 1.); }`,
        }));
        cap.position.z = 1;
        g.add(side, cap);
        g.position.set(x, SPOT.y, 0.01);
        rest.add(g);
        return g;
      };
      const red = button('#E5383B', icons.red, RED, drain);
      const green = button(lime, icons.lime, SPOT.x, never);
      // soft light on the screen around the lime button while the rest is drained; hidden together with the button
      green.add(new THREE.Mesh(new THREE.CircleGeometry(2.3, 48), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { drain, color: { value: new THREE.Color(lime) }, spot: screen.material.uniforms.spot, size: screen.material.uniforms.size },
        vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `${COMMON} uniform vec3 color, size; uniform vec2 spot; varying vec2 vP;
          void main() { gl_FragColor = vec4(color, drain * .75 * exp(-3.2 * max(length(vP) - .62, 0.)) * step(rounded(vP + spot, size), 0.)); }`,
      })));
      const THICK = 0.18;
      phone.updateMatrixWorld(true);
      const anchor = new THREE.Vector3(SPOT.x, SPOT.y, 0.01 + THICK).applyMatrix4(phone.matrixWorld);

      // soft rings around the phone
      const rings = new THREE.Mesh(new THREE.PlaneGeometry(13, 15), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: {
          drain, clocks: { value: new THREE.Vector3() }, weights: { value: new THREE.Vector3() },
          stop: { value: stops ? 1e6 : PRESS }, box: { value: new THREE.Vector3(W / 2, H / 2, 0.6) },
          color: { value: new THREE.Color('#E4F0FA') },
        },
        vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `${COMMON} uniform vec3 clocks, weights, box, color; uniform float stop; varying vec2 vP;
          float wave(float c, float d) {
            float s = c - d / 2.7, u = mod(s, ${PERIOD.toFixed(2)});       // when this part left the phone
            float on = smoothstep(0., .08, u) * (1. - smoothstep(.78, 1., u)) * step(s, stop);
            return on * pow(.5 + .5 * cos(6.2832 * (u - .15) / .3), 2.);
          }
          void main() {
            float d = rounded(vP, box);
            float a = weights.x * wave(clocks.x, d) + weights.y * wave(clocks.y, d) + weights.z * wave(clocks.z, d);
            a *= smoothstep(-.1, .1, d) * (1. - smoothstep(.4, 3.1, d));
            gl_FragColor = vec4(calm(color), a * .8);
          }`,
      }));
      rings.position.z = -0.5;
      phone.add(rings);

      const hand = new THREE.Group();
      hand.add(cubes(handCells, 0.2, drain));
      hand.rotation.set(-0.2, -0.3, 0.1);
      scene.add(hand);

      const pause = cubes(pauseCells, 0.235, never, 0.1);
      pause.position.set(0.11, 0.35, 1.2);
      pause.rotation.set(0.06, -0.2, 0);
      scene.add(pause);

      const note = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.36), new THREE.MeshBasicMaterial({
        transparent: true, depthWrite: false, opacity: 0.8,
        map: canvas(1000, 80, (g, w) => write(g, 'Stand-in: your script goes here', w / 2, 56, 400, 58, '#B9D3E8')),
      }));
      note.position.set(0, -4.68, 0);
      scene.add(note);
      scene.userData.note = note;
      note.visible = false;      // the N key shows it while the scenes are still stand-ins

      const update = (t, live, frozen = 0) => {
        t = Math.min(t, length);
        if (!stops) frozen = 0;
        const still = ease(0, 1, frozen), moves = 1 - still;

        // the ringing follows t, at the end of the second scene it goes on with live
        const loop = stops ? ease(2.3, length, t) : 0;
        const ends = stops ? 1 : 1 - ease(PRESS, PRESS + 0.1, t);
        const ringT = ring(t) * ends * (1 - loop) * moves, ringL = ring(live) * loop * moves;
        const beat = ringT + ringL;
        const shake = (f) => ringT * Math.sin(t * f) + ringL * Math.sin(live * f);
        rest.rotation.z = 0.034 * shake(66);
        rest.position.x = 0.05 * shake(83);
        rest.position.z = stops ? 0 : -0.22 * ease(PRESS, PRESS + 0.1, t) * (1 - ease(2.8, 3.05, t));
        rings.material.uniforms.clocks.value.set(t, live, 0.94);
        rings.material.uniforms.weights.value.set((1 - loop) * moves, loop * moves, 0.5 * still);
        drain.value = still;

        // the hand comes up, waits below the button, touches it, leaves again
        const up = out(1.35, 2.5, t), touch = stops ? 0 : ease(2.42, PRESS, t);
        const away = stops ? 0 : ease(2.82, 3.6, t);
        const push = stops ? 0 : ease(PRESS, PRESS + 0.1, t) * (1 - ease(2.8, 2.95, t));
        const hover = (1 - touch) * moves * up * 0.04 * Math.sin(live * 3.1);
        hand.position.set(
          anchor.x + 0.1 * (1 - up) + 0.7 * away,
          anchor.y + mix(mix(-4.2, -R - 0.3, up), 0.16, touch) + hover - 5 * away,
          anchor.z + mix(mix(1.6, 0.8, up), 0.08, touch) - 0.16 * push + 1.2 * away);
        hand.visible = t > 1.35 && away < 1;

        // the buttons and the screen
        const over = stops ? 0 : ease(2.82, 3.15, t);
        green.scale.setScalar(stops ? 1 : Math.max(1e-3, 1 - ease(2.8, 3.02, t)) * (1 - 0.07 * push));
        green.scale.z *= THICK * (1 - 0.75 * push);
        green.visible = green.scale.x > 0.05;                      // no last pixel left on the screen
        red.scale.set(1, 1, THICK);
        red.position.x = mix(RED, 0.05, over);
        screen.material.uniforms.open.value = stops ? 0 : 8.5 * ease(2.68, 3.25, t);

        // the running call: seconds from t, and at the end from live, so the time runs on while the story waits
        if (!stops) {
          const s = 1 + Math.max(0, Math.floor((t < length ? t : Math.max(length, live)) - 2.8));
          const text = `${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
          if (text !== label.text) {
            const g = time.image.getContext('2d');
            g.clearRect(0, 0, 560, 190);
            write(g, text, 280, 148, 600, 170, '#FFFFFF');
            time.needsUpdate = true;
            label.text = text;
          }
        }

        // the old lady breathes, blinks, starts a little at every ring, then answers
        const pose = stops ? 0 : ease(2.95, 3.45, t);
        const nap = live - Math.floor(live / 3.4) * 3.4;
        ladyCubes.material.uniforms.pose.value = pose;
        ladyCubes.material.uniforms.blink.value = nap > 1.9 && nap < 2.03 ? moves : 0;
        ladyCubes.material.uniforms.shut.value = Math.sin(live * 11) + Math.sin(live * 4.7) > 0.5 ? 1 : 0;
        lady.scale.y = 1 + 0.008 * Math.sin(live * 2.1) * moves + 0.012 * beat;
        lady.rotation.set(0.1, 0.36 + 0.05 * pose, -0.012 * beat - 0.02 * pose);

        pause.visible = frozen > 0;
        pause.material.uniforms.pose.value = clamp(frozen * 1.4);
        pause.scale.setScalar(0.235 * Math.max(1e-3, pop(frozen)));
        // phase = where the light behind is in its ring, 0 to 1; at the pause one ring stays visible
        const c = stops ? t + 0.3 * frozen : t;
        return { beat, phase: stops || t < PRESS ? (c - Math.floor(c / PERIOD) * PERIOD) / PERIOD : 0 };
      };

      const result = { scene, camera, length, update, anchor, anchorRadius: R, button: green };
      return result;
    };

    return { without: build(false), with: build(true) };
  },
};
