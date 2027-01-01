/* Een mobieltje op het bureau van een tiener, rond het jaar 2000, met zon door de luxaflex. Je typt een berichtje van precies zoveel tekens als de gok.
   Op het scherm blijven de letters groot. Al na een paar woorden rollen de volgende letters er één voor één uit: eerst een plasje, dan een berg, en ten slotte een zee waar het mobieltje op dobbert.
   Eén eenheid is anderhalve centimeter; het bureaublad ligt op nul. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, grit, lens, shadows } from './optics.js';
import { LCD, keys, labels, shell } from './oldphone.js';

const FULL=54, MANY=6400, // FULL: zoveel tekens houdt het scherm vast, lang voor het antwoord
  WALL=-11, mix=(a,b,k)=>a+(b-a)*k, KEY=V(-.62,.66,.56).normalize();

/* ---------- letters ----------
   Vijf bij zeven beeldpunten, één getal per rij. */
const FONT=Object.fromEntries(`A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W111111151515 0A X11110A040A1111 Y1111110A040404 Z1F01020408101F .00000000000C0C ,000000000C0408 !04040404040004 ?0E110102040004 '04040800000000`.replace('5 0A','50A').split(' ').map(q=>[q[0],[0,1,2,3,4,5,6].map(i=>parseInt(q.slice(1+i*2,3+i*2),16))]));
const STORY=`HI! ARE YOU UP YET? MY LITTLE BROTHER PUT THE GOLDFISH IN THE BATH AND NOW IT WON'T COME OUT. PLEASE BRING A NET. AND CRISPS. ALSO MY MUM SAYS HELLO AND ASKS IF YOU STILL HAVE OUR UMBRELLA, THE GREEN ONE WITH THE DUCK ON IT. UPDATE, THE FISH IS NOW IN THE SINK. IT LOOKS VERY PLEASED WITH ITSELF. DO YOU THINK FISH LIKE MUSIC? I PLAYED IT MY NEW CD AND IT SWAM IN A CIRCLE, BUT MAYBE IT ALWAYS DOES THAT. ANYWAY, ARE WE STILL GOING SWIMMING? WITHOUT THE FISH, OBVIOUSLY. WAIT, MY BROTHER IS GONE. SO IS THE UMBRELLA. OH, HE IS IN THE BATH. `;
// Alleen bij de onthulling: het berichtje dat zelf merkt dat het vol is.
const FINALE="HI! ARE YOU UP YET? MY LITTLE BROTHER PUT THE GOLDFISH IN THE BATH AND NOW IT WON'T COME OUT. PLEASE BRING A NET. AND CRISPS. OH NO, I AM RUNNING OUT OF SPACE!!";
const said=(i,real)=>real&&i<FINALE.length?FINALE[i]:STORY[i%STORY.length];
// Wat er op het scherm staat: altijd hele woorden. Van een woord dat nog niet af is zie je alleen puntjes, één per teken, dus het aantal klopt.
const shown=n=>{ if (n>FULL) return STORY.slice(0,FULL)+'...'; let k=n; if (STORY[n]!==' '&&STORY[n-1]!==' ') k=Math.max(0,STORY.lastIndexOf(' ',n-1)+1); return k?STORY.slice(0,k).trimEnd().padEnd(n,'.'):STORY.slice(0,n); };
const MAIL=['0000000000000','1111111111111','1100000000011','1010000000101','1001000001001','1000100010001','1001011101001','1010001000101','1100000000011','1111111111111'];
function display() {
  const W=872, H=648, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  // Er blijft altijd wat scherm over, zodat het bij geen enkel aantal precies vol is. Breek op hele woorden af; geeft de plek van elk teken, of niets als het niet past.
  const wrap=(m,cols,rows,say)=>{ const at=[]; let r=0, k=0; for (let i=0; i<m;) { let e=i; while (e<m&&say[e]!==' ') e++; const long=e-i; if (k&&k+long>cols) { r++; k=0; } for (; i<e; i++) { if (k>=cols) { r++; k=0; } at.push([k++,r,i]); } if (i<m) { if (k<cols) k++; i++; } if (r>=rows) return null; } return at; };
  return { map,write(n,real) {
    const g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,'#cbe890'); g.addColorStop(1,'#a9cd6b'); x.fillStyle=g; x.fillRect(0,0,W,H); x.fillStyle='#0f2012';
    if (!n) { const p=26; MAIL.forEach((r,j)=>[...r].forEach((b,i)=>{ if (b==='1') x.fillRect(W/2-6.5*p+i*p,H/2-5*p+j*p,p-1,p-1); })); map.needsUpdate=true; return; }
    const say=real?Array.from({ length:n },(_,i)=>said(i,true)).join(''):shown(n), m=say.length; let p=44, at=null; for (; p>1.1&&!at; p-=p>8?1:.25) at=wrap(m,Math.floor((W-50)/(p*6)),Math.floor((H-44)/(p*9)*.84),say); p+=p>=8?1:.25; at??=[];
    const rows=Math.max(0,...at.map(q=>q[1]))+1, wide=Math.max(0,...at.map(q=>q[0]))+1, left=rows<2?(W-wide*6*p+p)/2:(W-Math.floor((W-50)/(p*6))*6*p+p)/2, top=(H-rows*9*p+2*p)/2, dot=p>20?p-1:p*1.02;
    for (const [u,v,i] of at) { const f=FONT[say[i]]; if (f) for (let j=0; j<7; j++) for (let k=0; k<5; k++) if (f[j]>>(4-k)&1) x.fillRect(left+(u*6+k)*p,top+(v*9+j)*p,dot,dot); }
    map.needsUpdate=true;
  } };
}
// Alle letters op één vel, voor de losse letters.
const SIGNS=Object.keys(FONT), GRID=6;
function atlas() {
  const c=document.createElement('canvas'), x=c.getContext('2d'), s=512/GRID, p=s/9; c.width=c.height=512; x.fillStyle='#fff'; SIGNS.forEach((q,i)=>{ const X=(i%GRID)*s+2*p, Y=Math.floor(i/GRID)*s+p; FONT[q].forEach((r,j)=>{ for (let k=0; k<5; k++) if (r>>(4-k)&1) x.fillRect(X+k*p-.4,Y+j*p-.4,p+.8,p+.8); }); });
  const t=new THREE.CanvasTexture(c); t.generateMipmaps=true; t.anisotropy=4; return t;
}
// Een plas losse letters als huid onder de echte.
function litterSkin(sheet) {
  const c=document.createElement('canvas'), x=c.getContext('2d'), n=512, s=512/GRID; c.width=c.height=n; x.fillStyle='#2f5c33'; x.fillRect(0,0,n,n); const tint=document.createElement('canvas'), y=tint.getContext('2d'); tint.width=tint.height=512; const tones=['#5d9a45','#86bf52','#b4dc6c','#3f7c46'];
  for (let k=0; k<4; k++) { y.globalCompositeOperation='source-over'; y.clearRect(0,0,512,512); y.drawImage(sheet.image,0,0); y.globalCompositeOperation='source-in'; y.fillStyle=tones[k]; y.fillRect(0,0,512,512); for (let i=0; i<110; i++) { const q=Math.floor(rnd(i+k*200)*26), X=rnd(i*3+k)*n, Y=rnd(i*5+k*7)*n; for (const a of [0,-n]) for (const b of [0,-n]) { x.save(); x.translate(X+a+30,Y+b+30); x.rotate(rnd(i*7+k)*tau); x.drawImage(tint,(q%GRID)*s,Math.floor(q/GRID)*s,s,s,-32,-32,64,64); x.restore(); } } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t;
}

/* ---------- het bureau ---------- */
const own=(colour,o,key)=>{ const m=new THREE.MeshStandardMaterial(o); m.onBeforeCompile=sh=>{ sh.uniforms.uGrit={ value:grit() }; sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
  // Strepen zonlicht: het raam links buiten beeld, met luxaflex ervoor.
  sh.fragmentShader=`uniform sampler2D uGrit; varying vec3 vP; ${HEX}
    float blinds(vec2 p){ p.y+=p.x*.30; float s=abs(fract(p.y/1.55)-.5)*2., e=.10+fwidth(p.y)*1.3, k=smoothstep(.40-e,.40+e,s); vec2 w=abs(p-vec2(-1.,11.))-vec2(11.,9.5); k*=smoothstep(.25,-.25,max(w.x,w.y))*smoothstep(.12,.34,abs(p.x+1.5)); return k; }\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${colour} }`); }; m.customProgramCacheKey=()=>'bureau'+key; shadows(m); return m; };
