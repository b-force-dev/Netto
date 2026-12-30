// Een mobieltje uit de tijd van de sms. Op het schermpje staat precies één letter per getypt teken.
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';

const LCD=[2.18,1.62,1.16], KEYX=.82, KEYY=i=>-.98-.505*i;
function shell() {
  const f=new Clay('#24406b',.10); f.slab([0,0,0],[3.10,6.55,.92],.40).ball([0,3.05,0],[1.35,.62,.40],{k:.25}).ball([0,-3.0,0],[1.32,.62,.40],{k:.25}).ball([-1.98,-.35,0],[.50,1.7,.9],{both:true,cut:true,k:.30});
  f.limb([1.05,3.2,-.10],[1.05,4.02,-.10],.215,.19,{k:.06,c:'#1b2338'});
  const g=f.build({cell:.066,box:[-1.75,-3.75,-.62,1.75,4.35,.62],shade:.6});
  const p=new Clay('#b9c6d6',.06); p.slab([0,.10,.42],[2.66,6.05,.30],.14).ball([0,2.98,.42],[1.12,.42,.14],{k:.2}).ball([0,-2.80,.42],[1.10,.42,.14],{k:.2}).ball([-1.72,-.42,.42],[.46,1.5,.5],{both:true,cut:true,k:.22});
  p.slab([0,LCD[2]-.02,.62],[LCD[0]+.40,LCD[1]+.42,.30],.13,{cut:true,k:.04}); p.ball([0,-3.02,.60],[.05,.05,.09],{cut:true,k:.02});
  return join([[g,null,{gloss:.55}],[p.build({cell:.047,box:[-1.45,-3.35,.2,1.45,3.5,.66],shade:.7}),null,{gloss:.5}],...[0,1,2].map(i=>[new THREE.CapsuleGeometry(.026,.62-.12*i,3,8).rotateZ(Math.PI/2).translate(0,2.78-.105*i,.572),'#1b2338']),[new THREE.BoxGeometry(LCD[0]+.32,LCD[1]+.34,.05).translate(0,LCD[2]-.02,.475),'#10141f',{gloss:.8}]]);
}
function keys() {
  const f=new Clay('#f1efe6',.012); for (let r=0; r<4; r++) for (const c of [-1,0,1]) f.slab([c*KEYX,KEYY(r)-(c?0:.045),.585],[.66,.345,.20],.10);
  const g=f.build({cell:.040,box:[-1.3,-2.85,.44,1.3,-.72,.74],shade:.75});
  const s=new Clay('#24406b',.02); s.slab([-.86,-.33,.585],[.70,.30,.20],.10,{rot:[0,0,.16]}).slab([.86,-.33,.585],[.70,.30,.20],.10,{rot:[0,0,-.16]}).ball([0,-.33,.58],[.43,.26,.125]).ball([0,-.33,.74],[.27,.15,.07],{cut:true,k:.03});
  return join([[g,null,{gloss:.45}],[s.build({cell:.036,box:[-1.35,-.68,.44,1.35,.02,.76],shade:.6}),null,{gloss:.55}]]);
}
// Opdruk van alle toetsen op één doorzichtig vel.
function labels(signs) {
  const c=document.createElement('canvas'), k=230; c.width=2.6*k; c.height=2.2*k; const x=c.getContext('2d'); x.fillStyle='#1c2742'; x.textAlign='center'; x.textBaseline='middle';
  const small=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','','','']; [...(signs?'123456789×0÷':'123456789*0#')].forEach((m,i)=>{ const X=(1.3+(i%3-1)*KEYX)*k, Y=(-.70-(KEYY(Math.floor(i/3))-(i%3===1?.045:0)))*k, t=small[i]; x.font=`700 ${signs&&(i===9||i===11)?62:50}px Arial, Helvetica, sans-serif`; x.fillText(m,X-(t?34:0),Y+3); if (t) { x.font='600 24px Arial, Helvetica, sans-serif'; x.fillText(t,X+26,Y+5); } });
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4; return map;
}
// Letters van vijf bij zeven beeldpunten.
const FONT={ N:'1000111001101011001110001100011000110001',E:'11111100001000011110100001000011111',T:'11111001000010000100001000010000100',O:'01110100011000110001100011000101110','!':'00100001000010000100001000000000100' };
FONT.N='10001110011010110011100011000110001';
const MAIL=['0000000000000','1111111111111','1100000000011','1010000000101','1001000001001','1000100010001','1001011101001','1010001000101','1100000000011','1111111111111'];
function display() {
  const W=872, H=648, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const ink='#22351f', dots=(rows,X,Y,p)=>{ rows.forEach((r,j)=>[...r].forEach((b,i)=>{ if (b==='1') x.fillRect(X+i*p,Y+j*p,p>5?p-1:p,p>5?p-1:p); })); };
  return { map,write(n) {
    const g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,'#c6e388'); g.addColorStop(1,'#a3c765'); x.fillStyle=g; x.fillRect(0,0,W,H); x.fillStyle=ink;
    if (!n) { dots(MAIL,W/2-13*13,H/2-10*13,26); map.needsUpdate=true; return; }
    // Zoek de grootste letter waarbij alles past; een vakje is zes bij negen punten.
    const m=Math.min(n,60000); let cols=1, rows=1, p=0; for (let a=Math.max(1,Math.floor(Math.sqrt(m*.8))), z=Math.ceil(Math.sqrt(m*4))+1; a<=z; a++) { const b=Math.ceil(m/a), q=Math.min((W-44)/(a*6),(H-40)/(b*9),20); if (q>p+1e-6) { p=q; cols=a; rows=b; } } if (m<=5) { cols=m; rows=1; p=Math.min(20,(W-44)/(m*6)); }
    if (p>3) p=Math.floor(p*2)/2; const left=(W-cols*6*p+p)/2, top=(H-rows*9*p+2*p)/2, word='NETTO!';
    if (p>=2) for (let i=0; i<m; i++) { const f=FONT[word[i%6]], X=left+(i%cols)*6*p, Y=top+Math.floor(i/cols)*9*p; dots([0,1,2,3,4,5,6].map(r=>f.slice(r*5,r*5+5)),X,Y,p); }
    else { // Heel veel tekens: teken één regel van zes verschillende beginletters en herhaal die verkleind.
      const strip=document.createElement('canvas'), P=3; strip.width=(cols+6)*6*P; strip.height=7*P; if (strip.width>16000) strip.width=16000; const s=strip.getContext('2d'); s.fillStyle=ink; for (let i=0; i*6*P<strip.width; i++) { const f=FONT[word[i%6]]; for (let q=0; q<35; q++) if (f[q]==='1') s.fillRect((i*6+q%5)*P,Math.floor(q/5)*P,P,P); }
      x.imageSmoothingQuality='high'; for (let r=0; r<rows; r++) { const len=Math.min(cols,m-r*cols), off=(r*cols)%6; x.drawImage(strip,off*6*P,0,len*6*P,7*P,left,top+r*9*p,len*6*p,7*p); } }
    map.needsUpdate=true;
  } };
}

