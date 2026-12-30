// Trânsito: carros, ônibus e motoboys que respeitam faixa, semáforo, cruzamento, lombada e o jogador.
import {geoNPC} from './mochila.js';
import * as T from 'three';
import {matModelo,remendar} from './core.js';
import {SX,SZ,HX,HZ,H,LOMB,sinal,semNo,LIM} from './city.js';
import {PC} from './modelos.js';
const D=[[1,0],[0,1],[-1,0],[0,-1]];// 0 leste 1 sul 2 oeste 3 norte
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const faixas=(dir,k)=>{const h=dir%2?HX[k]:HZ[k];return h>9?[3.35,7.05]:h>6?[1.95,5.35]:[1.32]};
const pos=(dir,i,j,off)=>dir===0?[0,SZ[j]+off]:dir===2?[0,SZ[j]-off]:dir===1?[SX[i]-off,0]:[SX[i]+off,0];
export class Trafego{
 constructor(scene,M,Q,assados){this.scene=scene;this.M=M;this.Q=Q;this.c=[];this.mats={};this.no={};this.ass=assados;this.t=0;this.buz=[]}
 mat(k,cor){const c=k+cor;return this.mats[c]||(this.mats[c]=matModelo(this.M.carro[k].src,{pint:k!==3,cor,rug:.24}))}
 // aresta: do nó (i,j) indo em dir até o próximo
 linha(i,j,dir,f){const ni=i+D[dir][0],nj=j+D[dir][1];if(ni<0||ni>5||nj<0||nj>6)return null;const k=dir%2?i:j,of=faixas(dir,k)[f]??faixas(dir,k)[0];const p=pos(dir,i,j,of);const r0=dir%2?HZ[j]:HX[i],r1=dir%2?HZ[nj]:HX[ni];const ini=r0+1,fim=r1+5.2;let a,b;
  if(dir===0){a=[SX[i]+ini,p[1]];b=[SX[ni]-fim,p[1]]}else if(dir===2){a=[SX[i]-ini,p[1]];b=[SX[ni]+fim,p[1]]}else if(dir===1){a=[p[0],SZ[j]+ini];b=[p[0],SZ[nj]-fim]}else{a=[p[0],SZ[j]-ini];b=[p[0],SZ[nj]+fim]}
  return{t:0,a,b,len:Math.hypot(b[0]-a[0],b[1]-a[1]),ni,nj,dir,f}}
 curva(s,nd,f2){const p=this.linha(s.ni,s.nj,nd,f2);if(!p)return null;const a=s.b,b=p.a;let m;if(nd===s.dir)m=[(a[0]+b[0])/2,(a[1]+b[1])/2];else m=s.dir%2?[a[0],b[1]]:[b[0],a[1]];const len=nd===s.dir?Math.hypot(b[0]-a[0],b[1]-a[1]):(Math.hypot(m[0]-a[0],m[1]-a[1])+Math.hypot(b[0]-m[0],b[1]-m[1]))*.88;return{t:1,a,m,b,len,prox:p,dir:s.dir,nd}}
 escolhe(c){const s=c.s;const op=[];for(const nd of[s.dir,(s.dir+1)%4,(s.dir+3)%4]){const n=faixas(nd,nd%2?s.ni:s.nj).length;const dirt=nd===(s.dir+1)%4;if(nd!==s.dir&&n){}const f=dirt?n-1:nd===s.dir?Math.min(s.f,n-1):0;if(nd!==s.dir&&s.f===0&&dirt&&faixas(s.dir,s.dir%2?s.ni:s.nj).length>1)continue;const q=this.curva(s,nd,f);if(q)op.push([q,nd===s.dir?3:1])}
  if(!op.length){for(const nd of[(s.dir+1)%4,(s.dir+3)%4]){const q=this.curva(s,nd,0);if(q)op.push([q,1])}}let t=op.reduce((a,b)=>a+b[1],0)*Math.random();for(const o of op){t-=o[1];if(t<=0)return o[0]}return op[0][0]}
 xy(s,d){if(!s.t){const t=d/s.len;return[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t]}const t=cl(d/s.len,0,1),u=1-t;return[u*u*s.a[0]+2*u*t*s.m[0]+t*t*s.b[0],u*u*s.a[1]+2*u*t*s.m[1]+t*t*s.b[1]]}
 cria(px,pz,longe=70){for(let n=0;n<14;n++){let i=Math.random()*6|0,j=Math.random()*7|0,dir=Math.random()*4|0;const w=Math.random();if(w<.42){j=3;dir=Math.random()<.5?0:2}else if(w<.62){i=2;dir=Math.random()<.5?1:3}const k=dir%2?i:j;const fs=faixas(dir,k);const s=this.linha(i,j,dir,Math.random()*fs.length|0);if(!s)continue;const d=Math.random()*(s.len-8)+2;const p=this.xy(s,d);const q=Math.hypot(p[0]-px,p[1]-pz);if(q<longe||q>this.Q.dist*.95)continue;if(this.c.some(c=>Math.hypot(c.x-p[0],c.z-p[1])<13))continue;
   const av=fs.length>1;let tipo=Math.random();let k2;if(av&&tipo<.13&&this.c.filter(c=>c.k===3).length<3)k2=3;else if(tipo<.38)k2=4;else k2=tipo<.62?0:tipo<.85?1:2;
   const c={s,d,k:k2,v:5,x:p[0],z:p[1],yaw:Math.atan2(D[dir][0],D[dir][1]),ex:0,agr:.85+Math.random()*.35,freio:0,seta:0,giro:0,buz:0,parou:0,lean:0,des:0};
   if(k2===4){const a=this.ass[Math.random()*this.ass.length|0];c.L=2;c.W=.75;c.H=1.6;c.moto=true;c.agr*=1.2;const g=new T.Group;const m=new T.Mesh(a.moto,a.matM),r=new T.Mesh(a.pil,a.matP),b=new T.Mesh(geoNPC(),a.matB);b.position.copy(a.bp);b.quaternion.copy(a.bq);for(const o of[m,r,b]){o.castShadow=true;g.add(o)}c.g=g;c.incl=new T.Group;c.incl.add(g);const g2=new T.Group;g2.add(c.incl);c.g=g2}
   else{const m=this.M.carro[k2];c.L=m.L;c.W=m.W;c.H=m.H;const mt=this.mat(k2,PC[Math.random()*PC.length|0]);const g=new T.Group;const perto=new T.Group;const co=new T.Mesh(m.corpo,mt);co.castShadow=co.receiveShadow=true;perto.add(co);c.rod=[];for(const w of['r_de','r_dd','r_te','r_td']){const r=new T.Mesh(m[w],mt);r.position.copy(m[w+'P']);r.castShadow=true;const e=new T.Group;e.position.copy(r.position);r.position.set(0,0,0);e.add(r);perto.add(e);c.rod.push(e)}const l1=new T.Mesh(m.lod1,mt),l2=new T.Mesh(m.lod2,mt);l1.castShadow=true;g.add(perto,l1,l2);c.lods=[perto,l1,l2];c.g=g;c.m=m}
   this.scene.add(c.g);this.c.push(c);return true}return false}
 livre(c,s,axis){const k=s.ni+','+s.nj;for(const o of this.c){if(o===c)continue;if(o.s.t&&o.s.k===k){if(o.s.dir===s.dir&&!o.ns)continue;if((o.s.dir+2)%4===s.dir&&o.s.nd===o.s.dir&&c.ns&&c.ns.nd===s.dir)continue;return false}}return true}
 passo(dt,J,peds){this.t+=dt;const px=J.x,pz=J.z;const alvo=this.Q.carros;if(this.c.length<alvo&&Math.random()<.25)this.cria(px,pz,this.c.length<alvo*.6?55:85);this.buz.length=0;
  for(let q=this.c.length-1;q>=0;q--){const c=this.c[q];const dj=Math.hypot(c.x-px,c.z-pz);if(dj>this.Q.dist+25){this.scene.remove(c.g);this.c.splice(q,1);continue}
   const s=c.s;let vm=(s.t?(s.nd===s.dir?9:4.6):(faixas(s.dir,s.dir%2?s.ni:s.nj).length>1?12.5:8.2))*c.agr;if(c.k===3)vm*=.75;let lim=vm;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
   // obstáculos à frente
   const ve=(ox,oz,ov,raio,folga)=>{const dx=ox-c.x,dz=oz-c.z;const f=dx*fx+dz*fz;if(f<=0||f>30)return;const l=Math.abs(dx*fz-dz*fx);if(l>raio)return;const g=f-c.L/2-folga;const vv=g<=0?0:Math.sqrt(2*3.4*g)+Math.max(0,ov)*.85;if(vv<lim){lim=vv;return true}};
   for(const o of this.c)if(o!==c&&Math.abs(o.x-c.x)<32&&Math.abs(o.z-c.z)<32){const pr=Math.cos(o.yaw-c.yaw);if(pr<-.35||s.t&&pr<.55||c.fant>0)continue;if(!s.t&&o.s.t&&pr<.5&&s.len-c.d>7)continue;ve(o.x,o.z,o.v*Math.max(0,pr),(c.W+o.W)/2+(c.moto?.12:.28),o.L/2+1.1)}
   if(dj<32){const pr=Math.cos(J.yaw-c.yaw);const b=ve(px,pz,J.v*Math.max(0,pr),c.W/2+.62,J.aPe?.8:1.7);if(b&&lim<.5&&!J.aPe){c.buz+=dt;if(c.buz>3.5+Math.random()*4){c.buz=0;this.buz.push([c.x,c.z,c.k])}}else c.buz=Math.max(0,c.buz-dt)}
   if(J.moto&&Math.abs(J.moto.x-c.x)<30&&Math.abs(J.moto.z-c.z)<30)ve(J.moto.x,J.moto.z,0,c.W/2+.5,1.6);if(dj<70)for(const p of peds)if(p.rua&&Math.abs(p.x-c.x)<20&&Math.abs(p.z-c.z)<20)ve(p.x,p.z,0,c.W/2+.9,1.6);
   // parada: semáforo ou preferência
   if(!s.t){const r=s.len-c.d;if(!c.ns&&r<30){c.ns=this.escolhe(c);c.ns.k=s.ni+','+s.nj;const g=(c.ns.nd-s.dir+4)%4;c.seta=g===1?1:g===3?-1:0}
     if(r<42){let pare=false;if(semNo(s.ni,s.nj)){const e=s.dir%2,v=sinal(s.ni,s.nj,e,this.t);pare=v===2||(v===1&&r>c.v*c.v/7);if(!pare&&r<4)pare=!(c.fant>0)&&!this.livre(c,s)}else if(r<14){pare=!(c.fant>0)&&!this.livre(c,s)||(c.parou<.35);if(c.v<.6&&r<3.2)c.parou+=dt;if(!pare&&dj<14&&!J.aPe&&J.v>2){const cx=SX[s.ni]-px,cz=SZ[s.nj]-pz;if(Math.hypot(cx,cz)<13)pare=true}}
      if(pare)lim=Math.min(lim,Math.sqrt(Math.max(0,2*3.2*(r-.6))))}
     for(const l of LOMB)if((l.e==='x')===(s.dir%2===0)){const g=(l.x-c.x)*fx+(l.z-c.z)*fz;if(g>-2&&g<16&&Math.abs((l.x-c.x)*fz-(l.z-c.z)*fx)<6)lim=Math.min(lim,Math.sqrt(9+2*2.6*Math.max(0,g)))}}
   c.fant=Math.max(0,(c.fant||0)-dt);c.pres=c.v<.25&&!(!s.t&&semNo(s.ni,s.nj)&&s.len-c.d<40)?(c.pres||0)+dt:0;if(c.pres>9&&dj>12){c.pres=0;c.fant=2.5}const a=cl((lim-c.v)*2.2,-7.5,c.moto?3.4:2.1);c.v=Math.max(0,c.v+a*dt);c.freio=a<-.6||c.v<.15?1:0;c.d+=c.v*dt;
   if(c.d>=s.len){c.d-=s.len;if(!s.t){c.s=c.ns||this.escolhe(c);c.s.k=s.ni+','+s.nj;c.ns=null;c.parou=0}else{c.s=s.prox;c.seta=0}}
   const p=this.xy(c.s,c.d),p2=this.xy(c.s,Math.min(c.s.len,c.d+.6)),p0=this.xy(c.s,Math.max(0,c.d-.3));let yw=Math.atan2(p2[0]-p0[0],p2[1]-p0[1]);let dy=Math.atan2(Math.sin(yw-c.yaw),Math.cos(yw-c.yaw));const y0=c.yaw;c.yaw+=dy*Math.min(1,dt*9);
   // motoboy usa o corredor
   if(c.moto){const av=!c.s.t&&faixas(c.s.dir,c.s.dir%2?c.s.ni:c.s.nj).length>1;const al=av?(c.s.f?-1.85:1.85):.55;c.des+=(al-c.des)*Math.min(1,dt*.9)}else c.des=0;
   const fx2=Math.sin(c.yaw),fz2=Math.cos(c.yaw);c.x=p[0]-fz2*c.des;c.z=p[1]+fx2*c.des;c.giro+=c.v*dt/(c.m?c.m.r:.31);const w=Math.atan2(Math.sin(c.yaw-y0),Math.cos(c.yaw-y0))/Math.max(dt,.001);
   const y=H(c.x,c.z),e=c.L*.35,pi=Math.atan2(H(c.x+fx2*e,c.z+fz2*e)-H(c.x-fx2*e,c.z-fz2*e),2*e);c.y=y;let lo=0;for(const l of LOMB){const g=l.e==='x'?Math.abs(l.x-c.x):Math.abs(l.z-c.z),o=l.e==='x'?Math.abs(l.z-c.z):Math.abs(l.x-c.x);if(g<2.6&&o<6)lo=.07*Math.cos(g/2.6*Math.PI/2)}
   c.g.position.set(c.x,y+lo,c.z);c.g.rotation.set(-pi-a*.006,c.yaw,0,'YXZ');if(c.moto){c.lean+=(Math.atan(-w*c.v/9.81)-c.lean)*Math.min(1,dt*5);c.incl.rotation.z=c.lean}
   if(c.lods){const n=dj<34?0:dj<85?1:2;c.lods.forEach((o,i)=>o.visible=i===n);if(!n){const st=cl(w*2.6/Math.max(c.v,1.5),-.55,.55);c.rod.forEach((r,i)=>{r.rotation.y=i<2?st:0;r.children[0].rotation.x=c.giro});c.lods[0].rotation.z=cl(w*c.v*.004,-.03,.03)}}}}
 luzes(ml,mu,n,t,fr){for(const c of this.c){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),L=c.L/2,W=c.W*.36,y=c.y+(c.moto?.86:c.k===3?.75:.68);const pi=(t*1.35%1)<.5,kf=fr(c.x,c.z,fx,fz),kt=.25+.75*fr(c.x,c.z,-fx,-fz);
   if(n>.15){if(c.moto){ml.add(c.x+fx*L,c.z+fz*L,17,.9*n,.88*n,.78*n,c.yaw,5);mu.hAdd(c.x+fx*L*.85,y,c.z+fz*L*.85,.42,1.7*n*kf,1.6*n*kf,1.35*n*kf);mu.hAdd(c.x-fx*L,y-.05,c.z-fz*L,.22,(1+c.freio*2.6)*n*kt,.05,.03)}
    else{ml.add(c.x+fx*L,c.z+fz*L,21,1.25*n,1.2*n,1.02*n,c.yaw,7.5);for(const s of[-1,1]){const rx=fz*W*s,rz=-fx*W*s;mu.hAdd(c.x+fx*L*.97+rx,y,c.z+fz*L*.97+rz,.5,1.9*n*kf,1.8*n*kf,1.5*n*kf);mu.hAdd(c.x-fx*L+rx,y+.12,c.z-fz*L+rz,.30,(.8+c.freio*2.4)*n*kt,.05,.03)}ml.add(c.x-fx*(L+.6),c.z-fz*(L+.6),2.4+c.freio,.20*n*(1+c.freio),.012,.008)}}
   else if(c.freio)for(const s of c.moto?[0]:[-1,1])mu.hAdd(c.x-fx*L+fz*W*s,y+.12,c.z-fz*L-fx*W*s,.2,1.5,.08,.05);
   if(c.seta&&pi&&!c.moto)for(const e of[-1,1]){const s=-c.seta;mu.hAdd(c.x+fx*L*.95*e+fz*W*1.15*s,y+.05,c.z+fz*L*.95*e-fx*W*1.15*s,.24,2.2,1.05,.1)}}}
 cols(x,z,f){for(const c of this.c){if(Math.abs(c.x-x)>9||Math.abs(c.z-z)>9)continue;const s=Math.abs(Math.sin(c.yaw)),k=Math.abs(Math.cos(c.yaw));const ex=s*c.L/2+k*c.W/2,ez=k*c.L/2+s*c.W/2;f([c.x-ex,c.z-ez,c.x+ex,c.z+ez],c)}}
}
