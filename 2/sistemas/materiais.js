// MATERIAIS PBR + luz calculada: 'casca' (lightmap), 'vert' (luz por vértice) e 'amb' (vegetação)
import { THREE, tex, Q } from './nucleo.js';
import { VT } from './vitral.js';
export const SALAS = ['nave', 'altar', 'conf', 'torre', 'corr', 'sacr', 'ext'];
export const S = {}; // por sala: luz das lâmpadas, caixa do reflexo, reflexo
const V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
const CX = { nave: [-5.3, 0, 0, 5.3, 7.7, 17, 0, 2.2, 8], altar: [-3.2, .36, -7.2, 3.2, 6.5, 0, 0, 2.2, -2.6], conf: [-8.5, 0, 13.7, -5.9, 2.95, 16.9, -6.9, 1.5, 15.3], torre: [5.9, 0, 12.2, 8.7, 6.6, 17.2, 7.8, 2.4, 16.2], corr: [3.8, 0, -2.4, 7.5, 2.9, 1.9, 6.7, 1.5, -1.2], sacr: [3.8, 0, -7.6, 8.6, 3, -2.8, 6.4, 1.5, -5.6], ext: [-60, -.9, -60, 60, 50, 60, 2, 1.2, 23.5] };
for (const r of SALAS) { const b = CX[r]; S[r] = { L: { value: 1 }, alvo: 1, b0: V(b[0], b[1], b[2]), b1: V(b[3], b[4], b[5]), bc: V(b[6], b[7], b[8]), med: { value: .3 }, env: null, mats: [], g: new THREE.Group() }; }
export const dia = { value: new THREE.Vector3(1, 1, 1) }, tempo = { value: 0 }, amb = { value: new THREE.Vector3(.4, .45, .5) };
export let lmD, lmL; export const lightmaps = () => { lmD = tex('luz_dia', false, false); lmL = tex('luz_lamp', false, false); VT.u.tV.value = tex('vitral', false, false); VT.u.tO.value = tex('oculo', false, false); };
const C = THREE.ShaderChunk;
const FB = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=vt(vWp);').replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = vec3(0.);').replace('( NUM_HEMI_LIGHTS > 0 )', '0');
const EP = C.envmap_physical_pars_fragment.replace(/return PI \* envMapColor\.rgb \* envMapIntensity;/, 'return vec3(0.);').replace(/reflectVec = transformDirectionByInverseViewMatrix\( reflectVec, viewMatrix \);/, 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );{vec3 t1=(uB0-vWp)/reflectVec,t2=(uB1-vWp)/reflectVec,tm=max(t1,t2);float t=max(0.,min(min(tm.x,tm.y),tm.z));reflectVec=normalize(vWp+reflectVec*t-uBC);}').replace(/return envMapColor\.rgb \* envMapIntensity;/, 'return envMapColor.rgb*envMapIntensity*gOc;');
const RU = 'float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
// desgaste por posição no mundo: a mesma textura não se repete igual em lugar nenhum
const GASTO = {
  fachada: `{float a=vWp.x+vWp.z,n=vn(vec2(a*.9,vWp.y*.9))*.6+vn(vec2(a*3.1,vWp.y*2.3))*.4,e=vn(vec2(a*2.6,vWp.y*.16));float p=smoothstep(.7+n*1.3,-.75,vWp.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.47,.34),p*.85);diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.68,.60),smoothstep(.52,.86,e)*.55*smoothstep(1.5,6.,vWp.y));diffuseColor.rgb*=.92+.14*n;}`,
  reboco: `{float a=vWp.x+vWp.z,n=vn(vec2(a*.7,vWp.y*.8))*.6+vn(vec2(a*2.9,vWp.y*2.7))*.4;diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.73,.62),smoothstep(.55+n*.7,.0,vWp.y)*.8);diffuseColor.rgb*=.93+.12*n;}`,
  piso: `{float n=vn(vWp.xz*.8)*.6+vn(vWp.xz*2.7)*.4,c=smoothstep(1.1,.2,abs(vWp.x))*smoothstep(-.8,.5,vWp.z);diffuseColor.rgb*=.84+.30*n+.10*c;}`,
  chao: `{float n=vn(vWp.xz*.45)*.6+vn(vWp.xz*1.9)*.4;diffuseColor.rgb*=.70+.55*n;}`
};
export function luzMat(m, sala, modo, esc = [1, 1], o = {}) {
  const R = S[sala], ga = o.gasto || '', E = !Q.leve && Q.tier > 0 || o.brilho; if (E && modo !== 'amb') R.mats.push(m); const us = { value: new THREE.Vector2(...esc) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, VT.u, { uDia: dia, uL: R.L, uS: us, uB0: R.b0, uB1: R.b1, uBC: R.bc, uMed: R.med, uAmb: o.luz || amb, uT: tempo }, modo === 'casca' ? { lmD: { value: lmD }, lmL: { value: lmL } } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uT;' + (modo === 'casca' ? 'attribute vec2 uv1;varying vec2 vLm;' : modo === 'vert' ? 'attribute vec4 colA,colB;varying vec3 vA,vB;' : ''))
      .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvWp=(modelMatrix*w_).xyz;}' + (modo === 'casca' ? 'vLm=uv1;' : modo === 'vert' ? 'vA=colA.rgb;vB=colB.rgb;' : ''));
    if (o.vento) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;float k=position.y*position.y*' + o.vento + ';transformed.x+=(sin(uT*1.3+o.x*1.3+o.z*.7)*.05+sin(uT*3.1+o.z*3.)*.015)*k;transformed.z+=cos(uT*1.1+o.x)*.03*k;}').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,vec3(0.,1.,0.),.65));');
    if (o.planta) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal*=faceDirection;nonPerturbedNormal=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + VT.g + 'uniform vec3 uDia,uB0,uB1,uBC,uAmb;uniform float uL,uMed;uniform vec2 uS;float gOc=1.;' + (ga ? RU : '') + (modo === 'casca' ? 'uniform sampler2D lmD,lmL;varying vec2 vLm;' : modo === 'vert' ? 'varying vec3 vA,vB;' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (GASTO[ga] || '')).replace('#include <envmap_physical_pars_fragment>', EP)
      .replace('#include <lights_fragment_begin>', FB + '\n' + (modo === 'amb' ? (o.luz ? 'irradiance+=uAmb*3.14159*(.75+.25*geometryNormal.y);' : 'irradiance+=uAmb*uDia*3.14159*(.55+.45*geometryNormal.y);') : `{vec3 a_=${modo === 'casca' ? 'texture2D(lmD,vLm).rgb' : 'vA'},b_=${modo === 'casca' ? 'texture2D(lmL,vLm).rgb' : 'vB'};a_=a_*a_*uS.x*uDia;b_=b_*b_*uS.y;b_=b_/(1.+b_*.75)*uL;vec3 t_=a_+b_;irradiance+=t_*3.14159;gOc=clamp(dot(t_,vec3(.4))/uMed,.05,1.25);}`));
  };
  m.customProgramCacheKey = () => ['luz', modo, ga, !!o.planta, !!o.luz, o.vento || 0, !!E].join('|'); return m;
}
// ---------- fichas dos materiais ----------
const T = { azul: ['fachada', [.36, .56, .86], 'fachada'], ocre: ['reboco', [1.02, .80, .50], 'reboco'], fachada: ['fachada', [1.06, 1.04, 1.0], 'fachada'], reboco: ['reboco', [1.0, .985, 1.06], 'reboco'], piso: ['piso', [1, 1, 1], 'piso'], grama: ['grama', [.95, 1.0, .72], 'chao'], calcada: ['calcada', [1.1, 1.06, 1], 'chao'], terra: ['terra', [1, 1, 1], 'chao'], cimento: ['cimento', [1, 1, 1], 'chao'], lajota: ['lajota', [1, 1, 1], 'piso'], ladrilho: ['ladrilho', [1, 1, 1], 'piso'] };
const LISO = { ferro: ['#1b1a19', .46, .75], latao: ['#c39a4a', .30, 1], breu: ['#100f0e', .62, 0], cera: ['#ddcfae', .42, 0], caixilho: ['#cfa24a', .48, 0], veludo: ['#5b1014', .95, 0], corda: ['#a98a5c', .95, 0], agua: ['#1c2422', .04, 0], janela: ['#48655e', .62, 0], folha: ['#3c5a24', .6, 0], petala: ['#efe9d8', .7, 0] };
const cache = new Map();
export function pbr(nome, o = {}) {
  const [t, c, g] = T[nome] || [nome, [1, 1, 1], '']; const m = new THREE.MeshStandardMaterial({ map: tex(t), normalMap: tex(t + '_n', false), roughnessMap: tex(t + '_o', false), roughness: 1, metalness: 0 }); m.normalScale.set(o.n || 1, -(o.n || 1)); m.color.setRGB(...c); m.userData.g = g; return m;
}
export function material(nome, sala, modo, esc, H) {
  const k = nome + '|' + sala + '|' + modo + (esc ? esc[0].toFixed(3) : ''); if (cache.has(k)) return cache.get(k); let m, o = {};
  if (/^casa\d/.test(nome)) { m = pbr('fachada'); const c = H.casas.find(x => x[0] === nome)[1]; m.color.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); o.gasto = 'fachada'; }
  else if (H.mats[nome]) { const i = H.mats[nome]; m = new THREE.MeshStandardMaterial({ map: i.a ? tex(nome) : null, normalMap: i.n ? tex(nome + '_n', false) : null, roughnessMap: i.o ? tex(nome + '_o', false) : null, metalnessMap: i.o ? tex(nome + '_o', false) : null, roughness: i.o ? 1 : i.r, metalness: i.o ? .9 : i.m }); m.normalScale.set(1, -1); if (!i.a) m.color.setRGB(...i.c); if (i.al !== 'OPAQUE') { m.alphaTest = .45; m.side = THREE.DoubleSide; } if (/^m_/.test(nome)) m.metalness = .35; if (/confessionario/.test(nome)) m.color.setRGB(1.45, 1.05, .84); if (/retabulo|altar_lateral|pulpito/.test(nome)) m.color.setRGB(1.05, .92, .84); }
  else if (LISO[nome]) { const [c, r, mt] = LISO[nome]; m = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt, side: /folha|petala/.test(nome) ? THREE.DoubleSide : THREE.FrontSide }); if (nome === 'agua') { m.transparent = true; m.opacity = .72; } }
  else if (/^(papeis|viasacra|relogio)$/.test(nome)) m = new THREE.MeshStandardMaterial({ map: tex(nome, true, false), roughness: nome === 'viasacra' ? .35 : .8 });
  else if (nome === 'renda') m = new THREE.MeshStandardMaterial({ map: tex('renda'), alphaTest: .4, side: THREE.DoubleSide, roughness: .95 });
  else if (nome === 'vidro') m = new THREE.MeshStandardMaterial({ color: '#cfd6d2', roughness: .06, metalness: 0, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  else if (nome === 'lampada') { m = new THREE.MeshBasicMaterial({ color: '#fff' }); S[sala].bulbo ||= []; S[sala].bulbo.push(m); cache.set(k, m); return m; }
  else { m = pbr(nome); if (nome === 'linho') m.side = THREE.DoubleSide; if (nome === 'forro') m.normalScale.multiplyScalar(.8); }
  if (m.userData.g) o.gasto = m.userData.g; if (nome === 'piso') o.brilho = 1; luzMat(m, sala, modo, esc, o); m.shadowSide = THREE.DoubleSide; cache.set(k, m); return m;
}
// vidro: aceso pelo céu quando visto de dentro; escuro e refletindo quando visto de fora
export function vidro(tipo, sala, v) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: tipo === 'fosco' ? null : tex(tipo, false, false) }, uDia: dia, L: S[sala].L, n: { value: v.e === 'x' ? new THREE.Vector3(v.sg, 0, 0) : new THREE.Vector3(0, 0, v.sg) }, k: { value: (v.e === 'x' ? v.sg < 0 : v.sg > 0) ? .50 : .30 } },
    vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec3 uDia,n;uniform float L,k;varying vec2 u;varying vec3 w;void main(){vec3 c=${tipo === 'fosco' ? 'vec3(.62,.66,.62)*(.94+.06*sin(w.y*83.)*sin((w.x+w.z)*79.))*1.5' : 'texture2D(t,u).rgb;c*=c'};vec3 e=normalize(cameraPosition-w);float d=dot(e,n);vec3 r=d<0.?c*k*uDia*vec3(1.05,1.,.92):c*(.05*uDia+L*.30*vec3(1.,.62,.32))+(.05+.5*pow(1.-d,4.))*vec3(.62,.66,.72)*uDia;gl_FragColor=vec4(r,1.);}` });
}
