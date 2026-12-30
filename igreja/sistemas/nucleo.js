// NÚCLEO: renderizador, pós-processamento, ar com raios de sol e carregadores
import { VL } from './vela.js';
import * as THREE from 'three';
export { THREE };
export const Q = { tier: 2 };                    // qualidade: 0 baixa, 1 média, 2 alta
// iPhone/iPad: a página morre se passar da memória; lá as texturas entram menores e a cópia em CPU é solta na hora
export const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
Q.mem = iOS ? 1 : 0; Q.leve = iOS ? 1 : 0; // leve: 0 completo, 1 sombreadores baratos, 2 o mínimo
// ajuste ao vivo: o jogo mede os quadros e desliga o que pesa até ficar liso
export const viva = { ao: 1, gente: 1, meia: 0, espelho: 1, mato: 1, facho: 1, n: 0 };

let cv2d; function encolhe(t, im, name) {
  const pr = /^p_/.test(name), aux = /_(n|o)$/.test(name), lm = /^luz_/.test(name); let m = lm ? 4096 : pr ? (aux ? 192 : 384) : aux ? 512 : /^(piso|m_retabulo|papeis|vitral|g_(mulher|homem|viuva|antonio|bode|sac|entidade)$|porta$)/.test(name) ? 1024 : /^g_/.test(name) ? 512 : 768; if (Q.mem > 1) m = lm ? 2048 : m >> 1;
  const k = Math.min(1, m / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)); cv2d ||= document.createElement('canvas'); cv2d.width = w; cv2d.height = h; const c = cv2d.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, w, h);
  t.image = cv2d; t.needsUpdate = true; renderer.initTexture(t); t.image = { width: w, height: h }; mem.bytes += w * h * 4 * (t.generateMipmaps ? 1.33 : 1);
}
export const mem = { bytes: 0 };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020304);
export const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 140);
// tela muito larga e baixa (celular deitado com barra do aplicativo em cima): sem isto tudo encolhe. larga: 0 = campo de visão cheio, 1 = enquadra pela altura
export const larga = { k: 0 }; { const up = camera.updateProjectionMatrix; camera.updateProjectionMatrix = function () { const f = this.fov, a = this.aspect; if (a > 1.8 && Math.abs(larga.k) > .001) { const t = Math.tan(f * .008726646) * Math.pow(1.8 / a, .66 * larga.k); this.fov = Math.atan(t) / .008726646; up.call(this); this.fov = f; } else up.call(this); }; }
import { VT } from './vitral.js'; import { SIZES } from './pacotes.js';
export let renderer, rt, bloomA, bloomB, post, fsq, blurMat, brightMat, airA, airB, airMat, airBlur;
export const air = { sol: null, k: .02, fog: 0, fogC: new THREE.Color(), pre: null, nevoa: null }; // nevoa: material que calcula a neblina do vazio no lugar dos raios de sol

