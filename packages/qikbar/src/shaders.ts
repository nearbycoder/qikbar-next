/** The built-in shaders. Each defines `vec4 paint(vec2 p)`; `head` in `shader.ts` lists what they can use. */

/** Thick blood: it coats the edge, runs down in drips that let go, and fills the selected row. */
const blood = /* glsl */ `
float drip(vec2 p) {
  float d = 1e3, y = p.y - size.y;
  float c = floor(p.x / 22.);
  for (float i = c - 2.; i <= c + 2.; i++) {
    float a = hash(vec2(i, 3.)), b = hash(vec2(i, 9.));
    float x = (i + .2 + .6 * a) * 22.;
    if (x < 8. || x > size.x - 8.) continue;
    float run = 1. - exp(-since * (.15 + .5 * b));
    float len = (8. + (room - 40.) * .75 * a * a * a) * run + 2. * sin(time * .9 + b * 40.);
    float r = 3. + 4. * b;
    float at = clamp(y / max(len, 1.), 0., 1.);
    float neck = mix(r * 1.7, r * .55, smoothstep(0., .6, at));
    d = melt(d, length(vec2(p.x - x + 1.5 * sin(y * .04 + a * 9.), y - clamp(y, 3., len + 3.))) - neck, 9.);
    d = melt(d, length(vec2(p.x - x, (y - len) * .85)) - r * run, 7.);
    float t = fract(time * (.1 + .1 * a) + b);
    if (a > .45) d = melt(d, length(vec2(p.x - x, (y - len - max(0., t - .6) * max(0., t - .6) * 2600.) * .8)) - r * .75 * smoothstep(0., .5, t), 6.);
  }
  return d;
}
float pool(vec2 p) {
  float wave = 1.6 * sin(p.x * .05 + time) + 2. * noise(p * .06 + time * .25);
  float rim = abs(bar(p)) - 2.2 - wave * .5;
  float d = melt(rim, drip(p), 10.);
  float top = max(bar(p), p.y - 5. - 5. * fbm(vec2(p.x * .035, time * .12)) - 7. * pow(noise(vec2(p.x * .09, 4.)), 3.));
  return melt(d, top, 6.);
}
float slab(vec2 p) {
  if (row.w < 1.) return 1e3;
  float w = 2.4 * (fbm(vec2(p.x * .045, time * .5)) - .5) + .8 * sin(p.x * .03 - time * 1.3);
  return max(abs(p.y - row.y - row.w * .5) - row.w * .5 + 1. - w * .5, bar(p));
}
vec3 gore(vec2 p, float d, vec2 g, float deep) {
  float h = clamp(-d / deep, 0., 1.);
  vec3 n = normalize(vec3(g * (1. - h) * (1. - h) * 1.6 + .35 * vec2(noise(p * .05 + time * .2) - .5, noise(p * .05 + 40. - time * .2) - .5), 1.));
  float up = dot(n, normalize(vec3(-.35, -.75, .55)));
  vec3 c = accent * (.5 + .5 * h) * (.75 + .35 * up);
  c += vec3(1., .85, .85) * pow(max(up, 0.), 26.) * .85 * (1. - h * .8);
  return c;
}
vec4 paint(vec2 p) {
  float in_ = cover(bar(p));
  vec4 c = vec4(bg + accent * .05 * fbm(p * .012 + time * .03), in_);
  float s = slab(p);
  if (s < 1.) {
    vec2 g = vec2(slab(p + vec2(1, 0)) - s, slab(p + vec2(0, 1)) - s);
    vec3 b = gore(p, s, g, 7.);
    c = over(vec4(mix(b, min(b, accent * 1.1), smoothstep(1., 6., -s)), cover(s)), c);
  }
  float d = pool(p);
  if (d < 1.) {
    vec2 g = vec2(pool(p + vec2(1, 0)) - d, pool(p + vec2(0, 1)) - d);
    c = over(vec4(gore(p, d, g, 6.), cover(d)), c);
  }
  return over(c, vec4(0, 0, 0, .28 * smoothstep(9., -2., pool(p - vec2(1, 5)))));
}
`

