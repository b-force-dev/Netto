/* Een dolfijn van Cuvier houdt zijn adem in en zakt langs een rotswand vol bewoonde holen. Elke keer anderhalf keer zo diep is hij driekwart verdieping verder.
   Boven: bootje, zon en turquoise water. Dan steeds donkerder, met lampjes achter elk raam; onder de zeebodem wonen mollen en wormen, bij de lava ligt een salamander te zonnen,
   en wie nog dieper gokt, komt er aan de andere kant van de aarde weer uit. Zonder gok ligt hij aan het oppervlak te blazen.
   De walvis blijft op zijn plek; de wereld schuift langs. D is de hoogte van de waterspiegel boven hem, in beeldmaat. */
import * as THREE from 'three';
import { noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, lens } from './optics.js';
import { portions } from './portions.js';
import { boat, whale } from './deep.js';
import { FOLK } from './cavefolk.js';
import { fish, jelly, tubeSponge } from './sealife.js';

const mix=(a,b,k)=>a+(b-a)*k, H=11, TOP=.45, ROW=2.6, COL=4.2, PERIOD=4*ROW, BACK=-2.7, END=6.8, LOW=-.4, HIGH=9.4, YAW=-1.08;
// Diepte als macht van tien: waterkleur, rotskleur, daglicht.
const ZONES=[[-.05,'#5fe0dc','#ffd093',1],[.45,'#2fc6e2','#fbb083',.95],[1.1,'#1fa9e2','#d9a3a4',.8],[1.7,'#1778d6','#a88fc4',.62],[2.3,'#2156c4','#8a80cc',.48],[2.9,'#3141b4','#7e70cc',.40],[3.5,'#46329e','#8166be',.35],[4.05,'#552a84','#8a5a9c',.32],[4.4,'#5e2b52','#9c6450',.34],[4.8,'#6b3324','#c07a48',.40],[5.3,'#8a3416','#9c4c2c',.40],[5.9,'#c84a10','#61302c',.44],[6.5,'#f58a22','#74362a',.55],[6.85,'#ffcf74','#86b04a',.9],[7.2,'#141a4a','#5a7a4a',.5]];
const PAPERS=['#ffb867','#ff8f6e','#ffd27a','#7fd0c0','#f59ab0','#9fb4f2'];

