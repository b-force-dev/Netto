// Een lagune waarin per eiland een stukje stad opkomt. Kanalen zijn de ruimte tussen de eilanden.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';

const NEAR=260, MAX=2200, STEP=1.02;
const WALLS=['#f4c98d','#e8936a','#fbe8c4','#d9705a','#f0b27a','#fff0da','#f0a9a0'], ROOFS=['#c9593a','#e07a4a','#a94636','#d3693f','#e8935c'];

// Vaste middelpunten in een spiraal, een beetje verschoven zodat de stad gegroeid lijkt.
const centre=i=>{
  const r=STEP*Math.sqrt(i+.35)*.93, a=i*2.39996;
  return [Math.sin(a)*r+(rnd(i*2.3)-.5)*.62,Math.cos(a)*r+(rnd(i*4.1+3)-.5)*.62];
};
// Het Canal Grande slingert door de stad, hoe groot die ook wordt.
const bank=(x,z)=>x-.75-1.7*Math.sin(z*.42+.5)>0;

// Elk eiland is het gebied dat het dichtst bij zijn middelpunt ligt, min de breedte van een kanaal.
function lots(from,count) {
  const points=Array.from({length:count+220},(_,i)=>centre(i)), grid=new Map(), key=(x,z)=>Math.floor(x/2)+':'+Math.floor(z/2);
  points.forEach(([x,z],i)=>{ const k=key(x,z); grid.has(k)?grid.get(k).push(i):grid.set(k,[i]); });
  return points.slice(from,count).map(([x,z],at)=>{
    const i=at+from, shore=bank(x,z);
    let shape=[[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]], near=null, best=1e9;
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) for (const j of grid.get(key(x+a*2,z+b*2))||[]) {
      if (j===i) continue;
      const dx=points[j][0]-x, dz=points[j][1]-z, d=Math.hypot(dx,dz), nx=dx/d, nz=dz/d;
      if (j<i && d<best) { best=d; near=j; }
      const cut=d/2-.11-(bank(...points[j])!==shore?.13:rnd(Math.min(i,j)*7+Math.max(i,j))>.8?.05:0), next=[];
      for (let q=0; q<shape.length; q++) {
        const A=shape[q], B=shape[(q+1)%shape.length], p=A[0]*nx+A[1]*nz-cut, r=B[0]*nx+B[1]*nz-cut;
        if (p<=0) next.push(A);
        if (p<0!==r<0) { const k=p/(p-r); next.push([A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k]); }
      }
      shape=next;
      if (!shape.length) break;
    }
    return { x,z,shape,near };
  });
}

