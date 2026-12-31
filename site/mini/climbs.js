import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { join, orb, wire, noise } from '../clay.js';
import { blot, blotGeo, blotMaterial } from '../studio.js';
import { framing } from './diorama.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { hull, mix, paint, surface } from './contour.js';
import { opportunity } from './opportunity.js';
import { eiffel } from './eiffel.js';

function piglet() {
  const hide='#f3a18a',nose='#e27473',hoof='#86504a';
  const skin=hull([[-.921,.493,.081,.099],[-.845,.511,.123,.15],[-.782,.563,.222,.236],[-.668,.62,.289,.294],[-.485,.622,.314,.298],[-.269,.557,.283,.277],[-.047,.54,.343,.332],[.29,.547,.359,.349],[.544,.551,.319,.316],[.719,.562,.203,.203],[.78,.578,.014,.025]],
    u=>mix(hide,'#ffcab0',.18+.36*Math.cos((u-.5)*Math.PI*2)),28,14);
  const parts=[[skin],[orb(-.919,.503,0,.076,.116,.173,[0,0,-.17],14),nose]];
  for(const s of [-1,1]) {
    // De oren plooien naar voren, met een donkere binnenkant.
    parts.push([surface(10,6,(u,v)=>{
      const w=(.143+.036*Math.sin(v*4))*(1-v**3.4),a=tau*u;
      return [-.53-.026*v-.027*v**4+w*(.284*Math.cos(a)+.291*Math.sin(a)),
        .799+.386*v+.036*Math.cos(a)*(1-v),s*(.136+.152*v+.914*Math.cos(a)*w)];
    },(u,v)=>mix('#e1736f','#ffa994',u<.5?1:.5+Math.abs(4*u-3)**2*.47))]);
    parts.push([orb(-.982,.511,s*.066,.011,.039,.024,[0,.15*s,-.17],8),'#6b3232'],
      [orb(-.754,.658,.218*s,.047,.049,.043,[0,0,0],10),'#3a1d1b'],
      [orb(-.779,.676,.246*s,.012,.013,.011,[0,0,0],6),'#fffbe6']);
    for(const x of [-.213,.456]) {
      const knee=x+(x>0?.083:-.016);
      parts.push([surface(9,5,(u,v)=>{
        const r=[.069,.077,.093,.149,.158,.068][Math.round(5*v)];
        return [x+(knee-x)*Math.sin(v*Math.PI)+r*Math.sin(tau*u),.062+.449*v,s*(.228-.034*v)+r*.847*Math.cos(tau*u)];
      }),hide],[orb(x-.035,.052,s*.228,.098,.054,.072,[0,0,.08],8),hoof]);
    }
  }
  const curl=[[.682,.658,0]];
  for(let i=0;i<18;i++){
    const a=7.8*i/17;
    curl.push([.806-.078*Math.cos(a)+i*.005,.741+.073*Math.sin(a),.058*i/17]);
  }
  parts.push([wire(curl,.022,5,18),hide]);
  return join(parts);
}


