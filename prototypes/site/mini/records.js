import * as THREE from 'three';
import { lenses, calendars, weights } from './pieces.js';
import { compact, tau } from './kit.js';

// Twee grote facetogen en, afhankelijk van de schatting, de stippen op de kop.
function honeybee(root,kit) {
  const {group,ball,rod,disc,lathe,curve,gloss,solid}=kit;
  const bee=group(root,0,.49,0),body=group(bee);
  const gold='#eca720',ink='#302234';
  const abdomen=group(body,0,-.18,-.3);
  abdomen.rotation.x=-1.42;
  const rings=[[0,.63],[.42,.84],[.86,.89],[1.3,.81],[1.74,.64],[2.12,.36],[2.28,.07]];
  for(let i=1;i<rings.length;i++) {
    const [y0,r0]=rings[i-1],[y1,r1]=rings[i];
    lathe(abdomen,i%2 ? gold : ink,[[r0,y0],[(r0+r1)/2+.018,(y0+y1)/2],[r1,y1]]);
  }
  disc(abdomen,ink,0,2.4,0,.094,.36,0);
  ball(body,'#be6c17',0,0,.16,.93,.91,1.05);
  ball(body,ink,0,.008,1.231,.88,.84,.784);
  ball(body,'#9b582d',0,-.341,1.817,.276,.171,.171);
  const wings=[],eyes=[],dots=[],shine=gloss('#19142d',35);
  const film=new THREE.MeshPhongMaterial({color:'#d2f6ff',specular:'#b7eaff',transparent:true,opacity:.73,depthWrite:false,shininess:30});
  for(const s of [-1,1]){
    const wing=group(bee,.48*s,.71,.18);
    wings.push(wing);
    for(const [x,z,r,a] of [[1.13,-.31,1.22,.304],[.73,-.92,.94,.748]]){
      const blade=group(wing,s*x,.065,z);
      blade.rotation.y=s*a;
      ball(blade,film,0,0,0,r,.059,r*.39);
      curve(blade,'#aad8f3',[[-.89*r*s,.03,0],[-.12*r*s,.077,.124],[.82*r*s,.041,-.06]],.018);
      rod(blade,'#a8c7e4',[0,.065,.09],[s*.27,.039,-.294],.012);
    }
    curve(body,ink,[[s*.34,.417,1.79],[s*.38,.86,2.09],[s*.711,1.16,2.24]],.042);
    ball(body,ink,s*.717,1.169,2.24,.088,.087,.134);
    const eye=ball(bee,shine,s*.627,.083,1.666,.316,.514,.379);
    eye.rotation.z=s*.16;
    eyes.push(eye);
    for(let i=0;i<3;i++){
      const z=1.07-.7*i;
      curve(body,ink,[[s*.45,-.29,z],[s*.779,-.707,z],[s*.68,-1.207,z-.174],[s*.811,-1.303,z-.417]],.062);
      if(i===2)ball(body,gold,s*.753,-1.005,z-.132,.122,.212,.149);
    }
  }
  for(let i=0;i<9;i++){
    const a=2.4*i,r=.493;
    const x=i<3?[0,-.198,.198][i]:Math.cos(a)*r;
    const z=i<3?[.244,-.022,-.022][i]:Math.sin(a)*r;
    const y=.009+.84*Math.sqrt(1-(x/.88)**2-(z/.784)**2);
    const eye=group(bee,x,y,1.23+z);
    ball(eye,'#ffb634',0,0,0,.113,.087,.113);
    ball(eye,shine,0,.047,.021,.082,.088,.081);
    ball(eye,'#e5f7ff',-.021,.111,.063,.029);
    dots.push(eye);
  }
  solid(body);
  const comb=group(root,0,-1.58,-.15);
  for(let i=0;i<7;i++){
    const a=i/6*tau, r=i===6 ? 0 : 1.49;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=i===6?.045:-.11+.086*Math.sin(i*2);
    const cell=group(comb,x,y,z);
    cell.rotation.y=Math.PI/6;
    disc(cell,'#b65513',0,-.16,0,.861,.4,.861,6);
    disc(cell,'#ffc347',0,.028,0,.868,.16,.868,6);
    disc(cell,'#d6680d',0,.119,0,.67,.029,.67,6);
    disc(cell,'#eb8b19',0,.14,0,.574,.024,.574,6);
    if(i===1||i===4)ball(cell,'#ffb32a',0,.159,0,.5,.21,.53);
  }
  solid(comb);
  const field=group(root,0,-1.647,.36);
  field.rotation.set(-.42,.313,0,'YXZ');
  const many=lenses(field,kit);
  let turned=0,aim=0,lift=0;
  return {
    height:7.6,width:8,dir:[3.35,5.8,10],halo:'#89ffcf',
    set(n,real){
      const onHead=n>0&&n<=11;
      eyes[0].visible=onHead&&n>1;
      eyes[1].visible=onHead;
      dots.forEach((m,i)=>{m.visible=onHead&&i<n-2;});
      many(n>11?n:0,6.553,2.54);
      aim=n>11?1:0;
      turned=onHead?(real?.35:.126):-1.557;
    },
    update(t,dt){
      lift+=(aim-lift)*(dt?1-Math.exp(-dt*9):1);
      const k=1.109-.452*lift;
      bee.scale.setScalar(k);comb.scale.setScalar(k);
      bee.position.y=.57+1.204*lift+.148*Math.sin(2.55*t);
      bee.rotation.y=turned+.143*Math.sin(.82*t);
      bee.rotation.x=-.11+.056*Math.sin(1.48*t);
      wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(.46+.245*Math.sin(15*t));});
      comb.rotation.y=Math.sin(.35*t)*.089;
      comb.position.y=-1.613+1.942*lift;
    },
  };
}

