// Adesivos originais da carenagem, projetados de lado só onde há pintura.
import * as T from 'three';
const C={};
// área projetada: z de -1.0 (traseira) a .85 (frente), y de .20 a 1.15
export function grafismo(tipo,nome,claro,acento){const k=tipo+claro+acento;if(C[k])return C[k];const W=1024,H=526,cv=document.createElement('canvas');cv.width=W;cv.height=H*2;const g=cv.getContext('2d');for(const m of[1,-1]){g.save();g.translate(0,m>0?0:H);const X=z=>(z+1)/1.85*W,Y=y=>H-(y-.20)/.95*H;
 const poli=(p,c,a=1)=>{g.globalAlpha=a;g.fillStyle=c;g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](X(q[0]),Y(q[1])));g.fill();g.globalAlpha=1};
 const txt=(t,z,y,h,inc,c,f='italic 900')=>{g.save();g.translate(X(z),Y(y));g.rotate(inc);g.scale(m,1);g.font=`${f} ${h}px "Barlow Condensed","Arial Narrow",Arial`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(t,0,0);g.restore()};
 const n=nome.split(' ');
 if(tipo==='bike'){poli([[.68,.86],[.30,.755],[.02,.60],[.05,.585],[.32,.725],[.69,.835]],acento);poli([[.50,.60],[.26,.50],[.12,.42],[.15,.415],[.28,.485],[.505,.578]],acento);poli([[.52,.575],[.30,.475],[.315,.468],[.525,.560]],claro);poli([[-.36,.93],[-.86,1.03],[-.90,1.02],[-.38,.905]],acento);poli([[-.40,.895],[-.80,.985],[-.83,.975],[-.42,.88]],claro,.9);txt('FÚRIA',.37,.665,80,-.20,claro)}
 else if(tipo==='naked'){poli([[.28,.93],[-.14,.90],[-.14,.915],[.28,.955]],claro);poli([[.28,.915],[-.14,.885],[-.14,.89],[.28,.922]],claro,.7)}
 else{poli([[.34,1.02],[-.05,.86],[-.12,.72],[-.02,.74],[.05,.83],[.36,.96]],claro);poli([[-.45,.86],[-.9,.97],[-.93,.95],[-.46,.82]],claro);}
 g.restore()}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return C[k]=t}
