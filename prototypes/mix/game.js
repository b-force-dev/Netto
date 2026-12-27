import { Stage, EarthWorld, PuppyWorld, JetWorld, CAP, calm } from './worlds.js';
import { FlightWorld, TowerWorld, StackWorld, StackFinale } from './lengths.js';
import { TrayWorld, FetchFinale } from './sums.js';
import { DialWorld, LaneWorld, RelayFinale } from './time.js';
import { PUZZLES } from './puzzles.js';
import * as snd from './sound.js';

/* ---------- bouwstenen: een puzzel kiest hieruit ---------- */
const dial = (who, css, bg) => ({ make: (s, p) => new DialWorld(s, who, p.time, bg), css, bg, per: true, endless: true });
const WORLD = {
  rate: { make: s => new EarthWorld(s), css: 'earth', bg: '#0c1156' }, litter: { make: s => new PuppyWorld(s), css: 'pups', bg: '#ffd23f' }, fleet: { make: s => new JetWorld(s), css: 'jets', bg: '#e2525a' },
  dogs: { make: s => new PuppyWorld(s, { toy: true, bg: '#0f8285' }), css: 'dogs', bg: '#0f8285' }, flight: { make: s => new FlightWorld(s), css: 'flight', bg: '#8fd6ee', endless: true }, tower: { make: s => new TowerWorld(s), css: 'tower', bg: '#1b86d6', endless: true },
  'time-elephant': dial('elephant', 'zoo', '#5b35c8'), 'time-flyer': dial('flyer', 'dune', '#b4472a'), 'time-paper': dial('paper', 'sky', '#1763c7'),
  'fix-lanes': { make: (s, p) => new LaneWorld(s, p), css: 'lanes', bg: '#3d2a9c', per: true }, 'end-relay': { make: (s, p) => new RelayFinale(s, p), css: 'relay', bg: '#33208f', per: true },
  'fix-tray': { make: (s, p) => new TrayWorld(s, p.things), css: 'tray', bg: '#141a72', per: true }, 'fix-stack': { make: s => new StackWorld(s), css: 'tower', bg: '#1b86d6' },
  'end-fetch': { make: (s, p) => new FetchFinale(s, p.things), css: 'earth', bg: '#0c1156', per: true }, 'end-stack': { make: s => new StackFinale(s), css: 'stack', bg: '#133a8c' },
};
// calc = wat de linkerkant oplevert, solve = welk getal op plek i de som kloppend maakt, total = de plek van het product
const OP = {
  '−': { calc: v => v[0] - v[1], solve: (i, [a, b, c]) => [b + c, a - c, a - b][i] },
  '+': { calc: v => v[0] + v[1], solve: (i, [a, b, c]) => [c - b, c - a, a + b][i] },
  '×': { calc: v => v[0] * v[1], solve: (i, [a, b, c]) => [c / b, c / a, a * b][i], total: 2 },
  '÷': { calc: v => v[0] / v[1], solve: (i, [a, b, c]) => [b * c, a / c, a / b][i], total: 0 },
};
const MAX = 99999, $ = s => document.querySelector(s), body = document.body, fmt = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US'), icon = i => `<svg aria-hidden="true"><use href="#i-${i}"/></svg>`;
const unitOf = (it, n) => it.unit[n === 1 ? 0 : 1], share = x => Math.round(x * 100), near = (a, t) => Math.min(a, t) / Math.max(a, t), mean = v => v.reduce((s, x, i) => s + near(x, P.items[i].truth), 0) / 3;
const pct = x => x === 1 ? 100 : Math.min(99, share(x));
let stage, made = {}, P, g, first, at, run = 0, nav = 0;
const opened = Date.now();

const world = k => made[WORLD[k].per ? k + P.id : k] ??= WORLD[k].make(stage, P), sums = () => OP[P.op].calc(g) === g[2];
function boot() {
  try { stage = new Stage($('#c')); } catch (e) { $('#say').textContent = 'This game needs 3D graphics (WebGL), and this browser has it switched off.'; return; }
  buildPad(); const ro = new ResizeObserver(frame); ro.observe($('#dock')); ro.observe($('#head')); addEventListener('resize', frame);
  const want = Number(new URLSearchParams(location.search).get('p')); play(PUZZLES.find(p => p.id === want) || PUZZLES[0]);
}
function play(p) { P = p; run++; stage.clearTimers(); stage.speed = 1; g = [null, null, null]; first = null; ask(0); }