function sow(kit,sty) {
  const hide='#e59481',hoof='#804436',parts=[];
  const body=hull([[-1.95,.832,.082],[-1.63,.843,.711,.946],[-.96,.935,.966,1.14],
    [.18,1.01,1.021,1.275],[1.25,1.009,1.034,1.17],[1.92,.937,.94,1.006],
    [2.41,.907,.687,.742],[2.665,.923,.03]],u=>mix(hide,'#ffc1a8',.29+.26*Math.sin(tau*u)));
  parts.push([body]);
  // Gevouwen poten langs de buik, met de hoeven op het stro.
  for(const s of [-1,1]) {
    const x=s*1.548;
    parts.push([orb(x,.526,.652,.525,.522,.492),hide],
      [orb(x+.202*s,.32,1.127,.287,.284,.534,[.341,s*.39,0]),hide],
      [orb(x+.416*s,.167,1.565,.182,.153,.211,[0,.36*s,0]),hoof]);
  }
  const curl=[];
  for(let i=0;i<34;i++){
    const a=10*i/33;
    curl.push([2.559+.51*i/33,1.024+.134*Math.sin(a),.136*Math.cos(a)+.11]);
  }
  parts.push([wire(curl,.044),hide]);
  const face=[[hull([[-1.492,.602,.195,.305],[-1.22,.623,.314,.392],[-.859,.724,.538,.573],
    [-.547,.799,.764,.78],[-.023,.861,.873,.882],[.634,.835,.638,.674],[.91,.824,.12]],
    u=>mix(hide,'#ffc4ac',.26-.26*Math.cos(tau*u)))]];
  face.push([orb(-1.449,.637,0,.136,.292,.406,[0,0,-.243],32),'#dc7271']);
  for(const s of [-1,1]) {
    face.push([orb(-1.567,.657,.153*s,.032,.099,.063,[0,.108*s,-.239]),'#713335']);
    face.push([wire([[-.958,.965,s*.46],[-.865,.937,s*.547],[-.736,.968,s*.615]],.023),'#512929']);
    face.push([wire([[-1.409,.424,.253*s],[-1.196,.397,.312*s],[-.988,.414,.409*s]],.014),'#9a493f']);
    face.push([surface(26,24,(u,v)=>{
      const w=(.318+.132*Math.sin(v*4))*(1-v**3.8),a=tau*u;
      return [-.162-.721*v*v+w*(.533*Math.cos(a)+.278*Math.sin(a)),
        1.361+.471*Math.sin(3.43*v)+w*.376*Math.sin(a),
        s*(.331+.692*v+.896*w*Math.cos(a))];
    },(u,v)=>mix('#c66160','#f5a491',.268+.646*Math.abs(Math.sin(u*Math.PI))))]);
  }
  parts.push([join(face).rotateY(.529).translate(-1.785,0,.078)]);
  const mother=kit.mesh(sty,join(parts),paint());
  blot(sty,3.98,2.38,'#481c18',.95,.017);
  blot(sty,1.75,1.35,'#481c18',.92,.018).position.set(-2.405,.018,.549);
  return mother;
}

// Andere stand van de kop en de poten bij wroeten, liggen en klauteren.
function pose(base,kind) {
  const g=base.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const head=clamp((-x-.275)*1.46);
    if(kind===1){
      x-=(.33-y)*head*.348;
      y-=.399*head;
    }else if(kind===2){
      x-=Math.max(0,.37-y)*.522;
      y=Math.max(.017,y-.218-.113*head);
      z+=.117*head;
    }else if(kind===3){
      y+=.429*clamp(.454-x);
      x-=.121*clamp(y);
    }
    p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();
  return g;
}

// Een big neemt de ruimte in van drie overlappende cirkels. Nieuwe dieren
// zoeken een plekje in het stro zonder het bestaande nest te verschuiven.
function nest(limit) {
  const pigs=[],occupied=[[-2.881,.773,.562],[-1.95,.32,1.214],[-.655,0,1.26],[.43,0,1.292],[1.51,0,1.206],
    [2.133,.06,.923],[-1.86,1.381,.425],[1.86,1.381,.425]];
  function place(x,z,a,s,kind,close=false){
    const circles=[-.619,-.065,.468].map(d=>[x+s*d*Math.cos(a),z-s*d*Math.sin(a),s*.365]);
    if(!close && circles.some(([x,z,r])=>occupied.some(([u,v,b])=>(x-u)**2+(z-v)**2<(r+b+.023)**2)))return false;
    occupied.push(...circles);
    pigs.push({x,z,a,s,kind});
    return true;
  }
  for(const [x,z,a,s,k] of [[-.12,1.69,-1.69,.682,0],[.471,1.707,-1.416,.631,2],[-.753,1.642,-1.813,.647,0],
    [1.052,1.582,-1.366,.64,0],[-1.286,1.476,-1.661,.626,2],
    [.76,2.966,.328,.724,2],[.892,3.546,-1.585,.646,3]])place(x,z,a,s,k,true);
  for(let i=pigs.length;i<limit;i++){
    for(let j=0;;j++){
      const id=8001*i+7*j,a=tau*rnd(id),d=Math.sqrt(rnd(id+1))*(1.986+.409*Math.sqrt(i)+.002*j);
      const x=d*Math.cos(a)*1.14,z=.81+d*Math.sin(a);
      if(z<-.671 && Math.abs(x)<2.904 && z>-2.964)continue;
      if(place(x,z,tau*rnd(id+2),.599+.191*rnd(id+4),[0,2,1,0,1,0][i%6]))break;
    }
  }
  return pigs;
}

