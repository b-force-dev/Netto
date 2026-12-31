// Zwaar bouwwerk in hapjes, zodat typen gewoon doorgaat terwijl het volgende beeld wordt gemaakt.

/* Eén zwaar onderdeel; make is een generator die af en toe pauze geeft.
   f() geeft het onderdeel meteen af, f.step() doet één hapje en zegt of het klaar is. */
export function slow(make) {
  let job = null, value, ready = false;
  const f = () => { while (!f.step()); return value; };
  f.step = () => {
    if (!ready) {
      const bit = (job ??= make()).next();
      if (bit.done) { value = bit.value; ready = true; job = null; }
    }
    return ready;
  };
  return f;
}

const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout:80 }) : setTimeout(f, 16);

// Maakt de onderdelen klaar in vrije momenten. enough() zegt dat het niet meer hoeft.
export const gently = (pieces = [], enough = () => false) => new Promise(done => {
  let i = 0;
  const work = time => {
    const start = performance.now(), room = Math.min(10, time?.timeRemaining?.() || 0);
    do {
      if (i >= pieces.length || enough()) return done();
      const piece = pieces[i];
      if (!piece.step) { piece(); i++; } else if (piece.step()) i++;
    } while (performance.now() - start < room);
    idle(work);
  };
  idle(work);
});
