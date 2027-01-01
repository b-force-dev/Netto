/* Macau bij zonsondergang: lucht, water, stad, bruggen en de slanke betonnen toren. Alles in meters, de voet van de toren op nul; kijkrichting -z (het westen), rechts is het noorden.
   Lucht en aarde zijn één achtergrond die op elke hoogte klopt: van een grasveld tot een bol in de ruimte. */
import { whole } from '../slow.js';
import { portions } from './portions.js';
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { LAND } from '../land.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { noise } from './anatomy.js';

export const SUN=V(-.33,.062,-.94).normalize();
const EARTH=6.371e6, NEAR=6000, WIDE=4e5;
const fbm=(x,y,s=0)=>noise(x,y,s)*.55+noise(x*2.1,y*2.1,s+7)*.29+noise(x*4.3,y*4.3,s+13)*.16;

/* ---------- kust ---------- : hoeveel meter je van het water staat; onder nul is water. */
const meld=(a,b,k)=>{ const h=clamp(.5+.5*(a-b)/k); return b+(a-b)*h+k*h*(1-h); }, both=(a,b,k)=>-meld(-a,-b,k);
export function coast(x,z) {
  const head=both(both(z+13,128-z+18*Math.sin(x*.02),16),x+82+.25*z,40);
  const city=both(x-165-70*Math.sin(z*.0042+.6)-.10*Math.abs(z),z+3300,300);
  const isle=(X,Z,a,b)=>(1-Math.hypot((x-X)/a,(z-Z)/b)-.35*(noise(x*.0016,3,z*.0016)-.5))*Math.min(a,b);
  let d=meld(head,city,30); d=meld(d,isle(-2300,-2100,1150,700),60); d=meld(d,isle(-3900,-5200,1500,900),60);
  const far=Math.hypot(x,z), big=(fbm(x/21000+3.3,z/21000+1.2,2)-.5)*21000+x*.34-1500+(z<0?-z*.1:0);
  return meld(d,Math.min(big,far-5200),80);
}
const sheet=function*(n,range,scale) { const d=new Uint8Array(n*n*4); for (let j=0; j<n; j++) for (let i=0; i<n; i++) { if (!i&&j%4===3) yield; const x=((i+.5)/n*2-1)*range, z=((j+.5)/n*2-1)*range, o=(j*n+i)*4; d[o]=clamp(.5+coast(x,z)/scale)*255; d[o+1]=fbm(x/range*9+4,z/range*9+1,5)*255; d[o+3]=255; } const t=new THREE.DataTexture(d,n,n); t.magFilter=t.minFilter=THREE.LinearFilter; t.needsUpdate=true; return t; };
const canvas=(w,h,draw,wrap=true,srgb=true)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if (wrap) t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; if (srgb) t.colorSpace=THREE.SRGBColorSpace; return t; };
// Herhaalbare ruis: rood en groen golven, blauw wolken.
export const grain=n=>whole(graining(n));
export function* graining(n=160) {
  const d=new Uint8Array(n*n*4), loop=(x,y,f,s)=>{ const u=x*f, v=y*f, a=noise(u,v,s), b=noise(u-f,v,s), c=noise(u,v-f,s), e=noise(u-f,v-f,s); return (a*(1-x)+b*x)*(1-y)+(c*(1-x)+e*x)*y; };
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) { if (!i&&j%4===3) yield; const x=i/n, y=j/n, o=(j*n+i)*4; d[o]=255*(loop(x,y,14,1)*.6+loop(x,y,31,2)*.4); d[o+1]=255*(loop(x,y,13,5)*.6+loop(x,y,29,6)*.4); d[o+2]=255*(loop(x,y,5,8)*.5+loop(x,y,11,9)*.28+loop(x,y,24,10)*.15+loop(x,y,48,11)*.07); d[o+3]=255; }
  const t=new THREE.DataTexture(d,n,n); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t;
}
// Straten van bovenaf: acht bij acht blokken met daken, bomen en lantaarns.
const streets=()=>canvas(512,512,x=>{ x.fillStyle='#4a3f5c'; x.fillRect(0,0,512,512); for (let i=0; i<8; i++) for (let j=0; j<8; j++) { const q=i*8+j, X=i*64+7, Y=j*64+7; x.fillStyle=['#5d5470','#6b5a70','#52506e','#745f6c','#3f5a55'][Math.floor(rnd(q*3)*5)]; x.fillRect(X,Y,50,50); for (let k=0; k<5; k++) { x.fillStyle=rnd(q*7+k)>.5?'#80697a':'#474564'; x.fillRect(X+38*rnd(q+k*5),Y+38*rnd(q*2+k*3),6+8*rnd(k+q),6+8*rnd(k*2+q)); } }
  for (let i=0; i<16; i++) for (let j=0; j<8; j++) { x.fillStyle='#ffc277'; x.fillRect(i*32+3,j*64-1,3,3); x.fillRect(j*64-1,i*32+3,3,3); } });
