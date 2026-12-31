/* Een T-shirt van echte stof: voor- en achterpand en mouwen als een net van punten die aan elkaar trekken, met wind, gewicht en knijpers.
   Maten in meters; de naad van de schouders ligt op y=0, de zoom hangt eronder, voorkant naar +z. */
import * as THREE from 'three';
import { clamp } from '../worlds.js';

export const LONG=.72, TIP=[.232,-.045];
const C=26, R=30, S=7, NECK=.098, ARM=[.258,-.25], CUFF=[[.330,-.325],[.402,-.168]], mix=(a,b,k)=>a+(b-a)*k;
const top=(x,back)=>{ const a=Math.abs(x); return a<NECK?-(back?.022:.088)*Math.sqrt(1-(a/NECK)**2):-(a-NECK)/(TIP[0]-NECK)*-TIP[1]; };

export function shirt() {
  const pos=[], trim=[], links=[], tris=[], pairs=[], edge=y=>y<ARM[1]?mix(.268,ARM[0],(y+LONG)/(LONG+ARM[1])):mix(ARM[0],TIP[0],((y-ARM[1])/(TIP[1]-ARM[1]))**.8), arm=Math.round(R*(ARM[1]+LONG)/(TIP[1]+LONG));
  const point=(x,y,z,hem,neck,cuff)=>{ pos.push(x,y,z); trim.push(hem,neck,cuff); return pos.length/3-1; };
  // Lijf: rij 0 is de zoom, rij R de schouder. De zijnaden en schoudernaden zijn van beide panden.
  const grid=[[],[]]; for (const b of [0,1]) for (let r=0; r<=R; r++) { grid[b].push([]); for (let c=0; c<=C; c++) { const u=c/C*2-1, v=r/R, side=c===0||c===C, xe=edge(-LONG+v*(TIP[1]+LONG)), x=u*xe, y=-LONG+v*(top(u*TIP[0]*(1),b)+LONG), seam=side&&(r<=arm||r===R)||r===R&&Math.abs(u*TIP[0])>=NECK; if (b&&seam) { grid[1][r].push(grid[0][r][c]); continue; } const near=Math.hypot(Math.max(0,Math.abs(u*TIP[0])-NECK),top(clamp(u*TIP[0],-NECK,NECK),b)-y); grid[b][r].push(point(x,y,seam?0:(b?-1:1)*.016,y+LONG,near,1)); } }
  // Mouwen: van het armsgat naar de boord, boven en onder dichtgenaaid.
  const sleeves=[]; for (const s of [-1,1]) { const own=[[],[]], K=R-arm; for (const b of [0,1]) for (let k=0; k<=K; k++) { const base=grid[b][arm+k][s<0?0:C], row=[base], e=k/K, bx=s*pos[base*3], by=pos[base*3+1]; for (let q=1; q<=S; q++) { const f=q/S; if (b&&(k===0||k===K)) { row.push(own[0][k][q]); continue; } row.push(point(s*mix(bx,mix(CUFF[0][0],CUFF[1][0],e),f),mix(by,mix(CUFF[0][1],CUFF[1][1],e),f),(k===0||k===K?0:(b?-1:1)*.014),1,1,(1-f)*.17)); } own[b].push(row); } sleeves.push([s,own]); }
  const seen=new Set(), link=(a,b,k)=>{ if (a===b) return; const id=a<b?a*1e5+b:b*1e5+a; if (seen.has(id)) return; seen.add(id); links.push([a,b,Math.hypot((pos[a*3]-pos[b*3])*(1.085+.075*Math.min(1,-(pos[a*3+1]+pos[b*3+1])/LONG)),pos[a*3+1]-pos[b*3+1],pos[a*3+2]-pos[b*3+2]),k]); };
  const weave=(g,flip)=>{ const n=g.length, m=g[0].length; for (let i=0; i<n; i++) for (let j=0; j<m; j++) { if (j+1<m) link(g[i][j],g[i][j+1],1); if (i+1<n) link(g[i][j],g[i+1][j],1); if (i+1<n&&j+1<m) { link(g[i][j],g[i+1][j+1],.35); link(g[i+1][j],g[i][j+1],.35); const a=g[i][j], b=g[i][j+1], c=g[i+1][j], d=g[i+1][j+1]; if (flip) tris.push(a,c,b,b,c,d); else tris.push(a,b,c,b,d,c); } if (j+2<m) link(g[i][j],g[i][j+2],.10); if (i+2<n) link(g[i][j],g[i+2][j],.10); } };
  weave(grid[0],false); weave(grid[1],true); for (const [s,own] of sleeves) { weave(own[0],s<0); weave(own[1],s>0); for (const [a,b] of [own]) a.forEach((row,k)=>row.forEach((p,q)=>{ if (p!==b[k][q]) pairs.push(p,b[k][q]); })); }
  grid[0].forEach((row,r)=>row.forEach((p,c)=>{ if (p!==grid[1][r][c]) pairs.push(p,grid[1][r][c]); }));
  links.sort((a,b)=>b[3]-a[3]||pos[b[0]*3+1]-pos[a[0]*3+1]);

  const N=pos.length/3, rest=new Float32Array(pos), P=new Float32Array(pos), Q=new Float32Array(pos), nor=new Float32Array(N*3), dent=new Float32Array(N), hold=new Uint8Array(N), A=new Uint16Array(links.map(l=>l[0])), B=new Uint16Array(links.map(l=>l[1])), D=new Float32Array(links.map(l=>l[2])), E=new Float32Array(links.map(l=>l[3])), T=new Uint16Array(tris), W=new Uint16Array(pairs);
  const g=new THREE.BufferGeometry(), ap=new THREE.BufferAttribute(P,3), an=new THREE.BufferAttribute(nor,3), ad=new THREE.BufferAttribute(dent,1); for (const a of [ap,an,ad]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position',ap); g.setAttribute('normal',an); g.setAttribute('aDent',ad); g.setAttribute('aTrim',new THREE.Float32BufferAttribute(trim,3)); g.setAttribute('aFlat',new THREE.BufferAttribute(rest,3)); g.setIndex(new THREE.BufferAttribute(T,1));
  const area=()=>{ nor.fill(0); for (let i=0; i<T.length; i+=3) { const a=T[i]*3, b=T[i+1]*3, c=T[i+2]*3, ux=P[b]-P[a], uy=P[b+1]-P[a+1], uz=P[b+2]-P[a+2], vx=P[c]-P[a], vy=P[c+1]-P[a+1], vz=P[c+2]-P[a+2], x=uy*vz-uz*vy, y=uz*vx-ux*vz, z=ux*vy-uy*vx; nor[a]+=x; nor[a+1]+=y; nor[a+2]+=z; nor[b]+=x; nor[b+1]+=y; nor[b+2]+=z; nor[c]+=x; nor[c+1]+=y; nor[c+2]+=z; } for (let i=0; i<N*3; i+=3) { const l=1/(Math.sqrt(nor[i]**2+nor[i+1]**2+nor[i+2]**2)||1); nor[i]*=l; nor[i+1]*=l; nor[i+2]*=l; } };
  const near=(x,y,ok=()=>true)=>{ let best=0, d=1e9; for (let i=0; i<N; i++) { const e=Math.hypot(rest[i*3]-x,rest[i*3+1]-y)+(ok(i)?0:9); if (e<d) { d=e; best=i; } } return best; };
  const self={ geometry:g,N,P,Q,rest,near,
    /* pins: [punt,x,y,z]; wind(x,y,z,uit) vult uit[0..2]; guide(i,uit) geeft een plek waar een punt zacht heen wil, met kracht uit[3]. */
    step(h,{ pins=[],wind,guide,gravity=5.2,drag=.985,times=4,push=2.4 }) {
      area(); hold.fill(0); for (const [i] of pins) hold[i]=1; const f=[0,0,0,0], h2=h*h;
      for (let i=0,k=0; i<N; i++,k+=3) { if (hold[i]) continue; const vx=(P[k]-Q[k]), vy=(P[k+1]-Q[k+1]), vz=(P[k+2]-Q[k+2]); let ax=0, ay=-gravity, az=0;
        if (wind) { wind(P[k],P[k+1],P[k+2],f); const w=(nor[k]*(f[0]-vx/h)+nor[k+1]*(f[1]-vy/h)+nor[k+2]*(f[2]-vz/h))*push; ax+=nor[k]*w; ay+=nor[k+1]*w; az+=nor[k+2]*w; }
        if (guide) { guide(i,f); ax+=(f[0]-P[k])*f[3]; ay+=(f[1]-P[k+1])*f[3]; az+=(f[2]-P[k+2])*f[3]; }
        Q[k]=P[k]; Q[k+1]=P[k+1]; Q[k+2]=P[k+2]; P[k]+=vx*drag+ax*h2; P[k+1]+=vy*drag+ay*h2; P[k+2]+=vz*drag+az*h2; }
      for (const [i,x,y,z] of pins) { const k=i*3, s=.35; P[k]+=(x-P[k])*s; P[k+1]+=(y-P[k+1])*s; P[k+2]+=(z-P[k+2])*s; Q[k]=P[k]; Q[k+1]=P[k+1]; Q[k+2]=P[k+2]; }
      for (let n=0; n<times; n++) {
        for (let q=0; q<A.length; q++) { const i=A[q], j=B[q], a=i*3, b=j*3, x=P[b]-P[a], y=P[b+1]-P[a+1], z=P[b+2]-P[a+2], l=Math.sqrt(x*x+y*y+z*z)||1e-6, wi=hold[i]?0:1, wj=hold[j]?0:1, w=wi+wj; if (!w) continue; const s=(l-D[q])/l*E[q]/w; P[a]+=x*s*wi; P[a+1]+=y*s*wi; P[a+2]+=z*s*wi; P[b]-=x*s*wj; P[b+1]-=y*s*wj; P[b+2]-=z*s*wj; }
        // Voor- en achterpand schuiven niet door elkaar.
        for (let q=0; q<W.length; q+=2) { const a=W[q]*3, b=W[q+1]*3, x=nor[a]-nor[b], y=nor[a+1]-nor[b+1], z=nor[a+2]-nor[b+2], l=1/(Math.sqrt(x*x+y*y+z*z)||1), d=((P[a]-P[b])*x+(P[a+1]-P[b+1])*y+(P[a+2]-P[b+2])*z)*l; if (d<.012) { const s=(.012-d)*.25*l, wa=hold[W[q]]?0:1, wb=hold[W[q+1]]?0:1; P[a]+=x*s*wa; P[a+1]+=y*s*wa; P[a+2]+=z*s*wa; P[b]-=x*s*wb; P[b+1]-=y*s*wb; P[b+2]-=z*s*wb; } }
      }
    },
    move(x,y,z) { for (let k=0; k<N*3; k+=3) { P[k]+=x; P[k+1]+=y; P[k+2]+=z; Q[k]+=x; Q[k+1]+=y; Q[k+2]+=z; } },
    // Normalen, en hoe diep elk punt in een plooi ligt (voor zachte schaduw).
    dress() { area(); dent.fill(0); for (let q=0; q<A.length; q++) { if (E[q]>.2) continue; const a=A[q]*3, b=B[q]*3, x=(P[b]-P[a])/D[q], y=(P[b+1]-P[a+1])/D[q], z=(P[b+2]-P[a+2])/D[q]; dent[A[q]]+=x*nor[a]+y*nor[a+1]+z*nor[a+2]; dent[B[q]]-=x*nor[b]+y*nor[b+1]+z*nor[b+2]; } for (let i=0; i<N; i++) dent[i]=clamp(dent[i]*.55,-1,1); ap.needsUpdate=an.needsUpdate=ad.needsUpdate=true; } };
  area(); return self;
}