// ---------- pós-processamento ----------
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const po = { L: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -90, 0, 0)) }, c: { value: new THREE.Color(1, .58, .27) }, k: { value: 0 } }; // poeira no ar: halo em volta das lâmpadas
export const fx = { frio: 0, exposure: 1.0, fade: 1, grain: .022, vig: 1, ca: .0005, warp: 0, desat: .04, red: 0, blur: 0, longe: 0, flash: 0, pulse: 0, mel: 0, wb: 0 };
export function initRenderer(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = true;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  rt = new THREE.WebGLRenderTarget(8, 8, { ...o, samples: Q.tier > 0 && Q.leve < 2 ? (Q.leve ? 2 : 4) : 0 }); rt.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType); airA = new THREE.WebGLRenderTarget(8, 8, { ...o, depthBuffer: false }); airB = airA.clone();
  bloomA = new THREE.WebGLRenderTarget(8, 8, { ...o, depthBuffer: false }); bloomB = bloomA.clone();
  const S = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  brightMat = S({ t: { value: null }, lim: { value: 1 } }, 'varying vec2 v;uniform sampler2D t;uniform float lim;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));{/* um ponto sozinho não vira bola de luz: o brilho não passa do que há em volta */vec2 x=1.6/vec2(textureSize(t,0));float n=0.;for(int i=0;i<4;i++){vec3 q=texture2D(t,v+x*(i<2?vec2(i<1?1.:-1.,.4):vec2(-.4,i<3?1.:-1.))).rgb;n=max(n,max(q.r,max(q.g,q.b)));}float m=n*1.6+.15;if(l>m){c*=m/l;l=m;}}gl_FragColor=vec4(c*smoothstep(.9,2.4,l*lim),1.);}');
  blurMat = S({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 s=texture2D(t,v)*.227;
    s+=(texture2D(t,v+d*1.385)+texture2D(t,v-d*1.385))*.316;s+=(texture2D(t,v+d*3.231)+texture2D(t,v-d*3.231))*.0703;gl_FragColor=s;}`);
  // ar: sombra de contato + raios de sol coloridos pelos vitrais (lê o mapa de sombra do sol)
  airMat = S({ dt: { value: null }, sm: { value: null }, pi: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, sM: { value: new THREE.Matrix4() }, sc: { value: new THREE.Color() }, lk: { value: 0 }, time: { value: 0 }, px: { value: new THREE.Vector2() }, pj: { value: 1 }, ao: { value: 1 }, hs: { value: 0 }, uLa: po.L, uLc: po.c, uPo: po.k, uVp: VL.uVp, uVc: VL.uVc, uVs: VL.uVs, uVh: VL.uVh, ...VT.u }, `
    varying vec2 v;uniform highp sampler2D dt;uniform highp sampler2DShadow sm;uniform mat4 pi,cw,sM;uniform vec3 sc;uniform float lk,time,pj,ao,hs;uniform vec2 px;uniform vec4 uLa[10];uniform vec3 uLc,uVp,uVc;uniform float uPo,uVh;uniform samplerCube uVs;${VT.g}
    float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    vec3 vp(vec2 u){float d=texture2D(dt,u).r;if(d>.99999){vec2 k=px*2.;d=min(min(texture2D(dt,u+vec2(k.x,0.)).r,texture2D(dt,u-vec2(k.x,0.)).r),min(texture2D(dt,u+vec2(0.,k.y)).r,texture2D(dt,u-vec2(0.,k.y)).r));} /* fresta de um ponto: usa a parede do lado */ vec4 p=pi*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec3 p=vp(v);float z=-p.z;float n0=ig(gl_FragCoord.xy);float occ=0.;
      if(ao>.0&&z<18.){vec3 a=vp(v+vec2(px.x,0.))-p,b=p-vp(v-vec2(px.x,0.)),c=vp(v+vec2(0.,px.y))-p,d=p-vp(v-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 N=normalize(cross(dx,dy));
        float R=.30,rs=R*pj/z;rs=min(rs,.2);for(int i=0;i<${Q.leve ? 5 : 9};i++){float f=(float(i)+n0)/${Q.leve ? '5.' : '9.'},an=f*15.7+n0*6.28;vec2 o=vec2(cos(an),sin(an))*rs*(.12+.88*f)*vec2(px.x/px.y,1.);vec3 q=vp(v+o)-p;float l=dot(q,q);float fo=max(0.,1.-l/(R*R*1.6));occ+=max(0.,dot(q,N)-.012*z)/(l+.004)*fo*${Q.leve ? '.086' : '.048'};}occ=min(1.,occ*ao)*smoothstep(18.,12.,z);}
      vec3 air=vec3(0.);if(lk>.0001&&hs>.5){vec3 W=(cw*vec4(p,1.)).xyz,O=cw[3].xyz,D=W-O;float L=length(D);D/=L;float T=min(L,20.);const int K=${Q.leve ? 9 : 20};float st=T/float(K);float ph=.85+1.7*pow(max(dot(D,uSol),0.),4.)+.35*pow(max(-dot(D,uSol),0.),3.);
        for(int i=0;i<K;i++){vec3 q=O+D*((float(i)+n0)*st);float dn=(q.z<17.4&&q.y<7.7&&((abs(q.x)<5.4&&q.z>-.6)||(abs(q.x)<3.3&&q.z>-7.3)))?1.:0.;if(dn<.5)continue;vec4 k=sM*vec4(q,1.);float sh=1.;if(all(greaterThan(k.xy,vec2(0.)))&&all(lessThan(k.xy,vec2(1.))))sh=textureLod(sm,vec3(k.xy,k.z-.0008),0.);if(sh>.01)air+=vt(q)*sh*dn*(.55+.9*ns(q*1.3+vec3(time*.03,-time*.02,time*.02)))*st;}
        air*=lk*ph*sc;}
      if(uPo>.0001){vec3 O=cw[3].xyz,D=(cw*vec4(p,1.)).xyz-O;float L=min(length(D),40.);D/=max(length(D),1e-4);
        for(int i=0;i<10;i++){if(uLa[i].w<.002)continue;vec3 o=O-uLa[i].xyz;float b=dot(o,D),h=sqrt(max(dot(o,o)-b*b,.0040));air+=uLc*uLa[i].w*uPo*(atan((L+b)/h)-atan(b/h))/h;}
        if(uVh>.01&&uVc.r>.004){vec3 o=O-uVp;float b=dot(o,D),h=sqrt(max(dot(o,o)-b*b,.0016)),t0=atan(b/h),t1=atan((L+b)/h),s=0.;for(int i=0;i<${Q.leve ? 4 : 8};i++){vec3 q=o+D*(h*tan(mix(t0,t1,(float(i)+n0)/${Q.leve ? '4.' : '8.'}))-b);float l=length(q);s+=step(l-.06,textureLod(uVs,q,0.).r*26.)*(.55+.9*ns((q+uVp)*2.1+vec3(time*.05,-time*.03,time*.04)))*smoothstep(9.,3.,l);}air+=uVc*uVh*uPo*1.7*s/${Q.leve ? '4.' : '8.'}*(t1-t0)/h;}}
      gl_FragColor=vec4(air,occ);}`);
  airBlur = S({ t: { value: null }, dt: { value: null }, d: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(.05, 140) } }, `varying vec2 v;uniform sampler2D t;uniform highp sampler2D dt;uniform vec2 d,nf;float Z(vec2 u){return nf.x*nf.y/(nf.y-(nf.y-nf.x)*texture2D(dt,u).r);}void main(){vec4 s=texture2D(t,v);float w=1.,z=Z(v);for(int i=-3;i<=3;i++){if(i==0)continue;vec2 u=v+d*float(i);float k=exp(-float(i*i)*.10)*step(abs(Z(u)-z),.06*z+.04);s+=texture2D(t,u)*k;w+=k;}gl_FragColor=s/w;}`);
  post = S({ frio: { value: 0 }, nv: { value: 0 }, ar: { value: null }, dt: { value: null }, nf: { value: new THREE.Vector2(.05, 140) }, aon: { value: 0 }, wb: { value: 0 }, fs: { value: 0 }, bc: { value: new THREE.Color(1, .94, .82) }, fg: { value: 0 }, fc: { value: new THREE.Color() }, exp2: { value: 1 }, t: { value: null }, b: { value: null }, time: { value: 0 }, exposure: { value: 1 }, fade: { value: 1 }, grain: { value: 0 }, vig: { value: 1 }, ca: { value: 0 }, warp: { value: 0 }, desat: { value: 0 }, red: { value: 0 }, blur: { value: 0 }, longe: { value: 0 }, flash: { value: 0 }, pulse: { value: 0 }, mel: { value: 0 }, asp: { value: 1 } }, `
    varying vec2 v;uniform sampler2D t,b,ar;uniform highp sampler2D dt;uniform vec2 nf;uniform vec3 bc,fc;uniform float frio,nv,wb,fs,aon,fg,exp2,time,exposure,fade,grain,vig,ca,warp,desat,red,blur,longe,flash,pulse,mel,asp;float nq(vec2 p);
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 u=v,c=v-.5;float r=dot(c,c);
      u=.5+c*(1.-pulse*.03*(1.-r*2.));
      u+=warp*.02*vec2(sin(v.y*9.+time*1.7)+.5*sin(v.y*23.-time*3.1),cos(v.x*8.+time*1.3));
      float mv=0.,mb=0.;if(mel>.004){
      // película de sangue no olho: massa mole que escorre em fios, com beirada grossa que entorta o que está atrás
      vec2 q=vec2(v.x*asp,v.y),w=vec2(nq(q*2.3+vec2(0.,time*.05)),nq(q*2.3+vec2(7.,time*.05+3.)))-.5;float n1=nq(q*vec2(3.2,1.1)+w*1.3+vec2(0.,time*.10)),n2=nq(q*vec2(7.5,2.1)+w*2.+vec2(5.,time*.17));
      // fios finos, quase retos, cada um no seu passo; a ponta é só um pouco mais cheia que o rastro
      float fi=0.;for(int j=0;j<2;j++){float es=j==0?17.:29.,cx=q.x*es+float(j)*.37+(nq(vec2(floor(q.x*es),v.y*3.2))-.5)*.0,ci=floor(cx),c1=h(vec2(ci,3.+float(j))),c2=h(vec2(ci,8.+float(j)));if(c1<(j==0?.62:.80))continue;float pf=fract(time*(.020+.045*c2)+c1*7.)*1.55-.15,dx=abs(fract(cx)-.5-(c2-.5)*.4-(nq(vec2(ci*3.7,v.y*5.))-.5)*.16)/es,dy=pf*(.4+.6*c2)-(1.-v.y),la=(j==0?.0042:.0026)*(.6+.7*c2),g=la*mix(.35,1.,smoothstep(.30,.0,dy))*(1.+.55*smoothstep(.030,.006,dy))*smoothstep(-.006,.010,dy);fi=max(fi,smoothstep(g,g*.45,dx)*step(-.006,dy)*smoothstep(.95,.30,dy));}
      float F=n1*.62+n2*.38+(.5-v.y)*.38+(r-.12)*.62,th=1.22-1.42*mel,e=F-th;mv=smoothstep(0.,.085,e);float fk=fi*smoothstep(.0,.12,mel);mv=max(mv,fk*.85);mb=smoothstep(.0,.03,mv)*smoothstep(.75,.15,mv);u+=vec2(w.x,w.y+.25)*.035*mv*(1.-.6*mv);}
      vec2 d=c*(ca+warp*.006+pulse*.004)*(1.+r*6.);
      vec3 k=vec3(texture2D(t,u+d).r,texture2D(t,u).g,texture2D(t,u-d).b);
      float bz=blur;if(longe>.01){float q_=texture2D(dt,u).r,z_=nf.x*nf.y/(nf.y-(nf.y-nf.x)*q_);bz+=longe*smoothstep(1.35,4.2,z_);}if(bz>.01){float tp=3.2/exposure;vec3 s=min(k,vec3(tp));float ro=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=1;i<7;i++){float a=float(i)*2.4+ro;vec2 o=vec2(cos(a),sin(a))*bz*.012*sqrt(float(i));s+=min(texture2D(t,u+o).rgb,vec3(tp));}k=s/7.;}
      float dz=texture2D(dt,u).r,z=nf.x*nf.y/(nf.y-(nf.y-nf.x)*dz);if(fg>0.)k=mix(k,fc,(1.-exp(-max(0.,z-28.)*fg))*(dz>.9999?0.:1.));if(nv>.5){vec2 sA=vec2(textureSize(ar,0)),gA=u*sA-.5,iA=floor(gA),fA=gA-iA;vec4 a=vec4(0.);float wA=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2),float(i/2)),q=(iA+o+.5)/sA;float zq=texture2D(dt,q).r;zq=nf.x*nf.y/(nf.y-(nf.y-nf.x)*zq);float w=(mix(1.-fA.x,fA.x,o.x)*mix(1.-fA.y,fA.y,o.y)+.02)/(.015+abs(zq-z)/z);a+=texture2D(ar,q)*w;wA+=w;}a/=wA;k=k*a.a+a.rgb;}else if(aon>.5){vec2 sA=vec2(textureSize(ar,0)),gA=u*sA-.5,iA=floor(gA),fA=gA-iA;vec4 a=vec4(0.);float wA=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2),float(i/2)),q=(iA+o+.5)/sA;float zq=texture2D(dt,q).r;zq=nf.x*nf.y/(nf.y-(nf.y-nf.x)*zq);float w=(mix(1.-fA.x,fA.x,o.x)*mix(1.-fA.y,fA.y,o.y)+.02)/(.03+abs(zq-z)/z);a+=texture2D(ar,q)*w;wA+=w;}a/=wA;k*=mix(vec3(1.),vec3(.16,.12,.10),a.a*.85);k+=a.rgb;}
      vec3 bl=texture2D(b,u).rgb;k+=bl*.42*fs;if(mv>0.){k=mix(k,k*vec3(.30,.010,.008)*(1.25-.5*mv)+vec3(.0042,.0001,.0001),mv*.96);k+=vec3(.012,.0030,.0026)*mb*smoothstep(.0,.2,mel);}
      k*=exposure*exp2*mix(vec3(1.),vec3(.86,1.0,1.36),wb);k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.-desat);if(frio>.01){float l_=dot(k,vec3(.3,.59,.11)),s_=1.-smoothstep(.0,.16,l_);k=mix(k,mix(vec3(l_),k,.62)*vec3(.72,.98,1.30),frio*s_);}
      k*=mix(1.,smoothstep(1.05,.18,length(c*vec2(1.,.92))*1.18),vig*.5);
      k*=1.-red*.25*r*3.;k+=vec3(.30,.0,.0)*red*(r*r*1.6+.01);
      float lu=dot(k,vec3(.3,.59,.11));k=aces(k*1.02);k=pow(k,vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.16);
      k+=vec3(flash);
      float n=h(gl_FragCoord.xy+fract(time*7.13)*431.)-.5;float l=dot(k,vec3(.333));k+=n*grain*(1.25-l);
      gl_FragColor=vec4(k*fade,1.);}`);
  fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); fsq.frustumCulled = false;
  resize(); addEventListener('resize', resize);
}
export const previa = { t: { value: null }, rs: { value: new THREE.Vector2(0, 0) }, on: false, h: 0 }; let rtP, copiaMat; // quadro anterior em meia resolução: a refração do vidro lê daqui
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fscene = new THREE.Scene();
export let resScale = 1;
export function setRes(s) { resScale = s; resize(); }
export function resize() {
  if (!renderer) return; const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight);
  const pr = Math.min(devicePixelRatio || 1, Q.leve > 1 ? 1 : Q.leve ? 1.35 : [1, 1.5, 2.1][Q.tier]) * resScale;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  const W = Math.floor(w * pr), H = Math.floor(h * pr); rt.setSize(W, H); airA.setSize(W >> 1, H >> 1); airB.setSize(W >> 1, H >> 1);
  rtP && rtP.setSize(W >> 1, H >> 1); previa.h = H; previa.rs.value.set(rtP ? 1 / W : 0, 1 / H); bloomA.setSize(W >> 2, H >> 2); bloomB.setSize(W >> 2, H >> 2);
  camera.aspect = w / h; camera.userData.baseFov = w / h > 1 ? 62 : 78; camera.updateProjectionMatrix();
}
export function pass(m, target) { fsq.material = m; if (!fsq.parent) fscene.add(fsq); renderer.setRenderTarget(target); renderer.render(fscene, ortho); }
export function draw(t) {
  air.pre && air.pre(); renderer.setRenderTarget(rt); renderer.render(scene, camera);
  const L = air.sol, U = airMat.uniforms, nv = air.nevoa, aon = Q.tier > 0 && !nv; post.uniforms.nv.value = nv ? 1 : 0; post.uniforms.aon.value = aon ? 1 : 0; post.uniforms.dt.value = rt.depthTexture; post.uniforms.fs.value = 1; post.uniforms.fg.value = air.fog; post.uniforms.fc.value.copy(air.fogC); brightMat.uniforms.lim.value = fx.exposure;
  if (nv) { const u = nv.uniforms; u.dt.value = rt.depthTexture; u.pi.value.copy(camera.projectionMatrixInverse); u.cw.value.copy(camera.matrixWorld); pass(nv, airA); airBlur.uniforms.dt.value = rt.depthTexture; airBlur.uniforms.t.value = airA.texture; airBlur.uniforms.d.value.set(1 / airA.width, 0); pass(airBlur, airB); airBlur.uniforms.t.value = airB.texture; airBlur.uniforms.d.value.set(0, 1 / airA.height); pass(airBlur, airA); post.uniforms.ar.value = airA.texture; }
  if (aon) {
    U.dt.value = rt.depthTexture; const m = L && L.shadow.map; U.hs.value = m && m.depthTexture ? 1 : 0; if (U.hs.value) U.sm.value = m.depthTexture; U.pi.value.copy(camera.projectionMatrixInverse); U.cw.value.copy(camera.matrixWorld); if (L) { U.sM.value.copy(L.shadow.matrix); U.sc.value.copy(L.color).multiplyScalar(L.intensity); U.lk.value = viva.facho ? air.k : 0; } U.time.value = t % 1000; U.px.value.set(1 / airA.width, 1 / airA.height); U.pj.value = camera.projectionMatrix.elements[5] * .5; U.ao.value = viva.ao;
    pass(airMat, airA); airBlur.uniforms.dt.value = rt.depthTexture; airBlur.uniforms.t.value = airA.texture; airBlur.uniforms.d.value.set(1 / airA.width, 0); pass(airBlur, airB); airBlur.uniforms.t.value = airB.texture; airBlur.uniforms.d.value.set(0, 1 / airA.height); pass(airBlur, airA); post.uniforms.ar.value = airA.texture;
  }
  if (previa.on) { if (!rtP) { rtP = new THREE.WebGLRenderTarget(rt.width >> 1, rt.height >> 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); previa.t.value = rtP.texture; copiaMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VS, fragmentShader: 'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}', depthTest: false, depthWrite: false }); previa.rs.value.set(1 / rt.width, 1 / rt.height); previa.h = rt.height; } copiaMat.uniforms.t.value = rt.texture; pass(copiaMat, rtP); }
  brightMat.uniforms.t.value = rt.texture; pass(brightMat, bloomA);
  for (let i = 0; i < (Q.leve ? 3 : 4); i++) { const e_ = 1 + i * .75;
    blurMat.uniforms.t.value = bloomA.texture; blurMat.uniforms.d.value.set(e_ / bloomA.width, 0); pass(blurMat, bloomB);
    blurMat.uniforms.t.value = bloomB.texture; blurMat.uniforms.d.value.set(0, e_ / bloomA.height); pass(blurMat, bloomA);
  }
  const u = post.uniforms; u.t.value = rt.texture; u.b.value = bloomA.texture; u.time.value = t % 1000; for (const k in fx) if (u[k]) u[k].value = fx[k];
  pass(post, null);
}

// ---------- carregadores ----------
export const load = { total: 0, done: 0, cb: null };
const tick = () => { load.done++; !SIZES && load.cb && load.cb(load.done / load.total); };
const BASE = new URL('../', import.meta.url).href; export const url = p => BASE + p;
// arquivos soltos no desenvolvimento; na versão publicada vêm em pacotes [u32 índice][JSON][dados]
const PK = {}; let got = 0; const ALL = SIZES ? Object.values(SIZES).reduce((a, p) => a + p.partes.reduce((q, f) => q + f[1], 0), 0) : 1;
async function pacote(n) {
  return PK[n] ||= (async () => {
    const P = SIZES[n]; let out = new Uint8Array(P.bytes), at = 0;
    for (const [f, len, b64] of P.partes) {
      let r; for (let k = 0; ; k++) { try { r = await fetch(url(f)); if (!r.ok) throw Error(r.status); break; } catch (e) { if (k > 1) throw Error('falha ao baixar ' + f); await new Promise(q => setTimeout(q, 900)); } }
      if (b64) { const s = (await r.json()).b64; if (Uint8Array.fromBase64) out.set(Uint8Array.fromBase64(s), at); else { let q = at; for (let i = 0; i < s.length; i += 262144) { const t = atob(s.slice(i, i + 262144)); for (let k = 0; k < t.length; k++) out[q++] = t.charCodeAt(k); } } got += len; load.cb && load.cb(got / ALL * .95); }
      else { const rd = r.body.getReader(); let q = at; for (;;) { const { done, value } = await rd.read(); if (done) break; out.set(value, q); q += value.length; got += value.length; load.cb && load.cb(got / ALL * .95); } }
      at += len;
    }
    if (P.gz) out = new Uint8Array(await new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const k = new Uint32Array(out.buffer, 0, 1)[0], ix = JSON.parse(new TextDecoder().decode(out.subarray(4, 4 + k))); return { get: x => { const e = ix[x]; return e && out.slice(4 + k + e[0], 4 + k + e[0] + e[1]).buffer; }, solta() { out = null; } };
  })();
}
const EXT = { sons: '.mp3', texturas: '.webp', modelos: '.glb' };
export async function file(d, n) { if (SIZES) return (await pacote(d)).get(n); const r = await fetch(url(d + '/' + n + (/\.\w+$/.test(n) ? '' : EXT[d]))); return r.ok ? r.arrayBuffer() : null; }
export async function getBuf(p) { load.total++; const [d, n] = p.split('/'), b = await file(d, n.replace(/\.glb$/, '')); if (!b) throw Error('falta ' + p); tick(); return b; }
const texCache = new Map(), fila = [], VAZIA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; let ativas = 0;
const anda = () => { while (ativas < (Q.mem ? 3 : 12) && fila.length) { ativas++; fila.shift()(() => { ativas--; anda(); }); } };
export const soltaPacotes = () => { for (const k in PK) delete PK[k]; if (cv2d) cv2d.width = cv2d.height = 1; };
export function tex(name, srgb = true, rep = true) {
  const key = name + srgb; if (texCache.has(key)) return texCache.get(key);
  const t = new THREE.Texture(); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Q.leve ? 2 : 8; t.flipY = false; texCache.set(key, t); load.total++;
  fila.push(fim => { // poucas de cada vez: abrir 120 imagens juntas derruba o Safari
    const im = new Image(); let u = null; const acaba = () => { im.onload = im.onerror = null; if (u) URL.revokeObjectURL(u); if (Q.mem) im.src = VAZIA; tick(); fim(); };
    im.onload = () => { try { if (Q.mem) encolhe(t, im, name); else { t.image = im; t.needsUpdate = true; } } catch (e) { console.warn('textura', name, e); } acaba(); }; im.onerror = () => { console.warn('textura', name); acaba(); };
    if (SIZES) file('texturas', name).then(b => { u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); im.src = u; }).catch(() => im.onerror && im.onerror()); else im.src = url('texturas/' + name + '.webp');
  }); anda(); return t;
}
const TA = { f: Float32Array, b: Int8Array, B: Uint8Array, H: Uint16Array, I: Uint32Array };
export function unpack(buf) {
  const n = new Uint32Array(buf, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  for (const m of head.meshes) {
    const g = m.geo = new THREE.BufferGeometry();
    for (const k in m.attr) { const [o, c, t, s, nz] = m.attr[k], a = new THREE.BufferAttribute(new TA[t](buf, 4 + n + o, c), s, !!nz); k === 'index' ? g.setIndex(a) : g.setAttribute(k, a); }
  }
  return head;
}
