import * as THREE from 'three';
import { person } from '../animals.js';
import { loft } from '../craft.js';
import { matte } from '../studio.js';
import { compare } from './compare.js';
import { tau } from './kit.js';

function height(root,kit){
  const {group,mesh,box,ball,solid}=kit;
  let measure;
  const marks=kit.batch(root,new THREE.BoxGeometry(1,1,1),'#734138',100);
  let top;
  const figure=compare(root,kit,art=>{
    const walker=mesh(art,person('stand',{coat:'#328f91',legs:'#393563',shoe:'#632e36',skin:'#bd7853',hair:'#33212a'}),matte());
    walker.rotation.y=-.246;
    const h=new THREE.Box3().setFromObject(walker,true).getSize(new THREE.Vector3()).y;
    top=h;
    measure=group(art,.229,0,-.076);
    box(measure,'#e28d4a',0,h*.5,0,.064,h,.044,.008);
    box(measure,'#ffde82',-.001,h*.5,.024,.062,h,.006);
    for(const y of [.014,h-.014]){
      box(measure,'#ff6638',-.126,y,.067,.336,.026,.172,.008);
      box(measure,'#d6482d',.006,y,.018,.089,.027,.093,.003);
      ball(measure,'#ffe6a4',.006,y,.157,.007);
    }
    solid(measure);
    measure.add(marks.mesh);
  },{axis:'y',tilt:1.021,halo:'#9deedf'});
  return {...figure,set(n){
    // Kleinere schattingen hebben al een losse centimeterlat naast het model.
    measure.visible=n>=48;
    if(measure.visible){
      const step=5*10**Math.max(0,Math.ceil(Math.log10(n/500)));
      marks.update(Math.floor(n/step),(o,i)=>{
        const w=i%2?.048:.024;
        o.position.set(-.031+w*.5,(i+1)*step/n*top,.029);
        o.scale.set(w,.004,.004);
      });
    }
    figure.set(n);
  }};
}

// Het hoogste punt van de lat, gemeten vanaf de grond, bepaalt de schaal.
function highJump(root,kit){
  const {group,box,rod,disc,solid}=kit;
  let relative;
  const setup=compare(root,kit,art=>{
    const arena=group(art);
    const blue='#284da4',light='#337cdf',gold='#ffd04c',grey='#c7d7e9',dark='#122957';
    const bar=2.628;
    box(arena,blue,0,.307,-.463,4.117,.586,1.861,.123);
    for(let i=0;i<3;i++){
      box(arena,light,(i-1)*1.346,.636,-.461,1.331,.21,1.858,.076);
      box(arena,'#4971c8',(i-1)*1.346,.337,.463,1.288,.314,.048,.025);
      box(arena,dark,(i-1)*1.346,.356,.494,.341,.074,.038,.019);
    }
    for(const s of [-1,1]){
      const x=s*2.087;
      box(arena,dark,x,.063,.844,.418,.126,.976,.049);
      box(arena,grey,x,1.44,.732,.092,2.85,.103,.015);
      box(arena,dark,x,1.398,.785,.023,2.718,.012);
      box(arena,gold,x,2.875,.729,.116,.127,.139,.022);
      for(let j=0;j<20;j++){
        const w=j%4?.04:.09;
        box(arena,'#f8f2d2',x+s*(w*.5-.014),.309+j*.119,.794,w,.018,.012);
      }
      box(arena,blue,x,bar-.102,.794,.122,.163,.149,.023);
      box(arena,gold,x,bar-.058,.896,.127,.047,.145,.013);
      const pole=disc(arena,gold,x,bar-.03,.918,.042,.41);
      pole.rotation.z=Math.PI/2;
    }
    rod(arena,'#ff562f',[-2.028,bar-.031,.921],[2.028,bar-.031,.921],.031);
    for(let i=-3;i<=3;i++)rod(arena,'#fff8dd',[i*.547-.094,bar-.031,.921],[i*.547+.094,bar-.031,.921],.033);
    solid(arena);
    relative=new THREE.Box3().setFromObject(arena,true).getSize(new THREE.Vector3()).y/bar;
  },{axis:'y',tilt:1.589,halo:'#ffdf9a'});
  return {...setup,set(n){setup.set(n*relative);}};
}

