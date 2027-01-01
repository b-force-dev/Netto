/* Een groot passagiersvliegtuig komt vlak boven de landingsbaan over je heen, met de wielen uit. Er hangen er precies zoveel onder als de gok.
   Voor elk aantal geldt dezelfde regel: paren naast elkaar in rechte rijen. Geen enkel aantal staat er dus mooier bij dan een ander. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, calm } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { firmament, land, outdoors, sunlight, weather } from './openfield.js';
import { jumbo } from './superjumbo.js';

const mix=(a,b,k)=>a+(b-a)*k, SUN=V(-.62,.66,.42).normalize(), LOW=4.7, MID=35, EXACT=700, MOST=1400; // LOW: zo ver hangen de wielen boven de baan, in meters
const SKY=`const vec3 SUN=vec3(${SUN.toArray().map(v=>v.toFixed(4))});
  vec3 air(vec3 d){ return mix(hex(168.,204.,228.),hex(232.,238.,236.),pow(max(0.,dot(normalize(d),SUN)),2.)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=mix(air(d),hex(88.,158.,218.),smoothstep(0.,.22,h)); c=mix(c,hex(28.,92.,178.),smoothstep(.15,.8,h));
    vec2 q=d.xz/(h+.16); float n=textureLod(grain,q*.10+time*.0006,1.).r*.6+textureLod(grain,q*.31+.3,1.).g*.4, k=smoothstep(.50,.66,n)*smoothstep(.02,.16,h); return mix(c,mix(hex(198.,214.,230.),hex(255.,253.,246.),smoothstep(.72,.54,n)*.6+.4),k*.9); }`;

/* ---------- wielen en poten ---------- : straal 1, as langs z. fine: 2 van dichtbij, 0 als het er honderden zijn. */
const wheel=fine=>bake((g,{ lathe,disc })=>{
  const side=[26,14,7][2-fine]; const tyre=lathe(g,'#25272f',fine===2?[[.56,-.34],[.82,-.37],[.94,-.31],[1,-.18],[1,-.13],[.975,-.125],[.975,-.095],[1,-.09],[1,.09],[.975,.095],[.975,.125],[1,.13],[1,.18],[.94,.31],[.82,.37],[.56,.34]]:fine?[[.56,-.34],[.88,-.35],[1,-.16],[1,.16],[.88,.35],[.56,.34]]:[[.5,-.34],[.93,-.33],[1,0],[.93,.33],[.5,.34]],side); tyre.rotation.x=Math.PI/2;
  for (const s of [-1,1]) { const rim=shine(disc(g,'#eef1f5',0,0,s*.25,.60,.10,.52,fine===2?28:side),.6); rim.rotation.x=s*Math.PI/2; if (!fine) continue; const hub=shine(disc(g,'#9aa5b5',0,0,s*.31,.22,.08,.16,fine===2?16:8),.6); hub.rotation.x=s*Math.PI/2;
    if (fine===2) for (let i=0; i<8; i++) { const a=i/8*tau; disc(g,'#3a404d',Math.sin(a)*.39,Math.cos(a)*.39,s*.302,.062,.01,.062,7).rotation.x=s*Math.PI/2; } }
});
const leg=fine=>bake((g,{ rod,box })=>{ // van y = 0 (as) tot y = 1 (buik); breedte en diepte in wielstralen
  if (!fine) { box(g,'#8b94a3',0,.5,0,.30,1,.30); return; }
  shine(rod(g,'#c2cad6',[0,0,-.95],[0,0,.95],.13),.5); shine(rod(g,'#eef1f6',[0,0,0],[0,.62,0],.17),.7); shine(rod(g,'#dfe5ee',[0,.5,0],[0,1.05,0],.27),.4); shine(rod(g,'#aab3c2',[.12,.2,0],[1.15,1,0],.10),.4); // de kleppen zitten aan de wielkast, zie hieronder
});
/* De wielkast: een donker gat met een rand in de huid van het toestel, met aan weerszijden een klep die eraan vastzit. Maten in wielstralen, de huid op y = 0. */
const bay=fine=>bake((g,{ box })=>{
  box(g,'#14161c',0,.14,0,1.50,.34,1.62); if (!fine) return;
  for (const s of [-1,1]) { box(g,'#aab1bd',0,.10,s*.84,1.66,.34,.09); box(g,'#aab1bd',s*.79,.10,0,.09,.34,1.60); const door=box(g,'#e9e4d8',0,-.36,s*.97,1.50,.66,.06); door.rotation.x=-s*.30; }
});
/* Plek van elk wiel, vanaf de neus gemeten. Er passen er altijd meer bij: eerst onder de romp, dan ook onder de vleugels. */
const between=(list,x)=>{ let i=1; while (i<list.length-1&&list[i][0]<x) i++; const a=list[i-1], b=list[i], k=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0]))); return a.map((v,q)=>v+(b[q]-v)*k); };
const WING=[[3,22,43.6,-3.1],[6,25,43.9,-2.9],[12.5,31.4,45.2,-2.0],[20,36.9,48.2,-.95],[28,42.6,51.2,.4],[35,47.6,53.6,1.8]], KEEL=[[5,-4.0],[9.5,-4.2],[44,-4.2],[48,-3.95],[53,-3.1],[58,-1.9],[64,-.2]];
function belly(x,z) { // onderkant van het vliegtuig op deze plek, of niets
  const q=Math.abs(z); if (q<3.2) { const deep=-4.2*Math.sqrt(1-(Math.min(q,3.1)/3.57)**2)+(between(KEEL,x)[1]+4.2), e=1-((x-33)/14.5)**2-(z/3.75)**2; return x<5||x>62||q>2.45&&(x<23||x>43)?null:Math.min(deep,e>0?-3.3-1.75*Math.sqrt(e):0); }
  if (q>34) return null; const [,from,to,y]=between(WING,q), root=q<4?-1.05*(1-smooth(3.2,3.9,q))*smooth(25,30,x)*smooth(42.5,38.5,x):0; /* de ronde overgang van romp naar vleugel */ return x>from+1&&x<to-1.5?y+root:null;
}
function layout(n) {
  const wheels=[], legs=[]; if (!n) return { wheels,legs,r:1,span:6,from:MID-1,to:MID+1 };
  const P=Math.ceil(n/2), r=1.30*(1+n/10)**-.29, along=3.5*r, across=3.15*r; let cols=Math.max(1,Math.round(Math.sqrt(P*.85)));
  for (;; cols++) {
    const rows=[]; let room=0; for (let j=0; j<140&&room<P; j++) { const x=MID+(j%2?1:-1)*Math.ceil(j/2)*along, row=[]; for (let i=0; i<cols; i++) { const z=(i-(cols-1)/2)*across, top=belly(x,z); if (top!==null) row.push([x,z,top]); } if (row.length) { rows.push(row); room+=row.length; } }
    if (room<P&&cols<60) continue;
    rows.sort((a,b)=>a[0][0]-b[0][0]); let left=P; for (const row of rows) { const take=Math.min(left,row.length), skip=Math.floor((row.length-take)/2); legs.push(...row.slice(skip,skip+take)); left-=take; if (!left) break; }
    break;
  }
  legs.forEach(([x,z],i)=>{ if (i===legs.length-1&&n%2) wheels.push([x,z]); else wheels.push([x,z-.72*r],[x,z+.72*r]); }); return { wheels,legs,r,span:2*Math.max(...legs.map(l=>Math.abs(l[1])))+2.4*r,from:Math.min(...legs.map(l=>l[0]))-r,to:Math.max(...legs.map(l=>l[0]))+r };
}
// Tot EXACT klopt het aantal; daarna komt er bij elke verdubbeling nog een flinke rij bij.
const count=n=>n<=EXACT?n:Math.min(MOST,Math.round(EXACT*(n/EXACT)**.16/2)*2);

