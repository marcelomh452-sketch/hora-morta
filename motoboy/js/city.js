// Cidade: plano determinístico (ruas, lotes, endereços) + construção de quadras sob demanda.
import * as T from 'three';
import {U,MAT,LAY,TILE,remendar} from './core.js';
import * as D from './detalhes.js';
import * as PR from './predios.js';

export const SX=[-250,-150,-50,50,150,250],SZ=[-225,-150,-75,0,75,150,225];
export const HX=[4.5,4.5,7.2,4.5,4.5,4.5],HZ=[4.5,4.5,4.5,9.4,4.5,4.5,4.5]; // meia-largura da pista
export const NX=['Rua do Rosário','Rua das Mangueiras','Av. Beira-Trilho','Rua Sete Capitães','Rua dos Oitis','Rua da Usina'];
export const NZ=['Rua do Alto','Rua da Ladeira','Rua São Benedito','Avenida Goitacá','Rua do Mercado','Rua Pedro Bravo','Rua da Estação'];
const CAL=3.2,ORLA=58;
export const LIM={x0:SX[0]-HX[0]-CAL-1,x1:SX[5]+HX[5]+CAL+1,z0:SZ[0]-HZ[0]-CAL-1,z1:SZ[6]+HZ[6]+CAL+1};
export function rng(a){a=(a*2654435761)>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// relevo: morro ao norte, onde fica a comunidade
export function H(x,z){if(z>-156)return 0;const v=ss(-30,95,x);return 13.5*ss(-158,-238,z)*v}
export const naPista=(x,z)=>{const dx=x>=SX[0]-HX[0]&&x<=SX[5]+HX[5],dz=z>=SZ[0]-HZ[0]&&z<=SZ[6]+HZ[6];if(!dx||!dz)return false;for(let i=0;i<6;i++)if(Math.abs(x-SX[i])<HX[i])return true;for(let j=0;j<7;j++)if(Math.abs(z-SZ[j])<HZ[j]){if(j===3&&Math.abs(z)<1.3&&!perto(x))return false;return true}return false};
const perto=x=>SX.some((s,i)=>Math.abs(x-s)<HX[i]+3.5);
// lombadas e buracos
export const LOMB=[],BUR=[];
{const r=rng(77);
 for(const j of[1,2,4,5,6])for(let i=0;i<5;i++)if(r()<.45)LOMB.push({x:(SX[i]+SX[i+1])/2+(r()-.5)*24,z:SZ[j],e:'x',w:HZ[j]});
 for(const i of[0,1,3,4,5])for(let j=0;j<6;j++)if(r()<.3)LOMB.push({z:(SZ[j]+SZ[j+1])/2+(r()-.5)*12,x:SX[i],e:'z',w:HX[i]});
 for(let k=0;k<74;k++){const h=r()<.55;if(h){const j=[0,1,2,4,5,6,3][r()*7|0];BUR.push({x:SX[0]+20+r()*460,z:SZ[j]+(r()-.5)*2*(HZ[j]-1.4)*(j===3?.9:1),r:.24+r()*.30,a:r()*6.28})}else{const i=r()*6|0;BUR.push({x:SX[i]+(r()-.5)*2*(HX[i]-1.3),z:SZ[0]+20+r()*410,r:.24+r()*.30,a:r()*6.28})}}
 for(let k=BUR.length-1;k>=0;k--)if(Math.abs(BUR[k].z)<2.6&&!perto(BUR[k].x))BUR.splice(k,1)}
const G=new Map;const gk=(x,z)=>(Math.floor(x/20)+500)*2000+Math.floor(z/20)+500;
for(const l of LOMB)for(let a=-12;a<=12;a+=6)for(let b=-12;b<=12;b+=6){const k=gk(l.x+a,l.z+b);(G.get(k)||G.set(k,new Set).get(k)).add(l)}
for(const l of BUR)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const k=gk(l.x+a,l.z+b);(G.get(k)||G.set(k,new Set).get(k)).add(l)}
export function piso(x,z){let y=H(x,z);if(!naPista(x,z))return y+.15;const s=G.get(gk(x,z));if(s)for(const l of s){if(l.e){const d=l.e==='x'?Math.abs(x-l.x):Math.abs(z-l.z),o=l.e==='x'?Math.abs(z-l.z):Math.abs(x-l.x);if(d<1.6&&o<l.w)y+=.105*Math.cos(d/1.6*Math.PI/2)}else{const d=Math.hypot(x-l.x,z-l.z);if(d<l.r)y-=.075*(1-(d/l.r)**2)}}return y}

// ---------- plano dos lotes ----------
export const LOJAS=[
 ['Lanchonete Dois Irmãos','rest','#c22a1f','#fff3d6',['X-Tudo','Batata frita','Guaraná 2L']],['Pastelaria Sabor da Feira','rest','#e8a713','#5a1206',['Pastel de carne','Pastel de queijo','Caldo de cana']],
 ['Açaí do Porto','rest','#4b1a63','#f4e6ff',['Açaí 500 ml','Açaí 700 ml','Tapioca']],['Pizzaria Forno de Barro','rest','#17512f','#ffeecb',['Pizza calabresa','Pizza portuguesa','Refrigerante']],
 ['Churrasquinho do Neném','rest','#8a1a12','#ffd98a',['Espeto misto','Jantinha completa','Farofa']],['Restaurante Tempero da Vó','rest','#f0ead8','#7a2c12',['Marmita grande','Feijoada','Suco de caju']],
 ['Sushi da Praça','rest','#141414','#f3f0e8',['Combinado 20 peças','Temaki','Yakisoba']],['Padaria Pão Nosso','rest','#d98a1c','#40200a',['Pão francês','Bolo de fubá','Café']],
 ['Hamburgueria Chapa Quente','rest','#1b1b1b','#ffb319',['Smash duplo','Onion rings','Milk-shake']],['Esfiharia Beirute','rest','#0f6b52','#fff',['Esfiha de carne','Esfiha de queijo','Kibe']],
 ['Farmácia Boa Hora','loja','#d8232a','#fff',['Dipirona','Protetor solar','Fraldas']],['Mercadinho São Jorge','loja','#1f5fae','#fff',['Compras da semana','Leite e pão','Fardo de água']],['Salão Beleza Pura','loja','#c9447d','#fff'],['Papelaria Escolar','loja','#2f7fc1','#fff36b',['Cadernos','Impressões','Kit escolar']],
 ['Material de Construção Tijolão','loja','#d9651a','#fff'],['Ótica Bela Vista','loja','#0c4a6e','#fff'],['Pet Shop Caramelo','loja','#c98a3a','#2b1605',['Ração 3 kg','Areia para gato','Petisco']],['Casa Lotérica Sorte','loja','#1a63a8','#ffd21f'],
 ['Bar do Zeca','bar','#e9c21a','#9e1310',['Porção de aipim','Torresmo','Cerveja sem álcool']],['Bazar Tem de Tudo','loja','#8c2f8a','#fff'],['Celular & Cia Assistência','loja','#111d3a','#59d0ff',['Celular consertado','Capinha','Carregador']],['Açougue Boi Forte','loja','#a3131a','#fff',['Kit churrasco','Carne moída','Linguiça']],
 ['Oficina Moto Raça','oficina','#1c1c1c','#ff7a1a'],['Moto Centro Goitacá','motos','#101418','#fff'],['Peças & Capacetes Duas Rodas','pecas','#b01c1c','#fff'],
 ['Supermercado Bom Preço','mercado','#12803c','#ffe14a'],['Posto Goitacá','posto','#0f7a43','#fff'],['Igreja Comunidade da Paz','loja','#f2efe6','#23406b'],['Residencial Jardim Goitacá','cond','#2e3a34','#e9e2cc'],['Lava-Rápido Brilho','loja','#1d86c8','#fff'],['Banca do Seu Tião','loja','#2b7a4b','#fff'],['Hortifruti da Roça','loja','#3f8f2e','#fff',['Cesta de frutas','Verduras','Ovos caipira']],
 ['Birosca do Nelsinho','bar','#b3161b','#fff',['Bolinho de bacalhau','Caldo verde','Frango a passarinho']],['Boteco da Esquina','bar','#0f5a34','#ffe9b0',['Moela','Pastel de camarão','Refrigerante']],
 ['Bar e Mercearia Campista','bar','#1a3f86','#fff',['Sanduíche de pernil','Queijo coalho','Suco']],['Pizzaria Dona Nair','rest','#7c1410','#ffe2a8',['Pizza de frango','Pizza de queijo','Guaraná']],
 ['Marmitaria da Tia Rê','rest','#e4611b','#fff',['Marmita executiva','Bife acebolado','Salada']],['Galeto do Pelinca','rest','#d9a215','#4a1206',['Galeto inteiro','Batata portuguesa','Farofa']],
 ['Tapiocaria Raízes','rest','#6a4a1c','#fff2cf',['Tapioca de carne seca','Tapioca doce','Café']],['Doceria Chuvisco','rest','#e88aa8','#5a1230',['Chuvisco','Bolo de pote','Torta de limão']],
 ['Sorveteria Goitacá','rest','#1e93b8','#fff',['Pote 1 L','Milk-shake','Picolés']],['Hot Dog do Tonhão','rest','#f0c419','#b3121a',['Dogão completo','Batata','Refri 2L']],
 ['Peixaria Lagoa de Cima','rest','#134f7a','#fff',['Moqueca','Peixe frito','Pirão']],['Cafeteria do Centro','rest','#3b2417','#f0dcb8',['Cappuccino','Pão de queijo','Torta']],
 ['China Express Campos','rest','#a8101a','#ffd34d',['Yakisoba','Rolinho primavera','Frango xadrez']],['Crepe & Cia','rest','#2d6b57','#ffeec9',['Crepe de queijo','Crepe de Nutella','Suco']],
 ['Lanches Beira-Trilho','rest','#22262c','#f4a31b',['X-Bacon','X-Egg','Refrigerante']],['Padaria Pelinca','rest','#8a5a22','#fff4dc',['Pão na chapa','Sonho','Salgados']],
 ['Farmácia Vida Nova','loja','#0f7fb5','#fff',['Vitamina C','Termômetro','Remédio com receita']],['Floricultura Ipê','loja','#4a7f3a','#fff',['Buquê de rosas','Orquídea','Cesta']],
 ['Distribuidora Gelada','loja','#123c8c','#fff',['Fardo de refrigerante','Gelo','Carvão']],['Gráfica Rápida Planície','loja','#e2e2dc','#c21f5a',['Banner','Cartões','Impressões']]];
export const LOTES=[],REST=[],CASAS=[];export const ESP={};
const PLANO=[];// por quadra
function nome(t,r){const o=LOJAS.map((l,i)=>[l,i]).filter(([l,i])=>l[1]===t&&!usados.has(i));if(!o.length)return null;const e=o[r()*o.length|0];usados.add(e[1]);return e[1]}
const usados=new Set;
export function limites(i,j){const x0=i?SX[i-1]+HX[i-1]:SX[0]-HX[0]-ORLA,x1=i<6?SX[i]-HX[i]:SX[5]+HX[5]+ORLA,z0=j?SZ[j-1]+HZ[j-1]:SZ[0]-HZ[0]-ORLA,z1=j<7?SZ[j]-HZ[j]:SZ[6]+HZ[6]+ORLA;return{x0,x1,z0,z1}}
// dir: 0 frente sul(+z) 1 leste(+x) 2 norte(-z) 3 oeste(-x)
const DN=[[0,1],[1,0],[0,-1],[-1,0]];
(function plano(){
 const esp={'2,4':'posto','3,3':'mercado','4,4':'praca','1,3':'cond','5,5':'cond'};
 const forca={'3,4':['motos','pecas','bar','oficina','rest','rest'],'2,3':['rest','bar','rest','rest'],'4,3':['rest','bar','rest'],'3,5':['rest','bar'],'4,2':['rest','rest'],'5,3':['rest','rest'],'1,2':['rest'],'1,4':['rest','rest'],'5,4':['rest','rest'],'2,5':['rest'],'4,6':['rest'],'2,6':['rest'],'5,2':['rest']};
 for(let j=0;j<8;j++)for(let i=0;i<7;i++){
  const L=limites(i,j),r=rng(1000+i*31+j*577),q={i,j,L,tipo:esp[i+','+j]||'comum',lotes:[]};PLANO.push(q);
  const x0=L.x0+CAL,x1=L.x1-CAL,z0=L.z0+CAL,z1=L.z1-CAL,morro=j<=1&&i>=4;
  const fila=(forca[i+','+j]||[]).slice();
  const lado=(dir,a0,a1,fixo,prof,rua,num0,fora=false)=>{ // a: coordenada ao longo da fachada
    let a=a0;const av=(dir===2&&j===4)||(dir===0&&j===3),av2=(dir===1&&i===2)||(dir===3&&i===3);let k=0;
    while(a<a1-4){let w=morro?6+r()*3.5:av?8.5+r()*6:8+r()*5;if(a1-a-w<6)w=a1-a;w=Math.min(w,a1-a);
      const com=!fora&&(av||av2?r()<.90:r()<.30);let tipo,n=null;
      if(!fora&&fila.length&&(av||av2||!forca[i+','+j]||j===5||j===2)&&k%2===(av?0:1)%2&&w>7){const t=fila.shift();n=nome(t,r);tipo=n!=null?'loja':'casa'}
      else if(morro)tipo='barraco';
      else if(com){n=r()<.5?nome('loja',r):null;tipo=av&&r()<.42?'predio':'loja'}
      else tipo=r()<.13&&!morro&&w>10?'predio':r()<.10?'muro':'casa';
      const c=a+w/2,[nx,nz]=DN[dir];const X=[nz,-nx];let ox,oz;// canto local x=0
      const s=X[0]+X[1];const a_=s>0?a:a+w;ox=X[0]?a_:fixo;oz=X[0]?fixo:a_;
      const num=num0+Math.round((a-a0)/1.2)*2+(dir===0||dir===1?1:0);
      const l={id:LOTES.length,q,ox,oz,dir,w,d:prof,tipo,loja:n,num,rua,fora,seed:r()*1e9|0,cx:X[0]?c:fixo,cz:X[0]?fixo:c,nx,nz};
      l.h0=H(l.cx,l.cz);l.px=l.cx+nx*1.3;l.pz=l.cz+nz*1.3;if(dir===0||dir===2){const p0=a<=a0+.01,p1=a+w>=a1-4;l.esq=p0?(s>0?-1:1):p1?(s>0?1:-1):0}LOTES.push(l);q.lotes.push(l);
      if(n!=null){l.nome=LOJAS[n][0];if(LOJAS[n][4])REST.push(l);if(['oficina','motos','pecas'].includes(LOJAS[n][1]))ESP[LOJAS[n][1]]=l}
      a+=w;k++}
  };
  const temN=j>0,temS=j<7,temO=i>0,temL=i<6,rN=j?NZ[j-1]:'',rS=j<7?NZ[j]:'',rO=i?NX[i-1]:'',rE=i<6?NX[i]:'';
  if(q.tipo==='comum'){
    const P=morro?15:20,zm0=z0+(temN?P:0),zm1=z1-(temS?P:0);
    const bx=i===0||i===6,bz=j===0||j===7;if(temN)lado(2,x0,x1,z0,P,rN,100+i*100,bx);if(temS)lado(0,x0,x1,z1,P,rS,100+i*100,bx);
    if(temO&&zm1-zm0>7)lado(3,zm0,zm1,x0,Math.min(18,(x1-x0)/2-1),rO,100+j*80,bz);if(temL&&zm1-zm0>7)lado(1,zm0,zm1,x1,Math.min(18,(x1-x0)/2-1),rE,100+j*80,bz);
    // fim de rua: fecha o vão com casas de frente para o bairro
    if(bz&&i>0)lado(j?2:0,SX[i-1]-HX[i-1],SX[i-1]+HX[i-1],j?z0:z1,16,'',0,true);if(bx&&j>0)lado(i?3:1,SZ[j-1]-HZ[j-1],SZ[j-1]+HZ[j-1],i?x0:x1,16,'',0,true);
  }else ESP[q.tipo]=q;
 }
 // garante restaurantes
 const cand=LOTES.filter(l=>!l.fora&&l.tipo==='loja'&&l.loja==null&&l.w>7);let r=rng(5);while(REST.length<36&&cand.length){const l=cand.splice(r()*cand.length|0,1)[0];const n=nome('rest',r)??nome('bar',r)??nome('loja',r);if(n==null)break;l.loja=n;l.nome=LOJAS[n][0];if(LOJAS[n][4])REST.push(l)}
 for(const t of['oficina','motos','pecas','bar'])if(!ESP[t]){const n=nome(t,r);if(n!=null){const l=cand.shift();if(l){l.loja=n;l.nome=LOJAS[n][0];ESP[t]=l}}}
 for(const l of LOTES)if(!l.fora&&(l.tipo==='casa'||l.tipo==='barraco'||l.tipo==='predio'||l.loja!=null&&LOJAS[l.loja][1]==='loja'))CASAS.push(l);
 const po=ESP.posto.L;ESP.postoP={x:po.x1-22,z:po.z0+13};ESP.condP=PLANO.filter(q=>q.tipo==='cond').map(q=>({x:(q.L.x0+q.L.x1)/2,z:q.j===3?q.L.z1-1.5:q.L.z0+1.5,q}));
 for(const c of ESP.condP)CASAS.push({tipo:'cond',nome:'Residencial',px:c.x-6,pz:c.z,nx:0,nz:c.q.j===3?1:-1,cx:c.x-6,cz:c.z,rua:c.q.j===3?NZ[3]:NZ[4],num:900+c.q.i*10,h0:0,q:c.q,id:-1});
 for(const c of ESP.condP)CASAS.push({tipo:'cond',nome:'Residencial',px:c.x+7.5,pz:c.z,nx:0,nz:c.q.j===3?1:-1,cx:c.x+7.5,cz:c.z,rua:c.q.j===3?NZ[3]:NZ[4],num:904+c.q.i*10,h0:0,q:c.q,id:-1});
 {const L=ESP.praca.L,cx=(L.x0+L.x1)/2;for(const[x,z,nz,j]of[[cx-18,L.z0+1.6,-1,3],[cx+20,L.z0+1.6,-1,3],[cx-14,L.z1-1.6,1,4],[cx+16,L.z1-1.6,1,4]])CASAS.push({tipo:'praca',nome:'Praça',px:x,pz:z,nx:0,nz,cx:x,cz:z,rua:NZ[j]+' (praça)',num:'s/n',h0:0,q:ESP.praca,id:-1})}
 {const m=ESP.mercado.L;CASAS.push({tipo:'comercio',nome:'Supermercado',px:(m.x0+m.x1)/2,pz:m.z1-1.6,nx:0,nz:1,cx:(m.x0+m.x1)/2,cz:m.z1-1.6,rua:NZ[3],num:700,h0:0,q:ESP.mercado,id:-1});CASAS.push({tipo:'comercio',nome:'Posto',px:ESP.postoP.x+13,pz:ESP.posto.L.z0+1.6,nx:0,nz:-1,cx:ESP.postoP.x+13,cz:ESP.posto.L.z0+1.6,rua:NZ[3],num:650,h0:0,q:ESP.posto,id:-1})}
})();
export const quadra=(i,j)=>PLANO[j*7+i];

