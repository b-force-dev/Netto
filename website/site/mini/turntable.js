/* Een koffergrammofoon met een singletje, op het dressoir van een zolderkamer in de jaren zestig. De gok is het aantal toeren per minuut; tot 200 klopt het tempo precies.
   Bij één toer haalt een slak de naald in. Bij honderden gaat alles wat los ligt meedraaien, en ten slotte boort de plaat zich door het dak en vliegt weg als een schotel. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { tau } from './kit.js';
import { dark } from './viewpoint.js';
import { lens } from './optics.js';
import { heaven } from './earthandmoon.js';
import { LOOSE, pieces, room, snail, suburb } from './teenroom.js';

const R=2.5, LABEL=1.21, HOLE=.54, TOP=.5;       // singletje: 17,5 cm met een gat van 3,8 cm; TOP = bovenkant van de plaat
const MID=[-.62,.1];                             // as van het plateau
const mix=(a,b,k)=>a+(b-a)*k;
const PIVOT=V(3.02,1.02,-1.95), ARM=4.05;        // draaipunt en lengte van de arm
const slab=(w,d,h,r,bevel)=>{
  const s=new THREE.Shape(), x=w/2-bevel, y=d/2-bevel, q=r-bevel;
  s.moveTo(-x+q,-y); s.lineTo(x-q,-y); s.absarc(x-q,-y+q,q,-Math.PI/2,0); s.lineTo(x,y-q); s.absarc(x-q,y-q,q,0,Math.PI/2);
  s.lineTo(-x+q,y); s.absarc(-x+q,y-q,q,Math.PI/2,Math.PI); s.lineTo(-x,-y+q); s.absarc(-x+q,-y+q,q,Math.PI,Math.PI*1.5);
  return new THREE.ExtrudeGeometry(s,{depth:h-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:14}).rotateX(-Math.PI/2).translate(0,bevel,0);
};

// Het etiket: één helft crème, zodat je elke omwenteling ziet. Geen leesbare tekst.
function print() {
  const c=document.createElement('canvas'), n=c.width=c.height=512, x=c.getContext('2d'), h=n/2;
  x.fillStyle='#e4502f'; x.fillRect(0,0,n,n);
  x.fillStyle='#fff0d2'; x.fillRect(0,0,n,h);
  x.fillStyle='#f3b13c'; x.fillRect(0,h-17,n,34);
  x.strokeStyle='#fff0d2'; x.lineWidth=5; x.beginPath(); x.arc(h,h,h*.93,0,Math.PI); x.stroke();
  x.strokeStyle='#e4502f'; x.beginPath(); x.arc(h,h,h*.93,Math.PI,tau); x.stroke();
  x.fillStyle='#fff0d2'; for (const [y,w,t] of [[.63,.56,13],[.72,.4,8],[.79,.3,8]]) x.fillRect(h-w*h,h+y*h-t/2,2*w*h,t);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.generateMipmaps=true;
  return t;
}

/* Vinyl en etiket in één. De groeven spiegelen het licht als een vlinder, en die blijft staan terwijl de plaat draait.
   smear = hoe ver het etiket tijdens één oogopslag draait; warp = hoe krom de plaat trekt. */
