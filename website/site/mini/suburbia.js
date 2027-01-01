/* Een Californische woonwijk op een heldere ochtend rond 1982, in meters. De stoel staat op (0,0) in de achtertuin; het huis en de straat liggen erachter (-z).
   Blokken van 84 bij 62 meter met twee rijen van vijf kavels; de grond tekent dezelfde kavels tot aan de horizon. land zakt weg als de stoel stijgt. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { join, noise, wire } from '../clay.js';
import { air as lacquer, car, enamel } from './autos.js';
import { facets, many, openair, plain } from './openair.js';
import { tau } from './kit.js';

export const SUN=V(-.60,.62,.50).normalize();
export const world=()=>openair('wijk',SUN,`uniform float uHigh, uDrop; uniform vec2 uShift;
  float sunward(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(-1.,-.25)))*.5+.5,0.,1.),2.4); }
  vec3 day(vec3 d){ if (uHigh>1.5) return hex(4.,8.,30.); float h=max(d.y,0.), s=sunward(d); vec3 c=mix(hex(206.,226.,236.),hex(250.,232.,206.),s); c=mix(c,mix(hex(132.,194.,236.),hex(176.,212.,232.),s),smoothstep(.0,.15,h)); c=mix(c,hex(58.,140.,222.),smoothstep(.10,.42,h)); c=mix(c,hex(22.,84.,186.),smoothstep(.36,1.,h));
    return mix(c,hex(3.,10.,38.)+hex(150.,205.,250.)*1.05*exp(-h*34.)+hex(40.,100.,200.)*exp(-h*9.)*.6,uHigh); }
  vec3 haze(vec3 c, vec3 p){ if (uHigh>1.5) return c; vec3 d=p-cameraPosition; float t=length(d); d/=t; float f=1.-exp(-t/(1900.+uDrop*34.)); f=max(f,smoothstep(.17,.052,-d.y)*smoothstep(.0,.5,uHigh)); return mix(c,day(vec3(d.x,.008,d.z)),f); }
  vec3 heaven(vec3 d){ vec3 c=day(d); float h=d.y, az=atan(d.x,-d.z), low=max(0.,1.-uHigh);
    if (h>0.) { vec2 q=vec2(az*.30+uTime*.0006+.1,h*1.1); float n=texture2D(uGrit,q*vec2(1.,2.4)).r*.6+texture2D(uGrit,q*vec2(2.6,6.)+.3).g*.4, m=texture2D(uGrit,q*vec2(1.,2.4)+vec2(-.012,.03)).r; float a=smoothstep(.52,.72,n)*smoothstep(.05,.16,h)*smoothstep(.75,.3,h); c=mix(c,mix(hex(214.,226.,238.),vec3(1.),clamp(.55+(n-m)*5.,0.,1.)),a*.72*low); }
    // Bergen in de verte: hoe hoger je komt, hoe verder ze wegzakken.
    float k=1./(1.+uDrop*.004), A=(.030+.060*texture2D(uGrit,vec2(az*.16+.2,.3)).r+.012*texture2D(uGrit,vec2(az*.9,.6)).g+.004*texture2D(uGrit,vec2(az*3.7,.6)).r)*k, B=(.006+.050*texture2D(uGrit,vec2(az*.27+.6,.8)).g+.006*texture2D(uGrit,vec2(az*2.1,.1)).r)*k; float sea=smoothstep(-.5,-1.1,az);
    c=mix(c,hex(146.,178.,206.),smoothstep(.0015,-.0015,h-A)*(1.-sea)*low*.85); c=mix(c,hex(124.,160.,172.),smoothstep(.0015,-.0015,h-B)*(1.-sea)*low*.85);
    if (uHigh>.02) { vec3 sp=d*38., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), st=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.5,b); c+=vec3(.95,.97,1.)*st*smoothstep(.35,1.,uHigh)*max(smoothstep(.02,.2,h),step(1.5,uHigh)); }
    return c; }`,{ uHigh:{ value:0 },uDrop:{ value:0 },uShift:{ value:new THREE.Vector2() } });

// Hout, het huis en gladde dingen delen één shader. kind: 0 hout, 1 het huis, 2 alleen de eigen kleur. mirror: zie openair.js.
export const firm=(W,kind,mirror,options)=>W.paint({ key:'vast',mirror:'uMirror',options,head:'uniform float uKind, uMirror;',own:{ uKind:{ value:kind },uMirror:{ value:mirror } },
  color:`if (uKind<.5) { float a=texture2D(uGrit,vec2(vW.x+vW.z,vL.y*.12)*1.9).r, b=texture2D(uGrit,vec2(vL.x+vL.z,vL.y)*1.3).a; diffuseColor.rgb*=.66+.42*a+.22*b; } else if (uKind<1.5) { float n=texture2D(uGrit,vL.xy*.8+vL.z*vec2(.6,.3)).a; diffuseColor.rgb*=.86+.26*n; if (vL.y>2.8&&diffuseColor.r>.9&&diffuseColor.b>.9) { float row=fract(vL.z*3.1), id=floor(vL.z*3.1); float s=vL.x*2.6+.37*id, t=fract(sin(dot(vec2(floor(s),id),vec2(12.98,78.23)))*437.5); diffuseColor.rgb=mix(hex(150.,98.,66.),hex(206.,150.,104.),t)*(.62+.4*row)*(.85+.3*n)*(1.-.3*smoothstep(.12,.0,fract(s))); } }` });

// Alles wat vaak voorkomt deelt ook één shader. kind: 0 gras, 1 palm, 2 boom, 3 een huis van de buren met een eigen dakkleur.
const grown=(W,kind,options)=>W.paint({ key:'veel',leafy:true,options:{ side:2,...options },vary:'uniform float uSort; varying float vTone;',own:{ uSort:{ value:kind } },
  vert:`if (uSort<.5) { vec4 f=instanceMatrix*vec4(0.,0.,0.,1.); float h=max(0.,position.y); transformed.x+=h*h*3.*sin(uTime*1.7+f.x*1.5+f.z); } else if (uSort<1.5) { float h=max(0.,position.y-9.); vec4 f=instanceMatrix*vec4(0.,0.,0.,1.); transformed.x+=h*.10*sin(uTime*1.1+f.x+position.z*2.); }
    vTone=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);`,
  color:`if (uSort>2.5) { if (vL.y>2.59&&max(vColor.r,max(vColor.g,vColor.b))<.4||vL.y>2.75) { vec3 k=vTone<.25?hex(178.,98.,68.):vTone<.5?hex(130.,112.,100.):vTone<.75?hex(208.,188.,162.):hex(112.,118.,128.); diffuseColor.rgb=k*(.80+.3*texture2D(uGrit,vW.xz*.23).r); } } else if (uSort>1.5) { float g=texture2D(uGrit,vL.xz*1.3+vL.y*vec2(.9,.6)).a; if (vColor.g>vColor.r) diffuseColor.rgb*=.5+1.4*g*g*1.3; }` });

/* ---------- kavels ---------- */
const BX=84, BZ=62, LOT=14.4, SETBACK=14.5;
const own=(i,j,k,r)=>!i&&!j&&k===2&&!r;
function lots(range,visit) {
  const n=Math.ceil(range/BX), m=Math.ceil(range/BZ);
  for (let j=-m; j<=m; j++) for (let i=-n; i<=n; i++) for (let k=0; k<5; k++) for (let r=0; r<2; r++) { const x=i*BX-28.8+k*LOT, z=2+j*BZ+(r?1:-1)*SETBACK, q=i*131+j*37+k*7+r*3+900; if (Math.hypot(x,z)<range&&!own(i,j,k,r)) visit(x,z,r?1:-1,q); }
}
// Een laag huis met schilddak en een garage; de voorkant kijkt naar +z.
function bungalow(w,flip) {
  const f=facets(), s=flip?-1:1, W='#ffffff', R=.62, D=4, roof=(x0,x1,z0,z1,y,h)=>{ const o=.55, a=(z1-z0)/2+o, m=(z0+z1)/2, L=[x0-o,y,z1+o], P=[x1+o,y,z1+o], Q=[x1+o,y,z0-o], S=[x0-o,y,z0-o], u=[x0-o+a*.8,y+h,m], v=[x1+o-a*.8,y+h,m]; f.quad(L,P,v,u,'#8f8f8f'); f.quad(Q,S,u,v,'#8f8f8f'); f.tri(P,Q,v,'#8f8f8f'); f.tri(S,L,u,'#8f8f8f'); f.quad(S,Q,P,L,'#4a4a4a'); };
  void R; f.box(-w/2,w/2,0,2.7,-D,D,W); roof(-w/2,w/2,-D,D,2.66,1.55); const g0=s>0?w/2-5.6:-w/2, g1=g0+5.6; f.box(g0,g1,0,2.6,D,D+2.6,W); roof(g0,g1,0,D+2.6,2.58,1.3);
  f.box(g0+.6,g1-.6,0,2.15,D+2.6,D+2.65,'#d8d4cc'); const c=(g0+g1)/2-s*(w/2+.2); for (const [x,ww,y0,y1,k] of [[c,1.9,.8,2.0,'#2c4250'],[c+s*2.0,.95,0,2.05,'#7a4a34']]) f.box(x-ww/2,x+ww/2,y0,y1,D,D+.05,k);
  for (const x of [-w*.28,w*.2]) f.box(x-1,x+1,.5,2.0,-D-.05,-D,'#2c4250'); return f.done();
}
export function bush(seed,tall,fine=false) { // een ronde boom van ruwe bladwolken
  const list=[[new THREE.CylinderGeometry(.09,.14,1.5,fine?9:4).translate(0,.7,0),'#6b5140']], p=V(), n=fine?6:2; for (let k=0; k<n; k++) { const g=fine?new THREE.SphereGeometry(1,26,18):new THREE.SphereGeometry(1,8,4), P=g.attributes.position, tint=[], a=k*2.3+seed, o=fine?.72:.5, cx=Math.sin(a)*o, cz=Math.cos(a)*o, cy=1.9+(fine?.75*rnd(k+seed)+.1*k:k*.75)*tall, s=(fine?.92:1.2)-(fine?.04:.2)*k; for (let i=0; i<P.count; i++) { p.fromBufferAttribute(P,i); const b=.72+.5*noise(p.x*2.3+k*5+seed,p.y*2.3,p.z*2.3+9)+(fine?.34:.16)*noise(p.x*6+k,p.y*6,p.z*6+seed)+(fine?.20*(noise(p.x*15+k,p.y*15,p.z*15+seed)-.3):0); P.setXYZ(i,cx+p.x*s*b,cy+p.y*s*b*.9*tall,cz+p.z*s*b); const l=.45+.55*(p.y*.5+.5)+1.0*(b-1.06); tint.push(.16*l,.29*l,.07*l); } g.deleteAttribute('uv'); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.computeVertexNormals(); list.push([g]); } return join(list);
}
/* De hoge waaierpalm: een dunne stam, een rok van dode bladeren en een bol van waaiers. Eén eenheid hoog tot de kroon is tien. */
function palm(fine,seed) {
  const lean=.35*(rnd(seed)-.5), list=[[wire([[0,-.1,0],[lean*.2,3.4,.05],[lean*.7,7,0],[lean,10,0]],.17,fine?8:3,fine?14:3),'#8d7763']], pos=[], nor=[], rgb=[], c=new THREE.Color(), n=fine?46:15, m=fine?9:4, a=V(), b=V(), w=V();
  for (let i=0; i<n; i++) { const dead=i<n*.28, e=i*2.39996, el=dead?-1.15-.25*rnd(i+seed):-.62+1.95*((i/n-.28)/.72), L=dead?.55:.85+.25*rnd(i), R=dead?.75:1.0+.2*rnd(i+4); const dir=V(Math.sin(e)*Math.cos(el),Math.sin(el),Math.cos(e)*Math.cos(el)), side=V(Math.cos(e),0,-Math.sin(e)), at=V(lean,10,0).addScaledVector(dir,L); c.set(dead?'#a58a58':['#5f8f3c','#78a648','#4c7c33'][i%3]);
    a.set(lean,10,0); w.copy(side).multiplyScalar(.025); for (const q of [[a.x-w.x,a.y,a.z-w.z],[a.x+w.x,a.y,a.z+w.z],at.toArray()]) { pos.push(...q); nor.push(0,1,0); rgb.push(c.r*.6,c.g*.6,c.b*.6); }
    for (let k=0; k<m; k++) { const t=(k-(m-1)/2)/(m-1)*2.7, fold=.10*(k%2?1:-1); b.copy(dir).multiplyScalar(Math.cos(t)).addScaledVector(side,Math.sin(t)).normalize(); const tip=at.clone().addScaledVector(b,R*(.82+.18*Math.cos(t))); tip.y-=R*(.22+.35*(1-Math.cos(t))*.5); const up=V().crossVectors(side,dir).normalize(); if (up.y<0) up.negate(); const wide=V().crossVectors(b,up).normalize().multiplyScalar(R*(fine?.115:.21)), mid=at.clone().addScaledVector(b,R*.52); mid.y-=R*.04; mid.addScaledVector(up,fold);
      for (const q of [at,mid.clone().add(wide),tip,at,tip,mid.clone().sub(wide)]) { pos.push(q.x,q.y,q.z); nor.push(up.x*.7+dir.x*.4,Math.abs(up.y)*.7+.35,up.z*.7+dir.z*.4); const l=.72+.4*(q===tip?1:.3); rgb.push(c.r*l,c.g*l,c.b*l); } } }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3)); list.push([g]); return join(list);
}