// ---------- construtor de malha ----------
const C=new T.Color;const cache={};export const cor=h=>cache[h]||(C.set(h),cache[h]=[C.r,C.g,C.b]);
const BR=[1,1,1];
const b_=x=>x;
class Grp{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[]}
 geo(){if(!this.i.length)return null;const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));const n=new Int8Array(this.n.length);for(let i=0;i<n.length;i++)n[i]=Math.round(this.n[i]*127);g.setAttribute('normal',new T.BufferAttribute(n,3,true));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));const c=new Uint16Array(this.c.length);for(let i=0;i<c.length;i++)c[i]=Math.min(1,Math.max(0,this.c[i]))*65535;g.setAttribute('color',new T.BufferAttribute(c,3,true));if(this.l.length)g.setAttribute('layer',new T.Float32BufferAttribute(this.l,1));g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();return g}}
export class B{
 constructor(){this.g={predio:new Grp,fino:new Grp,chao:new Grp,vidro:new Grp,placa:new Grp,tinta:new Grp,decal:new Grp,luz:new Grp,mato:new Grp};this.ram=[];this.pred=[];this.ultP=null;this.fio=[];this.col=[];this.lamp=[];this.lojasLuz=[];this.arv=[];this.carros=[];this.motos=[];this.bombas=[];this.frame(0,0,0,0)}
 frame(ox,oy,oz,dir,du=0){const[nx,nz]=DN[dir];this.o=[ox,oy,oz];this.X=[nz,-nx];this.Z=[nx,nz];this.du=du;return this}
 w(x,y,z){return[this.o[0]+this.X[0]*x+this.Z[0]*z,this.o[1]+y,this.o[2]+this.X[1]*x+this.Z[1]*z]}
 wn(x,y,z){return[this.X[0]*x+this.Z[0]*z,y,this.X[1]*x+this.Z[1]*z]}
 // quad a,b,c,d anti-horário visto de fora
 q(gn,a,b,c,d,lay,col=BR,uv=null,cols=null){const g=this.g[gn],k=g.p.length/3;const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const m=Math.hypot(...n)||1;n=[n[0]/m,n[1]/m,n[2]/m];const N=this.wn(...n);const t=TILE[lay]||1;
  const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);const pts=[a,b,c,d];for(let i=0;i<4;i++){const v=pts[i];const w=this.w(...v);g.p.push(w[0],w[1],w[2]);g.n.push(N[0],N[1],N[2]);
   if(uv)g.u.push(uv[i][0],uv[i][1]);else{let u_,v_;if(ay>.75){u_=v[0];v_=v[2]}else if(az>=ax){u_=v[0];v_=v[1]/Math.max(.5,Math.hypot(n[2],n[0]))}else{u_=v[2];v_=v[1]/Math.max(.5,Math.hypot(n[2],n[0]))}g.u.push(u_/t+this.du,v_/t)}
   const ck=cols?cols[i]:col;g.c.push(ck[0],ck[1],ck[2]);if(gn==='predio'||gn==='fino'||gn==='chao')g.l.push(lay)}
  g.i.push(k,k+1,k+2,k,k+2,k+3)}
 box(gn,x0,y0,z0,x1,y1,z1,lay,col=BR,f='fblrt'){
  if(f.includes('f'))this.q(gn,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],lay,col);if(f.includes('b'))this.q(gn,[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],lay,col);
  if(f.includes('l'))this.q(gn,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],lay,col);if(f.includes('r'))this.q(gn,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],lay,col);
  if(f.includes('t'))this.q(gn,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],lay,col);if(f.includes('u'))this.q(gn,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],lay,col)}
 cil(gn,x,z,y0,y1,r0,r1,n,lay,col=BR,tampa=true){const P=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;P.push([Math.sin(a),Math.cos(a)])}const g=this.g[gn],t=TILE[lay];
  const k=g.p.length/3;for(let i=0;i<=n;i++)for(const[y,r]of[[y0,r0],[y1,r1]]){const w=this.w(x+P[i][0]*r,y,z+P[i][1]*r),N=this.wn(P[i][0],0,P[i][1]);g.p.push(...w);g.n.push(...N);g.u.push(i/n*Math.max(1,Math.round(6.28*r0/t)),y/t);g.c.push(...col);g.l.push(lay)}
  for(let i=0;i<n;i++){const a=k+i*2;g.i.push(a,a+2,a+3,a,a+3,a+1)}
  if(tampa&&r1>.01){const c=g.p.length/3;g.p.push(...this.w(x,y1,z));g.n.push(0,1,0);g.u.push(0,0);g.c.push(...col);g.l.push(lay);for(let i=0;i<=n;i++){g.p.push(...this.w(x+P[i][0]*r1,y1,z+P[i][1]*r1));g.n.push(0,1,0);g.u.push(P[i][0]*r1/t,P[i][1]*r1/t);g.c.push(...col);g.l.push(lay)}for(let i=0;i<n;i++)g.i.push(c,c+1+i,c+2+i)}}
 // barra inclinada entre dois pontos (quadrada)
 barra(gn,a,b,r,lay,col=BR){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],m=Math.hypot(...d);const up=Math.abs(d[1])/m>.9?[1,0,0]:[0,1,0];const cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let s=cr(d,up);let k=Math.hypot(...s);s=s.map(v=>v/k*r);let t=cr(s,d);k=Math.hypot(...t);t=t.map(v=>v/k*r);
  const P=(e,i,j)=>[e[0]+s[0]*i+t[0]*j,e[1]+s[1]*i+t[1]*j,e[2]+s[2]*i+t[2]*j];const c=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const u=c[i],v=c[(i+1)%4];this.q(gn,P(a,...u),P(b,...u),P(b,...v),P(a,...v),lay,col)}}
 // parede com vãos: holes=[x0,y0,x1,y1]
 parede(x0,x1,y0,y1,z,furos,lay,col=BR,gn='predio'){const xs=new Set([x0,x1]),ys=new Set([y0,y1]);for(const f of furos){xs.add(f[0]);xs.add(f[2]);ys.add(f[1]);ys.add(f[3])}const X=[...xs].filter(v=>v>=x0-1e-6&&v<=x1+1e-6).sort((a,b)=>a-b),Y=[...ys].filter(v=>v>=y0-1e-6&&v<=y1+1e-6).sort((a,b)=>a-b);
  for(let j=0;j<Y.length-1;j++){let ini=null;for(let i=0;i<X.length;i++){let livre=false;if(i<X.length-1){const cx=(X[i]+X[i+1])/2,cy=(Y[j]+Y[j+1])/2;livre=!furos.some(f=>cx>f[0]&&cx<f[2]&&cy>f[1]&&cy<f[3])}if(livre&&ini==null)ini=X[i];if(!livre&&ini!=null){this.q(gn,[ini,Y[j],z],[X[i],Y[j],z],[X[i],Y[j+1],z],[ini,Y[j+1],z],lay,col);ini=null}}}}
 janela(x,y,w,h,z,o={}){const p=o.p??.14,s=o.s??Math.random(),c=o.moldura||[.75,.75,.73],par=o.par||[.7,.7,.68];const x1=x+w,y1=y+h,zi=z-p;
  this.q('vidro',[x,y,zi],[x1,y,zi],[x1,y1,zi],[x,y1,zi],0,[s,o.tipo||0,o.brilho??.85],[[0,0],[w/1.4,0],[w/1.4,1],[0,1]]);
  const L=LAY.reboco;this.q('predio',[x,y,z],[x1,y,z],[x1,y,zi],[x,y,zi],L,par);this.q('predio',[x,y1,zi],[x1,y1,zi],[x1,y1,z],[x,y1,z],L,par);this.q('predio',[x,y,z],[x,y,zi],[x,y1,zi],[x,y1,z],L,par);this.q('predio',[x1,y,zi],[x1,y,z],[x1,y1,z],[x1,y1,zi],L,par);
  const t=.045,zf=zi+.03,S=LAY.liso;const fr=(a,b,d,e)=>this.box('fino',a,b,zi,d,e,zf,S,c,'fblrtu'.replace('b',''));fr(x,y,x1,y+t);fr(x,y1-t,x1,y1);fr(x,y+t,x+t,y1-t);fr(x1-t,y+t,x1,y1-t);const n=Math.max(1,Math.round(w/.75));for(let i=1;i<n;i++)fr(x+w*i/n-t/2,y+t,x+w*i/n+t/2,y1-t);
  if(o.peitoril!==0)this.box('fino',x-.07,y-.06,z-.02,x1+.07,y,z+.07,LAY.granito,[.8,.8,.8]);
  if(o.grade&&s*7%1<.45)D.gradeLosango(b_(this),x-.02,y,w+.04,h,z+.06,s*3%1<.5?[.80,.80,.78]:[.13,.13,.14]);else if(o.grade){const g=o.gc||(s*5%1<.4?[.78,.78,.76]:[.16,.16,.17]);const nb=Math.round(w/.13);for(let i=0;i<=nb;i++){const a=x+w*i/nb;this.box('fino',a-.009,y,z+.05,a+.009,y1,z+.068,S,g,'flr')}for(const yy of[y+.05,y+h*.5,y1-.05])this.box('fino',x-.03,yy-.012,z+.045,x1+.03,yy+.012,z+.073,S,g,'ftu')}
  if(o.ar)this.ar(x+w/2,y-.62,z)}
 ar(x,y,z){const c=[.78,.78,.75],S=LAY.liso;this.box('fino',x-.4,y,z+.05,x+.4,y+.55,z+.36,S,c,'flrtu');this.cil2(x+.1,y+.28,z+.365,.2,[.12,.12,.12]);this.box('fino',x-.32,y-.05,z,x-.28,y,z+.34,S,[.3,.3,.3]);this.box('fino',x+.28,y-.05,z,x+.32,y,z+.34,S,[.3,.3,.3])}
 cil2(x,y,z,r,col,gn='fino',lay=LAY.liso){const n=12;for(let i=0;i<n;i+=2){const a=i/n*6.283,b=(i+1)/n*6.283,c=(i+2)/n*6.283;this.q(gn,[x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],[x+Math.cos(c)*r,y+Math.sin(c)*r,z],lay,col)}}
 placa(x0,y0,x1,y1,z,cell,brilho=.5){const[u0,v0,u1,v1]=cell;this.q('placa',[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],0,[brilho,0,0],[[u0,v0],[u1,v0],[u1,v1],[u0,v1]])}
 telhado(x0,x1,z0,z1,y,h,tipo='2',col=[1,1,1]){const L=LAY.telha,b=.45;x0-=b;x1+=b;z0-=b;z1+=b;const zm=(z0+z1)/2,e=.09;
  const uv=(w,s)=>[[0,0],[w/2.6,0],[w/2.6,s/2.6],[0,s/2.6]];
  if(tipo==='2'){const s=Math.hypot(zm-z0,h);this.q('predio',[x0,y,z1],[x1,y,z1],[x1,y+h,zm],[x0,y+h,zm],L,col,uv(x1-x0,s));this.q('predio',[x1,y,z0],[x0,y,z0],[x0,y+h,zm],[x1,y+h,zm],L,col,uv(x1-x0,s));
   this.q('fino',[x0,y-e,z1],[x1,y-e,z1],[x1,y,z1],[x0,y,z1],LAY.liso,[.4,.25,.16]);for(const x of[x0,x1]){this.q('fino',[x,y-e,z1],[x,y-e,z0],[x,y,z0],[x,y,z1],LAY.liso,[.4,.25,.16])}
   for(let i=0;i<(x1-x0)/.42;i++)this.barra('fino',[x0+i*.42,y+h+.03,zm],[Math.min(x1,x0+i*.42+.44),y+h+.05,zm],.075,L,[.85,.7,.62]);
   for(const[x,s2]of[[x0+b,-1],[x1-b,1]])this.q('predio',s2>0?[x,y-.05,z1-b]:[x,y-.05,z0+b],s2>0?[x,y-.05,z0+b]:[x,y-.05,z1-b],[x,y+h-.12,zm],[x,y+h-.12,zm],this.par[0],this.par[1])}
  else{const s=Math.hypot(z1-z0,h);this.q('predio',[x0,y,z1],[x1,y,z1],[x1,y+h,z0],[x0,y+h,z0],tipo==='z'?LAY.zinco:L,col,uv(x1-x0,s));this.q('fino',[x0,y-e,z1],[x1,y-e,z1],[x1,y,z1],[x0,y,z1],LAY.liso,[.5,.5,.5])}}
 caixa(x,y,z,s=1){const a=[.035,.16,.42];const n=20,L=LAY.liso;this.cil('predio',x,z,y,y+.30*s,.60*s,.66*s,n,L,a,false);this.cil('predio',x,z,y+.30*s,y+.36*s,.69*s,.69*s,n,L,[.03,.13,.36]);this.cil('predio',x,z,y+.36*s,y+.74*s,.67*s,.74*s,n,L,a,false);this.cil('predio',x,z,y+.74*s,y+.80*s,.79*s,.79*s,n,L,[.03,.13,.36]);this.cil('predio',x,z,y+.80*s,y+1.0*s,.77*s,.22*s,n,L,[.05,.20,.50]);this.cil('fino',x+.72*s,z,y-.6,y+.5*s,.03,.03,6,L,[.62,.40,.24],false)}
 antena(x,y,z){this.box('fino',x-.02,y,z-.02,x+.02,y+1,z+.02,LAY.liso,[.4,.4,.4]);const r=.34;for(let i=0;i<10;i++){const a=i/10*6.283,b=(i+1)/10*6.283;const P=(t,q)=>[x+Math.cos(t)*q,y+1+Math.sin(t)*q*.85+q*.25,z+.06+(q*q)*.7];this.q('fino',P(a,.01),P(a,r),P(b,r),P(b,.01),LAY.liso,[.55,.56,.57])}}
 parabola(){}
}

