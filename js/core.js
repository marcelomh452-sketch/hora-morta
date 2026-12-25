// Núcleo: renderizador, pós-processamento, carregadores, materiais e controles
import * as THREE from 'three';
import { SIZES } from './pacotes.js';
export { THREE };
export const Q = { tier: 2 };                    // qualidade: 0 baixa, 1 média, 2 alta
// iPhone/iPad: a página morre se passar da memória; lá as texturas entram menores e a cópia em CPU é solta na hora
export const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
Q.mem = iOS ? 1 : 0; Q.leve = iOS ? 1 : 0; // leve: 0 completo, 1 sombreadores baratos, 2 o mínimo
// ajuste ao vivo: o jogo mede os quadros e desliga o que pesa até ficar liso
export const viva = { ao: 1, gente: 1, meia: 0, espelho: 1, mato: 1, facho: 1, n: 0 };

let cv2d; function encolhe(t, im, name) {
  const pr = /^p_/.test(name), aux = /_(n|o)$/.test(name) || /^(gown|skin|cloth).*_n$/.test(name), lm = /^lm/.test(name); let m = lm ? 4096 : pr ? (aux ? 192 : 320) : aux ? (/^r_/.test(name) ? 768 : 512) : /^(r_livia|r_celia|s_(wall|floor$|ext|mud))/.test(name) ? 1024 : /^r_/.test(name) ? 768 : 448; if (Q.mem > 1) m = lm ? 2048 : m >> 1;
  const k = Math.min(1, m / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)); cv2d ||= document.createElement('canvas'); cv2d.width = w; cv2d.height = h; const c = cv2d.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h);
  t.image = cv2d; t.needsUpdate = true; renderer.initTexture(t); t.image = { width: w, height: h }; mem.bytes += w * h * 4 * (t.generateMipmaps ? 1.33 : 1);
}
export const mem = { bytes: 0 };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020304);
export const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 90);
export let renderer, rt, bloomA, bloomB, post, fsq, blurMat, brightMat, airA, airB, airMat, airBlur;
export const air = { on: 0, light: null, smoke: 1, fog: 0, fogC: new THREE.Color(.02, .026, .034), beam: 1 };