/* Alle eilanden zitten in één vorm. Elk punt weet bij welk eiland het hoort; de kleurkaart laat ze één voor één opkomen. */
function city(from,to) {
  const pos=[], nor=[], rgb=[], order=[], index=[], glow=[];
  const c=new THREE.Color(), starts=[];
  let id=0;
  const face=(points,n,color,light=0)=>{
    const base=pos.length/3;
    c.set(color);
    for (const p of points) { pos.push(...p); nor.push(...n); rgb.push(c.r,c.g,c.b); order.push(id); glow.push(light); }
    for (let i=2; i<points.length; i++) index.push(base,base+i-1,base+i);
  };
  // Een huis: vier muren, een schilddak en ramen. a = draaiing, w/d = halve maten.
  function house(x,z,a,w,d,y,h,wall,roof,windows,peak=.62) {
    const s=Math.sin(a), k=Math.cos(a), at=(u,v,q)=>[x+u*k+v*s,q,z-u*s+v*k], dir=(u,v,q=0)=>[u*k+v*s,q,-u*s+v*k];
    const sides=[[[-w,d],[w,d],[0,1],w],[[w,d],[w,-d],[1,0],d],[[w,-d],[-w,-d],[0,-1],w],[[-w,-d],[-w,d],[-1,0],d]];
    const e=.022, up=y+h, m=Math.min(w,d)*peak*1.5, ridge=w>d?[[-(w-d),0],[w-d,0]]:[[0,d-w],[0,-(d-w)]];
    for (const [A,B,n,half] of sides) {
      face([at(...A,y),at(...B,y),at(...B,up),at(...A,up)],dir(...n),wall);
      if (!windows) continue;
      const cols=Math.max(1,Math.round(half*2/.105)), rows=Math.max(1,Math.round(h/.135));
      for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) {
        const q=(i+.5)/cols, u=A[0]+(B[0]-A[0])*q+n[0]*.003, v=A[1]+(B[1]-A[1])*q+n[1]*.003, tx=(B[0]-A[0])/(half*2)*.021, tz=(B[1]-A[1])/(half*2)*.021;
        const b=y+h*(j+.3)/rows, t=b+.062, lit=rnd(id*3+i*7+j*13+x*50)>.72;
        face([at(u-tx,v-tz,b),at(u+tx,v+tz,b),at(u+tx,v+tz,t),at(u-tx,v-tz,t)],dir(...n),lit?'#ffe9a0':'#27506b',lit?1:0);
      }
    }
    const W=w+e, D=d+e, corners=[[-W,D],[W,D],[W,-D],[-W,-D]], [L,R]=ridge.map(p=>at(...p,up+m));
    const tops=w>d?[[L,R],[R],[R,L],[L]]:[[L],[L,R],[R],[R,L]];
    // Het dak volgt de nok; de volgorde van de punten loopt altijd tegen de klok in.
    corners.forEach((A,i)=>{
      const B=corners[(i+1)%4], [n]=[sides[i][2]], top=tops[i].slice().reverse();
      face([at(...A,up),at(...B,up),...top],dir(n[0]*.62,n[1]*.62,.78),roof);
    });
  }
  function drum(x,z,y,h,r,R,color,n=8) {
    for (let i=0; i<n; i++) {
      const a=tau*i/n, b=tau*(i+1)/n, m=(a+b)/2, lean=(r-R)/h;
      face([[x+Math.sin(a)*r,y,z+Math.cos(a)*r],[x+Math.sin(b)*r,y,z+Math.cos(b)*r],[x+Math.sin(b)*R,y+h,z+Math.cos(b)*R],[x+Math.sin(a)*R,y+h,z+Math.cos(a)*R]],[Math.sin(m),lean,Math.cos(m)],color);
    }
  }
  const dome=(x,z,y,r,color,n=10)=>{
    let last=[r,0];
    for (let k=1; k<=4; k++) { const q=k/4*Math.PI/2, next=[Math.cos(q)*r,Math.sin(q)*r*1.12]; drum(x,z,y+last[1],next[1]-last[1],last[0],Math.max(.001,next[0]),color,n); last=next; }
  };
  const all=lots(from,to);
  for (const [k,lot] of all.entries()) {
    const i=k+from;
    id=i;
    starts.push(index.length);
    const { x,z,shape,near }=lot, quay=.075, low=-.12, mid=i<NEAR;
    const world=shape.map(([a,b])=>[x+a,z+b]);
    // De veelhoek loopt met de klok mee gezien van boven; draai hem voor vlakken naar buiten.
    for (let q=0; q<world.length; q++) {
      const A=world[(q+1)%world.length], B=world[q], n=[B[1]-A[1],0,A[0]-B[0]], l=Math.hypot(n[0],n[2])||1;
      if (l<.03) continue;
      const out=[-n[0]/l,0,-n[2]/l], sign=out[0]*(A[0]-x)+out[2]*(A[1]-z)<0?-1:1;
      const pts=[[A[0],low,A[1]],[B[0],low,B[1]],[B[0],quay,B[1]],[A[0],quay,A[1]]];
      face(pts,out.map(v=>v*sign),'#f7e6c8');
    }
    face(world.map(([a,b])=>[a,quay,b]).reverse(),[0,1,0],mid?i%4?'#f0d5a8':'#ead0b4':['#cc7a52','#d88a5e','#c26c49'][i%3]);
    const radius=Math.min(...shape.map((A,q)=>{ const B=shape[(q+1)%shape.length], l=Math.hypot(B[0]-A[0],B[1]-A[1]); return l<.02?9:Math.abs(A[0]*(B[1]-A[1])-A[1]*(B[0]-A[0]))/l; }));
    const dice=rnd(i*9.7+2), special=i===0?'tower':i===4||dice<.06?'church':dice<.11?'tower':dice<.2?'garden':'';
    const fine=i<150;
    if (special==='tower') {
      const h=i?1.05+.5*rnd(i):1.75, w=i?.085:.115, tx=x+(i?0:-.12), tz=z-(i?0:.1);
      house(tx,tz,.35,w,w,quay,h,'#cf6d4b',ROOFS[1],false,0);
      house(tx,tz,.35,w*1.12,w*1.12,quay+h,.17,'#fff1d6','#fff1d6',fine,0);
      drum(tx,tz,quay+h+.17,.36,w*1.15,.001,'#5fae95',4);
    }
    if (special==='church') {
      house(x,z,.6,.2,.28,quay,.36,'#fff3dd','#8fbfae',fine,.4);
      drum(x,z,quay+.38,.24,.19,.19,'#fff3dd',10);
      dome(x,z,quay+.62,.23,'#6fb3a4'); drum(x,z,quay+.87,.16,.035,.001,'#ffe08a',5);
      for (const s of [-1,1]) { drum(x+s*.17,z+.2,quay,.62,.045,.045,'#fff3dd',6); drum(x+s*.17,z+.2,quay+.62,.13,.055,.001,'#6fb3a4',6); }
    }
    // Huizen langs de kade, met de gevel naar het water.
    const want=special==='church'?0:mid?99:4;
    let made=0;
    for (let q=0; q<shape.length && made<want; q++) {
      const A=shape[q], B=shape[(q+1)%shape.length], l=Math.hypot(B[0]-A[0],B[1]-A[1]);
      if (l<.2) continue;
      const ux=(B[0]-A[0])/l, uz=(B[1]-A[1])/l, sign=(-uz)*A[0]+ux*A[1]>0?1:-1, nx=-uz*sign, nz=ux*sign;
      const deep=Math.min(.125,radius*.3), count=Math.max(1,Math.floor((l-.12)/.21)), w=(l-.14)/count/2;
      for (let k=0; k<count; k++) {
        const seed=i*31+q*7+k;
        if (special==='garden' && rnd(seed)<.55) continue;
        if (!i && nz>.35) continue; // op het eerste eiland blijft het plein open
        const off=.07+(k+.5)*2*w, px=A[0]+ux*off-nx*(deep+.05), pz=A[1]+uz*off-nz*(deep+.05);
        if (special==='tower' && Math.hypot(px-(i?0:-.12),pz+(i?0:.1))<.2) continue;
        house(x+px,z+pz,Math.atan2(nx,nz),w*(.88+.1*rnd(seed+4)),deep*(.85+.25*rnd(seed+2)),quay,.2+.36*rnd(seed+1)**1.5,WALLS[Math.floor(rnd(seed+5)*7)],ROOFS[Math.floor(rnd(seed*3+1)*5)],fine);
        made++;
      }
    }
    if (mid && !special && radius>.3) house(x,z,rnd(i)*3,.1,.13,quay,.34+.2*rnd(i+6),WALLS[i%7],ROOFS[i%5],false);
    if (special==='garden') for (let k=0; k<(mid?6:2); k++) {
      const a=k*2.4, r=.05+radius*.4*rnd(i+k), X=x+Math.sin(a)*r, Z=z+Math.cos(a)*r;
      drum(X,Z,quay,.34+.16*rnd(k+i),.062,.004,k%2?'#3f9a5d':'#2f7f55',6);
    }
    // Een boogbrug naar het dichtstbijzijnde eiland dat er al ligt.
    if (near!==null) {
      const T=centre(near), dx=T[0]-x, dz=T[1]-z, l=Math.hypot(dx,dz), nx=dx/l, nz=dz/l, mx=(x+T[0])/2, mz=(z+T[1])/2, half=bank(x,z)!==bank(...T)?.3:.19, w=.042, parts=fine?7:3;
      const p=(k,s,y)=>{ const u=-half+2*half*k; return [mx+nx*u-nz*s*w,quay+y+.1*Math.sin(Math.PI*k),mz+nz*u+nx*s*w]; };
      for (let k=0; k<parts; k++) {
        const a=k/parts, b=(k+1)/parts;
        face([p(a,1,.01),p(b,1,.01),p(b,-1,.01),p(a,-1,.01)],[0,1,0],'#fff6e2');
        for (const s of [-1,1]) {
          const pts=[p(a,s,-.05),p(b,s,-.05),p(b,s,.05),p(a,s,.05)];
          face(pts,[-nz*s,0,nx*s],'#fffaf0');
        }
      }
    }
  }
  starts.push(index.length);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setAttribute('order',new THREE.Float32BufferAttribute(order,1));
  geo.setAttribute('lit',new THREE.Float32BufferAttribute(glow,1));
  geo.setIndex(index);
  return { geo,starts,from,to };
}

