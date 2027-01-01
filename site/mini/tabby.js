/* Een cyperse moederpoes en haar kittens, geboetseerd in code. De poes zit rechtop, kijkt naar +z en is twee eenheden hoog.
   Een kitten staat op y=0 en is ongeveer .8 hoog; elke houding is een eigen vorm. De kleur van een kitten zit niet in de klei:
   rood = schaduw, groen = waar wit kan zitten, blauw = waar donkere punten kunnen zitten. De vacht zelf kiest de shader per kitten. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { Body, frame } from './anatomy.js';
import { smooth } from './diorama.js';
import { coat, pelt } from './fur.js';

const both=[-1,1], tau=Math.PI*2;
const dirOf=(F,x,y,z)=>[0,1,2].map(i=>F.X.getComponent(i)*x+F.Y.getComponent(i)*y+F.Z.getComponent(i)*z);
const pin=(g,F,at,up,front)=>g.applyMatrix4(frame(F.p(...at),dirOf(F,...up),dirOf(F,...front)).matrix());
// Een oor als gebogen blad: voet in de oorsprong, punt langs +y, holle kant naar +z. in/out: kleur midden en rand.
function ear(long,wide,inner,outer,{ cup=1.1,n=8,m=8,lean=.25 }={}) {
  const pos=[], col=[], idx=[]; for (let side=0; side<2; side++) { const base=pos.length/3; for (let j=0; j<=m; j++) { const v=j/m, w=wide/2*Math.pow(1-v,.72)*(1+.35*v)+.004; for (let i=0; i<=n; i++) { const u=i/n*2-1, k=cup*w*u*u; pos.push(u*w*(1-.12*u*u),v*long,k-lean*long*v*v*.5-side*.012); const q=side?1:Math.min(1,Math.abs(u)**3+v**4); for (let c=0; c<3; c++) col.push(inner[c]+(outer[c]-inner[c])*q); if (i<n&&j<m) { const p=base+j*(n+1)+i, r=p+n+1; side?idx.push(p,r,p+1,p+1,r,r+1):idx.push(p,p+1,r,p+1,r+1,r); } } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- kittens ---------- */
