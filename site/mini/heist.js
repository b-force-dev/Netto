/* Het meest gestolen schilderij ter wereld gaat weer eens de deur uit. Maanlicht op verse sneeuw, een verlichte kerk met de deuren open:
   zoveel wasberen als de gok sluipen naar buiten, de voorste met het altaarstuk boven zijn hoofd. Allemaal willen ze een keer.
   Bij duizenden staat het hele plein vol, bij miljoenen het hele land. Zonder gok staat het altaarstuk nog in de deuropening en gluurt er één om de hoek.
   Alles in meters (een wasbeer is 1,25); de drager staat op de oorsprong, de kerk schuift naar achteren als de stoet langer wordt. */
import * as THREE from 'three';
import { join, orb } from '../clay.js';
import { bake } from '../craft.js';
import { glowTexture } from '../models.js';
import { blotTexture, matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { HEX, dome, lens } from './optics.js';
import { graining } from './macau.js';
import { portions } from './portions.js';
import { CENTRE, WING, gilt, painting, panel } from './altarpiece.js';
import { GANG, burglar, sneaking } from './burglar.js';

const mix=(a,b,k)=>a+(b-a)*k, MOON=V(-.52,.62,.50).normalize(), DX=1.06, DZ=1.18, FILE=10, GAP=1.38, DEEP=.42, MOST=12000, MID=24, TINY=170, SCALE=.40;
const GLSL=`uniform sampler2D grain; ${HEX}
  vec3 misty(vec3 d){ return hex(88.,130.,198.); }
  vec3 fogged(vec3 c,vec3 v){ float t=length(v); return mix(c,misty(v),1.-exp(-t*.0030-t*t*.0000070)); }`;
const canvas=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; };

/* ---------- plaatsen ---------- : eerst een sliert achter de drager aan, dan rijen ernaast, dan een steeds breder veld. */
const LAST=(FILE-1)*GAP, edge=x=>.9+.42*Math.abs(x), reach=(x,z)=>{ const d=-z, over=d<1.2?1.2-d:d>LAST?(d-LAST)*DEEP:0; return Math.hypot(x,over); };
const broad=n=>{ if (n<=FILE) return .5; const a=(n-FILE)*DX*DZ, b=2*LAST, c=Math.PI/2/DEEP; return .5+(-b+Math.sqrt(b*b+4*c*a))/(2*c); };
function* places() {
  const R=broad(MOST)+5, L=[]; for (let i=0; i<FILE; i++) L.push([.42*Math.sin(i*1.25)*(i?1:0),-i*GAP,i*.01,rnd(i+3)]); const rows=Math.ceil((LAST+R/DEEP)/DZ);
  for (let r=0; r<rows; r++) { for (let k=-Math.ceil(R/DX); k<=R/DX; k++) { const i=r*977+k*13, x=(k+(r%2)*.5)*DX, z=-r*DZ-.9, m=reach(x,z); if (m>R||Math.abs(x)<1.0&&z>-LAST-.8||-z<edge(x)) continue; L.push([x+.20*(rnd(i)-.5),z+.30*(rnd(i+5)-.5),1+m+.5*rnd(i+9),rnd(i+3)]); } if (r%10===9) yield; }
  const bins=Array.from({ length:40 },()=>[]); for (const p of L) bins[Math.min(39,Math.floor((p[2]/(R+2))**1.6*40))].push(p); yield; for (let i=0; i<40; i++) { bins[i].sort((a,b)=>a[2]-b[2]); if (i%10===9) yield; } return bins.flat().slice(0,MOST);
}
const coat=i=>[0,1,2,3,0,2,1,3,2,0,1][(i*3+Math.floor(i/5))%11];

