import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { compact, tau } from './kit.js';
import { distanceRows } from './counted.js';
import { cake, cakeFrame, DECK } from './ages.js';

// Een aluminium klapstoel met gestreepte zitting en een veldfles aan de leuning.
function chair(g, { group,box,rod,disc,curve }) {
  const seat = group(g,0,-1.67,0);
  const frame = '#d1e5f4', ink = '#253350';
  for(const s of [-1,1]) {
    const x=s*.86;
    rod(seat,frame,[x,-.73,.69],[x,.53,-.62],.052);
    rod(seat,frame,[x,-.73,-.69],[x,.53,.62],.052);
    rod(seat,frame,[x,-.07,-.52],[x,1.52,-.89],.053);
    rod(seat,ink,[x,.04,.57],[x,.04,-.54],.06);
    box(seat,ink,x,.57,-.03,.22,.115,1.58,.05);
    for(const z of [-.7,.7])box(seat,ink,x,-.745,z,.17,.13,.22,.04);
  }
  rod(seat,frame,[-.86,1.52,-.89],[.86,1.52,-.89],.05);
  rod(seat,frame,[-.86,0,.62],[.86,0,.62],.045);
  for(let i=0;i<9;i++){
    const color=i%2?'#f7f1df':'#f45347', x=(i-4)*.184;
    box(seat,color,x,.03,.045,.186,.08,1.15,.016);
    box(seat,color,x,.79,-.696,.186,1.46,.08,.016).rotation.x=-.23;
  }
  const bottle=group(seat,.98,.15,.38);
  curve(bottle,ink,[[0,.03,0],[0,.54,0],[-.14,.55,0],[-.18,.1,0]],.02);
  disc(bottle,'#f8b537',0,.02,0,.13,.37);
  disc(bottle,ink,0,.23,0,.085,.09);
}

