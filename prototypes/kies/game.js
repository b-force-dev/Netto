// Netto: vul een kloppende som in. Elke ingeleverde som blijft staan, met per getal een kleur en een pijl.
// Vind alle drie de getallen in zes keer.
import { Stage, EarthWorld, PuppyWorld, JetWorld } from './worlds.js';
import { FlightWorld, TowerWorld, StackWorld, StackFinale } from './lengths.js';
import { TrayWorld, FetchFinale } from './sums.js';
import { DialWorld, LaneWorld, RelayFinale } from './time.js';
import { PUZZLES as ALL } from './puzzles.js';
import { NL, KEEP, fmt, tr, translate } from './taal.js';
import * as snd from './sound.js';

const dial = (who, css, bg) => ({ make: (s, p) => new DialWorld(s, who, p.time, bg), css, per: true });
const WORLD = {
  rate: { make: s => new EarthWorld(s), css: 'earth' }, litter: { make: s => new PuppyWorld(s), css: 'pups' }, fleet: { make: s => new JetWorld(s), css: 'jets' },
  dogs: { make: s => new PuppyWorld(s, { toy: true, bg: '#0f8285' }), css: 'dogs' }, flight: { make: s => new FlightWorld(s), css: 'flight' }, tower: { make: s => new TowerWorld(s), css: 'tower' },
  'time-elephant': dial('elephant', 'zoo', '#5b35c8'), 'time-flyer': dial('flyer', 'dune', '#b4472a'), 'time-paper': dial('paper', 'sky', '#1763c7'),
  'fix-lanes': { make: (s, p) => new LaneWorld(s, p), css: 'lanes', per: true }, 'fix-tray': { make: (s, p) => new TrayWorld(s, p.things), css: 'tray', per: true }, 'fix-stack': { make: s => new StackWorld(s), css: 'tower' },
  'end-relay': { make: (s, p) => new RelayFinale(s, p), css: 'relay', per: true }, 'end-fetch': { make: (s, p) => new FetchFinale(s, p.things), css: 'earth', per: true }, 'end-stack': { make: s => new StackFinale(s), css: 'stack' },
};
const OP = {
  '−': { calc: v => v[0] - v[1], solve: (i, [a, b, c]) => [b + c, a - c, a - b][i] },
  '+': { calc: v => v[0] + v[1], solve: (i, [a, b, c]) => [c - b, c - a, a + b][i] },
  '×': { calc: v => v[0] * v[1], solve: (i, [a, b, c]) => [c / b, c / a, a * b][i] },
  '÷': { calc: v => v[0] / v[1], solve: (i, [a, b, c]) => [b * c, a / c, a / b][i] },
};
const PUZZLES = translate(ALL), MAX = 99999, TRIES = 6, CLOSE = .8, $ = s => document.querySelector(s), body = document.body;
const good = x => Number.isInteger(x) && x >= 1 && x <= MAX, near = (a, t) => Math.min(a, t) / Math.max(a, t), pct = x => x === 1 ? 100 : Math.min(99, Math.round(x * 100));
const heat = (a, t) => a === t ? 2 : near(a, t) >= CLOSE ? 1 : 0, WORD = ['far off', 'close', 'right'], BLOCK = ['⬛', '🟨', '🟩'];
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>', MINUS = PLUS.replace('M12 4v16', '');
const ARROW = up => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${up ? 'M12 21V4M5 11l7-7 7 7' : 'M12 3v17M5 13l7 7 7-7'}"/></svg>`;
let stage, made = {}, P, T, g, tries, at = 0, run = 0, phase, tiles = [], was = false, since = 0;

const world = k => made[WORLD[k].per ? k + P.id : k] ??= WORLD[k].make(stage, P);
const full = () => g.every(Boolean), fits = () => full() && OP[P.op].calc(g) === g[2], score = v => v.reduce((s, x, i) => s + near(x, T[i]), 0) / 3;
const say = h => { if ($('#say').innerHTML !== h) $('#say').innerHTML = h; };
const known = i => tries.some(t => t[i] === T[i]), last = i => tries.length ? tries.at(-1)[i] : 0; // een getal dat goed was, staat vast
const canEdit = i => phase === 'play' && !known(i), firstOpen = () => [0, 1, 2].find(i => !known(i)) ?? 0;
function show(key) { const w = world(key); $('#view').dataset.world = body.dataset.world = WORLD[key].css; if (stage.world !== w) { w.reset(); w.shownFor = null; stage.show(w); } return w; }
const mouse = () => matchMedia('(hover:hover)').matches, focusTile = i => mouse() && tiles[i].querySelector('input')?.focus({ preventScroll: true });
function setPhase(p) { phase = p; since = performance.now(); body.dataset.phase = p; }
function go(text, on = true, kind = '') { const b = $('#go'); b.textContent = text; b.disabled = !on; b.className = kind; }

