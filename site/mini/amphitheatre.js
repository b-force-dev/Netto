/* Het grote amfitheater in avondlicht. Precies zoveel ingangen als de gok: één deurtje met een eindeloze rij, een ring van bogen,
   een muur die de straat uit loopt, kant van steen, en ten slotte een kroon van bogen om de aarde. Zonder gok staat alles nog in de doeken. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { dome, lens } from './optics.js';
import { AIR, SKY, SUN, city, dusty, flames, ground, people, shared, trees } from './oldrome.js';
import { circle, oval, spot, wall } from './arcade.js';

const mix=(a,b,k)=>a+(b-a)*k, ORBIT=5.35, FOLK=170, IDLE=1.30, NEAR=24, GLOBE=30;
/* Alle maten volgen de gok zonder sprongen: omtrek, hoogte, breedte van een boog en hoe lang gerekt het ovaal is. */
function plan(n) {
  const l=Math.log10(Math.max(1,n)), b=mix(1,.60,smooth(3.2,4.8,l))+34/n, P=b*n, g=Math.min(1,b/.98), open=mix(.56,.70,smooth(0,1.3,l))+.22*smooth(2.1,3.3,l);
  const lace=smooth(2.45,3.35,l), th=(2.02-.26*lace)*g, raw=(5.9+1.15*Math.max(0,l-.5)**1.45+9*smooth(2.9,5.4,l))/th, f=raw%1, top=(raw-f+smooth(.2,.8,f))*th;
  return { l,P,b,g,top,H:top+(.62+.95*(1-lace))*g,th,a:Math.min(open*g,b*.9),spr:(.66+.40*smooth(0,1.4,l))*g,up:smooth(.35,1.0,l),lace,col:Math.max(.02,Math.min(.135*g,(b-Math.min(open*g,b*.9))*.40)),long:Math.exp(mix(Math.log(1.17),Math.log(9),smooth(1.5,3.3,l))),turn:.62*smooth(1.7,3.1,l) };
}
const axes=(P,k)=>{ const h=((k-1)/(k+1))**2, B=P/(Math.PI*(k+1)*(1+3*h/(10+Math.sqrt(4-3*h)))); return [B*k,B]; };