/* ---------- waar op het scherm is ruimte voor de wereld? ---------- */
function frame() {
  const W = innerWidth, H = innerHeight; if (W >= 900) { stage.rect = { x: 500, y: 40, w: W - 530, h: H - 80 }; return; }
  const top = $('#head').getBoundingClientRect().bottom, bot = $('#dock').getBoundingClientRect().top; body.style.setProperty('--top', top + 34 + 'px'); stage.rect = { x: 6, y: top + 2, w: W - 12, h: Math.max(110, bot - top - 6) };
}
const show = (...ids) => { for (const i of ['ask', 'fix', 'tell', 'sheet', 'bar', 'calc']) $('#' + i).hidden = !ids.includes(i); };
async function go(key, mode, setup) { // alleen de laatste tik telt
  const w = $('#wipe'), id = ++nav, k = WORLD[key]; w.style.setProperty('--next', k.bg); const next = world(key);
  if (stage.world && stage.world !== next && !calm()) { w.className = 'in'; await new Promise(r => setTimeout(r, 380)); if (id !== nav) return false; }
  body.dataset.world = k.css; body.dataset.mode = mode; $('meta[name=theme-color]').content = k.bg; body.classList.remove('end-x'); setup(next); stage.show(next); frame();
  if (w.className === 'in') { w.className = 'out'; setTimeout(() => { if (w.className === 'out') w.className = ''; }, 480); } return true;
}
const lasts = n => [[3600, 'hour'], [60, 'minute'], [1, 'second']].map(([u, w]) => { const k = Math.floor(n / u); n %= u; return k ? `${k} ${w}${k > 1 ? 's' : ''}` : ''; }).filter(Boolean).join(' ');
const say = t => { $('#say').textContent = t; };
const setNum = (n, xl) => { const e = $('#num'), s = n === null ? '' : fmt(n); if (e.textContent === s && !xl) return; e.textContent = s; e.className = s.length > 5 ? 'long' : xl ? 'xl' : ''; void e.offsetWidth; e.classList.add('pop'); };

/* ---------- 1. gokken ---------- */
function ask(i) {
  run++; at = i; const it = P.items[i];
  return go(it.world, 'ask', w => { show('ask'); $('#q').textContent = it.q; w.reset(); if (g[i]) setTimeout(() => { if (at === i && body.dataset.mode === 'ask' && g[i]) w.set(g[i]); }, 250); paint(); });
}
function paint() {
  const it = P.items[at], v = g[at], left = g.findIndex(x => x === null), chips = g.map((x, i) => `<button type="button" class="chip${i === at ? ' on' : ''}${x > 9999 ? ' l' : ''}" data-i="${i}" aria-label="${P.items[i].short}: ${x ?? 'no guess yet'}">${icon(P.items[i].icon)}${x === null ? '<i>?</i>' : fmt(x)}<small>${P.words[i]}</small></button>`);
  setNum(v); $('#unit').textContent = unitOf(it, v); $('#one').textContent = left === 0 && g.every(x => x === null) ? 'Three answers. Together they make a sum.' : 'The real answers fit this sum.'; $('#eq').innerHTML = `${chips[0]}<span class="sg">${P.op}</span>${chips[1]}<span class="sg">=</span>${chips[2]}`;
  say(v === null ? it.first : v >= 120 && P.time?.unit === ' s' ? `That’s ${lasts(v)}.` : v > CAP && !WORLD[it.world].endless ? `Showing ${fmt(CAP)}. The other ${fmt(v - CAP)} are waiting outside.` : it.notes.findLast(n => v >= n[0])?.[1] ?? '');
  const b = $('#go'); b.disabled = v === null; b.textContent = v === null ? 'Type a number' : left >= 0 ? 'Next' : 'Show me the first real answer';
}
function type(k) {
  if (body.dataset.mode !== 'ask') return; snd.wake(); let s = g[at] === null ? '' : String(g[at]);
  if (k === 'del') s = s.slice(0, -1); else { if (s.length >= 5) return; s += k; }
  g[at] = Number(s) || null; snd.key(k === 'del' ? 0 : Number(k)); world(P.items[at].world).set(g[at] || 0); paint(); if (s === '0') say('Zero? Then there would be nothing to ask about.');
}
function next() { if (body.dataset.mode !== 'ask' || g[at] === null) return; snd.wake(); const i = g.findIndex(x => x === null); if (i >= 0) ask(i); else { first = g.slice(); reveal(); } }

