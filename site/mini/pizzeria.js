// Een pizzeria laat op de avond: twee pizza's in hun doos, een eiken tafel, een houtoven die nog brandt, en zware gouden munten. Alle maten zijn centimeters; het tafelblad ligt op nul.
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, grit, shadows } from './optics.js';

const col=c=>new THREE.Color(c), mix=(a,b,k)=>a.clone().lerp(b,clamp(k)), lerp=(a,b,k)=>a+(b-a)*k;
export const SIDE=37, DEEP=4.4, WIDE=82, BACK=-46, FRONT=64, FLOOR=-76, COIN=2.4, THICK=.5;

/* ---------- pizza ---------- */
// Rond vlak uit ringen: at(straal,hoek) geeft hoogte, kleur en glans.
function round(R,rings,sides,at) {
  const pos=[], clr=[], glo=[], idx=[];
  for (let i=0; i<=rings; i++) for (let j=0; j<sides; j++) { const k=(i/rings)**.8, a=tau*j/sides, r=R*k, [y,c,g]=at(r,a,Math.sin(a)*r,Math.cos(a)*r); pos.push(Math.sin(a)*r,y,Math.cos(a)*r); clr.push(c.r,c.g,c.b); glo.push(g); if (i<rings) { const p=i*sides+j, q=i*sides+(j+1)%sides; idx.push(p,p+sides,q,q,p+sides,q+sides); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(glo,1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const n3=(x,z,f,s)=>noise(x*f+s,s*1.7,z*f+9);
const DOUGH=col('#e9ab55'), PALE=col('#f8dda6'), BAKED=col('#b9652a'), CHAR=col('#43200f'), SAUCE=col('#c2280f'), CHEESE=col('#ffd566'), MILK=col('#fff8e6'), TOAST=col('#dd8428');
export function pie(kind) {
  const s=kind*31+3, pools=kind?[]:Array.from({length:12},(_,i)=>{ const a=i*2.4+.4, r=Math.sqrt((i+.4)/12)*11.2; return [Math.sin(a)*r,Math.cos(a)*r,1.8+1.2*rnd(i+4)]; });
  const base=round(17,60,128,(r,a,x,z)=>{
    const rim=14.9+.6*(noise(Math.sin(a)*2.2+s,1,Math.cos(a)*2.2)-.5), q=(r-rim)/2.05, puff=.75+.75*noise(Math.sin(a)*5+s,4,Math.cos(a)*5), n1=n3(x,z,.35,s), n2=n3(x,z,1.3,s+3), n4=n3(x,z,3.0,s+5);
    if (r>rim-1.5) { // de rand: luchtig, met bruine blaren
      const k=Math.max(0,1-q*q), up=Math.sqrt(k), y=.35+2.25*puff*up+.18*n4*k+(q<0?(1-up)*.75:0); let c=mix(PALE,DOUGH,up*1.3); c=mix(c,BAKED,smooth(.35,.85,up*(.45+.8*n2))); c=mix(c,CHAR,.85*smooth(.64,.78,n2*.7+n4*.35)*smooth(.5,.9,up)); c=mix(c,SAUCE,smooth(-.72,-.98,q+.25*(n2-.5))); return [Math.max(q>.98?0:.1,y),c,q<-.6?.6:.22];
    }
    let y=1.05+.34*n1+.18*n2, c=mix(SAUCE,col('#e64a1a'),n4), g=.85; const melt=smooth(.30,.42,n1*.5+n2*.35+(kind?.22:0)-.55*smooth(11.6,13.6,r+1.6*(n2-.5))+.06); c=mix(c,CHEESE,melt); y+=.24*melt; g+=(.62-g)*melt;
    for (const [px,pz,pr] of pools) { const d=Math.hypot(x-px,z-pz)/pr+.55*(n2-.5)+.2*(n4-.5), k=smooth(1.05,.72,d); c=mix(c,MILK,k); y+=.42*k*(1-.35*d); g+=(.62-g)*k; }
    c=mix(c,TOAST,.8*smooth(.58,.74,n3(x,z,.8,s+11)*.75+n4*.3)*Math.max(melt,.2)); c=mix(c,CHAR,.4*smooth(.74,.84,n3(x,z,1.1,s+19))); return [y,c,g];
  }), list=[[base],[new THREE.CylinderGeometry(16.6,15.8,.8,48,1,true).translate(0,.4,0),'#d9a25a']];
  const slice=round(1.95,6,18,(r,a,x,z)=>{ const k=r/1.95, f=noise(x*3.2+5,2,z*3.2), c=mix(col('#cf3a1e'),col('#8e1f12'),smooth(.72,1,k)); return [.10+.46*k**4+.03*f,mix(c,col('#f29a72'),.8*smooth(.62,.75,f)*(k<.9?1:0)),k<.75?1:.5]; });
  const leaf=()=>{ const g=new THREE.PlaneGeometry(1,1,8,12).rotateY(Math.PI).toNonIndexed(), P=g.attributes.position, c=[], o=[]; for (let i=0; i<P.count; i++) { const u=P.getX(i)*2, v=P.getY(i)+.5, w=1.25*Math.sin(Math.PI*Math.min(1,v**.8))**.8*(1-.25*v); P.setXYZ(i,u*w,.22+.35*Math.abs(u)*w+.62*Math.sin(v*2.6)-.05*Math.cos(v*36-Math.abs(u)*5)*Math.abs(u),(v-.5)*4.2); const t=mix(col('#2f8a30'),col('#8fce52'),Math.exp(-Math.abs(u)*14)+.25*noise(u*3,v*9,2)); c.push(t.r,t.g,t.b); o.push(.6); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(o,1)); g.computeVertexNormals(); return g; };
  if (kind) { for (let i=0; i<17; i++) { const a=i*2.39996+.3, r=Math.sqrt((i+.35)/17)*12.1; list.push([slice.clone().rotateX((rnd(i+3)-.5)*.2).rotateY(i*1.7).translate(Math.sin(a)*r,1.6+.1*rnd(i),Math.cos(a)*r)]); } for (let i=0; i<11; i++) { const a=i*2.39996+1.5, r=Math.sqrt((i+.7)/11)*11.6; list.push([new THREE.TorusGeometry(.62,.24,6,12).rotateX(Math.PI/2+.2*(rnd(i)-.5)).translate(Math.sin(a)*r,1.95,Math.cos(a)*r),'#2a2430',{ gloss:1 }]); } }
  else for (const [x,z,a,k] of [[-1.4,-.8,.5,1.2],[.9,.9,2.5,1.05],[1.2,-1.6,4.1,.85],[-7.2,4.6,1.9,1.05],[6.8,5.4,5.3,1.1],[6.2,-6.6,.9,1],[-6.4,-6.4,3.7,1.05]]) { const l=leaf(); list.push([l.scale(k,k,k).rotateY(a).translate(x,1.8,z)]); }
  return join(list);
}

/* ---------- doos ----------
   De klep ligt open op tafel, naar de camera toe. Scharnier op nul. */
function card(w,h,d,tone='#c79c68') {
  const g=new THREE.BoxGeometry(w,h,d,Math.ceil(w/2),Math.ceil(h/2.4),Math.ceil(d/2.4)), P=g.attributes.position, c=[], a=col(tone), b=col('#a8763f'); for (let i=0; i<P.count; i++) { const t=mix(a,b,.34*noise(P.getX(i)*.12+4,P.getY(i)*.12,P.getZ(i)*.12+1)+.10*rnd(i)), e=d>30&&w>30?Math.min(w/2-Math.abs(P.getX(i)),d/2-Math.abs(P.getZ(i))):9; t.multiplyScalar(1-.42*Math.exp(-e/2.4)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g;
}
const T=.35;
export const tray=()=>{ const s=SIDE/2, list=[[card(SIDE,T,SIDE).translate(0,T/2,0)]]; for (const k of [-1,1]) list.push([card(T,DEEP,SIDE,'#c99759').translate(k*s,DEEP/2,0)],[card(SIDE,DEEP,T,'#d3a569').translate(0,DEEP/2,k*s)]);
  const paper=new THREE.PlaneGeometry(35.4,35.4,24,24).rotateX(-Math.PI/2), P=paper.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), e=Math.max(Math.abs(x),Math.abs(z))/17.7; P.setY(i,.5+.4*noise(x*.4,2,z*.4)+2.2*Math.max(0,e-.84)*7*noise(x*.3+3,5,z*.3)); } paper.computeVertexNormals(); list.push([paper,'#fbf3e2']); return join(list); };
export const lid=()=>{ const s=SIDE/2+.2, h=3.2, list=[[card(SIDE+.6,T,SIDE+.4,'#cfa878').translate(0,T/2,s)]]; for (const k of [-1,1]) list.push([card(T,h,SIDE-.6,'#cf9f63').rotateZ(-k*.16).translate(k*(s+.2),h/2,s)]); list.push([card(SIDE-.4,h,T,'#d9ad72').rotateX(.20).translate(0,h/2,SIDE+.7)]); return join(list); };
// Een stempel in de klep: een punt pizza met een krans eromheen.
export function stamp() {
  const c=document.createElement('canvas'), x=c.getContext('2d'), n=c.width=c.height=256; x.translate(n/2,n/2); x.strokeStyle=x.fillStyle='#8a3d1c'; x.lineWidth=7; x.lineJoin='round'; for (const r of [116,103]) { x.beginPath(); x.arc(0,0,r,0,tau); x.lineWidth=r>110?6:2.5; x.stroke(); }
  x.lineWidth=7; x.beginPath(); x.moveTo(0,74); x.lineTo(-50,-36); x.quadraticCurveTo(0,-66,50,-36); x.closePath(); x.stroke(); x.lineWidth=11; x.beginPath(); x.moveTo(-54,-40); x.quadraticCurveTo(0,-74,54,-40); x.stroke(); for (const [a,b,r] of [[-14,-20,10],[18,-14,9],[1,18,10]]) { x.beginPath(); x.arc(a,b,r,0,tau); x.fill(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const m=new THREE.Mesh(new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:t,transparent:true,opacity:.72,depthWrite:false,roughness:.9 })); m.receiveShadow=true; return m;
}

/* ---------- munt ----------
   Een eigen stempel: een B waarvan de buiken twee halve pizza's zijn. */
function face() {
  const n=256, h=n/2, draw=(bg,lines)=>{ const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=n; x.fillStyle=bg[0]; x.fillRect(0,0,n,n); x.fillStyle=bg[1]; x.beginPath(); x.arc(h,h,n*.415,0,tau); x.fill(); const [hi,mid,low]=lines;
    for (let i=0; i<44; i++) { const a=i/44*tau; x.fillStyle=hi; x.beginPath(); x.arc(h+Math.sin(a)*n*.375,h+Math.cos(a)*n*.375,n*.010,0,tau); x.fill(); }
    x.fillStyle=hi; x.fillRect(n*.335,n*.235,n*.085,n*.53); x.fillRect(n*.285,n*.235,n*.12,n*.055); x.fillRect(n*.285,n*.71,n*.12,n*.055); for (const [cy,r] of [[.365,.130],[.625,.140]]) { x.fillStyle=hi; x.beginPath(); x.ellipse(n*.42,n*cy,n*r*1.55,n*r,0,-Math.PI/2,Math.PI/2); x.fill(); x.fillStyle=mid; x.beginPath(); x.ellipse(n*.435,n*cy,n*r*1.16,n*r*.68,0,-Math.PI/2,Math.PI/2); x.fill(); x.fillStyle=low; for (const [u,v] of [[.05,-.035],[.105,.012],[.045,.045]]) { x.beginPath(); x.arc(n*(.435+u),n*(cy+v),n*.021,0,tau); x.fill(); } }
    return new THREE.CanvasTexture(c); };
  const map=draw(['#ffd070','#eda834'],['#ffdf8c','#e39a2a','#b4681a']), bump=draw(['#fff','#555'],['#e8e8e8','#8a8a8a','#e0e0e0']); map.colorSpace=THREE.SRGBColorSpace; for (const t of [map,bump]) t.anisotropy=8; return { map,bump };
}
// Voor duizenden munten tegelijk: twee driehoeken met een rond uitgesneden stempel, en een rand van negen vlakken.
export function coinChip() {
  const g=coinShape(9,false,false), P=[...g.attributes.position.array], N=[...g.attributes.normal.array], T=[...g.attributes.uv.array], I=[...g.index.array].slice(7*3), at=P.length/3; for (let i=0; i<T.length; i+=2) { T[i]=.5; T[i+1]=.955; } for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { P.push(u*COIN,THICK/2,v*COIN); N.push(0,1,0); T.push(.5+u*.485,.5-v*.485); } I.push(at,at+2,at+1,at,at+3,at+2);
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2)); g.setIndex(I); return g;
}
// Drie finessen van dezelfde munt, van vlakbij tot heel veel tegelijk. De platte kanten krijgen het stempel, de zijkant de kleur van de rand.
export function coinShape(sides,fine,under=true) {
  const pos=[], nor=[], uv=[], idx=[], R=COIN, t=THICK/2, rows=fine?[[R-.10,t,0,1],[R,t-.10,1,0],[R,-t+.10,1,0],[R-.10,-t,0,-1]]:[[R,t,1,0],[R,-t,1,0]];
  const disc=(y,s)=>{ const at=pos.length/3; if (fine) { pos.push(0,y,0); nor.push(0,s,0); uv.push(.5,.5); } for (let j=0; j<sides; j++) { const a=j/sides*tau, r=rows[0][0]; pos.push(Math.sin(a)*r,y,Math.cos(a)*r); nor.push(0,s,0); uv.push(.5+Math.sin(a)*.485*s,.5-Math.cos(a)*.485); if (fine) idx.push(at,at+1+(s>0?j:(j+1)%sides),at+1+(s>0?(j+1)%sides:j)); else if (j>1) idx.push(at,at+(s>0?j-1:j),at+(s>0?j:j-1)); } }; disc(t,1); if (under) disc(-t,-1);
  const at=pos.length/3; rows.forEach(([r,y,n,u],i)=>{ for (let j=0; j<=sides; j++) { const a=j/sides*tau; pos.push(Math.sin(a)*r,y,Math.cos(a)*r); nor.push(Math.sin(a)*(n||.7),u*.7,Math.cos(a)*(n||.7)); uv.push(.02,.02); if (i<rows.length-1&&j<sides) { const p=at+i*(sides+1)+j, q=p+sides+1; idx.push(p,q,p+1,p+1,q,q+1); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); return g;
}
// Wat het goud weerspiegelt: de lamp boven tafel, de gloed van de oven en een vleug blauw van buiten.
export const GLEAM=`vec3 gleam(vec3 r){ vec3 e=mix(vec3(.10,.040,.014),vec3(.34,.17,.065),smoothstep(-.5,.7,r.y)); e+=vec3(1.75,1.34,.80)*smoothstep(.86,.985,dot(r,normalize(vec3(-.22,.90,.36)))); e+=vec3(.62,.40,.18)*pow(max(dot(r,normalize(vec3(.35,.62,.70))),0.),5.);
  e+=vec3(1.05,.40,.09)*smoothstep(.70,.98,dot(r,normalize(vec3(-.32,.16,-1.)))); e+=vec3(.10,.12,.14)*smoothstep(.62,.96,dot(r,normalize(vec3(.92,.22,-.22)))); return e*vec3(1.,.74,.32); }\n`;
let art;
export function gold(U,cut) {
  art??=face(); const m=new THREE.MeshStandardMaterial({ map:art.map,bumpMap:art.bump,bumpScale:2.2,roughness:.45 });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); const place='vec4 spot=vec4(transformed,1.); spot=instanceMatrix*spot; { float k=instanceMatrix[3].x/82.; spot.y-=uSag*max(0.,1.-k*k)*step(-1.,instanceMatrix[3].y); }';
    sh.vertexShader='uniform float uSag;\n'+sh.vertexShader.replace('#include <project_vertex>',`${place} vec4 mvPosition=modelViewMatrix*spot; gl_Position=projectionMatrix*mvPosition;`).replace('#include <worldpos_vertex>','vec4 worldPosition=modelMatrix*spot;');
    sh.fragmentShader=GLEAM+sh.fragmentShader.replace('#include <map_fragment>',(cut?'if (distance(vMapUv,vec2(.5))>.485) discard;\n':'')+'#include <map_fragment>').replace('#include <emissivemap_fragment>','{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); totalEmissiveRadiance+=gleam(r)*(.35+.65*diffuseColor.r)*.92; } diffuseColor.rgb*=.62;'); };
  m.customProgramCacheKey=()=>'munt'+!!cut; shadows(m); return m;
}
// De huid van een berg: goud vol munten, voor onder en tussen de losse munten.
export function hoardSkin(U) {
  const n=512, c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=n; x.fillStyle='#5a2f0c'; x.fillRect(0,0,n,n);
  for (let i=0; i<620; i++) { const X=rnd(i)*n, Y=rnd(i+900)*n, r=17, a=rnd(i+55)*tau, q=.55+.45*rnd(i+7); for (const dx of [0,-n,n]) for (const dy of [0,-n,n]) { if (X+dx<-30||X+dx>n+30||Y+dy<-30||Y+dy>n+30) continue; x.save(); x.translate(X+dx,Y+dy); x.rotate(a); x.scale(1,q); x.fillStyle='#4a2408'; x.beginPath(); x.arc(1.5,4,r,0,tau); x.fill(); const t=rnd(i+3); x.fillStyle=t<.3?'#ffd97a':t<.7?'#eda834':'#cf8a26'; x.beginPath(); x.arc(0,0,r,0,tau); x.fill(); x.lineWidth=2.5; x.strokeStyle='#a9681c'; x.beginPath(); x.arc(0,0,r*.74,0,tau); x.stroke(); x.restore(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8;
  const m=new THREE.MeshStandardMaterial({ map:t,color:'#b08a5c',roughness:.5 }); m.onBeforeCompile=sh=>{ if (U) { Object.assign(sh.uniforms,U); sh.vertexShader='uniform float uSag;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float k=position.x/82.; transformed.y-=uSag*max(0.,1.-k*k); }'); }
    sh.fragmentShader=GLEAM+sh.fragmentShader.replace('#include <emissivemap_fragment>','{ vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); totalEmissiveRadiance+=gleam(r)*diffuseColor.r*.7; }'); }; m.customProgramCacheKey=()=>'huid'+!!U; return m;
}

/* ---------- tafel en keuken ---------- */
const wood=(U,dark)=>{ const m=new THREE.MeshStandardMaterial({ color:dark?'#7a4a2c':'#8d5c3a',roughness:.55 }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='uniform float uSag; varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; { float k=position.x/82.; transformed.y-=uSag*max(0.,1.-k*k); }');
  sh.fragmentShader='uniform sampler2D uGrit; varying vec3 vP;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    { float row=floor(vP.z/13.7+20.), y=fract(vP.z/13.7+20.), s=fract(sin(row*12.9)*438.5), e=fwidth(vP.z/13.7); vec2 q=vec2(vP.x*.0042+s*3.,vP.z*.052+vP.y*.05); float a=texture2D(uGrit,q+vec2(0.,.10*texture2D(uGrit,q*vec2(2.,.4)).g)).r, b=texture2D(uGrit,q*vec2(5.,6.)).a, r=sin((a*9.+vP.z*.10+s*7.)*5.)*.5+.5;
      diffuseColor.rgb*=(.62+.34*a+.24*s)*(.78+.26*r)*(.86+.24*b)*mix(.42,1.12,exp(-dot(vP.xz-vec2(0.,8.),vP.xz-vec2(0.,8.))/6400.)); diffuseColor.rgb*=1.-.62*smoothstep(.022+e,.006,min(y,1.-y))*step(-.5,vP.y); }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=.42+.30*texture2D(uGrit,vP.xz*.02).g;'); }; shadows(m); return m; };
// Een geruit kleedje dat met de tafel meebuigt.
const gingham=U=>{ const m=new THREE.MeshStandardMaterial({ roughness:.95 }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='uniform float uSag; varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; { float k=position.x/82.; transformed.y-=uSag*max(0.,1.-k*k); }');
  sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    { vec2 q=(vP.xz+vec2(0.,1.5))/6.2, e=fwidth(q)*.6, f=abs(fract(q)-.5)*2.; vec2 k=smoothstep(.5-e*2.,.5+e*2.,f); float s=k.x+k.y; vec3 c=mix(hex(236.,218.,188.),hex(190.,72.,54.),min(s,1.)); c=mix(c,hex(142.,28.,26.),max(0.,s-1.)); c*=.86+.10*sin(vP.x*9.)*sin(vP.z*9.)+.14*texture2D(uGrit,vP.xz*.03).r;
      float hem=min(62.-abs(vP.x),48.5-abs(vP.z-9.5)); c=mix(c,hex(236.,218.,188.),.8*smoothstep(1.6,1.4,hem)); diffuseColor.rgb=c*mix(.5,1.,exp(-dot(vP.xz-vec2(0.,8.),vP.xz-vec2(0.,8.))/7000.)); }`); }; return m; };
// Links een kaars in een fles vol was, rechts een glas cola en een strooier met kaas.
const SMALL=new THREE.SphereGeometry(1,9,6), low=m=>{ m.geometry=SMALL; return m; }; // blaadjes en druppels hebben geen gladde bol nodig
export function props(U) {
  const g=new THREE.Group(), body=new THREE.Mesh(bake((b,{ disc,ball,rod,box,curve })=>{ const S=shine, x=-62, z=-33;
    S(disc(b,'#1f4a2c',x,6,z,4.4,12,4.4,24),1); S(disc(b,'#23532f',x,14.4,z,4.4,4.8,1.7,24),1); S(disc(b,'#23532f',x,19.4,z,1.7,5.4,1.7,16),1); disc(b,'#efe0bf',x,6,z,4.5,5.2,4.5,24); disc(b,'#b5432c',x,6,z,4.55,1.6,4.55,24); disc(b,'#f3e3bf',x,26,z,1.5,9,1.35,14); for (let i=0; i<11; i++) { const a=i*2.4, h=3+8*rnd(i+3), r=i%3?1.75:2.3; S(rod(b,i%2?'#f6e8c8':'#ead6ac',[x+Math.sin(a)*1.5,22.4,z+Math.cos(a)*1.5],[x+Math.sin(a)*r,22.4-h,z+Math.cos(a)*r],.5),.4); S(low(ball(b,'#f3e3bf',x+Math.sin(a)*r,22.2-h,z+Math.cos(a)*r,.72,1.1,.72)),.4); } S(disc(b,'#f6e8c8',x,22,z,1.9,1.2,2.1,16),.4); rod(b,'#2a1a12',[x,30,z],[x,31.4,z],.14);
    S(disc(b,'#3a1510',57,5.4,-33,3.5,10.2,4.4,26),1); S(disc(b,'#a2532c',57,10.7,-33,4.45,.5,4.4,26),.6); for (const [u,v,r] of [[-1.5,.6,.4],[1.6,-.9,1.1],[.4,1.9,.2]]) { const q=S(box(b,'#d9b79a',57+u,11.2,-33+v,2.3,2.1,2.3,.4),1); q.rotation.set(r,r*2,.3); } rod(b,'#d8402c',[56,6,-32],[60.5,19,-35],.42); rod(b,'#f4e8d4',[57.1,9.2,-32.7],[58.2,12.4,-33.5],.44); rod(b,'#f4e8d4',[59.2,15.2,-34.2],[59.9,17.2,-34.6],.44);
    S(disc(b,'#e9d9a8',69,4.4,-35,3.3,8.4,3.3,20),.7); S(disc(b,'#c3c8cc',69,9.7,-35,3.5,2.4,3.2,20),1); S(ball(b,'#c3c8cc',69,10.8,-35,3.2,1.5,3.2),1); }),matte({ roughness:.6 })); body.castShadow=body.receiveShadow=true; g.add(body);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(4.75,4.45,3.4,30,1,true).translate(57,12.6,-33),new THREE.MeshStandardMaterial({ color:'#ffe9cf',transparent:true,opacity:.24,roughness:.1,side:THREE.DoubleSide,depthWrite:false })); rim.renderOrder=6; g.add(rim);
  const flame=new THREE.Mesh(new THREE.PlaneGeometry(26,26),new THREE.ShaderMaterial({ uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 vUv; void main(){ vUv=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy; p.z+=2.; gl_Position=projectionMatrix*p; }',
    fragmentShader:`uniform float uTime; varying vec2 vUv; void main(){ vec2 p=vUv*13.; float w=.18*sin(uTime*7.)+.12*sin(uTime*11.3), y=p.y+1.6; p.x-=w*max(0.,y)*.16; float r=1.02*pow(max(0.,1.-y/4.6),.75)*smoothstep(-.7,.9,y), f=smoothstep(r+.12,r-.35,abs(p.x))*step(-.7,y)*step(y,4.6); float d=length(vUv), glow=pow(max(0.,1.-d),3.)*(.42+.03*sin(uTime*9.)); gl_FragColor=vec4(vec3(1.,.80,.42)*f*1.1+vec3(1.,.46,.14)*glow,1.);\n#include <colorspace_fragment>\n}` })); flame.position.set(-62,33,-33); flame.renderOrder=7; g.add(flame); return g;
}
export function table(U) {
  const g=new THREE.Group(), top=new THREE.Mesh(new THREE.BoxGeometry(WIDE*2,5,FRONT-BACK,44,1,8).translate(0,-2.5,(FRONT+BACK)/2),wood(U)); top.castShadow=top.receiveShadow=true; g.add(top);
  const cloth=new THREE.Mesh(new THREE.BoxGeometry(124,.26,97,44,1,1).translate(0,.13,9.5),gingham(U)); cloth.receiveShadow=true; g.add(cloth);
  const legs=join([...[-1,1].flatMap(x=>[-1,1].map(z=>[new THREE.BoxGeometry(9,71,9).translate(x*(WIDE-8),-40.5,(FRONT+BACK)/2+z*46),'#7a4a2c'])),...[-1,1].map(x=>[new THREE.BoxGeometry(6,9,84).translate(x*(WIDE-8),-10,(FRONT+BACK)/2),'#6b4026'])]), m=new THREE.Mesh(legs,matte({ roughness:.7 })); m.castShadow=m.receiveShadow=true; g.add(m); return g;
}
// Muur, vloer, werkbank en houtoven.
export function kitchen(U) {
  const g=new THREE.Group(), Z=-168, add=(geo,m,cast)=>{ const o=new THREE.Mesh(geo,m); o.receiveShadow=true; o.castShadow=!!cast; g.add(o); return o; };
  const brick=new THREE.MeshStandardMaterial({ roughness:.9 }); brick.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 c; if (abs(vNormal.y)<2.&&vP.y<${(FLOOR+.5).toFixed(1)}) { vec2 q=vP.xz/30.+vec2(.5,.2), f=abs(fract(q)-.5), e=fwidth(q); float k=mod(floor(q.x)+floor(q.y),2.); c=mix(hex(92.,36.,30.),hex(214.,186.,150.),k)*(.72+.4*texture2D(uGrit,q*.23).r); c=mix(c,hex(48.,30.,26.),smoothstep(.482-e.x,.49+e.x,max(f.x,f.y))); }
        else { float row=floor(vP.y/7.2); vec2 q=vec2(vP.x/21.+.5*mod(row,2.),vP.y/7.2), f=abs(fract(q)-.5), id=floor(q); float h=fract(sin(dot(id,vec2(12.99,78.2)))*43758.5); c=mix(hex(124.,56.,38.),hex(176.,92.,58.),h)*(.66+.55*texture2D(uGrit,vP.xy*.031).r); float m=max(smoothstep(.465,.485,f.x),smoothstep(.41,.46,f.y)); c=mix(c,hex(104.,82.,68.),m); }
        diffuseColor.rgb=c*mix(.40,.95,exp(-dot(vP.xz-vec2(0.,20.),vP.xz-vec2(0.,20.))/30000.)); }`); };
  add(new THREE.PlaneGeometry(2400,1400).translate(0,FLOOR+700,Z),brick);
  // Een raam op de nachtelijke straat: blauw, met wazige lichtjes.
  const pane=add(new THREE.PlaneGeometry(104,84).translate(96,32,Z+1.5),new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D uGrit; varying vec2 vUv; ${HEX} float h1(float n){ return fract(sin(n*91.7)*4375.85); } void main(){ vec2 p=vUv*vec2(104.,84.); vec3 c=mix(hex(26.,48.,92.),hex(12.,22.,58.),vUv.y); float k=floor(p.x/13.), top=30.+34.*h1(k+2.); c=mix(c,hex(12.,18.,42.),smoothstep(top+1.5,top-1.5,p.y)); vec2 g=p/vec2(4.4,6.2), id=floor(g), f=abs(fract(g)-.5); c+=hex(255.,170.,84.)*.34*step(.66,h1(id.x*3.1+id.y*7.7))*step(p.y,top-5.)*smoothstep(.40,.12,f.x)*smoothstep(.42,.16,f.y);
      for (int i=0; i<13; i++) { float n=float(i); vec2 o=vec2(h1(n+.3)*104.,3.+22.*h1(n+5.)); float r=2.2+2.6*h1(n+9.), d=length(p-o); vec3 t=h1(n+3.)<.55?hex(255.,176.,80.):h1(n+3.)<.8?hex(255.,92.,70.):hex(120.,205.,255.); c+=t*(.34*smoothstep(r,r-.7,d)+.16*smoothstep(1.,.0,abs(d-r+.6))); } gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); pane.receiveShadow=false; add(new THREE.PlaneGeometry(2400,1800).rotateX(-Math.PI/2).translate(0,FLOOR,Z+900),brick);
  // De oven: een bakstenen boog met een opening waar het vuur in gloeit.
  const X=-34, arch=(w,h,q)=>{ const s=new THREE.Shape(); s.moveTo(-w,0); s.lineTo(-w,h-w*q); s.quadraticCurveTo(-w,h,0,h); s.quadraticCurveTo(w,h,w,h-w*q); s.lineTo(w,0); s.closePath(); return s; }, body=arch(64,92,.95), mouth=arch(33,42,.8); body.holes.push(new THREE.Path(mouth.getPoints(14).reverse())); add(new THREE.ExtrudeGeometry(body,{ depth:46,bevelEnabled:false,curveSegments:20 }).translate(X,-16.8,Z),brick,true);
  const band=(a,b,z)=>{ a.holes.push(new THREE.Path(b.getPoints(14).reverse())); return new THREE.ExtrudeGeometry(a,{ depth:3,bevelEnabled:false,curveSegments:20 }).translate(X,-16.6,Z+z); }; add(join([[band(arch(66,94,.95),arch(60,88,.95),45),'#5e3020'],[band(arch(38,47,.8),arch(33,42,.8),45),'#a87a5c']]),matte({ roughness:.85 }));
  add(new THREE.PlaneGeometry(70,44).translate(X,5,Z+3),new THREE.MeshBasicMaterial({ color:'#1a0704' }));
  const fire=add(new THREE.PlaneGeometry(58,40).translate(X,4,Z+20),new THREE.ShaderMaterial({ uniforms:U,transparent:true,depthWrite:false,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D uGrit; uniform float uTime; varying vec2 vUv; ${HEX} void main(){ float x=vUv.x*2.-1., y=vUv.y, a=texture2D(uGrit,vec2(vUv.x*.55,y*.35-uTime*.16)).r*.6+texture2D(uGrit,vec2(vUv.x*1.3+.4,y*.7-uTime*.27)).g*.4, h=(1.-x*x)*.95, f=smoothstep(0.,.42,h*(.30+a*1.1)-y); vec3 c=mix(hex(210.,54.,8.),hex(255.,176.,50.),smoothstep(.1,.7,f)); c=mix(c,hex(255.,226.,150.),smoothstep(.75,1.,f)*(1.-y)*(1.-y)*.8); float glow=exp(-dot(vec2(x,y*1.2),vec2(x,y*1.2))*2.2)*.75; gl_FragColor=vec4(mix(hex(255.,96.,20.),c,f),clamp(f+glow,0.,1.));\n#include <colorspace_fragment>\n}` })); fire.renderOrder=2;
  const props=bake((b,{ box,ball,disc,rod,curve,group })=>{ const S=shine;
    for (const [x,y,w,h] of [[96,-9,112,5],[96,75,112,5],[43,33,5,86],[149,33,5,86],[96,33,3,84],[96,38,104,2.4]]) box(b,'#3b2016',x,y,Z+3,w,h,5,.6);
    // Werkbank over de volle breedte.
    S(box(b,'#8f7f70',0,-19,Z+36,620,6,76,1),.5); box(b,'#5b2f22',0,-49,Z+34,610,56,66,1); for (let i=-7; i<8; i++) { box(b,'#6d3a29',i*40,-47,Z+67.5,35,46,2,1); S(low(ball(b,'#d8a24a',i*40+13,-32,Z+69.5,1.6)),1); }
    for (let i=0; i<4; i++) { const l=rod(b,'#4a2a18',[X-22+i*9,-14+(i%2)*3,Z+25+i%2*2],[X+1+i*8,-14+(i>1)*4,Z+28],2.6); l.userData.gloss=.05; }
    // Rechts op de bank: olie, tomatenblikken, basilicum, een kaas en een stapel dozen. Links meel en een pizzaschep.
    S(disc(b,'#93a83a',50,-6,Z+52,4.6,20,4.8,20),1); S(disc(b,'#93a83a',50,7.5,Z+52,4.6,7,1.7,20),1); S(disc(b,'#c8a35a',50,12,Z+52,1.5,3,1.5,12),.4);
    for (const [x,y,z] of [[66,-9.5,50],[80,-9.5,46],[73,3,48]]) { S(disc(b,'#d6d9dc',x,y,Z+z,6.4,12.6,6.4,24),1); disc(b,'#c4321f',x,y,Z+z,6.5,8.4,6.5,24); disc(b,'#f4dfae',x,y,Z+z,6.55,3,6.55,24); }
    disc(b,'#b5613a',101,-10,Z+50,5,11,6.6,20); for (let i=0; i<34; i++) { const a=i*2.4, r=7.5*Math.sqrt(rnd(i+2)); const l=low(ball(b,i%3?'#4a9a3a':'#76bd4c',101+Math.sin(a)*r,-1+7*rnd(i)-(r*.25),Z+50+Math.cos(a)*r,2.5,.8,1.7)); l.rotation.set(rnd(i)*.8,a,.5*rnd(i+8)); }
    for (let i=0; i<7; i++) box(b,i%2?'#cf9f63':'#c08f55',140+(rnd(i)-.5)*3,-13.6+i*4.4,Z+44,37,4.1,37,.4).rotation.y=.12*(rnd(i+4)-.5);
    ball(b,'#efe2c8',-122,-4,Z+46,13,14,11); disc(b,'#d9c39c',-122,9,Z+46,4,5,6,16); const peel=group(b,-154,20,Z+14); peel.rotation.z=.10; rod(peel,'#b98350',[0,-38,0],[0,46,0],1.5); disc(peel,'#c9935c',0,62,0,17,1.6,17,30).rotation.x=Math.PI/2;
  }); add(props,matte({ roughness:.8 }),true);
  // De lamp hangt boven de tafel, net boven beeld; bij grote gokken komt hij in zicht.
  const lamp=bake((b,{ disc,rod,ball })=>{ rod(b,'#1b1512',[-6,104,10],[-6,260,10],.5); shine(disc(b,'#2f6b57',-6,96,10,26,17,7,40),.8); shine(disc(b,'#e8c98a',-6,87.2,10,25,.6,25,40),.2); ball(b,'#fff0c4',-6,88,10,6); }); add(lamp,matte({ roughness:.5 }));
  return g;
}
// Damp: twee doeken boven elke pizza waarin slierten omhoog trekken.
export function steam(U,x,z) {
  const g=new THREE.Group(); for (let i=0; i<3; i++) { const m=new THREE.Mesh(new THREE.PlaneGeometry(30,40,1,1).translate(0,20,0),new THREE.ShaderMaterial({ uniforms:{ ...U,seed:{ value:rnd(x+i*7) } },transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D uGrit; uniform float uTime, uSteam, seed; varying vec2 vUv; void main(){ float x=vUv.x*2.-1., y=vUv.y; vec2 q=vec2(x*.16+seed+.10*texture2D(uGrit,vec2(seed,y*.5-uTime*.035)).r,y*.20-uTime*.045+seed*3.); float a=texture2D(uGrit,q).r*.65+texture2D(uGrit,q*vec2(2.4,1.6)+.3).g*.35; a=smoothstep(.44,.70,a)*smoothstep(1.,.35,abs(x))*smoothstep(0.,.14,y)*smoothstep(1.,.25,y); gl_FragColor=vec4(1.,.92,.80,a*.34*uSteam);\n#include <colorspace_fragment>\n}` })); m.position.set(0,1.5,-7+i*7); m.renderOrder=8+i; g.add(m); } return g;
}
