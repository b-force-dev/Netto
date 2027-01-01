/* Verre bomen als platte kaartjes. Een echte boomvorm wordt één keer van opzij overgetekend: kleur, dekking, stand van het blad en diepte.
   Daarna kost elke boom twee driehoeken, en vangt hij nog steeds licht alsof hij rond is. De kaartjes draaien om hun as naar de kijker. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

export function draw(geos,wide,high,turns) {
  let W=0, Y0=1e9, Y1=-1e9; for (const g of geos) { const P=g.attributes.position; for (let i=0; i<P.count; i++) { W=Math.max(W,Math.hypot(P.getX(i),P.getZ(i))); Y0=Math.min(Y0,P.getY(i)); Y1=Math.max(Y1,P.getY(i)); } }
  W*=1.03; const H=(Y1-Y0)*1.03, poses=Array.isArray(turns)?turns:null, T=poses?.length??turns, N=geos.length*T, full=wide*N, map=new Uint8Array(full*high*4), form=new Uint8Array(full*high*4), deep=new Float32Array(full*high).fill(-1e9); let R=0, G=0, B=0, M=0;
  geos.forEach((g,k)=>{ const P=g.attributes.position.array, O=g.attributes.normal.array, C=g.attributes.color.array, I=g.index?.array, n=I?I.length:P.length/3;
    for (let t=0; t<T; t++) { const a=poses?poses[t]:t/turns*tau+k, c=Math.cos(a), s=Math.sin(a), left=(k*T+t)*wide, X=[0,0,0], Y=[0,0,0], Z=[0,0,0], v=[0,0,0];
      for (let f=0; f<n; f+=3) {
        for (let q=0; q<3; q++) { const i=v[q]=(I?I[f+q]:f+q)*3; X[q]=((P[i]*c+P[i+2]*s)/W*.5+.5)*wide; Y[q]=(P[i+1]-Y0)/H*high; Z[q]=P[i+2]*c-P[i]*s; }
        const area=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]); if (Math.abs(area)<1e-6) continue;
        const x0=Math.max(1,Math.floor(Math.min(...X))), x1=Math.min(wide-2,Math.ceil(Math.max(...X))), y0=Math.max(0,Math.floor(Math.min(...Y))), y1=Math.min(high-2,Math.ceil(Math.max(...Y)));
        for (let y=y0; y<=y1; y++) for (let x=x0; x<=x1; x++) { const px=x+.5, py=y+.5, u=((X[1]-px)*(Y[2]-py)-(X[2]-px)*(Y[1]-py))/area, w=((X[2]-px)*(Y[0]-py)-(X[0]-px)*(Y[2]-py))/area, o=1-u-w; if (u<0||w<0||o<0) continue;
          const z=u*Z[0]+w*Z[1]+o*Z[2], at=y*full+left+x; if (z<=deep[at]) continue; deep[at]=z; const j=at*4, mix=e=>u*C[v[0]+e]+w*C[v[1]+e]+o*C[v[2]+e], nor=e=>u*O[v[0]+e]+w*O[v[1]+e]+o*O[v[2]+e]; let nx=nor(0), ny=nor(1), nz=nor(2); [nx,nz]=[nx*c+nz*s,nz*c-nx*s]; const l=1/(Math.hypot(nx,ny,nz)||1);
          const r=mix(0), gr=mix(1), b=mix(2); map[j]=255*Math.sqrt(Math.min(1,r)); map[j+1]=255*Math.sqrt(Math.min(1,gr)); map[j+2]=255*Math.sqrt(Math.min(1,b)); map[j+3]=255; form[j]=127.5+127.5*nx*l; form[j+1]=127.5+127.5*ny*l; form[j+2]=127.5+127.5*nz*l; form[j+3]=127.5+127.5*Math.max(-1,Math.min(1,z/W)); }
      } } });
  // Buiten de boom de gemiddelde bladkleur, zodat de rand geen zwart zoompje krijgt.
  for (let i=0; i<map.length; i+=4) if (map[i+3]) { R+=map[i]; G+=map[i+1]; B+=map[i+2]; M++; } for (let i=0; i<map.length; i+=4) if (!map[i+3]) { map[i]=R/M; map[i+1]=G/M; map[i+2]=B/M; form[i]=form[i+1]=127; form[i+2]=230; form[i+3]=127; }
  const sheet=d=>{ const t=new THREE.DataTexture(d,full,high,THREE.RGBAFormat); t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; };
  return { map:sheet(map),form:sheet(form),W,H,Y0,N };
}

/* list: [x,y,z,dikte,hoogte,loting,kleur?]. vertex, colour en shape zijn stukjes shader die de scène zelf toevoegt; vL is de plek van het blad in de wereld. */
export function grove(parent,geos,list,{ wide=128,high=160,turns=2,roughness=.95,uniforms={},vertex='',head='',colour='',shape='' }={}) {
  const a=draw(geos,wide,high,turns), g=new THREE.InstancedBufferGeometry(), n=list.length, at=new Float32Array(n*3), size=new Float32Array(n*3), tint=new Float32Array(n*3).fill(1);
  list.forEach(([x,y,z,s,h,r,c],i)=>{ at.set([x,y,z],i*3); size.set([rnd(r*917+i)<.5?-s:s,h,Math.floor(rnd(r*331+i*1.7)*a.N)],i*3); if (c) tint.set(c,i*3); });
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)); g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3)); g.setIndex([0,1,2,0,2,3]);
  for (const [k,v] of [['aAt',at],['aSize',size],['aTint',tint]]) g.setAttribute(k,new THREE.InstancedBufferAttribute(v,3)); g.instanceCount=n;
  const m=new THREE.MeshStandardMaterial({ roughness,side:THREE.DoubleSide,alphaTest:.5,alphaToCoverage:true });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uLeafMap:{ value:a.map },uLeafForm:{ value:a.form } },uniforms);
    s.vertexShader=`attribute vec3 aAt, aSize, aTint; varying vec3 vT, vL, vTint, vRight; varying vec2 vUvw; ${head}\n`+s.vertexShader.replace('#include <begin_vertex>',`vec2 to=normalize(cameraPosition.xz-aAt.xz); vRight=vec3(to.y,0.,-to.x); vT=vec3(sign(aSize.x),abs(aSize.x)*${a.W.toFixed(4)},0.); vTint=aTint; vUvw=vec2((aSize.z+.5+.5*position.x*vT.x)/${a.N}.,position.y);
      vec3 transformed=aAt+vRight*position.x*vT.y+vec3(0.,(${a.Y0.toFixed(4)}+position.y*${a.H.toFixed(4)})*aSize.y,0.); vL=transformed; ${vertex}`);
    s.fragmentShader=`uniform sampler2D uLeafMap, uLeafForm; varying vec3 vT, vL, vTint, vRight; varying vec2 vUvw; ${head}\n`+s.fragmentShader.replace('#include <color_fragment>',`vec4 leafQ=texture2D(uLeafMap,vUvw), leafN=texture2D(uLeafForm,vUvw); vec3 leafTo=vec3(-vRight.z,0.,vRight.x), leafAt=vL+leafTo*(leafN.a*2.-1.)*vT.y; diffuseColor.rgb*=leafQ.rgb*leafQ.rgb*vTint; diffuseColor.a=leafQ.a; ${colour}`)
      .replace('#include <normal_fragment_maps>',`{ vec3 q=leafN.xyz*2.-1.; normal=normalize((viewMatrix*vec4(vRight*q.x*vT.x+vec3(0.,q.y,0.)+leafTo*q.z,0.)).xyz); } ${shape}`); };
  m.customProgramCacheKey=()=>'kaartboom'+a.W+a.N+colour.length+shape.length+vertex.length;
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; parent.add(mesh); return mesh;
}
