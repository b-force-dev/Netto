/* De file die niet meer op het land past: rondjes om de aarde als een kluwen, dan een brug naar de maan, en daar verder.
   De aarde heeft straal 1. Eén rondje is veertigduizend kilometer, dus de lengte klopt tot aan de maan. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, grit } from './optics.js';
import { lands } from './thunder.js';

import { car } from './autos.js';

const tau=Math.PI*2, MOON=V(2.32,1.62,-.55), RM=.36, STEP=.02, CAR=.088, mix=(a,b,k)=>a+(b-a)*k;

// Een spiraal over een bol die zichzelf nooit kruist. side: 1 naar de ene pool, -1 naar de andere.
function coil(mid,r,axis,from,loops,pitch,side,lift) {
  const Y=axis.clone().normalize(), X=V(0,0,1).addScaledVector(Y,-Y.z).normalize(), Z=X.clone().cross(Y), out=[]; let a=0;
  const at=a=>{ const lat=side*(pitch*.62+pitch*a/tau), q=from+a*side, n=X.clone().multiplyScalar(Math.cos(q)*Math.cos(lat)).addScaledVector(Z,Math.sin(q)*Math.cos(lat)).addScaledVector(Y,Math.sin(lat)); return { p:n.clone().multiplyScalar(r+lift).add(mid),n }; };
  while (a<loops*tau) { const q=at(a); out.push(q); a+=STEP/((r+lift)*Math.max(.2,Math.cos(pitch*.62+pitch*a/tau))); } return out;
}
const dirAt=(l,i)=>l[Math.min(l.length-1,i+1)].p.clone().sub(l[Math.max(0,i-1)].p).normalize();
function track(side) {
  const pitch=.170, up=V(.30,.88,.42), from=side>0?-.62:-.62-.0, E=coil(V(),1,up,from,6.1,pitch,side,.012), M=coil(MOON,RM,V(-.35,.80,.50),1.2,3.4,.30,side,.010);
  // Vertrek waar de weg vanzelf naar de maan wijst, en kom daar net zo vloeiend aan.
  let a=E.length-1, best=-9; for (let i=Math.floor(E.length*.80); i<E.length; i++) { const d=MOON.clone().sub(E[i].p).normalize(), v=dirAt(E,i).dot(d)+.5*E[i].n.dot(d); if (v>best) { best=v; a=i; } } let b=0; best=-9; for (let i=0; i<M.length*.34; i++) { const d=M[i].p.clone().sub(E[a].p).normalize(), v=dirAt(M,i).dot(d)-.6*M[i].n.dot(d); if (v>best) { best=v; b=i; } }
  const P=E[a], Q=M[b], T=dirAt(E,a), S=dirAt(M,b), dist=P.p.distanceTo(Q.p), bridge=[], n=Math.round(dist*1.1/STEP); for (let i=1; i<n; i++) { const t=i/n, t2=t*t, t3=t2*t, p=P.p.clone().multiplyScalar(2*t3-3*t2+1).addScaledVector(T,(t3-2*t2+t)*dist*1.05).addScaledVector(Q.p,3*t2-2*t3).addScaledVector(S,(t3-t2)*dist*.42); bridge.push({ p,n:P.n.clone().lerp(V(-.25,.55,.80),smooth(0,.4,t)).lerp(Q.n,smooth(.7,1,t)).normalize() }); }
  const all=[...E.slice(0,a+1),...bridge,...M.slice(b)]; let s=0; all.forEach((q,i)=>{ if (i) s+=q.p.distanceTo(all[i-1].p); q.s=s; }); all.forEach((q,i)=>{ q.t=dirAt(all,i); q.r=q.t.clone().cross(q.n).normalize(); q.n=q.r.clone().cross(q.t).normalize(); });
  return { all,leave:all[a].s,land:all[Math.min(all.length-1,a+bridge.length)].s,total:s };
}
const minicar=()=>{ // 1 lang; neus naar +z
  const pos=[], tint=[], glos=[], idx=[], add=(w,h,l,y,z,c,gl,top=1,back=1)=>{ const g=new THREE.BoxGeometry(w,h,l), P=g.attributes.position, b=pos.length/3; for (let i=0; i<P.count; i++) { const up=P.getY(i)>0; pos.push(P.getX(i)*(up?top:1),P.getY(i)+y,P.getZ(i)*(up?back:1)+z); tint.push(...c); glos.push(gl); } for (const i of g.index.array) idx.push(b+i); };
  add(.42,.16,1,.17,0,[1,1,1],2.6,.94,.97); add(.37,.15,.54,.32,-.06,[.03,.04,.07],.9,.82,.70); add(.30,.02,.36,.402,-.06,[1,1,1],2.6); for (const s of [-1,1]) { add(.10,.055,.03,.19,.495,[1,.86,.58].map((v,i)=>v+(i?0:s*0)),-1); add(.10,.055,.03,.19,-.495,[.9,.03,.02],-1); for (const z of [.30,-.30]) add(.05,.15,.17,.075,z,[.02,.02,.025],0); }
  const shift=[-1,1]; let k=0; for (let q=3; q<pos.length/72; q++) { const inBox=(q-3)%4; const s=shift[Math.floor((q-3)/4)]; for (let i=0; i<24; i++) pos[(q*24+i)*3]+=s*(inBox<2?.145:.20); k++; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(glos,1)); g.setIndex(idx); const f=g.toNonIndexed(); f.computeVertexNormals(); return f; };

export function orbit(parent,lit,paints) {
  const a=track(1), b=track(-1), both=[a,b], sun=V(-.72,.42,.55).normalize(), u={ uLand:{ value:lands() },uGrit:{ value:grit() },uTime:{ value:0 },uSun:{ value:sun } };
  const VS='varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); vec4 e=modelMatrix*vec4(position,1.); vV=cameraPosition-e.xyz; gl_Position=projectionMatrix*viewMatrix*e; }', GR='vec3 grain(vec3 p,float s){ vec3 w=pow(abs(p),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }';
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({ uniforms:u,vertexShader:VS,fragmentShader:`varying vec3 vP, vN, vV; uniform sampler2D uLand, uGrit; uniform float uTime; uniform vec3 uSun; ${HEX} ${GR}
    void main(){ vec3 p=normalize(vP), n=normalize(vN), v=normalize(vV); vec2 m=vec2(.5+atan(p.x,p.z)/6.2831853,.5+asin(clamp(p.y,-1.,1.))/3.1415927); float land=smoothstep(.35,.65,textureGrad(uLand,m,dFdx(p.xy)*.2,dFdy(p.xy)*.2).r); vec3 g=grain(p,.55), k=grain(p,2.1), f=grain(p,6.);
      float l=dot(n,uSun), day=smoothstep(-.22,.45,l), cloud=smoothstep(.48,.70,grain(p+vec3(uTime*.0012,0.,0.)+(g-.5)*.10,.9).r*.62+k.g*.30+f.r*.08), ice=smoothstep(.945,.975,abs(p.y)+.10*(k.r-.5)+.06*(f.r-.5));
      vec3 sea=mix(hex(18.,66.,140.),hex(38.,120.,176.),k.r*.8), soil=mix(hex(96.,140.,70.),hex(206.,172.,108.),smoothstep(.42,.62,g.g)); soil=mix(soil,hex(70.,112.,64.),smoothstep(.5,.7,k.g)*.6); vec3 c=mix(sea,soil*(.8+.4*f.r),land); c=mix(c,hex(238.,240.,246.),ice);
      vec3 h=normalize(uSun+v); float spec=pow(max(0.,dot(n,h)),60.)*(1.-land)*.55; c=mix(c,vec3(.80,.80,.85),cloud*.80*(1.-.5*smoothstep(.78,.92,abs(p.y)))); vec3 light=mix(hex(255.,150.,104.),hex(255.,240.,220.),smoothstep(0.,.5,l))*day*.92+hex(70.,84.,160.)*.42; c=c*light+hex(255.,226.,190.)*spec*day;
      c+=hex(255.,176.,96.)*land*smoothstep(.60,.74,grain(p,13.).g)*smoothstep(.45,.6,k.r)*pow(1.-day,3.)*(1.-cloud)*.9; float rim=pow(1.-max(dot(n,v),0.),2.6); c+=mix(hex(60.,80.,190.),hex(130.,186.,255.),day)*rim*.75; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); ball.rotation.set(.62,-.30,0); parent.add(ball);
  const air=new THREE.Mesh(new THREE.SphereGeometry(1.09,64,48),new THREE.ShaderMaterial({ uniforms:u,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:`varying vec3 vN, vV; uniform vec3 uSun; ${HEX} void main(){ vec3 n=normalize(vN); float e=max(0.,-dot(n,normalize(vV))), d=smoothstep(-.5,.6,dot(n,uSun)); gl_FragColor=vec4(mix(hex(60.,70.,170.)*.4,hex(120.,176.,255.),d)*pow(e/.398,4.)*.55,1.);\n#include <colorspace_fragment>\n}` })); parent.add(air);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(RM,64,44),new THREE.ShaderMaterial({ uniforms:u,vertexShader:VS,fragmentShader:`varying vec3 vP, vN; uniform sampler2D uGrit; uniform vec3 uSun; ${HEX} ${GR}
    float pit(vec3 p,vec3 c,float r){ float d=length(p-normalize(c))/r; return smoothstep(.75,.95,d)*smoothstep(1.35,1.,d)*.22-smoothstep(.95,.55,d)*.16; }
    void main(){ vec3 p=normalize(vP), g=grain(p,.42), k=grain(p,1.7), f=grain(p,5.); float sea=smoothstep(.50,.62,g.r), bump=pit(p,vec3(-.3,.5,.8),.20)+pit(p,vec3(.35,-.2,.9),.26)+pit(p,vec3(-.5,-.4,.75),.17)+pit(p,vec3(.55,.45,.7),.14)+pit(p,vec3(.05,.1,1.),.10)+pit(p,vec3(-.7,.1,.7),.13)+pit(p,vec3(.1,-.75,.65),.18)+pit(p,vec3(.2,.8,.55),.12);
      float l=dot(normalize(vN),uSun)+.5*(k.r-.5)*.5, day=smoothstep(-.12,.65,l); vec3 c=mix(hex(214.,208.,200.),hex(146.,144.,152.),sea*.8)*(.72+.5*f.r)*(1.+bump*1.6); gl_FragColor=vec4(c*(hex(255.,238.,214.)*day*1.1+hex(60.,70.,130.)*.32),1.);
      #include <colorspace_fragment>
    }` })); moon.position.copy(MOON); parent.add(moon);

  // De weg, met streep, en alle auto's op volgorde.
  const pos=[], nor=[], tint=[], idx=[], ends=[[],[]], W=[-.056,-.050,-.050,-.0025,-.0025,.0025,.0025,.050,.050,.056], C=[.62,.62,.075,.075,.62,.62,.075,.075,.62,.62]; both.forEach((t,q)=>t.all.forEach((e,i)=>{ const base=pos.length/3; W.forEach((w,j)=>{ pos.push(e.p.x+e.r.x*w,e.p.y+e.r.y*w,e.p.z+e.r.z*w); nor.push(e.n.x,e.n.y,e.n.z); tint.push(C[j],C[j]*.97,C[j]*(C[j]<.1?1.15:.92)); }); if (i) for (let j=0; j<W.length-1; j+=2) { const p=base-W.length+j, r=base+j; idx.push(p,p+1,r,p+1,r+1,r); } ends[q].push(idx.length); }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); const road=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:THREE.DoubleSide })); road.frustumCulled=false; parent.add(road);
  const spots=[[],[]], M=new THREE.Matrix4(), S=V(CAR*.92,CAR*.92,CAR*.86); both.forEach((t,q)=>{ let i=0; for (let s=CAR*.7; s<t.total-.05; s+=CAR) for (const w of [-.0265,.0265]) { const at=s+(w>0?CAR*.42:0); while (i<t.all.length-1&&t.all[i].s<at) i++; const e=t.all[i], back=e.t.clone().negate(), x=e.n.clone().cross(back).normalize(); spots[q].push([at,M.clone().makeBasis(x,e.n,back).scale(S).setPosition(e.p.clone().addScaledVector(e.r,w).addScaledVector(e.n,.001)),e.p.clone().addScaledVector(e.r,w).addScaledVector(e.n,CAR*.22).addScaledVector(back,CAR*.52)]); } });
  const list=[...spots[0],...spots[1]], cars=new THREE.InstancedMesh(minicar(),lit,list.length); cars.frustumCulled=false; list.forEach(([,m],i)=>{ cars.setMatrixAt(i,m); cars.setColorAt(i,paints[Math.floor(rnd(i*3.7)*paints.length)]); }); parent.add(cars);
  // De eerste ronde zie je van dichtbij: daar staan echte modelletjes.
  const NEAR=130, fine=new THREE.InstancedMesh(car('hatch',false),lit,NEAR), big=new THREE.Matrix4().makeScale(.25,.25,.25), hide=new THREE.Matrix4().makeScale(0,0,0), hue=new THREE.Color(); fine.frustumCulled=false; for (let i=0; i<NEAR; i++) { fine.setMatrixAt(i,M.copy(list[i][1]).multiply(big)); cars.getColorAt(i,hue); fine.setColorAt(i,hue); cars.setMatrixAt(i,hide); } parent.add(fine);
  // Koplampen als lichtpuntjes, zodat het lint ook van ver gloeit.
  const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.Float32BufferAttribute(list.flatMap(q=>q[2].toArray()),3)); const lamps=new THREE.Points(pg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uPx:{ value:1000 } },vertexShader:'uniform float uPx; void main(){ vec4 e=modelViewMatrix*vec4(position,1.); gl_PointSize=max(2.,uPx*.085/-e.z); gl_Position=projectionMatrix*e; }',fragmentShader:'void main(){ float r=max(0.,1.-2.*length(gl_PointCoord-.5)); gl_FragColor=vec4(vec3(1.,.70,.34)*(r*r*.42+pow(r,4.)*.6),1.);\n#include <colorspace_fragment>\n}' })); lamps.frustumCulled=false; parent.add(lamps);


  const count=(t,q,s)=>{ let lo=0, hi=spots[q].length; while (lo<hi) { const m=(lo+hi)>>1; spots[q][m][0]<s?lo=m+1:hi=m; } return lo; }, roads=(t,q,s)=>ends[q][Math.min(t.all.length-1,Math.max(0,t.all.findIndex(e=>e.s>=s)===-1?t.all.length-1:t.all.findIndex(e=>e.s>=s)))];
  return { sun,lamps,
    // Hoeveel er ligt bij 10^l kilometer.
    show(l,t) { u.uTime.value=t; const leave=Math.log10(a.leave/tau*4e4), s=l<leave?tau*10**l/4e4:l<5.585?mix(a.leave,a.land,smooth(leave,5.585,l)*.5+.5*(l-leave)/(5.585-leave)):mix(a.land,a.total,Math.min(1,(l-5.585)/.9)), z=l<6.3?0:Math.min(1,(l-6.3)/2.65)*b.total;
      cars.count=z?spots[0].length+count(b,1,z):count(a,0,s); fine.count=Math.min(NEAR,cars.count); pg.setDrawRange(0,cars.count); g.setDrawRange(0,z?roads(b,1,z+.1):roads(a,0,s+.12)); } };
}
