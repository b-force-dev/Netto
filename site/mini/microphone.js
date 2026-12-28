import { bake, shine } from '../craft.js';
import { blot, matte } from '../studio.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';

// Losse studiomic met metalen rooster en gekruiste elastieken in de ophanging.
function capsule(root,kit){
  const {group,ball,box,rod,ring,disc,lathe,curve,solid}=kit;
  const mic=group(root),hardware=group(mic);
  const gold='#efb348',light='#ffe294',ink='#172339',body='#2e415b',steel='#6682a4';
  lathe(hardware,body,[[0,-2.523],[.412,-2.523],[.558,-2.416],[.698,-1.746],[.713,.146],[.742,.272],[0,.272]],42);
  lathe(hardware,'#60422b',[[0,.211],[.82,.211],[.804,1.763],[.704,2.112],[.513,2.334],[.316,2.422],[0,2.454]],48);
  for(const [y,r,d,c] of [[.271,.857,.186,gold],[.437,.841,.069,light],[-2.385,.572,.146,ink],[-1.761,.755,.093,steel],[-.046,.739,.151,ink]]){
    disc(hardware,c,0,y,0,r,d,r,44);
  }
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    const points=[[.41,.822],[1.68,.821],[1.962,.774],[2.219,.648],[2.396,.436],[2.471,.176],[2.477,.017]];
    curve(hardware,gold,points.map(([y,r])=>[r*Math.sin(a),y,r*Math.cos(a)]),.024);
  }
  for(let i=0;i<19;i++){
    const y=.516+i*.1;
    const r=y<1.726?.823:.82*Math.sqrt(1-((y-1.727)/.76)**2);
    ring(hardware,i%3?gold:light,0,y,0,r,.024).rotation.x=Math.PI/2;
  }
  for(const y of [-.566,-1.479]){
    ring(hardware,ink,0,y,0,1.136,.069).rotation.x=Math.PI/2;
    ring(hardware,steel,0,y,0,1.132,.033).rotation.x=Math.PI/2;
  }
  for(let i=0;i<10;i++){
    const a=tau*i/10,point=(v,y,r)=>[r*Math.sin(v),y,r*Math.cos(v)];
    for(const s of [-1,1])rod(hardware,'#c7c9c8',point(a,-.569,1.135),point(a+s*.654,-1.481,1.135),.021);
    rod(hardware,ink,point(a,-1.492,1.133),point(a,-1.417,.675),.054);
  }
  box(hardware,ink,0,-.437,.705,.388,.523,.092,.057);
  disc(hardware,gold,0,-.369,.782,.121,.094).rotation.x=Math.PI/2;
  ball(hardware,'#7df6e3',0,-.149,.769,.052);
  rod(hardware,ink,[.416,-1.276,-.678],[1.992,-1.647,-.584],.111);
  rod(hardware,steel,[1.947,-1.673,-.612],[1.947,-.277,-.612],.079);
  disc(hardware,ink,1.959,-.33,-.591,.172,.603);
  curve(hardware,ink,[[0,-2.45,0],[.283,-2.89,.058],[1.196,-2.881,-.118],[1.427,-2.348,-.354],[1.21,-1.499,-.604]],.048);
  solid(hardware);
  return mic;
}

// Elk staafje is één woord, zonder leesbare tekst. Ze wervelen in het echte tempo om de microfoon:
// alle woorden komen in dertig seconden precies één keer voorbij.
const WORDS=1500, LOW=-2.75, HIGH=3.9;
function whirl(root,kit) {
  const bars=kit.batch(root,bake((g,{box})=>{ shine(box(g,'#ffffff',0,0,0,1,.26,.13,.06),.35); }),matte(),WORDS);
  const paint=['#ffd23f','#ffffff','#4fe3ff','#ff6fae','#ffd23f','#8dffc9','#ffffff'];
  let want=0, now=0, flow=0;
  return {
    set(n) { want=tamed(n,700,WORDS); if (!n) now=0; },
    update(t,dt) {
      now+=(want-now)*glide(dt,6); if (Math.abs(want-now)<.04) now=want;
      const n=now, size=1.34/Math.sqrt(1+n/95), step=.8*size, turns=Math.max(.8,n*step/(tau*2.55));
      flow+=dt*Math.min(14,want/30);
      const whole=Math.floor(flow), part=flow-whole;
      bars.update(Math.ceil(n-1e-6),(o,i)=>{
        const q=Math.min(1,(i+part)/Math.max(n,1)), a=.25+turns*tau*q**.86, r=1.32+2.55*q, word=((i-whole)%997+997)%997;
        const low=1.7*6/(n+6), y=LOW+low+(HIGH-low)*q**1.12;
        o.position.set(Math.sin(a)*r,y+.1*Math.sin(a*2+t*.8),Math.cos(a)*r);
        o.rotation.set(0,a,-.04);
        const least=.25+.65*8/(n+8), ends=Math.min(1,q*n*.7+least,(1-q)*n*.7+least);
        o.scale.set(size*(.36+.44*rnd(word))*ends,size*ends,size*ends);
        return paint[word%paint.length];
      });
    },
  };
}

export function microphone(root,kit) {
  const mic=capsule(root,kit), words=whirl(root,kit);
  const shadow=blot(root,2.4,1.7,'#1b1638',.5,-3.35);
  return {
    height:7.7,width:7.4,dir:[.6,3.1,10],look:[0,-.1,0],halo:'#92c4ff',
    set:words.set,
    update(t,dt) {
      mic.position.set(0,.1+.05*Math.sin(t*1.5),0); mic.scale.setScalar(1.08);
      mic.rotation.set(.04,.25+.15*Math.sin(t*.6),-.13+.03*Math.sin(t*.9));
      words.update(t,dt); shadow.material.opacity=.5;
    },
  };
}
