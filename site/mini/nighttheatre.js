/* Een oud anatomisch theater bij nacht: houten ringen vol balusters die trapsgewijs omhoog gaan, hoge ramen met maanlicht en een koepel.
   Het midden is (0,0,0) op het tafelblad; de vloer ligt op FLOOR. De kant van de kijker (+z) blijft open. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { baking, bake, shine } from '../craft.js';
import { slow } from '../slow.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

export const FLOOR=-2.7, TIERS=5, tier=i=>({ r:5.6+1.55*i, y:FLOOR+.95+1.42*i }), OPEN=2.35; // OPEN: halve hoek van de ringen, gemeten vanaf de achterkant
const WALNUT='#6b4430', DARK='#4a2d24', LIGHT='#87593c', WALL=14.2, HIGH=15;
export const paint=(w,h,draw,wrap)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; if (wrap) t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; };
// Een profiel [straal, hoogte] rondgedraaid over de open boog.
const sweep=(profile,sides=72,from=Math.PI-OPEN,arc=OPEN*2)=>new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),sides,from,arc);

export const hall=slow(function* () {
  const L=[], put=(g,c,gloss=.25)=>L.push([g,c,{ gloss }]);
  for (let i=0; i<TIERS; i++) {
    const { r,y }=tier(i), back=r+1.55; put(sweep([[r-.10,y-.16],[r-.10,y+.03],[r-.06,y+.06],[back,y+.06]]),WALNUT); put(sweep([[r+.02,i?y-1.36:FLOOR],[r+.02,y-.14]]),i%2?DARK:'#51322a',.1);
    put(sweep([[r-.07,y+.06],[r-.07,y+.17],[r+.07,y+.17],[r+.07,y+.06]]),LIGHT); put(sweep([[r-.09,y+1.05],[r-.12,y+1.09],[r-.12,y+1.15],[r-.07,y+1.20],[r+.07,y+1.20],[r+.12,y+1.15],[r+.12,y+1.09],[r+.09,y+1.05],[r-.09,y+1.05]]),LIGHT,.5);
    yield;
  }
  // De muur met pilasters, een lijst en de koepel met ribben.
  const top=tier(TIERS-1).y; put(sweep([[WALL,top-.2],[WALL,HIGH]],90),'#5d5273',.05); put(sweep([[WALL-.02,top+1.9],[WALL-.16,top+1.96],[WALL-.16,top+2.1],[WALL-.02,top+2.16]],90),'#8d7f9f',.1); put(sweep([[WALL,HIGH-.7],[WALL-.35,HIGH-.5],[WALL-.35,HIGH-.25],[WALL-.6,HIGH],[WALL,HIGH]],90),'#8d7f9f',.1);
  put(new THREE.SphereGeometry(WALL,60,20,0,tau,.16,Math.PI/2-.16).scale(-1,.72,1).translate(0,HIGH,0),'#4b4470',.05); yield;
  L.push([yield* baking((g,{ box })=>{
    for (let k=0; k<11; k++) { const a=Math.PI-OPEN+.05+(k+.5)*(OPEN*2-.1)/11, p=g.children.length; const q=box(g,'#5a4d74',Math.sin(a+.19)*(WALL-.1),(top+2+HIGH)/2,Math.cos(a+.19)*(WALL-.1),.62,HIGH-top-2.4,.3); q.rotation.y=a+.19; }
  }),null]);
  return join(L);
});
export const baluster=()=>{ const g=new THREE.LatheGeometry([[.055,0],[.055,.08],[.03,.13],[.062,.30],[.075,.38],[.05,.55],[.028,.70],[.028,.74],[.05,.80],[.05,.89]].map(p=>new THREE.Vector2(...p)),7); return join([[g,LIGHT,{ gloss:.45 }]]); };
export const posts=()=>{ const P=[]; for (let i=0; i<TIERS; i++) { const { r,y }=tier(i), n=Math.round(OPEN*2*r/.40); for (let k=0; k<=n; k++) { const a=Math.PI-OPEN+k*OPEN*2/n; P.push([Math.sin(a)*r,y+.17,Math.cos(a)*r,a,k%12===0]); } } return P; };
// De ramen: smal, met een boog en roeden. windowAt geeft plek en draai.
export const panes=Array.from({ length:11 },(_,k)=>Math.PI-OPEN+.05+(k+.5)*(OPEN*2-.1)/11);
export const paneShape=()=>{ const w=.95, h=3.6, s=new THREE.Shape(); s.moveTo(-w,0); s.lineTo(w,0); s.lineTo(w,h); s.absarc(0,h,w,0,Math.PI); s.lineTo(-w,0); return new THREE.ShapeGeometry(s,20); };
export const paneFrame=()=>bake((g,{ box,mesh })=>{ const c='#3b3050'; for (const s of [-1,1]) box(g,c,s*.98,1.8,.05,.14,3.7,.22); box(g,c,0,-.05,.12,2.3,.16,.4); mesh(g,new THREE.TorusGeometry(.98,.08,6,24,Math.PI),c,0,3.6,.05); for (const x of [-.32,.32]) box(g,c,x,2.2,.03,.05,4.4,.06); for (let i=1; i<5; i++) box(g,c,0,i*.9,.03,1.9,.05,.06); });
export const nightSky=()=>paint(256,512,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#0f1a52'); g.addColorStop(.6,'#27419a'); g.addColorStop(1,'#6f93dc'); x.fillStyle=g; x.fillRect(0,0,w,h); for (let i=0; i<70; i++) { x.fillStyle=`rgba(255,255,255,${.3+.7*rnd(i)})`; x.fillRect(rnd(i+3)*w,rnd(i+9)*h*.8,2.4,2.4); } });
export const tiles=()=>paint(256,256,(x,w)=>{ for (let j=0; j<4; j++) for (let i=0; i<4; i++) { const v=rnd(i*5+j*13), d=(i+j)%2; x.fillStyle=d?`hsl(262,14%,${26+6*v}%)`:`hsl(275,16%,${60+8*v}%)`; x.fillRect(i*w/4,j*w/4,w/4,w/4); x.strokeStyle=d?'rgba(200,190,230,.10)':'rgba(90,70,130,.18)'; x.lineWidth=1.2; for (let k=0; k<3; k++) { x.beginPath(); const X=(i+rnd(k+i))*w/4, Y=j*w/4; x.moveTo(X,Y); x.bezierCurveTo(X+20*(rnd(k)-.5),Y+20,X+40*(rnd(k+j)-.5),Y+40,X+50*(rnd(k+7)-.5),Y+w/4); x.stroke(); } x.strokeStyle='rgba(20,12,34,.7)'; x.strokeRect(i*w/4,j*w/4,w/4,w/4); } },true);
// De ronde snijtafel met een zware poot, en de messing voet waar de hersenen op staan.
export const table=()=>bake((g,{ disc,lathe,box })=>{ const S=shine; S(lathe(g,WALNUT,[[0,-.34],[2.05,-.34],[2.2,-.28],[2.24,-.20],[2.16,-.14],[2.22,-.08],[2.22,-.02],[2.17,0],[0,0]],72),.45); S(lathe(g,DARK,[[1.5,FLOOR],[1.5,FLOOR+.16],[1.2,FLOOR+.24],[.55,FLOOR+.42],[.36,FLOOR+.8],[.52,FLOOR+1.2],[.6,FLOOR+1.5],[.36,FLOOR+1.8],[.7,-.5],[1.3,-.34]],36),.4);
  S(disc(g,'#3a2352',0,.05,0,.86,.10,.80,60),.5); S(lathe(g,'#4a2f68',[[.80,.10],[.40,.115],[.17,.125]],44),.15); S(lathe(g,'#c9964a',[[.86,.07],[.88,.10],[.84,.125],[.80,.10]],60),.8); S(lathe(g,'#c9964a',[[.30,.115],[.28,.15],[.16,.20],[.075,.28],[.06,.44],[.10,.50],[.06,.55],[.05,.62],[.13,.72],[.24,.80],[.20,.80],[0,.74]],44),.9); });
