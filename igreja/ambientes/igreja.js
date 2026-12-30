// IGREJA: o que dá para fazer em cada lugar (portas, luzes, velas, sino, relógio, espelho)
import { semReflexo } from './sinais.js';
import { THREE, scene, camera, tex, Q, url, file } from '../sistemas/nucleo.js';
import { W, porta, luz, vela, velaAcesa, iluminaPorSonda, sonda } from '../sistemas/mundo.js'; import { S, luzMat, dia } from '../sistemas/materiais.js';
import { acao, P } from '../sistemas/controle.js'; import * as A from '../sistemas/som.js'; import { emitir } from '../sistemas/eventos.js'; import { papel, dica } from '../sistemas/interface.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
export const LUGARES = { 'Adro': [0, -.9, 25.2, 0, .1], 'Nave': [0, 0, 12.6, 0, .05], 'Altar': [0, .36, -1.4, 0, .1], 'Confessionário': [-6.3, 0, 15.3, Math.PI / 2, 0], 'Coro': [-1.2, 3.4, 14.6, 0, -.12], 'Sacristia': [8.0, 0, -3.5, .7, -.05], 'Rua': [6, -.9, 31.5, .2, .12] };
let sinoT = -1;
export function preparaIgreja() {
  // portas (a principal abre as duas folhas juntas)
  for (const id in W.portas) { if (id === 'porta_principal_d') continue; const p = W.portas[id], g = id === 'porta_principal_e', c = p.c, m = g ? new THREE.Vector3(0, 1.2, 17.25) : new THREE.Vector3((c.x0 + c.x1) / 2, p.pos[1] + 1.15, (c.z0 + c.z1) / 2); acao(() => (p.alvo ? 'Fechar' : 'Abrir') + ' ' + (g ? 'as portas' : 'a porta'), m, () => { const v = !p.alvo; if (v && p.tranca) { emitir('trancada', { id }); return; } porta(id, v); if (g) porta('porta_principal_d', v); }, { r: g ? 2.4 : 1.9, cos: .62, id, quando: () => !p.mudo }); }
  // interruptores
  for (const g of ['nave', 'altar', 'conf', 'corr', 'sacr', 'torre']) acao(() => S[g].alvo ? 'Apagar a luz' : 'Acender a luz', V(W.pontos['int_' + g]), () => { A.sfx('clique', { vol: .6 }); luz(g, !S[g].alvo); }, { r: 1.5, cos: .84, id: 'interruptor_' + g, quando: g === 'sacr' ? () => !W.sacrSozinho?.() : undefined });
  // velas
  const VL = [['velario', 'as velas do velário', V(W.pontos.velario), 1.5], ['velas_altar', 'as velas do altar', new THREE.Vector3(0, 1.75, -4.4), 1.9]]; for (const [g, n, p, r] of VL) acao(() => (velaAcesa(g) ? 'Apagar ' : 'Acender ') + n, p, () => { const v = !velaAcesa(g); A.sfx(v ? 'fosforo' : 'sopro', { vol: .5 }); vela(g, v); }, { r, id: g });
  acao('Ver as horas', V(W.pontos.relogio), () => { const h = horaJogo(); dica(`O relógio marca ${h.h}h${String(h.m).padStart(2, '0')}.`); }, { r: 6, cos: .965, id: 'relogio', dy: 4 });
  acao('Ler o aviso', V(W.pontos.avisos), () => papel('Horário das missas', 'Domingo: 7h, 10h e 19h\nTerça e quinta: 19h\nSábado: 18h\n1ª sexta-feira do mês: 19h30\n\nConfissões aos sábados, das 15h às 17h30.\n\nOutubro de 1994'), { r: 1.7, id: 'avisos' });
  acao('Ver o calendário', V(W.pontos.calendario), () => papel('Outubro de 1994', 'Os domingos e o dia 12, de Nossa Senhora Aparecida, estão impressos em vermelho.'), { r: 1.7, id: 'calendario' });
  for (const l of ['e', 'd']) acao('Molhar os dedos na água benta', V(W.pontos['agua_' + l]), () => { A.sfx('agua', { vol: .45, pos: V(W.pontos['agua_' + l]) }); }, { r: 1.4, id: 'agua_' + l });
  acao('Tocar o sino', V(W.pontos.corda), () => { if (sinoT > 0) return; sinoT = 6; A.sfx('corda', { vol: .5 }); const p = W.obj.sino.position; A.sfx('sino', { vol: 1, pos: p, ref: 9, delay: .5 }); A.sfx('sino', { vol: .85, pos: p, ref: 9, delay: 2.3, rate: .995 }); A.sfx('sino', { vol: .7, pos: p, ref: 9, delay: 4.1 }); emitir('sino'); }, { r: 1.5, id: 'corda_sino', quando: () => camera.position.y < 3 });
  acao('Tocar o harmônio', () => W.obj.harmonio.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .9, -.3)), () => A.sfx('harmonio', { vol: .5, pos: W.obj.harmonio.position }), { r: 1.7, id: 'harmonio' });
  ponteiros();
}
// ---------- relógio de verdade: anda com o tempo do jogo ----------
let ph, pmn, hora = 17 * 60 + 12; export const horaJogo = () => ({ h: Math.floor(hora / 60) % 24, m: Math.floor(hora % 60) }); export const poeHora = h => hora = h * 60;
function ponteiros() { const G = W.obj.relogio, m = new THREE.MeshStandardMaterial({ color: '#0d0c0b', roughness: .5 }); luzMat(m, 'nave', 'amb'); const mk = (l, w) => { const s = new THREE.Shape(); s.moveTo(-w, -.03); s.lineTo(-w * .7, l * .7); s.lineTo(0, l); s.lineTo(w * .7, l * .7); s.lineTo(w, -.03); const o = new THREE.Mesh(new THREE.ShapeGeometry(s), m); o.position.z = .098; G.add(o); return o; }; ph = mk(.085, .0065); pmn = mk(.128, .0045); pmn.position.z = .1; }
// ---------- espelho da sacristia: mostra o padre ----------
let espI = 0, esp;
async function espelho() {
  const [x, y, z, w, h] = W.pontos.espelho; if (Q.tier > 0) { esp = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: Q.leve ? 512 : 768, textureHeight: Q.leve ? 1024 : 1536, multisample: Q.leve ? 0 : 2, clipBias: .002 }); esp.material.fragmentShader = `uniform vec3 color;uniform sampler2D tDiffuse;varying vec4 vUv;void main(){vec4 b=texture2DProj(tDiffuse,vUv);vec2 q_=vUv.xy/vUv.w;float l_=dot(b.rgb,vec3(.3,.59,.11)),m_=.78+.22*fract(sin(dot(floor(q_*vec2(90.,170.)),vec2(12.9,78.2)))*43758.5);gl_FragColor=vec4(mix(vec3(l_),b.rgb,.92)*vec3(.95,.70,.44)*mix(1.,m_,.12)+.002,1.);}`; esp.position.set(x, y, z); { const ob = esp.onBeforeRender; let n = 0; esp.onBeforeRender = (...a) => { n++; const p = W.espPula || (Q.leve ? 3 : 1); const f = a[0].info.render.frame; if (n % p && f - (esp.uq || -99) < p * 14) return; esp.uq = f; const q = semReflexo.o, v = q && q.visible; if (q) q.visible = false; ob.apply(esp, a); if (q) q.visible = v; }; } { const g_ = esp.getReflectionCamera.bind(esp); esp.getReflectionCamera = c => { const r = g_(c); r.layers.enable(1); return r; }; } S.sacr.g.add(esp); } else { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#8d9691', roughness: .08, metalness: 1 })); m.position.set(x, y, z); S.sacr.g.add(m); }
}
export function atualizaIgreja(dt, t) {
  hora += dt / 60; if (ph) { ph.rotation.z = -(hora / 60 % 12) / 12 * Math.PI * 2; pmn.rotation.z = -(hora % 60) / 60 * Math.PI * 2; }
  if (sinoT > 0) { sinoT -= dt; const k = Math.min(1, sinoT / 2) * Math.min(1, (6 - sinoT) * 2); W.obj.sino.rotation.x = Math.sin((6 - sinoT) * 3.5) * .5 * k; W.obj.corda_sino.position.y = 6.6 - Math.max(0, Math.sin((6 - sinoT) * 3.5)) * .35 * k; }
  if (!espI && W.vis && W.vis.has('sacr')) { espI = 1; espelho().then(() => { if (S.sacr.env === null) W.sujo = .3; }).catch(e => console.warn('espelho', e)); }
}
