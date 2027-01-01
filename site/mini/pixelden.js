/* Een spelfiguur in een oude televisie, 's avonds laat in een huiskamer. De gok is het aantal rijen pixels: van één blokje tot een kat die
   steeds fijner en groter wordt, uit het scherm groeit, en ten slotte met het dak op zijn kop boven de straat staat. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, clamp, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import { SH, SW, SX, SY, cat, sample, stick, television } from './pixelcat.js';
import { TOP, den, furniture, street } from './den.js';

const CUBES=80, LAYERS=14, OUT=5.35, FEET=SY-SH/2+.36, mix=(a,b,k)=>a+(b-a)*k, once=f=>slow(function*(){ return f(); });
const shapes={ tv:slow(television),stick:once(stick),decor:slow(furniture),street:slow(street),cat:once(cat) };
// Hoe groot de kat is, in decimeters. Elke stap is te zien; pas ver boven elk gewoon spelfiguur groeit hij uit het scherm.
const size=l=>{ const n=10**l; return .25+1.5*n/(n+4)+.70*l+Math.max(0,l-1.9); };

const NIGHT=`uniform sampler2D uGrit; uniform float uTime; ${HEX} vec3 heaven(vec3 d){ float y=max(0.,d.y); vec3 c=mix(hex(214.,112.,150.),hex(112.,72.,164.),smoothstep(0.,.20,y)); c=mix(c,hex(30.,32.,96.),smoothstep(.12,.62,y)); vec2 q=vec2(atan(d.x,-d.z)*.5,y*2.2); c=mix(c,hex(236.,150.,172.),.45*smoothstep(.55,.75,texture2D(uGrit,q*vec2(.7,1.4)).r*.6+texture2D(uGrit,q*2.3).g*.4)*smoothstep(.5,.05,y));
  vec3 m=normalize(vec3(.30,.34,-.9)); float a=distance(d,m); c+=hex(255.,220.,190.)*.34*exp(-a*7.); c=mix(c,hex(255.,242.,214.)*(.86+.2*texture2D(uGrit,(d.xy-m.xy)*1.4).r),smoothstep(.092,.089,a)); vec2 g=vec2(atan(d.x,-d.z),d.y)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5), e=fract(b*91.7); c+=vec3(1.,.95,.86)*smoothstep(.10,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.4+b))*step(.78,b)*smoothstep(.1,.3,y)*step(.1,a)*(.7+.3*sin(uTime*1.3+b*60.)); return c; }\n`;
// Het spel zelf: een nachtlandschap in grove beeldpunten dat rustig voorbijschuift. De kat staat op de grond.
const GAME=`uniform float uTime, uOn; varying vec2 q; ${HEX} float h1(float n){ return fract(sin(n*91.7)*4375.85); }
  float ridge(float x,float s){ float i=floor(x), f=fract(x); return mix(h1(i+s),h1(i+1.+s),f); }
  vec3 game(vec2 u){ vec2 g=vec2(128.,112.), p=(floor(u*g)+.5)/g; float y=p.y; vec3 c=mix(hex(255.,120.,170.),hex(126.,64.,190.),smoothstep(.16,.42,y)); c=mix(c,hex(34.,30.,104.),smoothstep(.36,.82,y)); c=mix(c,hex(255.,186.,150.),.55*smoothstep(.34,.14,y));
    vec2 s=floor(u*g/6.); float b=h1(s.x*7.1+s.y*13.7); c+=vec3(.9,.9,1.)*step(.90,b)*step(.42,y)*step(max(abs(fract(u.x*g.x/6.)-.5),abs(fract(u.y*g.y/6.)-.5)),.1)*(.55+.45*sin(uTime*1.5+b*90.));
    vec2 m=(p-vec2(.80,.76))*vec2(1.14,1.); float r=length(m); c=mix(c,hex(255.,240.,196.),step(r,.085)); c=mix(c,hex(226.,196.,170.),step(r,.085)*step(length(m-vec2(.03,-.02)),.026)); c+=hex(255.,190.,190.)*.25*smoothstep(.24,.08,r)*step(.085,r);
    float far=.20+.22*ridge(p.x*5.+uTime*.05,3.)+.05*ridge(p.x*17.+uTime*.17,9.); c=mix(c,mix(hex(92.,52.,150.),hex(150.,80.,170.),smoothstep(far-.16,far,y)),step(y,far)); float near=.14+.13*ridge(p.x*7.+uTime*.12,21.); c=mix(c,hex(48.,40.,120.),step(y,near));
    c=mix(c,hex(24.,96.,120.),step(y,.108)); c=mix(c,hex(98.,232.,176.),step(y,.108)*step(.088,y)); float t=step(.5,fract((p.x+uTime*.02)*8.)); c=mix(c,hex(18.,70.,104.),step(y,.088)*abs(t-step(.044,y))*.8); return c; }
  void main(){ vec2 u=q*.5+.5; float r=dot(q*vec2(.9,1.),q*vec2(.9,1.)); vec3 c=game(u); float w=fwidth(q.y)*26.; c*=.84+.24*mix(.5+.5*sin(q.y*350.),.5,smoothstep(.12,.5,w)); c*=mix(1.12,.42,smoothstep(.35,1.9,r)); c+=vec3(.05,.06,.09)*exp(-pow((fract(uTime*.09)*2.8-1.4-q.y)*5.,2.)); vec2 h=(q-vec2(-.52,.66))*mat2(.93,.36,-.36,.93)/vec2(.42,.12); c+=vec3(.75,.75,.95)*exp(-dot(h,h)*1.8)*.16; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}`;

export function pixelDen(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit, S=Object.fromEntries(Object.entries(shapes).map(([k,f])=>[k,f()])), U={ uTime:{ value:0 },uGrit:{ value:grit() },uOn:{ value:0 } };
  const sky=dome(root,NIGHT,U); mood(root,{ sky:1.5,skyColor:'#8d92cc',groundColor:'#40304e',key:1.5,keyColor:'#dfe0ff',rim:.3,rimColor:'#ff9ab0' });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.05; sun.shadow.radius=5; scene.add(sun.target); back.position.set(6,5,4);
  const room=group(root), skin=matte({ roughness:.58 }), lit=m=>{ m.castShadow=m.receiveShadow=true; return m; }; den(room,S.decor,U); lit(mesh(room,S.tv,skin)); const joy=lit(mesh(room,S.stick,skin,2.35,TOP+.01,2.45)); joy.rotation.y=-.3;
  // Het scherm is de lamp van de kamer; de lavalamp gloeit zacht mee.
  const beam=new THREE.PointLight('#a79cff',30,24,1.5), ember=new THREE.PointLight('#ff6a62',7,9,1.6); beam.position.set(SX,SY-.5,4.6); ember.position.set(-5.3,TOP+2.6,1.5); room.add(beam,ember); const haze=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#7d6cff',opacity:.32,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); haze.position.set(0,.4,-3.6); haze.scale.set(19,15,1); room.add(haze);
  const glass=new THREE.PlaneGeometry(SW+.1,SH+.1,24,20), G=glass.attributes.position; for (let i=0; i<G.count; i++) { const x=G.getX(i)/SW*2, y=G.getY(i)/SH*2; G.setZ(i,.16*(1-.5*x*x)*(1-.5*y*y)); }
  mesh(room,glass,new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:GAME }),SX,SY,.84);
  if (item.signs) for (const [m,x,y,z,s] of [['−',1.94,.24,1.05,.20],['+',2.42,.24,1.05,.20]]) kit.sign(room,'#8a6420',m,x,y,z,s,.05); if (item.signs) for (const [m,x] of [['×',-1.92],['=',-1.48]]) kit.sign(room,'#4a2a5c',m,x,TOP+1.0,2.50,.30,.04);

  /* ---------- de kat ----------
     Tot 96 rijen echte blokjes, daarboven een plaat van lagen met het fijne beeld. Eén hoog, met de voeten op nul. */
  const hero=group(root), glow=new THREE.MeshStandardMaterial({ roughness:.55 }); glow.onBeforeCompile=sh=>{ sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.30;'); }; shadows(glow);
  const block=new THREE.BoxGeometry(1,1,1), cubes=new THREE.InstancedMesh(block,glow,4200); block.setIndex([...block.index.array].slice(0,30)); cubes.receiveShadow=true; cubes.count=0; cubes.frustumCulled=false; hero.add(cubes);
  const fine=document.createElement('canvas'); fine.width=fine.height=512; const fx=fine.getContext('2d'), map=new THREE.CanvasTexture(fine); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const sheet=new THREE.MeshStandardMaterial({ map,alphaTest:.5,roughness:.6,side:THREE.DoubleSide,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:.28 }), slices=lit(new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),sheet,LAYERS)); slices.frustumCulled=false; slices.visible=false; hero.add(slices); { const o=new THREE.Object3D(), c=new THREE.Color(); for (let i=0; i<LAYERS; i++) { o.position.z=.10*i/(LAYERS-1); o.updateMatrix(); slices.setMatrixAt(i,o.matrix); slices.setColorAt(i,c.setScalar(i===LAYERS-1?1:.62)); } }
  const O=new THREE.Object3D(), tone=new THREE.Color(); let list=[], n=0, age=1, thick=.16;
  const pose=()=>{ const px=1/n, deep=thick, gap=.94+.06*smooth(45,80,n); list.forEach(([i,j],k)=>{ const late=clamp(age*1.6-.6*(1-j/n)), pop=Math.max(.001,late*(1+.25*Math.sin(late*Math.PI))); O.position.set((i+.5-n/2)*px,(n-j-.5)*px,deep/2*pop); O.scale.set(px*gap*pop,px*gap*pop,deep*pop); O.updateMatrix(); cubes.setMatrixAt(k,O.matrix); }); cubes.instanceMatrix.needsUpdate=true; };

  /* ---------- buiten ---------- */
  const town=group(root); town.visible=false; lit(mesh(town,S.street.solid,skin)); mesh(town,S.street.panes,new THREE.MeshBasicMaterial({ color:'#ffc873' })); const lawn=new THREE.MeshStandardMaterial({ roughness:1 }); lawn.onBeforeCompile=sh=>{ sh.uniforms.uGrit=U.uGrit; sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}\n`+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(hex(46.,70.,96.),hex(84.,104.,112.),texture2D(uGrit,vP.xz*.03).r)*(.7+.6*texture2D(uGrit,vP.xz*.21).g);'); }; shadows(lawn); const field=mesh(town,new THREE.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),lawn); field.receiveShadow=true; scene.fog=null;
  const hat=lit(mesh(group(root),S.street.hat,skin)); hat.visible=false;
  // Lichtjes van de stad in de verte.
  const far=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(Array.from({ length:700 },(_,i)=>{ const a=-1.2+2.4*rnd(i*3), r=90+900*rnd(i*5+1); return [Math.sin(a)*r,1+3*rnd(i*7),-Math.cos(a)*r]; }).flat(),3)),new THREE.PointsMaterial({ color:'#ffc890',size:2.2,sizeAttenuation:false,transparent:true,opacity:.85 })); far.frustumCulled=false; town.add(far);

  const view=lens(scene,item,{ near:.5,far:4000,room:.95 }); let l=0, first=true;
  return { width:6,height:6,dir:[.2,.1,1],look:[0,0,0],
    set(v) {
      if (v===n) return; n=v; age=0; list=n>0&&n<=CUBES?sample(n):[]; cubes.count=list.length; cubes.visible=list.length>0; slices.visible=n>CUBES; thick=clamp(1/Math.max(1,n),.045,.26);
      list.forEach((q,k)=>{ tone.setRGB(q[2],q[3],q[4],THREE.SRGBColorSpace).multiplyScalar(.94+.10*rnd(k+n)); cubes.setColorAt(k,tone); }); if (cubes.instanceColor) cubes.instanceColor.needsUpdate=true;
      if (slices.visible) { const m=Math.min(512,n), small=document.createElement('canvas'); small.width=small.height=m; small.getContext('2d').drawImage(cat().c,0,0,m,m); fx.imageSmoothingEnabled=false; fx.clearRect(0,0,512,512); fx.drawImage(small,0,0,512,512); map.needsUpdate=true; }
      if (n) pose();
    },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      U.uTime.value=t; if (list.length&&age<1) { age=dt?Math.min(1,age+dt*2.6):1; pose(); }
      const aim=Math.log10(Math.max(1,n)); l+=(aim-l)*(first||!l&&aim<1.6?1:glide(dt,6)); if (Math.abs(aim-l)<.002) l=aim; first=false;
      const out=l>OUT, k=smooth(OUT,9,l); room.visible=!out; town.visible=hat.visible=out; sky.visible=out; hero.visible=n>0; view.used=0; const slim=smooth(1.05,.72,view.wide);
      if (!out) {
        const H=size(l), hop=.035*Math.abs(Math.sin(t*2.1))*Math.min(1,3/H); hero.scale.set(H,H,H); hero.position.set(SX,FEET+hop,1.0); hero.rotation.set(0,0,0);
        beam.intensity=30+2*Math.sin(t*2.3)+(n?4:0);
        const high=FEET+H, grow=smooth(3,4.8,high); view.turn=mix(.17,.10,grow)+.03*Math.sin(t*.21); view.tilt=mix(.10,.05,grow);
        const w=mix(mix(4.1,3.25,slim),mix(6.6,3.6,slim),grow); const tight=smooth(.62,.42,view.wide)*(1-grow); view.put(mix(-w,SX-2.35,tight),.4,1); view.put(mix(w,SX+2.35,tight),.4,1); view.put(0,Math.max(3.4,high+.5),0); view.put(0,mix(TOP-.55,TOP-1.5,grow),4);
        hemi.color.set('#8d92cc'); hemi.groundColor.set('#40304e'); hemi.intensity=.95; sun.intensity=1.35; sun.position.set(-5,9,13); sun.target.position.set(0,0,0); if (sun.shadow.camera.right!==11) { Object.assign(sun.shadow.camera,{ left:-11,right:11,top:11,bottom:-11,near:1,far:40 }); sun.shadow.camera.updateProjectionMatrix(); }
      } else {
        const H=mix(13,46,k); hero.scale.set(H,H,H); hero.position.set(0,0,-4.6-H*.05); hero.rotation.set(0,0,.012*Math.sin(t*.8)); const s=mix(1.05,1.5,k); hat.parent.position.set(Math.sin(-hero.rotation.z)*H,H*.865,-4.6-H*.05+H*.05); hat.parent.scale.setScalar(s*mix(1,1.35,k)); hat.parent.rotation.set(.05,.12,-.10+.02*Math.sin(t*.8));
        view.turn=.16+.03*Math.sin(t*.15); view.tilt=mix(.06,.045,k); const w=mix(mix(12,7,slim),mix(26,16,slim),k); view.put(-w,2,0); view.put(w,2,0); view.put(0,H*1.13+3,-4); view.put(0,-1,mix(8,13,k));
        hemi.color.set('#8f86ea'); hemi.groundColor.set('#6a4a80'); hemi.intensity=1.7; sun.intensity=2.1; sun.position.set(-40,70,60); sun.target.position.set(0,10,0); const r=mix(26,52,k); if (sun.shadow.camera.right!==r) { Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:1,far:220 }); sun.shadow.camera.updateProjectionMatrix(); }
      }
      view.near=out?1:.5;
    } };
}
pixelDen.pieces=Object.values(shapes);
