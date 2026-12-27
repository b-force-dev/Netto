// Twee formaten om te vergelijken. B: een echt antwoord zien, dan de andere twee samen verschuiven.
// C: een kloppende som inleveren, kleuren krijgen, drie pogingen.
import { Stage, EarthWorld, PuppyWorld, JetWorld } from './worlds.js';
import { FlightWorld, TowerWorld, StackWorld, StackFinale } from './lengths.js';
import { TrayWorld, FetchFinale } from './sums.js';
import { DialWorld, LaneWorld, RelayFinale } from './time.js';
import { PUZZLES } from './puzzles.js';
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
const MAX = 99999, TRIES = 3, $ = s => document.querySelector(s), body = document.body, fmt = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const good = x => Number.isInteger(x) && x >= 1 && x <= MAX, near = (a, t) => Math.min(a, t) / Math.max(a, t), pct = x => x === 1 ? 100 : Math.min(99, Math.round(x * 100));
const heat = (a, t) => { const x = near(a, t); return x === 1 ? 4 : x >= .8 ? 3 : x >= .5 ? 2 : x >= .25 ? 1 : 0; }, WORD = ['very far', 'far', 'close', 'very close', 'exact'], BLOCK = ['🟥', '🟧', '🟨', '🟩', '✅'];
const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>', MINUS = PLUS.replace('M12 4v16', '');
let stage, made = {}, mode = 'b', P, T, g, first, tries, at = 0, run = 0, phase, tiles = [], lim = 0, fresh = false, was = false, since = 0, pair = null;

const world = k => made[WORLD[k].per ? k + P.id : k] ??= WORLD[k].make(stage, P);
const full = () => g.every(Boolean), fits = () => full() && OP[P.op].calc(g) === g[2], score = v => v.reduce((s, x, i) => s + near(x, T[i]), 0) / 3;
const unit = (it, n) => n === 1 && it.one || it.u, say = h => { if ($('#say').innerHTML !== h) $('#say').innerHTML = h; };
const known = i => tries.some(t => t[i] === T[i]); // C: een getal dat precies goed was, staat vast
const canEdit = i => phase === 'guess' || (phase === 'match' && !known(i)) || (phase === 'choose' && i !== P.hint);
function show(key) { const w = world(key); $('#view').dataset.world = body.dataset.world = WORLD[key].css; if (stage.world !== w) { w.reset(); w.shownFor = null; stage.show(w); } return w; }
const mouse = () => matchMedia('(hover:hover)').matches, focusTile = i => mouse() && tiles[i].querySelector('input')?.focus({ preventScroll: true });
function setPhase(p) { phase = p; since = performance.now(); body.dataset.phase = p; }
function go(text, on = true, hot = false) { const b = $('#go'); b.textContent = text; b.disabled = !on; b.className = hot ? 'hot' : ''; }

