// MUNDO: carrega a igreja, portas, luzes, chamas, colisão, alturas do piso e visibilidade por sala
import { THREE, scene, camera, renderer, unpack, getBuf, tex, clamp, damp, lerp, rand, Q, viva, air, fx, iOS } from './nucleo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S, SALAS, dia, diaS, tempo, amb, lightmaps, material, pbr, vidro, luzMat } from './materiais.js';
import { VT } from './vitral.js'; import { emitir } from './eventos.js'; import * as A from './som.js';
const D = Math.PI / 180;
export const W = { obj: {}, portas: {}, col: [], piso: [], pontos: {}, chamas: [], sala: 'ext', noite: 0, sujo: 0, sombra: 2 };
export let sol, H; let gd, gn, go, gg;
export async function carregaMundo() {
  lightmaps(); const [b, sb] = await Promise.all([getBuf('modelos/igreja.glb'), getBuf('modelos/sondas.bin')]); H = unpack(b); W.H = H; const g = new Uint8Array(sb), n = g.length / 2; gd = g.subarray(0, n); gn = g.subarray(n); gg = H.grade; go = gg.o;
  for (const r of SALAS) scene.add(S[r].g); const portaS = new Set(H.portas.map(p => p.id)); W.soltos = [];
  for (const m of H.meshes) {
    const esc = H.escala[m.room];
    if (m.t === 'casca') { const o = new THREE.Mesh(m.geo, material(m.mat, m.room, 'casca', esc, H)); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; S[m.room].g.add(o); continue; }
    let G = W.obj[m.id]; if (!G) { G = W.obj[m.id] = new THREE.Group(); G.name = m.id; G.position.set(...m.pos); G.rotation.y = m.ry * D; G.userData = { id: m.id, sala: m.room, solto: !!m.dyn, pos0: G.position.clone(), rot0: G.rotation.clone() }; (m.vidro || portaS.has(m.id) ? (scene.add(G), W.soltos.push([G, m.vidro ? m.room : null, m.id])) : S[m.room].g.add(G)); }
    let mt; if (/^(vitral|oculo|fosco)$/.test(m.mat)) { const c = new THREE.Box3().setFromBufferAttribute(m.geo.attributes.position).getCenter(new THREE.Vector3()).add(G.position); let v = null, bd = 9; for (const x of H.vidros) { const d = Math.hypot(...(x.e === 'x' ? [x.v - c.x, x.c - c.z] : [x.c - c.x, x.v - c.z]), (x.y0 + x.y1) / 2 - c.y); if (d < bd) { bd = d; v = x; } } mt = vidro(m.mat, m.room, v); }
    else if (/^(viasacra|papeis)$/.test(m.mat)) { plana(m, G); mt = material(m.mat, m.room, 'vert', [4, 4], H); }
    else mt = material(m.mat, m.room, 'vert', esc, H);
    const o = new THREE.Mesh(m.geo, mt), semS = /^(vitral|oculo|fosco|vidro|lampada|agua)$/.test(m.mat) || m.id === 'terreno'; o.castShadow = !semS; o.receiveShadow = !/^(vitral|oculo|fosco|lampada)$/.test(m.mat); if (m.mat === 'vidro') o.renderOrder = 3; G.add(o);
  }
  { // forro externo escuro atrás da abóbada: nenhuma fresta deixa ver o céu
    const P = [], I = [], n = 32; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, x = 3.24 * Math.cos(a), y = 5.02 + 1.75 * Math.sin(a); P.push(x, y, -7.56, x, y, -.42); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } { const k = P.length / 3; P.push(-3.7, .1, -7.56, 3.7, .1, -7.56, -3.7, 7.3, -7.56, 3.7, 7.3, -7.56); I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x050302, side: THREE.DoubleSide })); o.castShadow = true; S.altar.g.add(o); }
  W.col = H.col.map(c => ({ ...c, on: true })); W.piso = H.piso; W.pontos = H.pontos;
  for (const p of H.portas) { const c = { x0: p.col[0], x1: p.col[1], z0: p.col[2], z1: p.col[3], y0: p.col[4], y1: p.col[5], on: true, porta: p.id }; W.col.push(c); W.portas[p.id] = { ...p, c, k: 0, alvo: 0, vel: 0, o: W.obj[p.id] }; }
  sol = new THREE.DirectionalLight(0xffffff, 5.2); sol.color.setRGB(1, .76, .50); const d = new THREE.Vector3(...H.sol); VT.u.uSol.value.copy(d); sol.target.position.set(0, 3, 9.5); sol.position.copy(sol.target.position).addScaledVector(d, 60); sol.castShadow = true; const sc = sol.shadow.camera; Object.assign(sc, { left: -25, right: 25, top: 16, bottom: -16, near: 10, far: 110 }); sol.shadow.mapSize.set(...(Q.leve > 1 ? [1536, 1024] : iOS ? [2560, 1664] : Q.leve || Q.tier < 1 ? [3072, 2048] : Q.tier > 1 ? [5120, 3328] : [4096, 2560])); sol.shadow.bias = -.0006; sol.shadow.normalBias = .025; sol.shadow.radius = 1.6; sol.shadow.autoUpdate = false; scene.add(sol, sol.target); air.sol = sol;
  chamas(); amb.value.set(.42, .48, .55); mediaSalas(); batentes();
}
function plana(m, G) { // estampas emolduradas: a luz vem do ar à frente delas
  G.updateMatrixWorld(); const g = m.geo, p = g.attributes.position, q = g.attributes.normal, v = new THREE.Vector3(), n = new THREE.Vector3(), a = g.attributes.colA.array, b = g.attributes.colB.array, s = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(q, i).transformDirection(G.matrixWorld); v.fromBufferAttribute(p, i).applyMatrix4(G.matrixWorld).addScaledVector(n, .5); sonda(v.x, v.y, v.z, [n.x, n.y, n.z], s); for (let e = 0; e < 3; e++) { a[i * 4 + e] = Math.sqrt(clamp(s[e] / 4)) * 255; b[i * 4 + e] = Math.sqrt(clamp(s[e + 3] / 4)) * 255; } }
}
// ---------- colisão e piso ----------
export function altura(x, z, y) { if (W.chaoF) return { h: W.chaoF(x, z), som: 'lama' }; let h = -9, som = 'terra'; for (const p of W.piso) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) { const v = p.y2 === undefined ? p.y : lerp(p.y, p.y2, p.e === 'x' ? (x - p.x0) / (p.x1 - p.x0) : (z - p.z0) / (p.z1 - p.z0)); if (v <= y + .42 && v > h) { h = v; som = p.som; } } return h < -8 ? { h: y, som } : { h, som }; }
export function colide(p, r = .27) {
  if (!W.chaoF) for (let k = 0; k < 3; k++) for (const c of W.col) { if (!c.on || p.y + 1.6 < c.y0 || p.y + .35 > c.y1) continue; const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz; if (d < r * r) { if (d > 1e-8) { const l = Math.sqrt(d); p.x = nx + dx / l * r; p.z = nz + dz / l * r; } else { const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], i = e.indexOf(Math.min(...e)); if (i === 0) p.x = c.x0 - r; else if (i === 1) p.x = c.x1 + r; else if (i === 2) p.z = c.z0 - r; else p.z = c.z1 + r; } } }
  if (W.gente) for (const g of W.gente) { if (!g.g.visible || g.papel === 'fiel' || g.papel === 'padre') continue; const q = g.g.position, dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz), m = r + .2; if (l < m && l > 1e-4) { p.x = q.x + dx / l * m; p.z = q.z + dz / l * m; } }
  return p;
}
export function salaEm(x, y, z) { if (z > -.3 && z < 17.3 && x > -5.6 && x < 5.6) return 'nave'; if (z > -7.4 && z <= -.3 && Math.abs(x) < 3.5) return 'altar'; if (x > -8.7 && x <= -5.6 && z > 13.5 && z < 17.1) return 'conf'; if (x >= 5.6 && x < 8.9 && z > 12 && z < 17.4 && y < 7) return 'torre'; if (x >= 3.5 && x < 7.7 && z > -2.6 && z < 2.1) return 'corr'; if (x >= 3.6 && x < 8.8 && z > -7.8 && z <= -2.6) return 'sacr'; return 'ext'; }
// ---------- portas ----------
export function porta(id, abrir) { const p = W.portas[id]; if (!p || p.tranca && abrir || p.alvo === (abrir ? 1 : 0)) return; p.alvo = abrir ? 1 : 0; const c = new THREE.Vector3(p.pos[0], p.pos[1] + 1.2, p.pos[2]), g = /principal/.test(id); A.sfx(abrir ? (g ? 'portao' : 'porta_abre') : g ? 'portao' : 'porta_range', { pos: c, vol: g ? .9 : .7, rate: g ? .82 : 1 }); if (abrir) p.c.on = false; emitir('porta', { id, aberta: !!abrir }); }
function movePortas(dt, jog) {
  for (const id in W.portas) { const p = W.portas[id]; if (p.k === p.alvo) continue; const g = /principal/.test(id), v = p.pressa || (g ? .62 : 1.1); p.k = clamp(p.k + Math.sign(p.alvo - p.k) * dt * v * (.35 + 1.3 * Math.sin(Math.PI * clamp(p.k, .04, .96)))); if (Math.abs(p.k - p.alvo) < .004) p.k = p.alvo; p.o.rotation.y = (p.ry + p.abre * p.k) * D; W.sombra = 2; lastV = '';
    if (p.k === 0) { const c = p.c; if (jog.x > c.x0 - .28 && jog.x < c.x1 + .28 && jog.z > c.z0 - .28 && jog.z < c.z1 + .28 && jog.y < c.y1 && jog.y > c.y0 - .5) { p.alvo = 1; continue; } p.c.on = true; A.sfx('porta_fecha', { pos: new THREE.Vector3(p.pos[0], p.pos[1] + 1.1, p.pos[2]), vol: g ? 1 : .7, rate: g ? .7 : 1 }); } }
}
// ---------- luzes ----------
export const luz = (sala, v) => { S[sala].alvo = v ? 1 : 0; W.sujo = .5; emitir('luz', { sala, acesa: !!v }); };
export const rua = v => { S.ext.alvo = v ? 1 : 0; };
// ---------- chamas ----------
function chamas() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: tempo }, vertexShader: `attribute float f,a;uniform float t;varying vec2 u;varying float k;void main(){u=uv;k=a;vec3 p=instanceMatrix[3].xyz;float w=sin(t*7.+f*9.)*.0022+sin(t*13.+f*5.)*.0012;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);float h=uv.y;p+=r*(position.x*.05+w*h*h*3.)+vec3(0.,(position.y+.5)*.062*(1.+.10*sin(t*9.+f*7.)),0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec2 u;varying float k;void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float w=.36*pow(max(p.y,0.001),.42)*pow(max(1.-p.y,0.),.75)*1.9;float a=smoothstep(w,w*.35,abs(p.x))*step(p.y,.97)*step(.015,p.y);vec3 c=mix(vec3(1.,.42,.10),vec3(1.,.86,.52),smoothstep(.95,.2,p.y));c=mix(vec3(.10,.16,.5),c,smoothstep(.02,.20,p.y));float g=exp(-dot(vec2(p.x*.9,(p.y-.4)*1.0),vec2(p.x*.9,(p.y-.4)*1.0))*5.5)*.10*smoothstep(0.,.12,u.y)*smoothstep(1.,.8,u.y);gl_FragColor=vec4((c*a*3.2+vec3(1.,.5,.18)*g)*k,1.);}` });
  const C = H.chamas, I = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, C.length), M = new THREE.Matrix4(), f = new Float32Array(C.length), a = new Float32Array(C.length).fill(1); C.forEach((c, i) => { I.setMatrixAt(i, M.makeTranslation(...c.p)); f[i] = i * 1.37 % 6; }); I.geometry.setAttribute('f', new THREE.InstancedBufferAttribute(f, 1)); I.geometry.setAttribute('a', new THREE.InstancedBufferAttribute(a, 1)); I.frustumCulled = false; I.renderOrder = 4; scene.add(I); W.fogo = { I, C, a, alvo: a.slice() };
}
export function vela(grupo, v) { W.fogo.C.forEach((c, i) => { if (c.g === grupo) W.fogo.alvo[i] = v ? 1 : 0; }); emitir('vela', { grupo, acesa: !!v }); }
export const velaAcesa = g => W.fogo.C.some((c, i) => c.g === g && W.fogo.alvo[i] > .5);
// ---------- sondas: quanta luz há num ponto (para adaptar o olho e iluminar modelos novos) ----------
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function sonda(x, y, z, n, out = [0, 0, 0, 0, 0, 0]) { // devolve dia rgb e lâmpadas rgb; n = normal (ou média)
  const [nx, ny, nz] = gg.n, fx_ = clamp((x - go[0]) / gg.d[0], 0, nx - 1.001), fy = clamp((y - go[1]) / gg.d[1], 0, ny - 1.001), fz = clamp((z - go[2]) / gg.d[2], 0, nz - 1.001), i = fx_ | 0, k = fy | 0, j = fz | 0, a = fx_ - i, b = fy - k, c = fz - j; out.fill(0); let wt = 0;
  for (let q = 0; q < 8; q++) { const di = q & 1, dk = q >> 1 & 1, dj = q >> 2, w = (di ? a : 1 - a) * (dk ? b : 1 - b) * (dj ? c : 1 - c); if (w < 1e-4) continue; const base = (((k + dk) * nz + (j + dj)) * nx + i + di) * 18; for (let d = 0; d < 6; d++) { const u = n ? Math.max(0, n[0] * DIR[d][0] + n[1] * DIR[d][1] + n[2] * DIR[d][2]) ** 2 : 1 / 6; if (u < 1e-4) continue; for (let e = 0; e < 3; e++) { const p = gd[base + d * 3 + e] / 255, r = gn[base + d * 3 + e] / 255; out[e] += p * p * 4 * u * w; out[e + 3] += r * r * 4 * u * w; } } wt += w; }
  return out;
}
export function iluminaPorSonda(o, sala) { // modelo novo: calcula a luz de cada vértice
  o.updateWorldMatrix(true, true); const v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3(), s = [0, 0, 0, 0, 0, 0]; o.traverse(m => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, a = new Uint8Array(p.count * 4), b = new Uint8Array(p.count * 4); N.getNormalMatrix(m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); sonda(v.x + n.x * .3, v.y + n.y * .3, v.z + n.z * .3, [n.x, n.y, n.z], s); for (let e = 0; e < 3; e++) { a[i * 4 + e] = Math.sqrt(clamp(s[e] / 4)) * 255; b[i * 4 + e] = Math.sqrt(clamp(s[e + 3] / 4)) * 255; } a[i * 4 + 3] = b[i * 4 + 3] = 255; } g.setAttribute('colA', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('colB', new THREE.BufferAttribute(b, 4, true)); m.material = luzMat(m.material.clone(), sala, 'vert', [4, 4], m.material.userData.cera ? { cera: 1 } : {}); if (S[sala].env) m.material.envMap = S[sala].env; m.castShadow = m.receiveShadow = true; }); W.sombra = 2;
}
const MD = {}; function mediaSalas() { // luz típica de cada sala (mediana das sondas), para o olho não reagir demais perto de uma lâmpada
  for (const r of SALAS) { if (r === 'ext') continue; const d = [], l = [], [nx, ny, nz] = gg.n; for (let k = 0; k < 3; k++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = go[0] + i * gg.d[0], y = go[1] + k * gg.d[1], z = go[2] + j * gg.d[2]; if (salaEm(x, y, z) !== r) continue; const s = sonda(x, y, z, null); d.push((s[0] + s[1] + s[2]) / 3); l.push((s[3] + s[4] + s[5]) / 3); } const m = a => { a.sort((p, q) => p - q); return a[a.length >> 1] || .1; }; MD[r] = [m(d), m(l)]; }
}
// ---------- visibilidade ----------
const VZ = [['nave', 'altar'], ['nave', 'conf']]; let lastV = '';
function visiveis(jog) {
  const s = new Set([W.sala]), L = [...VZ]; for (const id in W.portas) { const p = W.portas[id]; if (p.k > 0 || p.alvo > 0) L.push([p.ra, p.rb]); } if (W.abertas) L.push(...W.abertas); for (let k = 0; k < 3; k++) for (const [a, b] of L) { if (s.has(a)) s.add(b); else if (s.has(b)) s.add(a); }
  if (W.soVe) { s.clear(); for (const r of W.soVe) s.add(r); } const t = [...s].sort().join(); if (t !== lastV) { lastV = t; for (const r of SALAS) S[r].g.visible = s.has(r); W.vis = s; } // porta fechada continua visível dos dois lados
  for (const [G, r, id] of W.soltos) G.visible = r ? s.has(r) || s.has('ext') : s.has(W.portas[id].ra) || s.has(W.portas[id].rb);
}
// ---------- reflexos por sala ----------
let pm; export function reflexos(so) {
  pm ||= new THREE.PMREMGenerator(renderer); const v = W.fogo.I.visible, ov = SALAS.map(r => S[r].g.visible); W.fogo.I.visible = false; const l = so ? [so] : SALAS, m = [0, 0, 0, 0, 0, 0]; if (W.sombra) { atualizaSombra(); } for (const r of SALAS) S[r].g.visible = true; for (const q of W.soltos) q[0].visible = true;
  for (const r of l) { const c = S[r].bc.value; sonda(c.x, c.y, c.z, null, m); const L = S[r].L.value, d = dia.value; S[r].med.value = Math.max(.012, r === 'ext' ? .5 * d.x + .02 * L : .4 * (m[0] * d.x + m[1] * d.y + m[2] * d.z) + .4 * L * (m[3] + m[4] + m[5])); if (!S[r].mats.length || Q.leve > 1 || (Q.leve && !/nave|altar/.test(r))) continue; S.ext.g.visible = r === 'ext' || !Q.leve; const t = pm.fromScene(scene, 0, .06, 120, { size: Q.leve ? 64 : 128, position: c }); S[r].rt && S[r].rt.dispose(); S[r].rt = t; S[r].env = t.texture; }
  for (const r of l) if (S[r].env) for (const x of S[r].mats) { x.envMap = S[r].env; x.needsUpdate = x.needsUpdate || false; } SALAS.forEach((r, i) => S[r].g.visible = ov[i]); W.fogo.I.visible = v; lastV = '';
}
export function atualizaSombra() { const ov = SALAS.map(r => S[r].g.visible); for (const r of SALAS) S[r].g.visible = true; sol.shadow.needsUpdate = true; renderer.shadowMap.render ? 0 : 0; W.sombra--; W._ov = ov; }
// ---------- momento do dia ----------
export function momento(n) { // 0 = fim de tarde, 1 = noite
  W.noite = n ? 1 : 0; if (n) { dia.value.set(.010, .017, .040); sol.color.setRGB(.42, .60, 1); sol.intensity = .16; air.k = .03; } else { dia.value.set(1, 1, 1); sol.color.setRGB(1, .76, .50); sol.intensity = 5.2; air.k = .0052; } rua(n); W.fog = n ? .012 : .007; air.fogC.setRGB(...(n ? [.0035, .005, .009] : [.95, .74, .52])); W.sujo = .05; expo = 0; emitir('momento', { noite: !!n });
}
let pend = -1, expo = 0, bulbo = new THREE.Color(); const sd = [0, 0, 0, 0, 0, 0];
export function atualizaMundo(dt, t, jog) {
  tempo.value = t; W.sala = W.salaFixa || salaEm(camera.position.x, camera.position.y, camera.position.z); movePortas(dt, jog);
  for (const r of SALAS) { const s = S[r], o = s.L.value; s.L.value = damp(o, s.alvo, 14, dt); if (Math.abs(s.L.value - s.alvo) < .002) s.L.value = s.alvo; if (s.bulbo) for (const m of s.bulbo) m.color.setRGB(1, .72, .42).multiplyScalar(.006 + s.L.value * 5); }
  let sj = 0; const F = W.fogo; for (let i = 0; i < F.a.length; i++) { const v = damp(F.a[i], F.alvo[i], 6, dt); if (Math.abs(v - F.a[i]) > 1e-4) { F.a[i] = v; sj = 1; } } if (sj) F.I.geometry.attributes.a.needsUpdate = true;
  const fr = renderer.info.render.frame; if (pend !== fr) visiveis(jog); if (W.foco && W.sombra > 0) { if (pend !== fr && t - (W.tSom || 0) > (Q.leve ? .12 : .08)) { W.tSom = t; pend = fr; sol.shadow.needsUpdate = true; W.sombra--; } } else if (W.sombra > 0 && pend !== fr) { pend = fr; for (const r of SALAS) S[r].g.visible = true; for (const q of W.soltos) q[0].visible = true; sol.shadow.needsUpdate = true; W.sombra--; lastV = ''; }
  if (W.sujo > 0) { W.sujo -= dt; if (W.sujo <= 0) reflexos(W.noite !== W.nr ? null : W.sala), W.nr = W.noite; }
  // adaptação do olho
  diaS.g = damp(diaS.g, diaS.a, 3, dt); diaS.value.copy(dia.value).multiplyScalar(diaS.g); let e; if (W.sala === 'ext') e = .55 * dia.value.x + .035 * S.ext.L.value + .004; else { sonda(camera.position.x, camera.position.y, camera.position.z, null, sd); const L = S[W.sala].L.value, d = dia.value; const md = MD[W.sala], g = md[0] * (d.x + d.y + d.z) / 3 + md[1] * L; e = .62 * g + .38 * Math.min(g * 2.4, (sd[0] * d.x + sd[1] * d.y + sd[2] * d.z + L * (sd[3] + sd[4] + sd[5])) / 3) + .003; }
  const ext = W.sala === 'ext' ? 1 : 0; air.fog = damp(air.fog, W.fog * (ext ? 1 : .0), 3, dt); fx.wb = W.chaoF || W.frio ? .30 : damp(fx.wb || 0, ext ? 0 : 1, 3, dt); const x = clamp(.40 * Math.pow(e, -.78), .5, W.expoTeto || 8) * (W.expoK || 1); expo = expo ? damp(expo, x, x > expo ? W.expoSobe || .9 : 1.8, dt) : x; fx.exposure = W.expoF || expo;
}
// batentes: fecham as frestas em volta de cada porta, dos dois lados, seja qual for a sala que está sendo desenhada
export function batentes() {
  { const g = new THREE.PlaneGeometry(2.9, 5.1).rotateX(-Math.PI / 2), u = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) / 1.6, q.getZ(i) / 1.6); const o = new THREE.Mesh(g, pbr('piso')); o.position.set(7.3, -.004, 14.7); S.torre.g.add(o); iluminaPorSonda(o, 'torre'); } // o chão da torre tinha um pedaço faltando
  const FU = { porta_sacristia: .320, porta_lateral: .345 }, cor = '#3a1f12', m = new THREE.MeshStandardMaterial({ color: cor, roughness: .55 });
  for (const id in W.portas) {
    const p = W.portas[id], par = [], cx = (a, b, c, x, y, z) => par.push([a, b, c, x, y, z]);
    if (/principal/.test(id)) { if (/_e$/.test(id)) { const t = new THREE.Mesh(new THREE.BoxGeometry(.055, p.h - .06, .014), m); t.position.set(p.w, p.h / 2, -.056); p.o.add(t); iluminaPorSonda(t, 'nave'); } continue; }
    const ab = p.abre > 0 ? -1 : 1, G = new THREE.Group(); G.position.set(...p.pos); G.rotation.y = p.ry * Math.PI / 180;
    for (const [s, f] of [[ab, .120], [-ab, FU[id] || .515]]) { const z = s * f / 2, g = new THREE.Group(); par.length = 0; cx(.010, p.h + .04, f, -.0275, p.h / 2, z); cx(.010, p.h + .04, f, p.w + .0275, p.h / 2, z); cx(p.w + .06, .010, f, p.w / 2, p.h + .0275, z); cx(p.w + .06, .010, f + .012, p.w / 2, -.0075, z);
      if (s === -ab) { const zs = s * .057; cx(.034, p.h + .02, .016, -.005, p.h / 2, zs); cx(.034, p.h + .02, .016, p.w + .003, p.h / 2, zs); cx(p.w + .04, .036, .016, p.w / 2, p.h + .003, zs); cx(p.w + .04, .012, .05, p.w / 2, .002, s * .030); }
      g.add(new THREE.Mesh(mergeGeometries(par.map(([a, b, c, x, y, w]) => new THREE.BoxGeometry(a, b, c).translate(x, y, w))), m)); G.add(g); scene.add(G); G.updateWorldMatrix(true, true); const v = new THREE.Vector3(p.w / 2, 1.2, s * .7).applyMatrix4(G.matrixWorld); let r = salaEm(v.x, v.y, v.z); if (r !== p.ra && r !== p.rb) r = p.ra === 'ext' ? p.rb : p.ra; iluminaPorSonda(g, r); }
    W.soltos.push([G, null, id]);
  }
}