const time={value:0};
function water(parent) {
  // Rustige rimpels en een zonnebaan. De rand lost op in de achtergrond.
  const m=new THREE.Mesh(new THREE.CircleGeometry(1,96).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,zoom:{value:1}},
    vertexShader:'varying vec2 p,q;uniform float zoom;void main(){q=position.xz;vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec2 p,q;uniform float time;
      void main(){
        float a=sin(p.x*3.1+p.y*7.+time*.8+1.7*sin(p.y*2.3-time*.31)), b=sin(p.y*17.-time*1.05+2.*sin(p.x*2.1+time*.43)+p.x*1.7);
        float r=length(q);
        vec3 col=mix(vec3(.03,.50,.55),vec3(.02,.36,.42),smoothstep(-5.,5.,p.y));
        col+=.035*a+.03*b;
        float sparkle=smoothstep(.93,1.,b)*smoothstep(.2,.9,a);
        col+=vec3(1.,.95,.75)*sparkle*.5;
        gl_FragColor=vec4(col,1.-smoothstep(.55,1.,r));
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder=-2;
  parent.add(m);
  return m;
}

function gondola(parent,kit,signs) {
  const { group,box,rod,ball,disc,curve,solid,mesh }=kit;
  const boat=group(parent);
  const rings=[];
  for (let i=0; i<=24; i++) {
    const k=i/24*2-1, w=.36*Math.pow(1-Math.abs(k)**2.6,.8)+.012, x=k*2.35, y=.98*Math.abs(k)**3.4*(k>0?1.25:1), h=.42*(1-.55*Math.abs(k)**2);
    rings.push([[x,y+h*.92,-w],[x,y+h,-w*.93],[x,y+h*.72,-w*.7],[x,y+h*.72,w*.7],[x,y+h,w*.93],[x,y+h*.92,w],[x,y+h*.2,w*.6],[x,y,0],[x,y+h*.2,-w*.6]]);
  }
  const pos=[], idx=[], n=9;
  rings.forEach(r=>pos.push(...r.flat()));
  for (let i=0; i<24; i++) for (let j=0; j<n; j++) { const a=i*n+j, b=i*n+(j+1)%n; idx.push(a,a+n,b,b,a+n,b+n); }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setIndex(idx); geo.computeVertexNormals();
  mesh(boat,geo,new THREE.MeshStandardMaterial({color:'#1a2138',roughness:.34,side:THREE.DoubleSide}));
  const deck=group(boat);
  for (const s of [-1,1]) curve(deck,'#ffd36a',rings.filter((_,i)=>i%2===0).map(r=>[r[1][0],r[1][1]+.015,s*r[4][2]]),.02);
  // De ijzeren kam op de voorsteven.
  curve(deck,'#eef4ff',[[2.25,1.35,0],[2.42,1.72,0],[2.36,1.98,0],[2.16,1.98,0]],.05);
  for (let i=0; i<5; i++) box(deck,'#eef4ff',2.5,1.28+i*.095,0,.2,.045,.05);
  box(deck,'#d23a45',-.15,.42,0,.95,.12,.5,.05);
  box(deck,'#ea4d56',-.6,.66,0,.14,.52,.52,.06);
  box(deck,'#d23a45',.75,.42,0,.36,.1,.46,.04);
  ball(deck,'#ffd36a',-.6,.95,.2,.05); ball(deck,'#ffd36a',-.6,.95,-.2,.05);
  // Op het startscherm staan er gouden rekentekens op de romp, tussen de sierlijsten.
  if (signs) for (const [x,mark] of [[-.3,'+'],[.28,'×'],[.86,'÷']]) {
    const k=Math.abs(x/2.35), w=.36*Math.pow(1-k**2.6,.8)+.012, y=.98*k**3.4*(x>0?1.25:1), h=.42*(1-.55*k*k);
    kit.sign(deck,'#e0b050',mark,x,y+h*.56,w*.81,.22,.02).rotation.x=Math.atan2(w*.4,h*.72);
  }
  solid(deck);
  // De gondelier roeit met zijn hele lijf mee.
  const man=group(boat,-1.45,.5,0), body=group(man);
  for (const s of [-1,1]) { rod(body,'#22304f',[0,.02,s*.09],[0,.52,s*.07],.075); ball(body,'#15192c',.05,.03,s*.09,.13,.05,.07); }
  for (let i=0; i<6; i++) disc(body,i%2?'#fff8ee':'#e2454f',0,.52+i*.085,0,.155+.012*i,.087,.16+.012*i,14);
  disc(body,'#e2454f',0,1.06,0,.2,.07,.12,14);
  ball(body,'#d9966f',0,1.26,0,.13,.15,.13);
  ball(body,'#d9966f',.13,1.25,0,.03);
  disc(body,'#ffe2a0',0,1.36,0,.27,.03); disc(body,'#ffe2a0',0,1.43,0,.14,.13,.13); disc(body,'#e2454f',0,1.4,0,.145,.05);
  rod(body,'#fff8ee',[0,1,.18],[.3,.86,.3],.055); rod(body,'#d9966f',[.3,.86,.3],[.52,.95,.34],.045);
  rod(body,'#fff8ee',[0,1,-.18],[.28,.72,.02],.055); rod(body,'#d9966f',[.28,.72,.02],[.42,.7,.24],.045);
  solid(body);
  const oar=group(man,.45,.84,.34);
  rod(oar,'#c98a4b',[-.3,.7,.02],[.5,-1.25,.3],.03);
  box(oar,'#e0a862',.56,-1.42,.32,.16,.5,.04,.02).rotation.z=.38;
  solid(oar);
  return { boat,man,oar };
}

export function venice(root,kit,item) {
  mood(root,{sky:1.35,key:3.1,rim:1.1,skyColor:'#fff1dc',groundColor:'#3f9c9c',keyColor:'#ffe2b0',from:[-7,8,5]});
  const lagoon=kit.group(root,0,-1.7,0);
  const sea=water(lagoon);
  sea.scale.set(8.6,1,8.6);
  const amount={value:0}, town=kit.group(lagoon);
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide});
  paint.onBeforeCompile=sh=>{
    sh.uniforms.amount=amount;
    sh.vertexShader='attribute float order,lit;varying float vLit;uniform float amount;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vLit=lit;
      float born=clamp(amount-order,0.,1.);
      transformed.y=mix(-.5,transformed.y,born*born*(3.-2.*born));`);
    sh.fragmentShader='varying float vLit;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vLit*.5;');
  };
  // De buitenwijken komen er pas bij als iemand zo hoog gokt.
  const parts=[];
  const build=(from,to)=>{
    const part=city(from,to);
    part.mesh=kit.mesh(town,part.geo,paint);
    part.mesh.frustumCulled=false;
    parts.push(part);
  };
  build(0,NEAR);
  const boats=gondola(lagoon,kit,item.signs);
  const poles=kit.group(lagoon);
  for (const [x,z,h] of [[-3.35,3,2.1],[-2.95,3.35,1.65],[3.5,2.9,1.85]]) {
    for (let i=0; i<9; i++) kit.disc(poles,i%2?'#fff6e6':'#2f6fd0',x,-.2+h*i/9+h/18,z,.075,h/9,.075,12);
    kit.ball(poles,'#ffd36a',x,h-.16,z,.11);
  }
  kit.solid(poles);
  const isles=follow(5);
  let zoom=1.9, first=true, away=0;
  return {
    height:7.4,width:8.4,dir:[1.2,4.9,10],look:[0,-.95,0],halo:'#2f8f8a',
    set:n=>isles.set(n),
    update(t,dt) {
      time.value=t;
      const n=isles.step(dt), few=Math.min(n,MAX);
      amount.value=few;
      if (few>NEAR && parts.length===1) build(NEAR,MAX);
      for (const { geo,starts,from,to } of parts) geo.setDrawRange(0,starts[clamp(Math.ceil(few),from,to)-from]);
      // De stad vult het beeld steeds verder. Binnen die ruimte worden de eilanden kleiner.
      const size=Math.log10(Math.max(1,n)), wide=1.7+2.1*Math.min(1,size/2)+.3*Math.max(0,size-2);
      const goal=Math.min(2.7,wide/(STEP*.93*Math.sqrt(few+.5)+.35)), k=dt&&!first?1-Math.exp(-dt*6):1;
      zoom+=(goal-zoom)*k;
      town.scale.set(zoom,zoom*(1+.17*Math.min(2,size)),zoom);
      // De gondel ligt eerst midden in beeld en maakt dan plaats voor de stad.
      const aim=n>.5?1:0;
      away+=(aim-away)*k;
      first=false;
      town.position.set(0,.03,-1.05);
      town.rotation.y=.3+.05*Math.sin(t*.2);
      const { boat,man,oar }=boats, big=1.4-.86*away;
      boat.scale.setScalar(big);
      boat.position.set(-.1+.75*away+.28*Math.sin(t*.37),.03*Math.sin(t*1.3)-.1*big,.3+3.35*away);
      boat.rotation.set(.03*Math.sin(t*1.1),-.42+.3*away+.04*Math.sin(t*.37),0);
      man.rotation.z=-.09+.09*Math.sin(t*1.25);
      oar.rotation.z=.12*Math.sin(t*1.25+.6);
    },
  };
}
