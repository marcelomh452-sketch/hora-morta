// LEITURA DO JORNAL: a câmera fica parada sobre a página, o dedo toca na matéria e o texto abre em letra grande.
// Tocar abre a matéria; arrastar para o lado vira a folha junto com o dedo; botões e setas fazem o mesmo.
import { THREE, camera, clamp, lerp, damp, Q } from '../sistemas/nucleo.js'; import { P } from '../sistemas/controle.js'; import { toca } from '../sistemas/interface.js'; import { PG } from './jornal.js';
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), dedo = matchMedia('(pointer:coarse)').matches;
export const LE = { on: false, art: null }; // art = matéria aberta
let jor, H, c = null, tela = '', sobre = null, aperta = null, marcas = [], cx = null, cz = 0, cd = 0;
const SECAO = ['Capa', 'Cidade e Economia', 'Mundo e Memória', 'Lazer e Esportes', 'Classificados'], FOLHAS = ['Página 1', 'Páginas 2 e 3', 'Páginas 4 e 5', 'Páginas 6 e 7', 'Página 8'];
const deitada = () => innerWidth > innerHeight, largura = () => Math.min(innerWidth * .54, 620);
// ---------- marca em volta da matéria ----------
function marca() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#c8741a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), f = m.clone(), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(q, i ? m : f); o.renderOrder = 4; o.frustumCulled = false; g.add(o); } g.visible = false; g.m = m; g.f = f; g.k = 0; jor.abertoG.add(g); return g; }
function poeMarca(g, a, e = .0016) { const l = a.l + .010, h = a.a + .010, F = g.children; g.position.set(a.p.x, .0175, a.p.z); F[0].scale.set(l, 1, h); F[1].scale.set(l, 1, e); F[1].position.z = -h / 2; F[2].scale.set(l, 1, e); F[2].position.z = h / 2; F[3].scale.set(e, 1, h); F[3].position.x = -l / 2; F[4].scale.set(e, 1, h); F[4].position.x = l / 2; }
// ---------- câmera ----------
const mt = () => { const h = Math.tan(camera.userData.baseFov * Math.PI / 360 * .9); return [h, h * camera.aspect]; };
function enquadra(x, z, l, a, m, o, min = 0) { // m = margens em pixels [esq, dir, cima, baixo]
  const [h, w] = mt(), fw = Math.max(.2, (innerWidth - m[0] - m[1]) / innerWidth), fh = Math.max(.2, (innerHeight - m[2] - m[3]) / innerHeight), d = Math.max(min, a / 2 / (h * fh), l / 2 / (w * fw)); o.x = x - (m[0] - m[1]) / innerWidth * w * d; o.z = z + (m[3] - m[2]) / innerHeight * h * d; o.d = d; return o;
}
const vp = {}, va = {}, _a = V(0, 0, 0), _p = V(0, 0, 0); let visto = 0;
function poe(dt) {
  if (!c) return; visto = damp(visto, jor.giro ? jor.giro.b : jor.k, 5, dt || 9); const l0 = clamp(visto), l1 = clamp(4 - visto), larg = PG.l * (l0 + l1), meio = PG.l * (l1 - l0) / 2; // capa: só a página da direita
  enquadra(meio, 0, larg + .012, PG.a + .012, deitada() ? [150, 150, 10, 10] : [8, 8, 96, 150], vp); const z = LE.art, k = ease(clamp(c.z)); let x = vp.x, y = vp.d, w = vp.z;
  if (z) {
    if (z.painel) { const L = largura(); enquadra(z.a.p.x, z.a.p.z, z.a.l + .02, z.a.a + .02, deitada() ? [16, L + 30, 16, 66] : [16, 16, 24, innerHeight * .50 + 76], va, .20); }
    else { if (z.auto) { const u = Math.min(1, z.auto / z.dur); z.u = damp(z.u, z.lu * Math.sin(u * Math.PI - Math.PI / 2), .8, dt); z.v = damp(z.v, lerp(-z.lv, z.lv, ease(u)), .8, dt); z.auto += dt; } z.su = damp(z.su ?? z.u, z.u, 10, dt || 1); z.sv = damp(z.sv ?? z.v, z.v, 10, dt || 1); va.x = z.a.p.x + z.su; va.z = z.a.p.z + z.sv; va.d = z.d; }
    x = lerp(x, va.x, k); w = lerp(w, va.z, k); y = lerp(y, va.d, k);
  }
  jor.g.localToWorld(c.alvo.copy(_a.set(x, .012, w))); jor.g.localToWorld(c.p.copy(_p.set(x, .012 + y, w + y * .10)));
}
// ---------- entrar, abrir matéria, voltar, sair ----------
export function prepara(j, h) {
  jor = j; H = h; for (let i = 0; i < 5; i++) marcas.push(marca());
  toca($('#leant'), () => folheia(-1)); toca($('#lepro'), () => folheia(1)); toca($('#lefecha'), () => livre() && H.fecha()); toca($('#levolta'), () => volta()); $('#recorte').addEventListener('scroll', resta, { passive: true });
}
const livre = () => LE.on && !H.ocup() && !P.trava;
export function entra(dur = 1.1) { LE.on = true; LE.art = null; visto = jor.k; c = P.cine = { k: 0, z: 0, p: V(0, 0, 0), alvo: V(0, 0, 0), cima: V(1, 0, 0), fov: .9 }; poe(0); document.exitPointerLock?.(); P.folhear = mesa; sobre = aperta = null; return H.vai(c, 'k', 1, dur); }
export function sai(dur = .7) { LE.on = false; P.folhear = null; aperta = sobre = null; if (jor.giro) { jor.giro.t = 1; jor.passo(0); } tique(0, 0); const e = c; if (!dur || !e) { if (P.cine === e) P.cine = null; c = null; LE.art = null; return Promise.resolve(); } return H.vai(e, 'k', 0, dur).then(() => { if (P.cine === e) P.cine = null; if (c === e) { c = null; LE.art = null; } }); }
export function abre(a, cena = 0) { // cena = segundos em que os olhos correm a matéria sozinhos
  const b = a.b, painel = !cena && !!(b.corpo || b.itens), z = LE.art = { a, painel, u: 0, v: 0 }; aperta = sobre = null;
  if (painel) escreve(b); else { const [h, w] = mt(), perto = innerHeight / (2 * h * (Q.leve ? 2900 : 3000)), d = z.d = clamp(Math.max(a.a / 2 / h, a.l / 2 / w) * 1.05, .10, Math.max(.115, Math.min(.42, perto * 1.25))); z.lu = Math.max(0, a.l / 2 - d * w); z.lv = Math.max(0, a.a / 2 - d * h); z.u = -z.lu; z.v = -z.lv; if (cena) { z.auto = .01; z.dur = cena; } }
  return H.vai(c, 'z', 1, cena ? 1.25 : .75);
}
export async function volta(dur = .6) { const z = LE.art; if (!z || z.saindo) return; z.saindo = true; await H.vai(c, 'z', 0, dur); if (LE.art === z) LE.art = null; }
function folheia(d) { if (livre() && !LE.art && !jor.giro && jor.vira(d)) { sobre = aperta = null; H.folha(d); } }
// ---------- texto em letra grande ----------
const el = (t, x, k) => { const e = document.createElement(t); if (x) e.textContent = x; if (k) e.className = k; return e; };
function escreve(b) { const r = $('#recorte'); r.replaceChildren(el('h2', b.titulo)); if (b.olho) r.append(el('p', b.olho, 'olho')); if (b.corpo) r.append(el('p', b.corpo)); if (b.itens) for (const t of b.itens) { const [p, q] = t.split('|'), l = el('div', '', q ? 'lin' : 'cab'); l.append(el('span', p)); if (q) l.append(el('b', q)); r.append(l); } r.scrollTop = 0; requestAnimationFrame(resta); }
function resta() { const r = $('#recorte'); r.classList.toggle('mais', r.scrollHeight - r.scrollTop - r.clientHeight > 12); }
// ---------- dedo, mouse e teclado ----------
const _r = V(0, 0, 0); function acha(x, y) { _r.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(camera).sub(camera.position); const h = jor.g.position.y + .01 - camera.position.y; if (_r.y > -1e-4) return null; _r.multiplyScalar(h / _r.y).add(camera.position); jor.g.worldToLocal(_r); let m = null, bs = 1.10; for (const a of jor.lista()) { const q = Math.max(Math.abs(_r.x - a.p.x) / (a.l / 2), Math.abs(_r.z - a.p.z) / (a.a / 2)); if (q < bs) { bs = q; m = a; } } return m; }
let d0 = null; const mesa = {
  baixo(e) { if (d0 || !livre() || e.button > 0) return; d0 = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), m: '' }; aperta = LE.art ? null : acha(e.clientX, e.clientY); },
  move(e) {
    if (!d0) { if (e.pointerType === 'mouse') { sobre = livre() && !LE.art && !e.target.closest?.('button') ? acha(e.clientX, e.clientY) : null; document.body.style.cursor = sobre ? 'pointer' : ''; } return; } if (e.pointerId !== d0.id) return;
    const dx = e.clientX - d0.x, dy = e.clientY - d0.y; if (!livre()) return;
    if (LE.art) { const z = LE.art; if (Math.hypot(dx, dy) > 10) d0.m = 'anda'; if (!z.painel) { const [h] = mt(), k = 2 * h * z.d / innerHeight; z.u = clamp(z.u - (e.clientX - d0.lx) * k, -z.lu, z.lu); z.v = clamp(z.v - (e.clientY - d0.ly) * k, -z.lv, z.lv); z.auto = 0; } }
    else { if (!d0.m && Math.hypot(dx, dy) > 12) { aperta = sobre = null; const d = dx < 0 ? 1 : -1; d0.m = 'nada'; if (Math.abs(dx) > Math.abs(dy) && !jor.giro && jor.vira(d, true)) { d0.m = 'vira'; d0.d = d; H.folha(d); } } if (d0.m === 'vira' && jor.giro) jor.giro.t = clamp(-d0.d * dx / (innerWidth * .42), .02, .98); }
    d0.lx = e.clientX; d0.ly = e.clientY;
  },
  cima(e) { if (!d0 || e.pointerId !== d0.id) return; const d = d0, a = aperta, dt = performance.now() - d.t; d0 = null; aperta = null; if (d.m === 'vira') { const q = -d.d * (e.clientX - d.x); jor.solta(e.type !== 'pointercancel' && (q > innerWidth * .10 || q / Math.max(dt, 1) > .35 && q > 20)); return; } if (d.m || e.type === 'pointercancel' || !livre()) return; if (LE.art) volta(); else if (a) H.ler(a); },
  tecla(k) { if (!LE.on) return false; const sobe = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1, PageDown: 4, PageUp: -4 }[k]; if (LE.art) { if (sobe) $('#recorte').scrollBy({ top: sobe * 70 }); else if (/^(Escape|KeyE|Enter|Backspace)$/.test(k) && livre()) volta(); else return k !== 'KeyP' && k !== 'KeyF' && k !== 'Escape'; return true; } if (k === 'ArrowRight' || k === 'KeyD') folheia(1); else if (k === 'ArrowLeft' || k === 'KeyA') folheia(-1); else if (k === 'Escape' || k === 'Backspace') { if (!livre()) return false; H.fecha(); } else if ((k === 'KeyE' || k === 'Enter') && sobre && livre()) H.ler(sobre); else return false; return true; }
};
// ---------- a cada quadro ----------
export function tique(dt, t) {
  const on = LE.on, z = LE.art, oc = !on || H.ocup(), s = !on ? '' : oc ? 'quieto' : z ? (z.saindo ? 'quieto' : z.painel ? 'painel' : 'perto') : 'pagina';
  const g = jor.giro ? jor.giro.b : jor.k, tx = s === 'pagina' ? H.dica(g) : '', novo = s + g + tx + (jor.giro ? 1 : 0); if (novo !== tela) { tela = novo; const B = document.body.classList; B.toggle('le', on); for (const x of ['quieto', 'painel', 'perto', 'pagina']) B.toggle('le-' + x, s === x); if (on) { $('#lepag').textContent = SECAO[g]; $('#lefol').textContent = FOLHAS[g]; $('#ledica').textContent = tx; $('#leant').classList.toggle('nao', g <= 0); $('#lepro').classList.toggle('nao', g >= 4); } else document.body.style.cursor = ''; }
  if (c) poe(dt); if (!jor.aberto) return; const L = s === 'pagina' && !jor.giro ? jor.lista().filter(a => H.nova(a.b)).slice(0, 4) : [], q = aperta || sobre, luz = H.luz();
  for (let i = 0; i < 5; i++) { const m = marcas[i], a = i < 4 ? L[i] : s === 'pagina' ? q : null; m.k = damp(m.k, a ? 1 : 0, i < 4 ? 5 : 18, dt); if (a && (m.a !== a.b || i === 4)) { poeMarca(m, a, i < 4 ? .0016 : .0024); if (m.a !== a.b && i < 4) m.k = 0; m.a = a.b; } m.visible = m.k > .02; m.m.opacity = m.k * luz * (i < 4 ? .55 + .25 * Math.sin(t * 2.4) : .95); m.f.opacity = m.k * luz * (i < 4 ? .05 : .16); }
}
export const verbo = dedo ? 'Toque' : 'Clique';
