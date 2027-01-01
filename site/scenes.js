// Alleen laden voor de drie puzzels met een eigen wereld.
import { Stage, EarthWorld, JetWorld } from './worlds.js';
import { LaunchWorld, launchPieces } from './launchpad.js';
import { LifeboatWorld, boatPieces } from './lifeboats.js';
import { LitterWorld } from './litter.js';
import { HopWorld } from './firsthop.js';
import { reveals } from './reveal.js';
import { ZooWorld, face, board, zooPieces } from './zoo.js';
import { KittyHawkWorld, kittyPieces } from './kittyhawk.js';
import { PaperWorld } from './glider.js';
import { shell } from './paperhall.js';
import { gently } from './slow.js';
import { worldColours } from './puzzles.js';
import { tools } from './mini/kit.js';

// Kleine rekentekens in het voorwerp zelf. Alleen het startscherm vraagt erom (item.signs).
const signs = {
  // Concorde: een plus op het staartvlak en een maal op de romp, achter de neus. Ze vliegen mee met het voorste toestel.
  fleet(world, { sign, group }) {
    const jet = group(world.scene), update = world.update;
    for (const s of [-1, 1]) {
      sign(jet, '#8796bb', '+', s * .013, .235, -1.21, .17, .014).rotation.y = s * Math.PI / 2;
      sign(jet, '#8796bb', '×', s * .096, .012, 1.16, .075, .012).rotation.y = s * Math.PI / 2;
    }
    jet.matrixAutoUpdate = false;
    world.update = (...now) => {
      update.apply(world, now);
      world.guess.mesh(0).getMatrixAt(0, jet.matrix);
      jet.matrixWorldNeedsUpdate = true;
    };
  },
  // Dierentuin: in de palen en planken van het hek gebrand.
  'time-elephant'(world, { sign }) {
    for (const [mark, { x, y, z, a }, size] of [['+', face(2), .19], ['÷', board(2), .15], ['×', board(5), .15], ['−', face(6), .19]]) {
      sign(world.fence, '#5b3420', mark, x, y, z, size, .012).rotation.y = a;
    }
  },
  // Maanraket: rode tekens op de romp, geschilderd zoals de letters. Maten in meters.
  tower(world, { sign, group }) {
    const paint = group(world.rocket);
    paint.scale.setScalar(1 / 110.6);
    for (const [mark, a, y, r, size] of [['+', .63, 57.6, 5.06, 3.1], ['×', 1.3, 51.6, 5.06, 3.1], ['÷', .96, 79.7, 3.34, 2.3], ['=', .62, 16.7, 5.06, 2.7]]) {
      sign(paint, '#c93a30', mark, Math.sin(a) * r, y, Math.cos(a) * r, size, .5).rotation.y = a;
    }
  },
};

// Zware onderdelen die tijdens het typen in hapjes klaargemaakt worden.
const pieces = { dogs:boatPieces, tower:launchPieces, 'time-elephant':zooPieces, 'time-flyer':kittyPieces, 'time-paper':[shell] };

export function scenes(puzzle, canvas, setColour) {
  const stage = new Stage(canvas, 30);
  const types = {
    rate: () => new EarthWorld(stage),
    litter: () => new LitterWorld(stage),
    fleet: () => new JetWorld(stage),
    dogs: () => new LifeboatWorld(stage),
    flight: () => new HopWorld(stage),
    tower: () => new LaunchWorld(stage),
    'time-elephant': () => new ZooWorld(stage),
    'time-flyer': () => new KittyHawkWorld(stage),
    'time-paper': () => new PaperWorld(stage),
  };
  const made = new Map();
  function make(item) {
    const { world:key, signs:marks } = item;
    if (!made.has(item)) {
      made.set(item, types[key]());
      if (marks) signs[key]?.(made.get(item), tools());
    }
    return made.get(item);
  }
  // Het resultaat is klaar zodra een nieuw beeld er staat. real = het echte getal bij de onthulling.
  function show(item, n, real = false) {
    const world = make(item), fresh = world !== stage.world, state = n + (real ? '!' : '');
    if (fresh) setColour(worldColours[item.world]);
    if (world.state !== state) {
      if (fresh) world.reset();
      world.set(n, real);
      world.state = state;
      stage.dirty = true;
    }
    if (fresh) return stage.show(world);
  }
  // Bouwt een beeld dat straks pas aan de beurt is.
  const prepare = async item => {
    await gently(pieces[item.world], () => made.has(item));
    stage[pieces[item.world] ? 'rehearse' : 'prepare'](make(item));
  };
  return { look:show, prepare, ...reveals(stage, canvas, show, make) };
}
