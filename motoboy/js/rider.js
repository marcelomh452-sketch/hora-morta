// Motoboy: esqueleto, animações, cinemática inversa para pilotar, montar e desmontar.
import * as T from 'three';
import {SkeletonUtils} from './skel.js';
import {matModelo} from './core.js';
import {criaMochila} from './mochila.js';
const V=()=>new T.Vector3,Qn=()=>new T.Quaternion;const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
export const nm=s=>s.replace('mixamorig','').replace(':','');
// ---- esqueleto com pose de descanso guardada ----
export class Boneco{
 constructor(cena,matf){this.g=SkeletonUtils.clone(cena);this.b={};this.g.updateMatrixWorld(true);const inv=this.g.matrixWorld.clone().invert();this.g.traverse(o=>{if(o.isBone)this.b[nm(o.name)]=o;if(o.isMesh){this.m=o;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;if(matf)o.material=matf(o.material)}});
  this.rl={};this.rw={};this.rp={};this.pos0={};for(const k in this.b){const b=this.b[k];this.rl[k]=b.quaternion.clone();this.pos0[k]=b.position.clone();const m=inv.clone().multiply(b.matrixWorld),p=V(),q=Qn(),s=V();m.decompose(p,q,s);this.rw[k]=q;this.rp[k]=p}
  this.altura=this.rp.Head?this.rp.Head.y:1.5}
 descanso(){for(const k in this.b){this.b[k].quaternion.copy(this.rl[k]);this.b[k].position.copy(this.pos0[k])}}
 // gira o osso em torno de um eixo dado no espaço do personagem em descanso
 gira(k,eixo,a){const b=this.b[k];if(!b)return;const w=this.rw[k];const e=eixo.clone().applyQuaternion(w.clone().invert());b.quaternion.multiply(Qn().setFromAxisAngle(e,a))}
}
// direciona o osso (mundo) para que o filho fique na direção d
const p1=V(),p2=V(),q1=Qn(),q2=Qn();
export function aponta(b,filho,alvo){b.updateWorldMatrix(true,false);filho.updateWorldMatrix(false,false);b.getWorldPosition(p1);filho.getWorldPosition(p2);const d=p2.sub(p1).normalize(),t=alvo.clone().sub(p1).normalize();q1.setFromUnitVectors(d,t);b.getWorldQuaternion(q2);q1.multiply(q2);b.parent.getWorldQuaternion(q2).invert();b.quaternion.copy(q2.multiply(q1));b.updateMatrixWorld(true)}
export function ik2(a,b,c,alvo,polo){a.updateWorldMatrix(true,true);const A=a.getWorldPosition(V()),B=b.getWorldPosition(V()),C=c.getWorldPosition(V());const l1=A.distanceTo(B),l2=B.distanceTo(C);const d=alvo.clone().sub(A);let D=Math.min(d.length(),(l1+l2)*.998);D=Math.max(D,Math.abs(l1-l2)*1.02+.01);d.normalize();const c1=(l1*l1+D*D-l2*l2)/(2*l1*D),h=l1*Math.sqrt(Math.max(0,1-c1*c1));const pl=polo.clone().sub(A);pl.addScaledVector(d,-pl.dot(d)).normalize();const E=A.clone().addScaledVector(d,l1*c1).addScaledVector(pl,h);aponta(a,b,E);aponta(b,c,A.clone().addScaledVector(d,D))}
export function orienta(b,qw){b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(q2).invert();b.quaternion.copy(q2.multiply(qw));b.updateMatrixWorld(true)}