/* Kleurstelling: roomwit van voren, een koraalrode zwaai die naar de staart toe alles bedekt, met een gele bies. Plaatnaden van dichtbij. */
const PAINT=`{ vec3 coral=vec3(.80,.115,.07), sun=vec3(1.,.55,.08), cream=vec3(.95,.92,.85), c=diffuseColor.rgb; float side=abs(vAt.z), light=step(.3,min(c.r,min(c.g,c.b)));
  float line=vAt.y-(-5.6+11.*smoothstep(6.,60.,vAt.x)), e=max(fwidth(line),.02), tip=side-33.5-.35*(vAt.x-50.), ew=max(fwidth(tip),.02);
  vec3 body=mix(coral,mix(sun,cream,smoothstep(.62-e,.62+e,line)),smoothstep(-e,e,line)), wing=mix(cream*.93,mix(sun,coral,smoothstep(.9-ew,.9+ew,tip)),smoothstep(-ew,ew,tip));
  bool pod=(length(vec2(side-14.9,vAt.y+3.55))<2.06&&vAt.x<31.7)||(length(vec2(side-25.7,vAt.y+2.05))<2.06&&vAt.x<40.);
  vec3 paint=side<3.95?body:pod?mix(coral,cream,smoothstep(30.2,30.3,side>20.?vAt.x-8.3:vAt.x)):wing;
  if (c.b>c.r*1.8&&vAt.x>45.) { light=1.; paint=side>38.8?coral:mix(coral,sun,smoothstep(.0,.1,.5-abs(vAt.y-1.2*(vAt.x-60.)-2.))); }
  vec2 s=vec2(vAt.x/4.2,side<3.95?atan(vAt.z,-vAt.y)*3.8/1.9:side/2.6); s.x+=.5*mod(floor(s.y),2.); vec2 f=.5-abs(fract(s)-.5), w=fwidth(s); float seam=max((1.-smoothstep(.002,.003+w.x,f.x))*smoothstep(.12,.01,w.x),(1.-smoothstep(.004,.006+w.y,f.y))*smoothstep(.12,.01,w.y));
  paint*=(1.-.13*seam)*(.86+.24*texture2D(grain,vAt.xz*.05).r); diffuseColor.rgb=mix(c,paint,light); }`;