/* ---------- opbouw ---------- */
function play(p) {
  P = p; T = p.items.map(x => x.truth); run++; stage.clearTimers(); stage.speed = 1; stage.world = null; g = [0, 0, 0]; first = null; tries = []; fresh = was = false; setPhase('guess'); history.replaceState(null, '', `?m=${mode}&p=${p.id}`);
  $('#count').textContent = `Puzzle ${PUZZLES.indexOf(p) + 1} of ${PUZZLES.length}`; $('#copy').hidden = $('#slide').hidden = true; $('#sum').className = '';
  document.querySelectorAll('#modes button').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', b.dataset.m === mode); });
  $('#sum').innerHTML = p.items.map((it, i) => `${i ? `<div class="op${i > 1 ? ' eq' : ''}">${i > 1 ? '=' : p.op}</div>` : ''}<section class="tile" data-i="${i}"><p class="q" id="q${i}">${it.q}</p><div class="row"><button type="button" data-d="-1" aria-label="Less">${MINUS}</button><input class="num" inputmode="numeric" autocomplete="off" placeholder="?" aria-labelledby="q${i}"><button type="button" data-d="1" aria-label="More">${PLUS}</button></div><i class="u">${it.u}</i><div class="meta"><div class="lab">${it.name}<span>${it.lab}</span></div><div class="hist"></div></div></section>`).join('');
  tiles = [...document.querySelectorAll('.tile')];
  tiles.forEach((c, i) => {
    const inp = c.querySelector('input');
    inp.addEventListener('focus', () => { pick(i); inp.select(); });
    inp.addEventListener('input', () => { const s = inp.value.replace(/[,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\..*$/, '').replace(/\D/g, '').replace(/^0+/, '').slice(0, 5); if (inp.value !== s) inp.value = s; snd.wake(); snd.key(Number(s.slice(-1)) || 0); type(i, Number(s) || 0); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !$('#go').disabled) $('#go').click(); } });
    c.querySelectorAll('button').forEach(b => hold(b, () => i, +b.dataset.d));
    c.addEventListener('click', e => { if (e.target.closest('button,input,a') || phase === 'hint' || phase === 'reveal') return; if (canEdit(i)) inp.focus(); else pick(i); });
  });
  pick(0); focusTile(0);
}
function pick(i) { at = i; $('#sum').dataset.at = i; tiles.forEach((c, k) => c.classList.toggle('on', k === i)); ask(); paint(); }
// het beeld hoort altijd bij de vraag die je gekozen hebt, ook als je de som kloppend maakt
function look() { const w = show(P.items[at].world); if (w.shownFor !== g[at]) { w.set(g[at]); w.shownFor = g[at]; } }
function put(i, n, keep) { const e = tiles[i].querySelector('.num'); if (!keep) { if ('value' in e) e.value = n || ''; else e.textContent = n ? fmt(n) : '?'; } e.dataset.len = String(n || '').length; e.style.setProperty('--n', Math.max(1, String(n || '').length)); tiles[i].querySelector('.u').textContent = unit(P.items[i], n); }
function ask(html) { $('#ask p').innerHTML = html || P.items[at].q; const e = canEdit(at); document.querySelectorAll('#ask button').forEach(b => { b.hidden = !e; }); }
function type(i, n) { g[i] = n; put(i, n, true); if (phase === 'choose') { const k = 3 - P.hint - i, x = OP[P.op].solve(k, g); g[k] = good(x) && n ? x : 0; put(k, g[k]); } after(i); }
function after() { fresh = false; paint(); }

function paint() {
  const f = full(), ok = fits(), c = f ? OP[P.op].calc(g) : 0, line = f ? `${fmt(g[0])} ${P.op} ${fmt(g[1])} = ${fmt(c)}` : '', turn = `Try ${tries.length + 1} of ${TRIES}`;
  if (phase === 'guess' || phase === 'match' || phase === 'choose') look();
  if (phase === 'guess') {
    say('The real answers form this sum');
    const last = f || at === 2; go(!g[at] && !last ? 'Skip for now' : last && mode === 'b' ? 'Show the first answer' : 'Next', !!g[at] || !last); $('#go').classList.toggle('soft', !g[at] && !last); // vraag 1 en 2 mag je open laten
  } else if (phase === 'match') {
    const same = tries.some(t => t.join() === g.join()), t = target(at); $('#sum').classList.toggle('fit', ok);
    say(fresh ? 'The colours show how close you are. Change your numbers.' : !f ? `Fill in the open ${g.filter(x => !x).length > 1 ? 'numbers' : 'number'} so the sum fits.` : !ok ? `<strong>${line}, not ${fmt(g[2])}</strong> Change ${t === null ? 'another number too' : 'any number'}.` : same ? 'You already tried these numbers.' : `<strong>${line}</strong> Your sum fits.`);
    go(!ok ? `${turn}: make the sum fit` : same ? `${turn}: change a number` : `Check: try ${tries.length + 1} of ${TRIES}`, ok && !same, ok && !same); if (ok && !was) snd.clunk(); was = ok;
  } else if (phase === 'choose') {
    const j = P.hint === 0 ? 1 : 0; if (f) $('#slide input').value = g[j];
    if (ok) pair = [...g];
    say(f ? `${fmt(T[P.hint])} is right. Now set the other two. They move together.` : tiles.some(c => c.querySelector('input')?.value === '' && c.classList.contains('on')) ? 'Fill in a number.' : 'That does not fit in this sum.'); go('Final answer', ok, ok);
  }
}
function next() {
  if (performance.now() - since < 450) return; // dubbelklik slaat geen stap over
  snd.wake();
  if (phase === 'guess') { if (!full() && at < 2) { const i = at + 1; pick(i); tiles[i].querySelector('input').focus({ preventScroll: true }); return; } first = [...g]; document.activeElement?.blur(); if (mode === 'b') hint(); else { setPhase('match'); const open = g.findIndex(x => !x), i = open < 0 ? 2 : open; pick(i); focusTile(i); } }
  else if (phase === 'match') check(); else if (phase === 'choose') reveal(); else if (phase === 'hint') choose(); else if (phase === 'reveal') skip(); else if (phase === 'done') play(PUZZLES[(PUZZLES.indexOf(P) + 1) % PUZZLES.length]);
}

