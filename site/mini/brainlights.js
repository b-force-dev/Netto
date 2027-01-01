/* Hersenen van opaal in een anatomisch theater bij nacht. Elk lichtje is één miljard zenuwcellen, met draadjes naar zijn buren.
   Het licht begint op één plek voorin en kruipt bij elke gok verder naar achteren, terwijl de zaal meegloeit. Pas bij vele duizenden
   waaieren de lichtjes langzaam uit tot een sterrenstelsel en stijgen de hersenen op. */
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { glowTexture } from '../models.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { FLOOR, TIERS, baluster, hall, nightSky, paneFrame, paneShape, panes, posts, table, tier, tiles } from './nighttheatre.js';
import { lens, shadows } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, OPAL='#e6bfe0', PALE='#fff1f6', VIOLET='#b489cf', EXACT=1000, MOST=2400, STRAY=7000, THREADS=700;
// Windingen: een som van golven met dezelfde lengte geeft kronkelende plooien van gelijke breedte. De videokaart rekent dezelfde som per beeldpunt uit.
const WAVES=16, FINE=31, DEEP=.036, GROOVE=.44, waves=Array.from({ length:WAVES },(_,i)=>{ const y=1-2*(i+.5)/WAVES, r=Math.sqrt(1-y*y), a=i*2.399963; return [Math.sin(a)*r*FINE,y*FINE,Math.cos(a)*r*FINE,rnd(i*7+3)*6.283]; });
const crease=(x,y,z)=>{ let s=0; for (const [a,b,c,d] of waves) s+=Math.cos(a*x+b*y+c*z+d); s/=Math.sqrt(WAVES/2)*GROOVE; return Math.exp(-s*s); };
const model=slow(function* () {
  const c=new Clay(OPAL,.07);
  c.ball([.31,.12,.05],[.36,.54,.86],{ both:true,k:.05 }).ball([.32,.06,.55],[.32,.4,.44],{ both:true }).ball([.32,.1,-.52],[.33,.42,.46],{ both:true }).ball([.46,-.27,.22],[.23,.21,.55],{ both:true,k:.05,rot:[-.2,.1,0] }).ball([.4,.24,.0],[.33,.42,.64],{ both:true })
    .slab([0,.6,0],[.016,.86,2.4],.008,{ cut:true,k:.045 }).tube([[.7,-.16,.62],[.8,-.02,.2],[.78,.12,-.18]],[.02,.026,.012],{ cut:true,k:.06 }).tube([[-.7,-.16,.62],[-.8,-.02,.2],[-.78,.12,-.18]],[.02,.026,.012],{ cut:true,k:.06 });
  for (let i=0; i<9; i++) c.paint([(i%3-1)*.4,.52-.1*i,.5-.14*i],[.4,.18,.36],PALE,{ soft:1,power:.5 });
  const top=yield* c.sculpt({ cell:.036,box:[-.92,-.6,-1.12,.92,.78,1.12],shade:.8 }), p=top.attributes.position, n=top.attributes.normal;
  for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i), k=smooth(-.5,-.36,y-.22*smooth(0,-.6,z)), d=-DEEP*.75*crease(x,y,z)*k; p.setXYZ(i,x+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d); if (i%2048===0) yield; }
  // Vaste plekken voor de lichtjes, op de windingen en niet in de gleuven; de eerste voorin, aan de kant die je ziet. Het verlichte stuk groeit bij elk lichtje een beetje, en wordt tegelijk dichter.
  const L=[]; let stuck=0; for (let i=0; L.length<MOST&&i<110000; i++) {
    const k=Math.floor(rnd(i*1.37+5)*p.count), x=p.getX(k), y=p.getY(k), z=p.getZ(k), a=n.getX(k), m=L.length; if (i%2048===0) yield;
    if (y<-.4||m<900&&x<.12-.10*smooth(100,900,m)||a<(m<900?.62-.85*smooth(12,900,m):-2)||y<-.24-.16*smooth(20,400,m)||Math.hypot(x-.48,y-.16,z-.66)>.19*(m+1)**.31||crease(x,y,z)>.35) continue;
    const need=Math.min(.24,.19*(m+1)**.31/Math.sqrt(m+1))*.72/(1+stuck++/40); if (need&&L.some(q=>Math.hypot(q[0]-x,q[1]-y,q[2]-z)<need)) continue; L.push([x,y,z,a,n.getY(k),n.getZ(k)]); stuck=0;
  }
  yield;
  // Elk stukje huid weet welk lichtje er het eerst vlakbij komt; dan gloeit het mee.
  const born=new Float32Array(p.count).fill(1e6), near=new Float32Array(p.count), REACH=.15, bins=new Map(), key=(i,j,k)=>i*10000+j*100+k; L.slice(0,EXACT).forEach((q,i)=>{ const a=[0,1,2].map(e=>Math.floor((q[e]+2)/REACH)); for (let u=-1; u<2; u++) for (let v=-1; v<2; v++) for (let w=-1; w<2; w++) { const h=key(a[0]+u,a[1]+v,a[2]+w); if (!bins.has(h)) bins.set(h,[]); bins.get(h).push(i); } });
  for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i); for (const j of bins.get(key(Math.floor((x+2)/REACH),Math.floor((y+2)/REACH),Math.floor((z+2)/REACH)))||[]) { const q=L[j], d=Math.hypot(q[0]-x,q[1]-y,q[2]-z)/REACH; if (d<1&&(1-d)>near[i]*1.25+.02) { if (near[i]<.35) born[i]=j; near[i]=Math.max(near[i],1-d); } } if (i%4096===0) yield; }
  top.setAttribute('aBorn',new THREE.BufferAttribute(born,1)); top.setAttribute('aNear',new THREE.BufferAttribute(near,1));
  const e=new Clay(VIOLET,.06); e.ball([.2,-.46,-.56],[.32,.22,.3],{ both:true }).ball([0,-.47,-.54],[.14,.17,.25]).rough((x,y,z)=>.017*(Math.abs(Math.sin((y+.18*Math.abs(x)+.05*z)*44))-.6)); const s=new Clay('#d9b6dc',.06); s.tube([[0,-.3,-.12],[0,-.52,-.13],[0,-.72,-.12]],[.17,.16,.12]).ball([0,-.5,-.12],[.18,.14,.15]);
  return { top,rest:join([[yield* e.sculpt({ cell:.030,box:[-.58,-.74,-.92,.58,-.18,-.2],shade:.9 }),null,{ gloss:.4 }],[yield* s.sculpt({ cell:.04,box:[-.26,-.9,-.4,.26,-.2,.12],shade:.8 }),null,{ gloss:.4 }]]),L };
});
function opal(uCount,uAll) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.34 });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ wave:{ value:waves.map(w=>new THREE.Vector4(...w)) },uCount,uAll });
    sh.vertexShader='attribute float aBorn,aNear; uniform float uCount; varying vec3 vRaw,vOut; varying float vLit;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRaw=position; vOut=normal; vLit=aNear*aNear*clamp(uCount-aBorn,0.,1.);');
    sh.fragmentShader=`varying vec3 vRaw,vOut; varying float vLit; uniform float uAll; uniform vec4 wave[${WAVES}]; uniform mat3 normalMatrix; float gFold;\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float ff=0.; vec3 fg=vec3(0.); for(int i=0;i<${WAVES};i++){ float a=dot(wave[i].xyz,vRaw)+wave[i].w; ff+=cos(a); fg-=sin(a)*wave[i].xyz; }
        float nn=${(1/Math.sqrt(WAVES/2)).toFixed(4)}; ff*=nn; fg*=nn; float keep=smoothstep(-.5,-.36,vRaw.y-.22*smoothstep(0.,-.6,vRaw.z)); gFold=exp(-ff*ff/${(GROOVE*GROOVE).toFixed(4)})*keep; vec3 slope=${(DEEP*2/GROOVE/GROOVE).toFixed(4)}*ff*gFold*fg;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.17,.50),gFold*gFold*.92);`)
      .replace('#include <normal_fragment_maps>','vec3 up=normalize(vOut); slope-=up*dot(slope,up); normal=normalize(normalMatrix*(up-slope*.9));')
      // Opaal: een koele rand, en van binnen uit licht waar een lichtje zit.
      .replace('#include <emissivemap_fragment>',`float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4); totalEmissiveRadiance+=vec3(.34,.36,.95)*edge*.60+vec3(.95,.20,.62)*gFold*gFold*.34+vec3(.10,.03,.14);
        totalEmissiveRadiance+=vec3(1.,.40,.14)*vLit*.80+mix(vec3(.34,.08,.36),vec3(1.,.50,.26),gFold)*uAll;`); };
  m.customProgramCacheKey=()=>'opaal'; shadows(m); m.customProgramCacheKey=()=>'opaal'; return m;
}

