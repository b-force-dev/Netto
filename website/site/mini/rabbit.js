// Het langste konijn: een Vlaamse reus in de moestuin, bij zonsopkomst. Zijn lengte is je gok, in echte centimeters naast de wortels en de kolen.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { gently } from './flow.js';
import { flemish } from './flemish.js';
import { LEAN, AX, AZ, weather, dawn, lawn, garden } from './garden.js';

const IDLE = 46; // zonder gok: een gewoon konijn
// Rond een gewoon konijn groeit de moestuin een beetje mee, zodat een wortel de maat niet verklapt. Van vijf tot dertig meter precies op maat. Daarna steeds iets langer, tot hij bij een miljard zo lang is als het hele landschap.
const reach = n => n <= 0 ? IDLE : n <= 3000 ? gently(n, 60) : 3000 * (n / 3000) ** .2;

// Schaduwen staan standaard uit. Dit onzichtbare stipje wordt als eerste klaargezet en zet ze aan voor de rest.
function shades(root) {
  const m = new THREE.MeshBasicMaterial();
  m.onBeforeCompile = (sh, r) => { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; };
  m.customProgramCacheKey = () => 'schaduw-aan';
  const dot = new THREE.Mesh(new THREE.BoxGeometry(1e-4, 1e-4, 1e-4), m);
  dot.position.y = -3;
  root.add(dot);
}

export function rabbit(root, kit) {
  shades(root);
  const scene = root.parent, view = { width:8, height:7.4, dir:[0, .2, 1], look:[0, 0, 0], halo:'#000000' };
  mood(root, { sky:.95, skyColor:'#cfeee6', groundColor:'#4d6b2e', key:0, rim:0 });
  for (const o of scene.children) if (o.isLight && !o.intensity) o.visible = false; // een lamp die uit staat, kost anders toch rekenwerk
  // Laag zonlicht van linksvoor op zijn kop, en warm tegenlicht van rechtsachter door de oren en de vacht.
  const from = V(-5.2, 6.4, 7.2), back = V(5.5, 4.6, -8), sun = new THREE.DirectionalLight('#ffe0b0', 2.9), glow = new THREE.DirectionalLight('#ffb765', 3.1);
  sun.position.copy(from); glow.position.copy(back);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left:-7, right:7, top:6, bottom:-6, near:1, far:26 });
  // En een zachte warme weerschijn van de lichte kant, zodat zijn kin niet blauw wordt.
  const fill = new THREE.DirectionalLight('#ffd2a0', .55); fill.position.set(-2, -1.2, 8);
  scene.add(sun, glow, fill);

  const { u:air, hazy } = weather(scene.background), shared = { spot:{ value:V(0, 0, 1) }, lying:{ value:new THREE.Vector4(IDLE, 0, 0, 0) }, time:{ value:0 }, hills:{ value:0 } };
  const light = { before:{ value:V() }, behind:{ value:V() } };
  dawn(scene, air);
  const floor = lawn(scene, hazy, shared), world = kit.group(root), animal = kit.group(world), bunny = flemish(animal, kit, hazy, light);
  animal.rotation.y = -Math.PI / 2 + LEAN;
  const { settle, cull, can, loose } = garden(world, kit, hazy, shared);
  let frame = 0, drawn = 0, seen = '';
  scene.onBeforeRender = (r, s, cam) => {
    const now = [shared.lying.value.x, ...cam.position, cam.aspect, cam.view?.offsetX, cam.view?.offsetY].map(v => (v || 0).toFixed(3)).join();
    if (now !== seen) { seen = now; cull(cam); }
    // Ligt hij stil, dan is een nieuwe schaduw om de paar beeldjes genoeg.
    if (drawn !== shared.lying.value.x || frame++ % 8 === 0) { r.shadowMap.needsUpdate = true; drawn = shared.lying.value.x; }
    light.before.value.copy(from).normalize().transformDirection(cam.matrixWorldInverse);
    light.behind.value.copy(back).normalize().transformDirection(cam.matrixWorldInverse);
  };

  let aim = IDLE, now = IDLE, near = 1, close = 1; // close: zonder gok zie je alleen zijn kop van dichtbij, zonder iets om hem aan af te meten
  return {
    ...view,
    set(n) { aim = reach(n); near = n > 0 ? 0 : 1; },
    update(t, dt) {
      now = dt ? now * (aim / now) ** (1 - Math.exp(-dt * 7)) : aim;
      if (Math.abs(now / aim - 1) < .001) now = aim;
      close += (near - close) * (dt ? 1 - Math.exp(-dt * 7) : 1);
      const n = now, wide = (10.5 + 1.57 * n) * (1 - .66 * close), s = 8 / wide, mid = (.41 - .29 * close) * n + .6 * (1 - close);
      bunny.grow(smooth(Math.log(7), Math.log(70), Math.log(n)));
      bunny.pose(t);
      animal.scale.setScalar(n);
      world.scale.setScalar(s);
      world.position.set(-mid * AX * s, -(.26 * n + 1) * s * (1 + .12 * close), -mid * AZ * s * .5);
      floor.position.y = world.position.y;
      shared.spot.value.set(world.position.x, world.position.z, s);
      shared.lying.value.x = n;
      shared.time.value = t;
      shared.hills.value = smooth(1500, 9000, n);
      settle(n);
      for (const o of loose) o.visible = n < 2500;
      if (close >= .5) can.visible = false; // een gieter in de hoek zou alsnog een maat geven
    },
  };
}