// Een stopwatch met een onregelmatige kleine 'hik' in de secondewijzer.
function hiccups(root,kit) {
  const {group,ball,box,disc,ring,rod,plate,solid}=kit;
  const watch=group(root,0,-.17,0),body=group(watch);
  const gold='#fab440',dark='#1e2b50',cream='#fff0c8',coral='#e54542';
  const face=(parent,color,x,y,z,r,h)=>{
    const m=disc(parent,color,x,y,z,r,h,r,64);
    m.rotation.x=Math.PI/2;
  };
  face(body,dark,0,0,0,2.185,.731);
  face(body,gold,0,0,.371,2.179,.166);
  face(body,cream,0,0,.478,2.031,.076);
  ring(body,'#ffe085',0,0,.488,2.098,.091);
  ring(body,dark,0,0,.508,1.987,.034);
  ring(body,'#f3bf67',0,0,-.29,2.167,.046);
  for(let i=0;i<60;i++){
    const a=tau*i/60, major=i%5===0, r=major?1.688:1.75;
    const hand=box(body,major?dark:'#8495a4',r*Math.sin(a),r*Math.cos(a),.535,major?.117:.034,major?.302:.153,.043);
    hand.rotation.z=-a;
  }
  for(const s of [-1,1]){
    const button=group(body,s*1.45,1.656,0);
    button.rotation.z=s*-.73;
    disc(button,'#91a7bb',0,.046,0,.138,.361);
    disc(button,s===1?coral:gold,0,.245,0,.258,.234);
  }
  ring(body,gold,0,2.648,0,.473,.101);
  disc(body,gold,0,2.184,0,.244,.496,.251,20);
  disc(body,dark,0,2.33,0,.268,.17,.268,24);
  face(body,'#e6cc98',0,-.866,.547,.492,.043);
  face(body,'#fff5d5',0,-.866,.573,.403,.028);
  rod(body,dark,[0,-.866,.615],[.17,-.637,.614],.047);
  ball(body,dark,0,-.866,.61,.077,.077,.044);
  const pointer=group(watch,0,0,.668);
  plate(pointer,coral,[[-.079,-.384],[-.074,1.297],[0,1.619],[.074,1.297],[.079,-.384]],.048,.013);
  ball(pointer,dark,0,0,.045,.174,.174,.073);
  ball(pointer,gold,0,0,.106,.08,.08,.042);
  solid(body);solid(pointer);
  const leaves=group(root,0,-1.821,.148);
  leaves.rotation.set(-.139,-.289,0,'YXZ');
  const years=calendars(leaves,kit);
  let aim=0,progress=0;
  return {
    height:7.46,width:7.92,dir:[-2.95,1.46,10],look:[0,.19,0],halo:'#ceacff',
    set(n){years(n,6.712,2.533);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      const jump=Math.pow(Math.max(0,Math.sin(t*2.9)),22);
      watch.scale.setScalar(1.099-.456*progress);
      watch.position.y=-.246+1.393*progress+.061*Math.sin(1.34*t)+.126*jump;
      watch.rotation.y=.082*Math.sin(t*.65);
      watch.rotation.z=-.131+.049*jump;
      pointer.rotation.z=-.717-.061*jump;
    },
  };
}

