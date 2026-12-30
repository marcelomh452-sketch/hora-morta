// Áudio: motor sincronizado ao RPM, vento, chuva, pneus, trânsito em 3D, buzinas, celular, passos e ambientes.
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
export class Som{
 constructor(){this.on=false;this.vol=.8;this.t=0}
 inicia(){if(this.c){this.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C;this.m=c.createGain();this.m.gain.value=this.vol;const k=c.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=4;this.m.connect(k);k.connect(c.destination);
  // barramento externo abafa quando se entra numa loja
  this.ext=c.createBiquadFilter();this.ext.type='lowpass';this.ext.frequency.value=20000;this.ext.connect(this.m);this.int=c.createGain();this.int.gain.value=0;this.int.connect(this.m);
  this.ru=this.ruido(3);this.mot=c.createGain();this.mot.gain.value=0;this.motF=c.createBiquadFilter();this.motF.type='lowpass';this.motF.frequency.value=1800;this.motF.Q.value=.6;this.mot.connect(this.motF);this.motF.connect(this.ext);
  this.cam=[];this.setMotor(1);
  const loop=(b,f,tipo,q,dest,g=0)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const fi=c.createBiquadFilter();fi.type=tipo;fi.frequency.value=f;fi.Q.value=q;const gn=c.createGain();gn.gain.value=g;s.connect(fi);fi.connect(gn);gn.connect(dest);s.start(0,Math.random()*2);return{s,f:fi,g:gn}};
  this.vento=loop(this.ru,500,'bandpass',.5,this.ext);this.chuva=loop(this.ru,3800,'highpass',.3,this.ext);this.chuvaG=loop(this.ru,420,'lowpass',.4,this.ext);this.pneu=loop(this.ru,1250,'bandpass',4.5,this.ext);this.rola=loop(this.ru,210,'lowpass',.8,this.ext);this.cid=loop(this.ru,190,'lowpass',.5,this.ext,.05);this.gelad=loop(this.zumb(),420,'lowpass',.7,this.int,.12);this.papo=loop(this.vozes(),1500,'lowpass',.4,this.int,.28);
  this.carros=[...Array(5)].map(()=>{const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=4;p.rolloffFactor=1.5;p.maxDistance=90;p.connect(this.ext);const a=loop(this.motorCarro(),900,'lowpass',.6,p,0),b=loop(this.ru,600,'bandpass',.6,p,0);return{p,a,b}});
  this.on=true}
 ruido(s){const c=this.c,b=c.createBuffer(1,c.sampleRate*s,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.86+w*.14;d[i]=w*.55+l*1.1}const n=2000;for(let i=0;i<n;i++){const t=i/n;d[i]=d[i]*t+d[d.length-n+i]*(1-t)}return b}
 zumb(){const c=this.c,b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++){const t=i/c.sampleRate;d[i]=.4*Math.sin(6.283*60*t)+.25*Math.sin(6.283*120*t)+.12*Math.sin(6.283*180*t)+.05*Math.sin(6.283*300*t)}return b}
 vozes(){const c=this.c,n=c.sampleRate*4,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let v=0;v<7;v++){const f0=95+Math.random()*130;let ph=0,a=0,al=0,f1=500,f2=1500,y1=0,y2=0,z1=0,z2=0;for(let i=0;i<n;i++){if(i%2600===0){al=Math.random()<.68?.3+Math.random()*.7:0;f1=300+Math.random()*500;f2=900+Math.random()*1300}a+=(al-a)*.0009;ph+=f0*(1+.05*Math.sin(i*.00016*(v+1)))/c.sampleRate;const s=(ph%1<.12?1:0)*a;const w1=6.283*f1/c.sampleRate,w2=6.283*f2/c.sampleRate;let o=s+1.94*Math.cos(w1)*y1-.945*y2;y2=y1;y1=o;let p=s+1.9*Math.cos(w2)*z1-.91*z2;z2=z1;z1=p;d[i]+=(o*.012+p*.009)}}return b}
 // pulsos de escapamento
 pulsos(rpm,cil){const c=this.c,sr=c.sampleRate,per=Math.round(sr*120/rpm/cil),N=48*cil,n=per*N,b=c.createBuffer(1,n,sr),d=b.getChannelData(0);const R=[[88,9,.9],[172,14,.75],[335,24,.5],[640,46,.32],[1250,80,.2],[2300,140,.1]].map(r=>[r[0]*(cil>1?.86:1)*(rpm/5200)**.35,r[1],r[2]]);
  for(let k=0;k<N;k++){const a=.82+Math.random()*.36,j=Math.round((Math.random()-.5)*per*.022),o=k*per+(cil===2&&k%2?Math.round(per*.08):0)+j;for(let i=0;i<per*3.4;i++){const t=i/sr;let s=0;for(const[f,q,g]of R)s+=g*Math.exp(-t*q*5)*Math.sin(6.283*f*t+f*.01);s+=(Math.random()*2-1)*Math.exp(-t*210)*.55;d[((o+i)%n+n)%n]+=s*a*Math.min(1,i/14)}}
  let m=0;for(let i=0;i<n;i++){d[i]=Math.tanh(d[i]*.8);m=Math.max(m,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]/=m;return b}
 setMotor(cil){if(!this.c)return;for(const k of this.cam){try{k.s.stop()}catch(e){}}this.cam=[1700,4200,8200].map(r=>{const s=this.c.createBufferSource();s.buffer=this.pulsos(r,cil);s.loop=true;const g=this.c.createGain();g.gain.value=0;s.connect(g);g.connect(this.mot);s.start();return{r,s,g}});this.cil=cil}
 motorCarro(){return this._mc||(this._mc=(()=>{const c=this.c,sr=c.sampleRate,n=sr*2,b=c.createBuffer(1,n,sr),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/sr;d[i]=.5*Math.sin(6.283*50*t)+.35*Math.sin(6.283*100*t+.4)+.22*Math.sin(6.283*150*t)+.12*Math.sin(6.283*225*t)+(Math.random()-.5)*.12}return b})())}
 at(p,v,k=.06){p.setTargetAtTime(v,this.c.currentTime,k)}
 passo(dt,o){if(!this.on)return;const c=this.c,A=this.at.bind(this);this.t+=dt;
  // ouvinte
  const L=c.listener,p=o.ouv,f=o.frente;if(L.positionX){A(L.positionX,p.x,.02);A(L.positionY,p.y,.02);A(L.positionZ,p.z,.02);A(L.forwardX,f.x,.02);A(L.forwardY,f.y,.02);A(L.forwardZ,f.z,.02);L.upX.value=0;L.upY.value=1;L.upZ.value=0}else{L.setPosition(p.x,p.y,p.z);L.setOrientation(f.x,f.y,f.z,0,1,0)}
  // motor
  const r=o.rpm,ac=o.acel,lig=o.ligada?1:0;const at=1/(1+Math.max(0,o.distMoto-3)*.22);const w=(a,b)=>cl((r-a)/(b-a),0,1);const g=[1-w(2300,3600),w(2300,3600)*(1-w(5600,7400)),w(5600,7400)];this.cam.forEach((k,i)=>{A(k.s.playbackRate,Math.max(.25,r/k.r),.018);A(k.g.gain,Math.sqrt(g[i])*[1,.92,.8][i],.03)});A(this.mot.gain,lig*(.20+.34*ac+r/42000)*at*(o.capacete?.72:1),.04);A(this.motF.frequency,(700+ac*4300+r*.32)*(o.capacete?.55:1),.05);
  const v=o.v;A(this.vento.g.gain,cl(v*v/950,0,1)*(o.capacete?.62:.30),.12);A(this.vento.f.frequency,320+v*26,.12);A(this.rola.g.gain,cl(v/26,0,1)*.16*at,.1);A(this.pneu.g.gain,cl(o.derrapa,0,1)*.42*at*(o.molhado>.5?.35:1),.03);A(this.pneu.f.frequency,900+v*24,.06);
  A(this.chuva.g.gain,o.chuva*.17,.5);A(this.chuvaG.g.gain,o.chuva*.24,.5);A(this.cid.g.gain,.045+.03*(1-o.noite),.8);A(this.ext.frequency,o.dentro?1100:20000,.15);A(this.int.gain,o.dentro?.5:0,.2);
  // carros próximos
  const cs=o.carros.slice().sort((a,b)=>a.dq-b.dq).slice(0,5);this.carros.forEach((k,i)=>{const q=cs[i];if(!q){A(k.a.g.gain,0,.1);A(k.b.g.gain,0,.1);return}const P=k.p;if(P.positionX){A(P.positionX,q.x,.03);A(P.positionY,.8,.03);A(P.positionZ,q.z,.03)}else P.setPosition(q.x,.8,q.z);A(k.a.s.playbackRate,(q.k===3?.55:q.k===4?1.9:.9)+q.v*.075,.08);A(k.a.g.gain,q.k===3?.75:q.k===4?.5:.36,.1);A(k.b.g.gain,cl(q.v/12,0,1)*.7,.1)});
  // vida do ambiente
  if(this.t>(this.prox||2)){this.prox=this.t+1.5+Math.random()*5;const n=o.noite,x=p.x+(Math.random()-.5)*50,z=p.z+(Math.random()-.5)*50;if(o.chuva<.3){if(n<.4&&Math.random()<.7)this.passaro(x,7,z);else if(n>.5&&Math.random()<.7)this.grilo(x,.3,z)}if(Math.random()<.14)this.latido(x,.5,z);if(Math.random()<.10)this.buzinaCarro(x,1,z,.35)}}
 onde(x,y,z,g,ref=5){const c=this.c,p=c.createPanner();p.panningModel='HRTF';p.refDistance=ref;p.rolloffFactor=1.3;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);const k=c.createGain();k.gain.value=g;k.connect(p);p.connect(this.ext);return k}
 tom(d,f,t0,dur,g,tipo='sine',f2){const c=this.c,o=c.createOscillator(),k=c.createGain(),t=c.currentTime+t0;o.type=tipo;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(g,t+Math.min(.012,dur*.2));k.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(k);k.connect(d);o.start(t);o.stop(t+dur+.02)}
 chi(d,t0,dur,g,f,tipo='bandpass',q=1){const c=this.c,s=c.createBufferSource(),fi=c.createBiquadFilter(),k=c.createGain(),t=c.currentTime+t0;s.buffer=this.ru;fi.type=tipo;fi.frequency.value=f;fi.Q.value=q;k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fi);fi.connect(k);k.connect(d);s.start(t,Math.random()*2);s.stop(t+dur)}
 passaro(x,y,z){if(!this.on)return;const d=this.onde(x,y,z,.16,8),n=2+(Math.random()*4|0),f=2300+Math.random()*2200;for(let i=0;i<n;i++)this.tom(d,f*(1+Math.random()*.2),i*.13,.09,.5,'sine',f*(.75+Math.random()*.6))}
 grilo(x,y,z){const d=this.onde(x,y,z,.05,8);for(let i=0;i<9;i++)this.tom(d,4300,i*.055,.035,.6,'triangle')}
 latido(x,y,z){const d=this.onde(x,y,z,.4,7);const n=1+(Math.random()*3|0);for(let i=0;i<n;i++){this.tom(d,430,i*.34,.13,.5,'sawtooth',180);this.chi(d,i*.34,.1,.4,900)}}
 buzinaCarro(x,y,z,g=1){if(!this.on)return;const d=this.onde(x,y,z,.22*g,9);const u=.18+Math.random()*.4;for(const f of[349,440])this.tomP(d,f,u)}
 tomP(d,f,u){const c=this.c,o=c.createOscillator(),k=c.createGain(),fi=c.createBiquadFilter(),t=c.currentTime;fi.type='lowpass';fi.frequency.value=1900;o.type='sawtooth';o.frequency.value=f;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(.7,t+.02);k.gain.setValueAtTime(.7,t+u);k.gain.linearRampToValueAtTime(0,t+u+.05);o.connect(fi);fi.connect(k);k.connect(d);o.start(t);o.stop(t+u+.08)}
 buzina(on){if(!this.on)return;const c=this.c;if(on&&!this.bz){const k=c.createGain();k.gain.value=0;k.connect(this.ext);const fi=c.createBiquadFilter();fi.type='bandpass';fi.frequency.value=1100;fi.Q.value=.5;fi.connect(k);const os=[415,523].map(f=>{const o=c.createOscillator();o.type='square';o.frequency.value=f;o.connect(fi);o.start();return o});this.at(k.gain,.30,.01);this.bz={k,os}}else if(!on&&this.bz){const b=this.bz;this.at(b.k.gain,0,.02);b.os.forEach(o=>o.stop(c.currentTime+.15));this.bz=null}}
 notif(){if(!this.on)return;[880,1174,1568].forEach((f,i)=>this.tom(this.m,f,i*.11,.26,.20,'sine'));[880,1174,1568].forEach((f,i)=>this.tom(this.m,f,.55+i*.11,.26,.18,'sine'))}
 toque(){if(!this.on)return;this.tom(this.m,1400,0,.05,.07,'sine')}
 grana(){if(!this.on)return;[1318,1760,2637].forEach((f,i)=>{this.tom(this.m,f,i*.07,.35,.14,'triangle')});this.chi(this.m,.02,.12,.10,6000,'highpass')}
 msg(){if(!this.on)return;this.tom(this.m,1046,0,.12,.14,'sine');this.tom(this.m,1318,.1,.18,.13,'sine')}
 ruim(){if(!this.on)return;this.tom(this.m,330,0,.22,.16,'triangle',220);this.tom(this.m,220,.2,.32,.15,'triangle',150)}
 batida(f){if(!this.on)return;const g=cl(f/12,.15,1);this.chi(this.ext,0,.35,g*.9,320,'lowpass');this.chi(this.ext,0,.14,g*.6,2600);for(let i=0;i<4;i++)this.tom(this.ext,300+Math.random()*1500,.02+i*.04,.16,g*.12,'square')}
 tranco(f){if(!this.on)return;this.chi(this.ext,0,.12,.22*f,190,'lowpass')}
 passoPe(m){if(!this.on)return;this.chi(this.ext,0,.07,.10,m?1500:650)}
 cambio(){if(!this.on)return;this.chi(this.ext,0,.045,.16,1700);this.tom(this.ext,170,0,.05,.12,'square')}
 seta_(){if(!this.on)return;this.chi(this.m,0,.018,.10,3200)}
 interfone(){if(!this.on)return;for(let i=0;i<2;i++){this.tom(this.m,620,i*.42,.30,.10,'square');this.tom(this.m,625,i*.42,.30,.08,'square')}}
 bomba(){if(!this.on)return;for(let i=0;i<16;i++)this.chi(this.ext,i*.12,.1,.10,500+i*22)}
 ziper(){if(!this.on)return;for(let i=0;i<22;i++)this.chi(this.m,i*.016,.02,.07,2300+i*70)}
 partida(){if(!this.on)return;for(let i=0;i<6;i++)this.chi(this.ext,i*.07,.06,.20,420)}
 volume(v){this.vol=v;if(this.m)this.m.gain.value=v}
}
