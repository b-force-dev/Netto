import { $, href, dateText, esc, copy, navigation, params } from './ui.js';
import { t, fmt, tr } from './taal.js';
import { fits, target, score, limit, valid, dateKey, shiftDay, firstDay } from './rules.js';
import { read, results, settings, coarse } from './store.js';
import { worldColours } from './puzzles.js';
import { loadScenes, photoOf } from './catalog.js';
import { beaten } from './others.js';
import { dailyRound, practiceRound } from './round.js';
import { against, amount, asked, dare, tomorrow } from './invite.js';
import { calculator } from './calculator.js';
import { digits } from './keys.js';
import { calmly, gameScreen, painted, take } from './ahead.js';

const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>';
const minus = plus.replace('M12 4v16', '');

export const gameLink = (day, extra) => href('', { daily:day, ...extra });

function hold(button, getStep) {
  let on = false;
  function stop() { on = false; button.classList.remove('down'); }
  function start(e) {
    if (on || e.button || e.repeat || button.disabled) return;
    e.preventDefault();
    if (document.activeElement?.matches('.num')) document.activeElement.blur();
    if (e.pointerId !== undefined) button.setPointerCapture(e.pointerId);
    on = true;
    button.classList.add('down');
    const step = getStep();
    if (!step(1)) return stop();
    const startTime = performance.now();
    let last = startTime, acc = 0;
    function tick(time) {
      if (!on || button.disabled) return stop();
      const elapsed = (time - startTime) / 1000 - .3;
      if (elapsed > 0) {
        acc += Math.min(.05, (time - last) / 1000) * step.speed(elapsed);
        const k = Math.floor(acc);
        acc -= k;
        if (k && !step(k)) return stop();
      }
      last = time;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  button.addEventListener('pointerdown', start);
  button.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) start(e); });
  // Een klik van ondersteunende software heeft geen voorafgaande pointerdown.
  button.addEventListener('click', e => { if (!e.detail && !on) getStep()(1); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) button.addEventListener(type, stop);
  button.addEventListener('contextmenu', e => e.preventDefault());
}

function setup(label, backLink, stage) {
  document.body.className = 'playing';
  document.body.dataset.phase = 'play';
  const content = gameScreen.cloneNode(true);
  delete document.body.dataset.page;
  document.body.replaceChildren(content);
  document.documentElement.style.background = '';
  if (stage) adopt(stage);
  $('#brand').href = href();
  $('#round-link').textContent = label;
  document.title = label + ' · Netto';
  document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', tr(e.getAttribute('aria-label'))));
  navigation('daily', backLink);
  $('#ask button:first-child').innerHTML = minus;
  $('#ask button:last-child').innerHTML = plus;
}
// Het toneel van het startscherm verhuist mee. Het haalt zijn maten uit dezelfde twee vakken, dus die krijgen hier hun nieuwe plek.
function adopt({ box, side, scene, cover }) {
  const board = $('#board'), canvas = box.querySelector('canvas');
  side.id = 'board';
  side.className = '';
  side.setAttribute('role', 'main');
  side.replaceChildren(...board.childNodes);
  board.replaceWith(side);
  box.querySelector('picture').replaceWith($('#picture'));
  box.id = 'stage';
  box.className = canvas.className = '';
  canvas.id = 'c';
  delete canvas.dataset.away;
  $('#stage').replaceWith(box);
  if (cover) scene.forget(cover); // dat beeld blijft op het startscherm
}
// Een foto van het onderwerp: zonder 3D, en zolang het 3D-beeld nog niet klaar is.
function makeArt(puzzle) {
  let shown;
  const container = $('#picture');
  // Alle foto's liggen klaar, zodat er bij de volgende vraag geen leeg vak is. Samen zijn ze kleiner dan één gewone foto.
  const photos = puzzle.items.map((item, i) => Object.assign(new Image(), { src:photoOf(puzzle.id, i), alt:'' }));
  return item => {
    container.hidden = false;
    const next = photos[puzzle.items.indexOf(item)];
    if (shown === next) return;
    shown = next;
    setColour(item.palette || worldColours[item.world] || 'marine');
    next.decode().catch(() => {}).then(() => { if (shown === next) container.replaceChildren(next); });
  };
}
function setColour(colour) {
  $('#view').dataset.world = document.body.dataset.world = colour;
  // De kop heeft bij de uitslag het blauw van de site; de balk van de telefoon volgt die.
  document.querySelector('meta[name=theme-color]').content = getComputedStyle($('header')).getPropertyValue('--bg').trim();
}

