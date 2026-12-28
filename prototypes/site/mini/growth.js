// Dingen die op een vaste plek bijkomen. De plekken liggen één keer vast; een nieuw getal verandert alleen hoeveel ervan te zien zijn.
import * as THREE from 'three';
import { calm } from '../worlds.js';
import { tau } from './kit.js';

// Ander licht dan overdag, bijvoorbeeld diep onder water of in een kerk.
export function mood(root, { sky=1.5, key=2.85, rim=2.35, skyColor, groundColor, keyColor, rimColor, from }) {
  const [hemi,sun,back] = root.parent.children.filter(o => o.isLight);
  hemi.intensity=sky; sun.intensity=key; back.intensity=rim;
  if (skyColor) hemi.color.set(skyColor);
  if (groundColor) hemi.groundColor.set(groundColor);
  if (keyColor) sun.color.set(keyColor);
  if (rimColor) back.color.set(rimColor);
  if (from) sun.position.set(...from);
}

/* Grond die aan de rand zacht oplost in de achtergrond, zodat er geen plaat met een rand staat. */
export function ground(parent, { rx=7, rz=5, height=() => 0, color, fade=.45, rings=34, sides=80, material={} }) {
  const pos=[], rgba=[], index=[], c=new THREE.Color();
  for (let i=0; i<=rings; i++) for (let j=0; j<sides; j++) {
    const r=i/rings, a=tau*j/sides, x=Math.sin(a)*r*rx, z=Math.cos(a)*r*rz;
    pos.push(x,height(x,z),z);
    const paint=color(x,z);
    c.set(paint);
    const k=Math.min(1,(1-r)/fade);
    rgba.push(c.r,c.g,c.b,k*k*(3-2*k));
    if (i<rings) {
      const p=i*sides+j, q=i*sides+(j+1)%sides;
      index.push(p,p+sides,q,q,p+sides,q+sides);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.95,...material}));
  m.renderOrder=-2;
  parent.add(m);
  return m;
}

// Het getal loopt vlot naar de nieuwe waarde. Zonder beweging staat het er meteen.
export function follow(speed=6) {
  let want=0, now=0;
  return {
    get now() { return now; },
    get want() { return want; },
    set(n) { want=n; if (calm()) now=n; },
    step(dt) {
      now += (want-now)*(dt ? 1-Math.exp(-dt*speed) : 1);
      if (Math.abs(want-now)<.02) now=want;
      return now;
    },
  };
}

const time={value:0};
export const tick = t => { time.value=t; };

/* Een soort die op vaste plekken opkomt. spots: [volgnummer, matrix, kleur?], oplopend op volgnummer.
   sway laat de bovenkant meewiegen, glow geeft wat eigen licht. */
export function species(parent, geo, spots, { sway=0, glow=0, material={}, body='', head='' }={}) {
  const amount={value:0}, swell={value:1};
  const own=geo.clone();
  own.setAttribute('order',new THREE.InstancedBufferAttribute(new Float32Array(spots.map(s=>s[0])),1));
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,...material});
  paint.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{amount,swell,time});
    sh.vertexShader='attribute float order;uniform float amount,swell,time;\n'+head+'\n'+sh.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float born=clamp(amount-order,0.,1.);
        ${body}
        transformed*=born*(1.+.35*sin(born*3.1416))*swell;
        ${sway?`transformed.xz+=${sway.toFixed(3)}*transformed.y*transformed.y*vec2(sin(time*1.1+order*2.4),cos(time*.83+order*1.7));`:''}`);
    if (glow) sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*${glow.toFixed(2)};`);
  };
  paint.customProgramCacheKey=()=>['species',sway,glow,body,head].join('|');
  const m=new THREE.InstancedMesh(own,paint,spots.length);
  m.frustumCulled=false;
  spots.forEach(([,matrix,color],i)=>{ m.setMatrixAt(i,matrix); if(color)m.setColorAt(i,new THREE.Color(color)); });
  m.count=0;
  parent.add(m);
  return {
    mesh:m,
    show(n, size=1) {
      amount.value=n; swell.value=size;
      // Zoek hoeveel volgnummers onder n liggen.
      let a=0, b=spots.length;
      while (a<b) { const c=(a+b)>>1; spots[c][0]<n ? a=c+1 : b=c; }
      m.count=a;
    },
  };
}
