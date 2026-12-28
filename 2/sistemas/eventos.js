// EVENTOS: barramento simples. Os acontecimentos das próximas fases se penduram aqui, sem mexer na igreja.
//   ouvir('porta', e => ...)   emitir('porta', { id, aberta })
// Já emitidos: pronto, entrar, sala, porta, luz, vela, sino, passo, interagir, momento
const L = {};
export const ouvir = (n, f) => { (L[n] ||= new Set()).add(f); return () => L[n].delete(f); };
export const emitir = (n, d = {}) => { for (const f of L[n] || []) try { f(d); } catch (e) { console.error('evento', n, e); } };
