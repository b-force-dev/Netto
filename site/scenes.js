// Alleen laden voor de drie puzzels met een eigen wereld.
import { Stage, EarthWorld, PuppyWorld, JetWorld } from './worlds.js';
import { StackFinale } from './lengths.js';
import { LaunchWorld } from './launchpad.js';
import { FlightWorld } from './firstflight.js';
import { FetchFinale } from './sums.js';
import { DialWorld, RelayFinale } from './time.js';
import { ZooWorld, face, board } from './zoo.js';
import { KittyHawkWorld } from './kittyhawk.js';
import { fmt } from './taal.js';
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

export function scenes(puzzle, canvas, setColour) {
  const stage = new Stage(canvas);
  const dial = (who, bg) => () => new DialWorld(stage, who, puzzle.time, bg);
  const types = {
    rate: () => new EarthWorld(stage),
    litter: () => new PuppyWorld(stage),
    fleet: () => new JetWorld(stage),
    dogs: () => new PuppyWorld(stage, { toy: true, bg: '#0f8285' }),
    flight: () => new FlightWorld(stage),
    tower: () => new LaunchWorld(stage),
    'time-elephant': () => new ZooWorld(stage),
    'time-flyer': () => new KittyHawkWorld(stage),
    'time-paper': dial('paper', '#1763c7'),
    relay: () => new RelayFinale(stage, puzzle),
    fetch: () => new FetchFinale(stage, puzzle.things),
    stack: () => new StackFinale(stage),
  };
  const made = new Map();
  let ready;
  function make(key, item) {
    if (!made.has(key)) {
      made.set(key, types[key]());
      if (item?.signs) signs[key]?.(made.get(key), tools());
    }
    return made.get(key);
  }
  function show(key, item) {
    const world = make(key, item);
    setColour(worldColours[key]);
    if (stage.world !== world) {
      world.reset();
      world.shownFor = null;
      ready = stage.show(world);
    }
    return world;
  }
  function look(item, n) {
    ready = null;
    const w = show(item.world, item);
    if (w.shownFor !== n) { w.set(n); w.shownFor = n; }
    return ready;
  }
  // Bouwt een beeld dat straks pas aan de beurt is; na de vragen is dat het slot.
  function prepare({ world }) {
    stage.prepare(make(made.has(world) ? puzzle.finale : world));
  }

  // De originele onthulling telt het eerste antwoord uit en speelt daarna de som.
  async function reveal({ guesses, truth, on, say, set, done }) {
    const it = puzzle.items[0], n1 = truth[0], beats = puzzle.beats;
    await stage.wait(1);
    const world = show(it.world);
    on(0);
    world.reset();
    world.set(guesses[0]);
    await stage.wait(.9);
    world.freeze();
    await stage.wait(.6);
    const step = Math.max(1, Math.round(n1 / 60));
    const beat = it.speed ? step / it.speed : Math.min(.45, 2.6 / (n1 / step));
    // De slurf loopt van de gok naar het antwoord, seconde voor seconde. Een wilde gok begint een minuut ervandaan.
    const from = world.walks ? guesses[0] : 0, near = Math.max(n1 - 60, Math.min(n1 + 60, from));
    if (near !== from) {
      world.add(near - 1);
      set(0, near);
      await stage.wait(.7);
    }
    for (let n = near; n !== n1;) {
      n = n < n1 ? Math.min(n1, n + step) : Math.max(n1, n - step);
      world.add(n - 1);
      set(0, n);
      await stage.wait(beat);
    }
    if (guesses[0] > n1) world.poof();
    say(fmt(n1) + ' ' + it.is);
    await stage.wait(1.7);
    const finale = show(puzzle.finale);
    finale.reset();
    on(1);
    say(beats.a);
    finale.play(truth, guesses, (key, n) => {
      if (key === 'b') { set(1, n); if (n === 1 && beats.b) say(beats.b); }
      if (key === 'lift') { say(beats.lift); on(puzzle.op === '+' ? 1 : 2); }
      if (key === 'c') {
        set(2, n);
        if (puzzle.op === '×' && n <= truth[1] + 2) { say(beats.lift); on(2); }
      }
      if (key === 'done') {
        truth.forEach((v, i) => set(i, v));
        say(beats.done);
        stage.wait(1.8).then(() => { finale.after?.(); done(); });
      }
    });
  }
  function skip({ truth, guesses }) {
    stage.clearTimers();
    ready = null;
    const f = show(puzzle.finale);
    f.reset();
    f.play(truth, guesses, k => {
      if (k === 'done') { stage.speed = 1; f.after?.(); }
    });
    stage.speed = 14;
    return ready;
  }
  return { look, prepare, reveal, skip };
}
