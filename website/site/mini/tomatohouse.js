/* Tomaten in ketchup: een kas vol rijpe tomaten in de ochtendzon, en op de werkbank een flesje met precies 100 gram ketchup.
   Alles staat in decimeters. Naast het flesje ligt precies zoveel gram tomaat als de gok, in gewone kleine tomaten van zo'n twintig gram: je ziet het aantal groeien.
   Past het niet meer op de bank, dan groeit buiten één reuzentomaat met de rest van het gewicht: een pompoen, een huis, een planeet. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join, noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { slow } from '../slow.js';
import { surface } from './contour.js';
import { smooth, follow } from './diorama.js';
import { lens, pan, paint } from './viewpoint.js';

const tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k, SUN=V(-.76,.60,.02).normalize(), FLOOR=-8.2, BACK=-74, CUT=-19.6, MOST=315, FINE=10, MID=28, CAST=60;
const HEX=(r,g,b)=>`vec3(${[r,g,b].map(q=>(q/255)**2.2).map(q=>q.toFixed(4)).join()})`;

/* ---------- materiaal ----------
   Glans met een echte kas erin: lichte ruiten met donkere roeden boven, groen opzij, hout onder. juice: licht dat door de vrucht schemert. */
function gleam(m,{ power=1,juice=0,key='' }={}) {
  m.onBeforeCompile=s=>{ s.uniforms.uSun={ value:SUN };
    s.vertexShader='attribute float aGloss; varying float vGloss; varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGloss=aGloss;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=mvPosition.xyz;');
    s.fragmentShader='uniform vec3 uSun; varying float vGloss; varying vec3 vAt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{
      vec3 e=normalize(vViewPosition), r=inverseTransformDirection(reflect(-e,normal),viewMatrix), w=inverseTransformDirection(normal,viewMatrix); float nv=max(dot(e,normal),0.), f=.035+.80*pow(1.-nv,5.);
      vec2 q=r.xz/max(r.y,.05); float bar=smoothstep(.05,.12,abs(fract(q.x*1.15+.2)-.5))*smoothstep(.03,.09,abs(fract(q.y*.62)-.5));
      vec3 sky=mix(${HEX(255,226,170)},${HEX(214,236,255)},smoothstep(.2,.9,r.y))*(.35+1.35*bar)*smoothstep(.10,.34,r.y);
      vec3 low=mix(${HEX(116,84,54)},${HEX(92,122,52)},smoothstep(-.25,.10,r.y))*.62;
      vec3 c=mix(low,sky*mix(.16,1.,smoothstep(.25,-.35,r.x)),smoothstep(.06,.26,r.y)); float s=max(dot(r,uSun),0.); c+=${HEX(255,236,190)}*(pow(s,30.)*1.8+pow(s,420.)*22.);
      outgoingLight+=c*f*${power.toFixed(2)}*vGloss*2.1;
      ${juice?`outgoingLight+=diffuseColor.rgb*${HEX(255,150,90)}*${juice.toFixed(2)}*(pow(max(0.,dot(w,normalize(uSun+vec3(0.,-.25,0.))))*.7+.3,2.)*.55+pow(1.-nv,2.2)*.55);`:''}
    }
    #include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'kas'+power+juice+key; return m;
}
const wax=()=>gleam(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.42 }),{ juice:.55 });

/* ---------- tomaat ----------
   Straal 1 ongeveer; het volume is precies nagemeten, zodat een gewicht in gram meteen een maat geeft. */
