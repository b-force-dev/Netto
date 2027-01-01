// Een duikbootje zakt precies zo diep als de gok. Zonder gok hangt het vlak onder de waterspiegel, half in het avondlicht.
// Boven een rif, langs een walvis, het donker in, een trog door, het gloeiende binnenste van de aarde in, en ten slotte er aan de andere kant weer uit.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, noise } from '../clay.js';
import { matte, blotTexture } from '../studio.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { retreat } from './haze.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { hull, cabin, lit, propeller, radius, shade, DOME, ROUND, LAMPS } from './submarine.js';
import * as life from './sealife.js';

const FLOOR=-2.95, STEP=.8, THROUGH=Math.log10(12742000), YAW=.52, mix=(a,b,k)=>a+(b-a)*k;
// Diepte als macht van tien, met drie tinten water (boven, midden, onder), zonlicht, zandkleur en hoeveel van de lamp te zien is.
const TINTS=[
  [0,'#2b9fcb','#0f6eae','#052a63',.95,'#f4e0b2',.42],
  [.30,'#8fe6dc','#3fc6cb','#2ba7b8',1,'#fbe9bd',.10],
  [1.3,'#56d6e4','#1f9fca','#0f74ab',.95,'#efdcae',.16],
  [2.0,'#2f9fdc','#1066b0','#0a4188',.62,'#c9bb98',.38],
  [2.6,'#13609f','#083673','#04204f',.26,'#a59b88',.75],
  [3.05,'#072a5c','#031536','#020b20',.07,'#978d80',1],
  [3.3,'#04163a','#020b21','#010612',.0,'#968c80',1],
  [4.15,'#04163a','#020b21','#010612',.0,'#8d8580',1],
  [4.7,'#1d0b1c','#2a0a10','#3d0d08',.0,'#33201e',.8],
  [5.7,'#4a0f0c','#7c2008','#a93a0a',.0,'#241210',.6],
  [7.0,'#a5320a','#e2690f','#ffab35',.0,'#4a2414',.4],
].map(r=>r.map(v=>typeof v==='string'?new THREE.Color(v):v));

const LENS=`uniform float ys,lift,time;
  float level(){ return mix(ys,cameraPosition.y-.13,lift); }
  float lens(vec3 d){ vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]), r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); float k=dot(d,f); vec2 q=vec2(dot(d,r),d.y)/k; // waterlijn vlak voor de lens
    return cameraPosition.y+q.y*3.-level()-.045*sin(q.x*8.+time*.7)-.022*sin(q.x*19.-time*1.05); }\n`;
let sheets;
function textures() { // zand met ribbels, en een wolkenband
  if (sheets) return sheets;
  const make=(w,h,fn)=>{ const d=new Uint8Array(w*h*4); for (let y=0; y<h; y++) for (let x=0; x<w; x++) d.fill(clamp(fn(x/w,y/h))*255,(y*w+x)*4,(y*w+x)*4+4); const t=new THREE.DataTexture(d,w,h); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t; };
  const round=(u,v,k,s)=>{ const a=u*tau, b=v*tau; return noise(Math.cos(a)*k+s,Math.sin(a)*k+Math.cos(b)*k,Math.sin(b)*k+s); };
  const sand=make(192,192,(u,v)=>{ const w=round(u,v,1.1,5), r=Math.sin((v*9+w*2.6+.35*Math.sin(u*tau*2))*tau); return .5+.30*(r>0?r**1.5:-(Math.abs(r)**.8))+.16*(rnd(u*991+v*7919)-.5); });
  const cloud=make(256,96,(u,v)=>{ const q=(k,s)=>round(u,0,k,s+v*k*2.1); return smooth(.50,.80,.62*q(1.3,2)+.26*noise(Math.cos(u*tau)*4+7,Math.sin(u*tau)*4,v*13)+.18*noise(Math.cos(u*tau)*9,Math.sin(u*tau)*9+3,v*27))*Math.sin(v*Math.PI)**.6; });
  return sheets={ sand,cloud };
}

