import { Stage, EarthWorld, PuppyWorld, JetWorld, FinaleWorld, CAP, calm } from './worlds.js';
import * as snd from './sound.js';

/* ---------- de puzzel: alles wat per puzzel anders is ---------- */
const PUZZLE = {
  op: '−', items: [
    { world: 'earth', icon: 'bolt', q: 'How many lightning flashes happen on Earth every second?', truth: 44, unit: 'flashes', one: 'flash', per: 'every second', short: 'Lightning flashes every second', src: 'https://en.wikipedia.org/wiki/Lightning',
      idle: 'Type any number. It will happen.', solo: 'One flash. What a calm planet.', many: [1000, 'The planet would like a word with you.'] },
    { world: 'pups', icon: 'paw', q: 'How many puppies were in the largest litter ever?', truth: 24, unit: 'puppies', one: 'puppy', per: 'in one litter', short: 'Puppies in the largest litter', src: 'https://www.guinnessworldrecords.com/world-records/largest-litter-dog',
      idle: 'This is mum. How bad is it?', solo: 'One puppy. Mum can live with that.', many: [300, 'Mum needs a moment.'] },
    { world: 'jets', icon: 'jet', q: 'How many Concorde aircraft were ever built?', truth: 20, unit: 'aircraft', one: 'aircraft', per: 'ever built', short: 'Concordes ever built', src: 'https://simpleflying.com/concorde-flew-supersonic-27-years-only-20-ever-built/',
      idle: 'Fill the sky.', solo: 'One. A very exclusive airline.', many: [500, 'Air traffic control has gone home.'] },
  ],
};
const BG = { earth: '#0c1156', pups: '#ffd23f', jets: '#e2525a', sum: '#0c1156' };

const $ = s => document.querySelector(s), body = document.body, fmt = n => n.toLocaleString('en-US');
const items = PUZZLE.items, unitOf = (it, n) => n === 1 ? it.one : it.unit, icon = i => `<svg aria-hidden="true"><use href="#i-${i}"/></svg>`;
let stage, worlds, g, at, run = 0, opened = Date.now();

function boot() {
  try { stage = new Stage($('#c')); } catch (e) { const p = document.createElement('p'); p.className = 'err'; p.textContent = 'This prototype needs 3D graphics (WebGL), and this browser has it switched off.'; body.append(p); return; }
  worlds = { earth: new EarthWorld(), pups: new PuppyWorld(stage.time), jets: new JetWorld(), sum: new FinaleWorld(stage.time) };
  buildPad(); start(); new ResizeObserver(frame).observe($('#dock')); new ResizeObserver(frame).observe($('#head')); addEventListener('resize', frame);
}
function start() {
  run++; stage.clearTimers(); stage.speed = 1; g = items.map(() => ({ v: null, auto: false })); for (const k of ['earth', 'pups', 'jets']) worlds[k].reset();
  body.classList.remove('end-x'); ask(0, true);
}

/* ---------- waar op het scherm is ruimte voor de wereld? ---------- */
function frame() {
  const W = innerWidth, H = innerHeight;
  if (W >= 900) { stage.rect = { x: 500, y: 40, w: W - 530, h: H - 80 }; return; }
  const top = $('#head').getBoundingClientRect().bottom, bot = $('#dock').getBoundingClientRect().top, h = Math.max(120, bot - top);
  stage.rect = { x: 6, y: top - 4, w: W - 12, h: h + 2 };
}
let nav = 0;
async function go(name, setup) { // alleen de laatste tik telt
  const w = $('#wipe'), id = ++nav; w.style.setProperty('--next', BG[name]);
  if (stage.world && stage.world !== worlds[name] && !calm()) { w.className = 'in'; await new Promise(r => setTimeout(r, 430)); if (id !== nav) return; }
  body.dataset.world = name === 'sum' ? 'earth' : name; $('meta[name=theme-color]').content = BG[name]; $('#hint').hidden = true; setup(); stage.show(worlds[name]); frame();
  if (w.className === 'in') { w.className = 'out'; setTimeout(() => { if (w.className === 'out') { w.className = ''; } }, 520); }
}

