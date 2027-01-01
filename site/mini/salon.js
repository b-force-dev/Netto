// Een salon in Salzburg bij kaarslicht: zijden panelen, een spiegel, hoge ramen op de vesting in de sneeuw, en een gedekte ronde tafel.
// Het tafelblad ligt op nul. De wand is één vlak; alles erop is iets onscherp getekend, zoals een lens dat ziet.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise, wire } from '../clay.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { GLEAM, notes } from './confection.js';

export const FLOOR=-14.5, WALL=-40, HIGH=58, ROUND=11.5;
export const white=g=>g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));
const canvas=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; };

// De vesting op haar rots, met torens. x van 0 tot 1, h: hoogte van een eenheid.
export function fortress(x,X,Y,s,wall,roof,lit) {
  const box=(a,b,w,h)=>{ x.fillStyle=wall; x.fillRect(X+a*s,Y-(b+h)*s,w*s,h*s); }, cap=(a,b,w,h)=>{ x.fillStyle=roof; x.beginPath(); x.moveTo(X+(a-.02)*s,Y-b*s); x.lineTo(X+(a+w*.12)*s,Y-(b+h)*s); x.lineTo(X+(a+w*.88)*s,Y-(b+h)*s); x.lineTo(X+(a+w+.02)*s,Y-b*s); x.fill(); };
  for (const [a,b,w,h,r] of [[-.95,-.1,1.9,.26,0],[-.80,.1,.34,.28,.10],[-.46,.1,.62,.40,.14],[-.28,.42,.26,.30,.13],[.10,.1,.30,.30,.12],[.40,.05,.22,.44,.16],[.62,-.02,.30,.22,.09]]) { box(a,b,w,h); if (r) cap(a,b+h,w,r); }
  x.fillStyle=lit; for (let i=0; i<26; i++) if (rnd(i*3+1)<.75) x.fillRect(X+(-.76+rnd(i)*1.5)*s,Y-(.12+.30*rnd(i+7))*s,.018*s,.030*s);
}
const view=()=>canvas(384,768,(x,w,h)=>{
  const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#141b52'],[.42,'#2b3f90'],[.66,'#6f7fc6'],[.78,'#c4a9cf'],[1,'#7f86bd']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<70; i++) { x.fillStyle=`rgba(255,250,235,${.25+.7*rnd(i)})`; x.beginPath(); x.arc(rnd(i*3)*w,rnd(i*5+1)*h*.52,.8+1.3*rnd(i+9),0,tau); x.fill(); }
  const m=x.createRadialGradient(92,150,6,92,150,120); m.addColorStop(0,'#fff8e2'); m.addColorStop(.17,'#fff4d6'); m.addColorStop(.20,'#b9c4ff66'); m.addColorStop(1,'#b9c4ff00'); x.fillStyle=m; x.fillRect(0,0,w,h);
  for (const [base,c,snow,k] of [[.66,'#5b69b4','#c9d2f6',1],[.72,'#3f4c97','#a7b4e8',2]]) { const sg=x.createLinearGradient(0,h*(base-.17),0,h*base); sg.addColorStop(0,snow); sg.addColorStop(.45,snow); sg.addColorStop(1,c); x.fillStyle=sg; x.beginPath(); x.moveTo(0,h); const P=[]; for (let i=0; i<=40; i++) { const y=h*base-h*.15*noise(i*.23*k+3,k,1)-h*.05*noise(i*.9,k,4); P.push([i/40*w,y]); x.lineTo(i/40*w,y); } x.lineTo(w,h); x.fill(); for (let i=1; i<40; i+=1) { const [a,b]=P[i]; x.fillStyle=c+'88'; x.beginPath(); x.moveTo(a,b); x.lineTo(a+4+8*rnd(i),b+30+40*rnd(i*3)); x.lineTo(a+15,b+60); x.lineTo(a+16,b+20); x.fill(); } }
  { const q=x.createLinearGradient(0,h*.70,0,h*.90); q.addColorStop(0,'#c6cff4'); q.addColorStop(.25,'#8d9ad8'); q.addColorStop(1,'#343a7c'); x.fillStyle=q; } x.beginPath(); x.moveTo(60,h); x.quadraticCurveTo(120,h*.735,150,h*.715); x.lineTo(330,h*.715); x.quadraticCurveTo(360,h*.76,w,h*.80); x.lineTo(w,h); x.fill(); fortress(x,236,h*.72,104,'#d8cbd8','#4c4d86','#ffce7a');
  for (let i=0; i<26; i++) { const X=rnd(i*7)*w, Y=h*(.86+.12*rnd(i*3)), W=26+30*rnd(i), H=30+34*rnd(i+2); x.fillStyle='#3a3b78'; x.fillRect(X,Y-H,W,H+90); x.fillStyle='#dfe4fb'; x.beginPath(); x.moveTo(X-3,Y-H); x.lineTo(X+W/2,Y-H-W*.45); x.lineTo(X+W+3,Y-H); x.fill(); x.fillStyle='#ffcf80'; for (let k=0; k<5; k++) if (rnd(i+k*9)<.6) x.fillRect(X+5+(k%3)*W*.28,Y-H+9+(k>2?15:0),4.5,7); }
  for (const X of [70,104]) { x.fillStyle='#46478a'; x.fillRect(X-9,h*.80,18,120); x.fillStyle='#5f8f9c'; x.beginPath(); x.ellipse(X,h*.80,12,16,0,Math.PI,0); x.fill(); x.fillRect(X-1.5,h*.755,3,16); }
});

