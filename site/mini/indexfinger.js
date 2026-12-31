/* De wijsvinger van het Vrijheidsbeeld, precies zo lang als de gok, op een kade in de haven van New York. Zonder gok staat het beeld zelf op haar eiland.
   Eén centimeter is een stompje waar een meeuw van opkijkt; daarna groeit de hand de kade af, door de wolken, en in de ruimte draait de maan op de vingertop. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { Clay, join } from '../clay.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { follow, smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, lens } from './optics.js';
import { dark } from './viewpoint.js';
import { lands } from './thunder.js';
import { ferry } from './ferry.js';
import { BASE, beetle, gull, lady, pedestal } from './ladyliberty.js';
import { FORT, ISLE, KEY, QUAY, SKY, TREES, bank, city, clouds, dome, ground, island, quay, rails, shared, tree, water } from './upperbay.js';

const mix=(a,b,k)=>a+(b-a)*k, GREEN='#6fb79f', DEEP='#3b8272', TIP=2.56, BIG=46, SPACE=5.45, MOON=.272, FACE=Math.PI+.5, IX=.268*Math.cos(FACE)-.03*Math.sin(FACE), IZ=-.268*Math.sin(FACE)-.03*Math.cos(FACE); // TIP: hoogte van de vingertop als de vinger 1 lang is; SPACE: vanaf welke macht van tien (in cm) de aarde een bol is

/* Een rechterhand van koper die omhoog wijst, uit een mouw met zware plooien. De wijsvinger is precies één lang: van knokkel (y=1.56) tot top.
   aGloss: hoe blank het koper is gewreven. Zoals bij elk beeld dat mensen graag aanraken. */
