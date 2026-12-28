// PRINCIPAL: liga os sistemas, menu, pausa, qualidade automática e o laço do jogo
import * as N from './sistemas/nucleo.js'; import { THREE, camera, scene, Q, viva, fx, tex } from './sistemas/nucleo.js';
import * as M from './sistemas/mundo.js'; import { W } from './sistemas/mundo.js'; import * as C from './sistemas/controle.js'; import { P } from './sistemas/controle.js'; import * as A from './sistemas/som.js'; import { exterior, N as NOITE } from './sistemas/exterior.js'; import { preparaIgreja, atualizaIgreja, LUGARES, poeHora } from './ambientes/igreja.js'; import { aplicaCatalogo } from './sistemas/modelos.js'; import { emitir, ouvir } from './sistemas/eventos.js'; import * as U from './sistemas/interface.js'; import { S } from './sistemas/materiais.js';
const $ = s => document.querySelector(s), CFG = 'horamorta2_cfg', ler = () => { try { return JSON.parse(localStorage.getItem(CFG)) || {}; } catch (e) { return {}; } }, cfg = { tier: null, sens: 1, vol: 1, noite: 0, ...ler() }, grava = () => { try { localStorage.setItem(CFG, JSON.stringify(cfg)); } catch (e) { } };
const toque = matchMedia('(pointer:coarse)').matches, qs = new URLSearchParams(location.search); Q.tier = cfg.tier ?? (toque ? 1 : 2); if (toque && Q.tier < 2) { Q.leve = Math.max(Q.leve, 1); Q.mem = Math.max(Q.mem, 1); } if (Q.tier === 0) Q.leve = 2;
// se da última vez a página morreu no meio (memória do celular), volta em modo seguro
const MARCA = 'horamorta2_abrindo', marca = v => { try { v ? localStorage.setItem(MARCA, v) : localStorage.removeItem(MARCA); } catch (e) { } }; let caiu = ''; try { caiu = localStorage.getItem(MARCA) || ''; } catch (e) { }
if (caiu || qs.has('seguro')) { Q.tier = 0; Q.leve = 2; Q.mem = 2; }
addEventListener('pagehide', () => marca('')); // saiu por conta própria: não foi queda
let etapa = 'início'; const diz = t => { etapa = t; $('#msg').textContent = (caiu ? 'Modo seguro. ' : '') + t + '…'; marca(t); };
const falha = e => { console.error(e); const m = e && (e.message || e.reason?.message || e) || 'erro'; $('#carga').classList.remove('off'); $('#msg').textContent = `Não consegui abrir a igreja (${etapa}): ${m}. Mande uma foto desta tela para quem te passou o jogo e toque aqui para tentar no modo seguro.`; $('#carga').onclick = () => { marca('falha'); location.reload(); }; marca(''); };
addEventListener('error', e => { if (!window.pronto && e.message) falha(e); }); addEventListener('unhandledrejection', e => { if (!window.pronto) falha(e.reason); });
const SONS = [...[1, 2, 3, 4, 5, 6].map(i => 'passo_madeira' + i), ...[1, 2, 3, 4, 5].flatMap(i => ['passo_pedra' + i, 'passo_terra' + i]), 'porta_abre', 'porta_fecha', 'porta_range', 'portao', 'passaros', 'grilos', 'vento', 'tique', 'sino', 'harmonio', 'agua', 'fosforo', 'sopro', 'clique', 'corda', 'pagina'];
let jogando = false, last = 0, T = 0, parado = false; const FOTO = { x: 6.2, y: .75, z: 26.2, yaw: .40, p: .17 };
const respira = () => new Promise(r => setTimeout(r, 30));
async function boot() {
  try {
    diz('Preparando a imagem'); N.load.cb = k => $('#barra').style.transform = `scaleX(${k})`; N.initRenderer($('#c')); if (Q.tier === 0) N.setRes(.8); if (Q.leve > 1) { viva.ao = 0; viva.facho = 0; }
    $('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); parado = true; falha(Error('o celular ficou sem memória de vídeo')); marca('vídeo'); });
    diz('Baixando a igreja'); await Promise.all([M.carregaMundo(), A.carregaSons(SONS)]); diz('Plantando o quintal'); await exterior(); await aplicaCatalogo(); await preparaIgreja(); diz('Abrindo as texturas'); await texturas(); N.soltaPacotes(); await respira();
    diz('Acendendo as luzes'); await respira(); troca(cfg.noite, true); W.sujo = 0; if (Q.leve) for (const r of ['nave', 'altar']) { M.reflexos(r); await respira(); } else M.reflexos(); W.sujo = 0; W.nr = W.noite; await respira(); diz('Últimos detalhes'); await respira();
  } catch (e) { falha(e); return; }
  C.entradas(pausa); menu(); quadro(0); $('#carga').classList.add('off'); window.pronto = true; emitir('pronto'); setTimeout(() => marca(''), 6000);
}
const texturas = () => new Promise(r => { const t0 = performance.now(), f = () => N.load.done >= N.load.total || performance.now() - t0 > 60000 ? r() : setTimeout(f, 60); f(); });
function troca(n, q) { cfg.noite = n ? 1 : 0; grava(); NOITE.value = cfg.noite; M.momento(cfg.noite); poeHora(n ? 21.4 : 17.2); document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('sel', +b.dataset.m === cfg.noite)); }
function menu() { jogando = false; P.trava = true; $('#menu').classList.add('on'); document.body.classList.remove('hud'); C.poePlayer(FOTO.x, -.6, FOTO.z, FOTO.yaw, FOTO.p); P.pos.y = -.9; P.olho = FOTO.y + .9; }
function entra(l = 'Adro') { A.liga(); A.adianta(); P.olho = 1.64; const p = LUGARES[l]; C.poePlayer(p[0], p[1], p[2], p[3], p[4]); P.trava = false; jogando = true; $('#menu').classList.remove('on'); $('#pausa').classList.remove('on'); document.body.classList.add('hud'); emitir('entrar', { lugar: l }); if (!toque) try { $('#c').requestPointerLock()?.catch?.(() => { }); } catch (e) { } if (l === 'Adro') U.dica(toque ? 'Lado esquerdo anda, lado direito olha. Suba a escada e abra as portas.' : 'WASD anda, Shift corre, mouse olha, E interage. Suba a escada e abra as portas.', 7); }
function pausa() { if (!jogando || $('#papel').classList.contains('on')) return; const v = !$('#pausa').classList.contains('on'); $('#pausa').classList.toggle('on', v); P.trava = v; if (v) document.exitPointerLock?.(); }
const toca = U.toca; toca($('#bentrar'), () => entra()); toca($('#bpausa'), pausa); toca($('#bvoltar'), pausa); toca($('#bmenu'), () => { $('#pausa').classList.remove('on'); menu(); });
document.querySelectorAll('[data-m]').forEach(b => toca(b, () => { troca(+b.dataset.m); A.sfx('clique', { vol: .4 }); })); for (const l in LUGARES) { const b = document.createElement('button'); b.textContent = l; toca(b, () => entra(l)); $('#lugares').append(b); }
$('#sens').value = cfg.sens; $('#vol').value = cfg.vol; P.sens = cfg.sens; A.setVolume(cfg.vol); $('#sens').oninput = e => { P.sens = cfg.sens = +e.target.value; grava(); }; $('#vol').oninput = e => { cfg.vol = +e.target.value; A.setVolume(cfg.vol); grava(); }; document.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('sel', +b.dataset.q === Q.tier); toca(b, () => { cfg.tier = +b.dataset.q; grava(); location.reload(); }); });
document.addEventListener('visibilitychange', () => A.suspende(document.hidden)); let sala = '';
const NOME = { nave: 'Nave', altar: 'Capela-mor', conf: 'Capela das confissões', torre: 'Torre', corr: 'Corredor', sacr: 'Sacristia', ext: 'Adro' };
// ---------- qualidade ao vivo ----------
const PASSOS = [() => { N.setRes(.86); }, () => { viva.facho = 0; }, () => { viva.ao = 0; }, () => { N.setRes(.72); for (const m of viva.matoL || []) m.count = Math.ceil(m.userData.n * .45); }, () => { N.setRes(.58); }]; let ql = [], qp = 0, q0 = 3;
function regula(dt) { if (!jogando || qp >= PASSOS.length) return; if (q0 > 0) { q0 -= dt; return; } ql.push(dt); if (ql.length < 70) return; const m = ql.sort((a, b) => a - b)[45]; ql = []; if (m > 1 / 34) { PASSOS[qp++](); q0 = 1.5; } }
export function passo(dt) { T += dt; C.atualizaJogador(dt, T); M.atualizaMundo(dt, T, P.pos); atualizaIgreja(dt, T); C.atualizaAcoes(); if (jogando && W.sala !== sala) { sala = W.sala; U.lugar(sala === 'ext' && P.pos.z > 27.3 ? 'Rua' : sala === 'nave' && P.pos.y > 2.5 ? 'Coro' : NOME[sala]); emitir('sala', { sala }); } const aberta = W.portas.porta_principal_e.k > .3; A.ambiente(jogando ? W.sala : 'ext', W.noite, aberta); if (jogando) A.volta('tique', .5, { pos: new THREE.Vector3(4, 4.7, .2), ref: 1.2 }); A.atualizaSom(); fx.fade = Math.min(1, fx.fade + dt * 1.2); }
export const desenha = () => N.draw(T);
function quadro(t) { if (parado) return; requestAnimationFrame(quadro); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; regula(dt); passo(dt); desenha(); }
window.HM = { N, M, W, C, P, A, S, Q, fx, viva, THREE, passo, desenha, entra, troca, LUGARES, para: () => { parado = true; } };
fx.fade = 0; boot();