/* ---------- plus en min ---------- */
const target = i => { if (phase !== 'match' || g.some((x, k) => k !== i && !x)) return null; const t = OP[P.op].solve(i, g); return good(t) ? t : null; };
function move(i, dir, k) {
  if (phase === 'choose' && !fits() && pair) { g = [...pair]; tiles.forEach((c, k) => k !== P.hint && put(k, g[k])); }
  const old = g[i];
  if (phase === 'choose') { // de andere twee bewegen samen; sla getallen over die niet uitkomen
    const o = 3 - P.hint - i; if (!old) return false; for (let x = old + dir * k, n = 0; n < 2000 && x >= 1 && x <= MAX; x += dir, n++) { const v = [...g]; v[i] = x; const y = OP[P.op].solve(o, v); if (good(y)) { g[i] = x; g[o] = y; put(i, x); put(o, y); snd.pop(); paint(); return true; } } return k > 1 ? move(i, dir, Math.floor(k / 2)) : false;
  }
  const t = target(i); let x = Math.min(MAX, Math.max(1, old + dir * k)), stop = false;
  if (t !== null && t !== old && (t - old) * (t - x) <= 0) { x = t; stop = true; } if (x === old) return false; g[i] = x; put(i, x); snd.pop(); after(i); return !stop;
}
const speed = (i, dir, held) => { const t = target(i), ramp = Math.min(1, .3 + held * .8); return ramp * (t !== null && Math.sign(t - g[i]) === dir ? Math.max(6, Math.abs(t - g[i]) * 1.8) : Math.max(6, g[i] * .7)); };
function hold(b, which, dir) {
  let on = false; const stop = () => { on = false; b.classList.remove('down'); };
  const start = e => { const i = which(); if (on || e.button || !canEdit(i)) return; e.preventDefault(); if (document.activeElement?.matches('.num')) document.activeElement.blur(); try { if (e.pointerId !== undefined) b.setPointerCapture(e.pointerId); } catch (x) {} snd.wake(); if (at !== i) pick(i); on = true; b.classList.add('down'); if (move(i, dir, 1) === false) return stop();
    const t0 = performance.now(); let last = t0, acc = 0; const tick = t => { if (!on || !b.isConnected) return stop(); const dt = Math.min(.05, (t - last) / 1000), held = (t - t0) / 1000 - .3; last = t; if (held > 0) { acc += dt * speed(i, dir, held); const k = Math.floor(acc); if (k) { acc -= k; if (move(i, dir, k) === false) return stop(); } } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
  b.addEventListener('pointerdown', start); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) b.addEventListener(x, stop); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) start(e); } });
}

