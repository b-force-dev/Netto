// Een dubbele cheeseburger van dichtbij: glimmend broodje met sesam, gesmolten kaas over de rand, sappig vlees, gekrulde sla, augurk, ui en saus. Maten in centimeters, onderkant op nul.
import * as THREE from 'three';
import { join, noise, orb, place } from '../clay.js';
import { clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX } from './optics.js';
import { blend, rgb, turned } from './confection.js';

export const TOP=8.62, WIDTH=5.2;
/* Wat er in een eethuis bij avond te spiegelen valt: een warme hanglamp, een roze en een blauwe neonbuis, het raam met de laatste zon, en de lamp achter de kijker. uCool: 1 is buiten. */
export const NEON=`${HEX} uniform float uTime, uCool, uBuzz; uniform vec3 uTint;
  float glint(vec3 r,vec3 d,float k){ return pow(max(dot(r,normalize(d)),0.),k); }
  vec3 neon(vec3 r){ vec3 e=mix(hex(34.,16.,34.),hex(112.,74.,112.),smoothstep(-.5,.9,r.y)); float back=smoothstep(.15,-.35,r.z);
    e+=vec3(2.9,2.0,1.15)*(glint(r,vec3(-.30,.86,.42),260.)*3.+glint(r,vec3(-.30,.86,.42),18.)*.30)+vec3(1.0,.74,.50)*glint(r,vec3(.45,.42,.80),7.)*.40;
    e+=hex(255.,54.,150.)*uBuzz*2.6*back*smoothstep(.045,.010,abs(r.y-.40+.10*r.x)); e+=hex(60.,214.,255.)*2.2*back*smoothstep(.040,.010,abs(r.y-.54-.08*r.x));
    e+=hex(255.,70.,160.)*uBuzz*glint(r,vec3(-1.,.25,-.45),5.)*.85+hex(50.,190.,255.)*glint(r,vec3(1.,.28,-.40),5.)*.85; e+=hex(255.,140.,80.)*back*smoothstep(.22,.02,abs(r.y-.06))*.42; return e*uTint; }\n`;