function vinyl(u) {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,u);
    sh.vertexShader='uniform float warp,roll;varying vec3 vP;varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vP=position; float rr=length(position.xz), an=atan(position.z,position.x);
      transformed.y+=warp*rr*rr*.16*cos(2.*an-roll); vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    sh.fragmentShader=`uniform sampler2D art;uniform float smear,turn;varying vec3 vP;varying vec3 vW;\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float r=length(vP.xz), a=atan(vP.z,vP.x), grit=fract(52.98*fract(.0671*gl_FragCoord.x+.00584*gl_FragCoord.y)), wide=fwidth(r)*.7, paper=1.-smoothstep(${LABEL}-wide,${LABEL}+wide,r); vec3 ink=vec3(0.);
        for(int i=0;i<22;i++){ float b=a-turn+smear*((float(i)+grit)/22.-.5); ink+=textureGrad(art,.5+vec2(cos(b),sin(b))*r/${(2*LABEL).toFixed(3)},vec2(fwidth(r)*.35),vec2(0.)).rgb; }
        float groove=smoothstep(1.42,1.46,r)*(1.-smoothstep(2.38,2.41,r)), line=.5+.5*sin(r*150.);
        vec3 wax=vec3(.0075,.0075,.0105)*(1.+groove*.6*line*(1.-smoothstep(.2,.8,fwidth(r)*30.)));
        diffuseColor.rgb=mix(wax,ink/22.,paper);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.36,.7,paper);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 T=normalize(vec3(-vP.z,0.,vP.x)), E=normalize(cameraPosition-vW);
        float s1=dot(T,normalize(E+normalize(vec3(-.55,.75,-.75)))), s2=dot(T,normalize(E+normalize(vec3(.95,.6,.25))));
        float band=.72+.28*sin(r*23.+sin(r*61.)), sheen=groove+.22*(1.-groove);
        totalEmissiveRadiance+=(1.-paper)*sheen*band*(vec3(1.,.86,.68)*pow(1.-s1*s1,110.)*.36+vec3(.55,.68,1.)*pow(1.-s2*s2,150.)*.24);`);
  };
  m.customProgramCacheKey=()=>'vinyl';
  return m;
}
const disc=()=>{
  const p=[[HOLE,-.03],[LABEL,-.035],[R-.05,-.03],[R,.0],[R-.05,.03],[R-.14,.03],[R-.18,.018],[1.42,.018],[1.3,.018],[LABEL+.02,.02],[LABEL,.034],[1,.034],[.8,.034],[HOLE,.034]];
  return new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),128);
};
// Het gele hulpstuk in het grote gat: een ring met drie gebogen armen naar de as.
const adapter=()=>bake((g,{curve,mesh})=>{
  const yellow='#f7bd2b';
  shine(mesh(g,new THREE.TorusGeometry(HOLE-.055,.05,10,56).rotateX(Math.PI/2).scale(1,.8,1),yellow),.4);
  shine(mesh(g,new THREE.TorusGeometry(.14,.05,10,32).rotateX(Math.PI/2).scale(1,.8,1),yellow),.4);
  for (let i=0; i<3; i++) shine(curve(g,yellow,[.14,.27,.39,.5].map((r,j)=>{ const a=i*tau/3+[0,.42,.62,.5][j]; return [Math.cos(a)*r,0,Math.sin(a)*r]; }),.044),.4);
});

