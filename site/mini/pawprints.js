/* De meeste tenen van een kat. Een rode kat zit op een winteravond in de verse sneeuw van een tuin. Met een gok staan er vier grote pootafdrukken voor hem,
   met samen precies zoveel tenen als de gok. Meer tenen geeft bredere afdrukken, tot ze de hele tuin vullen en de kat grote ogen opzet. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { join, noise, wire } from '../clay.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import { CAT_PARTS, snowCat } from './snowcat.js';

const mix=(a,b,k)=>a+(b-a)*k, FENCE=-3.3, ROWS=16, FULL=420, MOST=560;
// De sneeuw is vlak bij de kat en loopt naar ons toe zacht af, zodat je in de afdrukken kijkt. Op de helling telt s als maat.
const SLOPE=.27, T=Math.tan(SLOPE), SIN=Math.sin(SLOPE), COS=Math.cos(SLOPE), BEND=.80, SUN=V(-.84,.40,.30).normalize();

/* ---------- een afdruk ---------- : kussen met halve breedte a (1 = één teen), daarboven rijen tenen in een waaier.
   De eerste rij wordt steeds breder, met het kussen mee. Daarna komt er teen voor teen een rij bovenop. Zo springt er bij geen enkel aantal iets. */
export function sole(m) {
  const S=mix(2.75,3.6,clamp((m-4)/8)), a=m<=12?Math.max(.85,m/S-.62):12/3.6-.62+.9*(Math.sqrt(m/12)-1), rows=[]; let left=m, part=1;
  for (let i=0; left>0&&i<ROWS; i++) { const r=a+.62+i, room=m<=12?m:Math.round(S*r), c=Math.min(left,room); rows.push([c,Math.min(.72,m<=12?S/m:S/room)]); left-=c; part=c/room; }
  return { a,k:rows.length,outer:a+rows.length-.86+Math.sqrt(part),rows };
}
const SNOW=`uniform vec4 uPaw[4], uForm[4]; uniform vec2 uRow[${4*ROWS}]; uniform sampler2D uGrit; varying vec3 vAt; vec3 snowN; float sunk, lit;
  float blob(vec2 p, vec2 c, float r){ return length(p-c)-r; } float melt(float a, float b){ float h=clamp(.5+.5*(b-a)/.34,0.,1.); return mix(b,a,h)-.34*h*(1.-h); }
  // Hoogte van de sneeuw binnen afdruk i, in tenen. q.y wijst naar de tenen.
  float press(int i, vec2 q) {
    vec4 f=uForm[i]; float a=f.x, r=length(q), h=0.; vec2 p=q/(a*.90); p.x=sqrt(p.x*p.x+.014);
    float d=melt(melt(melt(blob(p,vec2(.30,.33),.40),blob(p,vec2(.48,-.24),.36)),blob(p,vec2(0.,-.32),.38)),blob(p,vec2(0.,.0),.55))*a*.90; h=-.40*(1.-smoothstep(-.34,.02,d))+.07*exp(-pow((d-.16)/.12,2.));
    float j=floor(r-a-.12); if (j>=0.&&j<f.z) { vec2 w=uRow[i*${ROWS}+int(j)]; float c=a+.62+j, t=atan(q.x,q.y)/w.y+(w.x-1.)*.5, n=clamp(floor(t+.5),0.,w.x-1.), y=r-c; vec2 e=vec2((t-n)*w.y*c/(min(.43,w.y*c*.43)*(1.-.34*y)),y/.455); float l=length(e); h=min(h,0.)-.40*(1.-smoothstep(.50,1.,l))+.055*exp(-pow((l-1.16)/.13,2.))*(1.-smoothstep(.40,.50,abs(y))); }
    return h*f.w; }\n`;
