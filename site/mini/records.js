import * as THREE from 'three';
import { bake, shine as shiny } from '../craft.js';
import { matte } from '../studio.js';
import { tamed } from './flow.js';
import { tau } from './kit.js';
import { hiccups } from './beard.js';
import { oven } from './oven.js';

// Twee grote facetogen en, afhankelijk van de schatting, de stippen op de kop.
function honeybee(root,kit,item) {
  const {sign,group,ball,rod,disc,lathe,curve,gloss,solid}=kit;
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
    const mark=item.signs&&{0:'+',5:'×'}[i];
    if(mark){ const m=sign(cell,'#ffd873',mark,0,.17,0,.62,.09); m.rotation.set(-Math.PI/2,0,-.2); }
    if(i===1||i===4)ball(cell,'#ffb32a',0,.159,0,.5,.21,.53);
  }
  solid(comb);
  // Te hoog gegokt? Dan krijgt de bij overal ogen: eerst op kop en borst, daarna op het achterlijf.
  const extra=kit.batch(bee,bake((g,{ball:orb})=>{
    orb(g,'#ffb634',0,0,0,1,1,.62);
    shiny(orb(g,'#1d1630',0,0,.26,.8,.8,.55),.9);
    orb(g,'#eef9ff',-.28,.34,.74,.2,.2,.1);
  }),matte(),700);
  const skins=[[[0,.008,1.231],[.88,.84,.784],0],[[0,0,.16],[.93,.91,1.05],0],[[0,.02,-1.38],[.83,.83,1.3],0]];
  const face=new THREE.Vector3(),front=new THREE.Vector3(0,0,1);
  function cover(n) {
    const total=tamed(n,200,700), size=Math.min(.2,2.15/Math.sqrt(total+30));
    extra.update(n>11?Math.round(total)-2:0,(o,i)=>{
      const k=(i*.61803+.12)%1, [c,r]=skins[k<.36?0:k<.62?1:2];
      // Vooral de kant die je ziet: boven en opzij.
      const u=(i*.7548777+.31)%1, a=((i*.5698403+.17)%1)*tau, y=1-1.25*u, w=Math.sqrt(1-y*y);
      face.set(Math.sin(a)*w,y,Math.cos(a)*w);
      o.position.set(c[0]+face.x*r[0],c[1]+face.y*r[1],c[2]+face.z*r[2]);
      face.set(face.x/r[0],face.y/r[1],face.z/r[2]).normalize();
      o.quaternion.setFromUnitVectors(front,face);
      o.scale.setScalar(size);
    });
  }
  let turned=0;
  return {
    height:7.6,width:8,dir:[3.35,5.8,10],halo:'#89ffcf',
    set(n,real){
      const onHead=n>0;
      eyes[0].visible=onHead&&n>1;
      eyes[1].visible=onHead;
      dots.forEach((m,i)=>{m.visible=onHead&&n<=11&&i<n-2;});
      cover(n);
      turned=n>11?.62:onHead?(real?.35:.126):-1.557;
    },
    update(t,dt){
      const k=1.109;
      bee.scale.setScalar(k);comb.scale.setScalar(k);
      bee.position.y=.57+.148*Math.sin(2.55*t);
      bee.rotation.y=turned+.143*Math.sin(.82*t);
      bee.rotation.x=-.11+.056*Math.sin(1.48*t);
      wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*(.46+.245*Math.sin(15*t));});
      comb.rotation.y=Math.sin(.35*t)*.089;
      comb.position.y=-1.613;
    },
  };
}

export default [honeybee,hiccups,oven];
