import * as THREE from 'three';
import { slow } from '../slow.js';
import { rnd } from '../worlds.js';

// Eén plaatje met ruis dat zonder naad doorloopt: rood grof, groen bollig, blauw fijn.
export const grain=slow(function*() {
  const n=256, out=new Uint8Array(n*n*4), layer=(cells,seed)=>{ const g=Float32Array.from({ length:cells*cells },(_,i)=>rnd(i*1.7+seed*91.3)); return (x,y)=>{ x=x/n*cells; y=y/n*cells; const i=Math.floor(x), j=Math.floor(y); let u=x-i, v=y-j; u=u*u*(3-2*u); v=v*v*(3-2*v); const a=(j%cells)*cells, b=(j+1)%cells*cells, p=i%cells, q=(i+1)%cells; return (g[a+p]*(1-u)+g[a+q]*u)*(1-v)+(g[b+p]*(1-u)+g[b+q]*u)*v; }; };
  const L=[4,8,16,32,64].map((c,i)=>layer(c,i+1)), M=[5,11,23,47].map((c,i)=>layer(c,i+11)), F=[32,64,128].map((c,i)=>layer(c,i+21));
  for (let y=0,i=0; y<n; y++) { if (y%8===7) yield; for (let x=0; x<n; x++,i+=4) {
    let a=0, b=0, c=0; L.forEach((f,k)=>a+=f(x,y)/2**(k+1)); M.forEach((f,k)=>b+=Math.abs(f(x,y)*2-1)/2**(k+1)); F.forEach((f,k)=>c+=f(x,y)/2**(k+1));
    out[i]=a/.97*255; out[i+1]=b/.94*255; out[i+2]=c/.88*255; out[i+3]=255;
  } }
  const sheet=new THREE.DataTexture(out,n,n); sheet.wrapS=sheet.wrapT=THREE.RepeatWrapping; sheet.magFilter=THREE.LinearFilter; sheet.minFilter=THREE.LinearMipmapLinearFilter; sheet.generateMipmaps=true; sheet.anisotropy=4; sheet.needsUpdate=true;
  return sheet;
});
