// Twee klimmers op de top van de Everest, boven een zee van wolken. Hoe langer ze blijven, hoe verder de dag gaat: middag, avondrood, nacht met een tentje.
import * as THREE from 'three';
import { join, orb, wire, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd, V } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { figure } from './people.js';

// De kam loopt van links achter naar rechts voor; bovenop is het net vlak genoeg om te staan.
const rise=(x,z)=>{
  const u=x*.94+z*.34, v=z*.94-x*.34, w=v>0?.86:1.35;
  const y=-.27*Math.max(0,Math.abs(u)-.75)**1.42*(u<0?1.15:1)-w*(Math.sqrt(v*v+.3)-.548)+.5*Math.exp(-((x+2.45)**2+(z+.7)**2)*.8), rough=Math.min(1,Math.hypot(x,z)/2.4);
  return y+rough*((noise(x*.9+7,2,z*.9)-.5)*.75+(noise(x*2.6+3,5,z*2.6)-.5)*.3+(noise(x*7,1,z*7)-.5)*.07)+.035*Math.sin(x*3+z)*(1-rough);
};
export function massif(w,h,cols,rows,height,tint) {
  const g=new THREE.PlaneGeometry(w,h,cols,rows).rotateX(-Math.PI/2), p=g.attributes.position, clr=new Float32Array(p.count*3), c=new THREE.Color();
  for (let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)));
  g.computeVertexNormals(); const n=g.attributes.normal;
  for (let i=0;i<p.count;i++) { c.set(tint(p.getX(i),p.getY(i),p.getZ(i),n.getY(i))); clr.set([c.r,c.g,c.b],i*3); }
  g.setAttribute('color',new THREE.BufferAttribute(clr,3)); return g;
}
const summit=()=>massif(15,11,130,100,rise,()=>'#ffffff');
export const peak=seed=>massif(8,5,70,46,(x,z)=>{ const a=Math.atan2(x,z), r=Math.hypot(x*.62,z)*(1+.2*Math.sin(a*4+seed)+.1*Math.sin(a*9+seed*2)); return 2.9*Math.max(0,1-r/2.4)**1.15+(noise(x*2+seed,1,z*2)-.5)*.35; },()=>'#ffffff');
/* Sneeuw op de vlakke stukken en gelaagd gesteente waar het steil is, per beeldpunt berekend zodat de randen scherp blijven. */
export function alpine(steep) {
  const m=new THREE.MeshStandardMaterial({ roughness:.8 });
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vAt,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    sh.fragmentShader=`varying vec3 vAt,vUp;
      float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float crag(vec3 p){ return .55*hn(p*vec3(2.5,1.2,2.5))+.27*hn(p*vec3(4.,7.,4.))+.18*hn(p*vec3(10.,17.,10.)); }
      float gBare;\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cr=crag(vAt); gBare=smoothstep(.0,.05,(1.-normalize(vUp).y)*.62+(cr-.5)*1.15-${steep}-.5*smoothstep(-.75,-.25,vAt.y));
        vec3 stone=mix(vec3(.075,.085,.15),vec3(.25,.21,.23),hn(vec3(vAt.x*.8,vAt.y*13.+cr*3.,vAt.z*.8))); diffuseColor.rgb*=mix(vec3(.84,.9,.98)*(.93+.12*hn(vAt*2.3)),stone,gBare);`)
      .replace('#include <normal_fragment_maps>',`float hgt=cr*mix(.1,.3,gBare)-gBare*.05; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float dt=dot(px,ra);
        normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*ra+dFdy(hgt)*rb));`);
  };
  m.customProgramCacheKey=()=>'alpen'+steep;
  return m;
}

