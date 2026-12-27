import * as THREE from 'three';
import { makeEarth, puppyGeo, boltGeo } from './models.js';

// De kijkrichting is constant in deze orthografische camera.
function fresnel(color, base, edge, power) {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{ tint:{ value:new THREE.Color(color) }, strength:{ value:new THREE.Vector3(base, edge, power) } },
    vertexShader:`
      varying vec3 n;
      void main() {
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n;
      uniform vec3 tint, strength;
      void main(){
        float grazing = 1. - clamp(normalize(n).z, 0., 1.);
        gl_FragColor = vec4(tint, strength.x + strength.y * pow(grazing,strength.z));
        #include <colorspace_fragment>
      }`,
  });
}

function puppyHead() {
  const head = puppyGeo(false);
  const { aPart, color } = head.attributes;
  head.setIndex(Array.from(head.index.array).filter(i => aPart.getX(i) === 2));
  const c = new THREE.Color();
  for (let i = 0; i < color.count; i++) {
    const r = color.getX(i), g = color.getY(i);
    c.set(r < .1 ? '#241b26' : r < .8 ? '#a65731' : g < .4 ? '#ff7b83' :
      r > 2 ? '#ffffff' : r > 1.2 ? '#ffdfa8' : '#f69e4a');
    color.setXYZ(i, c.r, c.g, c.b);
  }
  return head;
}

