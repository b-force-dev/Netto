// Venetië in gouden licht. Elk eiland van de gok ligt er echt, met huizen, kades en bruggen; de kanalen zijn de ruimte ertussen.
// Zonder gok is er alleen de lagune: meerpalen, een lege gondel en ochtendnevel. Tot ver boven de duizend eilanden groeit de stad vlak door; pas daarna is de hele planeet Venetië.
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, ripples, shadows } from './optics.js';
import { BEND, SKY, SUN, bricola, gondola, mist, plaque, poles, sea } from './lagoon.js';

const NEAR=260, MAX=2400, STEP=1.25, KEY=V(.70,.50,.62).normalize(), mix=(a,b,k)=>a+(b-a)*k;
const WALLS=['#e9b876','#d98a5f','#f0dcb4','#c8674c','#e5a56c','#f3e6cb','#df9a86','#d2745a','#eccb8e'], ROOFS=['#a9593e','#b86e4c','#955039','#ae6547','#c08058'], STONE='#f4ead6';

/* ---------- plattegrond ----------
   Vaste middelpunten in een spiraal, een beetje verschoven zodat de stad gegroeid lijkt. */
const centre=i=>{ const r=STEP*Math.sqrt(i+.35), a=i*2.39996; return [Math.sin(a)*r+(rnd(i*2.3)-.5)*.74,Math.cos(a)*r+(rnd(i*4.1+3)-.5)*.74]; };
// Het Canal Grande slingert door de stad, hoe groot die ook wordt.
const bank=(x,z)=>x-.75-1.7*Math.sin(z*.42+.5)>0;
// Elk eiland is het gebied dat het dichtst bij zijn middelpunt ligt, min de breedte van een kanaal.
function lots(from,count) {
  const points=Array.from({length:count+220},(_,i)=>centre(i)), grid=new Map(), key=(x,z)=>Math.floor(x/2)+':'+Math.floor(z/2);
  points.forEach(([x,z],i)=>{ const k=key(x,z); grid.has(k)?grid.get(k).push(i):grid.set(k,[i]); });
  return points.slice(from,count).map(([x,z],at)=>{
    const i=at+from, shore=bank(x,z); let shape=[[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]], near=null, best=1e9;
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) for (const j of grid.get(key(x+a*2,z+b*2))||[]) {
      if (j===i) continue;
      const dx=points[j][0]-x, dz=points[j][1]-z, d=Math.hypot(dx,dz), nx=dx/d, nz=dz/d; if (j<i&&d<best) { best=d; near=j; }
      const cut=d/2-.32-(bank(...points[j])!==shore?.24:rnd(Math.min(i,j)*7+Math.max(i,j))>.8?.05:0), next=[];
      for (let q=0; q<shape.length; q++) { const A=shape[q], B=shape[(q+1)%shape.length], p=A[0]*nx+A[1]*nz-cut, r=B[0]*nx+B[1]*nz-cut; if (p<=0) next.push(A); if (p<0!==r<0) { const k=p/(p-r); next.push([A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k]); } }
      shape=next; if (!shape.length) break;
    }
    return { x,z,shape,near };
  });
}
// Het kleinste vierkant om de eerste n eilanden, voor het kader.
const bounds=(()=>{ let a=1e9,b=-1e9,c=1e9,d=-1e9; return Array.from({ length:MAX },(_,i)=>{ const [x,z]=centre(i); a=Math.min(a,x); b=Math.max(b,x); c=Math.min(c,z); d=Math.max(d,z); return [(a+b)/2,(c+d)/2,Math.max(b-a,d-c)/2+.76]; }); })();

/* ---------- huizen ----------
   Alle eilanden zitten in één vorm. Elk punt weet bij welk eiland het hoort, en wat voor vlak het is; ramen, dakpannen en stenen tekent de kleurkaart.
   Soort: 0 gevel, 1 pannendak, 2 effen, 3 baksteen, 4 lood, 5 balustrade, 6 kade, 7 tempelfront, 8 zuilengang, 9 groen, 10 plaveisel. */
