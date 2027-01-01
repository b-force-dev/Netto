/* Dag boven land: lucht en grond als één achtergrond die op elke hoogte klopt, van het gras tot de bol in het donker.
   Alles in meters om een nulpunt; unit = hoeveel eenheden in beeld één meter is, origin = waar het nulpunt ligt. Kijkrichting -z is het noorden. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { LAND } from '../land.js';
import { tau } from './kit.js';
import { HEX, dome, grit } from './optics.js';

const vec=a=>`vec3(${a.map(v=>v.toFixed(5))})`;
const world=()=>{ const W=2048, H=1024, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,W,H); x.fillStyle='#fff'; x.beginPath(); for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0, b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; x[i?'lineTo':'moveTo']((a/4+180)/360*W,(90-b/4)/180*H); } x.closePath(); } x.fill(); const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; t.generateMipmaps=true; t.minFilter=THREE.LinearMipmapLinearFilter; return t; };
let map;
/* De wereldkaart en de wolken, vooraf te maken: zie slow.js. */
export const earthPieces=[()=>{ map??=world(); },()=>{ cumulus(); }];
export const shared=()=>({ unit:{ value:1 },origin:{ value:V() },grain:{ value:grit() },time:{ value:0 },world:{ value:map??=world() },cloudy:{ value:0 } });
/* Gedeelde kleuren. sun = richting van de zon, low/warm = nevel van en naar de zon, soil = GLSL-functie vec3 soil(vec2 p,float px) in meters. */
export const air=(sun,{ low=[186,208,222],warm=[246,232,204],mid=[112,170,216],top=[38,98,176] }={})=>`uniform float unit, time, cloudy; uniform vec3 origin; uniform sampler2D grain; const vec3 SUN=${vec(sun.toArray())}; const float R=6371000.; ${HEX}
  float toward(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5,0.,1.),3.); }
  vec3 haze(vec3 d){ return mix(hex(${low.map(v=>v.toFixed(1))}),hex(${warm.map(v=>v.toFixed(1))}),toward(d)); }
  vec3 heaven(vec3 d,float e){ float s=toward(d); vec3 c=haze(d); c=mix(c,mix(hex(${mid.map(v=>v.toFixed(1))}),hex(176.,204.,220.),s*.6),smoothstep(-.01,.17,e)); return mix(c,hex(${top.map(v=>v.toFixed(1))}),smoothstep(.10,.75,e)); }
  // v = van oog naar punt in meters, h = hoogte van het oog. Hoog in de lucht is de nevel dunner.
  vec3 misty(vec3 c,vec3 v,float h){ float t=length(v); float k=t/(15000.+7.*clamp(h,0.,20000.)); return mix(c,haze(v/t),1.-exp(-k-k*k)); }\n`;