/* ---------- de doeken ---------- : linnen banen om de bouwplaats, met plooien en een rode zoom */
function curtain(parent,u,w) {
  const NX=720, NY=16, pos=[], idx=[]; for (let j=0; j<=NY; j++) for (let i=0; i<=NX; i++) { pos.push(i/NX-.5,1-j/NY,0); if (i<NX&&j<NY) { const a=j*(NX+1)+i; idx.push(a,a+NX+1,a+1,a+1,a+NX+1,a+NX+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const v={ uRing:w.v.uRing,uP:w.v.uP,uTall:{ value:7 },uFall:{ value:0 } }, HANG=`float vFold; uniform sampler2D uRing; uniform float uP, uTall, uFall, uClock;
    float pan(float s){ return s*uP/5.2+.32*sin(s*61.)+.2*sin(s*143.+2.); }
    vec3 hang(vec2 q){ float s=fract(q.x+.5)*512., i=floor(s); vec4 R=mix(texelFetch(uRing,ivec2(int(i),0),0),texelFetch(uRing,ivec2(int(i)+1,0),0),s-i); float run=q.x*uP, pa=pan(q.x), f=abs(fract(pa)-.5)*2., y=q.y;
      float sag=(1.-f*f)*.42*smoothstep(.55,1.,y), top=uTall-sag+.18*sin(floor(pa)*7.), deep=mix(1.,.42,y*y)*(.35+.65*(1.-f*f*f*f)); top-=2.3*smoothstep(.62,.95,fract(sin(floor(pa)*12.98+3.)*437.58))*smoothstep(1.,.8,f);
      float fold=sin(run*6.1+1.7*sin(run*.7)+.5*sin(y*3.+run))*.13+sin(run*11.7+2.*sin(run*1.3))*.030+.22*sin(run*1.05+sin(run*.33)*2.)*(1.-y); fold*=deep; fold+=(.10*sin(uClock*.9+run*.55+y*2.)+.05*sin(uClock*1.7+run*1.3))*(1.-y)*(1.-.5*f);
      float o=max(.34,.66+fold)+.30*(1.-y)*(1.-y)+uFall*(1.2+.6*sin(run*2.))*(1.-y*.4); vFold=fold; return vec3(R.x+R.z*o,.05+(top-.05)*y*(1.-uFall)*(1.-uFall),R.y+R.w*o); }\n`;
  v.uClock=u.uTime; const m=dusty(u,{ key:'doek',options:{ vertexColors:false,side:2,roughness:.95 },glsl:`float y=vQ.y, s=vQ.x, pa=pan2(s), id=floor(pa), f=abs(fract(pa)-.5)*2.; vec3 n=texture2D(uGrit,vec2(s*uP2*.21,y*1.2)).rga; vec3 linen=mix(vec3(.64,.51,.35),vec3(.78,.68,.52),fract(sin(id*12.98)*43758.5))*(.84+.26*n.x+.08*n.z); float dye=fract(sin(id*39.3+4.)*437.58); vec3 red=vec3(.44,.062,.035)*(.8+.4*n.y); linen=mix(linen,vec3(.70,.36,.10)*(.8+.4*n.x),step(.74,dye)); linen=mix(linen,vec3(.46,.105,.055)*(.8+.4*n.x),step(dye,.20)); red=mix(red,vec3(.74,.58,.38)*(.8+.4*n.y),step(dye,.20));
      float ay=fwidth(y)+.002, hem=smoothstep(.135+ay,.135-ay,y)*smoothstep(.012-ay,.012+ay,y)+smoothstep(.180+ay,.180-ay,y)*smoothstep(.158-ay,.158+ay,y); linen*=.62+.46*smoothstep(-.22,.16,vQ.z); linen=mix(linen,red,clamp(hem,0.,1.)); linen*=1.-.45*smoothstep(.965,.995,f); linen*=.72+.28*smoothstep(.0,.10,y); linen=mix(linen,linen*vec3(.86,.74,.62),smoothstep(.55,.8,n.y)*.5*(1.-y)); diffuseColor.rgb=linen;` });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,v); s.vertexShader='varying vec3 vQ;\n'+HANG+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 hp=hang(position.xy), hx=hang(position.xy+vec2(.0006,0.)), hy=hang(position.xy+vec2(0.,.01)); vec3 objectNormal=normalize(cross(hx-hp,hy-hp)); vQ=vec3(position.xy,.0); hang(position.xy); vQ.z=vFold;').replace('#include <begin_vertex>','vec3 transformed=hp;');
    s.fragmentShader='varying vec3 vQ; uniform float uP; \n#define uP2 uP\nfloat pan2(float s){ return s*uP/5.2+.32*sin(s*61.)+.2*sin(s*143.+2.); }\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.34)*.10;'); };
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:2 }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,v); s.vertexShader=HANG+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=hang(position.xy);'); }; d.customProgramCacheKey=()=>'doekdiepte';
  const mesh=new THREE.Mesh(g,m); mesh.customDepthMaterial=d; mesh.frustumCulled=false; mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh); return { mesh,v };
}