/* ---------- de kerk ---------- : voorgevel met een open portaal, twee torens en besneeuwde daken. Voorkant op z=0, midden op x=0. */
const lancet=(s,x,w,y0,ys)=>{ s.moveTo(x-w,y0); s.lineTo(x+w,y0); s.lineTo(x+w,ys); s.absarc(x-w,ys,2*w,0,Math.PI/3,false); s.absarc(x+w,ys,2*w,Math.PI*2/3,Math.PI,false); s.lineTo(x-w,y0); return s; };
const slab=(shape,depth,z,bevel=.05)=>{ const g=new THREE.ExtrudeGeometry(shape,{ depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:10 }).translate(0,0,z); g.deleteAttribute('uv'); return g; };
const PORTAL=[0,2.15,0,2.5];
function* church() {
  const L=[], wall='#a59a9c', pale='#cfc4b8', snow='#f3f7ff', poly=p=>new THREE.Shape(p.map(q=>new THREE.Vector2(...q)));
  const front=poly([[-5.4,0],[5.4,0],[5.4,11.5],[0,17.5],[-5.4,11.5]]); front.holes.push(lancet(new THREE.Path(),0,PORTAL[1],.04,PORTAL[3])); { const p=new THREE.Path(); p.absellipse(0,10.2,2.0,2.0,0,tau,true); front.holes.push(p); } L.push([slab(front,.9,-.9),wall]); yield;
  for (let i=0; i<3; i++) { const w=PORTAL[1]+.34+i*.34, rim=q=>lancet(new THREE.Path(),0,q,0,PORTAL[3]).getPoints(10).slice(1), s=new THREE.Shape([...rim(w),...rim(w-.34).reverse()]); L.push([slab(s,.34,.0+i*.26-.05,.04),i%2?pale:'#b3a696']); }
  { const s=new THREE.Shape(); s.absellipse(0,10.2,2.35,2.35,0,tau,false); const h=new THREE.Path(); h.absellipse(0,10.2,1.95,1.95,0,tau,true); s.holes.push(h); L.push([slab(s,.3,0),pale]); for (let i=0; i<8; i++) { const a=i/8*tau; L.push([new THREE.BoxGeometry(.13,1.95,.2).translate(0,1.0,0).rotateZ(a).translate(0,10.2,-.15),pale]); } L.push([new THREE.TorusGeometry(.62,.10,6,20).translate(0,10.2,-.1),pale]); } yield;
  const ridge=poly([[-5.9,11.0],[-5.5,10.9],[0,17.0],[5.5,10.9],[5.9,11.0],[0,17.95]]); L.push([slab(ridge,1.4,-1.0,.10),snow]); L.push([new THREE.BoxGeometry(.16,1.3,.16).translate(0,18.5,-.4),'#e9b84c'],[new THREE.BoxGeometry(.75,.16,.16).translate(0,18.7,-.4),'#e9b84c']);
  for (const s of [-1,1]) { const X=s*7.4; for (let j=0; j<4; j++) { const w=2.15-.10*j, y=j*5.2, t=poly([[X-w,y],[X+w,y],[X+w,y+5.2],[X-w,y+5.2]]); const win=[X,.55,y+1.2,y+3.0]; if (j) t.holes.push(lancet(new THREE.Path(),...win)); L.push([slab(t,.8,.1),j%2?wall:'#9a9096'],[new THREE.BoxGeometry(.5,5.2,3.4).translate(X-w+.25,y+2.6,-1.5),'#8a8490'],[new THREE.BoxGeometry(.5,5.2,3.4).translate(X+w-.25,y+2.6,-1.5),'#8a8490'],[new THREE.BoxGeometry(w*2+.5,.35,1.6).translate(X,y+5.2,.2),pale],[new THREE.BoxGeometry(w*2+.45,.16,1.5).translate(X,y+5.45,.25),snow]);
      for (const e of [-1,1]) L.push([new THREE.BoxGeometry(.55,5.0-.3*j,.6).translate(X+e*(w-.1),y+2.5,1.1-.12*j),pale],[new THREE.BoxGeometry(.62,.14,.66).translate(X+e*(w-.1),y+5.05-.3*j,1.12-.12*j),snow]); }
    const roof=new THREE.ConeGeometry(2.75,8.5,8).translate(X,20.8+4.25,-1.1); L.push([roof,'#5c7098']); L.push([new THREE.ConeGeometry(2.2,6.9,8,1,true).translate(X-.12,20.8+5.35,-.95),snow]); for (const a of [-1,1]) for (const b of [0,1]) L.push([new THREE.ConeGeometry(.42,2.6,6).translate(X+a*1.85,22.3,b?.6:-2.6),snow]); L.push([orb(X,29.5,-1.1,.22,.22,.22,[0,0,0],8),'#e9b84c']); yield; }
  for (const x of [-4.25,4.25]) { const w=lancet(new THREE.Shape(),x,.85,4.2,8.0); w.holes.push(lancet(new THREE.Path(),x,.62,4.4,8.0)); L.push([slab(w,.2,0),pale],[new THREE.BoxGeometry(.10,4.2,.14).translate(x,6.4,.05),pale]); }
  // Binnen: een warm verlichte gang met een rode loper.
  L.push([new THREE.BoxGeometry(9.5,.12,3.2).translate(0,.03,1.6),pale]); const g=join(L); return g;
}
// Gloeiend glas achter de gaten, met gekleurde ruitjes; en het licht in de deuropening.
const GLOW=`varying vec3 p; ${HEX} uniform float time, full; float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); }
  void main(){ vec3 c; if (p.z<-2.) { float d=length(vec2(p.x,p.y-1.9)*vec2(.34,.20)); c=mix(hex(255.,236.,170.),hex(226.,122.,44.),smoothstep(.0,1.,d)); float b=abs(p.x)-.10*p.y; c*=.84+.16*step(.5,fract(p.x*1.6+.25)); c*=mix(1.,.55,smoothstep(.10,.0,abs(fract(p.x*.55+.5)-.5)-.0)); }
    else { vec2 q=abs(p.x)<2.3?vec2(atan(p.x,p.y-10.2)*2.55,length(vec2(p.x,p.y-10.2))*2.2):p.xy*vec2(2.6,1.7); vec2 id=floor(q), f=abs(fract(q)-.5); float k=h(id); c=k<.30?hex(255.,190.,70.):k<.5?hex(255.,110.,70.):k<.68?hex(90.,190.,255.):k<.84?hex(255.,226.,150.):hex(120.,220.,150.); c*=.75+.5*h(id+7.); c*=smoothstep(.5,.42,max(f.x,f.y)); }
    gl_FragColor=vec4(c*(1.02+.03*sin(time*5.)*sin(time*3.3)),1.);
    #include <colorspace_fragment>
  }`;
