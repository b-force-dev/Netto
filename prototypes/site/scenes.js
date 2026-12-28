// Alleen laden voor de drie puzzels met een eigen wereld.
import { Stage, EarthWorld, PuppyWorld, JetWorld } from './worlds.js';
import { FlightWorld, TowerWorld, StackFinale } from './lengths.js';
import { FetchFinale } from './sums.js';
import { DialWorld, RelayFinale } from './time.js';
import { fmt } from './taal.js';
import { worldColours } from './puzzles.js';

export function scenes(puzzle, canvas, setColour) {
  const stage = new Stage(canvas);
  const dial = (who, bg) => () => new DialWorld(stage, who, puzzle.time, bg);
  const types = {
    rate: () => new EarthWorld(stage),
    litter: () => new PuppyWorld(stage),
    fleet: () => new JetWorld(stage),
    dogs: () => new PuppyWorld(stage, { toy: true, bg: '#0f8285' }),
    flight: () => new FlightWorld(stage),
    tower: () => new TowerWorld(stage),
    'time-elephant': dial('elephant', '#5b35c8'),
    'time-flyer': dial('flyer', '#b4472a'),
    'time-paper': dial('paper', '#1763c7'),
    relay: () => new RelayFinale(stage, puzzle),
    fetch: () => new FetchFinale(stage, puzzle.things),
    stack: () => new StackFinale(stage),
  };
  const made = new Map();
  function show(key) {
    if (!made.has(key)) made.set(key, types[key]());
    const world = made.get(key);
    setColour(worldColours[key]);
    if (stage.world !== world) {
      world.reset();
      world.shownFor = null;
      stage.show(world);
    }
    return world;
  }
  function look(item, n) {
    const w = show(item.world);
    if (w.shownFor !== n) { w.set(n); w.shownFor = n; }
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
    for (let n = 0; n < n1;) {
      n = Math.min(n1, n + step);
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
    const f = show(puzzle.finale);
    f.reset();
    f.play(truth, guesses, k => {
      if (k === 'done') { stage.speed = 1; f.after?.(); }
    });
    stage.speed = 14;
  }
  return { look, reveal, skip };
}
