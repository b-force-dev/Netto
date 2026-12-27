import * as THREE from 'three';
import { makeEarth, puppyGeo, boltGeo, toon } from './models.js';

// Eén kleine scène op de startpagina. Geen spel-loop, geluid of teller.
export function planet(canvas, animate) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6.8, 6.8, 4.1, -4.1, .1, 50);
  camera.position.z = 16;
  const sun = new THREE.DirectionalLight('#fff1dd', 2.45);
  sun.position.set(-5, 8, 6);
  scene.add(new THREE.HemisphereLight('#e5eeff', '#585ab4', 1.65), sun);

  const globe = makeEarth(2.94);
  globe.rotation.set(.13, -1.8, -.19);
  scene.add(globe);
  const halo = document.createElement('canvas');
  halo.width = halo.height = 256;
  const ctx = halo.getContext('2d');
  const glow = ctx.createRadialGradient(128, 128, 91, 128, 128, 128);
  glow.addColorStop(0, '#789bff');
  glow.addColorStop(.26, '#4666f87f');
  glow.addColorStop(1, '#283dff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(halo);
  texture.colorSpace = THREE.SRGBColorSpace;
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false }));
  aura.scale.setScalar(8.15);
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
  const ball = radius => new THREE.SphereGeometry(radius, 32, 22);
  const band = (r, h) => new THREE.CylinderGeometry(r, r, h, 32);

  // Lichte stippellijn. De aarde verbergt zelf de achterste helft.
  const orbit = new THREE.EllipseCurve(0, 0, 5.85, 4.1, 0, Math.PI * 2);
  const path = new THREE.BufferGeometry().setFromPoints(orbit.getPoints(240));
  const line = new THREE.Line(path, new THREE.LineDashedMaterial({
    color: '#b2c7ff', dashSize: .14, gapSize: .15, transparent: true, opacity: .7,
  }));
  line.computeLineDistances();
  line.rotation.set(-1.22, 0, .34, 'ZXY');
  scene.add(line);

  const dog = group(-3.43, -.92, 3.8);
  const pup = add(dog, puppyGeo(), toon({ color: '#ffb358' }), 0, -1.05, 0);
  pup.scale.setScalar(1.76);
  // Witte ruimtehelm met zonnekap, doorzichtig vizier en twee reflecties.
  const glass = new THREE.MeshPhongMaterial({
    color: '#acd9ff', transparent: true, opacity: .11, shininess: 40, depthWrite: false,
  });
  add(dog, ball(1.1), glass, 0, .55, .57);
  const rim = add(dog, new THREE.TorusGeometry(1.03, .088, 10, 52), '#eff5ff', 0, .56, .28);
  rim.rotation.x = -.12;
  for (const sign of [-1, 1]) {
    const ear = add(dog, band(.31, .23), '#f5faff', sign * 1.02, .44, .33);
    ear.rotation.z = Math.PI / 2;
    const pad = add(dog, band(.22, .08), '#477bef', sign * 1.155, .44, .33);
    pad.rotation.z = Math.PI / 2;
  }
  const gleam = add(dog, ball(.19), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .78 }), -.59, 1.22, 1.15);
  gleam.scale.set(.55, 1.35, .43);
  gleam.rotation.z = -.79;
  const collar = add(dog, new THREE.TorusGeometry(.57, .11, 10, 34), '#f24e45', 0, -.12, .43);
  collar.rotation.x = 1.32;
  add(dog, ball(.155), '#ffd12a', 0, -.23, 1.05);
  dog.rotation.set(.19, .43, .29, 'ZXY');

  const rocket = group(3.43, 1.32, 4.17);
  const shell = new THREE.LatheGeometry([
    [.34, -.95], [.48, -.7], [.55, -.25], [.55, .15], [.47, .66], [.38, .92],
  ].map(p => new THREE.Vector2(...p)), 36);
  add(rocket, shell, '#f4f3ff', 0, 0, 0);
  add(rocket, new THREE.ConeGeometry(.38, .73, 36), '#ff4b3b', 0, 1.285, 0);
  add(rocket, band(.4, .18), '#453063', 0, -.94, 0);
  const windowFrame = add(rocket, new THREE.TorusGeometry(.226, .065, 10, 36), '#f4b637', 0, .23, .505);
  windowFrame.rotation.x = -.14;
  add(rocket, ball(.221), '#175dcc', 0, .23, .48).scale.z = .6;
  add(rocket, ball(.046), '#fff', -.07, .306, .6);
  for (const sign of [-1, 1]) {
    const fin = add(rocket, ball(.45), '#ff4438', .49 * sign, -.62, 0);
    fin.scale.set(.56, 1.63, .49);
    fin.rotation.z = .42 * sign;
  }
  const flame = add(rocket, new THREE.ConeGeometry(.32, 1.2, 24), new THREE.MeshBasicMaterial({ color: '#ff9d35' }), 0, -1.6, 0);
  flame.rotation.x = Math.PI;
  const fire = add(rocket, new THREE.ConeGeometry(.18, .83, 24), new THREE.MeshBasicMaterial({ color: '#fff183' }), 0, -1.4, .15);
  fire.rotation.x = Math.PI;
  rocket.rotation.set(.14, -.3, -.65, 'ZXY');

  const bolt = add(scene, boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), -3.64, 1.62, 3);
  bolt.rotation.set(.04, -.43, -.17);
  bolt.scale.setScalar(1.15);
  const plus = group(3.6, -1.82, 4.5);
  plus.scale.setScalar(.85);
  for (const a of [0, Math.PI / 2]) {
    add(plus, new THREE.BoxGeometry(1.12, .33, .3), '#9fddff', 0, 0, 0).rotation.z = a;
  }
  plus.rotation.set(.29, -.4, -.26);
  const equal = group(-1.45, -3.09, 4.6);
  for (const y of [-.16, .16]) add(equal, new THREE.BoxGeometry(.84, .21, .22), '#bfa5ff', 0, y, 0);
  equal.rotation.set(.36, .14, -.24);

  let visible = false, frame, last = 0;
  function paint(time) {
    const t = animate ? time / 1000 : 0;
    globe.rotation.y = -1.83 + Math.sin(t * .17) * .5;
    dog.position.y = -.92 + .16 * Math.sin(t * 1.45);
    dog.rotation.z = .33 + .07 * Math.cos(t);
    rocket.position.y = 1.32 + .15 * Math.sin(t * 1.4 + .4);
    rocket.position.x = 3.43 + .12 * Math.sin(t * 1.4 + .4);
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