// ---------- pós-processamento ----------
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const fx = { exposure: 1.0, fade: 1, grain: .055, vig: 1, ca: .0012, warp: 0, desat: .12, red: 0, blur: 0, flash: 0, pulse: 0 };
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  rt = new THREE.WebGLRenderTarget(8, 8, { ...o, samples: Q.tier > 0 && Q.leve < 2 ? (Q.leve ? 2 : 4) : 0 }); rt.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType); airA = new THREE.WebGLRenderTarget(8, 8, { ...o, depthBuffer: false }); airB = airA.clone();
  bloomA = new THREE.WebGLRenderTarget(8, 8, { ...o, depthBuffer: false }); bloomB = bloomA.clone();
  const S = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  brightMat = S({ t: { value: null } }, 'varying vec2 v;uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.6,l),1.);}');
  blurMat = S({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 s=texture2D(t,v)*.227;
    s+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316;s+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.0703;gl_FragColor=s;}`);
  // ar: sombra de contato (AO) + facho de luz com poeira e sombra de verdade
  airMat = S({ dt: { value: null }, sm: { value: null }, pi: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, sM: { value: new THREE.Matrix4() }, lp: { value: new THREE.Vector3() }, ld: { value: new THREE.Vector3() }, lk: { value: 0 }, time: { value: 0 }, px: { value: new THREE.Vector2() }, pj: { value: 1 }, ao: { value: 1 }, near: { value: .05 }, far: { value: 90 }, hs: { value: 0 } }, `
    varying vec2 v;uniform highp sampler2D dt;uniform highp sampler2DShadow sm;uniform mat4 pi,cw,sM;uniform vec3 lp,ld;uniform float lk,time,pj,ao,near,far,hs;uniform vec2 px;
    float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    vec3 vp(vec2 u){float d=texture2D(dt,u).r;vec4 p=pi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec3 p=vp(v);float z=-p.z;float n0=ig(gl_FragCoord.xy+floor(fract(time*3.7)*8.)*5.588);float occ=0.;
      if(ao>.0&&z<14.){vec3 a=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(px.x,0.)),c=vp(v+vec2(0.,px.y))-p,d=p-vp(v-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy));
        float R=.34,rs=R*pj/z;rs=min(rs,.22);for(int i=0;i<${Q.leve ? 5 : 9};i++){float f=(float(i)+n0)/${Q.leve ? '5.' : '9.'},an=f*15.7+n0*6.28;vec2 o=vec2(cos(an),sin(an))*rs*(.12+.88*f)*vec2(px.x/px.y,1.);vec3 q=vp(v+o)-p;float l=dot(q,q);float fo=max(0.,1.-l/(R*R*1.6));occ+=max(0.,dot(q,N)-.012*z)/(l+.004)*fo*${Q.leve ? '.094' : '.052'};}occ=min(1.,occ*ao);}
      float air=0.;if(lk>.01){vec3 W=(cw*vec4(p,1.)).xyz,O=cameraPosition,D=W-O;float L=length(D);D/=L;float T=min(L,8.5);const int K=${Q.leve ? 6 : 12};float st=T/float(K);
        for(int i=0;i<K;i++){float s=(float(i)+n0)*st;vec3 q=O+D*s,e=q-lp;float r=length(e);float cn=dot(e/r,ld);float c=smoothstep(.835,.965,cn);if(c<=0.)continue;float sh=1.;if(hs>.5){vec4 k=sM*vec4(q,1.);k.xyz/=k.w;if(all(greaterThan(k.xy,vec2(0.)))&&all(lessThan(k.xy,vec2(1.))))sh=texture(sm,vec3(k.xy,k.z-.0006));}
          float dn=${Q.leve ? '.62+.34*sin(q.x*3.1+time*.2+sin(q.y*4.3-time*.3))*sin(q.z*2.7+q.y*1.9)' : '.30+1.25*ns(q*2.1+vec3(time*.05,-time*.09,time*.03))*ns(q*5.3-vec3(0.,time*.12,0.))'};air+=c*c*sh*dn*st/(1.+r*r*.55)*smoothstep(.12,.7,r);}air*=lk;}
      gl_FragColor=vec4(air,occ,z,1.);}`);
  airBlur = S({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,v);float w=1.;vec2 s=c.xy;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(t,v+d*float(i));float k=exp(-float(i*i)*.12)*step(abs(q.z-c.z),.06*c.z+.04);s+=q.xy*k;w+=k;}gl_FragColor=vec4(s/w,c.z,1.);}`);
  post = S({ ar: { value: null }, aon: { value: 0 }, fs: { value: 0 }, bc: { value: new THREE.Color(1, .94, .82) }, fg: { value: 0 }, fc: { value: new THREE.Color() }, exp2: { value: 1 }, t: { value: null }, b: { value: null }, time: { value: 0 }, exposure: { value: 1 }, fade: { value: 1 }, grain: { value: 0 }, vig: { value: 1 }, ca: { value: 0 }, warp: { value: 0 }, desat: { value: 0 }, red: { value: 0 }, blur: { value: 0 }, flash: { value: 0 }, pulse: { value: 0 }, asp: { value: 1 } }, `
    varying vec2 v;uniform sampler2D t,b,ar;uniform vec3 bc,fc;uniform float fs,aon,fg,exp2,time,exposure,fade,grain,vig,ca,warp,desat,red,blur,flash,pulse,asp;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=v,c=v-.5;float r=dot(c,c);
      u=.5+c*(1.-pulse*.03*(1.-r*2.));
      u+=warp*.02*vec2(sin(v.y*9.+time*1.7)+.5*sin(v.y*23.-time*3.1),cos(v.x*8.+time*1.3));
      vec2 d=c*(ca+warp*.006+pulse*.004)*(1.+r*6.);
      vec3 k=vec3(texture2D(t,u+d).r,texture2D(t,u).g,texture2D(t,u-d).b);
      if(blur>.01){vec3 s=k;for(int i=1;i<7;i++){float a=float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*blur*.012*sqrt(float(i));s+=texture2D(t,u+o).rgb;}k=s/7.;}
      if(aon>.5){vec3 a=texture2D(ar,u).xyz;k*=mix(vec3(1.),vec3(.10,.07,.06),a.y*.92);k=mix(k,fc,(1.-exp(-max(0.,a.z-1.)*fg))*(a.z>45.?fs:1.));k+=bc*a.x;}
      vec3 bl=texture2D(b,u).rgb;k+=bl*vec3(.62,.50,.44);
      k*=exposure*exp2;k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.-desat);
      k*=mix(1.,smoothstep(.95,.12,length(c*vec2(1.,.92))*1.18),vig*.85);
      k*=1.-red*.25*r*3.;k+=vec3(.30,.0,.0)*red*(r*r*1.6+.01);
      float lu=dot(k,vec3(.3,.59,.11));k=mix(k*vec3(.86,1.0,1.10),k*vec3(1.06,1.0,.93),smoothstep(.02,.5,lu));k=aces(k*1.06);k=pow(k,vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.22);
      k+=vec3(flash);
      float n=h(gl_FragCoord.xy+fract(time*7.13)*431.)-.5;float l=dot(k,vec3(.333));k+=n*grain*(1.25-l);
      gl_FragColor=vec4(k*fade,1.);}`);
  fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); fsq.frustumCulled = false;
  resize(); addEventListener('resize', resize);
}
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fscene = new THREE.Scene();
export let resScale = 1;
export function setRes(s) { resScale = s; resize(); }
export function resize() {
  if (!renderer) return; const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight);
  const pr = Math.min(devicePixelRatio || 1, Q.leve > 1 ? 1 : Q.leve ? 1.35 : [1, 1.5, 2.1][Q.tier]) * resScale;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  const W = Math.floor(w * pr), H = Math.floor(h * pr); rt.setSize(W, H); airA.setSize(W >> 1, H >> 1); airB.setSize(W >> 1, H >> 1);
  bloomA.setSize(W >> 2, H >> 2); bloomB.setSize(W >> 2, H >> 2);
  camera.aspect = w / h; camera.userData.baseFov = w / h > 1 ? 62 : 78; camera.updateProjectionMatrix();
}
function pass(m, target) { fsq.material = m; if (!fsq.parent) fscene.add(fsq); renderer.setRenderTarget(target); renderer.render(fscene, ortho); }
export function draw(t) {
  air.pre && air.pre();
  if (air.light) { const s = air.light.shadow, on = air.light.intensity > .4; s.autoUpdate = on && (!viva.meia || (viva.n & 1) === 0); viva.n++; }
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.shadowMap.autoUpdate = false;
  const L = air.light, U = airMat.uniforms, aon = Q.tier > 0; post.uniforms.aon.value = aon ? 1 : 0;
  if (aon) {
    U.dt.value = rt.depthTexture; const m = L && L.shadow.map; U.hs.value = m && m.depthTexture ? 1 : 0; if (U.hs.value) U.sm.value = m.depthTexture; U.pi.value.copy(camera.projectionMatrixInverse); U.cw.value.copy(camera.matrixWorld); if (L) { U.sM.value.copy(L.shadow.matrix); U.lp.value.copy(L.position); U.ld.value.copy(L.target.position).sub(L.position).normalize(); U.lk.value = viva.facho ? L.intensity * .0022 * air.smoke * air.beam : 0; } U.time.value = t % 1000; U.px.value.set(1 / airA.width, 1 / airA.height); U.pj.value = camera.projectionMatrix.elements[5] * .5; U.ao.value = viva.ao;
    pass(airMat, airA); airBlur.uniforms.t.value = airA.texture; airBlur.uniforms.d.value.set(1 / airA.width, 0); pass(airBlur, airB); airBlur.uniforms.t.value = airB.texture; airBlur.uniforms.d.value.set(0, 1 / airA.height); pass(airBlur, airA); post.uniforms.ar.value = airA.texture; post.uniforms.fg.value = air.fog; post.uniforms.fs.value = air.sky ? 1 : 0; post.uniforms.fc.value.copy(air.fogC);
  }
  brightMat.uniforms.t.value = rt.texture; pass(brightMat, bloomA);
  for (let i = 0; i < 2; i++) {
    blurMat.uniforms.t.value = bloomA.texture; blurMat.uniforms.d.value.set((1 + i * 1.6) / bloomA.width, 0); pass(blurMat, bloomB);
    blurMat.uniforms.t.value = bloomB.texture; blurMat.uniforms.d.value.set(0, (1 + i * 1.6) / bloomA.height); pass(blurMat, bloomA);
  }
  const u = post.uniforms; u.t.value = rt.texture; u.b.value = bloomA.texture; u.time.value = t % 1000; for (const k in fx) if (u[k]) u[k].value = fx[k];
  pass(post, null); renderer.shadowMap.autoUpdate = true;
}