function panes() { const s=[]; const add=g=>{ g.deleteAttribute('uv'); s.push([g,'#ffffff']); }; add(new THREE.PlaneGeometry(6.4,7.6).translate(0,3.8,-3.0)); add(new THREE.CircleGeometry(2.05,32).translate(0,10.2,-.5)); for (const x of [-4.25,4.25]) add(new THREE.ShapeGeometry(lancet(new THREE.Shape(),x,.7,4.3,8.0),8).translate(0,0,.04)); for (const e of [-7.4,7.4]) for (const j of [1,2,3]) add(new THREE.ShapeGeometry(lancet(new THREE.Shape(),e,.6,j*5.2+1.1,j*5.2+3.0),8).translate(0,0,.3)); return join(s); }
// Zijkanten van de gang achter de deur.
const hall=()=>join([[new THREE.PlaneGeometry(3.2,7).rotateY(Math.PI/2).translate(-3.2,3.5,-1.5),'#ffb35c'],[new THREE.PlaneGeometry(3.2,7).rotateY(-Math.PI/2).translate(3.2,3.5,-1.5),'#ffb35c'],[new THREE.PlaneGeometry(6.4,3.3).rotateX(-Math.PI/2).translate(0,.1,-1.5),'#f3b56a']]);

/* ---------- plaatjes ---------- */
// Trapgevels met verlichte ramen, als één lange strook; en een besneeuwde boom.
const street=()=>canvas(1024,256,(x,W,H)=>{ let a=0, i=0; while (a<W-40) { const w=74+50*rnd(i*3), h=120+72*rnd(i*5+1), c=['#5d6d9c','#6f6a98','#4f6f96','#7a6f92','#58799c'][i%5], n=5, b=Math.min(W,a+w); x.fillStyle=c; x.fillRect(a,H-h,b-a,h); for (let k=0; k<n; k++) { const q=(b-a)*(.5-k*.10), y=H-h-k*11-11; x.fillStyle=c; x.fillRect((a+b)/2-q,y,q*2,12); x.fillStyle='#f4f8ff'; x.fillRect((a+b)/2-q-1,y-3,(b-a)*.10+3,5); x.fillRect((a+b)/2+q-(b-a)*.10-2,y-3,(b-a)*.10+3,5); } x.fillRect((a+b)/2-(b-a)*.10,H-h-n*11-4,(b-a)*.2,5);
  for (let r=0; r<4; r++) for (let k=0; k<3; k++) { const X=a+(b-a)*(.2+.3*k), y=H-h+14+r*36; if (y>H-26) continue; const on=rnd(i*17+r*5+k)>.42; x.shadowColor='#ffb35c'; x.shadowBlur=on?9:0; x.fillStyle=on?'#ffd27a':'#33436e'; x.fillRect(X-7,y,14,20); x.shadowBlur=0; x.fillStyle='#e8f0ff'; x.fillRect(X-9,y+20,18,3); } a=b; i++; } });