/* ---------- opbouw ---------- */
function play(p) {
  P = p; T = p.items.map(x => x.truth); run++; stage.clearTimers(); stage.speed = 1; stage.world = null; g = [0, 0, 0]; tries = []; was = false; setPhase('play'); history.replaceState(null, '', `?${KEEP}p=${p.id}`);
  $('#copy').hidden = true; $('#past').innerHTML = ''; body.dataset.tries = 0;
  $('#sum').innerHTML = p.items.map((it, i) => `${i ? `<div class="op${i > 1 ? ' eq' : ''}">${i > 1 ? '=' : p.op}</div>` : ''}<section class="tile" data-i="${i}"><p id="q${i}" hidden>${it.q}</p><div class="row"><input class="num" inputmode="numeric" autocomplete="off" placeholder="?" aria-labelledby="q${i}"></div><div class="lab">${it.name}<span>${it.lab}</span></div></section>`).join('');
  tiles = [...document.querySelectorAll('.tile')];
  tiles.forEach((c, i) => {
    const inp = c.querySelector('input');
    inp.addEventListener('focus', () => { pick(i); inp.select(); });
    inp.addEventListener('input', () => { const s = inp.value.replace(/[,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\..*$/, '').replace(/\D/g, '').replace(/^0+/, '').slice(0, 5); if (inp.value !== s) inp.value = s; snd.wake(); snd.key(Number(s.slice(-1)) || 0); g[i] = Number(s) || 0; put(i, g[i], true); paint(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !$('#go').disabled) $('#go').click(); } });
    c.addEventListener('click', e => { if (e.target.closest('input,a') || phase !== 'play') return; if (canEdit(i)) inp.focus(); else pick(i); });
  });
  pick(0); focusTile(0);
}
function pick(i) { at = i; tiles.forEach((c, k) => c.classList.toggle('on', k === i)); ask(); paint(); }
// het beeld hoort bij de vraag die je gekozen hebt; is het vak nog leeg, dan zie je je vorige getal
function look() { const w = show(P.items[at].world), n = g[at] || last(at); if (w.shownFor !== n) { w.set(n); w.shownFor = n; } }
function put(i, n, keep) { const e = tiles[i].querySelector('.num'); if (!keep) { if ('value' in e) e.value = n || ''; else e.textContent = n ? fmt(n) : '?'; } e.dataset.len = String(n || '').length; }
function ask(html) { $('#ask p').innerHTML = html || P.items[at].q; const e = canEdit(at); document.querySelectorAll('#ask button').forEach(b => { b.hidden = phase === 'done'; b.disabled = !e; }); }

function paint() {
  if (phase !== 'play') return; look();
  const f = full(), ok = fits(), rest = [0, 1, 2].some(i => i !== at && !g[i]);
  $('#sum').className = ok ? 'fit' : f ? 'bad' : ''; say(!f ? '' : tr(ok ? 'The sum fits' : 'The sum does not fit')); // tekst alleen voor de schermlezer
  if (!f) { if (rest) go(tr(g[at] ? 'Next' : 'Skip'), true, g[at] ? '' : 'soft'); else go(tr('Type a number'), false); }
  else if (!ok) go(tr('Make the sum fit'), false);
  else if (tries.some(t => t.join() === g.join())) go(tr('You tried this sum'), false);
  else go(tr('Check: try # of #', tries.length + 1, TRIES));
  if (ok && !was) snd.clunk(); was = ok;
}
function next() {
  if (performance.now() - since < 450) return; // dubbelklik slaat geen stap over
  snd.wake();
  if (phase === 'play') { if (full()) return check(); const i = [1, 2].map(k => (at + k) % 3).find(i => !g[i]); pick(i); tiles[i].querySelector('input').focus({ preventScroll: true }); }
  else if (phase === 'reveal') skip(); else if (phase === 'done') play(PUZZLES[(PUZZLES.indexOf(P) + 1) % PUZZLES.length]);
}

