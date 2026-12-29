// TRAVA: a pessoa "falha". Fica parada tempo demais, anda aos trancos, repete um pedaço do gesto, a cabeça pula de lugar.
// p.tv.k: 0 = gente normal; 1 = completamente quebrada. p.tv.aoTrancar(forca) avisa quem quiser tocar o som.
const R = (a, b) => a + Math.random() * (b - a);
export function travavel(p) {
  if (p.tv) return p.tv; const T = p.tv = { k: 0, h: 0, ac: 0, til: 0, vira: 0, volta: 0, para: false, aoTrancar: null }, antes = p.atualiza.bind(p);
  p.atualiza = (dt, t) => {
    if (T.k <= .01 && !T.para) { T.ac = T.h = 0; antes(dt, t); return; }
    T.ac += dt; T.h -= dt; if (T.para) { if (T.h > 0 || Math.random() > dt * .5) return; T.h = R(.5, 2.4); T.ac = Math.min(T.ac, .05); T.til = R(-.42, .42); T.aoTrancar?.(.5); } else if (T.h > 0) return;
    const f = p.fala > 0, k = T.k * (f ? .55 : 1); if (!T.para) { T.h = Math.random() < .13 * k ? R(.25, .95) * k : R(.03, .05 + .10 * k); if (Math.random() < .30 * k) { T.til = R(-.55, .55) * k; T.vira = R(-.30, .30) * k; if (Math.abs(T.til) > .26 * k) T.aoTrancar?.(Math.abs(T.til)); } else { T.til *= .25; T.vira *= .25; } T.volta = Math.random() < .16 * k ? R(.15, .6) : 0; }
    const b = p.tomba, g = p.g.rotation.y; p.tomba = (b || 0) + T.til; p.g.rotation.y = g + T.vira * .5; antes(Math.min(.25, T.ac), t - T.volta); p.g.rotation.y = g; p.tomba = b; T.ac = 0;
  };
  return T;
}
