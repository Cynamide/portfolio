import { TERRAIN_GLSL, SHADE_GLSL, WORLD, mix, clamp, smooth, cx, trackX, floorY, height, camera, luminanceBehind } from './terrain';
import { samplePicture, pause } from './pictures';

const SKY = [[0, [.87, .91, 1]], [.045, [.93, .72, .84]], [.12, [.66, .34, .68]], [.34, [.40, .19, .60]], [.7, [.24, .13, .50]], [1, [.15, .09, .38]]];
const NIGHT = [[0, [.085, .06, .20]], [.12, [.075, .045, .175]], [.34, [.06, .036, .15]], [1, [.04, .025, .11]]];
const skyAt = (SKY, p) => { let i = 0; while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++; const [a, A] = SKY[i], [b, B] = SKY[i + 1], t = clamp((p - a) / (b - a)); return A.map((v, k) => mix(v, B[k], t)); };

const LIT = `vec3 lit(vec3 n){float l=max(dot(n,normalize(vec3(-.5,.75,.55))),0.);return mix(vec3(.62,.42,.86),vec3(1.,.985,.97),smoothstep(0.,.8,l))+pow(1.-n.z,2.)*.1;}`;
const RADIUS = `float rad(float d){return .16*mix(.10,1.,exp(-d*.62))*(1.-smoothstep(5.,9.,d));}`;

// Light in the air around the sun or moon of the opening.
const HALO = `uniform vec4 halo;vec3 air(vec3 c,vec2 at){float d=length(at-halo.xy)/max(halo.z,1.),g=halo.w*exp(-max(d-.9,0.)*1.7);return mix(c,mix(mix(c,vec3(1.,.80,.66),.62),c+vec3(.17,.12,.30),night),g);}`;

