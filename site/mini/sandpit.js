/* De springbak: aangeharkt zand waarin precies op de gok een verse landing staat, met opspattend zand in tegenlicht. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { AIR, HALF, PIT, gilt } from './goldenstadium.js';

/* Hoogte van het zand bij (x,z). uMark: waar de hielen landen; uDig: hoe hard, 0 = niets. */
const DUNE=`uniform float uMark, uDig, uFeet; uniform sampler2D uGrit;
  float gauss(vec2 q){ return exp(-dot(q,q)); }
  float mess(vec2 p){ vec2 q=(p-vec2(uMark+.34*uDig,0.))/vec2(.62,.50)/max(.35,uDig); return uDig>.001?gauss(q*q*.9)*step(uMark-.012,p.x):0.; }
  float hole(vec2 p){ if (uDig<.001) return 0.; float k=mix(.42,1.,uDig), h=0.; vec2 q=p-vec2(uMark,0.); float crumbs=texture2D(uGrit,p*.9).r-.5, fine=texture2D(uGrit,p*3.1).g-.5; q.z=0.; return h; }
  float dune(vec2 p){ float g=.012*(texture2D(uGrit,p*vec2(.05,.16)).r-.5)*4., k=mix(.40,1.,uDig), x=p.x-uMark, h=0.; if (uDig>.001) { float c1=texture2D(uGrit,p*.8).r-.5, c2=texture2D(uGrit,p*2.7).g-.5, in_=smoothstep(-.012,.05*k,x);
      for (int i=0; i<2; i++) { float z=p.y-(i==0?-1.:1.)*uFeet; h-=.115*k*in_*exp(-pow(max(0.,x-.10*k)/(.20*k),2.)-pow(z/(.085*k),4.)); }
      h+=.085*k*exp(-pow((x-.50*k)/(.15*k),2.)-pow(p.y/(.27*k),2.))*(1.+c1*1.6); h+=.045*k*in_*exp(-pow((abs(p.y)-uFeet-.17*k)/(.07*k),2.)-pow((x-.16*k)/(.24*k),2.))*(1.+c1*2.); float m=mess(p); h+=(c1*.05+c2*.022)*m*k; }
    return g+h; }\n`.replace(/  float hole[\s\S]*?return h; }\n/,'').replace('uniform sampler2D uGrit;','');