// ---------- atlas de placas ----------
export function atlasPlacas(){
 const S=2048,SH=4096,cv=document.createElement('canvas');cv.width=S;cv.height=SH;const c=cv.getContext('2d');c.fillStyle='#777';c.fillRect(0,0,S,SH);const cel=[];
 LOJAS.forEach((l,i)=>{const x=(i%2)*1024,y=i<32?(i>>1)*88:2060+((i-32)>>1)*88,w=1024,h=88;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=l[2];c.fillRect(x,y,w,h);
  const r=rng(i+9);c.globalAlpha=.16;c.fillStyle=l[3];if(i%3===0){c.beginPath();c.moveTo(x+w*.72,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w*.62,y+h);c.fill()}else if(i%3===1)c.fillRect(x,y+h-14,w,8);else{c.beginPath();c.arc(x+70,y+h/2,110,0,7);c.fill()}c.globalAlpha=1;
  const f=['900 58px "Arial Black",Impact,sans-serif','italic 700 60px Georgia,serif','800 60px "Trebuchet MS",sans-serif','700 62px Impact,sans-serif'][i%4];c.font=f;c.fillStyle=l[3];c.textAlign='center';c.textBaseline='middle';let t=l[0];let m=c.measureText(t).width;const k=Math.min(1,(w-70)/m);c.translate(x+w/2,y+h/2+3);c.scale(k,1);c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.28)';c.strokeText(t,0,0);c.fillText(t,0,0);c.restore();
  c.globalAlpha=.10;for(let q=0;q<26;q++){c.fillStyle=r()<.5?'#000':'#3a2a18';c.fillRect(x+r()*w,y+r()*h,2+r()*3,10+r()*50)}c.globalAlpha=1;
  cel.push([x/S+.001,1-(y+h)/SH+.0004,(x+w)/S-.001,1-y/SH-.0004])});
 // linha 1408+: cardápios, anúncios, grafite
 const ex={};const Y0=1412;const box=(n,x,y,w,h,f)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);f(w,h);c.restore();ex[n]=[x/S,1-(y+h)/SH,(x+w)/S,1-y/SH]};
 const tx=(t,x,y,f,co,al='left')=>{c.font=f;c.fillStyle=co;c.textAlign=al;c.textBaseline='alphabetic';c.fillText(t,x,y)};
 for(let k=0;k<3;k++)box('card'+k,k*330,Y0,320,200,(w,h)=>{c.fillStyle=['#1a1210','#7a130d','#0f2b20'][k];c.fillRect(0,0,w,h);tx('CARDÁPIO',w/2,34,'900 28px Impact','#ffcf4a','center');const it=[['X-Salada','18,00'],['X-Tudo','26,00'],['Batata','15,00'],['Refri lata','6,50'],['Suco','9,00']];it.forEach((e,q)=>{tx(e[0],16,66+q*27,'600 20px Arial','#fff');tx('R$ '+e[1],w-14,66+q*27,'700 20px Arial','#ffe08a','right')})});
 const anu=[['ALUGA-SE','(22) 99900-0000','#fff','#b3121a'],['VENDE-SE','Tratar aqui','#ffe21c','#111'],['ENTREGAMOS','em todo o bairro','#0c7a3e','#fff'],['ACEITAMOS PIX','e cartão','#0b2b4a','#58e0d0']];anu.forEach((a,k)=>box('anu'+k,1000+(k%2)*260,Y0+(k>>1)*102,250,98,(w,h)=>{c.fillStyle=a[2];c.fillRect(0,0,w,h);tx(a[0],w/2,46,'900 32px Impact',a[3],'center');tx(a[1],w/2,78,'700 20px Arial',a[3],'center')}));
 for(let k=0;k<2;k++)box('graf'+k,k*512,1624,508,200,(w,h)=>{const r=rng(50+k);c.fillStyle='#8f8a80';c.fillRect(0,0,w,h);for(let q=0;q<9;q++){c.strokeStyle=['#d93a2b','#1f7ae0','#f0b81c','#1b9e5a','#7a2fb0','#111'][r()*6|0];c.lineWidth=10+r()*22;c.lineCap='round';c.beginPath();c.moveTo(r()*w,r()*h);c.bezierCurveTo(r()*w,r()*h,r()*w,r()*h,r()*w,r()*h);c.stroke()}tx(['NOSSO MORRO','CORRE CERTO'][k],w/2,h*.62,'900 74px Impact',['#fff','#ffe21c'][k],'center');c.lineWidth=4;c.strokeStyle='#111';c.strokeText(['NOSSO MORRO','CORRE CERTO'][k],w/2,h*.62)});
 [...NX,...NZ].forEach((n,k)=>box('rua'+k,1030+(k%3)*330,1624+(k/3|0)*66,322,62,(w,h)=>{c.fillStyle='#0d3f8c';c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(5,5,w-10,h-10);c.font='700 30px Arial';const m=c.measureText(n).width,s=Math.min(1,(w-30)/m);c.translate(w/2,h/2+11);c.scale(s,1);tx(n,0,0,'700 30px Arial','#fff','center')}));
 box('pare',1530,Y0,120,120,(w,h)=>{c.fillStyle='#b3121a';c.beginPath();for(let i=0;i<8;i++){const a=(i+.5)/8*6.283;c.lineTo(60+Math.cos(a)*62,60+Math.sin(a)*62)}c.fill();tx('PARE',60,73,'900 38px Arial','#fff','center')});
 box('prod',1660,Y0,380,200,(w,h)=>{const r=rng(4);c.fillStyle='#3a332b';c.fillRect(0,0,w,h);for(let y=0;y<4;y++){for(let x=4;x<w-14;){const q=6+r()*9,hh=22+r()*18;c.fillStyle=`hsl(${[8,22,38,45,95,140,205,350][r()*8|0]+r()*12},${14+r()*34}%,${26+r()*38}%)`;c.fillRect(x,y*50+46-hh,q,hh);c.fillStyle='rgba(240,232,214,.55)';c.fillRect(x+1,y*50+46-hh*.55,q-2,6);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x+q-1,y*50+46-hh,2,hh);x+=q+1.5}c.fillStyle='#9a9084';c.fillRect(0,y*50+46,w,4)}});
 box('grafpix',0,1840,1000,190,(w,h)=>{const r=rng(8);c.fillStyle='#a09a8c';c.fillRect(0,0,w,h);c.strokeStyle='#111';c.lineWidth=5;for(let q=0;q<26;q++){let x=20+q*37,y=60+r()*70;c.beginPath();c.moveTo(x,y);for(let e=0;e<4;e++)c.lineTo(x+(r()-.3)*34,y+(r()-.5)*90);c.stroke()}});
 // propagandas pintadas em empena, cartazes e quadros de bar
 const mural=[['CIMENTO PLANÍCIE','O forte da sua obra','#d9b21a','#1c2a6b'],['ÓTICA BELA VISTA','Exame de vista na hora','#0d5c8c','#fff'],['CURSO VENCER','Matrículas abertas','#b3161b','#fff'],['MÓVEIS GOITACÁ','Tudo em 10 vezes','#e8e2d0','#a3131a'],['RÁDIO PLANÍCIE FM','A voz da cidade','#1d3a2a','#f3c12f'],['AÇÚCAR DA USINA','Desde 1952','#e9e6da','#1f4f9b']];
 mural.forEach((m,k)=>box('mural'+k,(k%2)*1024,2960+(k>>1)*370,1020,366,(w,h)=>{const r=rng(k+70);c.fillStyle=m[2];c.fillRect(0,0,w,h);c.strokeStyle=m[3];c.lineWidth=10;c.strokeRect(18,18,w-36,h-36);c.font='900 118px Impact,"Arial Narrow",sans-serif';const q=Math.min(1,(w-110)/c.measureText(m[0]).width);c.save();c.translate(w/2,190);c.scale(q,1);tx(m[0],0,0,'900 118px Impact,"Arial Narrow",sans-serif',m[3],'center');c.restore();tx(m[1],w/2,280,'italic 600 54px Georgia,serif',m[3],'center');
  for(let i=0;i<260;i++){c.globalAlpha=.05+r()*.12;c.fillStyle=r()<.55?'#8d8576':'#2b2620';const a=r()*w,b=r()*h;c.fillRect(a,b,3+r()*46,3+r()*22)}for(let i=0;i<46;i++){c.globalAlpha=.10+r()*.14;c.fillStyle='#3a3228';c.fillRect(r()*w,0,2+r()*7,40+r()*h)}c.globalAlpha=1}));
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return{t,cel,ex};
}
export let PL;export function setPL(p){PL=p}

// ---------- edificações ----------
const CORES=['#e0d8c5','#cbb698','#b9937b','#a1b2a6','#89a0ae','#cab568','#d3d0c9','#a36f5d','#91a583','#e3ded3','#c0a6a6','#778c9a','#c18e63','#bac4c5','#e2d8b2','#93584d'];
const PORT=['#3b2a1e','#4a4f55','#1f3a2c','#6b1f1a','#8a8f94','#22384f','#c9c9c4','#5b3a1f'];
function comodo(b,x0,x1,h,prof,l,r,rest){ // interior aberto da loja
 const zi=-prof,L=LAY;b.q('predio',[x0,.02,0],[x1,.02,0],[x1,.02,zi],[x0,.02,zi],L.piso,[.9,.88,.84]);b.q('predio',[x0,h,zi],[x1,h,zi],[x1,h,0],[x0,h,0],L.reboco,[.75,.75,.72]);
 const pc=rest?[.92,.92,.9]:[.8,.78,.72];const az=rest?L.azulejo:L.reboco;b.q('predio',[x0,0,zi],[x1,0,zi],[x1,h,zi],[x0,h,zi],az,pc);b.q('predio',[x0,0,0],[x0,0,zi],[x0,h,zi],[x0,h,0],az,pc);b.q('predio',[x1,0,zi],[x1,0,0],[x1,h,0],[x1,h,zi],az,pc);
 if(!rest){const n=Math.max(1,Math.round((x1-x0-.5)/2.1)),q=(x1-x0-.5)/n;for(let i=0;i<n;i++){const a=x0+.25+q*i;b.placa(a+.05,.35,a+q-.05,1.45,zi+.32,PL.ex.prod,.30);b.placa(a+q-.05,1.5,a+.05,2.55,zi+.319,PL.ex.prod,.30);b.q('placa',[a+.05,1.5,zi+.32],[a+q-.05,1.5,zi+.32],[a+q-.05,2.55,zi+.32],[a+.05,2.55,zi+.32],0,[.3,0,0],[[PL.ex.prod[2],PL.ex.prod[1]],[PL.ex.prod[0],PL.ex.prod[1]],[PL.ex.prod[0],PL.ex.prod[3]],[PL.ex.prod[2],PL.ex.prod[3]]]);b.box('fino',a,0,zi,a+.05,2.6,zi+.34,L.liso,[.72,.72,.70],'flr')}b.box('fino',x0+.2,2.58,zi,x1-.2,2.64,zi+.34,L.liso,[.72,.72,.70],'ftu')}
 else{const e=rng(l.seed+5);const sx0=x0+(x1-x0)*.52,sx1=x1-.35;for(const y of[1.35,1.75,2.15]){b.box('fino',sx0,y-.03,zi,sx1,y,zi+.24,L.liso,[.30,.17,.09],'flrtu');for(let x=sx0+.08;x<sx1-.06;x+=.105+e()*.05){const k=e(),c=k<.35?[.03,.12,.05]:k<.6?[.22,.10,.03]:k<.8?[.62,.60,.52]:[.45,.05,.04],a=.19+e()*.09;b.cil('fino',x,zi+.12,y,y+a,.030,.028,6,L.liso,c,false);b.cil('fino',x,zi+.12,y+a,y+a+.07,.026,.011,6,L.liso,c)}}
  for(let i=0;i<3;i++){const px=x0+.35+i*.78;if(px+.66>sx0-.1)break;const c=[[.05,.24,.12],[.55,.42,.05],[.45,.06,.05]][(i+l.seed)%3];b.box('fino',px-.03,1.42,zi+.005,px+.63,2.30,zi+.03,L.liso,[.12,.08,.05],'flrtu');b.placa(px,1.45,px+.60,2.27,zi+.034,PL.ex['anu'+((i+l.seed)%4)],.12)}
  // geladeira de bebidas
  b.box('fino',x1-1.05,0,zi+.02,x1-.38,1.28,zi+.55,L.liso,[.55,.06,.05],'flrt')}
 const cz=-prof*.52;b.box('predio',x0+.15,0,cz-.35,x1-(rest?1.3:.15),1.02,cz+.3,rest?L.azulejo:L.liso,rest?cor(LOJAS[l.loja??0][2]).map(v=>v*.8+.1):[.45,.32,.2],'flr');b.box('predio',x0+.08,1.02,cz-.42,x1-(rest?1.22:.1),1.08,cz+.38,L.granito,[.55,.55,.55]);
 if(rest){const k=PL.ex['card'+(l.seed%3)];b.placa(x0+.35,h-.98,x0+.35+1.7,h-.12,cz-.1,k,.95);b.placa(x0+2.3,h-.98,x0+4,h-.12,cz-.1,PL.ex['card'+((l.seed+1)%3)],.95);b.box('fino',x0+.5,1.08,cz-.2,x0+1.2,1.5,cz+.15,L.liso,[.75,.76,.78]);b.box('fino',x0+1.7,1.08,cz-.1,x0+2.05,1.36,cz+.1,L.liso,[.08,.08,.09]);
  for(let i=0;i<2;i++){const mx=x0+1+i*2.1,mz=1.35;if(mx<x1-1){}}}
 b.q('luz',[x0+.6,h-.03,cz-.6],[x1-.6,h-.03,cz-.6],[x1-.6,h-.03,cz-.35],[x0+.6,h-.03,cz-.35],0,[1,.93,.8]);b.q('luz',[x0+.6,h-.03,-1],[x1-.6,h-.03,-1],[x1-.6,h-.03,-.75],[x0+.6,h-.03,-.75],0,[1,.93,.8]);
 b.colL(x0,cz-.42,x1-(rest?1.22:.1),cz+.38);b.colL(x0,zi-.2,x1,zi+.3);b.lz(((x0+x1)/2),-1.2,5.5,[1,.85,.62],.95);b.lz(((x0+x1)/2),1.2,5,[1,.82,.58],.55)}