/* ---------- B: het eerste echte antwoord, dan schuiven ---------- */
function fixed(i, n, isNew) { const row = tiles[i].querySelector('.row'); let e = row.querySelector('output'); if (!e) { row.innerHTML = '<output class="num" aria-live="off"></output>'; e = row.firstChild; } e.textContent = n === null ? '?' : fmt(n); e.dataset.len = String(n ?? '').length; if (isNew) { tiles[i].classList.add('lock'); e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); } }
const lab = (i, n) => { tiles[i].querySelector('.lab').innerHTML = `${P.items[i].name}<span>${n ? `you: ${fmt(n)}` : 'left open'}</span>`; };
async function real(i, mine, still) { // het echte antwoord telt op in zijn eigen wereld
  const it = P.items[i], n1 = T[i], w = show(it.world); tiles.forEach((c, k) => c.classList.toggle('on', k === i)); at = i; ask(); tiles[i].classList.remove('lock'); fixed(i, null); w.reset(); w.set(mine); if (mine) { say(`You guessed ${fmt(mine)} ${unit(it, mine)}`); await stage.wait(1.1); } if (still()) return;
  w.freeze(); if (mine) snd.poof(); say('The real answer'); await stage.wait(.6); if (still()) return;
  const step = Math.max(1, Math.round(n1 / 60)), beat = it.speed ? step / it.speed : Math.min(.45, 2.6 / (n1 / step));
  for (let n = 0; n < n1;) { n = Math.min(n1, n + step); w.add(n - 1); fixed(i, n); snd.tick(n / n1); await stage.wait(beat); if (still()) return; }
  fixed(i, n1, true); snd.chord(0); if (mine > n1) w.poof(); say(`${fmt(n1)} ${it.is}`); lab(i, mine); await stage.wait(1.7);
}
async function hint() { const id = ++run, still = () => id !== run; setPhase('hint'); tiles.forEach(c => { c.querySelector('input').readOnly = true; }); go('Skip'); await real(P.hint, first[P.hint], still); if (!still()) choose(); }
function choose() {
  run++; stage.clearTimers(); stage.speed = 1; const h = P.hint, S = OP[P.op].solve; g = [...first]; g[h] = T[h]; fixed(h, T[h], true); lab(h, first[h]); tiles.forEach((c, i) => i !== h && put(i, g[i]));
  const j = h === 0 ? 1 : 0, k = 3 - h - j, at0 = x => { const v = [...g]; v[j] = x; return S(k, v); }, mk = Math.round(S(j, g)); // mk: waar het andere getal precies jouw gok is
  const own = [first[j], mk].filter(x => x >= 1 && x <= MAX && at0(x) >= 1); lim = P.op === '−' && h === 0 ? T[0] - 1 : P.op === '÷' && h === 0 ? T[0] : Math.min(MAX, own.length ? Math.max(40, Math.ceil(Math.max(...own) * 2)) : 100);
  while (lim > 12 && at0(lim) > MAX) lim = Math.floor(lim * .9); // de uitkomst moet ook passen
  let x0 = own.includes(first[j]) ? first[j] : own[0] ?? Math.round(lim / 2); x0 = Math.min(x0, lim); for (let d = 0; d < 2000; d++) { const x = [x0 - d, x0 + d].find(x => good(x) && good(at0(x))); if (x) { x0 = x; break; } } g[j] = x0; g[k] = at0(x0);
  tiles.forEach(c => { const e = c.querySelector('input'); if (e) e.readOnly = false; }); setPhase('choose'); $('#slide').hidden = false; const r = $('#slide input'); r.max = lim; [j, k].forEach((i, n) => put(i, g[i])); $('#copy').hidden = true;
  const mark = (e, x, i) => { e.hidden = !own.includes(x) || x > lim; const p = (x - 1) / Math.max(1, lim - 1); e.textContent = `${P.items[i].name}, your guess: ${fmt(first[i])}`; e.style.left = `calc(22px + (100% - 44px) * ${p})`; e.style.transform = `translateX(-${p * 100}%)`; e.style.setProperty('--tick', p * 100 + '%'); };
  mark($('#slide .m0'), first[j], j); mark($('#slide .m1'), mk, k); pick(j); if (mouse()) r.focus({ preventScroll: true });
}
function slid() { const j = P.hint === 0 ? 1 : 0, k = 3 - P.hint - j, r = $('#slide input'), want = +r.value; let x = want; for (let d = 0; d < 2000; d++) { const y = [want - d, want + d].find(x => { const v = [...g]; v[j] = x; return x >= 1 && good(OP[P.op].solve(k, v)); }); if (y) { x = y; break; } } if (x === g[j]) return; g[j] = x; g[k] = OP[P.op].solve(k, g); put(j, g[j]); put(k, g[k]); snd.wake(); snd.pop(); paint(); }

/* ---------- C: inleveren en kleuren krijgen ---------- */
function check() {
  const had = T.map((x, i) => known(i)); tries.push([...g]); tiles.forEach((c, i) => { if (had[i]) return; const h = heat(g[i], T[i]); c.querySelector('.hist').insertAdjacentHTML('beforeend', `<span class="c${h}${g[i] > 999 ? ' long' : ''}">${fmt(g[i])}<em> ${WORD[h]}</em></span>`); }); document.activeElement?.blur();
  if (tries.length === TRIES || g.every((x, i) => x === T[i])) { snd.chord(3); reveal(); } else { T.forEach((x, i) => { if (known(i) && !tiles[i].classList.contains('lock')) fixed(i, x, true); }); fresh = true; snd.chord(0); since = performance.now(); pick(known(at) ? [0, 1, 2].find(i => !known(i)) : at); focusTile(at); }
}

