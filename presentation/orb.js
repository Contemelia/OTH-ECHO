// The live glowing orb behind the film.
//   const orb = ORB.make(THREE, renderer);
//   orb.draw(null, orb.LOOKS.calm, seconds);
// look = { base, a, b, c, x, y, r, glow, light, beat, grey }
//   x, y = centre (0,0 middle, 1 = half picture height), r = radius, glow 0..1.5, light 0 dark .. 1 bright,
//   beat = phase 0..1 of one heartbeat (run it evenly from 0 to 1), grey 0..1
// The picture depends only on (look, time, size of the target).
const ORB = {
  make(THREE, renderer) {

    // ---------------------------------------------------------------- looks
    // base = edge colour, a = body colour, b = light colour, c = accent rim
    const REST = { base: '#02131F', a: '#00609A', b: '#5AA4E0', c: '#1F9BD0',
                   x: 0, y: 0, r: 0.8, glow: 1, light: 0, beat: 0, grey: 0 };
    const LOOKS = {
      calm:   { ...REST },
      today:  { ...REST, a: '#1C7CC4', b: '#5CB4FF', c: '#58A8EA', r: 0.84, glow: 1.04 },
      future: { ...REST, a: '#0084B4', b: '#2FC8F0', c: '#AFCA0B', r: 0.86 },
      danger: { ...REST, base: '#080D18', a: '#A81428', b: '#FF8436', c: '#1C86CC', r: 0.82 },
      safe:   { ...REST, base: '#03233E', a: '#006FC0', b: '#56B4FA', c: '#AFCA0B', r: 0.9, glow: 1.06 },
      final:  { ...REST, base: '#03233E', a: '#006FC0', b: '#56B4FA', c: '#AFCA0B', r: 1.05, light: 1 }
    };

    // missing fields get the calm values
    const full = (look) => {
      const l = {};
      for (const key in REST) l[key] = look?.[key] ?? REST[key];
      return l;
    };
    const rgb = (c) => typeof c === 'string'
      ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
      : [c[0], c[1], c[2]];

    // Blend of two looks. Colours walk the short way round the hue circle (blue, violet, red) and get
    // darker half way when the way is long, so there is no pink, brown or grey in between.
    const toHsv = ([r, g, b]) => {                                  // hue 0..6
      const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
      return [!d ? null : v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d, v ? d / v : 0, v];
    };
    const toRgb = (h, s, v) => [5, 3, 1].map((n) => {
      const m = (((n + h) % 6) + 6) % 6;
      return v - v * s * Math.max(0, Math.min(m, 4 - m, 1));
    });
    function mixColor(p, q, k) {
      if (k <= 0 || k >= 1) return k <= 0 ? p : q;
      const A = toHsv(p), B = toHsv(q), from = A[0] ?? B[0] ?? 0, to = B[0] ?? from;
      const way = (((to - from + 3) % 6) + 6) % 6 - 3;
      const off = 4 * k * (1 - k) * (way / 3) ** 2, h = Math.min(1, Math.max(0, (k - 0.2) / 0.6));
      return toRgb(from + way * h * h * (3 - 2 * h), (A[1] + (B[1] - A[1]) * k) * (1 - 0.25 * off), (A[2] + (B[2] - A[2]) * k) * (1 - 0.5 * off));
    }
    function mix(lookA, lookB, k) {
      const A = full(lookA), B = full(lookB), out = {};
      for (const key in REST) {
        out[key] = typeof REST[key] === 'number' ? A[key] + (B[key] - A[key]) * k : mixColor(rgb(A[key]), rgb(B[key]), k);
      }
      return out;
    }

    // ------------------------------------------------------------- shaders
    const VERTEX = `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

    // Small picture: the slow flow on the skin of a ball (domain warped noise).
    const FLOW = `
      precision highp float; precision highp int;
      varying vec2 vUv;
      uniform vec2 aspect; uniform vec3 orb; uniform float time;

      vec3 corner(ivec3 c) {
        uvec3 q = uvec3(c) * uvec3(1597334673u, 3812015801u, 2798796415u);
        uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
        n = (n ^ (n >> 15u)) * 2246822519u;
        return vec3(n & 255u, (n >> 8u) & 255u, (n >> 16u) & 255u) / 127.5 - 1.0;
      }
      float noise(vec3 p) {
        ivec3 i = ivec3(floor(p));
        vec3 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        #define G(x, y, z) dot(corner(i + ivec3(x, y, z)), f - vec3(x, y, z))
        return mix(
          mix(mix(G(0,0,0), G(1,0,0), u.x), mix(G(0,1,0), G(1,1,0), u.x), u.y),
          mix(mix(G(0,0,1), G(1,0,1), u.x), mix(G(0,1,1), G(1,1,1), u.x), u.y), u.z);
      }
      void main() {
        vec2 p = ((vUv * 2.0 - 1.0) * aspect - orb.xy) / orb.z;
        float d = length(p);
        vec3 n = vec3(p * 0.94 / pow(1.0 + pow(d, 5.0), 0.2), 0.0);   // outside the ball the rim goes on
        n.z = sqrt(1.0 - dot(n.xy, n.xy));
        float t = time * 0.15, spin = time * 0.12;                    // the ball turns slowly while the flow changes
        float across = dot(n, vec3(0.48, -0.80, 0.36));               // one wide wave of light runs down through the ball
        n.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * n.xz;
        vec3 q = n * 0.80 + vec3(3.7, 1.9, 0.0);
        vec3 w = vec3(noise(q + vec3(0.0, 0.0, t)),
                      noise(q + vec3(5.2, -t, 1.3)),
                      noise(q + vec3(t, 2.8, 7.1)));
        float f = noise(q + w * 0.80 + vec3(t * 0.8, 4.4, 0.0));
        float g = noise(q * 1.2 + w * 1.3 + vec3(8.1, t * 0.7, 2.2));
        gl_FragColor = vec4(0.5 + 0.5 * sin(2.8 * across + 3.6 * f + 1.5 * w.x - 3.2 * t),
                            smoothstep(-0.45, 0.45, g), 0.5 + 0.5 * w.z, 0.5 + 0.5 * w.y);
      }`;

    // Full size picture: ball, crescent, halo, ring, bright world, fine dither.
    const PAINT = `
      precision highp float; precision highp int;
      varying vec2 vUv;
      uniform sampler2D flow;
      uniform vec2 aspect; uniform vec3 orb, base, colA, colB, colC;
      uniform float time, glow, light, beat, grey;

      const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

      vec3 dither(vec2 at) {       // triangle noise, plus or minus one step of 8 bit
        uvec2 q = uvec2(at) * uvec2(1597334673u, 3812015801u);
        uint n = (q.x ^ q.y) * 1597334673u;
        n = (n ^ (n >> 15u)) * 2246822519u; n ^= n >> 13u;
        uint m = n * 3266489917u; m ^= m >> 16u;
        vec3 one = vec3(n & 1023u, (n >> 10u) & 1023u, (n >> 20u) & 1023u);
        vec3 two = vec3(m & 1023u, (m >> 10u) & 1023u, (m >> 20u) & 1023u);
        return (one + two) / 1023.0 - 1.0;
      }
      float bell(float x) { return exp(-x * x); }
      vec3 brighter(vec3 a, vec3 b) { return 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.006)); }   // maximum without a crease

      void main() {
        vec4 f = texture2D(flow, vUv);
        vec2 p = ((vUv * 2.0 - 1.0) * aspect - orb.xy) / orb.z;
        float swell = smoothstep(0.0, 0.2, beat) * (1.0 - smoothstep(0.2, 1.0, beat));
        float breath = 1.0 + 0.02 * sin(time * 0.9) + 0.07 * swell;
        float far = length(p);                                    // round, for the ring
        float d = far / breath * (1.0 + 0.06 * (f.w - 0.5));      // a little alive, for the ball

        // the light side is upper left and swings slowly
        float turn = 2.35 + 0.35 * sin(time * 0.31);
        float side = 0.5 + 0.5 * dot(p, vec2(cos(turn), sin(turn))) / sqrt(0.25 + dot(p, p));
        float back = 1.0 - side;

        // parts of the orb, as amounts of light: 0 = base colour, 0.5 = colour a, 1 = colour b
        float ball = 1.0 - smoothstep(0.84, 1.08, d);
        float tone = clamp(0.52 * f.x + 0.16 * f.y + 0.55 * (side - 0.5) + 0.32 * (min(d * d, 1.2) - 0.5) + 0.16, 0.0, 1.0);
        float inner = (0.20 + 0.68 * tone) * (0.84 + 0.16 * smoothstep(0.1, 0.95, d));       // calmer in the middle, where logos stand
        float halo = (0.40 + 0.42 * side) * (0.58 * bell((d - 0.95) / 0.60) + 0.42 / (1.0 + 1.3 * d * d * d));
        float rim = (0.16 + 0.26 * side * side) * bell((d - 0.95) / 0.085) + 0.16 * side * side * bell((d - 0.93) / 0.26);
        float ring = smoothstep(0.0, 0.30, beat) * pow(1.0 - beat, 1.3)
                   * bell((far - 0.90 - 0.95 * (1.0 - pow(1.0 - beat, 2.0))) / (0.08 + 0.14 * beat));
        float accent = pow(back, 4.0) * bell((d - 0.955) / 0.085) * (0.85 + 0.5 * f.z) * (1.0 - smoothstep(0.08, 0.34, light));
        float power = glow * (1.0 + 0.25 * swell);

        // dark world: one smooth run of colour from base over a to b, then a soft ceiling for white things in front
        float e = power * (mix(halo, inner, ball) + rim) + 0.55 * glow * ring;
        e /= pow(1.0 + pow(e, 4.0), 0.25);
        vec3 dark = (1.0 - e) * (1.0 - e) * base + 2.0 * e * (1.0 - e) * (2.0 * colA - 0.5 * (base + colB)) + e * e * colB;
        dark = mix(max(dark, 0.0), colC, 0.72 * clamp(accent * power, 0.0, 1.0));
        float y = dot(dark, LUMA);
        float cap = y < 0.46 ? y : 0.46 + 0.15 * (1.0 - exp(-(y - 0.46) / 0.15));      // never above 0.61
        float press = cap / max(y, 1e-4);
        dark = max(mix(vec3(cap), dark * press, 1.12 + 0.9 * (1.0 - press)), 0.0);     // pale light keeps its colour

        // bright world: a white ball of light with a pale blue glow around it
        float glowing = smoothstep(0.62, 1.06, d) * (0.10 + 0.32 * (0.35 + 0.35 * side + 0.35 * f.x) * exp(-1.5 * max(d - 1.0, 0.0)));
        vec3 tint = mix(colB, colC, 0.62 * smoothstep(0.60, 1.0, back) * bell((d - 1.0) / 0.34));
        vec3 paper = mix(vec3(1.0), tint, clamp(glowing * min(power, 1.5) + 0.22 * glow * ring, 0.0, 0.6));

        // the light grows out of the orb and runs through clean blues: deep, light, white
        float k = clamp(light * 1.8 - 0.8 * (1.0 - exp(-0.5 * far * far)), 0.0, 1.0);
        vec3 color = mix(dark, brighter(dark, colA), smoothstep(0.0, 0.30, k));
        color = mix(color, brighter(color, colB * 1.04), smoothstep(0.10, 0.55, k));
        color = mix(color, paper, smoothstep(0.40, 1.0, k));

        color = mix(color, dot(color, LUMA) * vec3(0.90, 1.01, 1.18), grey);
        gl_FragColor = vec4(color + dither(gl_FragCoord.xy) / 255.0, 1.0);
      }`;

    // --------------------------------------------------------------- setup
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const flow = new THREE.WebGLRenderTarget(640, 360, {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
    });
    const uniforms = {
      flow: { value: flow.texture }, aspect: { value: new THREE.Vector2() }, orb: { value: new THREE.Vector3() },
      base: { value: new THREE.Vector3() }, colA: { value: new THREE.Vector3() },
      colB: { value: new THREE.Vector3() }, colC: { value: new THREE.Vector3() },
      time: { value: 0 }, glow: { value: 1 }, light: { value: 0 }, beat: { value: 0 }, grey: { value: 0 }
    };
    const material = (fragmentShader) => new THREE.ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false
    });
    const flowMaterial = material(FLOW), paintMaterial = material(PAINT);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flowMaterial);
    quad.frustumCulled = false;
    const scene = new THREE.Scene(), camera = new THREE.Camera(), size = new THREE.Vector2();
    scene.add(quad);

    function draw(target, look, time) {
      const l = full(look);
      if (target) size.set(target.width, target.height); else renderer.getDrawingBufferSize(size);
      uniforms.aspect.value.set(size.x / size.y, 1);
      uniforms.orb.value.set(l.x, l.y, Math.max(l.r, 0.01));
      uniforms.base.value.fromArray(rgb(l.base));
      uniforms.colA.value.fromArray(rgb(l.a));
      uniforms.colB.value.fromArray(rgb(l.b));
      uniforms.colC.value.fromArray(rgb(l.c));
      uniforms.time.value = time;
      uniforms.glow.value = Math.max(0, l.glow);
      for (const key of ['light', 'beat', 'grey']) uniforms[key].value = Math.min(1, Math.max(0, l[key]));

      const oldTarget = renderer.getRenderTarget(), oldClear = renderer.autoClear;
      renderer.autoClear = false;
      quad.material = flowMaterial;
      renderer.setRenderTarget(flow);
      renderer.render(scene, camera);
      quad.material = paintMaterial;
      renderer.setRenderTarget(target || null);
      renderer.render(scene, camera);
      renderer.clearDepth();
      renderer.setRenderTarget(oldTarget);
      renderer.autoClear = oldClear;
    }

    return { draw, mix, LOOKS };
  }
};
