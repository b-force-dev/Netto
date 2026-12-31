/* Een Italiaanse boulevard aan zee op een heldere zomermiddag: balustrade, baai, dorp tegen de helling, pijnbomen en zeilbootjes.
   Eén eenheid is een ijsbolletje, ongeveer zeven centimeter. De dekplaat van de middelste zuil ligt op nul, de zee ligt twaalf meter lager. */
import * as THREE from 'three';
import { join, noise, orb } from '../clay.js';
import { bake } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, ripples, shadows } from './optics.js';
import { house } from './tuscany.js';

export const METRE=14, SEA=-170, PAVE=-15, SUN=V(-.52,.66,.54).normalize();
export const shared=()=>({ uTime:{ value:0 },uGrit:{ value:grit() },uRip:{ value:ripples() },uMelt:{ value:0 } });
const vec=v=>`vec3(${v.toArray().map(q=>q.toFixed(4)).join()})`;
const AIR=`uniform float uTime, uMelt; uniform sampler2D uGrit, uRip; ${HEX}
  vec3 rand(float x){ return mix(hex(206.,230.,240.),hex(238.,238.,226.),smoothstep(-.5,.9,x)); }
  vec3 heaven(vec3 d){ float y=max(d.y,0.); vec3 c=mix(rand(d.x),hex(120.,190.,232.),smoothstep(0.,.16,y)); c=mix(c,hex(44.,126.,208.),smoothstep(.10,.62,y));
    // Lage zomerwolken boven de horizon, bol van boven en vlak van onder.
    float a=atan(d.x,-d.z); vec2 q=vec2(a*.52+uTime*.0006,y*1.15); float n=texture2D(uGrit,q).r*.62+texture2D(uGrit,q*vec2(2.7,3.1)+.3).g*.38, base=smoothstep(.035,.075,y+.02*texture2D(uGrit,vec2(a*.9,.2)).r)*smoothstep(.36,.12,y), k=smoothstep(.50,.60,n)*base; float lit=smoothstep(.48,.72,texture2D(uGrit,q+vec2(-.012,.030)).r*.62+n*.38); c=mix(c,mix(hex(255.,253.,246.),hex(196.,214.,236.),lit*.8),k*.94);
    // Verre kapen in de nevel.
    if (d.y<.06) { float h=.010+.034*texture2D(uGrit,vec2(a*.23+.41,.37)).r*smoothstep(.25,-.35,a)+.012*texture2D(uGrit,vec2(a*1.1,.7)).g*smoothstep(.2,-.3,a); h*=smoothstep(.10,-.22,a); c=mix(c,hex(142.,186.,216.),smoothstep(h+.0012,h-.0012,d.y)*step(.0101,h)*.9); }
    return c; }
  vec3 misty(vec3 c,vec3 v){ float t=length(v)/14.; return mix(c,mix(rand(v.x/length(v)),hex(150.,200.,230.),.35),.86*(1.-exp(-max(0.,t-70.)/820.))); }\n`;

export function sky(parent,u) { return dome(parent,AIR,u); }

