// TELA CHEIA: entra no primeiro toque e volta sozinha se o celular tirar. Também não deixa a tela apagar no meio do jogo.
// No iPhone o navegador não deixa a página tomar a tela toda: lá só abrindo pelo ícone da Tela de Início (o menu explica).
const D = document, toque = matchMedia('(pointer:coarse)').matches; export const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
export const app = () => navigator.standalone === true || matchMedia('(display-mode:standalone)').matches || matchMedia('(display-mode:fullscreen)').matches; const cheia = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
let falhou = 0, ult = 0, ligado = false, trava = null;
const deita = () => { try { screen.orientation?.lock?.('landscape')?.catch?.(() => { }); } catch (e) { } };
export function pede() {
  if (cheia()) { deita(); return; } if (falhou > 2 || performance.now() - ult < 700) return; const e = D.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (!f || !(D.fullscreenEnabled || D.webkitFullscreenEnabled)) { deita(); return; }
  ult = performance.now(); try { const r = f.call(e, { navigationUI: 'hide' }); r?.then ? r.then(() => { falhou = 0; deita(); }, () => { falhou++; deita(); }) : deita(); } catch (x) { falhou++; }
}
async function acorda() { if (!ligado || D.hidden || trava && !trava.released) return; try { trava = await navigator.wakeLock?.request('screen'); } catch (e) { } }
export function liga() { ligado = true; acorda(); if (toque) pede(); }
if (toque) for (const n of ['touchend', 'click']) D.addEventListener(n, () => { if (ligado) { if (!cheia()) pede(); acorda(); } }, { capture: true, passive: true });
D.addEventListener('visibilitychange', acorda);