// reflexos: ambiente pequeno com lâmpadas e janela, só para brilho em olhos, pele e metal
export function buildEnv() {
  const s = new THREE.Scene(), b = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  b(8, 5, 8, 0, 0, 0, [.05, .042, .035], 1); b(.7, .7, .05, -1.5, 1.4, 3.6, [1, .75, .45], 9); b(.35, 1.2, .05, 3.7, .6, -1, [.5, .7, 1], 4); b(.05, 1.3, .9, -3.8, .6, .8, [.5, .7, 1], 3); b(.3, .3, .3, 1.8, 2.0, 1.5, [1, .7, .4], 14);
  const p = new THREE.PMREMGenerator(renderer), r = p.fromScene(s, .02); p.dispose(); return r.texture;
}
// ---------- carregadores ----------
export const load = { total: 0, done: 0, cb: null };
const tick = () => { load.done++; };
const BASE = new URL('../', import.meta.url).href;
export const url = p => BASE + p;
// pacotes: [u32 tamanho do índice][índice JSON nome -> [início, bytes]][dados]
const PK = {}; let got = 0; const ALL = Object.values(SIZES).flatMap(p => p.partes).reduce((a, p) => a + p[2], 0);
function b64(s, out, at) { if (Uint8Array.fromBase64) { out.set(Uint8Array.fromBase64(s), at); return; } const K = 1 << 18; for (let i = 0; i < s.length; i += K) { const t = atob(s.slice(i, i + K)); for (let k = 0; k < t.length; k++) out[at++] = t.charCodeAt(k); } }
async function pack(n) {
  return PK[n] ||= (async () => {
    const P = SIZES[n]; let out = new Uint8Array(P.bytes); let at = 0;
    for (const [f, len] of P.partes) {
      const r = await fetch(url(f)); if (!r.ok) throw Error('falha ao baixar ' + f + ' (' + r.status + ')');
const rd = r.body.getReader(); let q = at; for (;;) { const { done, value } = await rd.read(); if (done) break; out.set(value, q); q += value.length; got += value.length; load.cb && load.cb(Math.min(1, got / ALL) * .95); } at += len;
    }
    if (P.gz) out = new Uint8Array(await new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const k = new Uint32Array(out.buffer, 0, 1)[0], ix = JSON.parse(new TextDecoder().decode(out.subarray(4, 4 + k))); return { ix, get: x => { const e = ix[x]; return e && out.slice(4 + k + e[0], 4 + k + e[0] + e[1]).buffer; } };
  })();
}
export const file = async (n, x) => (await pack(n)).get(x);
const blobs = {}; export async function img(x) { if (!blobs[x]) { const b = await file('texturas', x); if (!b) throw Error('textura ' + x); blobs[x] = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); } return blobs[x]; }
export const imgNow = x => blobs[x];
export const getBuf = p => file('modelos', p.replace(/^m\/|\.glb$/g, ''));
const texCache = new Map();
export function tex(name, srgb = true, rep = true) {
  const key = name + srgb; if (texCache.has(key)) return texCache.get(key);
  const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Q.leve ? 2 : 8; t.flipY = false; texCache.set(key, t); load.total++;
  const im = new Image(); im.onload = () => { if (Q.mem) encolhe(t, im, name); else { t.image = im; t.needsUpdate = true; } tick(); }; im.onerror = () => { console.warn('textura', name); tick(); }; img(name).then(u => im.src = u, im.onerror); return t;
}
const TA = { f: Float32Array, b: Int8Array, B: Uint8Array, H: Uint16Array, I: Uint32Array };
export function unpack(buf) {
  const n = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  for (const m of head.meshes) {
    const g = m.geo = new THREE.BufferGeometry();
    for (const k in m.attr) { const [o, c, t, s, nz] = m.attr[k], a = new THREE.BufferAttribute(new TA[t](buf, 4 + n + o, c), s, !!nz); k === 'index' ? g.setIndex(a) : g.setAttribute(k, a); }
  }
  return head;
}
