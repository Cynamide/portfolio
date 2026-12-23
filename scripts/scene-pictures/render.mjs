// Flat contour-map pictures for the scene, drawn from 2D distance fields. Not part of the site build.
// Needs Google Chrome and `npm i --no-save puppeteer-core`. From this folder: node render.mjs [names] ../../public/scene
// Each picture is written twice from the same shapes: <name>.webp for light mode and <name>-night.webp for dark mode.
// f0.png and f1.png are samples from the WGAN-GP model, shown on the two back prints.
import p from 'puppeteer-core'; import { writeFileSync, readFileSync } from 'fs';

const COMMON = `#version 300 es
precision highp float;out vec4 O;uniform vec2 tile;uniform float N;uniform sampler2D f0,f1;
#define PI 3.14159265
vec3 C=vec3(0);float A=0.,px;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);
 float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bez(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d){float m=1e3;vec2 l=a;for(int i=1;i<=40;i++){float t=float(i)/40.,s=1.-t;vec2 q=s*s*s*a+3.*s*s*t*b+3.*s*t*t*c+t*t*t*d;m=min(m,seg(p,l,q));l=q;}return m;}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
// The landscape's own colours: indigo, violet, crimson, orange, gold, then cream.
vec3 ramp(float t){t=clamp(t,0.,5.);vec3 a=vec3(.16,.08,.46),b=vec3(.49,.12,.66),c=vec3(.91,.24,.44),d=vec3(1.,.54,.27),e=vec3(1.,.85,.43),f=vec3(1.,.965,.92);
 return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):t<4.?mix(d,e,t-3.):mix(e,f,t-4.);}
void put(vec3 c,float m){C=mix(C,c,m);A=mix(A,1.,m);}
float in_(float d){return smoothstep(px,-px,d);}
void cut(float d){A*=1.-in_(d);}               // see-through
#define GAP .022
// A shape as a little hill seen from above: t0 at its edge, climbing to t1 over n steps of width w.
void part(vec2 p,float d,float t0,float t1,float w,float n){
 cut(d-GAP);float bend=(noise(p*2.6+t0*7.)-.5)*w*.95*smoothstep(0.,w*1.6,-d);
 float v=max((-d+bend)/w,0.),k=min(floor(v),n),near=abs(fract(v+.5)-.5)*w,on=step(.5,v)*step(v,n+.5),t=mix(t0,t1,k/max(n,1.));
 float line=smoothstep(.0052+px,.0052-px,near)*on,rim=smoothstep(-.016-px,-.016+px,d);
#ifdef NIGHT
 vec3 c=mix(vec3(.085,.045,.24),ramp(.25+t*.30),.34+.44*k/max(n,1.));c=mix(c,ramp(t)*1.04+.04,line*.95);c=mix(c,mix(ramp(max(t0,.75)),vec3(1),.14),rim);
#else
 vec3 c=ramp(t);c=mix(c,mix(c,vec3(1.,.97,.93),.55),line);
#endif
 put(c,in_(d));}
// Detail drawn on top of a part, in one colour by day and another at night.
void mark(float d,float day,float night){
#ifdef NIGHT
 put(ramp(night),in_(d)*step(.001,A));
#else
 put(ramp(day),in_(d)*step(.001,A));
#endif
}
`;