function balloons(root,kit) {
  const {group,batch,gloss,clouds,solid}=kit;
  const air = group(root), bunch = group(air,0,1.87,-.08);
  const seat=group(air);
  chair(seat,kit);
  solid(seat);
  const palette=['#ff5147','#ffbd27','#36d6dc','#f9f0d7','#ff725a','#5975ff','#b586ff'];
  function balloonGeo(segments) {
    const geo=new THREE.SphereGeometry(1,segments,segments-2);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const w=1+.14*p.getY(i);
      p.setX(i,p.getX(i)*w);
      p.setZ(i,p.getZ(i)*w);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const cap=500,large=balloonGeo(18),small=balloonGeo(9);
  const orbs=batch(bunch,large,gloss('#ffffff',47),cap);
  const knots=batch(bunch,new THREE.ConeGeometry(.1,.18,7), '#ffffff',cap);
  const lines=batch(air,new THREE.CylinderGeometry(1,1,1,4),'#f6eadf',96);
  const drift=clouds(root,'#b3d4ff',[[-3.4,.14,-2,.87],[3.7,1.14,-2.4,.6],[2.5,-2.43,-1.9,.94],[-3.9,2.4,-3,.4]]);
  // Zolang er geen schatting is staat de tuinstoel nog gewoon op het gras.
  const lawn=group(root);
  kit.disc(lawn,'#73412c',0,-2.083,0,1.92,.516,2.38,34);
  kit.disc(lawn,'#58af54',0,-1.784,0,2.38,.171,2.397,34);
  for(let i=0;i<24;i++){
    const a=2.4*i,r=1.733+.493*rnd(3*i);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    kit.rod(lawn,'#32915c',[x,-1.716,z],[x+.014,-1.54,z],.023);
    kit.ball(lawn,i%3?'#fff5ce':'#ffaf1d',x+.014,-1.532,z,.103,.057,.091);
  }
  solid(lawn);
  const crowd=group(air,0,1.85,0);
  crowd.rotation.y=.365;
  const fade=distanceRows(crowd,kit,x=>{
    x.fillStyle='#fffcfb';
    x.beginPath();x.ellipse(48,41,37,42,0,0,tau);x.fill();
    x.fillStyle='#fff0ce';
    x.beginPath();x.ellipse(30,26,6,12,.49,0,tau);x.fill();
    x.fillStyle='#ff8131';x.fillRect(44,81,8,7);
  },{cloud:true});
  const rig=group(air);
  for(let i=0;i<21;i++){
    const x=(i-10)*.19;
    kit.rod(rig,'#ffecdb',[x<0?-.84:.84,-1.08,i%2?-.6:.55],[x*.934,.44,-.357*x],.011);
  }
  solid(rig);
  const up=V(0,1,0);
  function set(n) {
    lawn.visible=!n;
    seat.scale.setScalar(n?1:1.75);
    seat.position.y=n?0:2.584;
    rig.visible=crowd.visible=n>cap;
    if(crowd.visible)fade(n,4.39,3.012,31,.91);
    const count=n>cap?0:n;
    const scale=1.28/Math.pow(count+.9,.395);
    orbs.mesh.geometry=count>80 ? small : large;
    const points=[];
    orbs.update(count,(o,i)=>{
      const h=1-2*(i+.5)/count;
      const r=count===1 ? 0 : Math.sqrt(1-h*h)*Math.min(1.67,.75+count*.057);
      const a=i*2.399963;
      const factor=scale*(.95+.13*rnd(i));
      o.position.set(Math.sin(a)*r,h*(count<9?.77:1.04),Math.cos(a)*r*.85);
      o.scale.set(.9*factor,1.08*factor,.9*factor);
      o.rotation.z=-o.position.x*.081;
      points.push(o.position.clone().add(V(0,-factor,0)));
      return palette[i%palette.length];
    });
    knots.update(count,(o,i)=>{
      o.position.copy(points[i]);
      o.scale.setScalar(scale);
      return palette[i%palette.length];
    });
    lines.update(count,(o,i)=>{
      const rope=points[Math.floor(i*count/Math.min(count,96))].clone().add(bunch.position);
      const foot=V(rope.x<0?-.84:.84,-1.08,rope.z<0?-.6:.55);
      o.position.lerpVectors(foot,rope,.5);
      const axis=rope.sub(foot);
      o.scale.set(.009,axis.length(),.009);
      o.quaternion.setFromUnitVectors(up,axis.normalize());
    });
  }
  return {
    set,dir:[3.35,1.9,9],look:[0,.28,0],height:7.45,width:6.25,halo:'#9eeaff',
    marker:V(0,-3.22,.81),numberFrom:cap+1,
    update(t){
      drift(t);
      air.position.y=Math.sin(t*1.35)*.13;
      air.rotation.z=Math.sin(t*.92)*.045-.052;
      air.rotation.y=Math.sin(t*.64)*.12-.06;
    },
  };
}

// Dwarsdoorsnede met twee krijtkusten, een varend schip en een trein onder de zee.
function tunnel(root,kit,item) {
  const {group,box,ball,rod,plate,disc,clouds,solid}=kit;
  const world=group(root), track=group(world), banks=[], waves=[];
  const basalt='#394865', rock='#edc89b', white='#f9f4e4', water='#26bfe9';
  box(track,basalt,0,-1.34,0,1,.43,2.38,.05);
  box(track,'#1c2948',0,-.7,-.54,1,.96,1.26);
  box(track,'#527999',0,-.13,0,1,.17,2.33,.034);
  box(track,'#107aa2',0,.3,0,1,.75,2.3,.04);
  box(track,water,0,.678,0,1,.08,2.35,.032);
  box(track,'#1da5c8',0,.526,1.15,1,.194,.028);
  box(track,'#176689',0,.017,1.15,1,.136,.028);
  for(const z of [.35,.96])box(track,'#b4d3e2',0,-1.08,z,1,.06,.062);
  for(let i=0;i<32;i++)box(track,basalt,(i-15.5)/32,-1.138,.65,.012,.06,.97);
  solid(track);
  for(let i=0;i<10;i++){
    const wave=box(track,'#bcf7ff',(rnd(i)-.5)*.81,.73,(rnd(i+165)-.5)*1.95,.04+.075*rnd(i+92),.02,.04);
    waves.push(wave);
  }
  for(const sign of [-1,1]){
    const coast=group(world);
    banks.push(coast);
    box(coast,basalt,0,-1.34,0,1.35,.43,2.38,.08);
    box(coast,'#244261',0,-.63,-.52,1.25,1.24,1.32,.08);
    box(coast,rock,0,.48,0,1.28,1.25,2.37,.13);
    box(coast,'#f8e6c6',0,.776,1.179,1.24,.099,.034,.012);
    box(coast,'#c89467',0,.279,1.179,1.24,.052,.034,.012);
    box(coast,'#60bd79',0,1.1,0,1.34,.19,2.4,.09);
    // Op het startscherm staat in elke rotswand een rekenteken gehouwen.
    if(item.signs)kit.sign(coast,'#c89467',sign<0?'+':'×',0,.527,1.19,.33,.03);
    // De twee oevers zijn ook in het klein uit elkaar te houden.
    if(sign<0){
      const tower=group(coast,-.09,1.174,.31);
      disc(tower,'#455979',0,.073,0,.415,.146,.367);
      for(let j=0;j<4;j++){
        disc(tower,j%2?'#ee4f3d':white,0,.29+j*.285,0,.34-j*.038,.285,.302-j*.038);
      }
      box(tower,'#244261',0,.321,.315,.142,.292,.061,.028);
      disc(tower,'#304361',0,1.318,0,.319,.092);
      disc(tower,'#ffcb51',0,1.509,0,.2,.292);
      for(const x of [-.167,.167])box(tower,'#334467',x,1.511,.124,.044,.314,.048);
      disc(tower,'#ee4f3d',0,1.763,0,.313,.208,.035);
      ball(tower,'#304361',0,1.9,0,.064);
    }else{
      const cottage=group(coast,.11,1.177,.39);
      cottage.rotation.y=-.23;
      plate(cottage,white,[[-.421,0],[.421,0],[.421,.522],[0,.907],[-.421,.522]],.704,.018);
      for(const side of [-1,1]){
        box(cottage,'#d94c3e',side*.234,.711,0,.695,.118,.872,.027).rotation.z=-side*.739;
      }
      box(cottage,'#b1674a',.258,.881,-.166,.149,.493,.152,.025);
      box(cottage,'#194263',-.174,.206,.36,.19,.418,.034,.023);
      box(cottage,'#2677a2',.167,.314,.365,.182,.183,.034,.022);
    }
    for(let i=0;i<2;i++){
      const x=sign*(i===0?-.3:.244),z=i?-.808:-.428,h=i?.984:.673;
      disc(coast,'#85502a',x,1.29,z,.047,.24);
      disc(coast,'#188274',x,1.37+h*.42,z,.252,h,0,8);
    }
    const arch=plate(coast,'#97acc6',[[-.7,-1.18],[-.7,-.15],[-.51,.02],[.51,.02],[.7,-.15],[.7,-1.18],[.48,-1.18],[.48,-.64],[.36,-.39],[.16,-.28],[-.16,-.28],[-.36,-.39],[-.48,-.64],[-.48,-1.18]],.14,.025);
    arch.position.z=1.14;
    box(coast,basalt,sign*.59,-.84,.93,.22,.93,.29);
    for(let i=0;i<2;i++)ball(coast,'#ffd66b',i?-.59:.59,-.33,1.27,.05);
    solid(coast);
  }
  const boat=group(world,-.3,.737,-.2);
  plate(boat,'#ef4e38',[[-.97,.29],[-.78,0],[.73,0],[1,.29]],.51,.035);
  box(boat,'#203264',0,.34,.25,1.89,.1,.07,.025);
  box(boat,white,-.1,.5,.24,1.14,.3,.49,.034);
  box(boat,'#233c62',-.06,.54,.5,.89,.1,.02);
  box(boat,white,-.13,.77,.24,.68,.26,.45,.04);
  box(boat,'#ed4e38',-.64,.81,.19,.19,.34,.28,.026);
  if(item.signs)kit.sign(boat,'#fff0dc','=',-.64,.85,.335,.15,.02);
  rod(boat,white,[.34,.59,.14],[.34,1.32,.14],.022);
  rod(boat,white,[.11,1.11,.14],[.52,1.11,.14],.022);
  solid(boat);
  const train=group(world,0,-.83,.66);
  for(let part=0;part<2;part++){
    const car=group(train,(part-.5)*.94,0,0);
    box(car,white,0,0,0,.913,.39,.39,.09);
    box(car,'#fac43d',0,-.09,.19,.89,.075,.025);
    box(car,'#153f70',0,.056,.199,.76,.119,.024,.012);
    for(let j=0;j<4;j++)box(car,white,(j-1.5)*.18,.056,.215,.03,.13,.025);
    for(const x of [-.29,.29])disc(car,'#101d35',x,-.185,.14,.075,.08).rotation.x=Math.PI/2;
  }
  solid(train);
  // De lijn loopt precies van portaal tot portaal. Elke kilometer krijgt een lamp,
  // elke vijfde een grotere. Op zeer lange trajecten vloeien ze samen tot één lichtstrook.
  const route=group(world,0,-1.34,1.207);
  const gold=kit.flat('#ffca45');
  const bar=box(route,gold,0,0,0,1,.042,.022);
  const ends=Array.from({length:2},()=>box(route,gold,0,0,0,.057,.244,.04,.019));
  const cap=128;
  const lights=kit.batch(route,new THREE.CircleGeometry(1,12),kit.flat('#ffffff'),cap);
  const drift=clouds(world,'#b3d9f8',[[-1.07,2.52,-2,.59],[1.54,2.36,-1.84,.438]]);
  let length=0;
  return {
    dir:[1.18,3.44,10],width:10.73,height:6.16,look:[0,.54,0],halo:'#66dfff',
    set(n){
      // De kusten schuiven uit elkaar. Schip, trein en vuurtoren houden hun formaat.
      length=n ? 2.45+4.49*compact(n,19) : 5.86;
      track.scale.x=length;
      banks[0].position.x=-length/2-.63;
      banks[1].position.x= length/2+.63;
      route.visible=n>0;
      bar.scale.set(length,n>cap ? 2.45 : 1,1);
      ends[0].position.x=-length/2;
      ends[1].position.x= length/2;
      lights.update(n<=cap ? n : 0,(o,i)=>{
        const five=(i+1)%5===0;
        o.position.set(length*((i+.5)/n-.5),0,.025);
        const radius=five ? .113 : .063;
        o.scale.set(Math.min(radius,length*.383/n),radius,1);
        return five?'#ffffff':'#ffdf78';
      });
    },
    update(t){
      drift(t);
      boat.position.y=.736+.03*Math.sin(t*2.7);
      boat.position.x=Math.sin(t*.47)*(length/2-1.1);
      boat.rotation.z=Math.sin(t*2.2)*.048;
      train.position.x=(length/2-.74)*Math.sin(t*1.14-.42);
      waves.forEach((m,i)=>m.scale.x=1+.22*Math.sin(t*2+i));
    },
  };
}

// Een gekartelde sneeuwgrens tussen de rotsvlakken en de top.
function peak(parent,{mesh},x,y,z,r,h,seed) {
  const pos=[],colors=[], tint=new THREE.Color();
  const stone=['#5066a0','#627cba','#6586bd','#758bc3','#6885bc'];
  const rim=[],snow=[],base=[];
  for(let i=0;i<13;i++){
    const a=i/13*tau;
    const k=.74+.25*rnd(i+seed);
    const line=.43+.19*rnd(3*i+seed)+(i%2)*.08;
    base.push([Math.cos(a)*r*k,0,Math.sin(a)*r*k]);
    rim.push([Math.cos(a+.09)*r*(.73+.16*rnd(i)),h*.24,Math.sin(a+.09)*r*.77]);
    snow.push([Math.cos(a-.05)*r*(1-line)*k+.07,h*line,Math.sin(a-.05)*r*(1-line)*k]);
  }
  function triangle(a,b,c,shade){
    pos.push(...a,...b,...c);
    const paint=tint.set(shade).toArray();
    colors.push(...paint,...paint,...paint);
  }
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    const shade=stone[i%stone.length];
    triangle(base[i],rim[i],base[j],shade);
    triangle(base[j],rim[i],rim[j],shade);
    triangle(rim[i],snow[i],rim[j],stone[(i+2)%stone.length]);
    triangle(rim[j],snow[i],snow[j],shade);
    triangle(snow[i],[r*.1,h,0],snow[j],i%3?'#eef6ff':'#c3d9fc');
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  mesh(parent,geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide}),x,y,z);
}

