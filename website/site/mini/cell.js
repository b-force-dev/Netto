// Een kale cel op een eiland: laag zonlicht door de tralies, een opgerolde slaapmat, en per jaar een streep in de verf.
import * as THREE from 'three';
import { Clay, join, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V } from '../worlds.js';
import { mood, follow } from './growth.js';
import { tamed } from './flow.js';

const W=3.55, H=5.1, D=3.7, T=.42, DADO=4.22; // halve breedte, hoogte, diepte, muurdikte, hoogte van de donkere verf
const WIN={x:-1.42,y:3.72,w:1.62,h:1.62};
// Licht valt van buiten naar binnen: per eenheid naar voren zoveel naar rechts en omlaag.
const RAY=V(.78,-1.42,1);

/* Muur of vloer met verf, vlekken en het lichtvlak van het raam. De schaduw van de tralies komt uit de som zelf. */
function plaster(kind, extra='') {
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.93});
  m.onBeforeCompile=sh=>{
    sh.uniforms.count=m.userData.count; sh.uniforms.grid=m.userData.grid; sh.uniforms.area=m.userData.area;
    sh.vertexShader='varying vec3 vP;varying vec3 vN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;');
    sh.fragmentShader=`varying vec3 vP;varying vec3 vN;uniform float count;uniform vec2 grid;uniform vec4 area;float relief;
      float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float h1(float i){return fract(sin(i*48.15+1.62)*4781.39);}
      float stroke(vec2 p,vec2 a,vec2 b,float w,float aa){vec2 d=b-a;float k=clamp(dot(p-a,d)/dot(d,d),0.,1.);float r=length(p-a-d*k);w*=1.-.55*k*k;return 1.-smoothstep(w-aa,w+aa,r);}
      float scratch(vec2 at){ // vier krassen en een schuine vijfde per groepje
        vec2 v=vec2(at.x-area.x,area.y-at.y)/area.zw; if(count<.5||v.x<0.||v.y<0.||v.x>=1.||v.y>=1.)return 0.;
        vec2 g=v*grid,cell=floor(g),p=fract(g); float id=cell.y*grid.x+cell.x,left=count-id*5.,aa=clamp(.6*length(fwidth(at))*grid.x/area.z,.008,.2),ink=0.;
        if(left<.5)return 0.;
        p.y+=.05*(h1(id)-.5);
        for(int i=0;i<4;i++){float k=float(i),j=h1(id*8.+k);if(left>k+.5)ink=max(ink,stroke(p,vec2(.2+.18*k+.05*j,.13+.07*j),vec2(.175+.18*k,.83+.06*h1(k+id)),.026,aa));}
        if(left>4.5)ink=max(ink,stroke(p,vec2(.06,.72),vec2(.9,.25),.028,aa));
        return mix(ink,.45,smoothstep(.09,.2,aa));
      }
      float gleam(vec3 p){ // terug langs de zonnestraal naar het raam
        float s=p.z+${D.toFixed(2)}+${T.toFixed(2)}; vec2 q=p.xy-vec2(${RAY.x},${RAY.y})*s-vec2(${WIN.x},${WIN.y}); float soft=.03+.035*s;
        vec2 e=vec2(${(WIN.w/2).toFixed(3)},${(WIN.h/2).toFixed(3)}); vec2 k=smoothstep(-soft,soft,e-abs(q)); float bars=1.;
        float u=q.x/${(WIN.w/5).toFixed(3)}; bars*=mix(1.,smoothstep(.13-soft*.7,.13+soft*1.6,abs(fract(u)-.5)*1.),1.); bars*=smoothstep(.03-soft*.3,.03+soft,abs(q.y-.02));
        return k.x*k.y*bars;
      }
      `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float a=ns(vP*1.3+3.),b=ns(vP*5.),c=ns(vP*23.);
        ${kind==='floor'?`vec3 paint=mix(vec3(.12,.125,.16),vec3(.2,.2,.24),a*.7+b*.3); paint*=.86+.26*c; relief=c*.012+b*.02;`
        :`float edge=vP.y-(${DADO.toFixed(2)}+.03*(ns(vec3(vP.x*2.,0.,vP.z*2.))-.5));
          vec3 up=mix(vec3(.70,.63,.49),vec3(.83,.77,.64),a*.6+b*.4), low=mix(vec3(.115,.26,.235),vec3(.165,.345,.30),a*.6+b*.4);
          vec3 paint=mix(low,up,smoothstep(-.012,.012,edge)); relief=b*.02+c*.006+.012*smoothstep(-.02,.02,-edge);
          // Afgebladderde plekken en vocht bij de vloer.
          float chip=smoothstep(.70,.80,ns(vP*2.1+vec3(9.,2.,4.))*.62+ns(vP*9.)*.38+.16*smoothstep(1.1,0.,vP.y)-.03); paint=mix(paint,mix(vec3(.66,.61,.51),paint,.25),chip);
          paint*=1.-.3*smoothstep(.9,0.,vP.y)*(.5+.5*a);
          ${extra}`}
        diffuseColor.rgb=paint; float sun=gleam(vP)*step(-${(D-.05).toFixed(2)},vP.z);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        { vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2); normal=normalize(abs(det)*normal+g*.8); }`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.63,.27)*sun*2.1;');
  };
  m.userData={count:{value:0},grid:{value:new THREE.Vector2(1,1)},area:{value:new THREE.Vector4(0,0,1,1)}};
  m.customProgramCacheKey=()=>'cel'+kind+extra.length;
  return m;
}

// Uitzicht: zee bij zonsopgang met de Tafelberg aan de overkant.
function view(parent,kit) {
  const m=new THREE.ShaderMaterial({uniforms:{t:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float t;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,1.)),h(vec2(i+1.,1.)),f);}
      void main(){ vec2 p=v; float hor=.36;
        vec3 c=mix(vec3(1.,.66,.34),vec3(.98,.80,.55),smoothstep(hor,.62,p.y)); c=mix(c,vec3(.55,.70,.80),smoothstep(.58,1.05,p.y));
        float sun=length((p-vec2(.70,.56))*vec2(1.,.94)); c+=vec3(1.,.72,.35)*(.55*exp(-sun*7.)); c=mix(c,vec3(1.,.96,.80),1.-smoothstep(.062,.068,sun));
        // Plat bovenvlak, links Duivelspiek, rechts de lage Leeuwenkop.
        float x=p.x, top=hor+.165*smoothstep(.20,.30,x)*(1.-smoothstep(.56,.66,x))+.006*n(x*60.);
        top=max(top,hor+.145*max(0.,1.-abs(x-.14)/.13)); top=max(top,hor+.085*max(0.,1.-abs(x-.80)/.10)); top=max(top,hor+.03*smoothstep(0.,.05,x)*(1.-smoothstep(.86,1.,x)));
        c=mix(c,mix(vec3(.30,.30,.47),vec3(.42,.38,.52),smoothstep(hor,hor+.17,p.y)),step(p.y,top)*step(hor,p.y));
        if(p.y<hor){ float d=(hor-p.y)/hor; vec3 sea=mix(vec3(.62,.52,.50),vec3(.07,.22,.34),smoothstep(0.,.75,d)); float row=floor(pow(d,.6)*26.); float w=n(p.x*(9.-4.*d)+row*7.3+t*.25*(mod(row,2.)-.5)); sea+=vec3(.10,.12,.13)*smoothstep(.62,.9,w);
          float lane=exp(-pow((p.x-.70)/(.035+.13*d),2.)); sea=mix(sea,vec3(1.,.82,.5),lane*smoothstep(.35,.7,w)*.95); c=sea; }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  kit.mesh(parent,new THREE.PlaneGeometry(2.9,2.3),m,WIN.x-.2,WIN.y+.06,-D-T-.6);
  return m.uniforms.t;
}

const things=()=>bake((g,{box,disc,rod,curve,lathe,group})=>{
  // Houten krukje met een blikken bord, een mok en een lepel.
  const stool=group(g,-2.35,0,-2.55); stool.rotation.y=.35;
  box(stool,'#9a6a40',0,.98,0,1.12,.1,.82,.04); for (const x of [-1,1]) for (const z of [-1,1]) rod(stool,'#7f5433',[x*.38,.95,z*.26],[x*.46,0,z*.32],.05); box(stool,'#7f5433',0,.42,0,.8,.07,.06,.02);
  lathe(stool,'#e8ecec',[[0,1.045],[.2,1.045],[.3,1.1],[.31,1.11],[.29,1.115],[.19,1.065],[0,1.062]],36).position.set(-.16,0,.04); lathe(stool,'#2b4f8c',[[.3,1.1],[.315,1.112],[.295,1.12]],36).position.set(-.16,0,.04);
  lathe(stool,'#e8ecec',[[0,1.04],[.125,1.04],[.135,1.06],[.135,1.31],[.12,1.31],[.12,1.07],[0,1.07]],28).position.set(.33,0,-.08); lathe(stool,'#2b4f8c',[[.119,1.3],[.128,1.325],[.139,1.3]],28).position.set(.33,0,-.08);
  curve(stool,'#e8ecec',[[.46,1.25,-.08],[.55,1.23,-.08],[.55,1.12,-.08],[.46,1.1,-.08]],.018);
});
// De slaapmat en de grijze dekens, strak opgerold en gevouwen zoals het moest.
function bedding() {
  const c=new Clay('#8d8a86',.03); 
  for (let i=0; i<3; i++) c.slab([1.75+.03*(i%2),.11+.2*i,-2.55],[2.1-.05*i,.19,1.15],.09,{c:['#77767c','#8b8a8f','#6d6c74'][i],k:.012});
  c.rough((x,y,z)=>.03*(noise(x*3,y*5,z*3)-.5)+.012*Math.sin(x*4+z*2+y*9)).paint([1.05,.3,-2.55],[.09,.5,.9],'#c9b9a2',{soft:.12,power:.85}).paint([2.45,.3,-2.55],[.09,.5,.9],'#c9b9a2',{soft:.12,power:.85});
  const list=[[c.build({cell:.05,box:[.55,-.02,-3.3,2.95,.8,-1.85],floor:0,shade:.7})]];
  // Rol van sisal: een spiraal in doorsnede.
  const roll=new Clay('#c9a469',.02); roll.limb([.98,.9,-2.55],[2.5,.9,-2.5],.27,.27).rough((x,y,z)=>{ const a=Math.atan2(y-.9,z+2.53), r=Math.hypot(y-.9,z+2.53); return x<.8||x>2.68?.018*Math.sin((r*30-a)):.009*Math.sin(a*18); });
  for (const x of [1.25,2.22]) list.push([new THREE.TorusGeometry(.285,.018,8,40).rotateY(Math.PI/2).translate(x,.9,-2.53),'#7a4a2c']);
  list.push([roll.build({cell:.035,box:[.55,.5,-2.95,2.95,1.3,-2.1],shade:.6})]);
  return join(list);
}

let shapes;
export function prison(root,kit) {
  shapes ??= { things:things(), bedding:bedding() };
  const { group,mesh,box,rod,solid }=kit;
  mood(root,{sky:1.45,key:1.6,rim:.35,skyColor:'#aebcf0',groundColor:'#51507a',keyColor:'#ffe3bd',rimColor:'#8fa2ff',from:[4,6,8]});
  const room=group(root,0,-H/2+.05,D/2-.2), wall=plaster('wall','{ float s=scratch(vP.xy); if(abs(vN.z)>.9){ paint=mix(paint,vec3(.93,.89,.78),s*.96); relief-=s*.011*smoothstep(.12,.5,area.z/grid.x); } }'), floor=plaster('floor');
  // Achterwand met een echt gat, zodat de dikte van de muur te zien is.
  const outline=new THREE.Shape(), x0=-W-T, x1=W; outline.moveTo(x0,0).lineTo(x1,0).lineTo(x1,H).lineTo(x0,H).lineTo(x0,0);
  const hole=new THREE.Path(), a=WIN.x-WIN.w/2,b=WIN.x+WIN.w/2,c=WIN.y-WIN.h/2,d=WIN.y+WIN.h/2; hole.moveTo(a,c).lineTo(a,d).lineTo(b,d).lineTo(b,c).lineTo(a,c); outline.holes.push(hole);
  mesh(room,new THREE.ExtrudeGeometry(outline,{depth:T,bevelEnabled:false}).translate(0,0,-D-T),wall);
  mesh(room,new THREE.BoxGeometry(T,H,D,1,1,1).translate(-W-T/2,H/2,-D/2),wall);
  mesh(room,new THREE.BoxGeometry(2*W+T,.34,D+T).translate(-T/2,-.17,-D/2-T/2),floor);
  // Afgewerkte snijranden: bovenop de muren en voorlangs.
  const rim='#e9e2d2'; box(room,rim,-T/2,H+.04,-D-T/2,2*W+T+.06,.1,T+.06,.03); box(room,rim,-W-T/2,H+.04,-D/2+.0,T+.06,.1,D+.06,.03); box(room,rim,-W-T/2,H/2,.03,T+.02,H,.07,.02); box(room,rim,W+.03,H/2,-D-T/2,.07,H,T+.02,.02);
  const time=view(room,kit);
  const iron=new THREE.MeshStandardMaterial({color:'#262a3a',roughness:.45,metalness:.35}), bars=group(room);
  for (let i=0; i<5; i++) rod(bars,iron,[a+WIN.w*(i+.5)/5,c-.05,-D-.2],[a+WIN.w*(i+.5)/5,d+.05,-D-.2],.052);
  rod(bars,iron,[a-.02,WIN.y+.02,-D-.2],[b+.02,WIN.y+.02,-D-.2],.036);
  mesh(room,shapes.things,matte()); mesh(room,shapes.bedding,matte({roughness:.95}));
  blot(room,1.45,.8,'#0b0a1c',.7,.012).position.set(1.75,.012,-2.5); blot(room,.8,.6,'#0b0a1c',.6,.012).position.set(-2.35,.012,-2.52);
  blot(room,W*1.3,.5,'#0b0a1c',.55,.008).position.set(0,.008,-D+.1);
  // Het licht zelf: tussen elke twee tralies een baan van stof in de zon.
  const dust=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{t:time},
    vertexShader:'attribute vec2 way;varying vec2 v;varying vec3 q;void main(){v=way;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;varying vec3 q;uniform float t;void main(){ float a=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x)*(1.-.62*v.y)*smoothstep(.0,.42,v.y); a*=.86+.14*sin(q.x*3.+q.z*2.-t*.3)*sin(q.y*2.3+t*.21); gl_FragColor=vec4(vec3(1.,.66,.34)*a*.105,1.); }`});
  const pos=[],way=[],idx=[], z0=-D-T+.3;
  for (let i=0; i<25; i++) { const x=a+WIN.w*(Math.floor(i/5)+.22+.14*(i%5))/5; for (const [y,k] of [[c,0],[d,1]]) { const s=y/-RAY.y; pos.push(x,y,z0, x+RAY.x*s,0,z0+s); way.push(k,0,k,1); } const p=i*4; idx.push(p,p+1,p+2,p+1,p+3,p+2); }
  const sheet=new THREE.BufferGeometry(); sheet.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); sheet.setAttribute('way',new THREE.Float32BufferAttribute(way,2)); sheet.setIndex(idx); mesh(room,sheet,dust).renderOrder=4;
  const walk=follow(7); let seen=-1;
  return {
    width:9.1,height:6.6,dir:[2.6,2.1,10],look:[-.28,-.05,0],halo:'#5b6bd8',
    set(n) { walk.set(n); },
    update(t,dt) {
      time.value=t; const n=Math.round(tamed(walk.step(dt),5000,9000)); if (n===seen) return; seen=n;
      // Eerst een paar flinke krassen naast het raam, daarna steeds kleiner tot de hele wand vol staat.
      const groups=Math.max(1,Math.ceil(n/5)), u=wall.userData, big=n>400, area=big?[-W+.1,DADO-.06,2*W-.2,DADO-1.2]:[-.3,DADO-.12,W+.1,2.72];
      const [x,y,w,h]=area; let cell=1.22; while (Math.floor(w/cell)*Math.floor(h/(cell*.92))<groups) cell*=.975;
      const cols=Math.floor(w/cell), rows=Math.ceil(groups/cols);
      u.count.value=n; u.grid.value.set(cols,rows); u.area.value.set(x,y,cols*cell,rows*cell*.92);
    },
  };
}