export function pit(parent,u,signs) {
  const v={ uMark:{ value:1 },uDig:{ value:0 },uFeet:{ value:.11 } }, NX=170, NZ=56, pos=[], idx=[]; for (let j=0; j<=NZ; j++) for (let i=0; i<=NX; i++) { pos.push(i/NX*2-1,0,j/NZ*2-1); if (i<NX&&j<NZ) { const a=j*(NX+1)+i; idx.push(a,a+NX+1,a+1,a+1,a+NX+1,a+NX+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx);
  const PLACE=`uniform sampler2D uGrit;\n${DUNE} vec3 lay(vec3 q){ float m=clamp(uMark+.3,.6,${(PIT-1).toFixed(1)}), s=q.x, x=s<0.?m-m*(.25*-s+.75*s*s*-s):m+(${PIT.toFixed(1)}-m)*(.06*s+.94*s*s*s), z=${HALF.toFixed(2)}*(.42*q.z+.58*q.z*abs(q.z)); return vec3(x,dune(vec2(x,z)),z); }\n`;
  // De hark trok lange, licht golvende groeven in de lengte van de bak, in banen naast elkaar.
  const sand=gilt(u,{ key:'zand',options:{ vertexColors:false,roughness:1 },extra:v,glsl:`vec2 p=vW.xz; vec4 a=texture2D(uGrit,p*.35), b=texture2D(uGrit,p*vec2(2.1,1.9)), c=texture2D(uGrit,p*vec2(7.3,6.7)); float m=mess(p); vec3 s=mix(hex(212.,172.,118.),hex(244.,214.,162.),a.r*.5+b.g*.5); s*=.72+.38*b.a+.34*(c.a-.3)*smoothstep(.02,.002,length(fwidth(p))); s=mix(s,s*vec3(.80,.72,.64),m*smoothstep(.45,.75,1.-vW.y*4.-.5)*.6); s*=1.-.30*smoothstep(.0,-.10,vW.y); diffuseColor.rgb=s;`,
    bump:`{ vec2 p=vW.xz; float px=length(fwidth(p)), e=max(.004,px*.8); vec3 n=vec3(plough(p-vec2(e,0.),px)-plough(p+vec2(e,0.),px),2.*e,plough(p-vec2(0.,e),px)-plough(p+vec2(0.,e),px)); normal=normalize((viewMatrix*vec4(normalize(n),0.)).xyz); }` });
  const old=sand.onBeforeCompile; sand.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader=PLACE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>','vec3 transformed=lay(position);');
    s.fragmentShader=s.fragmentShader.replace('void main() {',`${DUNE}
      float plough(vec2 p,float px){ float w=.10*(texture2D(uGrit,vec2(p.x*.045,.31)).r-.5)+.012*sin(p.x*1.7), z=p.y+w, band=abs(fract(z/.62+.5)-.5)*.62, m=mess(p); float f=.0085*(.5+.5*sin(z*132.))*(.75+.5*texture2D(uGrit,p*vec2(.3,1.3)).r)*smoothstep(.030,.006,px)+.012*exp(-pow((.31-band)/.022,2.)); return dune(p)+f*(1.-min(1.,m*1.6))+.0035*texture2D(uGrit,p*2.3).a*smoothstep(.02,.004,px)+.0022*texture2D(uGrit,p*7.7).a*smoothstep(.008,.001,px); }
      void main() {`); };
  const mesh=new THREE.Mesh(g,sand); mesh.frustumCulled=false; mesh.receiveShadow=true; mesh.position.y=.018; parent.add(mesh);
  // De rand van lichte balken; de hark ligt ernaast in het gras.
  const wood=gilt(u,{ key:'hout',glsl:'vec4 a=texture2D(uGrit,vec2(vW.x*.12+vW.z*3.,vW.z*.4+vW.y*2.)), b=texture2D(uGrit,vec2(vW.x*.7,vW.z*4.+vW.y*5.)); diffuseColor.rgb*=.66+.40*a.r+.34*b.a;' });
  const edge=new THREE.Mesh(bake((g,{ box,rod,disc })=>{ const T='#d9c3a0'; for (const s of [-1,1]) { for (let i=0; i<11; i++) box(g,T,PIT/22+i*PIT/11,.0,s*(HALF+.06),PIT/11-.012,.10,.12,.02); box(g,T,-.06,.0,s*1.12,.12,.10,.98,.02); } box(g,T,PIT+.06,.0,0,.12,.10,HALF*2+.24,.02);
    const A=[.75,.055,-2.62], B=[2.55,.11,-2.18]; rod(g,'#a9713f',A,B,.018); const h=box(g,'#8d5a31',2.60,.115,-2.17,.05,.045,.72,.012); h.rotation.y=.18; for (let i=0; i<13; i++) { const z=-.33+i*.055; rod(g,'#6f4a2e',[2.60+.18*z,.10,-2.17+z],[2.60+.18*z+.02,.0,-2.17+z],.008); } }),wood); edge.castShadow=edge.receiveShadow=true; parent.add(edge);
  if (signs) { const m=new THREE.Mesh(bake((g,{ sign })=>{ sign(g,'#f4d8a2','+',.95,0,0,.95,.17).rotation.x=-Math.PI/2; sign(g,'#f4d8a2','−',2.30,0,0,.95,.17).rotation.x=-Math.PI/2; sign(g,'#f4d8a2','=',3.65,0,0,.95,.17).rotation.x=-Math.PI/2; }),gilt(u,{ key:'teken',options:{ roughness:1 },glsl:'vec4 b=texture2D(uGrit,vW.xz*vec2(2.1,1.9)); diffuseColor.rgb*=.72+.5*b.a;' })); m.name='tekens'; m.castShadow=m.receiveShadow=true; parent.add(m); return { v,signs:m }; }
  return { v };
}

/* Korrels en stof. uMode 0: ze spatten op bij de landing; 1: ze waaien achter de schoenen aan, terug langs de baan van de sprong. */
export function spray(parent,u) {
  const N=1500, g=new THREE.InstancedBufferGeometry(), base=new THREE.PlaneGeometry(1,1), seed=new Float32Array(N*4); for (let i=0; i<N*4; i++) seed[i]=rnd(i*1.37+3); g.index=base.index; g.attributes.position=base.attributes.position; g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4)); g.instanceCount=N;
  const v={ ...u,uAt:{ value:V() },uK:{ value:0 },uPh:{ value:.2 },uMode:{ value:0 },uPath:{ value:new THREE.Vector4(1,1,1,0) },uFoot:{ value:.11 },uPix:{ value:.002 } };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:v,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 seed; uniform vec3 uAt; uniform vec4 uPath; uniform float uTime, uK, uPh, uMode, uFoot, uPix; varying vec2 q; varying vec4 k; varying vec3 w;
      void main(){ q=position.xy*2.; float dust=step(.955,seed.w), clump=step(.80,seed.w)*(1.-dust), size=mix(mix(.0035+.006*seed.x*seed.x,.008+.013*seed.y,clump),.14+.30*seed.y,dust), a=0.; vec3 p;
        if (uMode<.5) { float side=fract(seed.x*7.3)<.5?-1.:1., e=seed.y*seed.y, ang=(seed.x-.5)*2.6, sp=(.6+3.9*pow(seed.z,1.5))*uK, T=uPh*(.35+.75*fract(seed.w*31.)); if (dust>.5) { sp*=.42; } vec3 vel=vec3(cos(ang)*sp*(.35+.85*e)-.25*uK,(1.1+3.6*pow(fract(seed.z*5.7+seed.x),1.3))*uK*(dust>.5?.45:1.),sin(ang)*sp*.72+side*.25);
          p=uAt+vec3(.10+.18*seed.y,.02,side*uFoot+(fract(seed.y*9.1)-.5)*.10)+vel*T-vec3(0.,4.905*T*T*(dust>.5?.25:1.),0.); a=uK*smoothstep(-.02,.02,p.y); size*=mix(.55,1.,uK)*(dust>.5?.6+T*2.4:1.); if (dust>.5) p.y=max(p.y,size*.32); }
        else { float b=pow(seed.x,1.6), back=b*uPath.z, x=uPath.x-back-.25, u2=1.-x/max(.01,uPath.x), y=uPath.y*(1.-u2*u2); vec3 r=vec3(seed.y-.5,fract(seed.z*3.7)-.5,fract(seed.w*17.3)-.5); p=vec3(x,y+uPath.w,0.)+r*vec3(.6,.16+back*.045,.22+back*.06); p.y-=.018*back*back*(.3+seed.z)*smoothstep(0.,3.,back)*.25; p.y+=.02*sin(uTime*1.3+seed.y*40.); p+=vec3(uAt.x-uPath.x,uAt.y-uPath.y-uPath.w,uAt.z); size*=(dust>.5?.9+back*.10:1.); a=uK*smoothstep(1.,.55,b)*smoothstep(.0,.03,b); }
        vec4 c=viewMatrix*vec4(p,1.); float s=max(size,uPix*-c.z*1.3); a*=dust>.5?.145:min(1.,size/s*1.3); k=vec4(dust,clump,seed.y,a); c.xy+=position.xy*s; w=p; gl_Position=projectionMatrix*c; if (a<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader:`varying vec2 q; varying vec4 k; varying vec3 w; ${AIR} void main(){ float r=length(q); if (r>1.) discard; vec3 v=normalize(w-cameraPosition); float back=pow(max(0.,dot(v,SUN)),5.); vec3 c; float a; if (k.x>.5) { float n=texture2D(uGrit,q*.23+k.z*7.).r; a=k.w*smoothstep(1.,.1,r)*smoothstep(.25,.65,n+.25*(1.-r)); c=hex(255.,206.,140.)*(.80+.5*back); } else { a=k.w*smoothstep(1.,.75,r); float l=.5+.5*q.y*.8+.35*(1.-r); c=mix(hex(168.,112.,62.),hex(255.,214.,144.),clamp(l+k.z*.3-.15,0.,1.))*(.80+.55*back); } c=mix(c,vec3(.62,.60,.57)*(.6+.5*k.z),uSpace); vec4 o=linearToOutputTexel(vec4(c,1.)); gl_FragColor=vec4(o.rgb*a,a);
    }` })); m.frustumCulled=false; m.renderOrder=6; parent.add(m); return { mesh:m,v };
}