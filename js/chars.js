// Personagens: esqueleto, materiais de pele, poses e animação procedural
import { THREE, unpack, getBuf, tex, scene, damp, lerp, clamp, rand, Q } from './core.js';
const D = Math.PI / 180;
// pele com luz atravessando, cabelo com fios, pano e cabelo com inércia
export const ENV = { tex: null, k: { value: .5 } };
// sombra própria pela lâmpada do cômodo: nariz, sobrancelha, queixo e cabelo escurecem o rosto
export const SOMBRA = { m: { value: new THREE.Matrix4() }, t: { value: null }, k: { value: 0 } };
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight );if(UNROLLED_LOOP_INDEX==0)directLight.color*=sPro;');
function propria(s) { s.uniforms.uSV = SOMBRA.m; s.uniforms.uSM = SOMBRA.t; s.uniforms.uSK = SOMBRA.k; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq;').replace('#include <project_vertex>', '#include <project_vertex>\nvWq=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vWq;uniform mat4 uSV;uniform highp sampler2D uSM;uniform float uSK;
  float sombraPropria(){if(uSK<.01)return 1.;vec4 q=uSV*vec4(vWq,1.);if(q.w<.1)return 1.;vec2 c=q.xy/q.w*.5+.5;if(max(abs(c.x-.5),abs(c.y-.5))>.49)return 1.;float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283,o=0.;for(int i=0;i<${Q.leve ? 4 : 10};i++){float a=n+float(i)*2.4,r=.0042*sqrt((float(i)+.5)/${Q.leve ? '4.' : '10.'});float z=texture2D(uSM,c+vec2(cos(a),sin(a))*r).r;o+=smoothstep(q.w-.030,q.w-.012,.9/(9.-z*8.9));}return mix(1.,o/${Q.leve ? '4.' : '10.'},uSK);}`).replace('#include <lights_fragment_begin>', 'float sPro=sombraPropria();\n' + LFB); }
const SKINPARS = `
vec3 gSm;
#undef RE_Direct
void RE_Direct_Pele( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float d=dot(geometryNormal,directLight.direction),dS=dot(gSm,directLight.direction); vec3 dd=mix(vec3(d),vec3(dS),vec3(.80,.55,.40)*uSss); vec3 w=mix(vec3(.24,.10,.06),vec3(.10,.12,.12),uP)*uSss; vec3 nl=clamp((dd+w)/((1.+w)*(1.+w)),0.,1.); vec3 irr=saturate(d)*directLight.color;
  reflectedLight.directSpecular+=irr*(BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material)*.75+BRDF_GGX_pele(directLight.direction,geometryViewDir,geometryNormal)*uOil);
  reflectedLight.directDiffuse+=nl*directLight.color*BRDF_Lambert(material.diffuseColor);
  float bk=pow(saturate(dot(geometryViewDir,-normalize(directLight.direction+geometryNormal*.35))),3.)*.10*uSss*(1.-uP); reflectedLight.directDiffuse+=directLight.color*vec3(.9,.18,.08)*bk*material.diffuseColor;
}
#define RE_Direct RE_Direct_Pele
`;
const GGX2 = `float BRDF_GGX_pele(vec3 l,vec3 v,vec3 n){vec3 h=normalize(l+v);float a=.055,nh=saturate(dot(n,h)),d=nh*nh*(a-1.)+1.;float f=.028+.972*pow(1.-saturate(dot(v,h)),5.);return a/(3.14159*d*d)*f*.25/max(.12,saturate(dot(n,v)));}`;
function sway(s, o, C) { s.uniforms.uSw = C.sw; s.uniforms.uSy = { value: o.sy }; s.uniforms.uT = C.tm; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSw;uniform vec3 uSy;uniform float uT;').replace('#include <skinning_vertex>', `#include <skinning_vertex>
  {float h=clamp((uSy.x-position.y)*uSy.y,0.,1.);h*=h;float a=atan(position.x,position.z);transformed+=uSw*h*(.8+.2*sin(a*5.+uT*2.))+vec3(sin(uT*1.3+a*3.+position.y*5.),0.,cos(uT*1.1+a*4.))*uSy.z*h;}`); }
function skinMat(o, uP, C) {
  const m = new THREE.MeshStandardMaterial({ map: tex(o.a), normalMap: o.n ? tex(o.n, false) : null, normalScale: new THREE.Vector2(o.ns || .8, o.ns || .8), roughness: o.r ?? .55, metalness: 0, side: o.ds ? THREE.DoubleSide : THREE.FrontSide });
  const mb = o.b ? tex(o.b) : null, pele = o.sss !== undefined; if (o.env) { m.envMap = ENV.tex; m.envMapIntensity = o.env; }
  m.onBeforeCompile = s => {
    propria(s); s.uniforms.uP = uP; s.uniforms.mapB = { value: mb }; s.uniforms.uSss = { value: o.sss ?? 0 }; s.uniforms.uOil = { value: o.oil ?? 0 }; if (o.sy) sway(s, o, C);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uP,uSss,uOil;uniform sampler2D mapB;')
      .replace('#include <map_fragment>', mb ? 'vec4 cA=texture2D(map,vMapUv),cB=texture2D(mapB,vMapUv);diffuseColor*=mix(cA,cB,clamp(uP,0.,1.));' : '#include <map_fragment>');
    if (pele) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + GGX2 + SKINPARS).replace('#include <normal_fragment_maps>', (o.face ? 'vec3 fN=texture2D(normalMap,vNormalMapUv).xyz;if(uP>0.)fN=mix(fN,texture2D(nB,vNormalMapUv).xyz,uP);vec3 mN;mN.xy=(fN.xy*2.-1.)*normalScale;mN.z=sqrt(max(.05,1.-dot(mN.xy,mN.xy)));normal=normalize(tbn*mN);roughnessFactor=clamp(fN.z,.2,.95);' : '#include <normal_fragment_maps>') + '\ngSm=nonPerturbedNormal;');
    if (o.face) { s.uniforms.nB = { value: tex(o.nb || o.n, false) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nB;'); }
    if (o.eye) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float e=saturate(dot(geometryNormal,geometryViewDir));float ab=mix(1.,.38,smoothstep(.05,.62,geometryNormal.y));reflectedLight.directDiffuse*=smoothstep(.0,.8,e)*ab;reflectedLight.indirectDiffuse*=ab*.8;reflectedLight.directSpecular*=mix(1.,.5,smoothstep(.3,.7,geometryNormal.y));}');
  };
  if (o.tri) { const b0 = m.onBeforeCompile; m.onBeforeCompile = s => { b0(s); s.uniforms.nT = { value: tex(o.n, false) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp,vRn;varying mat3 vRM;').replace('#include <skinning_vertex>', 'vRp=position;vRn=normal;vRM=normalMatrix*mat3(skinMatrix);\n#include <skinning_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D nT;varying vec3 vRp,vRn;varying mat3 vRM;vec3 tw;vec2 uX,uY,uZ;
      vec4 tri(sampler2D t){return texture2D(t,uX)*tw.x+texture2D(t,uY)*tw.y+texture2D(t,uZ)*tw.z;}`)
      .replace(/vec4 cA=texture2D\(map,vMapUv\),cB=texture2D\(mapB,vMapUv\);/, 'vec4 cA=tri(map),cB=tri(mapB);').replace('#include <map_fragment>', 'diffuseColor*=tri(map);')
      .replace('void main() {', 'void main() {\n vec3 rn=normalize(vRn);tw=pow(abs(rn),vec3(5.));tw/=tw.x+tw.y+tw.z;uX=vec2(vRp.z*.85+.37,1.-vRp.y*.62);uY=vec2(vRp.x*.85+.5,.12-vRp.z*.3);uZ=vec2(vRp.x*.85+.5,1.-vRp.y*.62);')
      .replace('#include <normal_fragment_maps>', `{vec3 a=texture2D(nT,uX).xyz*2.-1.,b=texture2D(nT,uY).xyz*2.-1.,c=texture2D(nT,uZ).xyz*2.-1.;vec3 d=vec3(0.,a.y,a.x)*tw.x+vec3(b.x,0.,-b.y)*tw.y+vec3(c.x,c.y,0.)*tw.z;normal=normalize(vRM*(rn+d*.85))*(gl_FrontFacing?1.:-1.);}`); }; m.normalMap = null; }
  m.customProgramCacheKey = () => 'pele' + [o.face ? 1 : 0, o.tri ? 1 : 0, mb ? 1 : 0, pele ? 1 : 0, o.sy ? 1 : 0, o.eye ? 1 : 0]; return m;
}
function cutMat(map, o = {}, C) {
  const m = new THREE.MeshStandardMaterial({ map: tex(map), roughness: o.r ?? .5, metalness: 0, alphaTest: o.at ?? .35, side: THREE.DoubleSide, alphaToCoverage: true, color: o.c ?? 0xffffff }); if (o.bl) { m.alphaTest = .02; m.alphaToCoverage = false; m.transparent = true; m.opacity = o.bl; m.depthWrite = false; }
  if (o.hair) m.onBeforeCompile = s => { propria(s); if (o.sy) sway(s, o, C); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    {float st=fract(sin(floor(vMapUv.x*720.)*12.9898)*43758.5453)-.5,s2=fract(sin(floor(vMapUv.x*210.)*78.233)*43758.5453)-.5;float fw=fwidth(vMapUv.x);st*=smoothstep(1.,.3,fw*720.);s2*=smoothstep(1.,.3,fw*210.);vec3 tx=normalize(dFdx(vMapUv.x)*dFdx(-vViewPosition)+dFdy(vMapUv.x)*dFdy(-vViewPosition)+1e-6);normal=normalize(normal+tx*(st*.55+s2*.45));diffuseColor.rgb*=.75+.6*(st+s2*.6+.5);}`); }; 
  m.customProgramCacheKey = () => 'corte' + (o.hair ? 1 : 0) + (o.sy ? 1 : 0); return m;
}
function fioMat(c, sy, C) { // fios: brilho anisotrópico ao longo do fio
  const m = new THREE.MeshStandardMaterial({ color: c || 0x0a0909, roughness: .55, side: THREE.DoubleSide }); m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => { propria(s); sway(s, { sy }, C); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb*=.45+1.5*fract(vUv.x*37.7);diffuseColor.rgb*=.55+.6*vUv.y;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular*=.16*(.3+1.4*fract(vUv.x*91.3))*vec3(1.,.9,.8);reflectedLight.indirectSpecular*=.2;'); }; m.customProgramCacheKey = () => 'fio'; return m;
}
// sombra: preto absoluto, borda que se desfaz em fumaça
function sombraMat(C) {
  const m = new THREE.MeshStandardMaterial({ color: 0, roughness: 1 }), u = C.dis = { value: 0 };
  m.onBeforeCompile = s => { s.uniforms.uD = u; s.uniforms.uT = C.tm; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uD;varying vec3 vQ;').replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed+=normal*(.006+uD*.10)*sin(position.y*31.+uT*3.+position.x*17.);vQ=transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT,uD;varying vec3 vQ;float hq(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nq(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <opaque_fragment>', 'float fz=1.-saturate(abs(dot(normalize(vNormal),normalize(vViewPosition))));vec3 q=vQ*vec3(16.,9.,16.)+vec3(0.,-uT*1.6,0.);float nz=nq(q)*.65+nq(q*2.7)*.35;if(nz<fz*fz*.62+uD*1.15-.06)discard;gl_FragColor=vec4(vec3(.00035),1.);'); };
  m.customProgramCacheKey = () => 'sombra'; return m;
}
const LOOK = {
  vulto: { skin: ['celia_a'], cloth: ['cloth_celia', null, 'cloth_celia_n'], hair: 'hair_celia', brow: 'brow_c', dead: 1, sombra: 1 },
  livia: { face: ['r_livia', 'r_livia_b'], skin: ['livia_a', 'livia_b'], cloth: ['gown_livia', 'gown_livia_b', 'gown_n'], hair: 'hair_livia', brow: 'brow_l', fio: 0x0b0908 },
  elisa: { face: ['r_elisa'], skin: ['elisa_a'], cloth: ['gown_elisa', null, 'gown_n'], hair: 'hair_livia', brow: 'brow_e', fio: 0x0d0b09, dead: 1 },
  celia: { face: ['r_celia'], skin: ['celia_a'], cloth: ['cloth_celia', null, 'cloth_celia_n'], hair: 'hair_celia', brow: 'brow_c', fio: 0x2c1a10 },
  osvaldo: { face: ['r_osvaldo'], skin: ['osvaldo_a'], cloth: ['cloth_osvaldo', null, 'cloth_osvaldo_n'], hair: 'hair_osvaldo', brow: 'brow_o' },
  avo: { face: ['r_avo'], skin: ['avo_a'], cloth: ['gown_avo', null, 'gown_n'], hair: 'hair_avo', brow: 'brow_a', fio: 0x4a4742, dead: 1 }
};
// ---------- movimentos capturados e músculos do rosto ----------
export const MOC = { clips: {} }; export let FACE = null;
const MAP = { root: 0, spine05: 1, spine04: 1, spine03: 2, spine02: 3, spine01: 3, neck01: 4, neck02: 4, neck03: 5, head: 6, 'upperarm01.L': 8, 'lowerarm01.L': 9, 'wrist.L': 10, 'upperarm01.R': 12, 'lowerarm01.R': 13, 'wrist.R': 14, 'upperleg01.L': 15, 'lowerleg01.L': 16, 'foot.L': 17, 'upperleg01.R': 18, 'lowerleg01.R': 19, 'foot.R': 20 };
const SEGN = { 'upperarm01.L': 'LeftArm', 'lowerarm01.L': 'LeftForeArm', 'wrist.L': 'LeftForeArm', 'upperarm01.R': 'RightArm', 'lowerarm01.R': 'RightForeArm', 'wrist.R': 'RightForeArm', 'upperleg01.L': 'LeftUpLeg', 'lowerleg01.L': 'LeftLeg', 'upperleg01.R': 'RightUpLeg', 'lowerleg01.R': 'RightLeg' };
export async function loadMotion(n = 'mov') {
  const b = await getBuf('m/' + n + '.glb'), k = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k)));
  for (const c in H.clips) { const e = H.clips[c]; e.q = new Int16Array(b, 4 + k + e.o, e.n * 84); e.p = new Int16Array(b, 4 + k + e.o + e.n * 168, e.n * 3); e.dur = (e.loop ? e.n : e.n - 1) / e.fps; for (const r in e.rest) e.rest[r] = new THREE.Vector3(...e.rest[r]).normalize(); MOC.clips[c] = e; }
  const f = new TextDecoder().decode(await getBuf('m/face.glb')); FACE = JSON.parse(f); for (const u in FACE.units) FACE.units[u] = Object.entries(FACE.units[u]).map(([b, q]) => [b, new THREE.Quaternion(...q)]);
}
const UPPER = { spine03: .5, spine02: 1, spine01: 1, neck01: 1, neck02: 1, neck03: 1, head: 1, 'upperarm01.L': 1, 'lowerarm01.L': 1, 'wrist.L': 1, 'upperarm01.R': 1, 'lowerarm01.R': 1, 'wrist.R': 1 }, ARMS = Object.fromEntries(Object.entries(UPPER).filter(([k]) => /arm|wrist/.test(k)));
export const MASK = { legs: b => 1 - (UPPER[b] || 0), arms: b => ARMS[b] || 0, noarms: b => 1 - (ARMS[b] || 0), upper: b => UPPER[b] || 0, nohead: b => /neck|head/.test(b) ? 0 : 1 };
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4();
export const chars = {};
let bm; function blobMat() { if (bm) return bm; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(.35, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return bm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); }
// ---------- poses (aim = direção do osso no espaço do corpo) ----------
const cu = (a, S) => { const o = {}, s = S === 'L' ? -1 : 1; for (let k = 2; k < 6; k++) for (let i = 1; i < 4; i++) o[`finger${k}-${i}.${S}`] = [0, 0, a * s]; return o; };
const arms = (u, l, w) => ({ 'upperarm01.L': u, 'lowerarm01.L': l, ...(w ? { 'wrist.L': w } : {}), 'upperarm01.R': [-u[0], ...u.slice(1)], 'lowerarm01.R': [-l[0], ...l.slice(1)], ...(w ? { 'wrist.R': [-w[0], ...w.slice(1)] } : {}) });
const legs = (u, l) => ({ 'upperleg01.L': u, 'lowerleg01.L': l, 'upperleg01.R': [-u[0], u[1], u[2]], 'lowerleg01.R': [-l[0], l[1], l[2]] });
const both = (n, a) => ({ [n + '.L']: a, [n + '.R']: [a[0], -a[1], -a[2]] });
export const POSE = {
  stand: { aim: { ...arms([.20, -1, .0], [.10, -1, .20]), ...legs([.05, -1, .02], [.03, -1, -.03]) }, ...cu(18, 'L'), ...cu(18, 'R') },
  clasp: { aim: { ...arms([.24, -1, .10], [-.62, -.22, .80], [-.8, -.1, .5]), ...legs([.05, -1, .02], [.03, -1, -.03]) }, ...cu(24, 'L'), ...cu(24, 'R'), neck01: [8, 0, 0] },
  talk: { aim: { ...arms([.26, -1, .12], [.18, .05, 1], [.2, .15, 1]), ...legs([.05, -1, .02], [.03, -1, -.03]) }, ...cu(10, 'L'), ...cu(10, 'R') },
  sit: { aim: { ...arms([.30, -.9, .30], [-.12, -.42, .95], [0, -.35, 1]), ...legs([.16, -.10, 1], [.02, -1, .06]) }, spine04: [-6, 0, 0], neck01: [6, 0, 0], ...both('foot', [0, 0, 0]), ...cu(20, 'L'), ...cu(20, 'R') },
  sitlean: { aim: { ...arms([.22, -.72, .66], [-.20, -.30, .95], [-.3, -.5, .8]), ...legs([.20, -.10, 1], [.02, -1, .02]) }, spine04: [16, 0, 0], spine02: [10, 0, 0], neck01: [-10, 0, 0], ...cu(28, 'L'), ...cu(28, 'R') },
  sitbed: { aim: { ...arms([.22, -1, .18], [-.16, -.62, .80], [0, -.4, 1]), ...legs([.10, .02, 1], [-.02, -.06, 1]) }, spine04: [-4, 0, 0], neck01: [10, 0, 0], head: [10, 0, 0], ...both('foot', [-52, 0, 0]), ...cu(14, 'L'), ...cu(14, 'R') },
  lie: { aim: { ...arms([.34, -1, .02], [.16, -1, .16]), ...legs([.10, -1, .02], [.04, -1, -.01]) }, ...both('foot', [38, 0, 0]), ...cu(14, 'L'), ...cu(14, 'R') },
  tied: { aim: { ...arms([.80, .42, .10], [.30, .92, .12], [.4, .9, .1]), ...legs([.26, -1, .05], [.18, -1, -.03]) }, ...both('foot', [34, 0, 0]), ...cu(46, 'L'), ...cu(46, 'R') },
  tiedup: { aim: { ...arms([.80, .42, .10], [.30, .92, .12], [.4, .9, .1]), ...legs([.26, -1, .05], [.18, -1, -.03]) }, spine05: [8, 0, 0], spine04: [16, 0, 0], spine03: [12, 0, 0], spine02: [10, 0, 0], neck01: [20, 0, 0], neck02: [10, 0, 0], head: [6, 0, 0], ...both('foot', [34, 0, 0]), ...cu(46, 'L'), ...cu(46, 'R') },
  arch: { aim: { ...arms([.80, .42, -.35], [.30, .92, -.2], [.4, .9, .1]), ...legs([.26, -1, -.25], [.18, -1, -.55]) }, spine05: [-14, 0, 0], spine04: [-16, 0, 0], spine03: [-16, 0, 0], spine02: [-16, 0, 0], spine01: [-14, 0, 0], neck01: [-24, 0, 0], neck02: [-16, 0, 0], head: [-26, 0, 0], jaw: [22, 0, 0], ...both('foot', [40, 0, 0]), ...cu(-14, 'L'), ...cu(-14, 'R') },
  corner: { aim: { ...arms([.12, -1, .0], [.03, -1, .06]), ...legs([.03, -1, 0], [.03, -1, -.02]) }, neck01: [22, 0, 6], head: [26, 0, 8], spine01: [8, 0, 0], ...cu(6, 'L'), ...cu(6, 'R') },
  float: { aim: { ...arms([1, .16, -.12], [1, .22, .02], [.9, -.4, .1]), ...legs([.06, -1, -.06], [.03, -1, -.18]) }, spine02: [-10, 0, 0], neck01: [-14, 0, 0], head: [-18, 0, 10], ...both('foot', [48, 0, 0]), ...cu(20, 'L'), ...cu(20, 'R') },
  crawl: { aim: { ...arms([.95, .30, .50], [.30, .25, 1], [.35, .9, .4]), ...legs([1, -.12, .42], [.02, -.38, 1]) }, spine04: [-8, 0, 0], spine01: [-10, 0, 0], neck01: [-34, 0, 0], neck02: [-14, 0, 0], head: [-36, 0, 18], ...cu(-8, 'L'), ...cu(-8, 'R') },
  reach: { aim: { ...arms([.30, -.02, 1], [.10, .10, 1], [.05, .25, 1]), ...legs([.07, -1, .02], [.03, -1, -.05]) }, spine03: [12, 0, 0], neck01: [-8, 0, 12], head: [-6, 0, 20], jaw: [18, 0, 0], ...cu(34, 'L'), ...cu(34, 'R') },
  hunch: { aim: { ...arms([.30, -1, .30], [.14, -1, .30], [.1, -1, .4]), ...legs([.12, -1, .22], [.05, -1, -.28]) }, spine04: [16, 0, 0], spine02: [14, 0, 6], neck01: [-16, 0, 10], head: [-12, 0, 24], ...cu(30, 'L'), ...cu(30, 'R') },
  hold: { aim: { ...arms([.16, -.62, .78], [-.05, -.45, .9], [0, -.7, .7]), ...legs([.10, -1, .12], [.04, -1, -.12]) }, spine04: [24, 0, 0], spine02: [14, 0, 0], neck01: [-14, 0, 0], ...cu(34, 'L'), ...cu(34, 'R') },
  pray: { aim: { ...arms([.18, -1, .22], [-.36, .42, .82], [-.25, .92, .3]), ...legs([.05, -1, .02], [.03, -1, -.03]) }, neck01: [14, 0, 0], head: [16, 0, 0], ...cu(4, 'L'), ...cu(4, 'R') },
  dead: { aim: { 'upperarm01.L': [.95, .35, -.15], 'lowerarm01.L': [.5, .95, -.1], 'upperarm01.R': [-.7, -.8, -.05], 'lowerarm01.R': [.2, -.9, .3], 'upperleg01.L': [.35, -1, .1], 'lowerleg01.L': [-.25, -1, -.15], 'upperleg01.R': [-.12, -1, .1], 'lowerleg01.R': [-.10, -1, -.05] }, neck01: [-6, 44, 10], neck02: [0, 44, 12], head: [4, 62, 18], jaw: [16, 0, 0], ...cu(26, 'L'), ...cu(26, 'R') },
  crouch: { aim: { ...arms([.30, -.75, .70], [.0, -.75, .65], [0, -.8, .6]), ...legs([.36, .10, 1], [.0, -1, -.42]) }, spine04: [34, 0, 0], spine02: [22, 0, 0], neck01: [10, 0, 0], head: [6, 0, 0], ...cu(40, 'L'), ...cu(40, 'R') },
  drag: { aim: { ...arms([.20, .85, .35], [.05, .7, .7], [0, .2, 1]), ...legs([.10, -1, .05], [.05, -1, .0]) }, neck01: [-30, 0, 0], head: [-24, 0, 0], jaw: [20, 0, 0], ...cu(-10, 'L'), ...cu(-10, 'R') }
};
POSE.ponte = { aim: { 'upperarm01.L': [.42, .42, -1], 'lowerarm01.L': [.12, -.10, -1], 'wrist.L': [.35, .9, -.25], 'upperarm01.R': [-.42, .42, -1], 'lowerarm01.R': [-.12, -.10, -1], 'wrist.R': [-.35, .9, -.25], 'upperleg01.L': [.34, -1, .62], 'lowerleg01.L': [.10, -.22, -1], 'upperleg01.R': [-.34, -1, .62], 'lowerleg01.R': [-.10, -.22, -1] }, 'foot.L': [38, 0, 0], 'foot.R': [38, 0, 0], spine05: [-10, 0, 0], spine04: [-10, 0, 0], spine03: [-9, 0, 0], spine02: [-8, 0, 0], spine01: [-6, 0, 0], neck01: [-22, 0, 0], neck02: [-20, 0, 0], neck03: [-16, 0, 0], head: [-24, 0, 0] };
const NUCA = { neck01: [-26, 0, 0], neck02: [-24, 0, 0], neck03: [-20, 0, 0], head: [-18, 0, 0] };
POSE.rasteja = { ...POSE.tied, aim: { ...POSE.tied.aim, 'upperarm01.L': [.55, .85, .10], 'lowerarm01.L': [.0, 1, .05], 'upperarm01.R': [-.62, .75, .10], 'lowerarm01.R': [.1, 1, .02] }, ...NUCA }; POSE.teto = { ...POSE.crawl, neck01: [0, 58, 0], neck02: [0, 58, 0], neck03: [-16, 52, 0], head: [-28, 0, 0] };
const VIDA = { stand: ['parado', 'nohead'], clasp: ['parado2', 'noarms', .45], talk: ['fala1', 'nohead'], hold: ['parado', 'noarms'], hunch: ['parado2', 'noarms', .55], corner: ['parado', 'noarms', .5] };
for (const n in VIDA) POSE[n].vida = VIDA[n];
const lr = (o) => { const r = {}; for (const k in o) if (k[0] === '_') { r['Left' + k.slice(1)] = o[k]; r['Right' + k.slice(1)] = o[k]; } else if (k[0] === '*') { r['MouthLeft' + k.slice(1)] = o[k]; r['MouthRight' + k.slice(1)] = o[k]; } else r[k] = o[k]; return r; };
export const CARAS = {
  medo: lr({ _InnerBrowUp: 1.25, _OuterBrowUp: .45, _UpperLidOpen: .75, JawDrop: .16, '*Platysma': .35, UpperLipUp: .15, NasolabialDeepener: .3 }),
  aflita: lr({ _InnerBrowUp: 1.1, _BrowDown: .25, _LowerLidUp: .4, '*PullDown': .35, NasolabialDeepener: .5, lowerLipUp: .3 }),
  choro: lr({ _InnerBrowUp: 1.2, _BrowDown: .35, _UpperLidClosed: .38, _LowerLidUp: .7, '*Platysma': .55, '*PullDown': .3, NasolabialDeepener: .8, lowerLipDown: .2 }),
  cansado: lr({ _UpperLidClosed: .22, _InnerBrowUp: .4, _BrowDown: .2, '*PullDown': .3, NasolabialDeepener: .4 }),
  sorriso: lr({ '*PullUp': .85, '*PullSide': .55, _UpperLidOpen: .9, _BrowDown: .35, UpperLipUp: .12, UpperLipStretched: .4, lowerLipDown: .2, NasolabialDeepener: .9, _CheekUp: .3, ChinDown: .3 }),
  gargalhada: lr({ '*PullUp': .85, '*PullSide': .45, _UpperLidOpen: .8, _InnerBrowUp: .8, JawDrop: .75, UpperLipUp: .1, NasolabialDeepener: 1, CheeksSuck: .5 }),
  odio: lr({ _BrowDown: 1.2, NoseWrinkler: 1.1, _UpperLidOpen: .7, UpperLipUp: .8, lowerLipDown: .7, '*Platysma': .6, NasolabialDeepener: 1, JawDrop: .1 }),
  vazio: lr({ _UpperLidOpen: .45, JawDrop: .22, CheeksSuck: .7, _InnerBrowUp: .3 })
};
export class Char {
  static async load(name, as) {
    const head = unpack(await getBuf('m/' + name + '.glb')), c = new Char(); c.name = as || name; c.build(head, LOOK[name]); chars[c.name] = c; return c;
  }
  build(H, L) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.poss = { value: 0 }; this.B = {}; this.rest = {};
    const bones = H.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; this.B[b.n] = o; return o; });
    H.bones.forEach((b, i) => { const p = b.p >= 0 ? H.bones[b.p].h : [0, H.floor, 0]; bones[i].position.set(b.h[0] - p[0], b.h[1] - p[1], b.h[2] - p[2]); (b.p >= 0 ? bones[b.p] : this.body).add(bones[i]); });
    this.order = H.bones.map(b => b.n); this.restDir = {}; const hd = Object.fromEntries(H.bones.map(b => [b.n, b.h])); for (const S of 'LR') for (const [a, b] of [['upperarm01', 'lowerarm01'], ['lowerarm01', 'wrist'], ['wrist', 'finger3-1'], ['upperleg01', 'lowerleg01'], ['lowerleg01', 'foot']]) { const u = hd[a + '.' + S], v = hd[b + '.' + S]; this.restDir[a + '.' + S] = new THREE.Vector3(v[0] - u[0], v[1] - u[1], v[2] - u[2]).normalize(); }
    this.body.updateMatrixWorld(true);
    const inv = bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert()), sk = new THREE.Skeleton(bones, inv); this.sk = sk; this.rootY = this.B.root.position.y;
    this.sw = { value: new THREE.Vector3() }; this.tm = { value: 0 }; const hy = n => H.bones.find(b => b.n === n).h[1] - H.floor;
    const off = new THREE.Matrix4().makeTranslation(0, -H.floor, 0);
    const M = {
      skin: skinMat({ a: L.skin[0], b: L.skin[1], n: 'skin_n', sss: L.dead ? .35 : 1, r: .60, ns: .22, oil: L.dead ? .9 : .55, env: .35 }, this.poss, this),
      cloth: skinMat({ a: L.cloth[0], b: L.cloth[1], n: L.cloth[2], r: .95, ds: 1, tri: L.cloth[2] === 'gown_n', ns: L.cloth[2] === 'gown_n' ? 1.1 : 1, sy: L.cloth[2] === 'gown_n' ? new THREE.Vector3(hy('upperleg01.L') - .06, 1.35, .010) : null }, this.poss, this),
      eyes: skinMat({ a: L.dead ? 'eye_b2' : 'eye_a2', b: L.dead ? null : 'eye_b2', r: .06, env: 1.6, eye: 1 }, this.poss, this),
      teeth: new THREE.MeshStandardMaterial({ map: tex(L.dead || L.skin[1] ? 'teeth2' : 'teeth'), color: L.dead || L.skin[1] ? 0xffffff : 0xc8bfae, roughness: .28 }), tongue: new THREE.MeshStandardMaterial({ color: 0x5a1c1a, roughness: .35 }),
      brow: cutMat(L.brow, { r: .95, bl: .12, c: L.hair === 'hair_celia' ? 0x2a1c12 : 0x161009 }), lash: cutMat('lash', { bl: .8 }), fios: fioMat(L.fio, new THREE.Vector3(hy('neck02') + .10, 2.4, .010), this), hair: cutMat(L.hair, { at: .32, r: .74, c: L.hair === 'hair_celia' ? 0x8f7f78 : L.hair === 'hair_avo' ? 0x77736c : 0xffffff, hair: 1, sy: new THREE.Vector3(hy('neck02') + .06, 2.6, .006) }, this), shoes: new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: .4 })
    };
    if (L.cloth[2] === 'gown_n' && L.hair !== 'hair_avo') M.cloth.color.setRGB(.70, .70, .72); if (L.dead || L.skin[1]) M.skin.color.setRGB(.82, .82, .84);
    if (L.face) M.rosto = skinMat({ a: L.face[0], b: L.face[1], n: L.face[0] + 'n', nb: L.face[1] ? L.face[1] + 'n' : null, face: 1, sss: L.dead ? .35 : 1, r: .6, ns: 1, oil: L.dead ? .55 : .38, env: .35 }, this.poss, this);
    if ((L.dead || L.skin[1]) && M.rosto) M.rosto.color.setRGB(.90, .90, .92); else if (M.rosto) { M.rosto.color.setScalar(.88); M.skin.color.setScalar(.88); }
    if (L.sombra) { for (const k in M) M[k].dispose(); M.skin = sombraMat(this); M.eyes = M.skin; this.sombra = 1; for (const S of 'LR') { this.B['lowerarm01.' + S].position.multiplyScalar(1.28); this.B['wrist.' + S].position.multiplyScalar(1.22); for (let f = 1; f < 6; f++) for (let i = 1; i < 4; i++) this.B[`finger${f}-${i}.${S}`]?.position.multiplyScalar(i === 1 ? 1.1 : 1.75); } this.B.neck02?.position.multiplyScalar(1.5); this.B.neck03?.position.multiplyScalar(1.5); this.B.head.position.multiplyScalar(1.3); }
    if (L.hair === 'hair_osvaldo') M.hair.alphaTest = .25;
    this.meshes = {}; this.M = M;
    for (const m of H.meshes) {
      m.geo.applyMatrix4(off); m.geo.computeBoundingSphere();
      const s = new THREE.SkinnedMesh(m.geo, M[m.mat]); s.frustumCulled = false; s.castShadow = !/brow|lash|eyes|teeth|tongue|fios/.test(m.mat); s.receiveShadow = true; if (s.castShadow && m.name !== 'franja') { s.userData.sombra = 1; s.layers.enable(6); } s.bind(sk, new THREE.Matrix4()); this.body.add(s); this.meshes[m.name] = s; if (m.name === 'fios') { const n = m.geo.index.count; m.geo.setDrawRange(0, Math.floor(n * (Q.leve ? .34 : [.38, .7, 1][Q.tier]) / 48) * 48); }
    }
    this.cur = {}; this.tgt = {}; this.base = {}; this.face = {}; this.fc = {}; this.expr = null; this.exprK = 1; const hipL = hd['upperleg01.L'], hipR = hd['upperleg01.R']; this.legLen = Math.hypot(...[0, 1, 2].map(i => hd['lowerleg01.L'][i] - hipL[i])) + Math.hypot(...[0, 1, 2].map(i => hd['foot.L'][i] - hd['lowerleg01.L'][i])); this.hip = new THREE.Vector3((hipL[0] + hipR[0]) / 2 - hd.root[0], (hipL[1] + hipR[1]) / 2 - hd.root[1], (hipL[2] + hipR[2]) / 2 - hd.root[2]); this.rootRest = this.B.root.position.clone(); for (const n in this.B) this.cur[n] = new THREE.Quaternion();
    this.off = new THREE.Vector3(); this.offT = new THREE.Vector3(); this.tilt = new THREE.Quaternion(); this.tiltT = new THREE.Quaternion();
    this.speed = 6; this.t = rand(100); this.jaw = 0; this.look = null; this.lookK = 0; this.gait = 0; this.gaitT = 0; this.phase = 0; this.jit = 0; this.breath = 1; this.blinkT = rand(2, 5); this.blink = 0; this.lids = 0; this.gazeX = 0; this.gazeY = 0; this.sway = 1; this.mouth = 0; this.crawlK = 0; this.ponteK = 0;
    const sh = this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), blobMat()); sh.position.y = .014; this.root.add(sh);
    this.root.visible = false; scene.add(this.root); this.setPose({});
  }
  // pose = { osso: [x,y,z] em graus }, off = deslocamento do corpo, tilt = rotação do corpo inteiro
  setPose(p, { off, tilt, speed, snap, keep } = {}) {
    const v = keep ? null : p.vida; this.vida = v || null; if (!keep && !(this.path && !snap)) { if (snap) { this.clip = null; this.fadeT = 0; } if (v) { this.playVida(snap ? 0 : .5); } else if (this.clip) this.stopClip(.45); }
    for (const n in this.B) { const r = p[n]; (this.tgt[n] ||= new THREE.Quaternion()).setFromEuler(_e.set(...(r ? r.map(x => x * D) : [0, 0, 0]), 'XYZ')); }
    if (p.aim) {
      const R = {}; for (const n of this.order) {
        const b = this.B[n], pr = R[b.parent.name]; const w = R[n] = pr ? pr.clone() : new THREE.Quaternion(), a = p.aim[n];
        if (a) { const f = new THREE.Quaternion().setFromUnitVectors(this.restDir[n], _v.set(...a).normalize()); if (a[3]) f.premultiply(_q.setFromAxisAngle(_v, a[3] * D)); this.tgt[n].copy(_q.copy(w).invert()).multiply(f); if (p[n]) this.tgt[n].multiply(_q.setFromEuler(_e.set(...p[n].map(x => x * D), 'XYZ'))); }
        w.multiply(this.tgt[n]);
      }
    }
    this.offT.set(...(off || [0, 0, 0])); this.tiltT.setFromEuler(_e.set(...((tilt || [0, 0, 0]).map(x => x * D)), 'YXZ')); if (speed) this.speed = speed;
    if (snap) { for (const n in this.B) this.cur[n].copy(this.tgt[n]); this.off.copy(this.offT); this.tilt.copy(this.tiltT); } return this;
  }
  place(x, z, ry = 0, y = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, ry, 0); this.body.position.copy(this.off); this.body.quaternion.copy(this.tilt); for (const n in this.B) this.B[n].quaternion.copy(this.cur[n]); return this; }
  show(v = true) { this.root.visible = v; return this; }
  headPos(o = new THREE.Vector3()) { return this.B.head.getWorldPosition(o); }
  faceTo(x, z, k = 1) { const a = Math.atan2(x - this.root.position.x, z - this.root.position.z); let d = a - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * k; }
  // toca um movimento capturado: o = { w, speed, mask, fade, at, loop, ground, then }
  play(n, o = {}) {
    const c = MOC.clips[n]; if (!c) { console.warn('movimento', n); return this; } if (this.clip && this.clip.n === n && !o.at && !o.force) { Object.assign(this.clip, { w: o.w ?? this.clip.w, speed: o.speed ?? this.clip.speed, mask: o.mask ?? this.clip.mask }); return this; }
    this.snapPose(o.fade ?? .35); this.clip = { n, c, t: (o.at || 0) * 1, w: o.w ?? 1, speed: o.speed ?? 1, mask: o.mask || null, loop: o.loop ?? !!c.loop, ground: o.ground ?? true, then: o.then, al: this.align(c) }; return this;
  }
  playVida(f = .5) { const v = this.vida; if (!v) return this.stopClip(f); let n = v[0]; if (n === 'fala1' && rand() < .5) n = 'fala2'; const c = MOC.clips[n]; if (!c) return; if (this.clip?.n === n) return this; this.play(n, { fade: f || .001, mask: MASK[v[1]], w: v[2] ?? 1, at: rand(c.dur), force: 1 }); if (!f) this.fadeT = 0; return this; }
  stopClip(fade = .35) { if (!this.clip) return this; this.snapPose(fade); this.clip = null; return this; }
  snapPose(f) { this.snap ||= {}; for (const n in this.B) (this.snap[n] ||= new THREE.Quaternion()).copy(this.lastQ?.[n] || this.B[n].quaternion); (this.snapP ||= new THREE.Vector3()).copy(this.B.root.position); this.fade = f; this.fadeT = f; }
  align(c) { this.al ||= new Map(); let a = this.al.get(c); if (!a) { a = {}; for (const b in SEGN) if (c.rest[SEGN[b]] && this.restDir[b]) a[b] = new THREE.Quaternion().setFromUnitVectors(this.restDir[b], c.rest[SEGN[b]]); this.al.set(c, a); } return a; }
  sample(k, dt) {
    const c = k.c; k.t += dt * k.speed; if (k.t >= c.dur) { if (k.loop) k.t %= c.dur; else { k.t = c.dur - 1e-4; if (!k.done) { k.done = true; k.then && k.then(); } } } if (k.t < 0) k.t = k.loop ? k.t + c.dur : 0;
    const f = k.t * c.fps, i = Math.floor(f), j = k.loop && c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), u = f - i, I = Math.min(i, c.n - 1); const G = this.G ||= {}, S = 1 / 32767, rd = (q, t, b) => { const o = (t * 21 + b) * 4; return q.set(c.q[o] * S, c.q[o + 1] * S, c.q[o + 2] * S, c.q[o + 3] * S); };
    for (const n of this.order) { const m = MAP[n], pr = this.B[n].parent.name, gp = G[pr]; const g = G[n] ||= new THREE.Quaternion(); if (m === undefined) { gp ? g.copy(gp) : g.identity(); continue; } rd(_q0, I, m); rd(_q1, j, m); _q0.slerp(_q1, u); if (k.al[n]) _q0.multiply(k.al[n]); g.copy(_q0); const L = (this.L ||= {})[n] ||= new THREE.Quaternion(); gp && pr !== '' ? L.copy(_qi.copy(gp).invert()).multiply(g) : L.copy(g); }
    const P = this.CP ||= new THREE.Vector3(), p = c.p, z = 1 / 4096, l = this.legLen; P.set(lerp(p[I * 3], p[j * 3], u) * z * l, lerp(p[I * 3 + 1], p[j * 3 + 1], u) * z * l, lerp(p[I * 3 + 2], p[j * 3 + 2], u) * z * l); const h = _v.copy(this.hip); h.y += .10 * l; h.applyQuaternion(G.root); P.sub(h);
  }
  express(e, k = 1) { this.expr = e; this.exprK = k; return this; }
  // anda por uma lista de pontos
  walk(pts, sp = 1.05, clip) { return new Promise(r => { let n = clip || this.walkClip || (sp > 1.75 ? 'correr' : sp < .8 ? 'andar_medo' : 'andar'); if (sp > 1.75 && this.walkClip) n = 'correr'; const c = MOC.clips[n]; this.path = { p: pts.slice(), sp, r, a: 0 }; if (c) this.play(n, { speed: sp / (c.speed * this.legLen), mask: this.walkMask || null, fade: .4, at: rand(c.dur), force: 1 }); else this.gaitT = clamp(sp / 1.3, .5, 1.25); }); }
  stop() { const p = this.path; this.path = null; this.gaitT = 0; if (p) { this.clip && this.playVida(.5); p.r(); } }
  add(n, x, y = 0, z = 0) { const b = this.B[n]; if (b) b.quaternion.multiply(_q.setFromEuler(_e.set(x * D, y * D, z * D, 'XYZ'))); }
  update(dt) {
    if (!this.root.visible) return; this.t += dt; this.tm.value = this.t; { const r = this.root, w = this.wp ||= new THREE.Vector3(1e9), v = this.wv ||= new THREE.Vector3(); _v.copy(r.position); if (w.distanceToSquared(_v) > 1 || dt <= 0) { w.copy(_v); v.set(0, 0, 0); } _v2.subVectors(_v, w).divideScalar(Math.max(dt, .001)); w.copy(_v); v.lerp(_v2, 1 - Math.exp(-9 * dt)); const c = Math.cos(-r.rotation.y), s = Math.sin(-r.rotation.y), tx = -(v.x * c + v.z * s) * .11, tz = -(-v.x * s + v.z * c) * .11, S = this.sw.value, V = this.sv ||= new THREE.Vector3(); V.x += ((tx - S.x) * 60 - V.x * 7) * dt; V.z += ((tz - S.z) * 60 - V.z * 7) * dt; S.x = clamp(S.x + V.x * dt, -.3, .3); S.z = clamp(S.z + V.z * dt, -.3, .3); }
    const t = this.t, k = 1 - Math.exp(-this.speed * dt);
    for (const n in this.B) { const c = this.cur[n]; c.slerp(this.tgt[n], k); this.B[n].quaternion.copy(c); } this.B.root.position.copy(this.rootRest); const kl = this.clip;
    if (kl) { this.sample(kl, dt); for (const n in MAP) { const w = kl.w * (kl.mask ? kl.mask(n) : 1); if (w > 0) this.B[n].quaternion.slerp(this.L[n], w); } const w = kl.w * (kl.mask ? kl.mask('root') : 1); this.B.root.position.lerp(this.CP, w); }
    if (this.fadeT > 0) { this.fadeT -= dt; const u = clamp(this.fadeT / this.fade), v = u * u * (3 - 2 * u); for (const n in MAP) this.B[n].quaternion.slerp(this.snap[n], v); this.B.root.position.lerp(this.snapP, v); }
    { const L = this.lastQ ||= {}; for (const n in MAP) (L[n] ||= new THREE.Quaternion()).copy(this.B[n].quaternion); }
    this.off.lerp(this.offT, k); this.tilt.slerp(this.tiltT, k); this.body.position.copy(this.off); this.body.quaternion.copy(this.tilt);
    if (this.path) { const q = this.path.p[0], R = this.root, dx = q[0] - R.position.x, dz = q[1] - R.position.z, d = Math.hypot(dx, dz), s = this.path.sp * dt * (this.path.a = Math.min(1, this.path.a + dt * 3)); this.faceTo(q[0], q[1], 1 - Math.exp(-7 * dt)); if (d < s + .04) { this.path.p.shift(); if (!this.path.p.length) this.stop(); } else { R.position.x += dx / d * s; R.position.z += dz / d * s; } }
    if (this.crawlK > 0) { const g = this.crawlK, p = t * (this.crawlHz || 7), sq = x => Math.sign(Math.sin(x)) * Math.pow(Math.abs(Math.sin(x)), .5); for (const [S, q, m] of [['L', 0, 1], ['R', Math.PI, -1]]) { this.add('upperarm01.' + S, 0, sq(p + q) * 24 * g * m, sq(p + q + 1.2) * 13 * g * m); this.add('upperleg01.' + S, sq(p + q + Math.PI) * 18 * g, 0, sq(p + q + 2.4) * 11 * g * m); this.add('lowerarm01.' + S, sq(p + q + 1) * 12 * g); } this.add('spine03', 0, 0, sq(p) * 9 * g); this.add('spine01', 0, sq(p) * 7 * g, 0); this.body.position.y += Math.abs(Math.sin(p)) * .03 * g; }
    if (this.ponteK > 0) { const g = this.ponteK, p = t * (this.crawlHz || 15); for (const [S, q, m] of [['L', 0, 1], ['R', Math.PI, -1]]) { const a = Math.sin(p + q), b = Math.max(0, Math.cos(p + q)), c = Math.sin(p + q + Math.PI), d = Math.max(0, Math.cos(p + q + Math.PI)); this.add('upperarm01.' + S, a * 24 * g, 0, b * 12 * g * m); this.add('lowerarm01.' + S, -b * 34 * g); this.add('upperleg01.' + S, c * 20 * g - d * 14 * g, 0, d * 7 * g * m); this.add('lowerleg01.' + S, d * 30 * g); } this.add('spine03', 0, Math.sin(p) * 8 * g, Math.sin(p) * 6 * g); this.add('root', 0, Math.sin(p) * 5 * g, 0); this.add('head', Math.sin(p * .5) * 6 * g, Math.sin(p * .37) * 12 * g, Math.sin(p * .23) * 18 * g); this.body.position.y += Math.abs(Math.sin(p)) * .035 * g; }
    const br = Math.sin(t * 1.5) * this.breath * (kl ? .4 : 1); this.add('spine02', -br * .9); this.add('spine01', -br * .7); this.add('clavicle.L', 0, 0, br * .8); this.add('clavicle.R', 0, 0, -br * .8); this.add('neck01', br * .8);
    const sw = this.sway * (kl ? .25 : 1); if (sw) { this.add('spine04', 0, Math.sin(t * .43) * 1.6 * sw, Math.sin(t * .57) * 1.1 * sw); this.add('head', Math.sin(t * .61) * 1.4 * sw, Math.sin(t * .37) * 2.2 * sw, Math.sin(t * .29) * 1.3 * sw); }
    // andar
    this.gait = damp(this.gait, this.gaitT, 7, dt); if (this.gait > .01) {
      this.phase += dt * (this.gaitHz || 5.4) * (.5 + .5 * this.gait); const g = this.gait, p = this.phase, s = Math.sin(p), c = Math.cos(p);
      for (const [S, q] of [['L', 0], ['R', Math.PI]]) { const a = Math.sin(p + q), b = Math.cos(p + q); this.add('upperleg01.' + S, (-a * 24 - 4) * g); this.add('lowerleg01.' + S, (Math.max(0, b) * 46 + 6) * g); this.add('foot.' + S, (a * 10 - Math.max(0, b) * 10) * g); if (!this.noArms) { this.add('upperarm01.' + S, a * 15 * g); this.add('lowerarm01.' + S, -8 * g); } }
      this.add('spine05', 3 * g, s * 5 * g, 0); this.add('spine01', 0, -s * 7 * g, 0); this.body.position.y += (Math.abs(c) * .025 - .03) * g;
    }
    // espasmos
    if (this.jit > 0) { const j = this.jit, f = Math.floor(t * 17), r = i => (Math.sin(f * 127.1 + i * 311.7) * 43758.5453 % 1); this.add('head', r(1) * 16 * j, r(2) * 26 * j, r(3) * 22 * j); this.add('spine01', r(4) * 9 * j, r(5) * 9 * j, r(6) * 9 * j); for (const S of 'LR') { this.add('upperarm01.' + S, r(7) * 13 * j, 0, r(S === 'L' ? 8 : 9) * 13 * j); this.add('lowerarm01.' + S, r(10) * 18 * j); this.add('wrist.' + S, r(11) * 26 * j, r(12) * 20 * j); } }
    // olhar
    if (this.look && this.lookK > 0) {
      this.body.updateWorldMatrix(true, false); const hb = this.B.head, par = hb.parent; par.updateWorldMatrix(true, false); hb.updateWorldMatrix(false, false); hb.getWorldPosition(_v); _v2.copy(this.look.isVector3 ? this.look : this.look.position).sub(_v);
      _m.copy(par.matrixWorld).invert(); _v2.transformDirection(_m); const lim = this.lookLim || 62, y = clamp(Math.atan2(_v2.x, _v2.z) / D, -lim, lim), x = clamp(-Math.asin(clamp(_v2.y, -1, 1)) / D, -38, 38);
      this.ly = damp(this.ly || 0, y, 5, dt); this.lx = damp(this.lx || 0, x, 5, dt); const w = this.lookK; _q.setFromEuler(_e.set(this.lx * D * .75, this.ly * D * .75, 0, 'YXZ')); hb.quaternion.slerp(_q.clone().multiply(hb.quaternion), w);
      this.gazeY = this.ly * .25; this.gazeX = this.lx * .25;
    }
    for (const S of 'LR') this.B['eye.' + S]?.quaternion.setFromEuler(_e.set((this.gazeX + Math.sin(t * 1.9) * .6) * D, (this.gazeY + Math.sin(t * .83) * 1.2) * D, 0));
    if (kl && kl.ground && this.gnd !== false) { this.body.updateWorldMatrix(true, true); let m = 9; const y0 = this.root.position.y; for (const [n, r] of [['foot.L', .065], ['foot.R', .065], ['lowerleg01.L', .06], ['lowerleg01.R', .06], ['wrist.L', .035], ['wrist.R', .035], ['head', .02], ['root', .10], ['spine01', .10]]) m = Math.min(m, this.B[n].matrixWorld.elements[13] - y0 - r); this.gy = damp(this.gy ?? -m, -m, 14, dt); this.body.position.y += this.gy * kl.w; }
    // rosto: piscar, fala e expressão somam músculos
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = rand(2.2, 6); } this.blink = Math.max(0, this.blink - dt * 6.5); const lid = Math.max(this.lids, this.noBlink ? 0 : Math.sin(this.blink * Math.PI));
    if (FACE) {
      const T = {}, ad = (u, w) => { if (w) T[u] = (T[u] || 0) + w; }; const ex = this.expr && (CARAS[this.expr] || FACE.expr[this.expr] || {}); if (ex) for (const u in ex) ad(u, ex[u] * this.exprK);
      const jw = Math.max(this.jaw, 0), wide = this.vw || 0; ad('JawDrop', jw * .95); ad('LipsKiss', jw * clamp(-wide) * .55); ad('MouthLeftPullSide', jw * clamp(wide) * .5); ad('MouthRightPullSide', jw * clamp(wide) * .5); ad('UpperLipUp', jw * .25); ad('lowerLipDown', jw * .35); if (this.mouth) { ad('JawDropStretched', this.mouth * 1.35); ad('UpperLipUp', this.mouth * .6); ad('NasolabialDeepener', this.mouth); }
      ad('LeftUpperLidOpen', (this.wide || 0) * 1.1 * (1 - lid)); ad('RightUpperLidOpen', (this.wide || 0) * 1.1 * (1 - lid)); const tw = Math.sin(t * 2.3) * Math.sin(t * .71 + 2); if (tw > .8 && this.sway) ad('LeftCheekUp', (tw - .8) * 1.5);
      for (const u in T) this.fc[u] = this.fc[u] || 0; for (const u in this.fc) { this.fc[u] = damp(this.fc[u], T[u] || 0, /Jaw|Lip/.test(u) ? 20 : 6, dt); let w = this.fc[u]; if (u === 'LeftUpperLidClosed' || u === 'RightUpperLidClosed') w *= 1 - lid; if (w > .004) for (const [b, q] of FACE.units[u]) { const B = this.B[b]; if (B) B.quaternion.multiply(_q.identity().slerp(q, w)); } }
      if (lid > .01) for (const S of ['Left', 'Right']) for (const [b, q] of FACE.units[S + 'UpperLidClosed']) this.B[b]?.quaternion.multiply(_q.identity().slerp(q, lid));
    }
  }
}