const fir=()=>canvas(256,384,(x,W,H)=>{ x.fillStyle='#4a3b45'; x.fillRect(W/2-9,H-40,18,40); for (let r=0; r<7; r++) { const y=H-50-r*46, w=112*(1-r/7.6), n=13; for (const [c,d] of [['#27566a',0],['#397a86',-7],['#f4f9ff',-17]]) { x.fillStyle=c; x.beginPath(); x.moveTo(W/2,y-72+d*.4); for (let i=0; i<=n; i++) { const u=i/n*2-1; x.lineTo(W/2+u*w*(d<-9?.80:1),y+d+(i%2?10:0)-14*u*u+(d<-9?4*Math.sin(i*2.3+r)-8:0)); } x.fill(); } } });
// Een wasbeer van voren, met het linker- of het rechterbeen omhoog.
const sprites=()=>canvas(512,512,x=>{ const disc=(c,a,b,r,s=r,t=0)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(a,b,r,s,t,0,tau); x.fill(); };
  for (let j=0; j<2; j++) GANG.forEach((l,k)=>{ x.save(); x.translate(k*128+64,(j+1)*256-6); const u=190, Y=v=>-v*u, X=v=>v*u; for (let i=0; i<5; i++) disc(i%2?'#34303c':'#c9c7cf',X(.20+.05*Math.sin(i)),Y(.34+.12*i),X(.085),X(.075)); for (const s of [-1,1]) { const up=(s>0)===!j?.09:0; x.fillStyle='#9b9aa6'; x.fillRect(X(s*.13)-13,Y(.38),26,X(.32-up)); disc('#34303c',X(s*.13),Y(.05+up),17,11); }
    x.save(); x.beginPath(); x.ellipse(0,Y(.60),X(.235),X(.29),0,0,tau); x.clip(); x.fillStyle=l.b; x.fillRect(-64,Y(.95),128,X(.7)); x.fillStyle=l.a; for (let i=0; i<5; i++) x.fillRect(-64,Y(.86-i*.125),128,X(.062)); x.restore(); for (const s of [-1,1]) { x.strokeStyle=l.a; x.lineCap='round'; x.lineWidth=20; x.beginPath(); x.moveTo(X(s*.2),Y(.76)); x.lineTo(X(s*.27),Y(.62)); x.lineTo(X(s*.13),Y(.66+(j?.03*s:-.03*s))); x.stroke(); disc('#34303c',X(s*.12),Y(.67+(j?.03*s:-.03*s)),11); }
    for (const s of [-1,1]) disc('#34303c',X(s*.215),Y(1.19),16,18); disc('#9b9aa6',0,Y(1.03),X(.265),X(.215)); for (const s of [-1,1]) { disc('#fdf8ee',X(s*.21),Y(.97),15,13); disc('#1c1924',X(s*.125),Y(1.05),21,14,s*.32); disc('#fffdf4',X(s*.108),Y(1.06),9.5); disc('#120d14',X(s*.108),Y(1.055),5); } disc('#fdf8ee',0,Y(.965),23,18); disc('#1c1924',0,Y(1.0),8,6); x.fillStyle=l.cap; x.beginPath(); x.ellipse(0,Y(1.12),X(.215),X(.17),0,Math.PI,0); x.fill(); x.fillStyle=l.b; x.beginPath(); x.roundRect(X(-.225),Y(1.16),X(.45),11,5); x.fill(); disc(l.b,0,Y(1.30),9); x.restore(); }); });
function cards(parent,u,map,list,{ w,h,tiles=1,rows=1,place='',shadow=false,glow=1,lift=0,cool=false }) {
  const g=new THREE.PlaneGeometry(w,h).translate(0,h/2-lift,0), at=new Float32Array(list.length*4), tint=new Float32Array(list.length*2); list.forEach(([x,y,z,s=1,k=0,q=1],i)=>{ at.set([x,y,z,s],i*4); tint.set([k,q],i*2); });
  const b=new THREE.InstancedBufferGeometry(); b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,2)); b.instanceCount=list.length;
  const m=new THREE.ShaderMaterial({ side:2,transparent:shadow,depthWrite:!shadow,alphaToCoverage:!shadow,...(shadow?{}:{ blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor }),uniforms:{ ...u,map:{ value:map } },
    vertexShader:`attribute vec4 at; attribute vec2 tint; varying vec2 q; varying float lit; varying vec3 v; uniform float sneak, from, far, hush;
      void main(){ vec3 p=at.xyz; float s=at.w, row=0.; ${place} p=(modelMatrix*vec4(p,1.)).xyz; q=vec2((uv.x+tint.x)/${tiles.toFixed(1)},(uv.y+row)/${rows.toFixed(1)}); lit=tint.y*${glow.toFixed(2)}; vec3 e=position*s;
        ${shadow?`e=vec3(e.x-max(e.y,0.)*${(MOON.x/MOON.y).toFixed(3)},.03,-max(e.y,0.)*${(MOON.z/MOON.y).toFixed(3)});`:'vec2 f=normalize(cameraPosition.xz-vec2(0.,-20.)); e.xz=e.x*vec2(f.y,-f.x);'} p+=e; v=p-cameraPosition; gl_Position=s>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); }`,
    fragmentShader:shadow?'varying vec2 q; varying vec3 v; uniform sampler2D map; void main(){ float a=texture2D(map,q,.5).a; gl_FragColor=vec4(.03,.07,.20,a*.50*exp(-length(v)*.006)); }':`varying vec2 q; varying float lit; varying vec3 v; uniform sampler2D map; ${GLSL} void main(){ vec4 c=texture2D(map,q,-.6); float a=smoothstep(.15,.60,c.a*(1.+.010*length(v))); if (a<.06) discard; vec3 k=c.rgb/max(c.a,.001)*lit; ${cool?'k=k*(.35+.75*k)*vec3(.98,1.08,1.42);':''} gl_FragColor=vec4(fogged(k,v),a);
      #include <colorspace_fragment>
    }` });
  const o=new THREE.Mesh(b,m); o.frustumCulled=false; o.renderOrder=shadow?1:0; parent.add(o); return { mesh:o,show(n) { b.instanceCount=n; o.visible=n>0; } };
}