const turf=()=>canvas(256,256,x=>{ x.fillStyle='#4c6b3a'; x.fillRect(0,0,256,256); for (let i=0; i<2600; i++) { const a=256*rnd(i*3), b=256*rnd(i*5+1), h=5+9*rnd(i*7); x.strokeStyle=['#5f8242','#3d5a35','#6f9148','#48683a','#86a052'][i%5]; x.globalAlpha=.55; x.lineWidth=1.3; for (const [u,v] of [[0,0],[256,0],[0,256],[-256,0],[0,-256]]) { x.beginPath(); x.moveTo(a+u,b+v); x.lineTo(a+u+4*rnd(i)-2,b+v-h); x.stroke(); } } });
const world=()=>canvas(1024,512,(x,W,H)=>{ x.fillStyle='#000'; x.fillRect(0,0,W,H); x.fillStyle='#fff'; x.beginPath(); for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0, b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; x[i?'lineTo':'moveTo']((a/4+180)/360*W,(90-b/4)/180*H); } x.closePath(); } x.fill(); },true,false);

/* ---------- gedeelde kleuren ---------- */
export const GLSL=`uniform float unit; uniform vec3 origin; uniform sampler2D grain;
  const vec3 SUN=vec3(${SUN.toArray().map(v=>v.toFixed(4))}); const float R=${EARTH.toFixed(1)};
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  float west(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5,0.),5.); }
  vec3 hazeOf(vec3 d){ return mix(hex(150.,104.,150.),hex(255.,176.,98.),west(d)); }
  vec3 heaven(vec3 d,float e){ float s=west(d); vec3 c=hazeOf(d);
    c=mix(c,mix(hex(150.,90.,150.),hex(236.,110.,92.),s),smoothstep(.0,.13,e)); c=mix(c,mix(hex(84.,76.,158.),hex(146.,82.,156.),s),smoothstep(.09,.25,e)); c=mix(c,hex(48.,54.,138.),smoothstep(.20,.42,e)); return mix(c,hex(18.,28.,92.),smoothstep(.38,.85,e)); }`;
export const shared=()=>({ unit:{ value:1 },origin:{ value:V() },grain:{ value:null },time:{ value:0 } });