// Een stalen magnetron op een weegbrug. De wijzer en de vering volgen de schatting.
function oven(root,kit) {
  const {group,box,ball,disc,rod,solid}=kit;
  const steel='#bbced6',shadow='#435575',ink='#192541',cream='#fff1cb',red='#f45239';
  const machine=group(root);
  const base=group(machine,0,-2.14,0);
  box(base,'#9b302f',0,-.157,0,4.52,.539,3.015,.171);
  for(const s of [-1,1])for(const side of [-1,1])box(base,ink,s*1.83,-.43,side*1.16,.459,.181,.423,.064);
  const gauge=group(base,0,-.159,1.538);
  for(const [color,z,r,h] of [[shadow,.009,.576,.17],[cream,.105,.51,.061]]){
    disc(gauge,color,0,0,z,r,h,r,48).rotation.x=Math.PI/2;
  }
  for(let i=0;i<15;i++){
    const a=3.928*i/14-1.964;
    const mark=box(gauge,i>11?red:ink,Math.sin(a)*.404,Math.cos(a)*.404,.141,.029,i%2?.054:.119,.026);
    mark.rotation.z=-a;
  }
  solid(base);
  const arm=group(machine,0,-2.299,1.721);
  rod(arm,red,[0,-.061,0],[0,.334,0],.024);
  ball(arm,ink,0,0,.026,.072,.072,.05);
  const unit=group(machine,0,0,0);
  box(unit,red,0,-1.62,0,4.74,.217,3.157,.081);
  box(unit,shadow,0,-1.721,0,4.29,.307,2.77,.061);
  box(unit,steel,0,.61,0,3.758,4.042,2.738,.197);
  box(unit,ink,0,-1.4,0,3.489,.186,2.563,.057);
  box(unit,'#72899e',0,-.767,1.344,3.514,.943,.146,.066);
  box(unit,ink,0,1.097,1.355,3.497,2.632,.099,.108);
  box(unit,'#e1ece9',-.496,1.096,1.457,2.436,2.504,.163,.097);
  box(unit,shadow,-.578,1.1,1.543,1.997,2.11,.151,.117);
  box(unit,'#1c3550',-.576,1.104,1.652,1.752,1.85,.092,.095);
  for(let i=0;i<3;i++) {
    const stripe=box(unit,'#385671',-.949+i*.215,1.351,1.712,.136,.834,.024,.016);
    stripe.rotation.z=-.49;
  }
  for(const y of [.363,1.821])box(unit,ink,.562,y,1.754,.154,.181,.574,.042);
  box(unit,steel,.566,1.096,2.021,.17,1.657,.164,.08);
  for(let i=0;i<2;i++){
    const y=1.84-i*.865;
    disc(unit,steel,1.195,y,1.483,.315,.153).rotation.x=Math.PI/2;
    disc(unit,shadow,1.195,y,1.602,.235,.179).rotation.x=Math.PI/2;
    box(unit,cream,1.195,y,1.699,.062,.371,.038,.015).rotation.z=i?.9:-.64;
  }
  for(let i=0;i<2;i++)ball(unit,i?red:'#8fd9ac',1.031+i*.345,.287,1.433,.103,.103,.068);
  for(let i=0;i<5;i++){
    box(unit,shadow,0,-.996+i*.119,1.425,2.91,.039,.037,.018);
    box(unit,shadow,1.878,1.488+i*.141,.017,.024,.066,1.71);
  }
  solid(unit);
  const tray=group(root,0,-1.809,.266);
  tray.rotation.set(-.115,.384,0,'YXZ');
  const kilos=weights(tray,kit);
  let weight=0,aim=0,progress=0;
  return {
    height:8.55,width:8.217,dir:[4.13,2.56,10],halo:'#82def4',
    set(n){
      weight=compact(n,310);
      kilos(n,7.143,3.223);
      aim=n?1:0;
    },
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*8):1);
      machine.rotation.y=.048+.097*Math.sin(.53*t);
      machine.scale.setScalar(.977-.472*progress);
      machine.position.y=1.837*progress;
      unit.position.y=-.278*weight;
      arm.rotation.z=1.931-3.862*weight+.015*Math.sin(t*5);
    },
  };
}

export default [honeybee,hiccups,oven];
