// De Mona Lisa in een vergulde lijst. Het doek is precies 1 breed en 77/53 hoog; de lijst steekt daar OUT buiten uit en hoort niet bij de maat.
import * as THREE from 'three';
import { join, orb, place } from '../clay.js';
import { smooth } from './diorama.js';
import { HEX, shadows } from './optics.js';
import { blend, rgb } from './confection.js';
import { photo } from './gallery.js';

export const HIGH=77/53, OUT=.168, TALL=HIGH/2+OUT;
/* Alles wat glimt of mat is bij daglicht van boven. uOpen: 0 in de zaal, 1 buiten. */
export function daylit(U,options={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.82,...options }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='attribute float aGloss; varying float vGloss, vKind; varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=floor(aGloss*.5+.01); vGloss=aGloss-2.*vKind; vO=position;');
    s.fragmentShader=`varying float vGloss, vKind; varying vec3 vO; uniform float uOpen; uniform sampler2D uGrit; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float hair=step(.5,vKind)*step(vKind,1.5), cloth=step(1.5,vKind); { float a=atan(vO.x,vO.z+.6), h=texture2D(uGrit,vec2(a*2.6+vO.y*.05,vO.y*.045)).r*.5+texture2D(uGrit,vec2(a*7.+vO.y*.12,vO.y*.09)).g*.5, w=texture2D(uGrit,vO.xy*.9).a*.6+texture2D(uGrit,vO.zy*1.1).a*.4; diffuseColor.rgb*=mix(1.,.42+1.25*smoothstep(.30,.72,h),hair)*mix(1.,.84+.32*w,cloth); }`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.30,vGloss);').replace('#include <emissivemap_fragment>',`{ vec3 v=normalize(vViewPosition), r=inverseTransformDirection(reflect(-v,normal),viewMatrix); vec3 hall=mix(hex(48.,58.,62.),hex(92.,128.,140.),smoothstep(-.4,.5,r.y)), out_=mix(hex(120.,112.,96.),hex(150.,190.,226.),smoothstep(-.1,.3,r.y));
      hall+=vec3(1.5,1.62,1.7)*smoothstep(.52,.80,r.y)*(.55+.45*smoothstep(.10,.16,abs(fract(r.x*3.+r.z)-.5))); vec3 e=mix(hall,out_,uOpen)+vec3(1.5,1.3,1.)*pow(max(dot(r,normalize(vec3(-.45,.70,.55))),0.),30.); float f=pow(1.-clamp(dot(v,normal),0.,1.),4.); totalEmissiveRadiance+=e*mix(vec3(1.),diffuseColor.rgb*2.1,.8)*vGloss*(.34+.5*f); }`); }; m.customProgramCacheKey=()=>'daglicht'; shadows(m); return m;
}
const GOLD=rgb('#e0aa4e'), DEEP=rgb('#7d4c1a'), PALE=rgb('#f6d68c');
// Het profiel van de lijst: [naar buiten, naar voren, kleur, ornament]. In verstek rond het doek gelegd.
const PROFILE=[[0,.004,DEEP,0],[.001,.026,GOLD,0],[.008,.034,PALE,0],[.016,.032,GOLD,0],[.019,.020,DEEP,0],[.030,.017,GOLD,0],[.043,.024,GOLD,0],[.050,.040,PALE,.10],[.058,.049,PALE,.22],[.067,.050,GOLD,.22],[.074,.040,DEEP,.10],[.082,.044,GOLD,0],[.098,.070,GOLD,.5],[.114,.083,PALE,1],[.130,.076,GOLD,.6],[.142,.052,DEEP,0],[.150,.052,GOLD,0],[.160,.044,PALE,0],[.167,.026,GOLD,0],[OUT,0,DEEP,0],[OUT,-.03,DEEP,0]];
function frame() {
  const P=[], C=[], G=[], I=[], R=PROFILE.length, sides=[[1,HIGH,0],[HIGH,1,1],[1,HIGH,2],[HIGH,1,3]]; for (const [L,D,k] of sides) { const N=Math.round(L*112), at=P.length/3, a=-k*Math.PI/2, c=Math.cos(a), s=Math.sin(a); for (let i=0; i<=N; i++) { const u=i/N*2-1; for (const [o,z,col,orn] of PROFILE) { const x=u*(L/2+o), y=D/2+o, w=Math.abs(Math.sin(x*(orn===.22||orn===.10?95:46))), leaf=orn>=.5?.018*orn*(w-.6)+.004*Math.sin(x*138):orn*.05*(w-.5), dip=orn?clampDip(w,orn):0; P.push(x*c-y*s,x*s+y*c,z+leaf); C.push(...blend(col,DEEP,dip)); G.push(.9); } } for (let i=0; i<N; i++) for (let j=0; j<R-1; j++) { const p=at+i*R+j, q=p+R; I.push(p,q,p+1,p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const clampDip=(w,o)=>(1-smooth(.05,.45,w))*(o>=.5?.75:.5);
// Hoekstukken: een schelp van zeven ribben met een schild in het midden.
const corners=()=>[[1,1],[1,-1],[-1,-1],[-1,1]].flatMap(([sx,sy])=>{ const x=sx*(.5+.108), y=sy*(HIGH/2+.108), a=Math.atan2(sy,sx), L=[]; for (let i=-3; i<=3; i++) { const b=a+i*.34, r=.060; L.push([place(new THREE.SphereGeometry(1,8,6),x+Math.cos(b)*r,y+Math.sin(b)*r,.066,.036,.0125,.026,[0,0,b]),i%2?'#e0aa4e':'#f3cf80',{ gloss:.9 }]); } for (const d of [-1,1]) L.push([place(new THREE.SphereGeometry(1,10,7),x-sx*(d>0?.085:.005),y-sy*(d>0?.005:.085),.074,d>0?.052:.018,d>0?.018:.052,.02),'#eec274',{ gloss:.9 }]); L.push([orb(x,y,.078,.041,.041,.028,[0,0,0],18),'#c98f36',{ gloss:.9 }],[orb(x,y,.090,.033,.033,.022,[0,0,0],18),'#f3cf80',{ gloss:.9 }]); return L; });
let gilt; export const frames=()=>gilt??=join([[frame(),null],...corners(),[new THREE.BoxGeometry(1.31,HIGH+.31,.02).translate(0,0,-.02),'#3a2718']]);
export function masterpiece(U,kit,signs) {
  const all=new THREE.Group(), rim=new THREE.Mesh(frames(),daylit(U)), canvas=new THREE.Mesh(new THREE.PlaneGeometry(1,HIGH),new THREE.MeshBasicMaterial(photo?{ map:photo }:{ color:'#6b5a35' })); rim.castShadow=rim.receiveShadow=true; canvas.position.z=.006; all.add(rim,canvas);
  if (signs) '+×−='.split('').forEach((m,i)=>{ const [sx,sy]=[[-1,1],[1,1],[-1,-1],[1,-1]][i], q=kit.sign(all,'#5a3312',m,sx*(.5+.108),sy*(HIGH/2+.108),.110,.046,.010); q.traverse(o=>{ o.castShadow=false; }); });
  return { all,canvas,rim };
}
