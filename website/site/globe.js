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
