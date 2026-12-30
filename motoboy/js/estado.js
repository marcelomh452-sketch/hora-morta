// Salvamento persistente: navegador (3 cópias) + conta do Claude quando disponível.
const K='motoboy_vida_v1';
export const novo=()=>({v:1,quando:0,saldo:60,rep:4.7,nAv:0,xp:0,hora:16.4,dia:1,on:true,pos:null,gsx1:true,moto:'gsx',motos:{gsx:{comb:11,pneu:.92,saude:.95,odo:18420,cor:'#b80c10',rug:.2},bike:{comb:6.5,pneu:.82,saude:.92,odo:18420,cor:'#0d0e11',rug:.17}},
 estilo:{cap:'#17181a',jaq:'#4a525b',cal:'#5b6f8f',bag:'#c8281e'},tem:{cap:['#17181a'],jaq:['#4a525b'],cal:['#5b6f8f'],bag:['#c8281e']},
 hist:[],aval:[],msgs:[{de:'Corre Entregas',t:'Bem-vindo! Fique online no app e aceite a primeira corrida. Boa sorte na rua.',h:'16:24',nova:true}],banco:[{t:'Saldo inicial',v:60,h:'Dia 1'}],stats:{ent:0,km:0,quedas:0,canc:0,ganho:0},
 ult:[],cfg:{q:null,cam:0,auto:true,vol:.8,sens:1,tremor:true,inv:false,mao:false,dist:1,desf:true,imersivo:false,fps:false,hud:{op:.8,esc:1,pos:{}}}});
export let S=novo();export function usar(s){S=Object.assign(novo(),s);const n=novo();for(const k of['estilo','tem','stats','cfg'])S[k]=Object.assign(n[k],s[k]||{});S.cfg.hud=Object.assign({op:.8,esc:1,pos:{}},S.cfg.hud||{});
 if(!s.gsx1){S.gsx1=true;if(!S.motos.gsx)S.motos.gsx=novo().motos.gsx;S.moto='gsx'}
 if(!s.v2){S.v2=true;const b=S.motos.bike;if(b&&b.cor==='#17181a'&&b.rug===.42){b.cor='#0d0e11';b.rug=.17}}return S}
let db=null,uid=null,timer=0;
export function lerLocal(){let best=null;for(let i=0;i<3;i++)try{const s=JSON.parse(localStorage.getItem(K+'_'+i));if(s&&s.v===1&&(!best||s.quando>best.quando))best=s}catch(e){}return best}
let n=0;export function salvar(){S.quando=Date.now();const t=JSON.stringify(S);let ok=false;try{localStorage.setItem(K+'_'+(n++%3),t);ok=true}catch(e){}if(db&&uid&&Date.now()-timer>12000){timer=Date.now();db.doc('data/users/'+uid).set({jogo:t,quando:S.quando}).catch(()=>{})}return ok||!!db}
export async function nuvem(){try{if(!window.claude||!window.claude.use)return null;const lim=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),ms))]);const[d,u]=await Promise.all([lim(window.claude.use('db'),9000),lim(window.claude.use('user'),9000)]);if(!d||!u)return null;uid=await lim(u.id(),6000);if(!uid)return null;const s=await lim(d.doc('data/users/'+uid).get(),9000);if(!s)return null;db=d;if(s.exists){const v=JSON.parse(s.data().jogo);if(v&&v.v===1)return v}return null}catch(e){return null}}
export const temNuvem=()=>!!db;
