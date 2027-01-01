/* De eerste digitale camera, 's avonds op de werkbank. Er liggen precies zoveel penlites als de gok: eerst in het vak, dan in rijen en
   stapels op de bank, dan een muur tot het raam donker wordt, en ten slotte een centrale tot aan de horizon voor één foto van een kat. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { refit } from './narrow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import { BAY, FLOOR, FRONT, LONG, R, TV, WALL, WIN, bench, box1975, catPhoto, cell, cords, dusk, eye1975, lamp, lid, reel, room, shade, telly, townLights, wood } from './photolab.js';

const mix=(a,b,k)=>a+(b-a)*k, OUT=3.6, D=R*2+.003, UPW=D*.866;
/* Alle plekken op volgorde: het vak, stapels op de bank die naar buiten toe hoger worden, en een muur vanaf de vloer. */
function slots() {
  const S=[]; for (let k=0; k<4; k++) for (let i=0; i<10-(k%2); i++) S.push([(i-(9-k%2)/2)*D*1.045,BAY[1]+.03+R+k*UPW,FRONT-LONG/2+.03,k]);
  const pile=[], tall=x=>x<-1.9?Math.min(6,2+(-x-1.9)*3):x>2.2?Math.min(5,2+(x-2.2)*2.2):2; for (let z=0; z<2; z++) for (let k=0; k<15; k++) for (let i=-36; i<=36; i++) { const x=(i+(k%2)*.5)*D, edge=Math.min(x+7.6,7.6-x)/D; if (k>=tall(x)||edge<k*.5||(x>-1.9&&x<2.2&&k>1)) continue; pile.push([x,R+k*UPW,1.02+z*(LONG+.03),k*2.3+Math.abs(x)*.75+z*.35]); }
  pile.sort((a,b)=>a[3]-b[3]); const wall=[]; for (let k=0; k<39; k++) for (let i=-62; i<=62; i++) wall.push([(i+(k%2)*.5)*D,FLOOR+R+k*UPW,3.4,k*3+Math.abs(i)*.42]); wall.sort((a,b)=>a[3]-b[3]); // Het vak en de tafel vullen zich om en om: geen aantal past precies.
  const mixed=S.splice(0,4); while (S.length) { mixed.push(pile.shift(),...S.splice(0,2)); } mixed.push(...pile); return { S:[...mixed,...wall],desk:mixed.length };
}
const SKY=HEX+`uniform float uUp,uT; uniform sampler2D uGrit; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  vec3 heaven(vec3 d){ float y=d.y; vec3 c=mix(hex(255.,170.,96.),hex(214.,96.,104.),smoothstep(-.01,.10,y)); c=mix(c,hex(98.,58.,122.),smoothstep(.07,.24,y)); c=mix(c,hex(26.,28.,78.),smoothstep(.20,.60,y)); float az=atan(d.x,-d.z), k=texture2D(uGrit,vec2(az*.20,y*2.2)).r*.6+texture2D(uGrit,vec2(az*.6,y*5.)).g*.4; c=mix(c,hex(120.,52.,96.),smoothstep(.52,.66,k)*smoothstep(.02,.08,y)*smoothstep(.34,.12,y)*.7);
    vec2 q=vec2(az*30.,asin(clamp(y,-1.,1.))*30.), f=floor(q); float r=h2(f); return c+smoothstep(.18,.5,y)*step(.70,r)*smoothstep(.08+.05*h2(f+1.),.02,length(fract(q)-vec2(.3+.4*h2(f+7.),.3+.4*h2(f+3.))))*vec3(1.,.95,.86)*.9; }\n`;
const pylon=()=>bake((g,{ rod,ball })=>{ const c='#2a2440'; for (const s of [-1,1]) for (const q of [-1,1]) rod(g,c,[s*1.1,0,q*1.1],[s*.18,9.2,q*.18],.07); for (let i=0; i<6; i++) { const a=i*1.45, w=1.1-i*.155, v=w-.15; for (const q of [-1,1]) { rod(g,c,[-w,a,q*w],[v,a+1.4,q*v],.045); rod(g,c,[w,a,q*w],[-v,a+1.4,q*v],.045); } } for (const [y,w] of [[6.6,2.3],[8.0,1.7]]) { rod(g,c,[-w,y,0],[w,y,0],.09); for (const s of [-1,1]) { rod(g,c,[s*w,y,0],[0,y+.8,0],.05); rod(g,'#cfd6e4',[s*w,y,0],[s*w,y-.45,0],.07); } } });

