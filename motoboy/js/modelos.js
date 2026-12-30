// Modelos: Meshy (moto, motoboy, carros, pedestres) + árvores.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {base,prog,matModelo,U} from './core.js';
import {PRED,matPred} from './predios.js';
import {carregaGsx} from './gsx.js';
export const M={pred:{},carro:[],moto:[],ped:[],clip:{}};
export const PC=['#d9dadb','#b9bcc0','#22252a','#7a0f14','#1d2f4a','#8f9499','#e6e4de','#3f4a3f','#5a1f1f','#c9a227'];
const L=new GLTFLoader;
// imagens decodificadas por <img>: funciona mesmo quando a página bloqueia fetch de blob:
L.register(p=>{p.textureLoader=new T.TextureLoader(p.options.manager);return{name:'img_simples'}});
async function glb(p){prog.t++;const r=await fetch(base+p);if(!r.ok)throw Error('Arquivo não carregou: '+p);const b=await r.arrayBuffer();const g=await L.parseAsync(b,base);prog.n++;prog.cb&&prog.cb(prog.n/prog.t);return g}
const geo=(g,n)=>{let r;g.scene.traverse(o=>{if(o.isMesh&&(o.userData.name===n||o.name===n))r=o});return r};
export const ANC={bike:{seat:[0,.853,-.26],grip:[.31,.905,.385],peg:[.2,.415,-.27],painel:[0,1.03,.505],tilt:-.95,farol:[0,.80,.80],lant:[0,.86,-.93],seta:[[.22,.70,.52],[.14,.80,-.90]],esp:[.378,1.082,.566],eixo:[[0,.304,.68],[0,.308,-.664]],dir:[0,.95,.36,.42],torso:.62,olho:[0,1.50,.10]},
 naked:{seat:[0,.82,-.28],grip:[.42,1.045,.245],peg:[.2,.37,-.06],painel:[0,1.115,.345],tilt:-.8,farol:[0,.86,.55],lant:[0,.60,-.98],seta:[[.2,.9,.42],[.2,.6,-.95]],esp:[.452,1.245,.200],eixo:[[0,.306,.738],[0,.308,-.736]],dir:[0,1.0,.30,.42],torso:.22,olho:[0,1.62,-.10]},
 trail:{seat:[0,.905,-.22],grip:[.44,1.14,.22],peg:[.2,.36,.0],painel:[0,1.215,.31],tilt:-.8,farol:[0,.98,.68],lant:[0,.93,-1.0],seta:[[.17,1.05,.5],[.16,.9,-.92]],esp:[.440,1.348,.176],eixo:[[0,.34,.72],[0,.33,-.728]],dir:[0,1.1,.28,.45],torso:.12,olho:[0,1.72,-.06]}};
export async function carregar(){
 const nomes=['hatch','sedan','pickup','bus','bike','naked','trail','pump','arvore1','arvore2','rider','rider_lod'];const g={};await Promise.all(nomes.map(async n=>g[n]=await glb(`m/${n}.glb`)));
 for(const n of['hatch','sedan','pickup','bus']){const c=g[n],o={nome:n};for(const k of['corpo','r_de','r_dd','r_te','r_td','lod1','lod2']){const m=geo(c,k);o[k]=m.geometry;if(k[0]==='r')o[k+'P']=m.position.clone()}const s=geo(c,'corpo').material;o.src=s;o.matI=matModelo(s,{pint:n!=='bus',rug:.17,verniz:!!M.verniz&&n!=='bus'});const b=new T.Box3().setFromBufferAttribute(o.corpo.attributes.position);o.L=b.max.z-b.min.z;o.W=n==='hatch'?1.65:n==='bus'?2.5:1.75;o.H=b.max.y;o.r=o.r_deP.y;o.eixoD=o.r_deP.z;o.eixoT=o.r_teP.z;M.carro.push(o)}
 for(const n of['bike','naked','trail']){const c=g[n],o={nome:n,anc:ANC[n]};for(const k of['corpo','direcao','roda_d','roda_t','lod1','lod2']){const m=geo(c,k);o[k]=m.geometry;if(k[0]==='r')o[k+'P']=m.position.clone()}o.src=geo(c,'corpo').material;o.matI=matModelo(o.src,{pint:true,rug:.4});M.moto.push(o)}
 {const m=geo(g.pump,'pump');M.pump={geo:m.geometry,mat:matModelo(m.material)}}
 prog.t++;await carregaGsx(!!M.verniz);prog.n++;
 await Promise.all(Object.keys(PRED).map(async k=>{const c=await glb(`m/pred${k}.glb`);M.pred[k]={l0:geo(c,'lod0').geometry,l1:geo(c,'lod1').geometry,l2:geo(c,'lod2').geometry,mat:matPred(geo(c,'lod0').material,M.tex||1024,PRED[k].y0)}}));
 M.arvore1=g.arvore1.scene;M.arvore2=g.arvore2.scene;M.rider=g.rider;M.riderLod=g.rider_lod;
 await Promise.all(['idle','walk','run','chat','pick','give','phone'].map(async n=>{const a=await glb(`a/${n}.glb`);M.clip[n]={clip:a.animations[0],raiz:a.scene}}));
 return M}
export async function carregarPeds(n=10){await Promise.all([...Array(n).keys()].map(async i=>{M.ped[i]=await glb(`m/ped${i}.glb`)}))}
