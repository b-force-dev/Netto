/* De toren met drie getrapte vleugels in het blauwe uur, met precies zoveel verdiepingen als de gok: van een zeer luxe bungalow met rode loper
   tot een naald door de wolken en verder, langs satellieten. Zonder gok wordt er nog gebouwd. Eén eenheid is tien meter, een verdieping is 3,6 meter. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, lens, shadows } from './optics.js';
import { AIR, SKY, gulf, paint, shared } from './gulf.js';

const FLOOR=.36, OUT=3.75, STEPS=[17,27,37,47,57,67], WIDE=12, mix=(a,b,k)=>a+(b-a)*k;
// Halve breedte van de toren: groeit rustig door, zonder knik.
const reach=n=>2.0*n**.2*(1+n/500)**.9;

/* Vorm op hoogte 0..1 en straal 0..1. top = eigen dak van elk deel, wall loopt langs de gevel, cap = 1 op een dak. */
function tower() {
  const out={ pos:[],nor:[],info:[],index:[] };
  function prism(points,top) {
    const base=out.pos.length/3, n=points.length; let walk=0;
    for (let i=0; i<=n; i++) { const [x,z]=points[i%n], [px,pz]=points[(i+n-1)%n], [qx,qz]=points[(i+1)%n]; if (i) walk+=Math.hypot(x-px,z-pz); const nx=qz-pz, nz=-(qx-px), l=Math.hypot(nx,nz)||1; for (const y of [0,top]) { out.pos.push(x/67,y,z/67); out.nor.push(nx/l,0,nz/l); out.info.push(walk/67,0,top); } if (i<n) { const a=base+i*2; out.index.push(a,a+1,a+2,a+1,a+3,a+2); } }
    const roof=out.pos.length/3, c=points.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]); [c,...points].forEach(([x,z],i)=>{ out.pos.push(x/67,top,z/67); out.nor.push(0,1,0); out.info.push(i?0:1,1,top); }); for (let i=0; i<n; i++) out.index.push(roof,roof+1+(i+1)%n,roof+1+i);
  }
  const circle=(r,n=30)=>Array.from({ length:n },(_,i)=>{ const a=-i/n*tau; return [Math.sin(a)*r,Math.cos(a)*r]; });
  for (let w=0; w<3; w++) { const a=w/3*tau+Math.PI/3, s=Math.sin(a), c=Math.cos(a), turn=([x,z])=>[x*c+z*s,-x*s+z*c];
    STEPS.forEach((far,i)=>{ // elke trap verspringt per vleugel, als een wenteltrap; een ronde neus met schouders ernaast
      const top=.945-(i*3+w)*.0505, wide=WIDE*(1-.045*i), nose=Array.from({ length:19 },(_,k)=>{ const q=k/18*Math.PI; return [Math.cos(q)*wide*.74,far-wide*.72+Math.sin(q)*wide*.72]; });
      prism([[wide*.74,0],...nose,[-wide*.74,0]].map(turn),top); if (i) prism([[wide*1.02,0],[wide*1.02,far-wide*1.35],[wide*.94,far-wide*1.12],[wide*.70,far-wide*1.02],[-wide*.70,far-wide*1.02],[-wide*.94,far-wide*1.12],[-wide*1.02,far-wide*1.35],[-wide*1.02,0]].map(turn),top-.017); }); }
  prism(circle(13.5),.972); prism(circle(10.4),1);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(out.pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(out.nor,3)); g.setAttribute('info',new THREE.Float32BufferAttribute(out.info,3)); g.setIndex(out.index); return g;
}
/* Glas en staal. uFloors = aantal verdiepingen, uSize = straal en hoogte in eenheden. Elke verdieping heeft een lichte vloerrand; daken vallen op hele verdiepingen. */
const facade=(u,own)=>paint(u,`attribute vec3 info; uniform float uFloors; uniform vec2 uSize; varying vec3 n, p, i; varying float up; void main(){ float y=position.y<.0001?0.:max(1.,ceil(position.y*uFloors-.001)); i=vec3(info.x*uSize.x,info.y,max(1.,ceil(info.z*uFloors-.001))); up=y; n=normal; vec4 w=modelMatrix*vec4(position.x*uSize.x,y/uFloors*uSize.y,position.z*uSize.x,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  `uniform float uFloors, uSpace; uniform vec2 uSize; varying vec3 n, p, i; varying float up;
    // Een kamer achter glas: de blik loopt door tot wand, vloer of plafond.
    vec3 room(vec2 c, vec3 v, vec3 N, vec2 size, float deep, float seed){ vec2 f=fract(c), id=floor(c); float a=h21(id+seed), b=h21(id*1.9+seed+3.); vec3 d=vec3(dot(v,vec3(-N.z,0.,N.x))/size.x,v.y/size.y,max(.03,-dot(v,N))/deep); d.xy+=vec2(1e-4); vec3 k=vec3((step(0.,d.x)-f.x)/d.x,(step(0.,d.y)-f.y)/d.y,1./d.z); float t=min(k.x,min(k.y,k.z)); vec3 h=vec3(f,0.)+d*t;
      vec3 wall=mix(mix(vec3(1.,.47,.17),vec3(1.,.66,.34),b),vec3(.60,.72,1.),step(.93,b)), o; if (t==k.z) { o=wall*(.50+.34*h.y); o=mix(o,wall.bgr*.45+.1,step(.5,b)*step(abs(h.x-.5),.17)*step(abs(h.y-.60),.13)); o*=1.-.65*step(h.y,.30)*step(abs(h.x-.35-.3*a),.26); } else if (t==k.y) o=d.y>0.?wall*(.62+1.7*smoothstep(.20,.05,length(h.xz-vec2(.5,.45)))):wall*vec3(.55,.40,.32)*.7; else o=wall*(.34+.22*h.y);
      return o*(1.12-.42*h.z)*(.55+.75*a); }
    void main(){ vec3 N=normalize(n), v=normalize(p-cameraPosition), c; vec3 amb=uSpace>.5?vec3(.10,.14,.34):dusk(vec3(N.x,.5,N.z)); float rim=pow(clamp(dot(N,normalize(vec3(WEST.x,.10,WEST.y))),0.,1.),1.5), g=uSize.y/uFloors;
      if (i.y>.5) { float e=i.x*.6, px=fwidth(e); c=hex(150.,156.,176.)*(uSpace>.5?vec3(.10,.13,.30):dusk(vec3(0.,1.,0.))*1.8+.08); c*=.86+.14*step(.06,abs(fract(e*3.)-.5)); c+=vec3(1.,.70,.38)*(.55*smoothstep(.10+px,.0,abs(e-.07))+.20*exp(-e*2.2)); }
      else { float f=fract(up-.0001), id=floor(up-.0001), fw=fwidth(up), x=i.x/.27, xw=fwidth(x), seeF=1.-smoothstep(.10,.40,fw), seeX=1.-smoothstep(.10,.40,xw), near=seeF*seeX, lobby=1.-step(1.,id), face=floor(N.x*4.)*3.+floor(N.z*4.);
        vec3 R=reflect(v,N), mirror=uSpace>.5?mix(vec3(.03,.05,.16),vec3(1.,.55,.28),pow(clamp(dot(normalize(R.xz+1e-4),WEST),0.,1.),4.)*.5):dusk(vec3(R.x,abs(R.y)*.8+.03,R.z)); float F=.26+.70*pow(1.-abs(dot(v,N)),3.);
        c=hex(58.,84.,130.)*amb*.50+mirror*F*.72; vec2 bay=vec2(x*.5,up); float lit=step(.50,h21(floor(bay)+vec2(31.,7.))); vec4 L=panes(vec2(x*.5,up),31.,.42); vec3 far=c*(1.-.25*L.a)+L.rgb*1.2;
        vec3 deep=c+room(bay,v,N,vec2(.54,g),.62,31.)*lit*.98; vec3 glass=mix(far,deep,near);
        // De lobby: houten wand met lichtkegels, zitjes, staande lampen en hier en daar een gordijn, elk op eigen diepte.
        float slide=clamp(dot(v,vec3(-N.z,0.,N.x))/max(.3,-dot(v,N)),-2.4,2.4), bx=x*.5+slide*1.0, mx=x*.5+slide*.5, fb=fract(bx)-.5, fm=fract(mx)-.5, hm=h21(vec2(floor(mx),3.)), y1=1.-f; vec3 hall=mix(vec3(.36,.13,.05),vec3(.62,.29,.11),h21(vec2(floor(bx*2.),8.)))*(.55+.75*exp(-y1*2.)); hall+=vec3(1.,.62,.28)*exp(-pow(fb/(.07+.42*y1),2.))*exp(-y1*1.7)*1.15; hall=mix(hall,vec3(.10,.035,.03),step(hm,.45)*step(f,.20+.10*step(.24,abs(fm)))*step(abs(fm),.34)*.85);
        hall=mix(hall,vec3(.05,.13,.06),step(.45,hm)*step(hm,.66)*step(length(vec2(fm*1.3,(f-.34)*1.2)),.17+.05*sin(atan(fm,f-.34)*9.))*.9); hall+=vec3(1.,.74,.42)*step(.66,hm)*(1.1*smoothstep(.10,.07,length(vec2(fm,(f-.56)*1.1)))+.45*exp(-length(vec2(fm,f-.56))*6.)); float cu=step(.80,h21(vec2(floor(x*.5),12.))); hall=mix(hall,vec3(.92,.56,.32)*(.52+.20*sin(x*42.))*(.7+.5*f),cu*.92);
        hall=mix(vec3(.82,.46,.20)*(.70+.3*f),hall,near)*.74+mirror*F*.30; c=mix(glass,hall,lobby);
        float slab=max(smoothstep(.10+fw,.10,f),smoothstep(.93-fw,.96,f))*mix(1.,step(.5,f)+step(f,.04),lobby), fin=smoothstep(.07+xw,.05,abs(fract(x)-.5)); vec3 steel=hex(196.,206.,228.)*(amb*1.0+.05)+vec3(1.,.56,.32)*rim*.55; c=mix(c,steel,slab*seeF*.92+(1.-seeF)*.13); c=mix(c,mix(steel*1.1,vec3(.95,.60,.26)*(.5+.5*f),lobby),fin*seeX*mix(.80,.75,lobby)+(1.-seeX)*.10); c+=vec3(1.,.50,.30)*rim*.16;
        // Terrassen gloeien langs de bovenrand van elk deel; onder elke vloer zit een dun lichtlijntje.
        float t=(i.z-up)*g; c+=vec3(1.,.72,.40)*(.80*smoothstep(.05+fwidth(t),.0,t)+.10*exp(-t*1.2)); c+=vec3(1.,.70,.38)*.55*smoothstep(.02+fw,.0,abs(f-.925))*seeF*(1.-.5*lobby); }
      gl_FragColor=vec4(uSpace>.5?c:haze(c,p),1.); }`,{ uniforms:own });
// Spits van buizen, in trappen, met lichtlijntjes; hoogte 1.
const needle=()=>{ const tiers=[[10.2,0,.10],[8.4,.10,.20],[6.4,.20,.32],[4.8,.32,.45],[3.4,.45,.60],[2.1,.60,.78],[1.0,.78,1]]; return bake((g,{ disc,rod })=>{ for (const [r,a,b] of tiers) { disc(g,'#aeb8cc',0,(a+b)/2,0,r/67,b-a,r*.95/67,28); for (let i=0; i<6; i++) { const q=i/6*tau, x=Math.sin(q)*r/67, z=Math.cos(q)*r/67; const m=rod(g,'#e2e8f4',[x,a,z],[x,b-.004,z],.045*r/67); m.scale.x=m.scale.z=.10*r/67; } shine(disc(g,'#ffce86',0,b,0,r*1.02/67,.0028,r*1.02/67,28),1); } }); };
const needleSkin=u=>paint(u,'attribute vec3 color; attribute float aGloss; varying vec3 n, p, c, o; varying float l; void main(){ c=color; l=aGloss; o=position; n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',`uniform float uSpace; varying vec3 n, p, c, o; varying float l; void main(){ vec3 N=normalize(n), v=normalize(p-cameraPosition), R=reflect(v,N); float rim=pow(clamp(dot(N,normalize(vec3(WEST.x,.10,WEST.y))),0.,1.),1.4), sheen=pow(clamp(dot(R,normalize(vec3(.35,.5,.8))),0.,1.),10.); vec3 sky=uSpace>.5?mix(vec3(.05,.07,.20),vec3(.30,.42,.85),smoothstep(-.2,-.9,R.y)):dusk(vec3(R.x,abs(R.y)*.7+.03,R.z));
  float an=atan(o.x,o.z)*24./6.2832, w=fwidth(an), seam=smoothstep(.07+w,.05,abs(fract(an)-.5))*(1.-smoothstep(.2,.6,w)), ho=fract(o.y*46.), hw=fwidth(o.y*46.), belt=smoothstep(.10+hw,.08,ho)*(1.-smoothstep(.2,.6,hw)), wall=1.-step(.7,abs(N.y)); vec3 a=uSpace>.5?vec3(.10,.13,.28):dusk(vec3(N.x,.45,N.z)); vec3 k=c*(a*.62+sky*.62+.03)*(1.-.45*max(seam,belt)*wall)+vec3(1.,.60,.34)*rim*.70+vec3(.8,.88,1.)*sheen*.35; k+=vec3(1.,.72,.40)*step(.74,ho)*step(ho,.86)*step(.62,h21(vec2(floor(an+.5),floor(o.y*46.))))*wall*(1.-l)*.75*(1.-smoothstep(.3,.8,hw)); k=mix(k,vec3(1.,.76,.44)*1.05,l*wall); if (l>.5&&wall<.5) k=vec3(.62,.70,.86)*(a+.08)*(uSpace>.5?1.4:1.); gl_FragColor=vec4(uSpace>.5?k:haze(k,p),1.); }`);

/* ---------- de ingang ---------- : luifel met gouden rand, draaideur, rode loper en koperen paaltjes. Zo hoog als één verdieping. */
const entrance=()=>bake((g,{ box,disc,rod,ball,plate,group,mesh })=>{
  const roof=(y,r0,r1,c,h)=>{ const s=new THREE.Shape(); s.absellipse(0,0,r0,r1,0,Math.PI,false); s.lineTo(-r0,0); const m=mesh(g,new THREE.ExtrudeGeometry(s,{ depth:h,bevelEnabled:false,curveSegments:40 }).rotateX(Math.PI/2),c,0,y,0); return m; };
  roof(.350,1.02,.92,'#e9e2d8',.026); shine(roof(.362,1.05,.95,'#e8b85a',.010),.9); roof(.323,.98,.88,'#ffdca0',.003); roof(.014,1.10,1.02,'#d8cdc4',.014); roof(.026,1.0,.92,'#eae0d6',.012);
  for (let i=0; i<7; i++) { const a=.22+i*(Math.PI-.44)/6; if (i===3) continue; shine(rod(g,'#e8b85a',[Math.cos(a)*.88,.02,Math.sin(a)*.78],[Math.cos(a)*.88,.335,Math.sin(a)*.78],.013),.9); }
  shine(disc(g,'#ffd48c',0,.17,.10,.17,.29,.17,28),.5); for (let i=0; i<9; i++) { const a=i/8*Math.PI; shine(rod(g,'#c98f3a',[Math.cos(a)*.175,.03,.10+Math.sin(a)*.175],[Math.cos(a)*.175,.32,.10+Math.sin(a)*.175],.006),.9); } shine(disc(g,'#e8b85a',0,.318,.10,.20,.022,.20,28),.9);
  box(g,'#b3202c',0,.030,.98,.30,.012,1.72); for (const s of [-1,1]) { box(g,'#e2a53c',s*.146,.037,.98,.012,.004,1.72); for (let i=0; i<6; i++) { const z=1.02+i*.165; shine(rod(g,'#e8b85a',[s*.22,.02,z],[s*.22,.125,z],.008),.9); shine(ball(g,'#f4cf7c',s*.22,.132,z,.014),.9); disc(g,'#c98f3a',s*.22,.022,z,.026,.01,.024,14); if (i<5) for (let k=0; k<5; k++) { const a=k/5, b=(k+1)/5, h=q=>.112-.042*Math.sin(q*Math.PI); rod(g,'#8e1a2c',[s*.22,h(a),z+a*.165],[s*.22,h(b),z+b*.165],.007); } }
    disc(g,'#5a4a44',s*.42,.06,1.02,.075,.10,.095,20); ball(g,'#3f7a48',s*.42,.175,1.02,.105,.10,.105); ball(g,'#4f8f52',s*.42,.265,1.02,.070,.065,.070); }
});

/* ---------- de bouwplaats ---------- : fundering in dezelfde Y, wapening, bekisting, bouwlampen en twee kranen */
const RED='#d8573a', lattice=(rod,g,a,b,w,c,n)=>{ const A=V(...a), B=V(...b), d=B.clone().sub(A).normalize(), s=Math.abs(d.y)>.8?V(1,0,0):V(0,1,0), t=d.clone().cross(s).normalize().multiplyScalar(w), q=d.clone().cross(t).normalize().multiplyScalar(w), P=(k,i)=>A.clone().lerp(B,k).add([t.clone().add(q),t.clone().sub(q),t.clone().negate().sub(q),t.clone().negate().add(q)][i%4]).toArray(); for (let i=0; i<4; i++) rod(g,c,P(0,i),P(1,i),w*.13); for (let k=0; k<n; k++) for (let i=0; i<4; i++) rod(g,c,P(k/n,i),P((k+1)/n,i+1),w*.08); };
const site=()=>bake((g,{ box,disc,rod,ball,group,mesh })=>{
  for (let w=0; w<3; w++) { const a=w/3*tau+Math.PI/3, q=group(g); q.rotation.y=a; box(q,'#b9aea8',0,.09,1.75,1.5,.18,3.5); disc(q,'#b9aea8',0,.09,3.5,.75,.18,.75,28); box(q,'#d8cdc4',0,.19,1.75,1.36,.02,3.4);
    for (let i=0; i<9; i++) for (const s of [-.56,0,.56]) { const h=.34+.20*rnd(i*3+w+s), z=.75+i*.36; if (i%3===w%3&&s) { box(q,'#a89e9a',s,.18+h*.5,z,.11,h,.11); } for (const [u,v] of [[-.035,-.035],[.035,-.035],[.035,.035],[-.035,.035]]) rod(q,'#a4532e',[s+u,.18,z+v],[s+u,.30+h,z+v],.0055); }
    if (w<2) { box(q,'#c79352',-.66,.38,2.1,.03,.42,1.5); for (let i=0; i<6; i++) box(q,'#8f6534',-.69,.38,1.45+i*.26,.03,.44,.03); } }
  // De kern komt als eerste omhoog, met een steiger eromheen.
  for (const [x,z,w,d] of [[0,.62,1.3,.10],[0,-.62,1.3,.10],[.62,0,.10,1.3],[-.62,0,.10,1.3],[0,0,1.2,.08],[0,0,.08,1.2]]) box(g,'#beb4b0',x,.18+.75,z,w,1.5,d); for (const s of [-1,1]) for (const t of [-1,1]) for (const k of [0,1]) { const x=s*.84, z=t*(k?.84:.28); rod(g,'#caa25e',[x,.02,z],[x,1.95,z],.014); rod(g,'#caa25e',[z,.02,x],[z,1.95,x],.014); } for (let i=1; i<5; i++) { for (const s of [-1,1]) { box(g,'#a9793f',s*.80,.2+i*.38,0,.14,.018,1.76); box(g,'#a9793f',0,.2+i*.38,s*.80,1.76,.018,.14); } } for (let i=0; i<26; i++) { const a=i/26*4, k=Math.floor(a), f=(a-k)*2-1, [x,z]=[[f*.62,.62],[.62,-f*.62],[-f*.62,-.62],[-.62,f*.62]][k]; rod(g,'#a4532e',[x,1.6,z],[x,1.98+.10*rnd(i),z],.008); }
  // Keten, stapels staal en een hek met lampen.
  for (const [x,z,a,c] of [[-3.3,3.1,.5,'#3f7fae'],[-3.0,3.2,.5,'#e0a23a'],[3.7,1.0,-.9,'#d8573a']]) { const q=group(g,x,.16,z); q.rotation.y=a; box(q,c,0,0,0,.62,.27,.25,.01); shine(box(q,'#ffdf9c',.12,.02,.127,.14,.09,.004),1); box(q,'#e9e2d8',0,.145,0,.64,.02,.27); } for (let i=0; i<14; i++) rod(g,i%3?'#8c4a30':'#a86a48',[1.4+(i%5)*.05,.05+.045*Math.floor(i/5),3.3],[2.7+(i%5)*.05,.05+.045*Math.floor(i/5),2.6],.018);
  for (let i=0; i<64; i++) { const a=i/64*tau, b=(i+1)/64*tau, p=q=>[Math.sin(q)*5.35,Math.cos(q)*5.35]; if (Math.abs(((a+Math.PI)%tau)-Math.PI)<.12) continue; const [x,z]=p(a), [u,v]=p(b); rod(g,'#d9d2cc',[x,0,z],[x,.22,z],.010); rod(g,'#d9d2cc',[x,.20,z],[u,.20,v],.007); rod(g,'#d9d2cc',[x,.08,z],[u,.08,v],.007); }
});
const crane=h=>bake((g,{ box,rod,disc })=>{ disc(g,'#a59a96',0,.10,0,.42,.2,.40,20); lattice(rod,g,[0,.1,0],[0,h,0],.075,RED,Math.round(h/.24)); });
const jib=()=>bake((g,{ box,rod })=>{ box(g,RED,0,.02,0,.24,.10,.24); shine(box(g,'#ffe3a8',.15,.14,.03,.13,.16,.14),1); lattice(rod,g,[0,.24,0],[3.7,.24,0],.055,RED,22); lattice(rod,g,[0,.24,0],[-1.2,.24,0],.055,RED,7); box(g,'#b9aea8',-1.1,.12,0,.26,.24,.16); rod(g,RED,[0,.1,0],[0,.86,0],.028); rod(g,'#e2ddd8',[0,.85,0],[2.6,.28,0],.008); rod(g,'#e2ddd8',[0,.85,0],[-1.15,.28,0],.008); for (const s of [-.03,.03]) rod(g,'#d8d2d0',[2.5+s,.2,0],[2.5+s,-1.5,0],.005); box(g,'#a86a48',2.5,-1.56,0,.62,.05,.07); rod(g,'#d8d2d0',[2.5,-1.36,0],[2.22,-1.53,0],.005); rod(g,'#d8d2d0',[2.5,-1.36,0],[2.78,-1.53,0],.005); });

/* ---------- boven ---------- */
const satellite=()=>bake((g,{ box,disc,rod,ball })=>{ shine(box(g,'#e2b04a',0,0,0,.52,.62,.52,.03),.8); for (const s of [-1,1]) { rod(g,'#c8ccd6',[s*.26,0,0],[s*.5,0,0],.02); for (let i=0; i<3; i++) { shine(box(g,'#28439a',s*(.80+i*.56),0,0,.52,.70,.015),.8); for (let k=-1; k<2; k++) box(g,'#8fa4d8',s*(.80+i*.56)+k*.13,0,.009,.008,.68,.003); for (const y of [-.12,.12]) box(g,'#8fa4d8',s*(.80+i*.56),y,.009,.5,.008,.003); } } const d=disc(g,'#eef0f6',0,-.42,.05,.06,.12,.28,26); d.rotation.x=Math.PI; rod(g,'#c8ccd6',[0,-.38,.05],[0,-.62,.05],.012); ball(g,'#ffffff',0,-.62,.05,.03); });
const station=()=>bake((g,{ box,rod,disc,ball })=>{ const cyl=(c,x,y,z,r,l,ax)=>{ const m=shine(disc(g,c,x,y,z,r,l,r,24),.5); if (ax==='x') m.rotation.z=Math.PI/2; else if (ax==='z') m.rotation.x=Math.PI/2; return m; }; cyl('#e6e8ee',0,0,0,.20,1.7,'z'); cyl('#d2d6e0',0,0,.2,.17,1.3,'x'); cyl('#e2b04a',0,.24,-.3,.14,.36); cyl('#e6e8ee',.5,-.2,.2,.12,.4); for (let k=-1; k<2; k++) shine(ball(g,'#ffdf9c',k*.4,.10,.37,.035),1); lattice(rod,g,[-2.5,.22,-.1],[2.5,.22,-.1],.06,'#c8ccd6',22); for (const s of [-1,1]) for (const x of [1.35,2.1]) for (const t of [-1,1]) { shine(box(g,'#c08a34',s*x,.22,-.1+t*.86,.44,.012,1.4),.7); for (let k=-3; k<4; k++) box(g,'#6a4a28',s*x,.23,-.1+t*.86+k*.19,.44,.004,.012); } });

let shapes;
export function burjKhalifa(root,kit,item) {
  shapes??={ tower:tower(),needle:needle(),entrance:entrance(),site:site(),cranes:[crane(5.6),crane(4.2)],jib:jib(),satellite:satellite(),station:station() }; const S=shapes, scene=root.parent, { group,mesh }=kit, u=shared(); dome(root,SKY,u);
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#7d92e6'); hemi.groundColor.set('#8a5a48'); hemi.intensity=1.25; sun.color.set('#ff9c62'); sun.intensity=2.0; sun.position.set(-9,3.2,-1.5); rim.color.set('#8fa8ff'); rim.intensity=.9; rim.position.set(5,8,7);
  const low=group(root), land=gulf(low,scene,u), own={ uFloors:{ value:8 },uSize:{ value:new THREE.Vector2(3,3) } }, body=mesh(low,S.tower,facade(u,own)), top=mesh(low,S.needle,needleSkin(u)), skin=matte({ roughness:.62 }), door=mesh(low,S.entrance,skin); body.frustumCulled=top.frustumCulled=false;
  const lamp=new THREE.PointLight('#ffb765',2.2,7,1.6); low.add(lamp); const glow=glowTexture(), light=(parent,x,y,z,s,c,o=.8)=>{ const p=new THREE.Sprite(new THREE.SpriteMaterial({ map:glow,color:c,opacity:o,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); p.position.set(x,y,z); p.scale.setScalar(s); parent.add(p); return p; }; const tip=light(low,0,0,0,1,'#ff4a34',1), porch=light(low,0,.2,1.2,1.9,'#ff9c48',.42);
  // De bouwplaats, alleen zonder gok.
  const yard=group(low); const cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }; cast(door); cast(mesh(yard,S.site,skin)); const jibs=[[-2.15,2.0,5.6,.55],[2.35,-1.5,4.2,2.3]].map(([x,z,h,a],i)=>{ cast(mesh(yard,S.cranes[i],skin,x,0,z)); const j=group(yard,x,h,z); cast(mesh(j,S.jib,skin)); j.rotation.y=a; light(j,0,.92,0,.5,'#ff4a34'); light(j,3.7,.28,0,.4,'#ff4a34'); return j; });
  for (const [x,z,a] of [[-3.6,-.4,1.4],[3.4,2.9,-2.3],[.2,-4.1,0],[-1.2,4.4,2.8]]) { const p=group(yard,x,0,z); kit.rod(p,'#8b8590',[0,0,0],[0,1.25,0],.018); kit.box(p,'#fff0c8',0,1.28,0,.26,.13,.05).material=kit.flat('#fff0c8'); p.rotation.y=a; light(p,0,1.28,.04,1.1,'#ffdca0',.60); } const shade=mesh(low,new THREE.CircleGeometry(9,48).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#0a0824',opacity:.46 }),0,.009,0); shade.receiveShadow=true; shade.renderOrder=2; shadows(shade.material); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{ left:-8,right:8,top:8,bottom:-8,near:.5,far:30 }); sun.shadow.bias=-.0008; sun.shadow.normalBias=.015; sun.shadow.radius=4; const work=new THREE.PointLight('#ffd79a',5,8,1.5); work.position.set(-1.2,1.9,3.1); yard.add(work); if (item.signs) kit.sign(yard,'#e9e2d8','+',0,1.0,.7,.3,.03);

  /* ---------- hoog boven de aarde ---------- */
  const high=group(root), far={ uFloors:{ value:900 },uSize:{ value:new THREE.Vector2(13,324) } }, shaft=mesh(high,S.tower,facade(u,far),0,-324,0), spear=mesh(high,S.needle,needleSkin(u)); shaft.frustumCulled=spear.frustumCulled=false; spear.scale.set(13,11,13); const beacon=light(high,0,11,0,2.2,'#ff4a34',1);
  const sats=[mesh(high,S.satellite,matte({ roughness:.5 })),mesh(high,S.satellite,skin),mesh(high,S.station,skin)]; const moon=mesh(high,new THREE.SphereGeometry(1,64,44),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, o; void main(){ o=position; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`${AIR} varying vec3 n, o; void main(){ vec3 N=normalize(o); vec2 q=N.xy*.31+N.z*.17; float m=texture2D(uGrit,q).r, f=texture2D(uGrit,q*3.1).g; vec3 c=mix(hex(132.,130.,146.),hex(226.,220.,212.),smoothstep(.36,.64,m*.72+f*.28)); for (int i=0; i<26; i++) { float s=float(i); vec3 k=normalize(vec3(h21(vec2(s,1.)),h21(vec2(s,2.)),h21(vec2(s,3.)))*2.-1.); float a=length(N-k)/(.05+.17*pow(h21(vec2(s,4.)),3.)); c*=1.-.26*smoothstep(1.,.75,a); c*=1.+.22*smoothstep(.16,.0,abs(a-1.02)); } float l=dot(normalize(n),normalize(vec3(-.55,.62,.45))); gl_FragColor=vec4(c*(.04+1.05*smoothstep(-.05,.8,l)),1.);\n#include <colorspace_fragment>\n}` }),0,0,0);

  const see=lens(scene,item,{ near:.1,far:9000,room:.95 }); let want=0, L=0, first=true, idle=true, was=null, pool=null;
  return { width:4,height:4,dir:[0,.2,1],look:[0,2,0],halo:'#ffb060',
    set(n) { idle=!n; want=n?Math.log10(n):.6; if (first) L=want; },
    update(t,dt) {
      if (pool===null) { pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      L+=(want-L)*(first?1:glide(dt,4)); if (Math.abs(want-L)<.0008) L=want; first=false; u.uTime.value=t; const out=L>OUT; if (out!==was) { was=out; hemi.intensity=out?2.3:1.25; hemi.groundColor.set(out?'#4a6ad0':'#8a5a48'); sun.intensity=out?3.6:2.0; low.visible=!out; high.visible=out; u.uSpace.value=out?1:0; }
      const n=L===want?Math.max(1,Math.round(10**L)):10**L, blink=.6+.4*Math.sin(t*2.4); see.used=0;
      if (!out) {
        const floors=Math.max(1,Math.round(n)), H=floors*FLOOR, R=reach(floors), needle=H*.38*smooth(0,1.2,L)+.22, all=idle?6.6:H+needle; yard.visible=idle; u.uYard.value=idle?1:0; shade.visible=all<40; body.visible=top.visible=door.visible=porch.visible=lamp.visible=tip.visible=!idle;
        own.uFloors.value=floors; own.uSize.value.set(R,H); top.position.y=H; top.scale.set(R*mix(.32,1,smooth(0,1.9,L)),needle,R*mix(.32,1,smooth(0,1.9,L))); tip.position.y=H+needle; tip.scale.setScalar((.10+all*.030)*blink+.05); const face=R*.30; door.position.z=face; porch.position.z=face+1.2; lamp.position.set(0,.55,face+1.5); u.uPush.value=Math.max(0,R-6.2);
        see.turn=.30+.05*Math.sin(t*.07); see.tilt=idle?.17:mix(mix(.115,.10,smooth(.2,1.5,L)),.17,smooth(2.4,3.7,L)); const w=idle?4.2:Math.max(R*1.02,all*.17+1.0); for (const s of [-1,1]) see.put(s*w,0,idle?2.6:Math.min(R,3)); see.put(0,all*1.02+.9*(1-smooth(0,1,L)),0); see.put(0,-all*.02-.05,mix(2.9,27,smooth(.9,1.9,L))); see.near=Math.max(.05,all*.02);
        const D=all*1.6+8; u.uNear.value=D*1.05; u.uHaze.value=230+Math.min(D*1.6,2400); u.uHigh.value=smooth(2.5,3.7,L); for (const m of land.palms) m.visible=all<130; land.pond.spray.visible=all<520; land.sky.mesh.visible=true; jibs.forEach((j,i)=>{ j.rotation.y=[.55,2.3][i]+[.16,-.13][i]*Math.sin(t*.16+i); });
      } else {
        const h=n*.0036, far2=smooth(5.4,8.4,L), tall=mix(11,24,far2); const len=mix(324,120,far2), ball=Math.max(mix(20,58,far2),len*6371/h); u.uBall.value=ball; u.uFoot.value=len; far.uSize.value.y=len; shaft.position.y=-len; u.uZoom.value=mix(9,1.3,smooth(4,7.4,L)); spear.scale.y=tall; beacon.position.y=tall+.3; beacon.scale.setScalar((1.5*blink+.4)*mix(1,1.7,far2)); see.turn=.62+.05*Math.sin(t*.06); see.tilt=mix(mix(.50,.76,smooth(3.8,5.4,L)),mix(.76,.42,smooth(6.4,8.6,L)),far2); see.near=.3;
        // Verder weg komt de hele aarde in beeld, precies onder de toren.
        see.put(0,tall+.6,0); see.put(-5.4,-1,0); see.put(5.4,-1,0); const full=len+ball*1.75, deep=-13*(full/13)**far2, side2=ball*1.05*far2, X=Math.cos(see.turn), Z=-Math.sin(see.turn); see.put(0,deep,0); for (const s of [-1,1]) see.put(X*s*side2,-(len+ball)*far2,Z*s*side2);
        const near=smooth(4.6,5.1,L)*(1-smooth(7.4,8.0,L)); sats.forEach((m,i)=>{ m.visible=near>0; const a=[1.75,-.62,2.45][i]+.35*Math.sin(t*[.05,.06,.045][i]+i), r=[8.2,8.6,7.8][i]; m.position.set(Math.sin(a)*r,[5.6,-2.5,-7.5][i]+.3*Math.sin(t*.3+i),Math.cos(a)*r); m.rotation.set(.4+i*.5,a+.4,.35-i*.5); m.scale.setScalar([1.15,1.1,1.25][i]*Math.max(.001,near)); });
        const mo=smooth(7.2,8.4,L), aside=mix(150,62,mo); moon.visible=mo>0; moon.position.set(.81*aside-.58*50,mix(-70,-26,mo),-.58*aside-.81*50); moon.scale.setScalar(mix(9,15,mo)); moon.rotation.y=t*.01;
      }
    } };
}