/* Met near erbij komt er een tweede, lichtere lucht voor een oog lager dan 600 meter: zelfde plaatje, zonder alles wat je pas van hoog ziet. near(true) kiest die. */
export function planet(root,u,{ glsl,soil,at:[lat,lon],night=0,near=false }) {
  const f=lat*Math.PI/180, l=lon*Math.PI/180, up=[Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)], east=[-Math.sin(l),Math.cos(l),0], south=[Math.sin(f)*Math.cos(l),Math.sin(f)*Math.sin(l),-Math.cos(f)];
  const full=`uniform sampler2D world; ${glsl}\n${soil}
    float veil(vec2 p){ float a=texture2D(grain,p).r*.55+texture2D(grain,p*2.7+.31).g*.28+texture2D(grain,p*7.1+.7).r*.17; return a; }
    vec3 heaven(vec3 d){ vec3 cam=(cameraPosition-origin)/unit, P=vec3(cam.x/R,1.+cam.y/R,cam.z/R); float C=max(cam.y,.3)/R*(2.+cam.y/R)+dot(cam.xz/R,cam.xz/R), q=C/(1.+sqrt(1.+C)), h=q*R, dip=sqrt(1.-1./((1.+q)*(1.+q))), e=dot(d,normalize(P))+dip, high=smoothstep(9e3,9e4,h), rise=smoothstep(3e3,2.6e4,h);
      vec3 c=heaven(d,max(e,0.)); c=mix(c,mix(haze(d),hex(22.,58.,138.),smoothstep(.0,.22,e)),rise*.75); float s=toward(d), disc=dot(d,SUN);
      // Stapelwolken aan de horizon en sluiers hogerop.
      vec2 cl=vec2(atan(d.x,-d.z)*1.1,e*3.2)+vec2(time*.0009,0.); float n=texture2D(grain,cl*vec2(.42,.9)+.13).r*.6+texture2D(grain,cl*vec2(1.3,2.2)+.4).g*.28+texture2D(grain,cl*vec2(3.7,5.1)).r*.12, lit=texture2D(grain,(cl+vec2(-.03,.05))*vec2(.42,.9)+.13).r;
      float k=smoothstep(.50,.60,n-.16*smoothstep(.16,.46,e))*smoothstep(.0,.05,e)*(1.-rise); c=mix(c,mix(hex(172.,190.,212.),hex(255.,252.,244.),smoothstep(.12,-.10,lit-n+.02)),k*.88);
      c+=hex(255.,236.,196.)*(pow(max(disc,0.),900.)*.8+pow(max(disc,0.),22.)*.10); c=mix(c,vec3(1.6),smoothstep(.99985,.99992,disc));
      #ifndef NEAR
      if (high>0.) { vec3 g=d*170., id=floor(g); float r=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5), star=step(.984,r)*smoothstep(.46,.05,length(fract(g)-.5))*(.35+.65*fract(r*77.));
        float b=dot(P,d), lo=(sqrt(max((1.+q)*(1.+q)-b*b,0.))-1.)*R/(2.2e4+.018*min(h,1.4e7)); lo=b>0.?min(h,1.4e7)/(2.2e4+.018*min(h,1.4e7))+b*14.:max(lo,0.); vec3 rim=hex(96.,168.,255.)*exp(-lo*.9)*.85+hex(214.,238.,255.)*exp(-lo*3.2)*.9; float day=.25+.75*smoothstep(-.35,.5,dot(normalize(P-d*b),SUN)); c=mix(c,hex(5.,9.,30.)+star*vec3(.9,.95,1.)+rim*day,high); }
      #endif
      float B=dot(P,d), D=B*B-C;
      if (B<0.&&D>0.) { float t=C/(-B+sqrt(D)); vec3 N=normalize(P+d*t); float far=t*R, graze=max(dot(N,-d),1e-3); vec2 p=cam.xz+d.xz*far; float px=far*fwidth(d.x)*1.2+far*2e-4, away=length(p);
        #ifdef NEAR
        vec3 g=soil(p,px/max(graze,.25));
        float dust=min(far,8000./max(graze,.012))/(12000.+5.5*h); g=mix(g,haze(d),1.-exp(-dust-dust*dust*dust)); c=g; }
        #else
        float globe=smoothstep(9e4,3.4e5,max(away,h*.7)*(N.y>0.?1.:9.)); vec3 g=globe<1.?soil(p,px/max(graze,.25)):vec3(0.);
        // Van hoog wordt het land een deken van velden, bossen en heuvels.
        float wide=smoothstep(2.0e3,2.4e4,h); if (globe<1.&&wide>0.) { vec4 a=texture2D(grain,p/9.1e4), b2=texture2D(grain,p/2.3e4+.3); g=mix(g,g*(.62+.76*a.r)*mix(vec3(1.),vec3(.80,.92,.84),smoothstep(.45,.65,b2.g)),wide); }
        float land=1.; if (globe>0.) { vec3 E=N.y*${vec(up)}+N.x*${vec(east)}+N.z*${vec(south)}; vec2 at=vec2(atan(E.y,E.x)/6.28318+.5,asin(clamp(E.z,-1.,1.))/3.14159+.5); vec2 w=at+(texture2D(grain,at*vec2(34.,17.)).rg-.5)*.0035*smoothstep(6e6,4e5,far); land=smoothstep(.42,.58,textureLod(world,w,0.).r);
          float lt=abs(E.z), r1=texture2D(grain,at*vec2(9.,5.)).r, r2=texture2D(grain,at*vec2(27.,15.)+.4).g; vec3 dry=mix(hex(206.,176.,118.),hex(182.,140.,88.),r2), lush=mix(hex(62.,104.,52.),hex(118.,142.,74.),r1*.7+r2*.5), tundra=hex(140.,142.,112.); float des=smoothstep(.16,.30,lt)*smoothstep(.60,.44,lt)*smoothstep(.40,.58,r1+.12*r2); vec3 soilg=mix(lush,dry,des); soilg=mix(soilg,tundra,smoothstep(.78,.90,lt)); soilg=mix(soilg,hex(240.,246.,250.),smoothstep(.90,.95,lt+.05*(r2-.5)));
          vec3 v=reflect(d,N), sea=mix(hex(12.,44.,104.),hex(30.,92.,150.),r1*.6+.2*graze); sea+=hex(255.,240.,210.)*pow(max(dot(v,SUN),0.),18.)*.35; sea=mix(sea,hex(226.,238.,246.),smoothstep(.955,.975,lt)); g=mix(g,mix(sea,soilg*(.8+.5*r2),land),globe); }
        float day=mix(1.,smoothstep(-.18,.42,dot(N,normalize(SUN+vec3(0.,0.,.55)))),smoothstep(2e6,8e6,h));
        // Wolken onder je: een laag met licht van de zon.
        float over=smoothstep(2600.,6500.,h); if (over>0.) { vec2 za=p/1.25e5+time*.00012, zb=N.xz*1.9+time*.00012, oa=SUN.xz*.006, ob=SUN.xz*.012; /* meng de wolken zelf, niet hun plek: dat rekt ze uit tot strepen */ float a=mix(veil(za),veil(zb),globe), a2=mix(veil(za+oa),veil(zb+ob),globe), flank=globe*smoothstep(.78,.50,N.y); if (flank>0.) { vec2 zf=N.xy*1.9+vec2(.37,.12)+time*.00012; a=mix(a,veil(zf),flank); a2=mix(a2,veil(zf+vec2(mix(oa.x,ob.x,globe),.010)),flank); } float cover=smoothstep(.50-cloudy,.62-cloudy,a); float under=mix(veil(za+oa*1.4),veil(zb+ob*1.4),globe); g*=1.-.38*smoothstep(.50,.62,under)*over*(1.-cover)*(1.-flank); vec3 white=mix(hex(160.,184.,214.),hex(255.,253.,248.),clamp(.62+(a-a2)*7.,0.,1.)); g=mix(g,white,cover*.93*over); }
        g*=mix(.035,1.,day); float dust=min(far,8000./max(graze,.012))/(12000.+5.5*min(h,4e4)); vec3 fog=mix(haze(d),hex(120.,176.,236.)*(.15+.95*day),high); g=mix(g,fog,(1.-exp(-dust-dust*dust*(1.-high)))*mix(1.,.62,high)); c=g; }
        #endif
      return c; }`, m=dome(root,full,{ ...u });
  if (near) { const low=dome(root,'\n#define NEAR\n'+full,{ ...u }); m.near=(k,on=true)=>{ low.visible=on&&k; m.visible=on&&!k; }; m.near(true); }
  return m;
}

