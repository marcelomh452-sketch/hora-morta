// SINAIS: coisas erradas que ninguém aponta. O jogador percebe sozinho, ou percebe tarde.
// 1 o espelho não mostra o menino  2 os santos ficam de costas, e depois viram para onde Tomás está quando ele não olha  3 pegadas que sobem a parede
import { THREE, camera } from '../sistemas/nucleo.js'; import { S } from '../sistemas/materiais.js'; import { W } from '../sistemas/mundo.js'; import { pegadaNaParede } from './objetos_convidado.js';
const SANTO = ['nossa_senhora', 'santo_antonio'], r0 = {}, _p = new THREE.Vector3(), _d = new THREE.Vector3(); let modo = '', ray;
export const semReflexo = { o: null }; // o espelho esconde isto na hora de desenhar
export function sinal(m) { modo = m; if (m === 'costas') for (const n of SANTO) { const o = W.obj[n]; if (o) { r0[n] ??= o.rotation.y; o.rotation.y = r0[n] + Math.PI * (n === SANTO[0] ? .93 : 1.06); } } }
export function limpaSinais() { modo = ''; semReflexo.o = null; for (const n in r0) if (W.obj[n]) W.obj[n].rotation.y = r0[n]; }
export function atualizaSinais(dt, sala, olho) {
  if (modo !== 'segue' || !/nave|altar/.test(sala)) return; camera.getWorldDirection(_d);
  for (const n of SANTO) { const o = W.obj[n]; if (!o) continue; r0[n] ??= o.rotation.y; o.getWorldPosition(_p); const x = olho.x - _p.x, z = olho.z - _p.z, l = Math.hypot(x, z); if (l < 1.4 || (-x * _d.x - z * _d.z) / l > .30) continue; /* só muda fora do olhar */ o.rotation.y = r0[n] + Math.max(-1.35, Math.min(1.35, Math.atan2(x, z))); }
}
export function sobeParede(x, z, lado, y0 = .25, y1 = 6.2) {
  ray ||= new THREE.Raycaster(); S.nave.g.updateMatrixWorld(true); const bate = y => { ray.set(_p.set(x, y, z), _d.set(lado, 0, 0)); ray.far = 3; const h = ray.intersectObject(S.nave.g, true)[0]; return h ? h.point.x : null; }; const a = bate(.6) ?? bate(1.4), b = bate(2.6) ?? a; if (a === null) return;
  let i = 0; for (let y = y0; y < y1; y += .31) { const s = i++ % 2 ? 1 : -1; pegadaNaParede((y < 1.1 ? a : b) - lado * .012, y, z + .07 * s + .05 * Math.sin(y * 1.7), lado, s, .092); }
}