function litter(root,kit) {
  mood(root,{keyColor:'#ffe8bd',skyColor:'#fff2dd',rimColor:'#ffd9b1',sky:1.04,key:2.28,rim:1.83});
  const dir=[-3.4,12.6,10],fit=framing(root,dir,7,6.4);
  const sty=kit.group(root),mother=sow(kit,sty),base=piglet(),limit=100,spots=nest(limit);
  const groups=[0,1,2,3].map(k=>({list:[],batch:kit.batch(sty,k?pose(base,k):base,paint(),limit)}));
  const shadows=kit.batch(sty,blotGeo(),blotMaterial('#451d20',.88),limit);
  const straw=kit.batch(sty,new THREE.BoxGeometry(1,.012,.029),'#ffffff',2100);
  const pen=kit.group(sty);
  kit.mesh(sty,surface(80,60,(u,v)=>[86*u-43,-.007,37-108*v],
    (u,v,x,y,z)=>mix('#996431','#eeb764',noise(2*x,3,3*z))),paint());
  for(let i=0;i<17;i++)kit.box(pen,i%2?'#84503a':'#995942',0,.314+i*.696,0,40,.681,.191,.035);
  for(let i=-5;i<=5;i++)kit.box(pen,'#66352a',i*3.4,.986,.173,.221,23.8,.261,.031);
  kit.solid(pen);
  return {width:7,height:6.4,dir,halo:'#000000',
    set(n) {
      const count=Math.min(limit,Math.round(n));
      const bounds=[[-2.975,-1.46,0,1.896,-.53,1.395],[-1.7,2.791,0,2.05,-1.246,1.55]];
      for(const row of groups)row.list.length=0;
      shadows.update(count,(o,i)=>{
        const {x,z,a,s,kind}=spots[i];
        groups[kind].list.push(i);
        const w=s*(.362+.614*Math.abs(Math.cos(a))),d=s*(.362+.614*Math.abs(Math.sin(a)));
        bounds.push([x-w,x+w,0,s*1.14,z-d,z+d]);
        o.position.set(x,.023,z);o.rotation.y=a;o.scale.set(1.17*s,1,.67*s);
      });
      const scale=fit(bounds);
      pen.position.z=Math.min(...bounds.map(q=>q[4]))-.89;
      straw.update(Math.min(2100,465+count*24),(o,i)=>{
        o.position.set((rnd(i)-.5)*12/scale,.004+.013*rnd(i+5),.72+(rnd(i+22)-.5)*10/scale);
        o.rotation.y=i*2.39;
        o.scale.x=.119+rnd(i+78)*.474;
        return ['#d28b37','#ffe197','#e9ae4a','#a5672c'][i%4];
      });
    },
    update(t) {
      mother.scale.y=1+.009*Math.sin(t*1.74);
      for(const {list,batch} of groups)batch.update(list.length,(o,j)=>{
        const i=list[j],{x,z,a,s,kind}=spots[i];
        o.position.set(x,0,z);o.rotation.y=a+(kind===2?0:.051)*Math.sin(i*3+t*1.29);
        o.scale.set(s,s*(1+.013*Math.sin(i*4+t*2.46)),s);
        return ['#fff8f1','#ffe0d2','#ffffff','#f4dac8'][i%4];
      });
    }};
}
export default [litter,opportunity,eiffel];
