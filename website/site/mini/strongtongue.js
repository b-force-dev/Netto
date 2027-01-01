/* Spieren in je tong. Een klassieke buste in het museum tilt met zijn tong een halter: voor elke spier die je gokt één schijf.
   Hoe meer, hoe roder zijn hoofd; daarna buigt de stang, barst het marmer en worden de schijven wielen. Zonder gok: een grijns en een lege stang. In meters. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, grit, shadows } from './optics.js';
import { portions } from './portions.js';
import { viewfinder } from './viewfinder.js';
import { BASE, FLOOR, band, bust, disc, plinth, wheel } from './strongbust.js';

const mix=(a,b,k)=>a+(b-a)*k, FINE=90, MOST=320, START=.235, BAR=.0105, WALL=-.95;
const read=(x,T)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; const [a,p]=T[i-1], [b,q]=T[i]; return p+(q-p)*Math.min(1,Math.max(0,(x-a)/(b-a))); };
// l is de log van het aantal: breedte van de stapel per kant, straal van de schijven, kromming van de stang.
const stack=l=>read(l,[[0,.0125],[.3,.021],[1.3,.21],[1.7,.34],[2.4,.56],[4,.72],[9,1.25]]), round=l=>read(l,[[0,.088],[1.2,.094],[2.4,.125],[4,.20],[9,.60]]), bend=l=>read(l,[[0,0],[.9,.10],[1.5,.28],[2.4,.52],[4,.62],[9,.52]]);
const stock=portions({ bust,band,plinth,disc,wheel });

const GALLERY=`uniform sampler2D uGrit; uniform float uCrack, uFlush; ${HEX}`;
function stone(u,key,paint,options={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.42,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP, vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; vW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader=`varying vec3 vP, vW; ${GALLERY}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+paint); };
  m.customProgramCacheKey=()=>key; return m;
}
const VEINS=`{ vec2 q=vP.xy*1.1+vP.z*vec2(.7,.9); float a=texture2D(uGrit,q*.9).r, b=texture2D(uGrit,q*2.3+.4).g; float v=smoothstep(.030,.0,abs(a*.7+b*.3-.5)); diffuseColor.rgb*=1.-.13*v; diffuseColor.rgb*=.94+.12*b; `;
const CRACKS=`if (uCrack>.001) { vec2 c=vP.xy*1.5+vec2(vP.z*.9,-vP.z*.6)+.05*vec2(a,b); float k=texture2D(uGrit,c*.9).b, hide=texture2D(uGrit,c*.23+.2).r; float w=.05+.05*uCrack, line=smoothstep(w,w*.3,k)*smoothstep(.72-.42*uCrack,.78-.42*uCrack,hide); diffuseColor.rgb=mix(diffuseColor.rgb,hex(58.,38.,48.),line*.85); } }`;
const BLUSH=`{ float white=smoothstep(.45,.7,diffuseColor.g/max(.01,diffuseColor.r)); float cheek=exp(-dot((vec3(abs(vP.x),vP.yz)-vec3(.044,-.028,.066))/vec3(.027,.022,.04),(vec3(abs(vP.x),vP.yz)-vec3(.044,-.028,.066))/vec3(.027,.022,.04))), nose=exp(-dot((vP-vec3(0.,-.026,.104))/vec3(.014,.014,.02),(vP-vec3(0.,-.026,.104))/vec3(.014,.014,.02))), all=smoothstep(-.20,-.10,vP.y)*smoothstep(.10,.03,vP.y); float k=clamp(max(cheek,nose*.8)*min(1.,uFlush*1.6)+all*smoothstep(.45,1.,uFlush)*.75,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.42,.38),k*white); }`;
const ROOM=`{ vec2 q=vW.xy; float n=texture2D(uGrit,q*.22).r, f=texture2D(uGrit,q*2.1).a; vec2 g=q/vec2(.30,.42); float odd=mod(floor(g.y),2.); g.x+=odd*.5; vec2 e=fract(g)-.5; float r=length(e*vec2(1.,1.15)), t=atan(e.y,abs(e.x)); float leaf=smoothstep(.02,-.02,r-.20-.13*cos(t*5.-1.57)*cos(t*2.)), eye=smoothstep(.02,-.02,abs(r-.085)-.016); vec3 c=mix(hex(118.,44.,104.),hex(146.,62.,126.),n); c=mix(c,c*1.34+vec3(.012,.004,.010),max(0.,leaf-eye)*.55); c*=.92+.16*f; float y=vW.y-(${FLOOR.toFixed(2)}); vec3 wood=mix(hex(88.,34.,76.),hex(104.,44.,90.),n); float px=fwidth(y)+.001, pan=abs(fract(vW.x/.62)-.5)*.62; c=mix(c,wood*(1.-.35*smoothstep(.010,.0,abs(pan-.235))*step(.16,y)*step(y,.70)),smoothstep(.86+px,.86-px,y)); c=mix(c,hex(214.,160.,92.)*.9,smoothstep(.022+px,.022-px,abs(y-.875))); c=mix(c,hex(70.,26.,62.),smoothstep(.12+px,.12-px,y)); diffuseColor.rgb=c; }`;
const BOARDS=`{ vec2 q=vec2(vW.x+vW.z,vW.x-vW.z)*.7071/.09; float s=mod(floor(q.x/6.)+floor(q.y/6.),2.); vec2 p=s>.5?q:q.yx; float b=floor(p.y), h=fract(sin(b*12.9898+floor(p.x/6.)*78.2)*43758.5); float g=texture2D(uGrit,vec2(p.x*.010+h,p.y*.30)).r; vec3 c=mix(hex(104.,58.,52.),hex(158.,98.,74.),h*.55+g*.5); float w=fwidth(p.y)+.02; c*=1.-.5*smoothstep(.04+w,.02,min(fract(p.y),1.-fract(p.y)))*smoothstep(.6,.1,w); diffuseColor.rgb=c; }`;

/* De tong: een lap met een geul, die uit de mond komt en om de stang krult. Zijn spierbal zwelt op als hij tilt. */
function tongue(parent) {
  const N=56, A=22, pos=new Float32Array((N+1)*(A+1)*3), nor=pos.slice(), col=pos.slice(), idx=[], c=new THREE.Color(); for (let i=0; i<=N; i++) for (let j=0; j<=A; j++) { const a=j/A*Math.PI*2, groove=Math.exp(-(((a-Math.PI/2)/.32)**2)); c.set('#ef6f80').lerp(new THREE.Color('#c93d57'),groove*.75+.35*(i<16?1-i/16:0)); col.set([c.r,c.g,c.b],(i*(A+1)+j)*3); if (i<N&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(k,new THREE.BufferAttribute(v,3)); g.setIndex(idx); const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({ vertexColors:true,roughness:.36,clearcoat:.55,clearcoatRoughness:.28,sheen:.3,sheenColor:new THREE.Color('#ff9aa8') })); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; parent.add(m);
  const curve=new THREE.CatmullRomCurve3(Array.from({ length:9 },()=>V()),false,'centripetal'), p=V(), q=V(), UP=V(1,0,0), n=V(), rest=[[-.0720,.046],[-.0720,.060],[-.0715,.074],[-.0715,.084],[-.0720,.0935],[-.0760,.1010],[-.0810,.1045],[-.0850,.1060],[-.0885,.1065]];
  return (k,y,z,flex,roll)=>{ const r=BAR+.0068; const hook=[[-.0720,.046],[-.0715,.070],[-.0700,.0905],[-.0725,.112],[mix(-.082,y-.004,.55),mix(.112,z-r,.78)],[y-r*.80,z-r*.62],[y-r*.86,z+r*.62],[y+r*.35,z+r*1.06],[y+r*1.35,z+r*.45]];
    curve.points.forEach((v,i)=>v.set(0,mix(rest[i][0],hook[i][0],k),mix(rest[i][1],hook[i][1],k))); curve.updateArcLengths(); let o=0;
    for (let i=0; i<=N; i++) { const t=i/N; curve.getPointAt(t,p); curve.getTangentAt(t,q); n.crossVectors(q,UP).normalize(); const tip=Math.sqrt(Math.max(0,1-Math.max(0,(t-.86)/.14)**2)), ball=Math.exp(-(((t-.47)/.15)**2))*flex; const W=(.0235-.0035*t+.0050*ball)*Math.max(.05,tip), H=(.0066+.0095*ball-.0010*t)*Math.max(.08,tip), tilt=roll*smooth(.3,.8,t);
      for (let j=0; j<=A; j++) { const a=j/A*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a), x=ca*W, groove=sa>0?Math.exp(-((ca/.20)**2)):0, h=sa*H*(1-.42*groove)+(Math.abs(ca)**3)*.0020*(1-ball); const nx=ca*H, ny=sa*W, l=Math.hypot(nx,ny)||1; pos[o]=x; pos[o+1]=p.y+n.y*h+x*tilt; pos[o+2]=p.z+n.z*h; nor[o]=nx/l+(sa>0?-Math.sign(ca)*-.0:0); nor[o+1]=n.y*ny/l; nor[o+2]=n.z*ny/l; o+=3; } }
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true; };
}
const FRAMES=[[-1.35,.34,.92,.70],[1.42,.38,.80,.98],[-3.1,.36,1.0,1.2],[3.05,.30,1.25,.86],[-4.9,.34,1.1,.8],[4.95,.36,.9,1.15]];
// Geschilderde landschappen: heuvels achter elkaar onder een lage zon.
const PAINT=`{ vec2 q=vP.xy; float id=floor(vW.x*.55), s=texture2D(uGrit,vec2(id*.137,.3)).r; float y=(vW.y-.34)/.42, d=texture2D(uGrit,q*vec2(1.6,2.6)).g-.5; vec3 c=mix(hex(236.,170.,120.),hex(96.,104.,150.),smoothstep(-.3,.9,y+d*.35)); c=mix(c,hex(255.,226.,160.),smoothstep(.09,.07,length(vec2(fract(vW.x*.55)-.42,(y-.18)*.20)*vec2(1.8,2.)))); for (int i=0; i<4; i++) { float k=float(i), r=.10-k*.24+.55*(texture2D(uGrit,vec2(vW.x*(.10+.05*k)+k*.31+s,.2+k*.17)).r-.5); c=mix(c,mix(hex(150.,112.,140.),hex(54.,62.,54.),k/3.)*(1.+d*.7),smoothstep(r+.02,r-.02,y)); } diffuseColor.rgb=c*(.62+.5*texture2D(uGrit,q*vec2(3.,9.)).a); }`;
const extras=signs=>bake((g,T)=>{ const { box }=T, gold='#d9a552';
  // Lijsten met een donker schilderij, en een rij sokkels met vazen.
  for (const [x,y,w,h] of FRAMES) { const z=WALL+.03; for (const s of [-1,1]) { shine(box(g,gold,x+s*w/2,y,z,.07,h+.07,.05,.014),.6); shine(box(g,gold,x,y+s*h/2,z,w+.07,.07,.05,.014),.6); shine(box(g,'#a8743a',x+s*(w/2-.045),y,z-.008,.022,h-.07,.03),.4); shine(box(g,'#a8743a',x,y+s*(h/2-.045),z-.008,w-.07,.022,.03),.4); } }
  box(g,'#4a1f44',0,FLOOR+.06,WALL+.015,14,.12,.03); });