const hand=slow(function*() {
  const f=new Clay(GREEN,.045), X=[.265,.088,-.088,-.250];
  f.slab([.005,1.18,-.035],[.70,.76,.27],.13,{k:.09}).ball([.23,.93,.05],[.17,.27,.165],{k:.09}).ball([-.21,.95,.03],[.15,.28,.14],{k:.09}).limb([0,.80,-.02],[0,.30,-.02],.225,.235,{k:.14});
  // De wijsvinger: drie kootjes met bredere gewrichten en een zachte top.
  f.tube([[X[0],1.46,-.04],[X[0]+.004,1.92,-.052],[X[0]+.006,2.24,-.046],[X[0]+.004,2.482,-.028]],[.116,.105,.096,.080],{k:.05}).ball([X[0]+.004,2.36,-.012],[.076,.14,.066],{k:.08}).ball([X[0]+.004,2.425,-.112],[.058,.088,.018],{c:'#f6cfa2',k:.006,rot:[.10,0,0]});
  // Pezen op de rug van de hand.
  for (let i=0; i<4; i++) f.limb([X[i]*.62,.92,-.135],[X[i],1.44,-.128],.020,.034,{k:.07});
  // De andere drie zijn gebogen: knokkel, middenkootje naar voren, top terug in de palm.
  for (let i=1; i<4; i++) { const x=X[i], y=-.030*(i-1)-(i===3?.045:0), r=.107-.007*(i-1)-(i===3?.006:0); f.tube([[x,1.46+y,-.05],[x,1.60+y,.155],[x-.004,1.36+y,.315],[x-.004,1.17+y,.205]],[r*1.04,r,r*.93,r*.84],{k:.022}).ball([x,1.60+y,.165],[r*1.05,r*1.02,r*1.04],{k:.03}).ball([x-.004,1.365+y,.310],[r*.98,r*1.0,r*.95],{k:.03}); }
  // De duim ligt er dwars overheen, met zijn nagel naar voren.
  f.tube([[.335,.86,.08],[.415,1.09,.235],[.245,1.225,.405],[.030,1.215,.448]],[.150,.128,.106,.083],{k:.05}).ball([.245,1.225,.408],[.110,.107,.106],{k:.04}).ball([-.004,1.236,.520],[.066,.052,.014],{c:'#a5d8c3',k:.010,rot:[-.22,-.16,.02]});
  f.rough((x,y,z)=>{ let d=0; if (y>1.75&&z>-.05) for (const [h,a] of [[1.915,.006],[2.240,.005]]) d-=a*smooth(-.05,.02,z)*Math.exp(-(((y-h)/.010)**2)); if (z<-.09&&y>1.8) for (const h of [1.90,1.925,1.950,2.225,2.245]) d-=.0045*Math.exp(-(((y-h-.03*(x-.27)**2*20)/.006)**2)); if (y>.55&&y<.72&&z>0) d-=.010*Math.exp(-(((y-.64-.03*Math.cos(x*4))/.014)**2)); if (z>.05&&y>.8&&y<1.2) d-=.010*Math.exp(-(((x-.13+.5*(y-1))/.016)**2)); return d; });
  const skin=yield* f.sculpt({ cell:.0205,box:[-.50,.24,-.36,.62,2.62,.62],shade:.78 }), P=skin.attributes.position, C=skin.attributes.color, rub=new Float32Array(P.count), a=new THREE.Color('#c9824e');
  for (let i=0; i<P.count; i++) { const x=P.getX(i)-X[0], y=P.getY(i), k=smooth(1.50,2.36,y+.10*Math.sin(x*21+y*6)*Math.sin(P.getZ(i)*19))*(Math.abs(x)<.15?1:0), lit=(C.getX(i)+C.getY(i)+C.getZ(i))/1.10; rub[i]=k; C.setXYZ(i,mix(C.getX(i),a.r*lit,k*.86),mix(C.getY(i),a.g*lit,k*.86),mix(C.getZ(i),a.b*lit,k*.86)); }
  skin.setAttribute('aGloss',new THREE.BufferAttribute(rub,1)); yield;
  // De mouw: diepe plooien die uitlopen op de grond, met een omgeslagen zoom om de pols.
  const M=168, N=44, pos=[], clr=[], idx=[], a1=new THREE.Color(GREEN), a2=new THREE.Color(DEEP), t=new THREE.Color();
  for (let i=0; i<=N; i++) for (let j=0; j<M; j++) {
    const v=i/N, a=tau*j/M, inner=v<.12, k=inner?0:(v-.12)/.88, w=1-Math.abs(Math.sin(a*4.5+.9*Math.sin(a*2)+k*.8)), fold=(.018+.105*k)*w**1.4+.03*k*Math.sin(a*3+1), r=inner?.265+.065*Math.sin(v/.12*Math.PI/2):.335+.235*k**1.15+fold+(k<.07?.022:0);
    pos.push(Math.sin(a)*r,inner?.42+.10*(v/.12)+.03*Math.sin(a*2):(.52+.03*Math.sin(a*2))*(1-k),Math.cos(a)*r*.90-.02); t.copy(a2).lerp(a1,.25+.85*w).multiplyScalar(inner?.5:.80+.2*(1-k)); clr.push(t.r,t.g,t.b); if (i<N) { const p=i*M+j, q=i*M+(j+1)%M; idx.push(p,p+M,q,q,p+M,q+M); }
  }
  const s=new THREE.BufferGeometry(); s.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); s.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); s.setIndex(idx); s.computeVertexNormals();
  return join([[skin],[s]]);
});