/* ---------- grond ---------- : gras, straten, daken, zwembaden en de zee, tot aan de horizon */
const GROUND=`float hash(vec2 q){ q=fract(q*vec2(.1031,.1130)+.13); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x*7.7); }
  float bx(vec2 q,vec2 b,float w){ vec2 d=abs(q)-b; return 1.-smoothstep(-w,w,max(d.x,d.y)); }`;
function ground(parent,W) {
  const m=W.paint({ key:'grond',options:{ vertexColors:false,roughness:1 },head:GROUND,
    color:`vec2 p=vL.xz; float t=length(vW-cameraPosition), w=clamp(length(fwidth(p))*.7,.012,1500.); vec4 a=texture2D(uGrit,p*.013), b=texture2D(uGrit,p*.09), e=texture2D(uGrit,p*.0017); float fine=smoothstep(1.2,.15,w), c=mix(.5,texture2D(uGrit,p*.71).a,fine);
      vec3 lawn=mix(hex(74.,122.,42.),hex(140.,176.,70.),clamp(a.r*.45+b.g*.4+(c-.5)*.7,0.,1.));
      vec2 q=p-vec2(0.,2.), id=floor(q/vec2(84.,62.)+.5), s=q-id*vec2(84.,62.); float k=floor((s.x+36.)/14.4), row=step(0.,s.y); vec2 l=vec2(s.x+36.-14.4*k-7.2,abs(s.y)); vec2 cell=id*vec2(5.,2.)+vec2(k,row)+200.; float r=hash(cell), r2=hash(cell+57.), r3=hash(cell+113.), mine=step(abs(p.x),7.2)*step(-24.,p.y)*step(p.y,2.);
      lawn=mix(lawn,mix(hex(186.,170.,104.),hex(120.,150.,64.),r3),.55*step(.55,r2)*(1.-mine)); lawn*=.86+.24*r;
      // Oprit, terras en zwembad van elk huis.
      float off=smoothstep(170.,320.,t), g=r3>.5?1.:-1.; lawn=mix(lawn,hex(196.,190.,178.)*(.86+.2*b.r),bx(l-vec2(g*2.6,22.),vec2(2.5,4.4),w));
      lawn=mix(lawn,hex(188.,172.,152.)*(.9+.16*c),bx(l-vec2(0.,8.6),vec2(5.,1.9),w)*(1.-mine)); vec2 pc=l-vec2(-g*2.6,4.6); float pr=.72+.28*sin(atan(pc.y,pc.x)*2.+r*6.), pool=step(.52,r)*(1.-mine), pd=length(pc*vec2(.55,1.))-1.75*pr;
      lawn=mix(lawn,hex(226.,214.,192.),smoothstep(w+.5,.42-w*.2,pd)*pool); lawn=mix(lawn,mix(hex(26.,164.,196.),hex(98.,216.,226.),c),smoothstep(w,-w,pd)*pool);
      // Schaduw van huis en bomen, en verderop ook de daken zelf.
      vec2 hc=l-vec2(0.,14.5), sh=vec2(1.5,row>.5?1.25:-1.25); float house=bx(hc,vec2(5.9,4.6),w); lawn*=1.-.52*bx(hc-sh,vec2(5.7,4.5),w+.25)*(1.-off*.4); vec3 tile=r<.25?hex(176.,96.,66.):r<.5?hex(128.,110.,98.):r<.75?hex(206.,186.,160.):hex(112.,118.,128.); tile*=hc.y*(row>.5?1.:-1.)<0.?1.08:.84; lawn=mix(lawn,tile,house*off);
      for (float n=0.; n<2.; n++) { vec2 tp=l-vec2((hash(cell+n*31.)-.5)*12.,n<1.?2.4+3.*r2:23.); float tr=1.0+.9*hash(cell+n*17.); lawn=mix(lawn,hex(56.,92.,38.)*(.75+.7*b.r),smoothstep(tr+w,tr-w,length(tp))*off); }
      float fence=(1.-smoothstep(.05,.09+w,abs(abs(l.x)-7.2)))*step(l.y,10.)+(1.-smoothstep(.05,.09+w,l.y)); lawn*=1.-.3*fence*smoothstep(1.5,.2,w)*(1.-mine);
      // Stoep, stoeprand en asfalt met een gele streep.
      vec2 rd=abs(s)-vec2(37.,26.); float road=smoothstep(-w,w,max(rd.x,rd.y)), walk=smoothstep(-w,w,max(rd.x,rd.y)+1.5), kerb=smoothstep(-w,w,max(rd.x,rd.y)+.18); vec3 slab=hex(204.,198.,186.)*(.88+.2*b.r)*(1.-.18*smoothstep(.05+w,.02,abs(fract((abs(rd.x)>abs(rd.y)?s.x:s.y)/1.5)-.5)*1.5)*fine), tar=mix(hex(92.,94.,98.),hex(128.,128.,130.),b.r*.6+c*.4)*(.9+.2*a.g);
      vec2 mid=abs(s)-vec2(42.,31.); float dash=(1.-smoothstep(.07,.10+w,abs(mid.y)))*step(.45,fract(s.x/7.))*step(abs(s.x),36.)+(1.-smoothstep(.07,.10+w,abs(mid.x)))*step(.45,fract(s.y/7.))*step(abs(s.y),25.); tar=mix(tar,hex(232.,190.,84.),dash*smoothstep(1.6,.2,w)); vec3 col=mix(lawn,slab,walk); col=mix(col,hex(168.,162.,152.),kerb); col=mix(col,tar,road);
      // Van heel hoog: wijken, parken, heuvels, een snelweg en de kust.
      float far=smoothstep(12.,34.,w); vec3 town=mix(hex(206.,164.,116.),hex(84.,132.,58.),smoothstep(.40,.60,e.r*.6+a.g*.4)); town*=.56+.72*a.r; vec2 av=abs(fract(p/vec2(420.,434.)+.13)-.5)*vec2(420.,434.); town=mix(town,hex(226.,214.,192.),(1.-smoothstep(10.+w*.4,10.+w*1.3,min(av.x,av.y)))*.7*smoothstep(150.,40.,w)); col=mix(col,town,far); float park=smoothstep(.62,.66,e.g*.7+a.r*.3); col=mix(col,hex(70.,128.,50.)*(.75+.5*b.r),park*smoothstep(420.,560.,length(p)));
      float fw=abs(p.y+1450.+260.*sin(p.x*.0006)+.0*p.x); col=mix(col,hex(176.,170.,162.),smoothstep(22.+w,20.-w*.2,fw)*(1.-smoothstep(300.,700.,w)));
      vec4 big=texture2D(uGrit,p*.0000085+.31), mid4=texture2D(uGrit,p*.000061); float hill=smoothstep(.50,.62,big.r*.6+mid4.g*.4+.10*smoothstep(9000.,40000.,-p.y))*smoothstep(3500.,9000.,length(p)); vec3 rock=mix(hex(148.,126.,92.),hex(96.,112.,70.),mid4.r)*(.62+.8*texture2D(uGrit,p*.00021).r); col=mix(col,rock,hill); vec3 wild=mix(hex(196.,162.,104.),hex(74.,116.,52.),smoothstep(.36,.62,big.g*.45+mid4.b*.55)); wild=mix(wild,hex(150.,112.,78.),smoothstep(.55,.70,big.b*.6+mid4.r*.4)); col=mix(col,wild*(.72+.5*mid4.g),smoothstep(35.,160.,w)*.85);
      float shore=p.x+3100.+900.*sin(p.y*.00042)+700.*(texture2D(uGrit,p*.00009).r-.5)*2.+160.*(mid4.a-.5)-.10*p.y; float sea=smoothstep(8.+w,-8.-w,shore); vec3 water=mix(hex(24.,92.,150.),hex(54.,150.,180.),exp(min(shore,0.)*.0032)); water*=.9+.2*a.g*(1.-far); col=mix(col,hex(238.,220.,178.),smoothstep(120.,60.,shore)*(1.-smoothstep(200.,900.,w))); col=mix(col,water,sea);
      col*=1.-.34*smoothstep(.56,.66,texture2D(uGrit,p*.00013+vec2(uTime*.0005,0.)).g)*smoothstep(260.,900.,length(p))*(1.-uHigh);
      // Van boven zijn er witte wolken over het land.
      if (uDrop>900.) { vec2 o=(texture2D(uGrit,p*.0000043).rg-.5)*2.4; float n=texture2D(uGrit,p*.0000121+o*.10+vec2(uTime*.0002,.2)).r*.42+texture2D(uGrit,p*.000047+o*.3).g*.32+texture2D(uGrit,p*.00021+o).r*.18+texture2D(uGrit,p*.0011).g*.08; col=mix(col,vec3(1.,.99,.97)*(.86+.2*b.r),smoothstep(.53,.62,n)*.95*smoothstep(1500.,9000.,uDrop)); }
      diffuseColor.rgb=col;` });
  const o=new THREE.Mesh(plain(1.5e6,6,96,96),m); o.frustumCulled=false; o.receiveShadow=true; parent.add(o); return o;
}
function blades(parent,W,free) {
  const pos=[], nor=[], rgb=[]; for (let i=0; i<7; i++) { const a=i*2.4, r=.085*Math.sqrt((i+.5)/7), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.050+.040*rnd(i+2), b=a+1.2+rnd(i), lx=x+Math.sin(b)*h*.5, lz=z+Math.cos(b)*h*.5, wx=Math.cos(b)*.0075, wz=-Math.sin(b)*.0075; for (const [q,t] of [[[x-wx,0,z-wz],.6],[[x+wx,0,z+wz],.6],[[lx,h,lz],1.35]]) { pos.push(...q); nor.push(Math.sin(b)*.25,.95,Math.cos(b)*.25); rgb.push(.215*t,.37*t,.075*t); } }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  const L=[]; for (let i=0; i<30000&&L.length<5200; i++) { const r=.05+8.5*rnd(i*3+1)**.9, a=rnd(i*5+2)*tau, x=Math.sin(a)*r, z=Math.cos(a)*r*.9; if (!free(x,z)||z>5.5) continue; const s=(1+r*.10)*(.8+.5*rnd(i+7)); L.push([x,0,z,rnd(i+9)*tau,s,s*(.8+.5*rnd(i+4)),s,['#ffffff','#e9f6c8','#d6eeb0','#fff3c0'][i%4]]); }
  return many(parent,g,grown(W,0),L,false);
}