/* Dikke kleding uit 1953: capuchon met bontrand, sneeuwbril en een zuurstofset op de rug. */
function climber(coat,trim,arms,turn,extra=[]) {
  const [fx,fy,fz]=[0,.905,.01], body=figure({ coat,trousers:'#33456f',shoe:'#4a3128',hands:'#3b2c3f',skin:'#c98d66',hair:'#2c1c1a',thick:1.22,belly:1.2,arms,turn,mouth:'smile',eyes:false,legs:[[[.075,.27,.02],[.085,.05,.0]],[[-.07,.27,.03],[-.08,.05,.03]]],cell:.017,box:[-.38,-.02,-.2,.38,1.13,.26],
    extra:c=>{
      c.ball([fx,fy+.006,fz-.032],[.1,.106,.09],{c:coat,k:.03}).ball([fx+Math.sin(turn[1])*.085,fy-.005,fz+.085*Math.cos(turn[1])],[.066,.078,.09],{cut:true,k:.01}).limb([-.05,.8,.02],[.05,.8,.02],.055,.055,{c:coat,k:.04});
      c.limb([-.07,.505,0],[.07,.505,0],.088,.088,{c:'#3b2c3f',edge:.004,k:.01});
    } });
  const at=new THREE.Matrix4().compose(V(fx,fy,fz),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn,'YXZ')),V(1,1,1)), L=[], add=(g,c,o)=>L.push([g.applyMatrix4(at),c,o]);
  for (let i=0;i<20;i++) { const a=i/20*6.283; add(orb(Math.sin(a)*.078,.002+Math.cos(a)*.088,.036+.01*Math.cos(a*3),.018,.018,.017,[0,0,a],8),i%2?trim:'#fff3df'); }
  add(wire([[-.074,.014,.03],[-.04,.018,.068],[.04,.018,.068],[.074,.014,.03]],.009,8,20),'#3a2a26');
  for (const s of [-1,1]) { add(orb(s*.028,.012,.071,.0265,.022,.012,[0,s*.25,0],18),'#30222a',{ gloss:.6 }); add(orb(s*.028,.012,.078,.02,.016,.009,[0,s*.25,0],16),'#e2872d',{ gloss:1 }); add(orb(s*.028-.007,.018,.0865,.004,.004,.002,[0,0,0],6),[2.4,2.4,2.4]); }
  const pack=bake((g,{ box,disc,ball,rod,curve })=>{
    box(g,'#7b6a50',0,.67,-.135,.19,.25,.05,.018);
    for (const x of [-.052,.052]) { disc(g,'#c9d2dc',x,.67,-.185,.043,.27,.043,18); ball(g,'#c9d2dc',x,.805,-.185,.043,.03,.043); disc(g,'#d9a441',x,.84,-.185,.014,.04,.014,10); }
    for (const y of [.6,.74]) box(g,'#4a3128',0,y,-.185,.205,.018,.1,.006);
    curve(g,'#4b4a57',[[.05,.85,-.185],[.13,.88,-.12],[.13,.8,.03],[.07,.75,.1]],.011);
    for (const s of [-1,1]) curve(g,'#4a3128',[[s*.075,.79,-.12],[s*.085,.815,-.0],[s*.08,.7,.115],[s*.085,.57,.03]],.013);
  });
  return join([[body],...L,[pack],...extra]);
}
const axe=(x,z,low,high)=>bake((g,{ rod,box,mesh })=>{ rod(g,'#a9764a',[x,low,z],[x,high,z],.0125); rod(g,'#8e99a8',[x,low-.05,z],[x,low,z],.008); box(g,'#8e99a8',x,high,z,.03,.035,.028,.006); const p=mesh(g,new THREE.ConeGeometry(.017,.13,6),'#8e99a8',x+.07,high-.008,z); p.rotation.z=-1.75; box(g,'#8e99a8',x-.055,high+.002,z,.08,.014,.04,.004); });
const tent=()=>bake((g,{ mesh,rod,ball })=>{
  const s=new THREE.Shape([[-.62,0],[0,.86],[.62,0]].map(p=>new THREE.Vector2(...p)));
  mesh(g,new THREE.ExtrudeGeometry(s,{ depth:1.25,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2 }).translate(0,0,-.62),'#e98a2f');
  const d=new THREE.Shape([[-.2,0],[0,.62],[.2,0]].map(p=>new THREE.Vector2(...p))); mesh(g,new THREE.ExtrudeGeometry(d,{ depth:.02,bevelEnabled:false }),'#ffd27a',0,.01,.645);
  rod(g,'#8b5a2c',[0,0,.665],[0,.98,.665],.018); for (const q of [-1,1]) { rod(g,'#fff0d4',[0,.9,.66],[q*.9,-.05,.95],.007); ball(g,'#5b4030',q*.9,-.03,.95,.03); }
});
const DAY=['#c3d5ee','#fff1d6','#bfe0ff','#5f8bd0'], DUSK=['#ffc09a','#ff9a5c','#d9a0c8','#7d6cb0'], NIGHT=['#93a7e8','#b9c8ff','#6f83d6','#2f3f8f']; // wolk, zon, hemel, grond