/* ---------- de echte antwoorden ---------- */
async function reveal() {
  const id = ++run, still = () => id !== run, B = P.beats; setPhase('reveal'); stage.clearTimers(); stage.speed = 1; $('#slide').hidden = true; $('#sum').className = ''; go('Skip');
  tiles.forEach((c, i) => { if (mode === 'b' && i === P.hint) return; if (!known(i)) fixed(i, null); lab(i, g[i]); }); ask();
  if (mode === 'c') { if (tries.length) { say('Now the real answers'); await stage.wait(1.6); if (still()) return; } await real(0, g[0], still); if (still()) return; }
  const f = show('end-' + P.finale), on = i => { tiles.forEach((c, k) => c.classList.toggle('on', k === i)); if (at !== i) { at = i; ask(); } }; f.reset(); on(1); say(B.a);
  f.play(T, g, (k, n) => { if (still()) return;
    if (k === 'b') { fixed(1, n, n === T[1]); if (n === 1 && B.b) say(B.b); }
    if (k === 'lift') { say(B.lift); on(P.op === '+' ? 1 : 2); }
    if (k === 'c') { fixed(2, n, n === T[2]); if (P.op === '×' && n <= T[1] + 2) { say(B.lift); on(2); } }
    if (k === 'done') { T.forEach((x, i) => fixed(i, x, true)); say(B.done); snd.chord(5); stage.wait(1.8).then(() => still() || result()); }
  });
}
function skip() { run++; stage.clearTimers(); const f = show('end-' + P.finale); f.reset(); f.play(T, g, k => { if (k === 'done' && phase === 'done' && stage.world === f) { stage.speed = 1; f.after?.(); } }); T.forEach((x, i) => fixed(i, x, true)); result(true); stage.speed = 14; }
function result(quick) {
  setPhase('done'); if (!quick) stage.world.after?.(); const mine = mode === 'b' ? g.map((x, i) => i === P.hint ? first[i] : x) : g, s = pct(score(mine)), d = s - pct(score(first)), about = P.items.map((it, i) => `${fmt(T[i])} ${it.is}. ${it.fact} <a href="${it.src}" target="_blank" rel="noopener">Source</a>`);
  tiles.forEach((c, i) => { c.classList.remove('on'); c.querySelector('.q').innerHTML = `<span>${it2(i)}</span>`; lab(i, mine[i]); c.onclick = () => { at = i; tiles.forEach((x, k) => x.classList.toggle('on', k === i)); facts(); }; }); const facts = () => ask(about.map((a, i) => `<span class="f${i === at ? ' on' : ''}">${a}</span>`).join('')); at = 0; tiles[0].classList.add('on'); facts();
  say(`<b>${s}</b> out of 100${d && first.every(Boolean) ? ` <span class="${d > 0 ? 'up' : 'down'}">${Math.abs(d)} ${d > 0 ? 'better' : 'worse'} than your first guess</span>` : ''}`); go(P === PUZZLES.at(-1) ? 'Back to puzzle 1' : 'Next puzzle', true, true); const cp = $('#copy'); cp.hidden = false; cp.textContent = 'Copy result';
  cp.onclick = async () => { const rows = (mode === 'c' ? tries : [first, mine]).map(t => t.map((x, i) => x ? BLOCK[heat(x, T[i])] : '⬜').join('')).join('\n'); try { await navigator.clipboard.writeText(`Netto #${P.id}: ${s} out of 100\n${rows}`); cp.textContent = 'Copied'; } catch (e) { cp.textContent = 'Could not copy'; } };
}
const it2 = i => { const it = P.items[i]; return `${it.fact} <a href="${it.src}" target="_blank" rel="noopener">Source</a>`; };

function boot() {
  try { stage = new Stage($('#c')); } catch (e) { say('This game needs 3D graphics (WebGL), and this browser has it switched off.'); return; }
  const q = new URLSearchParams(location.search); mode = q.get('m') === 'c' ? 'c' : 'b';
  // dubbelklik: kijk naar de tijd van de klik zelf, ook als de laptop hapert
  let lastClick = -1e4; $('#go').addEventListener('click', e => { const quick = e.detail > 1 || (e.detail && e.timeStamp - lastClick < 450); lastClick = e.timeStamp; if (!quick) next(); }); $('#go').addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); $('#snd').addEventListener('click', () => $('#snd').setAttribute('aria-pressed', snd.toggle())); $('#slide input').addEventListener('input', slid);
  document.querySelectorAll('#ask button').forEach(b => { b.innerHTML = +b.dataset.d > 0 ? PLUS : MINUS; hold(b, () => at, +b.dataset.d); });
  document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => { if (mode !== b.dataset.m) { mode = b.dataset.m; play(P); } }));
  play(PUZZLES.find(p => p.id === Number(q.get('p'))) || PUZZLES[0]);
}
boot();
