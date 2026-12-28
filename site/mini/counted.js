import * as THREE from 'three';

// Bij grote aantallen lopen de rijen de diepte in. Bereken per beeldpunt welk exemplaar
// daar staat. Het aantal blijft exact, zonder voor iedere miniatuur geheugen te reserveren.
export function distanceRows(root,kit,draw,{cloud=false,surface,circular=false}={}) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=96;
  draw(tile.getContext('2d'));
  const texture=new THREE.CanvasTexture(tile);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  const ranks={value:new THREE.Vector4()};
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{ranks,motif:{value:texture}},
    defines:cloud ? {CLOUD:1} : circular ? {CIRCULAR:1} : {},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec4 ranks;uniform sampler2D motif;
      void main(){
        float cols=ranks.x,rows=ranks.y,space=ranks.z,left=ranks.w;
        float nearRows=min(rows,space),depth=(1.-nearRows/rows)*v.y;
        float y=v.y*nearRows/(1.-depth);
        float available=y<1.?left:cols;
        float x=(v.x-.5)*cols/(1.-depth*.52)+available*.5;
        #ifdef CIRCULAR
          x=v.x*cols;
        #endif
        #ifdef CLOUD
          float width=sqrt(max(.05,1.-pow(max(0.,(v.y-.18)*1.23),2.)));
          x=(x-available*.5)/width+available*.5+.42*mod(floor(y),2.);
        #endif
        vec4 icon=texture2D(motif,vec2(x,y));
        float a=1.-smoothstep(.29,1.,depth);
        a*=1.-smoothstep(.39,1.28,fwidth(y))*.94;
        if(x<0.||x>=available||y>=rows)discard;
        float tint=fract(19.272*floor(x)+8.154*floor(y));
        #ifdef CLOUD
          vec3 pigment=.58+.42*cos(6.283*(tint+vec3(.08,.38,.72)));
        #else
          vec3 pigment=mix(vec3(.79,.71,.65),vec3(1.,.98,.97),tint);
        #endif
        gl_FragColor=vec4(icon.rgb*pigment,icon.a*a);
        #include <colorspace_fragment>
      }`,
  });
  const sheet=kit.mesh(root,surface || new THREE.PlaneGeometry(1,1),material);
  return (n,w,h,columns,wide)=>{
    const rows=Math.ceil(n/columns);
    if(!surface)sheet.scale.set(w,h,1);
    ranks.value.set(columns,rows,h*wide*columns/w,n%columns||columns);
  };
}

export function counted(root,kit,{geo,material,tint,draw,limit=250,wide=1,maxSize=1.6}) {
  const front=kit.group(root),far=kit.group(root);
  const stack=kit.batch(front,geo,material,limit);
  const fill=distanceRows(far,kit,draw);
  return (n,w,h)=>{
    root.visible=n>0;
    if(!n)return;
    const ideal=Math.sqrt(Math.min(limit,n)*w/(wide*h));
    const cols=Math.max(1,Math.min(n,Math.ceil(ideal)));
    const rows=Math.ceil(n/cols);
    const columns=Math.ceil(n/rows);
    const step=Math.min(maxSize,w/columns,h*wide/rows),dy=step/wide;
    front.visible=n<=limit;
    far.visible=!front.visible;
    if(far.visible)return fill(n,w,h,columns,wide);
    stack.update(n,(o,i)=>{
      const row=Math.floor(i/columns),amount=Math.min(n-row*columns,columns);
      o.position.set((i%columns-(amount-1)/2)*step,((rows-1)/2-row)*dy,0);
      o.scale.setScalar(step*.91);
      return tint?.(i);
    });
  };
}
