/* De werf van de ark: een open vlakte onder zware wolken, aangestampte aarde, ceders en stapels hout. Eén strook zon breekt door. */
import * as THREE from 'three';
import { join, noise, wire } from '../clay.js';
import { baking } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';
import { portions } from './portions.js';
import { matte } from '../studio.js';
import { grit } from './optics.js';
import { firmament, land, outdoors, sunlight, tufts, weather } from './openfield.js';

const SUN=V(.62,.50,.60).normalize();
const SKY=`const vec3 SUN=vec3(${SUN.toArray().map(v=>v.toFixed(4))});
  float gap(vec3 d){ return exp(-pow((atan(d.x,-d.z)+.34)/.42,2.)); }
  vec3 air(vec3 d){ return mix(hex(128.,142.,148.),hex(226.,214.,178.),gap(d)); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.), g=gap(d); vec3 c=mix(air(d),mix(hex(112.,126.,138.),hex(196.,196.,180.),g),smoothstep(0.,.10,h));
    vec2 q=d.xz/(h+.20)*vec2(.20,.26)+vec2(time*.0010,.3); float a=textureLod(grain,q*vec2(.5,.9),1.).r, b=textureLod(grain,q*vec2(1.3,2.3)+.37,1.).g, e=textureLod(grain,q*vec2(3.4,5.6)+.1,1.).r, n=a*.55+b*.30+e*.15, up=textureLod(grain,(q+vec2(.03,.05))*vec2(.5,.9),1.).r*.55+textureLod(grain,(q+vec2(.03,.05))*vec2(1.3,2.3)+.37,1.).g*.30+e*.15;
    float k=smoothstep(.34,.52,n+.10*smoothstep(.02,.22,h)-.10*g*smoothstep(.16,.02,h)), lit=clamp(.5+(n-up)*7.,0.,1.); vec3 dark=mix(hex(62.,72.,86.),hex(96.,104.,114.),e), pale=mix(hex(150.,158.,164.),hex(246.,232.,200.),g*.7+.15);
    c=mix(c,mix(dark,pale,lit*lit*.85+.10*g),k*smoothstep(.015,.09,h)); return mix(c,hex(54.,64.,80.),smoothstep(.30,.9,h)*.55); }`;