/* ---------- 2. het eerste echte antwoord ---------- */
async function reveal() {
  const id = ++run, i = P.open, it = P.items[i], T = it.truth, G = first[i], still = () => id !== run, rate = it.world === 'rate', w = world(it.world); at = i; stage.clearTimers(); stage.speed = 1;
  if (!await go(it.world, 'reveal', () => { show(rate && 'bar'); $('#q').textContent = it.q; w.reset(); w.set(G); setNum(G); $('#unit').textContent = 'you said'; say(''); $('#bar i').style.width = 0; $('#bar u').hidden = true; $('#sec').textContent = ''; })) return;
  await stage.wait(1); if (still()) return;
  w.freeze(); snd.poof(); setNum(0, true); $('#unit').textContent = ''; say(it.real); const second = f => { $('#bar i').style.width = f * 100 + '%'; $('#sec').textContent = f.toFixed(2) + ' s'; }; if (rate) second(0);
  await stage.wait(1.25); if (still()) return; say('');
  const step = Math.max(1, Math.round(T / 60)), beat = it.speed ? step / it.speed : Math.min(.5, 3.1 / (T / step)); let hit = false;
  for (let n = 0; n < T;) {
    n = Math.min(T, n + step); if (!hit && n >= G && G < T) { n = G; hit = true; } w.add(n - 1); setNum(n, true); snd.tick(n / T); if (rate) second((n - .5) / T);
    if (n === G && G < T) { say(rate ? `Your ${fmt(G)}. Only ${Math.max(1, Math.round((n - .5) / T * 100))}% of the second is gone.` : `${fmt(G)}. Just like you said.`); if (rate) { $('#bar u').hidden = false; $('#bar u').style.left = (n - .5) / T * 100 + '%'; } await stage.wait(1.5); if (still()) return; say(it.quiet ? 'There were more.' : 'It keeps going.'); }
    await stage.wait(beat); if (still()) return;
  }
  if (rate) second(1); $('#unit').textContent = unitOf(it, T); snd.chord(G === T ? 5 : 0); say(G === T ? 'Exactly what you said!' : G > T ? (it.quiet ? '' : `Your other ${fmt(G - T)} never happened.`) : ''); if (G > T) w.poof();
  await stage.wait(1); if (still()) return; if (rate && !calm()) { w.reset(); w.set(T); $('#bar').hidden = true; }
  if (it.fact === 'live') { const live = () => { if (still()) return; say(`About ${fmt(Math.round((Date.now() - opened) / 1000 * T))} since you opened this page.`); setTimeout(live, 250); }; live(); } else say(it.fact);
  g[i] = T; const fine = sums(); show('tell'); $('#tell').innerHTML = `<p class="miss">You said ${fmt(G)}. ${G === T ? 'Spot on.' : `It is <b>${fmt(T)}</b>.`}</p><button class="main" type="button">${fine ? 'Your sum still works' : 'Now your sum is broken. Fix it'}</button>`; $('#tell .main').onclick = () => { snd.wake(); repair(); }; frame();
}

