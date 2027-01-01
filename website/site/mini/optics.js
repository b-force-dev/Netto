// Gereedschap voor beelden met een eigen lucht en een eigen camera: passend kader, echte schaduwen en ruis op één plaatje.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { slow } from '../slow.js';

/* De camera past zich om de punten die in beeld moeten. Elk punt legt een grens op aan afstand en midden; de strengste telt.
   Werkt breed, smal, naast de tekst en in de strook van de uitslag. turn en tilt zijn de kijkhoek. */
export function lens(scene, item, { near=.1, far=600, room=.93, after }={}) {
  const pts=[], view={ turn:0, tilt:.15, room, near, far, used:0, dist:1, eye:V(), wide:1,
    put(x,y,z) { (pts[view.used]??=V()).set(x,y,z); view.used++; } }, F=V(), U=V(), R=V(), look=V();
  scene.onBeforeRender=(r,s,c)=>{
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1;
    if (v) { const H=v.fullHeight, px=v.fullWidth/2-v.offsetX, py=H/2-v.offsetY; w=(2*Math.min(px,v.fullWidth-px)-12)/H; tall=(2*Math.min(py,H-py)-12)/H; }
    const X=tan*w*view.room*(item.signs?.94:1), Y=tan*tall*view.room, C=Math.cos(view.tilt);
    F.set(Math.sin(view.turn)*C,Math.sin(view.tilt),Math.cos(view.turn)*C); R.set(Math.cos(view.turn),0,-Math.sin(view.turn)); U.crossVectors(F,R);
    let a=-1e9,b=-1e9,d=-1e9,t=-1e9;
    for (let i=0; i<view.used; i++) { const p=pts[i], f=p.dot(F), x=p.dot(R), y=p.dot(U); a=Math.max(a,x+X*f); b=Math.max(b,-x+X*f); t=Math.max(t,y+Y*f); d=Math.max(d,-y+Y*f); }
    view.dist=Math.max((a+b)/(2*X),(t+d)/(2*Y)); view.wide=w/tall;
    // De losse kant staat ook precies in het midden: links en rechts, boven en onder evenveel lucht.
    const middle=(axis,c)=>{ let step=0; for (let i=0; i<view.used; i++) step=Math.max(step,2*(view.dist-pts[i].dot(F))); for (let q=0; q<14; q++) { let hi=-1e9, lo=1e9; for (let i=0; i<view.used; i++) { const e=(pts[i].dot(axis)-c)/Math.max(1e-4,view.dist-pts[i].dot(F)); hi=Math.max(hi,e); lo=Math.min(lo,e); } step*=.5; c+=hi+lo>0?step:-step; } return c; };
    look.set(0,0,0).addScaledVector(R,middle(R,(a-b)/2)).addScaledVector(U,middle(U,(t-d)/2));
    c.position.copy(look).addScaledVector(F,view.dist); view.eye.copy(c.position); c.lookAt(look.copy(c.position).sub(F));
    c.near=view.near; c.far=view.far; c.updateProjectionMatrix(); c.updateMatrixWorld(true); after?.(c,r);
  };
  return view;
}

// Het eerste wat klaargezet wordt, zet de echte schaduwen aan voor de rest.
export function shadows(material) {
  const old=material.onBeforeCompile;
  material.onBeforeCompile=(s,r)=>{ old?.call(material,s,r); if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
}

// Een koepel om de camera. glsl: vec3 heaven(vec3 d), dezelfde lucht die ook in het water spiegelt.
export function dome(root, glsl, uniforms) {
  const m=new THREE.ShaderMaterial({ side:THREE.BackSide, depthTest:false, depthWrite:false, uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; ${glsl} void main(){ gl_FragColor=vec4(heaven(normalize(dir)),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  shadows(m);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),m); sky.frustumCulled=false; sky.renderOrder=-10; root.add(sky);
  return sky;
}
export const HEX='vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }\n';

const random=seed=>()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
// Ruis die naadloos herhaalt. cells: het aantal vakjes per zijde van elke laag.
export function weave(size, cells, seed) {
  const out=new Float32Array(size*size), next=random(seed); let amp=1, sum=0;
  for (const n of cells) {
    const g=Float32Array.from({ length:n*n },next), at=new Int32Array(size), to=new Int32Array(size), k=new Float32Array(size);
    for (let i=0; i<size; i++) { const x=i/size*n; at[i]=x|0; to[i]=(at[i]+1)%n; const f=x-at[i]; k[i]=f*f*(3-2*f); }
    for (let j=0,q=0; j<size; j++) { const a=at[j]*n, b=to[j]*n, v=k[j]; for (let i=0; i<size; i++,q++) { const l=at[i], r=to[i], u=k[i], s=g[a+l]+(g[a+r]-g[a+l])*u, t=g[b+l]+(g[b+r]-g[b+l])*u; out[q]+=(s+(t-s)*v)*amp; } }
    sum+=amp; amp*=.55;
  }
  for (let i=0; i<out.length; i++) out[i]/=sum;
  return out;
}
// Naden tussen losse schollen: 0 op de naad, 1 midden op een schol.
function plates(size, n, seed) {
  const next=random(seed), P=Array.from({ length:n*n },()=>[.15+.7*next(),.15+.7*next()]), out=new Float32Array(size*size);
  for (let j=0,q=0; j<size; j++) for (let i=0; i<size; i++,q++) {
    const x=i/size*n, y=j/size*n, a=x|0, b=y|0; let d=9, e=9;
    for (let v=-1; v<2; v++) for (let u=-1; u<2; u++) { const p=P[(b+v+n)%n*n+(a+u+n)%n], dx=a+u+p[0]-x, dy=b+v+p[1]-y, r=dx*dx+dy*dy; if (r<d) { e=d; d=r; } else if (r<e) e=r; }
    out[q]=Math.min(1,(Math.sqrt(e)-Math.sqrt(d))*1.6);
  }
  return out;
}
// fill is een generator: elke laag ruis is een hapje.
const sheet=(size, fill)=>slow(function*() {
  const data=new Uint8Array(size*size*4), put=v=>Math.max(0,Math.min(255,Math.round(v*255)));
  const channels=yield* fill(size); yield; for (let i=0; i<size*size; i++) for (let k=0; k<4; k++) data[i*4+k]=put(channels[k][i]);
  const t=new THREE.DataTexture(data,size,size); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true;
  return t;
});
// r: grove wolken, g: andere wolken, b: naden tussen schollen, a: fijne korrel.
export const grit=sheet(256,function*(s) { const r=weave(s,[4,8,16,32,64],3); yield; const g=weave(s,[8,16,32,64],9); yield; const b=plates(s,9,5); yield; return [r,g,b,weave(s,[64,128],17)]; });
// rg: de helling van rimpelend water, b: hoogte, a: schuimdraden.
export const ripples=sheet(256,function*(s) {
  const h=weave(s,[6,12,24,48],21); yield; const a=new Float32Array(s*s), b=new Float32Array(s*s);
  for (let j=0; j<s; j++) for (let i=0; i<s; i++) { const q=j*s+i; a[q]=.5+(h[j*s+(i+1)%s]-h[j*s+(i+s-1)%s])*5; b[q]=.5+(h[(j+1)%s*s+i]-h[(j+s-1)%s*s+i])*5; }
  yield; return [a,b,h,plates(s,7,31)];
});