// Volledig gekleed marmeren studiemodel, met een geplooide mantel en sandalen.
function marble(art,kit){
  const {group,mesh,ball,curve,rod,box,disc,solid}=kit;
  const ivory='#e7e4dc',light='#fff9ea',shadow='#bbb9b6',curl='#cfcbc4',fold='#dad7ce';
  const figure=group(art);
  for(const s of [-1,1]){
    const x=s*.252,z=s*.115;
    const foot=group(figure,x,.031,z);
    foot.rotation.y=s*.227;
    ball(foot,shadow,0,.043,.144,.158,.08,.314);
    ball(foot,ivory,0,.098,.143,.143,.087,.257);
    for(let i=0;i<3;i++)curve(foot,light,[[-.128,.104,.018+i*.101],[.008,.216,.026+i*.104],[.131,.108,.011+i*.102]],.021);
    rod(figure,ivory,[x,.138,z],[.227*s,.84,z*.456],.132);
  }
  // Dwarsdoorsneden bepalen de silhouetlijn. De plooien lopen schuin vanuit de schouder.
  const fabric=[
    [.468,.684,.371,.011],[.558,.693,.378,.02],[1.113,.648,.341,.049],[1.762,.57,.316,.044],
    [2.089,.509,.337,.004],[2.21,.466,.31,-.014],[2.427,.492,.324,-.046],[2.924,.642,.382,-.085],
    [3.196,.699,.287,-.065],[3.292,.432,.244,-.073],[3.361,.237,.194,-.083],
  ].map(([y,rx,rz,k])=>Array.from({length:72},(_,i)=>{
    const a=tau*i/72,w=.036*Math.sin(a*13+y*.749)+.021*Math.cos(a*7-y*2.183);
    return [k+(rx+w)*Math.sin(a),y+.053*Math.cos(3*a+y),Math.cos(a)*(rz+w)];
  }));
  mesh(figure,loft(fabric),ivory);
  for(let i=0;i<5;i++){
    const f=i*.072;
    curve(figure,i%2?light:fold,[[-.42-f*.64,3.257-f*.49,.173],[-.225,3.136-f,.34],[.132,2.975-f,.377],[.465,2.831-f,.249]],.058);
  }
  curve(figure,light,[[.445,3.296,.087],[.234,2.829,.383],[.009,2.499,.396],[-.157,2.16,.332],[-.451,1.7,.258],[-.614,.864,.283],[-.541,.559,.302]],.096);
  for(const y of [2.124,2.187])disc(figure,shadow,-.014,y,.011,.526,.061,.521,42).scale.z=.666;
  ball(figure,light,-.073,2.133,.334,.12,.124,.042);
  // Linkerhand bij de schouder, rechterhand langs de mantel.
  curve(figure,fold,[[-.531,3.11,.021],[-.754,2.908,.049],[-.789,2.615,.178],[-.789,2.528,.299]],.199);
  curve(figure,ivory,[[-.814,2.487,.296],[-.819,2.653,.491],[-.677,2.911,.493],[-.476,3.083,.351]],.124);
  ball(figure,light,-.447,3.115,.334,.153,.127,.123);
  for(let i=0;i<4;i++)ball(figure,ivory,-.412+i*.031,3.056+i*.041,.406,.089,.038,.051);
  curve(figure,fold,[[.434,3.068,.022],[.655,2.891,.008],[.697,2.588,.042]],.167);
  curve(figure,ivory,[[.695,2.625,.036],[.759,2.31,.026],[.67,1.829,.11]],.123);
  ball(figure,ivory,.648,1.769,.132,.123,.155,.095);
  for(let i=0;i<4;i++)rod(figure,light,[.578+.048*i,1.727,.164],[.552+.054*i,1.556+.019*Math.abs(2-i),.184],.029);

  const head=group(figure,-.078,3.674,0);
  head.rotation.y=-.353;
  head.rotation.z=-.048;
  disc(head,ivory,0,-.345,0,.176,.344,.153);
  ball(head,ivory,0,.019,.008,.286,.399,.314);
  ball(head,ivory,0,-.161,.089,.235,.232,.213);
  ball(head,light,0,-.078,.319,.047,.105,.061).rotation.x=-.296;
  for(const s of [-1,1]){
    ball(head,fold,.269*s,-.035,.037,.057,.086,.061);
    curve(head,shadow,[[.037*s,.049,.309],[.126*s,.084,.291],[.204*s,.048,.227]],.031);
    ball(head,shadow,.113*s,.009,.298,.059,.022,.021);
    ball(head,light,.118*s,.014,.311,.039,.017,.012);
  }
  ball(head,shadow,0,-.196,.289,.083,.012,.014);
  ball(head,light,0,-.219,.283,.061,.013,.012);
  ball(head,curl,0,.182,-.036,.327,.325,.353);
  for(let i=0;i<38;i++){
    const a=i*2.4,r=Math.sqrt(i/39),z=.31*Math.cos(a)*r;
    const y=.44-.316*r*r-.147*r+.49*z;
    const x=.322*Math.sin(a)*r;
    const tuft=ball(head,i%3?curl:ivory,x,y,z,.089,.109,.087);
    tuft.rotation.z=Math.sin(i)*.78;
  }
  solid(figure);
  figure.rotation.y=.097;
}

const sculpture=(root,kit)=>compare(root,kit,art=>marble(art,kit),{axis:'y',tilt:1.417,halo:'#ffdbaa'});
export default [height,highJump,sculpture];
