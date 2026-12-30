// SUJEIRA: o menino que volta à noite não é o menino limpo da missa. SJ vai de 0 (limpo) a 1.
// Pele sem sangue por baixo, olheira funda, camiseta encardida, barro no pé e uma mancha seca e marrom que desce da boca até o peito.
export const SJ = { value: 0 }, UM = { value: 0 }; // UM: roupa e cabelo molhados
const RU = 'float jh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float jn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jh(i),jh(i+vec2(1,0)),f.x),mix(jh(i+vec2(0,1)),jh(i+vec2(1,1)),f.x),f.y);}float jf(vec2 p){return jn(p)*.55+jn(p*2.3+7.)*.3+jn(p*5.1+3.)*.15;}';
const PELE = 'vec3 palida(vec3 c,float k){float l=dot(c,vec3(.3,.59,.11));return mix(c,(vec3(l)*vec3(1.06,1.0,.90)+c*.10)*.98,k*.62);}';
export function suja(m, rosto) {
  const b = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
    b.call(m, s, r); s.uniforms.uSj = SJ; s.uniforms.uMj = UM;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSj;varying vec2 vUj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSj=(bindMatrix*vec4(position,1.)).xyz;vUj=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSj;varying vec2 vUj;uniform float uSj,uMj;' + RU + PELE).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.52,uMj*.8*jMo);').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\nfloat jMo=1.;if(uSj+uMj>.001' + (rosto ? '&&cil<.5' : '') + '){vec3 c=diffuseColor.rgb;' + (rosto ? `
      vec2 q=vUj;c=palida(c,uSj);float n=jf(q*9.),e=0.;for(int i=0;i<2;i++){vec2 d=(q-vec2(i==0?.278:.752,.262))/vec2(.120,.066);e+=exp(-dot(d,d)*1.25);vec2 d2=(q-vec2(i==0?.278:.752,.150))/vec2(.13,.045);e+=.45*exp(-dot(d2,d2)*1.4);}
      c*=mix(vec3(1.),vec3(.42,.33,.36),clamp(e,0.,1.)*.82*uSj);vec2 b=(q-vec2(.5,.70))/vec2(.215,.105);float bo=exp(-dot(b,b)*1.1),w=smoothstep(.42,.70,jf(q*vec2(16.,11.)+3.)+bo*.36);
      c=mix(c,c*vec3(.50,.32,.24),w*bo*.85*uSj);float v=1.-smoothstep(.0,.035,abs(jf(q*vec2(5.,7.)+11.)-.5));c=mix(c,c*vec3(.70,.74,.86),v*.42*uSj*smoothstep(.22,.42,abs(q.x-.5)));
      c*=mix(1.,.86+.30*n,.7*uSj);c*=mix(1.,.90,uMj);jMo=.75;` : `
      vec3 p=vSj;float R=vRp,n=jf(vec2(p.x+p.z*.7,p.y)*11.),n2=jf(vec2(p.x-p.z*.6,p.y*.8)*27.+5.),br=smoothstep(.20,.36,dot(c,vec3(.33)));
      c=mix(palida(c,uSj*(1.-R)),c,R);float pe=smoothstep(.34,.02,p.y+n*.16);c=mix(c,c*vec3(.34,.24,.16),pe*.80*uSj);
      float cm=R*br;c=mix(c,c*mix(vec3(.80,.73,.58),vec3(.62,.52,.38),n),cm*.85*uSj);float ba=smoothstep(.62,.50,p.y+n*.10)*cm;c=mix(c,c*vec3(.46,.36,.26),ba*.75*uSj);
      float fr=smoothstep(-.03,.03,p.z),lw=.020+.034*jf(vec2(p.y*11.,1.7))+.014*jn(vec2(p.y*64.,4.)),es=jf(vec2(p.x*38.,p.y*7.)),fim=.60+.20*jf(vec2(p.x*46.,9.));float gola=smoothstep(lw+.012,lw-.010,abs(p.x+.010*sin(p.y*23.)))*smoothstep(fim-.02,fim+.03,p.y)*fr*mix(.55,1.,smoothstep(.30,.62,es+(p.y-.72)*1.2));c=mix(c,c*vec3(.13,.042,.028)*(.55+.9*n2)+vec3(.008,.002,.001),clamp(gola,0.,.92)*mix(.55,1.,smoothstep(.25,.6,n))*cm*uSj);c=mix(c,c*vec3(.60,.42,.28),smoothstep(.12,.02,abs(p.x))*smoothstep(.52,.80,p.y+n*.1)*fr*.30*cm*uSj);
      float goti=smoothstep(.60,.80,jf(vec2(p.x*30.,p.y*22.)+2.))*smoothstep(.55,.75,p.y)*smoothstep(.17,.06,abs(p.x))*fr;c=mix(c,vec3(.10,.045,.028),goti*.8*cm*uSj);
      float mo=smoothstep(.30,.62,jf(vec2(p.x+p.z,p.y*.7)*6.)+.25*smoothstep(.6,1.,p.y))*R+(1.-R)*.7;jMo=mo;c*=mix(1.,mix(1.,.58,R),mo*uMj);c*=mix(1.,.82+.30*n,uSj*.8);`) + 'diffuseColor.rgb=c;}');
  }; m.customProgramCacheKey = () => ck.call(m) + (rosto ? '|sjR' : '|sj');
}
// DETALHE DE PERTO: poro na pele e fio no tecido. Some a dois metros e meio, para não cintilar de longe.
export function detalhe(m) {
  const b = m.onBeforeCompile, ck = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => {
    b.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTr=(bindMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTr;float dh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float dn_(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}float gDe=0.;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{float df=smoothstep(2.6,.6,length(vViewPosition));if(df>.01){vec3 p=vTr;float po=dn_(p*720.),mc=dn_(p*95.),fi=dn_(p*vec3(1100.,130.,1100.))*.5+dn_(p*vec3(150.,1100.,150.))*.5;float h=mix(po*.55+mc*.45,fi,vRp);gDe=(h-.5)*df;diffuseColor.rgb*=1.+gDe*mix(.16,.34,vRp);roughnessFactor=clamp(roughnessFactor+mix(-.20+.34*(mc-.5)+.20*(po-.5),.08,vRp)*df,.3,1.);}}')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(abs(gDe)>.0005){float h_=gDe*mix(.00022,.00045,vRp);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt_=dot(sx,r1);vec3 g_=sign(dt_)*(dFdx(h_)*r1+dFdy(h_)*r2);normal=normalize(abs(dt_)*normal-g_);}');
  }; m.customProgramCacheKey = () => ck.call(m) + '|det';
}
