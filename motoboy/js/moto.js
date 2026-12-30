// Motocicleta: física (motor, câmbio de 6 marchas, freios, suspensão, aderência) e partes móveis.
import * as T from 'three';
import {matModelo,remendar,U} from './core.js';
import {criaRoda,limpaCorpo} from './roda.js';
import {grafismo} from './grafismo.js';
import {criaGsx,ANC_GSX} from './gsx.js';
import {piso,naPista,H} from './city.js';
const G=9.81,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
// calibração do arcade: arranque, resposta e aderência percebida (1 = ficha técnica pura)
export const AJ={forca:1.62,gas:7.5,gasLento:5.5,freio:12,mu:1.12};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// quanto a moto sobe ao deitar: o pneu rola do centro para o ombro
const subida=(f,hw)=>{let m=0;const S=Math.sin(Math.abs(f)),C=Math.cos(f);for(let i=0;i<=10;i++){const a=i/10*1.22,x=Math.sin(a)/Math.sin(1.22)*hw*.985,q=(1-Math.cos(a))*.042;m=Math.max(m,x*S-q*C)}return m};
export const FICHA={
 gsx:{nome:'GSX-R 750',cat:'Superesportiva',preco:0,m:198,cv:150,torque:86.3,rpmT:11200,corte:15000,lenta:1300,prim:1.761,fin:2.647,rel:[2.785,2.052,1.714,1.5,1.347,1.208],cda:.30,tanque:17,kml:19,cil:4,ent:1.405,cor:'#b80c10',rug:.2,inc:.96,fk:.72,friso:'#b80c10',gr:'#e9ecef'},
 bike:{nome:'Fúria 155 R',cat:'Esportiva',preco:0,m:142,cv:18.6,torque:14.7,rpmT:8500,corte:11400,lenta:1350,prim:3.042,fin:3.429,rel:[2.833,1.875,1.364,1.143,.957,.84],cda:.33,tanque:11,kml:42,cil:1,ent:1.33,cor:'#0d0e11',rug:.17,inc:.92,friso:'#d3202a',gr:'#e9ecef'},
 trail:{nome:'Sertão 250 X',cat:'Trail',preco:1890,m:152,cv:24,torque:22.5,rpmT:6500,corte:9600,lenta:1300,prim:3.08,fin:3.0,rel:[2.846,1.777,1.333,1.083,.913,.79],cda:.46,tanque:11.5,kml:32,cil:1,ent:1.42,cor:'#e4640c',rug:.24,inc:.88,bur:.45,friso:'#e4640c',gr:'#15171a'},
 naked:{nome:'Trovão 500',cat:'Naked',preco:4990,m:190,cv:50,torque:45,rpmT:6800,corte:9800,lenta:1250,prim:2.03,fin:2.73,rel:[3.285,2.105,1.6,1.3,1.15,1.04],cda:.42,tanque:15,kml:25,cil:2,ent:1.47,cor:'#8f0d10',rug:.15,inc:.92,friso:'#c9a24a',gr:'#f1e2b4'}};