function city(from,to) {
  const pos=[], nor=[], rgb=[], order=[], uvs=[], mat=[], index=[], sort=[], c=new THREE.Color(), starts=[]; let id=0, thin=0; // sort: per driehoek de kant waar hij heen kijkt, en of het fijn werk is
  const face=(points,n,color,kind=2,uv,a=0,b=1,d=1)=>{ const base=pos.length/3; c.set(color); points.forEach((p,i)=>{ const m=n[0].length?n[i]:n, l=Math.hypot(...m); pos.push(...p); nor.push(m[0]/l,m[1]/l,m[2]/l); rgb.push(c.r,c.g,c.b); order.push(id); uvs.push(...(uv?uv[i]:[0,0])); mat.push(kind,a,b,d); }); { const m=n[0].length?n[0]:n, l=Math.hypot(...m); for (let i=2; i<points.length; i++) { index.push(base,base+i-1,base+i); sort.push(m[0]/l,m[1]/l,m[2]/l,thin); } } };
  // Een blok met een schilddak. a = draaiing, w/d = halve maten, bay = breedte van een raamvak.
  function house(x,z,a,w,d,y,h,wall,roof,{ kind=0,peak=.55,bay=.070,floor=.112,eave=.022,seed=rnd(x*31+z*17),front=false }={}) {
    const s=Math.sin(a), k=Math.cos(a), at=(u,v,q)=>[x+u*k+v*s,q,z-u*s+v*k], dir=(u,v,q=0)=>[u*k+v*s,q,-u*s+v*k], rows=Math.max(1,Math.round(h/floor));
    const sides=[[[-w,d],[w,d],[0,1],w],[[w,d],[w,-d],[1,0],d],[[w,-d],[-w,-d],[0,-1],w],[[-w,-d],[-w,d],[-1,0],d]], up=y+h, m=Math.min(w,d)*peak*1.5, ridge=w>d?[[-(w-d),0],[w-d,0]]:[[0,d-w],[0,-(d-w)]];
    sides.forEach(([A,B,n,half],i)=>{ const cols=Math.max(1,Math.round(half*2/bay)); face([at(...A,y),at(...B,y),at(...B,up),at(...A,up)],dir(...n),wall,front&&i?0:kind,[[0,0],[cols,0],[cols,rows],[0,rows]],seed,cols,rows); });
    if (!roof) return;
    const W=w+eave, D=d+eave, corners=[[-W,D],[W,D],[W,-D],[-W,-D]], [L,R]=ridge.map(p=>at(...p,up+m)), tops=w>d?[[L,R],[R],[R,L],[L]]:[[L],[L,R],[R],[R,L]], kindR=kind===3||kind===8?4:1;
    corners.forEach((A,i)=>{ const B=corners[(i+1)%4], n=sides[i][2], top=tops[i].slice().reverse(), len=i%2?D*2:W*2, u=top.length>1?[len*.5+(len>0?(w>d?w-d:d-w):0),len*.5-(w>d?w-d:d-w)]:[len*.5], rise=Math.hypot(m,Math.min(W,D));
      face([at(...A,up-.004),at(...B,up-.004),...top],dir(n[0]*m,n[1]*m,Math.min(W,D)),roof,kindR,[[0,0],[len,0],...top.map((_,q)=>[u[q],rise])],seed); });
  }
  function drum(x,z,y,h,r,R,color,n=8,kind=2,cols=n,rows=1) { for (let i=0; i<n; i++) { const a=tau*i/n, b=tau*(i+1)/n, N=q=>[Math.sin(q)*h,r-R,Math.cos(q)*h]; face([[x+Math.sin(a)*r,y,z+Math.cos(a)*r],[x+Math.sin(b)*r,y,z+Math.cos(b)*r],[x+Math.sin(b)*R,y+h,z+Math.cos(b)*R],[x+Math.sin(a)*R,y+h,z+Math.cos(a)*R]],[N(a),N(b),N(b),N(a)],color,kind,[[i*cols/n,0],[(i+1)*cols/n,0],[(i+1)*cols/n,rows],[i*cols/n,rows]],.5,cols,rows); } }
  // Een koepel met gladde normalen, een lantaarn en een gouden bol.
  function cupola(x,z,y,r,n,color='#8fa9a0') {
    const base=pos.length/3, R=6; c.set(color); for (let k=0; k<=R; k++) for (let j=0; j<=n; j++) { const q=k/R*1.44, a=j/n*tau, s=Math.cos(q)**.9; pos.push(x+Math.sin(a)*s*r,y+Math.sin(q)*r*1.18,z+Math.cos(a)*s*r); nor.push(Math.sin(a)*Math.cos(q),Math.sin(q)*.9,Math.cos(a)*Math.cos(q)); rgb.push(c.r,c.g,c.b); order.push(id); uvs.push(j/n*12,k/R); mat.push(4,.5,1,1); if (k<R&&j<n) { const p=base+k*(n+1)+j, o=p+n+1; index.push(p,p+1,o,o,p+1,o+1); const m=[Math.sin(a)*Math.cos(q),Math.sin(q),Math.cos(a)*Math.cos(q),0]; sort.push(...m,...m); } }
    const t=y+r*1.165; drum(x,z,t,r*.34,r*.17,r*.17,STONE,8,8,8); drum(x,z,t+r*.34,r*.24,r*.21,.002,color,8,4); drum(x,z,t+r*.56,r*.16,r*.035,.001,'#e8b850',5);
  }
  function tower(x,z,y,h,w,tall=1) { // een klokkentoren: baksteen, witte klokkenkamer, groene spits
    const a=.18; house(x,z,a,w,w,y,h,'#b9603f',null,{ kind:3,seed:.3 }); house(x,z,a,w*1.14,w*1.14,y+h,w*.34,STONE,null,{ kind:2 }); house(x,z,a,w*1.02,w*1.02,y+h+w*.34,w*2.0,STONE,null,{ kind:8,bay:w*.66,floor:w*2 }); house(x,z,a,w*1.14,w*1.14,y+h+w*2.34,w*.26,STONE,null,{ kind:2 }); house(x,z,a,w*.92,w*.92,y+h+w*2.6,w*.9,'#b9603f',null,{ kind:3 });
    const t=y+h+w*3.5, s=Math.sin(a), k=Math.cos(a), q=w*1.02, C=[[-q,q],[q,q],[q,-q],[-q,-q]].map(([u,v])=>[x+u*k+v*s,t,z-u*s+v*k]); C.forEach((A,i)=>{ const B=C[(i+1)%4], N=[[0,1],[1,0],[0,-1],[-1,0]][i]; face([A,B,[x,t+w*4.2*tall,z]],[N[0]*k+N[1]*s,.24,-N[0]*s+N[1]*k],'#7fa596',4,[[0,0],[4,0],[2,1]]); }); drum(x,z,t+w*4.1*tall,w*.6,w*.10,w*.02,'#e8b850',5);
  }
  function church(x,z,a,s,y,big) { // schip, tempelfront, koepel op een trommel en twee torentjes
    const S=Math.sin(a), K=Math.cos(a), at=(u,v)=>[x+u*K+v*S,z-u*S+v*K], put=(u,v,w,d,h,wall,roof,o)=>house(...at(u,v),a,w,d,y,h,wall,roof,o);
    put(0,-.02*s,.15*s,.30*s,.30*s,'#efe2c8','#b9654a',{ kind:0,peak:.5,seed:.1 }); put(0,-.10*s,.29*s,.13*s,.26*s,'#efe2c8','#b9654a',{ kind:0,peak:.5,seed:.1 });
    { const f=(u,q)=>{ const p=at(u*s,.295*s); return [p[0],y+q*s,p[1]]; }, n=[S,0,K]; face([f(-.17,0),f(.17,0),f(.17,.34),f(-.17,.34)],n,STONE,7,[[0,0],[4,0],[4,1],[0,1]]); face([f(-.185,.34),f(.185,.34),f(0,.44)],n,STONE,2); }
    const [cx,cz]=at(0,-.10*s), r=(big?.215:.165)*s; drum(cx,cz,y+.30*s,.16*s,r*.98,r*.98,STONE,big?16:12,8,big?16:12); drum(cx,cz,y+.46*s,.02*s,r*1.10,r*1.10,STONE,big?16:12); cupola(cx,cz,y+.475*s,r,big?20:14);
    for (const u of big?[-.22,.22]:[.20]) { const [px,pz]=at(u*s,-.30*s); drum(px,pz,y,.62*s,.045*s,.042*s,STONE,8,8,4,4); cupola(px,pz,y+.62*s,.052*s,8); }
  }
  const tree=(x,z,y,h,r,shade)=>{ const k=id?6:12; if (!id) drum(x,z,y,h*.12,r*.22,r*.2,'#6b4a34',6); drum(x,z,y+h*.08,h*.22,r*.55,r,shade,k,9); drum(x,z,y+h*.30,h*.36,r,r*.72,shade,k,9); drum(x,z,y+h*.66,h*.34,r*.72,.002,shade,k,9); };
  const balcony=(x,z,a,w,y,out)=>{ thin=1; const s=Math.sin(a), k=Math.cos(a), at=(u,v,q)=>[x+u*k+v*s,q,z-u*s+v*k], h=.030, n=Math.round(w*110); face([at(-w,out,y),at(w,out,y),at(w,out,y+h),at(-w,out,y+h)],[s,0,k],STONE,5,[[0,0],[n,0],[n,1],[0,1]]); face([at(-w,out,y),at(-w,0,y),at(w,0,y),at(w,out,y)].reverse(),[0,-1,0],'#c9b89a',2); face([at(-w,0,y+.004),at(w,0,y+.004),at(w,out,y+.004),at(-w,out,y+.004)].reverse(),[0,1,0],STONE,2); thin=0; };

  for (const [q0,lot] of lots(from,to).entries()) {
    const i=q0+from, { x,z,shape,near }=lot, quay=.062, mid=i<NEAR, fine=i<150, world=shape.map(([a,b])=>[x+a,z+b]); id=i; starts.push(index.length);
    for (let q=0; q<world.length; q++) { const A=world[(q+1)%world.length], B=world[q], l=Math.hypot(A[0]-B[0],A[1]-B[1]); if (l<.02) continue; let n=[(B[1]-A[1])/l,0,(A[0]-B[0])/l]; const s=n[0]*(A[0]-x)+n[2]*(A[1]-z)<0?-1:1; n=n.map(v=>v*s); const P=[[A[0],-.012,A[1]],[B[0],-.012,B[1]],[B[0],quay,B[1]],[A[0],quay,A[1]]]; face(s>0?P:P.reverse(),n,'#e6d3b0',6,(s>0?[[0,0],[l,0],[l,1],[0,1]]:[[0,1],[l,1],[l,0],[0,0]])); }
    const up=world.map(([a,b])=>[a,quay,b]); face(up.reverse(),[0,1,0],mid?'#eddcbc':['#c9ab84','#7f8f5c','#b7a078','#96995f'][i%4],10,world.slice().reverse());
    const radius=Math.min(...shape.map((A,q)=>{ const B=shape[(q+1)%shape.length], l=Math.hypot(B[0]-A[0],B[1]-A[1]); return l<.02?9:Math.abs(A[0]*(B[1]-A[1])-A[1]*(B[0]-A[0]))/l; }));
    const dice=rnd(i*9.7+2), special=i===0?'first':i===3?'salute':i===7||dice<.045?'church':i===1||dice<.10?'tower':dice<.19?'garden':'';
    if (special==='first') { // het eerste eiland: één palazzo met een tuin, een put en een steiger
      const a=.16; house(x-.10,z-.10,a,.27,.165,quay,.62,'#d98f68',ROOFS[1],{ peak:.40,bay:.09,floor:.155,seed:.93,eave:.030 }); balcony(x-.10,z-.10,a,.140,quay+.158,.165+.032);
      for (const [u,v,h] of [[-.24,-.12,.12],[.04,-.17,.10]]) { drum(x+u,z+v,quay+.64,h,.020,.018,'#e9c08e',10); drum(x+u,z+v,quay+.64+h,.045,.019,.038,'#d3946c',10); drum(x+u,z+v,quay+.685+h,.010,.038,.030,'#8d5440',10); }
      house(x+.29,z-.20,a,.10,.10,quay,.24,'#f0dcb4',ROOFS[0],{ seed:.2,floor:.12,bay:.08 }); for (const [u,v,h,r] of [[.36,-.02,.42,.042],[.29,.05,.33,.036],[.38,.09,.27,.040],[-.42,.02,.38,.038],[-.47,-.08,.30,.034]]) tree(x+u,z+v,quay,h,r,'#46683f');
      drum(x+.12,z+.20,quay,.05,.036,.030,STONE,12); drum(x+.12,z+.20,quay+.05,.012,.040,.040,STONE,12); drum(x+.12,z+.20,quay+.062,.001,.040,.001,'#5b5048',12);
      continue;
    }
    if (special==='salute') church(x,z,.10,Math.min(1.25,radius*2.5),quay,true);
    if (special==='church') church(x,z,Math.round(rnd(i)*3-1)*.5+.1,Math.min(1.05,radius*2.3),quay,false);
    if (special==='tower') tower(x,z,quay,i===1?.98:.60+.30*rnd(i),i===1?.080:.058);
    // Huizen langs de kade, met de gevel naar het water.
    const holy=special==='church'||special==='salute', want=holy?0:99; let made=0;
    for (let q=0; q<shape.length&&made<want; q++) {
      const A=shape[q], B=shape[(q+1)%shape.length], l=Math.hypot(B[0]-A[0],B[1]-A[1]); if (l<.2) continue;
      const ux=(B[0]-A[0])/l, uz=(B[1]-A[1])/l, sign=(-uz)*A[0]+ux*A[1]>0?1:-1, nx=-uz*sign, nz=ux*sign, deep=Math.min(.125,radius*.30), count=mid?Math.max(1,Math.floor((l-.10)/(i<30?.20:i<90?.31:.44))):1, w=(l-.13)/count/2;
      for (let k=0; k<count; k++) {
        const seed=i*31+q*7+k; if (special==='garden'&&rnd(seed)<.6) continue;
        const off=.065+(k+.5)*2*w, edge=.030+.035*rnd(seed+9), px=A[0]+ux*off-nx*(deep+edge), pz=A[1]+uz*off-nz*(deep+edge), a=Math.atan2(nx,nz), h=.19+.24*rnd(seed+1)**1.4, wall=WALLS[Math.floor(rnd(seed+5)*9)], tint=ROOFS[Math.floor(rnd(seed*3+1)*5)], W=w*(.93+.06*rnd(seed+4)), D=deep*(.86+.2*rnd(seed+2)), r=rnd(seed+13);
        if (special==='tower'&&Math.hypot(px,pz)<.17) continue;
        house(x+px,z+pz,a,W,D,quay,h,wall,tint,{ seed:r,floor:.082,bay:.060 }); made++;
        if (fine&&nz>-.3&&r>.42&&r<.75&&W>.08) balcony(x+px,z+pz,a,W*.42,quay+.086,D+.020);
        if (fine&&rnd(seed+21)>.45) { const cx=x+px+ux*W*.45-nx*D*.35, cz=z+pz+uz*W*.45-nz*D*.35; thin=1; house(cx,cz,a,.016,.013,quay+h+.02,.070,'#d9a77c',null,{ kind:2 }); house(cx,cz,a,.023,.019,quay+h+.09,.020,'#c07a58',null,{ kind:2 }); thin=0; }
      }
    }
    if (mid&&!special&&radius>.3) house(x,z,rnd(i)*3,.10,.13,quay,.27+.13*rnd(i+6),WALLS[i%9],ROOFS[i%5],{ floor:.082,bay:.060 });
    if (special==='garden') for (let k=0; k<(mid?7:2); k++) { const a=k*2.4, r=.05+radius*.42*rnd(i+k); tree(x+Math.sin(a)*r,z+Math.cos(a)*r,quay,.20+.16*rnd(k+i),.040+.02*rnd(k),k%2?'#55773f':'#3f6340'); }
    // Een boogbrug naar het dichtstbijzijnde eiland dat er al ligt. De boog zelf is open: je kijkt eronderdoor.
    if (near!==null) {
      const T=centre(near), dx=T[0]-x, dz=T[1]-z, l=Math.hypot(dx,dz), nx=dx/l, nz=dz/l, mx=(x+T[0])/2, mz=(z+T[1])/2, big=bank(x,z)!==bank(...T), half=big?.63:.385, w=big?.085:.055, parts=fine?9:3, rise=big?.24:.13;
      const p=(k,s,y)=>{ const u=-half+2*half*k; return [mx+nx*u-nz*s*w,quay+y+rise*Math.sin(Math.PI*k)**.8,mz+nz*u+nx*s*w]; }, low=(k,s)=>{ const q=p(k,s,-.028), e=Math.min(1,Math.abs(k*2-1)); q[1]=Math.max(-.005,q[1]-.07*e**4); return q; };
      for (let k=0; k<parts; k++) { const a=k/parts, b=(k+1)/parts; face([p(a,1,.004),p(b,1,.004),p(b,-1,.004),p(a,-1,.004)],[0,1,0],'#e8d8b8',2); if (big) face([p(a+.1*(.5-a),.72,.055),p(b+.1*(.5-b),.72,.055),p(b+.1*(.5-b),-.72,.055),p(a+.1*(.5-a),-.72,.055)],[0,1,0],'#c06a48',1,[[a,0],[b,0],[b,.1],[a,.1]]);
        for (const s of [-1,1]) { face([low(a,s),low(b,s),p(b,s,.030),p(a,s,.030)],[-nz*s,0,nx*s],STONE,2); if (big) face([p(a+.1*(.5-a),s*.72,.025),p(b+.1*(.5-b),s*.72,.025),p(b+.1*(.5-b),s*.72,.055),p(a+.1*(.5-a),s*.72,.055)],[-nz*s,0,nx*s],STONE,8,[[0,0],[1,0],[1,1],[0,1]],.5,1,1); } }
    }
  }
  starts.push(index.length);
  const geo=new THREE.BufferGeometry(); for (const [k,l,n] of [['position',pos,3],['normal',nor,3],['color',rgb,3],['aOrder',order,1],['aUv',uvs,2],['aMat',mat,4]]) geo.setAttribute(k,new THREE.Float32BufferAttribute(l,n));
  if (from) return { cells:split(geo,index,starts,from),from,to };
  // Het binnenste stuk heeft lijsten na elkaar: alles, van verre, wat je van voren ziet, wat het water ziet, en wat de zon raakt.
  const faces=(T,up)=>[-.45,0,.45].some(x=>[.1,.55].some(y=>T[0]*x+T[1]*y*up+T[2]*.85>-.03)), tests=[()=>1,T=>!T[3],T=>faces(T,1),T=>!T[3]&&T[1]<.95&&faces(T,-1),T=>!T[3]&&T[0]*KEY.x+T[1]*KEY.y+T[2]*KEY.z>-.12], all=[], lists=tests.map(ok=>{ const at=[]; for (let i=0; i<starts.length; i++) { at.push(all.length); if (i<starts.length-1) for (let q=starts[i]; q<starts[i+1]; q+=3) if (ok(sort.slice(q/3*4,q/3*4+4))) all.push(index[q],index[q+1],index[q+2]); } return at; });
  geo.setIndex(all); return { geo,lists,from,to };
}

