/* De lange trap van dichtbij: je staat bij de eerste treden en kijkt omhoog, hij slingert naast het spoor de berg op tot de top.
   De berg groeit met de gok mee, dus de trap eindigt bij elk getal op de top. Bomen, huizen, koeien en geiten houden hun eigen maat. Meters; de voet ligt op 0, omhoog is -z. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { clouds } from './earthview.js';
import { SLOPE } from './alp.js';
import { smooth } from './diorama.js';

const RUN=.30, FAN=.012, WIDTH=2.6, TRACK=2.35, MOST=6000, PHASE=-1.55, SWAY=.17, mix=(a,b,k)=>a+(b-a)*k, ease=(a,b,x)=>{ const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
// Dezelfde lijn in js en in de shaders: de slinger, de helling en de breedte van de trap.
const line=(X,low,more)=>{ const swing=d=>SWAY*d*Math.sin(2.1*Math.log(d+9)+PHASE)*(1-ease(.5,1,d/X)), cone=(x,z)=>{ const d=X-Math.hypot(x,z+X); return d<=0?-.05*X*(1-Math.exp(d/(.5*X))):d*(low+more*Math.min(1,d/X)**1.2); }; return { swing,cone,wide:d=>WIDTH+FAN*d,at(d) { const x=swing(d); return V(x,cone(x,-d),-d); } }; };
const PATH=`uniform float uX, uLow, uMore;
  float swing(float d){ return ${SWAY}*d*sin(2.1*log(d+9.)+(${PHASE}))*(1.-smoothstep(.5,1.,d/uX)); }
  float cone(vec2 p){ float d=uX-length(vec2(p.x,p.y+uX)); return d<=0.?-.05*uX*(1.-exp(d/(.5*uX))):d*(uLow+uMore*pow(min(1.,max(d,0.)/uX),1.2)); }
  float wide(float d){ return ${WIDTH.toFixed(2)}+${FAN}*d; }
  vec3 onpath(float d){ float x=swing(d); return vec3(x,cone(vec2(x,-d)),-d); }
  vec3 across(float d){ float e=.05+.004*d; return normalize(vec3(1.,0.,(swing(d+e)-swing(max(0.,d-e)))/(d+e-max(0.,d-e)))); }\n`;
const LAND=`uniform float uRough; uniform vec2 uEye; float hsh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
  float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+vec2(1.,1.)),f.x),f.y); }
  float ridge(vec2 p){ float s=0., a=.5, w=1.; for (int i=0; i<5; i++) { float n=1.-abs(2.*vn(p)-1.); n*=n; s+=a*n*w; w=clamp(n*1.7,0.,1.); a*=.5; p=mat2(1.7,-1.05,1.05,1.7)*p+vec2(5.3,1.9); } return s; }
  float land(vec2 p){ float d=-p.y, r=length(p), o=p.x-swing(clamp(d,0.,uX)), q=abs(o), a=smoothstep(9.+.055*r,26.+.24*r,q+max(-d,0.)*.7), m=min(r,uX); vec2 s=p/uX+20.; float h=cone(p);
    float crag=ridge(s*4.2+3.)-.40, lump=vn(p/38.+9.)*.6+vn(p/13.+4.)*.25-.42; h+=a*(m*uRough*(.30*crag-.055)*smoothstep(1.02,.80,length(vec2(p.x,p.y+uX))<uX?d/uX:0.)+min(9.,.12*r)*lump);
    h+=smoothstep(3.,9.,q)*(vn(p/3.1)-.5)*.16;
    // Onder trap en spoor ligt de grond dwars op de weg vlak.
    if (d>-6.&&d<uX) { float c=max(d,0.), W=wide(c), g=2.1*log(c+9.)+(${PHASE}), on=clamp(c+clamp(o,-W*2.4,W)*${SWAY}*(sin(g)+2.1*c/(c+9.)*cos(g))*(1.-smoothstep(.5,1.,c/uX)),0.,uX); h=mix(cone(vec2(swing(on),-on))+min(d,0.)*.1-.05-.0015*c,h,smoothstep(.62,1.5,o>0.?o/W:-o/W*.45+.0)); } float far=smoothstep(1.35,2.5,r/uX); return mix(h,uX*(-.03+mix(.16,.56,uRough)*ridge(s*1.15+7.7)),far); }\n`;

export function climb(root,kit,{ u,air:AIR,lit:LIT,out,shapes,herd }) {
  const { group,mesh }=kit, all=group(root), own={ ...u,uX:{ value:600 },uLow:{ value:.4 },uMore:{ value:.3 },uRough:{ value:1 },uEye:{ value:new THREE.Vector2() },uFog:{ value:.3 },uCap:{ value:.8 } }; all.visible=false;
  const GLSL=`${AIR} ${PATH} ${LIT} uniform float uFog, uCap; vec3 fogged(vec3 c,vec3 v){ float t=length(v)/uX; return mix(c,haze(v),1.-exp(-uFog*t-.05*t*t)); }\n`, put=(geo,vertex,fragment,more={})=>{ const m=mesh(all,geo,new THREE.ShaderMaterial({ side:2,uniforms:{ ...own,...more },vertexShader:`${PATH} ${LAND} ${vertex}`,fragmentShader:`${GLSL} ${fragment}` })); m.frustumCulled=false; return m; };

  /* ---------- berg ---------- : een waaier vanaf je voeten, elke rij iets verder dan de vorige */
  { const A=212, J=112, P=[], I=[]; for (let j=0; j<=J; j++) for (let i=0; i<=A; i++) P.push((i/A*2-1)*1.10,j/J,0); for (let j=0; j<J; j++) for (let i=0; i<A; i++) { const a=j*(A+1)+i; I.push(a,a+1,a+A+1,a+1,a+A+2,a+A+1); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I);
    put(g,`varying vec3 w, n; void main(){ float r=1.2*exp(position.y*log(uX*5.5/1.2)); vec2 p=vec2(sin(position.x),-cos(position.x))*r+uEye; float e=.05+.006*r; float h=land(p); w=vec3(p.x,h,p.y); n=normalize(vec3(h-land(p+vec2(e,0.)),e,h-land(p+vec2(0.,e)))); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `varying vec3 w, n; void main(){ vec3 v=w-cameraPosition; vec2 p=w.xz, s=p/uX; float t=length(v), px=t*.0011, r=length(p), d=-p.y; vec4 a=texture2D(grain,s*2.3+.2), b=texture2D(grain,s*9.+.3), c=texture2D(grain,p/61.+.6), e=texture2D(grain,p/9.3), f=texture2D(grain,p/1.15); float near=smoothstep(2.5,.1,px), mid=smoothstep(9.,.8,px);
        vec3 N=normalize(n+vec3((b.r-.5)*.34+(c.r-.5)*.34*mid,0.,(b.g-.5)*.34+(c.g-.5)*.34*mid)*smoothstep(3.,60.,r)); float steep=1.-n.y, rel=w.y/(uX*(uLow+uMore))+(a.r-.5)*.26+(b.g-.5)*.12;
        vec3 k=mix(hex(88.,140.,62.),hex(150.,184.,88.),c.g*.5+b.r*.5); k=mix(k,hex(180.,194.,98.),smoothstep(.55,.75,e.r)*.4*smoothstep(.40,.06,px)); k*=.84+.32*mix(.5,f.r,near)*mix(1.,.6+.8*e.g,smoothstep(.40,.06,px));
        float wood=smoothstep(.47,.55,a.g*.4+b.r*.4+c.b*.0+texture2D(grain,s*23.).r*.2)*smoothstep(90.,420.,r)*smoothstep(uCap*.72,uCap*.45,rel); k=mix(k,mix(hex(34.,78.,48.),hex(72.,116.,62.),b.g*.6+.4*texture2D(grain,p/17.).r),wood);
        float stone=max(smoothstep(.30,.44,steep+(b.r-.5)*.16)*smoothstep(60.,300.,r),smoothstep(uCap*.55,uCap*.95,rel)); vec3 rock=mix(hex(122.,120.,126.),hex(194.,186.,176.),texture2D(grain,vec2(w.y/uX*21.,(s.x+s.y)*4.)).r*.5+b.g*.5); rock*=.76+.40*texture2D(grain,vec2(w.y/uX*90.,(s.x-s.y)*15.)).g; k=mix(k,rock,stone);
        k=mix(k,hex(246.,250.,255.),smoothstep(uCap*.92,uCap*1.12,rel-steep*.35));
        // Het bed van trap en spoor, met een zachte schaduw aan de rechterkant.
        float W=wide(max(d,0.)), o=(p.x-swing(clamp(d,0.,uX)))/W, on=smoothstep(-.6,.2,d)*step(d,uX); k=mix(k,mix(hex(146.,136.,104.),hex(182.,168.,132.),f.g),on*smoothstep(-2.0,-1.8,o+(e.r-.5)*.3)*smoothstep(.95,.62,o+(e.r-.5)*.3)*.8); k*=1.-.42*on*smoothstep(.86,.5,o)*step(.45,o);
        gl_FragColor=vec4(fogged(noon(k,N),v),1.);${out} }`); }

  /* ---------- trap ---------- */
  const steps=(()=>{ const g=new THREE.InstancedBufferGeometry(), P=[], K=[], I=[]; [[[-1,1,0],[1,1,0],[1,1,1],[-1,1,1]],[[-1,0,0],[1,0,0],[1,1,0],[-1,1,0]],[[1,-1,0],[1,-1,1],[1,1,1],[1,1,0]]].forEach((f,k)=>{ const b=P.length/3; for (const q of f) { P.push(...q); K.push(k); } I.push(b,b+1,b+2,b,b+2,b+3); }); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('kind',new THREE.Float32BufferAttribute(K,1)); g.setIndex(I); g.instanceCount=0; return g; })();
  const PALE=`vec3 pale(vec2 q,float id,float k,float t){ vec4 a=texture2D(grain,vec2(q.x*.21+id*.37,id*.173+q.y*.1)); float far=smoothstep(30.,190.,t); vec3 c=mix(hex(232.,220.,200.),hex(255.,247.,230.),mix(a.r,.6,far)); c*=mix(.94+.12*fract(id*.618),1.,far); if (k>1.5) return c*.80; if (k>.5) return c*mix(mix(.74,.98,q.y),1.02,far); return c*mix(mix(.86,1.10,smoothstep(1.,.65,q.y)),1.06,far); }\n`;
  put(steps,`attribute float kind; varying vec3 w, n; varying float k, id; varying vec2 q; void main(){ float i=float(gl_InstanceID), d=i*${RUN.toFixed(2)}; vec3 a=onpath(d), b=onpath(d+${RUN.toFixed(2)}), s=across(d); float W=wide(d), flip=kind>1.5?sign(dot(cameraPosition-a,s)):1.; w=mix(a,b,position.z); w.y=position.y>.5?b.y:a.y-(position.y<0.?W*.20:0.); w+=s*position.x*flip*W*.5; vec3 f=normalize(vec3(a.x-b.x,0.,a.z-b.z)); n=kind<.5?vec3(0.,1.,0.):kind<1.5?f:s*flip; k=kind; id=i; q=vec2(position.x*W*.5,kind<.5?position.z:position.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    `varying vec3 w, n; varying float k, id; varying vec2 q; ${PALE} void main(){ vec3 v=w-cameraPosition; gl_FragColor=vec4(mix(fogged(noon(pale(q,id,k,length(v)),n)*1.08,v),noon(vec3(.92,.89,.82),vec3(0.,1.,0.)),.35*smoothstep(.05,.6,length(v)/uX)),1.);${out} }`);
  // Lange linten langs de trap: het spoor, en voorbij MOST de rest van de trap, waar losse treden toch niet meer te zien zijn.
  const strip=(()=>{ const g=new THREE.BufferGeometry(), P=[], I=[], N=420; for (let i=0; i<=N; i++) for (const x of [-1,1]) P.push(x,i/N,0); for (let i=0; i<N; i++) { const a=i*2; I.push(a,a+1,a+2,a+1,a+3,a+2); } g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); return g; })(), from={ value:0 };
  put(strip,`varying vec3 w; varying vec2 q; varying float G; void main(){ float d=-3.+3.*exp(position.y*log(uX*.985/3.+1.)); G=wide(d)/${TRACK}; w=onpath(d)+across(d)*(-wide(d)*.5+G*(-1.75+position.x*1.3)); w.y+=.05+.0012*d; q=vec2(position.x*1.3,d); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    `varying vec3 w; varying vec2 q; varying float G; void main(){ vec3 v=w-cameraPosition; float px=length(v)*.0011/G, e=abs(fract(q.y/.62)-.5)*.62, seen=smoothstep(.22,.05,length(v)*.0011); vec4 a=texture2D(grain,vec2(q.x*.6,q.y*.6)); vec3 k=mix(hex(116.,104.,94.),hex(160.,146.,130.),a.r)*(.8+.4*a.g); float tie=smoothstep(.13,.10,e)*step(abs(q.x),1.05); k=mix(k,hex(116.,78.,54.),mix(.36,tie,seen)); float r=abs(abs(q.x)-.62); k*=1.-.35*smoothstep(.16,.05,r); k=mix(k,hex(216.,224.,234.),smoothstep(.06+px*.5,.035,r)); gl_FragColor=vec4(fogged(noon(k,vec3(0.,.9,.43)),v),1.);${out} }`);
  const rest=put(strip,`uniform float uFrom; varying vec3 w; void main(){ float d=uFrom+(uX-uFrom)*position.y; w=onpath(d)+across(d)*position.x*wide(d)*.5; w.y+=.3+.0025*d; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,`varying vec3 w; void main(){ vec3 v=w-cameraPosition; vec3 k=noon(hex(244.,238.,226.),vec3(0.,1.,0.)); gl_FragColor=vec4(mix(fogged(k*1.08,v),noon(vec3(.92,.89,.82),vec3(0.,1.,0.)),.35*smoothstep(.05,.6,length(v)/uX)),1.);${out} }`,{ uFrom:from });

  /* ---------- wat er groeit en staat ---------- : [hoek, afstand, grootte, draai]; alles blijft van trap en spoor af */
  const sown=(geo,list,[left,right],colors,cap)=>{ const g=new THREE.InstancedBufferGeometry(); g.index=geo.index; for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); const tint=[], c=new THREE.Color(); list.forEach((_,i)=>tint.push(...c.set(colors(i)).toArray())); g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),4)); g.setAttribute('tint',new THREE.InstancedBufferAttribute(new Float32Array(tint),3)); g.instanceCount=list.length;
    return put(g,`uniform float uCap; attribute vec4 at; attribute vec3 tint; varying vec3 w, n, k; void main(){ vec2 p=vec2(sin(at.x),-cos(at.x))*at.y+vec2(0.,1.); float d=-p.y, o=p.x-swing(clamp(d,0.,uX)), W=wide(max(0.,d)), h=land(p); float ok=(o<-W*2.0-${left.toFixed(1)}-.02*at.y||o>W*.5+${right.toFixed(1)}+.006*at.y||d<-.4)&&h<uX*(uLow+uMore)*uCap*${cap.toFixed(2)}*(.7+.6*fract(at.w*7.7))&&at.y<uX*.9&&(at.y>uX*.4||abs(at.x)>.27||at.z<3.)?1.:0.; float c=cos(at.w), s=sin(at.w); mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c); w=vec3(p.x,h-.02*at.z,p.y)+m*position*at.z*ok; n=m*normal; k=color*tint; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,`varying vec3 w, n, k; void main(){ gl_FragColor=vec4(fogged(noon(k,normalize(n)),w-cameraPosition),1.);${out} }`); };
  const paint=m=>{ m.material.vertexColors=true; m.material.needsUpdate=true; return m; };
  const trees=[]; for (let i=0; trees.length<1000&&i<9000; i++) { const r=34*Math.exp(rnd(i*3+7)**.8*5.0), a=(rnd(i*3+8)-.5)*2.1, x=Math.floor(a*9), y=Math.floor(Math.log(r)*4); if (rnd(x*31+y*17+300)<.5||r<70&&Math.abs(a)<.55) continue; trees.push([a,r,(8+11*rnd(i))*(1+r/5000),rnd(i+5)*6]); }
  // Achter de voet van de trap: pas te zien als de blik achteruit en omhoog gaat.
  for (let i=0; i<46; i++) { const s=i%2?1:-1, z=4+62*rnd(i+70), x=s*(9+z*.16+34*rnd(i+90)); trees.push([Math.atan2(x,-z),Math.hypot(x,z),7+8*rnd(i),i]); }
  paint(sown(shapes.tree,trees,[3,4],i=>['#ffffff','#e4f0d8','#d2e2d4'][i%3],.62));
  paint(sown(shapes.house,[[.36,44,1,-.5],[-.52,66,1.05,.5],[.30,150,1.15,-.4],[-.34,230,1.2,.5],[.46,420,1.4,-.5],[-.2,640,1.5,.4],[.22,1150,2,-.3],[-.40,1900,2.6,.4]],[4,4],()=>'#ffffff',.6));
  const near=(n,seed,lo,span)=>Array.from({ length:n },(_,i)=>[(rnd(i*5+seed)-.5)*2.2,lo*Math.exp(rnd(i*5+seed+1)*span),1,i]);
  paint(sown(shapes.blade,near(2600,11,1.6,3.5).map((q,i)=>[q[0],q[1],.8+1.1*rnd(i+8),q[3]]),[.1,.12],i=>['#ffffff','#e6f2c8','#d4ecb8'][i%3],1)); paint(sown(shapes.flower,near(900,900,2.0,3.2).map((q,i)=>[q[0],q[1],1.0+.8*rnd(i+3),q[3]]),[.2,.2],i=>{ const g=rnd(Math.floor(i/6)+50); return g<.34?'#ffd63c':g<.62?'#ffffff':g<.80?'#f08ab4':'#4a63d8'; },1));

  /* ---------- wagentjes, wolken en kudde ---------- */
  const red=new THREE.ShaderMaterial({ side:2,uniforms:own,vertexColors:true,vertexShader:'varying vec3 w, n, k; void main(){ k=color; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`${GLSL} varying vec3 w, n, k; void main(){ gl_FragColor=vec4(fogged(noon(k,normalize(n)),w-cameraPosition),1.);${out} }` });
  const cars=[0,1,2].map(()=>{ const m=mesh(all,shapes.wagon,red); m.frustumCulled=false; m.matrixAutoUpdate=false; return m; }), base=new THREE.Matrix4(), bend=new THREE.Matrix4();
  const flock=[[17,.30,.7,1.15],[38,.24,2.6,1.35],[74,.2,.4,1.7],[150,-.2,2.9,2.4]].map(q=>{ const m=mesh(all,shapes.kid,red); m.frustumCulled=false; return [m,...q]; });
  const sky={ ...u,unit:{ value:1 },origin:{ value:V() } }, puffs=clouds(all,sky,AIR,Array.from({ length:34 },(_,i)=>{ const f=.42+.62*rnd(i*7+2), z=-3500*f, h=3500*(.26+.36*rnd(i*7+3)), s=i%2?1:-1; if (i>5) { const e=.46+.22*rnd(i*7+2), q=3500*e; return [s*q*(.06+.95*rnd(i+9)),q*(.36+.30*rnd(i+41)),-q*.94,q*(.24+.24*rnd(i*7+5)),i%4]; } // de rest hangt als een kraag om de berg, de top steekt erboven uit
      return [s*(900+2400*rnd(i*7+4)),h+200,z,620*(.7+.7*rnd(i*7+5)),i%4]; }));

  return { all,MOST,
    /* n: aantal treden, l: de logaritme daarvan. Geeft de plek van het oog terug. */
    show(n,l,t,billy) {
      const X=RUN*n, g=clamp((l-2.7)/2.5), low=mix(.34,.40,g), more=mix(-.13,.80,g**.9), L=line(X,low,more), back=g**1.25, eye={ x:mix(.25,7,back),y:mix(2.9,30,back),z:mix(4.2,62,back),up:mix(.13,.45,g),far:X*9 }; own.uLow.value=low; own.uRough.value=mix(.22,1,smooth(.05,.8,g)); own.uEye.value.set(eye.x,eye.z+.8); own.uX.value=X; own.uMore.value=more; own.uFog.value=mix(.16,.46,g); own.uCap.value=mix(1.45,.28,g**.75); steps.instanceCount=Math.min(MOST,Math.ceil(n-1e-6)); rest.visible=n>MOST; from.value=MOST*RUN-2;
      const spot=(d,k)=>{ const p=L.at(Math.floor(d/RUN)*RUN+RUN*.5), top=L.at((Math.floor(d/RUN)+1)*RUN); return p.setX(p.x+L.wide(d)*k).setY(top.y+.004); };
      billy.position.copy(spot(5.4,.12)); billy.rotation.set(0,-.55,0); billy.scale.setScalar(1+.012*Math.sin(t*1.7));
      for (const [m,d,k,a,s] of flock) { m.visible=d<X*.8; m.position.copy(spot(d,k)); m.rotation.y=a+.2*Math.sin(t*.4+d); m.scale.setScalar(s*(1+.012*Math.sin(t*1.7+d))); }
      cars.forEach((m,i)=>{ const f=[.0,.42,.75][i], go=mix(3.5,Math.log(X*.9),clamp(f+.10*Math.sin(t*.10+i*2.1+.6))), d=Math.exp(Math.max(3.4,go)), e=.5+.01*d, p=L.at(d), q=L.at(d+e), o=L.at(d-e), k=L.wide(d)/TRACK, sx=q.x-o.x, sz=q.z-o.z, h=Math.hypot(sx,sz), rise=(q.y-o.y)/h; base.makeRotationY(Math.atan2(sx,sz)); bend.set(1,0,0,0, 0,1,rise-SLOPE,0, 0,0,1,0, 0,0,0,1); base.multiply(bend).scale(new THREE.Vector3(k,k,k)); const nx=-sz/h, nz=sx/h, off=-L.wide(d)*.5-1.75*k; base.setPosition(p.x+nx*off,p.y+.08+.0012*d,p.z+nz*off); m.matrix.copy(base); m.matrixWorldNeedsUpdate=true; });
      sky.unit.value=X/3500; puffs.mesh.geometry.instanceCount=Math.round(mix(5,34,g)); puffs.see(mix(.75,.97,g));
      herd?.forEach((c,i)=>{ const q=[[6.4,-10,.9],[9.6,-17,-2.2],[-12,-17,2.2]][i]; c.visible=!!q; if (q) { c.position.set(q[0],L.cone(q[0],q[1])-.05,q[1]); c.rotation.y=q[2]; } });
      return eye;
    } };
}
