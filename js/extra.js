// Extras: quintal vivo, sótão, rato, olhos no escuro, retrato que muda e televisão ao vivo
import { THREE, scene, camera, clamp, lerp, damp, rand, tex, getBuf, unpack, Q, fx, renderer, post } from './core.js';
import { W, flash } from './world.js';
import { chars, POSE } from './chars.js';
export const X = { rat: null, eyes: null, feed: { on: 0 } };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ---------- quintal ----------
function respingos(E) {
  const N = [80, 160, 260][Q.tier], g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(.16, .16).rotateX(-Math.PI / 2); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([rand(-5, 5), rand(1), rand(-5, 5)], i * 3); g.setAttribute('o', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = N;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: W.time, c: { value: V(0, 0, 0) }, k: X.kf = { value: 0 }, f: W.flash }, vertexShader: 'attribute vec3 o;uniform float t;uniform vec3 c;varying vec2 v;varying float a,d;void main(){v=uv*2.-1.;float q=t*2.2+o.y*7.;a=fract(q);float r=floor(q);vec2 j=fract(vec2(sin(r*12.9+o.x*78.),sin(r*39.3+o.z*21.))*4375.5)*1.6;vec2 xz=mod(o.xz+j-c.xz+5.,10.)-5.+c.xz;vec3 p=position*(.25+a);p.xz+=xz;p.y=-.468;d=length(xz-c.xz);if(xz.y<13.9)p.y=-9.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 v;varying float a,d;uniform float k,f;void main(){float r=length(v);float e=smoothstep(.12,.0,abs(r-.78))*(1.-a);gl_FragColor=vec4(vec3(.5,.6,.7)*e*(.03+k*.20/(1.+d*d*.12)+f*.12),1.);}' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; X.splash = o; scene.add(o); E.push(o);
}
// ---------- rato ----------
async function rato() { const g = unpack(await getBuf('m/rato.glb')).meshes[0].geo; g.computeBoundingSphere(); const m = new THREE.MeshStandardMaterial({ map: tex('rato'), normalMap: tex('rato_n', false), roughness: .8 }), u = X.ru = { value: 0 }; m.onBeforeCompile = s => { s.uniforms.p = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float p;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float q=position.z;transformed.x+=sin(p+q*24.)*(.004+max(0.,-q-.05)*.12);transformed.y+=abs(sin(p*1.5+q*18.))*.008;if(position.y<.022&&abs(position.x)>.008)transformed.z+=sin(p*2.+sign(position.x)*1.57+q*20.)*.012;}'); }; const r = X.rat = new THREE.Mesh(g, m); r.castShadow = true; r.visible = false; scene.add(r); }
export function correRato(pts, sp = 2.6, done) { const r = X.rat; if (!r || r.visible) return; r.visible = true; r.position.set(pts[0][0], .002, pts[0][1]); r.userData = { p: pts.slice(1), sp, done, w: 0 }; }
// ---------- olhos no escuro ----------
function olhos() { const g = new THREE.Group(), m = X.em = new THREE.MeshBasicMaterial({ color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.0085, 10), m); e.position.x = s * .033; g.add(e); } g.visible = false; scene.add(g); X.eyes = g; X.ek = 0; X.et = 0; }
export const acendeOlhos = (p, k = 1) => { X.eyes.position.copy(p); X.eyes.visible = true; X.et = k; }; export const apagaOlhos = () => { X.et = 0; };
// ---------- televisão ao vivo ----------
function tv() { const f = X.feed; f.rt = new THREE.WebGLRenderTarget(256, 200, { type: THREE.HalfFloatType }); f.cam = new THREE.PerspectiveCamera(52, 1.28, .08, 20); f.cam.layers.enable(4); f.n = 0; }
export function feedTv(P) { // câmera atrás do jogador, com um duplo dele
  const f = X.feed, d = chars.osvaldo; f.n++; const s = Math.sin(P.yaw), c = Math.cos(P.yaw); d.root.position.set(P.pos.x, 0, P.pos.z); d.root.rotation.y = P.yaw + Math.PI; if (f.elisa) { const e = chars.elisa, k = f.elisa; e.root.position.set(clamp(P.pos.x + s * k, -4.2, 4.2), 0, clamp(P.pos.z + c * k, 4.5, 9.6)); e.root.rotation.y = f.vira ? P.yaw : P.yaw + Math.PI; }
  if (f.n % (Q.tier ? 3 : 5)) return; f.cam.position.set(clamp(P.pos.x + s * 2.5 + c * .55, -4.3, 4.3), 2.05, clamp(P.pos.z + c * 2.5 - s * .55, 4.4, 9.7)); f.cam.lookAt(P.pos.x, 1.22, P.pos.z); f.cam.updateMatrixWorld(); const au = renderer.shadowMap.autoUpdate, r0 = renderer.getRenderTarget(); renderer.shadowMap.autoUpdate = false; const sc = W.dyn.tv.scr; sc.visible = false; renderer.setRenderTarget(f.rt); renderer.render(scene, f.cam); sc.visible = true; renderer.setRenderTarget(r0); renderer.shadowMap.autoUpdate = au;
}
export async function buildExtra() { const E = W.rooms.ext.groups; respingos(E); olhos(); tv(); await rato(); }
const _v = new THREE.Vector3();
export function updateExtra(dt, P) {
  if (X.splash) { X.splash.material.uniforms.c.value.copy(camera.position); X.kf.value = clamp(flash.intensity / 30); }
  const r = X.rat; if (r && r.visible) { const u = r.userData, q = u.p[0]; if (!q) { r.visible = false; u.done && u.done(); } else { const dx = q[0] - r.position.x, dz = q[1] - r.position.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); let e = a - r.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); r.rotation.y += e * (1 - Math.exp(-14 * dt)); if (d < .07) u.p.shift(); else { const s = Math.min(d, u.sp * dt * (.7 + .3 * Math.sin(X.ru.value * .3))); r.position.x += dx / d * s; r.position.z += dz / d * s; X.ru.value += dt * u.sp * 11; } } }
  const g = X.eyes; if (g && g.visible) { X.ek = damp(X.ek, X.et, X.et ? 1.4 : 16, dt); g.quaternion.copy(camera.quaternion); const b = Math.sin(W.time.value * .9) > .985 ? 0 : 1; X.em.color.setRGB(.95, .80, .55).multiplyScalar(X.ek * b * .9); if (!X.et && X.ek < .02) g.visible = false; }
}
