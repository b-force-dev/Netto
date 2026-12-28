import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';

// Een eigen roadster van kleine bouwstenen, met noppen op de onbedekte vlakken.
function chassis(){
  return bake((parent,{group,box,disc,plate})=>{
    const red='#e9382c',dark='#a51c27',blue='#16304b',glass='#39618b',gold='#ffbb21',black='#121932';
    function brick(color,x,y,z,n,m,pegs=false,h=.247){
      const size=.293;
      const body=group(parent,x,y,z);
      box(body,color,0,0,0,n*size-.011,h-.007,m*size-.011,.021);
      if(pegs){
        for(let i=0;i<n;i++)for(let j=0;j<m;j++){
          disc(body,color,(i-(n-1)/2)*size,h/2+.011,(j-(m-1)/2)*size,.089,.073,.089,12);
        }
      }
      return body;
    }
    brick(black,0,-.339,0,19,6);
    brick(dark,0,-.115,0,19,6);
    for(const s of [-1,1]){
      const z=s*.879;
      brick(black,0,-.42,z,7,2);
      brick(dark,0,-.206,z,7,2);
      brick(red,0,.033,z,7,2);
      brick(gold,-.219,.227,z,5,2,false,.119);
      brick(red,.807,.259,z,2,2);
      brick(red,-.879,.344,z,1,2);
      brick(red,-1.774,.472,z,5,2,true);
      brick(red,1.774,.472,z,5,2,true);
      brick(red,.014,.477,z,7,2,true);
      for(const x of [-2.64,2.64])brick(red,x,-.007,z,2,2,true,.553);
      brick(dark,-2.698,.327,z,2,2,false,.142);
      brick(red,2.64,.315,z,2,2,true,.131);
      brick(black,-2.497,.686,s*.779,1,1,false,.669);
      brick(black,-2.58,1.001,s*1.078,2,1,true,.321);
      brick(red,.513,.753,s*1.23,1,1,true);
      brick(black,.491,.604,s*1.151,1,1,false,.106);
      for(const x of [-.786,-.555,-.325]){
        box(parent,black,x,.014,s*1.175,.113,.336,.048,.015).rotation.z=-.27;
      }
    }
    brick(red,-1.978,.238,0,6,4,true,.29);
    brick(black,-1.956,.389,0,3,3,false,.208);
    for(let i=0;i<5;i++)brick(glass,-2.344+i*.19,.539,0,1,3,false,.061);
    brick(black,-2.58,.947,0,2,7,true,.175);
    brick(red,.973,.35,0,12,4,true,.37);
    for(const s of [-1,1])brick(gold,1.813,.557,s*.306,6,1,true,.091);
    const cab=group(parent,-.151,.552,0);
    const roof=plate(cab,blue,[[-1.435,0],[-.921,.666],[.32,.666],[1.235,0]],1.613,.052);
    shine(roof,.59);
    for(const s of [-1,1]){
      const pane=plate(cab,glass,[[-1.269,.051],[-.858,.574],[.263,.574],[.986,.051]],.035,.013);
      pane.position.z=s*.853;
      box(cab,black,-.457,.308,.88*s,.119,.586,.071,.016);
      box(cab,red,-.988,.292,.881*s,.121,.792,.066,.014).rotation.z=-.573;
      box(cab,'#8dc2df',.995,.268,.839*s,.032,.529,.042).rotation.z=.933;
    }
    box(cab,'#80b4d7',.852,.351,0,.029,.868,1.49,.018).rotation.z=.937;
    brick(red,-.384,1.288,0,5,6,true,.161);
    brick(black,2.861,-.157,0,1,7,false,.378);
    brick(black,2.727,-.409,0,2,8,false,.177);
    for(const s of [-1,1]){
      brick(gold,2.991,-.372,s*.784,1,2,false,.064);
      brick('#ffefd2',2.971,.216,s*.749,1,2,false,.169);
      brick('#fc8e3b',2.971,.226,s*1.059,1,1,false,.161);
    }
    for(let i=0;i<3;i++)box(parent,glass,3.027,-.241+i*.103,0,.038,.023,.872);
  });
}

function wheel(){
  return bake((hub,{disc,ring,box})=>{
    const face=(c,z,r,d)=>disc(hub,c,0,0,z,r,d,r,40).rotation.x=Math.PI/2;
    face('#11182b',0,.606,.571);
    for(const z of [-.194,0,.194])ring(hub,'#1c2433',0,0,z,.554,.078);
    ring(hub,'#28324c',0,0,.258,.482,.096);
    face('#263658',.332,.435,.048);
    ring(hub,'#b3c9de',0,0,.362,.383,.044);
    for(let i=0;i<6;i++){
      const a=i/6*tau;
      box(hub,'#e1e9f4',Math.sin(a)*.223,Math.cos(a)*.223,.366,.081,.31,.05,.024).rotation.z=-a-.14;
    }
    face('#112340',.396,.152,.066);
    face('#ffc42e',.441,.086,.049);
  });
}