const surface=(x,z)=>{ const b=Math.max(0,z-BEND+.25), low=b<.5?-T*b*b:-T*(z-BEND), far=smooth(-1.0,-3.0,z); return low+far*(.13*Math.sin(x*.55+1)*Math.cos(z*.4)+.06*Math.sin(x*1.3+z))+.035*Math.max(0,-z-4)**1.25; };
function ground(parent,u) {
  const A=90, B=110, pos=[], nor=[], idx=[], bend=q=>6*q+70*q**5, n=V(); for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const x=bend(i/A*2-1), z=.5+bend(j/B*2-1), e=.02; pos.push(x,surface(x,z),z); n.set(surface(x-e,z)-surface(x+e,z),2*e,surface(x,z-e)-surface(x,z+e)).normalize(); nor.push(n.x,n.y,n.z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+A+1,p+1,p+1,p+A+1,p+A+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ roughness:.9 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt, vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    s.fragmentShader='varying vec3 vUp;\n'+HEX+SNOW+s.fragmentShader
      .replace('#include <color_fragment>',`{ vec2 g0=vAt.xz; float away=length(vAt-cameraPosition), soft=smoothstep(30.,5.,away); vec4 a=texture2D(uGrit,g0*.19), b=texture2D(uGrit,g0*1.3);
        // Zachte bulten en fijne korrel.
        vec2 d=vec2(texture2D(uGrit,g0*.19+vec2(.012,0.)).r-a.r,texture2D(uGrit,g0*.19+vec2(0.,.012)).r-a.r)*.75+vec2(texture2D(uGrit,g0*1.3+vec2(.02,0.)).g-b.g,texture2D(uGrit,g0*1.3+vec2(0.,.02)).g-b.g)*.16*soft; snowN=normalize(vUp-vec3(d.x,0.,d.y)); lit=1.; sunk=0.;
        vec3 S=vec3(0.,${(-SIN).toFixed(4)},${COS.toFixed(4)}), N=vec3(0.,${COS.toFixed(4)},${SIN.toFixed(4)}), look=normalize(vAt-cameraPosition), sun=vec3(${SUN.toArray().map(v=>v.toFixed(4))}); vec2 at=vec2(vAt.x,(vAt.z-${BEND.toFixed(2)})/${COS.toFixed(4)});
        int i=-1; for (int k=0; k<4; k++) { vec2 e=at-uPaw[k].xy; if (dot(e,e)<uPaw[k].z*uPaw[k].z*1.6) i=k; } float fine=length(fwidth(at));
        if (i>=0) { vec4 P=uPaw[i]; vec2 q=at-P.xy; float u=P.z/uForm[i].y, c=cos(P.w), s=sin(P.w); mat2 M=mat2(c,-s,-s,-c)/u;
          q=M*q; vec3 v=vec3(M*vec2(look.x,dot(look,S)),dot(look,N)/u); vec2 go=v.xy/max(.16,-v.z); vec3 l=vec3(M*vec2(sun.x,dot(sun,S)),dot(sun,N)/u); vec2 up=l.xy/l.z; fine/=u; float h=.08, h0=h, y=0.;
          // Langs de blik naar beneden tot we de sneeuw raken: zo krijgt de afdruk echte diepte.
          for (int k=0; k<16; k++) { y=press(i,q-go*h); if (y>h) break; h0=h; h-=.042; } for (int k=0; k<4; k++) { float e=(h+h0)*.5; if (press(i,q-go*e)>e) h=e; else h0=e; }
          vec2 p=q-go*h; float e=.035+fine*.5; y=press(i,p); vec2 n=vec2(press(i,p-vec2(e,0.))-press(i,p+vec2(e,0.)),press(i,p-vec2(0.,e))-press(i,p+vec2(0.,e)))/(2.*e)*smoothstep(.9,.25,fine);
          // Terug naar de wereld: q.x is opzij, q.y is van ons af.
          vec3 X=vec3(c,0.,0.)-S*s, Y=vec3(-s,0.,0.)-S*c; snowN=normalize(N-vec3(d.x,0.,d.y)+X*n.x+Y*n.y);
          float shade=0.; for (int k=1; k<15; k++) { float t=.028*float(k); shade=max(shade,(press(i,p+up*t)-y-t)/(.05+.26*t)); } lit=1.-smoothstep(0.,1.,shade); sunk=clamp(-y/.42,0.,1.);
          // Te klein om los te zien: dan één egale, donkere waaier in plaats van geflikker.
          float j=floor(length(q)-uForm[i].x-.12), blur=smoothstep(.34,.80,fine); if (j>=0.&&j<uForm[i].z) { vec2 w=uRow[i*${ROWS}+int(j)]; blur*=.8*step(abs(atan(q.x,q.y)),w.x*w.y*.5); lit=mix(lit,.55,blur); sunk=mix(sunk,.45,blur); }
        }
        vec3 white=mix(hex(226.,229.,246.),hex(250.,248.,252.),a.r); white*=mix(vec3(1.),vec3(.50,.60,.86),sunk*.62);
        // Onder de kat is de sneeuw wat donkerder.
        white*=1.-.42*exp(-pow(length((vAt.xz-vec2(.0,-.12))*vec2(1.,.85))/.62,3.)); diffuseColor.rgb=white; }`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(snowN,0.)).xyz);')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=lit;')
      .replace('#include <opaque_fragment>',`{ vec2 q=vAt.xz*30.; float sp=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453); outgoingLight+=vec3(1.,.9,.8)*smoothstep(.988,1.,sp)*smoothstep(.40,.0,length(fract(q)-.5))*smoothstep(16.,5.,length(vAt-cameraPosition))*.35*(1.-sunk);
        outgoingLight=mix(outgoingLight,hex(226.,178.,190.),smoothstep(9.,46.,length(vAt.xz))); }\n#include <opaque_fragment>`); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

