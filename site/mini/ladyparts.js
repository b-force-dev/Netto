// Losse koperen delen van het Vrijheidsbeeld: de hand met de fakkel, de kroon en een stuk van het kleed. Het gezicht is nergens te zien.
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

export const GREEN='#74bfa6', DEEP='#3c8372', PALE='#a5dcc5';

/* Groen uitgeslagen koper met strepen van de regen, naden en klinknagels; waar het vaak is aangeraakt, komt het bruine koper erdoor. */
export function copper(grain) {
  const m=matte({ roughness:.5,metalness:.18,side:THREE.DoubleSide }), base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{ base(s);
    s.vertexShader='varying vec3 vAt,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;vN=normal;');
    s.fragmentShader=`varying vec3 vAt,vN;
      float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (vGloss<.5) { vec3 p=vAt/${grain.toFixed(3)}; float streak=nn(vec3(p.x*7.,p.y*.8,p.z*7.))*.6+nn(vec3(p.x*17.,p.y*2.,p.z*17.))*.4, fine=nn(p*22.);
        vec3 c=diffuseColor.rgb*mix(.78,1.2,streak); c=mix(c,c*vec3(1.2,1.1,1.05)+vec3(.04,.06,.05),smoothstep(.55,.8,nn(p*2.3+4.))*.5);
        c=mix(c,vec3(.36,.15,.06),smoothstep(.60,.80,nn(p*1.5+11.)*.72+streak*.3)*.55); c*=.93+.14*fine;
        float row=p.y+.10*sin(p.x*2.+1.), w=fwidth(row)*1.1+.012, k=floor(row), line=smoothstep(.5-w,.5,abs(fract(row)-.5)); c*=1.-.36*line;
        float riv=smoothstep(.05,.02,length(vec2(fract(row)-.09,(fract(atan(vN.x,vN.z)*14.)-.5)*.2)))*smoothstep(.12,.04,fwidth(row)); c=mix(c,c*1.4+.03,riv*.6);
        diffuseColor.rgb=c; }`); };
  m.customProgramCacheKey=()=>'kisten-koper'+grain; return m;
}

