/* De hoogste vlucht ooit: een vale gier vliegt precies zo hoog als de gok, in meters boven het dal. Een boze hup over het gras,
   boven bomen en dorpen, langs de toppen, boven de wolken met rijp op zijn veren, langs de ronding van de aarde en met een helm voorbij de maan.
   Zonder gok zit hij met dichte vleugels op zijn rots. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { Body, noise } from './anatomy.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens } from './optics.js';
import { clouds, earthPieces, planet, shared } from './earthview.js';
import { airlining } from './airliner.js';
import { AIR, SOIL, SUN, cloudsea, mountains, valley, valleyStock } from './valley.js';
import { HEAD, PERCH, coat, griffon, plumage } from './griffon.js';
import { portions } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, R=6.371e6, CRAG=140, YAW=-Math.PI/4;
/* Rotspunt waar hij op zit: top op y=0, van boven bijna vlak, met korstmos en breukvlakken. */
function* crag() {
  const c=new Body('#8f8a80',.05); c.slab([.02,-.20,.02],[.74,.40,.60],.05,{ rot:[.05,.3,-.03] }).slab([-.16,-.62,-.05],[.98,.74,.86],.05,{ rot:[-.10,.7,.10] }).slab([.24,-1.10,.0],[1.25,.90,1.10],.05,{ rot:[.12,-.3,-.08] }).slab([-.12,-2.1,-.1],[1.9,1.5,1.6],.06,{ rot:[.0,.4,.06] }).slab([.45,-.70,.36],[.46,.50,.42],.04,{ rot:[.3,.5,.2] });
  const chips=new Map(), chip=(i,j,k,q)=>{ const key=((i+64)*128+j+64)*128+k+64+q*4e6; let r=chips.get(key); if (!r) chips.set(key,r=[3,11,19,27].map(n=>noise(i*1.37+n+q,j*1.71+n,k*1.93+q)-.5)); return r; };
  const plane=(x,y,z,s,q)=>{ const u=x/s+.5*noise(x*3,y*3,z*3+q), v=y/s*1.3+.5*noise(x*3+9,y*3,z*3+q), w=z/s, i=Math.floor(u), j=Math.floor(v), k=Math.floor(w), r=chip(i,j,k,q); return s*((u-i-.5)*r[0]+(v-j-.5)*r[1]+(w-k-.5)*r[2]+r[3]*.35); };
  c.rough((x,y,z)=>{ const deep=smooth(.02,-.10,y); return (deep&&deep*(plane(x*.9+y*.3,y*.95-x*.3,z,.34,1)*.55+plane(z,x,y,.13,7)*.40))+(noise(x*9,y*9,z*9)-.5)*.020; });
  const g=yield* c.sculpt({ cell:.040,box:[-1.15,-2.5,-1.0,1.25,.10,1.0],shade:.7,reach:7 }), P=g.attributes.position, N=g.attributes.normal, C=g.attributes.color;
  for (let i=0; i<P.count; i++) { if (i%2500===2499) yield; const x=P.getX(i), y=P.getY(i), z=P.getZ(i), n=noise(x*5,y*5,z*5)*.6+noise(x*17,y*17,z*17)*.4, m=smooth(.52,.60,noise(x*3.1+4,y*3.1,z*3.1))*smooth(.1,.7,N.getY(i)), l=smooth(.60,.64,noise(x*11,y*11+3,z*11)); const k=.68+.55*n; let c3=[C.getX(i)*k*1.03,C.getY(i)*k,C.getZ(i)*k*.96]; c3=c3.map((v,j)=>v+([.13,.17,.045][j]*(.6+.8*n)-v)*m*.75); c3=c3.map((v,j)=>v+([.62,.42,.12][j]*k-v)*l*.42); C.setXYZ(i,...c3); }
  return g;
}