// Op de voorkant van de baan staat één streep per km/u, met iedere tiende langer.
function speedTicks(strip,kit) {
  const panel=document.createElement('canvas');
  panel.width=1536;panel.height=112;
  const x=panel.getContext('2d');
  const label=new THREE.CanvasTexture(panel);label.colorSpace=THREE.SRGBColorSpace;
  const ticks=kit.mesh(strip,new THREE.PlaneGeometry(7.84,.566),new THREE.MeshBasicMaterial({map:label}),0,-.364,1.926);
  return n=>{
    ticks.visible=!!n;
    if(!n)return;
    x.fillStyle='#192443';x.fillRect(0,0,1536,112);
    const step=Math.min(71,1500/n),gap=(1536-step*n)*.5;
    // Zodra de spaties smaller worden dan een pixel, blijft de lichtband egaal.
    if(step<1.5){
      x.fillStyle='#ffc347';x.fillRect(18,34,1500,43);
    }else{
      for(let i=0;i<n;i++){
        const major=(i+1)%10===0;
        x.fillStyle=major?'#ffd052':i%10<5?'#bce3ff':'#55b6fd';
        x.fillRect(gap+step*(i+.22),major?7:29,step*.56,major?98:56);
      }
    }
    label.needsUpdate=true;
  };
}

export function roadster(root,kit) {
  const {group,mesh,box,solid}=kit;
  const body=group(root,0,.32,0);
  mesh(body,chassis(),matte());
  const hubs=[],w=wheel(),tyre=matte();
  for(const s of [-1,1])for(const x of [-1.76,1.76]){
    const hub=mesh(body,w,tyre,x,-.346,s*1.013);
    hub.rotation.y=s<0?Math.PI:0;
    hubs.push([hub,s]);
  }
  const route=group(root,0,-.677,0),base=group(route);
  box(base,'#1c2a45',0,-.345,0,8.27,.727,3.825,.123);
  box(base,'#445672',0,-.061,0,8.323,.18,3.885,.074);
  for(const side of [-1,1])box(base,'#e6edfe',0,.028,side*1.823,8.226,.022,.038);
  solid(base);
  const stripes=[];
  const blur=new THREE.MeshBasicMaterial({color:'#fff3df',transparent:true,opacity:0,depthWrite:false});
  for(const side of [-1,1]){
    const strip=mesh(route,new THREE.PlaneGeometry(8.244,.113),new THREE.MeshBasicMaterial({color:'#fff3df',transparent:true,opacity:.923}));
    strip.rotation.x=-Math.PI/2;
    strip.position.set(0,.039,side*1.637);
    const band=mesh(route,strip.geometry,blur,0,.041,side*1.637);
    band.rotation.x=-Math.PI/2;
    stripes.push(strip);
  }
  // Wegmarkeringen op tien meter van elkaar. Eén wereld-eenheid stelt hier één meter voor.
  const tile=document.createElement('canvas');tile.width=256;tile.height=4;
  const x=tile.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,76,4);
  const lane=new THREE.CanvasTexture(tile);
  lane.wrapS=THREE.RepeatWrapping;lane.repeat.x=.8244;
  stripes.forEach(s=>s.material.map=lane);
  blot(route,3.815,1.983,'#09162d',.87,.039);
  const read=speedTicks(route,kit);
  const spin=new THREE.MeshBasicMaterial({color:'#74859b',transparent:true,opacity:0,depthWrite:false});
  const rim=new THREE.RingGeometry(.158,.362,40);
  for(const [hub] of hubs)mesh(hub,rim,spin,0,0,.399);
  let speed=0,dist=0;
  return {
    height:6.16,width:10.478,look:[0,.178,0],dir:[5.272,3.715,10],halo:'#91e7ff',
    set(n){speed=n/3.6;read(n);},
    update(t,dt){
      const meters=speed*dt;
      dist=(dist+meters)%10;
      lane.offset.x=dist/10;
      const smooth=1/(1+(meters/2.83)**4);
      for(const line of stripes)line.material.opacity=.953*smooth;
      // Vervaag snelle markeringen en spaken om stroboscopische beweging te voorkomen.
      blur.opacity=.294*(1-smooth);
      spin.opacity=.921*meters**2/(meters**2+.217);
      for(const [hub,s] of hubs)hub.rotation.z=(hub.rotation.z-s*meters/.632)%tau;
      body.position.y=.35+(speed?.009*Math.sin(t*37):0);
      root.rotation.y=.033*Math.sin(t*.6);
    },
  };
}