export function createScene(canvas, { chapters, still, night = false, onReady }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compile = (type, source) => {
    const s = gl.createShader(type); gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${source}`); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s;
  };
  const program = (v, f) => {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, v)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };

  // In the shade the ball and trail darken with the land, but always stay solid.
  const SHADED = `vec3 shaded(vec3 c,vec2 at){return c*mix(vec3(1),vec3(.62,.36,.72),smoothstep(.05,.65,veil(at)));}`;
  const skyP = program(`out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,1,1);}`,
    `in vec2 uv;uniform vec3 sky;uniform vec2 res;uniform float uT;out vec4 o;${SHADE_GLSL}${HALO}
     float n2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
     // One star per cell at most, at a random spot, size and rhythm.
     float stars(vec2 p,float cell,float keep){vec2 g=floor(p/cell),f=p/cell-g;float a=n2(g);if(a>keep)return 0.;vec2 c=.2+.6*vec2(n2(g+7.),n2(g+19.));
      float r=(.6+1.1*n2(g+31.))*res.y/900.;return smoothstep(r+.8,r-.6,length((f-c)*cell))*(.35+.65*n2(g+43.))*(.72+.28*sin(uT*(.5+a*6.)+a*90.));}
     void main(){vec3 c=air(sky,gl_FragCoord.xy);if(night>.0){vec2 p=uv*res;float u=res.y/900.;c+=night*(vec3(.80,.82,1.)*stars(p,54.*u,.42)+vec3(1.,.84,.78)*stars(p+300.,120.*u,.35))*(1.-.6*veil(uv));}o=vec4(dusk(c,uv),1);}`);
  const landP = program(`layout(location=0)in vec2 a;uniform mat4 m;uniform vec2 off;out vec3 w;out vec3 n;${TERRAIN_GLSL}
    void main(){vec2 q=a+off;float y=h(q),e=.04;n=vec3(h(q-vec2(e,0))-h(q+vec2(e,0)),2.*e,h(q-vec2(0,e))-h(q+vec2(0,e)));w=vec3(q.x,y,q.y);gl_Position=m*vec4(w,1);}`,
  `in vec3 w;in vec3 n;uniform vec3 eye,sky;uniform float head;uniform vec2 res;out vec4 o;${TERRAIN_GLSL}${SHADE_GLSL}${HALO}${RADIUS}
    void main(){vec3 c=ramp(w.y);float l=dot(normalize(n),normalize(vec3(-.55+.15*sin(uT*.15),.62,-.3)));
     c*=mix(vec3(.52,.44,.82),vec3(1.12,1.06,1.),smoothstep(-.25,.85,l));
     float v=w.y*4.,f=abs(fract(v-.5)-.5)/fwidth(v),ln=1.-smoothstep(.4,1.5,f);vec3 hue=ramp(w.y),day=mix(c,vec3(1.,.95,.92),.34*ln);
     // At night the slopes go dark, the contours carry the colour, and the ball lights the ground around it.
     vec2 bd=vec2(w.x-trackX(head),w.z-head);float glow=exp(-dot(bd,bd)*.30)+.35*exp(-dot(bd,bd)*.05);
     vec3 dim=c*vec3(.105,.065,.15)+vec3(.018,.010,.040)+hue*glow*(.35+.65*max(l,0.))*.62;dim=mix(dim,hue*1.12+.05,ln*(.62+.3*min(glow,1.)));c=mix(day,dim,night);
     float z=max(w.z,head),R=rad(z-head),q=length(vec2(w.x-trackX(z)-R*.5,w.z-z));
     c*=1.-.5*(1.-smoothstep(R*.3,R*2.8,q))*(1.-smoothstep(5.,9.,z-head))*(1.-veil(gl_FragCoord.xy/res));
     o=vec4(dusk(mix(c,air(sky,gl_FragCoord.xy),smoothstep(9.,25.,length(eye-w))),gl_FragCoord.xy/res),1);}`);
  // The trail is a tube that starts with the ball's own radius and shading, so ball and trail read as one body.
  const trailP = program(`layout(location=0)in vec2 a;uniform mat4 m;uniform float head,aspect,focal;out float s;out float v;flat out vec2 N;flat out vec3 B;uniform vec2 res;uniform float size;${TERRAIN_GLSL}${RADIUS}
    vec4 P(float z){return m*vec4(trackX(z),h(vec2(trackX(z),z))+rad(max(0.,z-head)),z,1);}
    void main(){float z=head+a.x;vec4 p=P(z),q=P(z+.05);vec2 d=normalize((q.xy/q.w-p.xy/p.w)*vec2(aspect,1.)+1e-6),n=vec2(-d.y,d.x);
     p.xy+=n*a.y*rad(a.x)*focal/vec2(aspect,1.);gl_Position=p;s=a.x;v=a.y;N=n;vec4 c=P(head);B=vec3((c.xy/c.w*.5+.5)*res,size/c.w*.5);}`,
  `in float s;in float v;flat in vec2 N;flat in vec3 B;uniform vec2 res;out vec4 o;${SHADE_GLSL}${LIT}${SHADED}void main(){float inside=length(gl_FragCoord.xy-B.xy)-B.z;if(inside<-2.)discard;float e=1.-smoothstep(1.-fwidth(v)*1.5,1.,abs(v));vec2 at=gl_FragCoord.xy/res;o=vec4(shaded(lit(vec3(N*v,sqrt(max(0.,1.-v*v)))),at),e);}`);
  // On the side facing the trail the ball takes the tube's shading, so the two join without a seam.
  const ballP = program(`uniform mat4 m;uniform float head,size,aspect;flat out vec2 D;${TERRAIN_GLSL}${RADIUS}
    vec4 P(float z){return m*vec4(trackX(z),h(vec2(trackX(z),z))+rad(max(0.,z-head)),z,1);}
    void main(){vec4 p=P(head),q=P(head+.05);D=normalize((q.xy/q.w-p.xy/p.w)*vec2(aspect,1.)+1e-6);gl_Position=p;gl_PointSize=size/p.w;gl_Position.z-=.002*p.w;}`,
  `flat in vec2 D;uniform vec2 res;out vec4 o;${SHADE_GLSL}${LIT}${SHADED}void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p);if(r>1.)discard;
     float k=dot(p,D);vec2 c=p-.5*(k+sqrt(k*k+.07))*D,at=gl_FragCoord.xy/res;o=vec4(shaded(lit(vec3(c,sqrt(max(0.,1.-dot(c,c))))),at),(1.-smoothstep(1.-fwidth(r)*1.5,1.,r)));}`);
  // Grains live on the hills. "lift" raises them into the current picture and lets them fall back.
  const grainP = program(`layout(location=0)in vec2 a;layout(location=1)in vec3 ca;layout(location=2)in vec2 b;layout(location=3)in vec3 cb;layout(location=4)in vec3 r;layout(location=5)in vec3 na;layout(location=6)in vec3 nb;
    uniform mat4 m;uniform vec2 res,mouse,tilt;uniform vec3 box;uniform float lift,morph,camZ,focal,dpr,crisp,deep,T,grain;out vec3 col;${TERRAIN_GLSL}${SHADE_GLSL}
    // The grains stay whole until the sharp drawing fully covers them, and only then shrink away.
    void main(){
     float L=16.,near=camZ-1.4,z=near-mod(near-(r.y*L-T*.22),L),x=trackX(z)+(r.x-.5)*(3.+13.*r.z*r.z);
     float y=h(vec2(x,z))+.02+.05*r.z*(1.+sin(T*.7+r.x*30.));vec4 g=m*vec4(x,y,z,1);vec3 G=g.xyz/g.w;
     float edge=smoothstep(0.,1.2,near-z)*(1.-smoothstep(L-4.,L,near-z));
     float mo=smoothstep(0.,1.,clamp(morph*1.5-r.x*.5,0.,1.));vec2 pic=mix(a,b,mo);vec3 pc=mix(mix(ca,na,night),mix(cb,nb,night),mo);
     float s=smoothstep(0.,1.,clamp(lift*1.55-r.z*.55,0.,1.))*step(r.x,.955),gone=smoothstep(.65,1.,crisp);
     vec2 P=box.xy+pic*box.z+tilt*4.*dpr;P+=vec2(sin(T*.9+r.x*40.),cos(T*.8+r.y*40.))*.4*dpr;
     vec2 d=P-mouse;float l=length(d);P+=normalize(d+.001)*exp(-l*l/(2600.*dpr*dpr))*24.*dpr*s;
     vec2 q=mix(G.xy,vec2(P.x/res.x*2.-1.,1.-P.y/res.y*2.),s);
     float air=sin(3.14159*s)+.6*sin(3.14159*mo)*s,an=6.2831*(r.y+.5*sin(q.y*2.5+T*.2))+q.x*2.;
     q+=vec2(cos(an)*res.y/res.x,sin(an)+.35)*air*(.05+.17*r.z);
     gl_Position=vec4(q,mix(G.z,deep,smoothstep(0.,.2,s)),1);
     gl_PointSize=mix(clamp(.014*focal*res.y*.5/g.w,.7*dpr,1.6*dpr)*edge*(.5+r.x)*step(fract(r.x*7.31),.7),grain*(.82+.36*r.x)*(1.-gone),s)*(1.-(1.-s)*veil(gl_Position.xy*.5+.5));
     if(gone*s>.9)gl_Position=vec4(2.,2.,2.,1.); // points never draw smaller than a pixel, so move them out of view
     vec3 rest=mix(ramp(y),vec3(1.,.95,.86),.62)*mix(1.,.72,night);col=mix(rest,pc,smoothstep(.1,.7,s));}`,
  `in vec3 col;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;if(dot(p,p)>1.)discard;o=vec4(col,1);}`);

  // The drawing itself. The pointer pushes it aside exactly as it pushes the grains.
  const artP = program(`uniform vec2 res,tilt;uniform vec3 box;uniform float dpr,deep;out vec2 at;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);at=box.xy+tilt*4.*dpr+(c*1.16-.08)*box.z;gl_Position=vec4(at.x/res.x*2.-1.,1.-at.y/res.y*2.,deep,1);}`,
  `in vec2 at;uniform vec2 mouse,tilt;uniform vec3 box;uniform float dpr,crisp,night;uniform sampler2D day,dim;out vec4 o;void main(){
     vec2 d=at-mouse;float l=length(d);vec2 u=(at-d/(l+.001)*exp(-l*l/(2600.*dpr*dpr))*24.*dpr*smoothstep(0.,24.*dpr,l)-box.xy-tilt*4.*dpr)/box.z;
     if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)discard;vec4 c=mix(texture(day,u),texture(dim,u),night)*smoothstep(0.,.65,crisp);if(c.a<.004)discard;o=vec4(c.rgb/c.a,c.a);}`);

  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const HALF = 17, DEPTH = 30, NX = small ? 150 : 270, NZ = small ? 210 : 390, dx = 2 * HALF / (NX - 1), dz = DEPTH / (NZ - 1), GRAINS = small ? 50000 : 112000;
  const vertices = new Float32Array(NX * NZ * 2), indices = new Uint32Array((NX - 1) * (NZ - 1) * 6);
  for (let i = 0; i < NX * NZ; i++) { vertices[i * 2] = (i % NX) * dx - HALF; vertices[i * 2 + 1] = -((i / NX) | 0) * dz; }
  for (let y = 0, k = 0; y < NZ - 1; y++) for (let x = 0; x < NX - 1; x++, k += 6) { const i = y * NX + x; indices.set([i, i + NX, i + 1, i + 1, i + NX, i + NX + 1], k); }
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const layout2 = data => { const v = gl.createVertexArray(); gl.bindVertexArray(v); buffer(data); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return v; };
  const landV = layout2(vertices); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const strip = []; for (let i = 0; i <= 260; i++) { const s = 9 * (i / 260) ** 1.4; strip.push(s, -1, s, 1); }
  const trailV = layout2(new Float32Array(strip)), emptyV = gl.createVertexArray(), grainV = gl.createVertexArray();
  gl.bindVertexArray(grainV);
  const seeds = new Float32Array(GRAINS * 3).map(() => Math.random()); buffer(seeds); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0);
  const attach = (b, at) => { gl.bindVertexArray(grainV); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(at + 1); gl.vertexAttribPointer(at + 1, 3, gl.FLOAT, false, 32, 8); gl.enableVertexAttribArray(5 + at / 2); gl.vertexAttribPointer(5 + at / 2, 3, gl.FLOAT, false, 32, 20); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // Pictures: the first is needed at once, the rest are prepared while the page is idle.
  const ready = {}; let dead = false, shown = null, morph = 0, morphing = null;
  const coverage = new Map();
  const texture = image => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
  const art = new Map();
  // One upload per step, so preparing the next picture never holds up a frame.
  const store = async ({ points, filled, art: images }) => { const b = buffer(points), t = []; coverage.set(b, filled); for (const i of images) { await pause(); if (dead) return b; t.push(texture(i)); } art.set(b, t); return b; };
  const release = b => { gl.deleteBuffer(b); art.get(b).forEach(t => gl.deleteTexture(t)); art.delete(b); coverage.delete(b); };
  const prepare = async name => { if (!name || ready[name]) return; const data = await samplePicture(name, GRAINS); if (dead) return; const b = await store(data); if (!dead) ready[name] = b; };
  const idle = window.requestIdleCallback ? f => window.requestIdleCallback(f, { timeout: 500 }) : f => setTimeout(f, 60);
  const names = [...new Set(chapters.map(c => c.dataset.scene).filter(Boolean))];
  prepare(names[0]).then(() => { onReady?.(); let i = 1; const next = () => { if (!dead && i < names.length) prepare(names[i++]).catch(() => {}).then(() => idle(next)); }; idle(next); }).catch(() => onReady?.());

  let W = 0, H = 0, D = 1, quality = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75), slow = 0;
  let anchors = [], inks = [], intro = 0;
  const measure = () => {
    W = window.innerWidth; H = window.innerHeight; D = quality; canvas.width = (W * D) | 0; canvas.height = (H * D) | 0;
    anchors = chapters.map(c => { const r = (c.querySelector('[data-copy]') || c).getBoundingClientRect(); return r.top + window.scrollY + (W < H * .85 ? 0 : r.height / 2); });
    intro = anchors[0] + (chapters[0].querySelector('[data-copy]') || chapters[0]).offsetHeight; // where the opening text ends on narrow screens
    inks = [...document.querySelectorAll('[data-ink]')];
  };
  const position = () => {
    const at = window.scrollY + H * (W < H * .85 ? .56 : .5), n = anchors.length - 1;
    if (window.scrollY <= 2 || at <= anchors[0]) return 0;
    if (window.scrollY + H >= document.documentElement.scrollHeight - 2) return n;
    let i = 0; while (i < n && anchors[i + 1] <= at) i++;
    return i >= n ? n : i + (at - anchors[i]) / (anchors[i + 1] - anchors[i]);
  };

  // Which section's text is nearest its resting place, and how far past it (in screen heights) it has scrolled.
  const nearest = () => {
    const tall = W < H * .85, at = window.scrollY + H * (tall ? .56 : .5), n = anchors.length - 1;
    if (window.scrollY + H >= document.documentElement.scrollHeight - 2) return [n, 0];
    let k = 0, d = window.scrollY / H;
    for (let j = 1; j <= n; j++) { const e = (at - anchors[j]) / H - (tall ? .14 : 0); if (Math.abs(e) < Math.abs(d)) { k = j; d = e; } }
    return [k, d];
  };

  let evening = night ? 1 : 0, nightfall = evening, slot = 0, lookout = 0, raf = 0, last = 0, start = 0, q = null, lift = still ? 1 : 0, frame = 0, mx = -9999, my = -9999, tx = 0, ty = 0, wide = 0, dusk = 0, jump = 0, crisp = 0, halo = [0, 0, 1, 0], clock = 0, paused = false;
  const pointer = e => { if (e.pointerType !== 'touch') { mx = e.clientX; my = e.clientY; } };
  const uniforms = (P, cam, T, head, sky, shade) => {
    gl.useProgram(P.p); const { u } = P;
    if (u.m) gl.uniformMatrix4fv(u.m, false, cam.matrix); if (u.uT) gl.uniform1f(u.uT, T); if (u.halo) gl.uniform4fv(u.halo, halo); if (u.night) gl.uniform1f(u.night, dark); if (u.head) gl.uniform1f(u.head, head);
    if (u.sky) gl.uniform3fv(u.sky, sky); if (u.shade) gl.uniform3fv(u.shade, shade); if (u.res) gl.uniform2f(u.res, canvas.width, canvas.height);
    if (u.focal) gl.uniform1f(u.focal, cam.f); if (u.aspect) gl.uniform1f(u.aspect, cam.aspect); return u;
  };

  let dark = evening;
  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!start) { start = now; last = now; }
    const gap = now - last, dt = Math.min(.05, gap / 1000), T = clock; last = now; if (!still && !paused) clock += dt;
    // Drop resolution, never smoothness, on slower machines.
    if (gap > 24 && gap < 200) { if (++slow > 50 && quality > .9) { quality = Math.max(.9, quality * .82); slow = 0; measure(); } } else slow = Math.max(0, slow - .5);
    evening = still ? nightfall : evening + clamp(nightfall - evening, -dt * 1.1, dt * 1.1); dark = smooth(0, 1, evening);
    const target = position(), n = chapters.length - 1;
    if (still) {
      const chapter = Math.round(target); if (q === null) q = chapter;
      if (chapter !== q && !jump) { canvas.style.opacity = 0; jump = setTimeout(() => { q = Math.round(position()); canvas.style.opacity = 1; jump = 0; }, 180); }
    } else q = q === null ? target : q + (target - q) * (1 - Math.exp(-dt * 3.6));
    const p = q / n, i = Math.round(q), tall = W < H * .85;

    const [k, off] = still ? [i, 0] : nearest(), name = chapters[k].dataset.scene;
    // Swap pictures only once the last one has fully settled on the hills.
    if (ready[name] && (slot !== k || shown !== name) && (still || lift < .01)) { slot = k; if (shown !== name) { shown = name; morph = 0; morphing = null; attach(ready[name], 0); attach(ready[name], 2); } }
    if (morphing) { morph = still ? 1 : Math.min(1, morph + dt / 1.5); if (morph >= 1) { attach(morphing, 0); release(ready.prints); ready.prints = morphing; morph = 0; morphing = null; } }
    // The picture gathers just before its text reaches the centre and scatters once the text has moved a little above it.
    const here = shown && shown === name && slot === k, goal = !here ? 0 : off < 0 ? smooth(-.24, -.07, off) : 1 - smooth(.08, .24, off);
    lift = still ? (here ? 1 : 0) : lift + clamp(goal - lift, -dt * 2.8, dt * 2.8);
    wide += ((chapters[i].hasAttribute('data-wide') ? 1 : 0) - wide) * (still ? 1 : 1 - Math.exp(-dt * 5));
    dusk = Math.max(smooth(.35, 1, q), tall ? 0 : .8 * dark); // glowing contours need shade behind the intro too
    crisp = still ? lift : clamp(crisp + (lift >= .995 && !morphing ? dt * 4.5 : -dt * 9));
    const w = canvas.width, h = canvas.height, hero = shown === 'orb';
    const size = tall ? hero ? Math.min(w * .62, (h - intro * D) * .62) : Math.min(w * .54, h * .27) : hero ? Math.min(h * .56, w * .34) : Math.min(h * .37, w * .23);
    const x = hero && tall ? w * .66 - size * .5 : tall ? (w - size) / 2 : w - size - w * (hero ? .05 : .13), y = tall ? (hero ? intro * D + h * .035 : (anchors[slot] - window.scrollY - 22) * D - size) : hero ? h * .405 - size * .5 : h * .43 - size * .5;
    halo = [x + size / 2, h - y - size / 2, size / 2, hero ? lift : 0];
    if (mx > -9000) { tx += ((mx / W - .5) * 2 - tx) * (1 - Math.exp(-dt * 3)); ty += ((my / H - .5) * 2 - ty) * (1 - Math.exp(-dt * 3)); }
    const sway = still ? 0 : 1;
    // On narrow screens the view tilts up until the hills meet the lower part of the sun, below the text.
    const tilt = 3.1 + ((intro * D + h * .035 + Math.min(w * .62, (h - intro * D) * .62) * .62) / h - .42) * 12.7;

    const a = smooth(0, .09, p), b = smooth(.9, 1, p), z = mix(9, -50, p), head = mix(3.4, -57.6, p);
    const eye = [cx(z) * .8 * a + tx * .7 * sway - 2.2 * (1 - a) + 3.5 * b, floorY(z) + mix(5.2, 2.6, a) + 3.2 * b - ty * .35 * sway + .06 * Math.sin(T * .5), z];
    // Rise just enough to keep the ball in sight when a hill stands in the way.
    const bx = trackX(head), by = height(bx, head, T) + .12; let rise = 0;
    for (let s = .12; s < .94; s += .055) rise = Math.max(rise, (height(mix(eye[0], bx, s), mix(z, head, s), T) + .16 - mix(eye[1], by, s)) / (1 - s));
    lookout = still || frame < 2 ? Math.min(rise, 3) : lookout + (Math.min(rise, 3) - lookout) * (1 - Math.exp(-dt * 4)); eye[1] += lookout;
    const far = z - mix(11, 7.5, a), aim = [mix(1.2, cx(far), a) + tx * .3 * sway, floorY(far) + mix(tall ? tilt : 4.3, 1.1, a) - 1.4 * b, far];
    const cam = camera(eye, aim, tall ? 1.05 : .82, canvas.width / canvas.height), sky = skyAt(SKY, p).map((c, j) => mix(c, skyAt(NIGHT, p)[j], dark)), shade = [dusk, tall ? Math.max(wide, .4) : wide, tall ? 1 : 0];

    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); uniforms(skyP, cam, T, head, sky, shade); gl.bindVertexArray(emptyV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    let u = uniforms(landP, cam, T, head, sky, shade); gl.uniform3fv(u.eye, eye); gl.uniform2f(u.off, Math.round(eye[0] / dx) * dx, Math.round((z + 3) / dz) * dz);
    gl.bindVertexArray(landV); gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0);
    u = uniforms(trailP, cam, T, head, sky, shade); gl.uniform1f(u.size, .16 * cam.f * canvas.height); gl.bindVertexArray(trailV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 2);
    u = uniforms(ballP, cam, T, head, sky, shade); gl.uniform1f(u.size, .16 * cam.f * canvas.height); gl.bindVertexArray(emptyV); gl.drawArrays(gl.POINTS, 0, 1);
    if (shown) {
      // The sun hangs between the hazy hills and the near ones, which hide its lower edge.
      const reach = 14, at = eye.map((v, j) => v - cam.z[j] * reach), M = cam.matrix;
      const deep = hero ? (M[2] * at[0] + M[6] * at[1] + M[10] * at[2] + M[14]) / (M[3] * at[0] + M[7] * at[1] + M[11] * at[2] + M[15]) : -.6;
      u = uniforms(grainP, cam, T, head, sky, shade);
      gl.uniform3f(u.box, x, y, size); gl.uniform2f(u.mouse, mx * D, my * D); gl.uniform2f(u.tilt, tx, ty); gl.uniform1f(u.lift, lift); gl.uniform1f(u.morph, morph);
      gl.uniform1f(u.camZ, z); gl.uniform1f(u.dpr, D); gl.uniform1f(u.crisp, crisp); gl.uniform1f(u.deep, deep); gl.uniform1f(u.T, T);
      // Grain size follows the picture's area, so a dense face and a thin line drawing both read as solid.
      gl.uniform1f(u.grain, Math.max(1.05 * D, Math.sqrt(4.6 * coverage.get(ready[shown]) * size * size / GRAINS)));
      gl.bindVertexArray(grainV); gl.drawArrays(gl.POINTS, 0, GRAINS);
      if (crisp > 0) {
        u = uniforms(artP, cam, T, head, sky, shade); gl.uniform3f(u.box, x, y, size); gl.uniform2f(u.mouse, mx * D, my * D); gl.uniform2f(u.tilt, tx, ty); gl.uniform1f(u.dpr, D); gl.uniform1f(u.crisp, crisp); gl.uniform1f(u.deep, deep);
        art.get(ready[shown]).forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.day, 0); gl.uniform1i(u.dim, 1);
        gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(emptyV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthFunc(gl.LESS); // the drawing lies over grains at its own depth
      }
    }
    // Give every text block the ink that reads best against what is really behind it.
    if (frame++ % 5 === 0) for (const el of inks) {
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue;
      let lo = 9, hi = 0;
      for (const v of [.08, .5, .92]) for (const h of [.04, .4, .8]) { const Y2 = (r.top + r.height * v) / H; if (Y2 < 0 || Y2 > 1) continue; const L = luminanceBehind(cam, (r.left + r.width * h) / W, Y2, sky, shade, T, dark); lo = Math.min(lo, L); hi = Math.max(hi, L); }
      if (lo === 9) continue; // only its edge is on screen, so there is nothing to judge yet
      const white = 1.05 / (hi + .05), deep = (lo + .05) / .058, was = el.dataset.ink === 'light';
      el.dataset.ink = (was ? white * 1.15 > deep : white > deep * 1.15) ? 'light' : 'dark';
    }
  };
  measure();
  const watcher = new ResizeObserver(measure); watcher.observe(document.body);
  window.addEventListener('resize', measure); window.addEventListener('pointermove', pointer, { passive: true });
  raf = requestAnimationFrame(draw);

  return {
    /** Rearranges the grains into a newly generated face. */
    async showFace(image) { const data = await samplePicture('prints', GRAINS, image); if (dead) return; const b = await store(data); if (dead) return; if (shown === 'prints' && !morphing) { attach(b, 2); morph = 0; morphing = b; } else { const old = ready.prints; ready.prints = b; if (shown === 'prints') { attach(b, 0); attach(b, 2); morph = 0; morphing = null; } if (old) release(old); } },
    setNight(value) { nightfall = value ? 1 : 0; },
    setPaused(value) { paused = value; },
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(jump); watcher.disconnect(); window.removeEventListener('resize', measure); window.removeEventListener('pointermove', pointer); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
