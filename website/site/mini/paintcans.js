/* Blikken verf van een kilo, gestapeld tot een berg. Maten in meters; de achterste hoek ligt in de oorsprong en de berg groeit naar +x en +z.
   Elk blik heeft een vaste plek en een vaste beurt: schil om schil, en elke schil van onder naar boven. Zo klopt elk aantal en verspringt er nooit iets. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { slow } from '../slow.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

export const STEP=.118, TIER=.124, MOST=44; // afstand tussen twee blikken, hoogte van een laag, en zoveel lagen zijn er echt
export const PAINTS=['#e23a2c','#ff8a1c','#ffc81f','#35ad55','#12a5ad','#2a67e2','#8446cf','#f2589a'];
const COLORS=PAINTS.map(c=>new THREE.Color(c)), total=s=>s*(s+1)*(2*s+1)/6;
export const shells=n=>{ let s=Math.max(0,Math.floor(Math.cbrt(3*n))-1); while (total(s+1)<=n) s++; return s; }; // volle schillen
export const hue=(k,seed)=>COLORS[rnd(seed)<.2?Math.floor(rnd(seed+7)*8):Math.floor(1.6*Math.log2(k+1))%8];
// Blik nummer j van schil s: [laag, i, j].
function spot(s,j) { let k=0, a=s*2+1; while (j>=a) { j-=a; a-=2; k++; } const e=s-k; return j<=e?[k,j,e]:[k,e,2*e-j]; }

const tin=seg=>slow(function*() {
  const R=.0565, fine=seg>20, rim=fine?[[0,0],[R*.97,0],[R,.002],[R*1.015,.005],[R,.009],[R,.106],[R*1.03,.109],[R*1.03,.1165],[R*.97,.118],[R*.90,.1165],[R*.88,.111],[0,.1115]]:seg>9?[[R,0],[R,.107],[R*1.03,.109],[R*1.02,.118],[R*.88,.1125],[0,.1125]]:[[R,0],[R,.118],[0,.1165]];
  // Scherpe randen: elk stuk van de omtrek krijgt eigen punten.
  const list=[]; for (let i=1; i<rim.length; i++) list.push([new THREE.LatheGeometry([rim[i-1],rim[i]].map(p=>new THREE.Vector2(...p)),seg),'#ffffff',{ gloss:.55 }]);
  if (fine) { const h=new THREE.TorusGeometry(R*1.06,.0016,5,30,Math.PI); h.rotateZ(Math.PI).rotateX(-.35).translate(0,.100,.010); list.push([h,'#fefefe',{ gloss:.9 }]); }
  yield; return join(list);
});
export const TINS=[tin(28),tin(14),tin(8)];
// Blik: zilveren randen, een gekleurd etiket met een druppel erop, en verf op het deksel.
export const TIN_LOOK=`float y=vL.y/.118, r=length(vL.xz)/.0565, a=atan(vL.z,vL.x); vec3 tint=vColor, tinny=vec3(.60,.62,.64), c=tint;
  float soft=fwidth(y)+.01, near=smoothstep(.17,.06,soft), drip=.86-.20*pow(max(0.,sin(a*4.+1.)),3.)-.12*pow(max(0.,sin(a*7.+4.)),4.);
  c=mix(tinny,c,mix(1.,smoothstep(.07-soft,.07+soft,y),.35+.65*near)); vec2 q=vec2((a-.95)*.48,y-.47); q.y*=1.+.5*step(0.,q.y)*0.; float e=length(q), w=fwidth(e)+.004; c=mix(c,hex(255.,246.,226.),smoothstep(.27+w,.27-w,e)*near);
  vec2 d=q+vec2(0.,.03); d.x*=1.+max(0.,d.y)*7.; d.y*=d.y>0.?.72:1.; float k=length(d); c=mix(c,tint*.92,smoothstep(.115+w,.115-w,k));
  c=mix(c,tint*1.08,smoothstep(drip-soft,drip+soft,y)*step(y,.93)); if (r>.985&&y>.92||r>1.02) c=tinny;
  if (y>.93&&r<.90) { float s=.70+.07*sin(a*3.)+.05*sin(a*5.+2.); c=mix(tint*1.1,tinny*1.15,smoothstep(s-.03,s+.03,r)); }
  c*=mix(.50,1.,smoothstep(-.1,.45,y)); diffuseColor.rgb=c;`;

export function stack(root,paint) {
  const mat=paint({ key:'blik',mirror:.16,options:{ roughness:.5 },color:TIN_LOOK }), sizes=[400,1800,MOST*MOST+700], O=new THREE.Object3D();
  const sets=TINS.map((g,i)=>{ const m=new THREE.InstancedMesh(g(),mat,sizes[i]); m.setColorAt(0,COLORS[0]); m.count=0; m.frustumCulled=false; m.receiveShadow=true; m.castShadow=i<2; root.add(m); return m; });
  // De kern: donker achter de echte blikken, en voor reuzenbergen zelf de buitenkant.
  const B=[[0,0,0],[1,0,0],[1,0,1],[0,0,1],[.5,1,.5]], F=[3,2,4,2,1,4,1,0,4,0,3,4], g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(F.flatMap(i=>B[i]),3)); g.computeVertexNormals(); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(36).fill(1),3));
  const dark=new THREE.Mesh(g,paint({ key:'kern',color:'diffuseColor.rgb=vec3(.035,.028,.03);' })), hill=new THREE.Mesh(g,paint({ key:'berg',options:{ roughness:.55 },
    head:`vec3 tone(float i){ i=mod(floor(i),8.); ${COLORS.map((c,i)=>`if (i<${i}.5) return vec3(${[c.r,c.g,c.b].map(v=>v.toFixed(3))});`).join(' ')} return vec3(1.); } float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float vSide=0., vEdge=0.;`,
    color:`vec3 f=normalize(cross(dFdx(vW),dFdy(vW))); float side=step(abs(f.z),abs(f.x)), k=floor(vW.y/${TIER}), y=fract(vW.y/${TIER}), u=(side>.5?vW.z:vW.x)/${STEP}-k*.5, x=fract(u)-.5, m=fwidth(u), fine=smoothstep(.55,.16,m); vec2 id=vec2(floor(u)+side*91.,k);
      float band=1.6*log2(k+1.), h=h1(id); vec3 own=tone(band), mean=vec3(.56,.22,.17), c=h<.2?tone(h*40.):own; float L=exp2(max(0.,ceil(log2(m*4.)))), coarse=h1(floor(id/L)+3.+side*17.), ry=fract(vW.y/${TIER}/L); vec3 far=mix(own,coarse<.13?tone(coarse*40.):own,.62)*(.84+.3*coarse)*mix(.72,1.06,smoothstep(.0,.35,ry)); c=mix(far,c,fine);
      float rimmed=max(step(y,.07),step(.90,y)); vec3 look=mix(c,vec3(.60,.62,.64),rimmed*.9); look=mix(look,hex(255.,246.,226.),smoothstep(.30,.22,length(vec2(x,y-.47)))*.9*smoothstep(.16,.07,m)); look*=mix(.30,1.,smoothstep(.5,.30,abs(x)))*mix(.55,1.,smoothstep(0.,.4,y)); diffuseColor.rgb=mix(c*.80,look,fine); vSide=x*fine; vEdge=side;`,
    normal:'normal=normalize(vNormal+(viewMatrix*vec4(vEdge>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),0.)).xyz*vSide*1.7);' }));
  for (const m of [dark,hill]) { m.castShadow=m.receiveShadow=true; m.frustumCulled=false; m.visible=false; root.add(m); }
  let shown=-1, loose=0;
  return { top:0,
    // n blikken; up: hoe hoog de laatste nog in de lucht hangen.
    show(n,up) {
      if (n===shown&&!up&&!loose) return; shown=n; loose=up; const s=shells(n), huge=s>=MOST, rest=n-total(s), size=huge?Math.cbrt(3*n):s; this.top=size;
      hill.visible=huge; if (huge) hill.scale.set(size*STEP,size*TIER,size*STEP); hill.position.set(-STEP/2,0,-STEP/2); dark.visible=!huge&&s>2; dark.position.set(-STEP/2,0,-STEP/2); dark.scale.set((s-.9)*STEP,(s-.9)*TIER,(s-.9)*STEP);
      const level=s<7?0:s<19?1:2, m=sets[level]; let c=0; for (const q of sets) q.visible=q===m&&!huge; if (huge) return;
      const wave=Math.max(3,n*.05), put=(t,j,late)=>{ const [k,x,z]=spot(t,j), seed=t*t*3+j*7+t, lift=late<wave?up*(1-late/wave)**2:0; O.position.set((x+k/2)*STEP,k*TIER+lift,(z+k/2)*STEP); O.rotation.set(0,(rnd(seed+3)-.5)*1.1,0); O.updateMatrix(); m.setMatrixAt(c,O.matrix); m.setColorAt(c++,hue(k,seed)); };
      let hidden=0; { let j=rest, a=s*2+1; while (j>=a&&a>0) { j-=a; a-=2; hidden++; } } // zoveel lagen van de vorige schil zitten al achter de nieuwe
      if (s) { let from=0; for (let k=0; k<Math.max(0,hidden-1)&&s>3; k++) from+=2*(s-1-k)+1; for (let j=from; j<2*s*s; j++) { if (j>=s*s) break; put(s-1,j,rest+s*s-j); } }
      if (s>1&&s<4) for (let j=0; j<(s-1)**2; j++) put(s-2,j,1e9); if (s===3) put(0,0,1e9);
      for (let j=0; j<rest; j++) put(s,j,rest-j);
      m.count=c; m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true;
    } };
}