B.prototype.colL=function(x0,z0,x1,z1){const a=this.w(x0,0,z0),c=this.w(x1,0,z1);this.col.push([Math.min(a[0],c[0]),Math.min(a[2],c[2]),Math.max(a[0],c[0]),Math.max(a[2],c[2])])};
B.prototype.lz=function(x,z,r,c,k){const a=this.w(x,0,z);this.lojasLuz.push([a[0],a[2],r,c[0]*k,c[1]*k,c[2]*k])};
function porta(b,x0,x1,h,z,c,abre=0){const y=h*(1-abre*0)-0;if(abre<1){const y0=abre*h;b.q('predio',[x0,y0,z],[x1,y0,z],[x1,h,z],[x0,h,z],LAY.porta,c)}b.box('fino',x0-.06,0,z-.05,x0,h,z+.08,LAY.liso,[.35,.35,.36]);b.box('fino',x1,0,z-.05,x1+.06,h,z+.08,LAY.liso,[.35,.35,.36]);b.box('fino',x0-.06,h,z-.05,x1+.06,h+.28,z+.14,LAY.liso,c.map(v=>v*.8))}
function toldo(b,x0,x1,y,z,c,c2){const n=Math.max(4,Math.round((x1-x0)/.55));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,d=x0+(x1-x0)*(i+1)/n,k=i%2?c:c2;b.q('predio',[a,y-.5,z+1.35],[d,y-.5,z+1.35],[d,y,z],[a,y,z],LAY.liso,k);b.q('fino',[a,y-.72,z+1.35],[d,y-.72,z+1.35],[d,y-.5,z+1.35],[a,y-.5,z+1.35],LAY.liso,k)}b.q('predio',[x1,y-.505,z+1.34],[x0,y-.505,z+1.34],[x0,y-.01,z],[x1,y-.01,z],LAY.liso,c.map(v=>v*.6))}
function balaustre(b,x0,x1,y,z,c,tipo){if(tipo===0){for(let x=x0;x<=x1+.01;x+=.13)b.box('fino',x-.01,y,z-.01,x+.01,y+1,z+.01,LAY.liso,c,'flr');b.box('fino',x0,y+1,z-.03,x1,y+1.05,z+.03,LAY.liso,c)}else if(tipo===1)b.q('vidro',[x0,y,z],[x1,y,z],[x1,y+1.02,z],[x0,y+1.02,z],0,[.999,0,.0],[[.0,0],[.01,0],[.01,.01],[0,.01]]);else b.box('predio',x0,y,z-.07,x1,y+1,z+.07,b.par[0],b.par[1])}

export function lote(b,l){
 const r=rng(l.seed),L=LAY,w=l.w;b.frame(l.ox,l.h0+.15,l.oz,l.dir,r()*3);const nv=l.nome&&LOJAS[l.loja];
 const c=cor(CORES[r()*CORES.length|0]),cp=cor(PORT[r()*PORT.length|0]);const pl=r();
 b.par=[pl<.52?L.reboco:pl<.74?L.reboco2:pl<.88?L.descascado:L.reboco,c];
 b.rr=rng(l.seed+17);const base=-3.5-(l.h0>1?6:0);const incl=l.q.j<=1&&l.q.i>=3;
 // construção modelada, quando a largura do lote combina
 if(!nv&&!l.fora&&(l.tipo==='casa'||l.tipo==='barraco'||l.tipo==='predio')){const e=rng(l.seed+91);const cd=l.tipo==='barraco'?[7,8,8,1]:l.tipo==='predio'?[5,3,4]:[1,2,4,3,7];if(e()<.86){const k=PR.escolhe(l.esq?(l.tipo==='predio'?[5,3]:[3,2,7]):cd,w,e,l.esq?null:b.ultP);if(k){b.ultP=k;modelada(b,l,e,w,k,c,cp,L);return}}}
 if(l.tipo==='casa')casa(b,l,r,w,c,cp,L,incl);
 else if(l.tipo==='muro'){muroF(b,w,2.5,r()<.5?L.tijolo:L.concreto,r()<.5?BR:[.8,.8,.78],[]);b.colL(0,-l.d,w,.1);if(r()<.7)b.placa(w/2-1,.9,w/2+1,1.7,.02,PL.ex['anu'+(r()*2|0)],.0);b.q('predio',[0,.1,0],[w,.1,0],[w,.1,-l.d],[0,.1,-l.d],L.grama,[.8,.9,.7]);b.arv.push([...b.w(w*.5,-.1,-5),.75+r()*.3,r()*6.28,r()<.5?0:1])}
 else if(l.tipo==='barraco')barraco(b,l,r,w,L);
 else predio(b,l,r,w,c,cp,L,nv);
}
function muroF(b,w,h,lay,c,vaos){const f=vaos.map(v=>[v[0],0,v[1],h]);b.parede(0,w,-1.5,h,0,f.map(v=>[v[0],0,v[2],h]),lay,c);b.parede(0,w,0,h,-.16,[],lay,c);// face interna invertida simples
 for(const s of [0]){let xs=[0,...vaos.flat(),w];for(let i=0;i<xs.length;i+=2)if(xs[i+1]-xs[i]>.02){b.box('predio',xs[i],h,-.2,xs[i+1],h+.07,.05,LAY.concreto,[.75,.74,.7]);b.q('predio',[xs[i+1],0,-.16],[xs[i],0,-.16],[xs[i],h,-.16],[xs[i+1],h,-.16],lay,c);if(i)b.q('predio',[xs[i],0,-.16],[xs[i],0,0],[xs[i],h,0],[xs[i],h,-.16],lay,c);if(i+2<xs.length)b.q('predio',[xs[i+1],0,0],[xs[i+1],0,-.16],[xs[i+1],h,-.16],[xs[i+1],h,0],lay,c)}}}
function portao(b,x0,x1,h,c,tipo){const S=LAY.liso;if(tipo===0){b.box('fino',x0,0.05,-.11,x1,.14,-.05,S,c);b.box('fino',x0,h-.12,-.11,x1,h-.04,-.05,S,c);b.box('fino',x0,h*.5,-.11,x1,h*.5+.06,-.05,S,c);for(let x=x0+.05;x<x1;x+=.115)b.box('fino',x-.011,.05,-.09,x+.011,h+.06,-.068,S,c,'flrt')}
 else{b.q('predio',[x0,.05,-.08],[x1,.05,-.08],[x1,h-.03,-.08],[x0,h-.03,-.08],LAY.porta,c,[[0,0],[0,(x1-x0)/2.2],[h/2.2,(x1-x0)/2.2],[h/2.2,0]]);b.box('fino',(x0+x1)/2-.04,0,-.07,(x0+x1)/2+.04,h,-.03,S,c.map(v=>v*.7))}}
// casa ou prédio do conjunto modelado: lote, piso, muro lateral, medidor, mato e porta
function modelada(b,l,r,w,k,c,cp,L){const jard=k===2,rec=jard?2.6+r()*1.2:.12+r()*.25,d=l.d;
 b.box('predio',0,-5,-d,w,-.02,0,L.concreto,[.72,.71,.67],'flrt');
 let px=w*.5;if(jard){const g0=.5,gw=2.6,p0=g0+gw+.5,pw=.95,tem=p0+pw<w-.3,h=1.5+r()*.5;const v=[[g0,g0+gw]];if(tem)v.push([p0,p0+pw]);muroF(b,w,h,r()<.6?L.reboco:L.descascado,c.map(q=>q*.9),v);portao(b,g0,g0+gw,h,cp,0);if(tem)portao(b,p0,p0+pw,h,cp,0);px=tem?p0+pw/2:g0+gw/2;b.colL(0,-d,w,.12);b.q('predio',[0,.0,0],[w,.0,0],[w,.0,-rec],[0,.0,-rec],r()<.5?L.piso:L.grama,[.85,.85,.8])}else{b.colL(0,-d,w,-rec+.12);px=k===1?w*.42:k===8?w*.72:k===3?w*.36:w*.5}
 const m=PR.coloca(b,k,w,rec,r,1);if(k===3){const e=b.pred[b.pred.length-1],pr=PR.PRED[3],z0=-rec-pr.fach*e[6],t=cor(PR.TINTAS_C[e[8]]).map(v=>v*.92),F=[[-.425,-.155],[-.36,-.085],[-.168,.0],[-.158,.032],[.158,.032],[.168,.0],[.36,-.085],[.425,-.155]].map(p=>[w/2+p[0]*e[4],z0+p[1]*e[6]]),Y=v=>-.02+(v-pr.y0)*e[5],ya=Y(-.13),yb=Y(.262);for(let i=0;i<7;i++){const[p,q]=[F[i],F[i+1]];b.q('predio',[p[0],ya,p[1]],[q[0],ya,q[1]],[q[0],yb,q[1]],[p[0],yb,p[1]],L.reboco2,t)}b.q('predio',[F[1][0],yb,F[4][1]],[F[6][0],yb,F[4][1]],[F[7][0],yb,F[7][1]],[F[0][0],yb,F[0][1]],L.concreto,[.7,.69,.66])}const fim=-rec-m.prof;if(fim>-d+.5){b.q('predio',[0,0,fim],[w,0,fim],[w,0,-d],[0,0,-d],L.concreto,[.6,.6,.57]);for(const x of[0,w])b.q('predio',...(x?[[x,0,fim],[x,0,-d],[x,2.2,-d],[x,2.2,fim]]:[[x,0,-d],[x,0,fim],[x,2.2,fim],[x,2.2,-d]]),L.tijolo,BR)}
 l.portaX=px;const q=b.w(px,0,1.15);l.px=q[0];l.pz=q[2];
 if(k!==5&&r()<.65)D.padrao(b,w-.32,jard?-.02:.10,r);else b.ram.push(b.w(w*(.2+.6*r()),k===5?8:4.4,-rec+.1));for(let i=0;i<6;i++)if(r()<.65)D.touca(b,r()*w,-.02,jard?.05:-rec+.14,.14+r()*.2,r);if(r()<.35)D.cesto(b,w*(.75+r()*.2),2.55);if(r()<.3)D.vaso(b,w-.75,.32,r);if(jard&&r()<.6)b.arv.push([...b.w(w*.8,-.1,-1.4),.34+r()*.16,r()*6.28,r()<.5?0:1])}