/* ---------- 3. kloppend maken ---------- */
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M4 12h16M12 4v16"/></svg>', MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M4 12h16"/></svg>';
function repair() {
  const id = ++run, o = OP[P.op], lock = P.open; let was = null, gap0 = 1;
  const unit = i => o.total === i ? g[lock] : 1; // het totaal klikt in hele stukken mee
  const gapOf = () => g[2] - o.calc(g), target = i => { const t = o.solve(i, g); return t >= 1 && t <= MAX ? t : null; };
  go('fix-' + P.fix, 'fix', w => {
    show('fix', 'calc'); $('#q').textContent = sums() ? 'Still works. Trust them both?' : 'Which one do you trust less?'; w.reset();
    const col = i => i === lock ? '' : `<div class="col" data-i="${i}"><button type="button" class="pick" aria-pressed="false"><p>${P.items[i].q}</p></button><button type="button" class="pm" data-i="${i}" data-d="-1" aria-label="Fewer ${P.words[i]}">${MINUS}</button><strong></strong><button type="button" class="pm" data-i="${i}" data-d="1" aria-label="More ${P.words[i]}">${PLUS}</button></div>`;
    $('#fix').innerHTML = `<div class="cols">${col(0)}${col(1)}${col(2)}</div><button class="main" type="button"></button>`; $('#fix .main').onclick = () => { snd.wake(); finale(); };
    const cols = [...$('#fix').querySelectorAll('.col')], box = $('#fix .cols'), btns = [...box.querySelectorAll('.pm')], goBtn = $('#fix .main'); let open = null;
    // eerst kiezen: alleen de vraag die je aantikt krijgt een min en een plus
    const choose = i => { if (open === i) return; open = i; snd.wake(); snd.pop(); cols.forEach(c => { const on = +c.dataset.i === i; c.classList.toggle('open', on); c.querySelector('.pick').setAttribute('aria-pressed', on); }); draw(); };
    cols.forEach(c => c.addEventListener('click', e => { if (!e.target.closest('.pm')) choose(+c.dataset.i); }));
    const draw = () => {
      const d = gapOf(), ok = d === 0, left = o.calc(g); w.set(g); cols.forEach(c => { const i = +c.dataset.i, s = c.querySelector('strong'); s.textContent = fmt(g[i]); s.className = fmt(g[i]).length > 4 ? 'l' : ''; });
      const L = `${fmt(g[0])} ${P.op} ${fmt(g[1])} = ${fmt(Math.round(left))}`; const mark = i => i === lock ? `<u>${fmt(g[i])}</u>` : fmt(i === 2 ? Math.round(left) : g[i]); $('#calc b').innerHTML = `${mark(0)} ${P.op} ${mark(1)} = ${mark(2)}`; $('#calc').style.setProperty('--n', Math.max(9, L.length)); $('#calc span').textContent = `You say ${fmt(g[2])}`;
      const e = $('#calc em'); e.textContent = ok ? 'Your sum works' : `Your sum is off by ${fmt(Math.abs(Math.round(d)))}${P.gap || ''}`; e.className = d > 0 ? 'many' : ''; $('#calc').classList.toggle('ok', ok); box.classList.toggle('ok', ok); $('#calc').style.setProperty('--m', $('#calc span').textContent.length + e.textContent.length);
      const stuck = !ok && open !== null && target(open) === null && target(3 - lock - open) !== null; cols.forEach(c => c.classList.toggle('nudge', stuck && +c.dataset.i !== open));
      goBtn.disabled = !ok; goBtn.textContent = ok ? 'That’s my answer' : open === null ? 'Tap the one you trust less' : stuck ? 'Now try the other one' : 'Make your sum work';
      if (ok && was === false) { snd.clunk(); w.click(); try { navigator.vibrate?.(35); } catch (x) {} } was = ok; if (body.dataset.mode === 'fix') frame();
    };
    // staan beide getallen veel te hoog, dan stopt het zodra het andere erbij past, in de verhouding die je zelf gokte
    const room = i => { const j = 3 - lock - i, t = target(j); return t !== null && t >= g[i] * first[j] / first[i]; };
    // een stap; geeft false als hij vanzelf moet stoppen
    const move = (i, dir, k) => {
      const old = g[i], u = unit(i), t = target(i); let x = old + dir * k * u, stop = false; if (u > 1) x = dir > 0 ? Math.floor(x / u) * u : Math.ceil(x / u) * u; x = Math.min(Math.floor(MAX / u) * u, Math.max(u, x));
      if (t !== null && t !== old && (t - old) * (t - x) <= 0) { stop = true; x = Math.max(1, Math.round(t)); g[i] = x; if (x !== t && o.total !== undefined) g[o.total] = o.solve(o.total, g); } // past een factor net niet, dan schuift het totaal een klein stukje mee
      if (x === old && !stop) return false; const tight = o.total === undefined && t === null && !room(i); g[i] = x; if (tight && room(i)) stop = true; draw(); const d = Math.abs(gapOf()); gap0 = Math.max(gap0, d); if (d) snd.near(1 - d / gap0); return !stop;
    };
    const speed = (i, dir, held) => { const u = unit(i), t = target(i), ramp = Math.min(1, .35 + held); return ramp * (t !== null && Math.sign(t - g[i]) === dir ? Math.max(7, Math.abs(t - g[i]) / u * 2.4) : Math.max(5, g[i] / u * (dir < 0 ? 1.5 : .8))); };
    btns.forEach(b => hold(b, k => move(+b.dataset.i, +b.dataset.d, k), s => speed(+b.dataset.i, +b.dataset.d, s)));
    draw(); if (!was) { box.classList.add('bad'); snd.thunder(.6); }
  });
}
// ingedrukt houden: fn(aantal) steeds sneller; geeft fn false, dan stopt het
function hold(b, fn, rate) {
  let on = false; const stop = () => { on = false; b.classList.remove('down'); };
  const start = e => { if (b.disabled || on || e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); try { if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId); } catch (x) {} snd.wake(); on = true; b.classList.add('down'); if (fn(1) === false) return stop();
    const t0 = performance.now(); let last = t0, acc = 0; const tick = t => { if (!on || !b.isConnected) return stop(); const dt = Math.min(.05, (t - last) / 1000); last = t; const held = (t - t0) / 1000 - .28; if (held > 0) { acc += dt * rate(held); const k = Math.floor(acc); if (k) { acc -= k; if (fn(k) === false) return stop(); } } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
  b.addEventListener('pointerdown', start); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) b.addEventListener(x, stop); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) start(e); } });
}

