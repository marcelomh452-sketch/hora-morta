// RESPINGO: o que o sangue faz quando alguém cai nele. A coroa sobe em volta do corpo, as gotas voam com peso, caem e abrem onda na poça;
// depois a roupa e as mãos ficam pingando.
import { THREE, Q, scene, camera, clamp, rand } from '../sistemas/nucleo.js'; import * as A from '../sistemas/som.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), ND = Q.leve > 1 ? 110 : Q.leve ? 190 : 340, d = Array.from({ length: ND }, () => ({ on: false, p: V(0, 0, 0), v: V(0, 0, 0), r: .01 }));
let I, aP, aV, coroa, g, prox = 0, T = 9, tS = 0, alt = () => 0; export const RS = { bate: [] }; // bate: onde as gotas caíram neste quadro
export function prepara(alt_, uu) {
  alt = alt_; g = new THREE.Group(); g.visible = false; scene.add(g);
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); aP = new THREE.InstancedBufferAttribute(new Float32Array(ND * 4), 4); aV = new THREE.InstancedBufferAttribute(new Float32Array(ND * 3), 3); aP.setUsage(THREE.DynamicDrawUsage); aV.setUsage(THREE.DynamicDrawUsage); q.setAttribute('a', aP); q.setAttribute('b', aV); q.instanceCount = ND;
  // cada gota é uma bolinha esticada na direção em que voa, quase preta no meio e com um risco de luz
  I = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: uu, vertexShader: 'attribute vec4 a;attribute vec3 b;varying vec2 u;varying float z;void main(){vec4 c=viewMatrix*vec4(a.xyz,1.);vec2 e=(viewMatrix*vec4(b,0.)).xy;float l=length(e),k=1.+min(2.6,length(b)*.30);vec2 y=l>.05?e/l:vec2(0.,1.),x=vec2(y.y,-y.x);u=position.xy;c.xy+=(x*u.x/sqrt(k)+y*u.y*k)*a.w;z=-c.z;gl_Position=a.w>0.?projectionMatrix*c:vec4(2.,2.,2.,1.);}', fragmentShader: 'varying vec2 u;varying float z;uniform float uK;void main(){float r=dot(u,u);if(r>1.||z<.09)discard;float n=sqrt(1.-r);vec3 k=vec3(.030,.0010,.0008)*(.35+.9*n*.5+.5*max(0.,u.y))+vec3(.030,.0012,.0008)*pow(1.-n,2.)+vec3(.20,.19,.19)*pow(max(0.,dot(normalize(vec3(u,n)),normalize(vec3(-.25,.75,.60)))),26.);gl_FragColor=vec4(k*(.5+.7*uK),1.);}' })); I.frustumCulled = false; g.add(I);
  // a coroa: a parede fina de sangue que o corpo levanta. Sobe, rasga em dedos e desaba para fora
  const cg = new THREE.PlaneGeometry(1, 1, Q.leve ? 72 : 128, 12); coroa = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uu, T: { value: 9 }, c: { value: V(0, 0, 0) }, sd: { value: 0 } }, vertexShader: `uniform float T,sd;uniform vec3 c;varying vec3 w;varying vec2 u;varying float f;
float o(float a){return .5+.5*(.42*sin(a*5.+sd)+.30*sin(a*11.+sd*2.1)+.28*sin(a*23.+sd*3.7));}
void main(){u=uv;float a=uv.x*6.2831853;f=o(a);float h=uv.y,s=clamp(T/.95,0.,1.),up=sin(3.14159*pow(s,.72)),R=.40+1.75*(1.-exp(-T*2.6))+h*h*(.22+T*.85)+.07*sin(a*7.+sd),H=(.42+1.05*pow(f,1.6))*up;w=c+vec3(cos(a)*R*1.0,h*H-(1.-up)*.05,sin(a)*R*1.12);w.x+=.05*h*sin(a*17.+T*4.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, fragmentShader: `uniform float T,uK;uniform highp sampler3D uN;varying vec3 w;varying vec2 u;varying float f;
void main(){vec3 q=vec3(u.x*9.,u.y*1.3-T*.7,T*.35);float n=texture(uN,q).r*.6+texture(uN,q*vec3(2.7,2.2,1.)).r*.4;if(T>1.02||n<.18+u.y*.46+T*.34*smoothstep(.1,.9,u.y))discard;float ds=distance(w,cameraPosition);if(ds<.12)discard;vec3 N=normalize(cross(dFdx(w),dFdy(w))),Vd=normalize(cameraPosition-w);N+=.9*vec3(texture(uN,q*3.1).r-.5,texture(uN,q*3.1+.4).r-.5,texture(uN,q*3.1+.7).r-.5);N=normalize(N);if(dot(N,Vd)<0.)N=-N;float fi=smoothstep(.10,.0,n-(.18+u.y*.46+T*.34*smoothstep(.1,.9,u.y)));vec3 k=mix(vec3(.022,.0007,.0006),vec3(.085,.0032,.0022),fi)*(.6+.6*u.y)+vec3(.17,.16,.16)*pow(max(0.,dot(N,normalize(Vd+vec3(0.,.9,0.)))),42.)+vec3(.045,.018,.017)*pow(1.-max(0.,dot(N,Vd)),4.);gl_FragColor=vec4(k*(.5+.7*uK),1.);}` })); coroa.frustumCulled = false; coroa.visible = false; g.add(coroa);
}
export function gota(x, y, z, vx, vy, vz, r) { const q = d[prox++ % ND]; q.on = true; q.p.set(x, y, z); q.v.set(vx, vy, vz); q.r = r; }
// o baque: o corpo entra na poça e o sangue sai do caminho dele
export function baque(x, z) {
  T = 0; const y = alt(x, z); coroa.visible = true; coroa.material.uniforms.c.value.set(x, y, z); coroa.material.uniforms.sd.value = rand(0, 20);
  for (let i = 0; i < ND * .72; i++) { const a = rand(0, 6.283), k = Math.random(), R = rand(.30, .75), s = lerpq(1.0, 3.9, k), u = lerpq(5.6, 1.6, k) * rand(.65, 1.15); gota(x + Math.cos(a) * R, y + rand(.02, .25), z + Math.sin(a) * R, Math.cos(a) * s, u, Math.sin(a) * s, .006 + .024 * Math.pow(Math.random(), 2.4)); }
}
const lerpq = (a, b, k) => a + (b - a) * k;
// a segunda chuva: o que subiu mais alto ainda está voltando quando ele abre os olhos
export function chuvisco(x, z, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * 3.2 + .25; gota(x + Math.cos(a) * r, alt(x, z) + rand(2.0, 5.5), z + Math.sin(a) * r, rand(-.3, .3), rand(-3, 0), rand(-.3, .3), rand(.005, .015)); } }
export const liga = v => { if (g) g.visible = v; if (!v) { for (const q of d) q.on = false; T = 9; if (coroa) coroa.visible = false; } };
export function atualiza(dt) {
  RS.bate.length = 0; T += dt; tS -= dt; coroa.material.uniforms.T.value = T; if (T > 1.05) coroa.visible = false;
  for (let i = 0; i < ND; i++) { const q = d[i]; if (q.on) { q.v.y -= 9.8 * dt; q.v.multiplyScalar(1 - .25 * dt); q.p.addScaledVector(q.v, dt); const y = alt(q.p.x, q.p.z); if (q.p.y < y && q.v.y < 0) { q.on = false; RS.bate.push([q.p.x, q.p.z, .045 + q.r * 4.5, clamp(q.r * 34 * Math.min(1.6, -q.v.y * .35), .06, .9)]); if (q.r > .012 && -q.v.y > 2.2 && Math.random() < .5) for (let j = 0; j < 2; j++) gota(q.p.x, y + .01, q.p.z, rand(-.6, .6), rand(.7, 1.5), rand(-.6, .6), q.r * .38); if (tS <= 0) { tS = rand(.05, .16); A.sfx('pingo' + (1 + Math.random() * 4 | 0), { vol: clamp(q.r * 38, .10, .6), pos: V(q.p.x, y, q.p.z), ref: 1.1, rate: rand(.8, 1.25) - q.r * 8, curto: true }); } } } const e = d[i]; aP.setXYZW(i, e.p.x, e.p.y, e.p.z, e.on ? e.r : 0); aV.setXYZ(i, e.v.x, e.v.y, e.v.z); }
  aP.needsUpdate = aV.needsUpdate = true;
}