/* ---------- de tuin ---------- : wat omhoog kijkt is wit */
const dust=(g,need=.45)=>{ const N=g.attributes.normal.array, C=g.attributes.color.array, P=g.attributes.position.array; for (let i=0; i<N.length; i+=3) { const k=smooth(need,need+.25,N[i+1]+.5*(noise(P[i]*5,P[i+1]*5,P[i+2]*5)-.5)); for (let c=0; c<3; c++) C[i+c]+=([.86,.88,.98][c]-C[i+c])*k; } return g; };
// Een rug van sneeuw boven op de schutting.
function ridge(x0,x1,y,z,w,h) { const A=Math.round((x1-x0)*9), B=8, pos=[], idx=[]; for (let i=0; i<=A; i++) for (let j=0; j<=B; j++) { const x=mix(x0,x1,i/A), a=j/B*Math.PI, q=.72+.55*noise(x*1.7+3,y,z), e=Math.min(1,Math.min(i,A-i)/3); pos.push(x,y-.015+Math.sin(a)*h*q*(.3+.7*e),z+Math.cos(a)*w*(.9+.2*noise(x*3,1,z))); if (i<A&&j<B) { const p=i*(B+1)+j; idx.push(p,p+1,p+B+1,p+1,p+B+2,p+B+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const WOOD=['#6d4f4d','#775652','#644846','#7d5b55'];
const fence=slow(function*() {
  const wood=bake((g,{ box })=>{ for (let b=-10; b<10; b++) { const x=b*2.5+1.25; for (let r=0; r<5; r++) { const p=box(g,WOOD[Math.floor(rnd(b*7+r*3)*4)],x,.15+r*.285,FENCE,2.5,.277,.05); p.rotation.z=(rnd(b*5+r)-.5)*.007; } box(g,'#5a403f',b*2.5,.74,FENCE+.055,.15,1.62,.11); } }); yield;
  const list=[[wood,null]]; for (let b=-10; b<10; b++) { list.push([ridge(b*2.5+.07,b*2.5+2.43,1.42,FENCE,.062,.095),[.90,.91,1]],[ridge(b*2.5-.11,b*2.5+.11,1.55,FENCE+.05,.085,.12),[.90,.91,1]]); } yield; return join(list);
});
// Een kale appelboom, met sneeuw op de takken.
const tree=slow(function*() {
  const list=[], grow=(p,d,len,r,deep,seed)=>{ const a=p.clone(), b=a.clone().addScaledVector(d,len*.5), q=V(rnd(seed)-.5,rnd(seed+1)-.25,rnd(seed+2)-.5).multiplyScalar(.30*len); b.add(q); const c=b.clone().addScaledVector(d,len*.5).addScaledVector(q,-.4), curve=new THREE.CatmullRomCurve3([a,b,c]), g=new THREE.TubeGeometry(curve,deep>2?8:4,r,deep>2?9:5), P=g.attributes.position, at=V(), rows=deep>2?9:5, ring=(deep>2?9:5)+1; for (let i=0; i<rows; i++) { curve.getPointAt(i/(rows-1),at); const k=1-.38*i/(rows-1); for (let j=0; j<ring; j++) { const o=i*ring+j; P.setXYZ(o,at.x+(P.getX(o)-at.x)*k,at.y+(P.getY(o)-at.y)*k,at.z+(P.getZ(o)-at.z)*k); } } list.push([g,'#54414a']);
    if (!deep) return; const n=deep>3?4:3; for (let i=0; i<n; i++) { const t=i/n*tau+rnd(seed+5)*3, w=.55+.35*rnd(seed+i+9), e=d.clone().multiplyScalar(.9).add(V(Math.sin(t)*w,.10+.25*rnd(seed+i),Math.cos(t)*w)).normalize(); grow(i?curve.getPointAt(.72+.28*rnd(seed+i*3)):c,e,len*(.66+.16*rnd(seed+i+4)),r*.58,deep-1,seed*3+i*17+1); } };
  grow(V(0,-.3,0),V(.06,1,0).normalize(),2.1,.20,4,5); yield; return dust(join(list),.30);
});
const house=slow(function*() { return bake((g,{ box,ball,plate })=>{ ball(g,'#e6e4f4',0,.75,1.3,4.2,.42,1.9); box(g,'#a892b4',0,1.3,0,5.2,2.8,3.4); for (const s of [-1,1]) { const r=box(g,'#e6e4f4',0,3.55,s*1.05,5.9,.20,2.75,.05); r.rotation.x=s*.70; } for (const s of [-1,1]) plate(g,'#a892b4',[[-1.7,2.6],[1.7,2.6],[0,4.05]],.06,0).position.x=s*2.57; for (const m of g.children.slice(-2)) m.rotation.y=Math.PI/2; box(g,'#7d6f90',1.5,4.5,-.1,.6,1.3,.6); box(g,'#eeecf8',1.5,5.2,-.1,.72,.16,.72,.06); for (const x of [-1.5,.1,1.7]) { box(g,'#efe3ea',x,1.55,1.72,.96,1.16,.06); } }); });
const panes=()=>bake((g,{ box })=>{ for (const x of [-1.5,.1,1.7]) for (const a of [-1,1]) for (const b of [-1,1]) box(g,'#ffc56a',x+a*.205,1.55+b*.255,1.76,.37,.47,.02); });

const SKY=HEX+`uniform sampler2D uGrit; vec3 heaven(vec3 d){ float y=d.y, az=atan(d.x,-d.z), s=pow(.5+.5*cos(az+1.25),2.2); vec3 c=mix(hex(236.,178.,190.),hex(255.,206.,164.),s); c=mix(c,mix(hex(190.,158.,206.),hex(250.,178.,170.),s),smoothstep(.02,.20,y)); c=mix(c,mix(hex(120.,128.,202.),hex(178.,150.,206.),s),smoothstep(.14,.42,y)); c=mix(c,hex(62.,84.,164.),smoothstep(.34,.90,y));
  float w=texture2D(uGrit,vec2(az*.30,y*1.9)).r*.62+texture2D(uGrit,vec2(az*.8,y*5.)+.3).g*.38; c=mix(c,mix(hex(238.,170.,186.),hex(255.,214.,180.),s),smoothstep(.50,.72,w)*smoothstep(.04,.14,y)*smoothstep(.62,.2,y)*.55);
  float a=.050+.045*texture2D(uGrit,vec2(az*.16,.2)).r+.012*texture2D(uGrit,vec2(az*1.1,.7)).g, b=.012+.050*texture2D(uGrit,vec2(az*.24+.4,.6)).g+.018*texture2D(uGrit,vec2(az*2.6,.1)).a; c=mix(c,mix(hex(196.,166.,204.),hex(232.,182.,184.),s),smoothstep(a+.004,a-.004,y)); c=mix(c,mix(hex(158.,142.,190.),hex(196.,158.,182.),s),smoothstep(b+.004,b-.004,y)); return c; }\n`;
function flakes(parent,u) {
  const n=170, p=[], g=new THREE.BufferGeometry(); for (let i=0; i<n*3; i++) p.push(rnd(i*1.7+2)); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  const m=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,vertexShader:`uniform float uTime, uWide; varying float vA; void main(){ vec3 p=position; float y=fract(p.y-uTime*(.020+.016*p.x)); vec3 w=vec3((p.x-.5)*9.+.25*sin(uTime*.5+p.z*40.),y*5.-.8,(p.z-.5)*6.+.2*sin(uTime*.4+p.x*30.))*uWide; vA=smoothstep(0.,.12,y)*smoothstep(1.,.85,y); vec4 q=modelViewMatrix*vec4(w,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(projectionMatrix[1][1]*(9.+11.*fract(p.x*17.))*uWide/-q.z,1.5,9.); }`,
    fragmentShader:'varying float vA; void main(){ float a=smoothstep(.5,.15,length(gl_PointCoord-.5)); gl_FragColor=vec4(1.,.97,.98,a*vA*.75); }' });
  const o=new THREE.Points(g,m); o.frustumCulled=false; parent.add(o); return o;
}

export function pawPrints(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit, u={ uGrit:{ value:grit() },uTime:{ value:0 },uWide:{ value:1 },uPaw:{ value:Array.from({ length:4 },()=>new THREE.Vector4()) },uForm:{ value:Array.from({ length:4 },()=>new THREE.Vector4(1,2,1,1)) },uRow:{ value:Array.from({ length:4*ROWS },()=>new THREE.Vector2(1,1)) } };
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#a8beff'); hemi.groundColor.set('#a9a6cc'); hemi.intensity=1.55; sun.color.set('#ffd3a6'); sun.intensity=4.8; rim.intensity=0;
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=5; sun.shadow.bias=-.0006; sun.shadow.normalBias=.022; sun.target.position.set(1.6,.5,-.2); sun.position.copy(sun.target.position).addScaledVector(SUN,8); Object.assign(sun.shadow.camera,{ left:-2.6,right:2.6,top:3.4,bottom:-2.2,near:.1,far:16 }); scene.add(sun.target);
  dome(root,SKY,u); ground(root,u); flakes(root,u); const skin=matte({ roughness:.86 }); shadows(skin);
  mesh(root,fence(),skin); const wood=mesh(root,tree(),skin,3.9,0,-5.6); wood.scale.setScalar(1.15); const home=group(root,-8.6,.1,-20); home.rotation.y=-.38; mesh(home,house(),skin); mesh(home,panes(),new THREE.MeshBasicMaterial({ vertexColors:true }));
  if (item.signs) for (const [m,x,y] of [['+',-1.12,1.00],['×',1.12,1.00],['=',1.78,1.00]]) kit.sign(root,'#4a3335',m,x,y,FENCE+.026,.24,.012);

  const cat=snowCat(root,skin), full=cat.coats.map(c=>c.count); cat.all.position.y=-.022; cat.all.rotation.y=-.42;
  const see=lens(scene,item,{ near:.1,far:200,room:.95 }); let aim=()=>{}, n=0, was=-1, first=true; refit(scene,see,()=>aim()); const s={ on:0,l:0,R:.5,awe:0 }, P=V();
  // Grootte van een afdruk: eerst mee met het aantal tenen, later steeds langzamer, nooit stil.
  const size=c=>{ const x=.69*Math.log10(Math.max(4,c)/4); return .55*Math.exp(x/(1+(x/1.62)**2.5)**.4)*(c<4?.94:1); }, spots=(g,slim,full)=>{ const w=mix(mix(1.42,1.12,slim),1.06,full), b=mix(1.92,1.70,full)*(1+.50*smooth(1.0,.45,see.wide)); return g<2?[[0,0]]:g<3?[[-w,0],[w,.14]]:g<4?[[-w,0],[w,.14],[0,b]]:[[-w,0],[w,.16],[-w*1.02,b],[w*.98,b+.16]]; };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],halo:'#000000',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=glide(dt,6), to=(key,v,e=.002)=>{ s[key]+=(v-s[key])*k; if (Math.abs(v-s[key])<e) s[key]=v; }; u.uTime.value=t;
      if (n&&s.on<.02) s.R=size(n); to('on',n?1:0); if (n) to('R',size(n)); to('awe',n?smooth(2.9,5.2,Math.log10(Math.max(1,n))):0);
      if (n&&n!==was) { was=n; const shown=n<=4*FULL?n:Math.round(4*mix(FULL,MOST,clamp(Math.log10(n/4/FULL)/5.8))); for (let i=0; i<4; i++) { const m=Math.floor((shown+3-i)/4), q=sole(Math.max(1,m)); u.uForm.value[i].set(q.a,q.outer,q.k,1); q.rows.forEach(([c,w],j)=>u.uRow.value[i*ROWS+j].set(c,w)); } }
      for (let i=0; i<4; i++) u.uForm.value[i].w=s.on;
      cat.pose({ turn:mix(.24,.30,s.on)+.02*Math.sin(t*.31)-.06*s.awe,nod:mix(.05,.20,s.on)+.07*s.awe+.010*Math.sin(t*.6),roll:mix(.03,-.02,s.on)+.012*Math.sin(t*.43),wide:.35*s.on+.75*s.awe,shut:mix(1,mix(.16,-.12,s.awe),smooth(.1,.9,s.on)),breath:Math.sin(t*1.5) });
      cat.coats.forEach((c,i)=>{ c.count=s.R>1.5?4:full[i]; }); cat.all.scale.setScalar(1+.35*smooth(1,2.3,s.R)*s.on);
      aim=()=>{ const slim=smooth(1.25,.80,see.wide), g=Math.min(4,n||was), at=n||s.on>.02?spots(g,slim,smooth(.9,2.3,s.R)):[], R=s.R; u.uPaw.value.forEach((p,i)=>{ if (at[i]&&s.on>.01) p.set(at[i][0]*R,.40+R*(1.02+at[i][1]),R,[.07,-.06,-.05,.08][i]*(i?1:1)); else p.z=0; });
        const e=s.on; see.used=0; see.turn=.015*Math.sin(t*.13); see.tilt=mix(.13,mix(.30,.52,smooth(.6,2.2,R))+.10*smooth(1.1,.6,see.wide),e); u.uWide.value=mix(1,Math.max(1,R*1.15),e);
        see.put(-.80,-.06,.3); see.put(.80,-.06,.3); const tall=2.12*cat.all.scale.y; see.put(-.55,tall+.05*(1-e),.1); see.put(.55,tall,.1); see.put(0,-.30,.95);
        at.forEach(([x,y],i)=>{ const f=u.uForm.value[i]; for (const a of [-1.06,1.06]) for (const b of [-1.04,f.x/f.y+.10]) { const z=.40+R*(1.02+y+b); P.set((x+a)*R,-SIN*z,BEND+COS*z); see.put(mix(0,P.x,e),mix(-.1,P.y,e),mix(.5,P.z,e)); } }); };
      aim();
    } };
}
pawPrints.pieces=[...CAT_PARTS,grit,fence,tree,house];
