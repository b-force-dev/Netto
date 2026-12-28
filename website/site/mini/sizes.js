import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { compare } from './compare.js';
import { giantRabbit } from './pets.js';
import { panelHeight } from './gallery.js';

function rabbit(root,kit) {
  return compare(root,kit,art=>giantRabbit(art,kit),{axis:'x',tilt:1.946,halo:'#96f4d0'});
}

// In Wick heeft het korte stuk straat één bistrodeur. De trottoirband loopt over de hele lengte.
function corner(root,kit) {
  const street=bake((art,{group,box,ball,rod,disc})=>{
    const slate='#273650',kerb='#b9b8b2',stone='#edc18d',sand='#e9aa70',gold='#fdcf70';
    const timber='#144c52',light='#fff2ca';
    box(art,slate,0,.062,.736,4.231,.123,4.291,.051);
    box(art,'#454e64',0,.129,1.5,4.21,.084,2.733,.027);
    for(let i=0;i<5;i++)box(art,light,(i-2)*.86,.178,1.599,.496,.018,.098);
    for(const z of [2.611,2.708])box(art,'#eeb44f',0,.175,z,4.162,.014,.046);
    for(const z of [.323,.415])box(art,'#eeb44f',0,.175,z,4.162,.014,.038);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.527;
      box(art,i%2 ? '#c1c3ba':'#b7b6ac',x,.207,-.462,.524,.179,1.38,.023);
      box(art,kerb,x,.236,.13,.514,.195,.207,.026);
    }
    const front=group(art,0,.299,-.562);
    front.scale.y=1.42;
    box(front,'#ca8854',0,1.762,-.423,4.084,3.523,.848,.049);
    box(front,stone,0,1.742,-.046,4.012,3.487,.177);
    for(const s of [-1,1]) {
      for(let j=0;j<10;j++){
        const w=j%2?.387:.276;
        box(front,j%3?stone:sand,s*(2.031-w/2),.187+j*.347,.066,w,.344,.184,.023);
      }
    }
    box(front,slate,0,3.554,-.35,4.17,.169,1.155,.054);
    box(front,'#ffe2ac',0,3.392,-.023,4.159,.134,.474,.018);
    box(front,timber,0,1.251,.139,3.283,2.526,.177,.056);
    box(front,'#14303d',0,.984,.26,.951,1.969,.143);
    box(front,'#23666a',0,.973,.344,.816,1.911,.091);
    for(const s of [-1,1]){
      box(front,'#0e3039',s*1.046,1.168,.245,.878,1.911,.072);
      shine(box(front,'#f9b753',s*1.046,1.262,.297,.757,1.433,.064),.72);
      box(front,light,s*.968,1.381,.334,.424,.936,.015);
      box(front,timber,s*1.047,1.26,.352,.059,1.461,.047);
      box(front,timber,s*1.047,1.383,.352,.823,.055,.049);
      box(front,'#246767',s*1.046,.549,.351,.98,.088,.192,.019);
      for(const x of [.54,1.568]) {
        box(front,'#257277',s*x,1.069,.34,.117,2.149,.176,.027);
        box(front,'#0f464c',s*x,.293,.365,.171,.585,.19,.021);
      }
      box(front,'#133f43',s*.171,.326,.399,.304,.457,.049,.022);
    }
    box(front,gold,0,1.378,.396,.643,.839,.049,.026);
    box(front,timber,0,1.424,.438,.679,.051,.041);
    shine(ball(front,gold,-.3,.819,.471,.055));
    box(front,kerb,0,.04,.472,.997,.118,.415,.024);
    // Markies met een geschulpte rand en twee smeedijzeren steunen.
    for(const s of [-1,1]){
      rod(front,slate,[s*1.588,1.813,.31],[s*1.588,2.351,.872],.025);
      rod(front,slate,[s*1.588,2.631,.31],[s*1.588,2.351,.872],.026);
    }
    for(let i=0;i<13;i++){
      const x=(i-6)*.274,col=i%2 ? light : '#cc3d2c';
      box(front,col,x,2.556,.561,.273,.086,.968,.022).rotation.x=.409;
      box(front,col,x,2.271,1.002,.274,.188,.064,.022);
      disc(front,col,x,2.193,1.004,.137,.063,.137,20).rotation.x=Math.PI/2;
    }
    box(front,timber,0,2.948,.192,3.481,.336,.192,.041);
    for(const s of [-1,1])box(front,gold,s*.94,2.937,.305,1.222,.027,.02);
    // Een bestekje op het uithangbord, zonder tekst in de spelwereld.
    for(const s of [-1,1])rod(front,gold,[.072*s,2.83,.322],[-.082*s,3.049,.322],.019);
    ball(front,gold,.059,3.019,.329,.046,.057,.015);
    for(let i=0;i<3;i++)rod(front,gold,[-.061+i*.021,2.994,.329],[-.106+i*.021,3.051,.329],.009);
  });
  return compare(root,kit,art=>{
    const house=kit.mesh(art,street,matte());
    house.rotation.y=-.186;
  },{axis:'x',tilt:4.15,halo:'#ffc87c'});
}

export default [panelHeight,rabbit,corner];