const stock=portions({ griffon,crag,jet:airlining });
export function highFlyer(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null;
  const all=stock(), shapes={ ...all,...all.griffon };
  const u=shared(), hold={ value:V() }, hemi=new THREE.HemisphereLight('#dcebff','#8c8a5c',1.25), sun=new THREE.DirectionalLight('#fff0d2',3.0), rim=new THREE.DirectionalLight('#cfe4ff',.9); rim.position.set(4,3,-6); scene.add(hemi,sun,sun.target,rim);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.010; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-1.75,right:1.75,top:1.75,bottom:-1.75,near:1,far:34 }); sun.position.copy(SUN).multiplyScalar(12);
  const sky=planet(root,u,{ glsl:AIR,soil:SOIL,at:[43,2] }), peaks=mountains(root,u,hold), land=valley(root,u,hold);
  const field=(n,span,q,low,high,w)=>{ const c=clouds(root,u,AIR,Array.from({ length:n },(_,i)=>[(rnd(i*3+q)-.5)*span,low+(high-low)*rnd(i*5+q),(rnd(i*7+q)-.5)*span,w*(.5+rnd(i*11+q)),i%4])); c.span.value=span; return c; }, deck=field(64,17000,2,1500,2300,1900), wisps=field(26,5200,9,900,1500,520);
  // Schaduw in het gras zolang hij laag is.
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(16,16).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#16240c',opacity:.5 })); patch.receiveShadow=true; patch.renderOrder=1; root.add(patch);
  const veil=cloudsea(root,u,hold), fine={ value:1 };
  // De maan met kraters.
  const moon=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.ShaderMaterial({ uniforms:{ grain:u.grain,fine },vertexShader:'varying vec3 p, n; void main(){ p=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 p, n; uniform sampler2D grain; uniform float fine; vec3 h3(vec3 q){ return fract(sin(vec3(dot(q,vec3(127.1,311.7,74.7)),dot(q,vec3(269.5,183.3,246.1)),dot(q,vec3(113.5,271.9,124.6))))*43758.5453); }
    float bowl(vec3 q,float s){ vec3 g=q*s, i=floor(g), f=fract(g); float o=0.; for (int x=-1;x<2;x++) for (int y=-1;y<2;y++) for (int z=-1;z<2;z++) { vec3 e=vec3(float(x),float(y),float(z)), r=h3(i+e); float d=length(e+r*.8+.1-f)/(.12+.44*r.x*r.x*r.x); if (r.y<.72) o+=smoothstep(1.45,1.,d)*(d<1.?-.7+1.7*d*d:1.)*(.12+.44*r.x*r.x*r.x)*2.2; } return o/s; }
    float land(vec3 q){ return bowl(q,2.1)*.8+bowl(q+3.,4.6)*.8+bowl(q+7.,10.)*.8+bowl(q+1.,23.)*.7*fine; }
    void main(){ vec3 q=normalize(p); float e=.006, h=land(q); vec3 t=normalize(cross(q,vec3(.3,1.,.2))), b=cross(q,t); vec3 m=normalize(q-(t*(land(normalize(q+t*e))-h)+b*(land(normalize(q+b*e))-h))/e*.30*fine); vec3 N=normalize(n+(m-q)); float s=max(dot(N,vec3(${SUN.clone().add(V(-.25,0,-.05)).normalize().toArray().map(v=>v.toFixed(4))})),0.); float mare=smoothstep(.46,.60,texture2D(grain,q.xy*.42+q.z*.17+.2).r*.7+texture2D(grain,q.yz*1.2).g*.3), dust=texture2D(grain,q.xy*3.+q.z).g; vec3 c=mix(vec3(.62,.60,.56),vec3(.27,.275,.29),mare*.8)*(.82+.36*dust); c*=1.+.9*h*fine; gl_FragColor=vec4(c*(s*1.30+.045),1.);
      #include <colorspace_fragment>
    }` })); moon.visible=false; root.add(moon);
  // De vogel.
  const w=coat(), { skin,shade }=plumage(w), bird=kit.group(root), body=new THREE.Mesh(shapes.body,skin), head=kit.group(bird), skull=new THREE.Mesh(shapes.head,skin); for (const m of [body,skull]) { m.castShadow=m.receiveShadow=true; m.customDepthMaterial=shade; m.frustumCulled=false; const g=m.geometry; m.onBeforeShadow=()=>g.setDrawRange(g.userData.fluff,Infinity); m.onAfterShadow=()=>g.setDrawRange(0,Infinity); } bird.add(body); head.add(skull); bird.rotation.order='YXZ'; head.rotation.order='YXZ';
  const rock=new THREE.Mesh(shapes.crag,stony(u)); rock.castShadow=rock.receiveShadow=true; rock.rotation.y=-.5; root.add(rock);
  const glass=new THREE.Mesh(new THREE.SphereGeometry(.150,48,32),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec3 n, v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',fragmentShader:`varying vec3 n, v; void main(){ vec3 N=normalize(n); float f=pow(1.-max(dot(N,normalize(v)),0.),2.6); vec2 q=N.xy; float w=smoothstep(.03,.0,max(abs(q.x+.42)-.17,abs(q.y-.46)-.19))*smoothstep(.0,.03,min(abs(q.x+.42),abs(q.y-.46))-.012); float c=smoothstep(.07,.0,abs(length(q)-.82))*smoothstep(.1,.7,q.x)*smoothstep(.3,-.4,q.y); gl_FragColor=vec4(vec3(.90,.96,1.),.05+.70*f+w*.50+c*.30);
    #include <colorspace_fragment>
  }` })), collar=new THREE.Mesh(new THREE.TorusGeometry(.090,.017,14,48),new THREE.MeshStandardMaterial({ color:'#eef1f5',roughness:.35,metalness:.1 })); glass.renderOrder=8; const ring2=new THREE.Mesh(new THREE.TorusGeometry(.090,.0075,10,48).translate(0,0,.018),new THREE.MeshStandardMaterial({ color:'#d9822b',roughness:.4 })); collar.add(ring2); collar.castShadow=true; bird.add(collar); head.add(glass);

  // Alleen bij de onthulling: ver weg een lijnvliegtuig met een condensstreep, op dezelfde hoogte.
  const jet=kit.group(root), plane=new THREE.Mesh(shapes.jet,matte({ roughness:.45 })); jet.add(plane); jet.position.set(17,9.6,-90); jet.rotation.set(.03,-1.35,0,'YXZ'); jet.scale.setScalar(1.7); plane.rotation.y=-Math.PI/2; jet.visible=false; let shown=false, since=0;
  const trail=new THREE.Mesh(new THREE.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2).rotateZ(.9),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{ grain:u.grain },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; uniform sampler2D grain; void main(){ float l=q.y, w=mix(.5,.10,l), n=texture2D(grain,vec2(q.x*.12,l*2.)).r, d=min(abs(q.x-.40),abs(q.x-.60)); float a=smoothstep(w*.5,.0,d)*smoothstep(1.,.985,l)*smoothstep(0.,.35,l)*(.35+.9*n); gl_FragColor=vec4(1.,1.,1.,a*.8); }' })); trail.scale.set(1.1,1.1,26); trail.position.set(0,0,-13.6); jet.add(trail);

  const view=lens(scene,item,{ near:.05,far:160000,room:.94 }), P=V(), Q=V();
  let now=Math.log10(CRAG), want=now, idle=true, free=0, begin=true, glow, trip=0, frame=null;
  return { width:6,height:5,dir:[0,.1,1],look:[0,0,0],halo:'#bfe0ff',
    set(n,real) { shown=!!(n&&real); idle=!n; want=n?Math.log10(n):Math.log10(CRAG); if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=w.time.value=t;
      now+=(want-now)*(begin?1:glide(dt,3.0)); if (Math.abs(want-now)<.0006) now=want; const aim=idle?0:1; free+=(aim-free)*(begin?1:glide(dt,idle?3.4:5)); if (Math.abs(aim-free)<.003) free=aim;
      const H=10**now, low=smooth(12,3,H), work=smooth(90,8,H), space=smooth(6e4,3e5,H);
      // Vooruit over het dal, langs de open strook.
      trip+=dt*free*mix(mix(1.2,9,smooth(2,40,H)),70,smooth(300,4e4,H)); hold.value.set(-trip*.7071,0,trip*.7071);
      // De aarde onder hem; van heel hoog zakt ze schuin weg, zodat ze in beeld blijft.
      const S=H<6e7?H:6e7*(H/6e7)**.38, dip=Math.acos(R/(R+S)), rho=Math.PI/2-dip, rest=Math.min(dip,.20+.05*smooth(5e5,3e7,H)), down=rho+rest, side=.055*smooth(4e6,2e8,H);
      if (dip<=.20) u.origin.value.set(-hold.value.x,-H,-hold.value.z); else u.origin.value.set(Math.sin(side)*Math.cos(down)*(R+S),R-Math.sin(down)*(R+S),-Math.cos(side)*Math.cos(down)*(R+S));
      peaks.visible=H<6e4; land.far(smooth(5200,2600,H)); land.lawn(idle||H>60?0:smooth(60,22,H)); deck.hold.value.copy(hold.value); wisps.hold.value.copy(hold.value); deck.see(smooth(60,500,H)*(1-smooth(2700,4200,H))); u.cloudy.value=.085*smooth(2600,4200,H)*(1-smooth(4e4,2e6,H)); wisps.see(smooth(150,900,H)*(1-smooth(2700,4200,H)));
      veil.see(smooth(2700,4200,H)*(1-smooth(4e4,7e4,H))); jet.visible=shown&&H>9e3&&H<1.4e4; if (jet.visible) { since+=dt; jet.position.x=17-1.1*Math.min(9,since); } else since=0;
      const size=mix(.008,.125,smooth(6.8,9,now)); fine.value=smooth(7.2,8.4,now); moon.visible=space>.5; if (moon.visible) { const D=60; moon.position.set(D*.140,D*mix(.050,.040,smooth(7,9,now)),-D); moon.scale.setScalar(D*size); moon.rotation.y=.4+t*.006; }
      // Houding: klapperen in het lage gras, daarboven zweven met af en toe een trage slag.
      const e=free*free*(3-2*free), beat=Math.max(0,Math.sin(t*.36-.4))**10, flap=mix(.10+.025*Math.sin(t*.8)+.30*beat*Math.sin(t*4.2),mix(.20,.44,low)+.42*Math.sin(t*7.4+.6),work*.999*(H<30?1:smooth(90,30,H)));
      w.fold.value=1-e; w.dangle.value=low; w.flap.value=flap; w.curl.value=.10+.14*Math.sin(t*7.4-.5)*work+.05*Math.sin(t*.9); w.breeze.value=free*(1-.6*space)*(t>0?1:0); w.frost.value=smooth(3.3,5.0,now)*free*(1-.35*space); w.blink.value=Math.max(.42*low*e,Math.max(0,Math.sin(t*.9+1))**60);
      const bob=low*.10*Math.sin(t*7.4-.8)*e+.03*Math.sin(t*.7)*(1-low)*e, soar=e*(1-low); bird.position.set(0,bob+.0,0); bird.rotation.set(e*(-.42*low+.10*soar+.02*Math.sin(t*.5)),YAW-.06*(1-e)+.12*low*e+.05*Math.sin(t*.23)*soar,e*(-.30*soar+.05*Math.sin(t*.41)*soar-.06*low));
      head.position.copy(HEAD[0]).lerp(HEAD[1],1-e); const calm=1-e; head.rotation.set(calm*(.10+.03*Math.sin(t*.31))+soar*.20+low*.42,calm*(.16+.34*smooth(-.2,.5,Math.sin(t*.27+.5))-.17)+soar*.10+low*.42,.02*Math.sin(t*.4)+low*.10-soar*-.12);
      const cap=space*free; glass.visible=collar.visible=cap>.01; glass.scale.setScalar(Math.max(.001,cap)); collar.scale.setScalar(Math.max(.001,cap)); collar.position.set(0,.026,.425);
      rock.position.set(.02*0,-PERCH-(H-CRAG)*(H>CRAG?1:1),0); if (free>0&&H<CRAG) rock.position.y=-PERCH-(1-(1-free)**2)*Math.min(CRAG,9); rock.visible=rock.position.y>-14&&(idle||free<.999);
      patch.visible=!idle&&H<9; patch.position.y=-H+.03; patch.material.opacity=.52*smooth(9,3,H);
      // Hoger is het licht helderder en kouder.
      hemi.intensity=mix(1.28,.55,space); hemi.color.set('#dcebff'); hemi.groundColor.set(H<4e4?'#8c8f62':'#7f9cc4').lerp(P2.set('#8fb2dc'),smooth(1200,4e4,H)); sun.intensity=mix(3.0,3.5,smooth(2e3,6e4,H)); sun.color.set('#fff0d2').lerp(P2.set('#ffffff'),smooth(1e3,5e4,H)); rim.intensity=mix(.9,1.5,space);
      // Kader: vleugeltoppen, snavel en staart; zittend de rots en de kop.
      bird.updateMatrixWorld(); const goal=[mix(.055,.13,e)+.07*low-.02*smooth(1e6,1e8,H),mix(-.05,.0,e)]; frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin?1:glide(dt,4)); }); view.tilt=frame[0]; view.turn=frame[1]+.010*Math.sin(t*.17); view.used=0;
      const slim=smooth(1.15,.70,view.wide), reach=mix(1.50,1.44,slim); for (const s of [-1,1]) { P.set(s*reach,.34+.40*Math.max(low,work),s>0?.05:.0).applyQuaternion(bird.quaternion); view.put(P.x*e+s*.42*(1-e),mix(.0,P.y,e),P.z*e); } P.set(0,.10,.78).applyQuaternion(bird.quaternion); view.put(P.x*e,mix(.74,P.y,e),P.z*e); P.set(0,-.12,-.55).applyQuaternion(bird.quaternion); view.put(P.x*e,mix(-.96,P.y,e),P.z*e); view.put(0,mix(-.96,-.62-.20*low,e),0); view.put(0,mix(.76,.52,e),0);
      view.near=Math.max(.05,view.dist*.05); view.far=1.6e5; begin=false;
    } };
}
const P2=new THREE.Color();
// Steen met korrel, barstjes en korstmos: kleur en reliëf uit de ruis, van drie kanten geprojecteerd.
function stony(u) {
  const m=matte({ roughness:.94 }), old=m.onBeforeCompile; m.customProgramCacheKey=()=>'rots';
  m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.uniforms.grain=u.grain; s.vertexShader='varying vec3 sP, sN; varying mat3 turn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsP=position; sN=normal; turn=normalMatrix;');
    s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 sP, sN; varying mat3 turn; uniform sampler2D grain; vec4 tri(vec3 p,float k){ vec3 w=pow(abs(normalize(sN)),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(grain,p.zy*k)*w.x+texture2D(grain,p.xz*k)*w.y+texture2D(grain,p.xy*k)*w.z; } vec4 tri(float k){ return tri(sP,k); } float relief(vec3 p){ vec4 a=tri(p,.55), b=tri(p,2.3); return a.r*.62+b.r*.34-.13*smoothstep(.10,.0,a.b)*smoothstep(.47,.56,b.g); }\nvoid main() {`)
      .replace('#include <color_fragment>','#include <color_fragment>\n{ vec4 a=tri(.55), b=tri(2.3), c=tri(7.); float h=a.r*.5+b.g*.3+c.a*.2; diffuseColor.rgb*=.45+1.10*h; diffuseColor.rgb*=mix(1.,mix(.50,1.,smoothstep(.0,.08,a.b)),smoothstep(.47,.56,b.g)); diffuseColor.rgb*=.80+.42*tri(17.).r; float l=smoothstep(.565,.60,tri(1.3).g*.75+c.r*.25); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.60,.50)*(.7+.6*c.g),l*.60*smoothstep(-.3,.5,sN.y)); }')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{ float e=.011, h=relief(sP); vec3 g=vec3(relief(sP+vec3(e,0.,0.)),relief(sP+vec3(0.,e,0.)),relief(sP+vec3(0.,0.,e)))-h, N=normalize(sN); g-=N*dot(g,N); normal=normalize(normal-turn*g/e*.115); }'); };
  return m;
}
highFlyer.pieces=[...valleyStock.pieces,...earthPieces,...stock.pieces];
