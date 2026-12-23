// The landscape, written once for the GPU and once for the CPU. The two versions of
// each function must stay in step: the CPU copy decides which text colour is readable.
export const WORLD = { slope: 0.11, bowl: -58, low: -7.6, range: 12 };

export const TERRAIN_GLSL = `
uniform float uT;
float cx(float z){return 1.7*sin(.27*z+.6)+.7*sin(.61*z);}
float trackX(float z){return cx(z)+.42*sin(.95*z+.5);}
float h(vec2 p){float z=p.y,d=p.x-cx(z),w=1.-exp(-d*d/7.5);
 float n=.9*sin(.62*p.x+.5*z+.25*sin(uT*.12))+.7*sin(.48*p.x-.72*z+1.7+.2*sin(uT*.1))+.35*sin(1.35*p.x+.9*z+.4);
 vec2 b=vec2(d*1.1,z+58.);
 return .11*z+w*(1.75+n*1.05)+.12*n+.012*d*d-1.5*exp(-dot(b,b)/14.);}
vec3 ramp(float y){vec3 a=vec3(.12,.06,.42),b=vec3(.47,.09,.62),c=vec3(.89,.23,.43),d=vec3(1.,.53,.25),e=vec3(1.,.86,.42);
 float t=clamp((y+7.6)/12.,0.,1.)*4.;return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,e,t-3.);}
`;
// A dusk shadow behind the copy column. x: strength, y: covers the full width, z: portrait layout.
export const SHADE_GLSL = `
uniform vec3 shade;uniform float night;
float veil(vec2 uv){float s=shade.z>.5?1.-smoothstep(.38,.66,uv.y):1.-smoothstep(.28,.66,uv.x);return shade.x*max(s,shade.y);}
vec3 dusk(vec3 c,vec2 uv){return mix(c,mix(vec3(.10,.04,.29),vec3(.045,.025,.12),night),.62*veil(uv));}
`;

const { sin, exp, hypot, max, min } = Math;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const cx = z => 1.7 * sin(.27 * z + .6) + .7 * sin(.61 * z);
export const trackX = z => cx(z) + .42 * sin(.95 * z + .5);
export const floorY = z => WORLD.slope * z;
export const height = (x, z, T) => {
  const d = x - cx(z), w = 1 - exp(-d * d / 7.5);
  const n = .9 * sin(.62 * x + .5 * z + .25 * sin(T * .12)) + .7 * sin(.48 * x - .72 * z + 1.7 + .2 * sin(T * .1)) + .35 * sin(1.35 * x + .9 * z + .4);
  return .11 * z + w * (1.75 + n * 1.05) + .12 * n + .012 * d * d - 1.5 * exp(-(1.21 * d * d + (z + 58) ** 2) / 14);
};

export const norm = a => { const l = hypot(...a); return a.map(x => x / l); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function camera(eye, target, fov, aspect) {
  const z = norm(eye.map((v, i) => v - target[i])), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  const f = 1 / Math.tan(fov / 2), n = .1, F = 80;
  const p = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0];
  const v = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  const matrix = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) matrix[j * 4 + i] += p[k * 4 + i] * v[j * 4 + k];
  return { matrix, x, y, z, f, aspect, eye };
}

const RAMP = [[.12, .06, .42], [.47, .09, .62], [.89, .23, .43], [1, .53, .25], [1, .86, .42]];
const linear = c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const luminance = c => .2126 * linear(c[0]) + .7152 * linear(c[1]) + .0722 * linear(c[2]);

/** Relative luminance of the scene behind a point on screen (u, v in 0..1 from the top left). */
export function luminanceBehind(cam, u, v, sky, shade, T, night) {
  const X = (u * 2 - 1) * cam.aspect / cam.f, Y = (1 - v * 2) / cam.f;
  const d = norm([0, 1, 2].map(i => cam.x[i] * X + cam.y[i] * Y - cam.z[i]));
  let colour = sky, t = .4;
  for (let i = 0; i < 46 && t < 26; i++) {
    const x = cam.eye[0] + d[0] * t, y = cam.eye[1] + d[1] * t, z = cam.eye[2] + d[2] * t, gap = y - height(x, z, T);
    if (gap < .03) {
      const e = .05, nx = height(x - e, z, T) - height(x + e, z, T), nz = height(x, z - e, T) - height(x, z + e, T), q = hypot(nx, 2 * e, nz);
      const L = norm([-.55 + .15 * sin(T * .15), .62, -.3]), lit = smooth(-.25, .85, (nx * L[0] + 2 * e * L[1] + nz * L[2]) / q);
      const k = clamp((y - WORLD.low) / WORLD.range * 4, 0, 3.999), a = RAMP[k | 0], b = RAMP[(k | 0) + 1], fog = smooth(9, 25, t);
      colour = a.map((c, j) => min(1, mix(mix(c, b[j], k % 1) * mix([.52, .44, .82][j], [1.12, 1.06, 1][j], lit) * (1 - .84 * night), sky[j], fog)));
      break;
    }
    t += max(.06, gap * .5);
  }
  const side = shade[2] ? 1 - smooth(.38, .66, 1 - v) : 1 - smooth(.28, .66, u), s = shade[0] * .62 * max(side, shade[1]);
  return luminance(colour.map((c, i) => mix(c, mix([.10, .04, .29][i], [.045, .025, .12][i], night), s)));
}