/* ---------- vragen ---------- */
const parts = () => g.map(x => x.v);
const holds = () => { const [a, b, c] = parts(); return a - b === c; };
function derive(i) { const [a, b, c] = parts(); return i === 0 ? (b && c ? b + c : null) : i === 1 ? (a && c ? a - c : null) : (a && b ? a - b : null); }
const setNum = (n, xl) => { const e = $('#num'), s = n === null ? '' : fmt(n); if (e.textContent === s && !xl) return; e.textContent = s; e.className = (s.length > 5 ? 'long' : xl ? 'xl' : ''); void e.offsetWidth; e.classList.add('pop'); };

function ask(i, first) {
  run++; at = i; const it = items[i];
  return go(it.world, () => {
    body.dataset.mode = 'ask'; $('#ask').hidden = false; $('#tell').hidden = $('#sheet').hidden = $('#bar').hidden = true; $('#q').textContent = it.q;
    const other = g.every((x, k) => k === i || (x.v !== null && !x.auto));
    let d = null; if (other && (g[i].v === null || g[i].auto)) { d = derive(i); g[i] = { v: d > 0 ? d : null, auto: d > 0 }; }
    worlds[it.world].reset(); if (g[i].v) setTimeout(() => { if (at === i && body.dataset.mode === 'ask' && g[i].v) worlds[it.world].set(g[i].v); }, 250);
    paint(d);
  });
}
function paint(d) {
  const it = items[at], me = g[at], v = me.v, e = $('#eq'), all = g.every(x => x.v !== null); setNum(v); $('#unit').textContent = v === null ? it.unit : unitOf(it, v) + (it.world === 'earth' ? ' a second' : '');
  e.innerHTML = g.map((x, i) => `<button type="button" class="chip${i === at ? ' on' : ''}${x.v > 9999 ? ' long' : ''}" data-i="${i}" aria-label="${items[i].short}: ${x.v ?? 'no guess yet'}">${icon(items[i].icon)}${x.v === null ? '<i>?</i>' : fmt(x.v)}</button>`)
    .reduce((h, c, i) => h + (i === 1 ? `<span class="sg">${PUZZLE.op}</span>` : i === 2 ? `<span class="sg${all && !holds() ? ' bad' : ''}">${all && !holds() ? '≠' : '='}</span>` : '') + c, '');
  const [a, b] = parts(); let say = it.idle;
  if (v !== null) say = me.auto ? (at === 2 ? `Your own sum: ${fmt(a)} − ${fmt(b)}. Do you buy it?` : 'Worked out from your other two. Do you buy it?')
    : v > CAP ? `Showing ${fmt(CAP)}. The other ${fmt(v - CAP)} are waiting outside.` : all && !holds() ? `${fmt(a)} − ${fmt(b)} isn't ${fmt(g[2].v)}. The real three do add up.` : v === 1 ? it.solo : v >= it.many[0] ? it.many[1] : at < 2 ? 'Too many? Too few?' : '';
  else if (d !== null && d !== undefined && d <= 0) say = at === 2 ? `Your sum gives ${fmt(d).replace('-', '−')} aircraft. At least one existed.` : 'Your other two leave nothing here. Change one of them.';
  $('#say').textContent = say;
  const b2 = $('#go'), todo = g.findIndex(x => x.v === null || (x.auto && g.indexOf(x) !== at));
  b2.disabled = v === null; b2.textContent = v === null ? 'Type a number' : todo >= 0 ? (at === 0 ? 'Next: the puppies' : at === 1 ? 'Next: Concorde' : 'Next') : holds() ? 'Now show me the real numbers' : 'Go anyway, show me';
}
function type(k) {
  if (body.dataset.mode !== 'ask') return; snd.wake(); const me = g[at]; let s = me.v === null || me.auto ? '' : String(me.v);
  if (k === 'del') { s = me.auto ? '' : s.slice(0, -1); } else { if (s.length >= 7) return; s += k; }
  const v = s === '' || Number(s) === 0 ? null : Number(s); g[at] = { v, auto: false }; snd.key(k === 'del' ? 0 : Number(k));
  worlds[items[at].world].set(v || 0); paint(); if (s === '0') $('#say').textContent = 'Zero? Then there would be nothing to ask about.';
}
function next() {
  if (g[at].v === null || body.dataset.mode !== 'ask') return; snd.wake(); g[at].auto = false; const i = g.findIndex(x => x.v === null || x.auto);
  if (i >= 0) ask(i); else reveal(0);
}
function buildPad() {
  $('#pad').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('') + '<button type="button" class="del" data-k="del" aria-label="Delete last digit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h12v14H9l-6-7z"/><path d="m13 9.500 4 5m0-5-4 5"/></svg></button>' + [6, 7, 8, 9, 0].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('');
  $('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); type(b.dataset.k); } });
  $('#pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) type(b.dataset.k); }); // toetsenbord of schermlezer
  $('#eq').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && Number(b.dataset.i) !== at) { snd.wake(); ask(Number(b.dataset.i)); } });
  $('#go').addEventListener('click', next);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (/^\d$/.test(e.key)) type(e.key); else if (e.key === 'Backspace') type('del'); else if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { const m = $('#tell:not([hidden]) .main'); m ? m.click() : next(); } });
  $('#snd').addEventListener('click', () => $('#snd').setAttribute('aria-pressed', snd.toggle()));
  addEventListener('pointerdown', e => { if (body.dataset.mode === 'reveal' && !e.target.closest('button')) stage.speed = 3.2; }); // tik = sneller
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { stage.speed = 1; });
}

