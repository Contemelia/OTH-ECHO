// The live glowing orb behind the film.
//   const orb = ORB.make(THREE, renderer);
//   orb.draw(null, orb.LOOKS.calm, seconds);
// The picture depends only on (look, time, size of the target).
const ORB = {
  make(THREE, renderer) {

    // ---------------------------------------------------------------- looks
    // base = edge colour, a = deep colour, b = bright colour, c = accent rim
    const REST = { base: '#02131F', a: '#00528A', b: '#3F97DA', c: '#2F86C8',
                   x: 0, y: 0, r: 0.9, glow: 1, light: 0, beat: 0, grey: 0 };
    const LOOKS = {
      calm:   { ...REST },
      today:  { ...REST, a: '#0067A6', b: '#6DB3EE', c: '#4C9FE0', r: 0.98, glow: 1.1 },
      future: { ...REST, a: '#007DBE', b: '#48C4F2', c: '#AFCA0B', r: 1.02, glow: 1.1 },
      danger: { ...REST, base: '#040F1B', a: '#A3172A', b: '#FF7430', c: '#006EAD', r: 0.92 },
      safe:   { ...REST, base: '#031A2B', a: '#0073B6', b: '#69B4F0', c: '#AFCA0B', r: 1.06, glow: 1.2 },
      final:  { ...REST, base: '#031A2B', a: '#0073B6', b: '#69B4F0', c: '#AFCA0B', r: 1.15, light: 1 }
    };

    const rgb = (c) => typeof c === 'string'
      ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
      : [c[0], c[1], c[2]];

    // Blend of two looks. Colours are blended as light, so red to blue does not turn muddy.
    function mix(lookA, lookB, k) {
      const A = { ...REST, ...lookA }, B = { ...REST, ...lookB }, out = {};
      for (const key in REST) {
        if (typeof REST[key] === 'number') { out[key] = A[key] + (B[key] - A[key]) * k; continue; }
        const p = rgb(A[key]), q = rgb(B[key]);
        out[key] = p.map((v, i) => Math.sqrt(Math.min(1, Math.max(0, v * v + (q[i] * q[i] - v * v) * k))));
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
        float t = time * 0.12, spin = time * 0.10;                    // the ball turns slowly while the flow changes
        n.xz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * n.xz;
        vec3 q = n * 0.85 + vec3(3.7, 1.9, 0.0);
        vec3 w = vec3(noise(q + vec3(0.0, 0.0, t)),
                      noise(q + vec3(5.2, -t, 1.3)),
                      noise(q + vec3(t, 2.8, 7.1)));
        vec3 v = q + w * 1.15;
        float f = noise(v + vec3(t * 0.8, 4.4, 0.0));
        float g = noise(v * 1.25 + vec3(8.1, t * 0.7, w.x + 2.2));
        float h = noise(n * 1.1 + vec3(1.7, 9.2, t * 1.1));
        gl_FragColor = vec4(smoothstep(-0.40, 0.40, f), smoothstep(-0.45, 0.45, g),
                            smoothstep(-0.5, 0.5, h), 0.5 + 0.5 * w.y);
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

      void main() {
        vec4 f = texture2D(flow, vUv);
        vec2 p = ((vUv * 2.0 - 1.0) * aspect - orb.xy) / orb.z;
        float swell = smoothstep(0.0, 0.2, beat) * (1.0 - smoothstep(0.2, 1.0, beat));
        float breath = 1.0 + 0.012 * sin(time * 0.9) + 0.07 * swell;
        float far = length(p);                                    // round, for the ring
        float d = far / breath * (1.0 + 0.10 * (f.w - 0.5));      // a little alive, for the ball

        // the light comes from the upper left and swings slowly
        float turn = 2.45 + 0.30 * sin(time * 0.31);
        vec2 L = vec2(cos(turn), sin(turn));
        float side = 0.5 + 0.5 * dot(p, L) / sqrt(0.25 + dot(p, p));
        float back = 1.0 - side;

        // parts of the orb
        float edge = mix(0.60, 0.20, side);
        float body = 1.0 - smoothstep(1.0 - edge, 1.0 + edge * 0.5, d);
        float volume = mix(0.22, 1.0, smoothstep(0.10, 0.95, side));
        float crescent = side * side * side * (0.52 * bell((d - 0.94) / 0.12) + 0.40 * bell((d - 0.94) / 0.36));
        float accent = pow(back, 6.0) * bell((d - 0.96) / 0.13) * (0.50 + 0.45 * f.z);
        float halo = 0.34 * bell(d / 1.5) + 0.10 * exp(-0.8 * d);
        float ring = smoothstep(0.0, 0.30, beat) * pow(1.0 - beat, 1.3)
                   * bell((far - 0.90 - 0.95 * (1.0 - pow(1.0 - beat, 2.0))) / (0.10 + 0.16 * beat));
        float power = glow * (1.0 + 0.30 * swell);

        // dark world: deep colour = dim, bright colour = strong, then a soft ceiling for white things in front
        vec3 stream = mix(colA * 0.45, mix(colA, colB, 0.60) * 0.66, f.x * (0.55 + 0.45 * f.y));
        vec3 dark = base
          + power * body * volume * stream
          + power * crescent * 0.92 * colB
          + power * accent * 0.56 * colC
          + power * halo * (0.30 + 1.0 * side) * mix(colA, colB, 0.25) * 0.90
          + glow * ring * 0.50 * colB;
        float y = dot(dark, LUMA);
        dark *= (y < 0.36 ? y : 0.36 + 0.20 * (1.0 - exp(-(y - 0.36) / 0.20))) / max(y, 1e-4);   // never above 0.56
        dark = max(mix(vec3(dot(dark, LUMA)), dark, 1.22), 0.0);

        // bright world: white paper with a soft tint
        vec3 paper = mix(vec3(0.99, 0.995, 1.0), vec3(0.925, 0.955, 0.98), 1.0 - exp(-0.22 * far * far));
        float tint = power * side * side * bell((d - 1.02) / 0.50) * (0.26 + 0.10 * f.y) + 0.30 * glow * ring;
        paper *= mix(vec3(1.0), colB, clamp(tint, 0.0, 0.5));
        paper *= mix(vec3(1.0), colC, clamp(power * back * back * back * bell((d - 1.04) / 0.40) * (0.10 + 0.16 * f.z), 0.0, 0.4));

        // the light grows out of the orb, through sky blue into white
        float k = clamp(light * 1.7 - 0.7 * (1.0 - exp(-0.45 * far * far)), 0.0, 1.0);
        vec3 color = mix(dark, max(dark, colB * 1.1), smoothstep(0.0, 0.6, k));
        color = mix(color, paper, smoothstep(0.3, 1.0, k));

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
      const l = { ...REST, ...look };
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