/* Hand met fakkel; y=0 is de rand waar hij uit het stro komt, de vlam eindigt op 4.75. De vingers liggen aan de kant van +z. */
export const TORCH=4.75;
export function torch() {
  const f=new Clay(GREEN,.05), hx=0, hz=.24;
  // Onderarm, pols en handpalm achter de steel.
  f.limb([.04,-.5,-.10],[.02,.95,-.12],.44,.31).limb([.02,.95,-.12],[.0,1.35,-.10],.31,.33,{k:.12}).slab([.02,1.86,-.11],[.80,.98,.40],.18,{k:.16}).ball([-.27,1.52,.02],[.20,.32,.24],{k:.14});
  // Vier vingers om de steel, van rechts naar links.
  [[2.23,.128],[1.98,.136],[1.72,.132],[1.48,.116]].forEach(([y,r],i)=>{ const e=.03*i; f.tube([[.33,y+.02,-.08],[.44-e*.6,y+.01,.22],[.24-e*.4,y-.02,.52],[-.05-e*.3,y-.05,.55],[-.21+e*.4,y-.07,.43]],[r,r*1.04,r*.98,r*.88,r*.72],{ k:.045 }).ball([.45-e*.6,y+.015,.25],[r*.98,r*.94,r*1.04],{ k:.05 }).ball([.21-e*.4,y-.015,.55],[r*.98,r*.92,r*.92],{ k:.05 }); });
  // De duim ligt er schuin overheen, naar boven.
  f.tube([[-.36,1.55,.02],[-.46,1.86,.24],[-.33,2.16,.47],[-.16,2.41,.53]],[.17,.150,.132,.100],{ k:.05 }).ball([-.335,2.15,.47],[.142,.15,.142],{ k:.04 }).ball([-.135,2.44,.60],[.062,.085,.022],{ c:PALE,k:.014,rot:[-.3,-.2,-.5] });
  f.rough((x,y,z)=>{ let d=0; if (y<1.35) for (const h of [1.16,1.22]) d-=.012*Math.exp(-(((y-h-.02*Math.sin(x*6))/.018)**2)); return d; });
  const list=[[f.build({ cell:.041,box:[-.86,-.4,-.72,.86,2.72,.92],shade:.78 })]];
  // Wijde mouw, teruggevallen tot in het stro: diepe plooien met een omgeslagen rand.
  const M=132, N=30, pos=[], clr=[], idx=[], a=new THREE.Color(DEEP), b=new THREE.Color(GREEN), t=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=0; j<M; j++) { const v=i/N, q=tau*j/M, inner=v<.14, k=inner?0:(v-.14)/.86, w=1-Math.abs(Math.sin(q*4.5+.8*Math.sin(q*2)+k*.8)), r=inner?.36+.13*Math.sin(v/.14*Math.PI/2):.49+.30*k**1.15+(.03+.13*k)*w**1.5+.03*k*Math.sin(q*3+1);
    pos.push(Math.sin(q)*r+.03,inner?.46+.10*(v/.14)+.05*Math.sin(q*2):.56-1.15*k+.05*Math.sin(q*2)*(1-k),Math.cos(q)*r*.94-.11); t.copy(a).lerp(b,.28+.8*w).multiplyScalar(inner?.5:1); clr.push(t.r,t.g,t.b); if (i<N) { const p=i*M+j, s=i*M+(j+1)%M; idx.push(p,p+M,s,s,p+M,s+M); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); list.push([g]);
  // De fakkel zelf: steel met ringen, bladkelk, omloop met leuning en vergulde vlam.
  const turn=(p,c,o,n=40)=>list.push([new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n).translate(hx,0,hz),c,o]);
  turn([[0,1.10],[.07,1.12],[.10,1.18],[.06,1.24],[.15,1.32],[.165,1.42],[.165,2.42],[.20,2.50],[.20,2.56],[.17,2.60],[.19,2.76],[.30,2.92],[.46,3.03],[.50,3.05]],'#69b39b');
  turn([[.50,3.05],[.76,3.10],[.80,3.13],[.80,3.19],[.74,3.21],[.0,3.21]],'#7cc7ae'); turn([[.30,3.21],[.30,3.40],[.36,3.47],[.44,3.50],[.44,3.55],[.36,3.57],[0,3.56]],'#69b39b');
  list.push([bake((h,{ ring,disc,group })=>{ const d=group(h,hx,0,hz); for (const [y,r,w] of [[3.50,.755,.026],[3.36,.755,.014],[3.13,.80,.030]]) ring(d,'#7cc7ae',0,y,0,r,w).rotation.x=Math.PI/2; for (let i=0; i<30; i++) { const q=i*tau/30; disc(d,'#69b39b',Math.sin(q)*.755,3.35,Math.cos(q)*.755,.017,.30,.017,6); } for (let i=0; i<10; i++) { const q=i*tau/10, l=group(d,Math.sin(q)*.40,2.94,Math.cos(q)*.40); l.rotation.set(.85,q,0,'YXZ'); const m=disc(l,'#8fd3bb',0,0,0,.02,.34,.10,8); m.scale.z=.35; } })]);
  const fire=new Clay('#f7b531',.07); fire.ball([hx,3.78,hz],[.36,.32,.36]).tube([[hx,3.85,hz],[hx+.07,4.18,hz-.03],[hx-.02,4.48,hz+.02],[hx+.06,4.72,hz]],[.28,.20,.10,.02]);
  for (let i=0; i<6; i++) { const q=i*tau/6+.4, s=Math.sin(q), c=Math.cos(q), h=.10*rnd(i+3); fire.tube([[hx+s*.20,3.74,hz+c*.20],[hx+s*.33,3.98,hz+c*.33],[hx+s*.24+c*.08,4.18+h,hz+c*.24-s*.08],[hx+s*.27+c*.13,4.36+h,hz+c*.27-s*.13]],[.14,.11,.07,.012],{ k:.04 }); }
  list.push([fire.build({ cell:.034,box:[hx-.5,3.44,hz-.5,hx+.5,4.8,hz+.5],shade:.7 }),null,{ gloss:.8 }]);
  return join(list);
}

/* De kroon met zeven stralen en golvend haar; y=0 is de rand van het stro, net boven haar voorhoofd. */
export function crown() {
  const c=new Clay(GREEN,.05); c.ball([0,.20,-.05],[.90,1.10,.94]);
  // Haar in golvende lokken vanaf de scheiding, om het hoofd heen naar achteren. Boven de band welft haar kruin.
  for (let q=0; q<6; q++) { const p=[], r=[]; for (let i=0; i<=13; i++) { const u=i/13, a=.03+2.75*u, R=.955+.028*Math.sin(u*13+q*2.4)+(q%2)*.02; p.push([Math.sin(a)*R,.46-q*.135-.10*Math.sin(Math.min(1,u*2.2)*Math.PI/2)+.022*Math.sin(u*13+q*.7),Math.cos(a)*R*1.02-.04]); r.push(.092*(.75+.25*Math.sin(Math.min(1,u*5)*Math.PI/2))); } c.tube(p,r,{ both:true,k:.018,c:q%2?GREEN:'#69b49b' }); }
  c.rough((x,y,z)=>.006*Math.sin(y*74+1.2*Math.sin(Math.atan2(Math.abs(x),z)*7)));
  const list=[[c.build({ cell:.043,box:[-1.26,-.42,-1.26,1.26,1.40,1.26],shade:.9 })]];
  list.push([bake((g,{ group,lathe,box,ball,disc })=>{
    const d=group(g,0,.48,-.04); d.rotation.x=-.10;
    lathe(d,GREEN,[[.90,-.04],[1.04,-.04],[1.09,.0],[1.09,.05],[1.03,.09],[1.06,.42],[1.13,.46],[1.15,.52],[1.12,.57],[1.02,.58],[.94,.50],[.92,.1]],96);
    for (let i=0; i<25; i++) { const a=(i-12)*.115, w=group(d,Math.sin(a)*1.045,.25,Math.cos(a)*1.045); w.rotation.y=a; box(w,'#17332f',0,-.02,0,.066,.17,.03); disc(w,'#17332f',0,.065,0,.033,.03,.033,12).rotation.x=Math.PI/2; box(w,PALE,.060,-.005,.002,.018,.25,.04); }
    for (let i=0; i<7; i++) {
      const a=(i-3)*.44, s=Math.sin(a), k=Math.cos(a), r=group(d,s*1.02,.52,k*.50+.02); r.rotation.set(.34*k,0,-a*.80,'ZXY');
      const m=new THREE.Mesh(new THREE.ConeGeometry(.125,1.75,4,1).rotateY(Math.PI/4).scale(1,1,.55).translate(0,.86,0).toNonIndexed(),new THREE.MeshStandardMaterial({ color:'#86cdb5' })); m.geometry.computeVertexNormals(); r.add(m); ball(r,DEEP,0,.0,0,.15,.08,.11);
    }
  })]);
  return join(list);
}