let shapes;
export function oldPhone(root,kit,item) {
  shapes ??= { shell:shell(),keys:keys() };
  mood(root,{sky:1.3,key:2.7,rim:2.5,from:[-5,8,9]});
  const { group,mesh,box,sign }=kit, phone=group(root), skin=matte({roughness:.55}); mesh(phone,shapes.shell,skin); mesh(phone,shapes.keys,skin);
  mesh(phone,new THREE.PlaneGeometry(2.6,2.2),new THREE.MeshBasicMaterial({map:labels(item.signs),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,-1.80,.689);
  // Op het startscherm staan + en − op de keuzetoetsen.
  for (const s of [-1,1]) { const c=s<0?'#7dff9a':'#ff6a5c'; if (item.signs) sign(phone,c,s<0?'+':'−',s*.86,-.33,.69,.22,.05).rotation.z=-s*.16; else box(phone,c,s*.86,-.33,.688,.30,.055,.03,.012).rotation.z=-s*.16; }
  const screen=display(), u={ map:{value:screen.map},t:{value:0} };
  mesh(phone,new THREE.PlaneGeometry(LCD[0],LCD[1]),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform sampler2D map;uniform float t;
    void main(){ vec3 c=texture2D(map,q).rgb; float ghost=texture2D(map,q+vec2(-.004,.006)).g; c*=.90+.10*smoothstep(.0,.5,ghost); vec2 e=min(q,1.-q); c*=.80+.20*smoothstep(.0,.07,min(e.x,e.y*.8)); vec2 h=(q-vec2(.18+.02*sin(t*.5),.93))*mat2(.9,.43,-.43,.9)/vec2(.55,.10); c+=vec3(.9,1.,.85)*exp(-dot(h,h)*1.5)*.13; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}),0,LCD[2]-.02,.503);
  const shade=blot(root,2.6,1.2,'#04242c',.55,-3.95);
  return {
    height:8.5,width:6.2,dir:[2.6,1.2,10],look:[0,.05,0],halo:'#88ffaa',
    set:screen.write,
    update(t) { u.t.value=t; phone.rotation.set(-.05,.12*Math.sin(t*.52),-.085); phone.position.y=.07*Math.sin(t*1.03); shade.material.opacity=.55-.05*Math.sin(t*1.03); },
  };
}