const SCENES = {
orb: `void art(vec2 p){float r=length(p),d=r-.965;vec2 o=p-vec2(.16,-.12);
 float f=.52*(noise(p*2.1+3.)-.5)+.20*(noise(p*4.7+9.)-.5);float e=length(o*vec2(1.,1.12))+f*smoothstep(1.,.55,r)*.95;e=mix(e,r,smoothstep(.72,.99,r));
 float v=(1.-e)*11.,k=floor(v),t=clamp(k/10.,0.,1.),g=fwidth(v),line=1.-smoothstep(g*.9,g*2.1,abs(fract(v+.5)-.5));
#ifdef NIGHT
 vec3 c=mix(mix(vec3(.50,.36,.86),vec3(.76,.64,.98),smoothstep(0.,.4,t)),vec3(1.,.955,.93),smoothstep(.25,.95,t));c=mix(c,vec3(.30,.17,.62),line*.42);
#else
 vec3 c=ramp(mix(2.25,4.75,pow(t,.8)));c=mix(c,vec3(1.,.99,.96),line*.62);
#endif
 put(c,in_(d));}`,
prints: `void card(vec2 p,vec2 c,float a,float t,int k){vec2 q=rot(-a)*(p-c);float d=box(q,vec2(.47,.565),.045);part(q,d,t,t,.2,0.);
 float s=max(abs(q.x),abs(q.y-.085))-.405;vec2 u=(q-vec2(0,.085))/.405*.5+.5;u.y=1.-u.y;vec3 im=k==0?texture(f0,u).rgb:k==1?texture(f1,u).rgb:vec3(.5);
#ifdef NIGHT
 im*=vec3(.80,.78,.90);
#endif
 put(im,in_(s));if(k==2){float w=box(q-vec2(-.21,-.44),vec2(.19,.017),.017);mark(w,1.,4.);mark(length(q-vec2(.36,-.44))-.03,2.,2.);}}
void art(vec2 p){p*=1.17;card(p,vec2(-.46,.24),.24,4.9,0);card(p,vec2(.47,.27),-.22,4.9,1);card(p,vec2(.0,-.20),-.05,5.,2);}`,
containers: `void crate(vec2 p,vec2 c,vec2 b,float t0,float t1,float ribs){vec2 q=p-c;part(q,box(q,b,.045),t0,t1,.045,1.);if(ribs>0.){float s=.105;float x=q.x-s*clamp(floor(q.x/s+.5),-ribs,ribs);mark(box(vec2(x,q.y),vec2(.014,b.y-.10),.014),t0>3.?2.2:t0,t0);}}
void art(vec2 p){
 crate(p,vec2(-.40,.02),vec2(.53,.255),2.,1.1,3.);crate(p,vec2(.555,.02),vec2(.375,.255),1.,.2,2.);crate(p,vec2(.10,.60),vec2(.56,.255),3.6,4.6,4.);
 vec2 q=p-vec2(0,-.57);part(q,box(q,vec2(.93,.27),.045),3.,2.2,.055,2.);
 float w=box(q,vec2(.80,.155),.03);mark(w,0.,.0);
 for(int i=0;i<3;i++){float y=.085-float(i)*.085;float l=i==0?.30:i==1?.40:.22;mark(box(q-vec2(-.70+l*.5+float(i==1)*.07,y),vec2(l*.5,.019),.019),i==1?4.:5.,i==1?4.:5.);}
 for(int i=0;i<5;i++){float h=.045+.05*float(i==3?4:i==0?1:i==1?2:i==2?1:3)*.5;mark(box(q-vec2(.18+float(i)*.115,-.115+h),vec2(.034,h),.014),i==3?4.:2.,i==3?4.:2.);}}`,
documents: `void page(vec2 p,vec2 c,float a,float t0,float t1){vec2 q=rot(-a)*(p-c);part(q,box(q,vec2(.50,.66),.07),t0,t1,.07,4.);}
void art(vec2 p){page(p,vec2(-.36,.12),.26,1.,.1);page(p,vec2(-.20,.13),.10,2.,1.2);
 vec2 c=vec2(.02,.10),q=rot(.05)*(p-c);part(q,box(q,vec2(.52,.70),.07),5.,4.8,.2,0.);
 mark(box(q-vec2(-.19,.50),vec2(.20,.035),.035),1.,2.);
 for(int i=0;i<7;i++){float y=.32-float(i)*.125,l=i==6?.24:i==3?.36:.39;bool h=i==2||i==3;if(h)mark(box(q-vec2(-.39+l,y),vec2(l+.035,.052),.03),3.8,3.5);mark(box(q-vec2(-.39+l,y),vec2(l,.018),.018),h?0.:.9,h?.0:4.8);}
 vec2 m=vec2(.44,-.34);vec2 dir=normalize(vec2(.62,-.72));vec2 g=p-m;float hd=box(rot(-atan(dir.y,dir.x))*(g)-vec2(.55,0),vec2(.20,.062),.06);part(p,hd,1.6,3.,.03,2.);
 float ring=abs(length(g)-.335)-.045;cut(length(g)-.38-GAP);float lens=length(g)-.30;
#ifdef NIGHT
 put(vec3(.13,.08,.27),in_(lens));
#else
 put(vec3(1.,.93,.80),in_(lens));
#endif
 if(length(g)<.295){for(int i=-1;i<2;i++){float y=float(i)*-.155;mark(max(box(g-vec2(-.02,y),vec2(i==1?.14:.23,.052),.05),lens+.03),i==0?3.:3.8,i==0?3.:4.);}}
 mark(ring,1.,2.);
#ifdef NIGHT
 put(ramp(3.6),in_(abs(length(g)-.335)-.012));
#else
 put(ramp(2.6),in_(abs(length(g)-.335)-.012));
#endif
}`,
phone: `void art(vec2 p){vec2 c=vec2(-.02,.0);
 for(int i=0;i<4;i++){float r=.30+float(i)*.205;vec2 g=p-vec2(-.05,-.02);float an=atan(g.y,g.x)-PI*.25;float hw=.60-.02*float(i);vec2 k=vec2(cos(clamp(an,-hw,hw)+PI*.25),sin(clamp(an,-hw,hw)+PI*.25))*r;float d=length(g-k)-(.062-.004*float(i));part(p,d,1.1+float(i),2.+float(i)*.95,.028,1.);}
 vec2 q=rot(PI*.25)*(p-vec2(-.24,-.24));q.y=-q.y;q.y+=.02;float b=.30*q.x*q.x*1.4;
 float bar=box(vec2(q.x,q.y-.17+b),vec2(.70,.145),.14);float e=1e3;for(int s=-1;s<2;s+=2){vec2 u=q-vec2(float(s)*.60,-.13);u=rot(float(s)*.20)*u;e=min(e,box(u,vec2(.205,.215),.085));}
 part(q,smin(bar,e,.13),4.7,2.4,.052,4.);}`,
vector: `void art(vec2 p){p=p*1.16+vec2(.10,.04);vec2 a=vec2(-.80,-.55),d=vec2(.0,.04),g=vec2(.34,-.52);
 float cv=min(bez(p,a,vec2(-.78,.42),vec2(-.18,.62),d),bez(p,d,vec2(.13,-.42),vec2(.10,-.78),g));
 vec2 h1_=vec2(-.79,.30),h2=vec2(-.17,.56),h3=vec2(.17,-.48);
 part(p,min(seg(p,a,h1_),seg(p,h2,h3))-.013,1.,1.,.1,0.);part(p,cv-.052,3.8,4.6,.026,1.);
 part(p,length(p-h1_)-.075,2.,2.8,.03,1.);part(p,length(p-h2)-.075,2.,2.8,.03,1.);part(p,length(p-h3)-.075,2.,2.8,.03,1.);
 part(p,box(p-a,vec2(.115),.03),1.,2.,.04,2.);part(p,box(p-d,vec2(.115),.03),1.,2.,.04,2.);
 vec2 q=rot(.62)*(p-g);float y=q.y,w=y<.42?.245*pow(clamp(y/.42,0.,1.),.72):mix(.245,.165,smoothstep(.42,.66,y));
 float nib=max((abs(q.x)-w)*.72,max(-y,y-.66));part(q,nib,4.4,2.6,.05,4.);
 float sl=max(abs(q.x)-.011,max(.02-y,y-.36));mark(sl,.2,.0);mark(length(q-vec2(0,.37))-.045,.2,.0);
 part(q,box(q-vec2(0,.745),vec2(.185,.05),.03),2.,3.,.03,1.);
 part(q,box(q-vec2(0,1.09),vec2(.20,.265),.09),1.3,.2,.05,3.);}`,
tree: `vec2 nd(int l,int i){float n=pow(2.,float(l));float s=l==3?.232:l==2?.47:l==1?.90:0.;return vec2(-.80+float(l)*.535,(float(i)-(n-1.)*.5)*-s);}
float edge(vec2 p,vec2 a,vec2 b){float m=(a.x+b.x)*.5;return bez(p,a,vec2(m,a.y),vec2(m,b.y),b);}
void art(vec2 p){float cold=1e3,hot=1e3;for(int l=1;l<4;l++){int n=1<<l;for(int i=0;i<n;i++){float e=edge(p,nd(l-1,i/2),nd(l,i));bool h=(l==1&&i==0)||(l==2&&i==1)||(l==3&&i==2);if(h)hot=min(hot,e);else cold=min(cold,e);}}
 part(p,cold-.026,1.35,1.7,.02,1.);part(p,hot-.045,3.9,4.7,.024,1.);
 for(int l=0;l<4;l++){int n=1<<l;for(int i=0;i<n;i++){bool h=l==0||(l==1&&i==0)||(l==2&&i==1)||(l==3&&i==2);float r=l==0?.165:l==1?.125:l==2?.105:h?.135:.088;vec2 c=nd(l,i);part(p,length(p-c)-r,h?(l==3?2.:3.):1.3,h?(l==3?3.9:4.8):l==3?2.3:.5,.036,h?3.:2.);}}}`,
fibre: `void art(vec2 p){p=p*1.06+vec2(-.02,.0);vec2 q=rot(.62)*(p-vec2(-.62,-.60));
 for(int i=0;i<11;i++){int j=i<6?i*2:(i-6)*2+1;float k=(float(j)-5.)/5.;float T=1.60-.24*k*k-.10*float(j%2);float s=clamp(q.y,.3,T);
  float x=k*(.13+.60*pow(max(s-.42,0.)/1.2,1.65));float sl=k*.60*1.65*pow(max(s-.42,.0)/1.2,.65)/1.2;float d=length(vec2((q.x-x)/sqrt(1.+sl*sl),q.y-s))-.021;
  float t=1.2+3.4*(float(j)/10.);part(p,d,t,t,.1,0.);part(p,length(q-vec2(k*(.13+.60*pow((T-.42)/1.2,1.65)),T))-.066,t,min(t+1.2,5.),.027,2.);}
 part(q,box(q-vec2(0,.40),vec2(.175,.13),.03),4.6,3.6,.04,2.);part(q,box(q-vec2(0,.20),vec2(.235,.10),.03),3.,2.,.035,2.);
 part(q,box(q-vec2(0,-.12),vec2(.30,.26),.07),1.6,.2,.05,4.);mark(box(q-vec2(0,-.13),vec2(.30,.014),.0),4.,4.);mark(box(q-vec2(0,-.19),vec2(.30,.014),.0),4.,4.);}`,
pipeline: `void art(vec2 p){
 part(p,seg(p,vec2(-.80,.0),vec2(.62,.0))-.034,4.,4.,.1,0.);
 part(p,box(rot(.18)*(p-vec2(-.81,.36)),vec2(.140),.03),2.,3.,.036,2.);part(p,box(rot(-.12)*(p-vec2(-.81,.0)),vec2(.150),.03),1.2,2.4,.036,2.);part(p,box(rot(.10)*(p-vec2(-.81,-.37)),vec2(.140),.03),3.,4.,.036,2.);
 vec2 g=p-vec2(-.06,0);float r=length(g),a=atan(g.y,g.x)+.13;float n=12.,s=2.*PI/n;a-=s*floor(a/s+.5);vec2 t=r*vec2(cos(a),sin(a));
 float gear=smin(r-.470,box(t-vec2(.51,0),vec2(.105,.070),.03),.05);gear=max(gear,-(r-.12));part(g,gear,4.4,1.6,.062,5.);
 part(p,length(g)-.078,3.,4.,.03,1.);
 vec2 o=p-vec2(.755,0);part(p,length(o)-.235,2.,4.9,.045,4.);
}`,
chip: `void art(vec2 p){
 for(int s=0;s<2;s++){vec2 q=s==0?p:p.yx;float x=q.x-.158*clamp(floor(q.x/.158+.5),-4.,4.);part(p,box(vec2(x,abs(q.y)-.86),vec2(.040,.105),.03),3.6,4.4,.02,1.);}
 part(p,box(p,vec2(.80),.10),1.05,.0,.045,2.);
 for(int i=0;i<4;i++){vec2 c=vec2(i%2==0?-.555:.555,i<2?.30:-.30);vec2 q=p-c;part(q,box(q,vec2(.125,.235),.03),2.6,1.6,.036,2.);}
 part(p,box(p-vec2(0,.625),vec2(.40,.055),.03),4.,4.,.1,0.);part(p,box(p-vec2(0,-.625),vec2(.40,.055),.03),4.,4.,.1,0.);
 part(p,box(p,vec2(.355,.51),.05),1.8,4.9,.058,6.);}`,
envelope: `void art(vec2 p){
 vec2 l=p-vec2(0,.26);part(l,box(l,vec2(.62,.62),.06),5.,4.8,.2,0.);mark(box(l-vec2(-.20,.42),vec2(.26,.036),.036),2.,2.);mark(box(l-vec2(0,.27),vec2(.46,.020),.02),1.,4.6);mark(box(l-vec2(0,.16),vec2(.46,.020),.02),1.,4.6);mark(box(l-vec2(-.14,.05),vec2(.32,.020),.02),1.,4.6);
 vec2 q=p-vec2(0,-.33);float b=box(q,vec2(.90,.53),.09);
 float v=.53-abs(q.x)*.70;float pocket=max(b,(q.y-(.53-(.90-abs(q.x))*.68))*.827);part(q,pocket,2.2,.9,.06,4.);
 float low=max(b,(q.y-(.10-abs(q.x)*.70))*.82);part(q+vec2(.4),low,3.,4.4,.062,5.);
}`,
};

