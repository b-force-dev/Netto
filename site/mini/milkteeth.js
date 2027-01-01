/* Tandjes in een stalen niervormige schaal bij de tandarts. Er liggen er precies zoveel als de gok; daarna loopt de schaal over,
   loopt de kamer vol als een ballenbak, en ten slotte steekt alleen de stoel nog uit de witte duinen. */
import * as THREE from 'three';
import { blotGeo, blotMaterial, matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { FLOOR, FRESH, MOST, TOP, WALL, WINDOW, brushes, cloth, curtain, dune, garden, heap, inDish, kidney, milkTeeth, mirror, pebbles, planks, room, roomEnv, tiling, tray, trolley } from './dentistroom.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { dome, grit, lens, shadows } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, WAVE=520, IDLE=3, FULL=Math.log10(MOST);
let made;
const parts=()=>made??={ teeth:milkTeeth(),dish:kidney() };
export function milkTeethDish(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit; parts(); const seats=heap();
  mood(root,{ sky:1.3,skyColor:'#f1fffb',groundColor:'#d9e6d8',key:3.1,keyColor:'#fff3d9',rim:.7,rimColor:'#c9fff0' }); const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); rim.position.set(6,4,-6); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=2.6; sun.shadow.bias=-.0005; scene.add(sun.target);
  const uT={ value:0 }; const airy=matte({ roughness:.75,emissive:'#eafff8',emissiveIntensity:.13 }); shadows(airy); dome(root,FRESH,{ uT,uGrit:{ value:grit() } }); const env=roomEnv(), skin=matte({ roughness:.62 }); shadows(skin); const steel=new THREE.MeshStandardMaterial({ color:'#dfe9e8',metalness:1,roughness:.20,envMap:env,envMapIntensity:1.0,side:THREE.DoubleSide }), enamel=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.30,envMap:env,envMapIntensity:.45,emissive:'#a89878',emissiveIntensity:.05 }), put=(p,g,m,x=0,y=0,z=0,cast=true)=>{ const o=mesh(p,g,m,x,y,z); o.castShadow=cast; o.receiveShadow=true; return o; };
  /* ---------- de kamer ---------- */
  const place=group(root), [walls,seat]=room(), tile=tiling(), wood=planks(), [wx,wy,ww,wh]=WINDOW; tile.repeat.set(26,4.4); wood.repeat.set(9,9); put(place,walls,airy,0,0,0,false);
  const flat=(c,map,r=.8)=>new THREE.MeshStandardMaterial({ color:c,map,roughness:r,emissive:map?'#ffffff':'#000000',emissiveMap:map,emissiveIntensity:.20 }), low=4-FLOOR; for (const [a,b] of [[-90,wx-ww/2],[wx+ww/2,90]]) { const g=new THREE.PlaneGeometry(b-a,low), uv=g.attributes.uv; for (let i=0; i<uv.count; i++) uv.setXY(i,(i%2?b:a)/7,uv.getY(i)*low/7); mesh(place,g,flat('#ffffff',tile,.35),(a+b)/2,4-low/2,WALL); } tile.repeat.set(1,1); { const h=wy-wh/2-FLOOR, g=new THREE.PlaneGeometry(ww,h), uv=g.attributes.uv; for (let i=0; i<uv.count; i++) uv.setXY(i,(wx+(i%2?1:-1)*ww/2)/7,uv.getY(i)*h/7); mesh(place,g,flat('#ffffff',tile,.35),wx,FLOOR+h/2,WALL); }
  mesh(place,new THREE.PlaneGeometry(180,120).rotateX(-Math.PI/2),flat('#ffffff',wood,.6),0,FLOOR,WALL+60).receiveShadow=true; mesh(place,new THREE.PlaneGeometry(ww+16,wh+10),new THREE.MeshBasicMaterial({ map:garden() }),wx,wy,WALL-3.5);
  const veil=new THREE.MeshStandardMaterial({ color:'#ffffff',emissive:'#dff5ee',emissiveIntensity:.35,roughness:1,transparent:true,opacity:.80,side:THREE.DoubleSide }), drape=curtain(), drapes=[-1,1].map(s=>mesh(place,drape,veil,wx+s*(ww/2+.6),wy+.2,WALL+1.0));
  const chair=put(root,seat,airy,8.6,FLOOR+7.9,-14,false); chair.rotation.y=-.95;
  /* ---------- de tafel ---------- */
  put(root,trolley(),airy,0,0,0,false).receiveShadow=false; put(root,tray(),steel); put(root,cloth(),flat('#6db9c4',null,.95)); put(root,made.dish,steel).scale.y=.74; const cup=group(root,-5.7,0,-2.5); put(cup,brushes(),skin); const glass=mesh(cup,new THREE.CylinderGeometry(.92,.76,2.3,36,1,true).translate(0,1.15,0),new THREE.MeshStandardMaterial({ color:'#c9f4ee',metalness:.1,roughness:.08,envMap:env,envMapIntensity:1.3,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false })); glass.renderOrder=3; put(root,mirror(),skin,5.3,.0,.9).rotation.y=1.0;
  /* ---------- tandjes ---------- */
  const kinds=made.teeth.map(([a,b],k)=>[a,b].map(g=>{ const o=batch(root,g,enamel,[70,MOST,MOST,MOST][k]); o.mesh.castShadow=true; o.mesh.receiveShadow=true; return o; })), soft=batch(root,blotGeo(),blotMaterial('#21454c',.62),128), sea=group(root), shoal=[0,1].map(k=>{ const o=batch(sea,made.teeth[3][k],enamel,WAVE); o.mesh.receiveShadow=true; return o; });
  const bed=new THREE.PlaneGeometry(420,300,84,60).rotateX(-Math.PI/2), rest=bed.attributes.position.array.slice(), ivory=pebbles(); ivory.repeat.set(60,43); for (let i=0; i<rest.length; i+=3) { const x=rest[i], z=rest[i+2]; rest[i]=Math.sign(x)*(Math.abs(x)/210)**1.7*210; rest[i+2]=mix(z,Math.sign(z)*(Math.abs(z)/150)**1.7*150,1)-40*smooth(0,1,Math.abs(z)/150)*(z<0?1:0); } { const uv=bed.attributes.uv; for (let i=0; i<uv.count; i++) uv.setXY(i,rest[i*3]/420,rest[i*3+2]/300); } const ground=mesh(sea,bed,flat('#f6f4ee',ivory,.55)); ground.receiveShadow=true;
  const WAVES=Array.from({ length:WAVE },(_,i)=>{ const u=(i+.5)/WAVE, d=3.2*(48/3.2)**(u**.78), a=(rnd(i*3.1+2)-.5)*tau; return [Math.sin(a)*d*1.35,-Math.cos(a)*d*(Math.cos(a)>0?1.15:.8),d]; });
  const see=lens(scene,item,{ near:.2,far:900,room:.95 }); let aim=()=>{}, n=0, first=true, drawn='', swell=-1, span=0; refit(scene,see,()=>aim()); const s={ l:Math.log10(IDLE),c:0 }, crest=new Float32Array(48*32), DEEP=new THREE.Color('#b3a78f'), shade=new THREE.Color(), tint=['#ffffff','#fff8ea','#f7f4ec','#fffdf6'].map(c=>new THREE.Color(c));
  function light(r,y) { if (Math.abs(r/span-1)<.05) return; span=r; sun.target.position.set(0,y,-.12*r); sun.position.set(-1.25*r,y+1.55*r,.55*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.05,far:r*5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=(r>14?.0075:.0035)*r; }
  return { width:4,height:4,dir:[0,.4,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      const k=first?1:glide(dt,4.5); if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const goal=Math.min(seats.length,n||0), lg=Math.log10(Math.max(1,n||IDLE)), tail=goal?6+goal*.10:0; s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0015) s.l=lg; s.c+=(goal+tail-s.c)*k; if (Math.abs(goal+tail-s.c)<.05*tail+.02) s.c=goal+tail; const l=s.l, count=Math.max(0,Math.min(goal,Math.ceil(s.c))); uT.value=t;
      // Weinig tandjes: iets groter, zodat er ook aan die ene iets te zien is.
      const size=.53*(1+.85/Math.max(1,count)**.55), lod=count<=70?0:count<=240?1:2, sharp=Math.round(170*(1-.6*smooth(3.0,3.25,l))*(1-smooth(3.70,3.84,l))), dim=Math.round(11*(1-smooth(4,6,l)))*.05, key=lod+'|'+sharp+'|'+dim+'|'+count+'|'+s.c.toFixed(2);
      if (key!==drawn) { drawn=key; soft.update(Math.min(128,count),(o,i)=>{ const [x,y,z]=seats[i], a=count===1, near=1-clamp((s.c-i)/tail); o.position.set(a?.1:x,.066,a?-.45:z); o.scale.setScalar(y<.5?size*1.25*(1-.7*near):1e-4); });
        // Diepte onder de bovenste laag geeft de schaduw ertussen; boven de 900 krijgen de voorste tandjes de fijne vorm en de bedolven tandjes de grofste.
        crest.fill(-9); const cell=([x,y,z])=>Math.round((y*.95-z*.31)/.42+9)*48+Math.round(x/.42+24), front=([x,y,z])=>z*.95+y*.31; for (let i=0; i<count; i++) { const e=cell(seats[i]), v=front(seats[i]); for (const d of [0,1,-1,48,-48]) crest[e+d]=Math.max(crest[e+d],v-(d?.10:0)); }
        const under=i=>crest[cell(seats[i])]-front(seats[i]), sets=[0,1,2,3].map(()=>[[],[]]); let fine=null; if (lod===2) { const score=Array.from({ length:count },(_,i)=>seats[i][2]+.35*seats[i][1]-(under(i)>.75?50:0)); fine=new Set(score.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,sharp).map(q=>q[1])); }
        for (let i=0; i<count; i++) sets[lod<2?lod:fine.has(i)?1:under(i)>.52||l>FULL+.6?3:2][i%3===2?1:0].push(i);
        kinds.forEach((pair,q)=>pair.forEach((b,j)=>{ const list=sets[q][j]; b.mesh.visible=list.length>0; if (list.length) b.update(list.length,(o,m)=>{ const i=list[m], [x,y,z]=seats[i], f=1-clamp((s.c-i)/tail), one=count===1; o.position.set(one?.1:x,y+(size-.53)*.42+3.2*f*f,one?-.45:z);
          // De meeste liggen op hun zij, zodat je kroon en wortels ziet.
          const side=rnd(i+71)<.5?-1:1; if (count<4) o.rotation.set(j?-1.35:-.10+.1*i,.35+i*2.1,j?.3:0); else if (rnd(i*7+5)<.68) o.rotation.set(.9*(rnd(i+17)-.5)-.25,1.5*(rnd(i+43)-.5),side*(.75+1.25*rnd(i+29)),'YXZ'); else o.rotation.set((rnd(i+17)-.5)*1.6,rnd(i+43)*tau,(rnd(i+71)-.5)*1.4,'XYZ');
          o.scale.setScalar(size*(.92+.16*rnd(i*3))); return shade.copy(tint[i%4]).lerp(DEEP,dim*smooth(.24,1.4,under(i))); }); })); }
      // Het peil stijgt van de vloer tot het tafelblad; daarna zakt de kamer onder de duinen weg.
      const over=clamp((l-FULL)/(4.7-FULL)), flood=over**.5*(1.5-.5*over), deep=smooth(4.9,7.6,l), big=clamp((l-FULL)/(8.4-FULL))**.8, amp=mix(.12,1,smooth(4.4,8.2,l)); sea.visible=l>FULL+.004; shoal.forEach(b=>{ b.mesh.visible=l>3.85; }); sea.position.y=mix(FLOOR-.3,.12,flood)+.34*deep; place.position.y=-(TOP+16)*deep; place.visible=deep<.999; chair.position.set(mix(8.6,15.5,deep),FLOOR+7.9+mix(0,5.2,deep),-14); chair.rotation.set(-.10*deep,-.95,.16*deep);
      if (sea.visible&&Math.abs(amp-swell)>.004) { swell=amp; const P=bed.attributes.position; for (let i=0; i<P.count; i++) { const x=rest[i*3], z=rest[i*3+2]; P.setXYZ(i,x,dune(x,z)*amp-.10,z); } P.needsUpdate=true; bed.computeVertexNormals(); shoal.forEach((b,j)=>b.update(WAVE/2,(o,m)=>{ const i=m*2+j, [x,z,d]=WAVES[i], q=.43*(1+d*(z>0?.028:.075)); const hide=inTray(x,z)&&amp<2?0:1; o.position.set(x,dune(x,z)*amp+.10*q,z); o.rotation.set(rnd(i+17)*tau,rnd(i+43)*tau,rnd(i+71)*tau); o.scale.setScalar(Math.max(1e-3,q*hide*(.85+.3*rnd(i)))); return tint[i%4]; })); }
      hemi.intensity=mix(1.3,.9,deep); sun.intensity=mix(3.1,3.4,deep); drapes.forEach((d,i)=>{ d.rotation.y=.05*Math.sin(t*.5+i*2); d.scale.x=1+.03*Math.sin(t*.7+i); });
      const few=smooth(1.2,0,l), w=mix(mix(4.1,3.5,few),17,big), hi=mix(mix(5.7,4.1,few),15,big); light(mix(8.2,24,big),0);
      aim=()=>{ see.used=0; const thin=smooth(.75,.3,see.wide); see.turn=.05+.012*Math.sin(t*.12); see.tilt=mix(mix(.33,.50,few),.23,smooth(2.6,6,l)); for (const e of [-1,1]) { see.put(e*w*mix(1,mix(.88,.52,big),thin),0,.6); see.put(e*w*.4,hi*mix(1,mix(.8,.6,big),thin),-1); } see.put(0,-.2,mix(2.1,7,big)); }; aim();
    }};
}
const inTray=(x,z)=>Math.hypot(x/4.4,z/2.8)<1;
milkTeethDish.pieces=[parts,heap,room,trolley];