/* Oud koper: groene aanslag met strepen van de regen en geklonken platen. Waar aGloss hoog is, blinkt het. plate: hoe groot één plaat is. */
function copper(u,plate) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vP, vO, vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=aGloss; vP=position; vO=normal; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying float vG; varying vec3 vP, vO, vW; uniform sampler2D uGrit; uniform float uNight; ${HEX}
      vec4 tri(vec3 p){ vec3 w=pow(abs(vO),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.zy)*w.x+texture2D(uGrit,p.xz)*w.y+texture2D(uGrit,p.xy)*w.z; }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vP/${plate.toFixed(4)}; vec4 rough=tri(q*.23), fine=tri(q*1.7), rain=tri(q*vec3(1.1,.13,1.1)); float old=1.-vG*.92;
      { vec3 c=diffuseColor.rgb; c*=mix(1.,.62+.80*rain.r,.35+.65*old); c=mix(c,vec3(.22,.115,.06),smoothstep(.55,.78,rain.g*.7+rough.r*.4)*.55*old); c=mix(c,hex(168.,222.,200.),smoothstep(.52,.74,rough.g+.2*(fine.r-.5))*.42*old); c*=.86+.28*fine.a;
        float row=q.y+.10*sin(q.x*1.7+1.), k=floor(row), w=fwidth(row)+.010, line=smoothstep(.5-w-.012,.5-.006,abs(fract(row)-.5)), a=atan(vO.x,vO.z)*1.3+k*.8, wa=fwidth(a)+.010; line=max(line,smoothstep(.5-wa-.012,.5-.006,abs(fract(a)-.5))*step(wa,.12)*step(abs(vO.y),.75)); line*=1.-smoothstep(.10,.5,w);
        float rivet=smoothstep(.034,.018,length(vec2(fract(row)-.085,(fract(a*9.)-.5)*.085)))*(1.-smoothstep(.02,.08,w)); c*=1.-.30*line*old; c*=1.+.35*rivet*old; diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.62,.30,vG);')
      .replace('#include <opaque_fragment>',`{ vec3 N=inverseTransformDirection(normal,viewMatrix), I=normalize(vW-cameraPosition), R=reflect(I,N); float f=pow(1.-clamp(dot(-I,N),0.,1.),4.); vec3 e=mix(mix(hex(120.,104.,84.),hex(255.,232.,200.),smoothstep(-.35,.05,R.y)),hex(76.,150.,212.),smoothstep(.05,.8,R.y)); e=mix(e,hex(40.,52.,104.)*.8,uNight); outgoingLight+=e*mix(vec3(.05),diffuseColor.rgb*.62,vG)*(1.+1.5*f)+e*f*.10; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'havenkoper'+plate; return m;
}

/* ---------- de ruimte ---------- : aarde met straal 1, New York bovenop. */
function heaven(parent,kit,u) {
  const all=kit.group(parent), own={ ...u,uLand:{ value:lands() },uSun:{ value:V(.62,.42,.66).normalize() } };
  dome(all,`uniform float uTime; uniform sampler2D uGrit; ${HEX} vec3 heaven(vec3 d){ vec3 s=mix(hex(7.,14.,40.),hex(16.,30.,72.),smoothstep(.6,-.7,d.y)); s+=hex(60.,90.,170.)*pow(texture2D(uGrit,d.xy*.6+.2).r,4.)*.8; vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*30., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7); return s+vec3(.94,.96,1.)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.74,b)*(.75+.25*sin(uTime+b*60.)); }`,own);
  const VS='varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); vec4 e=modelMatrix*vec4(position,1.); vV=cameraPosition-e.xyz; gl_Position=projectionMatrix*viewMatrix*e; }', GR='vec3 grain(vec3 p,float s){ vec3 w=pow(abs(p),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }';
  const ball=kit.mesh(all,new THREE.SphereGeometry(1,80,56),new THREE.ShaderMaterial({ uniforms:own,vertexShader:VS,fragmentShader:`varying vec3 vP, vN, vV; uniform sampler2D uLand, uGrit; uniform float uTime; uniform vec3 uSun; ${HEX} ${GR}
    void main(){ vec3 p=normalize(vP), n=normalize(vN), v=normalize(vV); vec2 m=vec2(.5+atan(p.x,p.z)/6.2831853,.5+asin(clamp(p.y,-1.,1.))/3.1415927); float land=smoothstep(.35,.65,textureGrad(uLand,m,dFdx(p.xy)*.2,dFdy(p.xy)*.2).r); vec3 g=grain(p,.55), k=grain(p,2.1), f=grain(p,6.); float l=dot(n,uSun), day=smoothstep(-.22,.45,l), cloud=smoothstep(.50,.72,grain(p+vec3(uTime*.0012,0.,0.)+(g-.5)*.10,.9).r*.62+k.g*.30+f.r*.08), ice=smoothstep(.945,.975,abs(p.y)+.10*(k.r-.5));
      vec3 sea=mix(hex(14.,70.,146.),hex(40.,136.,186.),k.r*.8), soil=mix(hex(96.,146.,70.),hex(208.,176.,110.),smoothstep(.42,.62,g.g)), c=mix(mix(sea,mix(soil,hex(66.,112.,62.),smoothstep(.5,.7,k.g)*.6)*(.8+.4*f.r),land),hex(238.,242.,248.),ice); float spec=pow(max(0.,dot(n,normalize(uSun+v))),60.)*(1.-land)*.5; c=mix(c,vec3(.84,.86,.90),cloud*.78);
      c=c*(mix(hex(255.,170.,120.),hex(255.,244.,226.),smoothstep(0.,.5,l))*day*.98+hex(64.,84.,160.)*.40)+vec3(spec*day); c+=mix(hex(50.,76.,190.),hex(120.,190.,255.),day)*pow(1.-max(dot(n,v),0.),2.6)*.75; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })), lon=-74*Math.PI/180, lat=40.7*Math.PI/180; ball.quaternion.setFromUnitVectors(V(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat)),V(0,1,0)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),.9));
  const air=kit.mesh(all,new THREE.SphereGeometry(1.10,64,44),new THREE.ShaderMaterial({ uniforms:own,side:1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:`varying vec3 vN, vV; uniform vec3 uSun; ${HEX} void main(){ vec3 n=normalize(vN); float e=max(0.,-dot(n,normalize(vV))), d=smoothstep(-.5,.6,dot(n,uSun)); gl_FragColor=vec4(mix(hex(60.,70.,170.)*.4,hex(110.,180.,255.),d)*pow(e/.42,4.)*.6,1.);\n#include <colorspace_fragment>\n}` })); air.renderOrder=-1;
  const moon=kit.mesh(all,new THREE.SphereGeometry(MOON,56,38),new THREE.ShaderMaterial({ uniforms:own,vertexShader:VS,fragmentShader:`varying vec3 vP, vN; uniform sampler2D uGrit; uniform vec3 uSun; ${HEX} ${GR}
    float pit(vec3 p,vec3 c,float r){ float d=length(p-normalize(c))/r; return smoothstep(.75,.95,d)*smoothstep(1.35,1.,d)*.24-smoothstep(.95,.55,d)*.17; }
    void main(){ vec3 p=normalize(vP), g=grain(p,.42), k=grain(p,1.7), f=grain(p,5.); float sea=smoothstep(.50,.62,g.r), b=0.; for (int i=0; i<22; i++) { float q=float(i), y=1.-(q+.5)/11., a=q*2.39996, r=sqrt(1.-y*y); b+=pit(p,vec3(cos(a)*r,y,sin(a)*r),.09+.16*fract(q*.618)); }
      float day=smoothstep(-.12,.65,dot(normalize(vN),uSun)+.25*(k.r-.5)); vec3 c=mix(hex(226.,220.,210.),hex(150.,150.,160.),sea*.8)*(.74+.5*f.r)*(1.+b*1.6); gl_FragColor=vec4(c*(hex(255.,242.,222.)*day*1.1+hex(60.,76.,140.)*.34),1.);
      #include <colorspace_fragment>
    }` })); all.visible=false; return { all,moon,sun:own.uSun.value };
}