/* ---------- 4. finale: de dingen doen de som ---------- */
function finale() {
  const id = ++run, T = P.items.map(x => x.truth), mine = g.map((x, i) => i === P.open ? first[i] : x), B = P.beats, still = () => id !== run; stage.clearTimers(); stage.speed = 1;
  go('end-' + P.finale, 'sum', w => {
    show(); say(''); w.reset(); const eq = $('#eqbig'); eq.className = ''; eq.style.setProperty('--n', T.map(fmt).join('').length + 3.4);
    const cell = i => `<div class="${i ? 'off' : ''}"><b>${i ? '?' : fmt(T[0])}</b><small>you ${fmt(mine[i])}</small></div>`; eq.innerHTML = `${cell(0)}<i>${P.op}</i>${cell(1)}<i>=</i>${cell(2)}`; const cells = eq.querySelectorAll('div'), put = (i, n) => { cells[i].className = ''; cells[i].firstChild.textContent = fmt(n); };
    if (P.op === '+') return w.play(T, mine, (k, n) => { if (still()) return; // beide kanten lopen tegelijk op
      if (k === 'a') say(B.a); if (k === 'lift') say(B.lift); if (k === 'b') put(1, n);
      if (k === 'c') { put(2, n); if (n === mine[2] && n < T[2]) { say(`${fmt(n)}. Just like you said.`); stage.wait(1.1).then(() => still() || say(B.more)); } }
      if (k === 'done') { T.forEach((x, i) => put(i, x)); eq.className = 'done'; say(mine[2] === T[2] ? `${B.done} You called it.` : B.done); snd.chord(5); stage.wait(2.4).then(() => still() || sheet()); }
    });
    w.play(T, mine, (k, n) => { if (still()) return;
      if (k === 'a' && !(n > 1 && P.op === '×')) say(B.a);
      if (k === 'b') { put(1, n); if (n === 1) say(B.b); if (n === mine[1] && n < T[1]) { say(`${fmt(n)}. Just like you said.`); stage.wait(1.25).then(() => still() || say(B.more)); } else if (n === T[1]) say(mine[1] === n ? `${fmt(n)}. Exactly what you said!` : B.all); }
      if (k === 'lift') say(B.lift);
      if (k === 'c') { put(2, n); if (P.op === '×' && n <= T[1] + 2) say(B.lift); }
      if (k === 'done') { T.forEach((x, i) => put(i, x)); eq.className = 'done'; say(B.done); snd.chord(5); stage.wait(P.finale === 'stack' ? 3.1 : 2.3).then(() => still() || sheet()); }
    });
  });
}