const pair=(...l)=>both.map(s=>l.map(([x,y,z])=>[s*x,y,z])), WHITE=[1,1,.02], POINT=[1,.05,1], FUR=[1,.02,.02], PAW=[1,1,1];
export const POSES={
  sit:{ a:[0,.155,-.13],b:[0,.315,.02],h:[0,.535,.085],front:[.10,-.04,1],awake:1,legs:[...pair([.060,.28,.06],[.062,.15,.095],[.056,.036,.105]),...pair([.10,.13,-.10],[.155,.085,.01],[.135,.034,.10])],tail:[[0,.07,-.27],[.16,.05,-.31],[.28,.045,-.17],[.275,.04,.03],[.20,.04,.16]] },
  wash:{ a:[0,.155,-.13],b:[0,.315,.02],h:[.035,.500,.11],front:[.45,-.42,1],up:[.12,1,0],nap:true,legs:[[[.060,.29,.06],[.115,.245,.18],[.098,.375,.255]],[[-.060,.28,.06],[-.062,.15,.095],[-.056,.036,.105]],...pair([.10,.13,-.10],[.155,.085,.01],[.135,.034,.10])],tail:[[0,.07,-.27],[-.16,.05,-.31],[-.28,.045,-.17],[-.30,.04,.02]] },
  stand:{ a:[0,.30,-.21],b:[0,.305,.10],h:[0,.475,.235],front:[-.16,.02,1],legs:[...pair([.065,.25,.11],[.07,.14,.13],[.065,.035,.125]),...pair([.075,.24,-.22],[.082,.15,-.185],[.075,.035,-.235])],tail:[[0,.34,-.31],[0,.48,-.40],[.01,.65,-.42],[.05,.80,-.36],[.10,.86,-.31]] },
  walk:{ a:[0,.295,-.21],b:[0,.31,.10],h:[.04,.440,.265],front:[.42,-.10,1],legs:[[[.065,.25,.11],[.075,.17,.21],[.08,.045,.265]],[[-.065,.25,.11],[-.07,.13,.09],[-.065,.035,.03]],[[.075,.24,-.22],[.085,.14,-.25],[.085,.035,-.345]],[[-.075,.24,-.22],[-.085,.14,-.13],[-.085,.035,-.12]]],tail:[[0,.33,-.31],[-.02,.38,-.45],[-.05,.50,-.56],[-.09,.64,-.57]] },
  loaf:{ a:[0,.15,-.17],b:[0,.155,.09],h:[0,.325,.215],front:[.06,-.10,1],nap:true,legs:[...pair([.085,.10,.10],[.11,.05,.17],[.05,.036,.225]),...pair([.10,.11,-.16],[.155,.07,-.07],[.145,.034,.03])],tail:[[0,.08,-.31],[.17,.055,-.33],[.26,.045,-.18],[.25,.04,.02],[.18,.04,.17]] },
  curl:{ spine:[[.13,.125,-.13],[-.03,.135,-.18],[-.175,.13,-.06],[-.165,.125,.10],[-.06,.13,.17]],h:[.060,.150,.215],up:[-.22,1,.12],front:[.30,-.22,1],nap:true,legs:[[[.12,.09,-.05],[.17,.06,.02],[.10,.04,.06]],[[-.10,.08,.16],[-.07,.05,.27],[.02,.034,.335]]],tail:[[.20,.09,-.18],[.30,.06,-.06],[.31,.05,.10],[.22,.05,.25],[.09,.05,.31]] },
  roll:{ a:[0,.135,-.18],b:[0,.145,.10],h:[.05,.155,.29],up:[.55,-1,.15],front:[.25,.25,1],legs:[[[.07,.21,.10],[.115,.33,.13],[.075,.40,.19]],[[-.07,.21,.10],[-.12,.31,.16],[-.07,.36,.235]],...pair([.085,.20,-.19],[.15,.30,-.17],[.13,.385,-.09])],tail:[[0,.08,-.31],[-.12,.05,-.40],[-.27,.04,-.36],[-.36,.04,-.24]] },
  play:{ a:[0,.305,-.17],b:[0,.165,.10],h:[0,.235,.265],front:[.05,.12,1],legs:[...pair([.075,.14,.13],[.105,.065,.22],[.095,.034,.36]),...pair([.080,.25,-.18],[.10,.15,-.13],[.095,.035,-.20])],tail:[[0,.36,-.26],[.02,.50,-.34],[.08,.64,-.32],[.17,.72,-.25]] },
  reach:{ a:[0,.225,-.07],b:[0,.455,.015],h:[0,.655,.055],front:[.12,.42,1],awake:1,legs:[[[.070,.46,.06],[.125,.53,.17],[.115,.665,.225]],[[-.070,.45,.06],[-.12,.42,.18],[-.085,.50,.265]],...pair([.085,.19,-.06],[.115,.11,.04],[.10,.035,-.01])],tail:[[0,.12,-.19],[-.06,.06,-.32],[-.20,.045,-.42],[-.34,.04,-.38]] },
  peek:{ a:[0,.17,-.05],b:[0,.40,.0],h:[0,.600,.065],front:[.05,-.12,1],awake:1,legs:[...pair([.070,.41,.05],[.085,.465,.13],[.082,.425,.205]),...pair([.08,.14,-.04],[.10,.09,.03],[.09,.035,.0])],tail:[[0,.10,-.16],[.08,.05,-.20],[.15,.04,-.12]] },
};
export function kitten(name,rough=false) {
  const P=POSES[name], c=new Body(FUR,.05), H=frame(P.h,P.up||[0,1,0],P.front); c.bin=.13;
  if (P.spine) c.tube(P.spine,[.120,.140,.140,.115,.085],{ k:.05 });
  else { const A=V(...P.a), B=V(...P.b), M=A.clone().lerp(B,.5).add(V(0,-.008,0)).toArray(); c.limb(P.a,M,.128,.132,{ k:.05 }).limb(M,P.b,.132,.112,{ k:.05 }).limb(P.b,H.p(0,-.05,-.03),.098,.088,{ k:.06 });
    c.paint(B.clone().add(V(0,-.02,.11)).toArray(),[.085,.12,.08],WHITE,{ soft:.4 }).paint([M[0],M[1]-.13,M[2]],[.09,.06,.22],WHITE,{ soft:.5 }); }
  // Kop: groot en rond, met een kort snuitje en een smalle kin.
  c.ball(P.h,[.168,.150,.150],{ rot:H.rot(),k:.045 }); for (const s of both) c.ball(H.p(s*.075,-.045,.070),[.080,.068,.075],{ rot:H.rot(),k:.04 }).ball(H.p(s*.030,-.062,.134),[.042,.034,.034],{ rot:H.rot(),k:.022,c:WHITE,edge:.02 }).ball(H.p(s*.078,.012,.146),[.036,.036,.030],{ rot:H.rot(),k:.022,cut:true });
  c.ball(H.p(0,-.088,.110),[.036,.026,.034],{ rot:H.rot(),k:.022,c:WHITE,edge:.02 }).limb(H.p(0,.05,.125),H.p(0,-.030,.156),.036,.026,{ k:.035 }).paint(H.p(0,.03,.165),[.026,.10,.05],WHITE,{ soft:.5,power:.8 }).paint(H.p(0,-.03,.17),[.10,.075,.09],[1,.75,.9],{ soft:.7,power:.8 });
  for (const [r,k,f] of P.legs) { const d=V(...f).sub(V(...k)).setLength(.02); c.limb(r,k,.056,rough?.042:.036,{ k:.045 }).limb(k,f,rough?.042:.036,.031,{ k:.02 }).ball([f[0]+d.x*.4,Math.max(.030,f[1]),f[2]+(d.y<-.012?.018:d.z*.7)],[.038,.030,.045],{ k:.016,c:PAW,edge:.035 }); }
  c.tube(P.tail,[.040,.037,.034,.030,.020],{ k:.03 }).paint(P.tail.at(-1),[.09,.09,.09],POINT,{ soft:.8 });
  if (!rough) c.rough((x,y,z)=>(noise(x*26+3,y*17,z*26)-.5)*.016*Math.min(1,Math.max(0,y*14)));
  const pts=[P.h,...(P.spine||[P.a,P.b]),...P.legs.flat(),...P.tail], lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))-.20), hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i]))+.20); lo[1]=Math.max(-.04,lo[1]);
  const L=[[c.build({ cell:rough?.084:.037,box:[...lo,...hi],shade:.72,floor:0 })]], R=H.rot(), raw={ bone:1 };
  for (const s of both) {
    L.push([pin(ear(.150,.135,[.95,.42,.36],rough?[.95,.42,.36]:[0,0,0],{ n:rough?2:6,m:rough?2:5 }),H,[s*.094,.098,-.008],[s*.42,1,-.05],[s*.42,.0,1]),null,{ bone:rough?1:3 }]);
    if (P.nap) { if (!rough) L.push([wire([H.p(s*.045,.010,.146),H.p(s*.080,-.008,.140),H.p(s*.112,.012,.116)],.0058,5,8),'#1d1210',raw]); continue; }
    if (rough) { L.push([orb(...H.p(s*.076,.010,.128),.034,.036,.024,R,6),'#14101a',{ ...raw,gloss:1 }]); continue; }
    L.push([orb(...H.p(s*.074,.010,.120),.0405,.0395,.030,R,10),'#140d0c',{ ...raw,gloss:.4 }],[orb(...H.p(s*.075,.010,.1265),.0355,.0350,.0270,R,12),[1,1,1],{ bone:2,gloss:.9 }],[orb(...H.p(s*.075,.010,.1405),.0225,.0265,.0145,R,10),'#060507',{ ...raw,gloss:1 }],[orb(...H.p(s*.075-.011,.024,.1535),.0072,.0072,.005,undefined,5),[4,4,4],raw]);
    for (let i=0; i<3; i++) L.push([wire([H.p(s*.045,-.055-i*.009,.160),H.p(s*.13,-.045-i*.016,.165),H.p(s*.225,-.055-i*.036,.125)],.0013,3,5),'#fffaf2',{ ...raw,gloss:.6 }]);
  }
  L.push([orb(...H.p(0,-.036,.168),.0165,.0120,.0105,R,rough?5:10),'#d0706c',{ ...raw,gloss:.5 }]); if (!rough) L.push([wire([H.p(-.036,-.076,.158),H.p(-.018,-.082,.168),H.p(0,-.066,.170),H.p(.018,-.082,.168),H.p(.036,-.076,.158)],.0026,4,12),'#5a2b28',raw]);
  const out=join(L); out.userData.skin=L[0][0].index.count; return out;
}
// Dezelfde vachten in js, voor de plaatjes in de verte.
export const COATS=[[.46,.29,.15],[.38,.38,.40],[.84,.36,.09],[.035,.032,.038],[.90,.84,.74],[.86,.62,.36],[.20,.23,.29],[.84,.72,.55]];
export const SHELLS=5;
/* Eén materiaal voor alle kittens. born = nummer, zaadje, vachtlaag, wakker. count: hoeveel er al zijn. lift: extra stuk omhoog als de keuken volloopt. */
export function kittenFur({ time,count,lift='0.' }) {
  const m=matte({ roughness:.85,side:THREE.DoubleSide }), base=m.onBeforeCompile;
  m.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,{ time,count });
    s.vertexShader=`attribute vec4 born, skinIndex; uniform float time, count; varying vec3 vAt; varying vec4 vKit;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vAt=position; vKit=vec4(born.y,born.z,skinIndex.x,0.); float skin=step(skinIndex.x,.5); transformed+=normalize(objectNormal*.9+vec3(0.,-.55,-.35)*born.z)*born.z*.040*skin*smoothstep(.0,.05,position.y);
      float top=smoothstep(.30,.48,position.y)*born.w, turn=.30*sin(time*(.45+.5*born.y)+born.y*70.)*top, c0=cos(turn), s0=sin(turn); transformed.xz=mat2(c0,-s0,s0,c0)*transformed.xz; transformed+=objectNormal*.004*sin(time*2.2+born.y*50.)*skin;
      float up=clamp(count-born.x,0.,1.); transformed*=up*(1.+.28*sin(up*3.1416));
      vec3 spot=vec3(instanceMatrix[3]); transformed.y+=(${lift})/length(instanceMatrix[1].xyz);`);
    s.fragmentShader=`varying vec3 vAt; varying vec4 vKit; float kh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float kn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 code=vColor.rgb; float a=vKit.x, kind=floor(a*7.999), h1=fract(a*97.3), h2=fract(a*41.7), layer=vKit.y, zone=vKit.z;
        vec3 warm=vec3(.90,.84,.74), body=kind<.5?vec3(.46,.29,.15):kind<1.5?vec3(.38,.38,.40):kind<2.5?vec3(.84,.36,.09):kind<3.5?vec3(.035,.032,.038):kind<4.5?warm:kind<5.5?vec3(.86,.62,.36):kind<6.5?vec3(.20,.23,.29):vec3(.84,.72,.55);
        body*=.86+.3*h1;
        if (zone<.5) { float ao=max(code.r,.05), white=clamp(code.g/ao,0.,1.), dark=clamp(code.b/ao,0.,1.); vec3 p=vAt+a*vec3(17.,9.,13.), q=vAt-vec3(0.,-.5,-.3)*layer*.028; float near=clamp(1.5-length(fwidth(vAt))*55.,0.,1.), strand=kn(q*vec3(150.,62.,120.)+a*30.), tuft=kn(q*vec3(38.,18.,30.)+7.);
          if (layer>.01&&(strand*.62+tuft*.38<.24+layer*.52)) discard;
          float wave=vAt.z*38.+vAt.y*21.+3.2*(kn(p*5.)-.5), stripe=smoothstep(.05,.65,sin(wave))*smoothstep(.06,.14,vAt.y); vec3 c=body;
          if (kind<2.5) { c=mix(c,kind<.5?vec3(.055,.032,.020):kind<1.5?vec3(.045,.045,.055):vec3(.50,.155,.03),stripe*.85); c=mix(c,c*1.35+.03,smoothstep(.16,.02,vAt.y)*.5); }
          if (kind>3.5&&kind<4.5) { float n=kn(p*5.2); c=mix(c,kn(p*3.4+9.)>.5?vec3(.74,.27,.055):vec3(.035,.028,.03),smoothstep(.50,.56,n)); }
          if (kind>6.5) c=mix(c,vec3(.085,.050,.038),dark*.92);
          float bib=kind>2.5&&kind<3.5?1.:kind<6.5&&kind>5.5?step(.4,h2):kind<2.5?step(.42,h2):.35*step(kind,5.5); c=mix(c,warm*1.06,smoothstep(.25,.7,white+.35*(kn(p*9.)-.5))*bib);
          if (h2>.80&&kind<3.5) c=mix(c,warm*1.05,smoothstep(.52,.57,kn(p*3.6+3.)));
          diffuseColor.rgb=c*mix(1.,(.70+.55*strand)*(.90+.2*tuft)*(.80+.30*layer),near)*pow(ao,1.15)*1.08; }
        else if (zone<1.5) diffuseColor.rgb=code;
        else if (zone<2.5) diffuseColor.rgb=kind>6.5||h2>.62?vec3(.13,.42,.86):h1>.5?vec3(.42,.60,.13):vec3(.86,.52,.08);
        else { float rim=1.-clamp(code.r*1.1,0.,1.); diffuseColor.rgb=mix(code,kind>6.5?vec3(.085,.050,.038):body*.8,rim); }`)
      .replace('#include <opaque_fragment>',`float edge=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.4)*step(vKit.z,.5); outgoingLight+=(diffuseColor.rgb*.8+.03)*vec3(1.,.92,.78)*edge*.75; if (vKit.z>2.5) outgoingLight+=diffuseColor.rgb*vec3(.5,.22,.16)*.5;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'kittens'+lift; return m;
}

/* ---------- plaatjes voor ver weg ---------- : driehoeken van achter naar voren op een canvas, elke tegel een andere houding en vacht. */
export const TILES=[['sit',.5,0],['loaf',1.2,2],['stand',-1.0,1],['curl',.2,5],['walk',1.3,3],['sit',-.6,4],['play',.9,2],['roll',-.8,0],['wash',.3,6],['loaf',-.7,7],['reach',.5,2],['sit',.1,3]];
export function* album(geos,sun) {
  const S=128, c=document.createElement('canvas'); c.width=S*TILES.length; c.height=S; const x=c.getContext('2d'), a=V(), b=V(), d=V(), n=V(), e=V();
  for (const [k,[name,turn,kind]] of TILES.entries()) { const g=geos[name], P=g.attributes.position, K=g.attributes.color.array, B=g.attributes.skinIndex.array, I=g.index.array, Y=new THREE.Matrix4().makeRotationY(turn), M=new THREE.Matrix4().makeRotationX(.34).multiply(Y), list=[], C=COATS[kind], W=COATS[4];
    for (let i=0; i<I.length; i+=3) { if (i%3600===3597) yield; [a,b,d].forEach((v,j)=>v.fromBufferAttribute(P,I[i+j])); const mx=(a.x+b.x)/2, my=(a.y+b.y)/2, mz=(a.z+b.z)/2, o=I[i], zone=B[o*4]; let t=[K[o*3],K[o*3+1],K[o*3+2]];
      if (!zone) { const ao=Math.max(.05,t[0]), w=t[1]/ao, p=t[2]/ao, s=kind<3?smooth(.0,.6,Math.sin(mz*38+my*21+3*noise(mx*5,my*5,mz*5)))*.75:0; let q=C.map(v=>v*(1-s*(kind===2?.45:.85))); if (kind===4) q=noise(mx*5.2+4,my*5.2,mz*5.2)>.55?(noise(mx*3.4,my*3.4+9,mz*3.4)>.5?COATS[2]:COATS[3]):q; if (kind===7&&p>.4) q=[.085,.05,.038]; if (w>.5&&[0,3,6].includes(kind)) q=W; t=q.map(v=>v*ao*1.08); } else if (zone===2) t=[.42,.6,.2]; else if (zone===3) t=t[0]<.3?C:t;
      n.copy(b).sub(a).cross(e.copy(d).sub(a)).normalize().applyMatrix4(Y); const lit=.50+.22*n.y+.62*Math.max(0,n.dot(sun)), q=[a,b,d].map(v=>{ v.applyMatrix4(M); return [S*(k+.5)+v.x*S*1.02,S*.92-v.y*S*1.02,v.z]; }); list.push([(q[0][2]+q[1][2]+q[2][2])/3,q,t.map(v=>255*Math.min(1,Math.max(0,v*lit))**.4545)]); }
    list.sort((p,q)=>p[0]-q[0]); x.lineWidth=1; x.lineJoin='round'; let drawn=0; for (const [,q,t] of list) { if (++drawn%1200===0) yield; x.fillStyle=x.strokeStyle=`rgb(${t.map(Math.round)})`; x.beginPath(); x.moveTo(q[0][0],q[0][1]); x.lineTo(q[1][0],q[1][1]); x.lineTo(q[2][0],q[2][1]); x.closePath(); x.fill(); x.stroke(); } yield; }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
// Een tapijt van kittens dat naadloos herhaalt.
export function carpet(art) {
  const S=512, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), T=TILES.length; x.fillStyle='#4d3527'; x.fillRect(0,0,S,S); const l=[]; for (let i=0; i<420; i++) l.push([S*rnd(i*3+1),S*rnd(i*7+2),i]); l.sort((a,b)=>a[1]-b[1]);
  for (const [X,Y,i] of l) for (const dx of [0,-S,S]) for (const dy of [0,-S,S]) { const w=70, px=X+dx-w/2, py=Y+dy-w*.8; if (px>S||px<-w||py>S||py<-w) continue; x.globalAlpha=.30; x.fillStyle='#1d1008'; x.beginPath(); x.ellipse(px+w*.55,py+w*.88,w*.32,w*.11,0,0,7); x.fill(); x.globalAlpha=1; x.drawImage(art.image,128*(i%T),0,128,128,px,py,w,w); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}

/* ---------- moeder ---------- */
const COAT='#a9845a', WARM='#dcb385', CREAM='#fcf3e2', DARK='#2e2019';
function mother() {
  const b=new Clay(COAT,.10), lock=(x,y,z)=>((noise(x*12,y*6,z*12)-.5)*.040+(noise(x*27,y*12,z*27)-.5)*.016)*smooth(.03,.18,y);
  // Lijf: ronde billen, een lange rug in een S, smalle schouders en een volle bef.
  b.ball([0,.36,-.36],[.40,.36,.42]).limb([0,.46,-.30],[0,1.00,.02],.36,.245).ball([.27,.29,-.16],[.185,.285,.33],{ both:true,rot:[.28,0,-.08] })
    .ball([0,.86,.11],[.225,.32,.19],{ c:WARM,edge:.1 }).ball([.135,.88,.05],[.13,.23,.17],{ both:true }).limb([.105,.80,.14],[.100,.34,.235],.108,.074,{ both:true,k:.06 }).limb([.100,.34,.235],[.098,.09,.245],.074,.066,{ both:true,k:.03 })
    .ball([.100,.060,.300],[.086,.060,.118],{ both:true,k:.035,c:CREAM,edge:.06 }).ball([.305,.062,.14],[.092,.062,.165],{ both:true,k:.05,c:CREAM,edge:.05 }).limb([0,1.00,.03],[0,1.30,.10],.225,.180,{ k:.1 })
    .tube([[0,.15,-.70],[-.36,.115,-.80],[-.70,.105,-.56],[-.80,.10,-.12],[-.68,.095,.24],[-.45,.095,.43]],[.092,.098,.098,.094,.088,.066],{ k:.06 })
    .paint([0,.98,.24],[.15,.30,.16],CREAM,{ soft:.6,power:.95 }).paint([-.47,.1,.42],[.13,.12,.13],DARK,{ soft:.4 });
  b.rough(lock); for (const x of [-.028,.028]) b.limb([.100+x,.11,.385],[.100+x*1.25,.028,.415],.007,.007,{ both:true,cut:true,k:.018 });
  // Kop: breed en rond, amandelogen, een korte neus en volle snorkussens.
  const h=new Clay(COAT,.06);
  h.ball([0,.05,.0],[.285,.245,.262]).ball([0,.15,.03],[.205,.135,.20]).ball([.165,-.045,.085],[.150,.130,.155],{ both:true }).limb([0,.10,.205],[0,-.005,.318],.078,.056,{ k:.07 }).ball([.058,-.066,.290],[.080,.064,.070],{ both:true,k:.035,c:CREAM,edge:.05 }).ball([0,-.128,.245],[.070,.048,.068],{ k:.03,c:CREAM,edge:.04 })
    .ball([.122,.070,.262],[.068,.052,.050],{ both:true,cut:true,k:.035 }).ball([.128,.128,.212],[.070,.018,.045],{ both:true,k:.04 })
    .paint([0,-.17,.20],[.19,.10,.2],CREAM,{ soft:.5,power:.9 }).paint([.125,.070,.25],[.098,.080,.08],'#efd9b4',{ both:true,soft:.5,power:.9 }).paint([0,.03,.34],[.045,.13,.1],WARM,{ soft:.6,power:.7 });
  for (const [p,r] of [[[.030,.220,.175],[.015,.095,.09]],[[.092,.215,.155],[.016,.090,.09]],[[.205,.045,.17],[.075,.0125,.09]],[[.215,-.030,.14],[.085,.0125,.09]]]) h.paint(p,r,DARK,{ both:true,soft:.5,power:.92 });
  h.rough((x,y,z)=>lock(x,y+1,z)*.42*smooth(.27,.10,z));
  const F=frame([0,0,0],[0,1,0],[0,0,1]), face=[[orb(0,-.022,.362,.034,.023,.021,[-.25,0,0],16),'#c07268',{ gloss:.55 }],[wire([[0,-.040,.370],[0,-.072,.366]],.0045),'#54251f'],[wire([[-.100,-.072,.312],[-.078,-.090,.330],[-.040,-.100,.355],[0,-.074,.367],[.040,-.100,.355],[.078,-.090,.330],[.100,-.072,.312]],.0046,6,24),'#54251f']];
  for (const k of both) { const R=[0,k*.34,k*.18]; face.push([orb(k*.120,.070,.216,.064,.050,.044,R,22),'#1d110d'],[orb(k*.122,.070,.225,.056,.043,.042,R,22),'#9dbb3c',{ gloss:.9 }],[orb(k*.123,.070,.2305,.040,.034,.040,R,20),'#c6d65c',{ gloss:.95 }],[orb(k*.1275,.070,.262,.015,.031,.012,[0,k*.34,0],14),'#08070a',{ gloss:1 }],[orb(k*.127-.014,.088,.270,.0085,.0085,.006,undefined,8),[4.5,4.5,4.4]]);
    face.push([pin(ear(.265,.250,[.80,.36,.29],[.23,.145,.08],{ cup:.95,n:10,m:10,lean:.22 }),F,[k*.158,.190,-.015],[k*.40,1,-.04],[k*.50,0,1]),null]); for (let i=0; i<7; i++) face.push([wire([[k*(.115+.013*i),.205,.050-.004*i],[k*(.135+.018*i),.270,.075],[k*(.150+.026*i),.330+.01*(i%3),.055]],.0030,3,5),'#fff3df']);
    for (let i=0; i<5; i++) face.push([wire([[k*.085,-.046-i*.012,.330],[k*.25,-.030-i*.024,.350],[k*.46,-.045-i*.052,.270-.02*i]],.0025,4,10),'#fffaf0',{ gloss:.5 }]); for (let i=0; i<2; i++) face.push([wire([[k*(.10+i*.03),.128,.235],[k*(.125+i*.05),.23,.29],[k*(.16+i*.07),.31,.28]],.0018,3,8),'#fffaf0']); }
  // Ooglid: een kapje dat om het oog draait.
  const lid=join([[new THREE.SphereGeometry(.0665,20,10,0,tau,0,Math.PI/2).scale(1,.80,.72),'#c79c6a'],[wire(Array.from({ length:13 },(_,i)=>{ const a=-1.45+i*.2417; return [Math.sin(a)*.067,0,Math.cos(a)*.0485]; }),.0036,5,24),'#1d110d']]);
  return { body:()=>join([[b.build({ cell:.050,box:[-1.0,-.06,-1.0,.66,1.40,.62],floor:0,shade:.75 })]]),head:()=>join([[h.build({ cell:.028,box:[-.42,-.30,-.32,.42,.40,.42],shade:.6 })]]),face:join(face),lid };
}
const TABBY=`float s=q.z*1.30+q.y*.70+.12*(fn(q*3.+40.)-.5), side=smoothstep(.07,.24,abs(q.x)), flank=smoothstep(.15,.62,sin(s*22.)+.3*sin(s*9.+1.))*side*smoothstep(.20,.34,q.y)*(1.-smoothstep(1.05,1.25,q.y))*(1.-smoothstep(.10,.18,q.z)*smoothstep(.5,.7,q.y));
  float leg=smoothstep(.2,.7,sin(q.y*36.))*smoothstep(.12,.2,q.y)*(1.-smoothstep(.55,.75,q.y))*smoothstep(.10,.18,q.z), tail=smoothstep(.05,.6,sin(atan(q.z+.15,-q.x-.25)*13.))*smoothstep(.48,.58,-q.x)*(1.-smoothstep(.22,.27,q.y)), spine=smoothstep(.10,.03,abs(q.x))*smoothstep(-.05,-.2,q.z)*.8;
  float collar=smoothstep(.3,.7,sin(q.y*30.+abs(q.x)*8.))*smoothstep(.86,.96,q.y)*(1.-smoothstep(1.2,1.3,q.y))*.7*side; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.021,.013),clamp(max(max(max(flank,leg),max(tail,collar)),spine),0.,1.)*.88);`;
const once=f=>{ let v; return ()=>v??=f(); }, clay=once(mother), torso=once(()=>clay().body()), crown=once(()=>clay().head()); export const catPieces=[clay,torso,crown];
export function tabby(parent) {
  const shapes={ ...clay(),body:torso(),head:crown() }; const all=new THREE.Group(), neck=new THREE.Group(); parent.add(all); all.add(neck); neck.position.set(0,1.44,.115);
  const glow=m=>{ const old=m.onBeforeCompile, key=m.customProgramCacheKey()+'zon'; m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{ float k=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.6); outgoingLight+=(diffuseColor.rgb+.02)*vec3(1.,.90,.72)*k*.8; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>key; return m; };
  // Lijf en kop delen één shader: de strepen horen bij het lijf, kale plekken rond de ogen bij de kop.
  const shared={ same:'poes',tint:`if (uPart<.5) { ${TABBY} }`,bare:'mix(1.,smoothstep(.055,.085,length(vec3((abs(position.x)-.122)*.85,position.y-.07,(position.z-.24)*.7))),uPart)' };
  const fur=coat(all,shapes.body,glow(pelt({ ...shared,part:0,fluff:.052,grain:[92,30,92],comb:[0,-.95,-.25],layers:7 }))), skull=coat(neck,shapes.head,glow(pelt({ ...shared,part:1,fluff:.028,grain:[125,95,60],comb:[0,-.15,-.75],layers:6 })));
  const solid=matte({ roughness:.7,side:THREE.DoubleSide }), face=new THREE.Mesh(shapes.face,solid); face.castShadow=true; neck.add(face); fur.receiveShadow=skull.receiveShadow=face.receiveShadow=true;
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); for (const [g,p] of [[shapes.body,all],[shapes.head,neck]]) { const m=new THREE.Mesh(g,ghost); m.castShadow=true; p.add(m); }
  const lids=both.map(k=>{ const g=new THREE.Group(); g.position.set(k*.120,.070,.2165); g.rotation.set(0,k*.34,k*.18); neck.add(g); const m=new THREE.Mesh(shapes.lid,solid); g.add(m); return m; });
  return { all,neck,pose({ turn=0,nod=0,roll=0,shut=.2,breath=0 }) { neck.rotation.set(nod,turn,roll,'YXZ'); fur.scale.set(1+.010*breath,1+.004*breath,1+.012*breath); for (const m of lids) m.rotation.x=-.75+1.15*shut; } };
}