/* Wand, vloer, plafond en tafelkleed in één shader: dat scheelt drie keer wachten bij het openen. uKind zegt welke het is. */
const ROOM=`if (uKind<.5) { /* De wand herhaalt zich elke 48: om en om een paneel met spiegel en een raam. */
    vec2 p=vP.xy; float a=mod(p.x+9.+24.,48.)-24., w=24.-abs(a), side=sign(a), B=.22; vec3 ivory=hex(214.,190.,160.), gold=hex(226.,168.,84.);
    c=ivory*(.90+.10*texture2D(uGrit,p*.02).r); float pil=smoothstep(.0,.5,abs(abs(a)-13.)-.9); c*=mix(.86,1.,pil);
    // Zijden paneel met een ingeweven bloemmotief, in een dubbele gouden lijst.
    vec2 q=vec2(a,p.y-15.); float d=box(q,vec2(10.4,17.5),.2), corner=length(abs(q)-vec2(10.4,17.5))-2.6; d=max(d,-corner);
    vec2 s=vec2(a/5.2,p.y/7.4); s.x+=.5*mod(floor(s.y),2.); vec2 f=fract(s)-.5; float r=length(f*vec2(1.,1.25)), an=atan(f.x,f.y); float leaf=smoothstep(.03,-.03,r-.27-.09*cos(an*5.)-.03*cos(an*10.))-smoothstep(.02,-.02,r-.13-.03*cos(an*8.)); float ogee=smoothstep(.05,.0,abs(r-.47));
    vec3 silk=mix(hex(150.,72.,104.),hex(196.,116.,138.),clamp(leaf*.8+ogee*.5,0.,1.))*(.88+.16*texture2D(uGrit,p*vec2(.05,.4)).a); c=mix(c,silk,smoothstep(B,-B,d));
    for (int i=0; i<2; i++) { float e=abs(d-(i==0?.35:-1.2))-(i==0?.42:.16), n=clamp((d-(i==0?.35:-1.2))/(i==0?.42:.16),-1.,1.); float up=dot(normalize(vec2(q.x*.2,q.y)),vec2(-.4,.9)); c=mix(c,gold*(.62+.42*n*sign(up)+.30*(1.-n*n)),smoothstep(B,-B*.6,e)); }
    // Ovale spiegel: daarin de donkere zaal met wazige kaarsjes.
    vec2 m=vec2(a,p.y-9.5)/vec2(4.9,6.4); float o=(length(m)-1.)*5.6, ro=atan(m.x,m.y); vec3 glass=mix(hex(58.,34.,52.),hex(120.,74.,72.),smoothstep(-1.,1.,m.y+.3*m.x)); for (int i=0; i<10; i++) { float n=float(i), h=(n-4.5)/4.5; vec2 k=vec2(h*.46,.30+(mod(n,2.)<.5?.10:-.04)-.16*sqrt(1.-h*h)); float z=length((m-k)*vec2(1.,1.3)); glass+=hex(255.,176.,86.)*(.42*smoothstep(.085,.045,z)+.30*exp(-z*z*60.)); } c=mix(c,glass,smoothstep(B,-B,o)); glow+=glass*.34*smoothstep(B,-B,o);
    float rim=.75+.32*cos(ro*14.)*step(.0,o); c=mix(c,gold*(.60+.5*smoothstep(.9,.0,abs(o-.35))*(.75+.4*sin(ro+2.6))),smoothstep(B,-B,abs(o-.3)-rim)); float crest=length(vec2(a,(p.y-17.2)*.9))-2.1-.35*cos(atan(a,p.y-17.2)*5.); c=mix(c,gold*(.72+.4*smoothstep(.4,-1.4,crest)),smoothstep(B,-B,crest)*step(15.9,p.y));
    // Lambrisering, plint en kroonlijst.
    float low=smoothstep(-3.6,-3.9,p.y); vec3 dado=ivory*.92; float dd=box(vec2(a,p.y+9.),vec2(9.6,3.4),.3); dado=mix(dado,gold*.9,smoothstep(B,-B,abs(dd)-.14)); c=mix(c,dado,low); c=mix(c,ivory*(1.05-.5*smoothstep(-3.2,-4.,p.y)),smoothstep(B,-B,abs(p.y+3.6)-.45)); c=mix(c,ivory*.8,smoothstep(-13.,-13.3,p.y)); float cr=smoothstep(47.,47.5,p.y); c=mix(c,ivory*(.72+.22*sin(p.y*1.4)),cr); c=mix(c,gold*.9,smoothstep(.4,.2,abs(p.y-47.4)));
    // Raam met een boog, roeden en zware fluwelen gordijnen.
    float arch=p.y<27.?abs(w)-7.6:length(vec2(w,p.y-27.))-7.6, open=max(arch,-3.2-p.y+.0); c=mix(c,ivory*1.02,smoothstep(B,-B,abs(open-.55)-.7)); c=mix(c,gold,smoothstep(B,-B,abs(open-1.35)-.14));
    vec2 v=vec2((a>0.?-w:w)/16.+.5,(p.y+3.4)/38.); vec3 night=texture2D(uView,v,1.2).rgb; float bars=min(abs(w)-.0,abs(mod(p.y+3.4,7.6)-3.8)); bars=min(bars,abs(abs(w)-3.9)+.14); night=mix(night,ivory*.62,smoothstep(.26+B,.26-B*.4,bars)); float in_=smoothstep(B,-B,open); c=mix(c,vec3(0.),in_); glow+=night*.62*in_;
    float t=clamp((p.y-6.)/26.,-.9,1.), tie=exp(-pow((p.y-5.)/4.2,2.)), edge=mix(10.2,1.9,smoothstep(.0,1.,t))-1.4*tie*0.; edge=mix(edge,8.2,smoothstep(4.,-10.,p.y)); float cur=max(edge-abs(w),abs(w)-13.2+3.*tie); cur=max(cur,p.y-37.5); float fold=sin((abs(w)-edge*.55)*(2.1+1.6*tie)+p.y*.05*(1.-tie)); vec3 vel=hex(112.,28.,52.)*(.62+.55*fold*fold*step(0.,fold)+.18*fold); vel=mix(vel,gold,smoothstep(.45,.2,abs(cur+.55))); vel=mix(vel,gold*1.05,smoothstep(B,-B,abs(p.y-5.)-.7)*step(cur,0.)); c=mix(c,vel,smoothstep(B,-B,cur)); glow*=smoothstep(-B,B,cur);
    float pel=box(vec2(w,p.y-39.5),vec2(14.,3.3+.9*cos(w*.9)),.3); vec3 pv=hex(120.,30.,54.)*(.75+.3*sin(w*1.8)); pv=mix(pv,gold,smoothstep(.55,.3,abs(pel+.4))); if (pel<B) { float k=smoothstep(B,-B,pel); c=mix(c,pv,k); glow*=1.-k; }
    // Licht van de kaarsen naast de spiegel, en de zaal die naar boven donker wordt.
    float lamp=0.; for (int i=0; i<2; i++) { vec2 l=vec2(i==0?-7.6:7.6,6.); lamp+=1./(1.+dot(vec2(a,p.y)-l,vec2(a,p.y)-l)*.028); } c*=.58+1.2*lamp+.30*uFire; glow+=c*vec3(1.,.62,.36)*(.10+.62*lamp); c*=mix(1.,.45,smoothstep(20.,54.,p.y)); c*=vec3(1.05,.92,.86); }
    else if (uKind<1.5) { /* vloer */ vec2 p=vP.xz, g=p/5.6, id=floor(g), f=fract(g); float q=mod(id.x+id.y,2.), k=q>.5?f.x:f.y, n=floor(k*4.), e=abs(fract(k*4.)-.5); vec2 h=q>.5?p.yx:p; float grain=texture2D(uGrit,h*vec2(.012,.09)+n*.37+id*.13).r; c=mix(hex(112.,62.,38.),hex(166.,104.,64.),grain*.8+.25*fract(sin(dot(id,vec2(3.1,7.7))+n*2.3)*43.7)); c*=1.-.5*smoothstep(.44,.5,e); c*=1.-.4*smoothstep(.485,.5,max(abs(f.x-.5),abs(f.y-.5)));
    c*=.42+.4*exp(-dot(p,p)*.0006)+.12*uFire; vec2 b=vec2(mod(p.x-15.-(p.y+40.)*.35+24.,48.)-24.,p.y+22.); float pane=smoothstep(1.4,-1.4,box(b,vec2(6.4,13.),.5))*smoothstep(.2,1.3,abs(mod(b.y+4.,8.)-4.))*smoothstep(.2,1.1,abs(b.x)); glow+=hex(80.,104.,200.)*.20*pane*(.5+grain); }
    else if (uKind<2.5) { /* plafond */ c=hex(150.,122.,112.)*(.34+.25*exp(-dot(vP.xz,vP.xz)*.0005)); }
    else { /* kleed */ float r=length(vP.xz), an=atan(vP.x,vP.z); vec2 p=vP.y>-.5?vP.xz:vec2(an*11.5,vP.y); vec2 g=p/2.6; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float z=length(f), t=atan(f.x,f.y), w=smoothstep(.04,-.04,z-.30-.08*cos(t*6.))-smoothstep(.03,-.03,z-.14-.03*cos(t*4.)); c=mix(hex(226.,204.,184.),hex(246.,230.,212.),.45+.5*w)*(.94+.08*texture2D(uGrit,p*.7).a); if (vP.y<-14.) c=mix(c,hex(222.,168.,92.),.7); c*=mix(1.,.55,smoothstep(0.,-13.,vP.y)); glow+=c*vec3(1.,.52,.22)*uFire*.20*exp(-r*r*.012)*step(-.5,vP.y); }`;