/* ---------- 5. uitslag ---------- */
// Was het de goede keuze? Het eerste getal dat naar verhouding het verst naast zat, had je moeten wantrouwen.
function verdict(T, end, before, after) {
  const two = [0, 1, 2].filter(i => i !== P.open), miss = i => 1 - near(first[i], T[i]), ch = two.filter(i => first[i] !== end[i]), N = i => P.items[i].name, up = t => t[0].toUpperCase() + t.slice(1), be = i => P.items[i].many ? 'were' : 'was', they = i => P.items[i].many ? 'They were' : 'It was', ones = i => P.items[i].many ? 'ones' : 'one';
  if (after === 100) return ['Flawless. Suspicious, even.', 'Flawless'];
  if (!ch.length) return after >= 75 ? ['Your sum held. So did you.', 'My sum never broke'] : ['Your sum worked. Your numbers didn’t.', 'My sum worked, my numbers didn’t'];
  if (ch.length > 1) return after > before ? ['You trusted neither. Smart.', 'I trusted neither, and it paid off'] : ['You trusted neither. They deserved better.', 'I should have trusted my first guesses'];
  const j = ch[0], k = two.find(i => i !== j), same = Math.abs(miss(j) - miss(k)) < .04;
  if (same) return miss(j) < .2 ? ['Tough call. Both were already close.', 'Tough call, both were close'] : ['Tough call. Both were just as wrong.', 'Tough call, both were off'];
  if (miss(j) < miss(k)) return [`You trusted ${N(k)}. ${they(k)} the wrong ${ones(k)}.`, 'I trusted the wrong one'];
  return near(end[j], T[j]) >= near(first[j], T[j]) ? [`Good call. ${up(N(j))} ${be(j)} the problem.`, 'I fixed the right one'] : [`Right suspect: ${N(j)}. Wrong direction.`, 'Right suspect, wrong direction'];
}
function sheet() {
  const T = P.items.map(x => x.truth), end = g.map((x, i) => i === P.open ? first[i] : x), before = pct(mean(first)), after = pct(mean(end)), moved = end.some((x, i) => x !== first[i]), el = $('#sheet');
  const [word, brag] = verdict(T, end, before, after), how = !moved ? 'You kept all your first guesses.' : `Before you fixed your sum: ${before}.`;
  const color = p => p >= 87 ? '#a9efc4' : p >= 67 ? '#d9f2a0' : p >= 40 ? '#ffd9a0' : '#ffc0b8';
  el.innerHTML = `<div class="in"><div class="score"><b>${after}<i>out of 100</i></b><div><h2>${word}</h2><p>${how}</p></div></div>` + P.items.map((it, i) => { const p = pct(near(end[i], T[i])); return `<div class="row">${icon(it.icon)}<div><strong>${fmt(T[i])} ${it.short}</strong><small class="me">You said ${fmt(first[i])}${end[i] !== first[i] ? `, then ${fmt(end[i])}` : ''}.</small><small>${it.fact === 'live' ? '' : it.fact + ' '}<a href="${it.src}" target="_blank" rel="noopener">Source</a></small></div><span class="tag" style="background:${color(p)}">${p}</span></div>`; }).join('') + '</div><div class="acts"><button type="button" id="copy">Copy result</button><button type="button" class="main" id="nxt">Next puzzle</button></div><button type="button" id="again">Play this one again</button>';
  stage.world.after?.(); say(''); body.classList.add('end-x'); show('sheet'); frame(); body.dataset.left = '1';
  $('#nxt').onclick = () => { snd.wake(); play(PUZZLES[(PUZZLES.indexOf(P) + 1) % PUZZLES.length]); }; $('#again').onclick = () => play(P);
  const sq = end.map((x, i) => { const p = near(x, T[i]) * 100; return p >= 87 ? '🟩' : p >= 67 ? '🟨' : p >= 40 ? '🟧' : '🟥'; }).join('');
  $('#copy').onclick = async () => { const t = `Netto #${P.id}: ${after} out of 100 ${sq}\n${brag}`; let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); } $('#copy').textContent = ok ? 'Copied' : 'Could not copy'; };
}

/* ---------- invoer ---------- */
function buildPad() {
  $('#pad').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('') + '<button type="button" class="del" data-k="del" aria-label="Delete last digit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h12v14H9l-6-7z"/><path d="m13 9.5 4 5m0-5-4 5"/></svg></button>' + [6, 7, 8, 9, 0].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('');
  $('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); type(b.dataset.k); } });
  $('#pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) type(b.dataset.k); });
  $('#eq').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && Number(b.dataset.i) !== at) { snd.wake(); ask(Number(b.dataset.i)); } }); $('#go').addEventListener('click', next);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^\d$/.test(e.key)) type(e.key); else if (e.key === 'Backspace') type('del'); else if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { if (body.dataset.mode === 'ask') next(); else [...document.querySelectorAll('#dock .main')].find(b => b.offsetParent && !b.disabled)?.click(); } });
  $('#snd').addEventListener('click', () => $('#snd').setAttribute('aria-pressed', snd.toggle()));
  addEventListener('pointerdown', e => { if (/reveal|sum/.test(body.dataset.mode) && !e.target.closest('button,a,#sheet')) { stage.speed = 3.2; } }); // tikken of vasthouden = sneller
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { if (stage) setTimeout(() => { stage.speed = 1; }, 260); });
}
boot();
if (location.hash === '#test') window.netto = { stage, made, reveal, repair, finale, sheet, state: () => ({ g, first }), set: (p, v) => { play(p.id ? p : PUZZLES.find(x => x.id === p)); g = v.slice(); first = v.slice(); }, puzzles: PUZZLES }; // alleen om te testen
