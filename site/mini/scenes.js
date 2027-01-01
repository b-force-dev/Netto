import * as THREE from 'three';
import { Stage, V, calm, lights } from '../worlds.js';
import { reveals } from '../reveal.js';
import { glowTexture } from '../models.js';
import { tools } from './kit.js';
import { gently, slow, whole } from '../slow.js';

// Eén renderer per puzzel. Alleen een vraag die de speler opent krijgt een model.
export function scenes(puzzle, canvas, setColour, subjects) {
  const stage = new Stage(canvas, 30);
  const made = new Map(), kit = tools(), glow = glowTexture();

  // Een beeld mag ook een generator zijn: dan is er tijdens het bouwen ruimte voor typen (zie slow.js).
  function* building(item, coloured = canvas.closest('#tomorrow, #tryout') || document.body) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(getComputedStyle(coloured).getPropertyValue('--bg').trim());
    lights(scene, '#f4f9ff', '#7b8dbc', 2.85);
    const rim = new THREE.DirectionalLight('#a1dcff', 2.35);
    rim.position.set(6,4,-6);
    scene.add(rim);
    const root = kit.group(scene);
    let model = subjects[puzzle.items.indexOf(item)](root, kit, item);
    if (model.next) model = yield* model;
    const dir = V(...(model.dir || [2.4,1.8,9]));
    const look = V(...(model.look || [0,0,0]));
    const pool = new THREE.Sprite(new THREE.SpriteMaterial({
      map:glow, color:model.halo || '#72bdff', opacity:.4, transparent:true,
      blending:THREE.AdditiveBlending, depthWrite:false,
    }));
    pool.position.copy(look).addScaledVector(dir.clone().normalize(),-6);
    pool.scale.set(18,18,1);
    scene.add(pool);
    const view = { look,dir,fitW:model.width || 8,fitH:model.height || 8,snap:6 };
    let shown = null, revealed = false, held = null;
    return {
      scene, labels:[], still:true, warm:model.warm, start:model.start, more:model.more,
      view:() => view,
      // Zolang de rest nog gemaakt wordt, wacht een getypt getal boven reach even; zo hapert er niets en verschijnt alles tegelijk.
      release() { if (held) this.set(...held); },
      set(n, real) {
        held = null;
        if (this.hold && (real || n > this.reach)) { held = [n, real]; this.rush = true; return; }
        if (shown === n && revealed === real) return;
        shown = n;
        revealed = real;
        stage.dirty = true;
        model.set?.(n,real);
      },
      update(now,dt) {
        const still = calm();
        model.update?.(still ? 0 : now, still ? 0 : dt);
      },
    };
  }
  function* finish(world) { if (world.start) yield* world.start(); if (world.more) yield* world.more(); }
  // Het resultaat is klaar zodra een nieuw beeld er staat.
  function show(item, n, real=false) {
    let world = made.get(item);
    const fresh = !world || world !== stage.world;
    if (fresh) setColour(item.palette);
    if (!world) {
      world = whole(building(item));
      made.set(item,world);
      // Zonder getal is er nog veel verstopt: dat komt na het eerste beeld (zie premiere in worlds.js).
      world.split = !n && !real && !!world.more;
      if (!world.split) whole(finish(world));
    }
    world.set(n,real);
    if (fresh) return stage.show(world);
  }
  // Bouwt een beeld dat straks pas aan de beurt is, in zijn eigen kleur.
  async function prepare(item) {
    const { pieces } = subjects[puzzle.items.indexOf(item)];
    const build = slow(function* () {
      const colour = document.body.appendChild(document.createElement('i'));
      colour.dataset.world = item.palette;
      let world;
      try { world = yield* building(item, colour); } finally { colour.remove(); }
      yield* finish(world);
      return world;
    });
    if (stage.world?.hold) await stage.world.compiling; // eerst het beeld waar de speler naar kijkt helemaal af
    await gently([...pieces || [], build], () => made.has(item));
    if (made.has(item)) return;
    const world = build();
    made.set(item,world);
    world.set(0,false);
    stage[pieces ? 'rehearse' : 'prepare'](world);
  }
  return { look:show, prepare, ...reveals(stage, canvas, show, item => made.get(item)) };
}