// De koffer: kunstleer in zeegroen met een crème band, goudkleurige randen, luidsprekerdoek en een draagbeugel.
const suitcase=()=>bake((g,{box,rod,curve,mesh,ball,disc})=>{
  const teal='#1f8f8a', cream='#f2e4c8', gold='#d9a94e';
  shine(mesh(g,slab(8.9,7.4,2.75,.55,.12),teal).translateY(-2.86),.22); shine(mesh(g,slab(8.98,7.48,.16,.58,.05),gold).translateY(-.30),.9); shine(mesh(g,slab(8.96,7.46,.10,.58,.04),gold).translateY(-2.30),.9);
  box(g,cream,0,-1.24,3.70,6.5,1.62,.10,.05); box(g,'#8a6a48',0,-1.24,3.735,6.1,1.24,.08,.03); for (let i=0; i<41; i++) box(g,i%2?'#e8c98e':'#b98a52',-3+i*.15,-1.24,3.785,.075,1.18,.02); for (let i=0; i<8; i++) box(g,'#d6b074',0,-1.76+i*.15,3.800,6.05,.035,.012);
  for (const s of [-1,1]) { shine(rod(g,gold,[s*3.1,-1.9,3.83],[s*3.1,-.58,3.83],.035),1); for (const y of [-2.70,-.42]) shine(ball(g,gold,s*4.14,y,3.44,.36,.24,.36),.9); shine(disc(g,cream,s*3.72,-1.3,3.73,.24,.16,.22,28),.4).rotation.x=Math.PI/2; }
  for (const x of [-3.6,3.6]) for (const z of [-2.8,2.8]) disc(g,'#1d1a22',x,-2.98,z,.30,.26,.34,18);
});
function chassis() {
  const metal='#dccfc0', brass='#d9a94e';
  return bake((g,{disc,lathe,mesh,ball,rod,group})=>{
    shine(mesh(g,slab(8.3,6.8,.13,.5,.05),'#f2e4c8'),.25);
    // Plateau: een blinkende rand met een rubberen mat.
    const plate=group(g,MID[0],0,MID[1]);
    shine(lathe(plate,'#c9b899',[[0,.135],[2.78,.135],[2.8,.142],[2.72,.15]],96),.1);
    shine(lathe(plate,metal,[[2.62,.14],[2.66,.18],[2.66,.36],[2.62,.41],[2.55,.42],[2.5,.4]],96),1);
    lathe(plate,'#6b5a55',[[2.52,.4],[2.5,.43],...Array.from({length:20},(_,i)=>[2.44-i*.055,i%2?.43:.405]),[1.3,.43],[0,.43]],96);
    shine(disc(plate,metal,0,.53,0,.075,.26,.075,24),1); shine(ball(plate,metal,0,.66,0,.075,.05,.075),1);
    // Voet van de arm, met de steun waar hij kan rusten.
    const x=PIVOT.x, z=PIVOT.z;
    shine(lathe(g,metal,[[.62,.12],[.62,.2],[.57,.25],[.36,.27],[.33,.31],[.33,.6],[.29,.66],[0,.66]],48).translateX(x).translateZ(z),.9);
    shine(disc(g,'#2a2a34',x,.72,z,.2,.14,.2,32),.6);
    shine(rod(g,metal,[3.34,.12,.6],[3.34,.64,.6],.05),.9);
    shine(mesh(g,new THREE.TorusGeometry(.1,.032,8,20,Math.PI).rotateZ(Math.PI),'#2a2a34').translateX(3.34).translateY(.76).translateZ(.6),.5);
    // Eén effen draaiknop.
    shine(lathe(g,'#2a2a34',[[.42,.13],[.42,.17],[.36,.2],[.34,.46],[.3,.5],[0,.5]],48).translateX(3.18).translateZ(2.42),.5);
    shine(lathe(g,brass,[[.25,.5],[.25,.515],[0,.52]],40).translateX(3.18).translateZ(2.42),1);
  });
}
// De arm ligt langs +z vanaf het draaipunt; het element hangt iets schuin aan het eind.
const tonearm=()=>bake((g,{curve,box,disc,rod,group,ball})=>{
  const metal='#e6e9f0', dark='#26262f';
  shine(curve(g,metal,[[0,0,.1],[0,0,1.2],[.03,0,2.4],[-.03,0,3.1],[-.17,-.02,3.55]],.062),1);
  shine(rod(g,metal,[0,0,.1],[0,0,-.55],.05),1);
  const w=disc(g,metal,0,0,-.72,.24,.4,.24,36); w.rotation.x=Math.PI/2; shine(w,1);
  const w2=disc(g,dark,0,0,-.49,.245,.07,.245,36); w2.rotation.x=Math.PI/2; shine(w2,.6);
  shine(box(g,dark,0,0,.02,.3,.26,.34,.06),.6);
  const head=group(g,-.17,-.03,3.52); head.rotation.y=-.4;
  shine(box(head,dark,0,0,.33,.32,.075,.66,.03),.7);
  shine(box(head,'#e4502f',0,-.1,.4,.22,.17,.4,.03),.5);
  shine(rod(head,metal,[0,-.17,.5],[0,-.31,.56],.014),1);
  shine(curve(head,metal,[[.14,.02,.4],[.3,.03,.44],[.42,.09,.47]],.022),1); ball(head,metal,.42,.09,.47,.028);
});

