/* Bomen en struiken van twee driehoeken. Elk beeldpunt rekent zelf uit waar de straal de bollen van de kroon en de stam raakt,
   dus ze kloppen van alle kanten, met bladrand, schaduwkant en echte diepte. thin() dunt een geboetseerde huid uit. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';

// leaves: zoveel losse blaadjes per boom, voor kronen dichtbij; dan hebben alle bomen dezelfde kroon.
// spots: [x,y,z,draai,sx,sy,sz]. shrub: drie lage bollen zonder stam. dress: het materiaal met de nevel van het beeld.
export function crowns(parent,spots,dress,{ shrub=false,tone=1,seed=1,leaves=0 }={}) {
  const N=shrub?4:7, T=[], q=new THREE.Quaternion(), M=new THREE.Matrix4(), up=new THREE.Vector3(0,1,0), g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2,2)); g.deleteAttribute('uv'); g.instanceCount=spots.length;
  const rows=[[],[],[]], nr=[]; spots.forEach(([x,y,z,a,sx,sy=sx,sz=sx],i)=>{ M.compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(up,a),new THREE.Vector3(sx,sy,sz)); const e=M.elements; for (let r=0; r<3; r++) rows[r].push(e[r],e[r+4],e[r+8],e[r+12]); nr.push(leaves?seed:(i*.37+seed*1.73)%6.283); });
  rows.forEach((r,i)=>g.setAttribute('rij'+i,new THREE.InstancedBufferAttribute(new Float32Array(r),4))); g.setAttribute('nr',new THREE.InstancedBufferAttribute(new Float32Array(nr),1));
  const [cy,R]=shrub?[.85,2.05]:[3.0,3.9];
  const head=`flat varying vec3 oog; flat varying mat3 draai; varying vec3 naar; varying vec2 zw; flat varying vec3 maat;\n`;
  const vert=`#include <project_vertex>
    { mat4 I=transpose(mat4(rij0,rij1,rij2,vec4(0.,0.,0.,1.))), J=inverse(I); vec3 mid=(I*vec4(0.,${cy.toFixed(2)},0.,1.)).xyz, d=mid-cameraPosition; float far=length(d), big=${R.toFixed(2)}*max(length(rij0.xyz),max(length(rij1.xyz),length(rij2.xyz))); d/=far;
      vec3 r=normalize(cross(d,vec3(0.,1.,.0001))), h=cross(r,d); big*=far/sqrt(max(far*far-big*big,far*far*.02)); vec3 w=mid+(r*position.x+h*position.y)*big; vW=w; oog=(J*vec4(cameraPosition,1.)).xyz; naar=(J*vec4(w,1.)).xyz-oog;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); zw=gl_Position.zw; mvPosition=viewMatrix*vec4(w,1.); vL=position; draai=mat3(I[0].xyz/dot(I[0],I[0]),I[1].xyz/dot(I[1],I[1]),I[2].xyz/dot(I[2],I[2])); maat=vec3(1./(projectionMatrix[1][1]*400.*length(rij1.xyz)),nr,projectionMatrix[3][2]); }`;
  const ball=`vec4 bol(int i, float nr) { if (i==0) return vec4(0.,${shrub?'.9,0.,1.':'4.2,0.,1.62'}); float k=float(i), a=k*2.4+nr*1.7, e=.5+.5*sin(k*5.1+nr*2.3), f=.5+.5*sin(k*3.7+nr*4.1+1.);
    ${shrub?'return i==1?vec4(.72,.72,.12,.78):i==2?vec4(-.72,.78,-.12,.82):vec4(.4*(e-.5),1.25,.5*(f-.5),.72);':'float y=2.9+2.5*e, s=1.6*(1.-abs(y-4.)/4.2); return vec4(sin(a)*s,y,cos(a)*s,.1+1.02+.5*f);'} }\n`;
  const frag=`{ vec3 rd=naar; float L=length(rd), best=1e9, cov=0., px=length(vW-cameraPosition)*maat.x, soort=maat.y; rd/=L; vec3 P=vec3(0.), Q=vec3(0.,1.,0.); float leaf=1., bark=0., low=0.;
      for (int i=0; i<${N}; i++) { vec4 b=bol(i,soort); vec3 o=b.xyz-oog; float tc=dot(o,rd); vec3 q=oog+rd*tc-b.xyz; float d=length(q); if (d>b.w||tc<0.) continue;
        vec3 at=oog+rd*(tc-sqrt(max(0.,b.w*b.w-d*d))); vec2 v=at.xz*.62+at.y*vec2(.43,-.33)+soort*.137; float lod=max(0.,log2(px*256.*1.3)), n=textureLod(uGrit,v*1.5,lod).b, big=textureLod(uGrit,v*.36,lod).r, mid=textureLod(uGrit,v*.9+.3,lod).g; float r=b.w*min(1.,.55+.50*smoothstep(.2,.8,big)+.26*smoothstep(.25,.75,mid)+.05*n);
        float c=clamp((r-d)/px+.5,0.,1.); if (c<=0.) continue; cov=max(cov,c); float t=tc-sqrt(max(0.,r*r-d*d)); if (t<best) { best=t; P=oog+rd*t; Q=(P-b.xyz)/b.w; leaf=n; low=big*.6+mid*.4; } }
      ${shrub?'':`{ float bend=.10*sin(oog.y+soort); vec2 e=oog.xz-vec2(bend,0.), f=rd.xz; float A=dot(f,f), B=dot(e,f), D=B*B-A*(dot(e,e)-.050); if (D>0.) { float t=(-B-sqrt(D))/A; vec3 p=oog+rd*t; if (p.y>-.1&&p.y<3.6&&t<best&&t>0.) { best=t; P=p; Q=vec3(p.x-bend,0.,p.z)*4.; bark=1.; cov=1.; } } }`}
      if (cov<=.02||P.y<${shrub?'.10':'-.2'}) discard; diffuseColor.a=cov;
      float edge=smoothstep(.02,.32,leaf); vec3 cell=vec3(textureLod(uGrit,P.xz*.9+P.y*vec2(.7,.5),max(0.,log2(px*230.))).a,textureLod(uGrit,P.xy*1.9+P.z,max(0.,log2(px*480.))).a,0.); float g=cell.x*.6+cell.y*.4, deep=smoothstep(-.9,.9,Q.y);
      vec3 loof=vec3(.105,.215,.036)*${tone.toFixed(2)}*(.42+.72*deep)*(.50+.62*edge)*(.30+1.45*low)*(.55+1.8*g*g); loof=mix(loof,loof*vec3(1.55,1.42,.95),smoothstep(.55,.62,textureLod(uGrit,P.xz*1.7+P.y*vec2(1.3,.8)+.4,max(0.,log2(px*430.))).g)*edge*.8);
      diffuseColor.rgb=mix(loof,vec3(.155,.085,.046)*(.6+.8*g),bark); bolN=normalize(normalize(draai*Q)+vec3(0.,bark>.5?0.:.34,0.)+(vec3(cell.x,leaf,cell.y)-.5)*.35*(1.-bark));
      float s=best/L; raak=cameraPosition+(vW-cameraPosition)*s; float zc=zw.x*s+maat.z*(1.-s); gl_FragDepth=clamp(.5+.5*zc/(zw.y*s),0.,1.); }`;
  const m=dress({ key:'kroon'+(shrub?'s':'b')+tone,options:{ vertexColors:false,roughness:1,alphaToCoverage:true },glsl:frag }), old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='attribute vec4 rij0, rij1, rij2; attribute float nr;\n'+head+s.vertexShader.replace(/#include <project_vertex>[\s\S]*?vL=position; }/,()=>vert);
    s.fragmentShader='vec3 bolN, raak;\n'+head+ball+s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(bolN,0.)).xyz);'); s.fragmentShader=s.fragmentShader.replace('haze(outgoingLight,vW)','haze(outgoingLight,raak)'); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; parent.add(mesh);
  if (leaves) { const pos=[], nor=[], col=[], V=(...a)=>new THREE.Vector3(...a), nr=seed; for (let i=0; i<leaves; i++) { const k=i%N, a=k*2.4+nr*1.7, y=2.9+2.5*(.5+.5*Math.sin(k*5.1+nr*2.3)), s=1.6*(1-Math.abs(y-4)/4.2), c=k?V(Math.sin(a)*s,y,Math.cos(a)*s):V(0,4.2,0), r=k?1.12+.5*(.5+.5*Math.sin(k*3.7+nr*4.1+1)):1.62, h=1-1.8*rnd(i*3+seed), e=rnd(i*5+seed)*6.283, w=Math.sqrt(1-h*h), v=V(Math.sin(e)*w,h,Math.cos(e)*w), A=V(rnd(i+1)-.5,rnd(i+2)-.5,rnd(i+4)-.5).cross(v).normalize(), B=v.clone().cross(A).addScaledVector(v,.7*rnd(i+5)-.1).normalize(), L=.20*(.7+.6*rnd(i+8)), g=(.55+.55*Math.max(0,h+.3))*(.8+.5*rnd(i+6)); c.addScaledVector(v,r*(.93+.14*rnd(i+3)));
    for (const [x,z] of [[-1,0],[0,-.55],[1,0],[-1,0],[1,0],[0,.55]]) { pos.push(...c.clone().addScaledVector(A,x*L).addScaledVector(B,z*L)); nor.push(v.x*.8,v.y*.8+.35,v.z*.8); col.push(.125*g*(rnd(i+9)<.2?1.4:1),.25*g,.042*g); } }
    const b=new THREE.BufferGeometry(); for (const [k,d] of [['position',pos],['normal',nor],['color',col]]) b.setAttribute(k,new THREE.Float32BufferAttribute(d,3)); const L=new THREE.InstancedMesh(b,dress({ key:'los',leafy:true,options:{ roughness:1,side:2 } }),spots.length); spots.forEach(([x,y,z,a,sx,sy=sx,sz=sx],i)=>L.setMatrixAt(i,M.compose(V(x,y,z),q.setFromAxisAngle(up,a),V(sx,sy,sz)))); L.frustumCulled=false; parent.add(L); }
  return mesh;
}

// Voegt punten per vakje samen. Alleen de grootste huid; losse ogen, snorharen en neuzen blijven zoals ze zijn.
export function thin(geo,cell) {
  const P=geo.attributes.position, n=P.count, I=geo.index.array, up=Int32Array.from({ length:n },(_,i)=>i), top=i=>{ while (up[i]!==i) i=up[i]=up[up[i]]; return i; };
  for (let i=0; i<I.length; i+=3) { const a=top(I[i]); up[top(I[i+1])]=a; up[top(I[i+2])]=top(a); }
  const size=new Int32Array(n); let main=0; for (let i=0; i<n; i++) { const t=top(i); if (++size[t]>size[main]) main=t; }
  const names=['position','normal','color','aGloss'].filter(k=>geo.attributes[k]), sums=names.map(()=>[]), count=[], cells=new Map(), to=new Int32Array(n);
  for (let i=0; i<n; i++) { let k=i; if (top(i)===main) { const key=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.floor(v/cell)).join(); k=cells.get(key); if (k===undefined) cells.set(key,k=count.length); } else k=count.length;
    if (k===count.length) { count.push(0); names.forEach((a,q)=>{ for (let j=0; j<geo.attributes[a].itemSize; j++) sums[q].push(0); }); } count[k]++; to[i]=k; names.forEach((a,q)=>{ const A=geo.attributes[a], s=A.itemSize; for (let j=0; j<s; j++) sums[q][k*s+j]+=A.array[i*s+j]; }); }
  const out=new THREE.BufferGeometry(), idx=[]; names.forEach((a,q)=>{ const s=geo.attributes[a].itemSize, v=Float32Array.from(sums[q],(x,i)=>x/count[i/s|0]); out.setAttribute(a,new THREE.BufferAttribute(v,s)); });
  const N=out.attributes.normal; for (let i=0; i<N.count; i++) { const l=Math.hypot(N.getX(i),N.getY(i),N.getZ(i))||1; N.setXYZ(i,N.getX(i)/l,N.getY(i)/l,N.getZ(i)/l); }
  for (let i=0; i<I.length; i+=3) { const [a,b,c]=[to[I[i]],to[I[i+1]],to[I[i+2]]]; if (a!==b&&b!==c&&a!==c) idx.push(a,b,c); } out.setIndex(idx); return out;
}