// ---- redireciona um clipe do motoboy para outro esqueleto ----
export function redireciona(clipe,fonte,alvo){const F=new Boneco(fonte),A=alvo;const mix=new T.AnimationMixer(F.g);const ac=mix.clipAction(clipe);ac.play();const dur=clipe.duration,n=Math.max(8,Math.round(dur*20));const tr={},ks=Object.keys(A.b).filter(k=>F.b[k]);const pares={LeftArm:'LeftForeArm',LeftForeArm:'LeftHand',RightArm:'RightForeArm',RightForeArm:'RightHand',LeftUpLeg:'LeftLeg',LeftLeg:'LeftFoot',RightUpLeg:'RightLeg',RightLeg:'RightFoot',LeftShoulder:'LeftArm',RightShoulder:'RightArm'};
  const al={};for(const k of ks){al[k]=Qn();const c=pares[k];if(c&&F.rp[c]&&A.rp[c]){const a=A.rp[c].clone().sub(A.rp[k]).normalize(),f=F.rp[c].clone().sub(F.rp[k]).normalize();al[k].setFromUnitVectors(a,f)}else if(/Hand|Foot|Toe/.test(k)){const pai=/Hand/.test(k)?k.slice(0,k.startsWith('Left')?4:5)+'ForeArm':k.slice(0,k.startsWith('Left')?4:5)+'Leg';if(/Hand/.test(k)&&al[pai])al[k].copy(al[pai])}}
  const ordem=[];A.g.traverse(o=>{if(o.isBone){const k=nm(o.name);if(F.b[k])ordem.push(k)}});const tm=new Float32Array(n+1);ordem.forEach(k=>tr[k]=new Float32Array((n+1)*4));const hp=new Float32Array((n+1)*3);const esc=A.rp.Hips.y/F.rp.Hips.y;
  for(let i=0;i<=n;i++){const t=dur*i/n;tm[i]=t;mix.setTime(Math.min(t,dur-1e-4));F.g.updateMatrixWorld(true);const w={};for(const k of ordem){const q=F.b[k].getWorldQuaternion(Qn());const s=q.multiply(F.rw[k].clone().invert());w[k]=s.multiply(al[k]).multiply(A.rw[k])}
   for(const k of ordem){let p=A.b[k].parent;const pk=p&&p.isBone?nm(p.name):null;let pw=pk&&w[pk]?w[pk].clone():pk?A.rw[pk].clone():Qn();const l=pw.invert().multiply(w[k]);if(i){const o=tr[k],j=(i-1)*4;if(o[j]*l.x+o[j+1]*l.y+o[j+2]*l.z+o[j+3]*l.w<0)l.set(-l.x,-l.y,-l.z,-l.w)}l.toArray(tr[k],i*4)}
   const h=F.b.Hips.getWorldPosition(V());hp[i*3]=A.pos0.Hips.x+(h.x-F.rp.Hips.x)*esc*.0;hp[i*3+1]=h.y*esc;hp[i*3+2]=A.pos0.Hips.z}
  const T_=ordem.map(k=>new T.QuaternionKeyframeTrack(A.b[k].name+'.quaternion',tm,tr[k]));T_.push(new T.VectorKeyframeTrack(A.b.Hips.name+'.position',tm,hp));return new T.AnimationClip(clipe.name,dur,T_)}
// remove deslocamento horizontal do quadril
export function noLugar(clip,bone){for(const t of clip.tracks)if(t.name.endsWith('.position')&&/Hips/.test(t.name)){const v=t.values;const x=v[0],z=v[2];for(let i=0;i<v.length;i+=3){v[i]=0;v[i+2]=z*0}}clip.tracks=clip.tracks.filter(t=>!t.name.endsWith('.scale')&&(!t.name.endsWith('.position')||/Hips/.test(t.name)));return clip}