const wall=()=>own('float g=texture2D(uGrit,vP.xy*.05).r, f=texture2D(uGrit,vP.xy*.4).a; vec3 c=mix(hex(104.,196.,184.),hex(124.,212.,198.),g)*(.93+.12*f); float b=blinds(vP.xy); diffuseColor.rgb=c*mix(vec3(.66,.72,.78),vec3(1.34,1.24,1.02),b);',{ roughness:.95 },'muur');
const birch=()=>own('vec2 q=vP.xz; float a=texture2D(uGrit,vec2(q.x*.012,q.y*.13)).r, b=texture2D(uGrit,vec2(q.x*.05,q.y*.7)).a, r=.5+.5*sin((a*9.+q.y*.3)*5.); diffuseColor.rgb=mix(hex(226.,190.,142.),hex(246.,222.,182.),a*.7+.3*r)*(.88+.2*b)*mix(.70,1.,smoothstep(-11.,-6.,vP.z));',{ roughness:.5 },'berken');
function poster() { // een ruimteposter: ringplaneet en sterren
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=320; c.height=440; const g=x.createLinearGradient(0,0,0,440); g.addColorStop(0,'#2b2a6e'); g.addColorStop(1,'#d8587c'); x.fillStyle='#fbf6ea'; x.fillRect(0,0,320,440); x.fillStyle=g; x.fillRect(14,14,292,412); for (let i=0; i<60; i++) { x.fillStyle='#fff4d8'; x.globalAlpha=.4+.6*rnd(i); x.beginPath(); x.arc(20+280*rnd(i+4),20+400*rnd(i+90),.8+1.8*rnd(i+7)**3,0,tau); x.fill(); } x.globalAlpha=1;
  const ring=(a,b)=>{ x.strokeStyle='#ffd98a'; x.lineWidth=13; x.beginPath(); x.ellipse(160,205,128,30,-.32,a,b); x.stroke(); x.strokeStyle='#ff9f6a'; x.lineWidth=5; x.beginPath(); x.ellipse(160,205,108,23,-.32,a,b); x.stroke(); }; ring(Math.PI,tau); const h=x.createRadialGradient(130,170,10,160,205,84); h.addColorStop(0,'#ffe0a4'); h.addColorStop(.6,'#f5925a'); h.addColorStop(1,'#a8385e'); x.fillStyle=h; x.beginPath(); x.arc(160,205,74,0,tau); x.fill(); ring(0,Math.PI);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
const things=()=>baking((g,{ box,disc,ball,rod,lathe,curve,ring,group })=>{ const S=shine;
  // Stapel cd's waar het mobieltje tegenaan leunt.
  const C=['#e8553f','#f6c544','#f4efe4','#3c6fb8','#8a5ab0','#2e2c3a','#f08fb0','#5fb8a0']; for (let i=0; i<8; i++) { const y=.33+i*.655, a=.10*(rnd(i+2)-.5), q=group(g,.25*(rnd(i)-.5),y,-6.0); q.rotation.y=a; S(box(q,'#dfe9ec',0,0,0,8.9,.60,7.8,.05),.9); S(box(q,C[i],.1,0,.03,8.3,.42,7.82,.03),.6); }
  // Beker met gelpennen.
  const cx=-6.9, cz=-2.6; S(lathe(g,'#ff8f6b',[[0,0],[1.45,0],[1.55,.15],[1.62,4.2],[1.70,4.35],[1.50,4.35],[1.42,.4],[0,.4]],32),.5).position.set(cx,0,cz); for (const [i,c] of ['#ec5a9a','#3aa6c8','#8fd14f','#7a5cc8','#f6c544'].entries()) { const a=i/5*tau, p=[cx+.55*Math.sin(a),.5,cz+.55*Math.cos(a)], q=[cx+1.25*Math.sin(a+.4),7.4+.9*rnd(i),cz+1.15*Math.cos(a+.4)]; S(rod(g,'#f2f4f4',p,q,.24),.7); const e=V(...q), d=e.clone().sub(V(...p)).normalize(); S(rod(g,c,e.clone().addScaledVector(d,-2).toArray(),e.toArray(),.29),.7); S(ball(g,c,...q,.29),.7); }
  // Draagbare cd-speler met oordopjes.
  const dx=11.2, dz=-3.2; S(lathe(g,'#3a7fae',[[0,0],[3.7,0],[4.1,.25],[4.15,.75],[3.95,1.05],[3.2,1.25],[0,1.32]],56),.7).position.set(dx,0,dz); S(lathe(g,'#cfe6ee',[[0,1.33],[2.6,1.31],[2.7,1.26]],48),1).position.set(dx,0,dz); S(disc(g,'#5a9fc4',dx,1.36,dz,.8,.08,.75,28),.8); S(box(g,'#24425c',dx-.2,.62,dz+4.05,1.7,.34,.22,.08),.5); for (const s of [-1,1]) S(ball(g,'#e9f1f2',dx+s*.75,.62,dz+4.12+(s<0?.02:0),.15,.15,.10),.6);
  const ex=dx-5.6; curve(g,'#f6f4ee',[[dx-3.7,.7,dz+1.6],[dx-4.4,.12,dz+2.6],[dx-3.2,.07,dz+4.6],[ex+.6,.07,dz+4.6],[ex-.2,.07,dz+5.8],[ex-1.0,.07,dz+6.2]],.065); for (const [x,z] of [[ex-1.1,dz+6.25],[ex+.9,dz+6.6]]) { S(ball(g,'#f6f4ee',x,.32,z,.34,.32,.34),.6); S(ball(g,'#3b3f4a',x,.42,z+.18,.25,.23,.2),.2); } curve(g,'#f6f4ee',[[ex-.05,.07,dz+5.5],[ex+.5,.08,dz+6.0],[ex+.9,.2,dz+6.6]],.055);
  // Plank met boeken, een cactus en een beker.
  box(g,'#f4ead8',-9.6,16.0,WALL+1.9,12.5,.5,3.8,.08); for (const x of [-14.4,-4.9]) box(g,'#e6d8c0',x,15.1,WALL+1.2,.4,1.6,2.4,.06); const B=['#e8553f','#3c6fb8','#f6c544','#6f4f9a','#f4efe4','#2f8f86','#ec8fae']; let x=-14.9; for (let i=0; i<7; i++) { const w=.7+.5*rnd(i+3), h=4.6+1.7*rnd(i+8); box(g,B[i],x+w/2,16.25+h/2,WALL+1.9,w-.06,h,2.9,.06); x+=w; }
  lathe(g,'#d9744a',[[0,16.25],[.85,16.25],[1.15,17.8],[1.2,18.1],[0,18.0]],24).position.set(-6.1,0,WALL+1.9); const k=ball(g,'#4f9a5a',-6.1,19.5,WALL+1.9,.95,1.6,.95); S(k,.1); ball(g,'#5aa866',-5.1,19.6,WALL+1.9,.42,.7,.42); ball(g,'#f59ac0',-6.1,21.1,WALL+1.9,.34,.24,.34);
  for (const [a,b] of [[4.0,16.9],[12.6,16.9]]) S(ball(g,'#f6c544',a,b,WALL+.2,.22,.22,.16),.8);
});
const shapes={ shell:slow(shell),keys:slow(keys),things:slow(things) };

export function textDesk(root,kit,item) {
  const scene=root.parent, { group,mesh,box,sign }=kit, S=Object.fromEntries(Object.entries(shapes).map(([k,f])=>[k,f()])), lit=(m,c=true)=>{ m.castShadow=c; m.receiveShadow=true; return m; };
  mood(root,{ sky:1.6,skyColor:'#e4f6f6',groundColor:'#b99a72',key:3.4,keyColor:'#fff0cf',rim:.7,rimColor:'#a8f0e4' });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.normalBias=.04; sun.shadow.radius=4; scene.add(sun.target); back.position.set(8,6,3);
  lit(mesh(root,new THREE.PlaneGeometry(160,90).translate(0,30,0),wall(),0,0,WALL),false); lit(mesh(root,new THREE.BoxGeometry(160,1.4,40),birch(),0,-.7,WALL+20),false);
  const skin=matte({ roughness:.6 }); lit(mesh(root,S.things,skin)); const print=lit(mesh(root,new THREE.PlaneGeometry(9.2,12.6),new THREE.MeshStandardMaterial({ map:poster(),roughness:.7 }),8.3,11,WALL+.12),false); print.rotation.z=-.025;

  /* ---------- het mobieltje ---------- */
  const raft=group(root), phone=group(raft,0,3.62,0), plastic=matte({ roughness:.5 }); lit(mesh(phone,S.shell,plastic)); lit(mesh(phone,S.keys,plastic));
  const print2=new THREE.MeshBasicMaterial({ map:labels(item.signs),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2 }); mesh(phone,new THREE.PlaneGeometry(2.6,2.2),print2,0,-1.80,.689);
  // Op het startscherm staan + en − op de keuzetoetsen.
  for (const s of [-1,1]) { const c=s<0?'#7dff9a':'#ff6a5c'; if (item.signs) sign(phone,c,s<0?'+':'−',s*.86,-.33,.69,.22,.05).rotation.z=-s*.16; else box(phone,c,s*.86,-.33,.688,.30,.055,.03,.012).rotation.z=-s*.16; }
  const screen=display(), u={ map:{ value:screen.map },t:{ value:0 } };
  mesh(phone,new THREE.PlaneGeometry(LCD[0],LCD[1]),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; uniform sampler2D map; uniform float t;
    void main(){ vec3 c=texture2D(map,q).rgb; float ghost=texture2D(map,q+vec2(-.004,.006)).g; c*=.88+.12*smoothstep(.0,.5,ghost); vec2 e=min(q,1.-q); c*=.74+.26*smoothstep(.0,.09,min(e.x,e.y*.8)); c*=mix(1.05,.92,q.y); vec2 h=(q-vec2(.18,.93))*mat2(.9,.43,-.43,.9)/vec2(.55,.10); c+=vec3(.9,1.,.85)*exp(-dot(h,h)*1.5)*.14; float g=dot(q-vec2(.72,.4),vec2(.86,.5)); c+=vec3(1.,1.,.92)*.055*(smoothstep(.10,.12,g)-smoothstep(.24,.26,g)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }),0,LCD[2]-.02,.503);

  /* ---------- losse letters ----------
     Vijf lagen per letter geven dikte. De eerste blijven uit het scherm rollen, de rest ligt op de berg. */
  const sheet=atlas(), plate=new THREE.BufferGeometry(); { const P=[], U=[], C=[], N=[]; for (const [z,c] of [[-.10,.46],[-.065,.56],[-.03,.60],[.005,.66],[.04,1]]) for (const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) { P.push(a-.5,b-.5,z); U.push(a/GRID,b/GRID); C.push(c,c,c); N.push(0,0,1); } for (const [k,l,n] of [['position',P,3],['uv',U,2],['color',C,3],['normal',N,3]]) plate.setAttribute(k,new THREE.Float32BufferAttribute(l,n)); plate.setAttribute('spot',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:MANY },(_,i)=>{ let c=i; while (said(c)===' ') c++; const q=SIGNS.indexOf(said(c)); return [(q%GRID)/GRID,1-(Math.floor(q/GRID)+1)/GRID]; }).flat()),2)); }
  const ink=new THREE.MeshStandardMaterial({ map:sheet,alphaTest:.5,vertexColors:true,roughness:.45,side:THREE.DoubleSide }); ink.onBeforeCompile=sh=>{ sh.vertexShader='attribute vec2 spot;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv+=spot;'); sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.34;'); }; shadows(ink);
  const loose=new THREE.InstancedMesh(plate,ink,MANY); loose.frustumCulled=false; loose.receiveShadow=true; loose.count=0; root.add(loose); const TONES=['#3f8a3c','#7cc247','#c2ea70','#1f5c38','#57a552'].map(c=>new THREE.Color(c)); for (let i=0; i<MANY; i++) loose.setColorAt(i,TONES[Math.floor(rnd(i*3+1)*5)]);
  const NX=70, NZ=50, bed=new THREE.PlaneGeometry(84,56,NX,NZ).rotateX(-Math.PI/2).translate(0,0,WALL+28.05), BP=bed.attributes.position, BU=bed.attributes.uv; for (let i=0; i<BP.count; i++) BU.setXY(i,BP.getX(i)/9,BP.getZ(i)/9); const pile=lit(mesh(root,bed,new THREE.MeshStandardMaterial({ map:litterSkin(sheet),roughness:.7 })),false); pile.frustumCulled=false; pile.visible=false;
  const O=new THREE.Object3D(), Q=new THREE.Quaternion(), N=V(), UP=V(0,0,1), Y=V(0,1,0);
  // Hoogte van de letters op een plek: een berg voor het mobieltje, later een zee met golven.
  const state={ a:0,r:1,sea:0 }, high=(x,z)=>{ const h=state.a*Math.exp(-(x*x*.8+(z-2.6)**2)/(state.r*state.r)); return state.sea>0?Math.max(h,state.sea+.55*Math.sin(x*.42+1)*Math.cos(z*.36)+.25*Math.sin(x*.9+z*.7)):h; };
  let key='', falls=0, count=0; const FALL=48;
  function strew(l,extra) {
    // Een plasje wordt steeds breder; vanaf een paar honderd letters komt er hoogte bij. De meeste letters liggen met hun voet naar de kijker, dus leesbaar.
    state.a=3.7*smooth(2.35,4.3,l); state.r=mix(mix(2.9,6.2,smooth(1.7,3.2,l)),11,smooth(3.3,5.8,l)); state.sea=11.5*smooth(5.2,9,l); count=Math.min(MANY,Math.ceil(extra)); falls=Math.min(FALL,Math.ceil(count*.2)); const s=mix(.95,1.25,smooth(3.6,7,l)), flat=smooth(1.2,.2,state.a);
    for (let i=falls; i<count; i++) { let x, z; if (state.sea<=.6) { const q=Math.sqrt((i*.7548776662)%1)*mix(1.15,2.05,smooth(2.6,3.9,l)), a=i*2.39996+rnd(i); x=Math.sin(a)*q*state.r*.92; z=2.6+Math.cos(a)*q*state.r*.84; } else { x=(((i*.7548776662)%1)-.5)*62; z=WALL+.6+((i*.5698402910)%1)*36; }
      if (z<WALL+.6) z=2*(WALL+.6)-z; const inside=Math.abs(x)<1.9&&z>-1.6&&z<.95; if (inside) z=z>-.3?1.0+rnd(i)*.9:-1.7-rnd(i); if (state.sea<=0&&Math.abs(x)<4.8&&z<-1.9) z=-1.9+rnd(i)*.3; const h=high(x,z), e=.4, w=.9; N.set((high(x-e,z)-high(x+e,z))/(2*e)+(rnd(i+5)-.5)*w*Math.min(1,h),1,(high(x,z-e)-high(x,z+e))/(2*e)+(rnd(i+9)-.5)*w*Math.min(1,h)).normalize(); O.position.set(x,Math.max(.09,h+(rnd(i+3)-.3)*.35*Math.min(1,h*2)),z); if (h>.3) N.z+=.35; N.normalize(); O.quaternion.setFromUnitVectors(UP,N).multiply(Q.setFromAxisAngle(UP,(rnd(i+7)-.5)*mix(2.6,1.5,flat))); O.scale.setScalar(s*(.85+.3*rnd(i+1))); O.updateMatrix(); loose.setMatrixAt(i,O.matrix); }
    pile.visible=l>3.3; if (pile.visible) { for (let i=0; i<BP.count; i++) { const x=BP.getX(i), z=BP.getZ(i); BP.setY(i,high(x,z)-.22-(state.sea>0?0:.15)); } BP.needsUpdate=true; bed.computeVertexNormals(); }
    loose.count=count; loose.visible=count>0;
  }
  const tumble=t=>{ for (let i=0; i<falls; i++) { const f=(i/FALL+t*.10)%1, side=(rnd(i*3)-.5)*1.7, q=Math.max(0,f-.10)/.90; O.position.set(side*(1+1.6*q),4.35-.9*f+raft.position.y,1.0+f*.9); const land=high(O.position.x,1.3+1.9*q); O.position.y=Math.max(land+.15,raft.position.y+4.0-1.2*f-6.2*q*q); O.position.z=-.10+.95-(O.position.y-raft.position.y-3.62)*.215+.62*smooth(0,.22,f)+1.2*q*q; /* vlak voor het scherm beginnen en daarna vrij vóór de toetsen langs vallen */ O.rotation.set(-.25-q*1.1*rnd(i),(rnd(i+2)-.5)*q*1.2,(rnd(i+4)-.5)*(.3+q*3)); O.scale.setScalar(mix(.20,.85,smooth(0,.35,f))*smooth(0,.05,f)*smooth(1,.95,f)+.001); O.updateMatrix(); loose.setMatrixAt(i,O.matrix); } };

  const view=lens(scene,item,{ near:.8,far:300,room:.95 }), LEAN=-.20; let n=0, real=false, l=0, first=true;
  return { width:5,height:8,dir:[.2,.15,1],look:[0,0,0],
    set(v,r) { n=v; real=!!r&&v===FINALE.length; screen.write(v,real); key=''; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const aim=Math.log10(Math.max(1,n)); l+=(aim-l)*(first?1:glide(dt,5)); if (Math.abs(aim-l)<.003) l=aim; first=false; u.t.value=t;
      const extra=n>FULL&&!real?Math.max(0,(l===aim?n:10**l)-FULL):0, id=l.toFixed(2)+(extra>0); if (id!==key) { key=id; if (extra>0) strew(l,extra); else { loose.visible=pile.visible=false; loose.count=count=falls=0; state.sea=state.a=0; } }
      const sea=state.sea, float=smooth(1.0,3.5,sea); raft.position.set(0,Math.max(0,sea-1.6)+float*.22*Math.sin(t*1.1),0); phone.rotation.set(LEAN*(1-float*.3)+float*.05*Math.sin(t*.9),float*.10*Math.sin(t*.6),float*(-.13+.07*Math.sin(t*.8))); phone.position.z=-.10;
      if (falls) tumble(t); if (loose.visible) loose.instanceMatrix.needsUpdate=true;
      // Kader: het mobieltje, dan de berg, dan de hele kamer.
      const slim=smooth(1.05,.72,view.wide), out=smooth(1.68,2.5,l)*(extra>0?1:0), far=smooth(2.5,4.6,l)*(extra>0?1:0), deep=smooth(1,9,sea), y=raft.position.y; view.used=0; view.turn=mix(.20,.05,deep)+.03*Math.sin(t*.19); view.tilt=mix(mix(mix(.12,.34,out),.38,far),.18,deep);
      // Het mobieltje staat er altijd helemaal op; met de letters komt er tafel bij.
      const w=mix(mix(mix(2.5,1.62,slim),mix(4.2,2.5,slim),out),mix(8.6,mix(4.2,2.3,smooth(.62,.42,view.wide)),slim),far)+deep*mix(3,1,slim); view.put(-w,y+1,mix(.4,2,far)); view.put(w,y+1,mix(.4,2,far)); view.put(1.2,y+mix(7.9,8.6,far)+deep*3.4,-1.4); view.put(0,y-.1-.2*far-deep*.5,mix(mix(1.1,4.4,out),6.5,far));
      const reach=mix(11,26,Math.max(far,deep)); if (sun.shadow.camera.right!==reach) { Object.assign(sun.shadow.camera,{ left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:110 }); sun.shadow.camera.updateProjectionMatrix(); } sun.target.position.set(0,3+y,0); sun.position.copy(sun.target.position).addScaledVector(KEY,55);
    } };
}
textDesk.pieces=Object.values(shapes);
