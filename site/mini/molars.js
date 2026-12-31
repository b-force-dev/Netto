import * as THREE from 'three';
import { join } from '../clay.js';
import { clamp, rnd } from '../worlds.js';
import { blot, blotGeo, blotMaterial } from '../studio.js';
import { surface, paint, mix } from './contour.js';
import { tau } from './kit.js';
import { tamed, glide } from './flow.js';

function smoothSeam(g,cols){
  const n=g.attributes.normal,a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<n.count;i+=cols+1){
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,i+cols)).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
    n.setXYZ(i+cols,a.x,a.y,a.z);
  }
  return g;
}

// Eén afgeronde kroon met vier knobbels en een ondiepe groeve in het midden.
function molar() {
  const shape=[[.01,-.05,0],[.74,-.055,0],[.96,.06,0],[1,.264,.04],[.92,.367,.088],[.60,.416,.154],[.29,.389,.036],[.001,.37,0]];
  const crown=surface(16,shape.length-1,(u,v)=>{
    const [r,y,h]=shape[Math.round(v*(shape.length-1))],a=tau*u;
    const square=x=>Math.sign(x)*Math.abs(x)**.67;
    const cusp=.5-.5*Math.cos(a*4);
    return [.491*r*square(Math.sin(a)),y+h*cusp,.419*r*square(Math.cos(a))];
  },(u,v)=>mix('#e8cd9e','#fff8e6',Math.min(1,.15+v*1.93)));
  const parts=[[smoothSeam(crown,16)]];
  for(const s of [-1,1]) {
    const root=surface(8,5,(u,v)=>{
      const r=[.001,.094,.151,.185,.217,.001][Math.round(v*5)];
      return [s*(.205+.089*(1-v)**2)+Math.sin(tau*u)*r,-.542+.776*v,r*1.43*Math.cos(tau*u)];
    },(u,v)=>mix('#ffebc5','#dabe97',v*.68));
    parts.push([smoothSeam(root,8)]);
  }
  return join(parts);
}

// De twee randen van de schaal lopen naar buiten toe iets op. Een dubbele kraal vangt het licht.
function kidney(parent,kit) {
  const profile=[[0,0],[.69,0],[.766,.019],[.803,.057],[.837,.154],[.974,.842],[.992,.88],[1.021,.886],
    [1.035,.924],[1.028,.964],[1.006,.982],[.983,.973],[.958,.913],[.822,.189],[.804,.127],[.764,.094],[.686,.08],[.5,.08],[.25,.08],[0,.08]];
  const steel=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    vertexShader:`varying vec3 N,P;varying float h;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.); P=p.xyz; N=normalMatrix*normal; h=position.y;
        gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 N,P; varying float h;
      void main(){
        vec3 n=normalize(N),e=normalize(P),r=reflect(e,n);
        float a=atan(r.x,r.z),band=.5+.5*cos(a*5.+.8);
        float box=smoothstep(.76,.94,band)*smoothstep(-.4,.15,r.y);
        float rim=pow(1.-abs(dot(e,n)),3.);
        vec3 col=mix(vec3(.021,.071,.089),vec3(.39,.55,.63),smoothstep(-.48,.65,r.y));
        col+=vec3(.34,.32,.28)*box+vec3(.46,.51,.58)*rim;
        col+=vec3(.79,.83,.85)*pow(max(0.,1.-abs(r.y-.45)),23.);
        col=mix(col,vec3(.2,.315,.384),.52*(1.-smoothstep(.08,.27,h)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const dish=surface(108,profile.length-1,(u,v)=>{
    const [r,h]=profile[Math.round(v*(profile.length-1))],x=Math.sin(tau*u)*r;
    return [3.18*x,h,1.68*r*Math.cos(tau*u)*(1+.39*x*x)+1.08*x*x-.37];
  });
  kit.mesh(parent,smoothSeam(dish,108),steel);
  blot(parent,4.35,2.77,'#0a1e2c',.84,-.015);
}

// Verspringende lagen. De middelste kiezen liggen al op een hoop als de buitenste nog vallen.
function places() {
  const pile=[];
  for(let k=0;k<18;k++) for(let j=-4;j<=4;j++) for(let i=-7;i<=7;i++){
    const x=(i+.5*(j&1))*.352,z=j*.305+(k%2)*.102;
    const r=Math.hypot(x/2.364,z/(1.034+.058*x*x));
    if(r>1)continue;
    const seed=pile.length+13;
    pile.push({x:x+.03*(rnd(seed)-.5),z:z+.111*x*x-.37+.032*rnd(seed+5),
      y:.263+k*.299+.013*rnd(seed+9),order:k+6.6*r**2.21+.09*rnd(seed+21)});
  }
  return pile.sort((a,b)=>a.order-b.order);
}

export function teeth(root,kit) {
  const pile=places(),limit=Math.min(850,pile.length);
  kidney(root,kit);
  const enamel=kit.batch(root,molar(),paint({roughness:.51}),limit);
  const shadows=kit.batch(root,blotGeo(),blotMaterial('#0b2228',.8),limit);
  let count=0,time=0,zoom=1,height=0,first=true,settled=false;
  const born=new Float32Array(limit);
  return {width:3.77,height:3.35,dir:[1.4,6.18,10],look:[0,.73,0],halo:'#6fd4c6',
    set(n) {
      const next=Math.round(tamed(n||38,600,limit));
      if(next===count)return;
      settled=false;
      for(let i=count;i<next;i++)born[i]=first?-2:time+.41*(i-count)/Math.max(1,next-count);
      count=next;
      shadows.update(Math.min(128,count),(o,i)=>{
        const {x,y,z}=pile[i];
        o.position.set(x,.087,z);
        o.scale.setScalar(y<.45 ? .323:0);
      });
    },
    update(t,dt) {
      time+=dt;
      const k=first?1:glide(dt,8);
      first=false;
      zoom+=((1+4.25/Math.pow(count,1.26))-zoom)*k;
      height+=(Math.min(2.19,.487+.00237*count)-height)*k;
      root.scale.setScalar(zoom*.5);
      root.position.y=.73-.5*zoom*height;
      if(settled)return;
      settled=true;
      enamel.update(count,(o,i)=>{
        const {x,y,z,order}=pile[i];
        const u=t?clamp((time-born[i])/.46):1;
        if(u<1)settled=false;
        const fall=(1-Math.min(1,u/.82)**2)*1.28+.112*Math.sin(Math.PI*clamp((u-.82)/.18));
        o.position.set(x,y+fall,z);
        o.scale.setScalar(.322);
        o.rotation.set(i?rnd(i+17)*3.9-1.6:-.177,i?rnd(i+43)*Math.PI:.27,i?(rnd(i+1)-.5)*3+fall:-.113);
        return mix('#ded6c9','#fffdf6',clamp(.18+(order-pile[count-1].order+4)*.243));
      });
    }};
}