function tomato(N,M,crown=1) {
  const a0=new THREE.Color('#e02a14'), a1=new THREE.Color('#b3130c'), a2=new THREE.Color('#ef6a26'), c=new THREE.Color();
  const skin=surface(N,M,(u,v)=>{ const a=tau*u, b=Math.PI*v, s=Math.sin(b), lobe=1+.030*Math.cos(5*a+.6)*Math.exp(-b*1.1)+.020*Math.cos(3*a+1), r=s*lobe*(1+.05*Math.sin(b)); return [r*Math.cos(a),.86*Math.cos(b)-.20*Math.exp(-b*b*9)+.03*Math.exp(-((Math.PI-b)**2)*14),r*Math.sin(a)]; },
    (u,v)=>{ const n=noise(Math.cos(u*tau)*2.2+4,v*5,Math.sin(u*tau)*2.2); c.copy(a0).lerp(a1,clamp(.75*v+.5*(n-.5))); return c.lerp(a2,clamp(Math.exp(-v*9)*.8+.25*(n-.55))); });
  // De naad van het net dicht: links en rechts dezelfde normaal.
  { const n=skin.attributes.normal; for (let j=0;j<=M;j++) { const p=j*(N+1), q=p+N, w=V(n.getX(p)+n.getX(q),n.getY(p)+n.getY(q),n.getZ(p)+n.getZ(q)).normalize(); n.setXYZ(p,w.x,w.y,w.z); n.setXYZ(q,w.x,w.y,w.z); } for (let i=0;i<=N;i++) { n.setXYZ(i,0,1,0); n.setXYZ(M*(N+1)+i,0,-1,0); } }
  let vol=0; const P=skin.attributes.position, I=skin.index.array, A=V(), B=V(), C=V(); for (let i=0;i<I.length;i+=3) { A.fromBufferAttribute(P,I[i]); B.fromBufferAttribute(P,I[i+1]); C.fromBufferAttribute(P,I[i+2]); vol+=A.dot(B.cross(C))/6; }
  const L=[[skin,null,{ gloss:1 }]];
  if (crown) { const rows=crown>1?7:crown<1?2:3; for (let k=0;k<5;k++) { const a=k*tau/5+.3*(rnd(k*7)-.5), len=.62+.16*rnd(k*3+1), curl=.10+.22*rnd(k*5); for (const side of crown>1?[0,1]:[0]) L.push([surface(2,rows,(u,v)=>{ const w=(u-.5)*.21*Math.sin(Math.PI*Math.min(1,.16+v*.86))*(side?-1:1), r=len*v; return [r*Math.cos(a)-w*Math.sin(a),.655+.17*Math.sin(Math.min(1,v*2.2)*1.57)-.34*v*v+curl*Math.max(0,v-.55)**2*3+.035*Math.abs(u-.5),r*Math.sin(a)+w*Math.cos(a)]; },(u,v)=>v>.8?'#6f8a3a':k%2?'#3f6b2c':'#4c7a33'),null,{ gloss:.06 }]); }
    L.push([wire([[0,.62,0],[.02,.86,.01],[.09,1.06,.05]],crown>1?.052:.07,crown>1?7:4,crown>1?8:2),'#55803a',{ gloss:.1 }]); if (crown>1) L.push([new THREE.SphereGeometry(.078,8,6).translate(.045,.95,.03),'#6d9446',{ gloss:.1 }]); }
  const g=join(L); g.userData.vol=Math.abs(vol); return g;
}
const mould=slow(function* () { const out={}; out.fine=tomato(28,18,2); yield; out.mid=tomato(20,13,1); yield; out.low=tomato(9,6,.5); yield; out.big=tomato(72,44,2); return out; });
const VOL=2.08, size=g=>Math.cbrt(g/1000/VOL); // een kwart dikker getekend dan echt, dan blijven ze goed te zien

/* ---------- plek van elke tomaat ----------
   Eén voor één neergelegd op de laagste plek dicht bij de fles; zwaardere en lichtere door elkaar, zoals van de struik. */
const mass=i=>(i?[22,16,26,19,15,23,29,17][i%8]*(.9+.2*rnd(i*3+2)):20)*(1+i/62), BOTTLE=.30; // achteraan liggen de grotere
const crowd=slow(function* () {
  const list=[], grid=new Map(), key=(x,z)=>Math.floor(x/.7)*1000+Math.floor(z/.7);
  const rest=(x,z,r,own)=>{ let y=r*.86; const gx=Math.floor(x/.7), gz=Math.floor(z/.7); for (let i=-1;i<2;i++) for (let j=-1;j<2;j++) for (const q of grid.get((gx+i)*1000+gz+j)||[]) { if (q.i>=own) continue; const d=(x-q.x)**2+(z-q.z)**2, R=(r+q.r)*.97; if (d<R*R) y=Math.max(y,q.y+Math.sqrt(R*R-d)*.90); } return y; };
  let sum=0;
  for (let i=0;i<MOST;i++) {
    const m=mass(i), r=size(m); let best=null, low=1e9; const reach=.45+Math.sqrt(i)*.26;
    if (!i) best=[.47,.30,r*.86]; else for (let k=0;k<70;k++) {
      const a=rnd(i*31.7+k*3.1)*tau, d=BOTTLE+r+rnd(i*17.3+k*7.7)**.7*reach, x=Math.sin(a)*d*1.35+.12, z=Math.cos(a)*d-.12; if (z>(Math.abs(x)<1.6?1.0:1.5)-r||z<-3.3+r||Math.abs(x)>7.5) continue;
      if (Math.hypot(x,z)<BOTTLE+r) continue; const y=rest(x,z,r,i), front=z>.1&&Math.abs(x)<.42+r?9:0; if (front) continue; if (z>-.3&&Math.abs(x)<.7&&y>.5||z>.2&&y>.8) continue; if (Math.hypot(x+2.35,z+2.0)<.62+r) continue;
      const s=y*.80+Math.hypot(x*.95-.1,z*.9)*.62+(z>.55?.35*(z-.55):0); if (s<low) { low=s; best=[x,z,y]; } }
    best??=[(rnd(i)-.5)*16,-2.5,r]; const q={ i,x:best[0],z:best[1],y:best[2],r,m,from:sum }; sum+=m; list.push(q); const id=key(q.x,q.z); (grid.get(id)||grid.set(id,[]).get(id)).push(q); if (i%40===39) yield;
  }
  let a=-.24,b=.24,h=0; for (const q of list) { a=Math.min(a,q.x-q.r); b=Math.max(b,q.x+q.r); h=Math.max(h,q.y+q.r); q.a=a; q.b=b; q.high=h; }
  return { list,rest,sum };
});