function casa(b,l,r,w,c,cp,L,incl){
 const h=2.1+r()*.5,rec=3.2+r()*2.4,g0=.6+r()*.5,gw=2.6,p0=g0+gw+.45+r()*1.2,pw=.95,tem=p0+pw<w-.3;const ml=r();const mc=ml<.4?b.par[0]:ml<.6?L.tijolo:ml<.78?L.concreto:L.pedra,mk=ml<.4?c:ml<.6?BR:ml<.78?[.85,.85,.82]:[1.5,1.45,1.35];
 const v=[[g0,g0+gw]];if(tem)v.push([p0,p0+pw]);muroF(b,w,h,mc,mk,v);portao(b,g0,g0+gw,h,cp,r()<.55?0:1);if(tem)portao(b,p0,p0+pw,h,cp,r()<.6?0:1);
  {const e=b.rr;if(e()<.8)D.padrao(b,g0-.28,-.02,e);else b.ram.push(b.w(w*.5,3,-rec));if(ml<.4&&e()<.7){const fv=v.map(k=>[k[0],0,k[1],h]);b.parede(0,w,0,.75,.012,fv,b.par[0],c.map(q=>q*.52))}
   if(e()<.45)D.trepadeira(b,tem?p0+pw+.1:g0+gw+.1,w-.05,h+.05,.02,.7+e(),e,e()<.5?[.62,.85,.42]:[.9,.55,.75]);if(e()<.5)D.vaso(b,w-.35,.28,e);if(e()<.35)D.cesto(b,g0+gw+.22,2.55);for(let k=0;k<4;k++)if(e()<.6)D.touca(b,e()*w,-.01,.04,.16+e()*.16,e)}
 b.colL(0,-l.d,w,.12);l.portaX=tem?p0+pw/2:g0+gw/2;const pw_=b.w(l.portaX,0,1.2);l.px=pw_[0];l.pz=pw_[2];
 // número
 b.box('fino',(tem?p0:g0)-.38,1.45,0,(tem?p0:g0)-.12,1.65,.02,L.liso,[.05,.12,.35]);
 const and=r()<.38?2:1,H1=3,x0=.0,x1=w,z1=-rec,z0=-Math.min(l.d-1,rec+8.5),y1=and*H1;
 const fj=[];const jan=[];for(let a=0;a<and;a++){const n=w>10?2:1;if(a===0){fj.push([w*.62,0,w*.62+.9,2.15]);jan.push([w*.16,1.0,1.7,1.15])}else for(let k=0;k<=n;k++)jan.push([w*(.12+.3*k),a*H1+1.0,1.4,1.2])}
 b.parede(x0,x1,-1,y1,z1,[...fj,...jan.map(j=>[j[0],j[1],j[0]+j[2],j[1]+j[3]])],b.par[0],c);
 for(const j of jan)b.janela(j[0],j[1],j[2],j[3],z1,{s:r(),grade:j[1]<2&&r()<.8,ar:j[1]>2&&r()<.35,par:c.map(x=>x*.9)});
 for(const f of fj)b.q('predio',[f[0],0,z1-.08],[f[2],0,z1-.08],[f[2],f[3],z1-.08],[f[0],f[3],z1-.08],L.porta,cp,[[0,0],[0,.4],[.95,.4],[.95,0]]);
 const lat=r()<.3?L.tijolo:b.par[0],lc=lat===L.tijolo?BR:c;b.q('predio',[x0,-1,z0],[x0,-1,z1],[x0,y1,z1],[x0,y1,z0],lat,lc);b.q('predio',[x1,-1,z1],[x1,-1,z0],[x1,y1,z0],[x1,y1,z1],lat,lc);b.q('predio',[x1,-1,z0],[x0,-1,z0],[x0,y1,z0],[x1,y1,z0],lat,lc);
 b.par=[lat,lc];{const e=b.rr;D.cano(b,x0+.14,0,y1,z1);if(e()<.7)b.parede(x0,x1,0,.8,z1+.012,[...fj,...jan.map(j=>[j[0],j[1],j[0]+j[2],j[1]+j[3]])].map(q=>[q[0],q[1],q[2],Math.max(q[3],q[1])]),b.par[0],c.map(q=>q*.6));if(e()<.4)D.yagi(b,w*.25,y1+.6,z1-2,e)}const t=r();if(t<.72)b.telhado(x0,x1,z0,z1,y1,1.5+r()*.7,'2',[.9+r()*.2,.85,.8]);else{b.q('predio',[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],L.concreto,[.8,.8,.78]);b.box('predio',x0,y1,z1-.15,x1,y1+.8,z1,b.par[0],c);b.caixa(w*.7,y1+1.2,z0+3,1);for(const[a,d]of[[w*.7-.55,z0+2.45],[w*.7+.55,z0+2.45],[w*.7-.55,z0+3.55],[w*.7+.55,z0+3.55]])b.box('fino',a-.08,y1,d-.08,a+.08,y1+1.2,d+.08,L.concreto)}
 if(t<.72&&r()<.7){b.caixa(w*.3,y1+1.25,(z0+z1)/2-1.6,.85)}if(r()<.6)b.antena(w*.8,y1+(t<.72?.7:.1),z1-1.2);
 // varanda e quintal
 b.q('predio',[0,.03,0],[w,.03,0],[w,.03,z1],[0,.03,z1],r()<.5?L.piso:L.concreto,[.85,.83,.8]);
 if(r()<.55){b.par=[b.par[0],c];const vx0=w*.45,vx1=w-.1;b.box('predio',vx0,2.75,z1,vx1,2.9,z1+2,L.concreto,[.8,.8,.8],'flrtu');b.box('fino',vx0+.05,0,z1+1.75,vx0+.25,2.75,z1+1.95,b.par[0],c);b.box('fino',vx1-.25,0,z1+1.75,vx1-.05,2.75,z1+1.95,b.par[0],c)}
 if(r()<.5)b.arv.push([...b.w(w*(.75+r()*.15),-.1,-1.6),.34+r()*.2,r()*6.28,r()<.5?0:1]);
 // cerca elétrica / lança
 if(r()<.5)for(let x=.3;x<w;x+=1.6){b.box('fino',x-.01,h+.07,-.1,x+.01,h+.6,-.08,L.liso,[.5,.5,.5],'fblr')}
}
function barraco(b,l,r,w,L){
 const rec=r()*.6,n=1+(r()*3|0),d=Math.min(l.d-1,8+r()*3);let x0=0,x1=w,z1=-rec;const z0=-d;b.colL(0,-l.d,w,-rec+.05);let y=0;const incl=5;
 b.box('predio',0,-incl,z0,w,0,z1,L.concreto,[.7,.69,.66],'flr');
 for(let a=0;a<n;a++){const t=r();const lay=t<.62?L.tijolo:t<.8?L.reboco:L.descascado,c=lay===L.tijolo?[1,.98,.95]:cor(CORES[r()*CORES.length|0]);b.par=[lay,c];const h=2.75;const av=a&&r()<.6?.55:0;const zf=z1+av;
  const f=[],jj=[];if(a===0){f.push([w*.12,0,w*.12+.85,2.1]);if(w>6.5)jj.push([w*.5,1.05,1.3,1.05])}else{jj.push([w*.14,y+1,1.2,1.05]);if(r()<.7)jj.push([w*.58,y+1,1.2,1.05])}
  b.parede(x0,x1,y,y+h,zf,[...f,...jj.map(j=>[j[0],j[1],j[0]+j[2],j[1]+j[3]])],lay,c);b.q('predio',[x0,y,z0],[x0,y,zf],[x0,y+h,zf],[x0,y+h,z0],lay,c);b.q('predio',[x1,y,zf],[x1,y,z0],[x1,y+h,z0],[x1,y+h,zf],lay,c);b.q('predio',[x1,y,z0],[x0,y,z0],[x0,y+h,z0],[x1,y+h,z0],lay,c);
  for(const j of jj)b.janela(j[0],j[1],j[2],j[3],zf,{s:r(),grade:r()<.4,moldura:r()<.5?[.5,.5,.5]:[.45,.28,.14],peitoril:0,par:c.map(q=>q*.8),ar:r()<.12});
  for(const e of f)b.q('predio',[e[0],y,zf-.07],[e[2],y,zf-.07],[e[2],y+e[3],zf-.07],[e[0],y+e[3],zf-.07],L.porta,cor(PORT[r()*PORT.length|0]));
  b.box('predio',x0-.04,y+h,z0,x1+.04,y+h+.16,zf+.06,L.concreto,[.72,.71,.68],'fblru');
  if(lay===L.tijolo)for(const x of[0,w])b.box('predio',x-.1,y,zf-.12,x+.1,y+h,zf+.05,L.concreto,[.75,.74,.71]);
  if(a&&av)b.q('predio',[x0,y,z1],[x1,y,z1],[x1,y,zf],[x0,y,zf],L.concreto,[.6,.6,.58]);
  if(a&&r()<.35){const yy=y+.0;b.box('predio',x0+.2,yy-.1,zf,x1-.2,yy+.03,zf+.95,L.concreto,[.7,.7,.68]);balaustre(b,x0+.2,x1-.2,yy,zf+.92,[.2,.2,.2],0);// varal
    for(let k=0;k<4;k++){const vx=x0+.6+k*.75;if(vx<x1-1)b.q('fino',[vx,yy+.75,zf+.98],[vx+.5,yy+.75,zf+.98],[vx+.5,yy+1.45,zf+.98],[vx,yy+1.45,zf+.98],L.liso,cor(['#c33','#eee','#2a5fa8','#e0b030','#3a8a4a'][r()*5|0]))}}
  y+=h+.16}
 const t=r();if(t<.45){b.telhado(x0,x1,z0,z1,y+.3,.7,'z',[1,1,1]);b.q('predio',[x0,y,z1],[x1,y,z1],[x1,y+.3,z1],[x0,y+.3,z1],L.tijolo)}else{b.q('predio',[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],L.concreto,[.75,.74,.7]);for(const[x,z]of[[.15,z1-.15],[w-.15,z1-.15],[.15,z0+.2],[w-.15,z0+.2],[w/2,z1-.15]]){b.box('fino',x-.1,y,z-.1,x+.1,y+.7+r()*.5,z+.1,L.concreto);for(const k of[-.05,.05])b.box('fino',x+k-.008,y+.7,z+k-.008,x+k+.008,y+1.7,z+k+.008,L.liso,[.32,.17,.08])}
  if(r()<.5)b.q('predio',[0,y,z1+.0],[w,y,z1],[w,y+.9,z1],[0,y+.9,z1],L.tijolo)}
  {const e=b.rr;if(e()<.55)D.trepadeira(b,w*(.1+e()*.3),w*(.6+e()*.35),y+.1,z1+.05,1.2+e()*2.2,e);if(e()<.35)D.lona(b,w*.3,w-.1,2.7,z1+.05,1.4+e()*.5,e);D.cano(b,w-.18,0,y,z1,e()<.5?[.78,.78,.75]:[.36,.25,.18]);if(e()<.7)D.yagi(b,w*.2,y+.2,z1-1.2,e);b.ram.push(b.w(w*.5,2.95,z1+.1),b.w(w*.7,y-.4,z1+.1));for(let k=0;k<4;k++)if(e()<.7)D.touca(b,e()*w,-.02,z1+.06,.18+e()*.22,e);if(e()<.3)b.caixa(w*.72,y+.35,z0+3.4,.8);if(e()<.25)D.vaso(b,w*.45,z1+.3,e)}
 b.caixa(w*(.3+r()*.4),y+.35,z0+1.6,.9);if(r()<.75)b.antena(w*.8,y+.1,z1-.5);
 if(r()<.3)b.placa(.2,.35,Math.min(w-.2,4.4),2.1,z1+.02,PL.ex['graf'+(r()*2|0)],0);
 l.portaX=w*.12+.4;const p=b.w(l.portaX,0,1.1);l.px=p[0];l.pz=p[2];
}
function predio(b,l,r,w,c,cp,L,nv){
 const comerc=l.tipo==='loja'||l.loja!=null;const and=l.tipo==='predio'?3+(r()*4.5|0):r()<.62?2:1;const HT=3.7,H1=2.95,d=Math.min(l.d-.5,comerc&&and<3?14:16),y1=HT+(and-1)*H1;const ab=nv&&nv[1]!=='mercado'&&nv[1]!=='posto'&&nv[1]!=='cond',com_=nv&&(nv[1]==='rest'||nv[1]==='bar');const e=b.rr;
 const vaos=[];const n=ab?1:Math.max(1,Math.round(w/4.2));const pil=.45;const sw=(w-pil)/n;const res=l.tipo==='predio'&&!nv;
 for(let k=0;k<n;k++)vaos.push([pil+k*sw,0,k*sw+sw,ab?2.95:2.75]);const pb=res?L.granito:b.par[0],pcor=res?[1.5,1.45,1.4]:c;
 b.parede(0,w,-1.5,HT,0,vaos,pb,pcor);b.par=[b.par[0],c];if(!res&&e()<.75)b.parede(0,w,0,.95,.012,vaos,b.par[0],e()<.5?c.map(q=>q*.5):cor(['#5a1512','#1f3a5c','#3b3f42','#1d4a35'][e()*4|0]));b.ram.push(b.w(w*(.15+.7*e()),HT-.25,.06));if(and>1&&e()<.8)D.cano(b,.10,0,y1,0);if(and<3&&e()<.55){b.q('predio',[-.05,y1+.90,.30],[w+.05,y1+.90,.30],[w+.05,y1+1.08,-.12],[-.05,y1+1.08,-.12],L.telha,[.95,.88,.84]);b.box('fino',-.05,y1+.84,.24,w+.05,y1+.90,.30,L.liso,[.42,.18,.10],'fu')}
 for(const v of vaos){b.q('predio',[v[0],0,0],[v[0],0,-.3],[v[0],v[3],-.3],[v[0],v[3],0],pb,pcor);b.q('predio',[v[2],0,-.3],[v[2],0,0],[v[2],v[3],0],[v[2],v[3],-.3],pb,pcor);b.q('predio',[v[0],v[3],-.3],[v[2],v[3],-.3],[v[2],v[3],0],[v[0],v[3],0],pb,pcor);
  if(ab){comodo(b,v[0],v[2],3.05,nv[1]==='rest'||nv[1]==='bar'?5.2:7,l,r,nv[1]==='rest'||nv[1]==='bar');b.box('fino',v[0]-.04,2.95,-.25,v[2]+.04,3.25,-.02,L.porta,cp,'fu')}
  else if(res&&v===vaos[0]){b.q('vidro',[v[0],0,-.28],[v[2],0,-.28],[v[2],v[3],-.28],[v[0],v[3],-.28],0,[r(),1,.7],[[0,0],[2,0],[2,1],[0,1]]);b.box('fino',(v[0]+v[2])/2-.03,0,-.28,(v[0]+v[2])/2+.03,v[3],-.22,L.liso,[.5,.5,.5]);b.lz((v[0]+v[2])/2,.8,4,[1,.85,.65],.6)}
  else{const t=r();if(comerc&&t<.42){b.q('vidro',[v[0],.0,-.28],[v[2],.0,-.28],[v[2],v[3],-.28],[v[0],v[3],-.28],0,[r(),1,1],[[0,0],[(v[2]-v[0])/2,0],[(v[2]-v[0])/2,1],[0,1]]);for(let x=v[0];x<=v[2];x+=(v[2]-v[0])/3)b.box('fino',x-.03,0,-.28,x+.03,v[3],-.2,L.liso,[.55,.56,.57]);b.lz((v[0]+v[2])/2,1,5,[.95,.95,1],.6)}else porta(b,v[0],v[2],v[3],-.25,cp)}}
 if(ab){b.colL(0,-l.d,vaos[0][0],.05);b.colL(vaos[0][2],-l.d,w,.05);b.colL(0,-l.d,w,com_?-5:-6.8)}else b.colL(0,-l.d,w,.05);
 if(nv){const pw=Math.min(w-.4,7.6);b.placa((w-pw)/2,2.98+.05,(w+pw)/2,2.98+.05+pw/11.6+.12,.12,PL.cel[l.loja],.8);b.box('fino',(w-pw)/2-.03,3.0,0,(w+pw)/2+.03,3.0+pw/11.6+.2,.115,L.liso,[.3,.3,.31]);if(com_&&e()<.62||nv[1]==='bar')D.toldoLona(b,.15,w-.15,3.0,.03,cor(nv[2]).map(q=>Math.max(.03,q)),nv[1]==='bar'?1.75:1.45);else if(r()<.6||nv[1]==='rest')toldo(b,.3,w-.3,2.92,.02,cor(nv[2]),cor(nv[3]).map(v=>v*.9));b.placa(.06,1.1,.06+Math.min(pil-.1,.36),1.5,.02,PL.ex.anu3,.1)}
 if(com_){// salão e calçada
  const cx=(vaos[0][0]+vaos[0][2])/2,lado=e()<.5?1:-1;const vx=vaos[0][0],vw=vaos[0][2];if(vw-vx>4.2){D.mesaBar(b,lado>0?vw-.75:vx+.75,-1.15,e()*.4,e,2)}
  const n=nv[1]==='bar'?Math.min(3,Math.max(1,Math.floor((w-2)/2.5))):e()<.6?1:0;for(let k=0;k<n;k++){const x=nv[1]==='bar'?(n===1?1.1:1.05+(w-2.1)*k/(n-1)):(lado>0?1.05:w-1.05);if(Math.abs(x-cx)<.95)continue;D.mesaBar(b,x,1.02,(e()-.5)*.5,e,2)}
  if(nv[1]==='bar'){D.bandeirinhas(b,.25,w-.25,2.17,1.70,cor(nv[2]).map(q=>q*.9),cor('#e9c21a'));if(w>7)D.churrasqueira(b,w-.6,2.15)}else if(e()<.4)D.bandeirinhas(b,.25,w-.25,2.17,1.40,cor(nv[2]),[.9,.9,.86]);
  if(e()<.6)D.cesto(b,w-.35,2.6);if(e()<.5)D.vaso(b,vaos[0][0]-.05,.3,e)}
 // empena da esquina: janelas, propaganda pintada, canos
 if(l.esq&&!l.fora){const dd=l.esq>0?(l.dir===0?1:l.dir===2?3:0):(l.dir===0?3:l.dir===2?1:0);const p=b.w(l.esq>0?w:0,0,l.esq>0?0:-d);const sv=[b.o,b.X,b.Z,b.du];b.o=p;const n=DN[dd];b.X=[n[1],-n[0]];b.Z=[n[0],n[1]];const cc=c.map(v=>v*.85);
  if(e()<.75||and<2){const q=PL.ex['mural'+(l.seed%6)],mw=Math.min(d-1.6,and>1?7.6:6.2),mh=mw*.36,x0=and>1?.8:(d-mw)/2;b.placa(x0,.75,x0+mw,.75+mh,.012,q,0)}
  for(let a=1;a<and;a++)for(const f of[.16,.44,.72])if(e()<.8)b.janela(d*f,HT+(a-1)*H1+1,1.3,1.15,.06,{p:.045,s:e(),grade:a<2&&e()<.5,ar:e()<.4,par:cc});
  D.cano(b,d-.25,0,y1,0);b.parede(0,d,0,.95,.010,[],L.reboco2,c.map(q=>q*.5));for(let k=0;k<5;k++)if(e()<.7)D.touca(b,e()*d,-.02,.05,.16+e()*.2,e);[b.o,b.X,b.Z,b.du]=sv}
 // andares
 const tp=r()*3|0,az=l.tipo==='predio'&&r()<.45;const nj=Math.max(2,Math.round(w/3.1)),pj=w/nj;const varn=l.tipo==='predio'?r()<.7:r()<.45;
 for(let a=1;a<and;a++){const y=HT+(a-1)*H1;const js=[];for(let k=0;k<nj;k++){const vr=varn&&(k%2===(tp%2));js.push(vr?[k*pj+pj*.18,y+.05,pj*.64,2.2,1]:[k*pj+pj*.2,y+.95,pj*.6,1.25,0])}
  b.parede(0,w,y,y+H1,0,js.map(j=>[j[0],j[1],j[0]+j[2],j[1]+j[3]]),az?L.azulejo:b.par[0],az?c.map(v=>v*1.1):c);
  for(const j of js){b.janela(j[0],j[1],j[2],j[3],0,{s:r(),grade:!j[4]&&a<2&&r()<.35,ar:!j[4]&&r()<.28,peitoril:j[4]?0:1,par:c.map(v=>v*.85)});if(j[4]){const e=.95;b.box('predio',j[0]-.3,y-.14,0,j[0]+j[2]+.3,y,e,L.concreto,[.85,.85,.83],'flrtu');b.par=[b.par[0],c];balaustre(b,j[0]-.28,j[0]+j[2]+.28,y,e-.05,[.2,.2,.21],tp===2?2:0);if(tp!==2){b.box('fino',j[0]-.3,y+1,0,j[0]-.26,y+1.05,e,L.liso,[.2,.2,.2]);b.box('fino',j[0]+j[2]+.26,y+1,0,j[0]+j[2]+.3,y+1.05,e,L.liso,[.2,.2,.2])}}}
  if(a%2&&l.tipo==='predio')b.box('fino',0,y-.06,0,w,y+.06,.05,L.concreto,[.9,.9,.88],'ftu')}
 // laterais e fundo
 const lat=r()<.35?L.tijolo:L.reboco2,lc=lat===L.tijolo?BR:c.map(v=>v*.9);b.q('predio',[0,-1.5,-d],[0,-1.5,0],[0,y1,0],[0,y1,-d],lat,lc);b.q('predio',[w,-1.5,0],[w,-1.5,-d],[w,y1,-d],[w,y1,0],lat,lc);b.q('predio',[w,-1.5,-d],[0,-1.5,-d],[0,y1,-d],[w,y1,-d],lat,lc);
 b.q('predio',[0,y1,0],[w,y1,0],[w,y1,-d],[0,y1,-d],L.concreto,[.75,.74,.72]);b.box('predio',0,y1,-.18,w,y1+.85,0,b.par[0],c);b.box('predio',0,y1,-d,.18,y1+.85,0,lat,lc);b.box('predio',w-.18,y1,-d,w,y1+.85,0,lat,lc);b.box('fino',-.03,y1+.85,-.24,w+.03,y1+.93,.05,L.concreto,[.8,.8,.78]);
 if(r()<.75)b.caixa(w*.7,y1+.1,-d*.6,1.1);if(and>2){b.box('predio',w*.2,y1,-d*.8,w*.55,y1+2.6,-d*.45,b.par[0],c.map(v=>v*.95));b.caixa(w*.37,y1+2.6,-d*.62,1.2)}if(r()<.6)b.antena(w*.85,y1+.8,-1);
 l.portaX=ab?vaos[0][2]-1.5:w/2;const p=b.w(l.portaX,0,1.2);l.px=p[0];l.pz=p[2];if(ab){const pf=com_?5.2:7;const q=b.w((vaos[0][0]+vaos[0][2])/2,0,-pf*.52+.95);l.bx=q[0];l.bz=q[2];const a=b.w((vaos[0][0]+vaos[0][2])/2,0,-pf*.52-.95);l.ax=a[0];l.az=a[2]}
}
// calçada e chão em faixas (acompanha o relevo)
function faixa(b,x0,z0,x1,z1,dy,lay,col,gn='chao',via=null){const m=Math.min(z0,z1)<-150&&x1>-40;const nx=m?Math.max(1,Math.ceil((x1-x0)/5)):1,nz=m?Math.max(1,Math.ceil((z1-z0)/5)):1;b.frame(0,0,0,0);const y=(x,z)=>H(x,z)+dy;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=x0+(x1-x0)*i/nx,c=x0+(x1-x0)*(i+1)/nx,d=z0+(z1-z0)*j/nz,e=z0+(z1-z0)*(j+1)/nz;const V=via&&((x,z)=>via==='z'?[(x-x0)/(x1-x0),(x1-x0)/20,0]:[(z-z0)/(z1-z0),(z1-z0)/20,0]);b.q(gn,[a,y(a,e),e],[c,y(c,e),e],[c,y(c,d),d],[a,y(a,d),d],lay,col,null,V&&[V(a,e),V(c,e),V(c,d),V(a,d)])}}
function meio(b,x0,z0,x1,z1){// guia vertical
 const m=Math.min(z0,z1)<-150&&Math.max(x0,x1)>-40,n=m?Math.ceil(Math.hypot(x1-x0,z1-z0)/5):1;b.frame(0,0,0,0);for(let i=0;i<n;i++){const a=[x0+(x1-x0)*i/n,z0+(z1-z0)*i/n],c=[x0+(x1-x0)*(i+1)/n,z0+(z1-z0)*(i+1)/n],ha=H(...a),hc=H(...c);b.q('chao',[a[0],ha-.04,a[1]],[c[0],hc-.04,c[1]],[c[0],hc+.15,c[1]],[a[0],ha+.15,a[1]],LAY.concreto,[1.0,.99,.95]);}
}
const CALS=['calcada','calcada','concreto','concreto','ladrilho','portuguesa','piso','concreto'];
function tinta(b,x0,z0,x1,z1,c,y=.012){const n=(Math.min(z0,z1)<-150&&x1>-40)?Math.max(1,Math.ceil(Math.max(x1-x0,z1-z0)/4)):1;b.frame(0,0,0,0);const v=(z1-z0)>(x1-x0);for(let i=0;i<n;i++){const a=v?x0:x0+(x1-x0)*i/n,c1=v?x1:x0+(x1-x0)*(i+1)/n,d=v?z0+(z1-z0)*i/n:z0,e=v?z0+(z1-z0)*(i+1)/n:z1;b.q('tinta',[a,H(a,e)+y,e],[c1,H(c1,e)+y,e],[c1,H(c1,d)+y,d],[a,H(a,d)+y,d],0,c)}}
const BRA=[.78,.78,.75],AMA=[.80,.50,.05];
function decal(b,x,z,s,k,a){const c=Math.cos(a)*s,e=Math.sin(a)*s;const y=.016;const P=(i,j)=>{const X=x+i*c-j*e,Z=z+i*e+j*c;return[X,H(X,Z)+y,Z]};const u=(k%2)*.5,v=k<2?.5:0;b.frame(0,0,0,0);b.q('decal',P(-1,1),P(1,1),P(1,-1),P(-1,-1),0,BR,[[u,v],[u+.5,v],[u+.5,v+.5],[u,v+.5]])}
function poste(b,x,z,dir,lampada,trafo){b.frame(x,H(x,z)+.15,z,dir);const L=LAY.concreto,c=[.95,.94,.9],S=LAY.liso;b.cil('predio',0,0,-.5,9.2,.17,.11,10,L,c);b.box('fino',-1.1,8.5,-.06,1.1,8.62,.06,L,c);b.box('fino',-.8,7.55,-.05,.8,7.65,.05,L,c);for(const i of[-1,-.5,.5,1])b.cil('fino',i,0,8.62,8.8,.045,.03,6,S,[.35,.2,.13]);
 if(lampada){b.barra('fino',[0,7.2,0],[0,7.9,2.1],.03,S,[.6,.6,.6]);b.box('fino',-.13,7.84,1.95,.13,7.96,2.7,S,[.55,.56,.57],'fblrt');b.q('luz',[-.1,7.835,1.98],[.1,7.835,1.98],[.1,7.835,2.6],[-.1,7.835,2.6],0,[1,.82,.55]);const p=b.w(0,7.8,2.3);p[3]=lampada===2?1:0;b.lamp.push(p)}if(trafo)D.transformador(b);
 return b.w(0,8.8,0)}