// De buitenwijken gaan in vakken, zodat wat achter de horizon ligt niet getekend wordt.
function split(geo,index,starts,from) {
  const cells=new Map(); for (let q=0; q<starts.length-1; q++) { const i=q+from, [x,z]=centre(i), r=Math.sqrt(i/MAX), a=Math.atan2(x,z)/tau+.5, key=Math.floor((r-.32)*5.9)*20+Math.floor(a*(r>.66?16:12)); if (!cells.has(key)) cells.set(key,{ list:[],at:[0],ids:[],spots:[] }); const c=cells.get(key); for (let k=starts[q]; k<starts[q+1]; k++) c.list.push(index[k]); c.at.push(c.list.length); c.ids.push(i); c.spots.push([x,z]); }
  return [...cells.values()].map(c=>{ const g=new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); g.setIndex(c.list); return { geo:g,at:c.at,ids:c.ids,spots:c.spots }; });
}

/* ---------- pleister, pannen en steen ---------- */
const TOWN='attribute float aOrder; uniform float uAmount, uZoom; uniform vec4 uPlace;', RISE=`
  float born=clamp(uAmount-aOrder,0.,1.); born=born*born*(3.-2.*born); vec3 home=position; home.y*=born; { float s=uPlace.w, k=uPlace.z; home.xz=vec2(k*(home.x-uPlace.x)+s*(home.z-uPlace.y),k*(home.z-uPlace.y)-s*(home.x-uPlace.x)); } home*=uZoom;`;