/* ---------- ons huis en de tuin ---------- */
const POOL=[-3.7,-4.6];
export const bean=(x,z,grow=0)=>{ const a=.35, u=(x-POOL[0])*Math.cos(a)-(z-POOL[1])*Math.sin(a), v=(x-POOL[0])*Math.sin(a)+(z-POOL[1])*Math.cos(a), e=Math.atan2(v,u); return Math.hypot(u*.60,v)-(1.30+.24*Math.cos(2*e)-.20*Math.sin(e))-grow; };
export const lawnFree=(x,z)=>bean(x,z,.48)>0&&z>-6.6&&Math.abs(x)<7&&Math.hypot(x+.98,z+1.15)>.2;
const home=()=>bake((g,{ box,rod,disc,group,ball })=>{
  const S='#fdebcf', T='#ece4d2', D='#5b3d2b'; box(g,S,1,1.35,-12.5,11.4,2.7,8); box(g,'#c9b596',1,.12,-12.5,11.5,.24,8.1);
  // Schuifpui, keukenraam en een lamp bij de deur.
  const pane=(x,y,w,h,n)=>{ box(g,T,x,y,-8.46,w+.16,h+.16,.10); for (let i=0; i<n; i++) shine(box(g,'#33505c',x-w/2+w*(i+.5)/n,y,-8.40,w/n-.07,h-.04,.02),1); }; pane(-1.6,1.10,3.5,2.06,2); pane(4.2,1.52,1.9,1.05,2); box(g,'#7fae9c',4.2,.86,-8.36,2.0,.10,.2);
  for (const [x,h] of [[-3.75,1.05],[.55,1.05]]) box(g,'#d9774c',x,h,-8.40,.34,2.1,.05); shine(box(g,'#f5d48c',2.0,2.0,-8.38,.16,.26,.16,.03),.7);
  // Dak met overstek, en een schoorsteen van baksteen.
  for (const s of [-1,1]) { const r=box(g,'#ffffff',1,3.40,-12.5+s*2.33,12.9,.14,5.10); r.rotation.x=s*.30; } for (const x of [-4.68,6.68]) { const f=box(g,S,x,3.0,-12.5,.05,.9,5.2); void f; } box(g,T,1,2.68,-7.72,12.9,.17,.05); for (let i=0; i<13; i++) box(g,D,-4.9+i*.98,2.72,-8.0,.09,.13,.62);
  box(g,'#a4583f',5.1,4.2,-13.2,.95,1.8,.7); box(g,'#8b4a36',5.1,5.1,-13.2,1.1,.14,.85);
  // Terras met een overkapping van latten.
  box(g,'#cdbb9f',.4,.03,-7.3,9.6,.06,2.3); for (const x of [-3.9,.7]) box(g,T,x,1.25,-6.45,.12,2.5,.12); box(g,T,-1.6,2.52,-6.45,5.2,.16,.12); for (let i=0; i<15; i++) box(g,T,-3.95+i*.335,2.64,-7.3,.05,.12,2.1);
  // Buizenstoelen aan een tuintafel, een parasol.
  const p=group(g,3.6,.06,-6.9); shine(disc(p,'#f7f2e6',0,.70,0,.58,.03,.58,28),.5); rod(p,'#e8e4da',[0,0,0],[0,2.25,0],.022); for (let i=0; i<8; i++) { const a=i/8*tau, b=(i+1)/8*tau, r=1.28; void b; const w=box(p,i%2?'#f4ead4':'#e8763c',Math.sin(a+tau/16)*r*.46,2.10,Math.cos(a+tau/16)*r*.46,r*.79,.015,r*.96); w.rotation.set(0,a+tau/16,0); w.rotateX(.34); w.scale.x=.62; }
  // Kogelbarbecue.
  const q=group(g,5.5,0,-4.6); shine(ball(q,'#a2261f',0,.86,0,.30,.26,.30),.8); shine(disc(q,'#d6d8da',0,.86,0,.308,.03,.308,28),.7); shine(disc(q,'#2a2a2e',0,1.14,0,.03,.05,.03,10),.3); for (let i=0; i<3; i++) { const a=i/3*tau+.3; rod(q,'#cfd2d6',[Math.sin(a)*.17,.68,Math.cos(a)*.17],[Math.sin(a)*.33,.02,Math.cos(a)*.33],.014); } disc(q,'#3a3a3e',0,.24,0,.22,.02,.22,20);
  // Bloembak onder het raam en een bal bij het zwembad.
  for (let i=0; i<26; i++) ball(g,['#e84f3c','#f3b23c','#f07aa2','#4e8a3e'][i%4],3.35+1.75*rnd(i),.98+.10*rnd(i+3),-8.34+.18*rnd(i+6),.075,.075,.075);
});
const planks=()=>bake((g,{ box })=>{ const T=['#b98e62','#c79c6e','#a97f56','#d0a679']; const run=(x0,z0,x1,z1)=>{ const L=Math.hypot(x1-x0,z1-z0), n=Math.round(L/.21), a=Math.atan2(x1-x0,z1-z0); for (let i=0; i<n; i++) { const k=(i+.5)/n, b=box(g,T[Math.floor(rnd(i*3+x0*7+z1)*4)],x0+(x1-x0)*k,.92+.03*(rnd(i+5)-.5),z0+(z1-z0)*k,.03,1.8,.195); b.rotation.y=a; } }; run(-7.2,-17,-7.2,12); run(7.2,-17,7.2,12); });
function pool(parent,W) {
  const wet=(on,options)=>W.paint({ key:'bad',options,head:'uniform float uWet;',own:{ uWet:{ value:on } },color:`if (uWet<.5) { float n=texture2D(uGrit,vL.xz*.9).r, k=texture2D(uGrit,vL.xz*.55).b; diffuseColor.rgb*=(.80+.3*n)*(.72+.28*smoothstep(.02,.16,k)); } else { vec2 p=vL.xz; vec2 a=texture2D(uGrit,p*.16+uTime*vec2(.012,.008)).rg, b=texture2D(uGrit,p*.31-uTime*vec2(.010,.014)).gr; float c=1.-abs(a.x+b.x-1.)*7., d=1.-abs(a.y+b.y-1.)*8.; diffuseColor.rgb=mix(hex(22.,150.,190.),hex(76.,206.,222.),.35+.5*a.x)+vec3(.55,.75,.7)*(pow(max(0.,c),2.)*.55+pow(max(0.,d),2.)*.35); }` });
  const ringAt=grow=>Array.from({ length:72 },(_,i)=>{ const a=-i/72*tau; let r=.2; while (bean(POOL[0]+Math.cos(a)*r,POOL[1]+Math.sin(a)*r,grow)<0&&r<6) r+=.01; return new THREE.Vector2(POOL[0]+Math.cos(a)*r,-(POOL[1]+Math.sin(a)*r)); }), flat=(outer,hole,y)=>{ const s=new THREE.Shape(outer); if (hole) s.holes=[new THREE.Path(hole)]; const g=new THREE.ShapeGeometry(s,1).rotateX(-Math.PI/2).translate(0,y,0); g.deleteAttribute('uv'); return g; };
  const inner=ringAt(0), outer=ringAt(.42), rim=new THREE.Mesh(join([[flat(outer,inner,.05),'#e9d9bd']]),wet(0)); rim.receiveShadow=true;
  const w=new THREE.Mesh(join([[flat(inner,null,.02),'#ffffff']]),wet(1,{ roughness:.12 })); w.receiveShadow=true;
  parent.add(rim,w); return [rim,w];
}