export function strongTongue(root,kit,item) {
  const scene=root.parent; scene.background=new THREE.Color('#3a1636'); scene.fog=null; const P=stock(), u={ uGrit:{ value:grit() },uCrack:{ value:0 },uFlush:{ value:0 } };
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.radius=4; scene.add(sun.target);
  const spot=new THREE.SpotLight('#ffe2b8',0,0,.50,.75,1.2); spot.position.set(-.25,1.9,1.5); spot.target.position.set(0,-.15,WALL); scene.add(spot,spot.target);
  const put=(g,m,p=root)=>{ const q=new THREE.Mesh(g,m); q.castShadow=q.receiveShadow=true; p.add(q); return q; };
  const wall=put(new THREE.PlaneGeometry(16,6).translate(0,1.4,WALL),stone(u,'zaalwand',ROOM,{ vertexColors:false,roughness:.9 })); wall.castShadow=false; const floor=put(new THREE.PlaneGeometry(16,6).rotateX(-Math.PI/2).translate(0,FLOOR,2),stone(u,'parket',BOARDS,{ vertexColors:false,roughness:.45 })); floor.castShadow=false;
  const marble=stone(u,'buste',VEINS+CRACKS+BLUSH), body=new THREE.Group(); root.add(body); put(P.bust,marble,body); put(P.plinth,stone(u,'sokkel',VEINS+CRACKS,{ roughness:.55 }));
  const towel=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,side:THREE.DoubleSide }); towel.onBeforeCompile=s=>{ s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ float a=atan(vP.x,vP.z); diffuseColor.rgb*=.66+.62*texture2D(uGrit,vec2(a*1.6,vP.y*16.)).a; }'); }; put(P.band,towel,body);
  put(extras(),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5 }));
  const canvas=put(new THREE.PlaneGeometry(1,1),stone(u,'doek',PAINT,{ vertexColors:false,roughness:.7 })); canvas.visible=false; for (const [x,y,w,h] of FRAMES) { const q=put(new THREE.PlaneGeometry(w-.05,h-.05).translate(x,y,WALL+.018),canvas.material); q.castShadow=false; } root.remove(canvas);
  // De buren kijken toe.
  const plain=stone({ ...u,uCrack:{ value:0 },uFlush:{ value:0 } },'buur',VEINS+'}'); for (const [x,a] of [[-2.25,.9],[2.3,-.85],[-4.1,.9],[4.1,-.9]]) { const g=new THREE.Group(); g.position.set(x,0,-.45); root.add(g); const b=put(P.bust,plain,g); b.rotation.y=a; put(P.plinth,plain,g); }
  const tip=tongue(root), steel=new THREE.MeshStandardMaterial({ color:'#d7d3cf',roughness:.25,metalness:.35 }), rubber=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.42 });
  const SEG=64, rod=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,14,1).rotateZ(Math.PI/2),steel,SEG); rod.castShadow=rod.receiveShadow=true; rod.frustumCulled=false; root.add(rod); const collar=kit.batch(root,new THREE.CylinderGeometry(.021,.021,.020,24).rotateZ(Math.PI/2),steel,4); collar.mesh.castShadow=true;
  const fine=kit.batch(root,P.disc,rubber,FINE), many=kit.batch(root,P.wheel,rubber,MOST); for (const q of [fine,many]) q.mesh.castShadow=q.mesh.receiveShadow=true;
  const drops=kit.batch(root,new THREE.SphereGeometry(1,10,8),new THREE.MeshPhongMaterial({ color:'#cfe8ff',transparent:true,opacity:.75,shininess:140,specular:'#ffffff' }),14);
  const COLORS=['#d8403a','#2f6fb8','#f0b32e','#2f9468','#f2e6d2'], o=new THREE.Object3D(), eye=V(), look=V(), st={ l:0,on:0,y:BASE+BAR,now:0,wide:.3,far:0 }; let n=0, first=true;
  viewfinder(scene,wide=>{ const big=st.far, H=mix(.330,1.02,big), W=(Math.max(st.wide,.30)+.055), slim=smooth(1.15,.6,wide), half=Math.max(H,Math.min(W/wide,mix(1.0,1.6,big))), D=half*4.1, mid=mix(-.158,-.52,big)-(half-H)*mix(.34,.10,big); look.set(0,mid,.06); eye.set(D*mix(.17,.05,slim),mid+D*mix(.045,.10,big)+.03,D); return { eye,look,half:half/D,near:D*.15,far:D*6+12 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],halo:'#ffb0e0',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      const go=(k,to,v)=>{ st[k]+=(to-st[k])*glide(dt,v); if (Math.abs(to-st[k])<.0006) st[k]=to; return st[k]; }, l=go('l',n?Math.log10(n):0,3.2), on=go('on',n?1:0,n?3.4:5), heavy=smooth(.5,4,l);
      // Omhoog met een ruk, even houden, langzaam terug. Zwaar tilt lager en trilt.
      const q=(t*mix(.42,.22,heavy))%1, beat=dt||t?smooth(0,.28,q)*(1-smooth(.55,1,q)):.8, shake=heavy*.0016*Math.sin(t*61)*beat, lift=mix(-.152,-.100,beat*mix(1,.45,heavy))-.012*heavy+shake, y=mix(BASE+BAR,lift,smooth(.15,1,on)), z=mix(.172,.160,on);
      tip(smooth(0,.55,on),y,z,on*mix(.55,1.35,smooth(0,2.5,l))*(.55+.45*beat),0);
      const show=Math.min(n,MOST), total=stack(l), R=round(l), bow=bend(l)*on, end=START+total+.045, odd=n%2&&n<60?(.13/Math.max(1,n)**.6)*on:0, k=bow/end; go('wide',n?end+.02:.30,3);
      const roll=-odd+.012*Math.sin(t*2.1)*on, at=(s)=>{ const a=k*s, X=Math.abs(k)<1e-4?s:Math.sin(a)/k, Y=Math.abs(k)<1e-4?0:-(1-Math.cos(a))/k; return [X*Math.cos(roll)-Y*Math.sin(roll),y+X*Math.sin(roll)+Y*Math.cos(roll),-a+roll]; };
      for (let i=0; i<SEG; i++) { const s=((i+.5)/SEG*2-1)*end, [X,Y,a]=at(s); o.position.set(X,Y,z); o.rotation.set(0,0,a); o.scale.set(end*2/SEG*1.04,BAR*(Math.abs(s)>START-.03?1.12:1),BAR*(Math.abs(s)>START-.03?1.12:1)); o.updateMatrix(); rod.setMatrixAt(i,o.matrix); } rod.instanceMatrix.needsUpdate=true;
      collar.update(4,(o,i)=>{ const s=(i%2?1:-1)*(i<2?START-.016:START+total*smooth(.2,1,on)+.014), [X,Y,a]=at(s); o.position.set(X,Y,z); o.rotation.z=a; });
      const near=show<=FINE, side=Math.ceil(show/2), T=total/Math.max(1,side), pose=(o,i)=>{ const j=i>>1, s=(i%2?-1:1)*(START+(j+.5)*T+(1-on)*.3), [X,Y,a]=at(s); o.position.set(X,Y,z); o.rotation.set((j*1.7+i),0,a,'ZXY'); o.scale.set(T*.965,R*(1-.05*rnd(j*3.3+1)),R*(1-.05*rnd(j*3.3+1))); return COLORS[(near?j:j>>2)%5]; };
      fine.update(near&&on>.02?show:0,pose); many.update(near||on<=.02?0:show,pose);
      u.uFlush.value=on*smooth(-.2,3.2,l); u.uCrack.value=smooth(3,8.5,l)*on; go('far',n?smooth(2.2,8.5,l):0,3);
      body.rotation.x=.03*beat*on*(1-heavy)-.02*heavy; body.position.x=shake*.7;
      // Zweetdruppels van inspanning.
      const wet=on>.5?Math.round(mix(0,14,smooth(.7,3,l))):0; drops.update(wet,(o,i)=>{ const a=(i%2?1:-1)*(.5+.9*rnd(i*3.1)), f=(t*.35*(.7+.6*rnd(i))+rnd(i*7))%1, r=.110+.05*f; o.position.set(Math.sin(a)*r*.92,.055+.055*f-.16*f*f+.03*rnd(i*5),Math.cos(a)*r*.95-.005); o.scale.setScalar(.0042*(1-.5*f)); });
      const s=mix(.55,1.9,st.far)+st.wide*.4; Object.assign(sun.shadow.camera,{ left:-s,right:s,top:s,bottom:-s,near:.5,far:12 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=s*.004; sun.target.position.set(0,-.25,0); sun.position.set(-2.4,3.4,4.0).add(sun.target.position); spot.intensity=7;
      mood(root,{ sky:.95,skyColor:'#d9b6ff',groundColor:'#7a3a5e',key:2.15,keyColor:'#ffe6c4',rim:2.2,rimColor:'#c77bff' });
    } };
}
strongTongue.pieces=stock.pieces;
