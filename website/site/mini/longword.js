// Een heel lang woord van houten letterblokken, uitgelegd over een open woordenboek. Elke letter is één blok.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glide, tamed } from './flow.js';

const WORD='PNEUMONOULTRAMICROSCOPICSILICOVOLCANOCONIOSIS', START='WORD', MOST=1600, ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const HALF=3.95, DEEP=2.85; // halve breedte en halve diepte van het boek
// Hoogte van de bladzijde: bol bij de rug, vlak naar de rand.
const page=x=>{ const k=Math.min(1,Math.abs(x)/HALF); return .3+.52*Math.sin(Math.PI*Math.min(1,k*.86+.05))**.75*(1-.5*k)-.1*k; };

function paper(side) {
  const c=document.createElement('canvas'); c.width=512; c.height=740;
  const x=c.getContext('2d');
  x.fillStyle='#fdf3da'; x.fillRect(0,0,512,740);
  // Twee kolommen met grijze regels: trefwoorden vooraan wat donkerder. Er staat niets leesbaars.
  for (let k=0; k<2; k++) for (let i=0; i<46; i++) {
    const y=58+i*14, head=rnd(i*7+k*31+side)>.68, x0=44+k*222+(head?0:12), w=rnd(i*3+k*17+side)>.8?90+70*rnd(i):202-(head?0:12);
    x.fillStyle=head?'#8a7a68':'#cfc2a9'; x.fillRect(x0,y,head?46+20*rnd(i+k):w,4.6);
    if (head) { x.fillStyle='#cfc2a9'; x.fillRect(x0+76,y,126,4.6); }
  }
  x.fillStyle='#d8cbb0'; x.fillRect(254,52,1.6,640); x.fillRect(44,38,424,2);
  const edge=x.createLinearGradient(side<0?512:0,0,side<0?400:112,0);
  edge.addColorStop(0,'#9b7a4a90'); edge.addColorStop(1,'#9b7a4a00'); x.fillStyle=edge; x.fillRect(0,0,512,740);
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  return map;
}
function book(parent,kit) {
  const { group,mesh,box,rod }=kit, all=group(parent);
  mesh(all,bake((g,{ box,rod,ball })=>{
    shine(box(g,'#24407e',0,-.09,0,HALF*2+.5,.17,DEEP*2+.46,.07),.35);
    shine(rod(g,'#1b3266',[0,-.1,-DEEP-.2],[0,-.1,DEEP+.2],.24),.35);
    for (const s of [-1,1]) for (const z of [-1,1]) shine(box(g,'#e0b04c',s*(HALF+.08),-.075,z*(DEEP+.06),.42,.2,.42,.05),.8);
    // Lagen papier aan de zijkant.
    for (const s of [-1,1]) for (let i=0; i<5; i++) box(g,i%2?'#e2d2ac':'#f7ebcd',s*(HALF*.5+.02),.03+i*.045,0,HALF-.06-i*.012,.044,DEEP*2-.02+i*.004);
  }),matte());
  for (const s of [-1,1]) {
    const N=26, pos=[], uv=[], index=[];
    for (let i=0; i<=N; i++) { const x=s*HALF*i/N; for (const z of [-DEEP,DEEP]) { pos.push(x,page(x),z); uv.push(s>0?i/N:1-i/N,z<0?1:0); }
      if (i<N) { const a=i*2; s>0?index.push(a,a+1,a+2,a+1,a+3,a+2):index.push(a,a+2,a+1,a+1,a+2,a+3); } }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(index); g.computeVertexNormals();
    mesh(all,g,new THREE.MeshStandardMaterial({map:paper(s),color:'#ebe2d2',roughness:.9}));
    // De snede onder de bladzijde sluit het papier af.
    const rim=[], ri=[];
    for (let i=0; i<=N; i++) { const x=s*HALF*i/N; rim.push(x,page(x),DEEP,x,.0,DEEP); if (i<N) { const a=i*2; s>0?ri.push(a,a+1,a+2,a+1,a+3,a+2):ri.push(a,a+2,a+1,a+1,a+2,a+3); } }
    const f=new THREE.BufferGeometry(); f.setAttribute('position',new THREE.Float32BufferAttribute(rim,3)); f.setIndex(ri); f.computeVertexNormals();
    const cut=document.createElement('canvas'); cut.width=4; cut.height=64; const q=cut.getContext('2d');
    for (let i=0; i<16; i++) { q.fillStyle=i%2?'#e0cfa8':'#f6eacb'; q.fillRect(0,i*4,4,4); }
    const map=new THREE.CanvasTexture(cut); map.colorSpace=THREE.SRGBColorSpace;
    f.setAttribute('uv',new THREE.Float32BufferAttribute(Array.from({length:(N+1)*2},(_,i)=>[.5,i%2?0:1]).flat(),2));
    mesh(all,f,new THREE.MeshStandardMaterial({map,roughness:.9}));
  }
  // Duimgrepen in de rechterrand en een rood leeslint.
  for (let i=0; i<6; i++) box(all,['#24407e','#b63a3a'][i%2],HALF-.02,page(HALF)+.004,-DEEP+.62+i*.88,.34,.03,.42,.014);
  mesh(all,(()=>{ const pts=[[.05,.36,-DEEP],[.16,.44,-1],[.1,.42,1.4],[.2,.4,DEEP],[.3,.05,DEEP+.32],[.42,-.12,DEEP+.8]].map(p=>new THREE.Vector3(...p)); const line=new THREE.CatmullRomCurve3(pts), pos=[], index=[]; for (let i=0; i<=40; i++) { const p=line.getPoint(i/40); pos.push(p.x-.09,p.y,p.z,p.x+.09,p.y+.01,p.z); if (i<40) { const a=i*2; index.push(a,a+2,a+1,a+1,a+2,a+3); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(index); g.computeVertexNormals(); return g; })(),new THREE.MeshStandardMaterial({color:'#d23b3b',side:THREE.DoubleSide,roughness:.6}));
  return all;
}
// Alle letters op één kaart; elk blok leest zijn eigen vakje.
function letters() {
  const S=128, c=document.createElement('canvas'); c.width=S*8; c.height=S*4;
  const x=c.getContext('2d');
  x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
  x.textAlign='center'; x.textBaseline='middle'; x.font='bold 96px Georgia, "Times New Roman", serif';
  [...ABC].forEach((l,i)=>{
    const u=(i%8+.5)*S, v=((i>>3)+.5)*S;
    x.strokeStyle='#b48a5a'; x.lineWidth=3; x.strokeRect(u-52,v-52,104,104);
    x.fillStyle='#fff8e6'; x.fillText(l,u+1.5,v+7.5); x.fillStyle='#5a2417'; x.fillText(l,u,v+6);
  });
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  return map;
}
function blocks(parent) {
  // Een blokje met afgeschuinde bovenrand; de bovenkant krijgt de letter.
  const a=.5, b=.455, h=.5, e=.045, pos=[], uv=[], face=[];
  const quad=(p,top)=>{ for (const i of [0,1,2,0,2,3]) { pos.push(...p[i]); uv.push(...(top?[[0,0],[1,0],[1,1],[0,1]][i]:[.5,.03])); face.push(top?1:0); } };
  quad([[-b,h,b],[b,h,b],[b,h,-b],[-b,h,-b]],true);
  for (const [x,z] of [[0,1],[1,0],[0,-1],[-1,0]]) {
    const p=(s,q,y)=>[x*q+z*s*q,y,z*q-x*s*q];
    quad([p(-1,a,h-e),p(1,a,h-e),p(1,b,h),p(-1,b,h)]); quad([p(-1,a,0),p(1,a,0),p(1,a,h-e),p(-1,a,h-e)]);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('face',new THREE.Float32BufferAttribute(face,1));
  g.computeVertexNormals();
  const glyph=new THREE.InstancedBufferAttribute(new Float32Array(MOST),1); g.setAttribute('glyph',glyph);
  const m=new THREE.MeshStandardMaterial({map:letters(),roughness:.62});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float glyph,face; varying float vFace; varying vec3 vWood;\n'+sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vFace=face; vWood=position+vec3(glyph*3.7,0.,float(gl_InstanceID)*1.3);
      vMapUv=face>.5?(vec2(mod(glyph,8.),3.-floor(glyph/8.))+uv*.94+.03)/vec2(8.,4.):vec2(.002,.998);`);
    sh.fragmentShader='varying float vFace; varying vec3 vWood;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float ring=sin(vWood.x*7.+sin(vWood.z*2.3+vWood.y*3.)*1.7+vWood.z*31.)*.5+.5;
      diffuseColor.rgb*=1.-.1*ring*ring;`);
  };
  const mesh=new THREE.InstancedMesh(g,m,MOST); mesh.frustumCulled=false; mesh.count=0; parent.add(mesh);
  return { mesh,glyph };
}

export function longWord(root,kit) {
  const all=kit.group(root,0,-.55,0); book(all,kit); blot(all,5.7,4.4,'#33070f',.62,-.17);
  const { mesh,glyph }=blocks(all), o=new THREE.Object3D(), tint=new THREE.Color(), WOOD=['#f2cf98','#ecc48a','#f6d9a8','#e6bb80'];
  let want=0, now=0, real=false, flip=1, drawn='', size=1.4;
  function lay() {
    const idle=!want, count=idle?START.length:Math.max(1,Math.round(now));
    // Kies het aantal regels waarmee de blokken zo groot mogelijk zijn.
    let cols=count, s=0;
    const W=HALF*2-.7, D=DEEP*2-.6;
    for (let c=1; c<=count; c++) { const q=Math.min(W/c,D/Math.ceil(count/c),1.5); if (q>s+1e-6) { s=q; cols=c; } }
    if (idle) cols=4;
    size=s;
    const rows=Math.ceil(count/cols);
    // Bij de vouw leunen de blokken naar elkaar toe; daarom staan ze daar iets verder uit elkaar.
    const lean=x=>Math.atan((page(x+.05)-page(x-.05))/.1)*.6, fold=.47*s*Math.max(0,Math.sin(lean(cols%2?s:s/2)));
    for (let i=0; i<count; i++) {
      const r=Math.floor(i/cols), c=i%cols, line=r<rows-1||count===cols*rows?cols:count-cols*(rows-1);
      const u=(c-((rows>1?cols:line)-1)/2)*s*(idle?1.09:1), x=u+Math.sign(u)*fold, z=(r-(rows-1)/2)*s*1.02, turn=(rnd(i*3)-.5)*(idle?.34:.09), h=.01;
      const wide=s*.94;
      // Bij de onthulling draait elk blok om en staat het echte woord er.
      const k=Math.min(1,Math.max(0,flip*1.7-i/count*.7)), spin=(1-k)*Math.PI;
      o.position.set(x,Math.max(page(x),page(x-s*.4),page(x+s*.4))+h+Math.sin(spin)*s*.5,z+(rnd(i*5)-.5)*s*(idle?.16:.03));
      o.rotation.set(0,turn,lean(x)+spin,'ZYX'); o.scale.set(wide,wide*Math.min(1,.75+s),wide);
      if (spin) o.position.y+=wide*.25*(1-Math.cos(spin));
      o.updateMatrix(); mesh.setMatrixAt(i,o.matrix);
      const letter=idle?START[i]:real&&k>.5&&count===WORD.length?WORD[i]:ABC[Math.floor(rnd(i*1.7+4)*26)%26];
      glyph.array[i]=ABC.indexOf(letter); mesh.setColorAt(i,tint.set(WOOD[Math.floor(rnd(i+9)*4)]));
    }
    mesh.count=count; mesh.instanceMatrix.needsUpdate=true; mesh.instanceColor.needsUpdate=true; glyph.needsUpdate=true;
  }
  return {
    height:7.0,width:9.7,dir:[.55,8.2,7.2],look:[0,-.45,.05],halo:'#ffb08a',
    set(n,r) { const w=tamed(n,400,MOST); if (!want||!n) now=w; want=w; if (r!==real) { real=r; flip=r?0:1; } drawn=''; },
    update(t,dt) {
      now+=(want-now)*glide(dt,12); if (Math.abs(want-now)<.5) now=want;
      flip=dt?Math.min(1,flip+dt*.9):1;
      const key=[Math.round(now),real,flip].join(); if (key!==drawn) { drawn=key; lay(); }
      all.rotation.y=-.05+.035*Math.sin(t*.4);
    },
  };
}
