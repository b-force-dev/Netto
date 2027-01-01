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

// Draait zo'n bouwer in één keer af, voor wie niet hoeft te wachten.
export const whole = job => { for (;;) { const bit = job.next(); if (bit.done) return bit.value; } };

// Onderdelen hapje voor hapje, binnen een andere bouwer.
export function* bits(pieces) { for (const piece of pieces) { if (piece.step) while (!piece.step()) yield; else piece(); yield; } }

/* Draait een bouwer in stukjes van hooguit room ms, met steeds ruimte voor de pagina ertussen; pause() gaat daaraan vooraf.
   Geeft de bouwer een getal, dan stopt het daar en krijg je dat getal. Nog een keer aanroepen gaat verder. */
export const steps = async (job, room = 40, pause = null) => {
  while (job) {
    const start = performance.now();
    do {
      const bit = job.next();
      if (bit.done) return;
      if (typeof bit.value === 'number') return bit.value;
    } while (performance.now() - start < room);
    pause?.();
    await new Promise(done => setTimeout(done));
  }
};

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

/* Shaders in porties. Biedt three ze allemaal tegelijk aan, dan zit de videokaart seconden vast en tekent de pagina niets, ook geen getypte toets.
   Het beeld waar de speler nu naar kijkt, krijgt ruimere porties. Met userData.gone is een beeld niet meer nodig en vervalt de rest. */
export function portions(stage) {
  const { r } = stage, whole = r.compileAsync.bind(r), { programs } = r.info, back = 4, front = 8;
  r.compileAsync = async (root, cam, scene = root) => {
    const first = [], rest = [], known = new Set(), busy = new Set(), jobs = [];
    root.traverse(o => {
      if (!o.material) return;
      // Dezelfde stof op hetzelfde soort voorwerp heeft dezelfde shader.
      const kind = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, !!o.morphTargetInfluences, Object.keys(o.geometry?.attributes || {})].join();
      (known.has(kind) ? rest : first).push(o);
      known.add(kind);
    });
    // Een shader voor de schaduwkaart is een andere dan voor het scherm. Elke portie moet dus hetzelfde doel houden als bij de aanvraag.
    const target = r.getRenderTarget();
    const compile = list => {
      const now = r.getRenderTarget();
      r.setRenderTarget(target);
      try { return whole({ traverse:f => list.forEach(f), traverseVisible() {} }, cam, scene); } finally { r.setRenderTarget(now); }
    };
    for (const o of first) {
      const before = programs.length, job = compile([o]);
      jobs.push(job);
      if (programs.length === before) continue;
      busy.add(job);
      job.then(() => busy.delete(job));
      while (busy.size >= (stage.world?.scene === scene ? front : back)) await Promise.race(busy);
      if (scene.userData.gone) { await Promise.all(jobs); return root; }
    }
    // Wachten tot alles klaar is. Ook op de losse porties: die kijken zelf nog een keer, en dan mag de tekenmachine nog niet weg zijn.
    await Promise.all([...jobs, compile([...first, ...rest])]);
    return root;
  };
}