function plaster(U) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.86,side:THREE.DoubleSide });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U);
    sh.vertexShader=`attribute vec2 aUv; attribute vec4 aMat; varying vec2 vU; varying vec4 vM; varying vec3 vP; ${TOWN} ${BEND}\n`+sh.vertexShader
      .replace('#include <beginnormal_vertex>',`${RISE} vec3 objectNormal=normal; { float s=uPlace.w, k=uPlace.z; objectNormal.xz=vec2(k*normal.x+s*normal.z,k*normal.z-s*normal.x); } objectNormal=lean(objectNormal,home);`)
      .replace('#include <begin_vertex>','vec3 transformed=bend(home); vU=aUv; vM=aMat; vP=position;');
    sh.fragmentShader=`varying vec2 vU; varying vec4 vM; varying vec3 vP; uniform float uFog, uClose; float lit, gloss; ${SKY}
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float hole(vec2 p,float w,float a,float b,float e){ float t=min(1.,abs(p.x)/w); return smoothstep(e,-e,max(abs(p.x)-w,max(a-p.y,p.y-b-w*.95*(1.-pow(t,1.7))))); }\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 c=diffuseColor.rgb; vec2 g=vU, id=floor(g), f=fract(g); float k=vM.x, seed=vM.y; vec4 a=texture2D(uGrit,vec2(vP.x+vP.z,vP.y+vP.z*.3)*.83), b=texture2D(uGrit,vec2(vP.x-vP.z*.8,vP.y*.8+vP.x*.2)*3.7); lit=0.; gloss=0.;
        vec2 px=fwidth(g)+1e-4; vec3 stone=hex(244.,234.,212.);
        if (k<.5||k>7.5&&k<8.5) {
          float arc=step(7.5,k), e=max(px.x,px.y*.7), far=smoothstep(.25,.75,e), noble=max(arc,step(.5,id.y)*step(id.y,1.5)*step(.42,seed)), ground=(1.-arc)*step(id.y,.5), door=ground*step(abs(g.x-floor(vM.z*.5)-.5),.5);
          vec3 base=c*(.80+.42*a.r)*(.93+.14*b.g); base=mix(base,hex(178.,104.,74.)*(.8+.4*b.a),smoothstep(.60,.70,a.g*.6+b.r*.4+.10*smoothstep(1.2,.1,g.y))*(1.-arc)*.8);
          base=mix(base,stone*.94,max(smoothstep(.10+px.y,.10-px.y,vM.w-g.y),step(.62,seed)*smoothstep(.045+px.y,.045-px.y,abs(f.y-.02))*step(.5,g.y))*(1.-arc)*.8); if (arc>.5) base=c*(.86+.2*b.g);
          float side=min(g.x,vM.z-g.x); base=mix(base,stone*.9,step(.68,seed)*(1.-arc)*step(.35,fract(g.y*3.))*smoothstep(.11+px.x,.11-px.x,side));
          vec2 q=vec2((noble>.5?fract(g.x*2.):f.x)-.5,f.y); float w=noble>.5?.33:door>.5?.34:ground>.5?.13:.19, lo=noble>.5?.12:door>.5?-.1:ground>.5?.44:.24, hi=noble>.5?.52:door>.5?.48:ground>.5?.58:.60, ee=noble>.5?max(px.x*2.,px.y*.7):e; if (arc>.5) { q.x=f.x-.5; w=.32; lo=.10; hi=.56; }
          float frame=hole(q,w+.085,lo-.06,hi+.01,ee), win=hole(q,w,lo,hi,ee), h=hash(id+floor(seed*97.)+(noble>.5?.0:3.));
          c=mix(base,stone,frame*(.9-.45*far)); float shut=step(.5,fract(seed*7.3))*(1.-noble)*(1.-door)*(1.-ground); vec3 sh=fract(seed*13.7)>.5?hex(58.,92.,70.):hex(110.,66.,44.); float open=step(.3,h);
          c=mix(c,sh*(.8+.3*step(.5,fract(f.y*14.))),shut*(1.-far*.6)*(open>.5?smoothstep(e,-e,max(abs(abs(q.x)-.32)-.085,max(lo-q.y,q.y-hi-.06))):0.));
          vec3 glass=mix(hex(26.,40.,54.),hex(236.,176.,116.),.10+.30*fract(h*17.)*smoothstep(.2,.7,f.y)); float warm=step(.74,h)*(1.-arc)*(1.-door); glass=mix(glass,hex(255.,204.,110.),warm*.8); if (arc>.5) glass=hex(92.,66.,58.); if (door>.5) glass=mix(hex(60.,38.,28.),hex(30.,22.,22.),step(.3,f.y));
          if (shut>.5&&open<.5) glass=sh*(.8+.3*step(.5,fract(f.y*14.))); float bars=max(smoothstep(.030+px.x,.030-px.x,abs(q.x)),smoothstep(.022+px.y,.022-px.y,abs(f.y-.44)))*(1.-arc)*(1.-door); glass=mix(glass,stone*.8,bars*.75*(1.-far));
          c=mix(c,glass,win*(1.-far*.45)); lit=warm*win*(1.-far*.6); gloss=win*(1.-arc)*(1.-door)*(1.-shut*(1.-open));
          if (noble>.5&&arc<.5) { vec2 r=vec2(fract(g.x*2.+.5)-.5,(f.y-.83)*1.5); float o=length(r), rr=.17+.035*cos(atan(r.y,r.x)*4.); c=mix(c,stone,smoothstep(rr+.10+ee,rr+.10-ee,o)*(1.-far)); c=mix(c,hex(58.,46.,48.),smoothstep(rr+ee,rr-ee,o)*(1.-far)); }
          if (arc<.5) { c*=1.-.30*smoothstep(.55,.0,g.y+a.g*.5-.2); c*=.80+.20*smoothstep(0.,1.6,g.y); }
        } else if (k<1.5) { float row=g.x/.021, e=fwidth(row), t=abs(fract(row)-.5)*2., y=fract(g.y/.030+hash(vec2(floor(row),seed))*.4); c*=(.74+.52*a.r)*(.86+.28*hash(vec2(floor(row),floor(g.y/.030))+seed)); c*=mix(mix(.58,1.18,smoothstep(.05,.75,t))*mix(.80,1.05,y),.88,smoothstep(.35,1.1,e)); c=mix(c,hex(150.,140.,96.),smoothstep(.60,.72,a.g*.7+b.r*.3)*.4);
        } else if (k<2.5) c*=.86+.26*b.g;
        else if (k<3.5) { c*=(.78+.40*a.r)*(.9+.2*b.a); float t=abs(fract(g.x/vM.z*4.)-.5), y=fract(g.y*9.); c*=1.-.34*smoothstep(.10+px.x*3.,.02,t)*(1.-smoothstep(.2,.8,px.x*4./vM.z)); c*=.94+.10*smoothstep(.2,.5,y)*(1.-smoothstep(.03,.1,px.y)); }
        else if (k<4.5) { float t=abs(fract(g.x)-.5)*2.; c*=(.80+.35*a.r)*mix(mix(.70,1.12,smoothstep(.0,.35,t)),1.,smoothstep(.3,1.,px.x)); c=mix(c,hex(196.,214.,196.),smoothstep(.55,.7,b.r)*.35); gloss=.25; }
        else if (k<5.5) { float t=abs(f.x-.5)*2., gap=smoothstep(.45,.62,t+.25*abs(f.y-.5))*step(.16,f.y)*step(f.y,.80); c*=1.-.62*gap*(1.-smoothstep(.4,1.,px.x)); }
        else if (k<6.5) { vec2 s=vec2(g.x/.075,g.y*3.); float r=floor(s.y), e=fwidth(s.x), j=max(smoothstep(.06,.02,abs(fract(s.x+r*.5)-.5)),smoothstep(.10,.03,abs(fract(s.y)-.5)-.40+.5)); c=mix(hex(176.,112.,80.),c,step(.66,g.y)*.9+.1)*(.75+.45*b.r); c*=1.-.35*j*(1.-smoothstep(.3,.9,e)); c=mix(c,hex(62.,82.,48.),smoothstep(.55,.12,g.y+a.g*.4-.16)*.85); }
        else if (k<7.5) { float t=abs(fract(g.x+.5)-.5), e=px.x; c*=1.-.40*smoothstep(.17-e,.17+e,t)*step(.12,g.y)*step(g.y,.86); float d=hole(vec2(g.x-2.,g.y*2.),.30,.0,.72,e); c=mix(c,hex(70.,46.,38.),d); c*=1.-.18*smoothstep(.02,.0,abs(g.y-.88)); }
        else if (k<9.5) c*=(.60+.85*b.r)*(.8+.4*b.g); else { vec2 s=g/.036; float e=max(fwidth(s.x),fwidth(s.y)), j=max(smoothstep(.10,.04,abs(fract(s.x)-.5)*-1.+.5),smoothstep(.10,.04,.5-abs(fract(s.y)-.5))); c*=(.74+.42*a.r)*(1.-.15*j*(1.-smoothstep(.25,.7,e))); c*=.82; }
        diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.22,gloss);')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=hex(255.,190.,92.)*lit*.85;')
      .replace('#include <opaque_fragment>',`{ vec3 e=vW2-uEye; outgoingLight=mix(outgoingLight,haze(normalize(e)),(1.-exp(-pow(max(0.,length(e)-uClose)/uFog,1.5)))*(1.-uHigh)); }\n#include <opaque_fragment>`);
    sh.vertexShader=sh.vertexShader.replace('varying vec3 vP;','varying vec3 vP, vW2;').replace('#include <project_vertex>','#include <project_vertex>\nvW2=(modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader=sh.fragmentShader.replace('varying vec3 vP;','varying vec3 vP, vW2;');
  };
  shadows(m); return m;
}

