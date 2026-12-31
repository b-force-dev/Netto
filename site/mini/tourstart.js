/* De start van een wielerkoers in 1903, bij zonsopgang op een stoffige landweg. Eén fiets leunt tegen de muur van het café;
   de andere hangen met hun zadel aan houten rekken op de weg, elke fiets is één renner. Pet en stofbril hangen klaar aan het stuur.
   Alles in meters, de weg loopt naar -z. Vooraan staan uitgewerkte fietsen, verder weg een plaatje van dezelfde fiets. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { noise } from './anatomy.js';
import { grain } from './macau.js';
import { COATS, portraits, velo } from './velo.js';

const mix=(a,b,k)=>a+(b-a)*k, SUN=V(.66,.33,.68).normalize(), MID=3, TURN=.72, ROW=8, STEP=.70, PITCH=2.5, ROAD=1201, NEAR=9, REAL=33, MOST=9200;
const vec=a=>`vec3(${a.map(v=>v.toFixed(4))})`;
const GLSL=`uniform sampler2D grain; uniform float heap;
  const vec3 SUN=${vec(SUN.toArray())};
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  vec3 misty(vec3 d){ float s=pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(.80,-.60)))*.5+.5,0.,1.),3.); return mix(hex(176.,164.,176.),hex(255.,204.,146.),s); }
  vec3 fogged(vec3 c,vec3 v){ float t=length(v)*(1.-.42*heap); return mix(c,misty(v),1.-exp(-t*.0042-t*t*.0000085)); }`;
// Bergen fietsen bij heel gekke gokken; grond en plaatjes gebruiken dezelfde vorm.
const HEAP=[[-34,-46,17,15],[44,-62,24,24],[-78,-120,40,34],[96,-150,50,44],[60,-235,46,40],[-190,-270,90,74],[200,-330,110,92],[26,-14,8,5.5],[-24,-4,9,7]];
const PILE=`float piled(vec2 p){ if (heap<=0.) return 0.; float h=0.; ${HEAP.map(([x,z,r,h])=>`{ vec2 q=(p-vec2(${x.toFixed(1)},${z.toFixed(1)}))/${r.toFixed(1)}; h+=${h.toFixed(1)}*exp(-dot(q,q)); }`).join(' ')} return h*heap*smoothstep(4.6,34.,abs(p.x-3.)); }`;
const land=(x,z)=>{ const a=Math.abs(x-MID); return 13*smooth(-60,-350,z)-9*smooth(-390,-760,z)+(9*noise(x*.011,1,z*.011)-3.2)*smooth(24,120,a)+.55*(noise(x*.09,2,z*.09)-.5)*smooth(6,14,a)-.16*Math.exp(-((a-4.3)**2)/.35); };
const paint=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; };

/* ---------- lucht met heuvels in de ochtendnevel ---------- */
function sky(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({ side:2,depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; ${GLSL}
      void main(){ vec3 d=normalize(dir); float h=max(d.y,0.), a=atan(d.x,-d.z), s=pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(.80,-.60)))*.5+.5,0.,1.),3.); vec3 c=misty(d);
        c=mix(c,mix(hex(206.,150.,150.),hex(255.,176.,122.),s),smoothstep(.0,.10,h)); c=mix(c,mix(hex(134.,140.,176.),hex(214.,166.,160.),s),smoothstep(.07,.24,h)); c=mix(c,hex(74.,112.,164.),smoothstep(.18,.55,h));
        vec2 q=vec2(a*.55+time*.0007,d.y*2.6); float n=texture2D(grain,q).b*.6+texture2D(grain,q*vec2(2.1,2.9)+.3).b*.4, k=smoothstep(.50,.72,n)*smoothstep(.02,.10,h); c=mix(c,mix(hex(238.,170.,150.),hex(255.,226.,180.),s),k*.75);
        for (int i=0; i<3; i++) { float f=float(i), r=.062-.020*f+.030*(texture2D(grain,vec2(a*(.16+.10*f)+f*.37,.21*f+.1)).b-.5)*(1.+f*.2); c=mix(c,mix(misty(d),mix(hex(112.,116.,146.),hex(74.,92.,96.),f*.5),.42+.12*f),smoothstep(r+.0025,r-.0015,d.y)); c=mix(c,misty(d),.38*smoothstep(r,r-.035,d.y)); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); m.frustumCulled=false; m.renderOrder=-10; parent.add(m); return m;
}