/* ---------- sneeuw ---------- */
function ground() { const A=70, B=70, pos=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const v=j/B, z=60-150*v-950*v**3.2, e=i/A*2-1, x=Math.sign(e)*Math.abs(e)**1.6*(110+900*v**2); pos.push(x,0,z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function snowfield(u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.9 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    s.fragmentShader=`varying vec3 vAt; uniform float crowd, drawn, door, time, path; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vAt.xz; float t=length(vAt-cameraPosition), big=texture2D(grain,p*.023).b, mid=texture2D(grain,p*.11).r, fine=mix(.5,texture2D(grain,p*.9).g,smoothstep(60.,10.,t));
      vec3 col=mix(hex(188.,208.,240.),hex(244.,249.,255.),smoothstep(.3,.7,big*.5+mid*.5))*(.88+.24*fine); col+=step(.985,fract(sin(dot(floor(p*34.),vec2(12.9898,78.233)))*43758.5453))*smoothstep(16.,4.,t)*.7;
      // Vertrapte sneeuw met pootjes, daar waar de stoet loopt.
      float way=smoothstep(path+.5,path-.3,abs(p.x-.2*sin(p.y))+.5*(mid-.5))*smoothstep(-1.4,-.2,-p.y-.42*abs(p.x)+.6); vec2 c=vec2(p.x/.26,p.y/.42+.5*mod(floor(p.x/.26),2.)), f=fract(c)-.5; float rk=fract(sin(dot(floor(c),vec2(41.3,17.7)))*4375.5); f+=.42*(vec2(rk,fract(rk*13.))-.5); float paw=step(.25,fract(rk*7.))*smoothstep(.30,.16,length(f*vec2(1.,1.25)+.16*(fine-.5)))*smoothstep(38.,12.,t); col=mix(col,mix(hex(160.,184.,224.),hex(206.,220.,244.),fine),way*.65); col=mix(col,hex(112.,138.,190.),way*paw*.75);
      // Warm licht uit de deur.
      float dz=p.y-door, spill=step(-1.,dz)*exp(-max(dz,0.)*.17)*smoothstep(2.3+.42*max(dz,0.),1.1+.15*max(dz,0.),abs(p.x)); col=mix(col,col*hex(255.,186.,96.)*1.5,spill*.9);
      float d=-vAt.z, over=d>${LAST.toFixed(2)}?(d-${LAST.toFixed(2)})*${DEEP.toFixed(2)}:0., rr=length(vec2(vAt.x,over)); if (crowd>1.&&d>.9+.42*abs(vAt.x)) { float full=smoothstep(crowd,crowd*.95-1.,rr+(mid-.5)*crowd*.06)*smoothstep(drawn-3.,drawn+1.,rr); vec2 e=vAt.xz/vec2(${DX.toFixed(2)},${DZ.toFixed(2)}), id=floor(e), g=fract(e)-.5; float q=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), near=smoothstep(700.,120.,t); vec3 w=mix(hex(96.,96.,116.),q<.3?hex(44.,40.,58.):q<.55?hex(190.,64.,58.):q<.8?hex(60.,100.,160.):hex(70.,140.,110.),smoothstep(.42,.2,length(g))); w=mix(w,hex(236.,232.,226.),step(.0,g.y)*step(abs(g.x),.2)*step(g.y,.16)*.7); w=mix(hex(98.,102.,130.)*(.72+.6*texture2D(grain,vAt.xz*vec2(.05,.09)).r),w,near); col=mix(col,w,full); }
      diffuseColor.rgb=col;`).replace('#include <opaque_fragment>','outgoingLight=fogged(outgoingLight,vAt-cameraPosition);\n#include <opaque_fragment>'); }; return m;
}
const frames=()=>{ const q=(set,f)=>join(set.map(([k,x,y,w,h])=>[f(k,x,y,w,h),'#ffffff'])); return [CENTRE,WING(false).map(([k,x,...r])=>[k,-x,...r]),WING(true)].map(set=>({ gold:q(set,(k,x,y,w,h)=>gilt(w,h,.115).translate(x,y,0)),wood:q(set,(k,x,y,w,h)=>new THREE.BoxGeometry(w+.1,h+.1,.07).translate(x,y,-.045)),art:set.map(([k,x,y,w,h])=>panel(k,w,h).translate(x,y,.012)) })); };
const stock=portions({ grain:()=>graining(120),church,panes,hall,street,fir,art:sprites,spots:places,ground,frames,painting,lead:()=>burglar(0,0,true),near:()=>burglar(1,0),mid:function*(){ const L=[]; for (let k=0; k<4; k++) { L.push(yield* burglar(k,1)); yield; } return L; },tiny:function*(){ const L=[]; for (let k=0; k<4; k++) L.push(yield* burglar(k,2)); return L; } });