/* ---------- het geheel ---------- */
let shapes;
export function indexFinger(root,kit,item) {
  shapes??={ quay:quay(),rails:rails(),island:island(),tree:tree(),ferry:ferry(),gull:gull(),beetle:beetle() };
  dark(root); const scene=root.parent, { group,mesh }=kit, u={ ...shared(),uNight:{ value:0 } }, fog=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72 });
  const hemi=new THREE.HemisphereLight('#b9dcf4','#8f8266',1.25), sun=new THREE.DirectionalLight('#ffe3b8',3.3), side=new THREE.DirectionalLight('#8cc4ff',.9); side.position.set(-6,3,-2); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=3; scene.add(hemi,sun,sun.target,side);
  const day=group(root), sky=dome(day,SKY,u), stone=ground(u), shade=m=>{ m.castShadow=m.receiveShadow=true; return m; }; city(day,u);
  const pier=mesh(day,shapes.quay,stone); pier.receiveShadow=true; const fence=shade(mesh(day,shapes.rails,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6 })));
  const isle=group(day,ISLE.x,ISLE.y,ISLE.z); shade(mesh(isle,shapes.island,stone)); { const t=new THREE.InstancedMesh(shapes.tree,fog,TREES.length), o=new THREE.Object3D(); TREES.forEach(([x,z,s,a],i)=>{ o.position.set(x,0,z); o.rotation.y=a; o.scale.setScalar(s); o.updateMatrix(); t.setMatrixAt(i,o.matrix); }); isle.add(shade(t)); }
  const statue=group(isle,0,FORT+BASE*BIG,0); statue.scale.setScalar(BIG); statue.rotation.y=.16; shade(mesh(statue,lady(),copper(u,.075))); shade(mesh(statue,pedestal(),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 })));
  if (item.signs) for (const [m,x] of [['+',-.085],['×',0],['=',.085]]) { const q=kit.sign(statue,'#8d7350',m,x,-.375,.166,.050,.012); q.rotation.x=-.09; }
  const boat=shade(mesh(day,shapes.ferry,fog,70,0,-250)); boat.scale.setScalar(1.25);
  const river=water(day,u), far=clouds(day,u,[...bank(-900,620,-3300,330,2,12),...bank(700,760,-3600,380,5,12),...bank(1900,560,-3000,300,8,10),...bank(-2200,700,-3000,360,11,10)]), ring=clouds(day,u,[...bank(-560,600,-420,250,21),...bank(520,640,-520,260,24),...bank(-420,560,330,170,27,7),...bank(560,590,300,190,30,7),...bank(40,650,-620,300,33)]);
  river.hide.push(ring.mesh,far.mesh,fence);
  const space=heaven(root,kit,u), finger=group(root), palm=shade(mesh(finger,hand(),copper(u,.34))), bird=group(root), white=shade(mesh(bird,shapes.gull,fog)), bug=group(finger), dot=mesh(bug,shapes.beetle,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.35 }));
  palm.frustumCulled=false; const see=lens(scene,item,{ near:.02,far:60000,room:.95 }), size=follow(4.2), goal=[], was=[], P=V(), A=V(), B=V(); let n=0, idle=1, perch=0, first=true, spin=0;
  const cast=(p,r,dir)=>{ sun.target.position.copy(p); sun.position.copy(p).addScaledVector(dir,r*3); const c=sun.shadow.camera; Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:r*.2,far:r*6.5 }); c.updateProjectionMatrix(); sun.shadow.bias=-.0012; sun.shadow.normalBias=r*.006; };
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#000000',
    set(v) { n=v; if (v) size.set(v); },
    update(t,dt) {
      u.uTime.value=t; const cm=n?size.step(dt):Math.max(1,size.step(dt)||1), lg=Math.log10(cm), out=lg>SPACE&&n>0; idle+=((n?0:1)-idle)*(first?1:glide(dt,3.6)); if (idle<.002) idle=0; if (idle>.998) idle=1; first=false;
      const s=cm/100, q=clamp((lg-SPACE)/(9-SPACE)), h=out?mix(.13,1.5696,q**1.25):s, aside=out?0:1.5*Math.max(0,s-60);
      day.visible=!out; space.all.visible=out; u.uNight.value=out?1:0; hemi.color.set(out?'#8ea6e8':'#b9dcf4'); hemi.groundColor.set(out?'#2c3c78':'#8f8266'); hemi.intensity=out?.9:1.25;
      // Waar de hand staat: eerst op de kade, later in het water ernaast, en ten slotte op de wereld.
      finger.visible=idle<.96; finger.scale.setScalar(h); finger.position.set(aside,out?1-.045*h:QUAY-smooth(9,22,s)*(QUAY+.4+.012*s),0); fence.visible=s<4.4; pier.position.y=-6.4*smooth(10,30,s); u.uHigh.value=smooth(900,7000,s*TIP); finger.rotation.y=FACE;
      const hop=!out&&s>1.35?1:0; perch+=(hop-perch)*glide(dt,3); if (Math.abs(hop-perch)<.002) perch=hop;
      const zoom=Math.max(.01,Math.log(300/h)), ease=idle*idle*(3-2*idle), e=(Math.exp(zoom*ease)-1)/(Math.exp(zoom)-1);
      // Heel dichtbij is het water zo ver weg dat de diepte niet meer klopt; dan gaat het als eerste.
      // De meeuw staat naast het stompje te kijken, en verhuist naar de knokkels zodra hij daar past.
      bird.visible=!out&&finger.visible&&s<60; A.set(.09+.60*Math.min(.45,s),QUAY,-.66); B.set(-.085,1.690,.10).multiplyScalar(h).applyAxisAngle(V(0,1,0),FACE).add(finger.position); bird.position.lerpVectors(A,B,perch); bird.position.y+=Math.sin(perch*Math.PI)*.5; bird.rotation.y=mix(-.30,.40,perch)+.12*Math.sin(t*.6); white.rotation.x=mix(.16,0,perch)+.03*Math.sin(t*1.7)*Math.sin(t*.4);
      bug.visible=!out&&s<.12; bug.position.set(.268,TIP-.012,-.03); bug.scale.setScalar(.0064/h); dot.rotation.y=.9+.5*Math.sin(t*.7);
      river.mesh.renderOrder=s<.8&&ease<.02?-5:1; river.mesh.material.depthWrite=river.mesh.renderOrder>0; ring.mesh.position.x=aside; ring.mesh.visible=s>90; ring.fade.value=smooth(90,190,s); boat.position.x=70-26*Math.sin(t*.03);
      // De maan: ver weg, en bij de grootste gok precies op de vingertop, waar hij rondtolt als een bal.
      if (out) { const k=smooth(.55,.985,q); spin+=dt*mix(.05,2.4,smooth(.96,1,q)); space.moon.position.set(mix(1.15,IX*h,k),1-.045*h+TIP*h+mix(.05,MOON-.012,k)+.012*k*Math.sin(t*5),mix(-1.3,IZ*h,k)); space.moon.rotation.set(.10*k*Math.sin(t*2.1),spin,.12*k*Math.cos(t*2.1)); }
      /* Kijker: om de hand, of om het beeld zolang er niets is ingevuld. In een smalle strook telt vooral de vinger. */
      const thin=smooth(.75,.40,see.wide), x=aside, y=finger.position.y; see.used=0; goal.length=0;
      if (out) goal.push([x-Math.max(.62*h,.80*(1-q)),1-.18,.3],[x+Math.max(.62*h,.80*(1-q)),1-.18,.3],[0,.62,.75],[IX*h,1+TIP*h+.06,0],...(q>.5?[[IX*h,1+TIP*h+2.1*MOON*smooth(.5,.9,q),0]]:[[.6,1+TIP*h+.35,0]]));
      else goal.push([x+mix(-.66,IX-.30,thin)*h,y+.05*h,.45*h],[x+mix(.66,IX+.42,thin)*h,y+.05*h,.45*h],[x+IX*h,y+(TIP+.10)*h+(bug.visible?.0068:0),0],[x+.1*h,y+(.30-.28*(1-thin))*h,.5*h],[x+IX*h,y+TIP*h*1.03,-.1*h]);
      while (goal.length<5) goal.push(goal[0]);
      const base=[ISLE.x-31,ISLE.y+1,ISLE.z+20], port=[[ISLE.x-mix(33,17,thin),base[1]+2,base[2]],[ISLE.x+mix(33,17,thin),base[1]+2,base[2]],[ISLE.x-6,ISLE.y+FORT+(BASE+1)*BIG+4,ISLE.z],[ISLE.x,ISLE.y-3,ISLE.z+34],[ISLE.x+6,ISLE.y+FORT+(BASE+1)*BIG+4,ISLE.z]];
      for (let i=0; i<5; i++) { P.set(...goal[i]).lerp(A.set(...port[i]),e); see.put(P.x,P.y,P.z); }
      see.turn=(out?.16:mix(mix(.20,.05,smooth(.5,4,lg)),-.10,ease))+.025*Math.sin(t*.13); see.tilt=out?.10:mix(mix(.22,mix(.075,.055,smooth(3.4,5,lg)),smooth(0,2.2,lg)),.035,ease);
      P.set(0,0,0); for (let i=0; i<5; i++) P.addScaledVector(A.set(...goal[i]).lerp(B.set(...port[i]),e),.2); const D=Math.min(1e5,see.eye.distanceTo(P))||1; u.uBack.value=D; see.near=Math.max(.003,D*.12); see.far=Math.max(60000,D*8);
      if (out) cast(P.set(0,1+1.2*h,0),Math.max(.5,1.7*h),space.sun); else if (ease>.5) cast(P.set(ISLE.x,48,ISLE.z),66,KEY); else cast(P.set(x-.2*h,y+1.0*h,-.2*h),Math.max(1.75*h,s<.6?.85*smooth(0,.3,s)+.05:0),KEY);
    } };
}
indexFinger.pieces=[hand,lady,pedestal];
