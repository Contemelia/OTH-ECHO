// The live glowing orb behind the film: it rises behind pixel-art mountains, at night with stars, northern light
// and snow, at the end (light = 1) in a bright morning. Drawn 270 small pixels high and shown without smoothing.
//   const orb = ORB.make(THREE, renderer);
//   orb.draw(null, orb.LOOKS.calm, seconds);
// look = { base, a, b, c, x, y, r, glow, light, beat, grey, pan, wide }
//   pan = x of the film's camera in world units, wide = world units the picture shows (both only for the parallax)
//   x, y = centre (0,0 middle, 1 = half picture height), r = radius, glow 0..1.5, light 0 dark .. 1 bright,
//   beat = phase 0..1 of one heartbeat (run it evenly from 0 to 1), grey 0..1
// The picture depends only on (look, time, size of the target).
const ORB = {
  make(THREE, renderer) {

    // ---------------------------------------------------------------- looks
    // base = edge colour, a = body colour, b = light colour, c = accent rim
    const REST = { base: '#02131F', a: '#00609A', b: '#5AA4E0', c: '#1F9BD0',
                   x: 0, y: 0, r: 0.8, glow: 1, light: 0, beat: 0, grey: 0, pan: 0, wide: 112 };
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

    // The picture itself in small pixels: sky, stars, northern light, orb, mountains, snow.
    const PAINT = `
      precision highp float; precision highp int;
      uniform sampler2D flow, ridge0, ridge1, ridge2, ridge3;
      uniform vec2 aspect, small; uniform vec3 orb, base, colA, colB, colC;
      uniform vec4 summits, slide, lift;                    // the four layers in whole small pixels, far to near
      uniform float time, glow, light, beat, grey, starSlide, glowSlide;

      const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

      float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); }
      float bayer(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }                     // 0 .. 15/16
      float steps(float v, float n, float b) { return floor(v * n + b + 0.03125) / n; }      // ordered dither between two steps
      vec3 chance(vec2 at) {
        uvec2 q = uvec2(ivec2(at) + 40000) * uvec2(1597334673u, 3812015801u);
        uint n = (q.x ^ q.y) * 1597334673u;
        n = (n ^ (n >> 15u)) * 2246822519u; n ^= n >> 13u;
        return vec3(n & 1023u, (n >> 10u) & 1023u, (n >> 20u) & 1023u) / 1023.0;
      }
      float soft(float x, float seed) {
        float i = floor(x), f = x - i;
        return mix(chance(vec2(i, seed)).x, chance(vec2(i + 1.0, seed)).x, f * f * (3.0 - 2.0 * f));
      }
      float bell(float x) { return exp(-x * x); }
      vec3 brighter(vec3 a, vec3 b) { return 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.006)); }
      vec3 run(float e) { return max((1.0 - e) * (1.0 - e) * base + 2.0 * e * (1.0 - e) * (2.0 * colA - 0.5 * (base + colB)) + e * e * colB, 0.0); }

      // one ribbon of northern light: a wandering lower edge, rays going up from it
      float ribbon(float x, float y, float seed, float foot, float tall) {
        float edge = foot + 15.0 * sin(x * 0.011 + time * 0.10 + seed) + 7.0 * sin(x * 0.027 - time * 0.13 + seed * 2.3);
        float up = (y - edge) / (tall * (0.6 + 0.7 * soft(x * 0.045 + time * 0.12, seed)));
        float rays = 0.45 + 0.55 * soft(x * 0.16 - time * 0.22, seed + 9.0);
        float along = smoothstep(0.25, 0.75, soft(x * 0.008 + time * 0.03, seed + 5.0));
        return 1.25 * smoothstep(-0.60, 0.42, up) * exp(-2.4 * max(up, 0.0)) * rays * along * smoothstep(96.0, 150.0, y);
      }

      void layer(inout vec3 night, inout vec3 day, sampler2D map, vec2 px, float move, float down, float near, float shine, float b) {
        vec2 at = vec2(px.x + move, px.y + down);
        if (at.y >= 96.0) return;
        vec4 m = texture2D(map, (at + 0.5) / vec2(1024.0, 96.0));
        if (m.a < 0.1) return;
        float y = at.y;
        vec2 here = ((px + 0.5) / small * 2.0 - 1.0) * aspect, to = orb.xy - here;
        float far = length(to) / orb.z;
        float close = exp(-1.1 * max(far - 0.9, 0.0)) * min(glow, 1.2);                       // light of the orb that gets here
        float face = mix(0.5 - 0.5 * clamp(to.x * 5.0, -1.0, 1.0), 0.5 + 0.5 * clamp(to.x * 5.0, -1.0, 1.0), m.r);
        float lit = steps(clamp(face * close * (0.55 + 0.45 * m.b), 0.0, 1.0), 5.0, b);
        float haze = steps(clamp(1.0 - y / mix(46.0, 12.0, near), 0.0, 1.0), 6.0, b);
        vec3 rock = run(mix(0.17, 0.015, near)) * mix(1.0, 0.62, near);
        rock *= 0.82 + 0.18 * m.b;
        vec3 n = rock + colA * lit * mix(0.16, 0.06, near);
        vec3 ice = mix(rock, colB, 0.15 + 0.10 * m.b) ;
        ice = mix(ice, colB * 0.78 + 0.14, lit * 0.95);
        n = mix(n, ice, m.g * mix(1.0, 0.75, near));
        n = mix(n, run(0.20) , haze * mix(0.60, 0.12, near));
        if (m.a > 0.9) n = mix(n, colB * 0.95 + 0.05, steps(close * mix(0.62, 0.30, near) * (0.35 + 0.65 * face), 6.0, b));
        float sun = 0.35 + 0.65 * mix(face, 0.5, 0.3);
        vec3 stone = mix(vec3(0.735, 0.840, 0.930), vec3(0.610, 0.750, 0.870), near);
        vec3 d = stone * (0.975 + 0.025 * m.b) + 0.035 * steps(sun, 3.0, b);
        d = mix(d, vec3(0.990, 0.997, 1.0) - vec3(0.130, 0.080, 0.035) * (1.0 - step(0.5, face)), m.g);
        d = mix(d, vec3(0.918, 0.957, 0.992), haze * mix(0.60, 0.25, near));
        float first = 4.0 * light * (1.0 - light);                                            // first light: gold on the sunny side, rose in the shade
        d = mix(d, mix(vec3(0.95, 0.72, 0.76), vec3(1.0, 0.83, 0.60), step(0.5, face)), first * 0.75 * steps(smoothstep(8.0, 50.0, y), 6.0, b));
        if (m.a > 0.9) d = mix(d, stone * 0.94, 0.7);
        if (m.a > 0.6 && m.a < 0.72) {                                                        // a lit window
          vec3 c = chance(floor(at / 3.0) + 71.0);
          n = (c.z < 0.68 ? vec3(1.0, 0.74, 0.36) : vec3(0.43, 0.72, 1.0)) * (0.62 + 0.16 * sin(time * (0.4 + c.x) + c.y * 6.28));
          d = stone * 0.86;
        }
        night = n; day = d;
      }

      // a slow bank of mist lying in front of a range
      void mist(inout vec3 night, inout vec3 day, vec2 px, float move, float foot, float seed, float b) {
        float x = px.x + move + time * 2.2;
        float top = foot + 7.0 * soft(x * 0.021, seed) + 3.0 * soft(x * 0.07 - time * 0.05, seed + 3.0);
        float bank = smoothstep(0.30, 0.75, soft(x * 0.012, seed + 6.0)) * smoothstep(top + 5.0, top - 4.0, px.y) * smoothstep(foot - 20.0, foot - 4.0, px.y);
        bank = steps(clamp(bank, 0.0, 1.0), 7.0, b);
        night = mix(night, run(0.34), bank * 0.42);
        day = mix(day, vec3(0.945, 0.972, 0.996), bank * 0.65);
      }

      void main() {
        vec2 px = floor(gl_FragCoord.xy), uv = (px + 0.5) / small;
        float b = bayer(px);
        vec4 f = texture2D(flow, uv);
        vec2 p = ((uv * 2.0 - 1.0) * aspect - orb.xy) / orb.z;
        float swell = smoothstep(0.0, 0.2, beat) * (1.0 - smoothstep(0.2, 1.0, beat));
        float breath = 1.0 + 0.02 * sin(time * 0.9) + 0.07 * swell;
        float far = length(p);
        float d = far / breath * (1.0 + 0.06 * (f.w - 0.5));

        // the light side is upper left and swings slowly
        float turn = 2.35 + 0.35 * sin(time * 0.31);
        float side = 0.5 + 0.5 * dot(p, vec2(cos(turn), sin(turn))) / sqrt(0.25 + dot(p, p));
        float back = 1.0 - side;

        // the orb: a calm dark glass ball, a bright living ring, a wide soft halo
        float ball = 1.0 - smoothstep(0.86, 1.02, d);
        float tone = clamp(0.52 * f.x + 0.16 * f.y + 0.45 * (side - 0.5) + 0.5 * (min(d * d, 1.2) - 0.5) + 0.16, 0.0, 1.0);
        float inner = 0.07 + 0.25 * tone;
        float halo = (0.34 + 0.40 * side) * (0.52 * bell((d - 0.95) / 0.42) + 0.30 / (1.0 + 1.6 * d * d * d));
        float live = 0.55 + 0.45 * f.x;
        float rim = (0.30 + 0.50 * side) * live * bell((d - 0.955) / 0.050) + (0.10 + 0.30 * side) * live * (1.0 - smoothstep(0.010, 0.016, abs(d - 0.962))) + (0.12 + 0.26 * side) * bell((d - 0.94) / 0.15);
        float ring = smoothstep(0.0, 0.30, beat) * pow(1.0 - beat, 1.3)
                   * bell((far - 0.90 - 0.95 * (1.0 - pow(1.0 - beat, 2.0))) / (0.08 + 0.14 * beat));
        float accent = pow(back, 4.0) * bell((d - 0.955) / 0.07) * (0.85 + 0.5 * f.z) * (1.0 - smoothstep(0.08, 0.34, light));
        float power = glow * (1.0 + 0.25 * swell);

        float e = power * (mix(halo, inner, ball) + rim) + 0.55 * glow * ring;
        e += 0.07 * (1.0 - uv.y) * (1.0 - uv.y);                                              // the sky is a little lighter over the mountains
        e /= pow(1.0 + pow(e, 4.0), 0.25);
        float clear = 1.0 - smoothstep(0.10, 0.42, e);                                        // where stars can be seen
        vec3 dark = run(steps(e, 18.0, b));
        dark = mix(dark, colC, 0.80 * steps(clamp(accent * power, 0.0, 1.0), 6.0, b));

        // northern light in the two blues
        float gx = px.x + glowSlide;
        float north = ribbon(gx, px.y, 1.7, 176.0, 62.0) + 0.8 * ribbon(gx * 1.15 + 300.0, px.y, 4.1, 208.0, 54.0);
        north = steps(clamp(north, 0.0, 1.0), 8.0, b) * (0.25 + 0.75 * clear) * (1.0 - 0.6 * ball);
        dark += north * mix(vec3(0.0, 0.43, 0.68), vec3(0.43, 0.63, 0.81), north * 0.8) * 0.62;

        // stars, one at most in a cell of 15 small pixels
        vec2 sky = vec2(px.x + starSlide, px.y), cell = floor(sky / 15.0), in15 = sky - cell * 15.0;
        vec3 c = chance(cell), c2 = chance(cell + 517.0);
        vec2 off = abs(in15 - floor(2.0 + c.xy * 11.0));
        float twinkle = 0.62 + 0.38 * sin(time * (0.7 + 1.5 * c2.x) + c2.y * 6.28);
        float star = off.x + off.y < 0.5 ? (0.22 + 0.60 * c.z * c.z) * twinkle : 0.0;
        if (c2.z > 0.945 && off.x + off.y < 1.5) star = max(star, off.x + off.y < 0.5 ? 0.95 : 0.30 * twinkle);
        if (c2.x > 0.72) star = 0.0;
        dark = mix(dark, vec3(0.80, 0.91, 1.0), star * clear * (1.0 - 0.5 * north));

        // a thin scanning ring turns around the orb: long arcs, fine ticks, one bright sweep
        float unit = orb.z * 135.0, way = atan(p.y, p.x) / 6.28318;
        float arcs = step(abs(far - 1.17) * unit, 0.55) * step(0.22, fract(way * 3.0 - time * 0.012));
        float ticks = step(abs(far - 1.17 - 3.5 / unit) * unit, 1.6) * step(abs(fract(way * 72.0 + time * 0.10) - 0.5) * 6.28318 * 1.17 * unit / 72.0, 0.55);
        float sweep = pow(fract(way - time * 0.045), 6.0);
        dark = mix(dark, colB, (arcs * (0.20 + 0.50 * sweep) + ticks * (0.12 + 0.45 * sweep)) * min(glow, 1.0));

        // a shooting star now and then, high in the sky
        float turnNo = floor(time / 7.0), since = (time - turnNo * 7.0 - 2.0) / 1.1;
        if (since > 0.0 && since < 1.0) {
          vec3 h = chance(vec2(turnNo, 333.0));
          vec2 head = floor(vec2(small.x * (0.12 + 0.70 * h.x) + 95.0 * since, 258.0 - 22.0 * h.y - 38.0 * since));
          float behind = head.x - px.x;
          if (behind >= 0.0 && behind < 30.0 && abs(px.y - floor(head.y + behind * 0.4)) < 0.5)
            dark = mix(dark, vec3(0.85, 0.94, 1.0), (1.0 - behind / 30.0) * sin(since * 3.14159) * clear * 0.9);
        }

        // the morning: pale blue sky, white sun glow, warm breath over the horizon while it rises
        float sunny = exp(-0.75 * far * far) + 0.35 * bell((d - 0.97) / 0.10) * (0.4 + 0.6 * side);
        vec3 paper = mix(mix(vec3(0.918, 0.957, 0.992), vec3(0.800, 0.898, 0.980), steps(smoothstep(0.25, 1.1, uv.y), 9.0, b)), vec3(1.0), steps(clamp(sunny, 0.0, 1.0), 10.0, b));
        float dawn = 4.0 * light * (1.0 - light);
        paper = mix(paper, vec3(1.0, 0.87, 0.76), 0.75 * dawn * steps(exp(-3.2 * uv.y), 10.0, b));

        // mountains
        vec3 night = dark, day = paper;
        vec4 last = texture2D(ridge1, (vec2(px.x + slide.x * 0.5 + 377.0, max(px.y + lift.x - 25.0, 0.0)) + 0.5) / vec2(1024.0, 96.0));
        if (last.a > 0.1 && px.y + lift.x < 120.0) {                                          // the farthest range, only a pale shape in the haze
          night = mix(dark, run(0.30), last.g > 0.5 ? 0.58 : last.r > 0.5 ? 0.44 : 0.34);
          day = mix(paper, vec3(0.80, 0.885, 0.955), last.g > 0.5 ? 0.18 : 0.50);
        }
        layer(night, day, ridge0, px, slide.x, lift.x, 0.0, 1.0, b);
        mist(night, day, px, slide.x, 34.0 - lift.x, 21.0, b);
        layer(night, day, ridge1, px, slide.y, lift.y, 0.38, 1.0, b);
        // the cable car: a thin rope from the valley to the ridge, a cabin with a small light
        vec2 rope = vec2(mod(px.x + slide.y, 1024.0), px.y + lift.y);
        vec2 summit = rope.x < 512.0 ? summits.xy : summits.zw; rope.x -= summit.x - 120.0;
        if (rope.x >= 0.0 && rope.x <= 120.0) {
          float sag = rope.x / 120.0, ropeY = floor(16.0 + (summit.y - 14.0) * sag - 10.0 * sag * (1.0 - sag));
          if (abs(rope.y - ropeY) < 0.5) { night = mix(night, colB, 0.30); day = mix(day, vec3(0.43, 0.63, 0.81), 0.45); }
          float ride = 0.5 - 0.5 * cos(time * 0.11 + 0.6), cx = floor(6.0 + 108.0 * ride), cs = cx / 120.0;
          vec2 cabin = vec2(rope.x - cx, rope.y - floor(16.0 + (summit.y - 14.0) * cs - 10.0 * cs * (1.0 - cs)));
          if (abs(cabin.x) < 2.5 && cabin.y < -1.5 && cabin.y > -5.5) {
            bool pane = abs(cabin.x) < 1.5 && cabin.y > -4.5 && cabin.y < -2.5;
            night = pane ? vec3(1.0, 0.86, 0.58) : colB * 0.75; day = pane ? vec3(0.92, 0.97, 1.0) : vec3(0.0, 0.43, 0.68);
          } else if (abs(cabin.x) < 0.5 && cabin.y < 0.5 && cabin.y > -2.5) { night = colB * 0.75; day = vec3(0.0, 0.43, 0.68); }
        }
        mist(night, day, px, slide.y, 25.0 - lift.y, 47.0, b);
        layer(night, day, ridge2, px, slide.z, lift.z, 0.72, 1.0, b);
        layer(night, day, ridge3, px, slide.w, lift.w, 1.0, 1.0, b);

        // the river Inn along the lower edge, with the orb's light on the water
        float shore = 6.0 + floor(2.0 * sin((px.x + slide.w) * 0.0184) + 0.5);
        if (px.y < shore) {
          float at = px.x + slide.w, wave = soft(at * 0.09 + time * 0.5 * (mod(px.y, 2.0) * 2.0 - 1.0), px.y + 60.0);
          float gleam = exp(-abs((uv.x * 2.0 - 1.0) * aspect.x - orb.x) / (orb.z * 0.75));
          float line = steps(smoothstep(0.45, 0.85, wave), 4.0, b);
          night = run(0.10) + (colB * 0.62) * line * (0.12 + 0.88 * gleam) * min(glow, 1.1);
          day = mix(vec3(0.74, 0.87, 0.96), vec3(1.0), line * (0.35 + 0.5 * gleam));
          if (px.y > shore - 1.5) { night = mix(night, colB, 0.22); day = vec3(0.66, 0.81, 0.92); }
        }

        // slow snow: near flakes are bigger steps, all of them single small pixels
        for (int i = 0; i < 3; i++) {
          float n = float(i), w = 46.0 - 8.0 * n, x = px.x + floor(slide[i + 1] * 0.8), col = floor(x / w);
          vec3 h = chance(vec2(col, 901.0 + n));
          float fx = floor(w * 0.5 + (w * 0.5 - 8.0) * (h.x * 2.0 - 1.0) + 5.0 * sin(time * (0.25 + 0.3 * h.y) + h.z * 6.28));
          float fy = mod(h.y * 190.0 - time * (5.0 + 3.0 * n + 3.0 * h.z) - px.y, 190.0);
          if (abs(x - col * w - fx) < 0.5 && fy < 1.0) night = mix(night, vec3(0.72, 0.86, 1.0), 0.30 + 0.14 * n);
        }

        // the light grows out of the orb and runs through clean blues: deep, light, white
        float k = clamp(light * 1.8 - 0.8 * (1.0 - exp(-0.5 * far * far)), 0.0, 1.0);
        k = light >= 1.0 ? 1.0 : clamp(steps(k, 26.0, b), 0.0, 1.0);
        vec3 color = mix(night, brighter(night, colA * (0.75 + 0.25 * dot(day, LUMA))), smoothstep(0.0, 0.30, k));
        color = mix(color, brighter(color, colB * 1.04 * dot(day, LUMA)), smoothstep(0.10, 0.55, k));
        color = mix(color, day, smoothstep(0.34, 1.0, k));

        color = mix(color, dot(color, LUMA) * vec3(0.90, 1.01, 1.18), grey);
        gl_FragColor = vec4(color, 1.0);
      }`;

    const SHOW = `
      precision highp float;
      varying vec2 vUv; uniform sampler2D picture;
      void main() { gl_FragColor = vec4(texture2D(picture, vUv).rgb, 1.0); }`;

    // ------------------------------------------------------------ mountains
    // One layer = a strip of 1024 x 96 small pixels that repeats. red: 0 the face looks left, 255 right; green: snow;
    // blue: shade of the rock; alpha: 0 sky, 128 rock, 168 window, 255 upper edge.
    const WIDE = 1024, TALL = 96;
    const dice = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let v = Math.imul(seed ^ (seed >>> 15), 1 | seed); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
    function strip(paint) {
      const data = new Uint8Array(WIDE * TALL * 4);
      const put = (x, y, r, g, b, a) => { if (y < 0 || y >= TALL) return; data.set([r, g, b, a], ((((x % WIDE) + WIDE) % WIDE) + y * WIDE) * 4); };
      paint(put);
      const map = new THREE.DataTexture(data, WIDE, TALL, THREE.RGBAFormat);
      map.wrapS = THREE.RepeatWrapping; map.minFilter = map.magFilter = THREE.NearestFilter; map.needsUpdate = true;
      return map;
    }
    const range = (seed, count, low, high, steep, snow) => strip((put) => {
      const any = dice(seed), peaks = [];
      for (let i = 0; i < count; i++) {
        const big = i % 3 === 1 ? 1 : i % 3 === 2 ? 0.45 : 0.15;
        peaks.push({ x: Math.round((i + 0.5 + (any() - 0.5) * 0.6) * WIDE / count), h: Math.round(low + (high - low) * Math.min(1, big * (0.75 + 0.25 * any()) + 0.12 * any())) });
      }
      peaks.sort((p, q) => q.h - p.h);
      for (const peak of peaks) {
        const reach = Math.ceil(peak.h / steep * 1.6), skew = [steep * (0.8 + 0.45 * any()), steep * (0.8 + 0.45 * any())], top = {};
        // the outline falls in pieces, steep and flat in turn, like broken rock
        for (const dir of [-1, 1]) {
          let y = peak.h, left = 0, fall = 1;
          for (let x = dir < 0 ? 0 : 1; x <= reach; x++) {
            if (left-- <= 0) { left = 2 + Math.floor(any() * 6); fall = skew[dir < 0 ? 0 : 1] * (any() < 0.3 ? 0.1 : 0.7 + any() * 1.1) * (1 - 0.35 * x / reach); }
            top[x * dir] = Math.round(y); y -= fall;
          }
        }
        // the crest runs down from the top in a zigzag and parts the two faces
        const crest = []; let c = 0, go = any() < 0.5 ? -1 : 1, stay = 0;
        for (let d = 0; d <= peak.h; d++) { if (stay-- <= 0) { stay = 3 + Math.floor(any() * 7); go = -go * (0.4 + any() * 0.7) / Math.max(0.4, Math.abs(go)); } c += go; crest.push(c); }
        const spurs = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ at: (any() - 0.5) * 1.9, from: 4 + i * 4 + any() * 8, wave: any() * 6, fine: i > 3 ? 0.55 : 1 }));
        const cap = peak.h * snow * (0.8 + 0.4 * any()), teeth = any() * 9;
        for (let dx = -reach; dx <= reach; dx++) {
          const h = top[dx]; if (h === undefined || h < 0) continue;
          for (let y = 0; y <= h; y++) {
            const d = peak.h - y, below = h - y;
            let right = dx > crest[d] ? 1 : 0, shade = 0.55;
            for (const s of spurs) {                                       // smaller ribs on both faces
              const rib = dx - s.at * d - 1.6 * Math.sin(d * 0.5 + s.wave);
              if (d > s.from && Math.abs(rib) < (2 + d * 0.07) * s.fine) { right = rib > 0 ? 1 : 0; shade = 0.95; }
            }
            if (((dx * 3 + d * 2 * (right ? 1 : -1)) % 13 + 13) % 13 < 2) shade *= 0.45;
            const tooth = 5 * Math.abs(((dx + teeth) / 5 % 2 + 2) % 2 - 1) + 4 * Math.sin(dx * 0.55 + teeth);
            const white = d < cap + tooth && below < cap * 0.75 + tooth * 0.8 || (below < 2 && d < cap * 1.7);
            put(peak.x + dx, y, right * 255, white ? 255 : 0, shade * 255, below === 0 ? 255 : 128);
          }
        }
      }
    });
    // the valley: low hills with fir trees and a few houses with lit windows
    const valley = strip((put) => {
      const any = dice(77), hill = (x) => Math.round(12 + 4 * Math.sin(x * Math.PI * 2 * 3 / WIDE + 1) + 3 * Math.sin(x * Math.PI * 2 * 8 / WIDE));
      for (let x = 0; x < WIDE; x++) for (let y = 0, h = hill(x); y <= h; y++) put(x, y, 0, y === h ? 90 : 0, 120, 128);
      for (let x = 0; x < WIDE;) {
        const town = ((x + 60) % 256) < 88, h = hill(x);
        if (town && any() < 0.8) {
          const w = 7 + 2 * Math.floor(any() * 3), tall = 4 + Math.floor(any() * 3), church = any() < 0.07, half = (w - 1) / 2;
          for (let i = 0; i < w; i++) {
            const roof = tall + 1 + Math.floor((half - Math.abs(i - half)) * 0.75);
            for (let y = -2; y <= roof; y++) put(x + i, h + y, i > half ? 255 : 0, y >= roof ? 255 : 0, 160, y === roof ? 255 : 128);
          }
          for (let i = 1; i < w - 1; i += 2) if (any() < 0.5) put(x + i, h + 2, 0, 0, 0, 168);
          if (church) for (let y = 0; y < 19; y++) { const r = y < 11 ? 1 : y < 14 ? 2 - (y === 13 ? 1 : 0) : 0; for (let i = -r; i <= r; i++) put(x + half + i, h + y, i > 0 ? 255 : 0, 0, 160, i === -r || i === r ? 255 : 128); }
          x += w + 1 + Math.floor(any() * 4);
        } else {
          const tall = 5 + Math.floor(any() * 7);
          for (let y = 0; y <= tall; y++) { const r = Math.floor((tall - y) / 2.6 + ((tall - y) % 3 === 2 ? 0.7 : 0)); for (let i = -r; i <= r; i++) put(x + i, h + y, i > 0 ? 255 : 0, (tall - y) % 3 === 0 && y > 2 ? 110 : 0, 130, y === tall ? 255 : 128); }
          x += 2 + Math.floor(any() * any() * 16);
        }
      }
      for (const at of [232, 744]) {
        // the cathedral: two towers with onion domes, a nave between them
        const g = hill(at);
        for (let x = -3; x <= 3; x++) for (let y = -2; y < 13; y++) put(at + x, g + y, 0, 0, 150, y === 12 ? 255 : 128);
        for (const side of [-6, 6]) ['1','1','3','5','5','3','3','5','5','5','5','5','5','5','5','5','5','5','5','5','5','5','5','5','5'].forEach((w, i) => {
          const r = (w - 1) / 2; for (let x = -r; x <= r; x++) put(at + side + x, g + 23 - i, x > 0 ? 255 : 0, 0, 170, x === r || x === -r || i < 2 ? 255 : 128);
        });
        for (const side of [-6, 6]) put(at + side, g + 8, 0, 0, 0, 168), put(at + side, g + 7, 0, 0, 0, 168);
        put(at, g + 5, 0, 0, 0, 168); put(at, g + 4, 0, 0, 0, 168);
        // the ski jump: slim tower, wide glass head, the track falling to the left
        const j = at + 74, f = hill(j);
        for (let y = -2; y < 27; y++) for (let x = 0; x < 3; x++) put(j + x, f + y, x > 1 ? 255 : 0, 0, 170, x !== 1 ? 255 : 128);
        for (let y = 24; y < 30; y++) for (let x = -3; x < 6; x++) put(j + x, f + y, 0, 0, 170, y === 29 || x === -3 || x === 5 ? 255 : 128);
        for (let x = -2; x < 5; x++) if (x % 2 === 0) put(j + x, f + 27, 0, 0, 0, 168);
        for (let i = 0; i < 34; i++) { const y = Math.round(f + 3 + 21 * Math.pow(1 - i / 34, 1.7)); put(j - 3 - i, y, 0, 0, 170, 255); put(j - 3 - i, y - 1, 0, 0, 170, 128); if (i % 9 === 8) for (let k = f - 2; k < y - 1; k++) put(j - 3 - i, k, 0, 0, 170, 128); }
      }
    });
    const ridges = [range(11, 24, 42, 77, 1.15, 0.50), range(29, 21, 26, 54, 0.95, 0.36), range(53, 17, 14, 32, 0.62, 0.22), valley];

    // the highest summit in each half of the second range, for the cable car
    const summits = [[130, 505], [645, 1015]].flatMap(([from, to]) => {
      const data = ridges[1].image.data; let best = [from, 0];
      for (let x = from; x < to; x++) for (let y = TALL - 1; y > best[1]; y--) if (data[(x + y * WIDE) * 4 + 3] > 100) { best = [x, y]; break; }
      return best;
    });

    // --------------------------------------------------------------- setup
    const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const flow = new THREE.WebGLRenderTarget(320, 180, {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
    });
    const small = new THREE.WebGLRenderTarget(480, 270, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const uniforms = {
      picture: { value: small.texture }, small: { value: new THREE.Vector2() }, slide: { value: new THREE.Vector4() }, lift: { value: new THREE.Vector4() },
      ridge0: { value: ridges[0] }, ridge1: { value: ridges[1] }, ridge2: { value: ridges[2] }, ridge3: { value: ridges[3] },
      summits: { value: new THREE.Vector4(...summits) }, starSlide: { value: 0 }, glowSlide: { value: 0 },
      flow: { value: flow.texture }, aspect: { value: new THREE.Vector2() }, orb: { value: new THREE.Vector3() },
      base: { value: new THREE.Vector3() }, colA: { value: new THREE.Vector3() },
      colB: { value: new THREE.Vector3() }, colC: { value: new THREE.Vector3() },
      time: { value: 0 }, glow: { value: 1 }, light: { value: 0 }, beat: { value: 0 }, grey: { value: 0 }
    };
    const material = (fragmentShader) => new THREE.ShaderMaterial({
      uniforms, vertexShader: VERTEX, fragmentShader,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false
    });
    const flowMaterial = material(FLOW), paintMaterial = material(PAINT), showMaterial = material(SHOW);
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

      const across = Math.max(16, Math.round(270 * size.x / size.y));
      if (small.width !== across) small.setSize(across, 270);
      uniforms.small.value.set(across, 270);
      // every layer moves in whole small pixels, near ones faster; they sink when the camera comes close and in the morning
      const near = Math.max(-0.6, Math.min(1, (112 - l.wide) / 60)), rise = uniforms.light.value, sun = rise * rise * (3 - 2 * rise), R = Math.round;
      uniforms.slide.value.set(R(l.pan * 0.30), R(l.pan * 0.62), R(l.pan * 1.10), R(l.pan * 1.80));
      uniforms.lift.value.set(R(2 + (near * 2) * (1 - sun) + sun * 27), R(2 + near * 3 * (1 - sun) + sun * 18), R(2 + near * 4 * (1 - sun) + sun * 11), R(2 + near * 5 * (1 - sun) + sun * 8));
      uniforms.starSlide.value = R(l.pan * 0.08); uniforms.glowSlide.value = R(l.pan * 0.16);

      const oldTarget = renderer.getRenderTarget(), oldClear = renderer.autoClear;
      renderer.autoClear = false;
      quad.material = flowMaterial;
      renderer.setRenderTarget(flow);
      renderer.render(scene, camera);
      quad.material = paintMaterial;
      renderer.setRenderTarget(small);
      renderer.render(scene, camera);
      quad.material = showMaterial;
      renderer.setRenderTarget(target || null);
      renderer.render(scene, camera);
      renderer.clearDepth();
      renderer.setRenderTarget(oldTarget);
      renderer.autoClear = oldClear;
    }

    return { draw, mix, LOOKS };
  }
};