/* Vegen die de snelheid laten zien: lichte banen die met de plaat meedraaien. Hun lengte is de weg van een vast moment, dus elke toer erbij maakt ze langer. */
function streaks(u) {
  return new THREE.Mesh(new THREE.RingGeometry(1.34,3.5,150,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:u,vertexShader:'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 p; uniform float turn, reach, show, tail; uniform vec2 snail; float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
      void main(){ float r=length(p), a=-atan(p.y,p.x), q=(r-1.34)*6.4, id=floor(q), f=fract(q), s=0.; for (int i=0; i<2; i++) { float k=id+17.*float(i), L=min(6.1,reach*(.45+1.1*h(k+3.))), b=mod(a+turn-h(k)*6.2832,6.2832); s=max(s,(1.-smoothstep(0.,1.,b/L))*smoothstep(0.,.05,b)*(.35+.65*h(k+7.))); }
        float edge=smoothstep(.0,.25,f)*smoothstep(1.,.55,f)*smoothstep(3.05,2.6,r); float b=mod(a+snail.x,6.2832), d=(r-snail.y)/.30, own=(1.-smoothstep(.2,1.,b/min(6.1,reach*1.5+.01)))*smoothstep(.0,.12,b)*exp(-d*d)*(.55+.45*sin(r*34.))*tail; gl_FragColor=vec4(1.,.93,.76,max(s*edge,own)*show);
        #include <colorspace_fragment>
      }` }));
}

let shapes;
const U=1/.035, STAND=3.11, LEAVE=5.25, ORBIT=7.2; // U: eenheden per meter; STAND: hoogte van het dek boven het dressoir; LEAVE en ORBIT: vanaf welke macht van tien de plaat boven de wijk en boven de aarde vliegt
export function turntable(root,kit) {
  shapes ??= { chassis:chassis(), box:suitcase(), arm:tonearm(), adapter:adapter(), disc:disc(), art:print() };
  dark(root); const scene=root.parent, { group,mesh }=kit, shadow=m=>{ m.castShadow=m.receiveShadow=true; return m; };
  // Eén warme lamp van linksvoor, en het laatste avondlicht door het raam.
  const hemi=new THREE.HemisphereLight('#c79ad8','#7a3a30',.95), lamp=new THREE.SpotLight('#ffcf94',3.3,0,.55,.7,0), dusk=new THREE.DirectionalLight('#ff8aa6',1.7), glow=new THREE.PointLight('#ff9a45',26*U,0,2); scene.add(hemi,lamp,lamp.target,dusk,dusk.target,glow);
  lamp.position.set(-17,36,30); lamp.target.position.set(1,-2,-4); lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); Object.assign(lamp.shadow.camera,{ near:12,far:130 }); lamp.shadow.bias=-.0006; lamp.shadow.normalBias=.05; lamp.shadow.radius=5;
  dusk.position.set(-24,15,-46); dusk.castShadow=true; dusk.shadow.mapSize.set(1024,1024); Object.assign(dusk.shadow.camera,{ left:-24,right:24,top:20,bottom:-20,near:5,far:110 }); dusk.shadow.bias=-.0008; dusk.shadow.normalBias=.06; dusk.shadow.radius=4; glow.position.set(.60*U,.15*U-STAND,-1.48*U);
  const cloth=matte({ roughness:.82 }), paint=matte({ roughness:.55 }), inside=group(root,0,-STAND,0), swarm=group(root), attic=room(inside,kit,cloth); inside.scale.setScalar(U); swarm.scale.setScalar(U); swarm.position.y=-STAND; for (const m of attic.fly) swarm.add(m);
  const all=group(root), body=group(all); shadow(mesh(body,shapes.box,paint)); shadow(mesh(body,shapes.chassis,paint,0,-.06,0));
  for (const [x,z,r,a] of [[MID[0]+.12,MID[1]+.14,3.25,.4],[PIVOT.x+.1,PIVOT.z+.1,.95,.4],[3.26,2.5,.72,.4]]) blot(body,r,r,'#3a1a10',a,.075).position.set(x,.075,z);
  const shade=blot(body,1,1,'#120a18',.6,.38); shade.position.set(MID[0],.385,MID[1]);
  const u={ art:{ value:shapes.art },smear:{ value:0 },turn:{ value:0 },warp:{ value:0 },roll:{ value:0 } }, tilt=group(root), record=shadow(mesh(tilt,shapes.disc,vinyl(u))); record.frustumCulled=false;
  const clip=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5,transparent:true }), hub=mesh(tilt,shapes.adapter,clip), haze=mesh(tilt,new THREE.RingGeometry(.09,HOLE,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ color:'#c9952c',roughness:.6,transparent:true,depthWrite:false }),0,-.005,0);
  const dash={ turn:{ value:0 },reach:{ value:0 },show:{ value:0 },tail:{ value:0 },snail:{ value:new THREE.Vector2() } }, veeg=streaks(dash); veeg.position.y=.05; veeg.renderOrder=3; tilt.add(veeg);
  const arm=group(body,PIVOT.x,PIVOT.y-.2,PIVOT.z), swing=group(arm); shadow(mesh(swing,shapes.arm,paint)); swing.rotation.order='YXZ';
  const drop=blot(body,.16,.5,'#0a0510',.5,TOP+.03), slak=group(root), crawl=shadow(mesh(slak,snail(),matte({ roughness:.6 }))); 
  const out=suburb(root,kit), space=heaven(root,kit,{ uTime:out.u.uTime,uGrit:out.u.uGrit }), see=lens(scene,{},{ near:.5,far:2400,room:.96 }), REST=.065, ON=-.485, OFF=.2, P=V(); // stand van de arm: in de steun, op de plaat, weggeslingerd
  let want=0, pace=0, wild=0, yaw=REST, angle=.5, first=true, walk=.1, sweep=0, on=0;
  // De plaat als schotel: een krans van lichtjes langs de rand.
  const lights=kit.batch(tilt,new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({ color:'#ffffff' }),14);
  return {
    width:12,height:9,dir:[0,.35,1],look:[0,0,0],halo:'#000000',
    set(n) { want=n; },
    update(t,dt) {
      const k=first?1:glide(dt,4), rpm=want?tamed(want,200,680):0, s=want?Math.log10(want):0; pace+=(rpm-pace)*k; if (want) wild+=(s-wild)*k; else wild+=(0-wild)*k; on+=((want?1:0)-on)*k; first=false; if (Math.abs(s-wild)<.0015) wild=s;
      angle=(angle+pace/60*tau*dt)%tau; const away=wild>LEAVE, far=wild>ORBIT, high=clamp((wild-LEAVE)/(ORBIT-LEAVE));
      // Hoe harder, hoe onrustiger: het loopt vanaf de eerste toer geleidelijk op, zonder grens bij een bepaald getal.
      const shake=smooth(.6,5.6,wild), gone=smooth(2.9,3.8,wild), beat=t*(5+6*shake), lift=smooth(3.3,5.2,wild)*smooth(-.38,-.12,yaw);
      u.smear.value=Math.min(tau,pace/60*tau*.055); u.turn.value=angle; u.warp.value=away?.05:.03*shake+.17*lift; u.roll.value=beat*1.3;
      const lean=away?.10:.045*shake+.19*lift, up=TOP-.03+R*lean*.72+.35*shake*shake+1.02*lift+2.4*smooth(4.3,5.2,wild)+.06*lift*Math.sin(t*3.1);
      inside.visible=body.visible=!away; out.all.visible=away&&!far; space.all.visible=far; lamp.color.set(away?'#ffd0a0':'#ffcf94'); hemi.intensity=away?1.25:.95; glow.visible=!away;
      if (away) { tilt.position.set(.25*Math.sin(t*.9),.18*Math.sin(t*1.3),0); tilt.rotation.set(.10+.07*Math.sin(t*1.1),0,-.16+.07*Math.cos(t*.9)); }
      else { tilt.position.set(MID[0],up,MID[1]); tilt.rotation.set(lean*Math.sin(beat)*(1-.6*smooth(4.1,5,wild))+.34*smooth(4.1,5,wild),0,lean*Math.cos(beat)); }
      dash.turn.value=angle; dash.reach.value=pace*.021; dash.show.value=on*(away?0:.85*smooth(.15,1.2,wild)); veeg.visible=dash.show.value>.01;
      hub.rotation.y=-angle; const soft=smooth(.7,2.6,u.smear.value); clip.opacity=1-soft; hub.visible=soft<.99; haze.material.opacity=.62*soft; haze.visible=soft>.01;
      const ring=smooth(4.4,5.2,wild); lights.update(ring>.01?14:0,(o,i)=>{ const a=i/14*tau+t*1.5; o.position.set(Math.cos(a)*(R+.02),0,Math.sin(a)*(R+.02)); o.scale.setScalar(ring*(.8+.35*Math.sin(t*6+i*2.1))); return i%2?'#ffcf6a':'#ff7a4a'; });
      shade.scale.set(R*(1.08+.16*lift),1,R*(1.08+.16*lift)); shade.material.opacity=.7-.4*lift;
      // De arm volgt de plaat, huppelt mee en wordt ten slotte opzij geslingerd.
      const aim=want?ON+(OFF-ON)*gone:REST; yaw+=(aim-yaw)*glide(dt,3.4);
      const hop=shake*(.16*Math.abs(Math.sin(beat*.8))+.05*Math.abs(Math.sin(beat*2.1))), over=smooth(REST-.1,ON+.05,yaw), rise=want?.075+hop+.22*gone+.1*shake:.085;
      swing.rotation.set(-rise+.075,yaw,.25*gone*Math.sin(beat*.6)); drop.position.set(PIVOT.x+Math.sin(yaw)*ARM,TOP+.03,PIVOT.z+Math.cos(yaw)*ARM); drop.rotation.y=yaw; drop.material.opacity=.5*over*(1-gone)/(1+hop*9);
      body.position.set(.035*shake*shake*Math.sin(t*31),.02*shake*shake*Math.sin(t*37),0); body.rotation.z=.006*shake*shake*Math.sin(t*23);
      /* De slak kruipt met de draairichting mee en is dus sneller dan de naald. Hoe harder het gaat, hoe verder hij naar de rand glijdt: kop naar het midden, lijf uitgerekt naar buiten, tot hij ten slotte loslaat. */
      const ride=on, flee=smooth(.55,2.45,wild); walk=(walk+(pace+1.6*(1-flee))/60*tau*dt)%tau; const grip=mix(1.80,2.62,flee), wx=MID[0]+Math.cos(walk)*grip, wz=MID[1]+Math.sin(walk)*grip, spin=smooth(2.45,3.0,wild); dash.snail.value.set(walk,grip+.25*flee); dash.tail.value=1-spin;
      // Alles wat los ligt, tilt op en draait mee; elk ding heeft zijn eigen beurt.
      sweep+=dt*(away?.5:mix(.8,2.6,smooth(2.4,5,wild))); attic.blow.uTime.value=t; attic.blow.uBlow.value=(.55*smooth(.5,2.9,wild)+.45*smooth(2.2,3.9,wild))*(1+.06*Math.sin(t*5));
      swarm.scale.setScalar(U); swarm.position.y=away?0:-STAND;
      attic.fly.forEach((m,i)=>{ const [,at,turn,size,layer,from]=LOOSE[i], f=away?1:smooth(from,from+.75,wild), a=(sweep+i/LOOSE.length*tau)%tau;
        m.castShadow=Math.abs(at[0])<.6&&i<9&&i!==1&&i!==2; if (!f) { m.position.set(...at); m.rotation.set(...turn); m.scale.setScalar(1); return; }
        // Een kringloop achter de plaat langs, zodat die vrij blijft.
        if (away) P.set(Math.cos(a)*.27,.035+.045*layer+.010*Math.sin(t*1.3+i),Math.sin(a)*.12-.27); else P.set(Math.cos(a)*.56,.21+.135*layer+.02*Math.sin(t*2.3+i),Math.sin(a)*.24-.44);
        m.position.set(...at).lerp(P,f); m.position.y+=.12*Math.sin(f*Math.PI); m.scale.setScalar(mix(1,size,f)*(away?.27:1)); m.rotation.set(turn[0]*(1-f)+f*(.5+.7*Math.sin(t*1.4+i)),turn[1]-a*f,turn[2]*(1-f)+f*.7*Math.cos(t*1.7+i*2)); });
      slak.visible=!away; slak.position.set(mix(-3.45,wx,ride),mix(.075,TOP+.012,smooth(.0,.35,ride)),mix(2.75,wz,ride)); slak.rotation.set(0,mix(-.55,-walk-Math.PI/2-Math.PI/2*flee,ride),0); crawl.rotation.set(0,0,-.62*flee*ride+.10*flee*Math.sin(t*9)*ride); crawl.position.y=.42*flee*ride; if (spin>0) { const a=2.4+sweep*1.1; slak.position.lerp(P.set(Math.cos(a)*9.2,5.2+.5*Math.sin(t*2),Math.sin(a)*5-6),spin); slak.rotation.set(.6*spin*Math.sin(t*2),-a-Math.PI/2,.5*spin*Math.cos(t*1.6)); } crawl.rotation.z*=1-spin; { const k=flee*ride*(1-spin); const q=1.24+.34*on; crawl.scale.set(q*(1+.05*Math.sin(t*2.2)+.42*k),q*(1-.14*k),q*(1-.10*k)); }
      if (away) {
        // Boven de wijk: hoe gekker de gok, hoe kleiner de huizen.
        const g=mix(1.75,.62,high), low=-mix(9.5,11.5,high), X=2.2, Z=-9; out.u.uTime.value=t; out.u.uHigh.value=high; out.town.scale.setScalar(g); out.town.position.set(X,low,Z-2.1*g); out.beam.position.set(X,low+1.3*g,Z); out.beam.scale.y=Math.hypot(low+1.3*g,X,Z); out.beam.material.uniforms.uLow.value=.55*g; out.beam.material.uniforms.uWide.value=2.1; out.beam.quaternion.setFromUnitVectors(P.set(0,1,0),V(-X,-low-1.3*g,-Z).normalize()); out.moon.position.set(44,14,-150); out.moon.scale.setScalar(9);
      }
      if (far) { const q=clamp((wild-ORBIT)/(9-ORBIT)), r=mix(34,11,q); out.u.uTime.value=t; space.ball.scale.setScalar(r); space.air.scale.setScalar(r); space.ball.position.set(-6-2*q,-r*.92-5.6,-24); space.air.position.copy(space.ball.position); space.moon.scale.setScalar(9); space.moon.position.set(12,8.5,-34); }
      // Kijker: van boven op de plaat, met de kamer erachter.
      see.used=0; const thin=smooth(.85,.45,see.wide);
      if (away) { see.turn=.10*Math.sin(t*.2); see.tilt=.21; const w=mix(4.8,3.0,thin); see.put(-w,0,0); see.put(w,0,0); see.put(0,5.0,-1); see.put(0,-4.8,-1.5); }
      else { const wide=smooth(2.5,3.6,wild)*(1-.4*thin); see.turn=.16+.03*Math.sin(t*.16); see.tilt=mix(.33,.42,thin)+.15*on-.17*wide; const near=on*(1-wide), l=mix(5.0,3.5,thin)-mix(.9,.35,thin)*near, r=mix(5.0,2.7,thin)-mix(.9,.25,thin)*near, low=-2.4+1.5*near; see.put(-l-3*wide,low,3.7); see.put(r+3*wide,low,3.7); see.put(-l+.4,.4,-3.4); see.put(r-.4,.4,-3.4); see.put(0,mix(5.4,2.4,thin)+5.4*wide+.6*smooth(4.3,5.2,wild),-4); }
    },
  };
}
turntable.pieces=pieces;