/* ---------- de werkelijkheid ---------- */
const say = t => { $('#say').textContent = t; };
const factor = (a, t) => Math.max(a, t) / Math.min(a, t);
const ftxt = f => f >= 100 ? fmt(Math.round(f)) : f >= 10 ? f.toFixed(1).replace(/\.0$/, '') : f.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
const reasons = ['Now the real Earth.', 'Everybody out. Now the real litter.', 'Clear the sky. Now the real fleet.'];

async function reveal(i) {
  const id = ++run, it = items[i], T = it.truth, G = g[i].v, w = worlds[it.world], still = () => id !== run; at = i; stage.clearTimers(); stage.speed = 1;
  await go(it.world, () => { body.dataset.mode = 'reveal'; $('#ask').hidden = $('#tell').hidden = $('#sheet').hidden = true; $('#q').textContent = it.q; w.reset(); w.set(G); setNum(G); $('#unit').textContent = 'is your number'; say('This is your version.'); $('#hint').hidden = false; $('#bar').hidden = i !== 0; $('#bar i').style.width = 0; $('#bar u').hidden = true; $('#sec').textContent = ''; });
  await stage.wait(1.7); if (still()) return;
  // jouw versie verdwijnt
  setNum(0, true); $('#unit').textContent = ''; say(reasons[i] + (i === 0 ? ' One second, slowed down.' : '')); if (i === 0) { w.reset(); w.frozen = true; $('#sec').textContent = '0.00 s'; } else w.freeze(); snd.poof();
  await stage.wait(1.7); if (still()) return;
  say(''); let last = 0;
  const second = f => { $('#bar i').style.width = f * 100 + '%'; $('#sec').textContent = f.toFixed(2) + ' s'; };
  for (let n = 1; n <= T; n++) {
    i === 0 ? w.stick(n - 1, T) : w.add(n - 1); setNum(n, true); snd.tick(n / T); if (i === 0) second((n - .5) / T);
    const past = n > G ? n - G : n, slow = i === 0 ? .17 : .2; last = Math.max(slow, .62 - past * (i === 0 ? .09 : .055));
    if (n === G && n < T) { // de tik van spanning: stopt het bij jouw getal?
      await stage.wait(i === 0 ? .5 : .95); if (still()) return; say(i === 0 ? `Your ${fmt(G)}. Only ${Math.round((n - .5) / T * 100)}% of the second is gone.` : `${fmt(G)}. Just like you said.`); if (i === 0) { $('#bar u').hidden = false; $('#bar u').style.left = (n - .5) / T * 100 + '%'; }
      await stage.wait(i === 0 ? 1.9 : 1.6); if (still()) return; say(i === 0 ? 'It keeps going.' : i === 1 ? 'Oh. There are more.' : 'Wait. More on the way.');
    }
    await stage.wait(calm() ? .06 : last); if (still()) return;
  }
  if (i === 0) second(1); await stage.wait(.7); if (still()) return;
  // en dan: stilte
  if (G > T) { say(i === 0 ? 'And that was the second.' : i === 1 ? "And that's all of them." : "And that's every one."); await stage.wait(1.5); if (still()) return; if (i) { say(`Your other ${fmt(G - T)} ${G - T === 1 ? 'was' : 'were'} never there.`); w.poof(); await stage.wait(1.7); if (still()) return; } }
  if (G === T) { snd.chord(5); say(`${T}. Exactly what you said!`); await stage.wait(1.6); if (still()) return; } else snd.chord(i * 2);
  if (i === 0) {
    say(calm() ? 'All of these. Every single second.' : 'Now at real speed.'); await stage.wait(1.3); if (still()) return; w.reset(); w.set(T); $('#bar').hidden = true; $('#unit').textContent = 'every second';
    say('All the time. Everywhere.'); await stage.wait(2.4); if (still()) return;
    const live = () => { if (still()) return; say(`About ${fmt(Math.round((Date.now() - opened) / 1000 * T))} flashes since you opened this page.`); setTimeout(live, 250); }; live();
  } else if (i === 1) { $('#unit').textContent = 'puppies'; say('One litter, 2004. Mum is Tia, a Neapolitan mastiff.'); await stage.wait(1); if (still()) return; }
  else { $('#unit').textContent = 'ever built'; say('That is every Concorde there ever was.'); await stage.wait(1.8); if (still()) return; w.service(); await stage.wait(.5); if (still()) return; say('Only 14 entered commercial service: 7\u00a0with British\u00a0Airways, 7\u00a0with Air\u00a0France.'); await stage.wait(1.8); if (still()) return; }
  tell(i);
}
function tell(i) {
  const it = items[i], G = g[i].v, T = it.truth, f = factor(G, T), d = Math.abs(G - T), el = $('#tell'), long = G > 9999 ? 'long' : '';
  const line = G === T ? 'Spot on. How?' : `${fmt(d)} ${unitOf(it, d)} ${G < T ? 'too few' : 'too many'}.`;
  el.innerHTML = `<div class="vs"><div><span>You said</span><b class="${long}">${fmt(G)}</b></div><div class="r"><span>It is</span><b>${fmt(T)}</b></div></div><p class="miss">${line}${G === T ? '' : ` That's ${ftxt(f)}× too ${G < T ? 'low' : 'high'}.`}</p><button class="main" type="button">${i < 2 ? ['Next: the puppies', 'Next: Concorde'][i] : 'Now put them together'}</button>`;
  el.hidden = false; $('#hint').hidden = true; el.querySelector('.main').onclick = () => { snd.wake(); i < 2 ? reveal(i + 1) : finale(); }; frame();
}