export class Moto{
 constructor(M,tipo,cor){this.M=M;this.raiz=new T.Group;this.inc=new T.Group;this.g=new T.Group;this.raiz.add(this.inc);this.inc.add(this.g);
  this.x=0;this.z=0;this.yaw=0;this.v=0;this.lat=0;this.lean=0;this.gui=0;this.marcha=1;this.rpm=1300;this.ligada=true;this.acel=0;this.fd=0;this.ft=0;this.auto=true;this.tTroca=0;this.yF=this.yR=0;this.vF=this.vR=0;this.ax=0;this.giro=0;this.giroT=0;this.farol=true;this.seta=0;this.tSeta=0;this.desc=true;this.der=0;this.abs=0;this.imp=0;this.trac=1;this.y=0;this.wob=0;this.phi=0;this.phiV=0;this.del=0;this.u=0;this.be=0;this.merg=0;this.tDer=0;this.kap=0;this.trocou=0;this.sal=0;
  this.farolL=new T.SpotLight(0xfff1d8,0,52,.50,.75,1.25);this.g.add(this.farolL,this.farolL.target);
  this.cvP=document.createElement('canvas');this.cvP.width=512;this.cvP.height=256;this.txP=new T.CanvasTexture(this.cvP);this.txP.colorSpace=T.SRGBColorSpace;this.txP.anisotropy=4;
  this.monta(tipo,cor)}
 monta(tipo,cor){this.tipo=tipo;this.f=FICHA[tipo];if(tipo==='gsx')return this.montaGsx(cor);this.gx=null;const m=this.M.moto.find(a=>a.nome===tipo);this.mod=m;this.anc=m.anc;const a=m.anc;for(const o of[...this.g.children])if(o!==this.farolL&&o!==this.farolL.target)this.g.remove(o);
  this.mat=matModelo(m.src,{pint:true,cor:cor||this.f.cor,rug:this.f.rug,verniz:true,carena:tipo==='bike',grafismo:grafismo(tipo,this.f.nome,this.f.gr,this.f.friso)});const mk=ge=>{const x=new T.Mesh(ge,this.mat);x.castShadow=x.receiveShadow=true;return x};
  this.corpo=mk(m.corpo);this.g.add(this.corpo);this.dirG=new T.Group;const p=new T.Vector3(0,a.dir[1],a.dir[2]);this.dirG.position.copy(p);this.dirG.userData.p=p;this.eixoDir=new T.Vector3(0,Math.cos(a.dir[3]),-Math.sin(a.dir[3])).normalize();this.g.add(this.dirG);const d=mk(m.direcao);d.position.copy(p).negate();this.dirG.add(d);
  const tr=tipo==='trail',Rd=m.roda_dP.y,Rt=m.roda_tP.y+.004,hd=tr?.046:.056,ht=tr?.060:tipo==='bike'?.074:.080;
  if(!m.limpo){m.limpo=true;m.corpo=limpaCorpo(m.corpo,[{y:Rt,z:m.roda_tP.z,R:Rt,hw:ht},{y:Rd,z:m.roda_dP.z,R:Rd,hw:hd}]);const dg=m.direcao;m.direcao=limpaCorpo(dg,[{y:Rd,z:m.roda_dP.z,R:Rd,hw:hd}])}this.corpo.geometry=m.corpo;d.geometry=m.direcao;
  this.rd=criaRoda(remendar,{R:Rd,hw:hd,tras:false,estilo:tipo},this.f.friso);this.rdB=m.roda_dP.clone().sub(p);this.rdB.x=0;this.rd.position.copy(this.rdB);this.dirG.add(this.rd);this.rt=criaRoda(remendar,{R:Rt,hw:ht,tras:true,estilo:tipo},this.f.friso);this.rtB=m.roda_tP.clone();this.rtB.x=0;this.rtB.y=Rt;this.rt.position.copy(this.rtB);this.g.add(this.rt);this.raio=m.roda_dP.y;this.ee=m.roda_dP.z-m.roda_tP.z;this.zd=m.roda_dP.z;this.zt=m.roda_tP.z;
  // painel digital
  const pn=new T.Group;pn.position.set(...a.painel).sub(p);const olho=new T.Vector3(0,a.seat[1]+.72,a.seat[2]+.28).sub(p);const mira=(o,k=0)=>{o.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(olho,o.position,new T.Vector3(0,1,0)));o.rotateX(k)};mira(pn);const cx=new T.Mesh(new T.BoxGeometry(.168,.094,.022),new T.MeshStandardMaterial({color:0x0a0b0c,roughness:.5}));cx.castShadow=true;pn.add(cx);this.telaMat=new T.MeshBasicMaterial({map:this.txP});const te=new T.Mesh(new T.PlaneGeometry(.154,.077),this.telaMat);te.position.z=.0116;pn.add(te);this.dirG.add(pn);this.painel=pn;
  // suporte de celular no guidão
  const sc=new T.Group;sc.position.set(-(tipo==='bike'?.15:.17),a.grip[1]+(tipo==='bike'?.135:.10),a.grip[2]+(tipo==='bike'?.005:.02)).sub(p);olho.x=sc.position.x;mira(sc);const corpoC=new T.Mesh(new T.BoxGeometry(.078,.160,.011),new T.MeshStandardMaterial({color:0x0c0d0f,roughness:.3,metalness:.3}));sc.add(corpoC);for(const s of[-1,1]){const g=new T.Mesh(new T.BoxGeometry(.012,.05,.022),new T.MeshStandardMaterial({color:0x17181a,roughness:.8}));g.position.set(s*.043,0,0);sc.add(g)}const has=new T.Mesh(new T.CylinderGeometry(.008,.011,.07,8),new T.MeshStandardMaterial({color:0x111111,roughness:.6}));has.position.set(0,-.05,-.035);has.rotation.x=.9;sc.add(has);this.telaCel=new T.Mesh(new T.PlaneGeometry(.071,.150),new T.MeshBasicMaterial({color:0xffffff,map:this.txCel||null}));this.telaCel.position.z=.0062;sc.add(this.telaCel);this.dirG.add(sc);this.suporte=sc;
  // corrente
  const n=54,elo=new T.InstancedMesh(new T.BoxGeometry(.011,.013,.019),new T.MeshStandardMaterial({color:0x8b8577,roughness:.38,metalness:.85}),n);elo.frustumCulled=false;this.elo=elo;this.g.add(elo);
  // cavalete lateral
  const cv=new T.Mesh(new T.CylinderGeometry(.009,.012,.30,8),new T.MeshStandardMaterial({color:0x1a1a1b,roughness:.6}));cv.position.set(.16,.15,-.12);cv.rotation.z=.42;this.cav=cv;this.g.add(cv);
  // retrovisores funcionais
  this.esp=[];for(const s of[1,-1]){const e=new T.Mesh(new T.CircleGeometry(.5,20),new T.MeshBasicMaterial({color:0x556068}));e.scale.set(tipo==='bike'?.108:.100,tipo==='bike'?.052:.082,1);e.position.set(s*a.esp[0],a.esp[1],a.esp[2]);e.rotation.set(tipo==='bike'?.10:.0,Math.PI-s*.22,0);if(tipo!=='bike'){e.position.sub(p);this.dirG.add(e)}else this.g.add(e);this.esp.push(e)}
  this.farolL.position.set(...a.farol);this.farolL.target.position.set(0,-.15,a.farol[2]+16);this.desenhaPainel(true)}
 montaGsx(cor){const a=this.anc=ANC_GSX;this.mod={nome:'gsx',anc:a};for(const o of[...this.g.children])if(o!==this.farolL&&o!==this.farolL.target)this.g.remove(o);
  const X=this.gx=criaGsx();this.mat=X.mat;this.mat.userData.u.uPint.value.set(cor||this.f.cor);this.corpo=X.corpo;this.g.add(X.corpo,X.balanca);const p=new T.Vector3(0,a.dir[1],a.dir[2]);this.dirG=new T.Group;this.dirG.position.copy(p);this.dirG.userData.p=p;this.eixoDir=new T.Vector3(0,Math.cos(a.dir[3]),-Math.sin(a.dir[3])).normalize();this.g.add(this.dirG);
  for(const n of['direcao','garfo']){X[n].position.copy(p).negate();this.dirG.add(X[n])}
  // balança gira no próprio eixo
  this.piv=new T.Vector3(0,.414,-.182);const bl=new T.Group;bl.position.copy(this.piv);X.balanca.position.copy(this.piv).negate();bl.add(X.balanca);this.g.add(bl);this.bal=bl;
  const Rd=.2885,Rt=.3085;this.rd=X.roda_d;this.rt=X.roda_t;this.rdB=new T.Vector3(0,Rd,.66).sub(p);this.rtB=new T.Vector3(0,Rt,-.7454);this.rd.position.copy(this.rdB);this.dirG.add(this.rd);this.rt.position.copy(this.rtB);this.g.add(this.rt);this.rd.matP=this.rt.matP=X.mats.pneu;this.raio=Rd;this.zd=.66;this.zt=-.7454;this.ee=1.4054;
  // visor digital encaixado no painel original
  this.telaMat=new T.MeshBasicMaterial({map:this.txP});const te=new T.Mesh(new T.PlaneGeometry(.083,.0445),this.telaMat);te.position.set(-.0525,.9125,.5645);te.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-1,0,0),new T.Vector3(0,.72,.70).normalize(),new T.Vector3(0,.70,-.72).normalize()));this.g.add(te);this.painel=te;
  const sc=new T.Group;sc.position.set(-.150,.955,.345).sub(p);const olho=new T.Vector3(-.15,a.seat[1]+.70,a.seat[2]+.28).sub(p);sc.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(olho,sc.position,new T.Vector3(0,1,0)));const pr=(g,m)=>{const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;sc.add(x);return x};pr(new T.BoxGeometry(.078,.160,.011),new T.MeshStandardMaterial({color:0x0c0d0f,roughness:.3,metalness:.3}));for(const s of[-1,1])pr(new T.BoxGeometry(.012,.05,.022),new T.MeshStandardMaterial({color:0x17181a,roughness:.8})).position.set(s*.043,0,0);const has=pr(new T.CylinderGeometry(.008,.011,.09,10),new T.MeshStandardMaterial({color:0x111111,roughness:.6}));has.position.set(0,-.05,-.040);has.rotation.x=.9;this.telaCel=new T.Mesh(new T.PlaneGeometry(.071,.150),new T.MeshBasicMaterial({color:0xffffff,map:this.txCel||null}));this.telaCel.position.z=.0062;sc.add(this.telaCel);this.dirG.add(sc);this.suporte=sc;
  const cv=new T.Mesh(new T.CylinderGeometry(.009,.012,.27,10),new T.MeshStandardMaterial({color:0x1a1a1b,roughness:.5,metalness:.6}));cv.castShadow=true;cv.position.set(.17,.135,-.16);cv.rotation.z=.42;this.cav=cv;this.g.add(cv);
  this.esp=X.espelho?[X.espelho]:[];this.farolL.position.set(...a.farol);this.farolL.target.position.set(0,-.15,a.farol[2]+16);this.desenhaPainel(true)}
 pinta(c,r){this.mat.userData.u.uPint.value.set(c);if(r!=null)this.mat.userData.u.uPintR.value=r}
 torque(r){const f=this.f,x=r/f.rpmT;let t=x<1?.52+.48*Math.sin(Math.min(1,x)*Math.PI/2):1-.62*Math.pow(x-1,1.35)*1.6;if(r>f.corte)t=-.4;return f.torque*Math.max(-.4,t)}
 marcha_(d){const n=cl(this.marcha+d,1,6);if(n!==this.marcha&&this.tTroca<=0){this.marcha=n;this.tTroca=.09;this.trocou=1;return true}return false}
 passo(dt,i,C){const f=this.f;this.tSeta+=dt;this.trocou=Math.max(0,this.trocou-dt*4);
  // entradas progressivas
  const ac=C.semGas||!this.ligada?0:i.acel;this.acel+=cl(ac-this.acel,-dt*12,dt*(this.v<3?AJ.gasLento:AJ.gas));this.fd+=cl(i.fd-this.fd,-dt*14,dt*AJ.freio);this.ft+=cl(i.ft-this.ft,-dt*14,dt*AJ.freio);const re=i.re&&this.v<.35&&this.acel<.05;this.ren=re;
  // aderência
  const pista=naPista(this.x,this.z);const chuva=C.molhado;let mu=AJ.mu*(pista?1:.84)*(1-.30*chuva)*(.78+.22*C.pneu);if(C.poca>.5&&this.v>12)mu*=.86;this.mu=mu;const M=f.m+82;
  // motor
  const rel=f.prim*f.fin*f.rel[this.marcha-1],r=this.raio;const wr=Math.max(0,this.v)/r*9.549*rel;this.tTroca-=dt;let alvo;const parado=this.v<2.6&&this.marcha<=2;
  if(!this.ligada)alvo=0;else if(this.tTroca>0)alvo=wr*.93;else if(parado&&wr<3600)alvo=Math.max(f.lenta+this.acel*3300,wr);else alvo=Math.max(f.lenta,wr);alvo+=this.derr>.02&&this.acel>.6?900:0;this.rpm+=(alvo-this.rpm)*Math.min(1,dt*(this.ligada?13:3));if(this.rpm>f.corte)this.rpm=f.corte-300*Math.random();
  let F=0;if(this.ligada&&this.tTroca<=0){const T_=this.torque(Math.max(this.rpm,2200))*this.acel-(1-this.acel)*(this.rpm>f.lenta+350?1.1+this.rpm*.00026:0)*(f.cil);F=T_*rel*.91/r*C.saude*(T_>0?AJ.forca*(f.fk||1):1);if(parado)F*=Math.min(1,.88+this.v*.06)}
  // câmbio automático opcional
  if(this.auto&&this.tTroca<=-.16){const up=lerp(5200,f.corte*.93,Math.pow(this.acel,1.3)),dn=lerp(2900,f.corte*.50,this.acel);if(this.rpm>up&&this.marcha<6&&this.acel>.05&&!parado)this.marcha_(1);else if(this.marcha>1&&wr<dn&&wr*f.rel[this.marcha-2]/f.rel[this.marcha-1]<up*.9)this.marcha_(-1)}
  // ---------- dinâmica lateral e longitudinal acopladas ----------
  if(this.lean===0&&this.phi!==0)this.phi=this.phiV=this.del=this.be=this.der=this.merg=this.u=this.kap=0;
  const vl=Math.abs(this.v),L=this.ee,muG=mu*G,a0=this.ax/G;
  // comando do piloto, com subida e retorno rápidos
  {const t=Math.abs(i.dir)<Math.abs(this.u)||i.dir*this.u<0?17:12;this.u+=cl(i.dir-this.u,-dt*t,dt*t)}
  // curvatura pedida: esterço em baixa velocidade, aderência em alta
  const kGeo=Math.tan(.67)/L*(1+.12*this.merg),est=1-.22*ss(16,36,vl),kAd=muG*.93*est/Math.max(vl*vl,.01);
  let kap=this.u*Math.min(kGeo,kAd);
  // carga em cada roda
  const h=.60/L,Nf=M*G*cl(.49-a0*h,0,1),Nr=M*G*cl(.51+a0*h,0,1);
  // elipse de aderência: o que a curva usa e o que sobra para frear (trail braking)
  const s0=Math.min(1,vl*vl*Math.abs(kap)/muG),lat0=Math.min(.97,vl*vl*Math.abs(this.kap)/muG),sob=Math.sqrt(1-lat0*lat0);
  let Ff=Math.min(this.fd*mu*1.05*Nf,mu*Nf),Fr=this.ft*M*G*.62;this.abs=this.fd>.97?1:0;this.trav=0;
  if(Fr>mu*Nr*.94){if(this.ft>this.fd+.25){this.trav=Math.min(1,(Fr-mu*Nr)/(mu*Nr)+.25);Fr=mu*Nr*.80}else Fr=mu*Nr*.94}
  if(a0<-1.10)Ff*=.90;// roda traseira quase no ar: alivia o dianteiro
  let bF=(Ff+Fr)/(mu*M*G),b1=Math.min(bF,Math.sqrt(1-s0*s0)+.35);const nEl=Math.max(1,Math.hypot(s0,b1));b1/=nEl;kap/=nEl;const kB=bF>1e-4?b1/bF:1;Ff*=kB;Fr*=kB;this.usoF=b1;
  // tração na traseira
  const maxT=mu*Nr*sob;this.derr=0;if(F>maxT){this.derr=Math.min(1,(F-maxT)/Math.max(maxT,1));F=maxT*.92}
  const Fg=-M*G*cl(H(this.x+Math.sin(this.yaw)*2,this.z+Math.cos(this.yaw)*2)-H(this.x-Math.sin(this.yaw)*2,this.z-Math.cos(this.yaw)*2),-1.6,1.6)/4;
  const arr=.5*1.2*f.cda*(i.tuck?.86:1)*this.v*vl,rol=(pista?.016:.05)*M*G;const v0=this.v;this.v+=(F-arr+Fg)/M*dt;const fre=(Ff+Fr+rol)/M;if(this.v>0)this.v=Math.max(0,this.v-fre*dt);else if(this.v<0)this.v=Math.min(0,this.v+(fre+3)*dt);
  if(re)this.v=lerp(v0,-1.75,Math.min(1,dt*3.2));this.ax=lerp(this.ax,(this.v-v0)/Math.max(dt,1e-4),Math.min(1,dt*11));
  // rolagem de 2ª ordem: o corpo da moto tem inércia e chega na inclinação sem degrau
  const alvoF=Math.atan(this.v*this.v*kap/G),w=lerp(10.2,7.0,ss(5,34,vl))*(1+.14*this.merg)*(f.agil||1);this.phiV+=(w*w*(alvoF-this.phi)-2*.84*w*this.phiV)*dt;this.phiV=cl(this.phiV,-3.9,3.9);this.phi+=this.phiV*dt;
  // trajetória: esterço direto devagar, inclinação em velocidade
  const dc=Math.atan(L*kap);this.del+=(dc-this.del)*Math.min(1,dt*13);const kl=ss(2,6.5,vl),kD=G*Math.tan(this.phi)/Math.max(vl*vl,1.2);let kA=lerp(Math.tan(this.del)/L,cl(kD,-kGeo*1.08,kGeo*1.08),kl);
  // derrapagem: a curva pede mais do que o pneu tem agora
  const disp=muG*Math.sqrt(Math.max(.04,1-b1*b1))*(1-.35*this.trav-.22*this.derr),pede=vl*vl*Math.abs(kA);const ex=pede/Math.max(disp,.1)-1.04;if(ex>0&&vl>3)kA*=disp*1.04/pede;const rs=vl>4?this.trav*.38*Math.min(1,.25+Math.abs(this.phi)*1.6)+this.derr*.30*Math.abs(this.phi):0;this.der=lerp(this.der,Math.max(ex>0&&vl>4?Math.min(1,ex*3.2):0,rs),Math.min(1,dt*(ex>0?6:4)));if(this.der>.12)this.phi*=1-dt*this.der*1.1;
  this.kap=kA;const wy=this.v*kA;this.yaw-=wy*dt;this.wy=wy;const sF=Math.sign(this.phi)||1;this.be=lerp(this.be,sF*this.der*.30,Math.min(1,dt*7));let queda=null;this.tDer=this.der>.80&&vl>7?this.tDer+dt:Math.max(0,this.tDer-dt*2);if(this.tDer>.38)queda='perdeu';
  // guidão: ângulo da curva, contraesterço na entrada e na saída e leve oscilação se a roda trava
  const gA=Math.atan(L*kA)-this.phiV*.040*ss(4,13,vl)+this.trav*Math.sin(this.giroT*2.1)*.03;this.gui+=(gA-this.gui)*Math.min(1,dt*18);
  this.lean=this.phi+this.u*.13*ss(.6,2.2,vl)*(1-ss(3,8,vl));
  const fora=sF*this.der*2.2;this.x+=(Math.sin(this.yaw)*this.v+Math.cos(this.yaw)*fora)*dt;this.z+=(Math.cos(this.yaw)*this.v-Math.sin(this.yaw)*fora)*dt;
  // colisões
  this.imp=0;const col=(cx,cz,r2)=>{C.cols(cx,cz,b=>{const px=cl(cx,b[0],b[2]),pz=cl(cz,b[1],b[3]);let dx=cx-px,dz=cz-pz,d=Math.hypot(dx,dz);if(d<r2){if(d<1e-4){const o=[cx-b[0],b[2]-cx,cz-b[1],b[3]-cz],m=o.indexOf(Math.min(...o));dx=m===0?-1:m===1?1:0;dz=m===2?-1:m===3?1:0;d=-Math.min(...o)}else{dx/=d;dz/=d}const e=r2-d;this.x+=dx*e;this.z+=dz*e;const vn=(Math.sin(this.yaw)*this.v*dx+Math.cos(this.yaw)*this.v*dz);if(vn<0){this.imp=Math.max(this.imp,-vn);const fr=cl(-vn/Math.max(.1,Math.abs(this.v)),0,1);this.v*=1-fr*.85;const t=Math.sin(this.yaw)*dz-Math.cos(this.yaw)*dx;this.yaw+=Math.sign(t)*fr*-.05*Math.min(1,Math.abs(this.v)+.5)}}})};
  const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw);col(this.x+sx*.62,this.z+sz*.62,.32);col(this.x-sx*.5,this.z-sz*.5,.32);const Lm=C.lim;this.x=cl(this.x,Lm.x0,Lm.x1);this.z=cl(this.z,Lm.z0,Lm.z1);if(this.imp>6.2)queda='batida';
  // suspensão (mola e amortecedor em cada roda)
  const hf=piso(this.x+sx*this.zd,this.z+sz*this.zd),hr=piso(this.x+sx*this.zt,this.z+sz*this.zt);if(this.desc){this.yF=hf;this.yR=hr;this.desc=false}
  const ru=pista?.0035:.006,n=k=>(Math.sin(this.giroT*k)+Math.sin(this.giroT*k*1.73+2))*ru*Math.min(1,vl/12);const k=C.semMola?0:230,c=19;const tq_=cl(-this.ax/G,-.8,1.15),cg=.034*(1/Math.max(.6,Math.cos(this.phi))-1);const tf=hf+n(3.1)-(tq_>0?.066*tq_:.036*tq_)-cg,tr=hr+n(2.7)+(tq_>0?.042*tq_:.032*tq_)-cg;const sub=3;for(let q=0;q<sub;q++){const d=dt/sub;this.vF+=((tf-this.yF)*k-this.vF*c)*d;this.vR+=((tr-this.yR)*k-this.vR*c)*d;this.yF+=this.vF*d;this.yR+=this.vR*d}
  this.yF=cl(this.yF,hf-.10,hf+.35);this.yR=cl(this.yR,hr-.10,hr+.35);const tranco=Math.abs(hf-(this.hfA??hf))/Math.max(dt,.004);this.hfA=hf;this.sal=vl>4&&tranco>1.1?Math.min(1,(tranco-1)*.35)*(this.f.bur?this.f.bur:1):0;
  this.y=(hf+hr)/2;this.giro+=this.v/this.raio*dt*(1-(this.abs?.35:0));this.giroT+=(this.v/this.raio*(1-this.trav*.85)+this.derr*26)*dt;this.hf=hf;this.hr=hr;this.merg=cl((hf-this.yF)/.070,0,1);return queda}
 pose(dt,parada){ // aplica nas peças
  const pit=Math.atan2(this.yF-this.yR,this.ee);this.raiz.position.set(this.x,0,this.z);this.raiz.rotation.y=this.yaw-this.be;const alvoL=parada?-.17:0;this.lp=lerp(this.lp??0,parada?1:0,Math.min(1,dt*3.5));const L=this.lean*(1-this.lp)+alvoL*this.lp;
  this.carga=.007+.004*Math.min(1,Math.abs(this.merg));this.inc.position.y=(this.hf+this.hr)/2+subida(L,.066)-this.carga;{const c=this.rd.matP.userData.chao;if(c)c.value.set(0,(this.hf+this.hr)/2,0,0)}this.inc.rotation.z=L;const ym=(this.yF+this.yR)/2-(this.hf+this.hr)/2;const zc=(this.zd+this.zt)/2;this.g.position.set(0,ym,0);this.g.rotation.x=-pit;
  const cd=cl(this.hf-this.yF,-.03,.085),ct=cl(this.hr-this.yR,-.03,.085);const ax=this.eixoDir;this.rd.position.copy(this.rdB).addScaledVector(ax,cd);this.rt.position.set(this.rtB.x,this.rtB.y+ct,this.rtB.z);this.rd.rotation.x=this.giro;this.rt.rotation.x=this.giroT;
  this.dirG.quaternion.setFromAxisAngle(ax,-(this.gui*(1-this.lp)+(this.lp)*-.32));this.cav.visible=this.lp>.3;this.cav.rotation.set(0,0,.42);
  if(this.gx){const p=this.dirG.userData.p,g=this.gx.garfo.position;g.copy(p).negate().addScaledVector(ax,cd);this.bal.rotation.x=Math.asin(cl(ct/.563,-.3,.3));this.gx.mats.lente.emissiveIntensity=!this.ligada?.12:Math.max(this.fd,this.ft)>.05?4:this.farol?1.3:.25;this.raiz.updateMatrixWorld(true);return}
  // corrente correndo entre pinhão e coroa
  const n=this.elo.count,za=-.17,ya=.355,ra=.034,zb=this.zt,yb=this.rtB.y+ct,rb=.095,x=this.tipo==='bike'?.108:.10;const L1=Math.hypot(zb-za,yb-ya),per=2*L1+Math.PI*(ra+rb);const o=this._o||(this._o=new T.Object3D);const off=(this.giroT*rb)%(per/n);for(let i=0;i<n;i++){let s=(i/n*per+off)%per;let z,y,an;const ux=(zb-za)/L1,uy=(yb-ya)/L1;if(s<L1){const t=s/L1;z=lerp(za,zb,t)-uy*lerp(ra,rb,t);y=lerp(ya,yb,t)-ux*-lerp(-ra,-rb,t)*-1;an=Math.atan2(uy,ux)}else if((s-=L1)<Math.PI*rb){const q=s/rb;z=zb-Math.sin(q)*rb;y=yb+Math.cos(q)*rb;an=q}else if((s-=Math.PI*rb)<L1){const t=s/L1;z=lerp(zb,za,t);y=lerp(yb-rb,ya-ra,t);an=0}else{s-=L1;const q=s/ra;z=za+Math.sin(q)*ra;y=ya-Math.cos(q)*ra;an=q}o.position.set(x,y,z);o.rotation.set(an,0,0);o.scale.setScalar(i%2?1:.82);o.updateMatrix();this.elo.setMatrixAt(i,o.matrix)}this.elo.instanceMatrix.needsUpdate=true;
  this.raiz.updateMatrixWorld(true)}
 desenhaPainel(f){const c=this.cvP.getContext('2d');const D=this.dados||{comb:1,odo:0,hora:'08:00',temp:.45};c.fillStyle='#05070a';c.fillRect(0,0,512,256);const R=this.rpm/this.f.corte;
  for(let i=0;i<44;i++){const t=i/44,on=t<R;c.fillStyle=on?(t>.86?'#ff3a24':t>.7?'#ffb02e':'#e9f3f7'):'#1a2126';const h=20+t*30;c.fillRect(18+i*10.9,66-h,8,h)}
  c.fillStyle='#7f8f99';c.font='600 15px Arial';c.textAlign='left';for(let k=0;k<=Math.floor(this.f.corte/1000);k+=2)c.fillText(k,16+k*1000/this.f.corte*480,84);
  c.fillStyle='#f4fbff';c.font='700 112px "Arial Narrow",Arial';c.textAlign='right';c.fillText(Math.round(Math.abs(this.v)*3.6),330,196);c.font='600 20px Arial';c.fillStyle='#8fa1ab';c.textAlign='left';c.fillText('km/h',338,196);
  c.fillStyle=this.rpm>this.f.corte*.9?'#ff3a24':'#39d0ff';c.font='700 92px Arial';c.textAlign='center';c.fillText(this.ligada?(this.ren?'R':Math.abs(this.v)<.3&&this.acel<.05&&this.marcha===1?'N':this.marcha):'-',72,190);c.font='600 13px Arial';c.fillStyle='#8fa1ab';c.fillText('MARCHA',72,214);
  c.textAlign='left';c.font='600 20px Arial';c.fillStyle='#dfe9ee';c.fillText(D.hora,410,116);c.fillStyle='#8fa1ab';c.fillText('ODO '+Math.floor(D.odo)+' km',130,236);
  c.strokeStyle='#8fa1ab';c.lineWidth=2;c.strokeRect(410,214,80,18);c.fillStyle=D.comb<.18?'#ff3a24':'#e9f3f7';c.fillRect(412,216,76*cl(D.comb,0,1),14);c.font='700 15px Arial';c.fillStyle='#dfe9ee';c.fillText('F',496,229);c.fillText('E',394,229);
  const pi=this.seta&&(this.tSeta%.8<.42);const s=(x,d,on)=>{c.fillStyle=on?'#28e06a':'#12201a';c.beginPath();c.moveTo(x+d*22,150);c.lineTo(x,134);c.lineTo(x,166);c.fill()};s(430,-1,pi&&this.seta<0);s(456,1,pi&&this.seta>0);
  c.font='700 15px Arial';c.fillStyle=this.farol?'#3f8cff':'#141c26';c.fillText('FAROL',416,192);if(this.abs||this.trav>.2){c.fillStyle='#ffb02e';c.fillText('ABS',352,118)}this.txP.needsUpdate=true}
}
