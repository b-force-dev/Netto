/* Een brede rivier door een oude stad in het blauwe uur. Eén eenheid is tien meter; het water ligt op nul en loopt langs x,
   de overkant begint bij FAR (-z), de kant van de kijker bij NEAR. Het water is een echte spiegel. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, orb } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { AIR, paint } from './gulf.js';
import { tau } from './kit.js';

export const FAR=-16, NEAR=48, QUAY=.75;
const still=(parent,m,order)=>{ m.frustumCulled=false; if (order) m.renderOrder=order; parent.add(m); return m; };

/* ---------- huizen ---------- */
function blocks(parent,u) {
  const rows=[], add=(x,z,w,h,d,seed,lit,tone,crown=0,y=QUAY)=>rows.push([x,y,z,w,h,d,seed,lit,tone,crown]);
  // Langs de kade een deftige rij, daarachter de stad, en twee groepen torens in de verte.
  for (let x=-420,i=0; x<420; i++) { const w=2.6+3.6*rnd(i*3+1), h=1.9+1.7*rnd(i*5+2); if (!(x>-34&&x<-9)&&!(x<-70&&x>-82)) { add(x+w/2,-22.5-rnd(i),w-.12,h,3.4,rnd(i*7),.30+.3*rnd(i+3),rnd(i*9)*.5); if (rnd(i+8)<.6) add(x+w/2,-22.7-rnd(i),w*.72,.55,2.2,rnd(i*7+1),.2,.3,0,QUAY+h); } x+=w; }
  for (let i=0; i<4200&&rows.length<2300; i++) { const q=rnd(i*3+2), z=-28-330*q**1.5, x=(rnd(i*5+3)-.5)*(260+900*q), far=1+1.2*q; if (Math.hypot(x+6,z+62)<13) continue; add(x,z,(1.6+2.6*rnd(i+1))*far,(1.0+2.2*rnd(i+2)**1.4+(rnd(i+4)>.96?4:0))*(1+.5*q),(1.6+2.2*rnd(i+5))*far,rnd(i*11),.22+.3*rnd(i+6),rnd(i+7)*.6); }
  const tower=(x,z,h,i)=>{ const w=2.4+2*rnd(i+1), d=2.4+2*rnd(i+2), s=rnd(i*7), tone=rnd(i+5)<.7?.8:.3; if (rnd(i+3)<.5) { const a=h*(.6+.25*rnd(i+4)); add(x,z,w,a,d,s,.45,tone); add(x,z,w*.7,h-a,d*.7,s,.45,tone,1,QUAY+a); } else add(x,z,w,h,d,s,.45,tone,1); };
  for (let i=0; i<26; i++) tower(-128+58*rnd(i*3+7),-128-52*rnd(i*5+7),9+17*rnd(i*7+7)**1.6,i); for (let i=0; i<22; i++) tower(20+70*rnd(i*3+70),-150-60*rnd(i*5+70),8+15*rnd(i*7+70)**1.5,i+60);
  // Aan de kant van de kijker alleen lage daken.
  for (let i=0; i<520; i++) { const q=rnd(i*3+901); add((rnd(i*5+902)-.5)*(180+500*q),NEAR+5+260*q,2+3*rnd(i+903),.8+1.3*rnd(i+904),2+3*rnd(i+905),rnd(i*11+3),.3,rnd(i+906)*.5); }
  const base=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), g=new THREE.InstancedBufferGeometry(); g.index=base.index; g.attributes.position=base.attributes.position; g.attributes.normal=base.attributes.normal; g.instanceCount=rows.length;
  for (const [name,from,n] of [['at',0,3],['size',3,3],['kind',6,4]]) { const a=new Float32Array(rows.length*n); rows.forEach((r,i)=>{ for (let k=0; k<n; k++) a[i*n+k]=r[from+k]; }); g.setAttribute(name,new THREE.InstancedBufferAttribute(a,n)); }
  return still(parent,new THREE.Mesh(g,paint(u,`attribute vec3 at, size; attribute vec4 kind; varying vec2 q, e; varying vec3 n, p, s; varying vec4 k; varying float face;
    void main(){ vec3 o=position*size; n=normal; p=at+o; face=normal.x*3.+normal.z*5.; q=vec2((abs(normal.x)>.5?o.z:o.x)/.27,o.y/.36); e=(.5-abs(position.xz))*size.xz; s=vec3(size.x,size.y,at.y); k=kind; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  `varying vec2 q, e; varying vec3 n, p, s; varying vec4 k; varying float face;
    void main(){ vec3 v=normalize(p-cameraPosition), c; float seed=k.x*91.7, r=fract(seed*3.1), glass=step(.7,k.z); vec3 stone=mix(mix(hex(190.,172.,150.),hex(222.,208.,186.),r),hex(150.,92.,74.),step(.38,k.z)*(1.-glass)); stone=mix(stone,hex(80.,104.,146.),glass);
      if (n.y>.5) { float d=min(e.x,e.y); c=mix(hex(78.,84.,104.),stone,smoothstep(.12,.08,d)*.6)*dusk(vec3(0.,1.,0.))*2.4+vec3(1.,.6,.3)*.012; }
      else { vec3 up=dusk(vec3(n.x,.35,n.z)); c=stone*up*mix(.50,.22,glass)+dusk(reflect(v,n))*glass*.40; vec4 L=panes(q*vec2(r<.4?1.:.8,1.),seed+floor(face+.5),k.y*.72); c*=1.-.4*L.a*(1.-glass); c+=L.rgb*mix(.80,.50,smoothstep(40.,160.,distance(p,cameraPosition)));
        float band=fract(q.y*.333); c*=1.-.25*smoothstep(.06,.0,band)*(1.-smoothstep(.1,.5,fwidth(q.y))); c+=stone*vec3(1.,.55,.24)*.62*exp(-(p.y-${QUAY})/.7); c+=mix(vec3(1.,.74,.42),vec3(.6,.8,1.),step(.5,fract(seed*5.3)))*k.w*.7*exp(-(s.y+s.z-p.y)*2.4); }
      gl_FragColor=vec4(haze(c,p),1.); }`)));
}

/* ---------- torens, koepel en brug ---------- : glans = licht dat zelf schijnt */
const sights=()=>bake((g,{ box,disc,ball,lathe,mesh,rod })=>{
  const S='#c9a877', D='#9c7c56', R='#46505e', L='#ffe2a0', lamp=(c,...a)=>shine(box(g,c,...a),1), y0=QUAY;
  // Klokkentoren met een lange hal ernaast.
  const X=-26.5, Z=-21.5; box(g,S,X,y0+3.1,Z,1.12,6.2,1.12); for (const s of [-1,1]) for (const t of [-1,1]) box(g,D,X+s*.55,y0+3.3,Z+t*.55,.20,6.9,.20); for (let i=0; i<4; i++) for (const s of [-.3,-.1,.1,.3]) box(g,D,X+s,y0+.9+i*1.45,Z+.57,.05,1.15,.03);
  box(g,D,X,y0+6.28,Z,1.42,.16,1.42); box(g,S,X,y0+7.0,Z,1.30,1.35,1.30); for (const [dx,dz,ry] of [[0,.665,0],[.665,0,Math.PI/2]]) { const f=disc(g,'#fff0c4',X+dx,y0+7.0,Z+dz,.50,.03,.50,36); f.rotation.set(Math.PI/2,0,ry?Math.PI/2:0); if (ry) f.rotation.set(0,0,Math.PI/2); shine(f,1); if (!ry) { rod(g,'#2a2220',[X,y0+7.0,Z+.70],[X-.16,y0+7.28,Z+.70],.026); rod(g,'#2a2220',[X,y0+7.0,Z+.70],[X+.30,y0+7.14,Z+.70],.018); } else { rod(g,'#2a2220',[X+.70,y0+7.0,Z],[X+.70,y0+7.28,Z+.16],.026); rod(g,'#2a2220',[X+.70,y0+7.0,Z],[X+.70,y0+7.14,Z-.30],.018); } }
  box(g,D,X,y0+7.76,Z,1.50,.16,1.50); lamp(L,X,y0+8.12,Z,.86,.52,.86); for (const s of [-.45,-.15,.15,.45]) for (const t of [-.45,.45]) { box(g,D,X+s,y0+8.1,Z+t,.08,.56,.08); box(g,D,X+t,y0+8.1,Z+s,.08,.56,.08); } mesh(g,new THREE.CylinderGeometry(.28,.98,.75,4,1).rotateY(Math.PI/4).translate(X,y0+8.76,Z),R); mesh(g,new THREE.CylinderGeometry(.01,.30,1.6,4,1).rotateY(Math.PI/4).translate(X,y0+9.93,Z),R);
  for (let i=0; i<17; i++) { const x=X+1.5+i*.93; box(g,S,x,y0+1.05,Z,.90,2.1,2.4); box(g,D,x-.46,y0+1.25,Z+1.22,.13,2.7,.13); mesh(g,new THREE.ConeGeometry(.09,.4,4).translate(x-.46,y0+2.8,Z+1.22),D); for (const y of [.62,1.42]) lamp(i%3===1?'#8f6f45':L,x,y0+y,Z+1.205,.30,.46,.02); } box(g,R,X+8.9,y0+2.25,Z,15.6,.34,1.7);
  // Koepelkerk verderop.
  const K=[-6,-62]; box(g,S,K[0],y0+1.6,K[1],9,3.2,5); for (const s of [-1,1]) { box(g,S,K[0]+s*3.7,y0+2.8,K[1]+2.2,1.3,5.6,1.3); mesh(g,new THREE.ConeGeometry(.75,1.7,8).translate(K[0]+s*3.7,y0+6.4,K[1]+2.2),R); } const dome=lathe(g,'#8fa0ae',[[2.7,0],[2.7,.3],[2.6,1.0],[2.25,2.0],[1.6,2.9],[.8,3.45],[.42,3.55],[.42,4.4],[.2,4.7],[.02,5.8]],36); dome.position.set(K[0],y0+6.1,K[1]); disc(g,S,K[0],y0+4.6,K[1],2.75,3.0,2.75,36); for (let i=0; i<24; i++) { const a=i/24*tau; box(g,D,K[0]+Math.sin(a)*2.95,y0+4.7,K[1]+Math.cos(a)*2.95,.2,2.5,.2); }
  // Een lage boogbrug, ver naar links.
  const B=-76; for (let i=0; i<8; i++) { const z=FAR+4+i*8; box(g,D,B,.55,z,2.6,1.1,1.0); for (let k=0; k<9; k++) { const a=(k+.5)/9, y=1.0+1.0*Math.sin(a*Math.PI)**.6; if (i<7) box(g,S,B,(y+2.15)/2+.1,z+a*8,2.2,2.2-y,.92); } } box(g,S,B,2.32,(FAR+NEAR)/2,2.7,.28,NEAR-FAR+6); for (let i=0; i<30; i++) for (const s of [-1.2,1.2]) shine(ball(g,'#ffd694',B+s,3.05,FAR+1+i*2.15,.11,.11,.11),1);
});
const tree=()=>join([[orb(0,.25,0,.075,.6,.075,undefined,6),'#6a5444'],...Array.from({ length:13 },(_,i)=>{ const a=i*2.4, r=i?.22+.030*i:0; return [orb(Math.sin(a)*r,.72+.62*rnd(i+3)*(1.15-r),Math.cos(a)*r,.30+.08*rnd(i),.25,.30+.08*rnd(i+1),undefined,8),['#3f5a48','#4c6a50','#36503f'][i%3]]; })]);

export function town(parent,scene,u) {
  const all=new THREE.Group(); parent.add(all);
  const land=[]; for (const [a,b] of [[-9000,FAR],[NEAR,9000]]) land.push(still(all,new THREE.Mesh(new THREE.PlaneGeometry(24000,b-a).rotateX(-Math.PI/2).translate(0,QUAY,(a+b)/2),paint(u,'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    `varying vec3 p; void main(){ vec2 q=p.xz; float px=length(fwidth(q)), t=length(p-cameraPosition); vec3 a=texture2D(uGrit,q*.013).rgb, b=texture2D(uGrit,q*.11).rgb; vec3 c=mix(hex(66.,70.,92.),hex(58.,82.,72.),smoothstep(.5,.62,a.r))*(.7+.6*b.g)*dusk(vec3(0.,1.,0.))*2.; vec2 g=q*mat2(.96,-.28,.28,.96)/9., l=abs(fract(g)-.5), w=fwidth(g)*.8; float road=max(smoothstep(.05+w.x,.02,.5-l.x)/(1.+w.x*12.),smoothstep(.05+w.y,.02,.5-l.y)/(1.+w.y*12.));
      c+=vec3(1.,.55,.23)*(road*(.08+.6*smoothstep(.40,.62,a.r))+.05*a.g); c+=panes(q*1.5,3.,.16).rgb*.45*smoothstep(.15,.6,px); gl_FragColor=vec4(haze(c,p),1.); }`)),-2));
  // De kademuur, met lantaarns en hun lichtplekken.
  const quay=still(all,new THREE.Mesh(new THREE.PlaneGeometry(2400,QUAY+.22).translate(0,(QUAY+.22)/2,FAR),paint(u,'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    `varying vec3 p; void main(){ float x=p.x/2.6, f=(fract(x)-.5)*2.6, row=floor(p.y/.14), fine=1.-smoothstep(.02,.12,fwidth(p.y)); vec2 b=vec2(p.x/.42+.5*mod(row,2.),p.y/.14), k=abs(fract(b)-.5); vec3 g=texture2D(uGrit,p.xy*vec2(.2,.5)).rgb; vec3 s=mix(hex(140.,126.,116.),hex(188.,172.,152.),g.r)*(1.-.35*smoothstep(.40,.5,max(k.x,k.y))*fine); s*=mix(vec3(.30,.36,.32),vec3(1.),smoothstep(.05,.30,p.y+.1*g.g)); s*=1.+.25*step(${(QUAY).toFixed(2)},p.y); vec3 c=s*(dusk(vec3(0.,.4,1.))*.75+vec3(1.,.62,.30)*(.07+.95*exp(-f*f*2.2-pow((p.y-.95)*1.4,2.)))); gl_FragColor=vec4(haze(c,p),1.); }`)));
  const homes=blocks(all,u);
  const solid=(key,inst)=>new THREE.ShaderMaterial({ uniforms:u,vertexColors:true,vertexShader:`attribute float aGloss; varying vec3 c, n, p; varying float k, up; void main(){ c=color; k=aGloss; vec4 o=vec4(position,1.); n=normal;\n#ifdef USE_INSTANCING\n o=instanceMatrix*o; n=mat3(instanceMatrix)*n;\n#endif\n p=o.xyz; up=p.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader:`${AIR} varying vec3 c, n, p; varying float k, up; void main(){ vec3 N=normalize(n), g=texture2D(uGrit,p.xy*.7+p.z*.5).rga, s; ${inst?`s=c*(dusk(vec3(N.x,.3+.7*max(N.y,0.),N.z))*1.5+vec3(1.,.62,.28)*.55*max(0.,-N.y*.6+.5)*exp(-(up-1.2)*1.2)); vec3 id=floor(p*8.5); float r=fract(sin(dot(id,vec3(12.98,78.23,37.7)))*43758.5), d=length(fract(p*8.5)-.5); s+=vec3(.36,.62,1.)*step(.84,r)*smoothstep(.42,.05,d)*1.5*step(1.25,up);`
      :`s=c*(.8+.4*g.x)*(dusk(vec3(N.x,.25+.6*max(N.y,0.),N.z))*.75+vec3(1.,.66,.32)*(.62*max(0.,N.z*.6+N.x*.35+.15)+.04)*(1.-.55*smoothstep(1.,11.,up))); s=mix(s,c*1.35,step(.5,k));`} gl_FragColor=vec4(haze(s,p),1.);\n#include <colorspace_fragment>\n}` });
  still(all,new THREE.Mesh(sights(),solid('zicht',false)));
  const spots=[]; for (let i=0; i<96; i++) { const x=-150+i*2.6+1.3+.5*(rnd(i)-.5); if (x<-73&&x>-80) continue; spots.push([x,FAR-1.7-.4*rnd(i+4),.95+.4*rnd(i+2)]); } const O=new THREE.Object3D(), wood=new THREE.InstancedMesh(tree(),solid('boom',true),spots.length); spots.forEach(([x,z,s],i)=>{ O.position.set(x,QUAY,z); O.rotation.y=i*2.4; O.scale.set(s,s*1.15,s); O.updateMatrix(); wood.setMatrixAt(i,O.matrix); }); still(all,wood);
  const at=[]; for (let i=-170; i<170; i++) at.push((i+.5)*2.6,QUAY+.62,FAR+.02); const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(at,3)); still(all,new THREE.Points(lg,paint(u,'varying vec3 p; varying float D; void main(){ p=position; vec4 m=viewMatrix*vec4(p,1.); D=-m.z; gl_PointSize=clamp(1900./D,3.,64.); gl_Position=projectionMatrix*m; }','varying vec3 p; varying float D; void main(){ float r=length(gl_PointCoord-.5)*2., k=max(0.,1.-r); vec3 c=vec3(1.,.72,.38)*(k*k*k*.75+1.6*smoothstep(.20,.08,r))*exp(-max(0.,D-20.)/320.); gl_FragColor=vec4(c,1.); }',{ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })),4);
  const water=river(all,scene,u); water.userData.away.push(...land,water); return { all,water,homes };
}

/* ---------- de rivier ---------- : de lichten worden lange banen op de rimpels */
function river(parent,scene,u) {
  const target=new THREE.WebGLRenderTarget(512,512,{ type:THREE.HalfFloatType,samples:4 }), eye=new THREE.PerspectiveCamera(), place=new THREE.Matrix4();
  const m=still(parent,new THREE.Mesh(new THREE.PlaneGeometry(2400,NEAR-FAR).rotateX(-Math.PI/2).translate(0,0,(NEAR+FAR)/2),paint(u,'uniform mat4 place; varying vec3 p; varying vec4 g; void main(){ p=position; g=place*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    `varying vec3 p; varying vec4 g; uniform sampler2D glass; void main(){ vec3 v=p-cameraPosition; float t=length(v); v/=t; float calm=1./(1.+t*.012), S=1./(1.+max(0.,cameraPosition.y-6.)*.05); vec2 a=texture2D(uGrit,p.xz*vec2(.06,.17)*S+uTime*vec2(.006,.010)).rg-.5, b=texture2D(uGrit,p.xz*vec2(.31,.83)*S-uTime*vec2(.012,.021)).rg-.5, d=texture2D(uGrit,p.xz*vec2(1.3,3.1)*S+uTime*vec2(.02,-.03)).rg-.5; vec2 n=a*.55+b*.55*calm+d*.35*calm*calm;
      vec2 uv=g.xy/g.w; vec3 r=vec3(0.); float sum=0.; for (int i=0; i<7; i++) { float k=(float(i)-3.)/3., w=exp(-k*k*1.6); r+=texture2D(glass,clamp(uv+vec2(n.x*.020*(1.+.5*k),n.y*.075+k*.026*(.5+n.x*1.6)),.002,.998)).rgb*w; sum+=w; } r/=sum;
      float F=.34+.66*pow(1.-clamp(-v.y,0.,1.),2.6); vec3 c=mix(hex(12.,38.,84.)*(.75+.9*n.y+.3),r,F); c*=1.+.35*n.y; gl_FragColor=vec4(haze(c,p),1.); }`,{ uniforms:{ glass:{ value:target.texture },place:{ value:place } } })),-1);
  const pos=V(), look=V(), rot=new THREE.Matrix4(), size=new THREE.Vector2(), vp=new THREE.Vector4(), sc=new THREE.Vector4(); let busy=false;
  m.onBeforeRender=(r,s,cam)=>{ if (busy) return; busy=true; r.getDrawingBufferSize(size); const f=Math.min(1,900/Math.max(size.x,size.y)); target.setSize(Math.max(8,Math.round(size.x*f)),Math.max(8,Math.round(size.y*f)));
    rot.extractRotation(cam.matrixWorld); pos.setFromMatrixPosition(cam.matrixWorld); look.set(0,0,-1).applyMatrix4(rot).add(pos); eye.position.set(pos.x,-pos.y,pos.z); eye.up.set(0,1,0).applyMatrix4(rot); eye.up.y*=-1; eye.up.negate(); eye.lookAt(look.x,-look.y,look.z); eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse); place.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const old=r.getRenderTarget(), before=scene.onBeforeRender, away=m.userData.away.filter(o=>o.visible), auto=r.shadowMap.autoUpdate, on=r.getScissorTest(); r.getViewport(vp); r.getScissor(sc); scene.onBeforeRender=()=>{}; for (const o of away) o.visible=false; r.shadowMap.autoUpdate=false; r.setRenderTarget(target); r.setScissorTest(false); r.clear(); r.render(scene,eye); r.setRenderTarget(old); r.setViewport(vp); r.setScissor(sc); r.setScissorTest(on); r.shadowMap.autoUpdate=auto; for (const o of away) o.visible=true; scene.onBeforeRender=before; busy=false; };
  m.userData.away=[]; return m;
}