/* ---------- de wand ---------- : vier rijen holen die zich herhalen. De plek van elk hol hangt af van rij en kolom. */
const spotOf=(j,c)=>{ const r=((j%4)+4)%4; return [(c+(r%2)*.5)*COL+.34*(rnd(r*7+c*3+2)-.5),ROW*(j+.62)+.30*(rnd(r*5+c*11)-.5)]; };
// 1 op de rand van een hol, kleiner erbinnen. Vlakke vloer, ronde bovenkant. y omhoog.
const arch=(dx,dy)=>{ dx/=1.06; return dy<0?Math.max(Math.abs(dx),-dy/.64):Math.hypot(dx,dy/.98); };
function* wall() {
  const B=80, out=[], xs=[]; for (let x=-17; x<17.01; x+=Math.abs(x)<8?.15:.28) xs.push(x); const A=xs.length, pos=new Float32Array(A*(B+1)*3), nook=new Float32Array(A*(B+1)), idx=[];
  const ring=(x,d,f,s)=>{ const a=d/PERIOD*tau, R=PERIOD*f/tau; return noise(x*f+s,Math.cos(a)*R+s,Math.sin(a)*R+7); };
  for (let j=0; j<=B; j++) { const d=PERIOD*j/B; for (let i=0; i<A; i++) { const x=xs[i], q=j*A+i; let e=9; const r=Math.floor(d/ROW); for (let a=r-1; a<=r+1; a++) { const c0=Math.round(x/COL-(((a%4)+4)%2)*.5); for (let c=c0-1; c<=c0+1; c++) { const [cx,cd]=spotOf(a,c); e=Math.min(e,arch(x-cx,cd-d)); } }
    const n=ring(x,d,.55,3), m=ring(x,d,1.5,11), shelf=Math.sin(d/PERIOD*tau*7+n*9), calm=smooth(1.0,1.7,e); nook[q]=e; pos.set([x,-d,BACK+calm*(1.5*(n-.45)+.55*(m-.5)+.13*shelf)+.17*Math.exp(-(((e-1.16)/.13)**2))-1.35*smooth(1.10,.86,e)],q*3); if (i<A-1&&j<B) idx.push(q,q+A,q+1,q+1,q+A,q+A+1); } if (j%5===4) yield; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('nook',new THREE.BufferAttribute(nook,1)); g.setIndex(idx); g.computeVertexNormals(); const N=g.attributes.normal; for (let i=0; i<A; i++) { const a=i, b=B*A+i, v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize(); N.setXYZ(a,...v); N.setXYZ(b,...v); } return g;
}
function zones() { const W=256, d=new Uint8Array(W*2*4), c=new THREE.Color(), e=new THREE.Color(); for (let i=0; i<W; i++) { const l=LOW+(HIGH-LOW)*i/(W-1); let k=1; while (k<ZONES.length-1&&ZONES[k][0]<l) k++; const a=ZONES[k-1], b=ZONES[k], f=Math.min(1,Math.max(0,(l-a[0])/(b[0]-a[0]))); for (const r of [0,1]) { c.set(a[r+1]).convertLinearToSRGB(); e.set(b[r+1]).convertLinearToSRGB(); c.lerp(e,f); d.set([c.r*255,c.g*255,c.b*255,mix(a[3],b[3],f)*255],(r*W+i)*4); } }
  const t=new THREE.DataTexture(d,W,2); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=t.minFilter=THREE.LinearFilter; t.needsUpdate=true; return t; }
const colour=(l,row,out)=>{ let k=1; while (k<ZONES.length-1&&ZONES[k][0]<l) k++; const a=ZONES[k-1], b=ZONES[k], f=Math.min(1,Math.max(0,(l-a[0])/(b[0]-a[0]))); return out.set(a[row]).lerp(tmp.set(b[row]),f); }, tmp=new THREE.Color();
const sunlight=l=>{ let k=1; while (k<ZONES.length-1&&ZONES[k][0]<l) k++; const a=ZONES[k-1], b=ZONES[k], f=Math.min(1,Math.max(0,(l-a[0])/(b[0]-a[0]))); return mix(a[3],b[3],f); };

// Een kleine planeet van opzij.
function globe(moon) { const g=new THREE.SphereGeometry(1,40,26), P=g.attributes.position, C=new Float32Array(P.count*3), c=new THREE.Color(), e=new THREE.Color(); for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), n=.65*noise(x*1.9+5,y*1.9,z*1.9)+.35*noise(x*5,y*5+3,z*5), w=noise(x*3.4+y*2,y*6+9,z*3.4); if (moon) { c.set('#c9c3d6').lerp(e.set('#8f88a6'),smooth(.5,.62,n)); } else { c.set('#1c6fd0').lerp(e.set('#4fa64a'),smooth(.50,.53,n)).lerp(e.set('#f4f7ff'),Math.max(smooth(.58,.68,w),smooth(.84,.93,Math.abs(y)))); } C.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(P.count),1)); return g; }

const stock=portions({ grit,wall,zones,whale,boat,sponge:()=>tubeSponge(true),fish,jelly,...Object.fromEntries(Object.entries(FOLK).map(([k,f])=>['_'+k,f])),earth:()=>globe(false),moon:()=>globe(true) });
const SEA=['crab','octopus','eel','puffer','chef'], DEEP=['angler','crab','octopus','puffer','eel','chef'], SOIL=['mole','worm'], FIRE=['newt','chef','newt','mole'], DRIFT=['crab','puffer','octopus','newt','chef','worm'];

