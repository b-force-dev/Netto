// De maanlander met de stenen die mee naar huis moeten. Tot achthonderd is elke steen precies één kilo; daarna wordt het een berg op ware grootte die de lander half begraaft.
import * as THREE from 'three';
import { Clay, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { smooth, framing } from './diorama.js';
import { glide } from './flow.js';

const TURN=-.55, L=new THREE.Vector3(-.62,.66,.46).normalize(), HEAP=[-.75,5.0], KILO=.05, EXACT=1200, FULL=800; // FULL: maat van de hoop waarop de plekken zijn afgesteld
const SILVER='#b9bcc6', DARK='#33323f', BLACK='#201f2a', PALE='#d8d8dc';
const oct=(w,c)=>[[-w,-c],[-c,-w],[c,-w],[w,-c],[w,c],[c,w],[-c,w],[-w,c]]; // achthoek, van bovenaf
const turned=g=>g.rotateY(TURN);
/* Onderstel in goudfolie: romp, benen en omwikkelde stutten. Alles in meters, ladder aan +z. */
const foilGeo=()=>turned(bake((g,{ plate,rod,box,lathe })=>{
  const hull=plate(g,'#ffffff',oct(2.1,1.02),1.55,.05); hull.rotation.x=-Math.PI/2; hull.position.y=2.22;
  for (let i=0; i<4; i++) { const a=i*tau/4, at=(x,y,r)=>[Math.sin(a)*r+Math.cos(a)*x,y,Math.cos(a)*r-Math.sin(a)*x]; rod(g,'#ffffff',at(0,2.98,2.12),at(0,1.42,3.38),.115); for (const s of [-1,1]) { rod(g,'#ffe9c4',at(s*.95,2.85,2.05),at(s*.1,2.35,2.72),.07); rod(g,'#ffe9c4',at(s*.95,1.55,2.05),at(s*.1,1.36,3.36),.075); } }
}));
const craftGeo=()=>turned(bake((g,k)=>{
  const { plate,rod,box,lathe,disc,ball,ring,group,mesh,curve }=k, S=(m,q=.5)=>shine(m,q);
  // Donkere panelen op het onderstel en de uitlaat van de motor.
  for (let i=0; i<4; i++) { const a=i*tau/4; const p=box(g,i%2?DARK:BLACK,Math.sin(a)*2.13,2.24,Math.cos(a)*2.13,1.5,1.3,.07,.02); p.rotation.y=a; const q=box(g,SILVER,Math.sin(a)*2.17,2.95,Math.cos(a)*2.17,1.9,.09,.09,.02); q.rotation.y=a; }
  const deck=plate(g,DARK,oct(2.16,1.05),.05,.02); deck.rotation.x=-Math.PI/2; deck.position.y=3.05;
  S(lathe(g,'#4a4854',[[.32,1.4],[.42,1.2],[.62,.85],[.74,.55],[.71,.55],[.58,.85],[.3,1.35]],40),.4);
  for (let i=0; i<4; i++) {
    const a=i*tau/4, at=(x,y,r)=>[Math.sin(a)*r+Math.cos(a)*x,y,Math.cos(a)*r-Math.sin(a)*x];
    S(rod(g,PALE,at(0,1.45,3.36),at(0,.3,4.27),.075)); S(ball(g,SILVER,...at(0,.27,4.29),.13));
    S(lathe(g,'#c9a869',[[0,.05],[.3,.05],[.46,.13],[.49,.2],[.46,.2],[.3,.12],[0,.12]],36),.35).position.set(...at(0,0,4.3));
    for (const s of [-1,1]) rod(g,SILVER,at(s*.1,.32,4.28),at(s*.07,1.5,3.42),.022);
  }
  // Ladder en bordes met leuningen.
  { const a=[0,3.0,2.42], b=[0,.78,4.13], lerp=k=>a.map((v,i)=>v+(b[i]-v)*k); for (const s of [-1,1]) S(rod(g,PALE,[s*.23,a[1],a[2]],[s*.23,b[1],b[2]],.024)); for (let i=0; i<9; i++) { const [,y,z]=lerp((i+.4)/9); S(rod(g,PALE,[-.23,y,z],[.23,y,z],.019)); }
    const p=box(g,PALE,0,3.12,2.35,.86,.05,.95,.015); for (let i=0; i<7; i++) box(g,'#8f8d99',0,3.152,1.98+i*.12,.8,.012,.03); for (const s of [-1,1]) curve(g,PALE,[[s*.4,3.14,2.05],[s*.41,3.55,2.1],[s*.41,3.6,2.45],[s*.41,3.42,2.78],[s*.4,3.14,2.8]],.02); }
  // Stijgtrap: hoekige cabine met schuin voorhoofd, twee driehoekige ramen en een vierkant luik.
  const slabs=(pts,z0,z1,color)=>{ const p=plate(g,color,pts,z1-z0,.02); p.position.z=(z0+z1)/2; return p; };
  const face=[[-.62,3.2],[.62,3.2],[1.16,3.72],[1.2,4.62],[.86,5.32],[.42,5.52],[-.42,5.52],[-.86,5.32],[-1.2,4.62],[-1.16,3.72]];
  slabs(face,.1,1.45,SILVER); slabs(face.map(([x,y])=>[x*.86,4.36+(y-4.36)*.86]),1.45,1.56,'#a4a7b3');
  const quad=(color,pts)=>{ const q=new THREE.BufferGeometry(), v=[]; for (let i=1; i<pts.length-1; i++) v.push(...pts[0],...pts[i],...pts[i+1]); q.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); q.computeVertexNormals(); q.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(v.length/3*2),2)); q.setIndex(v.map((_,i)=>i).slice(0,v.length/3)); return mesh(g,q,color); };
  for (const s of [-1,1]) {
    const flip=p=>s>0?p:[...p].reverse(), P=(x,y,z)=>[s*x,y,z];
    // Schuine wangen naast het luik en daarboven het raam.
    quad('#c7c9d2',flip([P(.44,3.3,1.9),P(.95,3.75,1.56),P(1.0,4.42,1.56),P(.44,4.3,1.9)])); quad(DARK,flip([P(.12,4.3,1.92),P(.44,4.3,1.9),P(1.0,4.42,1.56),P(.72,5.18,1.56),P(.12,5.0,1.7)]));
    quad('#9a9caa',flip([P(.44,3.3,1.9),P(.44,3.2,1.5),P(.95,3.75,1.5),P(.95,3.75,1.56)]));
    S(quad(PALE,flip([P(.2,4.36,1.945),P(.86,4.45,1.665),P(.3,4.98,1.735)])),.5); S(quad('#0d1230',flip([P(.255,4.42,1.95),P(.76,4.49,1.735),P(.325,4.89,1.765)])),1);
  }
  quad('#b4b6c1',[[-.12,4.3,1.92],[.12,4.3,1.92],[.12,5.0,1.7],[-.12,5.0,1.7]]); quad('#8e909e',[[-.72,5.18,1.56],[-.12,5.0,1.7],[.12,5.0,1.7],[.72,5.18,1.56],[.4,5.4,1.5],[-.4,5.4,1.5]]);
  box(g,'#a4a7b3',0,3.76,1.66,.9,1.1,.5,.02); S(box(g,PALE,0,3.68,1.92,.72,.78,.04,.03),.3); box(g,'#8e909e',0,3.68,1.945,.6,.66,.02,.03); S(ball(g,DARK,.22,3.68,1.97,.04,.06,.03));
  // Middenstuk, tanks opzij (links groter dan rechts, zoals de echte) en het achterste kastje.
  box(g,'#a9acb7',0,4.45,-.5,2.3,2.4,1.3,.12); box(g,BLACK,0,5.67,-.5,1.7,.1,1.1,.03);
  for (const [x,r,y,c] of [[-1.62,.86,4.02,SILVER],[1.55,.72,3.95,'#a4a7b3']]) { const m=S(mesh(g,new THREE.CylinderGeometry(r,r,1.15,8,1),c,x,y,-.4),.2); m.rotation.set(Math.PI/2,tau/16,0,'XYZ'); for (const s of [-1,1]) { const e=mesh(g,new THREE.CylinderGeometry(s>0?r*.62:r,s>0?r:r*.62,.3,8,1),DARK,x,y,-.4+s*.725); e.rotation.set(Math.PI/2,tau/16,0,'XYZ'); } box(g,BLACK,x+Math.sign(x)*r*.72,y+.45,-.4,.3,.36,.9,.05); }
  box(g,DARK,0,4.35,-1.5,2.5,1.75,.62,.05); for (let i=0; i<4; i++) S(box(g,i%2?SILVER:'#8e909e',-.93+i*.62,4.35,-1.83,.54,1.5,.06,.02),.4);
  // Koppelluik, stuurraketten, schotels en sprieten.
  S(disc(g,PALE,0,5.78,-.35,.5,.3,.46,40)); S(ring(g,SILVER,0,5.94,-.35,.43,.05)).rotation.x=Math.PI/2; disc(g,BLACK,0,5.93,-.35,.4,.04);
  for (const x of [-1,1]) for (const z of [-1.55,1.0]) { const q=group(g,x*1.72,4.92,z); rod(g,SILVER,[x*1.0,4.75,z*.9],[x*1.72,4.92,z],.05); box(q,DARK,0,0,0,.2,.24,.2,.03); for (const [dx,dy,dz] of [[0,1,0],[0,-1,0],[x,0,0],[0,0,Math.sign(z)]]) { const n=S(mesh(q,new THREE.CylinderGeometry(.095,.035,.2,16),PALE,dx*.21,dy*.23,dz*.21),.6); n.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,dy,dz)); } }
  const dish=(x,y,z,r,rx,ry)=>{ const q=group(g,x,y,z); q.rotation.set(rx,ry,0,'YXZ'); const d=S(lathe(q,PALE,[[0,0],[r*.5,.05*r],[r*.85,.22*r],[r,.36*r],[r*.96,.38*r],[r*.8,.25*r],[r*.45,.1*r],[0,.05*r]],32),.4); d.rotation.x=Math.PI/2; rod(q,SILVER,[0,0,0],[0,0,r*.62],.018); ball(q,DARK,0,0,r*.62,.045); };
  rod(g,SILVER,[0,5.45,1.1],[0,5.98,1.25],.06); dish(0,6.05,1.3,.36,-.3,.2); rod(g,SILVER,[1.0,5.3,.2],[1.75,6.0,.35],.035); dish(1.78,6.05,.42,.42,-.55,.55);
  for (const [x,z] of [[-.75,-.95],[.8,-1.0]]) { rod(g,PALE,[x,5.6,z],[x*1.25,6.75,z*1.1],.016); ball(g,PALE,x*1.25,6.75,z*1.1,.03); }
}));
const NOISE=`float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }\n`;
// Folie: kreukels breken het licht in lichte en donkere vlakjes goud.
function foil() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,color:'#d99a35',roughness:.42,metalness:.15 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader=`varying vec3 vAt; vec3 hc(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yzz)*p.zyx); }
      vec3 facet(vec3 p){ vec3 b=vec3(0.); float d=9.; vec3 i=floor(p),f=fract(p); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),h=hc(i+g); vec3 r=g+h-f; float e=dot(r,r); if(e<d){ d=e; b=h; } } return b-.5; }\n`+sh.fragmentShader
      .replace('#include <normal_fragment_maps>','vec3 fa=facet(vAt*vec3(3.4,4.2,3.4)), fb=facet(vAt*8.5+4.); normal=normalize(normal+fa*.85+fb*.45);')
      .replace('#include <emissivemap_fragment>','{ vec3 r=reflect(-normalize(vViewPosition),normal); float sky=smoothstep(-.35,.75,r.y+.25*r.x); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.42*sky)+vec3(1.,.82,.5)*pow(max(dot(r,normalize(vec3(-.5,.62,.6))),0.),14.)*1.1; diffuseColor.rgb*=.62+.5*sky; }'); };
  return m;
}
/* Maanbodem met kraters. De slagschaduw is dezelfde bodem, maar donker. */
const soil=(u,shade)=>new THREE.ShaderMaterial({ transparent:!shade,uniforms:u,
  vertexShader:`varying vec3 w,o; void main(){ vec3 p=position; ${shade?`float y=max(p.y,0.); p.xz-=vec2(${(L.x/L.y).toFixed(3)},${(L.z/L.y).toFixed(3)})*y; p.y=.012;`:''} o=p; vec4 q=modelMatrix*vec4(p,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
  fragmentShader:NOISE+`varying vec3 w,o; uniform vec3 night;
    float bowl(vec2 p,float cell,float seed){ vec2 q=p/cell+seed, i=floor(q); float a=hh(i+seed), r=.11+.19*hh(i+seed+7.3); vec2 c=vec2(.42+.16*hh(i+3.1),.42+.16*hh(i+9.7)); float d=length(fract(q)-c)/r; if(a<.35) return 0.; return cell*r*(.34*smoothstep(1.,.2,d)*-1.+.16*exp(-pow((d-1.05)*4.5,2.))); }
    float high(vec2 p){ float k=smoothstep(4.2,7.5,length(p-vec2(.3,.6))); return bowl(p+3.,9.5,2.)*k+bowl(p,3.1,5.)*(.25+.75*k)+bowl(p,1.05,11.)*.8+bowl(p,.38,17.)*.7+.16*vn(p*.8)+.035*vn(p*4.)+.012*vn(p*17.); }
    void main(){ vec2 p=o.xz; float e=.035, h=high(p); vec3 n=normalize(vec3(h-high(p+vec2(e,0.)),e*.9,h-high(p+vec2(0.,e)))); float lit=max(dot(n,vec3(${L.x.toFixed(3)},${L.y.toFixed(3)},${L.z.toFixed(3)})),0.);
      vec3 c=mix(vec3(.34,.33,.40),vec3(.50,.485,.53),vn(p*.55)*.6+.4*vn(p*7.)); c*=.10+1.12*lit; c+=vec3(.05,.045,.12); ${shade?'c*=vec3(.27,.26,.36);':''}
      float f=1.-smoothstep(.38,1.,length((w.xz-vec2(0.,-1.))/vec2(14.5,13.))); gl_FragColor=vec4(mix(night,c,f),${shade?'1.':'f'});
      #include <colorspace_fragment>
    }` });
function stone(seed) {
  const c=new Clay('#ffffff',.12).ball([0,0,0],[1.12,.84,.94]); for (let i=0; i<8; i++) { const a=rnd(seed*11+i)*tau, b=(rnd(seed*17+i*3)-.45)*2, q=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]; c.slab(q.map(v=>v*1.42),[1.6,1.6,1.6],.05,{ cut:true,k:.07,rot:[-b,a,0,'YXZ'] }); }
  c.rough((x,y,z)=>.16*(noise(x*2.2+seed*5,y*2.2,z*2.2)-.5)+.09*(noise(x*5+seed,y*5,z*5)-.5)); return c.build({ cell:.24,box:[-1.3,-1.2,-1.3,1.3,1.2,1.3],shade:.35 });
}
function basalt() {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.88 });
  m.onBeforeCompile=sh=>{ sh.vertexShader='varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader='varying vec3 vAt;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float s=n3(vAt*3.), t=n3(vAt*11.), pit=smoothstep(.7,.8,n3(vAt*6.5+7.)); diffuseColor.rgb*=mix(vec3(.15,.145,.17),vec3(.40,.385,.41),s*.55+t*.45)*(1.-.45*pit); diffuseColor.rgb+=vec3(.3)*smoothstep(.83,.9,n3(vAt*17.+1.));`); };
  return m;
}
/* Plek van elke kilosteen: steeds zo laag en zo dicht bij het midden als het kan. */
function heapUp() {
  const N=.034, W=80, h=new Float32Array(W*W), out=[], cell=v=>Math.min(W-3,Math.max(2,Math.round(v/N)+W/2));
  for (let i=0; i<EXACT; i++) {
    let best; for (let q=0; q<18; q++) { const a=rnd(i*31+q*7)*tau, r=(.08+.74*Math.sqrt(i/FULL))*Math.sqrt(rnd(i*17+q*13+5))*1.12, x=Math.sin(a)*r, z=Math.cos(a)*r, u=cell(x), v=cell(z); let y=0; for (let p=-1; p<2; p++) for (let k=-1; k<2; k++) y+=h[(v+k)*W+u+p]/9; const cost=y*.8+.42*r+.03*rnd(q+i*3); if (!best||cost<best[0]) best=[cost,x,z,y]; }
    const [,x,z,y]=best, s=KILO*(.88+.3*rnd(i*7)), u=cell(x), v=cell(z); out.push([x,y+s*.62,z,s]);
    for (let p=-2; p<3; p++) for (let k=-2; k<3; k++) { const d=Math.hypot(p,k)*N/s; if (d<1.25) h[(v+k)*W+u+p]=Math.max(h[(v+k)*W+u+p],y+s*1.4*Math.sqrt(1-(d/1.3)**2)); }
  }
  return out;
}
// Berg: inhoud = kilo's bij los gestorte steen, tot die de lander zou bedelven.
const wide=n=>{ const r=Math.cbrt(n/1850/.44); return n<1e5?r:Math.min(9.6,Math.cbrt(1e5/1850/.44)+4.7*(1-Math.exp(-.75*Math.log10(n/1e5)))); };
let shapes;
export function moonrocks(root,kit,item) {
  shapes??={ foil:foilGeo(),craft:craftGeo(),stones:[1,2,3,4].map(stone),spots:heapUp() };
  const { group,mesh,batch,sign }=kit, night=root.parent.background, glow=farGlow(root), dir=[.4,2.5,10], frame=framing(group(root),dir,6.9,6.7), all=root.children[0];
  mood(root,{ sky:.62,key:3.7,rim:1.7,skyColor:'#b9b4ff',groundColor:'#8b84a8',keyColor:'#fff6e4',rimColor:'#8f9dff',from:[L.x*12,L.y*12,L.z*12] });
  const u={ night:{ value:night } }, plain=mesh(all,new THREE.PlaneGeometry(120,90).rotateX(-Math.PI/2),soil(u,false)); plain.renderOrder=-1;
  const dim=soil(u,true); for (const g of [shapes.foil,shapes.craft]) mesh(all,g,dim).frustumCulled=false;
  mesh(all,shapes.foil,foil()); mesh(all,shapes.craft,matte({ roughness:.7,side:THREE.DoubleSide }));
  // Bergen aan de horizon en de aarde erboven.
  for (const [s,h,z,c,k] of [[2,2.1,-9.5,'#8d86b8',.42],[5,1.2,-8.2,'#6f689c',.3]]) { const p=new THREE.Shape(); p.moveTo(-16,-3); for (let i=0; i<=80; i++) { const x=-16+32*i/80; p.lineTo(x,-1.3+h*(.35+.65*noise(x*.33+s*4,1,s))*Math.max(0,1-(x/15)**2)); } p.lineTo(16,-3); const m=mesh(root,new THREE.ShapeGeometry(p),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ night:u.night,tone:{ value:new THREE.Color(c) } },vertexShader:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99998; }',fragmentShader:`varying vec3 w; uniform vec3 night,tone; void main(){ float f=(1.-smoothstep(5.,14.,abs(w.x)))*smoothstep(-3.4,-.9,w.y)*${(1-k).toFixed(2)}; gl_FragColor=vec4(mix(night,tone,f),1.);\n#include <colorspace_fragment>\n}` }),0,0,z); m.renderOrder=-3; }
  const globe=mesh(root,new THREE.SphereGeometry(.95,64,48),new THREE.ShaderMaterial({ uniforms:{ time:{ value:0 } },
    vertexShader:'varying vec3 n,o; void main(){ o=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.9999; }',
    fragmentShader:NOISE+`varying vec3 n,o; float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.1+1.3; a*=.5; } return s; }
      void main(){ vec2 q=o.xy*2.1+o.z*vec2(.6,-.4); vec3 c=mix(vec3(.01,.06,.24),vec3(.03,.19,.45),fb(q)); c=mix(c,vec3(.30,.26,.12),smoothstep(.5,.6,fb(q*.9+4.))*.85); float w=fb(q*1.3+8.); c=mix(c,vec3(.95),smoothstep(.46,.72,fb(q*vec2(1.1,2.1)+w*2.2))*.92); float l=dot(normalize(n),normalize(vec3(-.62,.5,.5))); c*=smoothstep(-.12,.75,l)*1.25+.012; c+=vec3(.2,.5,1.)*pow(1.-max(n.z,0.),3.)*smoothstep(-.1,.6,l)*.9; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }),3.5,3.35,-7.5); globe.rotation.z=.4;
  // Laarsafdrukken van de ladder naar de stenen en terug.
  const foot=new THREE.PlaneGeometry(.17,.36).rotateX(-Math.PI/2), print=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; void main(){ float w=.86-.22*smoothstep(-.1,-.6,q.y)*smoothstep(-1.,-.55,q.y)-.12*smoothstep(.2,-.3,abs(q.y+.25)), d=max(abs(q.x)/w,0.); float in1=(1.-smoothstep(.86,1.,length(vec2(d*.92,pow(abs(q.y),3.))))), rib=smoothstep(-.2,.4,sin(q.y*24.)); gl_FragColor=vec4(mix(vec3(.05,.045,.09),vec3(.62,.6,.68),rib*.6),in1*.45);\n#include <colorspace_fragment>\n}' });
  const steps=[], ladder=[Math.sin(TURN)*4.75,Math.cos(TURN)*4.75], walk=(a,b,bend,n)=>{ for (let i=0; i<n; i++) { const k=(i+.5)/n, nx=b[1]-a[1], nz=a[0]-b[0], l=Math.hypot(nx,nz), c=bend*Math.sin(k*Math.PI), s=i%2?.13:-.13, t=Math.atan2(b[0]-a[0]+nx/l*bend*Math.PI*Math.cos(k*Math.PI),b[1]-a[1]+nz/l*bend*Math.PI*Math.cos(k*Math.PI)); steps.push([a[0]+(b[0]-a[0])*k+nx/l*(c+s),a[1]+(b[1]-a[1])*k+nz/l*(c+s),t+Math.PI+(rnd(i*3)-.5)*.2]); } };
  walk([ladder[0]+.1,ladder[1]+.15],[HEAP[0]-.6,HEAP[1]+.55],.12,4); walk([ladder[0]-.25,ladder[1]+.1],[-5.6,5.4],-.3,9); walk([HEAP[0]+1.0,HEAP[1]-.35],[4.6,2.4],.35,14);
  batch(all,foot,print,steps.length).update(steps.length,(o,i)=>{ const [x,z,a]=steps[i]; o.position.set(x,.02,z); o.rotation.y=a; });
  // Alleen op het startscherm: tekens op de panelen van de lander zelf.
  if (item.signs) { const skin=group(all); skin.rotation.y=TURN; for (const [m,a,y,r,size,c] of [['+',tau/8,2.25,2.26,.95,'#8a5716'],['×',tau/4,2.25,2.2,.85,'#9b99ad']]) { const q=group(skin,Math.sin(a)*r,y,Math.cos(a)*r); q.rotation.y=a; sign(q,c,m,0,0,0,size,.08); } sign(skin,'#8f91a0','−',1.55,3.95,.5,.62,.07); }
  const heap=group(all,HEAP[0],0,HEAP[1]), rock=basalt(), piles=shapes.stones.map(g=>batch(heap,g,rock,EXACT/4+1)), under=blot(heap,1,1,'#0d0a26',.75,.018), bulk=mesh(heap,new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({ color:'#3d3b47',roughness:1 }));
  const RA=16, RB=64; { const idx=[]; for (let i=0; i<RA; i++) for (let j=0; j<RB; j++) { const p=i*RB+j, q=i*RB+(j+1)%RB; idx.push(p,p+RB,q,q,p+RB,q+RB); } bulk.geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((RA+1)*RB*3),3)); bulk.geometry.setIndex(idx); bulk.frustumCulled=false; }
  const rise=(x,z,R)=>{ const d=Math.hypot(x,z)/R; return d>=1?0:R*.42*(1-d)**.95*(1+.07*Math.sin(x*2.1/R*3+1)*Math.cos(z/R*5)); }, tone=new THREE.Color();
  let want=0, now=0, drawn=-1, zoom=0, first=true, R=.1;
  function draw(n) {
    const c=Math.min(EXACT,Math.ceil(n-1e-6)), e=Math.log10(Math.max(1,n)/EXACT), mix=smooth(0,.35,e); R=n<=EXACT?Math.max(.1,.9*Math.sqrt(n/FULL)):Math.max(1.11,wide(n)); under.scale.set(R*1.25+.08,1,R*1.2+.08); under.position.x=R*.16+.02; bulk.visible=mix>.02; under.visible=n>0;
    if (bulk.visible) { const P=bulk.geometry.attributes.position; for (let i=0; i<=RA; i++) for (let j=0; j<RB; j++) { const a=j/RB*tau, x=Math.sin(a)*i/RA*R, z=Math.cos(a)*i/RA*R; P.setXYZ(i*RB+j,x,rise(x,z,R)*mix-.03*R,z); } P.needsUpdate=true; bulk.geometry.computeVertexNormals(); }
    const big=R/Math.sqrt(EXACT)*1.62;
    piles.forEach((b,k)=>b.update(Math.max(0,Math.ceil((c-k)/4)),(o,j)=>{ const i=j*4+k, [x,y,z,s]=shapes.spots[i], pop=Math.min(1,n-i); let px=x, py=y, pz=z, q=s; if (mix>0) { const a=i*2.399963, r=R*Math.sqrt((i+.5)/EXACT)*1.03, X=Math.sin(a)*r, Z=Math.cos(a)*r, S=big*(.65+.75*rnd(i*7)**2); px+=(X-x)*mix; pz+=(Z-z)*mix; py+=(rise(X,Z,R)+S*.2-y)*mix; q+=(S-s)*mix; } o.position.set(px,py+(1-pop)*.35,pz); o.rotation.set(rnd(i)*6,rnd(i*3)*6,rnd(i*5)*6); o.scale.setScalar(q*Math.max(.05,pop)); const g=.8+.32*rnd(i*9); return tone.setRGB(g*1.0,g*.985,g*(1+.05*rnd(i))).getHex(); }));
  }
  const ship=[-3.5,3.5,0,6.7,-2.6,3.6], near=[-2.75,1.1,0,2.5,3.3,5.2], boxes=[ship,ship];
  return {
    height:6.9,width:7.4,dir,look:[0,.05,0],halo:'#8d7bff',
    set(n) { want=n; if (!n) now=0; },
    update(t,dt) {
      glow(); const k=first?1:glide(dt,5); first=false; if (want>40&&now>20) now*=(want/now)**k; else now+=(want-now)*k; if (Math.abs(want-now)<.02*Math.max(1,want*.01)) now=want;
      zoom+=((want?1:0)-zoom)*(dt?glide(dt,3.2):1); if (now!==drawn) { drawn=now; draw(now); }
      const l=Math.log10(1+now), F=1+1.25*smooth(1.2,3,l)*(1-smooth(3.4,4.8,l)), k2=zoom*(.34+.6*(1-smooth(.2,2.9,l)))*(1-smooth(1.9,4.3,l)), x=HEAP[0], z=HEAP[1], q=R*F*1.05, tiny=.6*(1-smooth(.5,2.1,l)); near[0]=-2.75+1.0*tiny; near[1]=x+Math.max(1.05-.5*tiny,q); near[2]=0; near[3]=1.9-1.1*tiny; near[4]=3.5+.7*tiny; near[5]=z+Math.max(.35,q); boxes[0]=ship.map((v,i)=>v+(near[i]-v)*k2); boxes[1]=[x-q*.8,x+q*.8,0,R*F*.42,z-q,z+q*.7]; heap.scale.setScalar(F); frame(want||zoom>.01?boxes:[ship]); globe.material.uniforms.time.value=t; globe.rotation.y=t*.02;
    },
  };
}