function fios(b,a,c,n=6){for(const[o,y,s]of[[-1,0,.6],[-.5,0,.7],[.5,0,.65],[1,0,.6],[-.7,-1.1,.9],[-.3,-1.15,1],[.1,-1.2,1.15],[.5,-1.15,.95]]){const dx=c[0]-a[0],dz=c[2]-a[2],m=Math.hypot(dx,dz)||1,px=-dz/m*o,pz=dx/m*o;let p=null;for(let i=0;i<=n;i++){const t=i/n,q=[a[0]+dx*t+px,a[1]+(c[1]-a[1])*t+y-4*s*t*(1-t),a[2]+dz*t+pz];if(p)b.fio.push(...p,...q);p=q}}}
function palmeira(b,x,z,h,r){b.frame(x,H(x,z)+.15,z,0);const c=[.40,.36,.30];b.cil('predio',0,0,0,h*.35,.26,.21,9,LAY.reboco2,c,false);b.cil('predio',0,0,h*.35,h*.86,.21,.17,9,LAY.reboco2,c,false);b.cil('predio',0,0,h*.86,h,.18,.11,8,LAY.liso,[.10,.22,.06],false);
 const N=15;for(let i=0;i<N;i++){const a=i/N*6.283+r()*.3,el=.95-(i%3)*.55+r()*.15,len=2.7+r()*.5;let p=[0,h,0],dir=el;const G=[.08+r()*.03,.19+r()*.05,.045];for(let s=0;s<7;s++){const st=len/7;const q=[p[0]+Math.cos(a)*Math.cos(dir)*st,p[1]+Math.sin(dir)*st,p[2]+Math.sin(a)*Math.cos(dir)*st];const lw=.62*Math.sin((s+1)/8*Math.PI)**.6;const sx=-Math.sin(a),sz=Math.cos(a);for(const sd of[-1,1]){for(let k=0;k<2;k++){const f=k/2,m=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f],e=[p[0]+(q[0]-p[0])*(f+.34),p[1]+(q[1]-p[1])*(f+.34),p[2]+(q[2]-p[2])*(f+.34)];const t=[m[0]+sx*sd*lw+Math.cos(a)*.25,m[1]-lw*.45,m[2]+sz*sd*lw+Math.sin(a)*.25];b.q('fino',m,e,t,t,LAY.liso,G)}}p=q;dir-=.30}}}
function banco(b,x,z,dir){b.frame(x,H(x,z)+.15,z,dir);const m=[.42,.27,.15];for(let i=0;i<3;i++)b.box('fino',-.8,.44,-.22+i*.15,.8,.48,-.1+i*.15,LAY.liso,m);for(let i=0;i<2;i++)b.box('fino',-.8,.62+i*.17,-.3,.8,.74+i*.17,-.26,LAY.liso,m);for(const s of[-.65,.65])b.box('fino',s-.05,0,-.28,s+.05,.44,.2,LAY.concreto)}
function orelhao(b,x,z,dir){b.frame(x,H(x,z)+.15,z,dir);b.cil('fino',0,-.2,0,2,.04,.04,8,LAY.liso,[.6,.6,.62]);const c=[.05,.28,.55],n=12;for(let i=0;i<n;i++)for(let j=0;j<5;j++){const P=(a,e)=>{const t=(a/n)*Math.PI*1.45-Math.PI*1.225,f=e/5*Math.PI*.95;return[Math.cos(t)*Math.sin(f)*.46,1.65+Math.cos(f)*.58,Math.sin(t)*Math.sin(f)*.46-.02]};b.q('fino',P(i,j+1),P(i+1,j+1),P(i+1,j),P(i,j),LAY.liso,c)}b.box('fino',-.13,1.25,-.2,.13,1.65,-.05,LAY.liso,[.2,.4,.75])}
function ponto(b,x,z,dir){b.frame(x,H(x,z)+.15,z,dir);const m=[.18,.2,.22];for(const s of[-1.9,1.9]){b.box('fino',s-.05,0,-1,s+.05,2.5,-.9,LAY.liso,m);b.box('fino',s-.05,0,.5,s+.05,2.4,.6,LAY.liso,m)}b.box('fino',-2.2,2.45,-1.1,2.2,2.55,.9,LAY.zinco,[.9,.9,.9],'fblrtu');b.q('vidro',[-1.8,.5,-.95],[1.8,.5,-.95],[1.8,2.2,-.95],[-1.8,2.2,-.95],0,[.99,0,.0],[[0,0],[.01,0],[.01,.01],[0,.01]]);b.box('fino',-1.5,.45,-.85,1.5,.5,-.45,LAY.liso,[.5,.5,.52]);b.placa(-1.85,.4,-1.0,2.1,-.90,PL.ex.anu2,.7)}
function placaRua(b,x,z,i,j){b.frame(x,H(x,z)+.15,z,0);b.cil('fino',0,0,0,2.9,.035,.03,7,LAY.liso,[.5,.5,.5]);const a=PL.ex['rua'+(6+j)],c=PL.ex['rua'+i];b.placa(-.1,2.62,.75,2.79,.045,a,0);b.frame(x,H(x,z)+.15,z,2);b.placa(-.75,2.62,.1,2.79,.045,a,0);b.frame(x,H(x,z)+.15,z,1);b.placa(-.1,2.42,.75,2.59,.045,c,0);b.frame(x,H(x,z)+.15,z,3);b.placa(-.75,2.42,.1,2.59,.045,c,0)}

export const SEMAF=[];for(let i=0;i<6;i++)for(let j=0;j<7;j++)if(j===3||(i===2&&(j===2||j===4)))SEMAF.push({i,j,x:SX[i],z:SZ[j]});
export const semNo=(i,j)=>j===3||(i===2&&(j===2||j===4));
// tempo do semáforo: retorna 0 verde 1 amarelo 2 vermelho para eixo (0: leste-oeste, 1: norte-sul)
export function sinal(i,j,eixo,t){const p=(t+i*7.3+j*4.1)%36;const a=p<17?0:p<20?1:2,b=p<21?2:p<33?0:p<35.2?1:2;return eixo?b:a}