function mountain(root,kit) {
  const {group,disc,rod,plate,ball,clouds,solid}=kit;
  const top=cake(root,kit,{cream:'#f4fbff',sponge:'#4668ba',accent:'#ace1ff',front:true});
  const hill=group(root,0,DECK+2.41*.436,-.096);
  hill.scale.setScalar(.436);
  disc(hill,'#3b5f98',0,-2.14,0,2.38,.54,3.04,18);
  disc(hill,'#d7eaff',0,-1.84,0,3.05,.17,3.01,18);
  peak(hill,kit,-.23,-1.77,-.27,2.43,4.16,132);
  peak(hill,kit,-1.84,-1.77,-.3,1.42,2.76,7);
  peak(hill,kit,1.66,-1.77,-.65,1.52,2.57,5);
  peak(hill,kit,1,-1.77,1.11,1.31,1.35,22);
  const forest=group(hill);
  for(let i=0;i<23;i++){
    const a=.19+rnd(i+312)*2.92, d=2.18+.59*rnd(i+.12);
    const tree=group(forest,Math.cos(a)*d,-1.78,Math.sin(a)*d);
    tree.scale.setScalar(.66+.72*rnd(i+140));
    disc(tree,'#166978',0,.23,0,.175,.42,0,7);
    disc(tree,'#389eaa',0,.4,0,.145,.36,0,7);
    disc(tree,'#ddf8ff',0,.52,0,.08,.19,0,7);
  }
  solid(forest);
  const flag=group(hill,.012,2.27,-.26);
  rod(flag,'#384767',[0,0,0],[0,1.03,0],.033);
  ball(flag,'#ffd12a',0,1.035,0,.058);
  const cloth=plate(flag,'#ff553c',[[0,1],[.92,.8],[0,.58]],.045,.02);
  const drift=clouds(root,'#c2d7ff',[[-1.95,.827,-.32,.633],[1.835,1.507,-.66,.657],[-2.29,2.053,-2,.47]]);
  return {
    ...cakeFrame,halo:'#9ce3ff',
    set:top.set,
    update(t,dt){
      top.update(t,dt);
      drift(t);
      hill.rotation.y=-.12+Math.sin(t*.42)*.115;
      cloth.rotation.y=.12+Math.sin(t*3)*.21;
      cloth.scale.x=1+.04*Math.sin(t*4.5);
    },
  };
}

export default [balloons,tunnel,mountain];
