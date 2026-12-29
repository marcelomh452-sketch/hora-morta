// ABERTURA: três confissões, o choro que só Tomás ouve, e a saída do confessionário. O texto vem todo de roteiro/abertura.js.
import { THREE, scene, camera, fx, Q, unpack, getBuf, clamp, damp } from '../sistemas/nucleo.js'; import { W, salaEm } from '../sistemas/mundo.js'; import { S, material } from '../sistemas/materiais.js';
import { P, acao, poePlayer } from '../sistemas/controle.js'; import * as A from '../sistemas/som.js'; import * as D from '../sistemas/dialogo.js'; import { ROTEIRO } from '../sistemas/dialogo.js'; import { EL, CHORO, Z, preparaMissa, ligaMissa, atualizaMissa, soFundo } from './missa.js'; import { emitir } from '../sistemas/eventos.js'; import * as CP from '../sistemas/corpo.js'; import { dica } from '../sistemas/interface.js'; import * as MN from './menino.js'; import * as SC from './sacristia.js'; import * as NT from './noite.js'; import { vaoEmbora } from './missa.js';
const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), CAP = 'horamorta2_abertura';
export const salvo = () => { try { return localStorage.getItem(CAP) || ''; } catch (e) { return ''; } }; const salva = v => { try { v ? localStorage.setItem(CAP, v) : localStorage.removeItem(CAP); } catch (e) { } };
// ---------- o confessionário por dentro ----------
const cab = new THREE.Group(), OB = {}, ASS = V(-8.13, 0, 15.3); let fora; cab.visible = false;
export async function preparaAbertura() {
  const h = unpack(await getBuf('modelos/cabine.glb')); for (const m of h.meshes) { let g = OB[m.id]; if (!g) { g = OB[m.id] = new THREE.Group(); g.position.set(...m.pos); cab.add(g); } const o = new THREE.Mesh(m.geo, material(m.mat, 'conf', 'vert', m.id.includes('cortina') ? [11, 11] : [17, 17], W.H)); o.receiveShadow = true; g.add(o); } scene.add(cab); fora = W.obj.confessionario; await preparaMissa(); await CP.preparaCorpo(); await MN.preparaMenino({ choro, salva }); await NT.prepara({ salva });
  acao('Levantar e sair', V(-7.6, 1.15, 15.3), levanta, { r: 3, cos: -1, id: 'sair_confessionario', quando: () => est === 'sair', dy: 5 });
}
// ---------- estado ----------
export let est = 'nada'; let volta = 0, foco = 0, corte = 0, cs = [null, null, null], alvoCh = 0, aoFim, saida = null, tMin = 0; const VOL = [0, .9, 1.25, 1.6];
export const ativa = () => est !== 'nada'; export function pulaConfissoes() { if (est !== 'confissoes' && est !== 'sair') return false; const f = aoFim; emitir('pulou', {}); comecaFora('sair', f); return true; }
function senta() { P.preso = { yaw0: -Math.PI / 2, lim: 1.75, pit: .75 }; P.pos.copy(ASS); P.pos.y = 0; P.olho = 1.18; P.yaw = -Math.PI / 2 + .12; P.pitch = -.02; P.trava = false; P.vel = 0; cab.visible = true; fora.visible = false; OB.cab_porta.rotation.y = 0; OB.cab_cortina.scale.z = 1; CP.senta(-Math.PI / 2); A.naCaixa(true); }
export function para() { volta++; NT.para(); MN.para(); MN.somVentiladores(false); A.naCaixa(false); D.limpa(); choro(0, .4); est = 'nada'; P.preso = null; cab.visible = false; if (fora) fora.visible = true; ligaMissa(false); for (const k of ['mulher', 'homem', 'viuva']) if (EL[k]) { EL[k].cam = null; EL[k].g.visible = false; } $('#titulo').classList.remove('on'); $('#objetivo').classList.remove('on'); foco = 0; P.travaAnda = false; fx.blur = 0; fx.desat = 0; A.abafa(1); saida = null; }
// ---------- choro: três gravações no mesmo lugar, o sétimo banco ----------
async function choro(n, t = 3) { alvoCh = n; for (let i = 0; i < 3; i++) { if (n === i + 1 && !cs[i]?.vivo) { const v = volta; const s = await A.toca('choro_' + (i + 1), { vol: 0, pos: CHORO, ref: 3.4, laco: true, longe: true }); if (v !== volta) { s?.para(); continue; } cs[i] = s; } if (cs[i]?.vivo) { if (n === i + 1) cs[i].vol(VOL[n], t); else { const c = cs[i]; cs[i] = null; c.para(Math.max(.3, t)); } } } }
// ---------- entrada e saída dos fiéis ----------
const LADO = { '-1': { z: 14.44, yaw: 0, por: [[-5.75, 15.05], [-7.05, 14.86], [-7.45, 14.52], [-8.06, 14.42]] }, '1': { z: 16.16, yaw: Math.PI, por: [[-5.75, 15.35], [-7.0, 15.95], [-7.45, 16.10], [-8.06, 16.18]] } };
const AJ = { joelho: .155, kz: .16, maos: 'prece', recua: .10, cai: .16, curva: .05 };
const ESPERA = [[-4.55, 14.75], [-3.85, 14.45], [-3.1, 14.5], [-2.35, 14.3]];
function naFila(p, i, ja) { const [x, z] = ESPERA[i]; p.g.visible = true; const fim = () => { p.pose('em_pe', { pz: 0, maos: p.m.n === 'homem' ? 'lado' : 'frente' }, .6); p.girar = -Math.PI / 2 + (i % 2 ? .25 : -.1); p.olha = i % 2 ? V(-.5, 1.9, -4) : V(-6, 1.2, 14.9); }; if (ja) { p.em(x, 0, z, -Math.PI / 2, 'nave').pose('em_pe', { pz: 0, maos: 'frente' }); fim(); } else p.anda([[x, z]], fim, .8); }
const chega = (p, l) => new Promise(r => { const L = LADO[l], v = volta; p.g.visible = true; p.olha = null; p.girar = undefined; p.anda(L.por, () => { if (v !== volta) return; p.girar = L.yaw; p.sala = 'conf'; p.luz(); p.pose('ajoelhado', AJ, 1.9, .35); p.o.morphTargetInfluences && 0; setTimeout2(2.4, () => { p.olha = q => olhoFiel(p); r(); }); }, .82); });
// jeito de cada fala (campo "jeito" do roteiro): baixa a cabeça, soluça, esconde o rosto, aperta as mãos
function jeito(p, j) { if (!j) return; p.cab[1] = j.baixa || 0; p.soluco = j.soluco || 0; p.resp = j.resp || 1; p.rostoA = j.rosto || 0; p.gmR = j.mao || 'Right'; const m = j.maos || 'prece'; if (m !== p.cfg?.maos && p.nome === 'ajoelhado') p.pose('ajoelhado', { ...AJ, maos: m, curva: AJ.curva + (j.curva || 0) }, 1.1); }
const poeAjoelhado = (p, l) => { const L = LADO[l]; p.g.visible = true; p.em(-8.06, 0, L.z - (l < 0 ? .02 : -.02), L.yaw, 'conf').pose('ajoelhado', AJ); p.girar = L.yaw; p.olha = q => olhoFiel(p); };
const olhoFiel = p => p.fala > 0 && Math.sin(relogio * .7 + p.r) > -.2 ? _of.set(camera.position.x, camera.position.y - .03, camera.position.z) : _of.set(p.g.position.x + .10, .86, 15.3); const _of = V(); // fala olhando pela treliça; calado, baixa os olhos
const setTimeout2 = (s, f) => D.aguarda(s).then(f);
function vaiEmbora(p, l) { jeito(p, {}); p.olha = null; p.girar = undefined; p.pose('em_pe', { pz: .02, maos: 'lado' }, 1.7); const v = volta; setTimeout2(1.8, () => { if (v !== volta) return; const s = l < 0 ? [[-7.45, 14.55], [-6.9, 14.92], [-5.7, 15.05]] : [[-7.45, 16.05], [-6.6, 15.8], [-5.7, 15.45]]; const banco = p === EL.mulher ? [-1.45, 8] : null; p.anda(banco ? [...s, [-4.9, 13.2], [-.55, 12.75], [-.55, 11.75], [banco[0], Z(8) - .40]] : [...s, [-3.4, 15.9], [-.4, 15.6], [-.35, 13.4], [.0, 9.2], [.45, 6.9]], () => { if (banco) { p.em(banco[0], 0, Z(8), Math.PI, 'nave'); p.pose('em_pe', { pz: .39, maos: 'frente' }); p.pose('sentado', { assento: .458, hz: .085, maos: 'colo' }, 1.6); p.olha = V(0, 2, -5); } else { p.pose('em_pe', { pz: 0, maos: 'prece', curva: .1 }, 1); p.girar = Math.PI; } }, .86); }); }
// o padre vira o rosto para quem chega; se a pessoa mexer na câmera, ele larga
let vira = null; const ladoYaw = l => -Math.PI / 2 + (l < 0 ? .95 : -.95) * (innerWidth / innerHeight < 1.4 ? .98 : .86);
// ---------- a sequência ----------
export async function comeca(desde, fim) {
  para(); aoFim = fim; const v = volta, vivo = () => v === volta; est = 'confissoes'; P.trava = false; ligaMissa(true); MN.somVentiladores(true); A.abafa(0); senta(); const C = ROTEIRO.confissoes, i0 = Math.max(0, C.findIndex(c => c.id === desde)); tMin = 0;
  const fila = ['mulher', 'homem', 'viuva'].map(n => EL[n]); for (const p of fila) { p.cam = null; p.fala = 0; } EL.fila.forEach((p, i) => naFila(p, Math.min(3, 2 - i0 + i), 1)); if (i0 < 1) naFila(EL.homem, 0, 1); if (i0 < 2) naFila(EL.viuva, i0 < 1 ? 1 : 0, 1);
  poeAjoelhado(fila[i0], C[i0].lado); P.yaw = ladoYaw(C[i0].lado); vira = null; W.sombra = 2; fx.fade = 0;
  if (i0 === 0) { $('#titulo').textContent = ROTEIRO.titulo; $('#titulo').classList.add('on'); await D.aguarda(4.2); if (!vivo()) return; $('#titulo').classList.remove('on'); await D.aguarda(1.6); } else await D.aguarda(2); if (!vivo()) return;
  for (let i = i0; i < 3; i++) {
    const c = C[i], p = EL[c.quem]; p.aflito = { mulher: .7, homem: .65, viuva: .85 }[c.quem] || 0; salva(c.id); emitir('confissao', { id: c.id });
    if (i > i0) { EL.fila.concat(i === 1 ? [EL.viuva] : []).forEach(q => { const k = i === 1 ? (q === EL.viuva ? 0 : 1 + EL.fila.indexOf(q)) : EL.fila.indexOf(q); setTimeout2(2 + k, () => vivo() && naFila(q, k)); }); setTimeout2(c.lado === C[i - 1].lado ? .1 : 2.6, () => vivo() && (vira = { y: ladoYaw(c.lado), u: P.yaw })); await chega(p, c.lado); if (!vivo()) return; await D.aguarda(1.1); if (!vivo()) return; }
    else if (i === 2) choro(1, 2); if (i === 2 && alvoCh < 1) choro(1, 4);
    const boca = () => p.g.localToWorld(V(0, 1.2, .12));
    for (const f of c.falas) {
      if (f.choro) choro(f.choro, f.choro === 1 ? 7 : f.choro === 2 ? 3 : 1.6); if (f.distrai !== undefined) foco = f.distrai;
      if (f.opcoes) { const o = await D.pergunta(f.opcoes); if (!vivo()) return; await D.aguarda(.25); await D.fala({ ...o, quem: 'tomas' }, {}); if (!vivo()) return; await D.aguarda(.5); jeito(p, o.resposta.jeito || {}); await D.fala(o.resposta, { quem: p, pos: boca() }); emitir('escolha', { id: o.id }); if (!vivo()) return; await D.aguarda(.7); }
      else if (f.espera) await D.aguarda(f.espera); else { if (f.quem !== 'tomas') jeito(p, f.jeito || {}); await D.fala(f, { quem: f.quem === 'tomas' ? null : p, pos: boca(), vol: f.quem === 'tomas' ? 1 : 1 - (f.distrai ? .35 : 0) }); if (!vivo()) return; await D.aguarda(f.corta ? 0 : .45); }
      if (!vivo()) return;
    }
    if (i < 2) { vaiEmbora(p, c.lado); await D.aguarda(3.2); if (!vivo()) return; }
  }
  foco = .35; est = 'sair'; $('#objetivo').textContent = 'Objetivo: ' + ROTEIRO.objetivo; $('#objetivo').classList.add('on'); emitir('objetivo', { id: 'choro' });
}
function levanta() { if (est !== 'sair') return; est = 'saindo'; soFundo(false); CP.levanta(1.5); A.naCaixa(false); saida = { t: 0, y0: P.yaw, p0: P.pitch }; A.sfx('porta_range', { pos: V(-7.75, 1, 15.3), vol: .5, rate: 1.25 }); }
let relogio = 0; const fimZ = V(0, 0, 0);
export function atualizaAbertura(dt, t, dr = dt) {
  relogio = t; MN.atualizaMenino(dt, t); SC.atualizaSacristia(dt, t); NT.atualiza(dt, t); vaoEmbora(dt); if (!ativa()) return; D.tique(dr); if (W.sombra <= 0) soFundo(est === 'confissoes' || est === 'sair'); atualizaMissa(dt, t, dr);
  for (const p of [EL.mulher, EL.homem, EL.viuva, ...EL.fila]) if (p.girar !== undefined && !(p.cam && p.cam.length)) { let e = p.girar - p.g.rotation.y; e -= Math.round(e / 6.28318) * 6.28318; p.g.rotation.y += clamp(e, -2.4 * dt, 2.4 * dt); }
  if (!SC.ativa()) fx.blur = damp(fx.blur || 0, foco * .16, 1.4, dt); fx.desat = damp(fx.desat || 0, foco * .22, 1.4, dt); if (!SC.ativa()) fx.vig = damp(fx.vig ?? 1, 1 + foco * .5, 1.4, dt);
  if (est === 'confissoes' || est === 'sair') { P.larga = -.16; if (vira) { if (Math.abs(P.yaw - vira.u) > .004) vira = null; else { const d = vira.y - P.yaw; vira.v = damp(vira.v || 0, clamp(d * 1.5, -.75, .75), 3, dt); P.yaw = vira.u = P.yaw + vira.v * dt; if (Math.abs(d) < .01) vira = null; } } } else if (est === 'saindo') P.larga = 0;
  if (est === 'saindo') { // abre a meia-porta, levanta e dá dois passos para fora
    const s = saida; s.t += dt; const e = x => { x = clamp(x); return x * x * (3 - 2 * x); }; OB.cab_porta.rotation.y = 1.75 * e(s.t / 1.1); OB.cab_cortina.scale.z = 1 - .72 * e(s.t / .9); P.olho = 1.18 + .46 * e((s.t - .5) / 1.1); P.pos.x = ASS.x + 1.62 * e((s.t - .9) / 1.7); P.pos.z = ASS.z - .10 * Math.sin(Math.PI * e((s.t - .9) / 1.7)); P.preso.lim = 1.75; P.preso.livre = s.t > .7; const k = Math.min(1, dt * 3) * (1 - e((s.t - .4) / 1)); let dy = -Math.PI / 2 + .1 - P.yaw; P.yaw += dy * k; P.pitch += (-.03 - P.pitch) * k; A.abafa(.75 * e((s.t - .3) / 1.6)); foco = .2;
    if (s.t > .95 && !s.a) { s.a = 1; A.passo('madeira', .8); } if (s.t > 1.5 && !s.b) { s.b = 1; A.passo('pedra', .7); } if (s.t > 2.1 && !s.c) { s.c = 1; A.passo('pedra', .7); cab.visible = false; fora.visible = true; } if (s.t > 2.7) { P.preso = null; P.olho = 1.64; saida = null; livre(); EL.viuva.olha = null; EL.viuva.cab[1] = .3; }
  }
  if (est === 'livre') { A.abafa(W.sala === 'conf' ? .75 : 1); foco = damp(foco, 0, .8, dt); if (/corr|sacr/.test(W.sala)) A.abafa(.12); }
}
const fimMenino = q => { const f = aoFim; aoFim = null; f && f(q); };
function livre() { est = 'livre'; salva('sair'); emitir('saiu'); MN.procura(fimMenino); $('#objetivo').textContent = 'Objetivo: ' + ROTEIRO.objetivo; $('#objetivo').classList.add('on'); }
// retoma de um ponto salvo fora do confessionário: 'sair' (indo atrás do choro) ou 'sacristia' (depois do puxão)
export function comecaFora(desde, fim) {
  para(); aoFim = fim; P.trava = false; ligaMissa(true); MN.somVentiladores(true); est = 'livre'; EL.fila.forEach((p, i) => { p.cam = null; p.fala = 0; naFila(p, i, 1); }); const m = EL.mulher; m.cam = null; m.g.visible = true; m.girar = undefined; m.em(-1.45, 0, Z(8), Math.PI, 'nave').pose('sentado', { assento: .458, hz: .085, maos: 'colo' }); m.olha = V(0, 2, -5); const h = EL.homem; h.cam = null; h.g.visible = true; h.girar = Math.PI; h.em(.45, 0, 6.9, Math.PI, 'nave').pose('em_pe', { pz: 0, maos: 'prece', curva: .1 }); h.olha = null; W.sombra = 2; A.abafa(1); fx.fade = 0; fora.visible = true; cab.visible = false;
  if (/^(noite|batidas|convidado|esconde|contagem|avo|caca|profana|cruz|porta|parado|vazio|caida|rezando|luz)$/.test(desde)) { emitir('saiu'); h.g.visible = m.g.visible = false; NT.retoma(desde, fimMenino); }
  else if (/descanso|leitura|janela|bode|posmissa/.test(desde)) { emitir('saiu'); h.g.visible = m.g.visible = /descanso|leitura|janela/.test(desde); if (desde === 'posmissa') poePlayer(6.55, 0, -1.6, Math.PI / 2, 0); else if (desde === 'janela') poePlayer(7.75, 0, -4.35, -.90, -.12); else if (desde === 'bode') poePlayer(6.5, 0, -3.9, -2.2, -.05); else poePlayer(6.02, 0, -3.8, -.9, -.12); SC.retoma(desde, fimMenino); } else if (desde === 'sacristia') { poePlayer(-.80, 0, Z(2) - .27, -.21, -.02); emitir('saiu'); MN.aposPuxao(fimMenino); } else { poeAjoelhado(EL.viuva, -1); EL.viuva.olha = null; EL.viuva.cab[1] = .3; poePlayer(-6.45, 0, 15.25, -Math.PI / 2 + .1, 0); livre(); }
}
export function segue() { est = 'livre_missa'; P.travaAnda = false; foco = 0; SC.solta(); } // continua de onde parou, sem corte
export function ficaNaMissa() { para(); est = 'livre_missa'; ligaMissa(true); MN.somVentiladores(true); for (const [n, i] of [['homem', 0], ['viuva', 1]]) naFila(EL[n], i, 1); EL.fila.forEach((p, i) => naFila(p, 2 + i, 1)); W.sombra = 2; A.abafa(1); }
