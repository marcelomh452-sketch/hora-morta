// DIÁLOGOS: toca as falas do roteiro (roteiro/abertura.js), legenda, respostas do jogador e botão de pular.
// A voz de cada fala é sons/fala_<id>.mp3. Trocou o arquivo, trocou a dublagem: o tempo da legenda acompanha o áudio sozinho.
import * as A from './som.js'; import { P, treme } from './controle.js'; import { toca } from './interface.js'; import ROTEIRO from '../roteiro/abertura.js'; import LABIOS from '../animacoes/labios.js'; import MENINO from '../roteiro/menino.js'; import NOITE from '../roteiro/noite.js'; import CONV from '../roteiro/convidado.js'; Object.assign(ROTEIRO.nomes, MENINO.nomes, NOITE.nomes, CONV.nomes);
const $ = s => document.querySelector(s); export { ROTEIRO };
let atual = null, pausado = false, escolha = null, relogio = [];
const espera = s => new Promise(r => relogio.push({ t: s, r }));
export const aguarda = espera;
export function tique(dt) { if (pausado) return; for (let i = relogio.length - 1; i >= 0; i--) { const x = relogio[i]; x.t -= dt; if (x.t <= 0) { relogio.splice(i, 1); x.r(); } } }
export function pausa(v) { pausado = v; }
export function limpa() { relogio = []; atual?.voz?.para(.1); atual = null; escolha = null; some(); $('#opcoes').classList.remove('on'); }
const some = () => { $('#legenda').classList.remove('on'); $('#pula').classList.remove('on'); };
const leitura = t => Math.max(1.6, .9 + t.length * .062);
// fala uma linha; quem: personagem em cena (mexe a boca), pos: de onde vem a voz
export async function fala(f, { quem, pos, vol = 1, junto = false, ref = .8 } = {}) {
  const v = await A.toca('fala_' + f.id, { vol: f.quem === 'tomas' ? vol * .9 : vol, pos: f.quem === 'tomas' ? null : pos, ref, medir: true, junto }), dur = v ? v.dur + (f.corta ?? .45) : leitura(f.t);
  $('#legenda').classList.toggle('mental', !!f.mental); $('#quem').textContent = ROTEIRO.nomes[f.quem]; $('#quem').classList.toggle('oculto', ROTEIRO.nomes[f.quem] === '?'); $('#texto').textContent = f.t; $('#legenda').classList.add('on'); $('#pula').classList.add('on'); if (quem) { quem.fala = 1; const L = LABIOS[f.id]; quem.vozAmp = v ? L ? () => { const k = v.tempo() * 25, i = k | 0, a = +L[i] || 0, b = +L[i + 1] || 0; return (a + (b - a) * (k - i)) / 9; } : () => v.nivel() : null; }
  await new Promise(r => { const e = { t: dur, r }; relogio.push(e); atual = { voz: v, pula: () => { v?.para(.08); e.t = 0; } }; });
  if (quem) { quem.fala = 0; quem.vozAmp = null; } atual = null; some();
}
export function pula() { if (atual && !pausado) { atual.pula(); atual.pula = () => { }; } }
// respostas do jogador: a câmera continua livre; sem limite de tempo
export function pergunta(ops) {
  const L = $('#opcoes'); L.textContent = ''; const nm = document.createElement('p'); nm.textContent = ROTEIRO.nomes.tomas; L.append(nm); const t0 = performance.now(); return new Promise(r => { escolha = i => { if (i >= ops.length || pausado || performance.now() - t0 < 350) return; escolha = null; const B = L.querySelectorAll('button'); B.forEach((b, j) => b.classList.add(j === i ? 'foi' : 'nao')); treme(8); setTimeout(() => { if (!escolha) L.classList.remove('on'); }, 380); r(ops[i]); }; ops.forEach((o, i) => { const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span'); k.textContent = i + 1; s.textContent = o.t; b.style.animationDelay = .10 + i * .09 + 's'; b.append(k, s); toca(b, () => escolha?.(i)); L.append(b); }); L.classList.add('on'); });
}
export const emEscolha = () => !!escolha, emFala = () => !!atual;
addEventListener('keydown', e => { if (e.repeat) return; const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code]; if (n !== undefined) escolha?.(n); if (e.code === 'KeyF' || e.code === 'Tab') { if (atual) e.preventDefault(); pula(); } });
toca($('#pula'), pula);