/* ---------- de som ---------- */
async function finale(mine) {
  const id = ++run, [a, b, c] = mine ? parts() : items.map(x => x.truth), w = worlds.sum, eq = $('#eqbig'), P = PUZZLE.op; stage.clearTimers(); stage.speed = 1;
  await go('sum', () => {
    body.dataset.mode = 'sum'; body.classList.remove('end-x'); $('#ask').hidden = $('#tell').hidden = $('#sheet').hidden = true; eq.innerHTML = ''; eq.style.setProperty('--n', `${fmt(a)}${fmt(b)}${fmt(c)}`.length + 3.1); say(mine ? 'Your version of the world.' : 'One more thing.');
    w.play(a, b, c, (k, n) => { if (id !== run) return;
      if (k === 'a') { eq.innerHTML = `<b>${fmt(a)}</b>`; say(`${fmt(a)} ${unitOf(items[0], a)}.`); snd.thunder(1); }
      if (k === 'b') { eq.innerHTML += `<b>${P}</b><b>${fmt(b)}</b>`; say(`${fmt(b)} ${unitOf(items[1], b)}, and they love to fetch.`); }
      if (k === 'caught') say(`${fmt(a - n)} ${unitOf(items[0], a - n)} left.`);
      if (k === 'lift') say(`${fmt(c)} left. Watch.`);
      if (k === 'c') { eq.innerHTML += `<b>=</b><b class="last">${fmt(c)}</b>`; say(`${fmt(c)} ${c === 1 ? 'Concorde' : 'Concordes'}.`); snd.chord(5); stage.wait(3.4).then(() => id === run && sheet(mine)); }
    });
  });
}
function sheet(mine) {
  const el = $('#sheet'), T = items.map(x => x.truth), fs = items.map((x, i) => factor(g[i].v, x.truth)), avg = fs.reduce((a, b) => a + b) / 3, [a, b, c] = parts(), hits = fs.filter(f => f === 1).length;
  const head = hits === 3 ? 'All three. Exactly.' : `Average miss: ${ftxt(avg)}×`, sub = hits === 3 ? 'We have questions about how you did that.' : avg <= 1.15 ? 'Your gut knows this planet.' : avg <= 1.5 ? 'Close. Your gut is on to something.' : avg <= 2.5 ? 'Not bad for numbers nobody knows.' : avg < 10 ? 'Reality had other plans.' : 'Your planet is a lot louder than ours.';
  const loud = avg >= 10 && g.some((x, i) => x.v < items[i].truth / 5) ? 'Your planet is very different from ours.' : sub;
  const tag = f => `<span class="tag" style="background:${f === 1 ? '#ffd84d' : f <= 1.5 ? '#a9efc4' : f <= 2.5 ? '#ffd9a0' : '#ffc0b8'}">${f === 1 ? 'Exact' : ftxt(f) + '×'}</span>`;
  const can = !mine && holds() && a <= 600 && hits < 3;
  el.innerHTML = `<h2>${head}</h2><p>${loud}${holds() ? '' : ` And ${fmt(a)} − ${fmt(b)} isn't ${fmt(c)}.`}</p>` + items.map((it, i) => `<div class="row ${['b', 'p', 'j'][i]}">${icon(it.icon)}<div><strong>${it.short}</strong><small>You ${fmt(g[i].v)}, really ${fmt(it.truth)} · <a href="${it.src}" target="_blank" rel="noopener">source</a></small></div>${tag(fs[i])}</div>`).join('')
    + `<div class="acts">${can ? `<button type="button" id="mine">See my ${fmt(a)} − ${fmt(b)}</button>` : mine ? '<button type="button" id="real">See the real one</button>' : ''}<button type="button" class="main" id="again">Play again</button></div>`;
  $('#say').textContent = mine ? 'That was your version.' : ''; body.classList.add('end-x'); el.hidden = false; frame();
  $('#again').onclick = start; if ($('#mine')) $('#mine').onclick = () => finale(true); if ($('#real')) $('#real').onclick = () => finale(false);
}
boot();
if (location.hash === '#test') window.netto = { stage, worlds, reveal, finale, sheet, set: v => { g = v.map(x => ({ v: x, auto: false })); } }; // alleen om te testen