/* De hele wijk. near: alleen in beeld zolang de stoel laag hangt. */
export function suburbia(parent,W) {
  const near=new THREE.Group(), town=new THREE.Group(); ground(parent,W); parent.add(near,town);   // de grond eerst: zijn shader duurt het langst
  const add=(p,g,m)=>{ const o=new THREE.Mesh(g,m); o.castShadow=o.receiveShadow=true; p.add(o); return o; }, timber=firm(W,0,.10);
  add(near,planks(),timber); pool(near,W); const turf=blades(near,W,lawnFree);
  add(town,home(),firm(W,1,.16));
  // De buren.
  const skin=W.paint({ key:'buur' }), list=[[],[]], walls=['#f3e4c8','#e9cfae','#d9e2dc','#f4ece0','#e8c4a4','#cfdbe4','#f1dc9c'], green=[[],[]], fronds=[]; lots(305,(x,z,s,q)=>{ if (Math.abs(x)<20&&z>2&&z<34) return; list[q%2].push([x,0,z,s>0?0:Math.PI,1,1,1,walls[Math.floor(rnd(q*3+1)*7)]]); const near=Math.hypot(x,z)<245; if (near&&rnd(q+5)<.62) { const e=1.3+1.1*rnd(q+6); green[q%2].push([x+(rnd(q+7)-.5)*11,-.1,z-s*(7.5+4*rnd(q+8)),q,e,e*(.8+.5*rnd(q+9)),e,['#ffffff','#e4f0c0','#fff0c8','#cfe0b8'][q%4]]); } if (near&&rnd(q+15)<.34) { const e=.9+.5*rnd(q+16); green[(q+1)%2].push([x+(rnd(q+17)-.5)*9,-.1,z+s*8.6,q,e,e,e,'#ffffff']); } if (near&&rnd(q+25)<.42) { const e=.9+.65*rnd(q+26); fronds.push([x+(rnd(q+27)<.5?-6.6:6.6),-.1,z+s*9.6,q,1,e,1]); } });
  // Dak van een andere kleur dan de muur: een vast patroon per huis.
  const tiled=grown(W,3); void skin;
  list.forEach((l,i)=>many(town,bungalow(11.2,i),tiled,l,false)); const leaf=grown(W,2,{ roughness:1,shadowSide:THREE.BackSide });
  many(town,bush(7,1.05,true),leaf,[[-9.6,-.1,-9.8,2,1.9,1.7,1.9,'#ffffff'],[10.6,-.1,-6.4,4,1.7,1.5,1.7,'#ffffff']]); green.forEach((l,i)=>many(town,bush(i*4+1,i?1.2:.9),leaf,l,false));
  const fan=grown(W,1,{ roughness:.8 }), big=[[-6.0,-.1,-21.5,.3,1.1,1.25,1.1],[-2.9,-.1,-24.6,2.1,1.1,1.02,1.1],[9.4,-.1,-23.5,1.2,1.1,1.42,1.1],[13.6,-.1,-20.5,4,1.1,1.08,1.1],[-13.4,-.1,-22.8,5,1.1,1.36,1.1],[24,-.1,-36,.6,1.1,1.5,1.1],[-24,-.1,-35,3,1.1,1.45,1.1]]; many(town,palm(true,3),fan,big); many(town,palm(false,8),fan,fronds.filter(f=>Math.hypot(f[0],f[2]+20)>18),false);
  // Auto's langs de stoep, en de stationwagen op onze oprit.
  lacquer.uHigh.value.set('#4f8fd0'); lacquer.uLow.value.set('#dfe9ee'); lacquer.uSun.value.copy(SUN); lacquer.uGold.value.set('#fff2d8'); lacquer.uLamp.value=.35; const coat=enamel(), rides=[]; for (let i=0; i<1500&&rides.length<30; i++) { const j=Math.floor(rnd(i*3)*7)-3, x=(rnd(i*7+2)-.5)*420, z=-29+62*j+(i%2?3.9:-3.9), s=((x%84)+126)%84-42; if (Math.abs(s)>33||rides.some(r=>Math.hypot(r[0]-x,r[2]-z)<7)) continue; rides.push([x,0,z,i%2?Math.PI/2:-Math.PI/2,1,1,1,['#c9a45e','#7e2f26','#3f6b8a','#e9e2d2','#5a7048','#b8572e','#8a8f98'][i%7]]); }
  many(town,car('wagon',false),coat,rides,false); many(town,car('wagon'),coat,[[3.4,0,-20.6,Math.PI,1,1,1,'#b9793c']]);
  // Houten stroompalen met draden, midden tussen de blokken.
  const wood=[], pole=bake((g,{ box,rod })=>{ rod(g,'#6a4e3a',[0,0,0],[0,9.6,0],.14); for (const y of [8.4,9.2]) box(g,'#5b4231',0,y,0,2.5,.13,.13); }), f=new Float32Array(3*2*8*400); let n=0; for (let j=-3; j<=3; j++) for (let i=-6; i<=6; i++) { const x=i*42+21, z=-23.6+62*j; wood.push([x,0,z,Math.PI/2]); if (i<6) for (const [y,o] of [[8.5,-1.1],[8.5,1.1],[9.3,-1.1],[9.3,1.1]]) for (let k=0; k<8; k++) for (const e of [k/8,(k+1)/8]) if (n<f.length) { f[n++]=x+42*e; f[n++]=y-3.0*e*(1-e)*1.4; f[n++]=z+o; } }
  { const poles=new THREE.Mesh(join(wood.map(([x,y,z,a])=>[pole.clone().rotateY(a).translate(x,y,z)])),timber); poles.frustumCulled=false; poles.receiveShadow=true; town.add(poles); } const line=new THREE.BufferGeometry(); line.setAttribute('position',new THREE.BufferAttribute(f.slice(0,n),3)); const cord=new THREE.LineSegments(line,new THREE.LineBasicMaterial({ color:'#3b3a44',transparent:true,opacity:.55 })); cord.frustumCulled=false; town.add(cord);
  return { near,town,cord,turf };
}
