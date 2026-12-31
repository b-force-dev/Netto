// De glazen piramide bij avond, op ware verhouding. Je gok bepaalt in hoeveel ruiten het glas is verdeeld: vier reuzenruiten of een fijn web.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { join, noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { follow } from './diorama.js';
import { glide } from './flow.js';

const BASE=3.3, TOP=BASE*21.64/17.71, DEUR=.45, HOOG=.62;
/* Elke zijde is een driehoek met drie afstanden tot de randen (0..1). Lijnen langs de twee schuine randen geven ruiten,
   met een rij driehoeken aan de voet. Met 18 rijen zijn dat er 171 per zijde, precies zoals in Parijs. */
function sides() {
  const pos=[], bar=[], face=[], nor=[], P=[[-BASE,BASE],[BASE,BASE],[BASE,-BASE],[-BASE,-BASE]];
  for (let f=0; f<4; f++) {
    const [a,b]=[P[f],P[(f+1)%4]], n=new THREE.Vector3((a[0]+b[0])/2,BASE*BASE/TOP,(a[1]+b[1])/2).normalize();
    pos.push(a[0],0,a[1],b[0],0,b[1],0,TOP,0); bar.push(1,0,0,0,1,0,0,0,1);
    for (let i=0; i<3; i++) { face.push(f); nor.push(n.x,n.y,n.z); }
  }
  const g=new THREE.BufferGeometry();
  for (const [name,list,size] of [['position',pos,3],['normal',nor,3],['bar',bar,3],['face',face,1]]) g.setAttribute(name,new THREE.Float32BufferAttribute(list,size));
  return g;
}
const glass=(uniforms,mirrored)=>new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms,
  vertexShader:'attribute vec3 bar; attribute float face; varying vec3 vB,vW,vN; varying float vF; void main(){ vB=bar; vF=face; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader:`
    #define BASE ${BASE.toFixed(4)}
    #define TOP ${TOP.toFixed(4)}
    #define DEUR ${DEUR.toFixed(4)}
    #define HOOG ${HOOG.toFixed(4)}
    varying vec3 vB,vW,vN; varying float vF; uniform float rows,gone,time,lit; uniform vec3 night;
    float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    void main(){
      vec3 bar=vB; ${mirrored?'bar.xy+=vec2(1.,-1.)*.006*sin(vW.y*9.+time*1.6)*(1.+vB.z);':''}
      vec2 g=bar.xy*rows, id=floor(g), f=fract(g); float size=1./rows, px=fwidth(vB.x)+fwidth(vB.y)*.0+1e-5;
      // Achter de ingang zit geen glas: bij 18 rijen zijn dat de elf ruiten die in Parijs ook ontbreken. Bij een gok vallen de overtollige ruiten achter weg.
      float down=id.x+id.y;
      if(vF<.5&&abs(vB.x-vB.y)*BASE<DEUR&&vB.z*TOP<HOOG) discard;
      if(gone>0.&&vF>1.5&&(down*(down+1.)*.5+id.x)*2.+(vF-2.)<gone) discard;
      vec2 q=min(f,1.-f)*size; float d=min(q.x,q.y), w=.0021+.0012*(1.-smoothstep(3.,12.,rows)), steel=(1.-smoothstep(w,w+px*1.2,d))*lit;
      steel*=mix(.36,1.,smoothstep(1.6,5.,size/px)); float edge=1.-smoothstep(.006,.006+px,min(vB.x,min(vB.y,vB.z)));
      vec3 eye=normalize(cameraPosition-vW); float own=h(vec3(id,vF+3.))*lit*smoothstep(1.2,4.,size/px);
      vec3 n=normalize(vN+vec3(h(vec3(id,1.))-.5,h(vec3(id,2.))-.5,h(vec3(id,4.))-.5)*.11*lit), r=reflect(-eye,n); if(dot(vN,eye)<0.) r.y=-r.y;
      float fres=.12+.88*pow(1.-abs(dot(normalize(vN),eye)),3.);
      vec3 sky=mix(vec3(.95,.48,.36),mix(vec3(.42,.3,.62),vec3(.1,.16,.46),smoothstep(.1,.75,r.y)),smoothstep(-.12,.28,r.y));
      float glow=exp(-pow(length(vec2(vB.x-vB.y,(vB.z-.06)*1.55)),2.)*2.3); vec3 warm=mix(vec3(1.,.5,.16),vec3(1.,.8,.44),glow);
      float a=.42+.3*fres+.3*glow*(.6+.4*own); vec3 c=sky*(.3+.75*fres)*(.72+.56*own)+warm*glow*(.5+.62*own);
      vec3 metal=mix(vec3(.44,.5,.72),vec3(1.,.86,.62),glow*.85); c=mix(c,metal,max(steel*.92,edge)); a=max(a,max(steel*.95,edge));
      ${mirrored?'vec3 at=mix(cameraPosition,vW,(cameraPosition.y+2.35)/(cameraPosition.y-vW.y)); c=mix(c*vec3(.62,.72,.95),night,.18); a*=.95*(1.-smoothstep(6.2,6.9,at.z));':''}
      gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`,
});
// Het paleis erachter: arcades, hoge ramen, leien daken en een middenpaviljoen. Aan de zijkanten lost het op in de avond.
function palace(sky) {
  const g=bake((g,{ box,disc,plate,ball })=>{
    const stone='#5a5588', pale='#7a719f', slate='#2f376f', dark='#28285c', lamp='#ffc46b';
    const wing=(x0,x1,h,z,bays,roof)=>{
      const w=x1-x0, m=(x0+x1)/2, step=w/bays; box(g,stone,m,h/2,z,w,h,.6); for (const y of [.42,.9]) box(g,pale,m,h*y,z+.32,w+.04,.07,.1); box(g,pale,m,h,z+.32,w+.1,.1,.14);
      const s=new THREE.Shape([[-w/2,0],[-w/2+roof*.32,roof],[w/2-roof*.32,roof],[w/2,0]].map(p=>new THREE.Vector2(...p))), r=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{ depth:.5,bevelEnabled:false }),new THREE.MeshBasicMaterial({ color:slate })); r.position.set(m,h+.03,z-.25); g.add(r);
      for (let i=0; i<bays; i++) {
        const x=x0+(i+.5)*step, on=k=>rnd(i*7+k*31+x0*13)>.42?lamp:dark;
        box(g,on(1),x,h*.17,z+.305,step*.42,h*.28,.03); disc(g,on(1),x,h*.31,z+.305,step*.21,.03,step*.21,14).rotation.x=Math.PI/2;
        box(g,on(2),x,h*.63,z+.305,step*.36,h*.28,.03); plate(g,pale,[[x-step*.26,h*.8],[x+step*.26,h*.8],[x,h*.855]],.05,.004).position.z=z+.33;
        box(g,pale,x-step/2,h*.46,z+.32,step*.12,h*.9,.07); if (roof>.6) { box(g,pale,x,h+roof*.32,z+.26,step*.3,roof*.4,.12); box(g,on(3),x,h+roof*.3,z+.33,step*.17,roof*.27,.02); }
      }
    };
    wing(-13,-1.75,1.95,-6.6,19,.62); wing(1.75,13,1.95,-6.6,19,.62); wing(-1.75,1.75,2.75,-6.35,5,1.5); wing(-9.2,-7.0,2.35,-6.4,3,1.15); wing(7.0,9.2,2.35,-6.4,3,1.15);
  });
  const p=g.attributes.position, k=g.attributes.color, c=new THREE.Color();
  for (let i=0; i<p.count; i++) { const far=Math.min(1,Math.max(0,(Math.abs(p.getX(i))-3.5)/8)); c.setRGB(k.getX(i),k.getY(i),k.getZ(i)); const bright=c.r>.6; c.lerp(sky,Math.min(1,(bright?.12:.34)+far)); k.setXYZ(i,c.r,c.g,c.b); }
  return g;
}
const portal=()=>bake((g,{ box })=>{
  // Slank stalen portaal met een plat dak en glazen deuren.
  const steel='#c7cff0', d=DEUR, h=HOOG;
  for (const s of [-1,1]) { for (const z of [.36,0,-.36]) box(g,steel,s*d,h/2,z,.026,h,.026); box(g,s<0?'#7d6f9e':'#a8855f',s*d,h/2,0,.01,h,.72); }
  box(g,steel,0,h,0,d*2+.09,.028,.8); box(g,'#8088bd',0,h+.016,0,d*2+.06,.012,.77); box(g,'#ffd48a',0,h/2,-.33,d*2-.03,h-.02,.02);
  for (const x of [-1,-.5,0,.5,1]) box(g,steel,x*d,h*.42,.35,.016,h*.84,.016); for (const y of [.015,h*.84]) box(g,steel,0,y,.35,d*2,.02,.022);
});

// Meer dan veertig rijen lopen steeds langzamer op, anders zie je de ruiten niet meer.
const LIMIT=40, fine=k=>k<=LIMIT?k:LIMIT+Math.round(40*(k-LIMIT)/(k-LIMIT+120));

let shapes;
export function louvre(root,kit) {
  const night=root.parent.background.clone(); shapes??={ sides:sides(),portal:portal(),palace:palace(night) };
  mood(root,{ sky:1.3,key:.9,rim:1.2,skyColor:'#9fb0ff',groundColor:'#5b4a8c',keyColor:'#ffd2a8',rimColor:'#8fa4ff' });
  const { group,mesh }=kit, all=group(root,0,-2.35,0), glow=farGlow(root), turn=group(all), fresh=()=>({ rows:{ value:1 },gone:{ value:0 },time:{ value:0 },lit:{ value:0 },night:{ value:night } }), own=fresh();
  mesh(all,shapes.palace,new THREE.MeshBasicMaterial({ vertexColors:true }),-1.15,0,0);
  const soft=(x,y,z,w,h,color,o)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,opacity:o,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); all.add(m); return m; };
  soft(0,.6,-7.6,26,9,'#ff7d5a',.5).renderOrder=-2;
  // Spiegelbeeld in het water: dezelfde piramide op zijn kop, met een plein eroverheen.
  const twin=group(turn); twin.scale.y=-1; const below=mesh(twin,shapes.sides,glass(own,true)); below.renderOrder=0;
  const square=mesh(all,new THREE.PlaneGeometry(40,24).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ time:own.time,night:{ value:night } },
    vertexShader:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 w; uniform float time; uniform vec3 night;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p=w.xz; float ax=abs(p.x), B=${BASE.toFixed(2)};
        // Twee driehoekige bekkens voor de piramide, met een pad naar de ingang ertussen.
        float in1=min(min(p.y-(B+.12),ax-.85),(B+3.15-p.y)-.62*(ax-.85)); float far=max(ax-6.4,0.); in1-=far; float pool=smoothstep(-.01,.03,in1), rim=smoothstep(-.1,-.07,in1)*(1.-pool);
        vec2 cell=p*2.1; vec2 t=abs(fract(cell)-.5), fw=fwidth(cell); float seam=max(smoothstep(.5-.03-fw.x,.5-.02,t.x),smoothstep(.5-.03-fw.y,.5-.02,t.y))*clamp(1.4-2.*max(fw.x,fw.y),0.,1.);
        vec3 stone=mix(vec3(.105,.1,.27),vec3(.16,.14,.33),h(floor(cell)))*(1.-.3*seam); float near=max(0.,max(ax,abs(p.y))-B); stone+=vec3(1.,.5,.2)*.3*exp(-near*1.05); stone+=vec3(1.,.55,.25)*.2*exp(-pow(ax/.8,2.))*smoothstep(9.,3.,p.y)*step(B,p.y);
        float wave=n(p*vec2(1.6,5.)+vec2(time*.12,time*.35)); vec3 water=mix(vec3(.03,.045,.2),vec3(.5,.26,.34),.35*smoothstep(.3,.9,wave)*exp(-near*.35)); water+=vec3(1.,.72,.4)*smoothstep(.83,.95,wave)*.3*exp(-near*.7);
        vec3 c=mix(stone,water,pool); c=mix(c,vec3(.3,.28,.52)+vec3(.45,.22,.06)*exp(-near),rim); float a=mix(1.,.36,pool);
        float fade=1.-smoothstep(.45,1.,length(p/vec2(12.5,8.6)));
        gl_FragColor=vec4(mix(night,c,fade),mix(1.,a,1.)*smoothstep(0.,.25,fade+ .0));
        #include <colorspace_fragment>
      }` }));
  square.renderOrder=1;
  soft(0,.75,0,5.6,3.4,'#ffb055',.75).renderOrder=2;
  const pyramid=mesh(turn,shapes.sides,glass(own,false)); pyramid.renderOrder=3; const door=mesh(turn,shapes.portal,new THREE.MeshBasicMaterial({ vertexColors:true }),0,0,BASE-.31); door.renderOrder=4;
  const walk=follow(7); let n=0, truth=false, first=true;
  return {
    height:7.1,width:8.8,dir:[2.5,1.0,10],look:[0,-.4,.5],halo:'#ff8f6b',
    set(v,real) { n=v; truth=real; walk.set(v); },
    update(t,dt) {
      glow(); own.time.value=t; const k=first?1:glide(dt,6); first=false; own.lit.value+=((n?1:0)-own.lit.value)*k;
      const now=Math.max(1,Math.round(walk.step(dt))), rows=n?fine(Math.ceil((Math.sqrt(1+2*now)-1)/2-1e-9)):Math.max(1,own.rows.value); own.rows.value=Math.max(1,rows);
      const extra=2*rows*(rows+1)-now; own.gone.value=n&&!truth&&rows<=LIMIT?extra:0;
    },
  };
}
