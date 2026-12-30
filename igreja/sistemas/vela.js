// VELA: luz fraca, quente e localizada, com sombra de verdade (um cubo de distâncias desenhado em volta da chama).
// Os materiais da sacristia e as pessoas leem estes valores; quando a vela está apagada o custo é quase zero.
import * as THREE from 'three';
export const VL = { uVp: { value: new THREE.Vector3(0, -50, 0) }, uVj: { value: new THREE.Vector3() }, uVc: { value: new THREE.Color(0, 0, 0) }, uVs: { value: null }, uVq: { value: 1 }, uVr: { value: new THREE.Vector2(7, .03) }, uVh: { value: 0 } }; // uVh: a poeira do ar aparece em volta da luz
const LONGE = 26, G = { q: 1 };
export const GLV = {
  cab: `uniform vec3 uVp,uVj,uVc;uniform samplerCube uVs;uniform float uVq;uniform vec2 uVr;
float sVela(vec3 d,float l){float b=.022+l*.027,s=0.;if(uVq<.5)return step(l-b,textureCube(uVs,d).r*${LONGE}.);vec3 a=normalize(cross(d,abs(d.y)>.9*l?vec3(1.,0.,0.):vec3(0.,1.,0.))),c=normalize(cross(a,d));float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,r=l*.011;for(int i=0;i<8;i++){float k=g+float(i)*2.399;float q=textureCube(uVs,d+(a*cos(k)+c*sin(k))*r*sqrt(float(i)+.4)).r*${LONGE}.;s+=smoothstep(l-b-.030,l-b+.006,q);}return s*.125;}`,
  luz: `if(uVc.r>.0005){vec3 l_=uVp+uVj-vWp;float d_=length(l_);if(d_<uVr.x){directLight.direction=normalize((viewMatrix*vec4(l_/d_,0.)).xyz);float nl=dot(geometryNormal,directLight.direction);if(nl>-.05){vec3 q_=vWp-uVp+normalize((vec4(geometryNormal,0.)*viewMatrix).xyz)*(.012+.010*d_);float sh=sVela(q_,length(q_));directLight.color=uVc*sh*mix(.22,1.,smoothstep(.06,.55,d_))/(d_*d_+uVr.y)*smoothstep(uVr.x,uVr.x*.43,d_);directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}irradiance+=uVc*.030/(1.+d_*d_*.55+uVr.y*.4);}}`,
  // pele: na virada da sombra a luz atravessa e sai vermelha
  pele: `if(uVc.r>.0005){vec3 l_=uVp-vWp;float d_=length(l_);if(d_<uVr.x){l_=(viewMatrix*vec4(l_/d_,0.)).xyz;float n_=dot(geometryNormal,l_);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.34,.12,.065)*(1.-vRp)*uVc/(d_*d_+uVr.y)*smoothstep(-.32,.06,n_)*(1.-smoothstep(.10,.50,n_))*.035;}}`
};
let rt, cub, mat, cams, n = 0, pend = 0, on = false, solta = false, alvo = 0, forca = 0; const esconde = [];
export const naoSombra = o => esconde.push(o);
export function preparaVela(renderer, tier, leve) {
  const t = leve ? 160 : tier > 1 ? 512 : 256; rt = new THREE.WebGLCubeRenderTarget(t, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); VL.uVs.value = rt.texture; VL.uVq.value = leve > 1 || tier < 1 ? 0 : 1;
  cub = new THREE.CubeCamera(.05, LONGE, rt); cub.coordinateSystem = renderer.coordinateSystem; cub.updateCoordinateSystem(); cams = cub.children; for (const c of cams) c.layers.enable(1); /* a sombra de Tomás tem cabeça */
  mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { p: VL.uVp }, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\n#include <morphtarget_pars_vertex>\nvarying vec3 w;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\nvec4 q=modelMatrix*vec4(transformed,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec3 w;uniform vec3 p;void main(){gl_FragColor=vec4(vec3(length(w-p)/${LONGE}.),1.);}` }); G.r = renderer; G.passos = leve ? 1 : 2;
  const c = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); renderer.setClearColor(0xffffff, 1); for (let i = 0; i < 6; i++) { renderer.setRenderTarget(rt, i); renderer.clear(); } renderer.setClearColor(c, a); renderer.setRenderTarget(null);
}
export const acende = (v, k = 1) => { if (solta) VL.uVr.value.set(7, .03); solta = false; VL.uVh.value = .22; on = v; alvo = v ? k : 0; if (v) pend = 6; }; export const acesa = () => on && !solta; export const refaz = () => { if (on) pend = Math.max(pend, 6); };
const _a = new THREE.Vector3();
// luz solta: qualquer ponto, qualquer cor, com a mesma sombra (velas do altar, brasa que sai da porta)
export function luzLivre(p, r, g, b, mexe, longe = 7, perto = .03, halo = 0) { on = solta = true; VL.uVh.value = halo; VL.uVr.value.set(longe, perto); alvo = forca = 0; poeVela(p, true); if (mexe) pend = Math.max(pend, 6); VL.uVc.value.setRGB(r, g, b); VL.uVj.value.set(0, 0, 0); } export function apagaLivre() { on = solta = false; VL.uVr.value.set(7, .03); pend = 0; VL.uVc.value.setRGB(0, 0, 0); }
export function poeVela(p, move) { if (VL.uVp.value.distanceToSquared(p) > (move ? 1e-5 : 1e-6)) { VL.uVp.value.copy(p); pend = Math.max(pend, move ? 6 : 6); } }
// brilho da chama: respira devagar, treme de vez em quando e sente o vento
let tr = 0, tz = 0; export function atualizaVela(dt, t, vento = 0) {
  forca += (alvo - forca) * Math.min(1, dt * (alvo > forca ? 2.4 : 14)); if (forca < .002) { forca = 0; VL.uVc.value.setRGB(0, 0, 0); return 0; }
  tz -= dt; if (tz < 0) { tz = .6 + Math.random() * 3.2; tr = (.10 + Math.random() * .22) * (1 + vento); } tr *= Math.exp(-dt * 3.2); const f = 1 + .05 * Math.sin(t * 5.3) + .035 * Math.sin(t * 11.7 + 1) + .02 * Math.sin(t * 23.1) - tr * (.6 + .4 * Math.sin(t * 31)); const k = forca * f * .46;
  VL.uVc.value.setRGB(k, k * .50, k * .165); VL.uVj.value.set(.006 * Math.sin(t * 3.1) + .010 * tr * Math.sin(t * 17), .004 * Math.sin(t * 6.7), .006 * Math.cos(t * 2.7) + .010 * tr * Math.cos(t * 13)).multiplyScalar(1 + vento); return forca * f;
}
// desenha as faces do cubo que faltam: poucas por quadro enquanto a vela anda
export function sombraVela(scene, tudo) {
  if (!on || !pend || !rt) return; const r = G.r, bg = scene.background, om = scene.overrideMaterial, at = r.getRenderTarget(), v = esconde.map(o => { const q = typeof o === 'function' ? o() : o; if (!q) return null; const s = q.visible; q.visible = false; return [q, s]; }), c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), au = r.shadowMap.autoUpdate; scene.background = null; scene.overrideMaterial = mat; r.setClearColor(0xffffff, 1); cub.position.copy(VL.uVp.value); cub.updateMatrixWorld(true); r.shadowMap.autoUpdate = false;
  const k = tudo ? 6 : Math.min(pend, G.passos); for (let i = 0; i < k; i++) { r.setRenderTarget(rt, n % 6); r.clear(); r.render(scene, cams[n % 6]); n++; pend--; } if (pend < 0) pend = 0;
  scene.background = bg; scene.overrideMaterial = om; r.setClearColor(c, a); r.setRenderTarget(at); r.shadowMap.autoUpdate = au; for (const q of v) if (q) q[0].visible = q[1];
}
