// Motor gráfico: uniforms compartilhados, materiais PBR em texture array, céu, mapa de luz, reflexo planar e pós-processamento.
import * as T from 'three';

export const QUAL={
  baixa:{nome:'Baixo',esc:.8,px:1.15,sombra:1024,sombraR:36,refl:0,msaa:0,ao:0,bloom:1,blur:0,raios:0,dist:120,peds:9,carros:12,tex:512,detalhe:42,lod:12,chuva:900,espelho:0,fps:60},
  media:{nome:'Médio',esc:.95,px:1.6,sombra:1024,sombraR:44,refl:.28,msaa:2,ao:6,bloom:1,blur:1,raios:1,dist:165,peds:14,carros:18,tex:1024,detalhe:55,lod:18,chuva:1600,espelho:1,fps:60},
  alta:{nome:'Alto',esc:1,px:1.6,sombra:2048,sombraR:55,refl:.42,msaa:4,ao:8,taa:1,bloom:1,blur:1,raios:1,dist:220,peds:20,carros:28,tex:1024,detalhe:80,lod:28,chuva:3000,espelho:1,fps:30},
  ultra:{nome:'Ultra',esc:1,px:2,sombra:4096,sombraR:70,refl:.60,msaa:4,ao:16,taa:1,verniz:1,bloom:1,blur:1,raios:1,dist:280,peds:28,carros:38,tex:1024,detalhe:110,lod:45,chuva:4500,espelho:1,fps:30},
  cinema:{nome:'Cinematográfico',esc:1,px:2.5,sombra:4096,sombraR:60,refl:.8,msaa:4,ao:20,taa:1,verniz:1,bloom:1,blur:1,raios:1,dist:300,peds:30,carros:40,tex:1024,detalhe:130,lod:60,chuva:5500,espelho:1,fps:30}
};
export const U={
  uNuv:{value:0},uTime:{value:0},uMolhado:{value:0},uPoca:{value:0},uChuva:{value:0},uNoite:{value:0},uOcup:{value:0},
  uRuido:{value:null},uA:{value:null},uB:{value:null},
  uLuz:{value:null},uLuzC:{value:new T.Vector2()},uLuzS:{value:170},
  uRefl:{value:null},uReflM:{value:new T.Matrix4()},uReflOn:{value:0},
  uSolDir:{value:new T.Vector3(0,1,0)},uSolCor:{value:new T.Color(1,1,1)},
  uFogCor:{value:new T.Color(.6,.7,.8)},uFogSol:{value:new T.Color(1,.8,.6)},uFogD:{value:.004},uCam:{value:new T.Vector3()}
};
export const CAMADAS=['asfalto','portuguesa','tijolo','terra','reboco','reboco2','descascado','concreto','porta','telha','zinco','azulejo','calcada','paver','ladrilho','grama','pedra','piso','granito','liso'];
export const LAY=Object.fromEntries(CAMADAS.map((n,i)=>[n,i]));
// metros por repetição de cada textura
export const TILE=[4,2.4,1.55,4,2.2,3,2.6,3,2.2,2.6,2.2,1.5,2.4,2.4,2,5,2.4,1.8,2.4,1];

// ---------- carregamento com progresso ----------
export const prog={n:0,t:0,cb:null};
function passo(){prog.n++;prog.cb&&prog.cb(prog.n/prog.t)}
export const base=new URL('../assets/',import.meta.url).href;
export async function img(p){prog.t++;const r=await fetch(base+p);if(!r.ok)throw Error('Arquivo não carregou: '+p);const b=await r.blob();const i=await createImageBitmap(b);passo();return i}
const GANHO={asfalto:[1.75,1.72,1.66],tijolo:[1.12,1.10,1.08],concreto:[1.08,1.08,1.06],telha:[1.05,1.05,1.05],portuguesa:[1.12,1.12,1.12]};
export async function texArrays(size){
  const n=CAMADAS.length,A=new Uint8Array(size*size*4*n),B=new Uint8Array(size*size*4*n);
  const cv=document.createElement('canvas');cv.width=cv.height=size;const c=cv.getContext('2d',{willReadFrequently:true});
  const px=im=>{c.drawImage(im,0,0,size,size);im.close&&im.close();return c.getImageData(0,0,size,size).data};
  const um=async(nome,l)=>{
    const o=l*size*size*4,m=size*size;
    if(nome==='liso'){for(let i=0;i<m;i++){const g=235+Math.random()*12;A[o+i*4]=A[o+i*4+1]=A[o+i*4+2]=g;A[o+i*4+3]=150;B[o+i*4]=B[o+i*4+1]=128;B[o+i*4+2]=255;B[o+i*4+3]=0}return}
    const [a,b,r]=await Promise.all([img(`t/${nome}_c.webp`),img(`t/${nome}_n.webp`),img(`t/${nome}_r.webp`)]);
    let d=px(a);const gn=GANHO[nome]||[1,1,1];let me=1;if(nome==='reboco'||nome==='reboco2'){let s=0;for(let i=0;i<m;i+=7)s+=d[i*4+1];me=222/(s/(m/7))}
    if(nome==='asfalto'){let s=0;for(let i=0;i<m;i++)s+=d[i*4+1];s/=m;for(let i=0;i<m*4;i++)d[i]=s+(d[i]-s)*.55}
    const ds={tijolo:.30,telha:.24,ladrilho:.12}[nome];if(ds)for(let i=0;i<m;i++){const l=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;for(let k=0;k<3;k++)d[i*4+k]+=(l-d[i*4+k])*ds}
    for(let i=0;i<m;i++){A[o+i*4]=Math.min(255,d[i*4]*gn[0]*me);A[o+i*4+1]=Math.min(255,d[i*4+1]*gn[1]*me);A[o+i*4+2]=Math.min(255,d[i*4+2]*gn[2]*me)}
    d=px(b);for(let i=0;i<m;i++){B[o+i*4]=d[i*4];B[o+i*4+1]=d[i*4+1]}
    d=px(r);for(let i=0;i<m;i++){B[o+i*4+2]=d[i*4];A[o+i*4+3]=d[i*4+1];B[o+i*4+3]=d[i*4+2]}
  };
  for(let i=0;i<n;i+=4)await Promise.all(CAMADAS.slice(i,i+4).map((x,k)=>um(x,i+k)));
  const mk=(d,s)=>{const t=new T.DataArrayTexture(d,size,size,n);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=s?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=size>600?8:4;t.needsUpdate=true;return t};
  U.uA.value=mk(A,true);U.uB.value=mk(B,false);
}
// ruído periódico RGBA
export function ruido(s=256){
  const d=new Uint8Array(s*s*4);const g=[];
  const val=(per,seed)=>{const r=[];let x=seed*9301+49297;for(let i=0;i<per*per;i++){x=(x*16807)%2147483647;r.push(x/2147483647)}return(u,v)=>{u=u*per;v=v*per;const a=Math.floor(u),b=Math.floor(v);let f=u-a,h=v-b;f=f*f*(3-2*f);h=h*h*(3-2*h);const q=(i,j)=>r[((j%per+per)%per)*per+((i%per+per)%per)];return(q(a,b)*(1-f)+q(a+1,b)*f)*(1-h)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*h}};
  for(let c=0;c<4;c++){const o=[];const b=[4,7,13,32][c];for(let k=0;k<5;k++)o.push(val(Math.min(b<<k,128),c*13+k*5+3));g.push(o)}
  for(let y=0;y<s;y++)for(let x=0;x<s;x++)for(let c=0;c<4;c++){let v=0,a=.5,t=0;for(const f of g[c]){v+=f(x/s,y/s)*a;t+=a;a*=.5}d[(y*s+x)*4+c]=Math.max(0,Math.min(255,((v/t-.5)*1.7+.5)*255))}
  const t=new T.DataTexture(d,s,s);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.uRuido.value=t;return t;
}