/** Liquid metal: a round rim and a mirror for the selected row. Its tint is the accent. */
const chrome = /* glsl */ `
/* What a polished surface shows: a bright sky, a hard horizon, dark ground. */
vec3 tint() { return accent / max(max(accent.r, accent.g), max(accent.b, .01)); }
vec3 shine(vec3 n, vec2 p) {
  vec3 r = reflect(vec3(0, 0, -1), n);
  float y = -r.y + .15 * r.x + .3 * (noise(vec2(p.x * .009 + time * .15, p.y * .004)) - .5);
  vec3 land = mix(vec3(.66, .64, .63), vec3(.03, .03, .05), smoothstep(-.95, -.05, y));
  vec3 sky = mix(vec3(.60, .67, .77), vec3(1), smoothstep(.0, .7, y));
  vec3 c = mix(land, sky, smoothstep(-.05, .05, y));
  return (c + .35 * exp(-90. * (y - .06) * (y - .06))) * mix(vec3(1), tint(), .9);
}
vec4 paint(vec2 p) {
  float b = bar(p);
  float brush = noise(vec2(p.x * .012, p.y * 2.2)) * .6 + noise(vec2(p.x * .05, p.y * 4.)) * .4;
  float glow = exp(-pow((p.x - mouse.x) / 200., 2.) - pow((p.y - mouse.y) / 90., 2.));
  float band = .5 + .5 * sin(p.x * .006 + p.y * .003 + time * .15);
  vec4 c = vec4(bg + (brush - .5) * .03 + (band * .045 + glow * .06) * mix(1., .6, dark), cover(b));
  if (row.w > 0.) {
    float y = (p.y - row.y) / row.w * 2. - 1.;
    float w = noise(vec2(p.x * .008 - time * .3, time * .2)) - .5, v = noise(vec2(p.x * .014 + time * .22, 8.)) - .5;
    vec3 m = shine(normalize(vec3(v * .9, y * .55 + w * .9 + .25 * v, .8)), p);
    // Text sits on it, so it never gets darker than this.
    m = max(mix(tint() * .8, m, .8), tint() * .66);
    m *= 1. - .35 * smoothstep(.8, 1., abs(y));
    c = over(vec4(m, cover(max((abs(y) - 1.) * row.w * .5, b))), c);
  }
  vec2 g = vec2(bar(p + vec2(1, 0)) - b, bar(p + vec2(0, 1)) - b);
  float t = clamp(b / 4., -1., 1.);
  c = over(vec4(shine(normalize(vec3(g * t, sqrt(max(1. - t * t, .02)))), p * 2.), cover(abs(b) - 4.)), c);
  return over(c, vec4(0, 0, 0, .3 * smoothstep(26., -6., bar(p - vec2(0, 10)))));
}
`

/** A thick pane: the page behind it is blurred, light bends at its edge and follows the pointer. */
const glass = /* glsl */ `
vec3 rainbow(float x) { return .5 + .5 * cos(6.283 * (x + vec3(0, .33, .67))); }
vec4 paint(vec2 p) {
  float b = bar(p);
  vec2 g = vec2(bar(p + vec2(1, 0)) - b, bar(p + vec2(0, 1)) - b);
  vec2 to = normalize(mouse - p + .01);
  if (mouse.x < -900.) to = normalize(vec2(-.6, -.8));
  float sweep = p.x * .7 + p.y + 60. * fbm(p * .006 + time * .05);
  float sheen = smoothstep(.75, 1., sin(sweep * .008 - time * .25)) * .06;
  vec4 c = vec4(bg + sheen + .05 * (1. - p.y / size.y), mix(.74, .8, dark));
  float lens = smoothstep(-14., 0., b);
  c.rgb += lens * lens * (.10 + .16 * max(dot(g, -to), 0.)) * mix(vec3(1), rainbow(p.x / size.x + p.y / size.y + time * .03), .55);
  if (row.w > 0.) {
    vec4 r = row + vec4(6, 1, -12, -2);
    float d = box(p, r, min(radius * .7, r.w * .5)), y = (p.y - r.y) / r.w;
    vec3 a = accent * (1. + .10 * (1. - y)) + .22 * smoothstep(-5., 0., d) * (1. - y);
    a += .05 * rainbow(p.x / 260. - time * .06) * smoothstep(-10., 0., d);
    c = over(vec4(a, .94 * cover(d)), c);
  }
  float line = 1. - clamp(abs(b + 1.) - .3, 0., 1.);
  float light = .25 + .75 * pow(max(dot(g, to), 0.), 2.);
  c = over(vec4(mix(vec3(1), rainbow(atan(g.y, g.x) * .16 + p.x * .002), .3), line * light * mix(.95, .55, dark)), c);
  c.a *= cover(b);
  return over(c, vec4(0, 0, 0, .22 * smoothstep(34., -10., bar(p - vec2(0, 14))) * (1. - cover(b))));
}
`

export const shaders: Record<'blood' | 'chrome' | 'glass', { code: string; blur?: string }> = {
  blood: { code: blood },
  chrome: { code: chrome },
  glass: { code: glass, blur: '18px' },
}
