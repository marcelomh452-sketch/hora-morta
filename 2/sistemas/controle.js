// CONTROLE: andar, correr, olhar, passos por superfície e interação (teclado, mouse e toque)
import { THREE, scene, camera, clamp, damp, fx } from './nucleo.js';
import { W, colide, altura } from './mundo.js'; import * as A from './som.js'; import { emitir } from './eventos.js';
const $ = s => document.querySelector(s);
export const P = { pos: new THREE.Vector3(0, -.9, 26), yaw: 0, pitch: 0, olho: 1.64, trava: true, corre: false, sens: 1, vel: 0, passo: 0, folego: 1, som: 'terra' };
const inp = { x: 0, y: 0 }, K = {}, _v = new THREE.Vector3(), _d = new THREE.Vector3(); let vy = 0, inc = 0;
export const poePlayer = (x, y, z, yaw = 0, pitch = 0) => { P.pos.set(x, y, z); P.pos.y = altura(x, z, y + .3).h; P.yaw = yaw; P.pitch = pitch; };
export function atualizaJogador(dt, t) {
  let mx = 0, my = 0; if (!P.trava) { mx = inp.x + (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); my = inp.y + (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } }
  const cor = (P.corre || K.ShiftLeft || K.ShiftRight) && my < -.2 && P.folego > .04; P.folego = clamp(P.folego + (cor ? -dt / 12 : dt / 6)); if (P.folego <= .04) { P.corre = false; $('#bcorre').classList.remove('dn'); }
  const escada = P.som === 'escada', sp = (cor ? 3.6 : 1.85) * (escada ? .72 : 1), s = Math.sin(P.yaw), c = Math.cos(P.yaw); P.vx = damp(P.vx || 0, (mx * c + my * s) * sp, 11, dt); P.vz = damp(P.vz || 0, (-mx * s + my * c) * sp, 11, dt);
  const ox = P.pos.x, oz = P.pos.z, n = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / .12)); for (let i = 0; i < n; i++) { const ax = P.pos.x, az = P.pos.z; P.pos.x += P.vx * dt / n; P.pos.z += P.vz * dt / n; colide(P.pos); const a = altura(P.pos.x, P.pos.z, P.pos.y); if (a.h > P.pos.y + .42) { P.pos.x = ax; P.pos.z = az; } }
  const a = altura(P.pos.x, P.pos.z, P.pos.y); P.som = a.som; if (a.h < P.pos.y - .5) { vy -= 9.8 * dt; P.pos.y = Math.max(a.h, P.pos.y + vy * dt); if (P.pos.y === a.h) { A.passo(a.som, 1.4); vy = 0; inc = .09; } } else { vy = 0; P.pos.y = damp(P.pos.y, a.h, 13, dt); }
  const v = Math.hypot(P.pos.x - ox, P.pos.z - oz) / Math.max(dt, 1e-4); P.vel = damp(P.vel, v, 9, dt); const o = P.passo; P.passo += P.vel > .25 ? dt * (1.9 + P.vel * 2.0) : 0; if (Math.floor(o / Math.PI) !== Math.floor(P.passo / Math.PI) && P.vel > .3) { A.passo(P.som, cor ? 1.1 : .72); emitir('passo', { som: P.som }); }
  inc = damp(inc, 0, 7, dt); const am = clamp(P.vel / 3), by = Math.abs(Math.sin(P.passo)) * .036 * am, bx = Math.cos(P.passo) * .018 * am; camera.position.set(P.pos.x + bx * c, P.pos.y + P.olho + by - inc + Math.sin(t * 1.3) * .004, P.pos.z - bx * s);
  camera.rotation.order = 'YXZ'; camera.rotation.set(P.pitch + Math.sin(t * .9) * .0016, P.yaw + Math.sin(t * .6) * .0016, Math.cos(P.passo) * .0035 * am); const f = camera.userData.baseFov + (cor ? 4 : 0); if (Math.abs(camera.fov - f) > .05) { camera.fov = damp(camera.fov, f, 6, dt); camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
}
// ---------- interação ----------
const acts = []; let cur = null;
export function acao(rotulo, alvo, fn, { r = 1.9, cos = .80, quando, id, dy = 2.4 } = {}) { const a = { rotulo, t: alvo, fn, r, cos, quando, id, dy }; acts.push(a); return a; }
export const listaAcoes = () => acts;
export function atualizaAcoes() {
  let m = null, bs = -9; if (!P.trava) { camera.getWorldDirection(_d); for (const a of acts) { if (a.quando && !a.quando()) continue; const p = typeof a.t === 'function' ? a.t(_v) : a.t.isVector3 ? _v.copy(a.t) : a.t.getWorldPosition(_v), dx = p.x - camera.position.x, dy = p.y - camera.position.y, dz = p.z - camera.position.z, h = Math.hypot(dx, dz), l = Math.hypot(h, dy) || .01; if (h > a.r || Math.abs(dy) > a.dy) continue; const c = (dx * _d.x + dy * _d.y + dz * _d.z) / l; if (c < a.cos - (h < .8 ? .3 : 0)) continue; const s = c * 2 - h * .3; if (s > bs) { bs = s; m = a; } } }
  if (m !== cur) { cur = m; $('#acao').classList.toggle('on', !!m); $('#mira').classList.toggle('on', !!m); } if (cur) { const r = typeof cur.rotulo === 'function' ? cur.rotulo() : cur.rotulo; if ($('#acaot').textContent !== r) $('#acaot').textContent = r; }
}
export const usa = () => { if (cur && !P.trava) { navigator.vibrate?.(10); emitir('interagir', { id: cur.id }); cur.fn(cur); } };
// ---------- entrada ----------
export function entradas(pausa) {
  const cv = $('#c'), J = $('#joy'), Jk = $('#joyk'); let jid = null, lid = null, jx = 0, jy = 0, lx = 0, ly = 0; const ui = e => e.target.closest?.('button,.painel,#menu,#papel,#pausa');
  const vira = (x, y) => { if (P.trava) return; P.yaw -= x * P.sens; P.pitch = clamp(P.pitch - y * P.sens, -1.4, 1.4); };
  document.addEventListener('pointerdown', e => { A.liga(); if (ui(e) || P.trava) return; if (e.pointerType === 'mouse') { if (!document.pointerLockElement) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch (_) { } } lid = e.pointerId; lx = e.clientX; ly = e.clientY; return; } if (e.clientX < innerWidth * .42 && jid === null) { jid = e.pointerId; jx = e.clientX; jy = e.clientY; J.style.left = jx + 'px'; J.style.top = jy + 'px'; J.classList.add('on'); Jk.style.transform = 'translate(-50%,-50%)'; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  document.addEventListener('pointermove', e => { if (e.pointerId === jid) { let dx = (e.clientX - jx) / 52, dy = (e.clientY - jy) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } inp.x = Math.abs(dx) < .12 ? 0 : dx; inp.y = Math.abs(dy) < .12 ? 0 : dy; Jk.style.transform = `translate(calc(-50% + ${dx * 44}px),calc(-50% + ${dy * 44}px))`; } else if (document.pointerLockElement) vira(e.movementX * .0021, e.movementY * .0021); else if (e.pointerId === lid) { const k = 3.3 / Math.max(innerWidth, 600); vira((e.clientX - lx) * k * 1.35, (e.clientY - ly) * k * 1.2); lx = e.clientX; ly = e.clientY; } });
  const solta = e => { if (e.pointerId === jid) { jid = null; inp.x = inp.y = 0; J.classList.remove('on'); } if (e.pointerId === lid) lid = null; }; document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);
  addEventListener('keydown', e => { if (e.repeat) return; K[e.code] = 1; if (e.code === 'KeyE' || e.code === 'Enter') usa(); if (e.code === 'Escape' || e.code === 'KeyP') pausa(); }); addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; inp.x = inp.y = 0; });
  $('#acao').addEventListener('pointerdown', e => { e.preventDefault(); usa(); }); $('#bcorre').addEventListener('pointerdown', () => { P.corre = !P.corre; $('#bcorre').classList.toggle('dn', P.corre); }); document.addEventListener('contextmenu', e => e.preventDefault());
}
