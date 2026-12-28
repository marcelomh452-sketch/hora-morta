// INTERFACE: dica, papel, nome do lugar
import * as A from './som.js'; import { P } from './controle.js';
const $ = s => document.querySelector(s); let td, tl;
// botão que responde mesmo com outro dedo no controle (o 'click' do celular não dispara nesse caso)
export const toca = (e, f) => { let b = 0; e.addEventListener('pointerdown', () => { b = 1; }); e.addEventListener('pointerleave', () => { b = 0; }); e.addEventListener('pointercancel', () => { b = 0; }); e.addEventListener('pointerup', q => { if (b && q.button === 0) { b = 0; f(q); } }); e.addEventListener('click', q => { if (q.detail === 0) f(q); }); };
export const dica = (t, s = 4) => { const e = $('#dica'); e.textContent = t; e.classList.add('on'); clearTimeout(td); td = setTimeout(() => e.classList.remove('on'), s * 1000); };
export const lugar = t => { const e = $('#lugar'); e.textContent = t; e.classList.add('on'); clearTimeout(tl); tl = setTimeout(() => e.classList.remove('on'), 2600); };
export const papel = (t, c) => { P.trava = true; document.exitPointerLock?.(); A.sfx('pagina', { vol: .6 }); $('#pt').textContent = t; $('#pc').textContent = c; $('#papel').classList.add('on'); $('#pf').focus(); };
toca($('#pf'), () => { $('#papel').classList.remove('on'); P.trava = false; });