const only = process.argv[2]?.split(',') || Object.keys(SCENES), out = process.argv[3] || '.';
const b = await p.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const g = await b.newPage(), faces = ['f0.png', 'f1.png'].map(f => 'data:image/png;base64,' + readFileSync(f).toString('base64'));
for (const name of only) for (const night of ['', '-night']) {
  const source = COMMON.replace('precision', (night ? '#define NIGHT\n' : '') + 'precision') + SCENES[name] + '\nvoid main(){px=1.6/N*1.;vec2 p=((gl_FragCoord.xy+tile)/N)*2.-1.;art(p*1.02);O=vec4(clamp(C,0.,1.),A);}';
  const url = await g.evaluate(async (fs, tex, size) => {
    const F = 2048, S = size, T = 512, c = document.createElement('canvas'); c.width = c.height = T; const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false });
    const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    for (let k = 0; k < 2; k++) { const i = new Image(); await new Promise(r => { i.onload = r; i.src = tex[k]; }); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); gl.uniform1i(gl.getUniformLocation(pr, 'f' + k), k); }
    gl.uniform1f(gl.getUniformLocation(pr, 'N'), F); const big = document.createElement('canvas'); big.width = big.height = F; const x = big.getContext('2d');
    for (let j = 0; j < F; j += T) for (let i = 0; i < F; i += T) { gl.uniform2f(gl.getUniformLocation(pr, 'tile'), i, F - T - j); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(c, i, j); }
    const o = document.createElement('canvas'); o.width = o.height = S; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(big, 0, 0, S, S); return o.toDataURL('image/webp', .9);
  }, source, faces, name === 'orb' ? 1024 : 640).catch(e => { console.log(name, e.message.slice(0, 500)); return null; });
  if (url) writeFileSync(`${out}/${name}${night}.webp`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close(); process.exit(0);