export function* construir(i,j,b){
 const q=quadra(i,j),L=q.L,r=rng(9000+i*71+j*13);
 const oeste=i>0,norte=j>0;
 // pista oeste, norte e cruzamento
 const asf=[1,1,1];
 if(oeste){const x=SX[i-1],h=HX[i-1],z0=norte?SZ[j-1]+HZ[j-1]:SZ[0]-HZ[0],z1=j<7?SZ[j]-HZ[j]:SZ[6]+HZ[6];if(j>0&&j<7){faixa(b,x-h,z0,x+h,z1,0,LAY.asfalto,asf,'chao','z');
   const a=z0+(1.2+3.2),d=z1-(1.2+3.2);if(h>6){tinta(b,x-.18,a,x-.06,d,AMA);tinta(b,x+.06,a,x+.18,d,AMA);for(let z=a;z<d-2;z+=6)for(const s of[-h/2-.05,h/2+.05])tinta(b,x+s-.06,z,x+s+.06,z+2.4,BRA)}else for(let z=a;z<d-1.5;z+=5)tinta(b,x-.06,z,x+.06,Math.min(z+2.6,d),AMA);
   for(const[zz,s]of[[z0,1],[z1,-1]]){for(let k=-h+.35;k<h-.3;k+=.9)tinta(b,x+k,Math.min(zz+s*.9,zz+s*3.4),x+k+.45,Math.max(zz+s*.9,zz+s*3.4),BRA);const cx=s>0?[x-h+.2,x-.2]:[x+.2,x+h-.2];tinta(b,cx[0],Math.min(zz+s*4,zz+s*4.35),cx[1],Math.max(zz+s*4,zz+s*4.35),BRA)}}}
 if(norte){const z=SZ[j-1],h=HZ[j-1],x0=oeste?SX[i-1]+HX[i-1]:0,x1=i<6?SX[i]-HX[i]:0;if(i>0&&i<6){faixa(b,x0,z-h,x1,z+h,0,LAY.asfalto,asf,'chao','x');const a=x0+4.4,d=x1-4.4;
   if(j-1===3){for(let x=a;x<d-2;x+=6)for(const s of[-5.3,5.3])tinta(b,x,z+s-.06,x+2.4,z+s+.06,BRA);for(const s of[-1.62,1.62,-h+.35,h-.35])tinta(b,a,z+s-.06,d,z+s+.06,Math.abs(s)<2?AMA:BRA);
     // canteiro central
     const m0=x0+3.6,m1=x1-3.6;faixa(b,m0,-1.2,m1,1.2,.17,LAY.grama,[.85,.95,.7]);for(const s of[-1,1]){b.frame(0,0,0,0);const zz=s*1.3;b.box('chao',m0-.1,-.02,Math.min(zz-.1*s,zz),m1+.1,.2,Math.max(zz-.1*s,zz),LAY.concreto,[1,1,.96],'fbt')}b.frame(0,0,0,0);b.box('chao',m0-.12,-.02,-1.3,m0,.2,1.3,LAY.concreto,[1,1,.96]);b.box('chao',m1,-.02,-1.3,m1+.12,.2,1.3,LAY.concreto,[1,1,.96]);b.col.push([m0,-1.3,m1,1.3,1]);
     for(let x=m0+6;x<m1-3;x+=13)palmeira(b,x,0,7.5+r()*2,r)}
   else for(let x=a;x<d-1.5;x+=5)tinta(b,x,z-.06,Math.min(x+2.6,d),z+.06,AMA);
   for(const[xx,s]of[[x0,1],[x1,-1]]){for(let k=-h+.35;k<h-.3;k+=.9)if(Math.abs(k+.22)>(j-1===3?0:-1))tinta(b,Math.min(xx+s*.9,xx+s*3.4),z+k,Math.max(xx+s*.9,xx+s*3.4),z+k+.45,BRA);const cz=s>0?[z+.2,z+h-.2]:[z-h+.2,z-.2];tinta(b,Math.min(xx+s*4,xx+s*4.35),cz[0],Math.max(xx+s*4,xx+s*4.35),cz[1],BRA)}}}
 if(oeste&&norte)faixa(b,SX[i-1]-HX[i-1],SZ[j-1]-HZ[j-1],SX[i-1]+HX[i-1],SZ[j-1]+HZ[j-1],0,LAY.asfalto,asf);
 // lombadas, buracos, tampas
 const dentro=(x,z)=>{const a=oeste?SX[i-1]-HX[i-1]:-1e9,c=norte?SZ[j-1]-HZ[j-1]:-1e9;return x>=a&&x<L.x1&&z>=c&&z<L.z1};
 for(const l of LOMB)if(dentro(l.x,l.z)){b.frame(0,0,0,0);const n=6;for(let k=0;k<n;k++){const a=-1.6+3.2*k/n,c=-1.6+3.2*(k+1)/n,h=t=>.105*Math.cos(t/1.6*Math.PI/2)+.004;const nw=Math.round(l.w*2/.9);for(let m=0;m<nw;m++){const e=-l.w+l.w*2*m/nw,f=-l.w+l.w*2*(m+1)/nw;const cl=m%2?[2.6,1.75,.25]:[.75,.75,.78];const y=H(l.x,l.z);if(l.e==='x'){const Y=(p,o)=>H(l.x+p,l.z+o);b.q('chao',[l.x+a,Y(a,f)+h(a),l.z+f],[l.x+c,Y(c,f)+h(c),l.z+f],[l.x+c,Y(c,e)+h(c),l.z+e],[l.x+a,Y(a,e)+h(a),l.z+e],LAY.asfalto,cl)}else{const Y=(p,o)=>H(l.x+o,l.z+p);b.q('chao',[l.x+e,Y(c,e)+h(c),l.z+c],[l.x+f,Y(c,f)+h(c),l.z+c],[l.x+f,Y(a,f)+h(a),l.z+a],[l.x+e,Y(a,e)+h(a),l.z+a],LAY.asfalto,cl)}}}}
 for(const l of BUR)if(dentro(l.x,l.z))decal(b,l.x,l.z,l.r*1.15,0,l.a);
 for(let k=0;k<9;k++){const v=r()<.5;let x,z;if(v&&oeste){x=SX[i-1]+(r()-.5)*2*(HX[i-1]-1.2);z=L.z0+r()*(L.z1-L.z0)}else if(norte){z=SZ[j-1]+(r()-.5)*2*(HZ[j-1]-1.2);x=L.x0+r()*(L.x1-L.x0)}else continue;if(!naPista(x,z)||!naPista(x+.9,z)||!naPista(x-.9,z))continue;const t=r();decal(b,x,z,t<.4?1+r()*.9:t<.6?.42:1.3+r(),t<.4?1:t<.6?2:3,t<.4?(r()-.5)*.1:r()*6.28)}
 yield;
 // calçada
 const ring=[[L.x0,L.z0,L.x1,L.z0+CAL],[L.x0,L.z1-CAL,L.x1,L.z1],[L.x0,L.z0+CAL,L.x0+CAL,L.z1-CAL],[L.x1-CAL,L.z0+CAL,L.x1,L.z1-CAL]];
 const av=j===3||j===4;const bx=i===0||i===6,bz=j===0||j===7;const usa=[j>0&&!bx,j<7&&!bx,i>0&&!bz,i<6&&!bz];
 ring.forEach((g,k)=>{if(!usa[k])return;const hz=k<2;const ehAv=(j===4&&k===0)||(j===3&&k===1);if(ehAv){faixa(b,...g,.15,LAY.portuguesa,[1,1,1]);return}
  let a=hz?g[0]:g[1];const f=hz?g[2]:g[3];while(a<f-.1){const w=Math.min(f-a,5+r()*7);const n=CALS[r()*CALS.length|0],c=.85+r()*.25;const e=f-a-w<3?f:a+w;faixa(b,hz?a:g[0],hz?g[1]:a,hz?e:g[2],hz?g[3]:e,.15,LAY[n],[c,c*.99,c*.96]);a=e}});
 if(usa[0])meio(b,L.x1,L.z0,L.x0,L.z0);if(usa[1])meio(b,L.x0,L.z1,L.x1,L.z1);if(usa[2])meio(b,L.x0,L.z0,L.x0,L.z1);if(usa[3])meio(b,L.x1,L.z1,L.x1,L.z0);
 if((j===0||j===7)&&i>0){const a=SX[i-1]-HX[i-1],c=SX[i-1]+HX[i-1];if(j){faixa(b,a,L.z0,c,L.z0+CAL,.15,LAY.concreto,[.95,.95,.92]);meio(b,c,L.z0,a,L.z0)}else{faixa(b,a,L.z1-CAL,c,L.z1,.15,LAY.concreto,[.95,.95,.92]);meio(b,a,L.z1,c,L.z1)}}
 if((i===0||i===6)&&j>0){const a=SZ[j-1]-HZ[j-1],c=SZ[j-1]+HZ[j-1];if(i){faixa(b,L.x0,a,L.x0+CAL,c,.15,LAY.concreto,[.95,.95,.92]);meio(b,L.x0,a,L.x0,c)}else{faixa(b,L.x1-CAL,a,L.x1,c,.15,LAY.concreto,[.95,.95,.92]);meio(b,L.x1,c,L.x1,a)}}
 yield;
 // miolo
 const mx0=L.x0+CAL,mx1=L.x1-CAL,mz0=L.z0+CAL,mz1=L.z1-CAL;
 if(q.tipo==='comum'){faixa(b,mx0,mz0,mx1,mz1,.0,LAY.terra,[.8,.8,.75],'predio');for(const l of q.lotes){lote(b,l);yield}
   for(let k=0;k<3;k++){const x=mx0+22+r()*Math.max(1,mx1-mx0-44),z=(mz0+mz1)/2+(r()-.5)*6;b.arv.push([x,H(x,z)-.1,z,.8+r()*.5,r()*6.28,r()<.5?0:1])}}
 else{const f=especiais[q.tipo];yield* f(b,q,L,r,mx0,mx1,mz0,mz1)}
 // árvores de calçada, postes, carros estacionados
 const pst=[],ptos=[];const livre=q.tipo!=='posto';
 const rua=(k,fix,dir,a0,a1,av)=>{// k:0 norte 1 sul 2 oeste 3 leste
  const p=[];const n=Math.max(2,Math.round((a1-a0)/29));for(let e=0;e<=n;e++){const a=a0+2.5+(a1-a0-5)*e/n;const x=k<2?a:fix,z=k<2?fix:a;const lam=(k<2?(k===1&&j===3||k===0&&j===4):(k===2&&i===3))?2:1;p.push(poste(b,x,z,dir,lam,e%3===1));b.col.push([x-.18,z-.18,x+.18,z+.18])}for(let e=0;e<p.length-1;e++)fios(b,p[e],p[e+1]);for(const q of p)ptos.push(q);return p};
 if(usa[1])rua(1,L.z1-.55,0,L.x0,L.x1);if(usa[2])rua(2,L.x0+.55,3,L.z0,L.z1);if(j===4&&!bx)rua(0,L.z0+.55,2,L.x0,L.x1);
  // ramais: do poste até o medidor ou a fachada de cada casa
 for(const a of b.ram){let m=null,md=26;for(const p of ptos){const d=Math.hypot(p[0]-a[0],p[2]-a[2]);if(d<md){md=d;m=p}}if(!m)continue;const n=5;for(const o of[0,.05]){let u=null;for(let q=0;q<=n;q++){const t=q/n,v=[m[0]+(a[0]-m[0])*t+o,m[1]-1.2+(a[1]-m[1]+1.2)*t-4*(.25+md*.012)*t*(1-t),m[2]+(a[2]-m[2])*t+o];if(u)b.fio.push(...u,...v);u=v}}}
 // mato no pé do meio-fio e do muro
 for(let k=0;k<70;k++){const e=r()*4|0;if(!usa[e])continue;const t=r();const dentro_=r()<.45?CAL-.1:.12;const x=e<2?L.x0+t*(L.x1-L.x0):e===2?L.x0+dentro_:L.x1-dentro_,z=e===0?L.z0+dentro_:e===1?L.z1-dentro_:L.z0+t*(L.z1-L.z0);b.frame(0,0,0,0);D.touca(b,x,H(x,z)+.13,z,.10+r()*.18,r,3,[.8,.95,.5])}
 const arvR=(k,a0,a1)=>{for(let a=a0+7+r()*6;a<a1-6;a+=10+r()*11){if(r()<.3)continue;const x=k<2?a:(k===2?L.x0+.95:L.x1-.95),z=k===0?L.z0+.95:k===1?L.z1-.95:a;if(Math.abs(((k<2?x-L.x0:z-L.z0)-2.5)%14.5)<1.6)continue;if(q.lotes.some(l=>l.nome&&Math.abs((k<2?l.cx-x:l.cz-z))<l.w*.5+1.2&&Math.abs(k<2?l.cz-z:l.cx-x)<6))continue;const s=.62+r()*.38;b.arv.push([x,H(x,z)+.12,z,s,r()*6.28,r()<.55?0:1]);b.col.push([x-.22,z-.22,x+.22,z+.22]);b.frame(x,H(x,z)+.15,z,0);b.q('chao',[-.5,.008,.5],[.5,.008,.5],[.5,.008,-.5],[-.5,.008,-.5],LAY.terra,[.8,.8,.8])}};
 if(livre){if(usa[0])arvR(0,L.x0,L.x1);if(usa[1])arvR(1,L.x0,L.x1);if(usa[2])arvR(2,L.z0,L.z1);if(usa[3])arvR(3,L.z0,L.z1)}
 const est=(k,a0,a1,p)=>{for(let a=a0+11+r()*8;a<a1-12;a+=6+r()*13){if(r()>p)continue;const o=1.02;const x=k===0||k===1?a:k===2?L.x0-o:L.x1+o,z=k===0?L.z0-o:k===1?L.z1+o:a;if(LOMB.some(l=>Math.hypot(l.x-x,l.z-z)<5))continue;const ang=k===0?Math.PI/2:k===1?-Math.PI/2:k===2?0:Math.PI;const m=r();b.carros.push([x,H(x,z),z,ang,m<.45?0:m<.75?1:2,r()*1e6|0]);b.col.push(k<2?[x-2.1,z-.86,x+2.1,z+.86]:[x-.86,z-2.1,x+.86,z+2.1])}};
 if(usa[0]&&j!==4)est(0,L.x0,L.x1,.45);if(usa[1]&&j!==3)est(1,L.x0,L.x1,.45);if(usa[2]&&i!==3)est(2,L.z0,L.z1,.4);if(usa[3]&&i!==2)est(3,L.z0,L.z1,.4);
 if(i>0&&j>0)placaRua(b,L.x0+.8,L.z0+.8,i-1,j-1);
 if(j===4&&i>0&&i<6)ponto(b,L.x0+30,L.z0+1.4,2);if(j===3&&i>0&&i<6)ponto(b,L.x1-30,L.z1-1.4,0);
 if(r()<.5&&usa[2]&&usa[1])orelhao(b,L.x0+1,L.z1-9,3);
 for(const l of q.lotes)if(l.nome&&r()<.8&&LOJAS[l.loja][1]!=='loja'||l.nome&&r()<.25){const n=1+(r()*3|0);for(let k=0;k<n;k++){const x=l.cx+l.nx*(CAL+.95)+l.nz*(k*1.0-2.2),z=l.cz+l.nz*(CAL+.95)-l.nx*(k*1.0-2.2);b.motos.push([x,H(x,z),z,Math.atan2(l.nx,l.nz)+Math.PI+.35,r()*3|0])}}
 yield;
}
const especiais={
 *posto(b,q,L,r,x0,x1,z0,z1){const LL=LAY;faixa(b,x0,z0,x1,z1,.15,LL.concreto,[.95,.95,.93]);const px=L.x1-22;
  // lotes no lado oeste + sul
  for(const l of posLotes(q,x0,x1,z0,z1,'posto')){lote(b,l);yield}
  b.frame(px-11,.15,z0+1,2);// frente norte: X local = -x
  const ox=px+11,oz=z0+2;b.frame(ox,.15,oz,2);const W=22,D=13;const v=cor('#0f7a43');b.box('predio',0,5.1,-D,W,5.95,0,LL.liso,[.88,.88,.86],'fblrtu');b.box('fino',-.03,5.35,-D-.03,W+.03,5.7,.03,LL.liso,v,'fblr');b.placa(W/2-4,5.16,W/2+4,5.88,.05,PL.cel[26],1);
  for(const x of[4,W-4])for(const z of[-3.5,-D+3.5]){b.box('predio',x-.22,0,z-.22,x+.22,5.1,z+.22,LL.liso,[.85,.85,.83]);b.box('fino',x-.24,0,z-.24,x+.24,1.1,z+.24,LL.liso,v);b.colL(x-.3,z-.3,x+.3,z+.3)}
  for(let x=2.5;x<W;x+=4.2)for(const z of[-3.2,-6.6,-10])b.q('luz',[x-.6,5.08,z-.3],[x+.6,5.08,z-.3],[x+.6,5.08,z+.3],[x-.6,5.08,z+.3],0,[1,1,1]);
  for(const x of[7.5,14.5]){b.box('predio',x-2.2,0,-6.95,x+2.2,.16,-6.05,LL.concreto,[1.05,1.03,.9]);for(const e of[-1.1,1.1]){const p=b.w(x+e,.16,-6.5);b.bombas.push([p[0],p[1],p[2],0])}b.colL(x-2.2,-7,x+2.2,-6)}
  b.lz(W/2,-5,16,[1,1,.95],1.1);b.lz(W/2,-9,14,[1,1,.95],.8);
  // loja de conveniência
  b.frame(ox,.15,z0+24,2);b.par=[LL.reboco,[.9,.9,.88]];b.parede(0,W,0,4,0,[[1,0,W-1,3]],LL.reboco,[.9,.9,.88]);b.q('vidro',[1,0,-.1],[W-1,0,-.1],[W-1,3,-.1],[1,3,-.1],0,[.42,1,1],[[0,0],[6,0],[6,1],[0,1]]);for(let x=1;x<W;x+=2)b.box('fino',x-.03,0,-.1,x+.03,3,0,LL.liso,[.3,.3,.32]);b.box('predio',0,0,-9,W,4,-.12,LL.reboco,[.88,.88,.86],'blrt');b.box('fino',0,3.1,0,W,3.8,.1,LL.liso,v);b.placa(W/2-3,3.15,W/2+3,3.75,.12,PL.ex.anu3,.9);b.colL(0,-9,W,.1);b.lz(W/2,1.5,9,[1,.97,.9],.8);yield},
 *mercado(b,q,L,r,x0,x1,z0,z1){const LL=LAY;faixa(b,x0,z0,x1,z1,.15,LL.paver,[1,1,1]);
  // frente para a avenida (sul), estacionamento
  b.frame(x0+2,.15,z1-22,0);const W=x1-x0-4,D=(z1-22)-z0-1,h=8,v=cor('#12803c');b.par=[LL.reboco,[.93,.92,.88]];b.parede(0,W,-.5,h,0,[[W*.2,0,W*.8,3.6]],LL.reboco,[.93,.92,.88]);b.q('vidro',[W*.2,0,-.2],[W*.8,0,-.2],[W*.8,3.6,-.2],[W*.2,3.6,-.2],0,[.3,1,1],[[0,0],[12,0],[12,1],[0,1]]);for(let x=W*.2;x<=W*.8;x+=2.2)b.box('fino',x-.04,0,-.2,x+.04,3.6,-.08,LL.liso,[.3,.3,.3]);
  b.box('predio',0,4.6,0,W,6.6,.35,LL.liso,v,'flrtu');b.placa(W/2-11,4.75,W/2+11,6.45,.37,PL.cel[25],1);b.q('predio',[0,-.5,-D],[0,-.5,0],[0,h,0],[0,h,-D],LL.reboco2,[.85,.84,.8]);b.q('predio',[W,-.5,0],[W,-.5,-D],[W,h,-D],[W,h,0],LL.reboco2,[.85,.84,.8]);b.q('predio',[W,-.5,-D],[0,-.5,-D],[0,h,-D],[W,h,-D],LL.reboco2,[.85,.84,.8]);b.q('predio',[0,h,0],[W,h,0],[W,h,-D],[0,h,-D],LL.zinco,[.9,.9,.9]);b.colL(0,-D,W,.35);b.box('predio',W*.2,3.75,0,W*.8,4,2.6,LL.concreto,[.8,.8,.8],'flrtu');
  for(let k=0;k<5;k++)b.lz(W*(.2+k*.15),2,8,[.95,1,.95],.75);
  b.frame(0,0,0,0);for(let x=x0+6;x<x1-6;x+=2.8){b.q('tinta',[x-.05,.17,z1-6],[x+.05,.17,z1-6],[x+.05,.17,z1-11],[x-.05,.17,z1-11],0,BRA);if(r()<.55){b.carros.push([x+1.4,.15,z1-8.5,r()<.5?0:Math.PI,r()*3|0,r()*1e6|0]);b.col.push([x+.55,z1-10.6,x+2.25,z1-6.4])}}yield},
 *praca(b,q,L,r,x0,x1,z0,z1){const LL=LAY,cx=(x0+x1)/2,cz=(z0+z1)/2;faixa(b,x0,z0,x1,z1,.15,LL.grama,[.85,1,.72]);b.frame(0,0,0,0);
  const cam=(a,c,d,e,l='portuguesa')=>b.q('chao',[a,.165,e],[d,.165,e],[d,.165,c],[a,.165,c],LL[l],BR);cam(x0,cz-2.2,x1,cz+2.2);cam(cx-2.2,z0,cx+2.2,cz-2.2);cam(cx-2.2,cz+2.2,cx+2.2,z1);
  // coreto
  b.frame(cx,.15,cz,0);b.cil('predio',0,0,0,.8,4.6,4.6,12,LL.pedra,[1.6,1.5,1.4]);for(let k=0;k<8;k++){const a=k/8*6.283;b.cil('predio',Math.cos(a)*4,Math.sin(a)*4,.8,3.8,.11,.09,8,LL.liso,[.85,.85,.82]);const a2=(k+1)/8*6.283;b.barra('fino',[Math.cos(a)*4,1.75,Math.sin(a)*4],[Math.cos(a2)*4,1.75,Math.sin(a2)*4],.04,LL.liso,[.85,.85,.82])}b.cil('predio',0,0,3.8,3.95,4.9,4.9,12,LL.liso,[.8,.8,.78],false);b.cil('predio',0,0,3.95,6,4.9,.3,12,LL.telha,[1,.95,.9]);b.col.push([cx-4,cz-4,cx+4,cz+4]);b.lz(0,0,9,[1,.85,.6],.9);
  for(let k=0;k<20;k++){const x=x0+4+r()*(x1-x0-8),z=z0+4+r()*(z1-z0-8);if(Math.abs(x-cx)<5||Math.abs(z-cz)<5)continue;b.arv.push([x,.1,z,.8+r()*.55,r()*6.28,r()<.5?0:1]);b.col.push([x-.25,z-.25,x+.25,z+.25])}
  for(let k=0;k<6;k++){banco(b,x0+10+k*13.5,cz-2.7,0);banco(b,x0+10+k*13.5,cz+2.7,2)}for(const s of[-1,1])for(let k=0;k<3;k++){const x=cx+s*(14+k*12);const p=poste(b,x,cz+3.4,0,true)}
  // quiosque
  b.frame(x0+16,.15,z0+9,2);b.par=[LL.reboco,cor('#e3c44f')];b.box('predio',-2,0,-2,2,1.1,1,LL.azulejo,[.9,.7,.25]);b.box('predio',-2,1.1,-2,2,2.6,-1.8,LL.liso,[.8,.6,.2]);b.box('fino',-2.4,2.6,-2.3,2.4,2.8,1.8,LL.liso,cor('#c22a1f'));b.placa(-2,2.62,2,2.98,1.85,PL.cel[1],1);b.colL(-2,-2,2,1);b.lz(0,1.6,5,[1,.85,.6],.9);yield},
 *cond(b,q,L,r,x0,x1,z0,z1){const LL=LAY;const sul=q.j===3;faixa(b,x0,z0,x1,z1,.15,LL.grama,[.8,.95,.7]);const W=x1-x0,D=z1-z0;b.frame(sul?x0:x1,.15,sul?z1:z0,sul?0:2);const c=[.86,.83,.74];b.par=[LL.reboco,c];
  muroF(b,W,2.7,LL.pedra,[1.7,1.6,1.45],[[W/2-5,W/2+5.2]]);b.colL(0,-.2,W/2-5,.1);b.colL(W/2+5.2,-.2,W,.1);b.colL(0,-D,W,-14);
  b.box('predio',W/2+1.4,0,-3.2,W/2+4.6,3,-.2,LL.reboco,c);b.box('fino',W/2+1,3,-3.6,W/2+5,3.2,.4,LL.liso,[.2,.24,.22]);b.janela(W/2+2,1,2,1.2,-.19,{p:.02,tipo:1,s:.3});portao(b,W/2-4.9,W/2+1,2.4,[.12,.14,.13],0);b.colL(W/2-5,-3.2,W/2+5,.1);b.placa(W/2-5+.1,2.85,W/2+1,3.3,.0,PL.cel[28],.9);b.lz(W/2,1,8,[1,.88,.7],.8);
  b.q('chao',[W/2-4.9,.02,0],[W/2+1,.02,0],[W/2+1,.02,-16],[W/2-4.9,.02,-16],LL.paver,BR);
  for(const[tx,s]of[[W*.10,1],[W*.58,2]]){const w=W*.32,zf=-15,d=15,n=9+(r()*4|0),H1=2.95;const cc=s===1?[.88,.85,.78]:[.80,.84,.84],c2=s===1?cor('#a3553a'):cor('#3f5f73');for(let a=0;a<n;a++){const y=a*H1;const js=[];const k=4,pj=w/k;for(let e=0;e<k;e++)js.push(e%2===0?[tx+e*pj+.3,y+.05,pj-.6,2.3,1]:[tx+e*pj+pj*.25,y+1,pj*.5,1.2,0]);b.parede(tx,tx+w,y,y+H1,zf,js.map(j=>[j[0],j[1],j[0]+j[2],j[1]+j[3]]),LL.reboco,cc);for(const j of js){b.janela(j[0],j[1],j[2],j[3],zf,{s:r(),peitoril:0,ar:!j[4]&&r()<.3,par:cc});if(j[4]&&a){b.box('predio',j[0]-.2,y-.14,zf,j[0]+j[2]+.2,y,zf+1.3,LL.concreto,[.9,.9,.88],'flrtu');b.par=[LL.reboco,c2];balaustre(b,j[0]-.2,j[0]+j[2]+.2,y,zf+1.25,c2,a%2?2:2)}}
    for(const sx of[tx,tx+w]){const js2=[[zf-d*.35,y+1,1.2,1.2],[zf-d*.75,y+1,1.2,1.2]];const L_=sx===tx;b.q('predio',L_?[sx,y,zf-d]:[sx,y,zf],L_?[sx,y,zf]:[sx,y,zf-d],L_?[sx,y+H1,zf]:[sx,y+H1,zf-d],L_?[sx,y+H1,zf-d]:[sx,y+H1,zf],LL.reboco,cc);for(const j of js2){const e=L_?-.02:.02;const a1=j[0]-j[2]/2,a2=j[0]+j[2]/2;b.q('vidro',L_?[sx+e,j[1],a1]:[sx+e,j[1],a2],L_?[sx+e,j[1],a2]:[sx+e,j[1],a1],L_?[sx+e,j[1]+j[3],a2]:[sx+e,j[1]+j[3],a1],L_?[sx+e,j[1]+j[3],a1]:[sx+e,j[1]+j[3],a2],0,[r(),0,.8],[[0,0],[1,0],[1,1],[0,1]])}}
    b.q('predio',[tx+w,y,zf-d],[tx,y,zf-d],[tx,y+H1,zf-d],[tx+w,y+H1,zf-d],LL.reboco,cc)}
   const y=n*H1;b.q('predio',[tx,y,zf],[tx+w,y,zf],[tx+w,y,zf-d],[tx,y,zf-d],LL.concreto,[.8,.8,.78]);b.box('predio',tx,y,zf-.2,tx+w,y+1.1,zf,LL.reboco,c2);b.box('predio',tx+w*.3,y,zf-10,tx+w*.7,y+4,zf-5,LL.reboco,cc);yield}
  for(let k=0;k<7;k++)b.arv.push([x0+6+r()*(W-12),.1,sul?z1-4-r()*7:z0+4+r()*7,.6+r()*.4,r()*6.28,r()<.5?0:1])}
};
// lotes comuns ao redor do posto (gerados uma vez)
function posLotes(q,x0,x1,z0,z1){if(q.extra)return q.extra;const r=rng(321);const out=[];const mk=(dir,a0,a1,fix,d,rua)=>{let a=a0;while(a<a1-4){let w=9+r()*4;if(a1-a-w<6)w=a1-a;const[nx,nz]=DN[dir],X=[nz,-nx],s=X[0]+X[1],a_=s>0?a:a+w;const l={id:-2,q,ox:X[0]?a_:fix,oz:X[0]?fix:a_,dir,w,d,tipo:r()<.5?'loja':'casa',loja:null,num:0,rua,seed:r()*1e9|0,cx:X[0]?a+w/2:fix,cz:X[0]?fix:a+w/2,nx,nz,h0:0};out.push(l);a+=w}};mk(2,x0,x1-38,z0,18,'');mk(0,x0,x1,z1,18,'');return q.extra=out}