let shapes;
export function everest(root,kit) {
  const [hemi,sun,back]=root.parent.children.filter(o=>o.isLight), plain=matte();
  shapes??={ rock:summit(),peaks:[1,2.6].map(peak),tent:tent(),
    one:climber('#d8482f','#c79a6a',[[[.23,.83,.05],[.25,1.04,.1]],[[-.23,.6,.05],[-.15,.5,.16]]],[-.06,.22,.03],[[axe(.255,.115,.8,1.46)]]),
    two:climber('#e8b43a','#a8734a',[[[.24,.63,.07],[.2,.5,.19]],[[-.24,.79,.06],[-.32,.95,.09]]],[-.05,.34,-.04],[[axe(.205,.215,.03,.62)]]) };
  const place=kit.group(root,0,-1.05,0);
  kit.mesh(place,shapes.rock,alpine('.19'));
  const haze=alpine('.3');
  for (const [k,x,y,z,s] of [[0,-6.6,-3.3,-9,1.05],[1,6.9,-3.6,-11,1.25],[1,-1.2,-3.6,-15,1.05]]) kit.mesh(place,shapes.peaks[k],haze,x,y,z).scale.setScalar(s);
  const people=[[shapes.one,-.62,.04,.22],[shapes.two,.72,.16,-.3]].map(([g,x,z,a])=>{ const m=kit.mesh(place,g,plain,x,rise(x,z)-.05,z); m.scale.setScalar(2.05); m.rotation.y=a; const s=blot(place,.55,.36,'#2c4478',.6,0); s.position.set(x+.06,rise(x,z)+.035,z+.06); s.rotation.x+=.12; return m; });
  // Het vlaggetje aan de pikhouweel wappert.
  const cloth=new THREE.PlaneGeometry(.34,.2,14,5).translate(.17,0,0), rest=cloth.attributes.position.clone(), flag=kit.mesh(people[0],cloth,new THREE.MeshStandardMaterial({ color:'#ffcf3f',roughness:.7,side:THREE.DoubleSide }),.262,1.32,.115);
  const camp=kit.group(place,-2.25,rise(-2.25,-.7)-.03,-.7), hut=kit.mesh(camp,shapes.tent,matte({ emissive:'#ff8a2a',emissiveIntensity:0 })); hut.rotation.y=.5;
  // Sporen: eerst alleen de klim naar boven, daarna steeds meer heen en weer.
  const loop=[]; for (let a=.6,i=0;i<414;i++) { const r=1.02+.1*Math.floor(a/6.283)+.07*Math.sin(a*3+Math.floor(a/6.283)*2); loop.push([Math.sin(a)*r*1.5,.12+Math.cos(a)*r*.8,a+1.57]); a+=.17/(r*1.15); }
  const step=i=>{ if (i<26) { const k=i/25; return [2.9-2.15*k+.1*Math.sin(i),1.75-1.2*k,-1.05]; } return loop[i-26]; }, N=V(), up=V(0,1,0), Q=new THREE.Quaternion();
  const prints=kit.batch(place,new THREE.SphereGeometry(1,10,6),new THREE.MeshBasicMaterial({ color:'#7f9dd2',transparent:true,opacity:.62,depthWrite:false }),440), stamp=()=>prints.update(440,(o,i)=>{
    const [x,z,a]=step(i), s=i%2?.055:-.055, px=x+Math.cos(a)*s, pz=z-Math.sin(a)*s; N.set(rise(px-.05,pz)-rise(px+.05,pz),.1,rise(px,pz-.05)-rise(px,pz+.05)).normalize();
    o.position.set(px,rise(px,pz)+.012,pz); o.quaternion.setFromUnitVectors(up,N).multiply(Q.setFromAxisAngle(up,a)); o.scale.set(.042,.006,.085);
  });
  stamp();
  // Lucht: zachte gloed die meekleurt, zon, maan en sterren.
  const soft=(w,h,x,y,z,add)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); root.add(m); return m; };
  const air=soft(62,46,1,1,-24), blaze=soft(40,15,2,-3.4,-22,true), glare=soft(15,15,0,0,-20,true), bank=[[-5,-6.6],[5,-6.8],[0,-7.2],[0,-9]].map(([x,y])=>soft(24,8,x,y,4.8)), ball=kit.mesh(root,new THREE.CircleGeometry(1,48),kit.flat('#fff6d8')), moon=kit.mesh(root,new THREE.CircleGeometry(.95,48),new THREE.MeshBasicMaterial({ color:'#efe3b8',transparent:true }),-5.2,4.3,-19);
  const stars=kit.batch(root,new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({ color:'#ffffff',transparent:true }),130); stars.update(130,(o,i)=>{ o.position.set((rnd(i*3)-.5)*34,-1+12*rnd(i*5),-21); o.scale.setScalar(.025+.05*rnd(i*7)**3); });
  // Wolkenzee.
  const fluff=new THREE.MeshStandardMaterial({ roughness:1 }), PUFF=380, sea=kit.batch(root,new THREE.SphereGeometry(1,16,10),fluff,PUFF), roll=shift=>sea.update(PUFF,(o,i)=>{
    const z=5.2-21*rnd(i*3), w=9+Math.max(0,-z)*.75, x=((rnd(i*5)*2*w+shift*(.7+.5*rnd(i))) % (2*w)+2*w)%(2*w)-w, low=i%3===0, s=(low?1.3+.7*rnd(i*7):.42+.55*rnd(i*7))*(1+Math.max(0,-z)*.045), edge=smooth(1,.86,Math.abs(x)/w);
    o.position.set(x,(low?-4.75:-4.1)+.5*rnd(i*11)-(z>1.5?.35*(z-1.5):0)+.02*Math.max(0,-z),z); o.scale.set(s*(low?1.8:1.25)*edge,s*(low?.62:.8)*edge,s*1.1*edge);
  });
  const c1=new THREE.Color(), c2=new THREE.Color(), dusky=(i,dusk,night,out)=>out.set(DAY[i]).lerp(c2.set(DUSK[i]),dusk).lerp(c2.set(NIGHT[i]),night);
  let want=0, now=0, walk=0, goal=0, first=true;
  return {
    height:6.5,width:6.3,dir:[.6,1.5,10],look:[0,-.35,0],halo:'#bfe2ff',
    set(n) { want=n?n/(n+24):0; goal=n?414*n/(n+70):0; },
    update(t,dt) {
      const k=first?1:glide(dt,3.2); first=false; now+=(want-now)*k; walk+=(goal-walk)*k;
      const dusk=smooth(.34,.72,now), night=smooth(.77,.95,now), low=Math.min(1,now/.84), sx=-4.4+10.5*low, sy=5.0-9.6*low**1.25;
      dusky(0,dusk,night,fluff.color); dusky(1,dusk,night,sun.color); dusky(2,dusk,night,hemi.color); dusky(3,dusk,night,hemi.groundColor);
      sun.position.set(night>.5?-6:sx*1.6,night>.5?7:Math.max(2,sy+1.5),5); sun.intensity=2.35-.2*dusk-.45*night; hemi.intensity=1.0-.1*dusk+.35*night; back.intensity=2.2+1.2*dusk-1.4*night; back.color.set('#a1dcff').lerp(c1.set('#ff9d6a'),dusk).lerp(c1.set('#8ea6ff'),night);
      air.material.color.set('#4fa9ea').lerp(c1.set('#7d4a9a'),dusk).lerp(c1.set('#0b1450'),night); air.material.opacity=.55+.25*dusk+.15*night;
      blaze.material.color.set('#ff8a4a'); blaze.material.opacity=.95*dusk*(1-night); blaze.position.x=sx*.5;
      ball.position.set(sx,sy,-19.5); ball.scale.setScalar(.8+.5*dusk); ball.material.color.set('#fff6d8').lerp(c1.set('#ffb45c'),dusk); ball.visible=night<.98; glare.position.set(sx,sy,-20); glare.material.color.set('#fff0c0').lerp(c1.set('#ff9a4a'),dusk); glare.material.opacity=(.7-.25*dusk)*(1-night);
      for (const b of bank) b.material.color.copy(fluff.color).multiplyScalar(.94); // wolkenbank voor de voet van de berg, te zien in een hoog beeld
      moon.material.opacity=stars.mesh.material.opacity=night; moon.visible=stars.mesh.visible=night>.01;
      camp.visible=now>.68; camp.scale.setScalar(Math.max(.01,.9*smooth(.68,.84,now))); hut.material.emissiveIntensity=.55*night*(1+.06*Math.sin(t*7));
      prints.mesh.count=26+Math.round(walk); prints.mesh.material.color.set('#7f9dd2').lerp(c1.set('#8a5f8e'),dusk).lerp(c1.set('#2c3a86'),night); roll(t*.09+now*7);
      for (let i=0;i<rest.count;i++) { const x=rest.getX(i); cloth.attributes.position.setZ(i,.11*x/.34*Math.sin(x*17-t*5.2)); cloth.attributes.position.setY(i,rest.getY(i)-.09*x*x+.02*Math.sin(x*9-t*4)); } cloth.attributes.position.needsUpdate=true; cloth.computeVertexNormals();
      people.forEach((m,i)=>{ m.rotation.z=.012*Math.sin(t*1.1+i*2); m.rotation.y=[.22,-.3][i]+.05*Math.sin(t*.5+i); });
    },
  };
}