// Ceder: een rechte stam met platte lagen takken vol naaldbosjes. De bosjes zijn vlakjes met een gekartelde tekening.
let leaf;
function needles() {
  if (leaf) return leaf; const S=128, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.lineCap='round';
  for (let i=0; i<230; i++) { const a=rnd(i*3)*tau, r=54*Math.sqrt(rnd(i*5+1)), X=64+Math.cos(a)*r*.96, Y=64+Math.sin(a)*r*.62, b=rnd(i*7)*tau, l=5+8*rnd(i*9), q=Math.round(120+135*rnd(i*11)); x.strokeStyle=`rgb(${q},${q},${q})`; x.lineWidth=3.4; for (let k=0; k<4; k++) { const e=b+k*.5; x.beginPath(); x.moveTo(X,Y); x.lineTo(X+Math.cos(e)*l,Y+Math.sin(e)*l*.8); x.stroke(); } }
  return leaf=new THREE.CanvasTexture(c);
}
function* cedar(seed) {
  const wood=[], pos=[], nor=[], uv=[], col=[], idx=[], put=(x,y,z,s,tone)=>{ const a=rnd(pos.length+seed)*tau; for (const tilt of [.25,1.15]) { const b=pos.length/3, u=V(Math.cos(a+tilt),0,-Math.sin(a+tilt)), w=V(Math.sin(a+tilt)*Math.cos(tilt),Math.sin(tilt),Math.cos(a+tilt)*Math.cos(tilt)); for (const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { pos.push(x+(u.x*p+w.x*q)*s,y+(u.y*p+w.y*q)*s*.8,z+(u.z*p+w.z*q)*s); const n=V(x*.5,.85,z*.5).normalize(); nor.push(n.x,n.y,n.z); uv.push((p+1)/2,(q+1)/2); col.push(.16*tone,.25*tone,.12*tone); } idx.push(b,b+1,b+2,b,b+2,b+3); } };
  wood.push([new THREE.CylinderGeometry(.035,.17,5.2,8).translate(0,2.6,0),'#5d4636']);
  for (let k=0; k<8; k++) { yield; const y=1.5+.52*k, R=(2.15-.21*k)*(.85+.3*rnd(seed+k)); for (let i=0; i<(k<6?4:3); i++) { const a=i*tau/(k<6?4:3)+k*1.3+seed+rnd(seed*3+i+k*5)*.7, r=R*(.72+.4*rnd(seed+i*7+k)), e=[Math.sin(a)*r,y+.16*r,Math.cos(a)*r]; wood.push([wire([[0,y-.25,0],[e[0]*.5,y+.02,e[2]*.5],e],.032,4,4),'#55402f']); for (let j=0; j<5; j++) { const t=.34+.17*j, s=.30+.16*(1-Math.abs(t-.7))*r*.7; put(e[0]*t+(rnd(seed+j+i*9)-.5)*.3,y+.16*r*t+.05,e[2]*t+(rnd(seed+j*3+i)-.5)*.3,s,.75+.6*rnd(seed+k*3+j+i)*(.6+.4*t)+.03*k); } } }
  yield; put(0,5.25,0,.42,1.2); const g=new THREE.BufferGeometry(); for (const [n,l,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,s)); g.setIndex(idx); return { wood:join(wood),trunk:join(wood.slice(0,1)),leaves:g };
}
// Hout voor de bouw: een stapel balken, een stapel stammen en twee schragen met een balk in bewerking.
const PINE=['#b98a55','#c99a62','#a97a48','#d3a870'];
const timber=()=>baking((g,{ box,disc,rod,group })=>{
  const beams=(x,z,turn,wide,high,long)=>{ const o=group(g,x,0,z); o.rotation.y=turn; for (const s of [-.3,.3]) box(o,'#6d4c33',s*long,.06,0,.14,.12,wide*.26+.1); for (let j=0; j<high; j++) for (let i=0; i<wide-(j>2?1:0); i++) { const k=i+j*7+x; box(o,PINE[Math.floor(rnd(k)*4)],(rnd(k+3)-.5)*.3,.21+j*.185,(i-(wide-1)/2+(j>2?.5:0))*.25,long*(.94+.1*rnd(k+5)),.17,.225,.02); } };
  beams(5.7,2.9,-.30,5,4,2.7);
  const logs=(x,z,turn,rows,long)=>{ const o=group(g,x,0,z); o.rotation.y=turn; for (let j=0; j<rows; j++) for (let i=0; i<rows-j; i++) { const l=disc(o,i%2?'#7a5a42':'#6a4c38',(rnd(i+j*3)-.5)*.3,.17+j*.28,(i-(rows-j-1)/2)*.34,.165,long,.155,10); l.rotation.z=Math.PI/2; for (const s of [-1,1]) disc(o,'#d9b27c',l.position.x+s*long/2,l.position.y,l.position.z,.14,.012,.14,10).rotation.z=Math.PI/2; } };
  logs(8.6,-2.4,-.9,4,3.0);
  const o=group(g,.9,0,4.5); o.rotation.y=-.18; for (const s of [-.75,.75]) { for (const q of [-1,1]) for (const e of [-1,1]) rod(o,'#8a623d',[s+e*.16,0,q*.28],[s,.52,q*.05],.035); box(o,'#8a623d',s,.53,0,.11,.09,.62); } box(o,'#cf9f66',0,.67,0,2.5,.19,.22,.02); for (let i=0; i<26; i++) { const a=rnd(i)*tau, r=.25+1.0*rnd(i*3); box(g,PINE[i%4],.9+Math.sin(a)*r*1.3,.02,4.5+Math.cos(a)*r*.7,.05+.12*rnd(i*5),.02,.05).rotation.y=a; }
});

const stock=portions({ left:()=>cedar(1),right:()=>cedar(2),timber,needles });
export const yardPieces=[grit,...stock.pieces];
// path(x,z): hoe ver een plek van de bouwplaats ligt; daar blijft het vlak en kaal. Geeft de werf en het zonlicht terug.
export function* yard(root) {
  const made=stock(), trees=[made.left,made.right]; const scene=root.parent, w=weather(SKY,.0034); scene.background=new THREE.Color('#6f7f88');
  const aim=sunlight(scene,{ from:SUN.toArray(),color:'#ffe7bd',power:3.5,size:12,sky:'#b9c6d2',ground:'#77684a',fill:1.75,rim:.8,rimColor:'#ffe2b0',map:2048,soft:3 }); scene.children.filter(o=>o.isLight)[2].position.set(-7,3,-6);
  firmament(root,w); yield;
  const open=(x,z)=>{ const a=z>0?Math.abs(x):Math.max(0,-14-x-z*.30,x+z*.76-4); return a; }, height=(x,z)=>{ const r=Math.hypot(x,z), q=open(x,z); return smooth(24,150,q)*(3+13*noise(x*.012+2,1,z*.012+6)+2*noise(x*.05,2,z*.05))+smooth(160,700,q)*50*noise(x*.0045+3,4,z*.0045+1)+.10*smooth(6,14,r)*(noise(x*.5,3,z*.5)-.5); };
  land(root,w,{ height,key:'werf',reach:3200,colour:`{ vec2 p=vAt.xz; float t=length(vSee), a=texture2D(grain,p*.027).r, b=texture2D(grain,p*.15+.3).g, c=mix(.5,texture2D(grain,p*.71).r,smoothstep(60.,8.,t)), d=mix(.5,texture2D(grain,p*2.7).g,smoothstep(30.,8.,t)); vec4 st=texture2D(grain,p*.23);
    vec3 dirt=mix(hex(126.,96.,66.),hex(178.,144.,100.),b*.5+c*.5)*(.66+.68*d)*(.80+.24*smoothstep(.0,.3,mix(1.,st.b,smoothstep(24.,8.,t)))); dirt=mix(dirt,hex(206.,170.,118.),smoothstep(.60,.72,c*.5+d*.5)*.45);
    vec3 grass=mix(hex(70.,92.,46.),hex(140.,146.,78.),a*.4+b*.35+c*.25)*(.58+.6*c+.35*d); float q=length((p-vec2(.5,.6))/vec2(7.4,5.2)); q=min(q,(abs(p.x+p.y*.30+2.2)/4.2)+smoothstep(-2.,8.,p.y)*2.); vec3 g=mix(dirt,grass,smoothstep(.80,1.16,q+(b-.5)*.9+(c-.5)*.35));
    vec2 f=floor(p*vec2(.012,.017)+.12*sin(p.yx*.019)); float k=fract(sin(dot(f,vec2(12.9,78.2)))*437.5); g=mix(g,(k<.4?hex(104.,118.,64.):k<.7?hex(150.,138.,82.):hex(86.,104.,58.))*(.75+.5*b),smoothstep(70.,140.,length(p)));
    // Schaduw van de wolken schuift over het land.
    g*=.66+.46*smoothstep(.40,.58,texture2D(grain,p*.0045+vec2(time*.0006,0.)).r+.16*smoothstep(30.,8.,length(p))); diffuseColor.rgb=g; }` });
  yield; const spots=[]; for (let i=0; spots.length<700&&i<9000; i++) { if (i%500===499) yield; const z=16-31*rnd(i*3+1), x=(rnd(i*5+2)-.5)*(9+(16-z)*.95), q=Math.hypot((x-.5)/7.4,(z-.6)/5.2), n=noise(x*.5+2,3,z*.5); if (q+(n-.5)*.5<1.02||Math.abs(x+z*.30+2.2)<4.4&&z<2) continue; spots.push([x,height(x,z),z,.6+.9*rnd(i*7)*n,['#8a9c50','#a4a35c','#738c44','#b3a866'][i%4]]); } tufts(root,w,spots,{ h:.28,wide:.012,spread:.20,blades:8 });
  yield; const skin=outdoors(matte({ roughness:.85 }),w,{ key:'hout' }), bush=outdoors(new THREE.MeshStandardMaterial({ vertexColors:true,map:needles(),alphaMap:needles(),alphaTest:.24,side:THREE.DoubleSide,roughness:.9 }),w,{ key:'naald',glow:'totalEmissiveRadiance+=diffuseColor.rgb*.22;' });
  const stack=new THREE.Mesh(made.timber,skin); stack.castShadow=stack.receiveShadow=true; root.add(stack);
  // Ceders: een paar dichtbij aan de rand, de rest in groepjes op de hellingen; het midden en de baan van het schip blijven vrij.
  const near0=[[13.5,-11,1.2],[17.5,-7.5,.95],[18.5,-19,1.4]], far=[]; for (let i=0; far.length<24&&i<900; i++) { const z=-28-120*rnd(i*3+5), x=(rnd(i*7+1)-.5)*190; const q=x+z*.30; if (q>-26&&q<14||noise(x*.03,2,z*.03)<.46) continue; far.push([x,z,1.3+.8*rnd(i)]); }
  yield; trees.forEach((g,k)=>{ const o=new THREE.Object3D(); for (const [all,near] of [[near0,true],[far,false]]) for (const [geo,m] of [[near?g.wood:g.trunk,skin],[g.leaves,bush]]) { const list=all.filter((_,i)=>i%2===k); const q=new THREE.InstancedMesh(geo,m,list.length); list.forEach(([x,z,s],i)=>{ o.position.set(x,height(x,z)-.05,z); o.rotation.y=i*2.1; o.scale.setScalar(s); o.updateMatrix(); q.setMatrixAt(i,o.matrix); }); q.castShadow=near; q.receiveShadow=true; q.frustumCulled=false; root.add(q); } });
  return { w,aim,skin };
}