// Eén kleine scène op de startpagina. Geen spel-loop, geluid of teller.
export function planet(canvas, animate) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6.8, 6.8, 4.1, -4.1, .1, 50);
  camera.position.z = 16;
  const sun = new THREE.DirectionalLight('#fff1dd', 3.2);
  sun.position.set(-6, 8, 5);
  const bounce = new THREE.DirectionalLight('#87c9ff', 2.7);
  bounce.position.set(6, 2, -6);
  scene.add(new THREE.HemisphereLight('#ecf3ff', '#5b60b2', 1.35), sun, bounce);

  const globe = makeEarth(3.04, { sea:'#193eba', coast:'#3466e4', land:'#8baaff', clouds:19 });
  const [earth, clouds] = globe.children;
  const oldEarth = earth.material, oldClouds = clouds.material;
  earth.material = new THREE.MeshStandardMaterial({ map:earth.material.map, roughness:.74 });
  clouds.material = new THREE.MeshStandardMaterial({ color:'#f0f7ff', roughness:1 });
  oldEarth.dispose();
  oldClouds.dispose();
  const atmosphere = new THREE.Mesh(earth.geometry, fresnel('#70caff', 0, .77, 2.65));
  atmosphere.scale.setScalar(1.004);
  globe.add(atmosphere);
  globe.rotation.set(.13, -1.8, -.19);
  scene.add(globe);
  const halo = document.createElement('canvas');
  halo.width = halo.height = 256;
  const ctx = halo.getContext('2d');
  const glow = ctx.createRadialGradient(128, 128, 91, 128, 128, 128);
  glow.addColorStop(0, '#6dbeff');
  glow.addColorStop(.26, '#4189ef56');
  glow.addColorStop(1, '#283dff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(halo);
  texture.colorSpace = THREE.SRGBColorSpace;
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  aura.scale.setScalar(8.55);
  aura.position.z = -5;
  scene.add(aura);
  const group = (...xyz) => {
    const obj = new THREE.Group();
    obj.position.set(...xyz);
    scene.add(obj);
    return obj;
  };
  function add(parent, shape, colour, ...xyz) {
    const material = typeof colour === 'string' ? new THREE.MeshStandardMaterial({ color: colour }) : colour;
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(...xyz);
    parent.add(mesh);
    return mesh;
  }
  const ball = radius => new THREE.SphereGeometry(radius, 28, 20);
  const band = (r, h) => new THREE.CylinderGeometry(r, r, h, 32);
  const spun = pairs => new THREE.LatheGeometry(pairs.map(p => new THREE.Vector2(...p)), 36);
  const ring = (radius, thickness) => new THREE.TorusGeometry(radius, thickness, 10, 52);
  const solid = color => new THREE.MeshBasicMaterial({ color });

  // Lichte stippellijn. De aarde verbergt zelf de achterste helft.
  const orbit = new THREE.EllipseCurve(0, 0, 5.85, 4.1, 0, Math.PI * 2);
  const path = new THREE.BufferGeometry().setFromPoints(orbit.getPoints(240));
  const line = new THREE.Line(path, new THREE.LineDashedMaterial({
    color: '#c4e3ff', dashSize: .26, gapSize: .12, transparent: true, opacity: .55,
  }));
  line.computeLineDistances();
  line.rotation.set(-1.22, 0, .34, 'ZXY');
  scene.add(line);

  // De hond houdt hetzelfde gezicht als in de puzzel, met een pak en een bol vizier.
  const dog = group(-3.59, -.97, 3.86);
  const suit = new THREE.MeshStandardMaterial({ color:'#f3f6ff', roughness:.59 });
  const graphite = new THREE.MeshStandardMaterial({ color:'#263565', metalness:.18, roughness:.4 });
  const trim = new THREE.MeshStandardMaterial({ color:'#497aff', roughness:.45 });
  const gold = new THREE.MeshStandardMaterial({ color:'#ffb634', metalness:.25, roughness:.35 });
  const pup = add(dog, puppyHead(), new THREE.MeshStandardMaterial({ vertexColors:true }), 0, -1.08, .04);
  pup.scale.setScalar(1.86);
  const helmet = add(dog, ball(1.075), suit, 0, .56, -.03);
  helmet.scale.z = .32;
  add(dog, ball(1.12), fresnel('#beeaff', .035, .66, 2.45), 0, .56, .57);
  add(dog, ring(1.02, .087), graphite, 0, .56, .55);
  add(dog, ring(1.065, .065), suit, 0, .56, .49);
  const gloss = new THREE.MeshBasicMaterial({ color:'#fff', transparent:true, opacity:.7, depthWrite:false });
  for (const [x, y, z, s] of [[-.59, 1.24, 1.245, .17], [-.36, 1.42, 1.23, .066]]) {
    const gleam = add(dog, ball(s), gloss, x, y, z);
    gleam.scale.set(.51, 1.33, .36);
    gleam.rotation.z = -.79;
  }
  add(dog, ball(.56), suit, 0, -.54, .23).scale.set(.98,1.08,.88);
  add(dog, band(.47, .12), trim, 0, -.84, .19);
  add(dog, band(.55, .14), graphite, 0, -.31, .29);
  add(dog, band(.56, .052), gold, 0, -.39, .29);
  add(dog, new THREE.BoxGeometry(.4,.26,.1), graphite, 0,-.61,.71);
  for (const sign of [-1, 1]) {
    const x = sign;
    add(dog, band(.32, .24), suit, x * 1.065, .47, .42).rotation.z = Math.PI / 2;
    add(dog, band(.235, .09), trim, x * 1.196, .47, .42).rotation.z = Math.PI / 2;
    add(dog, band(.145, .105), graphite, x * 1.21, .47, .42).rotation.z = Math.PI / 2;
    add(dog, ball(.063), solid(sign === 1 ? '#66dcff' : '#ffc74d'), x * .098,-.61,.77);
    const arm = new THREE.Group();
    dog.add(arm);
    arm.position.set(x * .4, -.45, .29);
    arm.rotation.z = sign * (sign === 1 ? 1.24 : .96);
    arm.rotation.x = -.35;
    add(arm, new THREE.CapsuleGeometry(.195,.32,4,14), suit, 0,-.17,0);
    add(arm, band(.192,.135), trim, 0,-.41,0);
    add(arm, ball(.184), '#ffc374', 0,-.59,.01);
    const boot = new THREE.Group();
    dog.add(boot);
    boot.position.set(x * .226, -.86, .15);
    boot.rotation.set(-.36 + sign * .18, 0, sign * .27);
    add(boot, new THREE.CapsuleGeometry(.204,.29,4,14), suit, 0,-.16,0);
    add(boot, ball(.21), graphite, 0,-.4,.08).scale.set(1,.7,1.32);
  }
  dog.rotation.set(.19, .41, .26, 'ZXY');
  dog.scale.setScalar(.94);

  // Raket met een doorlopend profiel, patrijspoort en een lichtspoor langs de motor.
  const rocket = group(3.55, 1.34, 4.17);
  const enamel = new THREE.MeshStandardMaterial({ color:'#fb5041', roughness:.4 });
  add(rocket, spun([[.34,-.95],[.42,-.8],[.49,-.5],[.52,-.17],[.52,.23],[.48,.55],[.4,.84]]), suit, 0,0,0);
  add(rocket, spun([[.402,.84],[.34,1.03],[.23,1.26],[.1,1.49],[.05,1.55],[0,1.565]]), enamel, 0,0,0);
  add(rocket, band(.409,.058), gold, 0,.815,0);
  add(rocket, band(.45,.095), enamel, 0,-.725,0);
  add(rocket, band(.35,.15), graphite, 0,-.969,0);
  add(rocket, new THREE.CylinderGeometry(.23,.36,.25,32), graphite, 0,-1.08,0);
  add(rocket, ring(.244,.069), graphite, 0,.21,.475).rotation.x = -.1;
  add(rocket, ring(.238,.03), gold, 0,.21,.54).rotation.x = -.1;
  const port = add(rocket, ball(.225), new THREE.MeshPhongMaterial({ color:'#155cdf', shininess:90 }), 0,.21,.503);
  port.scale.z = .66;
  add(rocket, ball(.05), solid('#dbf9ff'), -.065,.286,.639);
  for (const sign of [-1,1]) {
    const profile = new THREE.Shape();
    profile.moveTo(.27,-.84);
    profile.lineTo(.46,-.135);
    profile.bezierCurveTo(.8,-.4,.87,-.79,.815,-1.245);
    profile.quadraticCurveTo(.8,-1.3,.73,-1.23);
    profile.lineTo(.55,-.976);
    profile.lineTo(.27,-.84);
    const fin = add(rocket, new THREE.ExtrudeGeometry(profile, {
      depth:.095, bevelSegments:3, bevelSize:.045, bevelThickness:.075,
    }), enamel, 0,0,-.045);
    fin.scale.x = sign;
  }
  const flame = add(rocket, spun([[0,-1.42],[.25,-.61],[.297,-.28],[.26,0]]),solid('#ff9830'),0,-1.18,0);
  add(flame, spun([[0,-1.03],[.14,-.38],[.16,-.16],[.09,0]]),solid('#fff2a4'),0,0,.18);
  const jetGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map:texture, color:'#ff943f', opacity:.42, depthWrite:false, blending:THREE.AdditiveBlending,
  }));
  jetGlow.position.set(0,-1.52,-.25);
  jetGlow.scale.set(1,1.82,1);
  rocket.add(jetGlow);
  rocket.rotation.set(.12,-.29,-.65,'ZXY');
  rocket.scale.setScalar(.94);

  const bolt = add(scene, boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), -3.64, 1.62, 3);
  bolt.rotation.set(.04, -.43, -.17);
  bolt.scale.setScalar(1.15);
  const plus = group(3.6, -1.82, 4.5);
  plus.scale.setScalar(.63);
  for (const a of [0, Math.PI / 2]) {
    add(plus, new THREE.BoxGeometry(1.12, .33, .3), '#9fddff', 0, 0, 0).rotation.z = a;
  }
  plus.rotation.set(.29, -.4, -.26);

  let visible = false, frame, last = 0;
  function paint(time) {
    const t = animate ? time / 1000 : 0;
    globe.rotation.y = -1.83 + Math.sin(t * .17) * .5;
    dog.position.y = -.97 + .12 * Math.sin(t * 1.18);
    dog.rotation.z = .33 + .07 * Math.cos(t);
    rocket.position.y = 1.34 + .12 * Math.sin(t * 1.4 + .4);
    rocket.position.x = 3.55 + .12 * Math.sin(t * 1.4 + .4);
    flame.scale.y = .97 + .08 * Math.cos(t * 12);
    plus.rotation.z = -.26 + .1 * Math.sin(t);
    bolt.rotation.z = -.17 + .09 * Math.cos(t);
    renderer.render(scene, camera);
    canvas.classList.add('ready');
  }
  function tick(time) {
    if (time - last >= 1000 / 24) { paint(time); last = time; }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && animate) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    if (!isFinite(aspect) || !aspect) return;
    camera.right = Math.max(6.6, 4.1 * aspect);
    camera.left = -camera.right;
    camera.top = camera.right / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    const scale = Math.min(1.7, devicePixelRatio);
    renderer.setSize(canvas.clientWidth * scale, canvas.clientHeight * scale, false);
    paint(performance.now());
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); }).observe(canvas);
  document.addEventListener('visibilitychange', resume);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
  });
}
