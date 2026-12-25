// Áudio: vozes, efeitos, ambiente e som 3D
import { file, camera, THREE, clamp, rand, pick } from './core.js';
let ctx, master, busS, busV, busA, comp, rev;
const buf = {}, loops = {};
export const listen = new THREE.Vector3();
export function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } // iPhone: toca mesmo com a chave no silencioso
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.attack.value = .002;
    master = ctx.createGain(); master.gain.value = .95; comp.connect(master).connect(ctx.destination);
    [busS, busV, busA] = [0, 0, 0].map(() => { const g = ctx.createGain(); g.connect(comp); return g; }); busV.gain.value = 1.15;
    rev = ctx.createConvolver(); const n = ctx.sampleRate * 1.5 | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } rev.buffer = b; const rg = ctx.createGain(); rg.gain.value = .22; rev.connect(rg).connect(comp);
  }
  if (ctx.state !== 'running') ctx.resume();
}
const raw = {};
export async function fetchAudio(names) { await Promise.all(names.map(async n => { const b = await file('sons', n); if (b) raw[n] = b; else console.warn('som', n); })); }
async function get(n) { if (buf[n]) return buf[n]; if (!raw[n] || !ctx) return null; const p = ctx.decodeAudioData(raw[n].slice(0)); buf[n] = await p; delete raw[n]; return buf[n]; }
export function predecode(max = 1e9) { return Object.keys(raw).filter(n => raw[n] && raw[n].byteLength < max).reduce((p, n) => p.then(() => get(n)).catch(() => { }), Promise.resolve()); }
function panner(pos) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.4; p.rolloffFactor = 1.1; p.maxDistance = 40; setP(p, pos); return p; }
function setP(p, v) { if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else p.setPosition(v.x, v.y, v.z); }
// toca um efeito. pos = Vector3 ou objeto 3D
export function sfx(n, { vol = 1, rate = 1, pos, delay = 0, lp, dry } = {}) {
  if (!ctx) return; get(n = 's_' + n).then(b => {
    if (!b) return; const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = vol; let o = s; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); o = f; } o.connect(g);
    if (pos) { const p = panner(pos.isVector3 ? pos : pos.getWorldPosition(new THREE.Vector3())); g.connect(p); p.connect(busS); p.connect(rev); } else { g.connect(busS); if (!dry) g.connect(rev); } s.start(ctx.currentTime + delay);
  });
}
export const step = (wet, v = 1) => sfx((wet ? 'lama' : 'passo') + (1 + Math.random() * (wet ? 3 : 6) | 0), { vol: v * rand(.7, 1), rate: rand(.9, 1.08) });
export function loop(n, vol = 1, fade = 1.5, { rate = 1, pos } = {}) {
  if (!ctx) return; let l = loops[n];
  if (!l) { if (vol <= 0) return; l = loops[n] = { g: ctx.createGain(), v: 0 }; l.g.gain.value = 0; if (pos) { l.p = panner(pos); l.g.connect(l.p).connect(busA); } else l.g.connect(busA); get('s_' + n).then(b => { if (!b) return; const s = l.s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .05; s.loopEnd = b.duration - .06; s.playbackRate.value = rate; s.connect(l.g); s.start(0, Math.random() * b.duration * .5); }); }
  if (l.v !== vol) { l.v = vol; const t = ctx.currentTime; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(vol, t, fade / 3); } if (l.s && l.s.playbackRate.value !== rate) l.s.playbackRate.value = rate;
}
export function stopLoops(f = 1, except = []) { for (const n in loops) if (!except.includes(n)) loop(n, 0, f); }
let voice = null; const an = { a: null, d: null };
export function stopVoice() { if (voice) { try { voice.s.stop(); } catch (e) { } voice = null; } }
// fala: devolve promessa que resolve no fim; anima a boca pelo volume
export async function speak(n, { pos, char, vol = 1 } = {}) {
  stopVoice(); const b = ctx && await get(n); if (!b) { await new Promise(r => setTimeout(r, window.FAST ? 4 : 1800)); return; }
  const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = vol; an.a ||= ctx.createAnalyser(); an.a.fftSize = 512; an.d ||= new Uint8Array(512); s.connect(g); g.connect(an.a);
  const p = pos || (char && char.B.head); if (p) { const q = panner(p.isVector3 ? p : p.getWorldPosition(new THREE.Vector3())); q.refDistance = 2.6; q.rolloffFactor = .7; g.connect(q); q.connect(busV); q.connect(rev); } else g.connect(busV);
  const me = voice = { s, char }; s.start(); return new Promise(r => { s.onended = () => { if (char) char.jaw = 0; if (voice === me) voice = null; r(); }; setTimeout(r, b.duration * 1000 + 700); });
}
export function update(dt) {
  if (!ctx) return; const L = ctx.listener, e = camera.matrixWorld.elements, t = ctx.currentTime;
  if (L.positionX) { L.positionX.value = e[12]; L.positionY.value = e[13]; L.positionZ.value = e[14]; L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10]; L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6]; } else { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
  if (voice && voice.char && an.a) { an.a.getByteTimeDomainData(an.d); let m = 0; for (let i = 0; i < 512; i += 4) m += Math.abs(an.d[i] - 128); const v = clamp(m / 128 / 20), C = voice.char; C.jaw += (v - C.jaw) * Math.min(1, dt * 22); an.f ||= new Uint8Array(256); an.a.getByteFrequencyData(an.f); let lo = 1, hi = 1; for (let i = 3; i < 9; i++) lo += an.f[i]; for (let i = 16; i < 34; i++) hi += an.f[i] * .42; const w = clamp((hi / lo - .55) * 2.2, -1, 1); C.vw = (C.vw || 0) + (w - (C.vw || 0)) * Math.min(1, dt * 14); }
}
export const setMaster = v => { if (master) master.gain.setTargetAtTime(v, ctx.currentTime, .1); };
export const suspend = v => { if (ctx) v ? ctx.suspend() : ctx.resume(); };
export const now = () => ctx ? ctx.currentTime : 0;
// silêncio antes do susto: o ambiente some por um instante
export function hush(t = 1.4) { if (!ctx) return; const n = ctx.currentTime, g = busA.gain; g.cancelScheduledValues(n); g.setTargetAtTime(.04, n, .18); g.setTargetAtTime(1, n + t, .9); }