/* ---------- lucht, water en land in één beeld ---------- */
const stock=portions({ grain:graining,near:()=>sheet(192,NEAR,900),wide:()=>sheet(176,WIDE,60000),streets,turf,world,bridge:spanning,leafy:()=>leafy() });
export const macauPieces=stock.pieces;
export function backdrop(parent,u) {
  const sheets=stock();
  u.grain.value=sheets.grain;
  const uniforms={ ...u,near:{ value:sheets.near },wide:{ value:sheets.wide },streets:{ value:sheets.streets },turf:{ value:sheets.turf },world:{ value:sheets.world } };
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; uniform sampler2D near, wide, streets, turf, world; ${GLSL}
      // Golfjes die op elke afstand even groot op het scherm staan.
      vec3 ripple(vec2 p,float px){ float l=max(log2(px*26./9.),-2.), f=fract(l), s=exp2(floor(l))*9.; vec2 w=vec2(time*.05,time*.03)/max(1.,exp2(floor(l))*.4); return mix(texture2D(grain,p/s*vec2(1.,1.)+w).rgb,texture2D(grain,p/(s*2.)+w).rgb,f)-.5; }
      void main(){ vec3 d=normalize(dir), cam=(cameraPosition-origin)/unit; vec3 P=vec3(cam.x/R,1.+cam.y/R,cam.z/R); float C=max(cam.y,.3)/R*(2.+cam.y/R)+dot(cam.xz/R,cam.xz/R), q=C/(1.+sqrt(1.+C)), h=q*R, dip=sqrt(1.-1./((1.+q)*(1.+q))), e=dot(d,normalize(P))+dip, up=smoothstep(7e3,1.1e5,h);
        vec3 c=heaven(d,max(e,0.));
        float disc=dot(d,SUN); vec2 cl=vec2(atan(d.x,-d.z)*1.15,e*4.6+.12*d.x); float cloud=texture2D(grain,cl*vec2(.55,.75)+vec2(time*.0006,.17)).b*.65+texture2D(grain,cl*vec2(1.5,2.4)+.4).b*.35;
        cloud=smoothstep(.47,.66,cloud)*smoothstep(.02,.1,e)*(1.-smoothstep(.34,.6,e)); float s=west(d);
        c=mix(c,mix(hex(122.,84.,150.),hex(255.,150.,104.),s*.85+.15*smoothstep(.25,.05,e)),cloud*.62);
        c+=hex(255.,190.,110.)*(pow(max(disc,0.),420.)*.75+pow(max(disc,0.),18.)*.16); c=mix(c,hex(255.,240.,200.)*1.15,smoothstep(.99972,.99982,disc));
        // Hoog boven de dampkring: zwart met sterren en een gloeiende rand.
        if (up>0.) { vec3 g=d*190.; vec3 id=floor(g); float r=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5); float star=step(.988,r)*smoothstep(.5,.1,length(fract(g)-.5))*(.4+.6*fract(r*77.));
          float b=dot(P,d), low=(sqrt(max((1.+q)*(1.+q)-b*b,0.))-1.)*R/(2.4e4+.02*min(h,1.2e7)); low=b>0.?9.:max(low,0.); vec3 rim=mix(hex(60.,100.,220.),hex(120.,170.,255.),s)*exp(-low*.8)*.75+mix(hex(120.,80.,170.),hex(255.,160.,90.),s)*exp(-low*2.6)*1.1;
          c=mix(c,hex(7.,9.,34.)+star*vec3(.9,.95,1.)+rim,up); }
        // Snijpunt met de aardbol, zo opgeschreven dat het ook vlak boven de grond klopt.
        float B=dot(P,d), D=B*B-C;
        if (B<0.&&D>0.) { float t=C/(-B+sqrt(D)); vec3 N=normalize(P+d*t); float far=t*R; vec2 p=(cam.xz+d.xz*far); float grazing=max(dot(N,-d),1e-3), px=far*fwidth(d.x)*1.2+far*2e-4, away=length(p);
          vec4 a=texture2D(near,p/${(2*NEAR).toFixed(1)}+.5), w=texture2D(wide,p/${(2*WIDE).toFixed(1)}+.5); float k=smoothstep(3600.,5900.,max(abs(p.x),abs(p.y))), shore=mix((a.r-.5)*900.,(w.r-.5)*60000.,k), wild=mix(a.g,w.g,k);
          // Verder dan een paar honderd kilometer: de echte wereldkaart, met Macau bovenop.
          float globe=smoothstep(1.6e5,3.6e5,away*(N.y>0.?1.:9.)); float land=smoothstep(-px*.8-.12,px*.8+.12,shore);
          if (globe>0.) { vec3 E=N.y*vec3(-.3694,.8497,.3762)+N.x*vec3(.1500,-.3450,.9265)+N.z*vec3(-.9171,-.3987,0.); vec2 g=vec2(atan(E.y,E.x)/6.28318+.5,.5-asin(clamp(E.z,-1.,1.))/3.14159); land=mix(land,smoothstep(.35,.65,textureLod(world,vec2(g.x,1.-g.y),0.).r),globe); wild=mix(wild,texture2D(grain,N.xz*1.7+.3).b,globe); }
          vec3 v=reflect(d,N); vec3 r=ripple(p,px/max(grazing,.08)); vec3 n=normalize(N+vec3(r.x,0.,r.y)*.34*(1.-.6*up)); v=reflect(d,n); v.y=abs(v.y); float fres=.10+.9*pow(1.-max(dot(n,-d),0.),4.);
          vec3 sea=mix(mix(hex(28.,44.,98.),hex(18.,34.,92.),up),heaven(v,v.y),clamp(fres,0.,1.)*(1.-.75*up)); float gl=max(dot(normalize(v),SUN),0.); sea+=hex(255.,168.,92.)*(pow(gl,240.)*2.4+pow(gl,24.)*.22)*(1.-up);
          vec3 soil=hex(74.,66.,96.);
          if (land>0.) { vec3 tile=texture2D(streets,p/496.).rgb; float park=smoothstep(.50,.60,wild); vec3 green=hex(56.,84.,62.); soil=mix(tile*1.05,green*(.8+.5*r.z),max(park,k*.6)*(1.-globe));
            // Rond de toren ligt een park, met aan het water een golvend mozaïek.
            float yard=1.-smoothstep(112.,128.,p.x+.2*abs(p.y)); if (yard>0.&&k<.5) { vec3 lawn=texture2D(turf,p/2.6).rgb; lawn=mix(lawn,hex(84.,108.,60.),smoothstep(.01,.05,px)*.6); lawn*=.85+.5*texture2D(grain,p/60.).b; float quay=smoothstep(8.6-px,8.6+px,-p.y); if (px<.4) { float y=p.y+10.4+.52*sin(p.x*1.9), band=smoothstep(.0,.05+px,abs(fract(y/1.3)-.5)-.25); vec3 stone=mix(hex(58.,52.,70.),hex(206.,186.,176.),band); quay*=1.; lawn=mix(lawn,mix(stone,hex(132.,118.,126.),smoothstep(.08,.4,px)),quay); } else lawn=mix(lawn,hex(132.,118.,126.),quay);
              soil=mix(soil,lawn,yard); }
            soil*=mix(vec3(.80,.72,.92),vec3(1.25,.95,.78),west(d)*.7); }
          vec3 g=mix(sea,soil,land); g=mix(g,hex(255.,214.,160.),(1.-smoothstep(0.,2.2+px,abs(shore-1.)))*.25*(1.-k));
          float day=1.; if (up>0.) { day=mix(smoothstep(-.85,.35,dot(N,SUN)),smoothstep(-.55,.55,dot(N,normalize(vec3(-.72,.42,.42)))),smoothstep(8e5,5e6,h)); vec3 earth=mix(mix(hex(14.,34.,98.),hex(42.,96.,190.),day),mix(hex(52.,70.,96.),hex(150.,158.,106.),day),land); float lamp=smoothstep(.56,.72,texture2D(grain,N.xz*9.).r)*land*(1.-smoothstep(.0,.55,day)); earth+=hex(255.,176.,84.)*lamp*.9*globe; g=mix(g,earth,up*mix(.55,1.,globe)); }
          if (h>2500.) { float veil=smoothstep(.50,.72,texture2D(grain,N.xz*2.3+.2).b*.6+mix(texture2D(grain,p/9.0e4+.2).b,texture2D(grain,N.xz*5.3+.6).b,globe)*.4); g=mix(g,mix(hex(120.,104.,168.),hex(255.,214.,196.),day*.8),veil*mix(.8,.5,up)*smoothstep(2500.,2e4,h)); }
          float air=min(far,8000./max(grazing,.012))/(8500.+9.*min(h,1.8e4)); g=mix(g,mix(hazeOf(d),mix(hex(96.,120.,220.),hex(255.,170.,120.),west(d)*.8),up),1.-exp(-air));
          c=g; }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; }` }));
  m.frustumCulled=false; m.renderOrder=-10; parent.add(m); return m;
}

/* ---------- alles wat ver weg staat ---------- : schemerlicht, verlichte ramen en dezelfde nevel als de lucht. */
export const dusk=(u,windows)=>new THREE.ShaderMaterial({ vertexColors:true,uniforms:{ ...u,panes:{ value:windows||null } },defines:windows?{ PANES:1 }:{},
  vertexShader:`attribute float aGloss; varying vec3 vC, vN, vW; varying float lamp; varying vec3 vAt; uniform float unit;
    void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=color; lamp=aGloss; vAt=position;
    #ifdef USE_INSTANCING
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vAt=(position+vec3(.5,0.,.5))*size+floor(instanceMatrix[3].xxx*.37)*vec3(3.1,0.,3.1); n=mat3(instanceMatrix)*(normal/size); p=instanceMatrix*p;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
    #endif
      vN=n; p=modelMatrix*p; vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader:`varying vec3 vC, vN, vW; varying float lamp; varying vec3 vAt; uniform sampler2D panes; ${GLSL}
    void main(){ vec3 n=normalize(vN), v=vW-cameraPosition; float t=length(v)/unit; vec3 d=normalize(v); float sun=max(dot(n,normalize(vec3(-.8,.3,-.45))),0.), front=max(dot(n,vec3(-.35,.3,.9)),0.);
      vec3 c=vC*(hex(120.,108.,170.)*(.75+.35*n.y)+hex(255.,150.,96.)*sun*1.7+hex(214.,150.,170.)*front*.55)*1.5;
    #ifdef PANES
      if (abs(n.y)<.5) { vec2 q=vec2(abs(n.x)>.5?vAt.z:vAt.x,vAt.y)/vec2(56.,56.); vec4 w=texture2D(panes,q); c=mix(c,c*.62,w.a*.8)+w.rgb*w.rgb*1.25; }
    #endif
      c=mix(c,vC*1.5,lamp); c=mix(c,hazeOf(d),1.-exp(-t/(6800.+9.*min(-origin.y/unit+2.,1.8e4)))); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });
const panes=()=>canvas(256,256,x=>{ x.clearRect(0,0,256,256); for (let i=0; i<16; i++) for (let j=0; j<16; j++) { const q=i*16+j, on=rnd(q*3+1)>.60; x.fillStyle=on?['#ffbe68','#ffd99a','#ffab58','#bfd8ff'][Math.floor(rnd(q*7)*3.3)]:'rgba(8,8,24,.75)'; if (on) x.globalAlpha=.55+.45*rnd(q*5); x.fillRect(i*16+3,j*16+4,10,8); x.globalAlpha=1; } });
export function* town(parent,u) {
  const list=[]; for (let i=0; i<30; i++) { yield; for (let j=0; j<44; j++) { const x=95+i*62, z=150-j*62-((i%2)*20), q=i*57+j, d=coast(x,z); if (d<34||x+.2*Math.abs(z)<150||rnd(q*3)>.86) continue;
    const c=Math.exp(-(((x-520)/330)**2)-((z+620)/420)**2), tall=20+34*rnd(q)+(rnd(q*7)>.80?70*rnd(q*5):0)+110*c*rnd(q*9)**2; for (let k=0; k<(tall<48?2:1); k++) list.push([x+(tall<48?(k?14:-14):0),z+6*rnd(q+k),tall<48?22+4*rnd(q*k+1):26+14*rnd(q*2),24+16*rnd(q*4+k),tall*(k?.8:1),q+k]); } }
  const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), n=g.attributes.position.count; g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1));
  const m=new THREE.InstancedMesh(g,dusk(u,panes()),list.length), o=new THREE.Object3D(), c=new THREE.Color(); m.frustumCulled=false;
  list.forEach(([x,z,w,d,h,q],i)=>{ o.position.set(x,0,z); o.scale.set(w,h,d); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,c.set(['#776f9c','#8d708e','#66689a','#9a7f80','#837aa8'][q%5])); }); parent.add(m); return m;
}
/* Tuibrug met twee pylonen en daarachter een lage boogbrug, plus de heuvels aan de overkant. */
const strut=(a,b,r,c,x,s=5)=>{ const p=V(...a), d=V(...b).sub(p), l=d.length(); return [new THREE.CylinderGeometry(r,r,l,s,1,true).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),c,x]; };
function* spanning() {
  const L=[], span=(from,to,draw)=>{ const a=V(...from), b=V(...to), len=a.distanceTo(b), M=new THREE.Matrix4().makeRotationY(-Math.atan2(b.z-a.z,b.x-a.x)).setPosition(a), part=[]; draw(part,len); for (const [g,c,x] of part) L.push([g.applyMatrix4(M),c,x]); }, box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z), lamp={ gloss:1 };
  span([330,0,-470],[-1980,0,-1500],(P,len)=>{ const Y=26; P.push([box(len,3.4,30,len/2,Y,0),'#b9a9c4'],[box(len,1.1,31,len/2,Y+2.4,0),'#8a7da0']);
    for (let x=40; x<len; x+=62) P.push([box(4,Y,18,x,Y/2,0),'#8f83a6']); for (let x=12; x<len; x+=24) for (const s of [-1,1]) P.push([box(1.5,1.5,1.5,x,Y+9,s*14),'#ffd89a',lamp],[box(.5,8,.5,x,Y+5,s*14),'#6d6386']);
    for (const c of [len*.36,len*.56]) { for (const s of [-1,1]) { P.push(strut([c,0,s*17],[c,94,s*7],3,'#d9c8d2',undefined,8)); for (let i=1; i<=11; i++) for (const q of [-1,1]) P.push(strut([c,90-i*2.6,s*7.6],[c+q*i*15.5,Y+2,s*13],.42,'#e6d0cc',undefined,3)); } P.push([box(4,4,18,c,92,0),'#d9c8d2'],[box(3.4,3.4,24,c,58,0),'#d9c8d2'],[box(2,2,2,c,97,0),'#ff6a4a',lamp]); } });
  span([260,0,-1250],[-2300,0,-2350],(P,len)=>{ const y=x=>9+30*(Math.exp(-(((x-len*.36)/190)**2))+Math.exp(-(((x-len*.66)/190)**2))); for (let x=0; x<len; x+=40) { P.push(strut([x,y(x),0],[x+41,y(x+41),0],2.6,'#a497b8',undefined,5),[box(3,y(x),12,x,y(x)/2,0),'#8a7da0'],[box(1.8,1.8,1.8,x,y(x)+8,0),'#ffcf88',lamp]); } });
  yield;
  // Heuvels als gevouwen linten.
  const ridge=(x0,x1,z,h,seed,c)=>{ const pos=[], idx=[], n=70; for (let i=0; i<=n; i++) { const u1=i/n, x=x0+(x1-x0)*u1, up=h*Math.sin(Math.PI*u1)**.6*(.35+.9*fbm(x/1400+seed,1,seed)); pos.push(x,-4,z+h*1.6,x,up*.55,z+h*.5+60*rnd(i*3+seed),x,up,z); if (i<n) { const p=i*3; idx.push(p,p+3,p+1,p+1,p+3,p+4,p+1,p+4,p+2,p+2,p+4,p+5); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,c]); };
  ridge(-3350,-1300,-2250,230,1,'#7d7296'); ridge(-5200,-2500,-5300,420,4,'#8a7da6'); ridge(-900,9000,-7600,620,7,'#8a7da6'); ridge(-9000,-4600,-9000,560,9,'#8a7da6');
  yield; return join(L);
}
export function bridges(parent,u) { const m=new THREE.Mesh(stock().bridge,dusk(u)); m.frustumCulled=false; parent.add(m); return m; }

/* ---------- de toren ---------- : schacht rekt mee, voet en kop houden hun vorm. Dek op y=0 van de kop. */
export const POD=23.5, ARM=9.5;
const at=(r,y)=>new THREE.Vector2(r,y);
const facade=(tone,rows,lit)=>canvas(512,128,(x,W,H)=>{ x.fillStyle=tone; x.fillRect(0,0,W,H); for (let j=0; j<rows; j++) for (let i=0; i<64; i++) { const on=rnd(i*3+j*71)<lit; x.fillStyle=on?['#ffca7c','#ffdf9f','#ffb866'][i%3]:'#2a2c54'; x.fillRect(i*8+1,j*H/rows+5,6,H/rows-10); } });
export function* tower(kit,parent) {
  const g=kit.group(parent), concrete=canvas(256,256,x=>{ x.fillStyle='#d8cdd0'; x.fillRect(0,0,256,256); for (let i=0; i<16; i++) { const s=x.createLinearGradient(i*16,0,i*16+16,0); s.addColorStop(0,'rgba(70,58,96,.55)'); s.addColorStop(.3,'rgba(70,58,96,0)'); s.addColorStop(.8,'rgba(255,240,225,.35)'); s.addColorStop(1,'rgba(70,58,96,.4)'); x.fillStyle=s; x.fillRect(i*16,0,16,256); } for (let j=0; j<8; j++) { x.fillStyle='rgba(70,60,92,.4)'; x.fillRect(0,j*32,256,1.5); } }), glow=canvas(256,256,x=>{ x.fillStyle='#000'; x.fillRect(0,0,256,256); for (let k=0; k<4; k++) for (let j=0; j<8; j++) { x.fillStyle=rnd(k*9+j)>.35?'#ffb866':'#4a3430'; x.fillRect(k*64+7,j*32+9,3,15); } });
  concrete.repeat.set(2,1); glow.repeat.set(2,1);
  yield; const shaft=kit.mesh(g,new THREE.CylinderGeometry(6.6,8.4,1,48,1,true).translate(0,.5,0),new THREE.MeshStandardMaterial({ map:concrete,emissiveMap:glow,emissive:'#ffffff',emissiveIntensity:1.1,roughness:.8 }));
  const lathe=(pts,seg=64)=>new THREE.LatheGeometry(pts.map(p=>at(...p)),seg), stone={}, L=[];
  // Kop: een schotel met glazen verdiepingen, getrapte kap en mast.
  for (const [p,c,q] of [[[[6.6,-46],[7.2,-34],[10,-24],[17,-15],[21.6,-10.6],[21.9,-10]],'#cfc3cb'],[[[23.4,-1.4],[24.4,-1.1],[24.4,0],[17,0]],'#efe4dc',.2],[[[17.6,5.2],[18.4,5.4],[18.4,6.1],[10.5,8.6],[9.4,8.8]],'#e3d6d2'],[[[10.8,12.6],[11.2,12.8],[11.2,13.4],[6,15.4],[3.4,16.6],[3.0,24]],'#d8cbcc'],[[[21.7,-6.2],[22.9,-6],[22.9,-5.4],[22.2,-5.2]],'#efe4dc']]) L.push([lathe(p),c,{ gloss:q||0 }]);
  for (let i=0; i<9; i++) L.push([new THREE.CylinderGeometry(1.9-.19*(i+1),1.9-.19*i,8,12).translate(0,28+i*8,0),i%2?'#d9604a':'#efe4dc']);
  for (const y of [24,40,60]) L.push([new THREE.CylinderGeometry(3.2-y*.03,3.2-y*.03,.7,16).translate(0,y,0),'#b9acbc']);
  L.push(...[...Array(56)].map((_,i)=>{ const a=i/56*tau; return [new THREE.BoxGeometry(.09,1.2,.09).translate(24.1*Math.sin(a),.6,24.1*Math.cos(a)),'#f3eae0']; })); for (const y of [.62,1.2]) L.push([new THREE.TorusGeometry(24.1,.055,5,96).rotateX(Math.PI/2).translate(0,y,0),'#f3eae0']);
  yield; const head=kit.group(g), skin=stone.skin=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.72 }); kit.mesh(head,join(L),skin);
  const band=(p,map)=>kit.mesh(head,lathe(p,72),new THREE.MeshStandardMaterial({ map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.85,roughness:.35 }));
  yield; const big=facade('#2b2a4c',2,.72); big.repeat.set(2,1); band([[21.8,-10],[23.3,-1.4]],big); const two=facade('#35304f',1,.8); two.repeat.set(1.5,1); band([[17,0],[17.6,5.2]],two); band([[9.4,8.8],[10.8,12.6]],two);
  // De steiger van de springers: roosters, leuningen en een hijsbalk erboven.
  yield; const arm=kit.group(head); arm.rotation.y=Math.PI; kit.mesh(arm,bake((q,{ box,rod })=>{ const x0=POD-1.5, x1=POD+ARM; box(q,'#7c7590',(x0+x1)/2,-.16,0,x1-x0,.12,2.3,.02); for (let i=0; i<26; i++) box(q,i%2?'#a39ab0':'#b8adbf',x0+(i+.5)*(x1-x0)/26,-.07,0,.36,.07,2.2,.01); for (const z of [-1.18,1.18]) { shine(box(q,'#e8553c',(x0+x1)/2,-.13,z,x1-x0+.1,.2,.09,.02),.4); for (let i=0; i<7; i++) shine(rod(q,'#f6ede2',[x0+1.6+i*(x1-x0-2.9)/6,0,z],[x0+1.6+i*(x1-x0-2.9)/6,1.1,z],.032),.5); for (const y of [.55,1.1]) shine(rod(q,'#f6ede2',[x0+1.6,y,z],[x1-1.3,y,z],.034),.5); }
    shine(box(q,'#e8553c',x1+.02,-.12,0,.09,.2,2.4,.02),.4); for (const z of [-.8,.8]) rod(q,'#8a8199',[x0-2,-3.6,z],[x1-2.2,-.25,z],.09); for (let i=0; i<5; i++) for (const z of [-.8,.8]) rod(q,'#8a8199',[x0+i*1.5,-3+i*.6,z],[x0+i*1.5+.7,-.2,z],.045); }),skin);
  // Voet: acht schoren met een kraag, op een glazen paviljoen.
  yield; const foot=kit.group(g), F=[[lathe([[8.8,38],[11,38.4],[11.2,42],[8.6,43]],48),'#efe4dc'],[lathe([[37,0],[37,6.4],[39,6.6],[39,7.6],[30,8.6],[0,9]],64),'#cbbfc8'],[lathe([[33.5,8.4],[33.5,9.4],[0,9.6]],48),'#a99db4']]; for (let i=0; i<8; i++) { const a=(i+.5)/8*tau, c=Math.cos(a), s=Math.sin(a); F.push(strut([c*27,4,s*27],[c*9.4,41,s*9.4],1.9,'#ddd0d2',undefined,10)); } kit.mesh(foot,join(F),skin); const hall=facade('#4a4362',1,.85); hall.repeat.set(3,1); kit.mesh(foot,lathe([[37.1,.6],[37.1,5.6]],72),new THREE.MeshStandardMaterial({ map:hall,emissiveMap:hall,emissive:'#ffffff',emissiveIntensity:.9,roughness:.4 }));
  return { group:g,set(T,s) { shaft.scale.set(s,Math.max(1e-6,T-20*s),s); concrete.repeat.y=glow.repeat.y=Math.min(4000,Math.max(1,Math.round((T-20*s)/s/42))); head.position.y=T; head.scale.setScalar(s); foot.scale.setScalar(s); } };
}

/* ---------- bomen in het park ---------- : wijken voor de voet van de toren als die groter wordt. */
const leafy=()=>{ const L=[[new THREE.CylinderGeometry(.13,.2,2.6,7).translate(0,1.3,0),'#5a4552']]; for (let i=0; i<9; i++) { const a=i*2.4, r=1.5*Math.sqrt((i%7)/7), y=3.1+1.9*(i/9), g=new THREE.SphereGeometry(1.1+.4*rnd(i*3),8,5), p=g.attributes.position; for (let k=0; k<p.count; k++) { const n=.8+.45*noise(p.getX(k)*2.3+i*3,p.getY(k)*2.3,p.getZ(k)*2.3); p.setXYZ(k,p.getX(k)*n,p.getY(k)*n*.8,p.getZ(k)*n); } g.computeVertexNormals(); L.push([g.translate(Math.cos(a)*r,y,Math.sin(a)*r),['#6d9460','#86a862','#55805c'][i%3]]); } return join(L); };
export function* trees(kit,parent,skin) {
  const list=[]; for (let i=0; i<420&&list.length<110; i++) { if (i%60===59) yield; const x=-70+175*rnd(i*3+1), z=-3+122*rnd(i*7+2), r=Math.hypot(x,z); if (coast(x,z)<6||r<5||Math.abs(z)<2.5&&x<5||list.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.6)) continue; list.push([x,z,r,i]); }
  const b=kit.batch(parent,stock().leafy,skin,list.length); let was=-1;
  return (s,F)=>{ b.mesh.visible=F<2200; if (Math.abs(F/was-1)<.02) return; was=F; const on=list.filter(q=>q[2]>44*s+3&&(q[2]>13||s>.12)&&q[1]<F*.62-4); b.update(on.length,(o,i)=>{ const [x,z,,q]=on[i]; o.position.set(x,0,z); o.rotation.y=q; o.scale.setScalar(.9+.55*rnd(q*5)); return ['#ffffff','#f2dcc8','#dfe6f4'][q%3]; }); };
}
