/* Voetballen, elk op twee driehoeken: de bol zelf wordt per punt uitgerekend, met vlakken, naden, licht en echte schaduw.
   pile() legt ze één voor één neer. Elke bal rolt naar het laagste plekje, dus de eerste honderd liggen altijd hetzelfde, hoeveel er ook volgen. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { smooth } from './diorama.js';

// Vlakken van een voetbal: x = 1 op een zwart vijfhoekje, y = afstand tot de dichtstbijzijnde naad.
export const PANELS=`vec2 panels(vec3 q){ const float A=.5257311, B=.8506508, C=.3568221, D=.9341724; vec3 a=abs(q); float best=0., next=0., pent=0.;
  float v[8]; v[0]=max(abs(q.x*A+q.z*B),abs(q.x*A-q.z*B))/2.32744; v[1]=max(abs(q.z*A+q.y*B),abs(q.z*A-q.y*B))/2.32744; v[2]=max(abs(q.y*A+q.x*B),abs(q.y*A-q.x*B))/2.32744; float w[10]; w[0]=abs(q.x+q.y+q.z)*.5773503; w[1]=abs(q.x+q.y-q.z)*.5773503; w[2]=abs(q.x-q.y+q.z)*.5773503; w[3]=abs(q.x-q.y-q.z)*.5773503; w[4]=abs(q.y*C+q.z*D); w[5]=abs(q.y*C-q.z*D); w[6]=abs(q.x*D+q.y*0.+q.z*0.+0.); w[6]=abs(q.z*C+q.x*D); w[7]=abs(q.z*C-q.x*D); w[8]=abs(q.x*C+q.y*D); w[9]=abs(q.x*C-q.y*D);
  for (int i=0; i<3; i++) { if (v[i]>best) { next=best; best=v[i]; pent=1.; } else next=max(next,v[i]); } for (int i=0; i<10; i++) { float k=w[i]/2.26728; if (k>best) { next=best; best=k; pent=0.; } else next=max(next,k); } return vec2(pent,(best-next)*2.3); }\n`;

export function footballs(parent,max,sun) {
  const g=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage), spin=new Float32Array(max*4), tone=new Float32Array(max*2);
  for (let i=0; i<max; i++) { const a=rnd(i*3.1)*6.283, b=rnd(i*5.3)*6.283, u=rnd(i*7.9); spin.set([Math.sqrt(1-u)*Math.sin(a),Math.sqrt(1-u)*Math.cos(a),Math.sqrt(u)*Math.sin(b),Math.sqrt(u)*Math.cos(b)],i*4); tone[i*2]=i>2&&rnd(i*11.3)>.90?1+Math.floor(rnd(i*4.7)*3):0; tone[i*2+1]=1; }
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('aBall',at); g.setAttribute('aSpin',new THREE.InstancedBufferAttribute(spin,4)); const shade=new THREE.InstancedBufferAttribute(tone,2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTone',shade); g.instanceCount=0;
  const AT=`attribute vec4 aBall, aSpin; attribute vec2 aTone; varying vec3 vRay, vCtr; varying vec4 vSpin; varying vec2 vTone; varying float vR;`, m=new THREE.MeshStandardMaterial({ roughness:.42,alphaToCoverage:true });
  m.onBeforeCompile=s=>{ s.uniforms.uSunM={ value:sun.shadow.matrix }; s.vertexShader=AT+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=aBall.xyz;').replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*vec4(aBall.xyz,1.); { vCtr=mvPosition.xyz; vR=aBall.w*length(modelMatrix[0].xyz); float d=length(vCtr), k=vR/max(d,vR*1.01); vec3 f=vCtr/d, r=normalize(cross(f,vec3(0.,1.,.001))), u=cross(r,f); mvPosition.xyz+=(r*position.x+u*position.y)*vR*1.03/sqrt(1.-k*k); vRay=mvPosition.xyz; vSpin=aSpin; vTone=aTone; } gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader=`uniform mat4 uSunM; varying vec3 vRay, vCtr; varying vec4 vSpin; varying vec2 vTone; varying float vR; ${PANELS} vec3 turnBack(vec4 k,vec3 v){ return v+2.*cross(-k.xyz,cross(-k.xyz,v)+k.w*v); }\n`+s.fragmentShader
      .replace('#include <color_fragment>',`vec3 rd=normalize(vRay); float bb=dot(rd,vCtr), hh=bb*bb-dot(vCtr,vCtr)+vR*vR, soft=fwidth(hh); if (hh<-soft) discard; diffuseColor.a=clamp(.5+hh/max(soft,1e-7),0.,1.); vec3 hit=rd*(bb-sqrt(max(hh,0.))), nv=normalize(hit-vCtr), nw=normalize((vec4(nv,0.)*viewMatrix).xyz), q=turnBack(vSpin,nw);
        vec2 pq=panels(q); float px=min(.25,fwidth(nv.x)+fwidth(nv.y)), black=smoothstep(-px*.9-.005,px*.9+.005,pq.y*(pq.x*2.-1.)), seam=smoothstep(.022+px,.006,pq.y)*(1.-smoothstep(.05,.25,px)); vec3 ink=vTone.x<.5?vec3(.016,.017,.022):vTone.x<1.5?vec3(.55,.03,.03):vTone.x<2.5?vec3(.02,.13,.50):vec3(.03,.30,.10);
        diffuseColor.rgb=mix(vec3(.88,.88,.86),ink,black); diffuseColor.rgb*=1.-.62*seam; diffuseColor.rgb*=mix(.36,1.,smoothstep(-1.05,.35,nw.y))*vTone.y; vec4 sunAt=uSunM*vec4((vec4(hit,0.)*viewMatrix).xyz+cameraPosition+nw*.02,1.);`)
      .replace('#include <normal_fragment_begin>','float faceDirection=1.; vec3 normal=nv, nonPerturbedNormal=nv;').replace('#include <normal_fragment_maps>','').replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('vDirectionalShadowCoord[ i ]','sunAt')); };
  m.customProgramCacheKey=()=>'voetbal';
  const dark=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); dark.onBeforeCompile=s=>{ s.vertexShader='attribute vec4 aBall; varying vec2 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=aBall.xyz; vQ=position.xy;').replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(aBall.xyz,1.); mvPosition.xy+=position.xy*aBall.w*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*mvPosition;'); s.fragmentShader='varying vec2 vQ;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if (dot(vQ,vQ)>1.) discard;'); };
  const mesh=new THREE.Mesh(g,m); mesh.customDepthMaterial=dark; mesh.frustumCulled=false; mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh);
  return { mesh,put(i,x,y,z,r) { at.setXYZW(i,x,y,z,r); },shade(i,k) { tone[i*2+1]=k; shade.needsUpdate=true; },show(n) { g.instanceCount=n; mesh.visible=n>0; at.needsUpdate=true; } };
}

/* goal: { half,high,top,deep } in meters, met de mond op z = 0 en het net naar -z. swell(i) zegt hoe ver het net meegeeft bij bal i. */
export function pile(R,goal,swell) {
  const X=[], Y=[], Z=[], grid=new Map(), S=2*R, key=(x,z)=>Math.floor(x/S)*4096+Math.floor(z/S), { half,high,top,deep,keep=[] }=goal;
  const env=(x,z)=>{ let y=R, a=Math.floor(x/S), b=Math.floor(z/S); for (let i=a-1; i<=a+1; i++) for (let j=b-1; j<=b+1; j++) { const l=grid.get(i*4096+j); if (l) for (let k=Math.max(0,l.length-7); k<l.length; k++) { const q=l[k], dx=X[q]-x, dz=Z[q]-z, d=S*S-dx*dx-dz*dz; if (d>0) { const h=Y[q]+Math.sqrt(d); if (h>y) y=h; } } } return y; };
  const back=(y,s)=>deep+(top-deep)*Math.min(1,y/high)+.46*s*Math.sin(Math.min(1,.25+y/high*.75)*Math.PI);
  const fits=(x,y,z,inside,s)=>{ if (y<high+R+.06) { for (const p of [-half,half]) if ((x-p)**2+z*z<(R+.055)**2) return false; } if ((y-high)**2+z*z<(R+.055)**2&&Math.abs(x)<half+R) return false; if (y<.8) for (const [a,b,r] of keep) if ((x-a)**2+(z-b)**2<(R+r)**2) return false; if (z>=0) return true;
    if (inside) return Math.abs(x)<half-R-.03+.20*s*Math.min(1,-z*2)&&-z<back(y,s)-R-.02&&y<high-R-.05; return Math.abs(x)>half+R+.06+.24*s||-z>deep+.46*s+R+.10; };
  const add=i=>{ const s=swell(i); for (let k=0; k<14; k++) { const a=rnd(i*1.37+k*.71), b=rnd(i*2.71+k*1.3), c=rnd(i*3.19+k*.37), d=rnd(i*4.3+k*2.1), p=i<6?1:.88+(.30-.88)*smooth(260,1500,i); let x, z, inside=c<p&&k<9; if (i===0) { x=.46; z=-.70; } else if (inside) { x=(a+b-1)*(half-.12); z=-(.12+(deep-.25)*d**.7); } else if (i>620&&rnd(i*9.1)>.86) { x=(a-.5)*2.6; z=-(deep+.75+1.5*b); } else { const far=.45+(1.0+3.0*smooth(80,4000,i))*Math.sqrt(b); x=(a*2-1)*(1.3+far*.85); z=Math.min(3.2,.30+far*d); }
      let y=env(x,z); if (!fits(x,y,z,inside,s)) continue; let step=R*.9; while (step>R*.05) { let bx=x, bz=z, by=y-1e-5; for (let q=0; q<8; q++) { const e=q*.7854+i, u=x+Math.cos(e)*step, w=z+Math.sin(e)*step, h=env(u,w); if (h<by&&fits(u,h,w,inside,s)) { bx=u; bz=w; by=h; } } if (bx===x&&bz===z) step*=.5; else { x=bx; z=bz; y=by; } }
      X.push(x); Y.push(y); Z.push(z); const h=key(x,z); grid.has(h)?grid.get(h).push(i):grid.set(h,[i]); return; }
    X.push(0); Y.push(-50); Z.push(0); };
  return { X,Y,Z,need(n) { while (X.length<n) add(X.length); } };
}