/* ---------- binnen ---------- : zitrijen die aflopen naar het zand */
function bowl(parent,u,w) {
  const N=160, R=22, pos=[], idx=[]; for (let j=0; j<=R; j++) for (let i=0; i<=N; i++) { pos.push(i/N-.5,j/R,0); if (i<N&&j<R) { const a=j*(N+1)+i; idx.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const v={ uRing:w.v.uRing,uDeep:{ value:4 } };
  const BOWL=`uniform sampler2D uRing; uniform vec4 uOval; uniform float uDeep; vec3 sit(vec2 q){ float s=fract(q.x+.5)*512., i=floor(s); vec4 R=mix(texelFetch(uRing,ivec2(int(i),0),0),texelFetch(uRing,ivec2(int(i)+1,0),0),s-i); vec2 p=mix(R.xy-R.zw*.9,uOval.xy,q.y*.995); return vec3(p.x,q.y>.5?.06:.75+uDeep*pow(1.-q.y/.5,1.12),p.y); }\n`;
  const m=dusty(u,{ key:'kom',options:{ vertexColors:false,side:2 },glsl:`vec3 a=texture2D(uGrit,vW.xz*.2).rga; float r=abs(fract(vW.y/.24)-.5), px=fwidth(vW.y)/.24; vec3 seat=mix(vec3(.62,.47,.31),vec3(.80,.66,.47),a.x)*(1.-.42*smoothstep(.22,.40,r)*smoothstep(.8,.2,px)); vec3 sand=mix(vec3(.66,.46,.27),vec3(.80,.62,.40),a.y)*(.86+.28*a.z); diffuseColor.rgb=mix(seat,sand,step(vW.y,.4));` });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,v); s.vertexShader=BOWL+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 sp=sit(position.xy); vec3 objectNormal=normalize(cross(sit(position.xy+vec2(0.,-.01))-sp,sit(position.xy+vec2(.002,0.))-sp)); if (objectNormal.y<0.) objectNormal=-objectNormal;').replace('#include <begin_vertex>','vec3 transformed=sp;'); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh); return { mesh,v };
}

/* ---------- bouwplaats ---------- : kranen met een tredrad, stapels steen en karren */
const crane=()=>bake((g,{ rod,box,ring,disc,ball })=>{
  const W='#8a5c38', D='#6b4329', top=[2.6,9.2,0]; for (const s of [-1,1]) { rod(g,W,[-.9,0,s*1.15],[2.45,9.1,s*.18],.13); rod(g,D,[-3.4,0,s*.8],[2.3,8.9,s*.1],.05); } for (let i=1; i<7; i++) { const q=i/7.6, h=1.15-.97*q; rod(g,D,[-.9+3.35*q,9.1*q,-h],[-.9+3.35*q,9.1*q,h],.06); }
  for (const s of [-.42,.42]) { ring(g,W,-.55,2.05,s,1.55,.09); for (let i=0; i<4; i++) { const a=i/4*Math.PI+.2; rod(g,D,[-.55+Math.cos(a)*1.5,2.05+Math.sin(a)*1.5,s],[-.55-Math.cos(a)*1.5,2.05-Math.sin(a)*1.5,s],.045); } } for (let i=0; i<26; i++) { const a=i/26*tau; box(g,D,-.55+Math.cos(a)*1.5,2.05+Math.sin(a)*1.5,0,.26,.05,.86).rotation.z=a+Math.PI/2; } rod(g,W,[-.55,2.05,-1.1],[-.55,2.05,1.1],.10);
  disc(g,D,top[0],top[1]-.1,0,.28,.2).rotation.x=Math.PI/2; rod(g,'#caa877',[top[0]+.2,9.1,0],[top[0]+.2,4.7,0],.028); rod(g,'#caa877',[top[0]-.2,9.1,0],[-.3,3.4,0],.028); for (const s of [-1,1]) rod(g,'#caa877',[top[0]+.2,4.7,0],[top[0]+.2+s*.55,4.0,0],.025);
  box(g,'#e9d2a8',top[0]+.2,3.62,0,1.25,.78,.8,.04); ball(g,D,top[0]+.2,4.7,0,.09);
});
const rubble=signs=>bake((g,{ box,rod,sign })=>{
  const tones=['#ead3aa','#dcc096','#f1dfbd','#d3b588'], put=(x,y,z,w,h,d,a,i,mark)=>{ const b=box(g,tones[i%4],x,y+h/2,z,w,h,d,.045); b.rotation.y=a; if (mark) { const s=sign(b,'#a9804f',mark,0,0,d/2+.012,Math.min(w,h)*.62,.05); void s; } };
  // Links een stapel, rechts een lage rij; op het startscherm staat er in drie blokken een teken gehakt.
  put(0,0,0,1.5,.95,1.0,.22,0,signs&&'+'); put(1.75,0,.25,1.3,.95,1.0,-.12,1,signs&&'×'); put(.85,.95,.05,1.4,.9,.95,.10,2,signs&&'='); put(-1.6,0,-.7,1.2,.8,1.1,.5,3); put(3.2,0,-.5,1.1,.7,1.0,.35,2); put(-.7,0,-1.5,1.4,.9,1.0,-.2,1);
  for (const z of [-.2,.9]) rod(g,'#7b5133',[-2.6,.06,z+1.2],[1.2,.06,z+1.5],.07);
});

export function amphitheatre(root,kit,item) {
  const scene=root.parent, u=shared(); dome(root,SKY,u);
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), land=kit.group(root), space=kit.group(root), build=kit.group(land);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.radius=3; scene.add(sun.target);
  // Vrij zicht: het plein voor het gebouw en een brede strook naar de kijker.
  const open=(x,z)=>!(z>-6&&Math.abs(x+2)<26+z*.75)&&!(Math.hypot(x,(z+14)*1.05)<27);
  ground(land,u); const homes=city(land,u,open), wood=[[-31,-21,2.7],[-36,-13,3.0],[-27,-28,2.3],[27,-4,2.7],[32,-10,2.4],[24.5,-15,2.1],[-42,-6,2.8],[38,0,2.9]]; trees(land,u,wood,homes.spots.filter(s=>!wood.some(([x,z])=>Math.hypot(s[0]-x,s[2]-z)<3)),open);
  const w=wall(build,u), arena=bowl(build,u,w), cloth=curtain(build,u,w), wooden=dusty(u,{ key:'hout',glsl:'vec3 a=texture2D(uGrit,vW.xz*.7+vW.y*vec2(.31,.83)).rga, b=texture2D(uGrit,vW.xy*1.9+vW.z*vec2(.7,.4)).rga; diffuseColor.rgb*=.70+.32*a.x+.34*b.z-.25*smoothstep(.62,.75,b.x);' });
  // Steigers die boven de doeken uitsteken, op ongelijke afstanden.
  const site=kit.group(land), poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.065,.08,1,6).translate(0,.5,0),wooden,150), O=new THREE.Object3D(), at={}; poles.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(poles.geometry.attributes.position.count*3).map((_,i)=>[.36,.20,.11][i%3]),3)); poles.geometry.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(poles.geometry.attributes.position.count),1)); poles.frustumCulled=false; poles.castShadow=true; site.add(poles);
  const lifts=[[-13.2,-2.6,.35,1],[12.6,-9.5,2.55,1.02]].map(([x,z,a,s])=>{ const m=new THREE.Mesh(crane(),wooden); m.position.set(x,0,z); m.rotation.y=a; m.scale.setScalar(s); m.castShadow=m.receiveShadow=true; site.add(m); return m; });
  const stones=new THREE.Mesh(rubble(item.signs),wooden); stones.position.set(5.4,0,3.4); stones.rotation.y=-.32; stones.castShadow=stones.receiveShadow=true; site.add(stones);

  /* De wachtenden: voor elke deur een rij. */
  const crowd=people().map(p=>[p.cloth,p.head].map((g,i)=>{ const m=new THREE.InstancedMesh(g,dusty(u,{ key:'mens' }),FOLK/2); m.frustumCulled=false; m.castShadow=m.receiveShadow=true; land.add(m); return m; }));
  const dyes=['#f2e6cf','#e8d6b4','#b8492f','#f5ecd8','#d79a4a','#8f3a34','#e9dcc0','#6f7f6a','#efe2c6','#c4683c'], C=new THREE.Color(); crowd.forEach((k,q)=>{ for (let i=0; i<FOLK/2; i++) k[0].setColorAt(i,C.set(dyes[Math.floor(rnd(i*7+q*31+2)*10)])); });
  const fire=flames(land,u,220);
  // De kegelfontein op het plein: nat steen, een rond bekken en een sluier van water.
  const meta=new THREE.Mesh(bake((g,{ lathe,disc })=>{ lathe(g,'#cdb692',[[3.0,0],[3.0,.42],[2.86,.50],[2.66,.50],[2.6,.30],[2.6,.05]],56); disc(g,'#5f7f86',0,.17,0,2.62,.34,2.62,48); lathe(g,'#b99f7c',[[1.15,.1],[1.15,.62],[1.0,.70],[.86,.74],[.70,1.7],[.55,2.4],[.40,2.95],[.40,3.02],[.22,3.10],[.16,3.3],[.0,3.36]],40); }),dusty(u,{ key:'meta',glsl:'float r=length(vL.xz), w=smoothstep(2.55,2.5,r)*step(r,2.55)*step(vL.y,.36); vec3 g=texture2D(uGrit,vec2(atan(vL.x,vL.z)*1.1,vL.y*.35-uTime*.22*step(.72,vL.y))).rga; diffuseColor.rgb*=.72+.5*g.x; if (w>.5) { vec2 q=vL.xz*.35; float a=texture2D(uGrit,q+uTime*.03).g, b=texture2D(uGrit,q*2.1-uTime*.04).r; diffuseColor.rgb=mix(vec3(.10,.17,.22),vec3(1.1,.80,.62),smoothstep(.45,.72,a*.6+b*.4)); } else if (vL.y>.7&&r<1.) diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(1.,.92,.84),smoothstep(.50,.66,g.y*.6+g.z*.4)*.75);' })); meta.position.set(-15,0,7); meta.castShadow=meta.receiveShadow=true; land.add(meta);
  const path=(j,n)=>{ // plek j in de rij, gemeten vanaf de deur; bij één deur slingert de rij over het hele plein
    const s=.85+j*.50, k=clamp(1.35-Math.log2(Math.max(1,n))*.75); return [Math.sin(s*.235-.1)*(1.-Math.exp(-s*.10))*9.2*k,s*mix(1,.225,k)+.4]; };
  // Losse groepjes op het plein, buiten de bouwspullen en de fontein.
  const stroll=[]; for (let i=0,c=0; i<4000&&stroll.length<96; i++) { const x=-30+56*rnd(i*3+1), z=1.6+25*rnd(i*5+2)**1.3; if (Math.hypot(x+15,z-7)<3.4||x>1&&x<11&&z<7.4||x<-9&&x>-18&&z<3.4||Math.abs(x)<4&&z>15) continue; c++; const a=rnd(c+60)*tau, many=1+Math.floor(rnd(c+90)*3.4); for (let k=0; k<many; k++) { const q=k/many*tau+a; stroll.push([x+Math.sin(q)*.42*(many>1?1:0),z+Math.cos(q)*.42*(many>1?1:0),many>1?q+Math.PI:a]); } }
  function queue(n,t,fade) {
    let lit=0; const roam=n?smooth(14,60,n):1, all=n?1:.0; void all; const doors=Math.max(1,Math.round(n)), per=FOLK/doors, sc=.62, c=[0,0];
    for (let i=0; i<FOLK; i++) {
      const q=i%2, slot=c[q]++, k=doors>1?i%doors:0, j=doors>1?Math.floor(i/doors):i, m=crowd[q], show=stroll[i]?1:1-smooth(14,45,n||99); O.scale.setScalar(Math.max(1e-4,show)*sc*(.92+.16*rnd(i+5))); let a=0;
      if (show>.001) { const [ox,oz]=path(j,doors), [bx,bz]=path(j+.6,doors), d=(k-(doors>1&&k>doors/2?doors:0))/Math.max(1,n); spot(w,d,.4,at); const T=[at.nz,-at.nx], jx=(rnd(i+11)-.5)*.16, px=ox+jx, x=at.x+at.nx*oz+T[0]*px, z=at.z+at.nz*oz+T[1]*px, fx=-(at.nx*(bz-oz)+T[0]*(bx-ox)), fz=-(at.nz*(bz-oz)+T[1]*(bx-ox));
        a=Math.atan2(fx,fz)+(rnd(i+17)-.5)*.5+.12*Math.sin(t*.7+i); let X=x, Z=z; if (roam>0&&stroll[i]) { const [gx,gz,ga]=stroll[i], m=(t*.10+rnd(i+70))%1; X=mix(x,gx,roam); Z=mix(z,gz,roam); a=mix(a,ga,roam); void m; } O.position.set(X,.012*Math.abs(Math.sin(t*2+i*1.7)),Z); O.rotation.set(0,a,.025*Math.sin(t*1.3+i*2.1));
        if (q===0&&rnd(i+91)<.34&&lit<200) { const h=sc*show, s=Math.sin(a), e=Math.cos(a); fire.put(lit++,X+(e*.20+s*.17)*h,1.08*h,Z+(-s*.20+e*.17)*h,.17*show); } }
      O.updateMatrix(); m[0].setMatrixAt(slot,O.matrix); m[1].setMatrixAt(slot,O.matrix);
    }
    for (const k of crowd) for (const m of k) m.instanceMatrix.needsUpdate=true; crowd.forEach(k=>k.forEach(m=>m.visible=true));
    // Vuurkorven naast de deuren, zolang het er weinig zijn.
    const bright=n?fade*smooth(26,7,n):0; if (bright>.01) for (let k=0; k<Math.min(doors,20); k++) for (const s of [-1,1]) { spot(w,(k>doors/2?k-doors:k)/n+s*.62/w.v.uP.value,.34,at); fire.put(lit++,at.x,.72,at.z,.26*bright); }
    fire.done(lit);
  }

  /* De aarde met haar kroon. */
  const crown=wall(space,u), globe=new THREE.Mesh(new THREE.SphereGeometry(GLOBE,96,64),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, p; void main(){ n=normalize(position); p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec3 n, p; ${AIR} vec4 tri(vec3 q){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; return texture2D(uGrit,q.yz)*w.x+texture2D(uGrit,q.xz)*w.y+texture2D(uGrit,q.xy)*w.z; }
      void main(){ vec4 a=tri(n*.62+.13), b=tri(n*2.3+.4), c=tri(n*8.7+.2), d=tri(n*1.35+vec3(uTime*.0006,.3,.7)+(a.rgb-.5)*.22), f=tri(n*31.); float land=smoothstep(.485,.515,a.r*.62+b.g*.26+c.r*.12); float dry=smoothstep(.40,.62,a.g*.5+b.r*.5);
        vec3 sea=mix(hex(18.,62.,110.),hex(40.,128.,150.),smoothstep(.40,.49,a.r*.62+b.g*.26+c.r*.12)), soil=mix(hex(88.,112.,58.),hex(206.,164.,104.),dry)*(.66+.42*c.g+.30*f.a), col=mix(sea,soil,land); float cloud=smoothstep(.50,.70,d.g*.5+b.r*.26+c.r*.24); col=mix(col,vec3(1.,.95,.88),cloud*.86);
        vec3 N=normalize((viewMatrix*vec4(0.)).xyz+normalize(p-uMid)), v=normalize(p-cameraPosition); float l=dot(N,SUN), day=smoothstep(-.16,.62,l); vec3 key=mix(hex(255.,132.,72.),vec3(1.10,.98,.84),smoothstep(.0,.42,l)); col=col*(key*day*1.12+hex(74.,70.,130.)*.22); float edge=pow(1.-clamp(dot(N,-v),0.,1.),3.); col+=mix(hex(90.,120.,230.),hex(255.,170.,110.),day*.5)*edge*(.10+.9*day);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`.replace('varying vec3 n, p;','varying vec3 n, p; uniform vec3 uMid;') })); u.uMid={ value:V() }; space.add(globe); space.rotation.set(.62,0,-.30);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(GLOBE*1.035,96,64),new THREE.ShaderMaterial({ uniforms:u,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n, p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; n=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',fragmentShader:`varying vec3 n, p; ${AIR} void main(){ vec3 v=normalize(p-cameraPosition); float k=clamp(dot(n,v),0.,1.), day=smoothstep(-.35,.55,dot(n,SUN)); gl_FragColor=vec4(mix(hex(110.,130.,255.),hex(255.,176.,120.),day*.55)*pow(k*3.4,2.2)*.55*day,1.);
        #include <colorspace_fragment>
      }` })); space.add(glow);

  const see=lens(scene,item,{ near:.3,far:4000,room:.94 });
  let n=0, first=true, shape='', key='', out=null, dressed=''; const s={ l:IDLE,idle:1 }, now={ C:[0,0] };
  function raise(count) { // muur, zitrijen en doeken op maat
    const p=plan(count), [A,B]=axes(p.P,p.long), D=[-Math.cos(p.turn),-Math.sin(p.turn)], o=oval(w,A,B,D,Math.max(NEAR,NEAR+(A-NEAR)*.4)); Object.assign(now,p,o,{ A,B });
    const v=w.v; v.uN.value=count; v.uTh.value=p.th; v.uTop.value=p.top; v.uA.value=p.a; v.uSpr.value=p.spr; v.uUp.value=p.up; v.uLace.value=p.lace; v.uCol.value=p.col; v.uG.value=p.g; v.uGlow.value=mix(2.3,1.05,smooth(.2,1.6,p.l)); w.profile(p.H,p.th,p.g,1.0);
    u.uOval.value.set(o.C[0],o.C[1],A,B); u.uAxis.value.set(...D); arena.v.uDeep.value=Math.max(.2,mix(.62,.05,p.lace)*p.H); cloth.v.uTall.value=p.H+.42;
  }
  function dress(count) { // palen langs de rand van de doeken
    let i=0; const H=now.H; for (let k=0; k<58; k++) { spot(w,k/58+.010*(rnd(k+3)-.5),.12,at); const h=H+.5+1.25*rnd(k*3+1); O.position.set(at.x,0,at.z); O.rotation.set(.03*(rnd(k)-.5),0,.03*(rnd(k+9)-.5)); O.scale.set(1,h,1); O.updateMatrix(); poles.setMatrixAt(i++,O.matrix);
        if (rnd(k+40)<.62) { const a={ ...at }; spot(w,(k+1)/58+.010*(rnd(k+4)-.5),.12,at); for (const q of rnd(k+50)<.5?[.62]:[.55,1.0]) { const L=Math.hypot(at.x-a.x,at.z-a.z); O.position.set(a.x,H+q,a.z); O.rotation.set(Math.PI/2,0,0); O.rotation.set(0,Math.atan2(at.x-a.x,at.z-a.z),0); O.rotateX(Math.PI/2); O.scale.set(.8,L*1.06,.8); O.updateMatrix(); poles.setMatrixAt(i++,O.matrix); } } }
    poles.count=i; poles.instanceMatrix.needsUpdate=true;
  }
  function lights(orbit) {
    hemi.color.set(orbit?'#8a86c8':'#b9b6ea'); hemi.groundColor.set(orbit?'#3a2a44':'#c08a62'); hemi.intensity=orbit?.85:1.55; sun.color.set('#ffc684'); sun.intensity=orbit?6.4:4.6; rim.color.set('#ff9d6e'); rim.intensity=orbit?.3:.55; rim.position.set(6,4,-8); u.uSpace.value=orbit?1:0; scene.fog=null;
  }
  const pts=[V(),V()];
  return { width:30,height:14,dir:[-.2,.2,1],look:[0,4,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):IDLE, k=glide(dt,4.6); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,3.6); if (s.idle<.03) s.idle=0; if (s.idle>.997) s.idle=1;
      const orbit=s.l>ORBIT, count=s.l===lg&&n?n:10**s.l; if (orbit!==out) { out=orbit; land.visible=!orbit; space.visible=orbit; lights(orbit); key=''; }
      u.uTime.value=t; see.used=0;
      if (!orbit) {
        const id=count.toFixed(4); if (id!==shape) { shape=id; raise(count); if (s.idle===1) dress(count); }
        // De doeken zakken, daarna staat de muur er.
        const shut=s.idle; cloth.mesh.visible=shut>0; cloth.v.uFall.value=1-shut; site.visible=shut>0; site.scale.set(1,Math.max(.001,smooth(.15,.8,shut)),1); if (shut>.5) { w.v.uA.value=0; w.v.uUp.value=0; w.v.uCol.value=0; } else if (dressed!=='') { w.v.uA.value=now.a; w.v.uUp.value=now.up; w.v.uCol.value=now.col; } dressed=shut>.5?'ja':'nee';
        if (shut<=.5&&w.v.uA.value===0) { w.v.uA.value=now.a; w.v.uUp.value=now.up; w.v.uCol.value=now.col; }
        const l=s.l, H=now.H, slim=smooth(1.15,.7,see.wide), long=smooth(1.8,2.75,l); see.near=.3; see.far=9000;
        queue(shut>.5?0:count,t,(1-smooth(.1,.5,shut)));
        see.turn=mix(-.24,.58,long)-.20*smooth(2.75,3.5,l)+.015*Math.sin(t*.13); see.tilt=mix(mix(.085,.135,smooth(.4,1.7,l)),.085,long)+.05*slim*(1-long);
        const X=Math.min(now.A,NEAR), D=now.D, half=X*mix(1.05,.70,slim*smooth(.9,1.6,l)), back=-Math.min(now.B,16);
        const farX=mix(half,mix(46,20,slim),long)+14*smooth(2.75,3.5,l)*(1-slim);
        const wideIdle=1+.62*shut*(1-slim); see.put(-half*wideIdle*(1-long)+D[0]*farX*long,H*.9,mix(back*.6,D[1]*farX,long)); see.put(mix(half*wideIdle,X*.62,long),H*.9,mix(back*.6,-1,long)); see.put(0,H+mix(.9,.5,smooth(0,1,l))+3.2*shut,-1); see.put(0,-.2,mix(5.2,3.5,smooth(.2,1.5,l))+1.2*slim);
        if (l<1) { see.put(-8.6*(1-l),.2,4); see.put(8.6*(1-l),.2,4); }
        const R=clamp(16+now.A*.55+H*.5,20,74), c=sun.shadow.camera; sun.target.position.set(-R*.12,0,-R*.28); sun.position.copy(sun.target.position).addScaledVector(SUN,R*2.2); if (Math.abs(c.right-R)>.01) { Object.assign(c,{ left:-R,right:R,top:R,bottom:-R*.8,near:1,far:R*4.5 }); c.updateProjectionMatrix(); sun.shadow.normalBias=R*.0022; }
      } else {
        const l=s.l, q=1, x0=0; let H=mix(3.2,10.5,smooth(ORBIT,9,l)); const N=Math.round(mix(400,470,smooth(ORBIT,9,l))), id=[H.toFixed(3),N].join(), v=crown.v;
        if (id!==key) { key=id; H=(Math.floor(H/(1.95*.46))+.35)*1.95*.46; circle(crown,GLOBE,H); const b=v.uP.value/N, g=Math.min(1,b/.98); v.uN.value=N; v.uTh.value=1.95*g; v.uTop.value=Math.floor((H-.4*g)/(1.95*g))*1.95*g; v.uA.value=b*.86; v.uSpr.value=1.02*g; v.uUp.value=1; v.uLace.value=.93; v.uCol.value=b*.055; v.uG.value=g; v.uGlow.value=1.1; v.uBend.value=1; crown.profile(H,1.95*g,g,.9*g); }
        space.rotation.y=0; space.updateMatrixWorld(); u.uMid.value.setFromMatrixPosition(space.matrixWorld); see.near=.2; see.far=900;
        see.turn=mix(.10,.0,q)+.02*Math.sin(t*.1); see.tilt=mix(.34,.10,q); const R=GLOBE+H;
        const put=(a,r,e)=>{ pts[0].set(Math.sin(a)*r,e,Math.cos(a)*r).applyMatrix4(space.matrixWorld); see.put(pts[0].x,pts[0].y,pts[0].z); };
        for (const a of [-1,1]) { put(mix(a*.30,a*Math.PI/2,q),mix(R+.6,R*1.01,q),0); put(mix(a*.30,Math.PI/2+a*Math.PI/2,q),mix(R+.6,R*1.01,q),0); } see.put(0,mix(16,GLOBE*1.02,q),mix(GLOBE*.85,0,q)); see.put(0,mix(8,-GLOBE*1.02,q),mix(GLOBE,0,q));
        sun.target.position.set(0,0,0); sun.position.copy(SUN).multiplyScalar(110); const c=sun.shadow.camera; if (c.right!==44) { Object.assign(c,{ left:-44,right:44,top:44,bottom:-44,near:20,far:200 }); c.updateProjectionMatrix(); sun.shadow.normalBias=.15; }
      }
    }};
}