// De baan: beton in platen, strepen, rubbersporen; daarnaast gras.
const STRIP=`{ vec2 p=vAt.xz; float t=length(vSee), side=abs(p.x), a=texture2D(grain,p*.021).r, b=texture2D(grain,p*.13).g, c=mix(.5,texture2D(grain,p*.9).a,smoothstep(40.,8.,t)), m=fwidth(p.x)+.02, v=fwidth(p.y)+.02;
  vec3 road=mix(hex(92.,96.,104.),hex(132.,134.,138.),a*.5+b*.3+c*.4)*(.86+.3*c); vec2 slab=abs(fract(p/vec2(7.5,7.5))-.5)*7.5; road*=1.-.4*max(smoothstep(3.69-m,3.75,slab.x)*smoothstep(.5,.05,m),smoothstep(3.69-v,3.75,slab.y)*smoothstep(.9,.05,v));
  float rubber=(.5+.5*texture2D(grain,vec2(p.x*.35,p.y*.006)).r)*(exp(-pow((side-5.2)/2.6,2.))+.5*exp(-pow(side/2.,2.))); road*=1.-.55*rubber*smoothstep(.3,.7,texture2D(grain,vec2(p.x*.11,p.y*.012)+.3).g);
  float dash=step(abs(fract((p.y-4.)/50.)-.5)*50.,15.)*smoothstep(.45+m,.45,side), edge=smoothstep(.5+m,.5,abs(side-27.5)), bar=smoothstep(3.+m,3.,abs(side-13.))*step(abs(p.y+62.),22.)*step(.28,abs(fract(side/2.)-.5)+.02);
  road=mix(road,hex(236.,236.,228.)*(.78+.3*c),max(max(dash,edge),bar)*(.72+.28*b)); vec3 grass=mix(hex(74.,104.,48.),hex(142.,156.,82.),a*.45+b*.35+c*.25)*(.75+.5*c); grass=mix(grass,hex(70.,96.,66.)*(.7+.5*b),smoothstep(420.,520.,length(p)+80.*(a-.5)));
  diffuseColor.rgb=mix(road,grass,smoothstep(31.-m,31.+m+b*.4,side)); }`;