export class Motoboy{
 constructor(M,estilo){this.cor={uCap:{value:new T.Color(estilo.cap)},uJaq:{value:new T.Color(estilo.jaq)},uCal:{value:new T.Color(estilo.cal)},uTen:{value:new T.Color('#e8e6e0')}};
  this.B=new Boneco(M.rider.scene,m=>matModelo(M.riderSrc||m,{pint:true,zonas:this.cor}));this.g=new T.Group;this.g.add(this.B.g);
  this.corBag={value:new T.Color(estilo.bag)};this.bag=criaMochila(this.corBag.value);this.bag.castShadow=this.bag.receiveShadow=true;
  // bag presa às costas (Spine2)
  const s2=this.B.b.Spine2;this.B.descanso();this.B.g.updateMatrixWorld(true);const p=this.B.rp.Spine2;const o=new T.Object3D;o.position.set(0,p.y-.085,p.z-.315);o.rotation.y=Math.PI;const inv=new T.Matrix4().compose(this.B.rp.Spine2,this.B.rw.Spine2,new T.Vector3(1,1,1)).invert();o.updateMatrix();inv.multiply(o.matrix).decompose(this.bag.position,this.bag.quaternion,this.bag.scale);s2.add(this.bag);this.bagQ=this.bag.quaternion.clone();
  // celular e pacote na mão
  const cel=new T.Mesh(new T.BoxGeometry(.074,.155,.009),new T.MeshStandardMaterial({color:0x0b0c0e,roughness:.25,metalness:.4}));const tela=new T.Mesh(new T.PlaneGeometry(.067,.145),new T.MeshBasicMaterial({color:0x9fd6ff}));tela.position.z=.0052;cel.add(tela);this.cel=cel;this.telaMao=tela;cel.visible=false;this.g.add(cel);
  this.pac=pacote();this.pac.visible=false;this.g.add(this.pac);
  this.mix=new T.AnimationMixer(this.B.g);this.ac={};for(const n of['idle','walk','run','pick','give','phone']){const c=noLugar(M.clip[n].clip.clone());const a=this.mix.clipAction(c);if(n==='pick'||n==='give'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}this.ac[n]=a}
  this.atual=null;this.toca('idle',0);this.w=0;this.peso={};this.poseA=null;this.maoE=V();this.t=0}
 toca(n,f=.22,vel=1){const a=this.ac[n];a.timeScale=vel;if(this.atual===n)return a;const ant=this.atual&&this.ac[this.atual];a.reset().setEffectiveWeight(1).fadeIn(f).play();if(ant)ant.fadeOut(f);this.atual=n;return a}
 // pose de pilotagem; host = objeto da moto (já posicionado), anc = âncoras, e = estado
 pilotar(moto,anc,e,mistura=1){const B=this.B,b=B.b;let guard=null;
  if(mistura<1){guard={};for(const k in b)guard[k]=b[k].quaternion.clone();guard._p=b.Hips.position.clone()}
  B.descanso();
  // grupo do motoboy = referencial da moto
  const hp=b.Hips.position;const co=e.corpo||0,fr=e.fren||0;hp.set(anc.seat[0]-co*.075,anc.seat[1]+.115+(e.sobe||0)-Math.abs(co)*.012,anc.seat[2]+(e.recua||0));
  const to=anc.torso*(1+.25*(e.tuck||0))+(e.dobra||0);
  B.gira('Hips',X,to*.42);B.gira('Hips',Z,co*-.13);B.gira('Hips',Y,co*-.10);B.gira('Spine',X,to*.30);B.gira('Spine1',X,to*.26);B.gira('Spine2',X,to*.16);B.gira('Spine',Z,co*-.11);B.gira('Spine1',Z,co*-.09);B.gira('Spine2',Z,co*-.05);B.gira('Spine1',Y,(e.gui||0)*.16-co*.10);B.gira('Spine2',X,(e.resp||0));
  B.gira('Neck',X,-to*.42+fr*.05);B.gira('Head',X,-to*.48+(e.olhaBaixo||0)+fr*.06);B.gira('Neck',Y,(e.olha||0)*.45);B.gira('Head',Y,(e.olha||0)*.55);B.gira('Neck',Z,co*.20);B.gira('Head',Z,co*.26);
  this.g.updateMatrixWorld(true);
  const W=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(moto.dirG?moto.g.matrixWorld:moto.matrixWorld);const dirW=moto.dirG;
  for(const s of[1,-1]){const L=s>0?'Left':'Right';
   const gw=dirW.localToWorld(new T.Vector3(s*anc.grip[0]-dirW.userData.p.x,anc.grip[1]-dirW.userData.p.y,anc.grip[2]-dirW.userData.p.z));
   const off=new T.Vector3(s*.015,.045,-.075).transformDirection(moto.g.matrixWorld).multiplyScalar(.09);const alvo=gw.clone().add(off);
   if(s>0&&e.maoSolta>0){const c=W(.24,1.18,.12);alvo.lerp(c,e.maoSolta)}
   const dentro=Math.max(0,s*-co);const polo=W(s*(.75+dentro*.25),anc.grip[1]-.35-dentro*.18+fr*.10,anc.seat[2]+.15);ik2(b[L+'Arm'],b[L+'ForeArm'],b[L+'Hand'],alvo,polo);
   // punho alinhado
   const mq=moto.g.getWorldQuaternion(Qn());const r=Qn().setFromAxisAngle(Y,s*(-1.28)).premultiply(Qn().setFromAxisAngle(X,.55+(s<0?(e.acel||0)*.35:0)));const qh=mq.clone().multiply(r).multiply(B.rw[L+'Hand']);orienta(b[L+'Hand'],qh);
   const f=1-(s>0?(e.maoSolta||0)*.6:0);const ap=(e.freio||0)*(s<0?.35:0);for(const[k,a]of[['HandMiddle1',.95-ap],['HandMiddle2',1.35-ap],['HandMiddle3',.9]])B.gira(L+k,Z,-s*a*f);
   // perna
   const pe=e.pe&&e.pe[s>0?0:1];let ft;if(pe!=null&&pe>0){const chao=W(s*.33,0,anc.peg[2]+.17);chao.y=(e.chaoY??0)+.075;const pg=W(s*anc.peg[0]*.86,anc.peg[1]+.085,anc.peg[2]-.09);const m=pe*pe*(3-2*pe);ft=pg.lerp(chao,m);ft.addScaledVector(new T.Vector3(s,0,0).transformDirection(moto.g.matrixWorld),Math.sin(m*Math.PI)*.10)}else ft=W(s*anc.peg[0]*.86,anc.peg[1]+.085+(s>0?(e.marcha||0)*.035:0),anc.peg[2]-.09);
   if(e.pePerna&&e.pePerna[L])ft.copy(e.pePerna[L]);
   const pj=W(s*(.30+(e.joelho&&Math.sign(e.joelho)===s?Math.abs(e.joelho)*.55:0)),anc.seat[1]-.02,anc.seat[2]+.95);ik2(b[L+'UpLeg'],b[L+'Leg'],b[L+'Foot'],ft,pj);
   const pr=(pe||0);const qf=mq.clone().multiply(Qn().setFromAxisAngle(Y,s*.10)).multiply(Qn().setFromAxisAngle(X,.22*(1-pr)-(s>0?(e.marcha||0)*.35:0))).multiply(B.rw[L+'Foot']);orienta(b[L+'Foot'],qf)}
  if(guard){const m=mistura*mistura*(3-2*mistura);for(const k in b)b[k].quaternion.copy(guard[k].slerp(b[k].quaternion,m));hp.lerpVectors(guard._p,hp,m)}
 }
 atualizaMao(){ // posiciona celular/pacote nas mãos
  const b=this.B.b;if(this.cel.visible){const l=b.LeftHand.getWorldPosition(V()),r=b.LeftHandMiddle1.getWorldPosition(V());const p=l.lerp(r,.75);const h=b.Head.getWorldPosition(V());h.y+=.05;this.g.worldToLocal(p);this.g.worldToLocal(h);this.cel.position.copy(p).add(new T.Vector3(0,.045,.02));this.cel.lookAt(this.g.localToWorld(h.clone()))}
  if(this.pac.visible){const l=b.LeftHandMiddle1.getWorldPosition(V()),r=b.RightHandMiddle1.getWorldPosition(V());const p=l.add(r).multiplyScalar(.5);this.g.worldToLocal(p);this.pac.position.copy(p);this.pac.position.y-=.02;this.pac.position.z+=.05}}
}
export function pacote(){const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');c.fillStyle='#b98a56';c.fillRect(0,0,256,256);for(let i=0;i<2600;i++){c.fillStyle=`rgba(${Math.random()<.5?90:210},${Math.random()<.5?60:170},100,.10)`;c.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*12)}c.strokeStyle='rgba(60,35,12,.35)';c.lineWidth=2;for(const x of[64,192]){c.beginPath();c.moveTo(x,0);c.lineTo(x+4,256);c.stroke()}c.fillStyle='#f4f1e8';c.fillRect(74,96,108,76);c.fillStyle='#333';for(let i=0;i<6;i++)c.fillRect(82,106+i*10,40+Math.random()*50,4);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;
 const g=new T.Group;const s=new T.Shape;const m=new T.MeshStandardMaterial({map:t,roughness:.9,side:2});const w=.30,h=.32,d=.18;const geo=new T.BoxGeometry(w,h,d,6,6,4);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i);const k=(y/h+.5);p.setZ(i,z*(1-.55*Math.pow(k,3)));p.setX(i,x+Math.sin(y*40+z*30)*.003);if(k>.99)p.setY(i,y+Math.sin(x*60)*.004)}geo.computeVertexNormals();const b=new T.Mesh(geo,m);b.castShadow=true;b.position.y=.1;g.add(b);
 for(const z of[-.03,.03]){const a=new T.Mesh(new T.TorusGeometry(.055,.004,6,14,Math.PI),new T.MeshStandardMaterial({color:0x8a5f34,roughness:.9}));a.position.set(0,.255,z);g.add(a)}return g}