/* ---------- flesje met 100 gram ---------- */
const GLASS=[[0,0],[.205,0],[.232,.012],[.240,.04],[.240,.10],[.234,.13],[.234,.60],[.238,.63],[.228,.68],[.196,.75],[.150,.83],[.118,.91],[.106,.99],[.104,1.07],[.118,1.075],[.118,1.095],[.106,1.10],[.106,1.13]];
const labels=()=>paint(512,256,(c,w,h)=>{ c.fillStyle='#f4e6c4'; c.fillRect(0,0,w,h); const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgba(150,100,40,.16)'); g.addColorStop(.3,'rgba(255,250,230,.1)'); g.addColorStop(1,'rgba(140,90,40,.24)'); c.fillStyle=g; c.fillRect(0,0,w,h); for (let i=0;i<900;i++) { c.fillStyle=`rgba(110,70,30,${.05*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h,2,1); }
  c.strokeStyle='#2f5a37'; c.lineWidth=6; c.strokeRect(-9,12,w+18,h-24); c.lineWidth=1.6; c.strokeRect(-9,21,w+18,h-42); c.textAlign='center'; c.fillStyle='#a3190f'; c.font='700 45px Georgia, serif'; c.fillText('TOMATO',256,176); c.fillStyle='#2f5a37'; c.font='700 25px Georgia, serif'; c.fillText('K E T C H U P',256,205); c.font='italic 600 17px Georgia, serif'; c.fillText('100 g',256,226);
  for (const s of [-1,1]) { c.strokeStyle='#2f5a37'; c.lineWidth=2.4; c.beginPath(); c.moveTo(256+s*52,98); c.bezierCurveTo(256+s*84,74,256+s*104,122,256+s*136,92); c.stroke(); for (let k=0;k<4;k++) { c.fillStyle='#4a7a45'; c.save(); c.translate(256+s*(66+k*19),95+9*Math.sin(k*2)+(k%2?-10:10)); c.rotate(s*(k%2?-.7:.7)); c.beginPath(); c.ellipse(0,0,11,5,0,0,7); c.fill(); c.restore(); } }
  c.save(); c.translate(256,86); let q=c.createRadialGradient(-14,-14,4,0,0,50); q.addColorStop(0,'#f2683c'); q.addColorStop(.45,'#cf2a18'); q.addColorStop(1,'#8f130c'); c.fillStyle=q; c.beginPath(); c.moveTo(0,-34); c.bezierCurveTo(22,-46,48,-28,46,2); c.bezierCurveTo(44,30,22,42,0,42); c.bezierCurveTo(-22,42,-44,30,-46,2); c.bezierCurveTo(-48,-28,-22,-46,0,-34); c.fill(); c.fillStyle='#3d6d38'; for (let k=0;k<5;k++) { c.save(); c.translate(0,-31); c.rotate(-1.35+k*.67); c.beginPath(); c.moveTo(-4,0); c.quadraticCurveTo(-5,14,0,27); c.quadraticCurveTo(5,14,4,0); c.fill(); c.restore(); } c.fillRect(-2.5,-46,5,17); c.restore(); });
const pot=()=>bake((g,{ lathe })=>{ lathe(g,'#b8643c',[[0,0],[.40,0],[.43,.03],[.60,.92],[.66,.92],[.68,.95],[.68,1.16],[.64,1.19],[.58,1.19],[.55,1.05],[0,1.05]],40); });

