import { rnd } from '../worlds.js';
import { cake, cakeFrame, DECK } from './ages.js';

const ivory='#fff7e2', black='#11142b', gold='#f5b740';

// Gestileerde vleugel met open deksel, een pedaal en een blad op de lessenaar.
function grand(root,kit) {
  const {group,box,ball,rod,plate,disc,solid}=kit;
  const piano=group(root,0,.07,0);
  const body=group(piano);
  const outline=[[-2,-.89],[2,-.89],[2,-.06],[1.94,.37],[1.68,.78],[1.3,1.01],
    [.65,1.19],[.32,1.41],[.12,1.81],[.05,2.4],[-.1,2.82],[-.4,3.06],[-.75,3.14],
    [-1.34,3.12],[-1.7,2.99],[-1.91,2.7],[-2,2.2]];
  const shell=plate(body,black,outline,.71,.055);
  shell.rotation.x=-Math.PI/2;
  const trim=plate(body,gold,outline,.03,.012);
  trim.rotation.x=-Math.PI/2;
  trim.position.y=.377;
  const soundboard=plate(body,'#9b5327',outline,.04,.018);
  soundboard.rotation.x=-Math.PI/2;
  soundboard.position.y=.409;
  soundboard.scale.set(.93,.92,1);
  for(let i=0;i<20;i++) {
    const x=-1.73+i*.18;
    const length=i<9 ? 2.85 : i<11 ? 2.1-.39*(i-9) : 1.28-(i-10)*.075;
    rod(body,'#ffcb64',[x,.462,.32],[x,.462,-length],.012);
  }
  for(const [x,z] of [[-1.68,1.08],[1.68,1.08],[-1.05,-2.61]]){
    disc(body,black,x,-1.25,z,.122,1.58,.211,8);
    disc(body,gold,x,-1.94,z,.14,.205,.135);
    disc(body,black,x,-.62,z,.22,.21,.25);
    ball(body,gold,x,-2.11,z,.13);
  }
  for(const x of [-.26,.26])disc(body,black,x,-1.22,.81,.063,1.45);
  box(body,black,0,-1.89,.81,.86,.17,.27,.04);
  for(const x of [-.24,0,.24])box(body,gold,x,-1.99,1,.115,.09,.43,.045);
  box(body,black,0,-.344,1.15,4.14,.36,1.22,.08);
  for(const x of [-1.95,1.95])box(body,'#202544',x,.04,1.22,.24,.68,1.09,.075);
  box(body,'#c6862f',0,-.375,1.766,3.95,.055,.022);
  box(body,'#ea473a',0,.02,.99,3.67,.045,.086);
  for(let i=0;i<28;i++){
    const x=(i-13.5)*.13;
    box(body,ivory,x,-.078,1.39,.122,.18,.78,.014);
    if(![2,6].includes(i%7))box(body,black,x+.067,.081,1.213,.074,.137,.483,.012);
  }
  const stand=group(body,0,.528,.64);
  stand.rotation.x=-.255;
  box(stand,black,0,.35,0,1.64,.94,.085,.045);
  for(const sign of [-1,1]){
    const page=group(stand,0,0,.11);
    page.rotation.y=sign*.095;
    box(page,ivory,sign*.361,.4,0,.719,.83,.03);
    for(let i=0;i<10;i++)box(page,'#746e6c',sign*.363,.174+i*.043+Math.floor(i/5)*.104,.018,.57,.012,.008);
    for(let i=0;i<8;i++)ball(page,black,sign*(.134+i%4*.143),.17+Math.floor(i/4)*.32+rnd(i*sign)*.173,.03,.03,.024,.016);
  }
  const hinge=group(body,-2,.552,0);
  hinge.rotation.z=.485;
  const lid=plate(hinge,'#1a2141',outline,.13,.055);
  lid.rotation.x=-Math.PI/2;
  lid.position.x=2;
  rod(body,black,[1.54,.46,-.21],[.91,2.07,-.12],.049);
  solid(body);

  const notes=[[-2.52,1.4,.74],[2.43,.97,.85],[1.84,2.65,.58]].map(([x,y,s],i)=>{
    const note=group(piano,x,y,.81);
    const color=i===0?'#62eada':'#ffd350';
    ball(note,color,-.13,0,0,.26,.185,.107).rotation.z=.28;
    rod(note,color,[.077,0,0],[.077,.81,0],.059);
    const flag=plate(note,color,[[.048,.86],[.215,.784],[.43,.618],[.48,.446],[.459,.31],[.345,.48],[.08,.64]],.073,.01);
    flag.rotation.y=.19;
    note.scale.setScalar(s);
    note.rotation.z=i===1 ? -.22:.22;
    solid(note);
    return {note,y};
  });
  const tempo=1.19;
  return {
    update(t){
      piano.rotation.y=.04+Math.sin(.46*t)*.125;
      notes.forEach(({note,y},i)=>{
        note.position.y=y+.2*Math.sin(t*tempo+i*1.72);
        note.rotation.y=.19+.3*Math.sin(.83*t+i);
      });
    },
  };
}

export function firstSymphony(root,kit) {
  const top=cake(root,kit,{cream:'#fff0cd',sponge:'#7851c5',accent:'#f5ba40',front:true});
  const subject=kit.group(root,0,DECK+1.107,.194);
  subject.rotation.y=-.217;
  subject.scale.setScalar(.51);
  const piano=grand(subject,kit);
  return {
    ...cakeFrame,halo:'#c4b1ff',
    set:top.set,
    update(t,dt){top.update(t,dt);piano.update(t);},
  };
}
