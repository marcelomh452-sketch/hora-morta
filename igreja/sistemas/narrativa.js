// NARRATIVA: o que o jogador decidiu fica gravado para sempre e serve às próximas partes.
// vinho: 'bebeu' | 'resistiu'   antonio.fica: true | false   caminho: 'sozinho' | 'com_antonio'
// contrato e companheiro ficam vazios: são os lugares das próximas etapas (Antônio só pode aconselhar no contrato se estiver presente).
import { emitir } from './eventos.js';
const K = 'horamorta2_narrativa', VAZIO = () => ({ versao: 1, vinho: null, antonio: { confianca: 0, explicou: null, pediu: null, fica: null }, caminho: null, janelaQuebrada: false, viuBode: false, clima: null, contrato: { antonioPresente: false, antonioAconselha: false, decisao: null }, companheiro: { possivel: false, ativo: false } });
export const N = (() => { try { const s = JSON.parse(localStorage.getItem(K)); return s ? { ...VAZIO(), ...s } : VAZIO(); } catch (e) { return VAZIO(); } })();
const grava = () => { try { localStorage.setItem(K, JSON.stringify(N)); } catch (e) { } };
export function registra(k, v) { if (typeof v === 'object' && v && N[k]) Object.assign(N[k], v); else N[k] = v; grava(); emitir('narrativa', { chave: k, valor: v }); }
export function decideAntonio(fica, confianca, explicou, pediu) { registra('antonio', { fica, confianca, explicou, pediu }); registra('caminho', fica ? 'com_antonio' : 'sozinho'); registra('contrato', { antonioPresente: fica, antonioAconselha: fica }); registra('companheiro', { possivel: fica }); }
export function zera() { const v = VAZIO(); for (const k in N) delete N[k]; Object.assign(N, v); grava(); }