/* ---------- kas ---------- */
const planks=()=>paint(512,512,(c,w,h)=>{ const n=5, s=h/n; for (let i=0;i<n;i++) { const q=rnd(i*7+3); c.fillStyle=`hsl(${29+q*6} ${30+q*12}% ${46+q*9}%)`; c.fillRect(0,i*s,w,s); for (let k=0;k<46;k++) { const y=i*s+rnd(k*3+i*11)*s, a=.05+.13*rnd(k+i*5); c.strokeStyle=rnd(k*5+i)>.35?`rgba(66,38,18,${a})`:`rgba(255,232,190,${a})`; c.lineWidth=.6+1.6*rnd(k*9); c.beginPath(); for (let x=0;x<=w;x+=32) { const yy=y+2.4*Math.sin(x/w*tau*2+k)+1.2*Math.sin(x/w*tau*3+k*2); x?c.lineTo(x,yy):c.moveTo(x,yy); } c.stroke(); }
    for (let k=0;k<2;k++) { const x=rnd(i*13+k*5+2)*w, y=(i+.3+.4*rnd(i*3+k))*s; for (let r=9;r>1;r-=2) { c.strokeStyle=`rgba(58,30,14,${.5-.03*r})`; c.lineWidth=1.4; c.beginPath(); c.ellipse(x,y,r*1.7,r*.8,0,0,7); c.stroke(); } } const g=c.createLinearGradient(0,i*s,0,i*s+s); g.addColorStop(0,'rgba(30,14,6,.85)'); g.addColorStop(.035,'rgba(255,235,200,.22)'); g.addColorStop(.09,'rgba(0,0,0,0)'); g.addColorStop(.95,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(30,14,6,.7)'); c.fillStyle=g; c.fillRect(0,i*s,w,s); } },{ repeat:[2.6,1] });
// Een samengesteld tomatenblad, onderaan aan de steel.
const leaf=()=>paint(256,256,(c,w)=>{ c.clearRect(0,0,w,w); const blade=(x,y,a,l,s)=>{ c.save(); c.translate(x,y); c.rotate(a); const g=c.createLinearGradient(0,0,0,-l); g.addColorStop(0,s?'#4b7a2c':'#3e6d26'); g.addColorStop(1,'#79a63c'); c.fillStyle=g; c.beginPath(); c.moveTo(0,0); const n=6; for (const side of [1,-1]) for (let k=0;k<=n;k++) { const u=side>0?k/n:1-k/n, W=l*.36*Math.sin(Math.PI*Math.min(1,.12+u*.88))**.8, y0=-l*u; c.lineTo(side*W*(1+.0*k),y0+l*.02); if (u<1&&k<n) c.lineTo(side*W*.66,y0-l*.075*side); } c.fill(); c.strokeStyle='rgba(206,226,140,.75)'; c.lineWidth=1.7; c.beginPath(); c.moveTo(0,0); c.lineTo(0,-l*.94); c.stroke(); c.lineWidth=.9; for (let k=1;k<6;k++) for (const s2 of [-1,1]) { c.beginPath(); c.moveTo(0,-l*k*.15); c.lineTo(s2*l*.24,-l*(k*.15+.13)); c.stroke(); } c.restore(); };
  c.strokeStyle='#6f9440'; c.lineWidth=5; c.beginPath(); c.moveTo(128,256); c.quadraticCurveTo(120,150,128,70); c.stroke(); for (const [y,l] of [[206,62],[158,84],[108,78]]) for (const s of [-1,1]) blade(126,y+s*4,s*1.12,l,s>0); for (const [y,l] of [[182,26],[134,30]]) for (const s of [-1,1]) blade(126,y,s*1.3,l,1); blade(127,86,0,82,0); });
function plants() { // rijen planten aan touwtjes, links en rechts van het gangpad
  const L=[], trusses=[], stems=[]; for (let z=-7;z>BACK+4;z-=5.2) for (const s of [-1,1]) for (const row of [0,1]) { const x=s*(10.4+row*8+.8*(rnd(z+row)-.5)), seed=z*3.1+s*17+row*7; stems.push([x,z]); if (row&&z<-50) continue;
    const n=row?16:34; for (let k=0;k<n;k++) { const y=FLOOR+4.0+k/n*25+rnd(seed+k)*1.2, a=(k*2.4+rnd(seed+k*3)*1.2); L.push([x+Math.sin(a)*.4,y,z+Math.cos(a)*.4,a,-1.25-.95*rnd(seed+k*5),4.0+1.9*rnd(seed+k*7),.50+.52*rnd(seed+k*9)**.8*(.55+.45*k/n)]); }
    if (!row) for (let k=0;k<3;k++) if (rnd(seed+k*8)>.22) trusses.push([x-s*(1.9+.6*rnd(seed+k*2)),FLOOR+7.6+k*6.4+rnd(seed+k)*2.6,z+1.2*(rnd(seed+k*4)-.2),seed+k*3]); }
  return { L,trusses,stems };
}
function house(from,to,gable) { // slanke witte kas met een boogdeur open naar de tuin
  const W=27, EAVE=15, RIDGE=27, L=[], white='#e9ede2', bar=(a,b,t)=>{ const d=V(...b).sub(V(...a)), g=new THREE.BoxGeometry(t,d.length(),t); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize())); const m=V(...a).addScaledVector(d,.5); L.push([g.translate(m.x,m.y,m.z),white]); };
  for (let z=8;z>=BACK-1;z-=10.25) if (z<=from&&z>to) for (const s of [-1,1]) { bar([s*W,FLOOR,z],[s*W,EAVE,z],.42); bar([s*W,EAVE,z],[0,RIDGE,z],.42); }
  for (let z=2.9;z>=BACK;z-=10.25) if (z<=from&&z>to) for (const s of [-1,1]) { bar([s*W,FLOOR,z],[s*W,EAVE,z],.18); bar([s*W,EAVE,z],[0,RIDGE,z],.18); }
  for (const s of [-1,1]) for (const [x,y] of [[W,EAVE],[W/2,(EAVE+RIDGE)/2],[W,3]]) bar([s*x,y,from],[s*x,y,to],.3); bar([0,RIDGE,from],[0,RIDGE,to],.5);
  for (const s of [-1,1]) L.push([new THREE.BoxGeometry(.7,3.4,from-to).translate(s*W,FLOOR+1.7,(from+to)/2),'#b5744f']); if (!gable) return join(L);
  for (let x=-W;x<=W+.1;x+=5.4) { const top=EAVE+(RIDGE-EAVE)*(1-Math.abs(x)/W); if (Math.abs(x)>4||1) bar([x,Math.abs(x)<5.5?13.4:FLOOR,BACK],[x,top,BACK],.24); } for (const y of [3,EAVE]) for (const s of [-1,1]) bar([s*(y===3?5.4:0),y,BACK],[s*W,y,BACK],.26);
  for (const s of [-1,1]) bar([s*5.4,FLOOR,BACK],[s*5.4,13.4,BACK],.6); bar([-5.4,13.4,BACK],[5.4,13.4,BACK],.6); for (const s of [-1,1]) L.push([new THREE.BoxGeometry(W-5.4,3.4,.7).translate(s*(W+5.4)/2,FLOOR+1.7,BACK),'#b5744f']);
  return join(L);
}
// Het land buiten: lucht, heuvels, een bosrand. Alles in één groot vlak achter de kas.
function outdoors(scene) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(700,40,24),new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{ uSun:{ value:SUN } },vertexShader:'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 d; uniform vec3 uSun; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+9.)*.15+n(p*8.7)*.08; }
      void main(){ vec3 q=normalize(d); float a=atan(q.x,-q.z), y=q.y; vec3 c=mix(${HEX(255,238,204)},${HEX(150,200,236)},smoothstep(0.,.55,y)); float cl=smoothstep(.50,.78,fb(vec2(a*3.2,y*9.)+4.)); c=mix(c,${HEX(255,250,238)},cl*.75*smoothstep(.02,.12,y));
        c+=${HEX(255,226,160)}*pow(max(0.,dot(q,uSun)),9.)*.55; float e=fwidth(y)+.0015;
        float r1=.052+.030*fb(vec2(a*2.6,1.)), r2=.026+.022*fb(vec2(a*4.,5.))+.010*n(vec2(a*70.,2.)), r3=.004+.020*fb(vec2(a*7.,8.))+.012*n(vec2(a*46.,6.))+.004*n(vec2(a*160.,1.));
        c=mix(c,${HEX(176,196,176)},smoothstep(e,-e,y-r1)); c=mix(c,${HEX(150,176,122)},smoothstep(e,-e,y-r2)); c=mix(c,mix(${HEX(84,116,62)},${HEX(134,160,86)},n(vec2(a*60.,y*300.))),smoothstep(e,-e,y-r3)); c=mix(c,${HEX(158,182,96)},smoothstep(e,-e,y+.002));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); m.renderOrder=-10; m.frustumCulled=false; scene.add(m); return m;
}
const puff=()=>paint(256,256,c=>{ for (let i=0;i<34;i++) { const u=rnd(i)*2-1, x=128+u*92, r=(13+20*rnd(i*5))*(1-.62*Math.abs(u)), y=134-r*.55+5*rnd(i*3), g=c.createRadialGradient(x,y,1,x,y,r); g.addColorStop(0,'rgba(255,255,255,.62)'); g.addColorStop(.55,'rgba(255,255,255,.30)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,256,256); } });
const frames=slow(function* () { return [house(9,CUT),house(CUT,BACK,true)]; });

export function ketchup(root,kit) {
  const { group,mesh }=kit, scene=root.parent, M=mould(), C=crowd(), skin=matte({ roughness:.8 }), both=o=>{ o.castShadow=o.receiveShadow=true; return o; };
  for (const o of scene.children) if (o.isLight) { o.visible=false; o.intensity=0; } scene.userData.shadows=THREE.PCFSoftShadowMap; scene.fog=new THREE.Fog('#e9e3b4',16,190);
  const hemi=new THREE.HemisphereLight('#fff3d6','#8a8f52',1.75), sun=new THREE.DirectionalLight('#ffdf9e',4.6), fill=new THREE.DirectionalLight('#ffe9cf',1.05); sun.position.copy(SUN).multiplyScalar(34); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-5,right:5,top:5,bottom:-5,near:27.5,far:46 }); fill.position.set(3,3.5,9); scene.add(hemi,sun,sun.target,fill);
  const world=outdoors(scene), all=group(root);

  // Werkbank, vloer en kas.
  const wood=new THREE.MeshStandardMaterial({ map:planks(),roughness:.82 }), top=mesh(all,new THREE.BoxGeometry(26,.42,5.2),wood,0,-.21,-.85); top.receiveShadow=true;
  { const uv=top.geometry.attributes.uv, P=top.geometry.attributes.position; for (let i=0;i<uv.count;i++) if (Math.abs(P.getZ(i))>2.5&&i>=16) uv.setY(i,uv.getY(i)*.08+.1); }
  const rear=group(all); mesh(all,frames()[0],skin); mesh(rear,frames()[1],skin);
  // Roeden en een regel van het raam vlakbij werpen hun schaduw over de bank; zelf staan ze buiten beeld.
  { const bars=[-4.6,-1.4,2.1].map(z=>[new THREE.BoxGeometry(.10,9,.10).translate(0,0,z),'#fff']); bars.push([new THREE.BoxGeometry(.10,.14,12).translate(0,.9,0),'#fff']); const g=mesh(all,join(bars),new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }),SUN.x*5.2,SUN.y*5.2,SUN.z*5.2); g.castShadow=true; }
  mesh(all,new THREE.PlaneGeometry(400,560).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#93ab4e',roughness:1 }),0,FLOOR-.06,-280);
  mesh(all,new THREE.PlaneGeometry(54,86).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#8a6a48',roughness:1 }),0,FLOOR,BACK/2+6); mesh(all,new THREE.PlaneGeometry(10.5,86).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:paint(128,512,(c,w,h)=>{ c.fillStyle='#b4976a'; c.fillRect(0,0,w,h); for (let i=0;i<260;i++) { const x=rnd(i)*w, e=Math.abs(x/w-.5)*2, y=rnd(i*3)*h; c.fillStyle='rgba(74,78,30,'+(.10+.34*e*rnd(i*5))+')'; c.save(); c.translate(x,y); c.rotate(rnd(i*7)*3); c.beginPath(); c.ellipse(0,0,5+13*rnd(i*9),2+4*rnd(i*2),0,0,7); c.fill(); c.restore(); } }),roughness:1 }),0,FLOOR+.02,BACK/2+6);

  // Planten: bladeren, stengels en trossen, elk één tekenopdracht.
  const { L,trusses,stems }=plants(), O=new THREE.Object3D(), tint=new THREE.Color(), green=new THREE.MeshStandardMaterial({ map:leaf(),alphaTest:.45,side:THREE.DoubleSide,roughness:.75 });
  green.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight=outgoingLight*.86+diffuseColor.rgb*${HEX(226,232,120)}*.46;\n#include <opaque_fragment>`); };
  const sheet=new THREE.PlaneGeometry(1,1,2,3).translate(0,.5,0); { const P=sheet.attributes.position; for (let i=0;i<P.count;i++) P.setZ(i,-.34*P.getY(i)**2-.30*P.getX(i)**2); sheet.computeVertexNormals(); }
  const near=[]; for (let k=0;k<15;k++) { const a=k/15; near.push([-3.1+a*2.3+.2*rnd(k),3.15-.42*a+.25*rnd(k*3),-1.0+.5*rnd(k*5),k*2.1,-1.5-.6*rnd(k*7),.80+.35*rnd(k*2),1]); } for (let k=0;k<12;k++) near.push([2.5+1.7*rnd(k+40),2.8+.8*rnd(k*3+9),-2.2-.8*rnd(k*5),k*2.3,-1.4-.7*rnd(k*7+3),.85+.4*rnd(k*2+4),.9]);
  const bush=(list,cast)=>{ const leaves=new THREE.InstancedMesh(sheet,green,list.length); leaves.frustumCulled=false; leaves.castShadow=!!cast; list.forEach(([x,y,z,a,t,s,v],i)=>{ O.position.set(x,y,z); O.rotation.set(t,a,0,'YXZ'); O.scale.setScalar(s); O.updateMatrix(); leaves.setMatrixAt(i,O.matrix); leaves.setColorAt(i,tint.setRGB(v,v*(.96+.08*rnd(i)),v*.86)); }); (cast===null?rear:all).add(leaves); }; bush(L.filter(q=>q[2]>CUT),false); bush(L.filter(q=>q[2]<=CUT),null); bush(near,true);
  const vines=[], deep=[]; for (const [x,z] of stems) (z>CUT?vines:deep).push([new THREE.CylinderGeometry(.10,.17,31,5).translate(x,FLOOR+15.5,z),'#6c8d43']); const fruit=[];
  const truss=(x,y,z,seed,s)=>{ const out=x>0?-1:1, P=[[x-out*.9*s,y+.9*s,z],[x-out*.2*s,y+.95*s,z],[x+out*.35*s,y+.2*s,z],[x+out*.42*s,y-2.1*s,z]]; (z>CUT?vines:deep).push([wire(P,.055*s,4,8),'#6f9440']); const n=5+Math.floor(3*rnd(seed)); for (let k=0;k<n;k++) { const v=k/(n-1), r=s*(.46+.10*rnd(seed+k))*(1-.22*v); fruit.push([x+out*.42*s+(k%2?1:-1)*r*.82,y+.05*s-v*2.2*s,z+(rnd(seed+k*3)-.5)*.5*s,r,v>.75&&rnd(seed+9)>.45?(rnd(seed)>.5?'#ffd08a':'#c9e08a'):'#ffffff',seed+k]); } };
  for (const [x,y,z,seed] of trusses) truss(x,y,z,seed,1); truss(-1.72,2.42,-.95,5,.52); truss(2.9,2.55,-2.2,11,.55);
  for (const [p,r] of [[[[-3.6,3.5,-1.2],[-2.4,3.2,-1],[-1.6,2.95,-.9],[-.7,2.75,-.9]],.035],[[[4.6,3.3,-2.6],[3.6,3.2,-2.4],[2.7,3.1,-2.2]],.035]]) vines.push([wire(p,r,6,16),'#6f9440']); mesh(all,join(vines),skin); mesh(rear,join(deep),skin);
  const wx=wax(); for (const [list,to] of [[fruit.filter(q=>q[2]>CUT),all],[fruit.filter(q=>q[2]<=CUT),rear]]) { const hang=new THREE.InstancedMesh(M.low,wx,list.length); hang.frustumCulled=false; list.forEach(([x,y,z,r,c,q],i)=>{ O.position.set(x,y,z); O.rotation.set(.5*(rnd(q)-.5),q*2,.6*(rnd(q*3)-.5)); O.scale.setScalar(r); O.updateMatrix(); hang.setMatrixAt(i,O.matrix); hang.setColorAt(i,tint.set(c)); }); to.add(hang); }
  // Een pot basilicum links achter.
  const herb=group(all,-2.35,0,-2.0); herb.scale.setScalar(.86); both(mesh(herb,pot(),skin)); { const n=190, b=new THREE.InstancedMesh(surface(4,5,(u,v)=>{ const w=(u-.5)*.36*Math.sin(Math.PI*Math.min(1,.10+v*.90))**.7; return [w,.10*Math.sin(v*Math.PI)-.10*v*v+1.9*w*w,v*.46]; }),new THREE.MeshStandardMaterial({ color:'#74b13c',emissive:'#2c4a10',roughness:.6,side:THREE.DoubleSide }),n); for (let i=0;i<n;i++) { const h=Math.sqrt(rnd(i)), a=i*2.4, r=(.10+.52*Math.sqrt(rnd(i*3)))*Math.sqrt(1.05-h*h*.8); O.position.set(Math.sin(a)*r,1.15+h*1.0,Math.cos(a)*r); O.rotation.set(.55-1.1*h+.5*rnd(i*5),a,0,'YXZ'); O.scale.setScalar(.7+.45*rnd(i*7)); O.updateMatrix(); b.setMatrixAt(i,O.matrix); b.setColorAt(i,tint.setScalar(.62+.55*h)); } both(b); herb.add(b); }

  // De fles: rode saus achter glas, een papieren etiket en een messing dop.
  const bottle=group(all), curve=(k,from,to)=>GLASS.slice(from,to).map(([x,y])=>new THREE.Vector2(Math.max(0,x-k),y+(x===0?k:0))), gl=g=>{ g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1)); return g; };
  both(mesh(bottle,gl(new THREE.LatheGeometry([...curve(.014,0,15).slice(0,14),new THREE.Vector2(0,1.055)],56)),gleam(new THREE.MeshStandardMaterial({ color:'#a5160b',roughness:.35 }),{ power:.4,juice:.5,key:'saus' })));
  const glass=mesh(bottle,gl(new THREE.LatheGeometry(GLASS.map(p=>new THREE.Vector2(...p)),56)),gleam(new THREE.MeshStandardMaterial({ color:'#ffe9dc',roughness:.12,transparent:true,opacity:.10,depthWrite:false }),{ power:1.15,key:'glas' })); glass.renderOrder=2;
  { const g=new THREE.CylinderGeometry(.2425,.2425,.42,48,1,true,-1.62,3.24).translate(0,.365,0); const l=mesh(bottle,g,new THREE.MeshStandardMaterial({ map:labels(),roughness:.86,side:THREE.DoubleSide })); l.receiveShadow=true; l.renderOrder=3; }
  both(mesh(bottle,bake((g,{ lathe,box })=>{ shine(lathe(g,'#d8a848',[[.128,1.075],[.134,1.08],[.134,1.215],[.126,1.235],[.05,1.243],[0,1.243]],48),.75); for (let i=0;i<40;i++) { const a=i*tau/40; shine(box(g,'#b98528',.134*Math.sin(a),1.142,.134*Math.cos(a),.006,.112,.010),.6).rotation.y=a; } }),gleam(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.38 }),{ power:2.4,key:'dop' }))); bottle.rotation.y=-.10;

  // De tomaten op de bank, in drie finesses.
  const rack=(g,n)=>{ const m=new THREE.InstancedMesh(g,wx,n); m.count=0; m.frustumCulled=false; both(m); all.add(m); m.setColorAt(0,tint.set('#fff')); return m; }, racks=[rack(M.fine,FINE),rack(M.mid,MID),rack(M.low,CAST),rack(M.low,MOST)], TINT=['#ffffff','#ffe2cc','#f2dcd6','#ffd2b4','#fff1ea']; racks[3].castShadow=false;
  const giant=mesh(all,M.big,gleam(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5,fog:false }),{ juice:.75,power:.8,key:'reus' })); giant.visible=false;
  // Wolken rond de planeet.
  const cloudy=[], cp=new THREE.BufferGeometry(), NC=30; for (let i=0;i<NC;i++) { const a=i*2.4+rnd(i), y=[.02,.34,-.22][i%3]+.13*(rnd(i*3)-.5), r=Math.sqrt(1-y*y)*(1.07+.05*rnd(i*5)); cloudy.push(Math.cos(a)*r,y,Math.sin(a)*r); } cp.setAttribute('position',new THREE.Float32BufferAttribute(cloudy,3)); const cloud=new THREE.Points(cp,new THREE.PointsMaterial({ map:puff(),color:'#fffaf0',transparent:true,opacity:0,depthWrite:false,fog:false,size:1 })); cloud.frustumCulled=false; cloud.renderOrder=4; cloud.visible=false; all.add(cloud);

  const shot=lens(scene,{ look:V(0,.6,0),turn:0,up:.1,w:2,h:2 },(wide,_,cam)=>{ if (Math.abs(wide-(shot.wide??0))>.01) { shot.wide=wide; stand(); aim(want,shot.i||0); pan(shot,goal,1); } if (cam.far<1500) { cam.far=1500; cam.updateProjectionMatrix(); } }), goal={ look:V(),turn:0,up:0,w:2,h:2 }, walk=follow(6); let first=true, seen=-1, want=0; shot.wide=1.3;
  // Waar de reus staat hangt ook van het beeld af: op een smal scherm verder weg en midden boven de fles.
  function stand() { const r=shot.r||0, flat=!rear.visible, tall=smooth(1.05,.6,shot.wide), strip=smooth(.45,.2,shot.wide); if (!r) return; const z=flat?-30-r*(4.1+1.9*tall+8*strip):BACK-6-r*3.1; giant.position.set(flat?mix(-.10*r,-z*.105,strip)+.10*r*tall:.8,FLOOR+r*mix(.83,mix(.52,.70,strip),smooth(18,40,r)),z); cloud.position.copy(giant.position); }
  function lay(n) {
    const g=Math.min(n,C.sum); let i=0; racks.forEach(m=>{ m.count=0; });
    for (;i<MOST;i++) { const q=C.list[i], part=Math.min(q.m,g-q.from); if (part<=1e-6) break; const m=racks[i<FINE?0:i<FINE+MID?1:i<FINE+MID+CAST?2:3], r=size(part), full=part>=q.m;
      // Een kleine tomaat ligt dichter bij de fles; de eerste kijkt naar de fles op.
      let x=q.x, z=q.z; if (!i) { const k=r/q.r; x=mix(.33,q.x,k); z=mix(.17,q.z,k); }
      const y=full?q.y:C.rest(x,z,r,i); O.position.set(x,y,z); if (!i) O.rotation.set(-.62,.75,.10,'YXZ'); else O.rotation.set(1.5*(rnd(i*3)-.5),i*2.4,1.5*(rnd(i*7)-.5)); O.scale.setScalar(r); O.updateMatrix(); m.setMatrixAt(m.count,O.matrix); m.setColorAt(m.count++,tint.set(TINT[i%5])); }
    racks.forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; });
    const rest=Math.max(0,n-C.sum), r=size(rest); giant.visible=rest>5000; rear.visible=true; if (giant.visible) { shot.r=r; rear.visible=n<=2.5e7; giant.scale.setScalar(r); stand(); giant.rotation.set(.16,.5,-.12); }
    const sky=smooth(2.2e8,8e8,n); cloud.visible=sky>0; if (sky) { cloud.scale.setScalar(r); cloud.material.opacity=.85*sky; cloud.material.size=r*1.0; } return i;
  }
  function aim(n,i) {
    const strip=smooth(.45,.2,shot.wide), tall=smooth(1.05,.7,shot.wide);
    if (n<=0) { goal.look.set(mix(-.16,0,tall),.74+.42*strip,-.1); Object.assign(goal,{ turn:-.16,up:.115,w:mix(1.4,.66,strip),h:1.80 }); return; }
    const k=Math.max(0,i-1), q=C.list[k], p=C.list[Math.max(0,k-1)], s=k?1-(1-clamp((Math.min(n,C.sum)-q.from)/q.m))**4:0, a=k?mix(p.a,q.a,s):-.24, b=k?mix(p.b,q.b,s):.28+.42*smooth(1,20,n), H=Math.max(1.28,q.high), W=(b-a)/2, tiny=1-smooth(1,40,n), big=smooth(5,9,Math.log10(n));
    const w=Math.min((b-a)*1.02+.28+.10*W,6.2), h=mix(1.62,1.46,tiny)+.50*smooth(.9,2.2,W)+1.1*smooth(2,4,W)+.9*big;
    goal.look.set((a+b)/2*(1-smooth(1.6,3,W)),h/2-.15-.06*smooth(.4,.8,W),.35*smooth(1,4,W)); Object.assign(goal,{ turn:mix(-.10,-.16,tiny),up:mix(.13,.08,tiny)+.12*smooth(1,3,W)-.21*big,w:w*mix(1,mix(.62,.52,smooth(2,4,W)),strip),h }); goal.look.y+=strip*mix(.5,3.0,smooth(1,3,W))+.42*tall*(1-strip)*smooth(.6,2.2,W);
  }
  return {
    width:4,height:4,dir:[0,.1,1],look:[0,0,0],halo:'#ffdf9a',
    set(n) { want=n||0; walk.set(want); },
    update(t,dt) {
      if (first) for (const o of scene.children) if (o.isSprite) o.visible=false;
      const n=walk.step(dt); if (n!==seen) { seen=n; shot.i=lay(n); }
      aim(want,shot.i); pan(shot,goal,first||!dt?1:1-Math.exp(-dt*5)); first=false; world.position.set(shot.look.x,0,shot.look.z);
      giant.rotation.y=.5+t*.02; cloud.rotation.y=t*.035;
    },
  };
}
ketchup.pieces=[mould,crowd,frames];
