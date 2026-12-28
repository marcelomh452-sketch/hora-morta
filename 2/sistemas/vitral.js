// VITRAIS: cor do sol em cada ponto (segue o raio até a janela por onde ele entrou)
import * as THREE from 'three';
export const VT = {
  u: { uSol: { value: new THREE.Vector3(-.8, .5, .33).normalize() }, tV: { value: null }, tO: { value: null } },
  g: `uniform vec3 uSol;uniform sampler2D tV,tO;
  vec3 vq(sampler2D t,vec2 u){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec3(1.);vec3 c=textureLod(t,u,2.2).rgb;return c*c;}
  vec3 vt(vec3 p){if(p.y>7.9||p.z>17.45)return vec3(1.);
    if(p.z>-.65){if(p.x<-5.75||p.x>5.45)return vec3(1.);vec3 q=p+uSol*((-5.785-p.x)/uSol.x);
      if(q.z<17.2){float i=floor((q.z-1.7)/3.4);if(i<0.||i>2.)return vec3(1.);return vq(tV,vec2((q.z-3.4*(i+1.))/1.05+.5,(4.38-q.y)/2.33));}
      q=p+uSol*((17.485-p.z)/uSol.z);if(abs(q.x)<.7)return vq(tO,vec2(q.x/1.16+.5,(5.88-q.y)/1.16));return vq(tV,vec2((q.x-2.6*sign(q.x))/1.05+.5,(5.70-q.y)/1.29));}
    if(p.x<-3.65||p.x>3.3||p.z<-7.3)return vec3(1.);vec3 q=p+uSol*((-3.685-p.x)/uSol.x);return vq(tV,vec2((q.z+3.4)/.95+.5,(4.08-q.y)/1.48));}`
};