let made;
export function firstPixels(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit, Q=V(); made??={ body:box1975(),eye:eye1975(),lid:lid(),reel:reel(),tv:telly(),room:room(),bench:bench(),lamp:lamp(),shade:shade(),cords:cords(),cells:[cell(18),cell(10),cell(6,0),cell(9,1)],pylon:pylon(),slots:slots() };
  const { S,desk }=made.slots, [hemi,sun,rim]=scene.children.filter(o=>o.isLight); mood(root,{ sky:.62,skyColor:'#aeb6e6',groundColor:'#7a4a30',key:1.5,keyColor:'#ffd3a0',rim:1.1,rimColor:'#8f8ff0' }); rim.position.set(-4,4,-5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; sun.shadow.bias=-.0006; scene.add(sun.target);
  const uUp={ value:0 }, uT={ value:0 }, sky=dome(root,SKY,{ uUp,uT,uGrit:{ value:grit() } }), skin=matte({ roughness:.72 }); shadows(skin); const put=(p,g,x=0,y=0,z=0,cast=true)=>{ const o=mesh(p,g,skin,x,y,z); o.castShadow=cast; o.receiveShadow=true; return o; };
  const lab=group(root); put(lab,made.room); const boards=wood(); boards.wrapS=boards.wrapT=THREE.RepeatWrapping; boards.repeat.set(3,1); const table=group(root); put(table,made.bench); const top=mesh(table,new THREE.BoxGeometry(30,.2,6.1),new THREE.MeshStandardMaterial({ map:boards,roughness:.55 }),0,-.10,-.30); top.receiveShadow=top.castShadow=true;
  mesh(lab,new THREE.PlaneGeometry(60,90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#6b5546',roughness:.7 }),0,FLOOR,41).receiveShadow=true;
  const [a,b,c,d]=WIN, view=new THREE.PlaneGeometry(b-a,d-c); mesh(lab,view,new THREE.MeshBasicMaterial({ map:dusk() }),(a+b)/2,(c+d)/2,WALL-.12); const town=mesh(lab,view,new THREE.MeshBasicMaterial({ map:townLights(),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false }),(a+b)/2,(c+d)/2,WALL-.11);
  // De groene golf op de oscilloscoop.
  const wave=mesh(table,new THREE.PlaneGeometry(1.0,.9),new THREE.ShaderMaterial({ transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{ uT },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; uniform float uT; void main(){ float y=.5+.26*sin(q.x*15.-uT*1.2)*(.6+.4*sin(q.x*4.+uT*.4)), e=abs(q.y-y); vec2 g=abs(fract(q*vec2(8.,6.))-.5); vec3 c=vec3(.25,1.,.55)*(smoothstep(.030,.0,e)+.35*smoothstep(.14,.0,e))+vec3(.03,.13,.08)*step(.46,max(g.x,g.y)); gl_FragColor=vec4(c,1.); }' }),-5.85,1.25,-.815);
  const stand=group(root,-2.75,0,-1.9), hood=group(stand,1.05,3.92,.45); put(stand,made.lamp); hood.rotation.set(-.50,0,.42); put(hood,made.shade,0,0,0,false); const bulb=mesh(hood,new THREE.SphereGeometry(.17,18,12),new THREE.MeshBasicMaterial({ color:'#fff0c8' }),0,.02,0), glow=new THREE.PointLight('#ffb765',26,13,1.7); hood.add(glow); glow.position.set(0,-.55,0);
  // De camera zelf: huis, lens met een eigen humeur, deksel, spoelen en een lampje.
  const cam=group(root,0,0,FRONT-.95); put(cam,made.body); const eye=group(cam,0,2.30,-.10); put(eye,made.eye); const door=group(cam,-BAY[0]-.02,(BAY[1]+BAY[2])/2,.985); put(door,made.lid); const reels=[-.2,.22].map(z=>mesh(cam,made.reel,skin,2.02,1.46,z)), led=mesh(cam,new THREE.SphereGeometry(.055,14,10),new THREE.MeshBasicMaterial(),.20,1.90,.99), pin=mesh(cam,new THREE.BoxGeometry(.016,.24,.01).translate(0,.10,0),new THREE.MeshBasicMaterial({ color:'#c8402e' }),.78,1.56,1.045); put(root,made.cords);
  const set=group(root,3.95,1.08,-1.35); set.rotation.y=-.10; put(set,made.tv); const seen={ uCat:{ value:catPhoto() },uLit:{ value:0 },uRow:{ value:0 },uT }, tube=mesh(set,new THREE.PlaneGeometry(1.72,1.48,12,10),new THREE.ShaderMaterial({ uniforms:seen,vertexShader:'varying vec2 q; void main(){ q=uv; vec3 p=position; p.z+=.05*(1.-dot(uv-.5,uv-.5)*3.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec2 q; uniform sampler2D uCat; uniform float uLit,uRow,uT; float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
      void main(){ vec2 e=abs(q-.5)*2.; float edge=smoothstep(1.,.93,max(e.x,e.y))*smoothstep(1.42,1.25,e.x+e.y*.0+length(e)*.55), row=1.-q.y, cat=texture2D(uCat,q).r, grain=h(floor(q*vec2(100.,86.))); float shown=smoothstep(uRow+.012,uRow-.012,row); float dot_=exp(-dot(q-.5,q-.5)*26.);
        float v=mix(.05+.10*grain,cat*(.92+.16*grain),shown); v=mix(dot_*.9,v,smoothstep(.10,.30,uLit)); v*=(.86+.14*sin(q.y*86.*6.2831)); v+=.5*exp(-abs(row-uRow)*70.)*step(uRow,.99)*smoothstep(.1,.3,uLit); vec3 c=mix(vec3(.012,.016,.022),vec3(.80,.94,1.)*v*(.25+1.05*uLit),step(.001,uLit)); gl_FragColor=vec4(c*edge+vec3(.01)*(1.-edge),1.);
        #include <colorspace_fragment>
      }` }),-.27,TV[1]/2+.10,.108); const shineTv=new THREE.PointLight('#bfe0ff',0,7,1.8); set.add(shineTv); shineTv.position.set(-.3,1.2,1.2);
  const sigh=batch(cam,new THREE.IcosahedronGeometry(1,2),new THREE.MeshStandardMaterial({ color:'#d9d3e6',transparent:true,opacity:.55,depthWrite:false,roughness:1 }),5);
  const cells=made.cells.slice(0,3).map((g,k)=>{ const m=batch(root,g,skin,[260,desk,S.length][k]); m.mesh.castShadow=k<2; m.mesh.receiveShadow=true; return m; });
  /* ---------- buiten: de centrale ---------- */
  const wild=group(root), land=mesh(wild,new THREE.PlaneGeometry(900,900).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#3c2f4c',roughness:1 }),0,FLOOR,-340); land.receiveShadow=true; const towers=batch(wild,made.cells[3],skin,1500); towers.mesh.receiveShadow=true;
  const POLES=[[-9,-20],[11,-30],[-19,-46],[25,-60],[-38,-86]], masts=batch(wild,made.pylon,skin,POLES.length); masts.update(POLES.length,(o,i)=>{ const [x,z]=POLES[i]; o.position.set(x,FLOOR,z); o.rotation.y=Math.atan2(-x,-z)*.5; o.scale.setScalar(1.25+.10*i); return '#ffffff'; });
  { const sag=(p,q,h)=>new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(...p),V((p[0]+q[0])/2,Math.min(p[1],q[1])-h,(p[2]+q[2])/2),V(...q)),16,.05,5), m=new THREE.MeshBasicMaterial({ color:'#1d1830' }), hook=(i,s)=>{ const [x,z]=POLES[i], k=1.25+.10*i, r=Math.atan2(-x,-z)*.5; return [x+Math.cos(r)*2.3*k*s,FLOOR+6.15*k,z-Math.sin(r)*2.3*k*s]; }; for (const s of [-1,1]) for (const [i,j] of [[0,2],[1,3],[2,4]]) mesh(wild,sag(hook(i,s),hook(j,s),1.6),m); for (const s of [-1,1]) for (const i of [0,1]) mesh(wild,sag([s*.4,1.6,-1.45],hook(i,s),1.4),m); }
  const see=lens(scene,item,{ near:.1,far:900,room:.95 }); let aim=()=>{}, n=0, first=true, was=null, span=0, shown=-1, field=-1; refit(scene,see,()=>aim()); const s={ l:0,on:0,open:0 };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (n) { s.l+=(lg-s.l)*(s.on<.02?1:k); if (Math.abs(lg-s.l)<.0015) s.l=lg; } s.on+=((n?1:0)-s.on)*glide(dt,4.5); if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0; uT.value=t;
      const l=s.l, on=s.on, out=n>0&&l>OUT, count=Math.min(S.length,on>.55?(l===lg&&n?n:Math.round(10**l)):0), juice=on*mix(.10,1,smooth(0,2.7,l)), dark=smooth(3.0,3.62,l)*on;
      if (out!==was) { was=out; lab.visible=!out; sky.visible=wild.visible=out; if (out) { hemi.intensity=.85; hemi.color.set('#8f8fd6'); hemi.groundColor.set('#5a3550'); sun.color.set('#ffb27c'); rim.intensity=2.0; rim.color.set('#ff9a70'); rim.position.set(1,1.1,-4); } else { hemi.intensity=.62; hemi.color.set('#aeb6e6'); hemi.groundColor.set('#7a4a30'); sun.color.set('#ffd3a0'); rim.intensity=1.1; rim.color.set('#8f8ff0'); rim.position.set(-4,4,-5); } shown=-1; }
      // Deksel open, lens omhoog zodra er genoeg stroom is. Met één batterij zucht hij alleen.
      door.rotation.y=-3.09*smooth(0,.75,on); const tired=on*smooth(1.0,.0,l), puff=(t*.22)%1; eye.rotation.x=.36*tired+.05*tired*Math.sin(t*1.38)-.05*smooth(1,3,l)*on; { const a=eye.rotation.x, p=a>0?.87:-.23; eye.position.set(0,2.30+p*Math.sin(a),-.10+p-p*Math.cos(a)); } // hij kantelt over zijn rand, niet door de kast
      sigh.update(tired>.05&&t?5:0,(o,i)=>{ const q=clamp(puff*1.6-i*.09); o.position.set(.55+.5*q+.10*i,2.55+.55*q+.06*i,.55+.3*q); o.scale.setScalar(tired*(.08+.17*q)*Math.sin(Math.PI*q)+1e-4); });
      led.material.color.setRGB(.20+3.2*juice,.03+.42*juice,.03+.10*juice); pin.rotation.z=.95-1.9*juice; reels.forEach((r,i)=>{ r.rotation.x=on*t*(.25+1.1*juice)*(i?1.1:.9); });
      seen.uLit.value=juice; seen.uRow.value=clamp(.33*l+.06*smooth(0,.3,l))*on*1.03; shineTv.intensity=9*juice*juice; town.material.color.setScalar(1.1*(1-dark)); const low=1-.55*dark; glow.intensity=26*low; bulb.material.color.setRGB(2.2*low,1.7*low,1.0*low);
      const level=out?2:count<=260?0:count<=desk?1:2; if (count!==shown) { shown=count; cells.forEach((m,i)=>{ m.mesh.visible=i===level; }); cells[level].update(out?desk:count,(o,i)=>{ const p=S[i]; o.position.set(p[0],p[1],p[2]); if (i%2&&level<2) o.rotation.y=Math.PI; o.rotation.z=rnd(i)*6; return ['#ffffff','#fff3e2','#f3f0ff'][i%3]; }); }
      if (out&&Math.abs(l-field)>.012) { field=l; const g=smooth(OUT,8.4,l), far=mix(210,330,g), big=mix(.85,1.15,g); let j=0, z=-13; const L=[]; while (z>-far&&L.length<1500) { const step=(2.2+(-z)*.044)*big, w=Math.min(190,16-z*.86), sz=step*.36; for (let x=-Math.floor(w/step)*step+(j%2)*step/2; x<=w&&L.length<1500; x+=step) { const v=rnd(j*57+Math.round(x*3)); if (POLES.some(([a,b])=>Math.abs(x-a)<3.2+sz&&Math.abs(z-b)<3.2+sz)) continue; L.push([x,z,sz,(.50+.42*v)*(1+1.9*g*smooth(90,300,-z)*(.5+.5*Math.sin(x*.021+1)))]); } z-=step*.9; j++; }
        towers.update(L.length,(o,i)=>{ const [x,z,r,h]=L[i], q=r/R; o.scale.set(q,q,q*h); o.rotation.x=-Math.PI/2; o.position.set(x,FLOOR+LONG/2*q*h,z); return ['#ffffff','#ffe9cf','#e9e2ff'][i%3]; }); }
      const N=count, w=out?mix(6.6,9.5,smooth(OUT,8.5,l)):mix(4.0,9.6,smooth(1.5,3.35,l)), x=mix(1.3,-.1,smooth(1.4,2.7,l)), lo=out?-1.2:mix(-.45,-7.3,smooth(3.0,3.5,l)), hi=out?mix(6.2,11.5,smooth(OUT,8.5,l)):mix(3.75,6.4,smooth(1.8,3.2,l));
      const r=Math.max(4.6,w*1.05); if (Math.abs(r/span-1)>.03) { span=r; const y=(lo+hi)/2; sun.target.position.set(x,y,0); sun.position.set(x-.75*r,y+1.35*r,1.5*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.05,far:r*5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.004*r; }
      aim=()=>{ see.used=0; const slim=smooth(1.05,.70,see.wide), tight=slim*smooth(2.4,.6,l); see.turn=mix(.30,.06,smooth(1.4,3.2,l))*(out?0:1)+.012*Math.sin(t*.12); see.tilt=mix(mix(.22,.13,smooth(1.8,3.3,l)),out?.10:.13,out?1:0); const thin=smooth(.56,.24,see.wide)*(out?.9:mix(.5,1,smooth(1.8,2.8,l))); for (const e of [-1,1]) { const X=x+e*w*(1-.16*tight)*(1-.42*thin)-.25*tight; see.put(X,lo,mix(1.3,3.0,smooth(1.2,2.4,l))); see.put(X,hi,-1.2); } }; aim();
    }};
}
