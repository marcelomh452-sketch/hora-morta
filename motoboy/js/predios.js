// Construções brasileiras com textura PBR (Meshy): medidas reais, pintura variada por casa e detalhe de perto.
import * as T from 'three';
import {remendar,U} from './core.js';
// larg = largura real em metros; fach = z do plano da fachada no modelo; prof = escala extra em profundidade
export const PRED={1:{larg:9.4,W:1,y0:-.308,fach:.335,zt:-.389,prof:1.15},2:{larg:7.2,W:.615,y0:-.264,fach:.40,zt:-.5,prof:1},3:{larg:10,W:1,y0:-.383,fach:.150,zt:-.164,prof:2.3},4:{larg:9.8,W:.978,y0:-.338,fach:.27,zt:-.403,prof:1.1},5:{larg:16.5,W:.996,y0:-.362,fach:.20,zt:-.233,prof:1.2},7:{larg:8,W:.978,y0:-.456,fach:.34,zt:-.5,prof:1},8:{larg:5.3,W:.55,y0:-.486,fach:.40,zt:-.5,prof:1}};
export const TINTAS_C=['#f4f1ea','#efdcb0','#e2c481','#b9d0c4','#e0b497','#a9c2d2','#e9d98c','#cfa488','#b5cba6','#e6c0b8','#cbc6b8','#d79a68'];
export function escolhe(cands,w,r,ult){const l=cands.map(k=>[k,w/PRED[k].larg]).filter(a=>a[1]>.72&&a[1]<1.36&&a[0]!==ult);if(!l.length)return null;return l[r()*l.length|0][0]}
// devolve [x,y,z,yaw,sx,sy,sz,modelo,tinta,semente] para a instância
export function coloca(b,k,w,recuo,r,altura=1){const p=PRED[k],s=w/p.W,alt=Math.min(1.18,Math.max(.84,p.larg/w))**.75*altura;const sy=s*alt,sz=Math.min(s*p.prof,p.larg/p.W*p.prof*1.15);const q=b.w(w/2,-.02-p.y0*sy,-recuo-p.fach*sz);const yaw=Math.atan2(b.Z[0],b.Z[1]);b.pred.push([q[0],q[1],q[2],yaw,s,sy,sz,k,r()*TINTAS_C.length|0,r()]);return{prof:(p.fach-p.zt)*sz}}
const reduz=(t,n)=>{const i=t.image;if(!i||i.width<=n)return;const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(i,0,0,n,n);t.image=c;t.needsUpdate=true};
export function matPred(m,tam,y0=-.4){for(const t of[m.map,m.normalMap,m.roughnessMap]){t.anisotropy=8;if(tam<1024)reduz(t,t===m.map?1024:512)}
 const k=remendar(new T.MeshStandardMaterial({map:m.map,normalMap:m.normalMap,normalScale:new T.Vector2(1.15,1.15),roughnessMap:m.roughnessMap,metalnessMap:m.roughnessMap,roughness:1,metalness:.55,side:T.DoubleSide,envMapIntensity:1}),{key:'pred',def:{POROSO:'.55'}});
 const ant=k.onBeforeCompile;k.onBeforeCompile=s=>{ant(s);s.vertexShader='varying float vAlt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAlt=0.;\n#ifdef USE_INSTANCING\nvAlt=(position.y-('+y0.toFixed(3)+'))*instanceMatrix[1].y;\n#endif');s.uniforms.uDet=U.uA;if(!/uniform float [^;]*uNoite/.test(s.fragmentShader))s.uniforms.uNoiteP=U.uNoite;s.uniforms.uNoiteP=U.uNoite;s.uniforms.uOcupP=U.uOcup;
  s.fragmentShader='uniform highp sampler2DArray uDet;uniform float uNoiteP,uOcupP;varying float vAlt;float vidro_=0.;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`{vec3 an_=abs(vWN);vec2 q_=an_.y>.6?vW.xz:(an_.x>an_.z?vW.zy:vW.xy);float mx_=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mi_=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),l_=dot(diffuseColor.rgb,vec3(.3,.6,.1));
   float pin_=smoothstep(.17,.36,l_)*(1.-smoothstep(.20,.42,(mx_-mi_)/max(mx_,.01)));
   #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)
   diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,pin_);
   #endif
   float dc_=length(uCam-vW);
   float ma_=texture2D(uRuido,q_*.063+vWN.xz*.31).r,mb_=texture2D(uRuido,q_*vec2(.31,.045)).r;
   diffuseColor.rgb*=mix(1.,.72+.42*smoothstep(.25,.75,ma_),.75)*mix(1.,.80+.28*smoothstep(.3,.7,mb_),.7*step(an_.y,.5));
   float de_=texture(uDet,vec3(q_/2.3,4.)).g;diffuseColor.rgb*=mix(1.,clamp(1.+(de_-.62)*.9,.75,1.2),.6*(1.-smoothstep(8.,26.,dc_)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.78,.745),pin_);
   vidro_=(1.-smoothstep(.010,.045,l_))*step(an_.y,.35);}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(uNoiteP>.02&&vidro_>.01&&vAlt>2.7){vec3 an_=abs(vWN);float h_=an_.x>an_.z?vW.z:vW.x;vec2 ce_=floor(vec2(h_*.42,vW.y*.34));float ra_=fract(sin(dot(ce_,vec2(41.7,289.3)))*4373.5);if(ra_<uOcupP*.75)totalEmissiveRadiance+=mix(vec3(1.,.60,.27),vec3(.75,.88,1.),step(.62,fract(ra_*57.)))*vidro_*uNoiteP*(.22+.5*fract(ra_*91.));}`)};
 const kc=k.customProgramCacheKey;k.customProgramCacheKey=()=>'predios3'+y0;return k}