// ---------- materiais auxiliares ----------
export function matAux(pl,dec,decN,folhaT){
 const placa=remendar(new T.MeshStandardMaterial({map:pl,roughness:.5,vertexColors:true}),{key:'placa',def:{POROSO:'.1'},frag:'totalEmissiveRadiance+=diffuseColor.rgb*vColor.r*uNoite*1.1;'});
 placa.onBeforeCompile=(o=>s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','')})(placa.onBeforeCompile);
 const tin=remendar(new T.MeshStandardMaterial({vertexColors:true,roughness:.75,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{key:'tinta',def:{POROSO:'.35'}});
 tin.onBeforeCompile=(o=>s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','{float g=texture2D(uRuido,vW.xz*.21).b*.55+texture2D(uRuido,vW.xz*1.3).g*.45;float w2=texture2D(uRuido,vW.xz*.9).b;diffuseColor.a*=mix(.10,.86,smoothstep(.30,.52,g*.6+w2*.4));diffuseColor.rgb*=.58+.42*g;}')})(tin.onBeforeCompile);
 const de=remendar(new T.MeshStandardMaterial({map:dec,normalMap:decN,normalScale:new T.Vector2(1.6,1.6),roughness:.92,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),{key:'decal',def:{POROSO:'.8'}});
 const luz=new T.MeshBasicMaterial({vertexColors:true});remendar(luz,{key:'luz',def:{SEMMOLHAR:''}});luz.onBeforeCompile=(o=>s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=diffuseColor.rgb*(.55+uNoite*5.5);\n#include <opaque_fragment>')})(luz.onBeforeCompile);
 const fio=new T.LineBasicMaterial({color:0x0b0b0c});remendar(fio,{key:'fio',def:{SEMMOLHAR:''}});
 const longe=remendar(new T.MeshStandardMaterial({vertexColors:true,roughness:1}),{key:'longe',def:{ARR:'',RELEVO:'1.',POROSO:'.5'},frag:`if(abs(vWN.y)<.4){vec2 w=vec2(abs(vWN.x)>.5?vW.z:vW.x,vW.y);vec2 ce=floor(w/vec2(3.1,2.9)),f=fract(w/vec2(3.1,2.9));float m=step(.28,f.x)*step(f.x,.72)*step(.34,f.y)*step(f.y,.76);float h=fract(sin(dot(ce,vec2(12.9,78.2)))*43758.5);reflectedLight.directDiffuse*=1.-.85*m;reflectedLight.indirectDiffuse*=1.-.8*m;totalEmissiveRadiance+=mix(vec3(1.,.7,.4),vec3(.8,.9,1.),step(.65,fract(h*9.)))*m*step(h,uOcup)*uNoite*.7;}`});
 return{placa,tinta:tin,decal:de,luz,fio,longe,mato:remendar(new T.MeshStandardMaterial({map:folhaT,vertexColors:true,alphaTest:.36,side:T.DoubleSide,roughness:.7}),{key:'mato',def:{POROSO:'.35'}})};
}