// Een echte maat, zoals km of seconden. 'In één nest' is dat niet; dan staat er gewoon de naam.
const sameUnit = item => item.name.toLowerCase() === item.lab.toLowerCase();

function difference(guess, truth) {
  const delta = guess - truth;
  if (!delta) return t('Precies goed', 'Exactly right');
  return fmt(Math.abs(delta)) + (delta < 0 ? t(' te laag', ' too low') : t(' te hoog', ' too high'));
}

// ?vs=89.2027-01-02: de score van een vriend, en de dag waarbij die hoort.
function challenge(day) {
  const [, points, on = day] = /^(\d{1,3})(?:\.(\d{4}-\d{2}-\d{2}))?$/.exec(params.get('vs')) || [];
  return points >= 1 && points <= 100 && on === day ? Number(points) : null;
}

// Mag alles tonen, behalve de antwoorden. Zonder deelmenu gaat de tekst naar het klembord.
async function share(button, text) {
  window.nettoTrack?.('share', { mode:'daily' });
  if (!navigator.share) return copy(button, text);
  try { await navigator.share({ text }); }
  catch (error) { if (!['AbortError', 'InvalidStateError'].includes(error.name)) copy(button, text); }
}

// De andere spelers komen soms later binnen. Hun plek is al vrij, dus er verschuift niets.
// Wie bij de onderste helft zit, ziet alleen het gemiddelde.
function showOthers(data) {
  const better = beaten(data), lines = [];
  if (Number.isFinite(data.average)) lines.push(`${t('Gemiddelde score', 'Average score')} <b>${data.average}</b>`);
  if (better >= 50) lines.push(t(`Beter dan ${better}% van de spelers`, `Better than ${better}% of players`));
  $('#others').innerHTML = lines.map(line => `<span>${line}</span>`).join('');
}

// Hoe vaak elk tiental voorkomt. Eén balk valt op: jouw score tussen die van anderen, of bij Statistieken je laatste.
export function graph(bands, mine, label, you) {
  const most = Math.max(...bands), me = Math.min(9, Math.floor(mine / 10));
  return `<span class="graph" role="img" aria-label="${label}">${bands.map((n, i) =>
    `<i ${i === me ? `class="me" data-you="${you}"` : ''} style="--n:${n / most};--up:${Math.max(n, bands[i - 1] || 0, bands[i + 1] || 0) / (n || most)}"></i>`).join('')}</span>
    <span class="scale"><span>0</span><span>50</span><span>100</span></span>`;
}

// Je gok, het echte antwoord en die van anderen, op dezelfde schaal.
function bars(item, rows) {
  const most = Math.max(...rows.map(([, n]) => n));
  return `<div class="bars">${rows.map(([name, n, cls = '']) =>
    `<span class="${cls}">${name}</span><i class="${cls}" style="--n:${n / most}"></i><b class="${cls}">${cls ? amount(item, n) : fmt(n)}</b>`).join('')}</div>`;
}

// Eén regel boven de som. Bij de laatste vraag wijst hij op wat je som al zegt, met je eigen getallen.
export function hint(puzzle, values, at) {
  const [a, b] = values, full = values.every(Boolean);
  if (full && fits(puzzle, values)) return '';
  if (at < 2) return full ? t('Nu moet je som nog kloppen.', 'Now make the sum fit.') : at ? t('Deze ook wel.', 'And this one too.') : t('Deze weet je vast.', 'You probably know this one.');
  return a && b ? t(`Geen idee? Reken het uit: ${fmt(a)} ${puzzle.op} ${fmt(b)} = ?`, `No idea? Work it out: ${fmt(a)} ${puzzle.op} ${fmt(b)} = ?`) : t('Doe eerst de andere twee.', 'Do the other two first.');
}

function countUp(el, goal) {
  const start = performance.now(), say = $('#say');
  say.ariaBusy = 'true'; // een schermlezer noemt alleen de eindscore
  const step = now => {
    const k = Math.min(1, Math.max(0, now - start) / 900);
    el.textContent = Math.round(goal * (1 - (1 - k) ** 3));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
    else say.ariaBusy = 'false';
  };
  step(start);
}