let made;
export function brainLights(root,kit) {
  const scene=root.parent, { group,mesh,batch }=kit; made??={ hall:hall(),post:baluster(),posts:posts(),pane:paneShape(),frame:paneFrame(),table:table() }; const { top,rest,L }=model();
  mood(root,{ sky:.62,skyColor:'#7f7be0',groundColor:'#50306a',key:2.6,keyColor:'#c9d2ff',rim:1.3,rimColor:'#8f7bff',from:[-6,13,8] }); const [hemi,moon,rim]=scene.children.filter(o=>o.isLight); rim.position.set(5,6,-7); moon.castShadow=true; moon.shadow.mapSize.set(1024,1024); moon.shadow.radius=5; moon.shadow.bias=-.0008; moon.shadow.normalBias=.03; Object.assign(moon.shadow.camera,{ left:-9,right:9,top:9,bottom:-9,near:1,far:40 }); moon.shadow.camera.updateProjectionMatrix();
  scene.background=new THREE.Color('#1b1436'); const skin=matte({ roughness:.62 }); shadows(skin); const put=(p,g,cast=false)=>{ const o=mesh(p,g,skin); o.castShadow=cast; o.receiveShadow=true; return o; };
  put(root,made.hall); put(root,made.table,true); const floor=tiles(); floor.repeat.set(9,20); mesh(root,new THREE.PlaneGeometry(36,80).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:floor,roughness:.42 }),0,FLOOR,25).receiveShadow=true;
  const post=batch(root,made.post,skin,made.posts.length); post.mesh.receiveShadow=true; post.update(made.posts.length,(o,i)=>{ const [x,y,z,a,big]=made.posts[i]; o.position.set(x,y,z); o.rotation.y=a; if (big) o.scale.set(2.1,1,2.1); return big?'#c9a58a':'#ffffff'; });
  const glass=new THREE.MeshBasicMaterial({ map:nightSky() }), pane=batch(root,made.pane,glass,panes.length), frame=batch(root,made.frame,skin,panes.length); { const uv=made.pane.attributes.uv, p=made.pane.attributes.position; for (let i=0; i<uv.count; i++) uv.setXY(i,(p.getX(i)+1)/2,p.getY(i)/4.6); const at=(o,i)=>{ const a=panes[i]; o.position.set(Math.sin(a)*13.95,tier(TIERS-1).y+2.7,Math.cos(a)*13.95); o.rotation.y=a+Math.PI; return ''; }; pane.update(panes.length,at); frame.update(panes.length,at); }
  // Een baan maanlicht valt van linksboven op de tafel.
  const uT={ value:0 }, beam=mesh(root,new THREE.CylinderGeometry(.75,2.3,15,40,1,true).translate(0,7.5,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{ uT },vertexShader:'varying vec3 n,v; varying float h; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=p.xyz; n=normalMatrix*normal; h=uv.y; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,v; varying float h; void main(){ float k=pow(abs(dot(normalize(n),normalize(v))),2.2); gl_FragColor=vec4(vec3(.50,.58,1.)*k*(.05+.11*h)*smoothstep(0.,.12,h),1.); }' }),0,-.02,0); beam.quaternion.setFromUnitVectors(V(0,1,0),V(-6,13,8).normalize()); beam.renderOrder=4;
  /* ---------- hersenen en lichtjes ---------- */
  const uCount={ value:0 }, uAll={ value:0 }, uWeb={ value:1 }, turn=group(root,0,1.42,0), core=group(turn,0,0,0), brain=mesh(core,top,opal(uCount,uAll)), stem=mesh(core,rest,matte({ roughness:.6,emissive:'#3b1c52',emissiveIntensity:.7 })); for (const o of [brain,stem]) o.castShadow=o.receiveShadow=true; stem.position.z=.10; brain.position.z=.10;
  const lamp=new THREE.PointLight('#ffab8a',0,40,.55); turn.add(lamp); lamp.position.set(0,.35,0);
  const points=(pos,ids,size,color,opacity,add,parent)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',pos); g.setAttribute('aId',ids); const m=new THREE.PointsMaterial({ map:glowTexture(),size,color,opacity,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending });
    m.onBeforeCompile=sh=>{ sh.uniforms.time=uT; sh.vertexShader='attribute float aId; uniform float time; varying float vLit;\n'+sh.vertexShader.replace('gl_PointSize = size;','float w=sin(time*(.7+fract(aId*.37)*1.3)+aId*2.4); vLit=.74+.26*w; gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.-.34/length(mvPosition.xyz)),1.); gl_PointSize=size*(.9+.2*w);'); sh.fragmentShader='varying float vLit;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vLit;\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>'lichtje';
    const q=new THREE.Points(g,m); q.frustumCulled=false; q.renderOrder=3; parent.add(q); return q; };
  const spots=L.map(([x,y,z,a,b,c])=>[x+a*.045,y+b*.045,z+c*.045+.10]), at=new THREE.Float32BufferAttribute(spots.flat(),3), ids=new THREE.Float32BufferAttribute(spots.map((_,i)=>i),1), halo=points(at,ids,1,'#ff8a2e',.70,true,core), heart=points(at,ids,.4,'#fffbe6',1,false,core);
  // Draadjes: elk nieuw lichtje zoekt zijn dichtstbijzijnde buur; de boog gaat over de huid heen.
  const wires=[], along=[], own=[], BITS=10; for (let i=1; i<Math.min(THREADS,L.length); i++) { let j=0, far=9; for (let k=0; k<i; k++) { const d=Math.hypot(...[0,1,2].map(e=>L[k][e]-L[i][e])); if (d<far) { far=d; j=k; } } const p=u=>[0,1,2].map(e=>mix(spots[i][e],spots[j][e],u)+(L[i][3+e]+L[j][3+e])*.5*far*.62*Math.sin(Math.PI*u)); for (let b=0; b<BITS; b++) { wires.push(...p(b/BITS),...p((b+1)/BITS)); along.push(b/BITS,(b+1)/BITS); own.push(i,i); } }
  const web=new THREE.BufferGeometry(); web.setAttribute('position',new THREE.Float32BufferAttribute(wires,3)); web.setAttribute('aU',new THREE.Float32BufferAttribute(along,1)); web.setAttribute('aI',new THREE.Float32BufferAttribute(own,1)); const thread=new THREE.LineSegments(web,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uT,uWeb },vertexShader:'attribute float aU,aI; varying float u,i; void main(){ u=aU; i=aI; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying float u,i; uniform float uT,uWeb; void main(){ float s=fract(uT*.35+fract(i*.618)), d=abs(u-s*1.4+.2); gl_FragColor=vec4(mix(vec3(1.,.56,.32),vec3(1.,.92,.75),exp(-d*9.))*(.42+1.5*exp(-d*9.))*uWeb,1.); }' })); web.setDrawRange(0,0); thread.frustumCulled=false; thread.renderOrder=3; core.add(thread);
  // Wat niet meer past waaiert uit: een schijf met twee armen, en lichtjes op de leuningen.
  const drift=group(root,0,2.9,0), S=[], SC=[], c=new THREE.Color(); drift.rotation.set(.46,0,-.20); for (let i=0; i<STRAY; i++) { const q=Math.sqrt((i+.5)/STRAY), r=2.6+q*7.6, arm=(i%2)*Math.PI+2.2*Math.log(r), a=arm+(rnd(i*3)-.5)*(rnd(i*5+1)<.78?.50:3.1); S.push(Math.sin(a)*r,(rnd(i*7)+rnd(i*11+3)-1)*(.75-.45*q),Math.cos(a)*r); c.set(rnd(i+5)<.12?'#ffffff':q<.35?'#ffc07a':q<.65?'#ff8fc0':'#8fa6ff'); SC.push(c.r,c.g,c.b); }
  const strayAt=new THREE.Float32BufferAttribute(S,3), strayId=new THREE.Float32BufferAttribute(Array.from({ length:STRAY },(_,i)=>i),1), stray=points(strayAt,strayId,.34,'#ffffff',.9,true,drift); stray.geometry.setAttribute('color',new THREE.Float32BufferAttribute(SC,3)); stray.material.vertexColors=true; stray.geometry.setDrawRange(0,0);

  const see=lens(scene,{}, { near:.1,far:120,room:.95 }); let aim=()=>{}, n=0, first=true; refit(scene,see,()=>aim()); const s={ l:0,on:0 };
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); if (n) { s.l+=(lg-s.l)*(s.on<.02?1:k); if (Math.abs(lg-s.l)<.0015) s.l=lg; } s.on+=((n?1:0)-s.on)*glide(dt,5); if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0;
      const l=s.l, on=s.on, N=on>.4?(l===lg&&n?n:Math.round(10**l)):0, count=Math.min(MOST,N), free=smooth(3.1,8.2,l)*on, big=smooth(4,8,l)*on; uT.value=t;
      const size=.10+.30/(1+count/7)+.05*smooth(3.4,7,l); uWeb.value=1/(1+count/260); halo.geometry.setDrawRange(0,count); heart.geometry.setDrawRange(0,count); halo.material.size=size*1.35; heart.material.size=size*.55; web.setDrawRange(0,Math.max(0,Math.min(count,THREADS)-1)*BITS*2);
      uCount.value=count; uAll.value=.03+on*(.42*smooth(2.6,5.6,l)+.5*smooth(5,9,l)); lamp.intensity=.3+on*(1.1*l+.16*l*l); hemi.intensity=.5+on*.17*l; moon.intensity=2.7-on*(.25+.19*l); stray.geometry.setDrawRange(0,Math.round(STRAY*free)); drift.rotation.y=.4+t*.035; stray.material.size=.30+.24*free;
      turn.rotation.y=-1.32+.16*Math.sin(t*.21); brain.material.color.setScalar(.86-.46*on*(1-.5*smooth(2.4,5,l))); const lift=1.55*big; turn.position.y=1.42+lift+(.012+.05*big)*Math.sin(t*.8); core.rotation.z=.10*big*Math.sin(t*.33); turn.scale.setScalar(1+.95*big);
      aim=()=>{ see.used=0; see.turn=.03*Math.sin(t*.11); see.tilt=mix(.085,.17,big); const w=mix(1.52,5.6,big), lo=mix(-.12,-.9,big), hi=mix(2.42,6.2,big), slim=1-.40*big*smooth(.8,.35,see.wide); for (const e of [-1,1]) { see.put(e*w*slim,lo,mix(.8,2,big)); see.put(e*w*slim,hi,0); } }; aim();
    }};
}
brainLights.pieces=[model,hall];
