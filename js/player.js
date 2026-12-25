// Jogador: câmera, mãos, lanterna, crucifixo, toque/teclado, interação e interface
import { THREE, scene, camera, clamp, lerp, damp, rand, fx, tex, Q, setRes, smooth } from './core.js';
import { W, fb, flash, collide, makeCross, roomAt, los } from './world.js';
import * as A from './audio.js';
import { chars } from './chars.js';
const $ = s => document.querySelector(s), D = Math.PI / 180;
export const P = { pos: new THREE.Vector3(0, 0, 27), yaw: 0, pitch: 0, eye: 1.62, lock: true, lockLook: false, flashOn: false, hasFlash: true, hasCross: true, cross: 0, crossHeld: false, crossLock: false, fe: 1, run: false, bob: 0, shake: 0, kick: 0, roll: 0, push: new THREE.Vector3(), rigid: null, forced: null, stam: 1, speed: 0, dead: false, praying: false, flashK: 1, sens: 1, eyeT: 1.62 };
export const chest = new THREE.Vector3();
const inp = { x: 0, y: 0 }, keys = {};
// ---------- mãos ----------
let hands, hR, hL, holder;
export function buildHands() {
  hands = new THREE.Group(); camera.add(hands); scene.add(camera);
  const sk = new THREE.MeshStandardMaterial({ map: tex('mao'), normalMap: tex('skin_n', false), normalScale: new THREE.Vector2(.6, .6), roughness: .55, color: 0xb0a8a4 }), cl = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .95, side: THREE.DoubleSide, normalMap: tex('linen_n', false) });
  const mk = S => { const g = new THREE.Group(); for (const [n, m] of [['mao', sk], ['manga', cl]]) { const o = new THREE.Mesh(W.props[n + S], m); o.frustumCulled = false; g.add(o); } hands.add(g); return g; };
  hR = mk('R'); hL = mk('L');
  const c = makeCross(.30, 1); c.position.set(-.004, .055, .0); c.rotation.y = .12; hR.add(c); P.crossObj = c;
  // lanterna
  const met = new THREE.MeshStandardMaterial({ color: 0x1d1e20, metalness: .85, roughness: .38 }), chr = new THREE.MeshStandardMaterial({ color: 0x6d7074, metalness: 1, roughness: .32 }), lens = P.lens = new THREE.MeshBasicMaterial({ color: 0x222222 }), t = new THREE.Group();
  const cy = (a, b, h, m, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 22).rotateX(Math.PI / 2), m); o.position.z = z; t.add(o); }; cy(.017, .017, .16, met, .02); cy(.0185, .0185, .012, chr, -.035); cy(.0185, .0185, .012, chr, .085); cy(.017, .031, .045, met, -.085); cy(.033, .033, .02, chr, -.115); const l = new THREE.Mesh(new THREE.CircleGeometry(.029, 24), lens); l.rotation.y = Math.PI; l.position.z = -.1265; t.add(l); t.position.set(.004, -.002, 0); hL.add(t); P.torch = t;
  hands.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); hR.scale.setScalar(.92); hL.scale.setScalar(.92);
}
const hp = { ry: -.6, lx: 0 };
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), fdir = new THREE.Vector3(0, 0, -1);
export const viewDir = (o = new THREE.Vector3()) => o.set(0, 0, -1).applyQuaternion(camera.quaternion);
export function sees(p, cos = .8, wall = true) { _v.copy(p).sub(camera.position); const d = _v.length(); return _v.divideScalar(d).dot(viewDir(_d)) > cos && (!wall || los(camera.position, p)); }
export function groundY(x, z) { return z > 14 ? -.5 : z > 13.2 && Math.abs(x) < 1.6 ? lerp(0, -.5, smooth(13.2, 14, z)) : 0; }
export function placeP(x, z, yaw, pitch = 0) { P.pos.set(x, groundY(x, z), z); P.yaw = yaw; P.pitch = pitch; P.push.set(0, 0, 0); }
// olhar forçado para um alvo durante t segundos
export function lookAt(t, k = 4) { P.forced = t ? { t, k } : null; }
export function updatePlayer(dt, t) {
  let mx = 0, my = 0; if (!P.lock) { mx = inp.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); my = inp.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } }
  const run = (P.run || keys.ShiftLeft) && P.stam > .05 && my < -.3; P.stam = clamp(P.stam + (run ? -dt / 9 : dt / 7)); if (P.stam <= .05) P.run = false;
  const sp = (run ? 3.05 : 1.75) * (P.cross > .5 ? .62 : 1) * (P.slow || 1), s = Math.sin(P.yaw), c = Math.cos(P.yaw), vx = (mx * c + my * s) * sp, vz = (-mx * s + my * c) * sp;
  P.pos.x += (vx + P.push.x) * dt; P.pos.z += (vz + P.push.z) * dt; P.push.multiplyScalar(Math.exp(-dt * 4)); if (!P.rigid) collide(P.pos); P.pos.y = damp(P.pos.y, groundY(P.pos.x, P.pos.z), 12, dt); if (P.pos.z > 33) P.pos.z = 33;
  const v = Math.hypot(vx, vz); P.speed = damp(P.speed, v, 9, dt); const o = P.bob; P.bob += dt * (P.speed > .2 ? 2.1 + P.speed * 2.25 : 0); if (Math.floor(o / Math.PI) !== Math.floor(P.bob / Math.PI) && P.speed > .3) A.step(P.pos.z > 13.8, run ? 1.15 : .75);
  if (P.forced) { const T = P.forced.t.isVector3 ? P.forced.t : P.forced.t.getWorldPosition(_v); _d.copy(T).sub(camera.position); const y = Math.atan2(-_d.x, -_d.z), p = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); let dy = y - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const k = 1 - Math.exp(-P.forced.k * dt); P.yaw += dy * k; P.pitch += (p - P.pitch) * k; }
  P.eye = damp(P.eye, P.eyeT, 4, dt); P.shake = Math.max(0, P.shake - dt * 1.4); P.kick = damp(P.kick, 0, 6, dt);
  const amp = clamp(P.speed / 3), sh = P.shake * P.shake; const by = Math.abs(Math.sin(P.bob)) * .045 * amp, bx = Math.cos(P.bob) * .022 * amp, br = Math.sin(t * 1.35) * .006 * (1 + 2.2 * (P.threat || 0)) + Math.sin(t * 3.1) * .004 * (P.threat || 0);
  camera.position.set(P.pos.x + bx * c, P.pos.y + P.eye + by + br, P.pos.z - bx * s);
  camera.rotation.order = 'YXZ'; camera.rotation.set(clamp(P.pitch, -1.45, 1.45) + P.kick + Math.sin(t * .9) * .003 + rand(-1, 1) * sh * .05, P.yaw + Math.sin(t * .63) * .003 + (Math.sin(t * .51 + 1.3) * .35 + Math.sin(t * 1.17) * .25) * .007 * (1 + (P.threat || 0) * 1.6) + rand(-1, 1) * sh * .05, P.roll + Math.cos(P.bob) * .006 * amp + rand(-1, 1) * sh * .04);
  if (P.rigid) { camera.position.copy(P.rigid.p); if (P.rigid.free) camera.rotation.set(clamp(P.pitch, P.rigid.p0 ?? -.6, P.rigid.p1 ?? 1.2), clamp(P.yaw, P.rigid.y0 ?? -9, P.rigid.y1 ?? 9), (P.rigid.roll || 0) + rand(-1, 1) * sh * .04); else camera.rotation.set(P.pitch, P.yaw, P.rigid.roll || 0); camera.rotation.x += Math.sin(t * 1.4) * .006; }
  const fov = camera.userData.baseFov + (run ? 4 : 0) - P.cross * 5 + (P.fovAdd || 0); if (Math.abs(camera.fov - fov) > .05) { camera.fov = damp(camera.fov, fov, 6, dt); camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld(); chest.set(P.pos.x, P.pos.y + 1.45, P.pos.z);
  // crucifixo e lanterna
  const want = P.hasCross && (P.crossHeld || P.crossLock || keys.KeyC) && !P.dead && (!P.lock || P.crossLock) ? 1 : 0; P.cross = damp(P.cross, want, 7, dt);
  const asp = camera.aspect, wx = Math.min(1, asp / 1.6), on = P.hasFlash && P.flashOn; P.fl = damp(P.fl || 0, on ? 1 : 0, 9, dt);
  const sway = Math.sin(P.bob) * .012 * amp, sy = Math.abs(Math.cos(P.bob)) * .014 * amp;
  const cr = P.cross, tr = P.praying ? Math.sin(t * 38) * .0016 : 0, thr = P.threat || 0; hR.visible = cr > .02; hR.position.set(lerp(.30, .135, cr) * wx + sway + rand(-1, 1) * .004 * thr, lerp(-.62, -.135, cr) + sy + tr, lerp(-.30, -.46, cr)); hR.rotation.set(lerp(.9, .42, cr), .18, lerp(.2, -.05, cr) + rand(-1, 1) * .02 * thr);
  hL.visible = P.fl > .02; hL.position.set(-.235 * wx - sway * .8, lerp(-.60, -.235, P.fl) + sy * .8 + br * .5, -.40); hL.rotation.set(.10 + P.kick * .4, -.10, .08);
  // facho com atraso
  viewDir(_d); fdir.lerp(_d, 1 - Math.exp(-11 * dt)).normalize(); _v.set(-.16 * wx, -.17, -.30).applyQuaternion(camera.quaternion); flash.position.copy(camera.position).add(_v); flash.target.position.copy(flash.position).addScaledVector(fdir, 6); let nd = 9; for (const k in chars) { const c = chars[k]; if (c.root.visible && !c.oculto) nd = Math.min(nd, Math.hypot(c.root.position.x - camera.position.x, c.root.position.z - camera.position.z)); } let wd = 2.6; for (let q = .4; q < 2.6; q += .2) { const x = camera.position.x + _d.x * q, y = camera.position.y + _d.y * q, z = camera.position.z + _d.z * q; if (y < .1 || y > 3 || W.col.some(c => c.on && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && (!c.id && c.r === undefined || y < 1.1 || !c.r || c.x1 - c.x0 < .2 || c.z1 - c.z0 < .2))) { wd = q; break; } } P.nk = damp(P.nk ?? 1, Math.min(clamp(nd * nd / 15, .13, 1), clamp(wd * wd / 4.4, .16, 1)), 9, dt); W.key.position.copy(camera.position).addScaledVector(_d, .12); W.key.position.y -= .30; W.key.intensity = damp(W.key.intensity, clamp(1.75 - nd, 0, 1) * (W.keyOn === false || P.fkill ? 0 : 1) * (W.rooms[W.here || 'corr'].cur > .5 ? .05 : .7), 16, dt); const e = P.flashK * P.nk * (P.fkill ? 0 : 1); flash.intensity = damp(flash.intensity, on ? 40 * e : 0, 26, dt); P.lens && P.lens.color.setScalar(flash.intensity > 1 ? 6 * e : .05); flash.target.updateMatrixWorld(); { const b = W.bounds && W.bounds[W.here], o = flash.position; let h = 7; if (b) { for (const [p, d, a, z] of [[o.x, fdir.x, b[0], b[1]], [o.y, fdir.y, 0, 3.1], [o.z, fdir.z, b[2], b[3]]]) if (Math.abs(d) > 1e-4) h = Math.min(h, ((d > 0 ? z : a) - p) / d); } else if (fdir.y < 0) h = Math.min(h, (-.5 - o.y) / fdir.y); h = Math.max(.3, h - .25); fb.value.set(o.x + fdir.x * h, o.y + fdir.y * h, o.z + fdir.z * h, flash.intensity * .020 / (1 + h * .12)); }
  if (hands) for (const o of [hR, hL]) o.traverse(m => { if (m.material && m.material.isMeshStandardMaterial) { m.material.emissive?.setScalar(0); } });
}
// ---------- interação ----------
export const acts = []; let cur = null;
export function act(label, target, fn, { r = 1.7, once = true, cos = .72, wall = false, h = 0, when, hold = 0 } = {}) { const a = { label, t: target, fn, r, once, cos, wall, h, when, hold, on: true, remove() { a.on = false; const i = acts.indexOf(a); if (i >= 0) acts.splice(i, 1); if (cur === a) { cur = null; $('#act').classList.remove('on'); } } }; acts.push(a); return a; }
const wp = a => { const t = a.t.isVector3 ? _v.copy(a.t) : a.t.getWorldPosition(_v); t.y += a.h; return t; };
export function updateActs(dt) {
  let best = null, bs = -1; if (!P.lock) for (const a of acts) { if (a.when && !a.when()) continue; const p = wp(a), dx = p.x - camera.position.x, dy = p.y - camera.position.y, dz = p.z - camera.position.z, d = Math.hypot(dx, dz), l = Math.hypot(d, dy); if (d > a.r) continue; viewDir(_d); const c = (dx * _d.x + dy * _d.y + dz * _d.z) / l; if (c < a.cos - (d < .8 ? .25 : 0)) continue; const s = c * 2 - d * .35; if (s > bs) { bs = s; best = a; } }
  if (best !== cur) { cur = best; const b = $('#act'); b.classList.toggle('on', !!cur); if (cur) $('#actl').textContent = typeof cur.label === 'function' ? cur.label() : cur.label; } holdT = holding && cur && cur.hold ? holdT + dt : 0; if (cur && cur.hold) { $('#act').style.setProperty('--h', clamp(holdT / cur.hold)); if (holdT > cur.hold) { holding = false; fire(); } } else $('#act').style.setProperty('--h', 0);
}
let holding = false, holdT = 0; function fire() { const a = cur; if (!a) return; if (a.once) a.remove(); holdT = 0; navigator.vibrate?.(12); a.fn(a); }
export const press = () => { if (cur && !P.lock) { if (cur.hold) holding = true; else fire(); } }; export const release = () => holding = false;
export const clearActs = () => { while (acts.length) acts[0].remove(); cur = null; $('#act').classList.remove('on'); };
// ---------- entrada ----------
let onTapCb = null; export const onSkip = f => onTapCb = f;
export function initInput() {
  const cv = $('#c'), J = $('#joy'), K = $('#joyk'); let jid = null, lid = null, jx = 0, jy = 0, lx = 0, ly = 0, moved = 0;
  const ui = e => e.target.closest && e.target.closest('button,.panel,#menu,#note,#choice');
  document.addEventListener('pointerdown', e => { A.unlock(); if (ui(e)) return; if (e.pointerType === 'mouse') { if (P.playing && !document.pointerLockElement) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch (_) { } lid = e.pointerId; lx = e.clientX; ly = e.clientY; } return; } if (e.clientX < innerWidth * .42 && jid === null && e.clientY > innerHeight * .22) { jid = e.pointerId; jx = e.clientX; jy = e.clientY; J.style.left = jx + 'px'; J.style.top = jy + 'px'; J.classList.add('on'); K.style.transform = 'translate(-50%,-50%)'; } else if (lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  document.addEventListener('pointermove', e => { if (e.pointerId === jid) { let dx = (e.clientX - jx) / 52, dy = (e.clientY - jy) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } inp.x = Math.abs(dx) < .12 ? 0 : dx; inp.y = Math.abs(dy) < .12 ? 0 : dy; K.style.transform = `translate(calc(-50% + ${dx * 44}px),calc(-50% + ${dy * 44}px))`; } else if (document.pointerLockElement) turn(e.movementX * .0021, e.movementY * .0021); else if (e.pointerId === lid) { const k = 3.3 / Math.max(innerWidth, 600); turn((e.clientX - lx) * k * 1.35, (e.clientY - ly) * k * 1.2); lx = e.clientX; ly = e.clientY; } });
  const up = e => { if (e.pointerId === jid) { jid = null; inp.x = inp.y = 0; J.classList.remove('on'); } if (e.pointerId === lid) lid = null; }; document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  const turn = (x, y) => { if (P.lockLook || (P.forced && P.forced.k > 2)) return; P.yaw -= x * P.sens; P.pitch = clamp(P.pitch - y * P.sens, -1.35, 1.35); };
  addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = 1; if (e.code === 'KeyE' || e.code === 'Enter') press(); if (e.code === 'KeyF') toggleFlash(); if (e.code === 'Space') onTapCb && onTapCb(); if (/Digit[1-4]/.test(e.code)) document.querySelectorAll('#choice button')[+e.code[5] - 1]?.click(); }); addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyE') release(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  const b = $('#act'); b.addEventListener('pointerdown', e => { e.preventDefault(); press(); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, release);
  const c = $('#bcross'); c.addEventListener('pointerdown', e => { e.preventDefault(); P.crossHeld = true; c.classList.add('dn'); try { c.setPointerCapture(e.pointerId); } catch (_) { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, () => { P.crossHeld = false; c.classList.remove('dn'); });
  $('#bskip').addEventListener('click', () => onTapCb && onTapCb()); $('#bflash').addEventListener('click', toggleFlash); $('#brun').addEventListener('click', () => { P.run = !P.run; $('#brun').classList.toggle('dn', P.run); }); document.addEventListener('contextmenu', e => e.preventDefault());
}
export function toggleFlash() { if (P.lock || !P.hasFlash || P.flashDead) return; P.flashOn = !P.flashOn; A.sfx('trancada', { vol: .35, rate: 2 }); $('#bflash').classList.toggle('dn', P.flashOn); }
export const setFlash = v => { P.flashOn = v; $('#bflash').classList.toggle('dn', v); };
// ---------- interface ----------
export const ui = {
  sub(who, txt, cls = '') { const s = $('#sub'); s.className = txt ? 'on ' + cls : ''; if (txt) { $('#who').textContent = who || ''; $('#txt').textContent = txt; } },
  pular(v) { $('#bskip').classList.toggle('on', v); },
  goal(t) { const g = $('#goal'); g.classList.remove('on'); clearTimeout(ui._g); if (t) setTimeout(() => { $('#goalt').textContent = t; g.classList.add('on'); ui._g = setTimeout(() => g.classList.remove('on'), 9000); }, 350); ui.lastGoal = t; },
  hint(t, s = 5) { const h = $('#hint'); h.textContent = t; h.classList.add('on'); clearTimeout(ui._h); ui._h = setTimeout(() => h.classList.remove('on'), s * 1000); },
  hud(v) { document.body.classList.toggle('hud', v); },
  choose(opts, time, title) { return new Promise(r => { const c = $('#choice'), was = P.lock; P.lock = true; document.exitPointerLock?.(); $('#ctitle').textContent = title || ''; const l = $('#clist'); l.textContent = ''; const end = i => { clearTimeout(tm); c.classList.remove('on'); P.lock = was; setTimeout(() => r(i), 60); }; opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => end(i); l.append(b); }); const tb = $('#ctime'); tb.style.transition = 'none'; tb.style.transform = 'scaleX(1)'; tb.style.opacity = time ? 1 : 0; const tm = time ? setTimeout(() => end(-1), time * 1000) : 0; c.classList.add('on'); if (time) requestAnimationFrame(() => requestAnimationFrame(() => { tb.style.transition = `transform ${time}s linear`; tb.style.transform = 'scaleX(0)'; })); }); },
  note(title, body, { img, cls = '' } = {}) { return new Promise(r => { const n = $('#note'), was = P.lock; P.lock = true; document.exitPointerLock?.(); A.sfx('pagina'); $('#nt').textContent = title; $('#nb').textContent = body; const im = $('#ni'); im.style.display = img ? 'block' : 'none'; if (img) im.style.backgroundImage = `url(${img})`; n.className = 'on ' + cls; $('#nclose').onclick = () => { n.className = ''; P.lock = was; A.sfx('pagina', { rate: 1.2 }); r(); }; }); },
  text(t, s = 3.4) { return new Promise(r => { const e = $('#card'); e.textContent = t; e.classList.add('on'); setTimeout(() => { e.classList.remove('on'); setTimeout(r, window.FAST ? 4 : 900); }, window.FAST ? 4 : s * 1000); }); },
  // apertar várias vezes: resolve true/false
  mash(label, n, time) { return new Promise(r => { const m = $('#mash'), b = $('#mashb'); $('#mashl').textContent = label; let k = 0, dead = false; const set = () => m.style.setProperty('--k', k / n); set(); m.classList.add('on'); const end = v => { if (dead) return; dead = true; clearInterval(iv); m.classList.remove('on'); b.onpointerdown = null; removeEventListener('keydown', kd); r(v); }; const hit = e => { e.preventDefault?.(); k++; set(); navigator.vibrate?.(18); P.shake = Math.min(.5, P.shake + .12); if (k >= n) end(true); }; b.onpointerdown = hit; const kd = e => { if (e.code === 'KeyE' || e.code === 'Space') hit(e); }; addEventListener('keydown', kd); let T = 0; const iv = setInterval(() => { T += .1; k = Math.max(0, k - .16); set(); if (time && T > time) end(false); }, 100); }); }
};
export function updateHud(dt) { const f = $('#fe'); f.style.setProperty('--f', P.fe); f.classList.toggle('low', P.fe < .35); }