let shapes;
export function descent(root,kit,item) {
  const { group,mesh,batch }=kit, scene=root.parent;
  shapes??={ hull:hull(),cabin:cabin(),lit:join(lit()),prop:propeller(),shade:join(shade().map(([g])=>[g,[1,1,1]])),staghorn:life.staghorn(),brain:life.brainCoral(),table:life.tableCoral(),tube:life.tubeSponge(),fan:life.seaFan(),rock:life.rock(),glass:life.glassSponge(),fish:life.fish(),turtle:life.turtle(),whale:life.whale(),angler:life.angler(),jelly:life.jelly(),cliff:[life.cliff(3),life.cliff(11)],islet:life.islet() };
  const net=life.caustics(), { sand,cloud }=textures();
  mood(root,{ sky:1.2,key:2.6,rim:1.6,skyColor:'#d8f4ff',groundColor:'#3b6f8c',keyColor:'#fff2d8',rimColor:'#8fd8ff',from:[2.2,11,3.2] });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{ left:-8,right:8,top:8,bottom:-8,near:1,far:26 }); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=4;
  scene.fog=new THREE.FogExp2('#0f6eae',.03); retreat(scene,13.5);
  const U={ time:{ value:0 },ys:{ value:2 },lift:{ value:1 },top:{ value:new THREE.Color() },mid:{ value:new THREE.Color() },low:{ value:new THREE.Color() },sunny:{ value:1 },rays:{ value:1 },dark:{ value:0 },hot:{ value:0 },space:{ value:0 },net:{ value:net },sand:{ value:sand },cloud:{ value:cloud },ground:{ value:new THREE.Color() },murk:{ value:.3 } };

  /* ---------- water en lucht ---------- */
  const heaven=new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:U,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform vec3 top,mid,low; uniform float space,sunny; uniform sampler2D cloud; ${LENS}
      vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
      void main(){ vec3 d=normalize(dir); float up=lens(d), az=atan(d.x,-d.z);
        vec3 w=mix(mid,top,smoothstep(.0,.34,d.y)); w=mix(w,low,smoothstep(.02,-.30,d.y));
        vec3 c=w;
        if(up>-.03&&space<.5){
          float h=max(d.y,0.), s=exp(-abs(az-.36)*2.4)*exp(-h*7.);
          vec3 a=mix(hex(255.,214.,160.),hex(246.,176.,158.),smoothstep(0.,.07,h)); a=mix(a,hex(150.,176.,222.),smoothstep(.04,.20,h)); a=mix(a,hex(58.,120.,196.),smoothstep(.14,.48,h));
          a+=hex(255.,190.,110.)*s*.8; float o=length(vec2(az-.36,(d.y-.052)*1.)); a+=hex(255.,220.,150.)*exp(-o*22.)*.9; a=mix(a,vec3(1.,.95,.78),smoothstep(.030,.026,o));
          float q=texture2D(cloud,vec2(az*.55+time*.0006,h*2.6)).r*smoothstep(.0,.05,h)*smoothstep(.42,.25,h); a=mix(a,mix(hex(255.,206.,176.),hex(255.,244.,230.),smoothstep(.05,.25,h)),q*.75);
          vec3 seen=d.y>0.?a:mix(mid*1.05,hex(255.,206.,168.),.9);
          c=mix(w,seen,smoothstep(-.012,.012,up));
          c+=vec3(.75,.95,1.)*exp(-pow(abs(up)*24.,2.))*.42;
        }
        c=mix(c,mix(hex(10.,14.,44.),hex(3.,5.,20.),smoothstep(-.3,.4,d.y)),space);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  heaven.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=mesh(root,new THREE.SphereGeometry(1,32,20),heaven); dome.frustumCulled=false; dome.renderOrder=-10;
  // De waterspiegel, van boven doorzichtig turquoise en van onderen een glinsterend plafond.
  const roof=mesh(root,new THREE.PlaneGeometry(300,300).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,
    vertexShader:`varying vec3 at; ${LENS} void main(){ at=vec3(position.x,level(),position.z); gl_Position=projectionMatrix*viewMatrix*vec4(at,1.); }`,
    fragmentShader:`varying vec3 at; uniform vec3 top,mid; uniform float sunny,murk,rays; uniform sampler2D net; ${LENS}
      vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
      void main(){ vec3 e=at-cameraPosition, d=normalize(e); float up=lens(d), far=length(e); bool above=cameraPosition.y>at.y; if(above?up<0.:up>0.)discard;
        float a=texture2D(net,at.xz*.055+time*.006).r, b=texture2D(net,at.zx*.083-time*.008).r, w=min(a,b); vec4 c;
        if(above){ float f=pow(1.-abs(d.y),4.), s=exp(-abs(atan(d.x,-d.z)-.36)*5.); vec3 sky=mix(hex(120.,170.,214.),hex(255.,206.,168.),f); c=vec4(mix(mid*1.05,sky,.15+.75*f)+w*(.10+.5*s)+hex(255.,200.,130.)*s*f*.8,clamp(murk+f*.9+w*.14+smoothstep(14.,46.,far)*.85,0.,1.)); }
        else { float near=exp(-far*.055); c=vec4(mix(top,vec3(.80,1.,1.),clamp(w*1.7+.12,0.,1.)),(.30+.70*w)*near*rays); }
        gl_FragColor=c;
        #include <colorspace_fragment>
      }` })); roof.frustumCulled=false; roof.renderOrder=2;
  // Zonnebanen door het water.
  const shafts=mesh(root,new THREE.PlaneGeometry(34,17),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,
    vertexShader:'varying vec3 at; varying vec2 v; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); at=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 at; varying vec2 v; uniform float rays; ${LENS}
      void main(){ if(lens(normalize(at-cameraPosition))>0.)discard; float y=max(0.,(1.-v.y)*17.), a=(at.x-4.)/(y+9.), s=0.;
        s+=pow(max(0.,sin(a*23.+time*.10)),5.)*.5; s+=pow(max(0.,sin(a*41.-time*.13+1.7)),7.)*.42; s+=pow(max(0.,sin(a*13.+time*.06+4.)),4.)*.5;
        gl_FragColor=vec4(vec3(.42,.86,1.)*s*exp(-y*.20)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*rays*.62,1.); }` })); shafts.position.set(0,0,-3.6); shafts.renderOrder=3;

  /* ---------- materiaal dat nat is: lichtnet van boven, waterkleur langs de rand ---------- */
  const wet=(o={},{ rim=.35,ripple=1,extra,sandy=0,haze=1 }={})=>{
    const m=matte(o,extra), was=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{ was(sh); Object.assign(sh.uniforms,U);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 at4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nat4=instanceMatrix*at4;\n#endif\nvAt=(modelMatrix*at4).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt; uniform sampler2D net,sand; uniform float time,sunny,hot,ys,lift; uniform vec3 top,mid,ground;')
        .replace('#include <color_fragment>','#include <color_fragment>\n'+(sandy?'float grain=texture2D(sand,vAt.xz*vec2(.115,.15)).r*.7+texture2D(sand,vAt.zx*.41).g*.3; diffuseColor.rgb*=ground*(.52+.80*grain);':haze<1?'vec2 wv=vec2(vAt.z*.8+vAt.x*.5,vAt.y*2.4+.6*sin(vAt.z*.7)); float st=texture2D(sand,wv*vec2(.035,.10)).r*.6+texture2D(sand,wv.yx*vec2(.31,.17)).g*.4, lip=smoothstep(.30,.72,st); diffuseColor.rgb*=.34+.72*lip;':''))
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          { vec3 up=inverseTransformDirection(normal,viewMatrix); float wet=lift>.5?1.:smoothstep(.02,-.10,vAt.y-ys);
            float lines=min(texture2D(net,vAt.xz*.17+vec2(time*.012,vAt.y*.05)).r,texture2D(net,vAt.zx*.21-vec2(time*.015,vAt.y*.04)).r);
            totalEmissiveRadiance+=diffuseColor.rgb*vec3(.86,1.,.94)*lines*max(0.,up.y)*sunny*wet*${(2.6*ripple).toFixed(2)};
            totalEmissiveRadiance+=top*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*${rim.toFixed(2)};
            ${sandy?`float crack=texture2D(net,vAt.xz*.10+.013*vec2(sin(vAt.z*3.),cos(vAt.x*3.))).r; totalEmissiveRadiance+=mix(vec3(1.,.13,.0),vec3(1.,.66,.10),crack*crack)*smoothstep(.10,.80,crack)*hot*(2.3+.25*sin(time*.9+vAt.x));`:'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.26,.05)*max(0.,.35-up.y)*hot*1.5;'} }`)
        .replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replaceAll('vFogDepth',haze<1?'(vFogDepth*mix('+haze.toFixed(2)+',.95,min(1.,hot)))':'vFogDepth')); };
    m.customProgramCacheKey=()=>['nat',rim,ripple,sandy,haze,extra?.key].join();
    return m;
  };

  /* ---------- het bootje ---------- */
  const ship=group(root), tilt=group(ship); tilt.rotation.y=YAW;
  const body=mesh(tilt,shapes.hull,wet({ roughness:.52 },{ rim:.5,ripple:.55 })); body.receiveShadow=true; const caster=mesh(tilt,shapes.shade,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })); caster.castShadow=true;
  const inside=new THREE.MeshBasicMaterial({ vertexColors:true }), bright=new THREE.MeshBasicMaterial({ vertexColors:true,fog:false }); mesh(tilt,shapes.cabin,inside); mesh(tilt,shapes.lit,bright);
  const prop=mesh(tilt,shapes.prop,wet({ roughness:.4 }),2.66,0,0);
  const glass=mesh(tilt,new THREE.SphereGeometry(ROUND,48,32),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:U,
    vertexShader:'varying vec3 n,v; varying vec3 o; void main(){ o=position; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec3 n,v,o; uniform vec3 top,mid; uniform float dark; void main(){ if(o.x>.46)discard; vec3 N=normalize(n), r=reflect(-normalize(v),N); float f=pow(1.-max(0.,dot(N,normalize(v))),2.6);
      float win=smoothstep(.60,.68,r.y)*smoothstep(-.62,-.50,r.x)*smoothstep(.22,.12,r.x)*(.55+.45*smoothstep(-.05,-.0,abs(r.x+.2)-.03)), low=smoothstep(-.45,-.9,r.y)*.25;
      vec3 c=mix(vec3(1.,.72,.36),mix(top,vec3(.9,1.,1.),.35),clamp(f*1.3,0.,1.)); gl_FragColor=vec4(c+win,clamp(.07+f*.62+win*mix(.62,.28,dark)+low*.3,0.,1.));
      #include <colorspace_fragment>
    }` }),...DOME); glass.renderOrder=4;
  if (item.signs) { const put=(mark,x,a,size)=>{ const r=radius(x)+.004, g=group(tilt,x,Math.sin(a)*r*.98,Math.cos(a)*r); g.rotation.x=-a; kit.sign(g,'#b9580f',mark,0,0,0,size,.05); }; put('+',-.34,.42,.34); put('×',.30,.70,.27); put('÷',.86,.70,.27); kit.sign(tilt,'#b9580f','=',.30,1.11,.325,.27,.04); }
  // Lampen: bundels door het water en echt licht op de bodem.
  const aim=V(-.80,-.56,.10).normalize(), cones=[]; LAMPS.forEach((p,i)=>{ const L=i<2?4.6:4.2, w=i<2?.34:.22, g=new THREE.CylinderGeometry(.13,.13+L*w,L,36,1,true).translate(0,-L/2,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,-1,0),i<2?aim:V(-.97,-.24,0).normalize())).translate(...p); cones.push([g,[i<2?1:.62,0,0]]); });
  const beam=mesh(tilt,join(cones),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{ power:{ value:.5 } },
    vertexShader:'attribute vec3 color; varying vec3 n,e; varying vec2 u; varying float k; void main(){ u=uv; k=color.r; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader:'varying vec3 n,e; varying vec2 u; varying float k; uniform float power; void main(){ float f=abs(dot(normalize(n),normalize(e))), a=pow(f,1.7)*pow(u.y,2.1)*power*k*.52; gl_FragColor=vec4(vec3(1.,.80,.50)*a,1.); }' })); beam.renderOrder=5;
  // join bewaart geen uv; de afstand tot de lamp komt daarom alsnog uit de losse kegels.
  beam.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(cones.flatMap(([g])=>[...g.attributes.uv.array]),2));
  const flares=[...LAMPS,DOME].map(([x,y,z],i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:i===3?'#ff9a3c':'#ffd793',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6 })); s.position.set(x-(i===3?.2:.06),y,z); s.scale.setScalar(i===3?4.4:i===2?1.0:1.7); s.renderOrder=6; tilt.add(s); return s; });
  const spot=new THREE.SpotLight('#ffd7a0',0,26,.74,.85,1.5); spot.position.set(-1.9,-.95,.1); spot.target.position.copy(spot.position).addScaledVector(aim,4); tilt.add(spot,spot.target); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.bias=-.002; spot.shadow.normalBias=.04;
  const warm=new THREE.PointLight('#ffb765',0,7,1.7); warm.position.set(-1.9,-.2,1.5); tilt.add(warm);

  /* ---------- bodem ---------- */
  const height=(x,z)=>{ const away=smooth(1.6,6,Math.hypot(x*.8,z)); return FLOOR+(noise(x*.22+3,1,z*.22)-.42)*1.9*away+.30*(noise(x*.8,4,z*.8)-.5)*(.25+away)+smooth(-9,-34,z)*2.6*noise(x*.06+9,2,z*.05); };
  const land=(()=>{ const W=84, D=60, pos=[], idx=[], col=[]; for (let j=0; j<=D; j++) for (let i=0; i<=W; i++) { const q=j/D, z=10-72*q**1.7, x=(i/W-.5)*(26+(10-z)*1.35); pos.push(x,height(x,z)-FLOOR,z); col.push(1,1,1); if (i<W&&j<D) { const a=j*(W+1)+i, b=a+W+1; idx.push(a,a+1,b,b,a+1,b+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const bed=group(root), floor=mesh(bed,land,wet({ roughness:.95 },{ rim:.0,ripple:.55,sandy:1 })); floor.receiveShadow=true; floor.position.y=FLOOR; let flat=1;
  // Plekken in een boog om het bootje heen; het midden blijft vrij.
  const spots=(n,seed,{ near=2.6,far=15,front=2.6 }={})=>{ const out=[]; for (let i=0; out.length<n&&i<n*40; i++) { const a=rnd(i*3.1+seed)*tau, r=near+(far-near)*rnd(i*7.7+seed)**1.5, x=Math.cos(a)*r*1.15, z=Math.sin(a)*r; if (z>front||Math.abs(x)<2.9&&z>-1.6&&z<1.5) continue; out.push([x,height(x,z),z,rnd(i+seed),rnd(i*2.3+seed)]); } return out; };
  const crop=(geo,places,size,colors,o={},{ cast=false,...opts }={})=>{ const b=batch(bed,geo,wet({ roughness:.75,...o },opts),places.length); b.mesh.receiveShadow=true; b.mesh.castShadow=cast; let was=-1, old=-1; return k=>{ b.mesh.visible=k>.002; if (Math.abs(k-was)<.002&&Math.abs(flat-old)<.004) return; was=k; old=flat; b.update(k>.002?places.length:0,(q,i)=>{ const [x,y,z,a,c]=places[i], s=size*(.62+.75*a)*Math.min(1,k*(1.25+.5*c)); q.position.set(x,FLOOR+(y-FLOOR)*flat-.04,z); q.rotation.set(0,c*tau,(a-.5)*.2); q.scale.set(s,s*(.85+.3*c),s); return colors[Math.floor(c*997)%colors.length]; }); }; };
  const reef=[
    crop(shapes.staghorn,spots(11,3),1.05,['#ff7a45','#ffa82e','#ff5a86','#a06aff','#ffcf8a']),
    crop(shapes.brain,spots(13,21,{ far:12 }),.72,['#ffbe3c','#8fd060','#ff8f62','#d79aff']),
    crop(shapes.table,spots(11,40),1.05,['#ff7a9c','#ff9d5c','#c78aff','#ffc06a'],{},{ cast:true }),
    crop(shapes.tube,spots(12,66),.95,['#ffd23c','#b56af0','#ff7a4c','#ff9ac0']),
    crop(shapes.fan,spots(7,90,{ near:3 }),1.15,['#f0487a','#9a4af0','#ff9a3c']),
  ], stones=crop(shapes.rock,spots(24,120,{ near:3.0,far:20 }),.78,['#b8aa9a','#9c969a','#c8b69e'],{ roughness:.9 },{ cast:true }), vases=crop(shapes.glass,spots(12,160,{ near:2.9,far:11 }),1.0,['#eaf6ff','#ffe9cf','#d6f0ea'],{ roughness:.5 });
  const walls=shapes.cliff.map((g,i)=>{ const m=mesh(bed,g,wet({ roughness:.9,emissive:'#050f24',emissiveIntensity:1 },{ rim:.45,ripple:0,haze:.42 })); m.scale.set(30,24,3.4); return m; });

  /* ---------- dieren ---------- */
  const wag=(key,body)=>({ key,uniforms:{ clock:U.time },head:'uniform float clock;\n',body });
  const FISH=64, fishes=[['#ffd23c',0],['#ff7f50',1],['#8fd8ff',2]].map(([color,s])=>({ s,b:batch(root,shapes.fish,wet({ roughness:.45,color },{ rim:.4,extra:wag('vis','float ph=instanceMatrix[3].x*3.+instanceMatrix[3].y*7.; transformed.z+=sin(clock*9.+ph-position.x*4.)*.07*smoothstep(-.4,.7,position.x);') }),FISH) }));
  const turtle=mesh(root,shapes.turtle,wet({ roughness:.6 },{ rim:.35,extra:wag('schild','float arm=max(0.,abs(position.z)-.52); transformed.y+=sin(clock*1.25)*arm*.75; transformed.x+=cos(clock*1.25)*arm*.22;') })); turtle.scale.setScalar(.62);
  const whale=mesh(root,shapes.whale,wet({ roughness:.7 },{ rim:.8,ripple:.8,extra:wag('potvis','float q=smoothstep(-.5,5.2,position.x); transformed.y+=.75*q*q*sin(clock*.85-q*1.3);') }));
  const angler=group(root), grim=mesh(angler,shapes.angler,wet({ roughness:.62 },{ rim:.9,extra:wag('hengel','transformed.z+=.10*smoothstep(.6,1.6,position.x)*sin(clock*2.4);') })), lure=new THREE.PointLight('#8dffd8',0,5,1.6), bulb=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#7dffd0',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); grim.castShadow=false; lure.position.set(life.LURE[0]-.25,life.LURE[1]-.35,.5); bulb.position.set(...life.LURE); bulb.scale.setScalar(1.7); bulb.renderOrder=6; angler.add(lure,bulb);
  const JELLY=[[-2.7,2.55,-2.4,.72,'#7fe8ff'],[2.7,2.0,-3.6,.85,'#ff8fd0'],[-5.6,.6,-5.5,1.05,'#b39bff'],[5.4,.2,-4.6,.8,'#8dffd8'],[.4,3.7,-6.5,.8,'#ffb27a'],[-8.8,3.2,-9,1.3,'#7fe8ff'],[8.6,3.4,-8.5,1.2,'#b39bff']].flatMap((q,i)=>[[...q,2.85+.22*i],[-.85*q[0]+.6,q[1]*.6+.6,q[2]-1.2,q[3]*.85,q[4],4.35-.22*i]]), jellies=batch(root,shapes.jelly,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:U,
    vertexShader:'attribute vec3 color; uniform float time; varying vec3 n,e,c; void main(){ float ph=instanceMatrix[3].x*2., b=sin(time*1.6+ph); vec3 p=position; float s=smoothstep(.4,-.1,p.y)*step(-.12,p.y); p.xz*=1.+.13*b*s; if(p.y<-.1){ p.x+=.12*sin(time*.9+ph+p.y*2.2)*(-p.y); p.z+=.10*cos(time*.8+ph+p.y*1.9)*(-p.y); p.y*=1.-.06*b; } n=normalMatrix*mat3(instanceMatrix)*normal; vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.); e=-q.xyz; c=instanceColor*color.r; gl_Position=projectionMatrix*q; }',
    fragmentShader:'varying vec3 n,e,c; void main(){ float f=1.-abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(c*(.10+.95*f*f)*exp(-max(0.,length(e)-11.)*.07),1.);\n#include <colorspace_fragment>\n}' }),JELLY.length); jellies.mesh.renderOrder=4;
  // Zweefdeeltjes: overdag stof, in het donker sneeuw en vonkjes.
  const SNOW=340, dust=(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:SNOW},(_,i)=>[(rnd(i)-.5)*22,rnd(i+400)*10,5-13*rnd(i+800)]).flat(),3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(Array.from({length:SNOW},(_,i)=>rnd(i*1.7+3)),1));
    const u={ ...U,flow:{ value:0 },map:{ value:glowTexture() },px:{ value:700 } }, m=new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,
      vertexShader:`attribute float seed; uniform float flow,dark,px; varying vec4 c; ${LENS} void main(){ vec3 p=position; p.y=mod(p.y+flow*(.7+.6*seed)+time*(.05-.12*dark)*(.5+seed),10.)-4.6; p.x+=.15*sin(time*.4+seed*40.); float glow=step(.80,seed)*dark, tw=.6+.4*sin(time*(.8+seed)+seed*60.); c=vec4(mix(vec3(.75,.92,1.),seed>.9?vec3(.45,1.,.85):vec3(.55,.70,1.),glow),mix(.20+.16*dark,.9*tw,glow)*step(p.y,level()-.12)); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=px*(.035+.045*fract(seed*17.)+glow*.085)/-q.z; }`,
      fragmentShader:'uniform sampler2D map; varying vec4 c; void main(){ float r=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(c.rgb*(r*r*.7+.8*pow(r,6.))*c.a,1.); }' })); m.frustumCulled=false; m.renderOrder=5; root.add(m); m.onBeforeRender=r=>{ u.px.value=r.domElement.height*1.55; }; return { m,u }; })();
  const airs=batch(root,new THREE.SphereGeometry(1,14,10),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:U,vertexShader:'varying vec3 n,e; void main(){ n=normalMatrix*normal; vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }',fragmentShader:'varying vec3 n,e; uniform float dark; void main(){ vec3 N=normalize(n); float f=pow(1.-max(0.,dot(N,normalize(e))),2.); gl_FragColor=vec4(vec3(.82,.97,1.)*(1.-.45*dark),f*.85+.06+.9*smoothstep(.93,.97,dot(N,normalize(vec3(-.4,.7,.55)))));\n#include <colorspace_fragment>\n}' }),34); airs.mesh.renderOrder=5;

  /* ---------- eiland, en de ruimte aan de andere kant ---------- */
  const isle=mesh(root,shapes.islet,matte({ roughness:.85,fog:false })); isle.scale.setScalar(1.25);
  const orbit=group(root), globe=mesh(orbit,new THREE.SphereGeometry(1,72,48),new THREE.ShaderMaterial({ uniforms:{ map:{ value:null } },vertexShader:'varying vec3 n,e; varying vec2 u; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }',
    fragmentShader:'uniform sampler2D map; varying vec3 n,e; varying vec2 u; void main(){ vec3 N=normalize(n); float l=smoothstep(-.18,.75,dot(N,normalize(vec3(-.55,.65,.55)))), f=1.-max(0.,dot(N,normalize(e))); vec3 c=texture2D(map,u).rgb*(.03+1.25*l)+vec3(.25,.55,1.)*pow(f,2.4)*(.15+1.1*l); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  const halo=mesh(orbit,new THREE.SphereGeometry(1.045,64,40),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,e; void main(){ n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }',fragmentShader:'varying vec3 n,e; void main(){ float k=max(0.,-dot(normalize(n),normalize(e))); gl_FragColor=vec4(vec3(.25,.55,1.)*pow(k,1.6)*2.6*smoothstep(-.6,.5,dot(-normalize(n),normalize(vec3(.4,-.6,-.4)))+.6),1.); }' }));
  const stars=(()=>{ const n=520, p=[], c=[]; for (let i=0; i<n; i++) { const a=rnd(i)*tau, y=rnd(i+9)*2-1, r=Math.sqrt(1-y*y); p.push(Math.cos(a)*r*120,y*120,Math.sin(a)*r*120); const k=.5+1.4*rnd(i*5+1)**3; c.push(k,k*(.9+.1*rnd(i+3)),k); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({ map:glowTexture(),size:8,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false })); m.renderOrder=-9; orbit.add(m); return m; })();
  // Een bol zeewater is meegekomen, met een verbaasde vis erin.
  const drop=group(orbit,-2.15,2.05,.6), pet=mesh(drop,shapes.fish,wet({ roughness:.45,color:'#ff7a14' },{ rim:.4 }),.05,-.02,0), water=mesh(drop,new THREE.SphereGeometry(.80,40,28),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:U,vertexShader:'uniform float time; varying vec3 n,e; void main(){ vec3 p=position*(1.+.035*sin(position.x*5.+time*1.7)+.035*sin(position.y*6.-time*1.3)); n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(p,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }',fragmentShader:'varying vec3 n,e; void main(){ vec3 N=normalize(n); float f=pow(1.-max(0.,dot(N,normalize(e))),2.); float s=smoothstep(.95,.98,dot(N,normalize(vec3(-.45,.6,.6)))); gl_FragColor=vec4(mix(vec3(.10,.45,.75),vec3(.65,.93,1.),f)+s,.30+f*.6+s);\n#include <colorspace_fragment>\n}' })); pet.scale.setScalar(.78); water.renderOrder=5;

  let raw=0, x=0, speed=0, wasX=0, flow=0, arrive=1, pool, begun=false; const A=new THREE.Color(), cam=V(0,1.9,12.8);
  dome.onBeforeRender=(_,__,c)=>cam.setFromMatrixPosition(c.matrixWorld);
  function tint(k) { let i=1; while (i<TINTS.length-1&&TINTS[i][0]<k) i++; const a=TINTS[i-1], b=TINTS[i], q=clamp((k-a[0])/(b[0]-a[0])); U.top.value.copy(a[1]).lerp(b[1],q); U.mid.value.copy(a[2]).lerp(b[2],q); U.low.value.copy(a[3]).lerp(b[3],q); U.ground.value.copy(a[5]).lerp(b[5],q); return [mix(a[4],b[4],q),mix(a[6],b[6],q)]; }

  return {
    width:5.9,height:7.9,dir:[0,.15,1],look:[-.15,.15,0],halo:'#0f6eae',
    set(n) { raw=n||0; },
    update(t,dt) {
      if (!pool) { pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const goal=raw?Math.log10(1+raw):0, k=glide(dt&&begun?dt:0,3.6); begun=true; x+=(goal-x)*k; if (Math.abs(goal-x)<.0006) x=goal;
      speed=dt?mix(speed,(x-wasX)/dt,.35):0; wasX=x; flow+=clamp(speed,-3,3)*dt*3.2; U.time.value=t; dust.u.flow.value=flow;
      const n=10**x-1, off=Math.abs(goal-x), space=smooth(THROUGH-.05,THROUGH,x), there=raw?1-smooth(.05,1.1,off):0;
      arrive+=(there-arrive)*glide(dt,5); const [day,lamp]=tint(x), dark=smooth(2.1,3.1,x)*(1-smooth(4.3,5.2,x)), hot=smooth(4.25,5.6,x)*(1-space);
      // Waterstand: tot acht meter op schaal, daarna drijft de spiegel steeds verder weg.
      const lift=1-smooth(0,.22,x), sit=1-smooth(1.6,5,n), water=n<8?n*STEP:8*STEP+7*Math.log(n/8); U.lift.value=lift; U.ys.value=FLOOR+water;
      U.sunny.value=day*(1-lift*.35); U.rays.value=smooth(.55,1.0,x+lift)*(1-smooth(1.9,2.75,x))*(1-.2*lift); U.dark.value=Math.max(dark,smooth(4.3,5,x)*.5); U.hot.value=hot; U.space.value=space; U.murk.value=.05+.05*Math.min(n,8);
      roof.visible=x<2.6&&!(space>0); shafts.visible=U.rays.value>.01; shafts.position.y=Math.min(mix(U.ys.value,cam.y,lift),5.6)-8.4;
      scene.fog.color.copy(U.mid.value); scene.fog.thick=mix(.030,.062,smooth(1.5,3.2,x))+.012*hot-.018*(raw?1-smooth(4,9,n):0); if (space>.5) scene.fog.thick=0;
      hemi.intensity=mix(.72,1.12,day)+.35*hot; hemi.color.set('#d8f4ff').lerp(A.set('#6b97e6'),1-day); hemi.groundColor.set('#4d8fa8').lerp(A.set(hot>.02?'#ff5a14':'#0c1a3c'),hot>.02?hot:1-day); sun.intensity=2.55*day+space*2.6; back.intensity=mix(1.9,1.7,day)+hot; back.color.set('#8fd8ff').lerp(A.set('#ff7a30'),hot);
      sun.shadow.autoUpdate=day>.02||space>0; spot.shadow.autoUpdate=day<.75; floor.receiveShadow=true;
      spot.intensity=lamp*88*(1-space); warm.intensity=2+lamp*8; beam.material.uniforms.power.value=(.18+.82*lamp)*(1-.75*space)*smooth(-.1,.5,mix(U.ys.value,2,lift)+.95+sit*1.6); flares.forEach((s,i)=>{ s.material.opacity=(i===3?.10:.30)+lamp*(i===3?.26:.5); });

      // Het bootje: drijft, en staat in heel ondiep water gewoon op het zand.
      const bob=Math.sin(t*.8)*.06*(1-sit), lean=raw?sit:0; ship.position.set(.35,mix(-.15+bob-.35*lift,FLOOR+1.30,lean),0); ship.scale.setScalar(.97);
      tilt.rotation.set(.025*Math.sin(t*.63)*(1-lean)+lean*.13,YAW+.03*Math.sin(t*.31),.05*(1-lean)+.03*Math.sin(t*.7)*(1-lean)+clamp(speed,-1.5,1.5)*.16); prop.rotation.x=t*(3+7*clamp(Math.abs(speed)));
      bed.visible=arrive>.004&&space<1; bed.position.y=-11*(1-arrive)-space*9;
      flat=raw?mix(.10,1,smooth(3,14,n)):1; floor.scale.y=flat; const small=clamp(water/1.5,.25,1), g=(a,b,c,d)=>smooth(a,b,x)*(1-smooth(c,d,x)), corals=g(.28,.42,1.5,2.05); for (const f of reef) f(corals*small); stones(g(.6,1.1,4.4,4.9)*small); vases(g(2.0,2.8,4.3,4.6));
      const shut=smooth(3.0,4.2,x); walls.forEach((m,i)=>{ const s=i?1:-1; m.visible=shut>.002; m.position.set(s*(mix(27,5.3,shut)),FLOOR+7.5,-8.5); m.rotation.y=-s*1.02; });

      // Leven.
      const tide=mix(U.ys.value,cam.y,lift), school=Math.max(lift*.55,g(.55,.8,1.75,2.25));
      for (const { s,b } of fishes) { const count=Math.round(school*[24,20,32][s]*(lift>.5&&s!==2?0:1)); b.mesh.visible=count>0; b.update(count,(q,i)=>{ const v=.16+.05*s, a=t*v+s*2.1, cx=[-2.1,3.0,.4][s]+Math.sin(a)*[1.1,1.3,2.2][s], cy=[.9,-1.35,2.0][s]*(lift>.5?.35:1), cz=[-2.6,-2.2,-5.2][s], r=.42+.95*Math.sqrt(rnd(i*3+s)), p=rnd(i*7+s)*tau+t*.12; q.position.set(cx+Math.cos(p)*r*1.55,Math.min(cy+Math.sin(p)*r*.62+.08*Math.sin(t*1.3+i),tide-.35),cz+(rnd(i*11+s)-.5)*2.2); const w=Math.cos(a)>0?Math.PI:0; q.rotation.set(0,w+.3*Math.sin(t*.7+i),.12*Math.sin(t+i*2)); q.scale.setScalar([.34,.30,.24][s]*(.75+.5*rnd(i+5))); }); }
      const tk=g(.95,1.2,2.0,2.35); turtle.visible=tk>.01; turtle.position.set(-2.2+.3*Math.sin(t*.2),2.45+.15*Math.sin(t*.5)+(1-tk)*4,-1.2-3*(1-tk)); turtle.rotation.set(.32,.5+.1*Math.sin(t*.2),-.16);
      const wk=g(1.75,2.15,2.85,3.2); whale.visible=wk>.005; whale.position.set(1.2+Math.sin(t*.07)*1.4,2.75+.25*Math.sin(t*.3),mix(-34,-8.5,wk)); whale.rotation.set(.34,.36,-.12); whale.scale.setScalar(.98);
      const jk=g(2.65,3.1,4.3,4.8); jellies.mesh.visible=jk>.005; jellies.update(jk>.005?JELLY.length:0,(q,i)=>{ const [a,b,c,s,color,own]=JELLY[i], y=b+4.4*(x-own); q.position.set(a+.2*Math.sin(t*.2+i),y+.22*Math.sin(t*.35+i*2),c); // ze blijven op hun eigen diepte: wie zakt, ziet ze omhoog gaan
        q.rotation.set(.12*Math.sin(t*.3+i),i,.16*Math.sin(t*.27+i*3)); q.scale.setScalar(s*jk*smooth(-2.9,-1.2,y)+.0001); A.set(color).multiplyScalar(jk); return '#'+A.getHexString(); });
      const ak=g(2.95,3.3,4.25,4.6); angler.visible=ak>.005; angler.position.set(mix(-7,-2.35,ak),-1.85+.08*Math.sin(t*.7),1.5); angler.rotation.set(0,Math.PI-.62+.06*Math.sin(t*.4),.04*Math.sin(t*.6)); angler.scale.setScalar(mix(.38,1.12,smooth(2.9,4.5,x))); lure.intensity=ak*7; bulb.material.opacity=ak*(.75+.2*Math.sin(t*2.1));
      dust.m.visible=!(space>.5)&&!(lift<.1&&n<2); airs.mesh.visible=true; airs.update(34,(q,i)=>{ const h=6.5, u=((rnd(i)+t*(.05+.05*rnd(i+4)))%1), side=i%3, y=space>.5?-3.2+7*rnd(i+8):-1.0+h*u, s=(space>.5?.04+.13*rnd(i+3)**2:.022+.055*rnd(i+3)); q.position.set(space>.5?(rnd(i+20)-.5)*9:[1.9,.6,2.6][side]+.18*Math.sin(t*2+i)+(rnd(i+2)-.5)*.35,y,space>.5?-2+3*rnd(i+30):[.6,-.8,-.2][side]); q.scale.setScalar(space>.5||y<tide-.1&&!lean?s*Math.min(1,u*9+space):.0001); });

      isle.visible=space<.5&&(lift>.02||n<7); isle.position.set(9.5,mix(U.ys.value,cam.y-.13,lift)-.12,-46);
      orbit.visible=space>.02; if (orbit.visible) { globe.material.uniforms.map.value??=life.earthMap(); const q=clamp((x-THROUGH)/(9-THROUGH)), R=15*(1.25/15)**q**.8; globe.scale.setScalar(R); halo.scale.setScalar(R); globe.position.set(mix(0,1.5,q),-(R+mix(2.3,1.9,q)),mix(-5,-1.5,q)); halo.position.copy(globe.position); globe.rotation.set(.5,t*.02+2.2,.2); drop.position.y=2.35+.12*Math.sin(t*.6); pet.rotation.set(0,Math.sin(t*.5)*.7,.1*Math.sin(t*1.1)); }
    },
  };
}
