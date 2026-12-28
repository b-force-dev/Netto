import * as THREE from 'three';
import { Stage, V, calm, lights } from '../worlds.js';
import { glowTexture } from '../models.js';
import { fmt } from '../taal.js';
import { tools } from './kit.js';

// Eén renderer per puzzel. Alleen een vraag die de speler opent krijgt een model.
export function scenes(puzzle, canvas, setColour, subjects) {
  const stage = new Stage(canvas, 30);
  const made = new Map(), kit = tools(), glow = glowTexture();

  function create(item) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(getComputedStyle(document.body).getPropertyValue('--bg').trim());
    lights(scene, '#f4f9ff', '#7b8dbc', 2.85);
    const rim = new THREE.DirectionalLight('#a1dcff', 2.35);
    rim.position.set(6,4,-6);
    scene.add(rim);
    const root = kit.group(scene);
    const model = subjects[puzzle.items.indexOf(item)](root, kit, item);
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
    let shown = null, revealed = false;
    return {
      scene, labels:[], still:true,
      view:() => view,
      set(n, real) {
        if (shown === n && revealed === real) return;
        shown = n;
        revealed = real;
        stage.dirty = true;
        model.set?.(n,real);
        this.labels = model.marker && n >= (model.numberFrom || 1)
          ? [{ p:model.marker, t:fmt(n) + (item.lab ? ' ' + item.lab : ''), c:'pill' }]
          : [];
      },
      update(now,dt) {
        const still = calm();
        model.update?.(still ? 0 : now, still ? 0 : dt);
      },
    };
  }
  function show(item, n, real=false) {
    let world = made.get(item);
    if (!world || world !== stage.world) {
      setColour(item.palette);
      if (!world) { world = create(item); made.set(item,world); }
      stage.show(world);
    }
    world.set(n,real);
  }
  function answer(item) { show(item,item.truth,true); }
  async function reveal({guesses,truth,on,say,set,done}) {
    for (const [i,item] of puzzle.items.entries()) {
      on(i);
      show(item,guesses[i]);
      say(item.name);
      await stage.wait(.5);
      answer(item);
      set(i,truth[i]);
      say(item.name + ' · ' + fmt(truth[i]) + (item.lab ? ' ' + item.lab : ''));
      await stage.wait(1.05);
    }
    done();
  }
  function skip() {
    stage.clearTimers();
    answer(puzzle.items[0]);
  }
  return { look:show, answer, reveal, skip };
}
