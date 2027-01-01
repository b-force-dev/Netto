// De wereldbol van de startpagina en van de bliksemvraag: donkere zee, land in fijne punten, licht van één kant.
import * as THREE from 'three';
import { LAND } from './land.js';

const W = 1024, H = 512;
let mask;
function landMask() {
  if (mask) return mask;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently:true });
  x.fillStyle = '#fff';
  x.beginPath();
  for (const ring of LAND.split('|')) {
    const v = ring.split(' ').map(Number);
    let a = 0, b = 0;
    for (let i = 0; i < v.length; i += 2) {
      a += v[i]; b += v[i + 1];
      const px = (a / 4 + 180) / 360 * W, py = (90 - b / 4) / 180 * H;
      if (i) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.closePath();
  }
  x.fill();
  return mask = x.getImageData(0, 0, W, H).data;
}

// Gelijk verdeelde punten over de bol; alleen die op land blijven over.
function dots(R, amount) {
  const data = landMask(), place = [], glow = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < amount; i++) {
    const y = 1 - 2 * (i + .5) / amount, r = Math.sqrt(1 - y * y), a = i * golden;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const u = (Math.atan2(z, -x) / (2 * Math.PI) + 1) % 1, v = Math.acos(y) / Math.PI;
    if (data[(Math.min(H - 1, Math.floor(v * H)) * W + Math.floor(u * W)) * 4 + 3] < 128) continue;
    place.push(x * R, y * R, z * R);
    const s = Math.sin(i * 91.7) * 43758.5;
    glow.push(s - Math.floor(s));
  }
  const geo = new THREE.InstancedBufferGeometry();
  const disc = new THREE.CircleGeometry(1, 8);
  geo.index = disc.index;
  geo.setAttribute('position', disc.attributes.position);
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(place), 3));
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(glow), 1));
  geo.instanceCount = glow.length;
  return geo;
}

// Wolken om de bol. storm (0 tot 1) is hoeveel ervan door onweer oplichten.
export function stormClouds(R) {
  const uniforms = { time:{ value:0 }, storm:{ value:0 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 96, 64), new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms,
    vertexShader:`
      varying vec3 p, n, v;
      void main(){
        vec4 q = modelViewMatrix * vec4(position,1.);
        p = normalize(position);
        n = normalize(normalMatrix * normal);
        v = -q.xyz;
        gl_Position = projectionMatrix * q;
      }`,
    fragmentShader:`
      varying vec3 p, n, v;
      uniform float time, storm;
      float h(vec3 a){ a = fract(a * .3183 + .1); a *= 17.; return fract(a.x * a.y * a.z * (a.x + a.y + a.z)); }
      float soft(vec3 a){
        vec3 i = floor(a), f = fract(a); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      void main(){
        vec3 a = p * vec3(2.3,3.6,2.3) + 7.;
        a += 1.1 * vec3(soft(a * 1.3 + time * .02), soft(a * 1.3 + 9.), soft(a * 1.3 + 21.));
        float c = soft(a) * .5 + soft(a * 2.3) * .28 + soft(a * 5.1) * .15 + soft(a * 11.) * .07;
        float cloud = smoothstep(.50, .74, c), face = clamp(dot(normalize(n), normalize(v)), 0., 1.);
        float day = smoothstep(-.3, .9, dot(normalize(n), vec3(-.62,.5,.6)));
        vec3 colour = mix(vec3(.02,.04,.15), vec3(.24,.34,.72), day);
        float beat = floor(time * 7.), lit = smoothstep(1. - storm * .86, 1.06 - storm * .60, soft(p * 6. + beat * 3.7) * .6 + soft(p * 13. + beat * 5.1) * .4 + .08 * c);
        float glow = lit * storm * (.35 + .65 * smoothstep(.36, .62, c));
        float alpha = cloud * .50 * smoothstep(.0, .35, face);
        gl_FragColor = vec4(colour * alpha + vec3(.52,.46,1.) * glow + vec3(.5,.5,.3) * glow * glow, alpha);
        #include <colorspace_fragment>
      }`,
    blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
  }));
  return { mesh, uniforms };
}

// Geeft { group, turn }. `group` is de hele bol; draai `turn` om de aarde te laten draaien, het licht blijft staan.
export function makeGlobe(R, { amount = 26000, sun = [-.62, .5, .6] } = {}) {
  const light = { value:new THREE.Vector3(...sun).normalize() };
  const group = new THREE.Group(), turn = new THREE.Group();
  const sea = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    uniforms:{ light },
    vertexShader:`
      varying vec3 n, v;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        n = normalize(normalMatrix * normal);
        v = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec3 n, v;
      uniform vec3 light;
      void main(){
        vec3 N = normalize(n), E = isOrthographic ? vec3(0.,0.,1.) : normalize(v);
        float day = smoothstep(-.55, .95, dot(N, light));
        float edge = pow(1. - clamp(dot(N, E), 0., 1.), 3.2);
        float shine = pow(max(dot(reflect(-light, N), E), 0.), 22.);
        vec3 c = mix(vec3(.002,.004,.018), vec3(.007,.026,.15), day);
        c += vec3(.07,.2,.75) * edge * (.1 + day);
        c += vec3(.1,.2,.5) * shine * .3;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  const land = new THREE.Mesh(dots(R * 1.003, amount), new THREE.ShaderMaterial({
    uniforms:{ light, size:{ value:R * 1.32 / Math.sqrt(amount) } },
    vertexShader:`
      attribute vec3 at;
      attribute float seed;
      uniform float size;
      varying vec3 n;
      varying float s;
      void main(){
        vec3 up = normalize(at), side = normalize(cross(abs(up.y) > .99 ? vec3(1.,0.,0.) : vec3(0.,1.,0.), up));
        vec3 p = at + (side * position.x + cross(up, side) * position.y) * size;
        n = normalize(normalMatrix * up);
        s = seed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      varying float s;
      uniform vec3 light;
      void main(){
        float day = smoothstep(-.35, .8, dot(normalize(n), light));
        vec3 c = mix(vec3(.02,.045,.19), vec3(.36,.57,1.), day) * (.72 + .5 * s);
        float city = step(.955, s) * (1. - smoothstep(.1, .62, day));
        c = mix(c, vec3(1.,.62,.13), city);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  land.frustumCulled = false;
  turn.add(land);
  // Dunne dampkring, sterker aan de lichte kant.
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 64, 48), new THREE.ShaderMaterial({
    side:THREE.BackSide, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    uniforms:{ light },
    vertexShader:`
      varying vec3 n, v;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        n = normalize(normalMatrix * normal);
        v = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec3 n, v;
      uniform vec3 light;
      void main(){
        vec3 N = normalize(n), E = isOrthographic ? vec3(0.,0.,1.) : normalize(v);
        float k = pow(clamp(-dot(N, E) * 1.95, 0., 1.), 3.4);
        float day = smoothstep(-.75, .9, dot(N, light));
        gl_FragColor = vec4(.22, .48, 1., k * (.1 + .75 * day));
      }`,
  }));
  group.add(sea, turn, air);
  return { group, turn };
}