/* ---------- water ---------- */
export function sea(parent,u) {
  const m=new THREE.Mesh(new THREE.RingGeometry(1,9e4,72,14).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vW; void main(){ float r=length(position.xz); vec3 p=position; p.xz*=pow(r/9e4,1.6); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 vW; ${AIR} void main(){ vec3 e=vW-cameraPosition, d=normalize(e); float far=length(e)/14., l=log2(max(1.,far*.055)), f=fract(l), z=exp2(-floor(l)); vec2 p=vW.xz/14., q=p*vec2(.8,1.);
      vec4 A=texture2D(uRip,q*z*.090+uTime*vec2(.004,.007)*z), B=texture2D(uRip,q*z*.045-uTime*vec2(.004,.002)*z), C=texture2D(uRip,q*z*.27+uTime*vec2(-.010,.008)*z); vec2 w=(mix(A.rg,B.rg,f)-.5)*2.+(C.rg-.5)*.7; vec3 n=normalize(vec3(w.x*.16,1.,w.y*.16)), r=reflect(d,n); r.y=abs(r.y);
      float shore=smoothstep(330.,20.,length((p-vec2(118.,-190.))*vec2(1.,.8)))+smoothstep(-95.,-5.,p.y)*.8, sand=texture2D(uGrit,p*.0065).r; vec3 deep=mix(hex(8.,92.,158.),hex(20.,166.,186.),clamp(shore*1.1+.7*(sand-.45),0.,1.)); deep=mix(deep,hex(120.,222.,208.),smoothstep(.75,1.4,shore+.8*(sand-.5))*.75); deep*=.84+.32*mix(A.b,B.b,f); deep=mix(deep,hex(250.,206.,196.),uMelt*smoothstep(.40,.66,texture2D(uGrit,p*.0045+.2).r*.7+sand*.3)*smoothstep(900.,120.,length(p-vec2(0.,-60.)))*.8);
      float fres=.05+.75*pow(1.-max(dot(-d,n),0.),4.); vec3 c=mix(deep,heaven(normalize(r+vec3(0.,.12,0.))),clamp(fres,0.,.72));
      vec3 h=reflect(d,normalize(vec3(w.x*.9,1.,w.y*.9))); c+=vec3(1.,.97,.88)*pow(max(dot(h,normalize(vec3(-.42,.52,-.74))),0.),60.)*smoothstep(.52,.70,C.b*.5+A.b*.5)*1.5; c+=vec3(1.)*smoothstep(.78,.9,1.-C.a)*smoothstep(1.05,1.5,shore)*.12;
      gl_FragColor=vec4(misty(c,e),1.);\n#include <colorspace_fragment>\n}` })); m.position.y=SEA; m.frustumCulled=false; m.renderOrder=-8; parent.add(m); return m;
}

/* ---------- kust ----------
   In meters: x naar rechts, z van de kijker af negatief. */
export const shore=z=>31+170*smooth(-215,-70,z)+420*smooth(-350,-520,z)+9*Math.sin(z*.05)+6*Math.sin(z*.021+2);
const rise=(x,z)=>{ const a=x-shore(z); if (a<0) return -4+Math.max(-3,a*.2); const n=noise(x*.013+3,1,z*.013+7), m=noise(x*.045,5,z*.045); return Math.min(a*1.25,3)+(1-Math.exp(-Math.max(0,a-6)/105))*(105+70*n)*(.75+.25*smooth(-120,-260,z))+7*(m-.5)*smooth(4,40,a); };
const paint=(u,inst)=>new THREE.ShaderMaterial({ vertexColors:true,uniforms:u,defines:inst?{ INST:1 }:{},vertexShader:`attribute float aGloss; varying vec3 vC, vN, vW, vP, vL; varying float vR; void main(){ vC=color; vR=aGloss; vL=normal; vP=position; vec4 p=vec4(position,1.); vec3 n=normal;
    #ifdef INST
      vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vP=(position+vec3(.5,0.,.5))*s; p=instanceMatrix*p; n=mat3(instanceMatrix)*(n/(s*s)); vC*=instanceColor;
    #endif
    vec4 w=modelMatrix*p; vW=w.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`varying vec3 vC, vN, vW, vP, vL; varying float vR; ${AIR} void main(){ vec3 n=normalize(vN), c=vC, e=vW-cameraPosition; vec2 p=vW.xz/14.; vec4 g=texture2D(uGrit,p*.021), k=texture2D(uGrit,p*.11);
    #ifdef HILL
      float steep=1.-n.y; vec3 green=mix(hex(74.,112.,50.),hex(132.,150.,70.),g.r), rock=mix(hex(198.,176.,142.),hex(150.,128.,104.),k.g); c=mix(green*(.55+.8*k.r),rock,smoothstep(.40,.62,steep+.35*(g.g-.5))); float t=fract(vW.y/14./5.); c=mix(c,rock*.95,smoothstep(.10,.0,t)*smoothstep(.42,.55,g.b+.2*g.r)*.55); c=mix(c,hex(240.,220.,176.),smoothstep(3.4,1.6,(vW.y+170.)/14.)); n=normalize(n+vec3(k.r-.5,0.,k.g-.5)*.8);
    #endif
    #ifdef HOME
      if (vR<.5&&abs(n.y)<.4) { vec2 q=vec2(abs(vL.x)>.7?vP.z:vP.x,vP.y), w=fract(q/vec2(2.9,3.2))-.5; float in1=step(1.,q.y)*step(abs(w.y+.02),.29), win=step(abs(w.x),.17)*in1, blind=step(abs(w.x),.31)*in1; c=mix(c,c*vec3(.42,.62,.50),blind); c=mix(c,vec3(.10,.13,.16),win); c*=.82+.3*g.r; c*=mix(.78,1.,smoothstep(0.,5.,vP.y)); }
      if (vR>.5) c*=.82+.42*abs(fract((vP.x+vP.z)*.9)-.5)*2.;
    #endif
    float s=max(dot(n,${vec(SUN)}),0.); c*=hex(190.,214.,244.)*(.50+.24*n.y)+hex(255.,240.,208.)*s*1.25+hex(255.,206.,160.)*.12; gl_FragColor=vec4(misty(c,e),1.);\n#include <colorspace_fragment>\n}` });
const WALLS=['#f3b48c','#f6d38a','#ef9f8c','#fbeccb','#f4c6b4','#e98f6c','#f8e0a0','#f2d9c4','#d9dfb4','#f7f0e0'];
// Flauwe zuidelijke daken in plaats van spitse.
const low=g=>{ const p=g.attributes.position, c=g.attributes.color; for (let i=0; i<p.count; i++) { const y=p.getY(i); if (y>1) p.setY(i,1+(y-1)*.42); if (g.attributes.aGloss.getX(i)>.5) c.setXYZ(i,.60,.27,.15); } g.computeVertexNormals(); return g; };
let kept;
export const pieces=[()=>{ kept??=plan(); }];
function plan() {
  // Helling.
  const NX=84, NZ=64, pos=[], idx=[]; for (let j=0; j<=NZ; j++) for (let i=0; i<=NX; i++) { const z=-64-j*7.6, x=shore(z)-10+((i/NX)**1.5)*560; pos.push(x,rise(x,z),z); if (i<NX&&j<NZ) { const p=j*(NX+1)+i, q=p+NX+1; idx.push(p,p+1,q,q,p+1,q+1); } }
  const hill=new THREE.BufferGeometry(); hill.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); hill.setIndex(idx); hill.computeVertexNormals(); const n=pos.length/3; hill.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(1),3)); hill.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(n),1));
  // Huizen in rijen langs de helling, dicht bij de haven.
  const homes=[], trees=[], find=(z,h)=>{ let x=shore(z); while (rise(x,z)<h&&x<600) x+=1.5; return x; };
  [2.6,11,20,30,41,53,66].forEach((h,l)=>{ let z=-150+l*3; while (z>-338+l*13) { const q=l*131+Math.round(z), w=7+4*rnd(q), x=find(z-w/2,h)+4; if (rnd(q*3)>.10+l*.075&&Math.abs(z+248)>(l===1?14:0)) homes.push([x+2*rnd(q*5),rise(x,z-w/2)-5,z-w/2,9+2*rnd(q*7),13+7*rnd(q*11)+(l?0:2),w,q]); else trees.push([x,h,z-w/2,6+3*rnd(q)]); z-=w+(rnd(q*13)>.8?3:.1); } });
  for (let i=0; i<260; i++) { const z=-90-400*rnd(i*3+1), x=shore(z)+12+(i%3?170:420)*rnd(i*5+2)**1.2, h=rise(x,z); if (h>5&&!homes.some(q=>Math.abs(q[0]-x)<10&&Math.abs(q[2]-z)<10)) trees.push([x,h,z,(i%4?6:9)+5*rnd(i*7)]); }
  const pine=join([[new THREE.CylinderGeometry(.03,.05,.7,5).translate(0,.35,0),'#7a5638'],[orb(0,.80,0,.46,.17,.46,[0,0,0],7),'#5f8a3c'],[orb(.18,.70,.12,.26,.13,.26,[0,0,0],6),'#4c7432']]);
  const church=bake((g,{ box,lathe,ball,disc })=>{ box(g,'#fbf1dc',0,9,0,14,18,24); box(g,'#c96f4c',0,18.6,0,15,1.4,25); lathe(g,'#fbf1dc',[[6.4,18],[6.4,23],[6.8,23.4]],20); lathe(g,'#4fae9f',[[6.6,23.4],[6.2,26],[4.6,29],[2.2,31],[.7,31.6],[.5,33.6],[0,34]],20); box(g,'#f6d9a8',-3,17,16,6,34,6); box(g,'#fff6e4',-3,34.5,16,7,1,7); for (const y of [29]) for (const [a,b] of [[-3.1,0],[0,3.1],[3.1,0]]) box(g,'#5a5560',-3+a,y,16+b,a?.3:2.2,5,a?2.2:.3); lathe(g,'#4fae9f',[[3,35],[2.8,37],[1.6,39.6],[.3,41],[0,42.5]],14).position.set(-3,0,16); });
  const boat=bake((g,{ ball,plate,rod })=>{ ball(g,'#ffffff',0,.5,0,5,1.1,1.5); rod(g,'#d9c7a4',[.4,1,0],[.4,14,0],.12); plate(g,'#ffffff',[[0,2],[0,13.4],[-4.6,2.4]],.1,0); plate(g,'#fff3e2',[[.9,2.2],[.9,12],[4.7,1.6]],.1,0); });
  const shade=join([[new THREE.ConeGeometry(1.5,.8,10).translate(0,2.3,0),'#ffffff'],[new THREE.CylinderGeometry(.05,.05,2.2,4).translate(0,1.1,0),'#ffffff']]);
  return { hill,homes,trees,pine,church,boat,shade,home:low(house()) };
}
export function coast(parent,u) {
  kept??=plan(); const g=new THREE.Group(), K=kept, o=new THREE.Object3D(), c=new THREE.Color(); g.scale.setScalar(METRE); g.position.y=SEA; parent.add(g);
  const flat=paint(u); flat.defines.HILL=1; const hill=new THREE.Mesh(K.hill,flat); hill.frustumCulled=false; g.add(hill);
  const fill=(geo,list,def,pose)=>{ const p=paint(u,true); if (def) p.defines[def]=1; const m=new THREE.InstancedMesh(geo,p,list.length); list.forEach((q,i)=>{ o.rotation.set(0,0,0); m.setColorAt(i,c.set(pose(q,i))); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.frustumCulled=false; g.add(m); return m; };
  fill(K.home,K.homes,'HOME',([x,y,z,d,h,w,q])=>{ o.position.set(x,y,z); o.scale.set(d,h,w); o.rotation.y=.10*(rnd(q)-.5); return WALLS[Math.floor(WALLS.length*rnd(q*23+5))]; });
  fill(K.pine,K.trees,'',([x,y,z,s],i)=>{ o.position.set(x,y-.3,z); o.scale.set(s,s*(1+.4*rnd(i)),s); return i%3?'#ffffff':'#dff0b8'; });
  const beach=Array.from({ length:46 },(_,i)=>{ const z=-92-(i>>1)*4.6; return [shore(z)+3+(i%2)*4,z]; }); fill(K.shade,beach,'',([x,z],i)=>{ o.position.set(x,Math.max(.6,rise(x,z)),z); o.scale.setScalar(1.25); return ['#ff7a5c','#fff4dc','#ffd05c','#5cc0c8'][i%4]; });
  const zc=-248, xc=shore(zc)+22, church=new THREE.Mesh(K.church,paint(u)); church.position.set(xc,rise(xc,zc)-3,zc); church.rotation.y=-Math.PI/2+.25; g.add(church);
  const boats=[[-86,-420,1.1,.4],[-34,-640,1.3,-.3],[-190,-520,1.3,.2],[8,-900,1.5,.5],[-20,-210,.55,-.7]].map(([x,z,s,a])=>{ const b=new THREE.Mesh(K.boat,paint(u)); b.position.set(x,0,z); b.scale.setScalar(s); b.rotation.y=a; g.add(b); return b; });
  return { group:g,update(t) { boats.forEach((b,i)=>{ b.rotation.z=.04*Math.sin(t*.9+i*2); b.position.y=.12*Math.sin(t*.8+i); }); } };
}

/* ---------- boulevard ---------- */
// Kalksteen: warm wit, met korrel, aders en wat zout en regen langs de randen.
export function stone(u,{ color='#efe4d0',tiles=false }={}) {
  const m=new THREE.MeshStandardMaterial({ color,roughness:.86 }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,u); sh.vertexShader='varying vec3 vP, vQ;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 at=vec4(position,1.); vec3 up=normal;
      #ifdef USE_INSTANCING
        at=instanceMatrix*at;
      #endif
      vP=(modelMatrix*at).xyz; vQ=abs(up);`);
    sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP, vQ; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec2 q=vQ.y>.6?vP.xz:vQ.x>.6?vP.zy:vP.xy; vec4 a=texture2D(uGrit,q*.043), b=texture2D(uGrit,q*.21), d=texture2D(uGrit,q*.012); vec3 c=diffuseColor.rgb; float px=length(fwidth(q));
        ${tiles?`vec2 r=mat2(.7071,.7071,-.7071,.7071)*vP.xz/11.; vec2 id=floor(r), f=abs(fract(r)-.5); float k=mod(id.x+id.y,2.), h=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5), e=min(.2,length(fwidth(r))); c=mix(hex(240.,226.,200.),hex(206.,124.,92.),k); c=mix(c,hex(222.,174.,140.),smoothstep(.1,.5,e)*.9); c*=.90+.16*h; c=mix(c,hex(150.,122.,100.),smoothstep(.476-e,.488,max(f.x,f.y))*(1.-smoothstep(.02,.16,e)));`:''}
        c*=.80+.22*a.r+.18*d.r; c*=1.-.12*smoothstep(.52,.72,b.g)*smoothstep(.3,.02,px); c*=1.-.16*smoothstep(.62,.72,b.a*.6+a.g*.4)*smoothstep(.12,.01,px); diffuseColor.rgb=c; }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { vec2 q=vQ.y>.6?vP.xz:vQ.x>.6?vP.zy:vP.xy; float h=texture2D(uGrit,q*.13).g*.42+texture2D(uGrit,q*.55).g*.10; vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); normal=normalize(abs(det)*normal-.11*sign(det)*(dFdx(h)*r1+dFdy(h)*r2)); }`); };
  m.customProgramCacheKey=()=>'steen'+tiles; shadows(m); return m;
}
const slab=(w,h,d,r=.18)=>{ const s=new THREE.Shape(), a=w/2-r, b=d/2-r; s.moveTo(-a,-b); s.lineTo(a,-b); s.lineTo(a,b); s.lineTo(-a,b); s.closePath(); return new THREE.ExtrudeGeometry(s,{ depth:h-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3 }).translate(0,0,-h/2+r).rotateX(Math.PI/2); };
const BAY=34, HALF=3.1;
export function promenade(parent,u) {
  const g=new THREE.Group(), pale=stone(u), add=(geo,m,cast=true)=>{ const q=new THREE.Mesh(geo,m); q.castShadow=cast; q.receiveShadow=true; g.add(q); return q; }, white=[]; parent.add(g);
  add(new THREE.PlaneGeometry(9000,5200).rotateX(-Math.PI/2).translate(0,PAVE,2600-3.2),stone(u,{ tiles:true,color:'#ffffff' }),false); add(new THREE.BoxGeometry(9000,165,3).translate(0,PAVE-82.6,-1.8),pale,false);
  // De middelste zuil met een brede dekplaat; daarop staat het ijsje.
  white.push([slab(HALF*2,1.05,5.2,.16).translate(0,-.525,0)],[slab(HALF*2-.8,.45,4.5,.12).translate(0,-1.25,0)],[new THREE.BoxGeometry(4.8,12.6,3.9).translate(0,-7.8,0)],[slab(6.2,1.5,5,.2).translate(0,PAVE+.75,0)]);
  const posts=[], rails=[]; for (let i=1; i<=26; i++) for (const s of [-1,1]) { posts.push([s*i*BAY,i]); }
  const post=join([slab(6.6,1,5.6).translate(0,-1.4,0),new THREE.BoxGeometry(5,11.6,4).translate(0,-7.6,0),slab(6,1.4,5).translate(0,PAVE+.7,0)].map(q=>[q,'#ffffff'])), o=new THREE.Object3D(), many=(geo,list,pose)=>{ const m=new THREE.InstancedMesh(geo,pale,list.length); list.forEach((q,i)=>{ o.position.set(0,0,0); o.scale.setScalar(1); pose(q); o.updateMatrix(); m.setMatrixAt(i,o.matrix); }); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; g.add(m); return m; };
  many(post,posts,([x])=>o.position.set(x,0,0));
  for (const s of [-1,1]) for (const [y,h,d] of [[-2.55,1.3,4.2],[PAVE+.6,1.2,4]]) rails.push([slab(26*BAY,h,d,.22).translate(s*13*BAY,y,0)]); add(join([...white,...rails].map(([q])=>[q,'#ffffff'])),pale);
  const shape=n=>new THREE.LatheGeometry([[.95,0],[.95,.8],[.55,1.1],[.62,1.5],[1.28,3.2],[1.34,4.2],[1.05,5.8],[.60,7.6],[.52,8.6],[.80,9.0],[.56,9.4],[.95,10],[.95,10.7]].map(([x,y])=>new THREE.Vector2(x,y)),n), near=[], far=[]; for (let i=0; i<26; i++) for (const s of [-1,1]) for (let k=0; k<8; k++) { const x=s*(i*BAY+(i?5:4.8)+k*(BAY-(i?10:9.8))/7); (i<1?near:i<9?far:[]).push(x); }
  many(shape(20),near,x=>o.position.set(x,PAVE+1.1,0)); many(shape(6),far,x=>o.position.set(x,PAVE+1.1,0));
  // Lantaarns langs de balustrade, pijnbomen verderop.
  const lamp=bake((b,{ lathe,rod })=>{ lathe(b,'#234a44',[[2.2,0],[2.2,1.2],[1.1,2.4],[.6,6],[.42,30],[.8,31],[.42,32],[.36,42]],8); for (const s of [-1,1]) { rod(b,'#234a44',[0,39,0],[s*6,42,0],.3); lathe(b,'#fff8e6',[[.9,42.6],[2,43.8],[2.1,45],[1.5,46.4]],8).position.x=s*6; lathe(b,'#234a44',[[1.5,46.4],[1.1,47.4],[.2,48.2],[0,49]],7).position.x=s*6; } lathe(b,'#fff8e6',[[1,43],[2.3,44.4],[2.4,46],[1.6,47.6]],8); lathe(b,'#234a44',[[1.6,47.6],[1.2,48.8],[.2,49.6],[0,50.6]],7); });
  const iron=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5 }), lamps=new THREE.InstancedMesh(lamp,iron,12); for (let i=0; i<12; i++) { o.position.set((i%2?1:-1)*(BAY*2*(i>>1)+BAY*2.5),PAVE,16); o.scale.setScalar(1); o.updateMatrix(); lamps.setMatrixAt(i,o.matrix); } lamps.castShadow=true; lamps.frustumCulled=false; g.add(lamps);
  return g;
}