export function* stolenAltarpiece(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null; for (const p of stock.pieces) while (!p.step()) yield; const S=stock(), spots=S.spots;
  const u={ grain:{ value:S.grain },time:{ value:0 },sneak:{ value:0 },hush:{ value:0 },crowd:{ value:0 },drawn:{ value:broad(MOST) },door:{ value:-4 },from:{ value:0 },far:{ value:0 },path:{ value:.8 },full:{ value:1 } };
  const hemi=new THREE.HemisphereLight('#a4c2ff','#5b74b4',1.35), moon=new THREE.DirectionalLight('#dce9ff',3.0), warm=new THREE.DirectionalLight('#ffa550',2.2); moon.position.copy(MOON).multiplyScalar(20); warm.position.set(1.5,3.2,-9); scene.add(hemi,moon,warm);
  dome(root,`uniform float time; ${GLSL} vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=mix(misty(d),hex(62.,104.,180.),smoothstep(.0,.16,h)); c=mix(c,hex(24.,48.,120.),smoothstep(.12,.55,h)); float k=texture2D(grain,vec2(atan(d.x,-d.z)*.35+time*.0006,d.y*2.)).b; c=mix(c,hex(170.,196.,236.),smoothstep(.52,.70,k)*.45*smoothstep(.03,.12,h)); vec2 a=vec2(atan(d.x,-d.z),d.y)*34., id=floor(a); float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); c+=step(.80,r)*smoothstep(.10,.0,length(fract(a)-.5-.7*(vec2(fract(r*91.),fract(r*17.))-.5)))*smoothstep(.06,.2,h)*(.6+.4*sin(time*(1.+r*2.)+r*40.))*1.1;
    vec3 M=normalize(vec3(.40,.40,-1.)); float m=acos(clamp(dot(d,M),-1.,1.)); c+=hex(190.,214.,255.)*exp(-m*9.)*.55; float crater=texture2D(grain,(d.xy-M.xy)*2.6+.3).b; c=mix(c,mix(hex(222.,228.,238.),hex(255.,252.,236.),smoothstep(.4,.6,crater)),smoothstep(.068,.064,m)); return c; }`,u);
  const floor=mesh(root,S.ground,snowfield(u)); floor.frustumCulled=false;

  /* ---------- kerk en straat ---------- */
  const town=group(root); mesh(town,S.church,matte({ roughness:.9 })); const glow=new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:GLOW }); mesh(town,S.panes,glow); mesh(town,S.hall,new THREE.MeshBasicMaterial({ vertexColors:true }));
  const houses=[]; for (const s of [-1,1]) for (let i=0; i<5; i++) houses.push([s*(21+i*22.5),0,-5-3.5*i+2*rnd(i),1,0,.92-.05*i]); for (const q of houses) { q[4]=0; } cards(town,u,S.street,houses,{ w:23,h:5.75*1.7,place:'p.x+=sign(p.x)*far;' });
  const firs=[]; for (const s of [-1,1]) for (let i=0; i<9; i++) firs.push([s*(11.5+6.2*i+2*rnd(i*3+s)),0,1.2+3.0*rnd(i*7+s)-1.5*i,.85+.5*rnd(i*5+s),0,.95]); cards(town,u,S.fir,firs,{ w:3.9,h:5.85,place:'p.x+=sign(p.x)*far;' });
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ffb25a',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending })); halo.scale.set(11,11,1); halo.position.set(0,2.6,.6); town.add(halo);

  /* ---------- het altaarstuk ---------- */
  const oil=new THREE.MeshStandardMaterial({ map:S.painting,roughness:.6,emissive:'#ffffff',emissiveMap:S.painting,emissiveIntensity:.42 }), gold=new THREE.MeshStandardMaterial({ color:'#ffc24a',roughness:.42,emissive:'#a85a08',emissiveIntensity:.55 }), wood=new THREE.MeshStandardMaterial({ color:'#6b3d1c',roughness:.9 });
  const work=group(root), wings=S.frames.map((f,i)=>{ const g=group(work,i?(i===1?-2.42:2.42):0,0,i?.02:0); mesh(g,f.gold,gold); mesh(g,f.wood,wood); for (const a of f.art) mesh(g,a,oil); return g; });
  const plinth=mesh(town,bake((g,{ box })=>{ box(g,'#c7c2d0',0,.25,0,3.5,.42,1.0,.05); box(g,'#f4ecdd',0,.49,0,3.3,.08,1.05,.03); }),matte());

  /* ---------- de bende ---------- */
  const skin=sneaking(u), o=new THREE.Object3D(), fleet=(geo,most)=>{ const g=geo.clone(), seed=new THREE.InstancedBufferAttribute(new Float32Array(most*2),2); g.setAttribute('seed',seed); const m=new THREE.InstancedMesh(g,skin,most); m.count=0; m.frustumCulled=false; root.add(m); return { m,seed }; };
  const lead=fleet(S.lead,1), close=fleet(S.near,1), mids=S.mid.map(g=>fleet(g,MID)), small=S.tiny.map(g=>fleet(g,TINY)), put=(f,i)=>{ const [x,z,,q]=spots[i]; o.position.set(x,0,z); o.rotation.set(0,.12*Math.sin(q*40)*(i?1:0),0); o.scale.setScalar(i?.94+.12*q:1); o.updateMatrix(); f.m.setMatrixAt(f.m.count,o.matrix); f.seed.setXY(f.m.count++,i?q:0,i?0:1); };
  const list=spots.map(([x,z,,q],i)=>[x,0,z,.94+.12*q,coat(i),.90+.16*q]), step='row=step(.5,fract(sneak*.83+at.x*.37+at.z*.11)); if (float(gl_InstanceID)<from) s=0.;', many=cards(root,u,S.art,list,{ w:128/190,h:256/190,tiles:4,rows:2,glow:.92,cool:true,place:step }), under=cards(root,u,S.art,list.slice(0,4000),{ w:128/190,h:256/190,tiles:4,rows:2,shadow:true,place:'row=step(.5,fract(sneak*.83+at.x*.37+at.z*.11));' });
  const blot=new THREE.InstancedMesh(new THREE.PlaneGeometry(.85,.75).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#1a2c5c',transparent:true,opacity:.55,depthWrite:false }),600); blot.frustumCulled=false; blot.renderOrder=2; root.add(blot); spots.slice(0,600).forEach(([x,z],i)=>{ o.position.set(x,.02,z); o.rotation.set(0,0,0); o.scale.setScalar(1); o.updateMatrix(); blot.setMatrixAt(i,o.matrix); });
  // Wie er gluurt zolang er niets is ingevuld.
  const peek=fleet(S.near,1); o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.setScalar(1); o.updateMatrix(); peek.m.setMatrixAt(0,o.matrix); peek.seed.setXY(0,.2,0); peek.m.count=1;
  const FLAKES=260, flakes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#ffffff',transparent:true,opacity:.85,depthWrite:false }),FLAKES); flakes.frustumCulled=false; flakes.renderOrder=6; root.add(flakes);

  const view=lens(scene,item,{ near:.15,far:2400,room:.94 }), st={ l:0,on:0,sneak:0 }; let n=0, first=true, shown=-1, flare;
  const layout=m=>{ const all=[lead,close,...mids,...small]; for (const f of all) f.m.count=0; const b=m<=34?34:m<=90?22:8; for (let i=0; i<Math.min(m,1+b+140); i++) { const k=coat(i); if (!i) { put(lead,0); u.from.value=1; continue; } const f=i<b&&mids[k].m.count<MID?mids[k]:small[k].m.count<TINY?small[k]:null; if (!f) { u.from.value=i; break; } if (i===1&&m<=20) put(close,i); else put(f,i); u.from.value=i+1; } for (const { m:q,seed } of all) { q.visible=q.count>0; q.instanceMatrix.needsUpdate=seed.needsUpdate=true; } many.show(m>u.from.value?m:0); under.show(Math.min(m,4000)); blot.count=Math.min(m,600); blot.visible=m>0; };
  return { width:6,height:5,dir:[0,.1,1],look:[0,1,0],halo:'#8fb6ff',
    set(v) { n=v; },
    update(t,dt) {
      flare??=scene.children.find(q=>q.isSprite); if (flare) flare.visible=false; u.time.value=t; const still=first||!dt, lg=n?Math.log10(n):0; st.l+=(lg-st.l)*(still?1:glide(dt,4)); if (Math.abs(lg-st.l)<.0012) st.l=lg; const on=n?1:0; st.on+=(on-st.on)*(still?1:glide(dt,4.5)); if (Math.abs(on-st.on)<.004) st.on=on; first=false; const l=st.l, k=st.on;
      const count=l===lg?n:10**l, m=n?Math.max(1,Math.min(MOST,Math.round(count))):0; if (m!==shown) { shown=m; layout(m); }
      // Sluipen, en af en toe verstijft iedereen tegelijk.
      const beat=t%7.5, hush=smooth(5.9,6.05,beat)*smooth(7.4,7.2,beat); u.hush.value=dt?hush:0; st.sneak+=dt*(1-u.hush.value)*k; u.sneak.value=st.sneak; const a=st.sneak*5.2;
      const w=broad(Math.max(1,count)), len=count<FILE?Math.max(0,count-1)*GAP:LAST+Math.max(0,w-.5)/DEEP, back=mix(1.2,len+4.2,k); town.position.z=-Math.min(back,700); u.door.value=town.position.z; town.visible=back<700; u.path.value=Math.min(w+.45,60)*k-1+k; u.crowd.value=n>MOST*.8?w:0;
      // Het altaarstuk: in de deuropening, of wiebelend boven de drager. De vleugels klapperen mee.
      const sway=Math.sin(a), up=smooth(0,1,k), g=smooth(0,2.6,l), narrow=smooth(1.15,.55,view.wide||1.4), big=1+.16*Math.max(0,l-1), side=mix(mix(.32,mix(.98,.45,narrow),smooth(0,.55,l)),.20,smooth(1.0,3.0,l)), lean=mix(0,side*.80,up); work.scale.setScalar(mix(.72,SCALE*big,up)); work.position.set(mix(0,.05*sway,up),mix(.53,(1.43+.045*Math.abs(sway))*big,up),mix(-.9,.0,up)); work.rotation.set(0,lean,.065*sway*up); lead.m.rotation.y=lean; lead.m.scale.setScalar(big); town.rotation.y=.62*side*up; u.far.value=Math.max(0,Math.min(w,90)-12); wings.forEach((g,i)=>{ if (i) g.rotation.y=(i===1?1:-1)*mix(.55,.38+.16*Math.sin(a*2+.6),up); }); plinth.visible=k<.6; plinth.position.set(0,0,0);
      peek.m.visible=k<.5; peek.m.position.set(2.35+.14*Math.sin(t*.9),.09,town.position.z+1.5); peek.m.rotation.y=-.95+.15*Math.sin(t*.7); warm.intensity=mix(2.2,1.3,smooth(1,3,l)); halo.material.opacity=.42+.03*Math.sin(t*4)*Math.sin(t*2.7);
      // Kader.
      const wd=w<14?w:14+3*(1-Math.exp(-(w-14)/20)), ld=len<40?len:40+14*(1-Math.exp(-(len-40)/60)); view.turn=mix(.10,side,k)+.025*Math.sin(t*.2); view.tilt=.05*smooth(1.1,.5,view.wide||1.4)*k+mix(.045,mix(.07,mix(.25,.19,smooth(3,5,l)),smooth(.3,1.9,l)),k); view.used=0;
      if (k<1) { const e=1-k; view.put(-3.0*e,-.1,0); view.put(3.0*e,-.1,0); view.put(0,6.0*e,-1); } if (k>0) { const hi=3.95*big, cs=Math.cos(lean)*1.85*big, sn=Math.sin(lean)*1.85*big; for (const q of [-1,1]) for (const y of [.9*big,hi]) view.put(q*cs*k,y*k,-q*sn*k); view.put(0,-.1*k,.35*k); for (const s of [-1,1]) { view.put(s*(wd+.3)*k,.4,-(.9+.42*wd)*k); view.put(s*(wd*.9+.3)*k,1.4*k,-ld*k); } }
      const H=Math.max(5,Math.min(30,view.dist*.6)), c=view.eye; for (let i=0; i<FLAKES; i++) { const q=rnd(i*3), f=(rnd(i*5)*H-t*(.5+.5*q)*(.6+H*.05))%H, d=(.12+.80*rnd(i*9))*(view.dist||10), x=(rnd(i*7)*2-1)*d*.8+.2*Math.sin(t*.8+i), s=(.010+.012*q)*Math.sqrt(d)*.9; o.position.set(c.x-Math.sin(view.turn)*d+Math.cos(view.turn)*x,(f+H)%H,c.z-Math.cos(view.turn)*d-Math.sin(view.turn)*x); o.rotation.set(0,view.turn,0); o.scale.setScalar(s); o.updateMatrix(); flakes.setMatrixAt(i,o.matrix); } flakes.instanceMatrix.needsUpdate=true;
    } };
}
stolenAltarpiece.pieces=stock.pieces;