/* ---------- wolken ---------- : geschilderde stapelwolken, wit van boven en blauwgrijs van onder. list: [x,y,z,breedte,tegel] in meters. */
let puffs;
function cumulus() {
  if (puffs) return puffs; const S=256, c=document.createElement('canvas'); c.width=S*4; c.height=S; const x=c.getContext('2d');
  for (let k=0; k<4; k++) { const L=[]; for (let i=0; i<150; i++) { const q=rnd(i*3+k*77), a=(rnd(i*5+k*13)-.5)*2, top=.40*Math.sqrt(1-a*a)*(.45+.55*Math.sin(a*3.4+k*2.1+1)**2), h=q**.8*top; L.push([S*(k+.5+a*.38),S*(.72-h*.9),S*(.045+.075*rnd(i*7+k)*(1-Math.abs(a)*.55)),h/Math.max(.05,top),h]); } L.sort((a,b)=>b[4]-a[4]);
    for (const [px,py,r,h,H] of L) { const g=x.createRadialGradient(px-r*.32,py-r*.42,r*.05,px,py,r), l=.45+.55*Math.min(1,h*.75+H*.7), t=[184+71*l,199+55*l,222+30*l].map(Math.round); g.addColorStop(0,`rgba(${t.map(v=>Math.min(255,v+22))},.95)`); g.addColorStop(.55,`rgba(${t},.72)`); g.addColorStop(1,`rgba(${t.map(v=>v-16)},0)`); x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,tau); x.fill(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return puffs=t;
}
export function clouds(root,u,glsl,list) {
  const g=new THREE.InstancedBufferGeometry(), p=new THREE.PlaneGeometry(1,1); g.index=p.index; g.attributes.position=p.attributes.position; g.attributes.uv=p.attributes.uv; const at=new Float32Array(list.length*4), k=new Float32Array(list.length); list.forEach((q,i)=>{ at.set(q.slice(0,4),i*4); k[i]=q[4]; }); g.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); g.setAttribute('tile',new THREE.InstancedBufferAttribute(k,1)); g.instanceCount=list.length;
  const show={ value:1 }, own={ hold:{ value:V() },span:{ value:0 },soft:{ value:0 } }, m=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,...own,show,puff:{ value:cumulus() } },
    vertexShader:`attribute vec4 at; attribute float tile; varying vec2 q; varying vec3 v; varying float a; uniform float show, span; uniform vec3 hold; ${glsl} void main(){ q=vec2((uv.x+tile)/4.,uv.y); vec3 cam=(cameraPosition-origin)/unit, p=at.xyz; p.x+=time*at.w*.0035;
      if (span>0.) p.xz=hold.xz+mod(p.xz-hold.xz+span*.5,span)-span*.5; vec3 f=normalize(cam-p), r=normalize(vec3(f.z,0.,-f.x)), up=normalize(cross(f,r)); float t=length(cam-p); a=smoothstep(at.w*.35,at.w*1.3,t)*show; if (span>0.) a*=smoothstep(span*.5,span*.36,length(p.xz-hold.xz)); v=p-cam; p+=(r*position.x+up*position.y*.9)*at.w; gl_Position=projectionMatrix*viewMatrix*vec4(p*unit+origin,1.); }`,
    fragmentShader:`varying vec2 q; varying vec3 v; varying float a; uniform sampler2D puff; uniform float soft; ${glsl} void main(){ vec4 c=texture2D(puff,q,soft); float k=c.a*a; if (k<.01) discard; vec3 col=c.rgb/max(c.a,.02)*min(1.,c.a*1.02); gl_FragColor=vec4(misty(c.rgb*1.02,v,max(0.,(cameraPosition.y-origin.y)/unit)),k);
      #include <colorspace_fragment>
    }` });
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=4; root.add(o); return { mesh:o,show,...own,see(n) { show.value=n; o.visible=n>.01; } };
}
