// LÂMPADA DE VERDADE: a luz do teto passa a fazer sombra (móvel, gente, crucifixo) e a balançar com o fio.
import * as THREE from 'three'; import * as VE from './vela.js';
const _p = new THREE.Vector3(); let n = 0;
// k: força (0 apagada), b: quanto balança
export function lampada(x, y, z, k, t, b = 0, cor = [1, .60, .285], longe = 8, perto = .45, halo = 1) { _p.set(x + .17 * b * Math.sin(t * 2.3), y + .02 * b * Math.cos(t * 4.6), z + .07 * b * Math.cos(t * 2.3)); VE.luzLivre(_p, cor[0] * k, cor[1] * k, cor[2] * k, ++n % 2 === 0 || b > .05, longe, perto, halo); }
export const SACR = [6.2, 2.34, -5.2];
import { S } from './materiais.js';
// ARANDELAS DA NAVE: a que está mais perto de onde a cena acontece vira luz de verdade, com sombra. Troca de uma para outra apagando devagar.
let L = null, at = null, f = 0; const _q = new THREE.Vector3();
export function arandelas() {
  if (L) return L; L = []; S.nave.g.updateMatrixWorld(true); S.nave.g.traverse(o => { if (!o.isMesh || !S.nave.bulbo?.includes(o.material)) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { _q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); let c = L.find(c => Math.hypot(c.x / c.n - _q.x, c.y / c.n - _q.y, c.z / c.n - _q.z) < .7); if (!c) L.push(c = { x: 0, y: 0, z: 0, n: 0 }); c.x += _q.x; c.y += _q.y; c.z += _q.z; c.n++; } });
  L = L.map(c => new THREE.Vector3(c.x / c.n, c.y / c.n, c.z / c.n)); for (const p of L) if (Math.abs(p.x) > 4) { p.x -= Math.sign(p.x) * .22; p.y -= .06; } return L;
}
export function arandela(foco, k, dt, t) {
  const A = arandelas().filter(p => Math.abs(p.x) > 4); if (!A.length) return; let m = null, d = 1e9; for (const p of A) { const e = p.distanceTo(foco) - (p === at ? 1.4 : 0); if (e < d) { d = e; m = p; } }
  if (m !== at) { f = Math.max(0, f - dt * 2.2); if (f <= 0 || !at) at = m; } else f = Math.min(1, f + dt * 1.6); const s = f * f * (3 - 2 * f) * k * (1 + .02 * Math.sin(t * 37) + .03 * Math.sin(t * 5.1)); lampada(at.x, at.y, at.z, s, t, 0, [1, .60, .285], 11, 1.5); return at;
}
// halo de todas as lâmpadas acesas da nave no ar empoeirado; segue a luz da sala
import { po, fx, damp, camera } from './nucleo.js'; import { W as W_ } from './mundo.js'; const RUA = [[-5.6, 6.65, 30.5], [9.4, 6.65, 30.5]];
export function poeira(dt, sala, k = .001, frio = 0) {
  const c_ = camera.position, A = [...arandelas()].sort((a, b) => a.distanceToSquared(c_) - b.distanceToSquared(c_)), l = S.nave.L.value, pe = /nave|altar|corr/.test(sala); for (let i = 0; i < 10; i++) { const p = A[i], u = po.L.value[i]; if (!p) { u.w = 0; continue; } u.set(p.x, p.y, p.z, pe ? l * (Math.abs(p.x) > 4 ? 1 : .55) * (p === at && f > .3 ? .5 : 1) : 0); }
  { const g = lampadaSacrario(); g.userData.t.value += dt; g.rotation.y = .06 * Math.sin(g.userData.t.value * .4); } { const v = W_.vis && W_.vis.has('ext') && S.ext.L.value * .9; if (v) RUA.forEach((p, i) => po.L.value[8 + i].set(p[0], p[1], p[2], (sala === 'ext' ? 1 : 1) * Math.min(1, v * 3) * 4)); } po.k.value = damp(po.k.value, k, 1.2, dt); fx.frio = damp(fx.frio, frio, 1.2, dt);
}
// LÂMPADA DO SACRÁRIO: vermelha, acesa dia e noite. De madrugada é a única luz que sobra na igreja.
export const SACRARIO = new THREE.Vector3(1.55, 2.55, -5.55); let feita = null;
export function lampadaSacrario() {
  if (feita) return feita; const g = feita = new THREE.Group(), ouro = new THREE.MeshBasicMaterial({ color: '#2a1c0c' }), v = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, L: S.altar.L }, vertexShader: 'varying vec3 n;varying vec3 e;varying float y;void main(){y=position.y;vec4 q=modelViewMatrix*vec4(position,1.);e=normalize(-q.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float t,L;varying vec3 n;varying vec3 e;varying float y;void main(){float d=abs(dot(normalize(n),e)),f=exp(-pow((y+.012)/.045,2.));float c=.85+.10*sin(t*7.)+.05*sin(t*17.);gl_FragColor=vec4((vec3(.85,.045,.012)*(.10+1.3*f*d*d)+vec3(1.,.42,.10)*pow(d,9.)*f*1.6)*c*(.35+.8*L),1.);}' });
  const copo = new THREE.Mesh(new THREE.LatheGeometry([[.0, -.075], [.028, -.072], [.046, -.045], [.052, .0], [.050, .045], [.046, .070]].map(p => new THREE.Vector2(...p)), 20), v), T = (r, y, e = .005) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, e, 6, 22), ouro); m.rotation.x = Math.PI / 2; m.position.y = y; return m; }; g.add(copo, T(.050, .070), T(.053, .0, .004), T(.030, -.074)); const p = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), ouro); p.position.y = -.092; g.add(p); for (let i = 0; i < 3; i++) { const a = i * 2.094, c = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .42, 4), ouro); c.position.set(Math.cos(a) * .025, .27, Math.sin(a) * .025); c.rotation.set(Math.sin(a) * .119, 0, -Math.cos(a) * -.119); g.add(c); } const c = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 4, 4), ouro); c.position.y = 2.47; g.add(c);
  g.position.copy(SACRARIO); S.altar.g.add(g); VE.naoSombra(g); g.userData.t = v.uniforms.t; return g;
}