/* ---------- plus en min ---------- */
const target = i => { if (g.some((x, k) => k !== i && !x)) return null; const t = OP[P.op].solve(i, g); return good(t) ? t : null; };
function move(i, dir, k) { // vasthouden stopt bij het getal waarmee de som past
  const old = g[i] || last(i), t = target(i); let x = Math.min(MAX, Math.max(1, old + dir * k)), stop = false;
  if (old && t !== null && t !== old && (t - old) * (t - x) <= 0) { x = t; stop = true; } if (x === g[i]) return false; g[i] = x; put(i, x); snd.pop(); paint(); return !stop;
}
const speed = (i, dir, held) => { const t = target(i), ramp = Math.min(1, .3 + held * .8); return ramp * (t !== null && Math.sign(t - g[i]) === dir ? Math.max(6, Math.abs(t - g[i]) * 1.8) : Math.max(6, g[i] * .7)); };
function hold(b, dir) {
  let on = false; const stop = () => { on = false; b.classList.remove('down'); };
  const start = e => { const i = at; if (on || e.button || !canEdit(i)) return; e.preventDefault(); if (document.activeElement?.matches('.num')) document.activeElement.blur(); try { if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId); } catch (x) {} snd.wake(); on = true; b.classList.add('down'); if (move(i, dir, 1) === false) return stop();
    const t0 = performance.now(); let prev = t0, acc = 0; const tick = t => { if (!on || !canEdit(i)) return stop(); const dt = Math.min(.05, (t - prev) / 1000), held = (t - t0) / 1000 - .3; prev = t; if (held > 0) { acc += dt * speed(i, dir, held); const k = Math.floor(acc); if (k) { acc -= k; if (move(i, dir, k) === false) return stop(); } } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
  b.addEventListener('pointerdown', start); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) b.addEventListener(x, stop); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) start(e); } });
}

/* ---------- inleveren: de som schuift omhoog en blijft staan, met kleuren en pijlen ---------- */
function fixed(i, n, isNew) { const row = tiles[i].querySelector('.row'); let e = row.querySelector('output'); if (!e) { row.innerHTML = '<output class="num" aria-live="off"></output>'; e = row.firstChild; } e.textContent = n === null ? '?' : fmt(n); e.dataset.len = String(n ?? '').length; tiles[i].classList.toggle('lock', !!isNew); if (isNew) { e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); } }
function check() {
  const t = [...g], id = run, old = T.map((x, i) => known(i)); tries.push(t); const n = tries.length, won = t.every((x, i) => x === T[i]);
  $('#past').insertAdjacentHTML('beforeend', `<div class="try">${t.map((x, i) => { const h = heat(x, T[i]); return `${i ? `<i>${i > 1 ? '=' : P.op}</i>` : ''}<span class="c${h}" style="--d:${i * .22}s" data-len="${String(x).length}" role="img" aria-label="${fmt(x)}, ${tr(WORD[h])}${h < 2 ? tr(x < T[i] ? ', the real number is higher' : ', the real number is lower') : ''}"><b>${fmt(x)}</b>${h < 2 ? ARROW(x < T[i]) : ''}</span>`; }).join('')}</div>`);
  body.dataset.tries = n; document.activeElement?.blur(); [0, 1, 2].forEach(i => setTimeout(() => id === run && snd.key(2 + heat(t[i], T[i]) * 3), 120 + i * 220));
  if (won || n === TRIES) { setPhase('wait'); $('#sum').className = won ? 'fit' : ''; ask(); go('', false, 'gone'); stage.wait(won ? 1 : 1.3).then(() => id === run && reveal(won)); return; }
  g = T.map((x, i) => known(i) ? x : 0); was = false; since = performance.now(); T.forEach((x, i) => { if (!known(i)) put(i, 0); else if (!old[i]) fixed(i, x, true); });
  at = firstOpen(); pick(at); focusTile(at);
}