export function tasty(U,options={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.80,side:THREE.DoubleSide,...options });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='attribute float aGloss; varying float vGloss,vKind; varying vec3 vO,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=floor(aGloss*.5+.01); vGloss=aGloss-2.*vKind; vO=position; vN=normal;');
    s.fragmentShader=`varying float vGloss,vKind; varying vec3 vO,vN; uniform sampler2D uGrit; vec4 tri(vec3 at,float f){ vec3 w=pow(abs(vN),vec3(4.)); w/=w.x+w.y+w.z; vec3 q=at*f; return texture2D(uGrit,q.yz)*w.x+texture2D(uGrit,q.xz)*w.y+texture2D(uGrit,q.xy)*w.z; }\n`+NEON+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec4 big=tri(vO,.19), small=tri(vO,.62); float meat=step(.5,vKind)*step(vKind,1.5), bread=step(1.5,vKind), rough=meat*(small.g*.8+small.b*.35)+bread*(small.g*.13+small.a*.10);
    vec4 hx=tri(vO+dFdx(vO),.62), hy=tri(vO+dFdy(vO),.62); vec2 slope=vec2(meat*(hx.g*.8+hx.b*.35)+bread*(hx.g*.13+hx.a*.10),meat*(hy.g*.8+hy.b*.35)+bread*(hy.g*.13+hy.a*.10))-rough;
    diffuseColor.rgb*=mix(1.,.40+1.10*smoothstep(.3,.75,big.r*.4+small.g*.6),meat)*mix(1.,.90+.20*small.g,bread);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if (vKind>.5) { vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), a=cross(dy,normal), b=cross(normal,dx); float d=dot(dx,a), k=meat*.34+bread*.30; normal=normalize(abs(d)*normal-sign(d)*k*(slope.x*a+slope.y*b)); }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.26,vGloss*(1.-.5*meat*step(big.g,.5)));').replace('#include <emissivemap_fragment>',`{ vec3 v=normalize(vViewPosition), r=inverseTransformDirection(reflect(-v,normal),viewMatrix); float f=pow(1.-clamp(dot(v,normal),0.,1.),4.);
      float wet=vGloss*mix(1.,smoothstep(.36,.66,small.g),meat)*(1.-.45*bread); totalEmissiveRadiance+=neon(r)*wet*(.05+.55*f*(1.-.5*bread)+.22*wet*wet)+diffuseColor.rgb*vec3(1.,.58,.34)*(.055+.09*sqrt(f)); }`); };
  m.customProgramCacheKey=()=>'lekker'; return m;
}

// Een broodje: een profiel van midden onder naar midden boven, rondgedraaid. tint(hoogte,straal,hoek) geeft kleur en glans.
const curve=(P,steps)=>new THREE.CatmullRomCurve3(P.map(([r,y])=>new THREE.Vector3(r,y,0)),false,'centripetal').getSpacedPoints(steps);
function loaf(P,rows,sides,wobble,tint) { const C=curve(P,rows-1); return turned(rows,sides,(j,a)=>{ const { x:r,y }=C[j], w=r>.4?wobble(a,y,r):0, R=Math.max(0,r+w), [c,g]=tint(y,R,a); return [R,y,c,g]; }); }
const on=(a,r,f,s)=>noise(Math.sin(a)*r*f+s,s*2.3,Math.cos(a)*r*f+7), fine=(a,y,r,f,s)=>noise(Math.sin(a)*r*f+s,y*f+3,Math.cos(a)*r*f+s);
const DEEP=rgb('#9c4513'), GOLD=rgb('#d07d28'), PALE=rgb('#fbd08a'), CRUMB=rgb('#ffeec6'), TOAST=rgb('#a65a1e');
const DOME=[[0,0],[4.2,0],[4.72,.10],[5.02,.48],[5.06,.98],[4.86,1.48],[4.40,1.96],[3.66,2.38],[2.66,2.70],[1.40,2.87],[0,2.92]];
const crown=()=>loaf(DOME,40,110,(a,y)=>.10*(on(a,2,.5,3)-.5)+.05*(fine(a,y,5,.9,5)-.5),(y,r,a)=>{ const k=y/2.92, w=fine(a,y,r,.8,11)-.5, u=fine(a,y,r,4.5,2)-.5; return [blend(blend(PALE,GOLD,clamp((y-.16)/.55+w*.5)),DEEP,smooth(.24,.90,k+.34*w+.10*u)),4.1+.66*smooth(.12,.5,k)+.10*w]; });
const heel=()=>loaf([[0,0],[4.3,0],[4.68,.10],[4.90,.44],[4.90,.82],[4.72,1.10],[4.4,1.20],[0,1.22]],22,100,(a,y)=>.10*(on(a,2,.5,31)-.5),(y,r,a)=>{ const w=fine(a,y,r,1.2,17)-.5; return [y>1.06?blend(CRUMB,TOAST,clamp(.45+w)):blend(blend(GOLD,DEEP,smooth(.6,.05,y)*.7),PALE,smooth(.55,1.06,y+.3*w)),4.24]; });
const club=()=>loaf([[0,0],[4.5,0],[4.74,.06],[4.82,.30],[4.82,.72],[4.74,.96],[4.5,1.02],[0,1.04]],22,130,(a,y)=>.12*(on(a,2,.6,41)-.5)-.07*Math.max(0,fine(a,y,5,3.4,6)-.55),(y,r,a)=>{ const w=fine(a,y,r,3.2,23)-.5, e=Math.min(y,1.04-y); return [blend(blend(CRUMB,PALE,clamp(.4+w*1.6)),TOAST,smooth(.24,.02,e+.10*w)*.85),4.06]; });
const CHAR=rgb('#2c1107'), MEAT=rgb('#6d3217'), JUICE=rgb('#94502a');
const patty=s=>loaf([[0,0],[4.5,0],[5.02,.12],[5.26,.42],[5.20,.76],[4.86,.98],[4.4,1.04],[0,1.04]],24,210,(a,y,r)=>.20*(on(a,2,.9,s)-.5)+(.30*(fine(a,y,5,1.7,s+2)-.5)+.24*(fine(a,y,5,4.4,s+4)-.5))*smooth(3,5,r),(y,r,a)=>{ const w=fine(a,y,r,1.7,s+2), u=fine(a,y,r,5,s+8); return [blend(blend(CHAR,MEAT,clamp(w*1.7-.2)),JUICE,clamp((u-.45)*2.2)*.8),2.28+.62*smooth(.42,.75,on(a,3,1.6,s+13)*.6+u*.4)]; });

// Een vierkante plak kaas die over het vlees smelt: het midden ligt plat, de punten hangen langs de rand.
function cheese(seed,turn,R=5.52) {
  const N=46, P=[], C=[], G=[], I=[], h=5.12, bend=.34, flat=R-bend, YEL=rgb('#ffb21e'), ORA=rgb('#f28a12');
  for (let j=-1; j<=N+1; j++) for (let i=-1; i<=N+1; i++) {
    const lip=i<0||j<0||i>N||j>N, u=clamp(i,0,N)/N*2-1, v=clamp(j,0,N)/N*2-1; let x=u*h*(1-.05*v*v), z=v*h*(1-.05*u*u); const a=Math.atan2(x,z), n=on(a,2,1.1,seed); let q=Math.hypot(x,z); q+=smooth(4.6,6.6,q)*(n-.42)*1.0; const e=q-flat, arc=bend*Math.PI/2; let r=q, y=0;
    if (e>0) { if (e<arc) { r=flat+bend*Math.sin(e/bend); y=-bend*(1-Math.cos(e/bend)); } else { r=R+.05+.05*(n-.5)-(e-arc)*.05; y=-bend-(e-arc); } } y+=.05*(noise(x*.9+seed,1,z*.9)-.5)+.10*smooth(3.9,4.9,q)*(e<0?1:Math.max(0,1-e)); if (lip) { r-=e>arc?.16:.05; y+=e>arc?.05:-.13; }
    const b=a+turn; P.push(Math.sin(b)*r,y,Math.cos(b)*r); C.push(...blend(YEL,ORA,clamp(.10+.35*(n-.3)+(lip?.35:0)+.12*smooth(0,1.6,-y)))); G.push(.60);
  }
  const W=N+3; for (let j=0; j<W-1; j++) for (let i=0; i<W-1; i++) { const p=j*W+i, q=p+W; I.push(p,q,p+1,p+1,q,q+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Gekrulde sla: een strook die aan de rand steeds meer rimpelt.
const PALEGREEN=rgb('#dbe88c'), GREEN=rgb('#7fbb2c'), LEAF=rgb('#3f8420');
const lettuce=(seed,far=5.75,drop=.32)=>turned(8,250,(j,a)=>{ const e=j/7, n=on(a,2,1.0,seed), m=on(a,2,2.6,seed+5), ruff=Math.sin(a*21+4*n+seed)*.24+Math.sin(a*37+5*m)*.17+(m-.5)*.4, r=3.7+e*(far-3.7+.75*(n-.45))-.10*e*e*Math.cos(a*21+4*n+seed); return [r,e*e*ruff-drop*e**3*(.6+n)+.05,blend(blend(PALEGREEN,GREEN,smooth(.25,.85,e+.3*(m-.5))),LEAF,smooth(.86,1.05,e+.30*(n-.5))),.30+.20*e]; });
// Saus die tussen de lagen uit loopt, met hier en daar een druppel.
const SAUCE=rgb('#ff9d4a'), LIGHT=rgb('#ffb269');
const sauce=(seed,R,long)=>turned(9,260,(j,a)=>{ const n=on(a,2,4.2,seed)*.7+on(a,2,1.6,seed+9)*.3, d=.02+long*1.5*smooth(.46,.74,n)**1.3, b=smooth(.46,.74,n), p=[[R-.5,.10],[R-.02,.10],[R+.10,.03],[R+.05+.12*b,-.35*d],[R+.05+.16*b,-.75*d],[R+.03+.16*b,-d],[R+.05,-d-.05],[R-.08,-d+.02],[R-.4,-.05]][j]; return [p[0]+.08*(on(a,2,3,seed+3)-.5),p[1],blend(SAUCE,LIGHT,clamp(.2+.7*(n-.3))).map(v=>v*1.45),.80]; },true);
const pickle=(a,r,y,tilt,s)=>{ const RIM=rgb('#4d6b17'), IN=rgb('#a9b53c'), g=turned(9,34,(j,b)=>{ const p=[[0,-.13],[1.18,-.13],[1.30,-.09],[1.36,0],[1.30,.09],[1.18,.13],[.9,.125],[.5,.115],[0,.115]][j]; return [p[0]*(1+(p[0]>1?.030*Math.sin(b*17):0)),p[1],blend(IN,RIM,p[0]>1.2?1:.25*rnd(j+s)+.2*smooth(.5,1.1,p[0])),.62]; }); return place(g,Math.sin(a)*r,y,Math.cos(a)*r,1,1,1,[Math.cos(a)*tilt,0,-Math.sin(a)*tilt]); };
const onions=(seed,y,many)=>Array.from({ length:many },(_,i)=>{ const a=i/many*tau+.3*rnd(i+seed), r=4.72+.42*rnd(i*3+seed), s=.12+.06*rnd(i+seed+9); return [orb(Math.sin(a)*r,y+.10*rnd(i+seed+4),Math.cos(a)*r,s*1.3,s*.8,s,[rnd(i)*2,rnd(i+2)*6,rnd(i+7)*2],6),i%3?'#fff6e2':'#efe2b8',{ gloss:.55 }]; });
// Sesam op het glimmende broodje, elk zaadje plat op de bolling.
function seeds() {
  const D=curve(DOME,90), C=D.slice(D.reduce((m,p,i)=>p.x>D[m].x?i:m,0)), out=[], n=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), q=new THREE.Quaternion(), w=new THREE.Quaternion(), M=new THREE.Matrix4(), base=new THREE.SphereGeometry(1,7,5); { const p=base.attributes.position; for (let i=0; i<p.count; i++) { const k=1-.34*p.getZ(i); p.setX(i,p.getX(i)*k); } base.computeVertexNormals(); }
  for (let i=0; i<210; i++) { if (rnd(i*7+1)<.12) continue; const a=i*2.39996+.5*(rnd(i)-.5), r=Math.sqrt((i+.6)/210)*4.98+.16*(rnd(i+5)-.5); let k=C.findIndex(p=>p.x<=r); if (k<1) continue; const p=C[k], o=C[k-1], tx=o.x-p.x, ty=p.y-o.y; n.set(Math.sin(a)*ty,tx,Math.cos(a)*ty).normalize(); q.setFromUnitVectors(up,n); w.setFromAxisAngle(up,rnd(i+3)*tau); q.multiply(w); const s=.9+.3*rnd(i+8);
    M.compose(new THREE.Vector3(Math.sin(a)*p.x+n.x*.02,p.y+n.y*.02,Math.cos(a)*p.x+n.z*.02),q,new THREE.Vector3(.105*s,.062*s,.185*s)); out.push([base.clone().applyMatrix4(M),i%5?'#fbe7bd':'#eebf7c',{ gloss:.5 }]); }
  return out;
}
export function* cheeseburger() {
  const list=[], add=(g,y=0,o)=>{ if (y) g.translate(0,y,0); list.push([g,null]); };
  add(heel()); add(sauce(3,4.80,.62),1.24); add(lettuce(4,5.72,.40),1.42); yield; add(patty(5),1.62); list.push(...onions(7,1.62,30)); add(cheese(2,.42),2.72); yield;
  add(club(),2.80); add(sauce(9,4.72,.55),3.86); add(lettuce(13,5.86,.34),4.02); list.push(...onions(29,4.18,34)); yield; for (let i=0; i<6; i++) list.push([pickle(i/6*tau+.30,3.95,4.30+.05*(i%2),.10+.05*rnd(i),i),null]);
  add(patty(23),4.42); yield; add(cheese(6,-.36),5.52); add(sauce(17,4.66,.42),5.72); yield; add(crown(),5.70); list.push(...seeds().map(([g,c,o])=>[g.translate(0,5.70,0),c,o])); yield; return join(list.map(([g,c,o])=>[g,c,o]));
}