let shapes;
export function overhead(root,kit) {
  shapes??={ wheels:[2,1,0].map(wheel),legs:[1,0].map(leg),bays:[1,0].map(bay) };
  const scene=root.parent, { group,mesh,batch }=kit, plane=jumbo(), w=weather(SKY,.00042); scene.background=new THREE.Color('#a8cce4');
  const aim=sunlight(scene,{ from:SUN.toArray(),color:'#fff0d4',power:3.6,size:44,sky:'#bcd8f4',ground:'#d9d2c2',fill:2.1,rim:1.0,rimColor:'#ffe9cf',map:2048,soft:3,far:160 }); aim(0,0,-6,44); scene.children.filter(o=>o.isLight)[2].position.set(-6,-3,9); // licht dat van het beton terugkaatst
  firmament(root,w); land(root,w,{ key:'baan',reach:3600,colour:STRIP,height:(x,z)=>{ const r=Math.hypot(x,z); return smooth(40,120,Math.abs(x))*smooth(450,520,r)*(10+5*Math.sin(x*.05)+4*Math.sin(z*.037+x*.09))+smooth(900,3000,r)*(90+60*Math.sin(Math.atan2(x,z)*9+1)+35*Math.sin(Math.atan2(x,z)*21)); } });
  const lamps=batch(root,new THREE.SphereGeometry(.17,8,6),new THREE.MeshBasicMaterial({ color:'#fff3cf' }),84); lamps.update(84,(o,i)=>{ o.position.set(i%2?29.4:-29.4,.22,40-15*Math.floor(i/2)); });
  const craft=group(root,0,LOW,0), body=group(craft,-MID,6.9,0), coat=outdoors(matte({ roughness:.5 }),w,{ colour:PAINT,key:'lak' }), metal=outdoors(matte({ roughness:.6 }),w,{ key:'wiel' }); craft.rotation.set(0,Math.PI/2,0,'YXZ');
  for (const g of [plane.shell,plane.lid]) { const o=mesh(body,g,coat); o.castShadow=o.receiveShadow=true; }
  const sets=shapes.wheels.map((g,i)=>batch(body,g,metal,[90,420,MOST][i])), poles=shapes.legs.map((g,i)=>batch(body,g,metal,i?MOST/2:210)), bays=shapes.bays.map((g,i)=>batch(body,g,metal,i?MOST/2:210)); for (const q of [...sets,...poles,...bays]) q.mesh.receiveShadow=true;
  let plan=layout(0), want=0, far=1, out=0, spin=0, off=1, first=true; const s={ broad:6,from:MID-1,to:MID+1,r:1 }; // s: het stuk met wielen, dat rustig meegroeit
  function lay() {
    const { r,wheels,legs }=plan, k=Math.max(.001,out), drop=-6.9+r+(1-out)*2.4, kind=wheels.length<=90?0:wheels.length<=420?1:2;
    sets.forEach((q,i)=>q.update(i===kind?wheels.length:0,(o,j)=>{ o.position.set(wheels[j][0],drop,wheels[j][1]); o.rotation.z=spin+j; o.scale.setScalar(r*k); }));
    poles.forEach((q,e)=>q.update(e===(kind<2?0:1)?legs.length:0,(o,i)=>{ const [x,z,top]=legs[i]; o.position.set(x,drop,z); o.scale.set(r*k,Math.max(.05,top-drop+.25),r*k*(i===legs.length-1&&wheels.length%2?.55:1)); }));
    bays.forEach((q,e)=>q.update(e===(kind<2?0:1)?legs.length:0,(o,i)=>{ const [x,z,top]=legs[i], e=.3, a=belly(x,z-e)??top, b=belly(x,z+e)??top; o.position.set(x,top-.02,z); o.rotation.x=-Math.atan((b-a)/(2*e)); o.scale.setScalar(r*k); }));
  }
  /* Je staat op de baan en kijkt schuin omhoog. Het toestel hangt met de neus omhoog, dus elke rij wielen zit in beeld onder de vorige.
     De camera loopt zo ver achteruit dat alle wielen er met ruimte omheen in passen. */
  const at=V(), B=V(), R=V(), U=V(), D=V(), EYE=1.5, nose=()=>mix(.27-.15*smooth(14,40,s.to-s.from),.035,Math.min(1,off*1.6)), high=()=>mix(Math.min(15,EYE+.42*Math.max(13,s.broad*2.3)+.10*(s.to-s.from)),LOW,Math.min(1,off*1.15));
  const corner=(i,out)=>{ const x=(i&1?s.to:s.from)-MID, y=i&2?2*s.r:0, z=(i&4?.5:-.5)*s.broad, t=craft.rotation.z, c=Math.cos(t), q=Math.sin(t); return out.set(z,craft.position.y+q*x+c*y,-(c*x-q*y)); };
  function view(dist,wide,tall) { // richting en of alles past
    at.set(-Math.min(12,.20*dist),EYE,dist*.98); let l=9,r=-9,d=9,u=-9; for (let i=0; i<8; i++) { corner(i,D).sub(at); const a=Math.atan2(D.x,-D.z), e=Math.atan2(D.y,Math.hypot(D.x,D.z)); l=Math.min(l,a); r=Math.max(r,a); d=Math.min(d,e); u=Math.max(u,e); }
    return { yaw:(l+r)/2,up:(d+u)/2-.16*tall,ok:(r-l)/2<Math.atan(wide)*.88&&(u-d)/2<Math.atan(tall)*.62 };
  }
  scene.onBeforeRender=(r,_,c)=>{
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let wide=tan*c.aspect, high=tan; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; wide=tan*2*Math.min(x,v.fullWidth-x)/H; high=tan*2*Math.min(y,H-y)/H; }
    let near=13; while (near<160&&!view(near,wide,high).ok) near*=1.03; const dist=mix(near,Math.max(54,17/wide),off), q=view(dist,wide,high), k=Math.min(1,off*1.6), yaw=mix(q.yaw,Math.atan2(-at.x,at.z),k), up=mix(q.up,Math.atan2(LOW+1.55+.035*(dist-15)-EYE,Math.hypot(at.x,at.z)),k);
    B.set(-Math.sin(yaw)*Math.cos(up),-Math.sin(up),Math.cos(yaw)*Math.cos(up)); R.set(B.z,0,-B.x).normalize(); U.crossVectors(B,R); c.matrixWorld.makeBasis(R,U,B).setPosition(at); c.matrixWorldInverse.copy(c.matrixWorld).invert(); if (c.far<5000||c.near<.3) { c.near=.4; c.far=6000; c.updateProjectionMatrix(); }
  };
  return { width:8,height:8,dir:[0,0,1],look:[0,5,0],
    set(v) { if (v===want) return; out=!want||!v?0:Math.min(out,.8); want=v; far=v?.55*Math.max(0,Math.log10(v/EXACT))/6.2:1; plan=layout(count(v)); lay(); },
    update(t,dt) {
      if (first) { const pool=scene.children.find(o=>o.isSprite); if (pool) pool.visible=false; }
      const k=first||calm()?1:glide(dt,5); w.u.time.value=t; out=want?out+(1-out)*k:0; if (out>.999) out=1; for (const [key,to] of [['broad',plan.span],['from',plan.from],['to',plan.to],['r',plan.r]]) s[key]+=(to-s[key])*k; off+=(far-off)*(first||calm()?1:glide(dt,3.2)); spin=(spin+dt*3)%tau; if (want) lay(); first=false;
      craft.position.y=high()+.10*Math.sin(t*.7); craft.rotation.z=-nose()+.004*Math.sin(t*.5); craft.rotation.x=.010*Math.sin(t*.43);
    },
  };
}