/* Haar tafel met de datum, 2.7 breed en 4 hoog; de voorkant is +z en hij hangt met de bovenkant aan y=0. */
export const tablet=()=>bake((g,{ box,rod })=>{
  box(g,GREEN,0,-2,0,2.7,4,.40,.06); box(g,DEEP,0,-2,.19,2.3,3.6,.04);
  for (const s of [-1,1]) { box(g,PALE,s*1.24,-2,.22,.16,4.02,.10,.03); box(g,PALE,0,-2+s*1.92,.22,2.62,.16,.10,.03); }
  const PEN={ J:[[1,2,1,.4,.6,0,.2,0,0,.4]],U:[[0,2,0,.3,.3,0,.7,0,1,.3,1,2]],L:[[0,2,0,0,1,0]],Y:[[0,2,.5,1,1,2],[.5,1,.5,0]],I:[[.5,2,.5,0]],V:[[0,2,.5,0,1,2]],M:[[0,0,.1,2,.5,.8,.9,2,1,0]],D:[[0,0,0,2,.6,2,1,1.5,1,.5,.6,0,0,0]],C:[[1,1.7,.7,2,.3,2,0,1.5,0,.5,.3,0,.7,0,1,.3]],X:[[0,0,1,2],[0,2,1,0]] };
  ['JULY','IV','MDCC','LXXVI'].forEach((word,r)=>[...word].forEach((q,i)=>{ const w=.34, x=(i-(word.length-1)/2)*.45-w/2, y=-1.02-r*.78; for (const l of PEN[q]) for (let k=2; k<l.length; k+=2) rod(g,PALE,[x+l[k-2]*w,y+l[k-1]*.23,.225],[x+l[k]*w,y+l[k+1]*.23,.225],.035); }));
});

/* Stro in een vierkant van 1 bij 1, tot y=0 gevuld met een lichte bolling. */
export function straw(count=520, round=false) {
  const wide=round?.0026:.0045;
  const pos=[], clr=[], c=new THREE.Color(), tint=['#f3d58a','#e2bb5e','#cfa046','#fbe6ab','#d9ad52'];
  const put=(p,q,w,k)=>{ const dx=q[0]-p[0], dz=q[2]-p[2], l=Math.hypot(dx,dz)||1, nx=-dz/l*w, nz=dx/l*w; c.set(tint[k%5]).multiplyScalar(.72+.4*rnd(k+.3)); for (const v of [[p[0]-nx,p[1],p[2]-nz],[p[0]+nx,p[1],p[2]+nz],q]) { pos.push(...v); clr.push(c.r,c.g,c.b); } };
  for (let i=0; i<count; i++) { let x=rnd(i*1.7)-.5, z=rnd(i*2.3+4)-.5; if (round) { const r=.5*Math.sqrt(rnd(i*1.7)), a=rnd(i*2.3+4)*tau; x=Math.sin(a)*r; z=Math.cos(a)*r; } const edge=1-Math.max(Math.abs(x),Math.abs(z))*2, a=rnd(i*3.1)*tau, l=(round?.05:.07)+.11*rnd(i+9), y=.012+.075*edge*rnd(i+2), up=.02+.07*rnd(i*1.1+8);
    let u=x+Math.sin(a)*l, v=z+Math.cos(a)*l; if (!round) { u=Math.max(-.485,Math.min(.485,u)); v=Math.max(-.485,Math.min(.485,v)); } put([x,y,z],[u,y+up*(edge<.12?.45:1),v],wide*(.7+.6*rnd(i+.7)),i); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); const n=new Float32Array(pos.length); for (let i=1; i<n.length; i+=3) n[i]=1; g.setAttribute('normal',new THREE.BufferAttribute(n,3));
  const bed=(round?new THREE.CylinderGeometry(.36,.40,.03,28):new THREE.BoxGeometry(.98,.03,.98,1,1,1)).translate(0,0,0); return join([[g],[bed,'#a87c34']]);
}
