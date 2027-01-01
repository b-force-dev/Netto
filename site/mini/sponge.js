/* Een ouderwetse verjaardagstaart: luchtig biscuit met jam en slagroom ertussen, wit glazuur dat over de rand loopt, aardbeien en toefjes.
   Het bovenvlak ligt op nul; verdieping i ligt i keer TALL lager en is steeds STEP breder. Eén eenheid is een centimeter of vijf. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';

export const TALL=1.34, STEP=.98, wide=i=>2.18+STEP*i;
const rgb=c=>new THREE.Color(c).toArray(), blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const SPONGE=rgb('#efbd63'), CRUST=rgb('#b9702c'), JAM=rgb('#a80f24'), CREAM=rgb('#fff4df'), SHADE=rgb('#efcf9f'), ICING=rgb('#fffaf0');

/* Eén materiaal voor alles op tafel. aGloss: 0 mat, .5 room, 1 nat of gelakt; kruim (aGloss .1) krijgt gaatjes. */
export function tasty(U,o={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,...o });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U,{ uGrit:{ value:grit() } }); s.vertexShader='attribute float aGloss; varying float vGloss; varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGloss=aGloss; vP=position;');
    s.fragmentShader='varying float vGloss; varying vec3 vP; uniform sampler2D uGrit; uniform float uFire;\n'+HEX+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float crumb=step(.06,vGloss)*step(vGloss,.14); if (crumb>.5) { vec2 q=vec2(atan(vP.x,vP.z)*length(vP.xz),vP.y); vec4 a=texture2D(uGrit,q*.42), b=texture2D(uGrit,q*1.3+.3); float hole=smoothstep(.40,.26,b.a*.6+a.g*.4); diffuseColor.rgb*=(.80+.34*a.r+.18*(b.r-.5))*(1.-.42*hole); }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.16,smoothstep(.2,1.,vGloss));')
      .replace('#include <emissivemap_fragment>',`{ vec3 v=normalize(vViewPosition), r=reflect(-v,normal); float f=pow(1.-clamp(dot(v,normal),0.,1.),3.5); vec3 e=mix(hex(70.,40.,60.),hex(255.,190.,120.),smoothstep(-.3,.8,r.y)); totalEmissiveRadiance+=e*vGloss*vGloss*(.04+.34*f)+diffuseColor.rgb*vec3(1.,.55,.26)*(.05+.13*uFire)*(1.-vGloss*.6); }`); };
  shadows(m); m.customProgramCacheKey=()=>'lekker'; return m;
}
// Een rond vlak uit banen: at(baan,hoek) geeft [straal, hoogte, kleur, glans]; de banen lopen van onder naar boven of van buiten naar binnen.
function turned(rows,sides,at) {
  const P=[], C=[], G=[], I=[]; for (let j=0; j<rows; j++) for (let i=0; i<sides; i++) { const a=i/sides*tau, [r,y,c,g=0]=at(j,a); P.push(Math.sin(a)*r,y,Math.cos(a)*r); C.push(...c); G.push(g); if (j<rows-1) { const p=j*sides+i, q=j*sides+(i+1)%sides; I.push(p,q,p+sides,q,q+sides,p+sides); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function layer(i) {
  const R=wide(i), n=(a,y,k=3)=>noise(Math.sin(a)*R*k+i*7,y*k,Math.cos(a)*R*k)-.5, S=i<2?Math.round(70+R*7):72, list=[];
  const cake=(y0,h)=>turned(6,S,(j,a)=>{ const v=j/5, y=y0+v*h, k=Math.max(smooth(.10,.0,v),smooth(.88,1,v)); return [R-.05-.05*(2*v-1)**6+.035*n(a,y),y,blend(SPONGE,CRUST,.75*k+.25*(n(a,y,1.2)+.2)),.1]; });
  list.push([cake(-TALL+.02,.44)],[cake(-TALL+.70,.46)]);
  // Slagroom puilt tussen de lagen uit, met daaronder een glimmende rand jam die hier en daar druipt.
  list.push([turned(7,S*2,(j,a)=>{ const b=(j/6-.5)*Math.PI, puff=.075+.045*Math.sin(a*Math.round(R*7))+.03*n(a,1,2); return [R-.10+Math.cos(b)*(.05+puff),-TALL+.605+Math.sin(b)*.105,blend(CREAM,SHADE,j<2?.45:.05),.34]; })]);
  list.push([turned(7,S*2,(j,a)=>{ const b=(j/6-.5)*Math.PI, drip=Math.max(0,noise(Math.sin(a)*R*2.6+i,3,Math.cos(a)*R*2.6)-.56)*.95; return [R-.09+Math.cos(b)*.115,-TALL+.475+Math.sin(b)*.062-(j<4?drip*(1-j/4)*1.1:0),blend(JAM,rgb('#e0333f'),.25+.5*Math.max(0,n(a,2))),1]; })]);
  // Glazuur: één huid van het midden over de rand, met druipers van ongelijke lengte.
  const D=Math.round(R*8), drips=Array.from({ length:D },(_,k)=>[(k+.6*(rnd(k*3+i*17)-.5))/D*tau,.10+.34*rnd(k*7+i*5+2)**1.4,.085+.045*rnd(k*5+i)]), N=i<2?Math.round(R*125):330, bead=[], inner=i?wide(i-1)-.1:0;
  for (let k=0; k<N; k++) { const a=k/N*tau; let L=.10+.02*Math.sin(a*9+i), w=0; for (const [b,l,s] of drips) { let d=Math.abs(a-b); d=Math.min(d,tau-d)*R; if (d<s*1.7) { const q=1-(d/(s*1.7))**2, v=l*Math.sqrt(1-(1-Math.min(1,q*1.35))**2); if (v>L) L=v; w=Math.max(w,q); } } bead.push([L,w]); }
  const RD=8, turns=[1,.94,.6,0]; list.push([turned(RD+turns.length,N,(j,a)=>{ const [L,w]=bead[Math.round(a/tau*N)%N]; if (j>=RD) { const r=inner+(R-.08-inner)*turns[j-RD]; return [r,-.005+.014*n(a,r,1.1),blend(ICING,SHADE,.05),.42]; }
    const v=1-j/RD, bend=Math.min(1,(1-v)<0?0:v/.28)*Math.PI/2, down=Math.max(0,(v-.28)/.72), t=.06+.032*w*Math.sin(Math.min(1,down*1.12)*Math.PI*.62); return [down>=1?R-.09:R-.08+Math.sin(bend)*(.08+t)-(down>.86?t*((down-.86)/.14)**2*.8:0),-.005-.08*(1-Math.cos(bend))-down*L,blend(ICING,SHADE,.10+.22*down),.42]; })]);
  return join(list);
}
// Slagroomtoef: een gedraaide kegel met zes ribbels.
export const puff=(rows=7,sides=18)=>{ const g=turned(rows,sides,(j,a)=>{ const v=j/(rows-1), r=.20*Math.sqrt(Math.max(0,1-v**1.5))*(1+.17*Math.cos(a*6+v*7))*(j?1:.92); return [r+.0005,v*.31,blend(CREAM,SHADE,.40*(1-Math.min(1,v*3))+.18*(.5-.5*Math.cos(a*6+v*7))),.34]; }); return join([[g]]); };
export function strawberry(far) {
  const g=new THREE.SphereGeometry(1,far?8:13,far?6:9), P=g.attributes.position, C=[], G=[], red=rgb('#d3141f'), deep=rgb('#8d0914'), pale=rgb('#ffcf9a'); for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), w=(y>0?1-.10*y*y:1-.52*y*y*.9), row=Math.round((y+1)*6), dot=(Math.round(Math.atan2(x,z)/tau*18)+row)%2===0&&y<.8; P.setXYZ(i,x*w*.92,y*1.16,z*w*.92); C.push(...(dot?blend(red,rgb('#f7c469'),.42):blend(blend(red,deep,.35*(1-y)*.5),pale,.75*smooth(.80,1,y)))); G.push(.9); } g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.computeVertexNormals();
  const L=[[g]]; for (let k=0; k<6; k++) L.push([new THREE.ConeGeometry(.20,.72,3).scale(1,1,.25).translate(0,.32,0).rotateX(1.25).translate(0,1.10,.06).rotateY(k/6*tau),k%2?'#4f8a2c':'#6fae3e',{ gloss:.3 }]); return join(L);
}
// Taartplateau van wit porselein met een blauw randje, op een voet.
export const dish=()=>join([[turned(9,96,(j,a)=>{ const p=[[0,-.20],[.70,-.20],[.93,-.16],[1.0,-.06],[1.0,-.02],[.97,0],[.90,-.05],[.6,-.06],[0,-.06]][j], k=1+(j>1&&j<6?.014*Math.sin(a*20):0); return [p[0]*k,p[1],rgb(j>2&&j<6?'#4b6fae':'#fbf6ee'),.75]; })]]);
export const foot=()=>join([[turned(10,48,j=>{ const p=[[1.5,0],[1.52,.05],[1.30,.13],[.62,.26],[.40,.46],[.40,.60],[.58,.70],[.44,.80],[1.2,.94],[1.4,1.0]][j]; return [p[0],p[1],rgb(j===6||j<2?'#4b6fae':'#f8f2e8'),.75]; })]]);

/* ---------- kaarsjes ---------- */
export const STICK=.86;
export function candles(cap,fine) { // kleur per stuk, met een witte krul
  const g=new THREE.CylinderGeometry(.052,.056,.78,fine?10:5,fine?8:2).translate(0,.39,0), geo=join([[g,'#ffffff'],[new THREE.CylinderGeometry(.007,.009,.09,3).translate(0,.82,0),'#2a1a18']]), m=new THREE.MeshStandardMaterial({ roughness:.45 });
  m.onBeforeCompile=s=>{ s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 dye=vColor; float w=cos(atan(vP.x,vP.z)*2.-vP.y*17.); diffuseColor.rgb=vP.y>.785?vec3(.03):mix(dye,vec3(1.,.95,.86),smoothstep(.25,.55,w));').replace('#include <emissivemap_fragment>','if (vP.y<.785) totalEmissiveRadiance+=mix(vec3(1.,.74,.45),dye,.45)*vec3(1.,.62,.30)*(.06+.60*exp((vP.y-.78)*6.5));'); }; m.customProgramCacheKey=()=>'krulkaars';
  const mesh=new THREE.InstancedMesh(geo,m,cap); mesh.setColorAt(0,new THREE.Color()); mesh.count=0; mesh.frustumCulled=false; mesh.castShadow=fine; return mesh;
}
export function flames(U,cap) { // een plaatje dat naar de kijker draait
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(2,2), at=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4); g.index=q.index; g.attributes.position=q.attributes.position; g.setAttribute('at',at); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec4 at; varying vec2 q; varying float seed; void main(){ q=position.xy; seed=fract(sin(dot(at.xz,vec2(12.98,78.23)))*4375.8); vec4 p=modelViewMatrix*vec4(at.xyz,1.); p.xy+=(q*.60+vec2(0.,.12))*at.w; p.z+=.06*at.w; gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec2 q; varying float seed; uniform float uTime,uHalo; void main(){ vec2 p=q*4.6+vec2(0.,.92); float t=uTime*(5.+3.*seed)+seed*40.; p.x-=(.10*sin(t)+.07*sin(t*1.7+1.))*max(0.,p.y+.4)*.5; p.y*=1.-.07*sin(t*1.3); float y=(p.y+.62)/2.5, r=y<0.||y>1.?-1.:.84*pow(y,.42)*pow(1.-y,.78), f=smoothstep(r+.05,r-.16,abs(p.x))*step(0.,y)*step(y,1.), core=smoothstep(r*.62,r*.1,abs(p.x))*smoothstep(1.,.35,y)*step(0.,y);
      vec3 c=vec3(1.,.52,.13)*f+vec3(.55,.55,.38)*core+vec3(.10,.16,.50)*f*smoothstep(.22,0.,y)+vec3(1.,.46,.13)*pow(max(0.,1.-length(q)),2.6)*uHalo; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=8; return { mesh:m,put(i,x,y,z,s) { at.setXYZW(i,x,y,z,s); },done(n) { g.instanceCount=n; at.needsUpdate=true; } };
}