export function* whaleDive(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null; for (const p of stock.pieces) while (!p.step()) yield; const S=stock();
  const u={ grit:{ value:S.grit },zone:{ value:S.zones },time:{ value:0 },D:{ value:TOP },l:{ value:0 },space:{ value:0 },sunny:{ value:1 } };
  const hemi=new THREE.HemisphereLight('#dff6ff','#4f7fa8',1.5), sun=new THREE.DirectionalLight('#fff3da',2.6), rim=new THREE.DirectionalLight('#8fe0ff',1.5); sun.position.set(-3,8,6); rim.position.set(5,4,-5); scene.add(hemi,sun,rim);
  const BASE=`uniform sampler2D grit, zone; uniform float time, D, l, space, sunny; ${HEX}
    vec4 at(float d,float row){ return texture2D(zone,vec2((d/${H.toFixed(1)}-(${LOW.toFixed(2)}))/${(HIGH-LOW).toFixed(2)},row*.5+.25)); }
    float net(vec2 p){ float a=sin(p.x*2.1+sin(p.y*1.7+time*.7)*1.3+time*.5), b=sin(p.y*3.1+sin(p.x*1.3-time*.4)*1.7); return pow(max(0.,1.-abs(a+b)*.55),3.); }`;
  dome(root,`${BASE} vec3 heaven(vec3 d){ vec3 a=mix(hex(214.,246.,250.),hex(58.,160.,232.),smoothstep(-.02,.40,d.y)); float q=texture2D(grit,vec2(d.x*.9+time*.001,d.y*3.)).r; a=mix(a,vec3(1.),smoothstep(.50,.66,q)*.8*smoothstep(-.05,.1,d.y));
    vec3 s=mix(hex(14.,18.,62.),hex(6.,8.,30.),smoothstep(-.3,.4,d.y))+hex(120.,60.,150.)*.35*pow(texture2D(grit,d.xy*.7+.2).r,3.); vec2 p=d.xy*46., id=floor(p); float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), r=length(fract(p)-.5-.84*(vec2(fract(h*91.),fract(h*17.))-.5)); s+=step(.6,h)*smoothstep(.03+.11*fract(h*57.),.0,r)*(.6+.4*sin(time*(1.+h*2.)+h*40.))*mix(vec3(1.,.86,.66),vec3(.72,.86,1.),fract(h*31.))*1.3; return mix(a,s,space); }`,u);

  /* ---------- wand met holen ---------- */
  const rock=new THREE.ShaderMaterial({ uniforms:u,side:2,vertexShader:'attribute float nook; varying float e; varying vec3 w, n; void main(){ e=nook; n=normal; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying float e; varying vec3 w, n; ${BASE}
      void main(){ float d=D-w.y; vec2 q=vec2(w.x,d); float big=texture2D(grit,q*.045).r, mid=texture2D(grit,q*.16+w.z*.1).g, fine=texture2D(grit,q*.55+w.z*.2).r, seam=texture2D(grit,q*.060+big*.06).b;
        if (d<-.25-.55*big-.14*sin(w.x*.8)) discard; float last=${(END*H).toFixed(1)}+1.6*(big-.5)+.5*sin(w.x*.9); if (d>last) discard;
        vec3 N=normalize(n); if (d<.15) N=normalize(mix(vec3(.1,.75,.6),N,.25)); vec4 a=at(d+1.1*(mid-.5),0.), b=at(d+1.8*(big-.5),1.); float lev=d/${H.toFixed(1)}, hot=smoothstep(5.0,6.0,lev)*smoothstep(6.95,6.5,lev);
        float up=N.y*.5+.5, key=max(0.,dot(N,normalize(vec3(-.35,.62,.70)))), crev=smoothstep(-.9,.6,w.z-(${BACK.toFixed(1)}));
        vec3 stone=b.rgb*(.58+.52*mid+.34*(fine-.5)); stone=mix(stone,hex(120.,176.,74.)*(.6+.7*fine),smoothstep(.10,-.30,d+.4*(mid-.5))); stone=mix(stone,hex(104.,170.,70.)*(.6+.7*fine),smoothstep(last-1.5,last-.7,d)*step(6.,lev));
        vec3 c=stone*(a.rgb*.75*(.45+.75*up)+vec3(1.,.96,.88)*(key*(.25+.95*a.a)+.12))*mix(.50,1.1,crev);
        c=mix(c,a.rgb,(.20+.34*(1.-crev))*step(0.,d)); c+=a.rgb*net(w.xy*vec2(.9,.5)+w.z*.6)*.42*sunny*max(0.,up-.25)*step(0.,d)*smoothstep(18.,4.,d);
        c+=mix(hex(255.,70.,10.),hex(255.,214.,90.),smoothstep(.10,.0,seam))*smoothstep(.20,.03,seam)*hot*(1.7+.3*sin(time*1.1+w.x))*step(1.1,e);
        // Binnen brandt een lamp op gekleurd behang; het licht valt een beetje naar buiten.
        float row=floor(d/${ROW.toFixed(2)}), odd=mod(row,2.)*.5, col=floor(w.x/${COL.toFixed(2)}-odd+.5), h=fract(sin(row*12.9898+col*78.233)*43758.5453)*6.; vec3 paper=${PAPERS.map((v,i)=>(i<5?`h<${i+1}.?`:'')+'hex('+[1,3,5].map(k=>parseInt(v.slice(k,k+2),16)+'.').join()+')').join(':')};
        float cx=(col+odd)*${COL.toFixed(2)}, cy=D-${ROW.toFixed(2)}*(row+.62); float lamp=1./(1.+1.1*dot(vec2(w.x-cx,w.y-cy-.55),vec2(w.x-cx,w.y-cy-.55))), stripe=.90+.10*step(0.,sin((w.x-cx)*17.)), floorK=smoothstep(.5,.85,N.y); paper=mix(paper*stripe,hex(214.,140.,84.)*(.8+.3*fine),floorK);
        float in1=smoothstep(1.06,.94,e)*step(.3,d)*step(D-cy,73.2); c=mix(c,paper*(.34+1.15*lamp),in1); c+=hex(255.,176.,90.)*exp(-max(0.,e-1.)*2.6)*(1.-in1)*(.16+.50*(1.-a.a))*(.4+key)*step(0.,d);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  const walls=[0,1,2].map(()=>{ const m=mesh(root,S.wall,rock); m.frustumCulled=false; return m; });

  /* ---------- bewoners, lampjes, sponzen ---------- */
  const cosy=matte({ roughness:.7,side:2 }), was=cosy.onBeforeCompile; cosy.onBeforeCompile=s=>{ was(s); s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.50,.38,.26);'); }; cosy.customProgramCacheKey=()=>'holbewoner';
  const many=(geo,mat,most)=>{ const m=new THREE.InstancedMesh(geo,mat,most); m.count=0; m.frustumCulled=false; root.add(m); return m; }, o=new THREE.Object3D(), put=m=>{ if (m.count>=m.instanceMatrix.count) return; o.updateMatrix(); m.setMatrixAt(m.count++,o.matrix); };
  const folk=Object.fromEntries(Object.keys(FOLK).map(k=>[k,many(S['_'+k],cosy,9)])), bulbs=many(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({ color:'#fff3c4' }),44), cords=many(new THREE.CylinderGeometry(.012,.012,.3,5).translate(0,.2,0),new THREE.MeshBasicMaterial({ color:'#3a2a3a' }),44), glow=many(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#ffb35c',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5 }),44); glow.renderOrder=2;
  const reef=many(S.sponge,matte({ roughness:.8 }),40), tint=new THREE.Color(), CORAL=['#ff6f7d','#ffb13b','#ff8ad0','#8f7bff','#4fd6b0']; reef.setColorAt(0,tint);

  /* ---------- walvis ---------- */
  const puff={ value:0 }, f3=a=>`vec3(${a.map(v=>v.toFixed(4))})`, E=S.whale.eye;
  const skin=matte({ roughness:.6 },{ key:'inhouden',uniforms:{ clock:u.time,puff },head:'uniform float clock, puff;\n',body:`float side=position.x<0.?-1.:1.; if (aGloss>.9) { vec3 c=${f3(E)}*vec3(side,1.,1.); transformed=c+(transformed-c)*(1.05+.75*puff); }
    vec3 k=position-vec3(side*.42,-.20,2.02); float w=exp(-dot(k,k)/.15)*puff; transformed+=vec3(side*.46,-.06,.02)*w; vColor.rgb=mix(vColor.rgb,vec3(.95,.16,.13),min(1.,(w*1.25+.50*puff*smoothstep(1.2,2.5,position.z))*(1.-step(.5,aGloss))));
    float q=smoothstep(.9,-3.2,position.z); transformed.y+=.24*q*q*sin(clock*1.7-q*1.5);\n` });
  const beast=group(root), swim=group(beast); mesh(swim,S.whale.body,skin); const tail=group(swim,0,.12,-2.92); mesh(tail,S.whale.fluke,matte({ roughness:.62 })); beast.rotation.y=YAW; if (item.signs) scars(swim,kit,S.whale.marks);

  /* ---------- water, bootje, vissen ---------- */
  const veil=(w,h,frag,order,add)=>{ const m=mesh(root,new THREE.PlaneGeometry(w,h,60,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,...(add?{ blending:THREE.AdditiveBlending }:{}),uniforms:u,vertexShader:`varying vec2 v; varying vec3 w; uniform float time, D; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); ${add?'':'p.y+=uv.y*(.045*sin(p.x*2.1+time*1.3)+.03*sin(p.x*4.7-time*1.9));'} w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,fragmentShader:`varying vec2 v; varying vec3 w; ${BASE} ${frag}` })); m.frustumCulled=false; m.renderOrder=order; return m; };
  const pane=veil(60,30,'void main(){ float y=(1.-v.y)*30.; vec3 a=at(D-w.y,0.).rgb; gl_FragColor=vec4(mix(a,vec3(1.),.75*exp(-y*16.)),mix(.11,.05,smoothstep(0.,2.,l))*(1.-space)+.55*exp(-y*16.));\n#include <colorspace_fragment>\n}',6);
  const sheet=mesh(root,new THREE.PlaneGeometry(60,4.9).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:u,vertexShader:'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 w; ${BASE} void main(){ float k=net(w.xz*vec2(1.,2.2)); gl_FragColor=vec4(mix(hex(70.,206.,214.),vec3(1.),.15+.75*k),.55+.35*k);\n#include <colorspace_fragment>\n}` })); sheet.renderOrder=5; sheet.frustumCulled=false;
  const rays=veil(34,18,'void main(){ float y=(1.-v.y)*18., a=(w.x-3.)/(y+9.), s=pow(max(0.,sin(a*23.+time*.10)),5.)*.5+pow(max(0.,sin(a*41.-time*.13+1.7)),7.)*.42+pow(max(0.,sin(a*13.+time*.06+4.)),4.)*.5; gl_FragColor=vec4(vec3(.70,.95,1.)*s*exp(-y*.17)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*sunny*.30,1.); }',4,true);
  const ship=mesh(root,S.boat,matte({ roughness:.6 })); ship.scale.setScalar(1.15);
  const school=many(S.fish,matte({ roughness:.5,color:'#ffc04a' }),18), jellies=many(S.jelly,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec3 n,e; varying float y; void main(){ y=position.y; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalMatrix*mat3(instanceMatrix)*normal; e=-p.xyz; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,e; varying float y; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.5); vec3 c=mix(vec3(1.,.42,.86),vec3(.45,.95,1.),smoothstep(-.2,.5,y)); gl_FragColor=vec4(c*(.45+1.1*f),.20+.7*f);\n#include <colorspace_fragment>\n}' }),6); jellies.renderOrder=3;
  const bubble=many(new THREE.SphereGeometry(1,14,10),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalMatrix*mat3(instanceMatrix)*normal; e=-p.xyz; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 n,e; void main(){ vec3 N=normalize(n); float f=pow(1.-max(0.,dot(N,normalize(e))),2.2), s=smoothstep(.90,.96,dot(N,normalize(vec3(-.45,.65,.6)))); gl_FragColor=vec4(vec3(.86,.98,1.),.10+.75*f+s);\n#include <colorspace_fragment>\n}' }),70); bubble.renderOrder=7;
  const dust=many(new THREE.SphereGeometry(1,6,5),new THREE.MeshBasicMaterial({ color:'#ffffff',transparent:true,opacity:.75 }),185); dust.renderOrder=3;
  const globes=[mesh(root,S.earth,matte({ roughness:.8 })),mesh(root,S.moon,matte({ roughness:.95 }))]; globes[0].scale.setScalar(2.5); globes[1].scale.setScalar(1.35);

  const view=lens(scene,item,{ near:.2,far:120,room:.96,after:c=>{ const e=view.dist-BACK, tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; view.mid=view.eye.y-Math.tan(view.tilt)*e; view.half=Math.min(13,e*tan+.4); view.across=Math.min(16,e*tan*(v?v.fullWidth/v.fullHeight:c.aspect)+.4); } }), st={ l:0,drift:0 }, nose=V(), q=V(), low=new THREE.Color(); let n=0, first=true, flare;
  return { width:7,height:7,dir:[0,.1,1],look:[0,0,0],halo:'#2aa5d8',
    set(v) { n=v; },
    update(t,dt) {
      flare??=scene.children.find(q=>q.isSprite); if (flare) flare.visible=false; u.time.value=t; const still=first||!dt, goal=Math.log10(1+n/2); st.l+=(goal-st.l)*(still?1:glide(dt,3.2)); if (Math.abs(goal-st.l)<.0008) st.l=goal; const l=st.l, D=TOP+H*l, k=Math.min(1,l/8.7), dive=smooth(0,.55,l), out=smooth(END-.05,END+.5,l); st.drift+=dt*(.35+.3*dive); first=false;
      u.l.value=l; u.D.value=D; u.space.value=smooth(4.5,5.5,l); const day=sunlight(l); u.sunny.value=smooth(1.9,.0,l);
      // Kleur van het licht hoort bij de diepte; de bewoners houden hun eigen lampje.
      colour(Math.min(l,7),1,low); hemi.color.copy(low).lerp(tmp.set('#ffffff'),.55); hemi.groundColor.copy(low).multiplyScalar(.75); hemi.intensity=1.25+.45*day; sun.intensity=1.5+1.4*day; rim.color.copy(low).lerp(tmp.set('#ffffff'),.25); rim.intensity=1.6+1.1*(1-day);
      const hh=view.half||10, mid=view.mid||0, ww=view.across||9, base=Math.floor((D-mid-hh-.5)/PERIOD); walls.forEach((m,i)=>{ m.position.y=D-PERIOD*(base+i); const top=m.position.y; m.visible=(base+i)*PERIOD<END*H+2&&(base+i)>-2&&top>mid-hh-.5; });
      pane.position.set(0,D-15,2.1); pane.visible=D<13; sheet.position.set(0,D,-.35); sheet.visible=D<12; rays.position.set(0,Math.min(D,7)-9,-1.5); rays.visible=u.sunny.value>.01; ship.visible=D<13; ship.position.set(3.3,D+.05+.04*Math.sin(t*1.1),-1.35); ship.rotation.set(.05*Math.sin(t*.9),-.4,.04*Math.sin(t*1.3));

      // Houding: plat aan het oppervlak, daarna steeds steiler; op een smal scherm bijna rechtop.
      const steep=mix(1.18,.86,smooth(.6,1.3,view.wide||1.4)), pitch=mix(-.06,steep,dive)+.03*Math.sin(t*.6); swim.rotation.set(pitch,0,.07*Math.sin(t*.37)-.2*dive); beast.position.set(.12*Math.sin(t*.31),.09*Math.sin(t*.55)*(.4+.6*dive),0); tail.position.y=.12+.24*.93*Math.sin(t*1.7-1.42); tail.rotation.x=-.42*Math.cos(t*1.7-1.75); puff.value=n||l>.01?.18+.95*k**.8+.02*Math.sin(t*3):0;
      beast.updateMatrixWorld(true); nose.set(0,-.1,2.95).applyMatrix4(swim.matrixWorld);

      /* Wie is er thuis? Alleen de holen in beeld tellen mee. */
      for (const m of Object.values(folk)) m.count=0; bulbs.count=cords.count=glow.count=reef.count=0; 
      for (let j=Math.max(0,Math.floor((D-mid-hh-1)/ROW)-1); ROW*j<D-mid+hh+1; j++) for (let c=-4; c<=4; c++) { const [x,d]=spotOf(j,c), y=D-d; if (Math.abs(x)>ww+1||Math.abs(y-mid)>hh+1||d>73.2) continue; const lev=d/H, kind=lev>5.15?FIRE:lev>4.35?SOIL:lev>1.3?DEEP:SEA, s=rnd(j*3+c*17), who=folk[kind[(((j*(kind.length===2?1:2)+c*(kind===SEA?3:1)+(j>>1))%kind.length)+kind.length)%kind.length]], turn=Math.max(-.5,Math.min(.5,-x*.10));
        o.position.set(x,y-.60+.018*Math.abs(Math.sin(t*2.1+s*9)),BACK-.42); o.rotation.set(0,turn+.05*Math.sin(t*.8+s*9),.035*Math.sin(t*1.6+s*20)); o.scale.setScalar(1.06); put(who);
        o.position.set(x-.30*Math.sign(x||1),y+.66,BACK-.25); o.rotation.set(0,0,.10*Math.sin(t*1.1+s*9)); o.scale.setScalar(1); put(bulbs); put(cords); o.rotation.set(0,0,0); o.scale.setScalar(1.9); put(glow);
        if (lev<4.3) for (const a of [-1,1]) { const i=reef.count, r=rnd(j*5+c*7+a); if (r>.62) continue; o.position.set(x+a*(1.32+.2*r),y-.72-.1*r,BACK+.28); o.rotation.set(.25,r*6,a*-.2); o.scale.setScalar(.42+.34*r); put(reef); reef.setColorAt(i,tint.set(CORAL[Math.floor(r*997)%5])); } }
      // Voorbij de aarde zweven bewoners met huisraad en al tussen de sterren.
      if (out>.01) for (let i=0; i<11; i++) { const d=END*H+4.4+i*2.1, y=D-d, x=(i%2?1:-1)*(2.9+1.9*rnd(i*3)); if (Math.abs(y)>hh+1.5) continue; o.position.set(x+.2*Math.sin(t*.4+i),y+.15*Math.sin(t*.5+i*2),-1.3); o.rotation.set(.25*Math.sin(t*.35+i),-x*.08+.3*Math.sin(t*.27+i),.5*Math.sin(t*.22+i*1.7)); o.scale.setScalar(1.25); put(folk[DRIFT[i%6]]); }
      for (const m of [...Object.values(folk),bulbs,cords,glow,reef]) { m.visible=m.count>0; m.instanceMatrix.needsUpdate=true; } if (reef.instanceColor) reef.instanceColor.needsUpdate=true;
      globes[0].position.set(4.6,D-END*H-15.0,-9); globes[1].position.set(-4.4,D-END*H-19.2,-6); globes.forEach((g,i)=>{ g.visible=out>.01&&Math.abs(g.position.y)<14; g.rotation.y=t*.05+i*2; });

      // Vissen, kwallen, zweefstof en bellen.
      const some=smooth(.05,.3,l)*smooth(2.1,1.1,l); school.count=0; if (some>.01) for (let i=0; i<18; i++) { const a=t*.22+i*.19+rnd(i)*.3, r=3.5+.7*rnd(i*3); o.position.set(Math.cos(a)*r*1.1,1.2+1.7*(rnd(i*7)-.5)+.5*Math.sin(a*2),Math.sin(a)*1.6-.1); o.rotation.set(0,Math.PI/2-Math.atan2(Math.cos(a)*1.6,-Math.sin(a)*r)+Math.PI/2,0); o.scale.setScalar((.34+.14*rnd(i*5))*some); put(school); } school.visible=school.count>0; school.instanceMatrix.needsUpdate=true;
      const pulse=smooth(1.0,1.8,l)*smooth(4.5,4.0,l); jellies.count=0; if (pulse>.01) for (let i=0; i<6; i++) { const span=2*hh+4, y=((rnd(i*3)*span+st.drift*(.5+.3*rnd(i))+D*1.25)%span)-hh-1, b=.5+.5*Math.sin(t*1.8+i*2); o.position.set((i%2?1:-1)*(2.3+2.6*rnd(i*7)),y,-.9-.6*rnd(i*9)); o.rotation.set(0,i,.2*Math.sin(t*.5+i)); o.scale.set((.55+.07*b)*pulse,(.62-.08*b)*pulse,(.55+.07*b)*pulse); put(jellies); } jellies.visible=jellies.count>0; jellies.instanceMatrix.needsUpdate=true;
      dust.count=0; const span=2*hh+2; for (let i=0; i<110; i++) { const y=((rnd(i*3)*span+st.drift*(.5+.6*rnd(i*5))+D*(1.05+.4*rnd(i*9)))%span)-hh-1; if (y>D-.1) continue; o.position.set((rnd(i*7)*2-1)*ww,y,-1.2+3.2*rnd(i*9)); o.rotation.set(0,0,0); o.scale.setScalar(.012+.016*rnd(i*11)); put(dust); } if (dive<.3) for (let i=0; i<70; i++) { const a=(t*.8+rnd(i*13))%1, r=.10+.95*a*(.35+.65*rnd(i*3)), w=rnd(i)*tau; q.set(0,.50,1.55).applyMatrix4(swim.matrixWorld); o.position.set(q.x+Math.cos(w)*r*.55-.25*a,q.y+a*(1-a*.80)*4.6*(.7+.3*rnd(i*9)),q.z+Math.sin(w)*r*.4); o.rotation.set(0,0,0); o.scale.setScalar((.022+.05*rnd(i*7))*(1-dive/.3)); put(dust); } dust.visible=out<.5; dust.instanceMatrix.needsUpdate=true; dust.material.color.copy(colour(l,1,low)).lerp(tmp.set(l>5?'#ffd25a':'#ffffff'),.65);
      bubble.count=0;
      const air=Math.round(44*smooth(.1,.5,dive)); for (let i=0; i<air; i++) { const a=(t*(.20+.05*rnd(i))+i/air)%1, grow=Math.min(1,a*8), y=nose.y+.15+a*8.5; if (y>D-.05) continue; o.position.set(nose.x-.1+.34*(rnd(i*3)*2-1)*(.3+a*1.6)+.10*Math.sin(t*3+i),y,nose.z+.1+.5*(rnd(i*5)-.5)); o.scale.setScalar((.035+.115*rnd(i*7)**2)*grow*(1-out*.4)); put(bubble); } bubble.visible=bubble.count>0; bubble.instanceMatrix.needsUpdate=true;

      // Kader: de hele walvis, met aan het oppervlak ook wat lucht en de eerste holen eronder.
      view.room=mix(.91,.84,dive); view.turn=.05*Math.sin(t*.17); view.tilt=mix(.10,.05,dive); view.used=0; for (const [x,y,z] of [[0,-.1,3.0],[0,.9,1.2],[0,-.8,.9],[1.05,.1,-3.35],[-1.05,.1,-3.35],[0,.9,-1.1]]) { q.set(x,y,z).applyMatrix4(swim.matrixWorld); view.put(q.x-.05,q.y,q.z); view.put(q.x+.05,q.y,q.z); } const rest=1-dive; view.put(0,mix(nose.y-.35,mix(-7.5,-3.0,smooth(.6,1.2,view.wide||1.4)),rest),0); view.put(0,mix(nose.y+1,D+1.55,rest),0); if (rest>0) { view.put(mix(0,3.9,rest),D+.5,-1.35); }
    } };
}
whaleDive.pieces=stock.pieces;
// Op het startscherm vormen drie littekens op de flank een rekenteken, rechtop gezien vanaf de camera.
function scars(parent,{ sign,group },marks) {
  const turn=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,YAW,0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.06,0,0))).invert();
  marks.forEach(([p,n],i)=>{
    const g=group(parent,...p), z=V(...n).normalize(), y=V(0,1,0).applyQuaternion(turn); y.addScaledVector(z,-y.dot(z)).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z)); sign(g,'#dfc7ab','+−×'[i],0,0,-.004,.36,.045);
  });
}
