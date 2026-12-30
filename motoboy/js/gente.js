// Pedestres, atendentes e clientes com esqueleto e comportamentos.
import * as T from 'three';
import {Boneco,redireciona,noLugar} from './rider.js';
import {remendar} from './core.js';
import {quadra,limites,H,SX,SZ,HX,HZ,sinal,semNo,piso} from './city.js';
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
export class Gente{
 constructor(scene,M,Q){this.scene=scene;this.M=M;this.Q=Q;this.p=[];this.fix=[];this.tip=[]}
 prepara(){this.M.ped.forEach((g,i)=>{const b=new Boneco(g.scene);const cs={};for(const n of['idle','walk','chat','phone','give'])cs[n]=redireciona(this.M.clip[n].clip,this.M.clip[n].raiz,b);let m;g.scene.traverse(o=>{if(o.isMesh)m=o});const mat=remendar(new T.MeshStandardMaterial({map:m.material.map,normalMap:m.material.normalMap,roughness:.86}),{key:'ped',def:{POROSO:'.3'}});this.tip[i]={g,cs,mat,esc:[.93,.95,.90,.89,.93,.89,.91,.94,.87,.90][i]}})}
 cria(t,x,z,yaw){const T_=this.tip[t%this.tip.length];if(!T_)return null;const b=new Boneco(T_.g.scene,()=>T_.mat);const g=b.g;g.scale.setScalar(T_.esc*(.98+Math.random()*.04));const p={g,b,x,z,yaw,t,mix:new T.AnimationMixer(g),ac:{},at:null,v:0,vm:1.05+Math.random()*.45,est:'anda',tE:0,rua:false,acc:Math.random()*.1,y:0};for(const n in T_.cs)p.ac[n]=p.mix.clipAction(T_.cs[n]);this.toca(p,'idle',0);p.mix.setTime(Math.random()*3);this.scene.add(g);return p}
 toca(p,n,f=.3){if(p.at===n)return;const a=p.ac[n];if(!a)return;a.reset().fadeIn(f).play();if(p.at)p.ac[p.at].fadeOut(f);p.at=n}
 // volta da quadra: posição ao longo do anel
 anel(i,j,o){const L=limites(i,j);return[[L.x0+o,L.z0+o],[L.x1-o,L.z0+o],[L.x1-o,L.z1-o],[L.x0+o,L.z1-o]]}
 nova(px,pz,longe){for(let n=0;n<16;n++){const i=1+(Math.random()*5|0),j=1+(Math.random()*6|0),o=1.55+Math.random()*1.1;const A=this.anel(i,j,o);const k=Math.random()*4|0,sen=Math.random()<.5?1:-1;const a=A[k],b=A[(k+sen+4)%4];const t=.08+Math.random()*.84;const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;const d=Math.hypot(x-px,z-pz);if(d<longe||d>Math.min(105,this.Q.dist*.8))continue;const p=this.cria(Math.random()*10|0,x,z,0);if(!p)return;Object.assign(p,{i,j,o,k,sen,alvo:b});const r=Math.random();if(r<.12)p.est='parado';else if(r<.24)p.est='celular';else if(r<.38){p.est='conversa';const q=this.cria((p.t+1+(Math.random()*8|0))%10,x+.75,z+.1,0);if(q){Object.assign(q,{i,j,o,k,sen,alvo:b,est:'conversa'});p.yaw=Math.atan2(q.x-p.x,q.z-p.z);q.yaw=p.yaw+Math.PI;this.p.push(q)}}else p.est='anda';if(p.est!=='anda'&&p.est!=='conversa')p.yaw=Math.random()*6.28;p.tE=14+Math.random()*30;this.p.push(p);return}}
 rm(p){this.scene.remove(p.g);p.mix.stopAllAction()}
 passo(dt,J,traf,cam){const px=J.x,pz=J.z;if(this.p.length<this.Q.peds&&this.tip.length&&Math.random()<.3)this.nova(px,pz,this.p.length<this.Q.peds*.5?18:42);J.atropelo=null;
  for(let q=this.p.length-1;q>=0;q--){const p=this.p[q];const d=Math.hypot(p.x-px,p.z-pz);if(d>118){this.rm(p);this.p.splice(q,1);continue}
   p.tE-=dt;let v=0;
   if(p.est==='anda'){const dx=p.alvo[0]-p.x,dz=p.alvo[1]-p.z,m=Math.hypot(dx,dz);if(m<.35){p.k=(p.k+p.sen+4)%4;const r=Math.random();if(r<.38&&this.atravessa(p)){}else p.alvo=this.anel(p.i,p.j,p.o)[(p.k+p.sen+4)%4]}else{const yw=Math.atan2(dx,dz);let e=Math.atan2(Math.sin(yw-p.yaw),Math.cos(yw-p.yaw));p.yaw+=e*Math.min(1,dt*6);v=p.vm*(Math.abs(e)>.9?.4:1);
      if(p.trav){const ok=p.dentro||this.podeAtravessar(p,traf,J);if(!ok)v=0;else p.dentro=true;if(m<.6){p.trav=false;p.dentro=false}}
      if(p.tE<0&&!p.trav&&Math.random()<.004){p.est=Math.random()<.5?'celular':'parado';p.tE=6+Math.random()*10}}}
   else if(p.est==='desvia'){v=2.6;if(p.tE<0)p.est='anda'}
   else if(p.tE<0&&p.est!=='conversa')p.est='anda',p.tE=20+Math.random()*30;
   // reage à moto em alta velocidade
   if(!J.aPe&&d<7&&J.v>4){const fx=Math.sin(J.yaw),fz=Math.cos(J.yaw),f=(p.x-px)*fx+(p.z-pz)*fz,l=(p.x-px)*fz-(p.z-pz)*fx;if(f>-.5&&f<J.v*.8&&Math.abs(l)<1.5){p.est='desvia';p.tE=.7;p.yaw=Math.atan2(fz*Math.sign(l||1),-fx*Math.sign(l||1));v=2.8;if(f<1.0&&Math.abs(l)<.62)J.atropelo=p}}
   p.v=v;p.x+=Math.sin(p.yaw)*v*dt;p.z+=Math.cos(p.yaw)*v*dt;p.rua=p.trav&&p.dentro;
   const an=v>.2?'walk':p.est==='celular'?'phone':p.est==='conversa'?'chat':'idle';this.toca(p,an);if(an==='walk')p.ac.walk.timeScale=v/1.25;
   this.des(p,d,dt,cam)}
  for(const p of this.fix){const d=Math.hypot(p.x-px,p.z-pz);if(p.olha){const yw=Math.atan2(px-p.x,pz-p.z);p.yaw+=Math.atan2(Math.sin(yw-p.yaw),Math.cos(yw-p.yaw))*Math.min(1,dt*4)}if(p.ir){const dx=p.ir[0]-p.x,dz=p.ir[1]-p.z,m=Math.hypot(dx,dz);if(m>.12){p.yaw=Math.atan2(dx,dz);const s=Math.min(m,1.35*dt);p.x+=dx/m*s;p.z+=dz/m*s;this.toca(p,'walk');p.ac.walk.timeScale=1.05}else{p.ir=null;this.toca(p,'idle')}}this.des(p,d,dt,cam)}}
 des(p,d,dt,cam){p.y+=((p.yFix??piso(p.x,p.z))-p.y)*Math.min(1,dt*12);if(!p._i){p.y=p.yFix??piso(p.x,p.z);p._i=1}p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.yaw;p.acc+=dt;const dx=p.x-cam.position.x,dz=p.z-cam.position.z;const e=cam.matrixWorld.elements;const fr=-(dx*e[8]+dz*e[10]);p.g.visible=d<95&&(fr>-3);const passo=d<25?0:d<55?.033:.08;if(p.g.visible&&p.acc>passo){p.mix.update(p.acc);p.acc=0}}
 atravessa(p){const A=[[p.i-1,p.j,0],[p.i+1,p.j,1],[p.i,p.j-1,2],[p.i,p.j+1,3]];const c=this.anel(p.i,p.j,p.o)[p.k];const op=A.filter(a=>a[0]>0&&a[0]<6&&a[1]>0&&a[1]<7&&((p.k===0&&(a[2]===0||a[2]===2))||(p.k===1&&(a[2]===1||a[2]===2))||(p.k===2&&(a[2]===1||a[2]===3))||(p.k===3&&(a[2]===0||a[2]===3))));if(!op.length)return false;const a=op[Math.random()*op.length|0];p.i=a[0];p.j=a[1];const kn=a[2]===0?[1,0,3,2][p.k]:a[2]===1?[1,0,3,2][p.k]:[3,2,1,0][p.k];p.k=kn;p.alvo=this.anel(p.i,p.j,p.o)[kn];p.trav=true;p.dentro=false;p.eixoRua=a[2]<2?1:0;const ni=a[2]===0?a[0]:a[2]===1?p.i-1:(kn===0||kn===3?p.i-1:p.i),nj=a[2]===2?a[1]:a[2]===3?p.j-1:(kn<2?p.j-1:p.j);p.no=[cl(ni,0,5),cl(nj,0,6)];return true}
 podeAtravessar(p,traf,J){if(semNo(...p.no)&&sinal(p.no[0],p.no[1],p.eixoRua,traf.t)!==2)return false;const mx=(p.x+p.alvo[0])/2,mz=(p.z+p.alvo[1])/2;for(const c of traf.c){const d=Math.hypot(c.x-mx,c.z-mz);if(d<16&&c.v>1.2){const f=(mx-c.x)*Math.sin(c.yaw)+(mz-c.z)*Math.cos(c.yaw);if(f>0)return false}}if(!J.aPe&&J.v>2&&Math.hypot(J.x-mx,J.z-mz)<16)return false;return true}
 fixo(t,x,z,yaw,o={}){const p=this.cria(t,x,z,yaw);if(!p)return null;Object.assign(p,o);this.fix.push(p);return p}
 tira(p){const i=this.fix.indexOf(p);if(i>=0)this.fix.splice(i,1);this.rm(p)}
}