/* ---------- grond ---------- : weg, bermen, korenvelden en de lange schaduwen van de populieren; `flood` is hoe ver de fietsen reiken. */
const TREES=[8.6,-1.9], GAP=7.2, FROM=[-3,-15];
function ground(parent,u) {
  const A=88, B=80, pos=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const v=j/B, z=56-150*v-900*v**3.4, x=MID+Math.sign(i/A*2-1)*Math.abs(i/A*2-1)**1.6*(95+900*v**2); pos.push(x,land(x,z),z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({ roughness:.95 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=`varying vec3 vAt; ${GLSL} ${PILE}\n`+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; transformed.y+=piled(position.xz); vAt.y=transformed.y;');
    s.fragmentShader=`varying vec3 vAt; uniform float flood; uniform vec3 eye; ${GLSL}
      float avenue(float X,float Z){ float t=(X-vAt.x)/SUN.x; if (t<0.||vAt.x>X) return 0.; float z=vAt.z+SUN.z*t, h=SUN.y*t, d=abs(mod(z-(Z),${GAP.toFixed(2)})-${(GAP/2).toFixed(2)}), w=h<1.3?.14:1.25*pow(sin(3.14*clamp((h-1.0)/10.2,0.,1.)),.6); return smoothstep(w+.10+t*.012,w-.10-t*.012,d)*step(z,Z)*smoothstep(11.3,10.,h); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vAt.xz; float t=length(vAt-eye), a=abs(p.x-3.), big=texture2D(grain,p*.031).b, mid=texture2D(grain,p*.13).r, fine=texture2D(grain,p*.71).g, dot1=texture2D(grain,p*2.3).r, fade=smoothstep(70.,10.,t); fine=mix(.5,fine,fade); dot1=mix(.5,dot1,smoothstep(26.,6.,t));
      vec3 dust=mix(hex(176.,148.,112.),hex(226.,202.,160.),mid*.6+fine*.4)*(.80+.40*dot1); float rut=0.; for (int i=0; i<4; i++) { float c=abs(p.x-3.+(texture2D(grain,vec2(p.y*.012,.1+.2*float(i))).b-.5)*1.4-(-2.1+float(i)*1.4)); rut+=smoothstep(.19,.05,c)*(.5+.5*mid); } dust*=1.-.24*min(rut,1.);
      vec3 grass=mix(hex(92.,104.,54.),hex(158.,158.,80.),fine*.6+mid*.4)*(.62+.76*dot1), wheat=mix(hex(196.,146.,66.),hex(238.,196.,108.),fine*.55+big*.45)*(.72+.30*smoothstep(.2,.8,sin(p.x*7.))*fade+.3*dot1), green=mix(hex(116.,132.,70.),hex(164.,168.,92.),big*.6+fine*.4);
      float patchy=texture2D(grain,floor(p*vec2(.021,.013))*.37+.11).b; vec3 field=p.x>3.?mix(wheat,green,step(.55,patchy)*step(40.,a)):mix(green,wheat,step(.50,patchy)*step(26.,a)); vec3 col=mix(grass,field,smoothstep(7.6,8.4,a+fine)); col=mix(dust,col,smoothstep(3.25,3.75,a+(mid-.5)*1.1+(fine-.5)*.5)); col=mix(col,dust*.92,smoothstep(.5,1.6,p.y+fine)*smoothstep(14.,9.,p.y+mid*3.)*smoothstep(13.,10.,a));
      // Een zee van fietsen: rijen donkere frames met glinsterend staal en houten velgen.
      float far=length((p-vec2(3.,-6.))), full=smoothstep(flood,flood*.90-1.,far+(mid-.5)*flood*.12)*step(1.,flood)*smoothstep(3.4,3.7,a); if (full>0.) { vec2 q=p*vec2(1.,.4); float c=texture2D(grain,q*.37).r, e=texture2D(grain,q*.83+.4).g; float w=texture2D(grain,p*.045+.3).r; vec3 b=mix(hex(54.,42.,42.),hex(158.,120.,84.),smoothstep(.34,.66,c*.45+e*.25+w*.3)); b=mix(b,hex(226.,204.,170.),smoothstep(.60,.72,e)*.7); b=mix(b,hex(128.,44.,42.),smoothstep(.64,.70,texture2D(grain,q*.21+.7).r)*.6); b*=.72+.38*smoothstep(-.5,.6,sin(p.y*2.513)); col=mix(col,b,full); }
      float shade=max(avenue(${TREES[0].toFixed(1)},${FROM[0].toFixed(1)}),avenue(${TREES[1].toFixed(1)},${FROM[1].toFixed(1)}))*(1.-smoothstep(150.,40.,-vAt.z)*0.); shade*=.58+.42*smoothstep(.3,.5,mid*.5+fine*.5); diffuseColor.rgb=col*mix(vec3(1.),vec3(.44,.46,.62),shade);`).replace('#include <opaque_fragment>','outgoingLight=fogged(outgoingLight,vAt-eye);\n#include <opaque_fragment>'); };
  const mesh=new THREE.Mesh(g,m); mesh.receiveShadow=true; mesh.frustumCulled=false; parent.add(mesh); return mesh;
}

/* ---------- plaatjes die rechtop staan ---------- : bomen, koren en verre fietsen. */
function cards(parent,u,map,list,{ w,h,low=0,tiles=1,sway=0,shadow=false,follow=false,side=0 }) {
  const g=new THREE.PlaneGeometry(w,h).translate(0,h/2+low,0), at=new Float32Array(list.length*4), tint=new Float32Array(list.length*3); list.forEach(([x,y,z,s=1,k=0,t=1,tw=0],i)=>{ at.set([x,y,z,s],i*4); tint.set([k,t,tw],i*3); });
  const b=new THREE.InstancedBufferGeometry(); b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,3)); b.instanceCount=list.length;
  const grow={ value:1 }, m=new THREE.ShaderMaterial({ side:2,transparent:shadow,depthWrite:!shadow,alphaToCoverage:!shadow,...(shadow?{}:{ blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor }),polygonOffset:shadow,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{ ...u,map:{ value:map },grow },
    vertexShader:`attribute vec4 at; attribute vec3 tint; varying vec2 q; varying float lit; varying vec3 v; uniform float time, grow; uniform vec3 eye; ${GLSL} ${PILE}
      void main(){ q=vec2((uv.x+tint.x)/${tiles.toFixed(1)},uv.y); lit=tint.y; vec3 p=position*vec3(at.w,at.w*grow,at.w); ${sway?`p.x+=${sway.toFixed(3)}*uv.y*uv.y*sin(time*.9+at.z*.3+at.x);`:''} ${shadow?`p=vec3(p.x-max(p.y,0.)*SUN.x/SUN.y,.02,-max(p.y,0.)*SUN.z/SUN.y);`:''} float c=cos(tint.z), s=sin(tint.z); p.xz=mat2(c,-s,s,c)*p.xz; p+=at.xyz; ${follow?'p.y+=piled(at.xz);':''} v=p-eye; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader:shadow?`varying vec2 q; varying vec3 v; uniform sampler2D map; void main(){ float a=texture2D(map,q,.8).a; gl_FragColor=vec4(.06,.035,.06,a*.62*exp(-length(v)*.006)); }`:`varying vec2 q; varying float lit; varying vec3 v; uniform sampler2D map; ${GLSL} void main(){ vec4 c=texture2D(map,q,-.5); float a=smoothstep(.12,.62,c.a*(1.+.012*length(v))); if (a<.06) discard; gl_FragColor=vec4(fogged(c.rgb/max(c.a,.001)*c.a*lit/max(c.a,.35),v),a);
      #include <colorspace_fragment>
    }` });
  const o=new THREE.Mesh(b,m); o.frustumCulled=false; parent.add(o); if (shadow) o.renderOrder=1; return { mesh:o,grow,show(n) { b.instanceCount=n; o.visible=n>0; } };
}
// Twee slanke populieren, blad voor blad, met de zon van rechts.
const poplars=()=>paint(364,728,x=>{ const H=1024; x.scale(364/512,728/1024); for (let k=0; k<2; k++) { const X=128+256*k, w=u=>86*Math.sin(Math.PI*clamp(u*.97+.03))**.62*(1-.25*u)*(1+.22*Math.sin(u*19+k*2)+.12*Math.sin(u*43+k)); x.strokeStyle='#4c3d36'; x.lineWidth=13; x.beginPath(); x.moveTo(X,H); x.lineTo(X+3,H*.70); x.stroke();
  for (let i=0; i<7600; i++) { const u=rnd(i*3+k*7), r=(rnd(i*5+k)+rnd(i*11+k)-1), y=H*.90-u*H*.88, px=X+r*w(u), front=i/7600, lit=clamp(.40+.55*r+.35*(rnd(i*13)-.5)+.20*Math.sin(u*31+r*4+k)), c=[mix(38,206,lit*(.35+.65*front)),mix(54,186,lit*(.35+.65*front)),mix(46,84,lit*front)]; x.fillStyle=`rgb(${c.map(Math.round)})`; x.globalAlpha=.9; x.beginPath(); x.ellipse(px,y,3.4+2.6*rnd(i*17),1.7+1.6*rnd(i*19),-1.2+r*1.1+.8*(rnd(i*23)-.5),0,tau); x.fill(); } } });
const corn=()=>paint(512,128,(x,W,H)=>{ for (let i=0; i<900; i++) { const a=W*rnd(i*7+1), h=40+72*rnd(i*3)**.7*(.75+.25*Math.sin(a/W*tau*2+1)), l=20*(rnd(i*5)-.5), f=i/900; x.strokeStyle=`rgb(${[mix(110,236,f),mix(78,184,f),mix(38,96,f)].map(Math.round)})`; x.lineWidth=1.7; x.beginPath(); x.moveTo(a,H); x.quadraticCurveTo(a,H-h*.6,a+l,H-h); x.stroke(); x.lineWidth=3.6; x.beginPath(); x.moveTo(a+l*.9,H-h+2); x.lineTo(a+l*1.35,H-h-11); x.stroke(); } });

/* ---------- café ---------- : gevel naar de kijker, x van -8.4 tot -0.9; pleister boven, natuursteen waar het eraf is. */
const G=[-8.5,-.9], C=(G[0]+G[1])/2, EAVE=3.25, TOP=6.5, BACK=-9.5;
function walls() {
  const s=new THREE.Shape(); s.moveTo(G[0],0); s.lineTo(G[1],0); s.lineTo(G[1],EAVE); s.lineTo(C,TOP); s.lineTo(G[0],EAVE); s.closePath(); const h=new THREE.Path(); h.moveTo(-5.05,1.0); h.lineTo(-3.95,1.0); h.lineTo(-3.95,2.45); h.lineTo(-5.05,2.45); h.closePath(); s.holes.push(h); const a=new THREE.Path(); a.absellipse(C,5.0,.26,.26,0,tau); s.holes.push(a);
  return join([[new THREE.ExtrudeGeometry(s,{ depth:.34,bevelEnabled:false }).translate(0,0,-.34),'#ffffff'],[new THREE.BoxGeometry(.34,EAVE,-BACK).translate(G[1]-.17,EAVE/2,BACK/2),'#ffffff'],[new THREE.BoxGeometry(.34,EAVE,-BACK).translate(G[0]+.17,EAVE/2,BACK/2),'#ffffff']]);
}
function plaster(u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.92 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt, vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vN=normal;');
    s.fragmentShader=`varying vec3 vAt, vN; uniform vec3 eye; ${GLSL}
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float rough1(vec2 p){ return texture2D(grain,p*.43).r*.5+texture2D(grain,p*1.7).g*.32+texture2D(grain,p*6.3).r*.18; }
      vec4 stones(vec2 p){ p+=(texture2D(grain,p*.35).rg-.5)*.11; float r=floor(p.y/.21), o=hh(vec2(r,3.)); vec2 c=vec2(p.x/(.34+.16*o)+o*7.,p.y/.21), f=fract(c), i=vec2(floor(c.x),r); vec2 e=min(f,1.-f)*vec2(.42,.21); return vec4(smoothstep(.006,.034,min(e.x,e.y)+(texture2D(grain,p*1.9).r-.5)*.022),hh(i),hh(i+9.),0.); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=abs(vN.x)>.5?vec2(vAt.z,vAt.y):vAt.xy; float n=rough1(p), big=texture2D(grain,p*.10+.2).b; vec4 st=stones(p); float corner=abs(vN.x)>.5?-vAt.z:min(${G[1].toFixed(2)}-vAt.x,vAt.x-(${G[0].toFixed(2)})); float bare=smoothstep(.02,-.04,p.y-.42-1.35*smoothstep(.46,.72,big+.12*(n-.5))+.30*(n-.5)); bare=max(bare,smoothstep(.02,-.03,corner-.30-.16*step(.5,fract(p.y/.84))-.25*(n-.5)));
      vec3 lime=mix(hex(206.,170.,124.),hex(242.,218.,176.),n*.75+big*.35)*(.80+.34*texture2D(grain,p*2.9).g); lime=mix(lime,hex(164.,134.,110.),.42*smoothstep(1.3,.0,p.y)*smoothstep(.35,.6,n)); lime*=1.-.30*smoothstep(.50,.62,texture2D(grain,vec2(p.x*.9,p.y*.05)).r)*smoothstep(1.6,3.4,p.y);
      vec3 rock=mix(mix(hex(150.,124.,100.),hex(206.,180.,142.),st.y),hex(128.,116.,116.),step(.78,st.z)*.7)*(.72+.5*texture2D(grain,p*1.3).r); rock=mix(hex(120.,98.,78.),rock,st.x); float high=mix(.030+.012*n,.020*st.x+.010*n,bare); diffuseColor.rgb=mix(lime,rock,bare);`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n { vec3 X=dFdx(-vViewPosition), Y=dFdy(-vViewPosition), a=cross(Y,normal), b=cross(normal,X); float det=dot(X,a), k=smoothstep(30.,8.,length(vAt-eye)); vec3 gr=sign(det)*(dFdx(high)*a+dFdy(high)*b)*.8*k; normal=normalize(abs(det)*normal-gr); }').replace('#include <opaque_fragment>','outgoingLight=fogged(outgoingLight,vAt-eye);\n#include <opaque_fragment>'); }; return m;
}
const tiles=()=>{ const L=[], cols=['#a4553a','#b9674a','#8f4a38','#c07c56'], across=1+Math.round((TOP-EAVE+.7)*1.0); for (const s of [-1,1]) { const w=(G[1]-G[0])/2+.42, slope=Math.atan2(TOP-EAVE,(G[1]-G[0])/2), len=w/Math.cos(slope), nx=11, nz=68, pos=[], col=[], idx=[], c=new THREE.Color(); for (let i=0; i<=nx*2+1; i++) for (let j=0; j<=nz; j++) { const r=i>>1, q=(i%2?r+1:r)/(nx+1), z=.42+(BACK-.84)*j/nz, up=i%2?.0:.05, wave=.045*Math.cos(j*Math.PI/2); const X=q*w; pos.push(C+s*X,TOP+.20-X*Math.tan(slope)+up+wave,z); c.set(cols[Math.floor(4*rnd(r*31+Math.floor(j/4)*7+s))]).multiplyScalar((i%2?.72:1.05)*(.82+.18*Math.cos(j*Math.PI/2))); col.push(c.r,c.g,c.b); if (i<nx*2+1&&j<nz) { const p=i*(nz+1)+j; s>0?idx.push(p,p+nz+1,p+1,p+1,p+nz+1,p+nz+2):idx.push(p,p+1,p+nz+1,p+1,p+nz+2,p+nz+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,null]); } return L; };
const inn=()=>bake((g,{ box,rod,curve,group,disc,ball })=>{
  // Raam met luiken, steen eronder; daarboven een houten balk.
  box(g,'#b9a588',-4.5,.95,.05,1.36,.12,.30,.02); box(g,'#6b4a33',-4.5,2.54,.02,1.5,.20,.12); const w=group(g,-4.5,1.725,-.14); for (const s of [-1,1]) { box(w,'#e9ddc4',s*.51,0,0,.08,1.45,.09); box(w,'#e9ddc4',0,s*.68,0,1.1,.09,.09); } box(w,'#e9ddc4',0,0,.01,.07,1.4,.07); for (const y of [-.24,.24]) box(w,'#e9ddc4',0,y,.01,1.0,.04,.05);
  for (const s of [-1,1]) { const l=group(g,-4.5+s*.86,1.725,.05); l.rotation.y=-s*.10; for (const x of [-.24,.24]) box(l,'#51798a',x,0,0,.07,1.46,.05); for (const y of [-.69,0,.69]) box(l,'#51798a',0,y,0,.52,.09,.05); for (let i=0; i<18; i++) { const y=-.62+i*.073; if (Math.abs(y)<.05) continue; const q=box(l,i%3?'#5f8a99':'#4a7080',0,y,0,.43,.058,.014); q.rotation.x=.6; } }
  // Randplanken, ventilatiegat, goot en schoorsteen.
  const slope=Math.atan2(TOP-EAVE,(G[1]-G[0])/2); for (const s of [-1,1]) { const L=(G[1]-G[0])/2/Math.cos(slope)+.5, m=box(g,'#6d4c36',C+s*(L/2)*Math.cos(slope),TOP+.10-(L/2)*Math.sin(slope),.36,L,.20,.06); m.rotation.z=-s*slope; }
  box(g,'#b98a6a',C-1.2,TOP+.35,-3,.75,1.5,.6); box(g,'#8d5e48',C-1.2,TOP+1.12,-3,.88,.12,.73); for (const x of [-.18,.18]) disc(g,'#a4553a',C-1.2+x,TOP+1.32,-3,.10,.30,.085,14);
  // Deur en raam aan de wegkant.
  box(g,'#51798a',G[1]+.02,1.08,-3.2,.08,2.16,1.05); for (const z of [-5.6,-7.6]) { box(g,'#e9ddc4',G[1]+.02,1.75,z,.08,1.3,.95); for (const s of [-1,1]) box(g,'#51798a',G[1]+.04,1.75,z+s*.78,.05,1.34,.5); }
  // Lantaarn aan een smeedijzeren arm.
  const iron='#2c2a2e', x=-.98; curve(g,iron,[[x-.40,2.72,.0],[x-.40,2.74,.20],[x-.40,2.70,.42],[x-.40,2.60,.46]],.016); rod(g,iron,[x-.40,2.45,.02],[x-.40,2.70,.34],.011); { const v=disc(g,'#4a3a30',C,5.0,-.16,.27,.04,.27,24); v.rotation.x=Math.PI/2; for (const q of [-.10,0,.10]) box(g,'#6d4c36',C,5.0+q,-.10,.5,.03,.03); } shine(disc(g,iron,x-.40,2.56,.46,.135,.09,.03,6),.5); shine(disc(g,iron,x-.40,2.21,.46,.075,.03,.085,6),.5); for (let i=0; i<6; i++) { const a=i/6*tau; rod(g,iron,[x-.40+Math.sin(a)*.082,2.22,.46+Math.cos(a)*.082],[x-.40+Math.sin(a)*.125,2.52,.46+Math.cos(a)*.125],.007); }
  // Regenton en een bank onder het raam.
  const ton=[-6.55,.0,.55]; for (let i=0; i<18; i++) { const a=i/18*tau; curve(g,i%2?'#8a6242':'#7b5538',[0,.25,.5,.75,1].map(q=>{ const r=.27+.055*Math.sin(q*Math.PI); return [ton[0]+Math.sin(a)*r,.02+q*.86,ton[2]+Math.cos(a)*r]; }),.049); } for (const y of [.14,.33,.60,.78]) { const r=.31+.05*Math.sin(y/.88*Math.PI); shine(disc(g,'#4a4446',ton[0],y,ton[2],r,.045,r,30),.4); } disc(g,'#3e4b52',ton[0],.84,ton[2],.27,.02,.27,24);
  box(g,'#8d6a4a',-4.5,.46,.36,1.7,.055,.30,.012); for (const s of [-1,1]) box(g,'#75563b',-4.5+s*.68,.22,.36,.07,.44,.25);
  // Stoep van versleten stenen.
  for (let i=0; i<30; i++) box(g,['#b3a288','#a4937c','#c0b093','#968773'][Math.floor(4*rnd(i*7))],G[0]+.2+(i%15)*.52+.05*rnd(i),.015+.012*rnd(i*3),.24+.46*Math.floor(i/15)+.02*rnd(i*5),.49,.07,.43);
},tiles());
const word=()=>paint(1024,256,(x,W,H)=>{ x.fillStyle='#3c4d63'; x.textAlign='center'; x.textBaseline='middle'; x.font='700 214px Georgia,"Times New Roman",serif'; x.fillText('C A F É',W/2,H*.56); x.globalCompositeOperation='destination-out'; for (let i=0; i<900; i++) { x.globalAlpha=.25+.5*rnd(i*3); x.beginPath(); x.ellipse(W*rnd(i*5),H*rnd(i*7),2+7*rnd(i*11)**3,1+4*rnd(i*13)**2,rnd(i)*3,0,tau); x.fill(); } });
const cloth=()=>paint(1024,160,(x,W,H)=>{ x.fillStyle='#efe3c6'; x.fillRect(0,0,W,H); for (let i=0; i<260; i++) { x.globalAlpha=.10; x.fillStyle=i%2?'#c9b48a':'#fffaf0'; x.fillRect(W*rnd(i*3),0,3+20*rnd(i*5),H); } x.globalAlpha=1; x.fillStyle='#a5372f'; x.fillRect(0,8,W,9); x.fillRect(0,H-17,W,9); x.textAlign='center'; x.textBaseline='middle'; x.font='700 112px Georgia,"Times New Roman",serif'; x.fillText('S  T  A  R  T',W/2,H*.545); });

/* ---------- plaatsen ---------- : eerst de muur, dan rij na rij op de weg, daarna de velden rondom. */
function places() {
  const L=[[-2.18,.052,.37]]; for (let i=0; i<ROAD-1; i++) { const r=Math.floor(i/ROW), k=i%ROW, z=-3.9-r*PITCH; L.push([.55+k*STEP+.05*(rnd(i*3)-.5),land(MID,z),z]); }
  const F=[]; for (let r=-90; r<=17; r++) for (let k=0; k<220; k++) { const z=-3.9+r*PITCH+.3*(rnd(k*7+r)-.5), x=-93+k*.88+.16*(rnd(k*3+r*5)-.5), a=Math.abs(x-MID); if (a<4.3&&z<1.5||a<1.2&&z>0||x<-.2&&x>-9.4&&z<2.3&&z>-10.6||Math.abs(x-TREES[0])<.5||Math.abs(x-TREES[1])<.5&&z<-12) continue; const d=Math.hypot(x-MID,z+6)*(1+.13*(noise(x*.05,3,z*.05)-.5)); if (d<62) F.push([x,land(x,z),z,d]); }
  F.sort((a,b)=>a[3]-b[3]); return L.concat(F.slice(0,MOST-ROAD).map(f=>f.slice(0,3)));
}
// Rekken: een ronde balk op twee schragen; elke fiets hangt met zijn zadel over de balk.
const beam=()=>new THREE.CylinderGeometry(.027,.027,1,9).rotateZ(Math.PI/2).translate(.5,0,0);
const horse=()=>join([-1,1].map(s=>[new THREE.CylinderGeometry(.021,.026,1.02,7).rotateX(-s*.30).translate(0,.485,s*.15),'#8a6545']).concat([[new THREE.BoxGeometry(.03,.05,.36).translate(0,.36,0),'#7a573a']]));

let shapes;
export function tour(root,kit) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  shapes??=(()=>{ const near=COATS.map(c=>velo(c,1)), low=COATS.map(c=>velo(c,2)); return { near,low,atlas:portraits(low,TURN,.12,SUN),grain:grain(),walls:walls(),inn:inn(),word:word(),cloth:cloth(),poplar:poplars(),corn:corn(),spots:places(),beam:beam(),horse:horse() }; })();
  const S=shapes, spots=S.spots, u={ grain:{ value:S.grain },time:{ value:0 },flood:{ value:0 },heap:{ value:0 },eye:{ value:V() } }, world=group(root), skin=matte({ roughness:.66 });
  const hemi=new THREE.HemisphereLight('#c3cfee','#8d7354',1.55), sun=new THREE.DirectionalLight('#ffc98c',4.3), lamp=new THREE.PointLight('#ffa64d',2.2,4.5,1.8); scene.add(hemi); world.add(sun,sun.target,lamp); sun.target.position.set(-2.4,1.4,-1.6); sun.position.copy(sun.target.position).addScaledVector(SUN,20);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=2.5; Object.assign(sun.shadow.camera,{ left:-6.5,right:7,top:6,bottom:-4,near:1,far:40 }); sun.shadow.autoUpdate=false;
  let renderer; const back=new THREE.Matrix4(); scene.onBeforeRender=(r,s,cam)=>{ if (!renderer) { renderer=r; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } if (cam.far<2600) { cam.far=2600; cam.updateProjectionMatrix(); } u.eye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(back.copy(world.matrixWorld).invert()); };
  sky(root,u); ground(world,u);
  const house=mesh(world,S.walls,plaster(u)), trim=mesh(world,S.inn,skin); for (const o of [house,trim]) o.castShadow=o.receiveShadow=true; const flame=new THREE.MeshBasicMaterial({ color:'#ffcf7d' }); mesh(world,join([[new THREE.CylinderGeometry(.10,.068,.28,6).translate(-1.38,2.37,.46),'#ffffff'],[new THREE.PlaneGeometry(1.1,1.4).translate(-4.5,1.725,-.2),'#ffffff']]),flame); lamp.position.set(-1.38,2.36,.62);
  const sign=mesh(world,new THREE.PlaneGeometry(3.0,.75),new THREE.MeshStandardMaterial({ map:S.word,transparent:true,roughness:.95,opacity:.86,polygonOffset:true,polygonOffsetFactor:-1 }),-2.72,3.02,.006); sign.receiveShadow=true; sign.scale.setScalar(.80);

  /* ---------- startdoek over de weg ---------- */
  const poles=bake((g,{ rod,box })=>{ for (const x of [-.55,6.65]) { rod(g,'#80603f',[x,-.1,-2.7],[x,4.25,-2.7],.055); box(g,'#a5372f',x,4.27,-2.7,.15,.07,.15,.02); rod(g,'#a08a68',[x,3.9,-2.7],[x+(x>0?1.2:-.02),0,x>0?-2.2:-4.4],.008); } }); const pole=mesh(world,poles,skin); pole.castShadow=true;
  const sheet=new THREE.PlaneGeometry(7.05,.92,36,5); { const p=sheet.attributes.position; for (let i=0; i<p.count; i++) p.setY(i,p.getY(i)-.20*(1-(p.getX(i)/3.52)**2)); sheet.computeVertexNormals(); } const linen=new THREE.MeshStandardMaterial({ map:S.cloth,side:2,roughness:.9 }); linen.onBeforeCompile=s=>{ s.uniforms.time=u.time; s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n { float e=1.-pow(abs(position.x)/3.52,4.); transformed.z+=e*(.07*sin(position.x*2.1+time*1.3)+.05*sin(position.x*4.7-time*1.9+position.y*2.)); }'); }; const banner=mesh(world,sheet,linen,3.05,3.68,-2.7); banner.castShadow=false;

  /* ---------- bomen en koren ---------- */
  const trees=[]; TREES.forEach((x,s)=>{ for (let i=0; i<44; i++) { const z=FROM[s]-GAP/2-i*GAP; trees.push([x+.3*(rnd(i*3+s)-.5),land(x,z)-.05,z,.92+.18*rnd(i*7+s),(i+s)%2,.92+.16*rnd(i*5)]); } }); trees.sort((a,b)=>b[2]-a[2]); cards(world,u,S.poplar,trees,{ w:3.9,h:11.6,tiles:2,sway:.16 });
  const stalks=[]; for (let r=0; r<16; r++) for (let k=0; k<22; k++) { const z=6-r*(1.0+r*.16), x=11.2+k*1.9+.4*rnd(r*7+k); stalks.push([x,land(x,z)-.05,z,.95+.2*rnd(k*3+r),rnd(k*5+r*3)*0,.85+.25*rnd(k+r*9)]); } const wheat=cards(world,u,S.corn,stalks,{ w:2.6,h:.95,sway:.05 });

  /* ---------- fietsen ---------- */
  const coat=i=>i?[1,2,3,0,2,1,3,1,2,0,3][(i*3+Math.floor(i/ROW))%11]:0, o=new THREE.Object3D(), hero=group(world,...spots[0]); hero.rotation.x=-.135; const first=mesh(hero,S.near[1],skin); first.rotation.y=Math.PI/2; first.castShadow=first.receiveShadow=true;
  const sets=[]; for (const [geos,a,b] of [[S.near,1,NEAR],[S.low,NEAR,REAL]]) geos.forEach((g,k)=>{ const own=[]; for (let i=a; i<b; i++) if (coat(i)===k) own.push(i); if (!own.length) return; const m=new THREE.InstancedMesh(g,skin,own.length); own.forEach((i,j)=>{ o.position.set(...spots[i]); o.rotation.set(0,TURN+.05*(rnd(i*11)-.5),0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(j,o.matrix); }); m.frustumCulled=false; m.receiveShadow=true; world.add(m); sets.push({ m,own }); });
  const look=i=>[...spots[i],1,coat(i),.90+.2*rnd(i*13)], many=cards(world,u,S.atlas,Array.from({ length:spots.length-REAL },(_,i)=>look(i+REAL)),{ w:1/.52,h:1/.72,low:-.1/.72,tiles:4,follow:true });
  const under=cards(world,u,S.atlas,Array.from({ length:Math.min(spots.length,ROAD+2400)-1 },(_,i)=>look(i+1)),{ w:1/.52,h:1/.72,low:-.1/.72,tiles:4,shadow:true });
  // Op de bergen liggen losse fietsen kriskras.
  const loose=[]; for (let i=0; i<2600; i++) { const h=HEAP[i%HEAP.length], a=rnd(i*3+1)*tau, r=h[2]*1.7*Math.sqrt(rnd(i*7+2)), x=h[0]+Math.cos(a)*r, z=h[1]+Math.sin(a)*r; if (Math.abs(x-MID)<5||x<0&&x>-9.4&&z<2.3&&z>-10.6) continue; loose.push([x,land(x,z)-.1,z,1+.5*rnd(i*5)+Math.max(0,-z)*.004,Math.floor(4*rnd(i*9)),.85+.3*rnd(i*11),(rnd(i*13)-.5)*1.6]); } for (const [x,y,z,k,w] of [[C-1.2,TOP+1.42,-2.95,1,.1],[C+.1,TOP+.28,-.75,0,0],[C,TOP+.28,-5.2,3,.2],[C+.1,TOP+.28,-7.1,2,-.2],[-2.5,4.95,-1.6,2,-.1],[-3.0,5.3,-4.4,1,.1],[-1.8,4.35,-6.2,3,0]]) loose.push([x,y,z,1,k,1,w]); const piles=cards(world,u,S.atlas,loose,{ w:1/.52,h:1/.72,low:-.1/.72,tiles:4,follow:true });
  const rows=Math.ceil((ROAD-1)/ROW), wood=new THREE.MeshStandardMaterial({ color:'#94704c',roughness:.8 }), bars=new THREE.InstancedMesh(S.beam,wood,rows), legs=new THREE.InstancedMesh(S.horse,skin,rows*2); for (const m of [bars,legs]) { m.frustumCulled=false; world.add(m); }
  // De balk ligt net achter de zadelpen; hij groeit mee met het aantal fietsen in de rij.
  const rack=m=>{ const n=Math.min(rows,Math.ceil((m-1)/ROW)); bars.count=n; legs.count=n*2; bars.visible=legs.visible=n>0; for (let r=0; r<n; r++) { const inRow=Math.min(ROW,m-1-r*ROW), z=-3.9-r*PITCH-.285*Math.cos(TURN), x=.55-.285*Math.sin(TURN)-.42, w=(inRow-1)*STEP+.86, y=land(MID,z); o.rotation.set(0,0,0); o.position.set(x,y+.885,z); o.scale.set(w,1,1); o.updateMatrix(); bars.setMatrixAt(r,o.matrix); o.scale.setScalar(1); for (const e of [0,1]) { o.position.set(x+.05+e*(w-.10),y,z); o.updateMatrix(); legs.setMatrixAt(r*2+e,o.matrix); } } bars.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true; };

  const L=V(0,0,0), A=V(); let want=0, now=0, near=1, begin=true, idle=true, shown=-1, glow, spot='';
  return {
    height:5.6,width:6.3,dir:[.05,.11,1],look:[0,0,0],halo:'#ffcf9a',
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false; u.time.value=t;
      now+=(want-now)*(begin?1:glide(dt,4.5)); if (Math.abs(want-now)<.0015) now=want; const close=idle?1:0; near+=(close-near)*(begin?1:glide(dt,3.2)); if (Math.abs(close-near)<.002) near=close; begin=false;
      const n=now===want?Math.round(10**now):10**now, m=Math.max(1,Math.min(spots.length,Math.round(n))), p=clamp((now-.2)/6.2);
      if (m!==shown) { shown=m; for (const { m:b,own } of sets) { let c=0; while (c<own.length&&own[c]<m) c++; b.count=c; b.visible=c>0; } many.show(Math.max(0,m-REAL)); under.show(Math.min(m,ROAD+2400)-1); rack(Math.min(m,ROAD)); }
      u.flood.value=n>MOST*.9?Math.sqrt(n*2/Math.PI)*.9:0; u.heap.value=smooth(5,8.6,now); piles.show(n>1e5?loose.length:0); wheat.grow.value=1-smooth(3.05,3.5,now); wheat.mesh.visible=wheat.grow.value>.02;
      // Hoe meer fietsen, hoe hoger en verder terug we staan.
      A.set(mix(-.35,2.4,Math.min(1,p*2.2)),1.55+13*p**1.35,-.3+27*p**1.55); const k=near*near*(3-2*near), z=mix(.88,2.15,k); A.lerp(V(-2.10,.76,.35),k); world.scale.setScalar(z); world.position.copy(L).addScaledVector(A,-z);
      lamp.intensity=(2.2+.25*Math.sin(t*7.3)*Math.sin(t*3.1))*z*z; lamp.distance=4.5*z; const id=world.position.toArray().map(v=>v.toFixed(3)).join()+z; if (id!==spot) { spot=id; Object.assign(sun.shadow.camera,{ left:-6.5*z,right:7*z,top:6*z,bottom:-4*z,far:40*z }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.needsUpdate=true; }
    },
  };
}