// ---------- remendo comum dos materiais ----------
const V_PARS=`varying vec3 vW;varying vec3 vWN;
#ifdef ARR
attribute float layer;varying vec2 vU2;varying float vL;
#endif
#ifdef JANELA
varying vec2 vU2;
#endif
#if defined(ZONAS)||defined(GRAF)
varying vec3 vBind;
#endif
`;
const V_BODY=`{vec4 wp_=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp_=instanceMatrix*wp_;
#endif
vW=(modelMatrix*wp_).xyz;vec3 on_=objectNormal;
#ifdef USE_INSTANCING
on_=mat3(instanceMatrix)*on_;
#endif
vWN=normalize(mat3(modelMatrix)*on_);}
#ifdef ARR
vU2=uv;vL=layer;
#endif
#ifdef JANELA
vU2=uv;
#endif
#if defined(ZONAS)||defined(GRAF)
vBind=position;
#endif
`;
const F_PARS=`varying vec3 vW;varying vec3 vWN;
uniform float uTime,uMolhado,uPoca,uChuva,uNoite,uOcup,uLuzS,uFogD,uReflOn;uniform sampler2D uRuido,uLuz,uRefl;uniform vec2 uLuzC;uniform mat4 uReflM;
uniform vec3 uSolDir,uSolCor,uFogCor,uFogSol,uCam;uniform float uNuv;
#ifdef ARR
precision highp sampler2DArray;uniform sampler2DArray uA,uB;varying vec2 vU2;varying float vL;vec4 bT;
#endif
#ifdef JANELA
varying vec2 vU2;
#endif
#ifdef PINTURA
uniform vec3 uPint;uniform float uPintR;float mP;
#endif
#ifdef GRAF
varying vec3 vBind;uniform sampler2D uGraf;
#endif
#ifdef ZONAS
varying vec3 vBind;uniform vec3 uCap,uJaq,uCal,uTen;
#endif
float gPoca=0.;float gW=0.;float gBorda=0.;
#if defined(CHAO)&&defined(ARR)
// asfalto: faixa de rodagem polida, óleo, sarjeta, remendos, trincas seladas e desgaste
float hs_(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
vec4 asfalto_(vec4 t,vec3 vc_){vec2 p=vW.xz;float D=length(uCam-vW);float l=dot(t.rgb,vec3(.3333));vec3 b=vec3(.118,.116,.112);
 t.rgb=b*mix(1.,clamp(l/.105,.35,2.2),mix(.42,.12,clamp(D/38.,0.,1.)));
 vec4 g=texture2D(uRuido,p*.019),q=texture2D(uRuido,p*.083);t.rgb*=mix(.80,1.24,g.r)*mix(.90,1.10,q.g);
 // remendos retangulares
 for(int i=0;i<2;i++){vec2 c=p/vec2(8.7,6.1)+float(i)*vec2(3.7,1.9),e=floor(c);float h=hs_(e+float(i)*17.);if(h<.34){vec2 f=(fract(c)-.5)*vec2(8.7,6.1)-vec2(h*9.-1.,hs_(e+3.)*2.-1.);vec2 z=vec2(.6+hs_(e+5.)*2.1,.45+hs_(e+9.)*1.1);float d=max(abs(f.x)-z.x,abs(f.y)-z.y)+(q.b-.5)*.10;t.rgb*=mix(1.,mix(.70,.93,hs_(e+11.)),smoothstep(.02,-.02,d));t.rgb*=mix(1.,.55,smoothstep(.045,.012,abs(d))*.8);}}
 // trincas
 float r1=abs(texture2D(uRuido,p*.061+.3).g-.5),r2=abs(texture2D(uRuido,p*.137).b-.5);float mk=smoothstep(.56,.72,g.b);float fw=.0016+D*.00016;
 float tr=(1.-smoothstep(fw,fw*2.6,r1))*mk+(1.-smoothstep(fw,fw*2.4,r2))*smoothstep(.55,.72,g.g)*.8;t.rgb*=1.-.66*clamp(tr,0.,1.)*smoothstep(48.,14.,D);
 if(vc_.b<.02){float h=vc_.g*10.,s=(vc_.r*2.-1.)*h,a=abs(s);float c1=h>9.?3.45:h>7.?1.85:2.25,c2=h>9.?7.25:h>7.?5.35:99.;float dl=min(abs(a-c1),abs(a-c2));
  float roda=exp(-pow((dl-.78)/.27,2.));float oleo=exp(-pow(dl/.33,2.))*smoothstep(.35,.7,q.r);
  t.rgb*=mix(1.,.80,roda*(.55+.45*g.g));t.a*=mix(1.,.80,roda);t.rgb*=mix(1.,.70,oleo);
  gBorda=smoothstep(1.15,.05,h-a);t.rgb=mix(t.rgb,vec3(.150,.132,.105)*(.7+.6*q.g),gBorda*.55*smoothstep(.25,.6,q.r+.12));}
 return t;}
#endif
vec3 luzCidade(vec3 n){vec2 q=(vW.xz-uLuzC)/uLuzS+.5;vec2 b=smoothstep(vec2(0.),vec2(.06),q)*smoothstep(vec2(1.),vec2(.94),q);
 vec3 L=texture2D(uLuz,q+n.xz*.006).rgb*b.x*b.y;float h=vW.y;return L*1.9*(.42+.58*max(n.y,0.)+.22*(1.-abs(n.y)))*(1.-smoothstep(5.5,11.,h)*.93);}
vec3 nevoa(vec3 c){c=min(max(c,vec3(0.)),vec3(14.));if(!(c.r+c.g+c.b<99.))c=vec3(0.);vec3 d=vW-uCam;float D=length(d);d/=max(D,.001);float hh=exp(-max(vW.y,0.)*.018);float f=1.-exp(-pow(D*uFogD,1.35)*mix(.55,1.,hh));
 float s=pow(max(dot(d,uSolDir),0.),6.);vec3 fc=mix(uFogCor,uFogSol,s*.75);
 vec2 q=(vW.xz-uLuzC)/uLuzS+.5;fc+=texture2D(uLuz,q,3.).rgb*.05*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*uNoite;
 return mix(c,fc,clamp(f,0.,1.));}
mat3 tbn_(vec3 p,vec3 N,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 e=cross(b,N),f=cross(N,a);vec3 t=e*c.x+f*d.x,s=e*c.y+f*d.y;float m=max(dot(t,t),dot(s,s));float k=m==0.?0.:inversesqrt(m);return mat3(t*k,s*k,N);}
`;
const WET=`{float up=smoothstep(.45,.9,vWN.y);gW=uMolhado*mix(.35,1.,up);diffuseColor.rgb*=mix(1.,.56,gW*POROSO);roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.27),gW*.80);
#ifdef CHAO
 vec4 nz=texture2D(uRuido,vW.xz*.021);float nn=texture2D(uRuido,vW.xz*.17).g;float baixo=nz.r*.62+nz.g*.30+nn*.14+gBorda*.105-.018;
 #ifdef ARR
 baixo-=bT.b*.08-.06;
 #endif
 gPoca=smoothstep(.640,.690,baixo+uPoca*.085-.03)*step(.02,uPoca)*up;
 roughnessFactor=mix(roughnessFactor,.035,gPoca);diffuseColor.rgb*=mix(1.,.62,gPoca);
#endif
}`;
export function remendar(m,o={}){
  const def=Object.assign({POROSO:'.9'},o.def||{});m.defines=Object.assign(m.defines||{},def);
  const extra=o.uniforms||{};m.userData.u=extra;
  m.onBeforeCompile=s=>{
    for(const k in U)s.uniforms[k]=U[k];for(const k in extra)s.uniforms[k]=extra[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+V_PARS).replace('#include <project_vertex>','#include <project_vertex>\n'+(m.isMeshStandardMaterial?V_BODY:V_BODY.replace('vec3 on_=objectNormal;','vec3 on_=vec3(0.,1.,0.);')));
    let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+F_PARS);
    if(def.ARR!==undefined){
      f=f.replace('#include <map_fragment>',`vec3 tc_=vec3(vU2,floor(vL+.5));vec4 aT=texture(uA,tc_);bT=texture(uB,tc_);
      float gr=texture2D(uRuido,vW.xz*.013+vW.y*.021).r,gr2=texture2D(uRuido,vec2(vW.x+vW.z,vW.y)*.11).g;aT.rgb*=mix(.80,1.16,gr);
      #ifndef CHAO
      float lt=abs(vWN.y)<.5?1.:0.;aT.rgb*=mix(vec3(1.),vec3(.70,.66,.60),lt*smoothstep(1.1,.0,vW.y-.1+gr2*.9)*.55);aT.rgb*=mix(vec3(1.),vec3(.72,.69,.64),lt*smoothstep(.45,.8,gr2)*.55);
      #else
      if(vL<.5)aT=asfalto_(aT,vColor.rgb);
      #endif
      diffuseColor.rgb*=aT.rgb;`)
      .replace('#include <color_fragment>',def.CHAO!==undefined?'if(!(vL<.5&&vColor.b<.02))diffuseColor.rgb*=vColor.rgb;':`#include <color_fragment>
      // parede velha: escorridos de chuva, tinta desbotada e reboco caído mostrando o tijolo
      if(vL>3.5&&vL<6.5&&abs(vWN.y)<.4){vec2 q_=vec2(abs(vWN.x)>abs(vWN.z)?vW.z:vW.x,vW.y);float D_=length(uCam-vW);
       float a1=texture2D(uRuido,q_*vec2(.23,.021)+vWN.xz*.37).r,a2=texture2D(uRuido,q_*.047+vWN.xz*.21).g,a3=texture2D(uRuido,q_*.31).b;
       float esc=smoothstep(.50,.80,a1+(a3-.5)*.18);diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.575,.53),esc*.75);
       float lu=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu)*1.10,smoothstep(.40,.75,a2)*.34);
       float pe=a2*.66+a3*.34-.052;float p1=smoothstep(.640,.650,pe),p2=smoothstep(.682,.690,pe+(a1-.5)*.05);
       vec3 rb=vec3(.40,.385,.36)*(.72+.5*a3)*aT.g*1.25;vec3 tj=texture(uA,vec3(q_/1.55,2.)).rgb*(.55+.3*a3);
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(rb,tj,p2),p1);diffuseColor.rgb*=1.-.35*smoothstep(.625,.640,pe)*(1.-p1)-.30*smoothstep(.670,.682,pe)*(1.-p2);}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*aT.a;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=0.;'+WET)
      .replace('#include <normal_fragment_maps>',`{vec3 mN;mN.xy=bT.xy*2.-1.;mN.xy*=RELEVO*(1.-gPoca);
      #ifdef CHAO
      if(vL<.5)mN.xy*=mix(.62,.18,clamp(length(uCam-vW)/30.,0.,1.));
      #endif
      #ifdef CHAO
      if(gBorda*uPoca>.05){vec2 fl=vW.xz*vec2(1.1,1.1);float o1=texture2D(uRuido,fl*.35+uTime*vec2(.05,.035)).b,o2=texture2D(uRuido,fl*.35+vec2(.02,0.)+uTime*vec2(.05,.035)).b,o3=texture2D(uRuido,fl*.35+vec2(0.,.02)+uTime*vec2(.05,.035)).b;mN.xy+=vec2(o1-o2,o1-o3)*1.7*gBorda*uPoca;}
      if(gPoca*uChuva>.01){vec2 rp=vW.xz*3.;vec2 ce=floor(rp),fr=fract(rp)-.5;float h=fract(sin(dot(ce,vec2(12.98,78.2)))*43758.5);float tt=fract(uTime*1.6+h);float rr=length(fr+vec2(h-.5,fract(h*7.)-.5)*.5);float wv=sin((rr-tt*.6)*42.)*smoothstep(.09,0.,abs(rr-tt*.6))*(1.-tt);mN.xy+=normalize(fr+.001)*wv*.35*uChuva*gPoca;}
      #endif
      mN.z=sqrt(max(.05,1.-dot(mN.xy,mN.xy)));normal=normalize(tbn_(-vViewPosition,normal,vU2)*mN);}`)
      .replace('#include <aomap_fragment>',`{float ao=bT.b;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;}`+(o.frag||''));
    }else{
      f=f.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(def.PINTURA!==undefined?'metalnessFactor*=1.-mP*.92;':'')+(def.SEMMOLHAR!==undefined?'':WET)+(o.metal||''));
      if(def.PINTURA!==undefined)f=f.replace('#include <map_fragment>',`#include <map_fragment>
       mP=texture2D(metalnessMap,vMetalnessMapUv).r;
       #ifdef CARENA
       {vec3 q=vec3(abs(vBind.x),vBind.y,vBind.z);float re=smoothstep(.06,.10,q.z)*smoothstep(.70,.62,q.z)*smoothstep(.40,.46,q.y-(.30-q.z)*.0)*smoothstep(1.0,.95,q.y)*smoothstep(.105,.13,q.x);float lu=dot(diffuseColor.rgb,vec3(.333));mP=max(mP,re*smoothstep(.10,.05,lu));}
       #endif
       #ifdef ZONAS
        float alt=vBind.y;vec3 zc=alt>1.475&&abs(vBind.x)<.22?uCap:(alt>.86?uJaq:uTen);float jm=smoothstep(.3,.42,mP)*(1.-smoothstep(.6,.72,mP))*step(alt,1.02);mP=max(smoothstep(.62,.8,mP),smoothstep(.16,.34,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))*step(.5,1.-jm));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uCal*2.6,jm);diffuseColor.rgb*=mix(vec3(1.),zc,mP);
       #else
        #ifdef USE_INSTANCING_COLOR
        vec3 pc_=vColor.rgb;diffuseColor.rgb/=max(vColor.rgb,vec3(.004));
        #else
        vec3 pc_=uPint;
        #endif
        {float lp=dot(diffuseColor.rgb,vec3(.3333));vec3 pt_=pc_*mix(.95,clamp(lp*1.5,.35,1.1),.45);
        #ifdef GRAF
        {vec2 gu=vec2((vBind.z+1.)/1.85,(vBind.y-.20)/.95);gu.y=clamp(gu.y,.004,.996)*.5+(vBind.x<0.?.5:0.);vec4 gt=texture2D(uGraf,gu);pt_=mix(pt_,gt.rgb,gt.a*smoothstep(.03,.06,abs(vBind.x)));
         float fl=fract(sin(dot(floor(vBind*900.),vec3(12.9,78.2,37.7)))*43758.5);pt_*=1.+.35*step(.90,fl);pt_+=vec3(.006)*step(.965,fl);}
        #endif
        diffuseColor.rgb=mix(diffuseColor.rgb,pt_,mP);}
       #endif`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
       #ifndef ZONAS
       roughnessFactor=mix(roughnessFactor,uPintR,mP);
       #endif`);
      if(def.VERNIZ!==undefined)f=f.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=mix(.25,1.,mP);');
      if(o.frag)f=f.replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+o.frag);
    }
    if(def.CHAO!==undefined)f=f.replace('#include <opaque_fragment>',`
      if(uReflOn>.5&&vW.y<.25){vec3 V=normalize(uCam-vW);float mk=max(gPoca*.92,gW*.50)*smoothstep(.5,.9,vWN.y);if(mk>.01){
        vec4 rc=uReflM*vec4(vW.x,0.,vW.z,1.);vec2 ru=rc.xy/rc.w;vec3 wn=inverseTransformDirection(normal,viewMatrix);vec2 ds=wn.xz*mix(.09,.03,gPoca);
        float rl=mix(2.6,0.,gPoca);float st=mix(.026,.003,gPoca)*(1.+2.2*pow(1.-max(V.y,0.),6.));
        vec3 r=vec3(0.);float sw=0.;for(int i=0;i<8;i++){float k=float(i)-3.5;float w=exp(-k*k*.09);r+=min(texture2D(uRefl,ru+ds*(.55+.2*float(i))+vec2(0.,k*st),rl).rgb,vec3(9.))*w;sw+=w;}r/=sw;
        float F=.035+.965*pow(1.-max(V.y,0.),5.);F=mix(F*.75+.015,F,gPoca);outgoingLight=mix(outgoingLight,r,clamp(F*mk*1.25,0.,.96));}}
      #include <opaque_fragment>`);
    // luz urbana somada ao indireto + névoa
    f=f.replace('vec3 totalDiffuse =','{float nuv_=smoothstep(.30,.62,texture2D(uRuido,vW.xz*.0021+uTime*vec2(.0011,.0006)).r);reflectedLight.directDiffuse*=mix(1.,mix(.58,1.,nuv_),uNuv);reflectedLight.directSpecular*=mix(1.,nuv_,uNuv);vec3 nw_=inverseTransformDirection(normal,viewMatrix);float sol_=max(uSolDir.y,0.)*(1.-uNoite);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSolCor*sol_*vec3(.040,.036,.030)*(.62-.48*nw_.y)*exp(-max(vW.y,0.)*.05);}reflectedLight.indirectDiffuse+=luzCidade(inverseTransformDirection(normal,viewMatrix))*diffuseColor.rgb;vec3 totalDiffuse =')
     .replace('#include <fog_fragment>','gl_FragColor.rgb=nevoa(gl_FragColor.rgb);');
    s.fragmentShader=f;m.userData.shader=s;
  };
  m.customProgramCacheKey=()=>JSON.stringify(def)+(o.key||'')+(o.frag||'').length+(o.metal||'').length;
  return m;
}
export const nevoaGLSL=F_PARS;
export const MAT={};
export function criarMateriais(){
  const vc={vertexColors:true};
  MAT.predio=remendar(new T.MeshStandardMaterial({...vc,roughness:1}),{def:{ARR:'',RELEVO:'1.',POROSO:'.75'}});
  MAT.chao=remendar(new T.MeshStandardMaterial({...vc,roughness:1}),{def:{ARR:'',CHAO:'',RELEVO:'1.1'}});
  MAT.fino=remendar(new T.MeshStandardMaterial({...vc,roughness:1,side:T.DoubleSide}),{def:{ARR:'',RELEVO:'.6',POROSO:'.4'},key:'fino'});
  // janelas: cor do vértice = (semente, tipo, claridade)
  MAT.vidro=remendar(new T.MeshStandardMaterial({vertexColors:true,roughness:.07,metalness:0,envMapIntensity:1.25}),{def:{JANELA:'',POROSO:'0.'},key:'jan',frag:`
    {float sd=vColor.r,tp=vColor.g;vec2 w=vU2;vec3 vv=normalize(vW-uCam);
     vec3 base=vec3(.030,.036,.042);float cort=smoothstep(.35,.62,texture2D(uRuido,vec2(w.x*.35+sd*9.,sd*3.)).r)*step(tp,.5);
     float dobra=.6+.4*sin(w.x*38.+sd*40.);vec3 tecido=mix(vec3(.50,.46,.40),vec3(.32,.40,.48),fract(sd*7.))*dobra;
     reflectedLight.directDiffuse*=.25;reflectedLight.indirectDiffuse*=mix(.35,.9,cort);
     float ac=step(fract(sd*13.7),uOcup)*step(.02,uNoite);if(tp>.5)ac=step(.02,uNoite)*step(fract(sd*5.3),.85);
     vec3 lz=mix(vec3(1.,.72,.42),vec3(.80,.90,1.),step(.62,fract(sd*31.)));
     vec2 rm=fract(w+vv.xy*vec2(.25,.12));float quarto=.55+.45*smoothstep(0.,.8,rm.y)+.5*smoothstep(.16,.0,length((rm-vec2(.5,.93))*vec2(1.,.6)));
     totalEmissiveRadiance+=lz*ac*uNoite*mix(quarto,dobra*.55,cort)*(tp>.5?1.25:.62)*vColor.b;}`});
  // cor base escura do vidro
  MAT.vidro.onBeforeCompile=(orig=>s=>{orig(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(.028,.034,.040),vec3(.16,.15,.14),smoothstep(.35,.62,texture2D(uRuido,vec2(vU2.x*.35+vColor.r*9.,vColor.r*3.)).r)*step(vColor.g,.5));')})(MAT.vidro.onBeforeCompile);
  return MAT;
}
export function matModelo(src,{pint=false,cor=0xffffff,rug=.32,inst=false,zonas=null,verniz=false,grafismo=null,carena=false}={}){
  const m=new (verniz?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({...(verniz?{clearcoat:1,clearcoatRoughness:.045}:{}),map:src.map,normalMap:src.normalMap,roughnessMap:src.roughnessMap,metalnessMap:src.metalnessMap,roughness:src.roughness??1,metalness:src.metalness??1,side:src.side??T.FrontSide,alphaTest:src.alphaTest||0});
  if(m.map)m.map.anisotropy=4;
  const def={POROSO:'.18'};const un={};if(pint&&m.metalnessMap){def.PINTURA='';un.uPint={value:new T.Color(cor)};un.uPintR={value:rug};if(zonas){def.ZONAS='';Object.assign(un,zonas)}if(grafismo){def.GRAF='';un.uGraf={value:grafismo}}if(verniz)def.VERNIZ='';if(carena)def.CARENA=''}
  return remendar(m,{def,uniforms:un,key:'mod'});
}

// ---------- mapa de luz visto de cima ----------
export class MapaLuz{
  constructor(R){this.R=R;this.rt=new T.WebGLRenderTarget(320,320,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    this.sc=new T.Scene;this.cam=new T.OrthographicCamera(-1,1,1,-1,-10,10);this.max=420;
    const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    this.p=new Float32Array(this.max*4);this.c=new Float32Array(this.max*4);this.ap=new T.InstancedBufferAttribute(this.p,4);this.ac=new T.InstancedBufferAttribute(this.c,4);this.ap.usage=this.ac.usage=T.DynamicDrawUsage;g.setAttribute('ip',this.ap);g.setAttribute('ic',this.ac);
    const m=new T.ShaderMaterial({blending:T.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true,uniforms:{c:U.uLuzC,s:U.uLuzS},vertexShader:`attribute vec4 ip,ic;uniform vec2 c;uniform float s;varying vec2 q;varying vec4 k;void main(){q=position.xy;k=ic;float a=ic.w;vec2 e=position.xy;vec2 o;if(a>-50.){vec2 f=vec2(sin(a),cos(a)),r=vec2(f.y,-f.x);o=f*(e.y*.5+.5)*ip.z+r*e.x*ip.w;}else o=e*ip.z;vec2 w=(ip.xy+o-c)/s*2.;gl_Position=vec4(w,0.,1.);}`,
    fragmentShader:`varying vec2 q;varying vec4 k;void main(){float i;if(k.w>-50.){float t=q.y*.5+.5;float w=mix(.10,1.,t);float x=q.x/w;i=exp(-x*x*2.6)*smoothstep(0.,.10,t)*pow(1.-t,1.3)*1.5*step(abs(q.x),w*1.5);}else{float r=length(q);i=pow(max(0.,1.-r*r),2.2)*.7+pow(max(0.,1.-r),4.)*.9;}gl_FragColor=vec4(k.rgb*i,1.);}`});
    this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.g=g;this.sc.add(this.mesh);U.uLuz.value=this.rt.texture;this.n=0}
  zera(x,z){this.n=0;const p=U.uLuzS.value/320;U.uLuzC.value.set(Math.round(x/p)*p,Math.round(z/p)*p)}
  add(x,z,r,R,G,B,ang=-99,larg=0){if(this.n>=this.max)return;const d=U.uLuzS.value*.5+r;if(Math.abs(x-U.uLuzC.value.x)>d||Math.abs(z-U.uLuzC.value.y)>d)return;const i=this.n++*4;this.p[i]=x;this.p[i+1]=z;this.p[i+2]=r;this.p[i+3]=larg;this.c[i]=R;this.c[i+1]=G;this.c[i+2]=B;this.c[i+3]=ang}
  render(){this.g.instanceCount=this.n;this.ap.needsUpdate=this.ac.needsUpdate=true;const r=this.R;r.setRenderTarget(this.rt);r.setClearColor(0,1);r.clear();if(this.n)r.render(this.sc,this.cam);r.setRenderTarget(null)}
}

// ---------- céu ----------
const CEU_F=`uniform sampler2D fDia,fTarde,fNub;uniform float fot;uniform vec3 zen,hor,solC,solD,luaD;uniform float cob,est,uTime,sr,env;uniform sampler2D uRuido;varying vec3 d;
float h1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*texture2D(uRuido,p).r;p=p*2.13+.17;a*=.5;}return v/.9375;}
// panorama real: a foto gira e se ajusta para o sol dela coincidir com o sol do jogo
vec3 foto(sampler2D t,vec3 v,float us,float eh,float em){float u=(atan(v.z,v.x)-atan(solD.z,solD.x))*.1591549+us;float e=degrees(asin(clamp(v.y,0.,1.))),es=clamp(degrees(asin(clamp(solD.y,0.,1.))),em,80.);float p=e<es?e*eh/es:eh+(e-es)*(90.-eh)/(90.-es);vec3 c=texture2D(t,vec2(fract(u),(1.-p/90.)*.984)).rgb;return (exp2(c*7.5999)-1.)/12.;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,solD),0.);
 vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.46));c+=solC*(pow(s,5.)*.09+pow(s,48.)*.22)*(1.-cob*.8);
 c=mix(c,hor*1.05,exp(-y*13.)*.6);
 float st=0.;if(est>.01&&v.y>0.){vec3 q=floor(v*260.);float r=h1(q);vec3 f=fract(v*260.)-.5;st=step(.9982,r)*smoothstep(.45,.0,length(f))*(.35+.65*fract(r*913.));c+=vec3(.9,.95,1.)*st*est*1.4*(1.-cob);}
 float m=max(dot(v,luaD),0.);c+=vec3(.95,.97,1.)*(smoothstep(.99965,.9998,m)*2.2+pow(m,900.)*.18)*est*(1.-cob*.9);
 c+=solC*smoothstep(.99955,.99985,s)*28.*sr*(1.-cob);
 if(v.y>.012&&fot<.999){vec2 p=v.xz/(v.y+.13);vec2 w=vec2(uTime*.0009,uTime*.0004);float n=fb(p*.085+w)*.62+fb(p*.27+w*1.8)*.38;float k=mix(.72,.26,cob);float a=smoothstep(k,k+mix(.17,.30,cob),n);
  vec2 L=solD.xz*.012;float n2=fb((p+L*9.)*.085+w)*.62+fb((p+L*9.)*.27+w*1.8)*.38;float sh=clamp((n-n2)*3.2+.55,0.,1.);
  vec3 lum=solC*(.20+.62*sh)*(.55+.9*pow(s,3.))+hor*.55+zen*.32;vec3 esc=mix(hor,zen,.35)*.62;vec3 nu=mix(esc,lum,mix(sh,.32,cob*.8));nu*=mix(1.,.72,smoothstep(.4,1.,a)*cob);
  c=mix(c,nu,a*smoothstep(.012,.13,v.y)*mix(.88,.97,cob));}
 if(fot>.001&&v.y>-.002){float L=dot(mix(hor,zen,.5),vec3(.25,.6,.15));float dd=smoothstep(.16,.42,solD.y);vec3 f=mix(foto(fTarde,v,.6011,4.,2.5)*mix(vec3(1.06,.96,.90),vec3(1.),dd),foto(fDia,v,.5950,47.9,24.),dd);f=min(f,vec3(env>.5?5.:14.));f=mix(vec3(dot(f,vec3(.3,.6,.1))),f,.80);f=mix(f,foto(fNub,v,.5818,23.1,20.)*vec3(.92,.96,1.),smoothstep(.45,.85,cob));f*=2.05*L*mix(1.,.86,cob);c=mix(c,f,fot);}
 if(env>.5){float az=atan(v.x,v.z);float hh=.10+.13*texture2D(uRuido,vec2(floor(az*9.)/9.*.31,.3)).r;float bl=smoothstep(hh+.01,hh-.01,v.y);vec3 pr=(hor*.34+solC*.05)*(.6+.7*texture2D(uRuido,vec2(floor(az*22.)*.07,floor(v.y*30.)*.13)).g);
  float jn=step(.72,texture2D(uRuido,vec2(floor(az*60.)*.13,floor(v.y*60.)*.17)).b);pr+=vec3(1.,.7,.4)*jn*est*.35;c=mix(c,pr,bl);if(v.y<0.)c=mix(pr*.6,hor*.20+solC*.045,smoothstep(0.,-.25,v.y));c=mix(vec3(dot(c,vec3(.25,.6,.15)))*vec3(1.04,1.,.96),c,.78);}
 else if(v.y<0.)c=hor;
 gl_FragColor=vec4(c,1.);}`;
// hora: [zenite, horizonte, sol, intensidade sol, ambiente, nevoa]
const H=[
 [0,[.006,.010,.024],[.020,.024,.040],[.35,.45,.7],.10,.16],[4.7,[.008,.013,.032],[.035,.035,.055],[.35,.45,.7],.10,.18],
 [5.7,[.06,.10,.22],[.55,.30,.20],[1.,.48,.24],.55,.38],[6.7,[.13,.25,.52],[.86,.62,.42],[1.,.70,.44],3.4,.62],
 [8.5,[.085,.235,.62],[.42,.62,.88],[1.,.90,.75],5.4,.85],[12,[.07,.22,.62],[.38,.60,.90],[1.,.955,.87],6.4,.95],
 [15.5,[.08,.225,.58],[.46,.62,.84],[1.,.88,.69],5.8,.88],[17.1,[.12,.215,.48],[.92,.63,.36],[1.,.66,.35],4.4,.68],
 [18.0,[.10,.13,.29],[.90,.38,.17],[1.,.42,.18],1.9,.44],[18.8,[.028,.042,.11],[.24,.14,.17],[.6,.4,.5],.18,.24],[19.8,[.007,.012,.030],[.030,.030,.050],[.35,.45,.7],.10,.17],[24,[.006,.010,.024],[.020,.024,.040],[.35,.45,.7],.10,.16]];
export class Ceu{
  constructor(R,scene){this.R=R;const vz=new T.DataTexture(new Uint8Array([90,95,110,255]),1,1);vz.needsUpdate=true;this.u={fDia:{value:vz},fTarde:{value:vz},fNub:{value:vz},fot:{value:0},zen:{value:new T.Color},hor:{value:new T.Color},solC:{value:new T.Color},solD:{value:new T.Vector3(0,1,0)},luaD:{value:new T.Vector3(.3,.6,.4).normalize()},cob:{value:.35},est:{value:0},uTime:U.uTime,sr:{value:1},env:{value:0},uRuido:U.uRuido};
    const mk=e=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...this.u,env:{value:e}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:CEU_F});
    this.mesh=new T.Mesh(new T.SphereGeometry(1,48,24),mk(0));this.mesh.frustumCulled=false;this.mesh.renderOrder=-10;scene.add(this.mesh);
    this.es=new T.Scene;const em=mk(1);em.vertexShader='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';const e=new T.Mesh(new T.SphereGeometry(50,48,24),em);this.es.add(e);this.pm=new T.PMREMGenerator(R);
    this.sol=new T.DirectionalLight(0xffffff,3);this.sol.castShadow=true;scene.add(this.sol,this.sol.target);this.scene=scene;this.tEnv=1e9;this.amb=1}
  async fotos(){const c=async n=>{const t=new T.Texture(await img('t/ceu_'+n+'.webp'));t.flipY=false;t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};const[a,b,d]=await Promise.all(['dia','tarde','nublado'].map(c));this.u.fDia.value=a;this.u.fTarde.value=b;this.u.fNub.value=d;this.temFoto=true;this.tEnv=1e9}
  atualiza(hora,cob,chuva,dt,forca){
    let i=0;while(i<H.length-2&&H[i+1][0]<=hora)i++;const a=H[i],b=H[i+1],t=(hora-a[0])/(b[0]-a[0]);const m=(x,y)=>x+(y-x)*t,mv=(k,c)=>c.setRGB(m(a[k][0],b[k][0]),m(a[k][1],b[k][1]),m(a[k][2],b[k][2]));
    const u=this.u;mv(1,u.zen.value);mv(2,u.hor.value);mv(3,u.solC.value);let I=m(a[4],b[4]);const am=m(a[5],b[5]);this.amb=am;
    const g=.32+.5*am;const cz=new T.Color(g*.52,g*.56,g*.60);if(am<.3)cz.multiplyScalar(.12+am*1.2);u.zen.value.lerp(cz,cob*.82);u.hor.value.lerp(cz.clone().multiplyScalar(1.15),cob*.75);
    I*=1-cob*.86;u.cob.value=cob;const an=(hora-6)/12*Math.PI;const dia=hora>5.4&&hora<18.6;const el=Math.sin(an);
    if(dia)u.solD.value.set(-Math.cos(an)*-1*.9,Math.max(el,.035),.42).normalize();else u.solD.value.set(.35,.72,-.45).normalize();
    u.sr.value=dia?1:0;U.uNuv.value=dia?Math.min(1,Math.max(0,(cob-.08)/.35))*(1-T.MathUtils.smoothstep(cob,.6,.85)):0;u.est.value=T.MathUtils.smoothstep(.40-am,0,.2);U.uNoite.value=T.MathUtils.clamp((.50-am)/.24+cob*.12,0,1);U.uOcup.value=hora>18||hora<1?.62:hora<5.5?.16:.3;
    u.fot.value=this.temFoto?1-u.est.value:0;
    this.sol.color.copy(u.solC.value);this.sol.intensity=I;U.uSolDir.value.copy(u.solD.value);U.uSolCor.value.copy(u.solC.value).multiplyScalar(I);
    U.uFogCor.value.copy(u.hor.value).lerp(u.zen.value,.18).multiplyScalar(.92);U.uFogSol.value.copy(u.hor.value).multiplyScalar(.8).add(u.solC.value.clone().multiplyScalar(dia?(1-cob)*.42*Math.min(1,am*1.5):.0));U.uFogD.value=.0019+cob*.0016+chuva*.0035+(1-am)*.0008;
    if(u.fot.value>0){const z=u.zen.value,h=u.hor.value,l=x=>x.r*.25+x.g*.6+x.b*.15,L=(l(z)+l(h))/2*2.05,q=T.MathUtils.smoothstep(u.solD.value.y,.16,.42);const f=new T.Color(.47+.15*q,.49+.17*q,.56+.24*q).lerp(new T.Color(.34,.355,.38),T.MathUtils.smoothstep(cob,.45,.85)).multiplyScalar(L);U.uFogCor.value.lerp(f,u.fot.value)}
    this.tEnv+=dt;if(forca||this.tEnv>26){this.tEnv=0;const v=this.R.autoClear;this.R.autoClear=true;const old=this.rt;this.rt=this.pm.fromScene(this.es,0,.1,100);this.scene.environment=this.rt.texture;this.scene.environmentIntensity=1.25+.17*Math.min(1,Math.max(0,(am-.2)/.5));old&&old.dispose();this.R.autoClear=v}
  }
}

// ---------- reflexo planar ----------
export class Planar{
  constructor(){this.cam=new T.PerspectiveCamera;this.rt=null;this.bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1)}
  tam(w,h){this.rt&&this.rt.dispose();this.rt=new T.WebGLRenderTarget(Math.max(2,w|0),Math.max(2,h|0),{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.uRefl.value=this.rt.texture}
  render(R,scene,cam,esconde){const c=this.cam,p=new T.Vector3().setFromMatrixPosition(cam.matrixWorld),f=new T.Vector3(0,0,-1).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion)),up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
    c.position.set(p.x,-p.y,p.z);c.up.set(up.x,-up.y,up.z);const alvo=p.clone().add(f);alvo.y=-alvo.y;c.lookAt(alvo);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.uReflM.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const vis=esconde.map(o=>o.visible);esconde.forEach(o=>o.visible=false);const rt0=U.uRefl.value;U.uRefl.value=this.preto||(this.preto=(()=>{const t=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t})());const cp=U.uCam.value.clone();U.uCam.value.copy(c.position);U.uReflOn.value=0;
    R.setRenderTarget(this.rt);R.setClearColor(0,1);R.clear();R.render(scene,c);R.setRenderTarget(null);U.uRefl.value=rt0;esconde.forEach((o,i)=>o.visible=vis[i]);U.uCam.value.copy(cp);U.uReflOn.value=1}
}

// ---------- pós ----------
const QV='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Pos{
  constructor(R){this.R=R;this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc=new T.Scene;this.sc.add(this.q);this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const S=(f,u)=>new T.ShaderMaterial({vertexShader:QV,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
    this.down=S(`uniform sampler2D t;uniform vec2 p;uniform float k;varying vec2 v;vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*p).rgb,vec3(40.));if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.85,2.6,l);}return c;}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));gl_FragColor=vec4(c/8.,1.);}`,{t:{value:null},p:{value:new T.Vector2},k:{value:0}});
    this.up=S(`uniform sampler2D t,b;uniform vec2 p;uniform float w;varying vec2 v;void main(){vec3 c=texture2D(t,v+vec2(-2.,0.)*p).rgb+texture2D(t,v+vec2(2.,0.)*p).rgb+texture2D(t,v+vec2(0.,2.)*p).rgb+texture2D(t,v+vec2(0.,-2.)*p).rgb+2.*(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb);gl_FragColor=vec4(c/12.*w+texture2D(b,v).rgb,1.);}`,{t:{value:null},b:{value:null},p:{value:new T.Vector2},w:{value:1}});
    this.raio=S(`uniform sampler2D t,z;uniform vec2 s;uniform float a;varying vec2 v;void main(){vec2 d=(s-v)/26.;vec2 q=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){float k=step(.99995,texture2D(z,q).r);c+=min(texture2D(t,q).rgb,vec3(6.))*k*w;w*=.93;q+=d;}gl_FragColor=vec4(c*a/26.,1.);}`,{t:{value:null},z:{value:null},s:{value:new T.Vector2},a:{value:0}});
    this.fim=S(`uniform sampler2D t,z,bl,ry,ao;uniform float aoK,nit;uniform vec2 apx;uniform mat4 ip,pv;uniform vec3 cp;uniform float bi,mb,exp_,vel,near,far,foc,dano,uTime,sat,chLente,frio;uniform vec2 px;varying vec2 v;
     vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
     float ld(float d){return near*far/(far-d*(far-near));}
     void main(){vec2 u=v;
      if(chLente>.01){vec2 g=u*vec2(9.,5.);vec2 i=floor(g);float h=fract(sin(dot(i,vec2(27.1,61.7)))*4375.5);vec2 f=fract(g)-.5-vec2(h-.5,fract(h*9.)-.5)*.6;float r=length(f*vec2(1.,1.2));float on=step(.72,h)*smoothstep(0.,.3,fract(uTime*.13+h*3.))*chLente;u+=f*smoothstep(.13,.0,r)*on*-.18;}
      float d=texture2D(z,u).r;vec3 c=texture2D(t,u).rgb;float L=ld(d);
      if(nit>0.){vec3 a=texture2D(t,u+vec2(px.x,0.)).rgb,b=texture2D(t,u-vec2(px.x,0.)).rgb,e_=texture2D(t,u+vec2(0.,px.y)).rgb,f_=texture2D(t,u-vec2(0.,px.y)).rgb;vec3 mn=min(c,min(min(a,b),min(e_,f_))),mx=max(c,max(max(a,b),max(e_,f_)));c=clamp(c+(c-(a+b+e_+f_)*.25)*nit,mn*.85,mx*1.12);}
      if(aoK>0.){float A=0.,W=0.;for(int i=-1;i<=2;i++)for(int k=-1;k<=2;k++){A+=texture2D(ao,u+(vec2(float(i),float(k))-.5)*apx).r;W+=1.;}A/=W;float li=smoothstep(.0,2.2,dot(c,vec3(.33)));c*=mix(1.,A,aoK*(1.-li*.55));}
      if(mb>.01){vec4 n=vec4(u*2.-1.,d*2.-1.,1.),w=ip*n;w/=w.w;vec4 q=pv*w;vec2 o=(q.xy/q.w*.5+.5);vec2 m=(u-o)*mb;float l=length(m);m*=min(1.,.045/max(l,1e-5));m*=smoothstep(foc,foc+3.5,L);
       if(length(m)>.0008){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;vec3 a=c;float k=1.;for(int i=1;i<=7;i++){vec2 e=u-m*(float(i)+j)/7.;float ld2=ld(texture2D(z,e).r);float ok=smoothstep(foc-.3,foc+1.,ld2);a+=min(texture2D(t,e).rgb,vec3(20.))*ok;k+=ok;}c=a/k;}}
      c+=texture2D(ry,u).rgb;c=mix(c,texture2D(bl,u).rgb,bi*.0)+texture2D(bl,u).rgb*bi;
      vec2 e=v-.5;c*=1.-dot(e,e)*.62;c*=exp_;c=aces(c);
      c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
      c=mix(c,c*c*(3.-2.*c),mix(.30,.20,frio));c+=vec3(.016,.006,-.014)*smoothstep(.40,1.,l)+mix(vec3(.002,.002,.004),vec3(-.010,.004,.014),frio)*(1.-smoothstep(0.,.42,l));c*=mix(vec3(1.),vec3(.955,1.,1.035),frio);
      float gr=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.98,78.23)))*43758.5)-.5;c+=gr*.022*(1.-l*.6);c=mix(c,vec3(.45,.02,.0),dano*dot(e,e)*2.2);gl_FragColor=vec4(c,1.);}`,
     {nit:{value:0},ao:{value:null},aoK:{value:0},apx:{value:new T.Vector2},frio:{value:0},t:{value:null},z:{value:null},bl:{value:null},ry:{value:null},ip:{value:new T.Matrix4},pv:{value:new T.Matrix4},cp:{value:new T.Vector3},bi:{value:.05},mb:{value:0},exp_:{value:1},vel:{value:0},near:{value:.1},far:{value:900},foc:{value:5},dano:{value:0},uTime:U.uTime,sat:{value:.93},chLente:{value:0},px:{value:new T.Vector2}});
    this.ao=S(`uniform sampler2D z;uniform mat4 ip;uniform vec2 px;uniform float near,far,ts;varying vec2 v;
     float ld(float d){return near*far/(far-d*(far-near));}
     vec3 P(vec2 u){float d=texture2D(z,u).r;vec4 q=ip*vec4(u*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
     void main(){vec3 p=P(v);float L=-p.z;if(L>70.){gl_FragColor=vec4(1.);return;}
      vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float R=.85;float rs=clamp(R/L*ts,.004,.16);float o=0.;
      for(int i=0;i<AON;i++){float k=(float(i)+.5+j*.5)/float(AON);float an=(float(i)*2.39996+j*6.2832);vec2 u=v+vec2(cos(an),sin(an)*px.y/px.x)*rs*k;vec3 q=P(u)-p;float d=length(q);float c1=max(dot(q/max(d,1e-4),n)-.12,0.);o+=c1*smoothstep(R*1.6,R*.2,d);}
      float A=clamp(1.-o/float(AON)*2.5,0.,1.);gl_FragColor=vec4(mix(A,1.,smoothstep(45.,70.,L)));}`,{z:{value:null},ip:{value:new T.Matrix4},px:{value:new T.Vector2},near:{value:.1},far:{value:900},ts:{value:1}});
    this.taa=S(`uniform sampler2D t,z,hi;uniform mat4 ip,pv;uniform vec2 px;uniform float near,far,foc,ok;varying vec2 v;
     float ld(float d){return near*far/(far-d*(far-near));}
     vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
     vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rg(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
     void main(){vec3 c=tm(texture2D(t,v).rgb);if(ok<.5){gl_FragColor=vec4(it(c),1.);return;}
      float d=1.;vec2 pd=v;vec3 m1=vec3(0.),m2=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=v+vec2(float(i),float(j))*px;vec3 q=yc(tm(texture2D(t,o).rgb));m1+=q;m2+=q*q;float e=texture2D(z,o).r;if(e<d){d=e;pd=o;}}
      m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,vec3(0.)));vec4 w=ip*vec4(pd*2.-1.,d*2.-1.,1.);w/=w.w;vec4 q=pv*w;vec2 u=v-(pd-(q.xy/q.w*.5+.5));if(ld(d)<foc)u=v;
      if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=vec4(it(c),1.);return;}
      vec3 h=yc(tm(max(texture2D(hi,u).rgb,vec3(0.))));h=rg(clamp(h,m1-sg*1.15,m1+sg*1.15));float k=mix(.90,.72,clamp(length((u-v)/px)*.06,0.,1.));gl_FragColor=vec4(max(it(mix(c,h,k)),vec3(0.)),1.);}`,{t:{value:null},z:{value:null},hi:{value:null},ip:{value:new T.Matrix4},pv:{value:new T.Matrix4},px:{value:new T.Vector2},near:{value:.1},far:{value:900},foc:{value:5},ok:{value:0}});this.nJ=0;this.pvT=new T.Matrix4;
    this.pvAnt=new T.Matrix4;this.pt=new T.DataTexture(new Uint8Array(4),1,1);this.pt.needsUpdate=true;this.exp=1;this.primeiro=true}
  tam(w,h,Q){this.rt&&(this.rt.dispose(),this.rt.depthTexture.dispose(),this.mips.forEach(m=>m.dispose()),this.ups.forEach(m=>m.dispose()),this.rr.dispose(),this.ra&&this.ra.dispose(),this.ha&&(this.ha.dispose(),this.hb.dispose()));this.ha=this.hb=null;if(Q.taa){const o={type:T.HalfFloatType,depthBuffer:false};this.ha=new T.WebGLRenderTarget(w,h,o);this.hb=new T.WebGLRenderTarget(w,h,o)}this.hOk=false;this.ra=Q.ao?new T.WebGLRenderTarget(Math.max(w>>1,2),Math.max(h>>1,2),{depthBuffer:false}):null;if(Q.ao){this.ao.defines={AON:Q.ao};this.ao.needsUpdate=true}
    this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:Q.msaa});this.rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    this.mips=[];this.ups=[];let a=w>>1,b=h>>1;for(let i=0;i<5;i++){const o={type:T.HalfFloatType,depthBuffer:false};this.mips.push(new T.WebGLRenderTarget(Math.max(a,2),Math.max(b,2),o));this.ups.push(new T.WebGLRenderTarget(Math.max(a,2),Math.max(b,2),o));a>>=1;b>>=1}
    this.rr=new T.WebGLRenderTarget(Math.max(w>>2,2),Math.max(h>>2,2),{type:T.HalfFloatType,depthBuffer:false});this.w=w;this.h=h;this.Q=Q}
  f(m,rt){this.q.material=m;this.R.setRenderTarget(rt);this.R.render(this.sc,this.cam)}
  // deslocamento sub-pixel antes de desenhar a cena
  treme(cam){if(!this.ha)return;const k=this.nJ=(this.nJ+1)%8;const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};cam.setViewOffset(this.w,this.h,hal(k+1,2)-.5,hal(k+1,3)-.5,this.w,this.h)}
  render(cam,o){const R=this.R,n=this.mips.length;let cor=this.rt.texture;if(this.ha){const u=this.taa.uniforms;u.ip.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).invert();cam.clearViewOffset();const pv=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);u.t.value=this.rt.texture;u.z.value=this.rt.depthTexture;u.hi.value=this.ha.texture;u.pv.value.copy(this.pvT);u.px.value.set(1/this.w,1/this.h);u.near.value=cam.near;u.far.value=cam.far;u.foc.value=o.foco;u.ok.value=this.hOk&&!o.corte?1:0;this.f(this.taa,this.hb);this.pvT.copy(pv);this.hOk=true;cor=this.hb.texture;const x=this.ha;this.ha=this.hb;this.hb=x}
   let src=cor,w=this.w,h=this.h;const d=this.down.uniforms;
    for(let i=0;i<n;i++){d.t.value=src;d.p.value.set(1/w,1/h);d.k.value=i?0:1;this.f(this.down,this.mips[i]);src=this.mips[i].texture;w=this.mips[i].width;h=this.mips[i].height}
    const u=this.up.uniforms;let c=this.mips[n-1];for(let i=n-2;i>=0;i--){u.t.value=c.texture;u.b.value=this.mips[i].texture;u.p.value.set(.5/c.width,.5/c.height);u.w.value=1;this.f(this.up,this.ups[i]);c=this.ups[i]}
    const f=this.fim.uniforms;f.ry.value=this.pt;if(this.ra){const a=this.ao.uniforms;a.z.value=this.rt.depthTexture;a.ip.value.copy(cam.projectionMatrixInverse);a.px.value.set(1/this.ra.width,1/this.ra.height);a.near.value=cam.near;a.far.value=cam.far;a.ts.value=.5/Math.tan(cam.fov*Math.PI/360)/cam.aspect;this.f(this.ao,this.ra);f.ao.value=this.ra.texture;f.apx.value.set(1/this.ra.width,1/this.ra.height);f.aoK.value=.92}else f.aoK.value=0;
    if(this.Q.raios&&o.raios>.01){const s=U.uSolDir.value.clone().multiplyScalar(500).add(cam.position).project(cam);if(s.z<1&&Math.abs(s.x)<1.6&&Math.abs(s.y)<1.8){const r=this.raio.uniforms;r.t.value=cor;r.z.value=this.rt.depthTexture;r.s.value.set(s.x*.5+.5,s.y*.5+.5);r.a.value=o.raios;this.f(this.raio,this.rr);f.ry.value=this.rr.texture}}
    f.nit.value=this.ha?.75:0;f.px.value.set(1/this.w,1/this.h);f.t.value=cor;f.z.value=this.rt.depthTexture;f.bl.value=c.texture;const pv=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    f.ip.value.copy(pv).invert();if(this.primeiro||o.corte)this.pvAnt.copy(pv);f.pv.value.copy(this.pvAnt);this.pvAnt.copy(pv);this.primeiro=false;
    f.mb.value=this.Q.blur?o.blur:0;f.near.value=cam.near;f.far.value=cam.far;f.foc.value=o.foco;f.dano.value=o.dano||0;f.exp_.value=o.exp;f.bi.value=o.bloom;f.chLente.value=o.lente||0;f.sat.value=o.sat??1;f.frio.value=o.frio||0;
    this.f(this.fim,null)}
}
