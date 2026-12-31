/* Een kustsequoia op een open plek in het bos. Hoe hoger de gok, hoe hoger de boom en hoe kleiner alles eromheen:
   de varens, de gewone bomen, de wolken en ten slotte de lucht zelf. De buren zijn gewone bomen van twintig tot dertig meter. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { blot, blotTexture } from '../studio.js';
import { noise } from '../clay.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { ground, mood } from './growth.js';
import { farGlow } from './backdrop.js';

const FLOOR=-3.35, FULL=6.75, IDLE=24, WOODS=1500, SPRAYS=1900, GOLD=2.399963;
const thick=y=>.026*(1-y)**.85+.0012+.016*Math.exp(-y*38)+.007*Math.exp(-y*9);

/* ---------- de sequoia, één hoog ---------- */
function trunk() {
  const rows=70, sides=40, pos=[], idx=[];
  for (let j=0; j<=rows; j++) for (let i=0; i<=sides; i++) {
    const y=(j/rows)**1.7, a=i%sides/sides*tau, foot=Math.exp(-y*26);
    const r=thick(y)*(1+foot*.2*Math.sin(a*5+1)+foot*.12*Math.sin(a*3+4)+.05*Math.sin(a*9+y*7)*(1-y));
    pos.push(Math.sin(a)*r+.004*Math.sin(y*9)*y,y,Math.cos(a)*r);
    if (j<rows&&i<sides) { const p=j*(sides+1)+i; idx.push(p,p+1,p+sides+1,p+1,p+sides+2,p+sides+1); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Eén hangende tak vol naalden: smalle veren die naar buiten en naar beneden buigen.
function spray() {
  const pos=[], rgb=[], c=new THREE.Color(), leaf=(a,b,w,tone)=>{ const n=[b[2]-a[2],0,a[0]-b[0]], l=Math.hypot(...n)||1, m=a.map((v,i)=>v+(b[i]-v)*.42); const p=m.map((v,i)=>v+n[i]/l*w), q=m.map((v,i)=>v-n[i]/l*w); for (const [t,s] of [[a,.55],[p,.85],[b,1.15],[a,.55],[b,1.15],[q,.7]]) { pos.push(...t); c.set('#ffffff').multiplyScalar(s*tone); rgb.push(c.r,c.g,c.b); } };
  const at=u=>[0,.1*Math.sin(u*2.2)-.42*u*u,u];
  leaf(at(0),at(1),.05,.9);
  for (let i=0; i<7; i++) { const u=.14+i*.12, a=at(u), l=.46*(1-.55*u); for (const s of [-1,1]) leaf(a,[s*l*(.9+.2*rnd(i)),a[1]-.13-.12*rnd(i*3+s),a[2]+l*.62],.07,.85+.3*rnd(i*5+s)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); return g;
}
// Een gewone spar voor het bos eromheen: ruwe kransen die steeds smaller worden.
function spruce() {
  const pos=[], rgb=[], c=new THREE.Color(), put=(p,t)=>{ pos.push(...p); c.set(t); rgb.push(c.r,c.g,c.b); }, L=11, N=11;
  for (let i=0; i<5; i++) { const a=i*tau/5, b=a+tau/5, P=(q,y,r)=>[Math.sin(q)*r,y,Math.cos(q)*r]; for (const p of [P(a,0,.017),P(b,0,.017),P(b,.3,.012),P(a,0,.017),P(b,.3,.012),P(a,.3,.012)]) put(p,'#4a3428'); }
  for (let j=0; j<L; j++) { const y=.17+.75*j/(L-1), R=.165*(1-(j/L)**1.25)+.012, top=Math.min(1,y+.15); for (let i=0; i<N; i++) { const tip=k=>{ const a=(k%N+.5*(j%2))*tau/N, r=R*(.72+.5*rnd(k%N*3+j*17)); return [Math.sin(a)*r,y-.022-.03*rnd(k%N+j*7),Math.cos(a)*r]; }, mid=(()=>{ const a=(i+.5+.5*(j%2))*tau/N, r=R*.5; return [Math.sin(a)*r,y+.02,Math.cos(a)*r]; })(); put([0,top,0],'#3c6b50'); put(tip(i),'#7fae7c'); put(mid,'#2b5344'); put([0,top,0],'#3c6b50'); put(mid,'#2b5344'); put(tip(i+1),'#7fae7c'); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.computeVertexNormals();
  // Zacht licht: de kransen wijzen naar buiten en omhoog.
  const n=g.attributes.normal, p=g.attributes.position; for (let i=0; i<n.count; i++) { const x=p.getX(i), z=p.getZ(i), l=Math.hypot(x,z)+.02; n.setXYZ(i,x/l*.8,.6,z/l*.8); }
  return g;
}
function fern() {
  const pos=[], rgb=[], c=new THREE.Color(), nor=[];
  for (let f=0; f<9; f++) { const a=f*GOLD, l=.75+.4*rnd(f), S=Math.sin(a), C=Math.cos(a), at=(u,s)=>{ const w=s*.13*Math.sin(Math.min(1,u*1.15+.08)*Math.PI)**.8; return [S*u*l+C*w,.95*l*Math.sin(u*2.35)*.62,C*u*l-S*w]; };
    for (let i=0; i<5; i++) { const u=i/5, v=(i+1)/5; for (const s of [-1,1]) for (const [p,t] of [[at(u,0),.6],[at(u,s),1.1],[at(v,s*.4),1.15],[at(u,0),.6],[at(v,s*.4),1.15],[at(v,0),.7]]) { pos.push(...p); c.set('#5f9a4c').multiplyScalar(t*(.6+.5*u)); rgb.push(c.r,c.g,c.b); nor.push(S*.4,.9,C*.4); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); return g;
}
const NOISE=`float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }\n`;
const time={ value:0 };
// De top wiegt een beetje, de voet staat stil. axis: normalen vanaf de stam, zodat de kroon één zachte vorm wordt.
function living(options,{ bark=false,axis=false }={}) {
  const m=new THREE.MeshStandardMaterial({ roughness:.86,...options });
  m.onBeforeCompile=sh=>{
    sh.uniforms.time=time;
    sh.vertexShader='uniform float time; varying vec3 vAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;')
      .replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
        #endif
        ${axis?'vNormal=normalize(normalMatrix*normalize(vec3(mvPosition.x*13.,.42+.5*fract(mvPosition.y*31.),mvPosition.z*13.)));':''}
        mvPosition.xz+=vec2(sin(time*.7),cos(time*.53)*.6)*mvPosition.y*mvPosition.y*.0045${axis?'+vec2(sin(time*1.7+mvPosition.y*60.),cos(time*1.3+mvPosition.x*70.))*.0007':''};
        mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    sh.fragmentShader='varying vec3 vAt;\n'+(bark?NOISE:'')+sh.fragmentShader;
    if (options.side) sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    // Bij heel smalle vlakjes schiet de kleur aan de rand door; begrens hem.
    if (options.vertexColors) sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=clamp(diffuseColor.rgb,vec3(.012,.05,.035),vec3(.75));');
    // Roodbruine bast met diepe groeven die langs de stam omhoog lopen.
    if (bark) sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float a=atan(vAt.x,vAt.z), y=vAt.y, w=vn(vec2(a*3.,y*14.))*1.3; float f=vn(vec2(a*7.+w,y*11.))*.6+vn(vec2(a*17.+w*2.,y*34.))*.4, deep=smoothstep(.52,.3,f);
      diffuseColor.rgb=mix(mix(vec3(.33,.115,.055),vec3(.62,.27,.14),smoothstep(.3,.75,f)),vec3(.085,.028,.022),deep*.85); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.24,.10),.45*exp(-y*30.)*vn(vec2(a*4.,y*60.))); diffuseColor.rgb*=1.-.45*smoothstep(.38,.8,y);`);
  };
  m.customProgramCacheKey=()=>'redwood'+bark+axis+!!options.side;
  return m;
}

let shapes;
export function redwood(root,kit) {
  shapes??={ trunk:trunk(),spray:spray(),spruce:spruce(),fern:fern() };
  const { group,mesh }=kit, scene=root.parent, glow=farGlow(root), o=new THREE.Object3D(), tint=new THREE.Color();
  mood(root,{ sky:1.25,key:3.3,rim:1.5,skyColor:'#d5ebff',groundColor:'#2f5a4a',keyColor:'#ffe0ae',rimColor:'#8ecbff',from:[-6,6,7] });
  const haze=scene.background.clone().lerp(new THREE.Color('#a9d6ea'),.42); scene.fog=new THREE.Fog(haze,12.2,23.5);
  // In de uitslag staat de camera verder weg; de nevel begint altijd vlak achter de boom.
  scene.onBeforeRender=(r,s,cam)=>{ const d=cam.position.length(); s.fog.near=d+.8; s.fog.far=d+12; };
  // Heel hoog wordt de lucht donker, met sterren.
  const night={ value:0 }, space=mesh(root,new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ night },
    vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,.99999,1.); }',
    fragmentShader:NOISE+`varying vec2 q; uniform float night; void main(){ vec2 g=gl_FragCoord.xy/7.; vec2 c=floor(g); float s=step(.991,hh(c))*smoothstep(.42,.0,length(fract(g)-.5)); float up=smoothstep(-.62,.35,q.y); gl_FragColor=vec4(mix(vec3(.006,.012,.05),vec3(1.),s*up*(.4+.6*hh(c+9.))),night*up); }` })); space.frustumCulled=false; space.renderOrder=-4;
  const soil=ground(root,{ rx:27,rz:14,height:(x,z)=>.1*(noise(x*.6+5,1,z*.6)-.5)*smooth(1,4,Math.hypot(x,z)),color:(x,z)=>noise(x*1.6,3,z*1.6)>.5?'#3f7350':'#336247',fade:.7,rings:30,sides:72,material:{ fog:false } }); soil.position.y=FLOOR;
  // Een band nevel aan de horizon, zodat het bos diepte krijgt.
  const mist=mesh(root,new THREE.PlaneGeometry(46,9),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ night,tone:{ value:haze } },
    vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 q; uniform vec3 tone; uniform float night; void main(){ float a=exp(-pow(q.y*(q.y>0.?1.7:3.4),2.)*2.2)*(1.-smoothstep(.25,1.,abs(q.x))); gl_FragColor=vec4(tone*1.12,a*(.95-.5*night)*smoothstep(1.,.7,abs(q.y)));\n#include <colorspace_fragment>\n}' }),0,FLOOR-.35,-11.5); mist.renderOrder=-3;
  const tree=group(root,0,FLOOR,0), shade=blot(root,1,1,'#071d1c',.7,FLOOR+.03);
  mesh(tree,shapes.trunk,living({ },{ bark:true }));
  const leaves=new THREE.InstancedMesh(shapes.spray,living({ vertexColors:true,side:THREE.DoubleSide },{ axis:true }),SPRAYS), limbs=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,1,1,5,1,true).translate(0,.5,0),living({ color:'#5b2c20' }),260);
  const wood=new THREE.InstancedMesh(shapes.spruce,living({ vertexColors:true,side:THREE.DoubleSide }),WOODS), ferns=new THREE.InstancedMesh(shapes.fern,living({ vertexColors:true,side:THREE.DoubleSide }),90);
  tree.add(leaves,limbs); root.add(wood,ferns); for (const m of [leaves,limbs,wood,ferns]) m.frustumCulled=false;
  // Takken: onderaan breed en hangend, bovenaan kort en omhoog.
  const branches=Array.from({ length:260 },(_,i)=>{ const t=((i+.5)/260)**1.08, r=(.108*(1-t)**.75*Math.min(1,.55+t*4)+.007)*(.62+.62*rnd(i*7+1)); return { t,r,a:i*GOLD+.6*rnd(i),lift:.35*t-.12-.3*(1-t)*rnd(i*5) }; });
  const total=branches.reduce((s,b)=>s+b.r,0), tufts=[]; branches.forEach((b,i)=>{ const n=Math.max(2,Math.round(b.r/total*SPRAYS)); for (let k=0; k<n&&tufts.length<SPRAYS; k++) tufts.push({ b,u:.22+.8*(k+.6*rnd(i*31+k))/n,k:i*13+k }); });
  function crown(low) {
    const at=(b,u)=>[b.r*u,low+(1-low)*b.t*.992+b.r*(b.lift*u-.32*u*u)];
    branches.forEach((b,i)=>{ const [x,y]=at(b,.8), [,y0]=at(b,0), d=new THREE.Vector3(Math.sin(b.a)*x,y-y0,Math.cos(b.a)*x), l=d.length(); o.position.set(0,y0,0); o.quaternion.setFromUnitVectors(o.up,d.normalize()); const w=.0011+.028*b.r; o.scale.set(w,l,w); o.updateMatrix(); limbs.setMatrixAt(i,o.matrix); });
    tufts.forEach(({ b,u,k },i)=>{ const [x,y]=at(b,u), s=(.023+.025*rnd(k+2))*(.55+.6*(1-b.t))*(.8+.35*u); o.position.set(Math.sin(b.a)*x,y+.004*(rnd(k)-.5),Math.cos(b.a)*x); o.rotation.set(.25*rnd(k+5),b.a+(rnd(k+9)-.5)*1.9,(rnd(k+4)-.5)*.5,'YXZ'); o.scale.setScalar(s); o.updateMatrix(); leaves.setMatrixAt(i,o.matrix);
      const lit=.42+.55*u+.35*(rnd(k+11)-.5); leaves.setColorAt(i,tint.set('#4f8a45').lerp(COOL,.55*rnd(k+21)).multiplyScalar(lit*1.4)); });
    leaves.count=tufts.length; for (const m of [leaves,limbs]) m.instanceMatrix.needsUpdate=true; leaves.instanceColor.needsUpdate=true;
  }
  const COOL=new THREE.Color('#1f5f4d'), OUT=9.5, IN=.3, SPAN=Math.log(OUT/IN);
  /* Het bos past bij elke maat: wie bij het verkleinen te dicht bij de stam komt, begint opnieuw aan de rand. */
  function forest(v) {
    const zoom=Math.log(v), tall=25*v; let n=0;
    for (let i=0; i<WOODS; i++) {
      const k=((Math.log(1+i)*7.13+rnd(i*3)*SPAN+zoom)%SPAN+SPAN)%SPAN, r=IN*Math.exp(k), a=rnd(i*5+2)*tau, x=Math.sin(a)*r*(1+.5*smooth(1,6,r)), z=Math.cos(a)*r, h=tall*(.82+.4*rnd(i*11));
      const free=Math.max(12*v,.32), wantHere=Math.min(1,(r/OUT)**2*Math.max(.2,Math.min(3,.5/tall))*4);
      let s=smooth(free,free*1.35,r)*smooth(OUT,OUT*.82,r)*smooth(0,.12,wantHere-rnd(i*17+4));
      if (z>-.45*r) s*=1-smooth(.6,1.4,h);
      if (z>3) s*=1-smooth(3,4.5,z);
      if (s<.02) continue;
      o.position.set(x,FLOOR-.02,z); o.rotation.set(0,i,0); const w=h*s*(1+.25*rnd(i*7)); o.scale.set(w,h*s,w); o.updateMatrix(); wood.setMatrixAt(n,o.matrix);
      wood.setColorAt(n++,tint.setRGB(.62+.3*rnd(i*9),.78+.25*rnd(i*13),.72+.3*rnd(i*19)));
    }
    wood.count=n; wood.instanceMatrix.needsUpdate=true; if (wood.instanceColor) wood.instanceColor.needsUpdate=true;
  }
  function undergrowth(v) {
    const big=smooth(.012,.05,v); let n=0; ferns.visible=big>0; if (!big) return;
    for (let i=0; i<90; i++) { const r=(1.4+17*rnd(i*3+1)**1.3)*v, a=rnd(i*7+3)*tau, x=Math.sin(a)*r, z=Math.cos(a)*r; if (r<.045*tree.scale.x*1.6||r>7) continue; o.position.set(x,FLOOR,z); o.rotation.set(0,i,0); o.scale.setScalar(v*(.8+.9*rnd(i*5))*big); o.updateMatrix(); ferns.setMatrixAt(n++,o.matrix); }
    ferns.count=n; ferns.instanceMatrix.needsUpdate=true;
  }
  // Wolken hangen echt op ruim een kilometer; bij hogere bomen zakken ze langs de stam.
  const sky=group(root), wool=['#ffffff','#e3eefb','#bcd3ee'].map(color=>new THREE.SpriteMaterial({ map:blotTexture(),color,transparent:true,opacity:.62,depthWrite:false,fog:false }));
  const banks=[[-2.7,.15,-1.6,1.25],[2.7,.55,-2.2,1.4],[-1,-.3,1.3,.62],[1.55,-.15,1,.75],[-5,.7,-3.2,1.6],[5.2,-.1,-3,1.5],[.3,.45,-2.6,1.3]].map(([x,y,z,s],i)=>{
    const g=group(sky,x,y,z); g.scale.setScalar(s);
    for (let j=0; j<15; j++) { const u=(j+.5)/15*2-1, low=j%3, q=new THREE.Sprite(wool[low]); q.position.set(u*1.25+.2*(rnd(i*31+j)-.5),.34*(1-u*u)*rnd(i*17+j)-.13*low,.05*(2-low)); const w=(.95-.45*u*u)*(.75+.5*rnd(i*7+j*3)); q.scale.set(w*1.5,w*.8,1); g.add(q); }
    return { g,x,i };
  });
  let want=IDLE, now=IDLE, drawn=0, low=-1, first=true;
  return {
    width:4.9,height:7.35,dir:[.9,1.35,10],look:[0,.12,0],halo:'#a5d8ff',
    set(n) { want=n||IDLE; if (!n) now=IDLE; },
    update(t,dt) {
      glow(); time.value=t;
      const k=first?1:glide(dt,5); first=false; now*=(want/now)**k; if (Math.abs(want/now-1)<.0015) now=want;
      for (const { g,x,i } of banks) g.position.x=x+.16*Math.sin(t*.13+i*2);
      if (now===drawn) return;
      drawn=now;
      const e=Math.log10(now), size=.4+.6*(1-Math.exp(-((Math.max(0,e)/2.05)**1.9))), T=FULL*size, u=T/now, v=(u**3+.0052**3)**(1/3);
      const bushy=T*(1+1.1*(1-smooth(0,1.5,e))); tree.scale.set(bushy,T,bushy); shade.scale.set(T*.13,1,T*.08); shade.position.x=T*.05;
      const base=.1+.32*smooth(.7,1.9,e); if (Math.abs(base-low)>.002) { low=base; crown(low); }
      forest(v); undergrowth(u);
      const high=FLOOR+.8+1250*u; sky.visible=high<6; sky.position.y=high; night.value=.93*smooth(3.9,5,e);
    },
  };
}
