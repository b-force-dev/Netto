/* Het schilderij van de smiley, streek voor streek. Alles hangt aan L = log10(minuten) en loopt vloeiend door:
   een wiebelige kring in één haal, een gezicht, steeds netter ingekleurd, dan schaduw, een landschap en een deftige jurk, en ten slotte vernis met barstjes.
   Naast de kleur komt er een tweede doek: rood = hoogte van de verf, groen = ruwheid. Zo glimt natte verf en zie je de haren van de kwast. */
import { rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { noise } from '../clay.js';
import { tau } from './kit.js';

export const W=896, H=1024, X=W/2, Y=H*.465, R=322;
const mix=(a,b,k)=>a+(b-a)*k, blend=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const css=([r,g,b],a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`, phase=(L,a,b)=>clamp((L-a)/(b-a));
const INK=[30,21,20], YELLOW=[255,205,24], SUNNY=[255,221,62], OCHRE=[176,92,14];

/* Eén streek: een bundel haren naast elkaar. w mag een functie zijn van de plek op de streek (0..1). */
function stroke(c,h,pts,w,tone,{ seed=1,hairs=12,dry=0,lift=1,alpha=1,rough=70,vary=.16 }={}) {
  const n=pts.length, off=pts.map((p,i)=>{ const a=pts[Math.max(0,i-1)], b=pts[Math.min(n-1,i+1)], x=b[0]-a[0], y=b[1]-a[1], l=Math.hypot(x,y)||1, k=(typeof w==='function'?w(i/(n-1)):w)/2; return [-y/l*k,x/l*k,k]; });
  for (let j=0; j<hairs; j++) {
    const s=seed*17+j*3.1, q=hairs>1?(j/(hairs-1)*2-1)*(1-.9/hairs):0, light=1+vary*(rnd(s)-.5)*2, end=Math.max(2,Math.round(n*(1-dry*rnd(s+1)))), wide=Math.max(.8,2*off[n>>1][2]/hairs*1.75), up=128+lift*(44*(rnd(s+2)-.5)+46*Math.abs(q)**4);
    const trace=x=>{ x.beginPath(); for (let i=0; i<end; i++) { const x0=pts[i][0]+off[i][0]*q, y0=pts[i][1]+off[i][1]*q; i?x.lineTo(x0,y0):x.moveTo(x0,y0); } x.stroke(); };
    c.lineWidth=h.lineWidth=wide; c.strokeStyle=css(tone.map(v=>Math.min(255,v*light)),alpha); trace(c); h.strokeStyle=css([up,rough+30*rnd(s+4),0],alpha); trace(h);
  }
}
const blob=(c,h,x,y,a,b,turn,wob,seed,tone,alpha=1)=>{ const shape=q=>{ q.beginPath(); for (let i=0; i<=40; i++) { const g=i/40*tau, k=1+wob*(Math.sin(g*2+seed)*.6+Math.sin(g*3+seed*2)*.4), u=Math.cos(g)*a*k, v=Math.sin(g)*b*k; q[i?'lineTo':'moveTo'](x+u*Math.cos(turn)-v*Math.sin(turn),y+u*Math.sin(turn)+v*Math.cos(turn)); } q.fill(); }; c.fillStyle=css(tone,alpha); shape(c); h.fillStyle=css([176,58,0],alpha); shape(h); };

/* ---------- de deftige versie ---------- : wat elke toets voor kleur krijgt */
function landscape(x,y) {
  const u=x/W, v=y/H, hill=(k,f,s)=>noise(u*f+s,k,s);
  const edge=Y+R*.80+165*Math.abs((x-X)/430)**2.1; // schouders
  if (y>edge) { const n=noise(x*.018,y*.007+2,4), q=(x-X)/W, dip=Y+R*1.0+112*(1-(q/.21)**2); if (Math.abs(q)<.21&&y<dip-9) return blend([188,122,26],[236,176,52],clamp(.75-q*1.6)); if (Math.abs(q)<.225&&y<dip+13) return blend([120,78,26],[220,170,80],noise(x*.07,y*.05,1)); return blend([22,38,36],[86,104,76],smooth(.42,.85,n)*(1-.4*Math.abs(q))); }
  let c=blend([72,104,108],[214,186,122],smooth(.0,.50,v)); c=blend(c,[232,206,150],.55*smooth(.55,.75,noise(u*3,v*9,2))*smooth(.5,.1,v));
  const m1=.40-.13*hill(1,5,3)-.05*hill(2,17,5), m2=.50-.12*hill(3,7,9)-.03*hill(4,23,2), m3=.60-.05*hill(5,6,1);
  if (v>m1) c=blend([84,118,126],[128,150,140],hill(6,19,v*9)); if (v>m2) c=blend([44,78,82],[104,122,92],noise(u*14,v*16,3)); if (v>m3) c=blend([78,72,34],[160,122,58],noise(u*11,v*13,8));
  if (v>m3) { const q=(v-m3)/(1-m3), road=.12+.10*Math.sin(q*9+1), river=.90+.07*Math.sin(q*11); if (Math.abs(u-road)<.012+.05*q) c=[206,164,98]; if (Math.abs(u-river)<.012+.05*q) c=[150,172,164]; }
  const d=Math.hypot((u-.5)*1.1,v-.45); return blend(c,[34,26,16],.48*smooth(.40,.82,d));
}
function skin(x,y) {
  const a=(x-X)/R, b=(y-Y)/R, r=Math.min(1,a*a+b*b), z=Math.sqrt(1-r), l=-.50*a-.60*b+.62*z, bounce=clamp(.55*a+.5*b)*(1-z)*.55;
  let c=l<.45?blend([96,48,10],[214,134,22],smooth(-.25,.45,l)):blend([214,134,22],[255,212,70],smooth(.45,.86,l)); c=blend(c,[255,240,170],.8*smooth(.90,1.0,l)); return blend(c,[206,120,50],bounce);
}
const BACK=1700, FACE=1050;

export function easel(newCanvas=()=>Object.assign(document.createElement('canvas'),{ width:W,height:H })) {
  const pair=()=>{ const a=newCanvas(), b=newCanvas(), c=a.getContext('2d'), h=b.getContext('2d'); for (const x of [c,h]) x.lineCap=x.lineJoin='round'; return { a,b,c,h,done:0 }; };
  const page=pair(), back=pair(), face=pair(), blank=pair(), { c,h }=page;
  // Leeg papier: een warme tint met een fijne korrel.
  blank.c.fillStyle='#fbf3e2'; blank.c.fillRect(0,0,W,H); blank.h.fillStyle='rgb(104,225,0)'; blank.h.fillRect(0,0,W,H);
  for (let i=0; i<5200; i++) { const x=rnd(i*3+1)*W, y=rnd(i*7+2)*H, l=3+9*rnd(i*5), a=rnd(i*11)*tau; blank.h.strokeStyle=`rgba(${rnd(i*13)<.5?92:118},225,0,.5)`; blank.h.lineWidth=1.3; blank.h.beginPath(); blank.h.moveTo(x,y); blank.h.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); blank.h.stroke(); if (i%4===0) { blank.c.fillStyle=`rgba(150,110,70,${.05+.07*rnd(i)})`; blank.c.fillRect(x,y,1.6,1.6); } }
  // Toetsen die erbij komen, blijven staan; gaat de gok omlaag, dan begint de laag opnieuw.
  function dabs(layer,upto,paint) { upto=Math.round(upto); if (upto<layer.done) { layer.c.clearRect(0,0,W,H); layer.h.clearRect(0,0,W,H); layer.done=0; } for (; layer.done<upto; layer.done++) paint(layer.done); }
  const line=(x,y,a,l,bend)=>Array.from({ length:6 },(_,i)=>{ const q=i/5-.5; return [x+Math.cos(a)*l*q*2-Math.sin(a)*bend*(q*q*4-1),y+Math.sin(a)*l*q*2+Math.cos(a)*bend*(q*q*4-1)]; });
  const dabBack=i=>{ const f=i/BACK, x=((i*.7548777+.2)%1)*W, y=((i*.5698403+.4)%1)*H, big=mix(1,.34,smooth(0,.7,f)); if (Math.hypot(x-X,y-Y)<R-46) return; const v=y/H, low=y>Y+R*.80+165*Math.abs((x-X)/430)**2.1, a=low?1.45+.5*(x-X)/W+.3*(rnd(i)-.5):v<.42?.12*(rnd(i)-.5)+.2*Math.sin(x*.01):(rnd(i+3)-.5)*1.1; const fine=low&&f>.35?.55:1; stroke(back.c,back.h,line(x,y,a,(52*big+10)*fine,7*(rnd(i+5)-.5)),(50*big+8)*fine,blend([246,232,204],landscape(x,y),.45+.55*smooth(.02,.45,f)),{ seed:i,hairs:Math.round(9*big+3),dry:.3,rough:110,vary:.10 }); };
  const dabFace=i=>{ const f=i/FACE, q=(i*.7548777+.1)%1, a=((i*.5698403+.3)%1)*tau, r=Math.sqrt(q)*(R-4), x=X+Math.cos(a)*r, y=Y+Math.sin(a)*r, big=mix(1,.42,smooth(0,.75,f)), t=Math.atan2(y-Y+R*.45,x-X+R*.4)+Math.PI/2; stroke(face.c,face.h,line(x,y,t,34*big+7,5*big),36*big+6,blend(SUNNY,skin(x,y),.22+.78*smooth(.05,.6,f)),{ seed:i+7,hairs:Math.round(6*big+3),dry:.25,rough:92,vary:.07 }); };
  const cracks=Array.from({ length:190 },(_,i)=>{ let x=rnd(i*3+1)*W, y=rnd(i*5+2)*H, a=i%2?rnd(i)*.7-.35:Math.PI/2+rnd(i)*.7-.35; return Array.from({ length:10 },(_,j)=>{ const p=[x,y]; a+=(rnd(i*7+j)-.5)*.9; x+=Math.cos(a)*15; y+=Math.sin(a)*15; return p; }); });

  function draw(L,on) {
    c.globalAlpha=h.globalAlpha=1; c.drawImage(blank.a,0,0); h.drawImage(blank.b,0,0); if (!on) return;
    const sloppy=1-smooth(0,2.0,L), rim=(a,k=1)=>R*(1+k*(.052*sloppy+.003)*(Math.sin(a*2+.6)+.7*Math.sin(a*3+2)+.35*Math.sin(a*7))), at=(a,r)=>[X+Math.sin(a)*r,Y-Math.cos(a)*r];
    const far=phase(L,1.9,3.15); dabs(back,far*BACK,dabBack); if (far) { c.drawImage(back.a,0,0); h.drawImage(back.b,0,0); }
    // Een haastige kring: begint dik, eindigt droog en sluit net niet.
    const turn=tau*mix(.955,1.06,smooth(0,.55,L)), drift=.10*(1-smooth(.1,1.1,L)), from=.42, loop=Array.from({ length:90 },(_,i)=>{ const q=i/89, a=from+q*turn; return at(a,rim(a)*(1+drift*(q-.35))-20); });
    const fill=phase(L,.24,1.5), LINES=25;
    c.save(); h.save(); if (L>1.55) { const k=1+.14*(1-smooth(1.55,2.1,L)); for (const x of [c,h]) { x.beginPath(); for (let i=0; i<=90; i++) { const a=i/90*tau; x[i?'lineTo':'moveTo'](...at(a,rim(a)*k)); } x.clip(); } }
    for (let m=0; m<Math.ceil(fill*LINES); m++) { // schuine halen, kriskras door elkaar en eerst slordig over de rand
      const i=(m*11+3)%LINES, o=-R+(i+.5)/LINES*2*R, half=Math.sqrt(Math.max(0,R*R-o*o))*(.97+.30*sloppy*(rnd(i+3)-.35)), done=clamp(fill*LINES-m), s=i%2?1:-1, C=Math.cos(-.42), S=Math.sin(-.42), pts=Array.from({ length:12 },(_,j)=>{ const q=(j/11*done*2-1)*s*half, v=o+9*sloppy*Math.sin(j*.7+i); return [X+q*C-v*S,Y+q*S+v*C]; });
      stroke(c,h,pts,37+9*rnd(i),i%3?YELLOW:SUNNY,{ seed:i+40,hairs:13,dry:.22*sloppy,vary:.05+.05*sloppy }); }
    const coat=phase(L,1.55,2.3); for (let i=0; i<Math.ceil(coat*30); i++) { const o=-R+(i+.5)/30*2*R, half=Math.sqrt(R*R-o*o)+12, bend=.32*Math.sqrt(R*R-o*o)*(o/R); stroke(c,h,Array.from({ length:14 },(_,j)=>{ const q=j/13*2-1; return [X+q*half,Y+o+bend*(1-q*q)]; }),30,blend(YELLOW,SUNNY,.4+.4*rnd(i)),{ seed:i+90,hairs:11,vary:.035,alpha:.85*clamp(coat*30-i),lift:.7 }); }
    const deep=phase(L,1.75,3.2); dabs(face,deep*FACE,dabFace); if (deep) { c.drawImage(face.a,0,0); h.drawImage(face.b,0,0); } c.restore(); h.restore();
    stroke(c,h,loop,q=>mix(50,30,smooth(0,.9,L))*(1-.25*sloppy*q),blend(YELLOW,[204,122,20],.85*phase(L,1.75,3)),{ seed:3,hairs:13,dry:.10*sloppy,vary:.09,alpha:1-phase(L,2.4,3.1) });
    // De omtrek in oker, steeds strakker, en later weer zacht zoals een oude meester dat doet.
    const line2=smooth(.45,1.9,L)*(1-.55*smooth(2.4,3.4,L)); if (line2>.02) stroke(c,h,Array.from({ length:91 },(_,i)=>at(i/90*tau,rim(i/90*tau)+1)),3+9*line2,blend(OCHRE,[70,34,10],phase(L,2,3.4)),{ seed:8,hairs:4,vary:.1,alpha:line2,lift:.8 });
    const blush=phase(L,1.5,2.5); if (blush) for (const s of [-1,1]) { const g=c.createRadialGradient(X+s*196,Y+52,4,X+s*196,Y+52,74); g.addColorStop(0,`rgba(238,98,52,${.46*blush})`); g.addColorStop(1,'rgba(238,98,52,0)'); c.fillStyle=g; c.fillRect(X-R,Y-R,R*2,R*2); }

    /* Het gezicht: eerst twee kladden en een kromme streep. */
    const neat=smooth(.3,1.9,L), eye=(s,a,seed)=>{ const k=phase(L,a,a+.13); if (!k) return; const e=smooth(0,1,k), x=X+s*mix(112,104,neat)+(s<0?-16:8)*(1-neat), y=Y-82+(s<0?18:-14)*(1-neat);
      blob(c,h,x,y,mix(s<0?25:35,27,neat)*e,mix(s<0?38:29,49,neat)*e,mix(s*.3,s*.07,neat),.26*(1-neat)+.01,seed,INK);
      const lid=phase(L,1.9,2.9); if (lid) { stroke(c,h,Array.from({ length:14 },(_,i)=>{ const q=i/13*2-1; return [x+q*52,y-74+22*q*q+s*q*6]; }),q=>13*Math.sin(Math.PI*clamp(q,.06,.94)),blend([150,78,16],[86,42,12],lid),{ seed:seed+2,hairs:4,alpha:.75*lid }); }
      const glint=phase(L,1.35,2.2); if (glint) { blob(c,h,x-9,y-20,8*glint,13*glint,.25,0,1,[255,250,232],.95); if (L>2.4) blob(c,h,x+8,y+22,8,6,-.3,0,1,[150,92,40],.6*phase(L,2.4,3)); } };
    eye(-1,.03,1); eye(1,.14,4);
    const grin=phase(L,.20,.46); if (grin) { const N=36, pts=Array.from({ length:N },(_,i)=>{ const q=(i/(N-1)*grin)*2-1, a=q*1.13; return [X+Math.sin(a)*(208+4*neat)+(1-neat)*(9*Math.sin(q*7)+14*q*q),Y+14+Math.cos(a)*206-(1-neat)*(22*q+10*Math.sin(q*5))]; });
      stroke(c,h,pts,q=>mix(25-7*q,8+27*Math.sin(Math.PI*clamp(q,.03,.97))**.8,neat),INK,{ seed:21,hairs:8,dry:.2*(1-neat),vary:.25 });
      const under=phase(L,2.1,3.1); if (under) { stroke(c,h,Array.from({ length:20 },(_,i)=>{ const a=(i/19*2-1)*.72; return [X+Math.sin(a)*238,Y+14+Math.cos(a)*236]; }),q=>16*Math.sin(Math.PI*clamp(q,.05,.95)),[255,216,96],{ seed:31,hairs:5,alpha:.5*under }); for (const s of [-1,1]) blob(c,h,X+s*204,Y+98,11,17,s*.5,.05,2,[140,72,14],.5*under); } }
    const old=phase(L,3.0,4.3); if (old) { c.globalCompositeOperation='multiply'; c.fillStyle=`rgba(222,172,100,${.48*old})`; c.fillRect(0,0,W,H); c.globalCompositeOperation='source-over'; h.fillStyle=`rgba(128,46,0,${.30*old})`; h.fillRect(0,0,W,H); }
    const crack=phase(L,3.4,4.5)*cracks.length; for (let i=0; i<crack; i++) for (const [x,s,w] of [[c,'rgba(52,28,10,.42)',1.3],[h,'rgba(40,200,0,.8)',2]]) { x.strokeStyle=s; x.lineWidth=w; x.beginPath(); cracks[i].forEach((p,j)=>x[j?'lineTo':'moveTo'](...p)); x.stroke(); }
  }
  return { colour:page.a, relief:page.b, draw };
}

/* Voorstudies voor aan de muur: acht vellen potlood en verf op één plaat. */
export function studies(x,S) {
  const pen=(w,c='#4a3a34')=>{ x.lineWidth=w; x.strokeStyle=c; x.lineCap='round'; }, ring=(r,a=0,b=tau,cx=0,cy=0)=>{ x.beginPath(); x.arc(cx,cy,r,a,b); x.stroke(); }, dot=(a,b,p,q,c='#2a201e')=>{ x.fillStyle=c; x.beginPath(); x.ellipse(a,b,p,q,0,0,tau); x.fill(); };
  const face=(k=1)=>{ dot(-22*k,-20*k,6*k,11*k); dot(22*k,-20*k,6*k,11*k); pen(6*k,'#2a201e'); ring(40*k,.45,Math.PI-.45,0,4*k); };
  const L=[()=>{ dot(0,0,78,78,'#ffcf2a'); pen(3); ring(78); face(1.2); },
    ()=>{ pen(1.6); for (const r of [78,76,80]) ring(r,.3*r,.3*r+5.6); for (const q of [-40,0,40]) { x.beginPath(); x.moveTo(-95,q); x.lineTo(95,q); x.moveTo(q,-95); x.lineTo(q,95); x.stroke(); } face(1); },
    ()=>{ for (let i=0; i<6; i++) { const y=-74+i*30; pen(3+i); ring(50+i*3,.5+.1*i,Math.PI-.5-.05*i,(i%2)*14-7,y-42); } },
    ()=>{ for (let i=0; i<9; i++) dot((i%3-1)*50,(Math.floor(i/3)-1)*56,5+2*i%9+2,10+i,'#2a201e'); },
    ()=>{ const g=x.createRadialGradient(-26,-30,8,0,0,82); g.addColorStop(0,'#fff0a0'); g.addColorStop(.5,'#f0b024'); g.addColorStop(1,'#8a4a12'); dot(0,0,80,80,g); face(1.15); },
    ()=>{ dot(0,0,74,74,'#ffd84a'); dot(-24,-22,6,12); dot(24,-22,6,12); pen(8,'#2a201e'); ring(42,Math.PI+.5,-.5,0,58); pen(7,'#c2382c'); x.beginPath(); x.moveTo(-92,-92); x.lineTo(92,92); x.moveTo(92,-92); x.lineTo(-92,92); x.stroke(); },
    ()=>{ for (let i=0; i<4; i++) { x.save(); x.translate((i%2)*96-48,Math.floor(i/2)*100-50); x.scale(.5,.5); dot(0,0,78,78,['#ffcf2a','#f7a23a','#f4e06a','#e9c02a'][i]); pen(5); ring(78); face(1.1); x.restore(); } },
    ()=>{ pen(2); ring(86); ring(60); ring(34); for (let i=0; i<12; i++) { const a=i/12*tau; x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(a)*92,Math.sin(a)*92); x.stroke(); } face(1.1); }];
  L.forEach((f,i)=>{ x.save(); x.translate((i%4)*S,Math.floor(i/4)*S*1.2); x.fillStyle=['#fbf0da','#f4e6cb','#fdf5e4','#f0e2c8'][i%4]; x.fillRect(0,0,S,S*1.2); x.translate(S/2,S*.6); x.scale(S/220,S/220); f(); x.restore(); });
}
