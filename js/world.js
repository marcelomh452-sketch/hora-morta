// Casa: iluminação assada, móveis, portas, janelas, objetos dinâmicos e colisão
import { THREE, scene, camera, unpack, getBuf, tex, damp, lerp, clamp, rand, smooth, Q, viva } from './core.js';
import * as A from './audio.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
const D = Math.PI / 180;
export const W = { rooms: {}, doors: {}, dyn: {}, col: [], lamps: [], flash: { value: 0 }, wind: { value: 0 }, time: { value: 0 }, H: 3.1, crosses: [], flames: [], decals: {} };
export let flash, amb;
const RN = ['sala', 'corr', 'coz', 'hosp', 'pais', 'avo', 'capela', 'livia', 'ext'];
// luz por sala: a = lâmpadas, b = lua, com piscadas
for (const r of RN) W.rooms[r] = { u: { value: new THREE.Vector4(1, 1, .0012, 1) }, a: 1, b: .5, cur: 1, fl: 0, lamp: { value: new THREE.Vector3() }, lampC: { value: new THREE.Color(0) }, b0: { value: new THREE.Vector3(-9, 0, 4) }, b1: { value: new THREE.Vector3(9, 6, 30) }, bc: { value: new THREE.Vector3(0, 1.3, 11.6) }, sk: 0, groups: [] };
let lmA, lmB, sA = 1, sB = 1;
const FB = THREE.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0').replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = vec3(0.);').replace('( NUM_HEMI_LIGHTS > 0 )', '0');
// reflexo do próprio cômodo (caixa corrigida) e luz com relevo e sombra de gente
const EP = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/return PI \* envMapColor\.rgb \* envMapIntensity;/, 'return vec3(0.);').replace(/reflectVec = transformDirectionByInverseViewMatrix\( reflectVec, viewMatrix \);/, 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );{vec3 t1=(uB0-vWp)/reflectVec,t2=(uB1-vWp)/reflectVec,tm=max(t1,t2);float t=max(0.,min(min(tm.x,tm.y),tm.z));reflectVec=normalize(vWp+reflectVec*t-uBC);}').replace(/return envMapColor\.rgb \* envMapIntensity;/, 'return envMapColor.rgb*envMapIntensity*gOc;');
export const SH = { m: { value: new THREE.Matrix4() }, t: { value: null }, k: { value: 0 }, room: null }, fb = { value: new THREE.Vector4() };
// papel em tiras: cada rolo cai num ponto diferente, então a parede não se repete
const TIRAS = 'vec2 gX=dFdx(vMapUv),gY=dFdy(vMapUv),uvT=vMapUv;{float c=floor(vMapUv.x*3.);float h=fract(sin(c*91.7+floor(vWp.x*.13+40.)*3.1)*4375.5);uvT.x+=floor(h*3.)/3.;}diffuseColor*=textureGrad(map,uvT,gX,gY);';
W.base = [];
function bakeMat(m, room, shell, gl = .12) {
  const R = W.rooms[room], E = Q.tier > 0 && !Q.leve && shell !== 'x'; if (E) { m.envMap = W.env0; W.base.push([m, room]); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uR: R.u, uL: R.lamp, uLC: R.lampC, uF: W.flash, lmA: { value: lmA }, lmB: { value: lmB }, uS: { value: new THREE.Vector2(sA, sB) }, uB0: R.b0, uB1: R.b1, uBC: R.bc, uSV: SH.m, uSM: SH.t, uFB: fb });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + (shell ? 'attribute vec2 uv1;varying vec2 vLm;' : 'attribute vec4 colA,colB;varying vec3 vA,vB;')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;' + (shell ? 'vLm=uv1;' : 'vA=colA.rgb;vB=colB.rgb;'));
    if (m.userData.tiras) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', TIRAS).replace('#include <normal_fragment_maps>', 'vec3 mapN=textureGrad(normalMap,uvT,gX,gY).xyz*2.-1.;mapN.xy*=normalScale;normal=normalize(tbn*mapN);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uR,uFB;uniform vec3 uL,uLC,uB0,uB1,uBC;uniform float uF;uniform vec2 uS;uniform mat4 uSV;uniform highp sampler2D uSM;varying vec3 vWp;float gOc=0.;float dL(vec2 u){float z=texture2D(uSM,u).r;return .9/(9.-z*8.9);}' + (shell ? 'uniform sampler2D lmA,lmB;varying vec2 vLm;' : 'varying vec3 vA,vB;'))
      .replace('#include <envmap_physical_pars_fragment>', EP)
      .replace('#include <lights_fragment_begin>', FB + `
      {vec3 a_=${shell ? 'texture2D(lmA,vLm).rgb' : 'vA'},b_=${shell ? 'texture2D(lmB,vLm).rgb' : 'vB'};a_=a_*a_*uS.x;b_=b_*b_*uS.y*(uR.y+uF*26.)${shell === 'w' ? '*.12' : ''};
      vec3 wl_=uL-vWp;float d_=dot(wl_,wl_);vec3 l_=normalize((viewMatrix*vec4(wl_,0.)).xyz);
      float g0_=max(dot(nonPerturbedNormal,l_),0.),g1_=max(dot(geometryNormal,l_),0.);a_*=mix(1.,clamp((g1_+.10)/(g0_+.10),0.,2.6),.85*smoothstep(.0,.12,g0_));
      float sh_=1.;if(uR.w>.01){vec4 q=uSV*vec4(vWp,1.);if(q.w>.1){vec3 c=q.xyz/q.w*.5+.5;vec2 e=abs(c.xy-.5);if(max(e.x,e.y)<.5){float n_=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283,bk=0.,nb=0.;for(int i=0;i<${Q.leve ? 3 : 6};i++){float a=n_+float(i)*2.4,r=.007+${Q.leve ? '.010' : '.0045'}*float(i);float z=dL(c.xy+vec2(cos(a),sin(a))*r);if(z<q.w-.03){bk+=z;nb+=1.;}}
        if(nb>0.){bk/=nb;float rd=clamp((q.w-bk)/bk*.03,.0015,.035),o=0.;for(int i=0;i<${Q.leve ? 5 : 10};i++){float a=n_+float(i)*2.4,r=rd*sqrt((float(i)+.5)/${Q.leve ? '5.' : '10.'});o+=step(q.w-.03,dL(c.xy+vec2(cos(a),sin(a))*r));}sh_=mix(1.,o/${Q.leve ? '5.' : '10.'},uR.w*(1.-smoothstep(.40,.5,max(e.x,e.y))));}}}}
      a_*=mix(.22,1.,sh_);a_=a_/(1.+a_*.8)*uR.x;gOc=clamp(dot(a_+b_,vec3(1.6)),0.03,1.)*(uR.x*.36+uR.y*.03);
      irradiance+=(a_+b_)*3.14159+vec3(.55,.75,1.)*uR.z;
      vec3 fb_=uFB.xyz-vWp;float fd_=dot(fb_,fb_);irradiance+=vec3(1.,.84,.64)*uFB.w*(.3+.7*max(0.,dot(geometryNormal,normalize((viewMatrix*vec4(fb_,0.)).xyz))))/(.7+fd_);
      reflectedLight.directSpecular+=g1_*sh_*BRDF_GGX(l_,geometryViewDir,geometryNormal,material)*uLC*uR.x*min(3.,dot(a_,vec3(8.)))/(d_*.35+1.)*${gl.toFixed(2)};}`);
  };
  m.customProgramCacheKey = () => 'bake' + (shell || 0) + gl + E + !!m.userData.tiras; return m;
}
// fotografa cada cômodo aceso para os reflexos
export function initProbes(r) { const g = new THREE.PMREMGenerator(r), s = new THREE.Scene(); s.background = new THREE.Color(0); W.pm = g; W.env0 = g.fromScene(s, 0, .1, 10, { size: 128 }).texture; }
export function probes(chars) {
  if (!W.base.length) return; const V = [], bg = scene.background; W.showAll = true; lastVis = ''; for (const k in chars) { V.push([chars[k].root, chars[k].root.visible]); chars[k].root.visible = false; } setRoom('*', 1, .5); for (const r of RN) W.rooms[r].cur = 1; flash.intensity = 0; updateWorld(.001, 1, camera.position, false); for (const r of RN) W.rooms[r].u.value.set(2.4, 1.5, .002, 0); const au = W.pm._r;
  const env = {}; for (const r of RN) { const c = W.rooms[r].bc.value; env[r] = W.pm.fromScene(scene, 0, .06, 40, { size: 128, position: c }).texture; } for (const [m, r] of W.base) m.envMap = env[r]; for (const [o, v] of V) o.visible = v; W.showAll = false; lastVis = ''; scene.background = bg;
}
// sombra das pessoas pela lâmpada do cômodo
const sCam = new THREE.PerspectiveCamera(70, 1, .1, 9), sMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), sP = new THREE.Vector3(); sCam.layers.set(6); let sRT;
let sAlt = 0;
export function personShadow(r, chars) {
  if (viva.gente && viva.meia && SH.lamp && SH.t.value && (sAlt ^= 1)) return;
  for (const n of RN) W.rooms[n].sk = 0; SH.lamp = null; SH.k.value = 0; if (!Q.tier || !viva.gente) return; let c = null, bd = 60; const cam = camera.position; for (const k in chars) { const q = chars[k]; if (!q.root.visible || q.oculto || k === 'vulto') continue; const d = q.root.position.distanceToSquared(cam); if (d < bd) { bd = d; c = q; } } if (!c) return;
  const p = c.root.position, rn = roomAt(p.x, p.z), R = W.rooms[rn]; if (R.cur * R.f < .05 || !R.lampC.value.r) return; let n = 0; sP.set(0, 0, 0); let far2 = 0; for (const k in chars) { const q = chars[k].root; if (q.visible && !chars[k].oculto && k !== 'vulto' && roomAt(q.position.x, q.position.z) === rn) { n++; sP.x += q.position.x; sP.z += q.position.z; } } sP.multiplyScalar(1 / n); if (n > 1) for (const k in chars) { const q = chars[k].root; if (q.visible) far2 = Math.max(far2, Math.hypot(q.position.x - sP.x, q.position.z - sP.z)); }
  sP.y = p.y > 1.5 ? 2.2 : .85; const L = R.lamp.value, d = Math.max(.5, L.distanceTo(sP)); sCam.position.copy(L); sCam.up.set(0, 1, 0); if (Math.hypot(L.x - sP.x, L.z - sP.z) < .3) sCam.up.set(0, 0, 1); sCam.lookAt(sP); sCam.fov = Math.min(125, 2 * Math.atan((1.25 + far2) / d) / D); sCam.updateProjectionMatrix(); sCam.updateMatrixWorld();
  if (!sRT) { const S = Q.tier > 1 && !Q.leve ? 1024 : 512; sRT = new THREE.WebGLRenderTarget(S, S); sRT.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); SH.t.value = sRT.depthTexture; }
  const o = r.getRenderTarget(), au = r.shadowMap.autoUpdate, bg = scene.background; r.shadowMap.autoUpdate = false; scene.background = null; scene.overrideMaterial = sMat; SH.t.value = null; r.setRenderTarget(sRT); r.clear(); r.render(scene, sCam); scene.overrideMaterial = null; scene.background = bg; r.setRenderTarget(o); r.shadowMap.autoUpdate = au; SH.lamp = L; SH.k.value = 1; SH.t.value = sRT.depthTexture; SH.m.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse); R.sk = 1;
}
const REP = { panel: .5 };
const mats = {};
function shellMat(name, room) {
  const k = name + '|' + room; if (mats[k]) return mats[k]; const n = { stone: 'ext' }[name] || name;
  const t = x => { const q = tex('s_' + n + x, x === ''); if (REP[n]) q.repeat.setScalar(REP[n]); return q; };
  const m = new THREE.MeshStandardMaterial({ map: t(''), normalMap: t('_n'), roughnessMap: t('_o'), roughness: 1, metalness: 0, side: name === 'curtain' || name === 'sheet' ? THREE.DoubleSide : THREE.FrontSide });
  m.userData.tiras = n === 'wallA' || n === 'wallF'; if (name === 'stone') { m.color.setRGB(.34, .33, .30); m.roughness = .8; } if (/floor/.test(n)) { m.roughness = 1; m.normalScale.setScalar(.9); } if (n === 'panel' || n === 'wood') m.roughness = .85; if (n === 'wtile') m.roughness = .6; if (n === 'curtain' || n === 'sheet' || n === 'rug') { m.roughnessMap = null; m.roughness = .95; if (n === 'rug') m.color.setRGB(.62, .60, .58); }
  return mats[k] = m;
}
function propMat(key, info, room, dyn) {
  const k = key + '|' + (dyn ? '*' : room); if (mats[k]) return mats[k];
  const o = info.o ? tex(`p_${key}_o`, false) : null;
  const m = new THREE.MeshStandardMaterial({ map: info.a ? tex('p_' + key) : null, normalMap: info.n ? tex(`p_${key}_n`, false) : null, roughnessMap: o, metalnessMap: o, roughness: o ? 1 : info.r, metalness: o ? .85 : info.m, side: THREE.FrontSide });
  if (!info.a) m.color.setRGB(...info.c.slice(0, 3)); if (info.al === 'BLEND' || info.tr) { m.transparent = true; m.opacity = .28; m.roughness = .08; m.depthWrite = false; } else if (info.al === 'MASK') m.alphaTest = .4;
  if (/rubber_boots/.test(key)) m.color.setRGB(.30, .22, .20);
  if (/chair_01_/.test(key)) m.color.setRGB(.62, .55, .45);
  return mats[k] = dyn ? m : bakeMat(m, room, false);
}
export async function loadWorld() {
  const [cb, pb, jb] = await Promise.all([getBuf('m/casa.glb'), getBuf('m/props.glb'), getBuf('m/jardim.glb')]); W.jardim = unpack(jb).meshes;
  const H = unpack(cb), P = unpack(pb); sA = H.sA; sB = H.sB; lmA = tex('lmA', false, false); lmB = tex('lmB', false, false); for (const t of [lmA, lmB]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; }
  W.col = H.col.map(c => ({ x0: c[0], x1: c[1], z0: c[2], z1: c[3], r: c[4], id: c[5] || '', on: true })); W.bounds = H.rooms; W.H = H.H; for (const r in H.rooms) { const b = H.rooms[r], q = W.rooms[r]; q.b0.value.set(b[0], 0, b[2]); q.b1.value.set(b[1], H.H, b[3]); q.bc.value.set((b[0] + b[1]) / 2, 1.45, (b[2] + b[3]) / 2); } W.rooms.livia.bc.value.z += 1.2; W.rooms.sala.bc.value.set(-.9, 1.4, 6.0);
  for (const m of H.meshes) {
    const g = m.geo; let mat, me;
    if (m.t === 'shell') mat = bakeMat(shellMat(m.mat, m.room), m.room, m.mat === 'wood' ? 'w' : true, /floor/.test(m.mat) ? .20 : m.mat === 'tile' || m.mat === 'tile2' ? .22 : m.mat === 'wtile' ? .3 : .07);
    else if (m.t === 'soft') mat = bakeMat(shellMat(m.mat, m.room), m.room, false, .01);
    else mat = propMat(m.mat, H.mats[m.mat], m.room, !!m.id);
    me = new THREE.Mesh(g, mat); me.receiveShadow = true; me.castShadow = m.t !== 'shell' || m.mat === 'wood' ? !mat.transparent : false; if (m.t === 'shell' && m.mat !== 'wood') { me.castShadow = true; mat.shadowSide = THREE.DoubleSide; }
    if (m.id && m.at) {
      const o = W.dyn[m.id] ||= Object.assign(new THREE.Group(), { name: m.id }); if (!o.parent) { o.position.set(...m.at); scene.add(o); o.userData = { home: o.position.clone(), room: m.room, vel: null }; W.rooms[m.room].groups.push(o); }
      if (m.piv) { const p = new THREE.Group(); const S = [.95, .82, .85]; p.position.set(m.piv[0] * S[0], m.piv[1] * S[1], m.piv[2] * S[2]); me.position.copy(p.position).negate(); p.add(me); o.add(p); (o.userData.parts ||= []).push(p); }
      else o.add(me);
    } else { scene.add(me); me.userData.casca = m.t !== 'prop' || /Chandelier/.test(m.src || m.mat || ''); W.rooms[m.room].groups.push(me); }
  }
  for (const l of H.lamps) W.lamps.push({ r: l[0], p: new THREE.Vector3(l[1], l[2], l[3]), e: l[4] });
  for (const r of RN) { const l = W.lamps.filter(q => q.r === r).sort((a, b) => b.e - a.e)[0]; if (l) { W.rooms[r].lamp.value.copy(l.p); W.rooms[r].lampC.value.setRGB(1, .62, .3).multiplyScalar(Math.min(6, l.e * .3)); } }
  W.props = {}; for (const m of P.meshes) W.props[m.name] = m.geo;
  lights(); doors(H.doors); windows(H.wins); outside(); crucifixes(); candles(); mirror(); portrait(); bulbs(); decals(); bed();
}
// ---------- luzes dinâmicas ----------
const pool = [];
function lights() {
  amb = new THREE.HemisphereLight(0xffffff, 0x3a2c22, .01); scene.add(amb);
  for (let i = 0; i < 3; i++) { const p = new THREE.PointLight(0xffb06c, 0, 9, 1.7); pool.push(p); scene.add(p); }
  W.key = new THREE.PointLight(0xffeedd, 0, 3.2, 1.2); scene.add(W.key);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [a, v] of [[0, 255], [.16, 250], [.3, 205], [.42, 165], [.5, 150], [.56, 95], [.72, 46], [.9, 14], [1, 0]]) g.addColorStop(a, `rgb(${v},${v},${v})`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.globalAlpha = .025; for (let i = 0; i < 26; i++) { x.beginPath(); x.strokeStyle = i % 2 ? '#fff' : '#000'; x.lineWidth = rand(1, 4); x.arc(128 + rand(-6, 6), 128 + rand(-6, 6), rand(8, 110), rand(6), rand(6) + 3); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  flash = new THREE.SpotLight(0xfff0d2, 0, 26, .62, .55, 1.35); flash.map = t; flash.castShadow = true; const s = Q.leve ? 768 : [512, 1024, 1536][Q.tier]; flash.shadow.mapSize.set(s, s); flash.shadow.camera.near = .12; flash.shadow.camera.far = 22; flash.shadow.bias = -.0004; flash.shadow.normalBias = .018; flash.shadow.radius = 2.5; scene.add(flash, flash.target);
}
W.solta = (id, v) => { const o = W.dyn[id], g = W.rooms.corr.groups, i = g.indexOf(o); if (v && i < 0) g.push(o); if (!v && i >= 0) g.splice(i, 1); W.col.forEach(c => { if (c.id === id) c.on = !v; }); W.sujo = 1; };
const FO = { sala: .56, coz: .52, corr: .92, pais: .9 };
export const setRoom = (r, a, b) => { for (const n of r === '*' ? RN : [].concat(r)) { const R = W.rooms[n]; if (a !== undefined) R.a = a; if (b !== undefined) R.b = b; } };
export const flicker = (r, k) => { for (const n of r === '*' ? RN : [].concat(r)) W.rooms[n].fl = k; };
export function roomAt(x, z) { if (z > 10.1) return 'ext'; for (const r in W.bounds) { const b = W.bounds[r]; if (x > b[0] - .1 && x < b[1] + .1 && z > b[2] - .1 && z < b[3] + .1) return r; } return 'corr'; }
// ---------- portas ----------
const mk = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
function doors(L) {
  const wood = new THREE.MeshStandardMaterial({ map: tex('s_panel'), normalMap: tex('s_panel_n', false), roughnessMap: tex('s_panel_o', false), roughness: .8, color: 0xc9b8a8 }), side = new THREE.MeshStandardMaterial({ map: tex('s_wood'), roughness: .8 }), brass = new THREE.MeshStandardMaterial({ color: 0x8a6a34, metalness: .9, roughness: .38 });
  for (const [n, r, s, c, w, h] of L) {
    const b = W.bounds[r], g = new THREE.Group(), ax = s === 'N' || s === 'S', wall = { N: b[2], S: b[3], W: b[0], E: b[1] }[s] + { N: -1, S: 1, W: -1, E: 1 }[s] * .08;
    const geo = new THREE.BoxGeometry(w - .012, h - .012, .045), uv = geo.attributes.uv, nr = geo.attributes.normal; for (let i = 0; i < uv.count; i++) Math.abs(nr.getZ(i)) > .5 ? uv.setXY(i, uv.getX(i) * .4, uv.getY(i) * 1) : uv.setXY(i, uv.getX(i) * .1, uv.getY(i));
    const leaf = mk(geo, [side, side, side, side, wood, wood], (w - .012) / 2, h / 2, 0); g.add(leaf);
    for (const z of [.04, -.04]) { g.add(mk(new THREE.SphereGeometry(.028, 14, 10), brass, w - .08, 1.02, z * 1.45)); g.add(mk(new THREE.CylinderGeometry(.03, .033, .012, 16).rotateX(Math.PI / 2), brass, w - .08, 1.02, z * .72)); g.add(mk(new THREE.BoxGeometry(.045, .17, .006), brass, w - .08, .97, z * .62)); } for (const o of g.children) if (o !== leaf) o.castShadow = false;
    // dobradiça no lado esquerdo visto de dentro do quarto; abre para dentro
    const rot = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 }[s]; g.rotation.y = rot; const hx = -w / 2; g.position.set(ax ? c + hx * Math.cos(rot) : wall, 0, ax ? wall : c - hx * Math.sin(rot)); scene.add(g);
    const d = { n, r, g, base: rot, w, h, open: 0, target: 0, sp: 2.2, locked: false, sign: -1, pos: new THREE.Vector3(ax ? c : wall, 1.1, ax ? wall : c), ax, col: ax ? { x0: c - w / 2, x1: c + w / 2, z0: wall - .1, z1: wall + .1 } : { x0: wall - .1, x1: wall + .1, z0: c - w / 2, z1: c + w / 2 } }; d.col.on = true; d.col.door = n; W.col.push(d.col); W.doors[n] = d; for (const q of [r, 'corr']) W.rooms[q].groups.push(g);
  }
}
export function door(n, open, { sp = 2.2, snd = true, slam } = {}) { const d = W.doors[n]; if (!d) return; if (snd && Math.abs(d.target - open) > .02) { if (slam) d.slam = 1; else if (open > d.target) { A.sfx('porta_abre', { pos: d.pos, vol: .7 }); A.sfx('range', { pos: d.pos, vol: sp < 1 ? 1 : .55, rate: clamp(sp / 2, .55, 1.15) }); } else if (sp > 5) d.slam = 1; else d.shut = 1; } d.target = open; d.sp = slam ? 13 : sp; }
// ---------- janelas ----------
function windows(L) {
  const m = new THREE.ShaderMaterial({ uniforms: { t: W.time, f: W.flash, a: { value: tex('arv1') }, b: { value: tex('arv2') } }, vertexShader: 'varying vec2 v;varying vec3 w,n;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec2 v;varying vec3 w,n;uniform float t,f;uniform sampler2D a,b;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){vec3 d=normalize(w-cameraPosition);vec2 q=vec2(atan(d.x,d.z)*1.6,d.y*1.25);
    vec2 g=v*vec2(26.,5.);g.y+=t*(1.2+h(vec2(floor(g.x),1.))*1.6);float dr=smoothstep(.93,1.,h(floor(g)))*smoothstep(.5,.0,abs(fract(g.x)-.5))*(1.-fract(g.y));q.x+=dr*.05;
    vec3 c=mix(vec3(.006,.009,.014),vec3(.0015,.002,.003),smoothstep(-.1,.8,q.y));c+=vec3(.30,.40,.55)*f*(.7+.3*h(floor(q*3.)));float tr=max(texture2D(a,vec2(fract(q.x*.8),.62-q.y*.7)).a,texture2D(b,vec2(fract(q.x*.55+.4),.7-q.y*.6)).a);c=mix(c,vec3(.0006),tr*step(-.55,q.y)*.95);c+=dr*(vec3(.012)+f*.4);float fr=pow(1.-abs(dot(d,n)),4.);c+=fr*.004;gl_FragColor=vec4(c,1.);}` });
  W.wins = []; for (const [r, s, c, w, ox, oz] of L) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.4), m), n = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[s]; p.rotation.y = Math.atan2(n[0], n[1]); p.position.set(s === 'N' || s === 'S' ? c : ox - n[0] * .13, 1.65, s === 'N' || s === 'S' ? oz - n[1] * .13 : c); scene.add(p); W.rooms[r].groups.push(p); W.wins.push({ r, p: p.position.clone(), n }); }
}
// ---------- quintal ----------
// barro com poças no meio, terra e mato dos lados
function chao() {
  const m = new THREE.MeshStandardMaterial({ map: tex('s_mud'), normalMap: tex('s_mud_n', false), roughnessMap: tex('s_mud_o', false), roughness: 1, normalScale: new THREE.Vector2(1.5, 1.5) });
  m.onBeforeCompile = s => { s.uniforms.mE = { value: tex('s_erva') }; s.uniforms.nE = { value: tex('s_erva_n', false) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform sampler2D mE,nE;float gE,gP;').replace('#include <map_fragment>', '{float v=texture2D(mE,vG.xz*.07).g*2.2+texture2D(mE,vG.xz*.31+.3).g;gE=smoothstep(.75,1.55,abs(vG.x+sin(vG.z*.55)*.22)+(v-.62)*.9);vec4 a=texture2D(map,vMapUv),b=texture2D(mE,vG.xz*.43);gP=(1.-gE)*smoothstep(.20,.10,texture2D(roughnessMap,vMapUv).g);a.rgb*=mix(1.,.45,gP);diffuseColor*=mix(a,b,gE);diffuseColor.rgb*=(.75+.5*texture2D(mE,vG.xz*.11).g)*mix(1.,1.7,gE);}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(max(.09,texture2D(roughnessMap,vRoughnessMapUv).g*.85),.82,gE);').replace('#include <normal_fragment_maps>', 'vec3 mN=mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(nE,vG.xz*.43).xyz,gE)*2.-1.;mN.xy*=normalScale;normal=normalize(tbn*mN);'); }; return m;
}
function telhado(add) { // telha de barro de verdade: capa e bica, fiada por fiada
  const cols = 62, rows = 17, wx = 14.6, z0 = 13.72, z1 = 4.4, y0 = 3.02, y1 = 6.1, pos = [], nor = [], uv = [], ix = [], sg = 6, dx = wx / cols, L = Math.hypot(z1 - z0, y1 - y0), dl = L / rows, uz = (z1 - z0) / L, uy = (y1 - y0) / L, nz = -uy * -1, ny = -uz;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const cx = -wx / 2 + (c + .5) * dx + rand(-.012, .012), l0 = r * dl - .04, l1 = (r + 1) * dl + .02, tl = rand(-.012, .012), sk = Math.random() < .03 ? rand(-.09, .09) : 0, b = pos.length / 3, u0 = rand(1), v0 = rand(1); for (const [l, e, w] of [[l0, .034 + tl, 1], [l1, .004, .84]]) for (let k = 0; k <= sg; k++) { const a = k / sg * Math.PI, h = Math.sin(a) * .062 + e, x = cx + Math.cos(a) * dx * .60 * w + sk * (l - l0); pos.push(x, y0 + uy * l + ny * h, z0 + uz * l + nz * h); const q = Math.sin(a); nor.push(Math.cos(a), ny * q, nz * q); uv.push(u0 + k / sg * .16, v0 + (l - l0) * .55); } for (let k = 0; k < sg; k++) ix.push(b + k, b + k + 1, b + k + sg + 1, b + k + 1, b + k + sg + 2, b + k + sg + 1); if (r === 0) { const b2 = pos.length / 3; for (let k = 0; k <= sg; k++) { const a = k / sg * Math.PI; for (const o of [0, .018]) { pos.push(cx + Math.cos(a) * dx * (.60 - o * 2.4), y0 + ny * (Math.sin(a) * .062 + .034 + tl - o), z0 + uz * l0 + nz * (Math.sin(a) * .062 + .034 - o)); nor.push(0, .2, 1); uv.push(u0 + k / sg * .16, v0 + o); } } for (let k = 0; k < sg; k++) { const q = b2 + k * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.MeshStandardMaterial({ map: tex('s_telha'), normalMap: tex('s_telha_n', false), roughness: .62, side: THREE.DoubleSide }); add(mk(g, m)); const u = mk(new THREE.PlaneGeometry(wx, L), new THREE.MeshStandardMaterial({ color: 0x0a0807, side: THREE.DoubleSide }), 0, (y0 + y1) / 2 - .03, (z0 + z1) / 2); u.rotation.x = -Math.PI / 2 + Math.atan2(y1 - y0, z0 - z1); add(u);
}
function ceu(add) { // noite de chuva: nuvens com lua atrás
  const m = W.ceu = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: W.time, f: W.flash }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform float t,f;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,.02);vec2 p=v.xz/(y+.22)*1.5+t*.012;float c=fb(p+fb(p*1.7)*.7),e=fb(p*2.3-t*.01);float a=smoothstep(.25,.85,c);vec3 m=normalize(vec3(-.32,.42,-.85));float g=max(0.,dot(v,m));vec3 k=mix(vec3(.010,.014,.021),vec3(.0022,.003,.005),a);k+=vec3(.10,.125,.15)*pow(g,26.)*(1.-a*.75)*(.4+e);k+=vec3(.55,.60,.62)*smoothstep(.9991,.9995,g)*smoothstep(.62,.35,c)*.9;k*=smoothstep(-.02,.22,v.y)*.75+.25;k+=f*vec3(.34,.42,.55)*(.25+1.1*pow(c,2.))*(.4+pow(max(0.,dot(v,normalize(vec3(.5,.3,-.7)))),3.)*1.6);gl_FragColor=vec4(k,1.);}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = -5; add(o);
}
function plantas(add) {
  const J = W.jardim, cut = {}; const mat = n => cut[n] ||= (() => { const t = tex('j_' + n), k = !/rock|branch/.test(n); const m = new THREE.MeshStandardMaterial({ map: t, normalMap: tex('j_' + n + '_n', false), roughness: k ? .48 : .75, side: THREE.DoubleSide, alphaTest: k ? .42 : 0, alphaToCoverage: k, color: k ? 0xf2ecd0 : 0x9a948c }); if (k) { m.onBeforeCompile = s => { s.uniforms.uT = W.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;float k=position.y*position.y*3.;transformed.x+=(sin(uT*1.9+o.x*1.3+o.z*.7)*.06+sin(uT*5.3+o.z*3.)*.02+.04)*k;transformed.z+=cos(uT*1.5+o.x)*.04*k;}').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,vec3(0.,1.,0.),.55));'); }; } return m; })();
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), c = new THREE.Color(), f = Q.leve ? .095 : [.28, .5, 1][Q.tier];
  const semeia = (re, N, s0, s1, x0, x1, z0, z1, dim = 1) => { const L = J.filter(m => re.test(m.name)); for (const m of L) { const n = Math.ceil(N * f / L.length), I = new THREE.InstancedMesh(m.geo, mat(m.mat), n); for (let i = 0; i < n; i++) { const sd = Math.random() < .5 ? -1 : 1, x = sd * (x0 + Math.pow(Math.random(), 1.5) * (x1 - x0)), z = rand(z0, z1), k = rand(s0, s1); M.compose(v.set(x, -.53, z), q.setFromEuler(e.set(rand(-.12, .12), rand(6.28), rand(-.12, .12))), s3.set(k, k * rand(.85, 1.25), k)); I.setMatrixAt(i, M); const d = rand(.55, 1.1) * dim; I.setColorAt(i, c.setRGB(d * rand(.9, 1.15), d, d * rand(.6, .9))); } I.receiveShadow = true; I.frustumCulled = false; I.userData.n = n; (W.mato ||= []).push(I); add(I); } };
  semeia(/^grass/, 2300, 1.0, 2.3, .95, 4.6, 13.7, 34); semeia(/^grass/, 420, 2.2, 3.6, 2.8, 9, 14, 36, .8); semeia(/^weed/, 90, 1.6, 3.4, 1.5, 5.5, 14, 33); semeia(/^nettle/, 60, 2.6, 5, 2.4, 6, 13.9, 34, .8); semeia(/^rock/, 60, .5, 1.6, .7, 4, 14, 33); semeia(/^dry/, 22, .7, 1.2, 1.3, 4.5, 14.5, 32);
}
function arvoredo(add) { const ms = [0, 1, 2].map(i => new THREE.MeshStandardMaterial({ map: tex('arv' + i, true, false), alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .9, color: 0x8a8f86 }));
  const poe = (x, z, i, h, fl) => { const g = new THREE.PlaneGeometry(h, h), u = g.attributes.uv, n = g.attributes.normal; for (let k = 0; k < 4; k++) { u.setY(k, 1 - u.getY(k)); n.setXYZ(k, g.attributes.position.getX(k) * .06, .55, .8); } const o = new THREE.Mesh(g, ms[i]); o.position.set(x, h / 2 - .62, z); o.rotation.y = Math.atan2(0 - x, 26 - z) * .55; if (fl) o.scale.x = -1; add(o); };
  for (const a of [[-6.4, 19, 2, 7.5, 0], [6.2, 22.5, 2, 8.2, 1], [-7.2, 25.5, 1, 7.6, 1], [7.8, 16.6, 1, 7.0, 0], [-9.5, 15.5, 0, 14, 0], [10.5, 12.8, 0, 15, 1], [6.6, 30, 1, 7, 0], [-6.6, 32, 2, 8, 1]]) poe(...a);
  for (let i = 0; i < (Q.leve ? 12 : 26); i++) { const s = i % 2 ? 1 : -1; poe(s * rand(10, 26), rand(-6, 40), Math.random() < .6 ? 0 : 1, rand(12, 21), Math.random() < .5); } for (let i = 0; i < 9; i++) poe(-26 + i * 6.5 + rand(-2, 2), rand(-30, -20), i % 2, rand(17, 24), i % 3 === 0); for (let i = 0; i < (Q.leve ? 0 : 12); i++) poe(-20 + i * 3.6, rand(37, 44), i % 3, rand(9, 15), i % 2); }
function outside() {
  const E = W.rooms.ext.groups, add = o => { scene.add(o); E.push(o); return o; }; ceu(add);
  const g = new THREE.PlaneGeometry(90, 60, 120, 80).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 43.2, l = smooth(1.2, 4, Math.abs(x)); p.setY(i, (Math.sin(x * .7) * Math.cos(z * .9) * .13 + Math.sin(x * 2.1 + z) * .04 + .05) * l - .5 - .035 * (1 - smooth(.15, .55, Math.abs(Math.abs(x + Math.sin(z * .55) * .2) - .55))) * (z > 14.3 ? 1 : 0)); uv.setXY(i, x / 2.6, z / 2.6); } g.computeVertexNormals(); add(mk(g, chao(), 0, 0, 43.2));
  const st = new THREE.MeshStandardMaterial({ map: tex('s_ext'), normalMap: tex('s_ext_n', false), roughness: .42, color: 0x6a665e }); for (let i = 0; i < 13; i++) { const g = new THREE.IcosahedronGeometry(.34, 2), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), y = a.getY(k), z = a.getZ(k), n = 1 + .13 * Math.sin(x * 11 + i * 3) + .10 * Math.cos(z * 9 + i); a.setXYZ(k, x * n * rand(.99, 1.01), clamp(y * .42, -.1, .055 + .008 * Math.sin(x * 23)), z * n * .82); } g.computeVertexNormals(); const s = mk(g, st, (i % 2 ? .30 : -.28) + rand(-.1, .1), -.50, 14.9 + i * 1.12); s.rotation.y = rand(6); s.scale.setScalar(rand(.8, 1.15)); add(s); }
  const fm = new THREE.MeshStandardMaterial({ map: tex('s_deck'), normalMap: tex('s_deck_n', false), roughness: .7, color: 0x776c60 }); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(rand(.045, .055), rand(.055, .07), 1.35, 7), f = mk(g, fm, s * 2.6 + rand(-.03, .03), .08, 14.5 + i * 2.05); f.rotation.set(rand(-.06, .06), rand(6), rand(-.09, .09)); add(f); } for (const y of [.12, .38, .62]) { const pts = []; for (let i = 0; i <= 64; i++) { const u = i / 64 * 8, k = u % 1; pts.push(new THREE.Vector3(s * 2.6 + Math.sin(i * 1.7) * .006, y - Math.sin(k * Math.PI) * .05 + rand(-.004, .004), 14.5 + u * 2.05)); } add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 128, .004, 4), W.arame ||= new THREE.MeshStandardMaterial({ color: 0x4a3a30, metalness: .7, roughness: .6 }))); } W.col.push({ x0: s * 2.6 - .1, x1: s * 2.6 + .1, z0: 13.4, z1: 34, on: true, r: 'ext' }); }
  telhado(add); plantas(add); arvoredo(add);
  // chuva
  const N = 2400, a = new Float32Array(N * 6), s = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rand(-9, 9), y = rand(0, 7), z = rand(-9, 9); a.set([x, y, z, x, y + .5, z], i * 6); s[i * 2] = s[i * 2 + 1] = rand(.8, 1.3); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(a, 3)); r.setAttribute('s', new THREE.BufferAttribute(s, 1));
  W.rain = add(new THREE.LineSegments(r, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: W.time, f: W.flash, c: { value: new THREE.Vector3() }, l: { value: new THREE.Vector3() }, d: { value: new THREE.Vector3() }, k: { value: 1 } }, vertexShader: `attribute float s;uniform float t;uniform vec3 c;varying float a;varying vec3 w;void main(){vec3 p=position;float b=mod(position.y-(gl_VertexID%2==1?.5:0.)-t*8.*s,7.);p.y=b+(gl_VertexID%2==1?.5:0.);p.xz=mod(p.xz-c.xz+9.,18.)-9.+c.xz;p.x+=b*.05+(gl_VertexID%2==1?.03:0.);p.y-=.4;w=p;a=(p.z<13.4&&abs(p.x)<5.4)||p.z<10.4?0.:1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float f,k;uniform vec3 l,d;varying float a;varying vec3 w;void main(){vec3 q=w-l;float e=length(q);float s=smoothstep(.80,.97,dot(q/e,d))*k*.95/(1.+e*e*.25);gl_FragColor=vec4(vec3(.55,.65,.8),a*(.05+s*.42+f*.3));}` }))); W.rain.frustumCulled = false;
}
// ---------- crucifixos ----------
export function makeCross(h, dark) {
  const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ map: tex('s_wood'), normalMap: tex('s_wood_n', false), roughness: .6, color: dark ? 0x8a7668 : 0xffffff }), b = new THREE.MeshStandardMaterial({ color: 0xa88852, metalness: .75, roughness: .42 }), t = h * .075;
  g.add(mk(new THREE.BoxGeometry(t, h, t * .5), w), mk(new THREE.BoxGeometry(h * .60, t, t * .5), w, 0, h * .19, 0)); for (const [x, y] of [[0, h / 2], [0, -h / 2], [h * .3, h * .19], [-h * .3, h * .19]]) g.add(mk(new THREE.SphereGeometry(t * .62, 10, 8), b, x, y, 0));
  const c = mk(W.props.corpus, b, 0, h * .055, t * .25); c.scale.setScalar(h * .56); g.add(c); const p = mk(new THREE.BoxGeometry(h * .12, h * .05, .004), b, 0, h * .385, t * .27); g.add(p); return g;
}
function crucifixes() {
  for (const [x, y, z, r, h, rm] of [[.93, 1.72, .25, -90, .42, 'corr'], [-.93, 1.72, -5.7, 90, .42, 'corr'], [.93, 1.72, -6.6, -90, .42, 'corr'], [-.93, 1.72, 1.0, 90, .42, 'corr'], [0, 2.78, 4.03, 0, .36, 'sala'], [-5.57, 1.95, -2.4, 90, .4, 'hosp'], [5.57, 1.95, 1.85, -90, .4, 'pais'], [0, 2.35, -14.97, 0, .62, 'livia'], [3.35, 2.05, -8.96, 0, 1.55, 'capela']]) { const g = makeCross(h), p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = r * D; p.add(g); g.position.z = h * .03; g.position.y = 0; scene.add(p); W.rooms[rm].groups.push(p); p.userData = { g, t: 0, room: rm }; W.crosses.push(p); }
}
export const flipCrosses = (v, room) => W.crosses.forEach((c, i) => { if (!room || c.userData.room === room) { c.userData.t = v ? Math.PI : 0; c.userData.sp = rand(1.5, 5); } });
// ---------- velas ----------
const fmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: W.time }, vertexShader: 'varying vec2 v;uniform float t;varying float s;void main(){v=uv;s=modelMatrix[3].x*7.+modelMatrix[3].z*3.;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float k=length(modelMatrix[1].xyz);float y=position.y;vec3 p=modelMatrix[3].xyz+(r*(position.x+sin(t*9.+s+y*6.)*.12*max(0.,y+.2)*(.6+.4*sin(t*3.1+s)))+vec3(0.,y,0.))*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 v;varying float s;uniform float t;void main(){vec2 p=v*2.-1.;p.y=p.y*.5+.5;float w=mix(.42,.02,pow(p.y,.8))*smoothstep(-.02,.22,p.y);float a=smoothstep(w,w*.25,abs(p.x));vec3 c=mix(vec3(1.,.36,.06),vec3(1.,.86,.52),a*smoothstep(.02,.5,p.y));c=mix(vec3(.1,.2,.9),c,smoothstep(.0,.22,p.y));float g=exp(-dot(vec2(p.x*1.6,(p.y-.4)*1.7),vec2(p.x*1.6,(p.y-.4)*1.7))*3.5)*.10;gl_FragColor=vec4((c*a*3.2+vec3(1.,.45,.12)*g)*(.85+.15*sin(t*17.+s)),1.);}' });
const wax = new THREE.MeshStandardMaterial({ color: 0xd9c9a4, roughness: .55, emissive: 0x3a1c06, emissiveIntensity: .0 });
export function candle(x, y, z, h, r, room, lit = true) {
  const g = new THREE.Group(); if (h > 0) { const c = mk(new THREE.CylinderGeometry(r, r * 1.12, h, 14, 3), wax.clone(), 0, h / 2, 0), p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < h * .45) { const k = 1 + rand(.0, .16); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.add(c); g.wax = c.material; g.add(mk(new THREE.CylinderGeometry(.0025, .0025, .016, 5), new THREE.MeshBasicMaterial({ color: 0x0a0503 }), 0, h + .007, 0)); }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.0), fmat); f.scale.setScalar(.058); f.position.y = h + .034; f.frustumCulled = false; g.add(f); g.flame = f; g.position.set(x, y, z); scene.add(g); W.rooms[room].groups.push(g); g.lit = v => { f.visible = v; g.on = v; if (g.wax) g.wax.emissiveIntensity = v ? .9 : 0; }; g.lit(lit); g.room = room; W.flames.push(g); return g;
}
function candles() {
  W.altar = [2.75, 3.35, 3.95].map((x, i) => candle(x, .955, -8.42, i === 1 ? .30 : .22, .032, 'capela', true));
  for (const [x, z, h] of [[2.45, -8.62, .10], [4.22, -8.6, .13], [4.32, -8.35, .07], [2.4, -8.28, .06]]) candle(x, .955, z, h, .025, 'capela');
  for (const [x, z, h] of [[-4.75, -8.45, .12], [-4.55, -8.55, .07], [-4.62, -8.3, .16], [-4.95, -8.62, .05]]) candle(x, 0, z, h, .03, 'avo');
  for (const [x, z, h] of [[2.35, -14.6, .16], [2.5, -14.72, .09], [3.05, -14.62, .12]]) candle(x, .80, z, h, .028, 'livia'); candle(-1.35, .925, -14.6, 0, 0, 'livia'); for (const [x, z, h] of [[-3.3, -14.6, .14], [-3.15, -14.72, .08], [-3.38, -14.4, .06], [3.35, -11.9, .11], [3.4, -12.1, .06]]) candle(x, 0, z, h, .03, 'livia');
}
// lâmpadas visíveis
function bulbs() { W.bulbs = []; for (const [x, y, z, r, s] of [[0, 2.66, 1.4, 'corr', .034], [0, 2.66, -5.4, 'corr', .034], [-3.2, 2.66, 1.75, 'coz', .034], [0, 2.72, 11.4, 'ext', .05]]) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), b = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), m); b.position.set(x, y, z); scene.add(b); W.rooms[r].groups.push(b); W.bulbs.push({ m, r }); if (r === 'ext') { const c = mk(new THREE.CylinderGeometry(.005, .005, .2, 6), new THREE.MeshBasicMaterial({ color: 0 }), x, y + .13, z); scene.add(c); W.rooms.ext.groups.push(c); } } 
  // abajures: brilho da cúpula/vidro
  for (const [x, y, z, r, s] of [[4.15, 1.13, 9.45, 'sala', .06], [-5.25, .98, -3.35, 'hosp', .06], [5.3, .98, .55, 'pais', .06]]) { const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), b = new THREE.Mesh(new THREE.SphereGeometry(s * .32, 12, 8), m); b.scale.y = 1.9; b.position.set(x, y, z); scene.add(b); W.rooms[r].groups.push(b); W.bulbs.push({ m, r, oil: 1 }); } }
// ---------- espelho ----------
function mirror() {
  const g = new THREE.PlaneGeometry(.62, 1.0), m = W.mirror = new Reflector(g, { textureWidth: 384, textureHeight: 640, clipBias: .002, color: 0x9a968c, multisample: 0 }); m.position.set(-.898, 1.64, -4.55); m.rotation.y = Math.PI / 2; scene.add(m);
  m.material.fragmentShader = `uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 u=vUv.xy/vUv.w;vec3 c=texture2D(tDiffuse,u).rgb*vec3(.80,.84,.80);float s=smoothstep(.35,.95,h(floor(gl_FragCoord.xy*.35)))*.02;gl_FragColor=vec4(c*.85+s*.05,1.);}`; m.material.needsUpdate = true;
  const dm = W.mirrorDark = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x0b0d0e, roughness: .12, metalness: .9 })); dm.position.copy(m.position); dm.rotation.copy(m.rotation); scene.add(dm); W.rooms.corr.groups.push(dm);
}
function portrait() { const o = W.dyn.retrato; W.portrait = new THREE.Mesh(new THREE.PlaneGeometry(.50, .60), new THREE.MeshStandardMaterial({ color: 0x4a4034, roughness: .5 })); W.portrait.position.set(0, .405, .055); o && o.add(W.portrait); }
// ---------- decalques ----------
export function decal(t, x, y, z, w, h, n, room, { rot = 0, vis = true, op = 1, rough = .6 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex(t, true, false), transparent: true, opacity: op, depthWrite: false, roughness: rough, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), uv = p.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i));
  p.position.set(x, y, z); if (n[1]) { p.rotation.set(-Math.PI / 2 * n[1], 0, rot); } else { p.rotation.set(0, Math.atan2(n[0], n[2]), 0); p.rotateZ(rot); } p.visible = vis; p.userData.vis = vis; p.receiveShadow = true; scene.add(p); W.rooms[room].groups.push(p); p.setVis = v => { p.userData.vis = v; p.visible = v; }; return p;
}
function decals() {
  const K = W.decals; for (const [x, z, n, r, w] of [[-4.59, 5.2, [1, 0, 0], 'sala', 1.7], [4.59, 9.0, [-1, 0, 0], 'sala', 1.5], [-2.2, 4.01, [0, 0, 1], 'sala', 1.6], [.945, -7.4, [-1, 0, 0], 'corr', 1.5], [-.945, -3.3, [1, 0, 0], 'corr', 1.2], [-5.59, -7.3, [1, 0, 0], 'avo', 1.9], [-3.4, -8.99, [0, 0, 1], 'avo', 2.0], [1.8, -14.99, [0, 0, 1], 'livia', 2.0], [-3.59, -11.0, [1, 0, 0], 'livia', 1.8], [5.59, -4.4, [-1, 0, 0], 'capela', 1.7], [1.12, -5.5, [1, 0, 0], 'capela', 1.6], [-1.12, -3.8, [-1, 0, 0], 'hosp', 1.3]]) decal('d_leak0', x, W.H - w * .5 - .1, z, w, w, n, r, { op: .75, rough: .9 });
  K.sa = decal('d_sa', -5.585, 1.62, -6.2, .55, .55, [1, 0, 0], 'avo', { op: .95 }); K.ma = decal('d_ma', 4.28, .42, -8.06, .5, .5, [0, 0, 1], 'capela', { op: .9 }); K.zar = decal('d_zar', -3.1, 1.35, -4.585, .8, .8, [0, 0, 1], 'hosp', { op: .95 });
  for (const [x, y, z, n, r, w, q] of [[.9, 1.5, -14.985, [0, 0, 1], 'livia', .7, .2], [-1.0, 1.9, -14.985, [0, 0, 1], 'livia', .6, -.3], [-3.585, 1.4, -13.9, [1, 0, 0], 'livia', .8, .1], [-5.585, 1.0, -5.4, [1, 0, 0], 'avo', .7, .3], [-1.0, .5, -9.17, [0, 0, -1], 'livia', .6, 0]]) decal('d_scratch', x, y, z, w, w, n, r, { rot: q });
  K.mentira = decal('d_mentira', -.93, 1.75, -1.1, 1.5, 1.5, [1, 0, 0], 'corr', { vis: false, rough: .25 }); K.ele = decal('d_ele', 0, 1.85, 4.012, 0.01, 0.01, [0, 0, 1], 'sala', { vis: false }); K.sanguePai = decal('d_blood', 1.55, .03, -12.2, 1.5, 1.5, [0, 1, 0], 'livia', { vis: false, rough: .15 }); K.sangueMae = decal('d_blood', .1, .03, -1.4, 1.1, 1.6, [0, 1, 0], 'corr', { vis: false, rough: .15 }); K.sangueCoz = decal('d_blood', -2.0, .02, .8, 1.2, 1.2, [0, 1, 0], 'coz', { vis: false, rough: .15 });
}
// ---------- cama da Lívia: cordas que acompanham pulsos e tornozelos ----------
function bed() {
  const b = W.dyn.cama, m = new THREE.MeshStandardMaterial({ map: tex('rope'), normalMap: tex('rope_n', false), roughness: .95 }); W.ropes = [];
  for (const [x, y, z, bone] of [[-.80, 1.12, -.92, 'wrist.R'], [.80, 1.12, -.92, 'wrist.L'], [-.80, .80, .96, 'foot.R'], [.80, .80, .96, 'foot.L']]) {
    const g = new THREE.Group(), t = new THREE.CylinderGeometry(.012, .012, 1, 8, 1), uv = t.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 7, uv.getX(i)); g.cord = mk(t, m); g.add(g.cord); g.post = new THREE.Vector3(x, y, z); g.bone = bone;
    for (let i = 0; i < 3; i++) { const w = mk(new THREE.TorusGeometry(.055, .012, 7, 18), m, x, y - .05 + i * .019, z); w.rotation.x = Math.PI / 2 + rand(-.15, .15); b.add(w); (g.knot ||= []).push(w); }
    g.cuff = new THREE.Group(); for (let i = 0; i < 3; i++) { const w = mk(new THREE.TorusGeometry(bone[0] === 'w' ? .036 : .046, .011, 7, 18), m); w.rotation.x = Math.PI / 2 + rand(-.12, .12); w.position.y = (i - 1) * .017; g.cuff.add(w); } g.add(g.cuff); g.visible = false; scene.add(g); W.ropes.push(g);
  }
}
const rA = new THREE.Vector3(), rB = new THREE.Vector3(), rC = new THREE.Vector3(), rU = new THREE.Vector3(0, 1, 0);
export function updateRopes(c) { for (const g of W.ropes) { g.knot.forEach(k => k.visible = g.visible); if (!g.visible) continue; const b = c.B[g.bone]; b.getWorldPosition(rB); b.parent.getWorldPosition(rC); rA.copy(g.post); W.dyn.cama.localToWorld(rA); rC.sub(rB).normalize(); g.cuff.position.copy(rB).addScaledVector(rC, .045); g.cuff.quaternion.setFromUnitVectors(rU, rC); rB.copy(g.cuff.position); rC.subVectors(rA, rB); const d = rC.length(); g.cord.position.copy(rA).add(rB).multiplyScalar(.5); g.cord.scale.set(1, d, 1); g.cord.quaternion.setFromUnitVectors(rU, rC.divideScalar(d)); } }
// ---------- atualização ----------
const VIS = { ext: ['ext', 'sala'], sala: ['sala', 'corr', 'ext'], corr: RN.filter(r => r !== 'ext'), coz: ['coz', 'corr', 'pais', 'sala'], pais: ['pais', 'corr', 'coz', 'sala'], hosp: ['hosp', 'corr', 'capela', 'sala'], capela: ['capela', 'corr', 'hosp', 'avo', 'sala'], avo: ['avo', 'corr', 'capela', 'sala'], livia: ['livia', 'corr', 'sala'] };
let lastVis = ''; const seen = new Set();
export function updateWorld(dt, t, pp, mirrorOK = true) {
  W.time.value = t % 1000; W.flash.value = Math.max(0, W.flash.value - dt * 5 * (.3 + W.flash.value)); const here = W.here = roomAt(pp.x, pp.z);
  // visibilidade por sala e portas abertas
  let key = here; for (const n in W.doors) key += W.doors[n].open > .015 || W.doors[n].target > 0 ? '1' : '0'; if (W.showAll) key = 'all' + here;
  if (W.sujo) { W.sujo = 0; lastVis = ''; } if (key !== lastVis) { lastVis = key; const v = new Set([here]), dO = n => W.doors[n].open > .015 || W.doors[n].target > 0; if (here === 'sala') { v.add('corr'); if (dO('front')) v.add('ext'); } if (here === 'ext') { v.add('sala'); if (dO('front')) v.add('corr'); } if (!['ext', 'sala', 'corr'].includes(here) && dO(here)) { v.add('corr'); v.add('sala'); } if (v.has('corr')) for (const r of ['coz', 'hosp', 'avo', 'pais', 'capela', 'livia']) if (dO(r)) v.add(r); if (here === 'corr') v.add('sala'); if (W.showAll) RN.forEach(r => v.add(r));
    const fora = here === 'ext' && !dO('front'); if (fora) v.delete('corr'); seen.clear(); for (const r of v) for (const g of W.rooms[r].groups) if (!fora || r === 'ext' || g.userData.casca) seen.add(g); for (const r of RN) for (const g of W.rooms[r].groups) g.visible = seen.has(g) && g.userData.vis !== false; }
  for (const r of RN) {
    const R = W.rooms[r]; R.cur = damp(R.cur, R.a, R.a > R.cur ? 6 : 9, dt); let f = 1; const cd = r === 'capela' || r === 'livia' || r === 'avo';
    f *= cd ? .88 + .07 * Math.sin(t * 9.1 + r.length) + .05 * Math.sin(t * 23.7) : .985 + .015 * Math.sin(t * 60); if (R.fl > 0) { const n = Math.sin(t * 31 + r.length * 3) * Math.sin(t * 47.3) + Math.sin(t * 12.7); f *= n > 1.25 - R.fl * 1.9 ? rand(.0, .35) : 1; } R.f = f;
    R.u.value.set(R.cur * f * 2.4 * (FO[r] || 1), R.b * 3, .0016 + (r === here ? .0015 : .0005) * flash.intensity / 30, (R.sk || 0) * .92);
  }
  for (const b of W.bulbs) { const R = W.rooms[b.r], v = R.cur * R.f; b.m.color.setRGB(v * (b.oil ? 3.2 : 5) + .01, v * (b.oil ? 1.7 : 3.1) + .01, v * (b.oil ? .55 : 1.3) + .008); }
  for (const f of W.flames) if (f.flame) f.flame.visible = f.on && W.rooms[f.room].cur > .04;
  // luz para os personagens: três lâmpadas acesas mais próximas
  const L = W.lamps.filter(l => W.rooms[l.r].cur > .03 && (l.r === here || l.p.distanceToSquared(pp) < 60)).sort((a, b) => a.p.distanceToSquared(pp) * (a.r === here ? .3 : 1) - b.p.distanceToSquared(pp) * (b.r === here ? .3 : 1));
  if (SH.lamp) { const p = L.findIndex(l => l.p.distanceToSquared(SH.lamp) < .01); if (p > 0) L.unshift(L.splice(p, 1)[0]); else if (p < 0) { const l = W.lamps.find(l => l.p.distanceToSquared(SH.lamp) < .01); if (l) L.unshift(l); } }
  for (let i = 0; i < 3; i++) { const l = L[i]; if (l) { const R = W.rooms[l.r]; pool[i].position.copy(l.p); pool[i].intensity = l.e * .105 * (FO[l.r] || 1) * R.cur * R.f; } else pool[i].intensity = 0; }
  const R = W.rooms[here]; amb.intensity = .03 + R.cur * R.f * .11 + R.b * .09 + .06 * flash.intensity / 30 + W.flash.value * (here === 'corr' ? .25 : here === 'ext' ? 3 : 1.7); amb.color.setRGB(lerp(.55, 1, R.cur), lerp(.72, .82, R.cur), lerp(1, .62, R.cur)); if (W.flash.value > .08) amb.color.setRGB(.7, .83, 1);
  // portas
  for (const n in W.doors) { const d = W.doors[n], o = d.open; if (d.target < o) { const hx = d.g.position.x, hz = d.g.position.z, q = Math.hypot(pp.x - hx, pp.z - hz); if (q < d.w + .32 && (d.espera = (d.espera || 0) + dt) < 6) { const k = Math.min(.9 * dt, .03) / (q || 1); if (d.slam) { pp.x += (pp.x - hx) * k; pp.z += (pp.z - hz) * k; } continue; } } else d.espera = 0; if (o !== d.target) { const s = d.sp * dt; d.open = Math.abs(d.target - o) < s ? d.target : o + Math.sign(d.target - o) * s; if (d.open === 0 && (d.slam || d.shut)) { A.sfx(d.slam ? 'porta_bate' : 'porta_fecha', { pos: d.pos, vol: d.slam ? 1.5 : .8 }); if (d.onSlam) d.onSlam(); d.slam = d.shut = 0; } } d.g.rotation.y = d.base + d.sign * d.open; d.col.on = d.open < .55; }
  for (const c of W.crosses) { const u = c.userData; u.g.rotation.z = damp(u.g.rotation.z, u.t, u.sp || 3, dt); }
  const m = W.mirror, near = mirrorOK && here === 'corr' && viva.espelho && Math.abs(pp.z + 4.55) < (Q.leve ? 1.5 : 2.6); m.visible = near; if (W.mirrorDark) W.mirrorDark.visible = !near && seen.has(W.mirrorDark);
  if (W.rain) { const u = W.rain.material.uniforms; u.c.value.copy(camera.position); u.l.value.copy(flash.position); u.d.value.copy(flash.target.position).sub(flash.position).normalize(); u.k.value = flash.intensity > .1 ? 1 : 0; }
}
export function lightning(v = 1, snd = true, d) { W.flash.value = v; setTimeout(() => W.flash.value = Math.max(W.flash.value, v * .7), 130); setTimeout(() => W.flash.value = Math.max(W.flash.value, v * .9), 240); if (snd) A.sfx('trovao' + (1 + Math.random() * 3 | 0), { vol: .8 * v, delay: d ?? rand(.3, 1.6) }); }
// ---------- colisão ----------
export function collide(p, r = .26, pula) {
  for (let k = 0; k < 3; k++) for (const c of W.col) { if (!c.on || (pula && c.id && c.id.startsWith('cad') && c.id.length === 4)) continue; const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz; if (d < r * r) { if (d > 1e-8) { const l = Math.sqrt(d); p.x = nx + dx / l * r; p.z = nz + dz / l * r; } else { const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r; } } }
  return p;
}
export function los(a, b) { const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .2); for (let i = 1; i < n; i++) { const x = lerp(a.x, b.x, i / n), z = lerp(a.z, b.z, i / n); for (const c of W.col) if (c.on && !c.id && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && (c.door || c.r && !c.id && (c.x1 - c.x0 < .2 || c.z1 - c.z0 < .2))) return false; } return true; }