export function venice(root,kit,item) {
  const scene=root.parent, { group }=kit, num=(v=0)=>({ value:v });
  const U={ uR:num(9000),uSun:{ value:SUN },uEye:{ value:V() },uDown:{ value:V(0,-1,0) },uLimb:num(1.57),uHigh:num(),uMist:num(1),uVeil:num(.5),uTime:num(),uFog:num(60),uClose:num(0),uFlat:num(1),uWide:num(420),uGrit:{ value:grit() },uWave:{ value:ripples() },uMirror:{ value:null },uAmount:num(),uZoom:num(1),uPlace:{ value:new THREE.Vector4(0,0,1,0) } };
  const sky=dome(root,SKY,U); mood(root,{ sky:1.55,skyColor:'#ffe9cf',groundColor:'#4f8f8a',key:3.3,keyColor:'#ffd09a',rim:2.4,rimColor:'#ffbe78' });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); back.position.copy(SUN).multiplyScalar(12).setY(5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.02; sun.shadow.radius=2.5; Object.assign(sun.shadow.camera,{ near:1,far:70 }); scene.add(sun.target);

  /* Alles wat in het water spiegelt zit in één groep. */
  const solid=group(root), town=group(solid), moor=group(solid), water=sea(U), veil=mist(U,18); root.add(water,veil);
  const paint=plaster(U), ghost=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide }); ghost.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader=`${TOWN} ${BEND}\n`+sh.vertexShader.replace('#include <begin_vertex>',`${RISE} vec3 transformed=bend(home);`); };
  const parts=[], range=(part,k,amount)=>{ const at=part.lists[k]; part.geo.setDrawRange(at[0],at[clamp(Math.ceil(amount),0,NEAR)]-at[0]); };
  const build=(from,to)=>{ const part=city(from,to); parts.push(part); for (const p of part.cells||[part]) { p.mesh=new THREE.Mesh(p.geo,paint); p.mesh.customDepthMaterial=ghost; p.mesh.receiveShadow=true; p.mesh.frustumCulled=false; town.add(p.mesh); }
    if (!part.cells) { part.look=0; part.mesh.castShadow=true; part.mesh.onBeforeShadow=()=>range(part,4,s.n); part.mesh.onAfterShadow=()=>range(part,part.look,s.n); } }; build(0,NEAR); // de buitenwijken komen pas als iemand zo hoog gokt

  const lacquer=matte({ roughness:.42,side:THREE.DoubleSide }), boat=group(moor), hull=new THREE.Mesh(gondola(),lacquer); hull.castShadow=hull.receiveShadow=true; boat.add(hull);
  if (item.signs) for (const [x,mark] of [[-.95,'+'],[-.30,'×'],[.35,'÷'],[1.0,'=']]) { const p=plaque(x), s=kit.sign(boat,'#c99a48',mark,x,p.y,p.z,.155,.012); s.rotation.x=p.lean; } // goud snijwerk, alleen op het startscherm
  const posts=group(moor); poles(posts,[[-1.75,-.74,1.95,0],[-.35,-.92,2.25,0],[1.35,-.80,1.80,0],[2.75,.55,1.55,0],[-3.05,.30,1.70,0]]); const pile=new THREE.Mesh(bricola(),matte({ roughness:.8 })); pile.castShadow=pile.receiveShadow=true; pile.position.set(3.75,0,-1.5); posts.add(pile); const second=new THREE.Mesh(pile.geometry,pile.material); second.scale.setScalar(.9); second.rotation.y=2.1; second.position.set(-4.6,0,-3.4); posts.add(second);
  const rope=[[-2.05,1.02,0,-1.75,-.74,.80],[1.95,1.0,0,1.35,-.80,.86]].map(([ax,ay,az,bx,bz,by])=>{ const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({ color:'#d9c08e',roughness:.9 })); posts.add(m); const c=new THREE.QuadraticBezierCurve3(V(ax,ay,az),V((ax+bx)/2,Math.min(ay,by)-.28,(az+bz)/2),V(bx,by,bz+.07)); m.geometry=new THREE.TubeGeometry(c,16,.014,5); return m; });

  /* ---------- spiegelbeeld ----------
     Vóór elk beeld tekenen we de groep op zijn kop vanuit dezelfde camera, op halve grootte. Het water leest dat plaatje. */
  const glass=new THREE.WebGLRenderTarget(8,8,{ type:THREE.HalfFloatType }), size=new THREE.Vector2(), FLIP=new THREE.Matrix4().makeScale(1,-1,1), none=()=>{}; U.uMirror.value=glass.texture;
  function reflect(c,r) {
    U.uEye.value.copy(c.position); const R=U.uR.value, D=U.uDown.value.set(-c.position.x,-R-c.position.y,-c.position.z); U.uLimb.value=Math.asin(Math.min(1,R/D.length())); D.normalize();
    if (U.uFlat.value<.01) return; r.getDrawingBufferSize(size); const w=Math.min(960,size.x>>1), h=Math.round(size.y*w/size.x); if (glass.width!==w||glass.height!==h) glass.setSize(w,h);
    const before=scene.onBeforeRender, auto=r.shadowMap.autoUpdate, alpha=r.getClearAlpha(), paper=scene.background, hide=[sky,water,veil].filter(o=>o.visible), lights=[hemi,sun,back]; scene.onBeforeRender=none; scene.background=null; r.shadowMap.autoUpdate=false; hide.forEach(o=>{ o.visible=false; }); solid.scale.y=-1; lights.forEach(l=>{ l.position.y*=-1; }); sun.target.position.y*=-1; sun.shadow.matrix.multiply(FLIP);
    range(parts[0],3,s.n); const away=[]; for (const c of parts[1]?.cells||[]) if (c.mesh.visible&&!c.front) away.push(c.mesh); if (s.n>700) away.push(parts[0].mesh); away.forEach(m=>{ m.visible=false; }); r.setClearAlpha(0); r.setRenderTarget(glass); r.clear(); r.render(scene,c); r.setRenderTarget(null); r.setClearAlpha(alpha); away.forEach(m=>{ m.visible=true; }); range(parts[0],parts[0].look,s.n);
    scene.onBeforeRender=before; scene.background=paper; r.shadowMap.autoUpdate=auto; hide.forEach(o=>{ o.visible=true; }); solid.scale.y=1; lights.forEach(l=>{ l.position.y*=-1; }); sun.target.position.y*=-1; scene.updateMatrixWorld(true);
  }
  const view=lens(scene,item,{ near:.2,far:1400,room:.95,after:reflect });
  let n=0, first=true; const s={ n:0,l:0,on:0,x:bounds[0][0],z:bounds[0][1],r:bounds[0][2] }, at=V(), round=(x,y,z)=>{ const R=U.uR.value, r=Math.hypot(x,z), a=r/R, q=r>1e-5?(R+y)*Math.sin(a)/r:0; return at.set(x*q,(R+y)*Math.cos(a)-R,z*q); };
  return { width:6,height:4,dir:[.2,.3,1],look:[0,.4,0],
    *more() { yield NEAR; if (parts.length===1) build(NEAR,MAX); },
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), few=clamp(n,0,MAX), k=glide(dt,4), go=(key,to,q=k)=>{ s[key]+=(to-s[key])*q; if (Math.abs(to-s[key])<.0012) s[key]=to; };
      const [bx,bz,br]=bounds[Math.max(1,Math.ceil(few))-1]; go('on',n?1:0,glide(dt,3)); go('l',lg); go('n',few,glide(dt,5)); go('x',bx); go('z',bz); go('r',br); if (Math.abs(s.n-few)<.02) s.n=few;
      if (few>NEAR&&parts.length===1) build(NEAR,MAX);
      const l=s.l, on=s.on, high=smooth(3.62,5.4,s.l), slim=smooth(1.05,.72,view.wide), hot=s.n>.01;
      // Hoe groot de stad in beeld komt, en hoe bol de aarde is.
      const span=mix(1.75,7.2,smooth(0,1.9,l)**.8)+3.4*smooth(1.9,2.7,l)+9*smooth(2.6,3.38,l), zoom=span/s.r, bow=2.2*smooth(3.09,3.42,l)**1.3, ball=bow>.004?span/bow:9000;
      U.uTime.value=t; U.uAmount.value=s.n; U.uZoom.value=zoom; U.uR.value=ball; U.uHigh.value=smooth(.02,.42,high); U.uMist.value=1-on; U.uVeil.value=mix(.55,.16*(1-smooth(1.4,2.4,l)),on); veil.visible=U.uVeil.value>.01; U.uFlat.value=1-smooth(2.0,3.12,l); town.visible=hot; const turn=mix(.10,0,smooth(0,.6,l))+.035*Math.sin(t*.09)*smooth(.2,1,l)+.045*t*high; U.uPlace.value.set(s.x,s.z,Math.cos(turn),Math.sin(turn)); U.uWide.value=Math.min(Math.PI*ball*.999,420);

      parts[0].look=l<3.12?2:1; range(parts[0],parts[0].look,s.n);
      if (parts[1]) { const co=Math.cos(turn), si=Math.sin(turn), E=U.uEye.value, eh=Math.hypot(E.x,E.y+ball,E.z)||1, edge=ball/eh; for (const c of parts[1].cells) { let q=0, near=false; c.front=c.spots.some(([x,z],i)=>c.ids[i]<s.n&&co*(z-s.z)-si*(x-s.x)>s.r*.55); while (q<c.ids.length&&c.ids[q]<s.n) { if (!near) { const u=c.spots[q][0]-s.x, v=c.spots[q][1]-s.z, r=Math.hypot(u,v), a=r*zoom/ball; near=(Math.sin(a)*((co*u+si*v)*E.x+(co*v-si*u)*E.z)/r+Math.cos(a)*(E.y+ball))/eh>edge-.06; } q++; } c.mesh.visible=near; c.geo.setDrawRange(0,c.at[q]); } }

      // De gondel: eerst groot midden in beeld, daarna kleiner op de voorgrond.
      const g=mix(1,mix(.33,.30,smooth(.3,1.6,l)),on), front=span*(mix(1.48,.98,smooth(0,.8,l))+.14*smooth(2.3,3.1,l)), px=mix(0,mix(.75,-.12*span,smooth(0,1,l)),on)*(1-.55*slim*on), pz=mix(0,front+.55,on), bob=.018*Math.sin(t*.9)*g;
      moor.position.copy(round(px,0,pz)); moor.scale.setScalar(Math.max(1e-4,g*(1-smooth(3.10,3.32,l)))); moor.visible=l<3.32||high>.02; boat.position.set(.05*Math.sin(t*.31),bob/g-.01,.03*Math.sin(t*.23)); boat.rotation.set(.018*Math.sin(t*.8),mix(-.24,-.20,on)+.02*Math.sin(t*.27),.010*Math.sin(t*.66)); posts.visible=high<.02; rope.forEach(m=>{ m.visible=high<.02; });

      const tilt=mix(.105,mix(.125,.60,smooth(0,1.7,l))+.05*smooth(1.25,.9,view.wide)*smooth(.6,1.9,l)+.06*smooth(2.4,3.38,l)+.10*high+.10*slim*smooth(.2,1.5,l),on); view.tilt=tilt; view.turn=mix(.05,0,on)*Math.cos(t*.05); view.used=0;
      const put=(x,y,z)=>{ const p=round(x,y,z); view.put(p.x,p.y,p.z); };
      if (on<.999||l<3.10) { // de voorgrond blijft in beeld
        const w=mix(mix(3.15,2.55,slim),2.5,on)*g; view.put(px-w,.5*g,pz); view.put(px+w,1.2*g,pz); view.put(px,mix(-.75,-.9,on)*g,pz+.8*g); if (on<.999) view.put(px,mix(2.75,3.7,slim)*g*(1-on)+.5*on,pz-.9*g); }
      if (on>.001) {
        const e=on, wide=Math.min(span*mix(.98,.90,smooth(.8,1.8,l)),ball*.74)/(1-.10*smooth(.5,1.4,l)+.62*smooth(1.4,2.7,l)*(1-smooth(3.2,3.6,l)))*mix(1,.76,smooth(.64,.42,view.wide)*smooth(.6,1.6,l)); if (high<.999) for (let i=0; i<12; i++) { const a=i/12*tau, x=Math.sin(a)*wide, z=Math.cos(a)*wide, y=(z<.2*wide?.80:.45)*zoom*mix(1.05,.9,smooth(0,1,l)); put(x*e,y*e,z*e+pz*(1-e)); }
        if (s.n>1.5&&l<1.6) { const [x,z]=centre(1), a=(x-s.x)*zoom, b=(z-s.z)*zoom, c=Math.cos(turn), q=Math.sin(turn); view.put((c*a+q*b)*e,1.66*zoom*clamp(s.n-1)*e,(c*b-q*a)*e); }
        if (high>0) { const C=Math.cos(tilt), S=Math.sin(tilt), big=ball*mix(.3,1.17,high); for (let i=0; i<8; i++) { const a=i/8*tau, x=Math.cos(a)*big, y=Math.sin(a)*big; view.put(x,mix(-ball*.12,-ball,high)+y*C,-y*S); } }
      }
      if (high>.02) { const S=ball*.20, far=view.dist*.5; moor.position.set(-ball*.62*(1-.35*slim),mix(0,-ball*.25,high),mix(pz,ball*1.05,high)); moor.scale.setScalar(S*.62*high); boat.rotation.set(.12+.05*Math.sin(t*.4),.55+.12*Math.sin(t*.2),.16+.05*Math.sin(t*.33)); }

      U.uFog.value=mix(mix(17,60,on),46+span*5,smooth(.6,2,l)); U.uClose.value=view.dist*mix(.9,1.15,on);
      const reach=Math.max(3.4,Math.min(span*1.12,11)); if (sun.shadow.camera.right!==reach) { Object.assign(sun.shadow.camera,{ left:-reach,right:reach,top:reach,bottom:-reach }); sun.shadow.camera.updateProjectionMatrix(); }
      sun.target.position.set(0,0,mix(0,span*.12,on)); sun.position.copy(sun.target.position).addScaledVector(KEY,32); sun.shadow.intensity=1-smooth(1.9,2.42,l); parts[0].mesh.castShadow=l<2.42; hull.castShadow=l<2.42;
      hemi.intensity=mix(1.35,1.45,on); sun.intensity=mix(2.7,3.4,on)+.4*high;
    } };
}
