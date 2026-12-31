/* De Hudson in de winter: koude lucht, Manhattan in laag zonlicht, en water dat bij een gekke gok dichtvriest. Maten in meters, water op y=0. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { HEX, dome, grit, ripples } from './optics.js';
import { mirror } from './mirror.js';

export const KEY=V(-.66,.36,.66).normalize(), SHORE=-560;
const CELL=9, N=96, OFF=[-48,-64]; // schollen van negen meter; het raster begint hier
export const shared=()=>({ uSun:{ value:KEY },uTime:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() } });
export const SKY=`uniform vec3 uSun; uniform float uTime; uniform sampler2D uGrit; ${HEX}
  vec3 haze(vec3 d){ return mix(hex(214.,208.,220.),hex(255.,222.,190.),pow(max(dot(normalize(d.xz+1e-5),vec2(-.80,-.60))*.5+.5,0.),3.)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=haze(d); c=mix(c,hex(190.,204.,226.),smoothstep(.02,.16,h)); c=mix(c,hex(122.,164.,206.),smoothstep(.12,.40,h)); c=mix(c,hex(54.,104.,162.),smoothstep(.35,.95,h));
    vec2 p=d.xz/(h+.16); float a=texture2D(uGrit,p*vec2(.035,.13)+vec2(uTime*.0006,.12)).r, b=texture2D(uGrit,p*vec2(.12,.36)+.3).g; float k=smoothstep(.50,.80,a+.26*(b-.5))*smoothstep(.03,.14,h); c=mix(c,hex(255.,238.,226.),k*.62);
    float s=max(dot(d,uSun),0.); return c+hex(255.,214.,160.)*(pow(s,6.)*.45+pow(s,220.)*2.2); }`;

/* ---------- Manhattan ---------- : blokken met verspringende bovenkant. aLook: soort, toeval, tint, bovenrand. */
function skyline() {
  const pos=[], nor=[], look=[], idx=[], quad=(p,n,l)=>{ const b=pos.length/3; for (const q of p) { pos.push(...q); nor.push(...n); look.push(...l); } idx.push(b,b+1,b+2,b,b+2,b+3); };
  const box=(x,z,w,d,y0,y1,l,t=1)=>{
    const a=w/2, b=d/2, c=a*t, e=b*t;
    quad([[x-a,y0,z+b],[x+a,y0,z+b],[x+c,y1,z+e],[x-c,y1,z+e]],[0,0,1],l);
    quad([[x-a,y0,z-b],[x-a,y0,z+b],[x-c,y1,z+e],[x-c,y1,z-e]],[-1,0,0],l);
    quad([[x+a,y0,z+b],[x+a,y0,z-b],[x+c,y1,z-e],[x+c,y1,z+e]],[1,0,0],l);
    if (t>.02) quad([[x-c,y1,z+e],[x+c,y1,z+e],[x+c,y1,z-e],[x-c,y1,z-e]],[0,1,0],l);
  };
  // Soort 0 baksteen, 1 glas, 2 natuursteen met verticale banen, 3 metaal, 4 hout en kade.
  const tower=(x,z,w,d,h,kind,seed)=>{
    const r=q=>rnd(seed*13+q), l=y=>[kind,r(1),r(2),y];
    if (kind===1) { box(x,z,w,d,0,h,l(h),r(3)>.75?.84:1); if (r(4)>.5) box(x,z,w*.7,d*.7,h,h+6,[1,r(1),r(2),h+6]); if (r(5)>.78) box(x,z,1.6,1.6,h,h+34,[3,.5,.5,0],.1); return; }
    const steps=h>70?3:h>40?2:1; let y=0, a=w, b=d; for (let i=0; i<steps; i++) { const t=i===steps-1?h:h*(.46+.24*i+.08*r(6+i)); box(x,z,a,b,y,t,l(t)); y=t; a*=.72+.12*r(9+i); b*=.74+.1*r(11+i); }
    if (h<75) for (let i=0; i<2; i++) if (r(20+i)>.35) { const u=x+(r(22+i)-.5)*w*.5, v=z+(r(24+i)-.3)*d*.5; box(u,v,3.4,3.4,h+2,h+6.4,[4,.5,r(26),0]); box(u,v,3.7,3.7,h+6.4,h+8.6,[4,.5,r(26),0],.02); for (const q of [-1.3,1.3]) box(u+q,v,.4,.4,h,h+2,[4,.5,.2,0]); }
  };
  const hill=x=>34+96*Math.exp(-(((x+70)/190)**2))+92*Math.exp(-(((x-430)/120)**2))+46*Math.exp(-(((x+430)/110)**2)); let s=1;
  for (const [z,step,low,k] of [[SHORE-34,31,.20,.55],[SHORE-92,34,.34,.85],[SHORE-165,38,.5,1.05],[SHORE-260,44,.6,1.3]]) for (let x=-1000+rnd(-z)*20; x<1000; x+=step*(.82+.36*rnd(s*7))) {
    s++; if (z<SHORE-120&&(Math.abs(x+92)<34||Math.abs(x-58)<26)) continue;
    const h=Math.max(16,hill(x)*(low+(k-low)*rnd(s*3)**1.5)*1.12), w=step*(.62+.30*rnd(s*5)); tower(x,z-10*rnd(s*11),w,w*(.8+.5*rnd(s*2)),h,rnd(s*19)>(h>70?.42:.80)?1:rnd(s*23)>.62?2:0,s);
  }
  // Twee oude bekenden: een hoge met schouders en een spits, en een slanke met een stalen kroon.
  { const x=-92, z=SHORE-190, L=t=>[2,.4,.75,t], M=[3,.4,.8,0]; for (const [w,d,a,b] of [[62,46,0,26],[48,38,26,64],[37,31,64,176],[29,25,176,192],[21,19,192,203]]) box(x,z,w,d,a,b,L(b)); box(x,z,11,11,203,222,M,.72); box(x,z,6.4,6.4,222,230,M,.3); box(x,z,1.7,1.7,230,266,M,.1); }
  { const x=58, z=SHORE-170, L=t=>[2,.7,.95,t], M=[3,.6,.95,0]; box(x,z,42,38,0,48,L(48)); box(x,z,29,27,48,142,L(142)); let y=142, w=27; for (const [h,t] of [[13,.80],[11,.74],[10,.66],[9,.55]]) { box(x,z,w,w,y,y+h,M,t); y+=h; w*=t; } box(x,z,w,w,y,y+44,M,.05); }
  box(0,SHORE-6,2400,26,-2,3.2,[4,.3,.35,0]); for (let i=0; i<30; i++) { const x=-900+i*61+20*rnd(i*3); if (rnd(i*7)>.55) box(x,SHORE+22,24,58,-1,2.6+4.5*rnd(i),[4,.6,.75,0]); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('aLook',new THREE.Float32BufferAttribute(look,4)); g.setIndex(idx); return g;
}
let town;
export function manhattan(parent,u) {
  const m=new THREE.Mesh(town??=skyline(),new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:'attribute vec4 aLook; varying vec3 w, n; varying vec4 l; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; n=normal; l=aLook; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader:`varying vec3 w, n; varying vec4 l; ${SKY} float chance(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+l.y*91.)*43758.5453); }
    float bars(float x,float a,float b,float f){ float t=fract(x); return mix(smoothstep(a-f,a+f,t)*(1.-smoothstep(b-f,b+f,t)),b-a,smoothstep(.35,1.1,f*2.)); }
    void main(){ vec3 v=w-cameraPosition; float far=length(v); vec3 d=v/far, N=n; float side=abs(n.x)>.5?w.z:w.x, wide=l.x<.5?3.3:l.x<1.5?1.9:2.7, high=3.9; vec2 p=vec2(side/wide+l.y*7.,w.y/high), f=fwidth(p)*.75, id=floor(p);
      float key=max(dot(N,uSun),0.); vec3 sunny=hex(255.,214.,166.)*2.05*key, amb=mix(hex(116.,136.,176.),hex(168.,184.,212.),N.y*.5+.5)*.72, wall, c;
      if (l.x<.5) wall=mix(mix(hex(150.,96.,78.),hex(196.,172.,144.),l.z),hex(128.,108.,104.),step(.8,l.y)); else if (l.x<1.5) wall=mix(hex(74.,104.,132.),hex(112.,142.,158.),l.z); else if (l.x<2.5) wall=mix(hex(176.,160.,142.),hex(214.,200.,178.),l.z); else if (l.x<3.5) wall=hex(176.,184.,194.); else wall=mix(hex(96.,82.,74.),hex(150.,144.,140.),l.z);
      c=wall*(sunny+amb); vec3 r=reflect(d,N); vec3 gl=heaven(normalize(vec3(r.x,abs(r.y)+.02,r.z)));
      if (N.y<.5&&l.x<2.5) { float ux=l.x<1.5&&l.x>.5?bars(p.x,.10,.94,f.x):bars(p.x,.26,.76,f.x), uy=l.x>1.5?mix(.80,bars(p.y,.18,.86,f.y),.55):l.x>.5?bars(p.y,.16,.98,f.y):bars(p.y,.24,.80,f.y), win=ux*uy*step(w.y,l.w-2.); float q=chance(id); vec3 g=l.x>.5&&l.x<1.5?gl*mix(.62,.80,q)+hex(20.,44.,66.)*.5:mix(hex(40.,56.,78.),gl,.30+.25*q); g=mix(g,hex(255.,206.,130.)*1.25,step(.94,q)*.85); c=mix(c,g,win*(l.x>.5&&l.x<1.5?.94:.86)); }
      if (l.x>2.5&&l.x<3.5) c=mix(c,gl*1.1,.55);
      float snow=smoothstep(.6,.9,N.y); c=mix(c,hex(232.,238.,250.)*(sunny*.72+amb*.95),snow*.92); if (N.y<.5&&l.w>0.) c=mix(c,hex(238.,240.,248.)*(sunny*.8+amb*.9),smoothstep(l.w-1.0,l.w-.5,w.y)*.8);
      float mist=1.-exp(-max(far-520.,0.)*.00080); mist=mix(mist,1.,.34*exp(-max(w.y,0.)*.030)); c=mix(c,haze(d)*mix(.86,.97,mist),mist*.86); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m); return m;
}

/* ---------- ijs ---------- : elke schol heeft een plek en een beurt. never(x,z) geeft de afstand tot wat er drijft; daar blijft het water open. */
export function floes(never) {
  const data=new Float32Array(N*N*4), slot=(i,j)=>((j+N)%N*N+(i+N)%N)*4, spot=(i,j)=>{ const q=slot(i,j); return [(i+OFF[0]+data[q])*CELL,(j+OFF[1]+data[q+1])*CELL]; };
  for (let q=0; q<N*N; q++) { data[q*4]=.18+.64*rnd(q*3+3); data[q*4+1]=.18+.64*rnd(q*5+8); data[q*4+3]=rnd(q*7+29); }
  for (let j=0; j<N; j++) for (let i=0; i<N; i++) { const q=slot(i,j), [x,z]=spot(i,j), away=never(x,z), dist=Math.hypot(x*.9,(z+10)*.75); data[q+2]=away<5.5?9:rnd(q+71)<.13&&away>9&&dist>26?-1:.02+.96*clamp(dist/480)*(.86+.14*rnd(q+5)); }
  const map=new THREE.DataTexture(data,N,N,THREE.RGBAFormat,THREE.FloatType); map.wrapS=map.wrapT=THREE.RepeatWrapping; map.needsUpdate=true;
  const list=[]; for (let j=0; j<N; j++) for (let i=0; i<N; i++) { const k=data[slot(i,j)+2], [x,z]=spot(i,j); if (k<2&&k>=0&&Math.abs(x)<200-z*.72&&z<84&&z>-545) list.push({ i,j,x,z,k }); } list.sort((a,b)=>a.k-b.k);
  // Afstand tot de rand van de eigen schol, zoals het water hem tekent.
  const room=(c,x,z)=>{ const own=Math.hypot(x-c.x,z-c.z); let next=1e9; for (let b=-2; b<3; b++) for (let a=-2; a<3; a++) { if (!a&&!b) continue; const [u,v]=spot(c.i+a,c.j+b); next=Math.min(next,Math.hypot(x-u,z-v)); } return (next-own)*.5; };
  return { map,list,room };
}
export function river(parent,u,ice) {
  const g=new THREE.PlaneGeometry(3600,1100,1,1).rotateX(-Math.PI/2).translate(0,0,SHORE+545), own={ ...u,uFloe:{ value:ice.map },uIce:{ value:0 } }, F=v=>v.toFixed(1);
  const m=mirror(parent,{ geometry:g,uniforms:own,head:`uniform sampler2D uWave, uFloe; uniform float uIce; ${SKY}
      // x: hoeveel meter binnen de rand van een schol, y: toeval van die schol
      vec2 floe(vec2 p){ p+=(texture2D(uGrit,p*.021).rg-.5)*2.4; vec2 g=p/${F(CELL)}, b=floor(g); float a=9., c=9.; vec4 mine=vec4(0.);
        for (int j=-1; j<2; j++) for (int i=-1; i<2; i++) { vec2 e=b+vec2(float(i),float(j)); vec4 t=texture2D(uFloe,(e-vec2(${F(OFF[0])},${F(OFF[1])})+.5)/${F(N)}); float r=length(e+t.xy-g); if (r<a) { c=a; a=r; mine=t; } else if (r<c) c=r; }
        float beyond=step(${F((N+OFF[0])*CELL)},abs(p.x))+step(p.y,${F(OFF[1]*CELL)})+step(${F((N+OFF[1])*CELL)},p.y), k=mix(mine.z,1.02,min(beyond,1.)), open=k<0.?1.35-.9*uIce:mix(5.,.14,smoothstep(0.,.06,uIce-k)); return vec2((c-a)*${F(CELL/2)}-open,mine.w); }`,shade:`
      vec2 p=w.xz; float l=log2(max(1.,far*.05)), f=fract(l), z=exp2(-floor(l)); vec2 A=texture2D(uWave,p*z*vec2(.13,.19)+uTime*vec2(.011,.017)*z).rg, B=texture2D(uWave,p*z*vec2(.065,.095)+uTime*vec2(-.006,.010)*z).rg, C=texture2D(uWave,p*.021+uTime*.004).rg, n=(mix(A,B,f)-.5)*2.+(C-.5)*1.1;
      float gust=smoothstep(.36,.68,texture2D(uGrit,p*vec2(.0016,.0052)+uTime*vec2(.0008,0.)).r), down=clamp(-d.y,0.,1.); n*=.45+.8*gust; vec2 o=vec2(n.x*.014,n.y*.040); vec3 r=(mirrored(g,o)+mirrored(g,o*vec2(1.3,.35)+vec2(.002,-.020))+mirrored(g,o*vec2(.6,1.7)+vec2(-.002,.022)))/3.; float slope=clamp(down+n.y*.16,0.,1.), fres=.05+.95*pow(1.-slope,3.6);
      vec3 deep=mix(hex(16.,54.,80.),hex(34.,92.,112.),pow(down,.6)); c=mix(deep,r*vec3(.90,.95,1.),clamp(fres*.96+.10,0.,.94)); c+=hex(255.,226.,190.)*pow(max(n.x*.7+n.y*.35-.12,0.),2.)*.55*smoothstep(260.,20.,far);
      c=mix(c,haze(d)*.9,.40*smoothstep(150.,620.,far));
      vec2 e=floe(p); float px=far*.0011/max(down,.05), inside=smoothstep(-px*.5-.03,px*.5+.03,e.x);
      c*=1.-.28*smoothstep(-.9,0.,e.x)*(1.-inside);
      if (inside>.002) { float q=texture2D(uGrit,p*.045).r, b=texture2D(uGrit,p*.21).g, s=texture2D(uGrit,p*.9).a; vec3 k=mix(hex(176.,204.,224.),hex(240.,242.,246.),smoothstep(.34,.60,q+.35*(b-.5)))*(.90+.12*s); k=mix(k,hex(150.,192.,212.),.45*smoothstep(.62,.80,e.y)); k*=mix(.96,1.05,smoothstep(0.,.5,e.x)); k=mix(k,vec3(1.),.55*smoothstep(.30,.06,abs(e.x-.16))); k*=hex(255.,238.,220.)*1.06; c=mix(c,mix(k,haze(d),.45*smoothstep(200.,620.,far)),inside); }` });
  return { ...m,ice:own.uIce };
}
export { dome };
