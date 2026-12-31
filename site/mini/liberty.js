// Puzzel 15. Het huisje en de vuurtoren worden ook in heights.js gebruikt.
import { bake } from '../craft.js';
import { bigben } from './bigben.js';
import { grand } from './grand.js';
import { indexFinger } from './indexfinger.js';

export const home=()=>bake((g,{ box,plate,disc })=>{
  box(g,'#fff0d6',0,.32,0,.7,.64,.6); plate(g,'#fff0d6',[[-.35,.62],[0,.92],[.35,.62]],.58,.005);
  for (const s of [-1,1]) { box(g,'#d8553f',s*.2,.79,0,.6,.06,.74).rotation.z=-s*.71; box(g,'#3d78b5',s*.18,.42,.3,.14,.18,.03); }
  box(g,'#7b4a33',0,.14,.3,.15,.28,.04); box(g,'#b4513b',.2,.95,-.1,.1,.22,.1);
  disc(g,'#7b4a33',.56,.12,.1,.03,.24); disc(g,'#3c9a62',.56,.5,.1,.2,.6,.01,9);
});
export const lighthouse=()=>bake((g,{ disc,ball,flat })=>{
  for (let i=0; i<6; i++) disc(g,i%2?'#fff4e4':'#e2504a',0,.17+i*.3,0,.42-i*.035,.3,.385-i*.035,20);
  disc(g,'#d9c3a5',0,.02,0,.62,.08,.55,20); disc(g,'#2b3358',0,1.86,0,.33,.07); disc(g,'#ffe58a',0,2.02,0,.17,.27);
  disc(g,'#e2504a',0,2.27,0,.25,.24,.02,16); ball(g,'#2b3358',0,2.42,0,.045);
});

export default [bigben,grand,indexFinger];