export function salon(U) {
  const all=new THREE.Group(), u={ ...U,uView:{ value:view() } }, own=(kind,o={})=>{ const m=new THREE.MeshStandardMaterial({ roughness:.85,...o }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,{ uKind:{ value:kind } }); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader=`varying vec3 vP; uniform sampler2D uGrit, uView; uniform float uKind;\n${GLEAM} float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }\n`+s.fragmentShader.replace('#include <color_fragment>',`vec3 c=vec3(1.), glow=vec3(0.); ${ROOM} diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glow;'); }; m.customProgramCacheKey=()=>'salon'; return m; };
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(420,HIGH-FLOOR).translate(0,(HIGH+FLOOR)/2,0),own(0)); wall.position.z=WALL; all.add(wall);
  const flat=own(1,{ roughness:.55 });
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(420,330).rotateX(-Math.PI/2).translate(0,0,120),flat); floor.position.y=FLOOR; all.add(floor); floor.receiveShadow=true;
  const roof=new THREE.Mesh(new THREE.PlaneGeometry(420,330).rotateX(Math.PI/2).translate(0,0,120),own(2)); roof.position.y=HIGH; all.add(roof);

  /* De tafel: een wit damasten kleed in plooien tot op de vloer. */
  const S=128, rows=[[0,0,0],[.5,0,0],[.80,0,0],[.955,0,0],[.99,-.012,.0],[1.0,-.06,.02],[1.005,-.22,.4],[1.02,-.55,.9],[1.05,-.95,1.1],[1.075,-1.26,1.2]], pos=[], idx=[]; for (let j=0; j<rows.length; j++) for (let i=0; i<=S; i++) { const [r,y,k]=rows[j], a=i/S*tau, w=1+.034*k*Math.sin(a*17+.9*Math.sin(a*3))+.016*k*Math.sin(a*29+2); pos.push(Math.sin(a)*r*w*ROUND,y*ROUND,Math.cos(a)*r*w*ROUND); if (i<S&&j<rows.length-1) { const p=j*(S+1)+i; idx.push(p,p+S+1,p+1,p+1,p+S+1,p+S+2); } }
  const cloth=new THREE.BufferGeometry(); cloth.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); cloth.setIndex(idx); cloth.computeVertexNormals();
  const table=new THREE.Mesh(cloth,own(3,{ roughness:.92 })); table.receiveShadow=true; all.add(table);

  // Op tafel: de partituur die net af is, een inktpot met een ganzenveer, en een kandelaar.
  const wares=new THREE.Group(); all.add(wares); /* papier en veer: één soort stof, dus één shader */ const blank=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1); blank.colorSpace=THREE.SRGBColorSpace; blank.needsUpdate=true; const score=new THREE.MeshStandardMaterial({ map:notes(384,512,7,3),vertexColors:true,roughness:.9,side:2 });
  for (const [x,z,a,y] of [[-6.6,5.0,.42,.05],[-7.6,3.3,.12,.03]]) { const g=new THREE.PlaneGeometry(3.3,4.4,10,12), P=g.attributes.position; for (let i=0; i<P.count; i++) { const u=P.getX(i)/1.65, v=P.getY(i)/2.2; P.setZ(i,.10*Math.sin(u*2+v)+.10+.34*Math.max(0,u*.6+v*.7-.7)**2*2+.24*Math.max(0,-v-.62)**2*3); } g.computeVertexNormals(); const m=new THREE.Mesh(white(g).rotateX(-Math.PI/2),score); m.position.set(x,y,z); m.rotation.y=a; m.castShadow=m.receiveShadow=true; wares.add(m); }
  const brass='#dba44c', pot=bake((g,{ lathe,box,curve })=>{ const s=shine; s(lathe(g,'#24304f',[[0,0],[.62,0],[.70,.10],[.72,.55],[.58,.78],[.30,.86],[.32,1.0],[.22,1.0],[.22,.8]],28),.95).position.set(-4.1,0,6.6); s(lathe(g,brass,[[.66,.09],[.75,.12],[.75,.18],[.66,.21]],28),.95).position.set(-4.1,0,6.6); }), quill=new THREE.PlaneGeometry(1,1,6,26), Q=quill.attributes.position, qc=[]; for (let i=0; i<Q.count; i++) { const v=Q.getY(i)+.5, u=Q.getX(i)*2, w=v<.28?.025:.40*Math.sin(Math.PI*Math.min(1,((v-.26)/.74)**.6))**.6*(u<0?1:.62), cut=1-.10*Math.abs(Math.sin(v*31+u*2))*Math.abs(u); Q.setXYZ(i,u*w*cut-.9*v*v,v*5.2,.12*Math.abs(u)*w+.3*v*v); const k=.80+.2*Math.abs(u)*(1-v*.3)+(Math.abs(u)<.2?-.2:0); qc.push(k,k*.96,k*.90); } quill.setAttribute('color',new THREE.Float32BufferAttribute(qc,3)); quill.computeVertexNormals(); const qm=new THREE.Mesh(quill,new THREE.MeshStandardMaterial({ map:blank,vertexColors:true,side:2,roughness:.8 })); qm.position.set(-4.1,.35,6.6); qm.rotation.set(.12,.5,.10); qm.castShadow=true; wares.add(qm);
  const arm=[], wicks=[]; const cx=-8.4, cz=-3.6; for (const [i,a] of [[0,0],[1,.9],[2,.9+tau/3],[3,.9+tau*2/3]]) { const r=i?1.75:0, x=cx+Math.sin(a)*r, z=cz+Math.cos(a)*r, y=i?5.9:6.9; if (i) arm.push([wire([[cx,4.2,cz],[cx+Math.sin(a)*.7,3.7,cz+Math.cos(a)*.7],[cx+Math.sin(a)*1.5,4.3,cz+Math.cos(a)*1.5],[x,y-.4,z]],.085,7,18),brass,{ gloss:.95 }]); arm.push([new THREE.LatheGeometry([[0,-.45],[.16,-.40],[.12,-.25],[.42,-.06],[.44,0],[.20,.02],[.20,.35],[0,.35]].map(p=>new THREE.Vector2(...p)),18).translate(x,y,z),brass,{ gloss:.95 }],[new THREE.CylinderGeometry(.15,.17,2.3-.5*(i%3),14).translate(x,y+1.3-.25*(i%3),z),'#f6e2bd',{ gloss:.35 }]); wicks.push([x,y+2.44-.5*(i%3),z]); }
  arm.push([new THREE.LatheGeometry([[0,0],[1.25,0],[1.3,.12],[1.0,.30],[.45,.55],[.22,1.1],[.38,1.6],[.18,2.0],[.16,3.2],[.40,3.7],[.40,4.2],[.17,4.6],[.17,6.6],[0,6.6]].map(p=>new THREE.Vector2(...p)),26).translate(cx,0,cz),brass,{ gloss:.95 }]);
  return { all,table,wares,score,wicks,metal:join([[pot],...arm]),sconces:[-7.6,7.6].flatMap(x=>[[x-9,6,WALL+2.4],[x+39,6,WALL+2.4],[x-57,6,WALL+2.4]]) };
}
void smooth;
