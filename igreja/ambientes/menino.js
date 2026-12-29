// ETAPA 3: o menino do sétimo banco, a desconexão, o puxão no ombro e a sacristia. O texto vem de roteiro/menino.js.
import { THREE, scene, camera, fx, Q, clamp, damp, lerp, smooth } from '../sistemas/nucleo.js'; import { W, sol, altura, porta, colide, iluminaPorSonda } from '../sistemas/mundo.js'; import { P, acao, treme } from '../sistemas/controle.js'; import * as A from '../sistemas/som.js'; import * as D from '../sistemas/dialogo.js';
import { molde, Pessoa, GENTE, repintaGente } from '../sistemas/gente.js'; import { preparaRosto, coleira } from '../sistemas/rosto.js'; import * as CP from '../sistemas/corpo.js'; import { EL, Z, ANT, encara, cochicha, interrompe, retoma, firme } from './missa.js'; import { emitir } from '../sistemas/eventos.js'; import { S, dia, falha } from '../sistemas/materiais.js'; import R from '../roteiro/menino.js'; import RS from '../roteiro/sacristia.js'; import * as SC from './sacristia.js'; import { C } from '../sistemas/clima.js';
const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const BX = -1.47, BZ = Z(2), JO = V(-.80, 0, BZ - .24); // onde ele senta e onde Tomás se ajoelha
let men, F, col, est_ = 'nada', volta = 0, dep, aoFim, cry, pres, resp, murm, relogio = 0, lean = 0, iso = 0, isoA = 0, erg = 0, sorr = 0, pux = null, guia = null, apertou = 0, segue_ = null; const T = [];
export const est = () => est_, escolhas = () => { try { return JSON.parse(localStorage.getItem('horamorta2_escolhas')) || {}; } catch (e) { return {}; } }; const guarda = (k, v) => { try { localStorage.setItem('horamorta2_escolhas', JSON.stringify({ ...escolhas(), [k]: v })); } catch (e) { } };
// ---------- valores que mudam devagar ----------
const vai = (o, k, para, dur, f) => { for (let i = T.length - 1; i >= 0; i--) if (T[i].o === o && T[i].k === k) T.splice(i, 1); return new Promise(r => T.push({ o, k, a: o[k] ?? 0, b: para, t: 0, dur, f: f || ease, r })); };
const anda = dt => { for (let i = T.length - 1; i >= 0; i--) { const x = T[i]; x.t += dt; x.o[x.k] = lerp(x.a, x.b, x.f(clamp(x.t / x.dur))); if (x.t >= x.dur) { T.splice(i, 1); x.r(); } } };
const est3 = { lean: 0, iso: 0, erg: 0, fov: .94, olho: 1.64, giro: 0 };
const olhaPara = (p, dur = .9, f = 1) => { guia = { p, t: 0, dur, f }; };
const cabeca = v => men.g.localToWorld((v || V(0, 0, 0)).copy(men.X[men.m.ix.Head]).add({ x: 0, y: .07, z: .05 }));
const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0);
// ---------- preparação ----------
export async function preparaMenino(d) {
  dep = d; const m = await molde('menino'); men = new Pessoa(m, { id: 'menino', nivel: 0, papel: 'menino' }); GENTE.splice(GENTE.indexOf(men), 1); F = await preparaRosto(men); men.morfNivel = 1; col = coleira(F.u.uLz); scene.add(men.g, col); men.g.visible = col.visible = false; F.vel = 99;
  ventiladores(); lavatorio();
  acao('Falar com o menino', () => cabeca(_c), conversa, { r: 2.3, cos: .72, id: 'menino', quando: () => est_ === 'procura', dy: 3 });
  await SC.preparaSacristia({ ...d, LAV });
}
const POSEB = { assento: .458, hz: .10, maos: 'coleira', curva: .34 };
export function para() { volta++; T.length = 0; est_ = 'nada'; men && (men.g.visible = col.visible = false); for (const s of [cry, pres, resp, murm]) s?.para(.3); cry = pres = resp = murm = null; A.isola(0, .1); fx.longe = 0; pux = guia = segue_ = null; P.preso = null; P.semAcao = P.travaAnda = false; SC.para(); luzesNave(0, true); document.body.classList.remove('cena'); Object.assign(est3, { lean: 0, iso: 0, erg: 0, fov: .94, olho: 1.64, giro: 0 }); $('#objetivo').classList.remove('on'); if (EL.mulher) { EL.mulher.toque = null; EL.mulher.vira = 0; EL.mulher.papel = 'confissao'; } }
const objetivo = t => { $('#objetivo').textContent = 'Objetivo: ' + t; $('#objetivo').classList.add('on'); };
function sentaMenino() {
  men.em(BX, 0, BZ, Math.PI - .06, 'nave').pose('sentado', POSEB); men.g.visible = col.visible = true; Object.assign(F, { garra: 0, naopisca: false, lagr: 1, pup: .42, baixa: .9, olha: null, treme: 1, fecha: 0, sangue: undefined }); for (const k in F.a) F.a[k] = F.v[k] = 0; F.a.triste = 1; men.olha = null; men.tomba = 0; men.cab = [0, .55]; men.soluco = 1; men.resp = 2.3; men.rostoA = 0; men.fala = 0; men.vozAmp = null; for (let i = 0; i < 4; i++) men.atualiza(.3, i * .3);
}
// ---------- começo: Tomás livre na nave, o choro vem do sétimo banco ----------
export function procura(fim) { para(); aoFim = fim; est_ = 'procura'; sentaMenino(); dep.choro(3, 1); }
// ---------- a conversa ----------
function jeito(j) {
  if (!j) return; vai(F.a, 'triste', j.triste ?? .8, 1.2); men.soluco = j.soluco || 0; men.resp = j.resp || 1.4; vai(men.cab, 1, (j.baixa ?? .4) * (j.olha ? .6 : 1), .9); vai(F, 'baixa', j.olha ? 0 : .55 + (j.baixa || 0) * .6, .7); men.olha = j.olha ? () => _b.copy(camera.position) : null; F.olha = men.olha; F.treme = clamp((j.resp || 1) - 1);
  if (j.aperta) { apertou = 1.6; men.pose('sentado', { ...POSEB, curva: .30 }, .6); } if (j.limpa) { const v = volta; for (const [s, k] of [[1.6, 1], [3.6, 0]]) D.aguarda(s).then(() => { if (v === volta) { men.gmR = 'Right'; men.rostoA = k; } }); }
}
const falaMenino = f => { cry?.vol(0, .25); return D.fala(f, { quem: men, pos: cabeca(V(0, 0, 0)), junto: true, vol: f.voz === 3 ? 1.12 : 1 }); };
const isola = (k, s = 5) => { vai(est3, 'iso', k, s); A.isola(k, s); };
async function conversa() {
  if (est_ !== 'procura') return; est_ = 'conversa'; const v = volta, vivo = () => v === volta; emitir('menino', { fase: 'conversa' }); firme(true); $('#objetivo').classList.remove('on');
  // ajoelha ao lado do banco, na altura dele
  const YB = Math.atan2(-(BX + .03 - JO.x), -(BZ - .08 - JO.z)); let y = P.yaw - YB; P.yaw = YB + y - Math.round(y / 6.28318) * 6.28318; P.travaAnda = true; P.preso = { yaw0: YB, lim: 3.2, pit: 1.2, fov: .94, o: [0, 0, 0] }; CP.ajoelha(YB, 1.5); est3.olho = P.olho; vai(P.pos, 'x', JO.x, 1.35); vai(P.pos, 'z', JO.z, 1.35); vai(est3, 'olho', 1.02, 1.6); olhaPara(() => cabeca(_c), 1.5); A.passo('madeira', .7); D.aguarda(.9).then(() => vivo() && A.sfx('porta_range', { pos: V(-1, .2, BZ), vol: .10, rate: 1.9 }));
  vai(men.g.rotation, 'y', Math.PI - .42, 2.6); men.pose('sentado', { ...POSEB, curva: .24 }, 2.2, .3); dep.choro(0, 1.4); cry = await A.toca('choro_1', { vol: 0, pos: cabeca(V(0, 0, 0)), ref: 1, laco: true, junto: true }); cry?.vol(.75, 1.2); resp = await A.toca('respira_tensa', { vol: 0, laco: true, junto: true }); await D.aguarda(1.7); if (!vivo()) return; P.preso.lim = 1.95;
  for (const f of R.conversa) {
    if (f.isola !== undefined) { isola(f.isola); resp?.vol(Math.pow(f.isola, 1.6) * .55, 3); if (f.isola > .25) { cry?.para(1.5); cry = null; } } if (f.olhares !== undefined) encara(f.olhares);
    if (f.opcoes) { const o = await D.pergunta(f.opcoes); if (!vivo()) return; guarda(f.pergunta, o.id); emitir('escolha', { pergunta: f.pergunta, id: o.id }); await D.aguarda(.25); await D.fala({ ...o, quem: 'tomas' }, { junto: true }); if (!vivo()) return; await D.aguarda(.75); if (!vivo()) return; jeito(o.resposta.jeito); await falaMenino(o.resposta); if (!vivo()) return; await D.aguarda(1.1); }
    else if (f.espera) { if (f.chora) cry?.vol(f.chora * .8, .4); await D.aguarda(f.espera); }
    else { if (f.quem === 'menino') { jeito(f.jeito); await D.aguarda(.35); if (!vivo()) return; await falaMenino(f); if (!vivo()) return; cry?.vol(.4, .6); } else { cry?.vol(.35, .5); await D.fala(f, { junto: true }); } if (!vivo()) return; await D.aguarda(.55); }
    if (!vivo()) return;
  }
  sorriso(vivo);
}
// ---------- silêncio, a cabeça que sobe e o sorriso ----------
async function sorriso(vivo) {
  est_ = 'silencio'; men.soluco = 0; men.resp = .15; F.treme = 0; vai(F.a, 'triste', 0, .5); isola(1, .9); resp?.vol(.10, .8); encara(1); men.olha = null; F.olha = null; F.naopisca = true; men.rostoA = 0; vai(men.cab, 1, .74, .8); emitir('menino', { fase: 'silencio' });
  await D.aguarda(2.9); if (!vivo()) return; F.garra = 1; F.sangue = 0; est_ = 'sorriso'; P.preso.lim = 1.3; pres = await A.toca('presenca', { vol: 0, laco: true, junto: true }); pres?.vol(.20, 6); resp?.vol(.12, 5);
  // os olhos chegam antes da cabeça
  olhaPara(() => cabeca(_c), 2.2, .7); men.olha = () => _b.copy(camera.position); F.olha = men.olha; men.cab[1] = 1.15; est3.erg = 0; vai(est3, 'erg', 1, 5.4); vai(F, 'baixa', 0, 2.4); vai(est3, 'fov', .76, 9); await D.aguarda(2.6); if (!vivo()) return; vai(F.a, 'arregala', 1, 3.6); vai(F, 'pup', .62, 8); await D.aguarda(4.6); if (!vivo()) return;
  vai(F.a, 'sorriso', 1, 3.4); await D.aguarda(3.0); if (!vivo()) return; vai(F.a, 'rasgo', .42, 4.6); vai(F, 'sangue', .36, 5); A.toca('mandibula', { vol: .35, junto: true, pos: cabeca(V(0, 0, 0)) }); await D.aguarda(3.8); if (!vivo()) return;
  vai(F.a, 'mandibula', .10, 2.4); vai(men, 'tomba', .16, 5); await falaMenino(R.sorriso[0]); if (!vivo()) return; luzesNave(1); vai(est3, 'lean', 1, 4.2); vai(F.a, 'rasgo', .82, 4.2); vai(F, 'sangue', .72, 4.2); vai(est3, 'fov', .62, 7); pres?.vol(.45, 3); await D.aguarda(2.5); if (!vivo()) return;
  vai(men, 'tomba', .30, 4.5); await falaMenino(R.sorriso[1]); if (!vivo()) return; vai(F.a, 'rasgo', 1, 2.4); vai(F.a, 'arregala', .24, 3.4); vai(F.a, 'mandibula', .85, 3.2); vai(F, 'pup', .68, 3); vai(est3, 'lean', 1.35, 3.6); pres?.vol(.62, 2.5); A.toca('mandibula', { vol: .55, rate: .8, junto: true, pos: cabeca(V(0, 0, 0)) }); poeMulher(); await D.aguarda(3.7); if (!vivo()) return;
  puxao(vivo);
}
// ---------- a mulher puxa o ombro ----------
const ombro = () => { const c = CP.corpo(); return c.g.localToWorld(_a.copy(c.X[c.m.ix.RightArm])).add({ x: .02, y: .055, z: 0 }); };
function poeMulher() { const m = EL.mulher; m.papel = 'confissao'; m.cam = null; m.girar = undefined; m.g.visible = true; m.encara = true; m.em(-.02, 0, BZ - .62, -Math.PI / 2 + .12, 'nave').pose('em_pe', { pz: 0, maos: 'lado', curva: .30 }); m.cab = [0, 0]; m.rostoA = 0; m.olha = () => _b.copy(camera.position); m.toque = { s: 'Left', p: ombro, k: 0 }; for (let i = 0; i < 4; i++) m.atualiza(.2, i); }
async function puxao(vivo) {
  est_ = 'puxao'; const m = EL.mulher; m.aflito = 1; EL.antonio.aflito = .8; A.sfx('agarra', { vol: 1.15 }); vai(m.toque, 'k', 1, .11, x => 1 - (1 - x) ** 3); D.fala(R.volta[0], { quem: m, pos: V(-.05, 1.45, BZ - .6), vol: 1.6 }).then(() => { if (vivo()) depois(vivo); }); await D.aguarda(.09); if (!vivo()) return;
  // tudo volta de uma vez
  A.isola(0, .02); luzesNave(0); est3.iso = 0; T.splice(0, T.length, ...T.filter(x => x.o === m.toque)); fx.longe = 0; pres?.para(.03); resp?.para(.05); pres = resp = null; A.sfx('ombro', { vol: 1.1 }); A.sfx('agarra2', { vol: 1.0, delay: .05 }); CP.corpo() && (CP.corpo().ombro = .5); A.toca('susto', { vol: 1, junto: true }); pux = { t: 0 }; guia = null; P.travado = 1; est3.fov = .98; W.sombra = 1; treme([80, 30, 40]); emitir('menino', { fase: 'puxao' });
  D.aguarda(.62).then(() => { if (!vivo()) return; vai(m.toque, 'k', 0, .8); m.pose('em_pe', { pz: 0, maos: 'aperta', curva: .20 }, .9); }); await D.aguarda(1.25); if (!vivo()) return; interrompe(.45); A.toca('murmurio', { vol: 0, laco: true, pos: V(0, 1.2, 7), ref: 6 }).then(s => { if (!vivo()) return s?.para(); murm = s; s?.vol(.36, 1.8); }); cochicha(true);
}
async function depois(vivo) { // constrangimento
  const m = EL.mulher, L = R.volta, pm = () => m.g.localToWorld(V(0, 1.42, .1)); est_ = 'constrange'; await D.aguarda(.35); if (!vivo()) return; await D.fala(L[1], { quem: m, pos: pm() }); if (!vivo()) return;
  CP.levanta(1.5); vai(est3, 'olho', 1.64, 1.6); olhaPara(() => m.g.localToWorld(_c.set(0, 1.42, 0)), 2.0, .8); vai(m.toque, 'k', 0, 1.1); m.pose('em_pe', { pz: 0, maos: 'aperta', curva: .03 }, 1.4, .3); A.sfx('porta_range', { pos: V(-1, .2, BZ), vol: .08, rate: 1.7 }); anto(ROTA.frente); await D.aguarda(.5); if (!vivo()) return; await D.fala(L[2], { junto: false }); if (!vivo()) return; await D.aguarda(.4); await D.fala(L[3], { quem: m, pos: pm() }); if (!vivo()) return;
  olhaPara(() => _c.set(BX, .75, BZ), 1.1, .9); m.olha = () => _c.set(BX, .7, BZ); await D.aguarda(1.7); if (!vivo()) return; await D.fala(L[4], {}); if (!vivo()) return; // a mulher procura alguém nos bancos que confirme
  m.olha = V(2.4, 1.2, 6.8); await D.aguarda(1.0); if (!vivo()) return; m.olha = V(-2.6, 1.2, 4.6); await D.aguarda(1.0); if (!vivo()) return; m.olha = () => _b.copy(camera.position); await D.aguarda(.4); if (!vivo()) return; await D.fala(L[5], { quem: m, pos: pm() }); if (!vivo()) return;
  await D.aguarda(1.6); if (!vivo()) return; const a = EL.antonio; a.olha = () => _b.copy(camera.position); olhaPara(() => a.g.localToWorld(_c.set(0, 1.45, 0)), 1.6, .8); await D.fala(L[6], { quem: a, pos: a.g.localToWorld(V(0, 1.6, .1)), vol: 1.15, ref: 3.6 }); if (!vivo()) return; segueAntonio(vivo);
}
// ---------- padre Antônio vai na frente até a sacristia ----------
const ROTA = { frente: [[1.75, -5.05], [2.05, -3.4], [1.35, -1.25], [.55, -.75]], altar: [[1.9, -1.35], [3.15, -1.5]], corredor: [[3.75, -1.5], [4.9, -1.5], [6.2, -1.6], [6.68, -2.05]], sacristia: [[6.7, -2.9], [6.95, -3.35], [7.38, -3.80]], volta: [[6.95, -3.25], [6.7, -2.85], [6.68, -2.0], [5.0, -1.5], [3.3, -1.5], [2.3, -2.4], [2.0, -4.6], [1.2, -5.1], [0, -5.12]] };
const anto = (r, vel = .95) => new Promise(f => { const a = EL.antonio; a.pose('em_pe', { pz: 0, maos: 'frente' }, .8); a.girar = undefined; a.anda(r, f, vel); });
const chegou = (d, sala) => new Promise(r => { segue_ = { d, sala, r }; });
async function segueAntonio(vivo) {
  est_ = 'seguir'; dep.salva('sacristia'); P.preso = null; P.travaAnda = false; P.travado = 0; P.olho = 1.64; objetivo(R.objetivos.seguir); emitir('objetivo', { id: 'seguir' }); const a = EL.antonio, m = EL.mulher; m.toque = null;
  await D.aguarda(.8); if (!vivo()) return; a.olha = null; await anto(ROTA.altar); if (!vivo()) return; porta('porta_altar', true); a.olha = () => _b.copy(camera.position); await chegou(4.6); if (!vivo()) return; a.olha = null; encara(.35); cochicha(false); murm?.vol(.18, 4);
  await anto(ROTA.corredor); if (!vivo()) return; porta('porta_sacristia', true); a.olha = () => _b.copy(camera.position); await chegou(3.6); if (!vivo()) return; a.olha = null; murm?.para(4); murm = null; encara(0); await anto(ROTA.sacristia); if (!vivo()) return; a.girar = Math.atan2(6.6 - 7.38, -3.0 + 3.80); a.olha = () => _b.copy(camera.position); await chegou(1.9, 'sacr'); if (!vivo()) return; sacristia(vivo);
}
async function sacristia(vivo) {
  est_ = 'sacristia'; $('#objetivo').classList.remove('on'); const a = EL.antonio; P.travaAnda = true; a.girar = undefined; { let g = Math.atan2(P.pos.x - a.g.position.x, P.pos.z - a.g.position.z); a.girar = g; } vai(P.pos, 'x', 6.02, 1.8); vai(P.pos, 'z', -3.74, 1.8); a.girar = Math.atan2(6.02 - a.g.position.x, -3.74 - a.g.position.z); D.aguarda(.5).then(() => vivo() && A.passo('pedra', .5)); D.aguarda(1.1).then(() => vivo() && A.passo('pedra', .4)); olhaPara(() => a.g.localToWorld(_c.set(0, 1.55, 0)), 2.0, .8); const pa = () => a.g.localToWorld(V(0, 1.55, .1)); await D.aguarda(1.7); if (!vivo()) return;
  const esp = [.7, .8, 1.0, 1.1, 1.0, 1.2, .8]; const falas = R.sacristia.filter(f => f.id !== 's07'); for (let i = 0; i < falas.length; i++) { const f = falas[i], n = f.quem === 'antonio'; if (n) { a.gesto = i === 2 ? .4 : 0; } await D.fala(f, { quem: n ? a : null, pos: pa() }); a.gesto = 0; if (!vivo()) return; await D.aguarda(esp[i]); if (!vivo()) return; }
  await D.fala(RS.chegada[0], { quem: a, pos: pa() }); if (!vivo()) return; await D.aguarda(.7); if (!vivo()) return; W.portas.porta_sacristia.tranca = 'antes'; est_ = 'saindo'; P.travaAnda = false; a.olha = null; { const lon = P.pos; if (Math.hypot(lon.x - 6.7, lon.z + 2.9) < .9) { vai(P.pos, 'x', 5.9, 1); vai(P.pos, 'z', -3.9, 1); } } anto(ROTA.volta, .9).then(() => { if (!daqui(vivo)) return; a.em(ANT.x, ANT.y, ANT.z, 0, 'altar').pose('em_pe', { pz: 0, maos: 'altar' }, .8); a.girar = 0; a.olha = V(0, 1.2, 8); }); voltaMissa = 1;
}
const daqui = vivo => vivo() && !/corredor|conversa|posmissa/.test(SC.est());
let voltaMissa = 0;
// retoma do ponto salvo: logo depois do puxão, já de pé, com Antônio chamando
export async function aposPuxao(fim) { para(); aoFim = fim; const v = volta, vivo = () => v === volta; est_ = 'constrange'; const m = EL.mulher, a = EL.antonio; poeMulher(); m.toque = null; m.pose('em_pe', { pz: 0, maos: 'aperta', curva: .03 }); a.em(.55, .36, -.75, 0, 'altar'); a.g.position.y = altura(.55, -.75, .5).h; a.pose('em_pe', { pz: 0, maos: 'frente' }); a.olha = () => _b.copy(camera.position); interrompe(.05); encara(1); cochicha(true); murm = await A.toca('murmurio', { vol: .36, laco: true, pos: V(0, 1.2, 7), ref: 6 }); await D.aguarda(1.4); if (!vivo()) return; await D.fala(R.volta[6], { quem: a, pos: a.g.localToWorld(V(0, 1.6, .1)), vol: 1.15, ref: 3.6 }); if (!vivo()) return; segueAntonio(vivo); }
// ---------- a cada quadro ----------
export function atualizaMenino(dt, t) {
  relogio = t; ventV = damp(ventV, ventL, .45, dt); for (const h of VENT) { h.pa.rotation.z += dt * 21 * ventV * ventS; if (h.s && !ventL) h.s.rate?.(ventV); h.gi = (h.gi || 0) + dt * .42 * ventV; h.cab.rotation.y = h.y0 + Math.sin(h.gi + h.f) * .55; } if (est_ === 'nada') return; anda(dt); atualizaLuzes(dt, t);
  if (est_ !== 'longe') { document.body.classList.toggle('cena', !!(P.preso || P.travaAnda)); P.semAcao = !!P.preso; } if (P.preso && est_ !== 'longe') { P.olho = est3.olho; P.preso.fov = damp(P.preso.fov || .94, est3.fov, pux ? 14 : 3, dt); }
  // guia suave do olhar: puxa e solta, o jogador continua podendo virar
  if (guia) { const g = guia; g.t += dt; const p = g.p.isVector3 ? g.p : g.p(), dx = p.x - camera.position.x, dy = p.y - camera.position.y, dz = p.z - camera.position.z, yw = Math.atan2(-dx, -dz), pt = Math.atan2(dy, Math.hypot(dx, dz)); let e = yw - P.yaw; e -= Math.round(e / 6.28318) * 6.28318; const k = Math.min(1, dt * 5.5 * g.f * Math.sin(Math.PI * clamp(g.t / g.dur * .5 + .5 * 0 + .18))); P.yaw += e * k; P.pitch += (pt - P.pitch) * k; if (g.t > g.dur) guia = null; }
  if (men.g.visible) {
    const c = cabeca(_c); if (est_ === 'sorriso') men.cab[1] = 1.15 * (1 - ease(est3.erg)); const L = est3.lean; men.g.position.set(BX + .085 * L, .02 * L, BZ - .055 * L); if (P.preso) men.pose && (men.pb[5] = men.p[5] = -.10 * L);
    if (apertou > 0) { apertou -= dt; men.ombro = .10 * Math.sin(Math.PI * clamp(apertou / 1.6)); } else men.ombro = 0; if (est_ !== 'puxao') men.atualiza(dt, t);
    // coleira pendurada nas mãos; quando ele limpa o rosto fica só na esquerda
    const hl = men.X[men.m.ix.LeftHand], hr = men.X[men.m.ix.RightHand], r = clamp(men.rosto * 1.6); men.g.updateMatrixWorld(); col.position.copy(hl).lerp(hr, .5 * (1 - r)).add({ x: 0, y: -.050 - .012 * r, z: .012 + .03 * r }); men.g.localToWorld(col.position); col.rotation.set(1.15 + Math.sin(t * 2.1) * .02 + men.soluco * Math.sin(t * 8.3) * .015, men.g.rotation.y, 0, 'YXZ'); col.visible = true;
    const d = Math.hypot(P.pos.x - BX, P.pos.z - BZ); F.perto(d < 7.5 && W.sala !== 'conf');
  } else col.visible = false;
  const iv = est3.iso * (LZ.on ? .25 + .75 * LZ.k : 0); /* a igreja só muda depois de "Eu estava com tanta fome, padre." */ fx.longe = damp(fx.longe || 0, iv * .20, pux ? 30 : 3, dt); if (/conversa|silencio|sorriso/.test(est_)) { const i = iv; fx.desat = damp(fx.desat, .04 + i * .16, 2, dt); fx.vig = damp(fx.vig, 1 + i * .75, 2, dt); if (P.preso) P.preso.ar = 1 + i * 1.6; }
  if (pux) { // tranco: o corpo vai com o ombro, o olhar chega um instante depois
    const s = pux, q = P.preso; s.t += dt; const tr = (1 - Math.exp(-s.t * 34)) * Math.exp(-s.t * 3.3) * Math.cos(Math.max(0, s.t - .06) * 6.2), t2 = Math.exp(-s.t * 7) * Math.sin(s.t * 41), hx = EL.mulher.g.position.x, hz = EL.mulher.g.position.z, ux = hx - P.pos.x, uz = hz - P.pos.z, ul = Math.hypot(ux, uz); q.lim = 3.3; q.o = [ux / ul * (.30 * tr + .012 * t2), .05 * tr - .02 * t2, uz / ul * (.30 * tr + .012 * t2)]; q.rol = -.40 * tr + .030 * t2; q.inc = .20 * tr; fx.pulse = .9 * Math.exp(-s.t * 7); if (CP.corpo()) CP.corpo().ombro = .5 * Math.exp(-s.t * 4); const yw = Math.atan2(-(hx - camera.position.x), -(hz - camera.position.z)), pt = Math.atan2(1.42 - camera.position.y, Math.hypot(hx - camera.position.x, hz - camera.position.z)); let e = yw - P.yaw; e -= Math.round(e / 6.28318) * 6.28318; const k = s.t < 1.05 ? Math.min(1, dt * 13 * ease(s.t / .13)) : 0; P.yaw += e * k; P.pitch += (pt - P.pitch) * k; q.yaw0 = P.yaw; fx.vig = damp(fx.vig, 1, 12, dt); fx.desat = damp(fx.desat, .04, 12, dt); fx.flash = .05 * Math.exp(-s.t * 9);
    if (s.t > .30 && men.g.visible) { men.g.visible = col.visible = false; } if (s.t > 1.05) { q.yaw0 = P.yaw; q.lim = 2.9; q.o = [0, 0, 0]; q.rol = q.inc = 0; q.ar = 1; fx.flash = 0; fx.pulse = 0; if (CP.corpo()) CP.corpo().ombro = 0; pux = null; P.travado = 0; }
  }
  // ninguém atravessa ninguém
  if (!P.preso && !P.travaAnda) for (const q of [EL.antonio, EL.mulher]) { if (!q.g.visible || q.nome !== 'em_pe') continue; const dx = P.pos.x - q.g.position.x, dz = P.pos.z - q.g.position.z, d = Math.hypot(dx, dz) || .01, r = q === EL.antonio ? .82 : .52; if (d < r) { const k = (r - d) * Math.min(1, dt * 14); P.pos.x += dx / d * k; P.pos.z += dz / d * k; colide(P.pos); } }
  // Antônio e a mulher: chão com degraus e giro parado
  const a = EL.antonio; if (est_ !== 'procura' && est_ !== 'conversa') { const h = altura(a.g.position.x, a.g.position.z, a.g.position.y + .2).h; a.g.position.y = damp(a.g.position.y, h, 9, dt); if (a.girar !== undefined && !(a.cam && a.cam.length)) { let e = a.girar - a.g.rotation.y; e -= Math.round(e / 6.28318) * 6.28318; a.g.rotation.y += clamp(e, -2.2 * dt, 2.2 * dt); } }
  if (segue_) { const d = Math.hypot(a.g.position.x - P.pos.x, a.g.position.z - P.pos.z); if (d < segue_.d && (!segue_.sala || W.sala === segue_.sala)) { const r = segue_.r; segue_ = null; r(); } }
  if (voltaMissa && a.g.position.z > -2.25) { voltaMissa = 0; porta('porta_sacristia', false); retoma(); const f = aoFim; aoFim = null; D.aguarda(1.2).then(() => { if (est_ !== 'saindo') return; P.preso = null; est_ = 'longe'; SC.comeca(f); }); }
  if (est_ === 'longe' && !(a.cam && a.cam.length)) est_ = 'nada';
}
// ---------- ventiladores de parede e lavatório da sacristia ----------
const VENT = [], LAV = V(8.33, 0, -6.72);
const pinta = (g, c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: 0, side: THREE.DoubleSide, ...o }); return new THREE.Mesh(g, m); };
// junta as pecinhas da mesma cor em uma malha só (menos trabalho para o celular)
function junta(G) {
  G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), M = new Map(), sai = []; for (const o of [...G.children]) o.traverse(m => { if (!m.isMesh) return; const k = m.material.color.getHexString() + m.material.transparent + m.material.roughness; if (!M.has(k)) M.set(k, [m.material, []]); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); M.get(k)[1].push(g); });
  G.clear(); for (const [mt, L] of M.values()) { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const t = L.reduce((a, q) => a + q.attributes[n].array.length, 0), a = new Float32Array(t); let i = 0; for (const q of L) { a.set(q.attributes[n].array, i); i += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(a, n === 'uv' ? 2 : 3)); } const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = true; G.add(o); }
}
function ventiladores() {
  const P4 = [[-1, 5.2], [1, 5.2], [-1, 9.7], [1, 9.7]]; P4.forEach(([s, z], i) => { const G = new THREE.Group(), cab = new THREE.Group(), pa = new THREE.Group(), cinza = '#8f938c', verde = '#5d7a72'; G.add(pinta(new THREE.CylinderGeometry(.075, .085, .03, 18).rotateX(Math.PI / 2), verde)); const b = pinta(new THREE.CylinderGeometry(.013, .013, .20, 10).rotateX(Math.PI / 2), cinza); b.position.z = .11; G.add(b); cab.position.set(0, .03, .22); G.add(cab); const mo = pinta(new THREE.CapsuleGeometry(.055, .085, 5, 16).rotateX(Math.PI / 2), verde); cab.add(mo);
    for (let k = 0; k < 4; k++) { const sh = new THREE.Shape(); sh.moveTo(0, -.012); sh.quadraticCurveTo(.09, -.075, .175, -.055); sh.quadraticCurveTo(.205, 0, .175, .05); sh.quadraticCurveTo(.08, .045, 0, .012); const f = pinta(new THREE.ShapeGeometry(sh, 6).rotateX(.35), '#7f9a92'); const h = new THREE.Group(); h.rotation.z = k * Math.PI / 2; h.add(f); pa.add(h); } pa.position.z = .115; cab.add(pa); const fio = (r, z, e = .0022) => { const o = pinta(new THREE.TorusGeometry(r, e, 5, 40), cinza, { metalness: .5 }); o.position.z = z; cab.add(o); }; fio(.215, .115, .004); fio(.16, .160); fio(.10, .172); fio(.05, .178); fio(.17, .070); fio(.11, .055); const n = 20; for (let k = 0; k < n; k++) { const a = k / n * 6.28318, c = new THREE.CatmullRomCurve3([[.03, .178], [.12, .168], [.215, .115], [.13, .058], [.05, .045]].map(([r, z]) => V(Math.cos(a) * r, Math.sin(a) * r, z))); cab.add(pinta(new THREE.TubeGeometry(c, 9, .0014, 3), cinza, { metalness: .5 })); }
    junta(pa); { cab.remove(pa); junta(cab); cab.add(pa); G.remove(cab); junta(G); G.add(cab); } G.position.set(s * 5.545, 3.72, z); G.rotation.y = -s * Math.PI / 2; cab.rotation.x = .28; S.nave.g.add(G); iluminaPorSonda(G, 'nave'); G.name = 'ventilador'; VENT.push({ G, cab, pa, y0: s * .12, f: i * 1.7 }); });
}
let ventV = 1, ventL = 1, ventS = 1; export const avesso = v => { ventS = v ? -.35 : 1; }; export const ventilando = () => ventL > 0; export function giraVentiladores(v, ja) { ventL = v ? 1 : 0; if (ja) ventV = ventL; }
export function somVentiladores(v) { giraVentiladores(true, true); VENT.forEach((h, i) => { A.toca && (h.s ? h.s.vol(v ? .34 : 0, 1.5) : v && A.toca('ventilador', { vol: 0, pos: h.G.position, ref: 2.6, laco: true, rate: .96 + i * .025 }).then(s => { h.s = s; s?.vol(.34, 1.5); })); }); }
function lavatorio() {
  const G = new THREE.Group(), pau = '#3d2417', lou = '#e6e2d4', azul = '#2b4a72', add = (o, x, y, z) => { o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; G.add(o); return o; }; for (const [x, z] of [[-.17, -.21], [.17, -.21], [-.17, .21], [.17, .21]]) add(pinta(new THREE.CylinderGeometry(.017, .012, .76, 10), pau, { roughness: .6 }), x, .38, z); add(pinta(new THREE.BoxGeometry(.42, .025, .50), pau, { roughness: .55 }), 0, .765, 0); add(pinta(new THREE.BoxGeometry(.38, .018, .46), pau, { roughness: .6 }), 0, .24, 0); add(pinta(new THREE.BoxGeometry(.018, .10, .50), pau, { roughness: .55 }), .20, .825, 0);
  const L = a => a.map(q => new THREE.Vector2(...q)); add(pinta(new THREE.LatheGeometry(L([[0, .004], [.085, .006], [.13, .035], [.165, .078], [.182, .090], [.186, .086], [.168, .072], [.133, .028], [.09, 0], [0, 0]]), 44), lou, { roughness: .18 }), -.01, .78, -.02); const ag = pinta(new THREE.CircleGeometry(.150, 40).rotateX(-Math.PI / 2), '#8fa3a0', { roughness: .04, metalness: .2, transparent: true, opacity: .55 }); add(ag, -.01, .846, -.02); add(pinta(new THREE.TorusGeometry(.184, .0036, 6, 48).rotateX(Math.PI / 2), azul, { roughness: .25 }), -.01, .869, -.02);
  add(pinta(new THREE.LatheGeometry(L([[0, 0], [.055, 0], [.068, .03], [.074, .08], [.060, .14], [.040, .18], [.042, .205], [.052, .222], [.049, .222], [.038, .204], [.036, .18], [.056, .135], [.068, .08], [.05, .012], [0, .01]]), 30), lou, { roughness: .2 }), .07, .249, .05); const al = pinta(new THREE.TorusGeometry(.045, .006, 7, 18, Math.PI * 1.25), lou, { roughness: .2 }); al.rotation.set(0, .6, -.6 - Math.PI / 2); add(al, .07 + .058, .249 + .13, .05 - .04);
  const pn = new THREE.PlaneGeometry(.30, .44, 14, 18), pp = pn.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, .012 * Math.sin(pp.getX(i) * 46 + pp.getY(i) * 3) * (1 - pp.getY(i) * .6)); pn.computeVertexNormals(); const to = add(pinta(pn, '#5f5a50', { roughness: .95 }), 0, .56, .262); to.rotation.y = 0; const st = pinta(new THREE.PlaneGeometry(.30, .018), '#7a2f2a', { roughness: .95 }); add(st, 0, .375, .272); junta(G); G.position.copy(LAV); S.sacr.g.add(G); iluminaPorSonda(G, 'sacr'); W.col.push({ x0: LAV.x - .22, x1: LAV.x + .26, z0: LAV.z - .26, z1: LAV.z + .28, y0: 0, y1: .95, on: true });
}
// ---------- a luz da igreja cede: a sala inteira enfraquece e algumas lâmpadas falham, cada uma no seu tempo ----------
const LZ = { k: 0, on: false, t: 0, som: null, f: [] };
export function luzesNave(k, seco) {
  if (k > 0 && !LZ.on) { LZ.t = 0; LZ.k = 0; LZ.f = falha.value.map((_, i) => ({ em: [2.2, 6.0, 9.5, 12.5][i], t: 0, v: 0 })); W.expoTeto = Math.max(.6, fx.exposure * 1.02); LZ.sol = sol.intensity; } const era = LZ.on; LZ.on = k > 0;
  if (seco || !k) { LZ.k = 0; for (const r of ['nave', 'altar', 'conf']) { S[r].alvo = S[r].alvo > 0 ? 1 : S[r].alvo; if (S[r].alvo) S[r].L.value = 1; } for (const q of falha.value) q.w = 0; if (era) { W.expoTeto = 0; dia.value.set(1, 1, 1); sol.intensity = LZ.sol; ultD = 1; corpoClaro(); } LZ.som?.para(.04); LZ.som = null; }
  else { LZ.alvo = k; LZ.som || A.toca('luz_cede', { vol: 0, junto: true }).then(s => { if (!LZ.on) return s?.para(); LZ.som = s; s?.vol(.55, 6); }); }
}
let ultD = 1; const corpoClaro = () => { repintaGente(); men?.pinta?.(); CP.corpo()?.pinta(); };
function atualizaLuzes(dt, t) { // lâmpadas cedem, uma nuvem tapa os vitrais, e o olho não se acostuma: a igreja escurece de verdade, mas todo mundo continua visível
  if (!LZ.on) return; LZ.t += dt; LZ.k = Math.min(LZ.alvo, LZ.k + dt / 15); const k = ease(LZ.k), cal = C.calmo ? .25 : 1; let q = 0; if (LZ.k > .06) { const a = Math.sin(t * 1.7) * Math.sin(t * .63 + 1), b = Math.sin(t * 11.3) * Math.sin(t * 4.1 + 2); q = Math.max(0, a - .45) * .55 + Math.max(0, b - .55) * .8 * cal; }
  S.nave.alvo = Math.max(.12, 1 - .66 * k - q * (.25 + k * .6)); S.altar.alvo = Math.max(.12, 1 - .70 * k - q * .5 * k); S.conf.alvo = 1 - .6 * k; const d = 1 - .60 * k; dia.value.set(d, d * (1 + .03 * k), d * (1 + .10 * k)); sol.intensity = LZ.sol * (1 - .72 * k);
  LZ.f.forEach((f, i) => { if (LZ.t < f.em) return; f.t += dt; const e = f.t; let v = e > 2.2 ? 1 : clamp(e / 2.2) * .5; if (e < 2.2) { const z = Math.sin(e * 31 + i) * Math.sin(e * 13.7 + i * 2); if (z > .15) v = lerp(v, .95, cal); } f.v = damp(f.v, v, C.calmo ? 2.5 : 26, dt); falha.value[i].w = f.v; if (!f.som && e > 2.0) { f.som = 1; A.sfx('lampada_estala', { vol: .5, rate: .9 + i * .07, pos: V(falha.value[i].x, falha.value[i].y, falha.value[i].z), ref: 2.4 }); } });
  if (Math.abs(ultD - d) > .03) { ultD = d; corpoClaro(); }
}
export const oMenino = () => ({ men, F, col });
window.MN = { get men() { return men; }, get F() { return F; }, est3, T, est, VENT };
