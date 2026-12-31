/* De fabriekshal: 250 meter breed, spanten met lichtstraten, galerijen langs de wanden en over de hele breedte open deuren. De deur ligt op z=0, de hal loopt door naar +z.
   De vloer is glad beton dat het licht uit de deur echt terugkaatst, uitgerekend per punt. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { HEX } from './optics.js';

export const HALF=125, TALL=50, DEEP=1092, DOOR=44;
const STEEL='#8fa3b8', PALE='#cfd9e4', YEL='#e8b03a';

export const hall=()=>bake((g,{ mesh,box })=>{
  const unit=new THREE.BoxGeometry(1,1,1), beam=(c,a,b,w,h=w)=>{ const p=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(p), m=mesh(g,unit,c); m.position.copy(p).addScaledVector(d,.5); m.scale.set(w,h,d.length()); m.lookAt(new THREE.Vector3(...b)); return m; }, slab=(c,x,y,z,w,h,d)=>{ const m=mesh(g,unit,c,x,y,z); m.scale.set(w,h,d); return m; };
  // Spanten: twee gordingen met schoren ertussen.
  for (let i=0; i<=42; i++) { const z=i*26, far=i>18, n=far?6:14; slab(STEEL,0,TALL,z,HALF*2,.9,.9); slab(STEEL,0,TALL+9,z,HALF*2,.9,.9); for (let k=0; k<n; k++) { const a=-HALF+k/n*HALF*2, b=a+HALF*2/n, m=(a+b)/2; beam('#9db0c4',[a,TALL+9,z],[m,TALL,z],.55); beam('#9db0c4',[m,TALL,z],[b,TALL+9,z],.55); }
    for (const s of [-1,1]) { slab('#7f93a8',s*(HALF-.9),TALL/2,z,1.5,TALL,1.5); if (!far) beam(STEEL,[s*(HALF-1),TALL-10,z],[s*(HALF-11),TALL,z],.8); } }
  for (const x of [-94,-62,-31,0,31,62,94]) slab(STEEL,x,TALL+.2,DEEP/2,.6,.6,DEEP);
  // Dak en wanden, met lange lichtstraten ertussen.
  for (let k=0; k<8; k++) slab('#6f8196',-HALF+HALF/8+k*HALF/4,TALL+10,DEEP/2,HALF/4-7,.6,DEEP);
  for (const s of [-1,1]) { slab('#a9bacb',s*(HALF+.6),8,DEEP/2,.8,16,DEEP); slab('#c3d0dd',s*(HALF+.6),37,DEEP/2,.8,26,DEEP);
    // Galerij met leuning en trappen.
    slab(PALE,s*(HALF-5),15.6,DEEP/2,9,.6,DEEP); for (const y of [16.8,17.5]) slab(YEL,s*(HALF-9.4),y,DEEP/2,.16,.16,DEEP); for (let i=0; i<84; i++) slab(YEL,s*(HALF-9.4),16.7,i*6.5+3,.14,1.7,.14); for (let i=0; i<21; i++) { slab('#8195aa',s*(HALF-9),7.8,i*26+13,.7,15.6,.7); if (i%4===1) { beam(YEL,[s*(HALF-10.6),15.6,i*26+16],[s*(HALF-10.6),.2,i*26+32],2.2,.35); } }
    // Kasten, kisten en steigers langs de kant.
    for (let i=0; i<34; i++) { const z=6+i*9.5, q=Math.abs(Math.sin(i*12.9+s*3)*43758.5)%1, h=2+q*3; slab(['#d9e0e7','#8fb0c4','#d7a24a','#b8c4cf'][i%4],s*(HALF-4.5-q*2),h/2,z,3+q*2,h,4+3*q); }
    for (const z of [70,226,382]) for (let k=0; k<4; k++) { slab(YEL,s*(HALF-14.5),3+k*3.4,z,5,.28,13); for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) if (!k) slab(YEL,s*(HALF-14.5)+a*2.4,6.8,z+b*6.3,.24,13.6,.24); slab('#f3cf73',s*(HALF-14.5)-s*2.5,4.1+k*3.4,z,.1,.1,13); }
  }
  // Loopkraan, hoog onder het dak.
  for (const z of [118,121.5]) slab(YEL,0,TALL-4.2,z,HALF*2-6,2.6,1.1); slab('#c98f22',24,TALL-3.4,119.7,7,2.4,6); slab('#3a4654',24,TALL-9,119.7,.18,9,.18); slab('#c98f22',24,TALL-14,119.7,1.2,1.5,1);
  // Deurrand en opgeschoven deuren.
  slab('#74889e',0,DOOR+5.5,-1,HALF*2+30,11,3); for (let i=0; i<16; i++) slab(i%2?'#26303b':YEL,-HALF+7.8+i*15.6,DOOR+.5,.8,15.6,1,.4); for (const s of [-1,1]) for (let k=0; k<4; k++) { slab(k%2?'#b9c8d7':'#c9d6e2',s*(HALF+.3-k*1.0),DOOR/2,-3-k*1.6,14-k*1.5,DOOR,1.1); for (let j=0; j<3; j++) slab('#dff0fb',s*(HALF-4-k*.6),16+j*9,-2.3-k*1.6,5,6,.2); }
});

/* Alles in de hal vangt licht van de deur en uit de lichtstraten; achterin is het donkerder. */
export function dress(u,head) {
  const vertex='attribute float aGloss; varying vec3 w, n, c; void main(){ c=color; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }';
  const steel=new THREE.ShaderMaterial({ vertexColors:true,uniforms:u,vertexShader:vertex,fragmentShader:`varying vec3 w, n, c; uniform float uDoor; ${head} void main(){ vec3 N=normalize(n), d=w-cameraPosition; float z=w.z-uDoor, front=max(-N.z,0.)*exp(-z*.0030), top=max(-N.y,0.), sky=max(N.y,0.), side=1.-abs(N.y);
      vec3 l=hex(150.,186.,226.)*(.26+.34*exp(-z*.006))+hex(214.,232.,255.)*front*2.1+hex(206.,226.,250.)*sky*.75+hex(196.,214.,236.)*top*.30*exp(-z*.004)+hex(255.,226.,178.)*max(N.x*.8-N.z*.4,0.)*side*.55*exp(-z*.008); vec3 k=c*l*1.35; float fog=1.-exp(-length(d)*.0011); k=mix(k,hex(176.,206.,238.),fog*.85); gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }` });
  // Lichtstraten in het dak.
  const glass=new THREE.ShaderMaterial({ side:2,uniforms:u,vertexShader:vertex.replace('c=color;','c=vec3(1.);'),fragmentShader:`varying vec3 w, n, c; uniform float uDoor; ${head} void main(){ vec3 d=w-cameraPosition; float bar=smoothstep(.02,.05,abs(fract((w.z-uDoor)/6.5)-.5)); vec3 k=mix(hex(120.,146.,176.),hex(212.,232.,252.)*1.12,bar); gl_FragColor=vec4(mix(k,hex(196.,220.,246.),1.-exp(-length(d)*.0012)),1.);
      #include <colorspace_fragment>
    }` });
  const floor=new THREE.ShaderMaterial({ uniforms:u,vertexShader:vertex.replace('c=color;','c=vec3(1.);'),fragmentShader:`varying vec3 w, n, c; uniform float uDoor; ${head}
    float boxed(vec2 p,vec2 b,float s){ vec2 q=smoothstep(b+s,b-s,abs(p)); return q.x*q.y; }
    void main(){ vec3 d=normalize(w-cameraPosition), p=vec3(w.x,0.,w.z-uDoor); float far=length(w-cameraPosition), px=far*.0012/max(-d.y,.04); vec4 g=texture2D(grain,p.xz*.013), g2=texture2D(grain,p.xz*.09);
      vec3 base=mix(hex(118.,136.,156.),hex(146.,162.,180.),g.r)*(.92+.16*g2.g); vec2 e=abs(fract(p.xz/13.)-.5)*13.; float joint=smoothstep(.05+px,.02,min(6.5-e.x,6.5-e.y)); base*=1.-.22*joint*smoothstep(1.4,.1,px);
      // Zon door de deur, schuin over de vloer, en het licht van de lucht.
      vec2 at=p.xy+SUN.xy*(-p.z/SUN.z); float lit=p.z<0.?1.:boxed(vec2(at.x,at.y-${(DOOR/2).toFixed(1)}),vec2(${HALF.toFixed(1)},${(DOOR/2).toFixed(1)}),.6+p.z*.02);
      vec3 col=base*(hex(140.,176.,220.)*(.30+.55*exp(-p.z*.007))+hex(255.,230.,192.)*2.0*lit);
      // Gele geleidelijnen en een looppad.
      float line=smoothstep(.22+px,.16,abs(abs(p.x)-39.*1.)-0.)+smoothstep(.22+px,.16,abs(abs(p.x)-105.)); col=mix(col,hex(238.,178.,60.)*(.45+.55*exp(-p.z*.006)+lit*.9),clamp(line,0.,1.)*.75*smoothstep(1.6,.2,px));
      // Weerkaatsing: de deuropening en de lichtstraten.
      vec2 wob=(g.gb-.5)*.010; vec3 r=vec3(d.x+wob.x,abs(d.y)+wob.y,d.z); float fres=.06+.80*pow(1.-clamp(-d.y,0.,1.),4.5); vec3 back=hex(96.,120.,150.)*.6; float t=r.z<-.001?-p.z/r.z:-1.; if (t>0.) { vec2 h=vec2(p.x+r.x*t,r.y*t); float o=boxed(vec2(h.x,h.y-${(DOOR/2).toFixed(1)}),vec2(${HALF.toFixed(1)},${(DOOR/2).toFixed(1)}),1.+t*.022); back=mix(back,heaven(normalize(r),max(r.y,0.))*1.04,o); if (o<.99) { float up=(${(TALL+9).toFixed(1)})/max(r.y,.01); vec2 k=p.xz+r.xz*up; float s=smoothstep(.27,.50,abs(fract(k.x/${(HALF/4).toFixed(2)})-.5))*1.; back=mix(back,mix(back,hex(200.,224.,250.),s*.20*smoothstep(125.,96.,abs(k.x))*smoothstep(0.,90.,k.y)),1.-o); } }
      col=mix(col,back,fres); col=mix(col,hex(176.,206.,238.),(1.-exp(-far*.0011))*.55); gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }` });
  return { steel,glass,floor };
}
export const skylight=()=>{ const p=[], n=[], idx=[]; for (let k=0; k<=8; k++) { const x=-HALF+k*HALF/4, b=p.length/3; for (const [a,z] of [[-3.6,0],[3.6,0],[3.6,DEEP],[-3.6,DEEP]]) { p.push(x+a,TALL+10.4,z); n.push(0,-1,0); } idx.push(b,b+1,b+2,b,b+2,b+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setIndex(idx); return g; };
export { HEX };