/* ---------- de echte antwoorden ---------- */
const lab = (i, n) => { tiles[i].querySelector('.lab').innerHTML = `${P.items[i].name}<span>${tr('you: #', fmt(n))}</span>`; };
async function real(i, mine, still) { // het echte antwoord telt op in zijn eigen wereld
  const it = P.items[i], n1 = T[i], w = show(it.world); tiles.forEach((c, k) => c.classList.toggle('on', k === i)); at = i; ask(); fixed(i, null); w.reset(); w.set(mine); await stage.wait(.9); if (still()) return;
  w.freeze(); snd.poof(); await stage.wait(.6); if (still()) return;
  const step = Math.max(1, Math.round(n1 / 60)), beat = it.speed ? step / it.speed : Math.min(.45, 2.6 / (n1 / step));
  for (let n = 0; n < n1;) { n = Math.min(n1, n + step); w.add(n - 1); fixed(i, n); snd.tick(n / n1); await stage.wait(beat); if (still()) return; }
  fixed(i, n1, true); snd.chord(0); if (mine > n1) w.poof(); say(`${fmt(n1)} ${it.is}`); await stage.wait(1.7);
}
async function reveal(won) {
  const id = ++run, still = () => id !== run, B = P.beats, mine = tries.at(-1); setPhase('reveal'); stage.clearTimers(); stage.speed = 1; $('#sum').className = ''; go(tr('Skip'), true, 'soft');
  tiles.forEach((c, i) => { if (won) fixed(i, T[i], true); else { fixed(i, null); lab(i, mine[i]); } }); ask();
  if (won) { say(`<b>${tr('Solved in #', tries.length)}</b>`); snd.chord(5); await stage.wait(1.4); } else { say(tr('The real answers')); await stage.wait(1.2); if (still()) return; await real(0, mine[0], still); } if (still()) return;
  const f = show('end-' + P.finale), on = i => { tiles.forEach((c, k) => c.classList.toggle('on', k === i)); if (at !== i) { at = i; ask(); } }, set = (i, n) => won || fixed(i, n, n === T[i]); f.reset(); on(1); say(B.a);
  f.play(T, mine, (k, n) => { if (still()) return;
    if (k === 'b') { set(1, n); if (n === 1 && B.b) say(B.b); }
    if (k === 'lift') { say(B.lift); on(P.op === '+' ? 1 : 2); }
    if (k === 'c') { set(2, n); if (P.op === '×' && n <= T[1] + 2) { say(B.lift); on(2); } }
    if (k === 'done') { T.forEach((x, i) => fixed(i, x, true)); say(B.done); snd.chord(5); stage.wait(1.8).then(() => still() || result()); }
  });
}
function skip() { run++; stage.clearTimers(); const f = show('end-' + P.finale); f.reset(); f.play(T, tries.at(-1), k => { if (k === 'done' && phase === 'done' && stage.world === f) { stage.speed = 1; f.after?.(); } }); T.forEach((x, i) => fixed(i, x, true)); result(true); stage.speed = 14; }
function result(quick) {
  setPhase('done'); if (!quick) stage.world.after?.(); const n = tries.length, won = tries.at(-1).every((x, i) => x === T[i]), best = pct(Math.max(...tries.map(score)));
  const about = P.items.map((it, i) => `${fmt(T[i])} ${it.is}. ${it.fact} <a href="${it.src}" target="_blank" rel="noopener">${tr('Source')}</a>`), facts = i => { at = i; tiles.forEach((x, k) => x.classList.toggle('on', k === i)); ask(about.map((a, k) => `<span class="f${k === i ? ' on' : ''}">${a}</span>`).join('')); };
  tiles.forEach((c, i) => { c.onclick = () => facts(i); }); facts(0);
  say(won ? `<b>${tr('Solved in #', n)}</b>` : `<b>${tr('Not solved')}</b><span>${tr('Closest try: # out of 100', best)}</span>`); go(tr('Next puzzle')); const cp = $('#copy'); cp.hidden = false; cp.textContent = tr('Copy result');
  cp.onclick = async () => { const rows = tries.map(t => t.map((x, i) => BLOCK[heat(x, T[i])]).join('')).join('\n'); try { await navigator.clipboard.writeText(`Netto #${P.id} ${won ? n : 'X'}/${TRIES}\n${rows}`); cp.textContent = tr('Copied'); } catch (e) { cp.textContent = tr('Could not copy'); } };
}

function boot() {
  document.documentElement.lang = NL ? 'nl' : 'en'; document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', tr(e.getAttribute('aria-label'))));
  try { stage = new Stage($('#c')); } catch (e) { say(tr('This game needs 3D graphics (WebGL), and this browser has it switched off.')); body.dataset.phase = 'off'; return; }
  // dubbelklik: kijk naar de tijd van de klik zelf, ook als de laptop hapert
  let lastClick = -1e4; $('#go').addEventListener('click', e => { const quick = e.detail > 1 || (e.detail && e.timeStamp - lastClick < 450); lastClick = e.timeStamp; if (!quick) next(); }); $('#go').addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); $('#snd').addEventListener('click', () => $('#snd').setAttribute('aria-pressed', snd.toggle()));
  document.querySelectorAll('#ask button').forEach(b => { b.innerHTML = +b.dataset.d > 0 ? PLUS : MINUS; hold(b, +b.dataset.d); });
  play(PUZZLES.find(p => p.id === Number(new URLSearchParams(location.search).get('p'))) || PUZZLES[0]);
}
boot();