// Het speelbord: vraag voor vraag, de som kloppend maken, één kans.
// Zonder dag is het de oefenpuzzel: hetzelfde bord, maar met aanwijzingen en zonder dat het meetelt.
export async function play(key, puzzle) {
  const practice = !key, vs = params.get('vs');
  const round = practice ? practiceRound() : dailyRound(key, puzzle.id), { saved } = round;
  const label = practice ? t('Oefenpuzzel', 'Practice puzzle') : 'Daily · ' + dateText(key);
  const max = limit(puzzle);
  const body = document.body;
  const from = params.get('from'), stage = take(puzzle);
  setup(label, practice ? href('how', { vs }) : ['stats', 'leaderboard'].includes(from) ? href(from) : from === 'calendar' ? href('calendar', { month:key.slice(0,7) }) : href(), stage);
  let options = settings(), tapping = options.keys && coarse, noDigits; // dan komt er nooit een toetsenbord in beeld
  const active = saved || round.draft;
  const values = [0, 1, 2].map(i => valid(active?.guesses?.[i], max) ? active.guesses[i] : 0);
  const friend = asked(key); // de vraag die een vriend stuurde
  const newcomer = !results('daily').length;
  let at = [0, 1, 2].includes(active?.at) ? active.at : friend?.at ?? 0;
  let fresh = true; // het volgende cijfer begint een nieuw getal
  let phase, when, tiles = [], current, auto, chosen = -1, others, since = 0, typed = 0, working = false;
  let scene = stage?.done.has(at) ? stage.scene : null, illustrate = makeArt(puzzle);
  const items = puzzle.items, truth = items.map(it => it.truth);
  const input = i => tiles[i].querySelector('input');
  if (practice) $('#ask').insertAdjacentHTML('beforebegin', '<p id="hint" aria-live="polite"></p>');
  // Met eigen cijfers springt de cursor niet naar het vakje. Een schermlezer leest de nieuwe vraag dan hierdoor voor.
  if (!saved && tapping) $('#ask p').setAttribute('aria-live', 'polite');
  const updatePhase = p => { phase = body.dataset.phase = p; when = performance.now(); };
  const save = () => {
    if (phase === 'play') round.keep({ guesses:values, at });
  };
  function say(text, extra = '') {
    const html = esc(text) + (extra && `<small>${esc(extra)}</small>`);
    if ($('#say').innerHTML !== html) $('#say').innerHTML = html;
  }
  function go(text, enabled = true, cls = '') {
    const button = $('#go');
    button.disabled = !enabled;
    button.className = cls;
    button.textContent = text;
    for (const field of document.querySelectorAll('.tile input')) field.enterKeyHint = values.every(Boolean) ? 'done' : 'next';
  }
  function look() {
    if (scene) {
      const ready = scene.look(items[at], values[at])?.then(ahead);
      if (phase === 'play' && $('#c').className === 'wait') illustrate(items[at]); // ook als het vorige beeld nog niet klaar was
      return ready;
    }
    illustrate(items[at]);
  }
  // De volgende beelden worden een voor een gebouwd terwijl je deze vraag bekijkt. Dan staan ze er straks meteen.
  // Bouwen houdt de pagina even op. Dus alleen als er net een nieuw beeld staat, of als je klaar bent met typen.
  const quiet = (now = performance.now()) => typed ? now - typed > 900 : now - since < 700;
  async function ahead() {
    since = performance.now();
    if (working) return;
    working = true;
    for (const i of [at + 1, at + 2]) {
      await calmly();
      while (phase === 'play' && !quiet()) await new Promise(done => setTimeout(done, 120));
      if (phase !== 'play' || !scene) break;
      await scene.prepare(items[i % 3]);
    }
    working = false;
  }
  function highlight(i) {
    at = i;
    tiles.forEach((c, k) => c.classList.toggle('on', k === i));
  }
  function pick(i, focus = false) {
    const changed = i !== at;
    if (changed) typed = 0;
    highlight(i);
    const question = items[i].q;
    $('#ask p').textContent = question;
    if (friend?.at === i) $('#ask p').insertAdjacentHTML('afterbegin', `<small>${esc(dare(items[i], friend.off, true))}${newcomer ? ' ' + t('Jouw drie antwoorden moeten samen één som vormen.', 'Your three answers must fit one sum.') : ''}</small>`);
    $('#ask p').dataset.size = question.length > 115 ? 'long' : question.length > 78 ? 'medium' : 'short';
    paint();
    if (changed && values.some(Boolean)) save();
    renew();
    if (focus && !tapping) input(i).focus({ preventScroll:true });
  }
  // Zoals een geselecteerd getal op een laptop: het vakje kleurt en een cijfer vervangt alles.
  function renew(on = true) {
    fresh = on;
    tiles.forEach((tile, i) => tile.toggleAttribute('data-fresh', on && i === at && values[i] > 0));
  }
  function press(key) {
    if (phase !== 'play' || fresh && key === '0') return;
    const old = String(values[at] || '');
    const text = key ? (fresh ? '' : old) + key : old.slice(0, -1);
    renew(false);
    enter(at, text);
  }
  function enter(i, text, keep) {
    const all = text.replace(/[,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\..*$/, '').replace(/\D/g, '').replace(/^0+/, '');
    const s = all.slice(0, String(max).length);
    if (keep && input(i).value !== s) input(i).value = s;
    values[i] = Number(s) || 0;
    typed = performance.now();
    number(i, values[i], keep);
    paint();
    if (s !== all) warn(i, tr('Up to #', fmt(max)));
    else if (/[-−]|\.$/.test(text)) warn(i, t('hele getallen', 'whole numbers'));
    save();
  }
  // Kan een getal niet, dan staat dat even op de plek van de eenheid.
  function warn(i, text) {
    say(text);
    const unit = tiles[i].querySelector('.lab span');
    unit.textContent = text;
    unit.className = 'warn';
    clearTimeout(warn.timer);
    warn.timer = setTimeout(() => { if (phase === 'play') tiles.forEach((tile, k) => { const el = tile.querySelector('.lab span'); el.textContent = items[k].lab; el.className = ''; }); }, 2200);
  }
  function number(i, value, keep = false) {
    const el = tiles[i].querySelector('.num');
    if (!keep) {
      if (el.tagName === 'INPUT') el.value = value && tapping ? fmt(value) : value || '';
      else el.textContent = value == null ? '?' : fmt(value);
    }
    el.dataset.len = String(value ?? '').length;
  }
  function fix(i, n, lock = false) {
    const tile = tiles[i];
    if (!tile.querySelector('output')) tile.querySelector('.row').innerHTML = '<output class="num" aria-live="off"></output>';
    number(i, n);
    tile.classList.toggle('lock', lock);
    if (lock) tile.querySelector('output').classList.add('new');
  }
  // Tijdens het spelen staat onder elk vakje de eenheid; de namen komen pas bij de antwoorden.
  function build() {
    $('#sum').innerHTML = items.map((it, i) =>
      (i ? `<div class="op ${i === 2 ? 'eq' : ''}">${i === 2 ? '=' : puzzle.op}</div>` : '') +
      `<section class="tile" data-i="${i}"><p id="q${i}" hidden>${esc(it.q)}</p>
        <div class="row"><input class="num" inputmode="numeric" autocomplete="off" placeholder="?" aria-labelledby="q${i}"></div>
        <div class="lab"><i>${esc(it.name)}</i><span>${esc(it.lab)}</span></div></section>`).join('');
    tiles = [...document.querySelectorAll('.tile')];
    tiles.forEach((tile, i) => {
      const field = input(i);
      number(i, values[i]);
      field.addEventListener('focus', () => { pick(i); field.select(); });
      field.addEventListener('input', () => { if (phase === 'play') { renew(false); enter(i, field.value, true); } });
      field.addEventListener('keydown', e => {
        if (!['Enter', '='].includes(e.key) || e.isComposing) return;
        e.preventDefault();
        if (e.key === '=') makeFit(i);
        // Enter verandert nooit je eigen getal.
        else if (!e.repeat && !$('#go').disabled && !(values.every(Boolean) && !fits(puzzle, values))) {
          if (fits(puzzle, values)) $('#go').focus({ preventScroll:true }); // de vakjes verdwijnen zo
          $('#go').click();
        }
      });
      tile.addEventListener('click', e => {
        if (phase === 'done') return choose(i);
        if (phase !== 'play') return;
        if (tapping) pick(i);
        else if (e.target !== field) field.focus({ preventScroll:true });
      });
      tile.addEventListener('keydown', e => {
        // Niet de Enter waarmee iemand in dit vakje net inleverde.
        if (phase === 'done' && e.target === tile && ['Enter',' '].includes(e.key)) { e.preventDefault(); choose(i); }
      });
    });
  }
  // De =-toets en de knop: dit vakje krijgt het getal waarmee de som klopt. Bestaat dat getal niet, dan verandert er niets.
  function makeFit(i) {
    const n = target(puzzle, values, i);
    if (phase !== 'play' || !valid(n, max)) return;
    values[i] = n;
    number(i, n);
    renew();
    paint();
    save();
  }
  // Het vakje dat de knop aanpast: het gekozen vakje, of anders het eerste waar een heel getal uitkomt.
  const fixable = () => [at, 2, 0, 1].find(i => valid(target(puzzle, values, i), max));
  // Verandert de knop een ander vakje dan het gekozen, dan zegt hij welk getal.
  function repair() {
    const i = fixable();
    return i == null ? tr('The sum doesn’t fit') : i === at ? tr('Make the sum fit')
      : t(`Maak van ${fmt(values[i])} ${fmt(target(puzzle, values, i))}`, `Change ${fmt(values[i])} to ${fmt(target(puzzle, values, i))}`);
  }
  function paint() {
    if (phase !== 'play') return;
    look();
    if (practice) $('#hint').textContent = hint(puzzle, values, at);
    const filled = values.every(Boolean), ok = filled && fits(puzzle, values);
    const rest = values.some((x, i) => i !== at && !x);
    $('#sum').className = ok ? 'fit' : filled ? 'bad' : '';
    // Met eigen cijfers blijft de cursor op de knop staan: een schermlezer hoort het getal dan alleen zo.
    say((tapping && values[at] ? fmt(values[at]) + '. ' : '') + (!filled ? '' : tr(ok ? 'The sum fits' : 'The sum doesn’t fit')));
    if (!filled) {
      if (rest) go(tr('Next'), true, values[at] ? '' : 'soft');
      else go(tr('Enter a number'), false);
    } else if (!ok) go(repair(), fixable() != null, 'soft');
    else go(tr('Final answer'));
  }
  function getStep(dir) {
    const i = at;
    const aim = () => {
      const n = target(puzzle, values, i);
      return valid(n, max) ? n : null;
    };
    function step(k) {
      if (phase !== 'play' || at !== i) return false;
      const old = values[i], goal = aim();
      let x = Math.min(max, Math.max(1, old + dir * k)), stop = false;
      if (old && goal != null && goal !== old && (goal - old) * (goal - x) <= 0) {
        x = goal;
        stop = true;
      }
      if (x === old) return false;
      values[i] = x;
      typed = performance.now();
      number(i, x);
      renew();
      paint();
      save();
      return !stop;
    }
    step.speed = held => {
      const goal = aim(), n = values[i], ramp = Math.min(1, .3 + held * .8);
      return ramp * (goal !== null && Math.sign(goal - n) === dir ? Math.max(6, Math.abs(goal - n) * 1.8) : Math.max(6, n * .7));
    };
    return step;
  }
  function next() {
    if (performance.now() - when < 330) return;
    if (phase === 'done') location.assign(onward());
    else if (phase === 'reveal') {
      scene?.skip(current);
      finish();
    } else if (phase === 'play') {
      if (fits(puzzle, values)) return submit();
      const next = [1, 2, 3].map(k => (at + k) % 3).find(i => !values[i]);
      if (next != null) return pick(next, true);
      const i = fixable();
      if (i !== at) pick(i, document.activeElement?.matches('.num'));
      makeFit(i);
      when = performance.now() + 500; // een dubbele tik levert niet meteen in
    }
  }

  function submit() {
    if (phase !== 'play' || !fits(puzzle, values)) return;
    // Leg de ene kans vast vóór de animatie, ook als iemand het venster meteen sluit.
    const result = { id:puzzle.id, score:score(values, truth), guesses:values.slice() };
    if (!round.finish(result)) { location.reload(); return; }
    round.track('finish');
    reveal(result, false);
  }
  // Eerst de Daily van een dag eerder, als die nog open staat. Anders de kalender.
  const before = practice ? null : shiftDay(key, -1);
  const open = !practice && before >= firstDay && !read('result.daily.' + before);
  // Na de dag van een vriend, of na spelen over middernacht heen, volgt de Daily van vandaag als die nog open staat.
  const opened = dateKey();
  const catchUp = () => !practice && (friend || challenge(key) || key === opened) && key !== dateKey() && !read('result.daily.' + dateKey());
  // Wie een uitdaging kreeg, gaat na het oefenen terug naar die uitdaging.
  const onward = () => practice ? vs ? href('', { vs }) : gameLink(dateKey()) : catchUp() ? gameLink(dateKey()) : open ? gameLink(before, { from }) : href('calendar', { month:key.slice(0,7) });

  function reveal(result, instant) {
    updatePhase('reveal');
    if (document.activeElement?.matches('.num')) document.activeElement.blur();
    $('#sum').className = '';
    go(tr('Skip'), true, 'soft');
    say(tr('The real answers'));
    tiles.forEach((c, i) => {
      fix(i, null);
      c.querySelector('.lab span').textContent = tr('you: #', fmt(values[i]));
    });
    current = {
      result, others:round.compare(result), items, op:puzzle.op, guesses:values.slice(), truth, say, done:finish,
      on(i) { highlight(i); say(items[i].name); if (!scene) look(); },
      set: (i, n) => fix(i, n, n === truth[i]),
      land(i) {
        const it = items[i];
        fix(i, truth[i], true);
        say((sameUnit(it) ? '' : it.name + ' · ') + fmt(truth[i]) + (it.lab ? ' ' + it.lab : ''), difference(values[i], truth[i]));
      },
      close() {
        tiles.forEach(tile => tile.classList.remove('on'));
        $('#sum').className = 'whole';
        say(tr('The sum fits'));
      },
    };
    current.fresh = !instant && options.motion;
    if (!current.fresh) {
      scene?.skip(current);
      finish();
    } else if (scene) scene.reveal(current);
    else {
      let i = 0;
      const step = () => {
        if (phase !== 'reveal') return;
        if (i === 3) return finish();
        current.on(i);
        current.land(i);
        i++;
        auto = setTimeout(step, 1500);
      };
      auto = setTimeout(step, 450);
    }
  }
  // Zonder keuze zie je de hele som. Een tik op een getal opent die vraag, nog een tik sluit hem weer.
  function choose(i) {
    chosen = i === chosen ? -1 : i;
    body.classList.toggle('open', chosen >= 0);
    tiles.forEach((tile, k) => {
      tile.classList.toggle('on', k === chosen);
      tile.setAttribute('aria-pressed', k === chosen);
    });
    if (chosen >= 0) at = chosen;
    if (scene?.together) scene.together(current, chosen);
    else look();
    detail();
  }
  // Een tablet met een los toetsenbord: geen vakje heeft de cursor, dus de cijfers komen hier binnen.
  addEventListener('keydown', e => {
    if (!tapping || phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, #calculator, dialog')) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('');
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && chosen >= 0 && !document.querySelector('dialog[open]')) choose(chosen); });
  // De bron staat er al als link achter.
  const story = item => (item.src ? item.fact?.replace(/\s*\((Wikipedia|Guinness World Records|[\w-]+(\.[\w-]+)+)\)\s*$/, '') : item.fact) || '';
  function detail() {
    const box = $('#ask p'), it = items[chosen];
    const friendButton = practice ? '' : `<button type="button" class="friend">${t('Vraag het een vriend', 'Challenge a friend')}</button>`;
    if (!it) {
      if (others) { box.innerHTML = graph(others.bands, current.result.score, t('Scores van alle spelers', 'Scores of all players'), t('Jij', 'You')) + friendButton; return; }
      // Nog geen andere spelers? Op een laptop staan hier dan de drie vragen zelf.
      box.innerHTML = items.map((item, i) => `<button type="button" data-i="${i}"><span>${esc(item.q)}<small>${esc(story(item))}</small></span><b>${amount(item, truth[i])}</b></button>`).join('') + friendButton;
      return;
    }
    const source = it.src ? ` <a href="${esc(it.src)}" target="_blank" rel="noopener noreferrer">${tr('Source')}</a>` : '';
    const guess = current.guesses[chosen], other = others?.middle?.[chosen];
    box.style.setProperty('--at', chosen);
    box.innerHTML = `<strong>${esc(it.q)}</strong>${bars(it, [
      [t('Antwoord', 'Answer'), truth[chosen], 'real'], ...guess ? [[t('Jij', 'You'), guess]] : [],
      ...other > 0 ? [[t('Anderen', 'Others'), other]] : []])}<span class="fact">${guess ? `<b>${difference(guess, truth[chosen])}.</b> ` : ''}${esc(story(it))}${source}</span>
      ${friendButton}`;
    box.scrollTop = 0;
  }
  // Een vriend krijgt een vraag, geen score. Zonder keuze is dat de vraag waar je het dichtst bij zat.
  const missed = i => Math.abs(current.guesses[i] - truth[i]);
  const nearness = i => Math.min(current.guesses[i], truth[i]) / Math.max(current.guesses[i], truth[i]);
  function ask(button) {
    const i = chosen >= 0 ? chosen : [0, 1, 2].reduce((best, k) => nearness(k) > nearness(best) ? k : best);
    share(button, [items[i].q, dare(items[i], missed(i)), new URL('./', document.baseURI) + `?ask=${i + 1}.${missed(i)}.${key}`].join('\n'));
  }
  function finish() {
    if (phase !== 'reveal') return;
    clearTimeout(auto);
    updatePhase('done');
    $('#ask p').removeAttribute('aria-live');
    setColour(body.dataset.world);
    $('#sum').className = '';
    const { result, guesses } = current, rival = practice ? null : challenge(key);
    const versus = rival ? [t(`Jij ${result.score}, je vriend ${rival}`, `You ${result.score}, your friend ${rival}`)]
      : friend && guesses[friend.at] ? against(items[friend.at], missed(friend.at), friend.off) : null;
    // Je eigen record is leuker om te horen dan een vast zinnetje.
    const when = read('result.daily.' + key)?.when, earlier = practice ? [] : results('daily').filter(r => r.key !== key && r.when < when);
    const best = earlier.length > 2 && result.score >= 60 && result.score < 100 && earlier.every(r => r.score < result.score);
    const usual = earlier.length > 2 ? `<span>${t('Je gemiddelde', 'Your average')} <b>${Math.round(earlier.reduce((sum, r) => sum + r.score, 0) / earlier.length)}</b></span>` : '';
    const praise = best ? t('Je beste tot nu toe', 'Your best so far') : result.score === 100 ? t('Perfect', 'Perfect') : result.score >= 90 ? t('Bijna perfect', 'Nearly perfect')
      : result.score >= 80 ? t('Heel dichtbij', 'Very close') : result.score >= 60 ? t('Goed geschat', 'Good guess')
        : result.score >= 40 ? t('Niet gek', 'Not bad') : t('Dat was een lastige', 'That was a tough one');
    $('#say').innerHTML = `<b aria-label="${tr('# out of 100', result.score)}"><i>${result.score}</i>${result.score < 100 ? '<small> / 100</small>' : ''}</b>
      <span id="others">${versus ? versus.map(line => `<span>${esc(line)}</span>`).join('') : `<span>${praise}</span>${usual}`}</span>`;
    if (current.fresh) countUp($('#say i'), result.score);
    body.classList.toggle('fresh', Boolean(current.fresh));
    tiles.forEach((tile, i) => {
      fix(i, truth[i]);
      tile.classList.remove('on');
      tile.insertAdjacentHTML('afterbegin', `<b class="answer-name">${esc(items[i].name)}</b>`);
      tile.querySelector('.lab').textContent = guesses[i] === truth[i] ? t('Precies goed', 'Correct') : tr('you: #', guesses[i] ? fmt(guesses[i]) : '–');
      tile.tabIndex = 0;
      tile.setAttribute('role','button');
      tile.setAttribute('aria-label', [items[i].q, fmt(truth[i]), tr('you: #', fmt(guesses[i])), guesses[i] ? difference(guesses[i], truth[i]) : ''].filter(Boolean).join(' · '));
    });
    document.querySelectorAll('#ask button').forEach(button => { button.hidden = true; });
    if (practice) {
      go(vs ? t('Speel de Daily', 'Play the Daily') : read('result.daily.' + dateKey()) ? t('Bekijk je Daily van vandaag', 'See today’s Daily') : t('Speel de Daily van vandaag', 'Play today’s Daily'));
      $('#foot').insertAdjacentHTML('beforeend', `<button id="retry" type="button">${t('Opnieuw', 'Try again')}</button>`);
      $('#retry').onclick = () => location.reload();
    } else if (key === dateKey()) {
      if (document.activeElement === $('#go')) tiles[0].focus({ preventScroll:true });
      $('#foot').hidden = true;
      tomorrow(key, hold);
    } else go(catchUp() ? t('Speel de Daily van vandaag', 'Play today’s Daily') : !open ? t('Mijn Daily’s', 'My Dailies') : t('Speel ', 'Play ') + dateText(before, { day:'numeric', month:'short' }), true, 'soft');
    $('#ask p').onclick = e => { const button = e.target.closest('button');
      if (button?.dataset.i) choose(+button.dataset.i);
      else if (button) ask(button);
    };
    if (scene) { $('#picture').hidden = true; scene.together?.(current, -1); }
    else look();
    if (friend) choose(friend.at);
    current.others.then(data => {
      if (!$('#others')) return;
      others = data;
      if (data && !versus) showOthers(data);
      detail();
    });
  }

  let lastClick = -10000;
  $('#go').onclick = e => {
    if (e.detail > 1 || (e.detail && e.timeStamp - lastClick < 420)) return;
    lastClick = e.timeStamp;
    next();
  };
  $('#go').onkeydown = e => { if (e.repeat) e.preventDefault(); };
  for (const b of document.querySelectorAll('#ask button')) hold(b, () => getStep(+b.dataset.d));
  const view = $('#view');
  updatePhase('play');
  build();
  const loading = options.worlds ? live(stage) : flat();
  if (saved) reveal(saved, true);
  else {
    if (options.calculator) calculator();
    if (options.keys) noDigits = digits(press);
    pick(at, matchMedia('(hover:hover)').matches);
    round.track('start');
  }
  // Een instelling die tijdens het spel verandert, geldt meteen. Je getallen en de vraag blijven staan.
  document.addEventListener('netto:change', ({ detail:what }) => {
    if (what === 'account') return;
    options = settings();
    tapping = options.keys && coarse;
    if (what === 'calculator' && phase === 'play') {
      $('#calculator')?.remove();
      if (options.calculator) calculator();
    }
    if (what === 'keys' && phase === 'play') {
      noDigits?.();
      noDigits = options.keys ? digits(press) : null;
      values.forEach((n, i) => { if (n) number(i, n); });
      renew();
    }
    if (what === 'worlds') options.worlds ? live() : still();
  });
  view.onclick = e => {
    if (phase === 'done' && scene?.partAt) choose(scene.partAt(e.clientX));
  };
  function still() {
    const old = $('#c');
    old.replaceWith(old.cloneNode()); // het 3D-toneel stopt zodra zijn canvas weg is
    $('#labels').replaceChildren();
    flat();
  }
  function flat() {
    scene = null;
    working = false;
    $('#c').hidden = $('#labels').hidden = true;
    $('#signs')?.remove();
    illustrate = makeArt(puzzle);
    if (phase === 'reveal') finish();
    else look();
  }
  // De vraag is meteen speelbaar. Alleen het beeld wacht op de 3D-modellen; tot die tijd staat er een foto van.
  async function live(stage) {
    const canvas = $('#c'), fallback = () => { if (canvas.isConnected) flat(); };
    try {
      canvas.addEventListener('webglcontextlost', fallback, { once:true });
      if (stage) stage.colour = setColour;
      if (!scene) canvas.className = 'wait';
      $('#labels').hidden = canvas.hidden = false;
      // Het toneel verbergt een beeld dat nog niet klaar is. Duurt dat even, dan houdt de foto de plek warm en komt het beeld er zacht overheen.
      let soon;
      new MutationObserver(changes => {
        clearTimeout(soon);
        if (!scene || !canvas.isConnected || canvas.className !== 'wait') return;
        if (phase !== 'done' && changes.at(-1).oldValue === 'wait') return illustrate(items[at]);
        if (phase === 'play') return illustrate(items[at]); // de foto is hetzelfde beeld, dus die mag er meteen staan
        $('#picture').hidden = true;
        if (phase !== 'done') soon = setTimeout(() => { if (phase !== 'done') illustrate(items[at]); }, 120);
      }).observe(canvas, { attributeFilter:['class'], attributeOldValue:true });
      if (scene) return;
      const open = stage ? (await stage.opening, () => stage.scene) : await loadScenes(puzzle);
      // Wie al antwoordt terwijl het beeld nog laadt, krijgt de scène zodra de onthulling klaar is.
      while (canvas.isConnected && phase === 'reveal') await new Promise(done => setTimeout(done, 150));
      await painted(); // bouwen houdt de pagina op; de vraag en de foto gaan voor
      if (!canvas.isConnected) return;
      scene = open(canvas, setColour);
      if (phase === 'done') {
        const ready = scene.skip(current);
        // Er kan al een getal gekozen zijn voordat het beeld klaar was.
        if (chosen >= 0) scene.together?.(current, chosen);
        await ready;
        $('#picture').hidden = true;
      }
      else await look();
    } catch {
      fallback();
    }
  }
  await loading;
}
