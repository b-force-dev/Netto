import { $, href, icon, names, dateText, esc, copy, navigation, params, nextDaily } from './ui.js';
import { t, fmt, tr } from './taal.js';
import { fits, target, score, limit, valid, squares, shuffled, ops, dateKey } from './rules.js';
import { read, record, results, write, settings, dailyStreak } from './store.js';
import { worldColours } from './puzzles.js';
import { loadScenes, picture, selection } from './catalog.js';

const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>';
const minus = plus.replace('M12 4v16', '');
const gameScreen = $('#game-screen').content;

export function gameLink(mode, id, extra) {
  return href('', mode === 'daily' ? { daily:id, ...extra } : { p:id, mode:mode === 'library' ? '' : mode, ...extra });
}
export function nextPuzzle(mode, list, from) {
  const played = new Set(results(mode).map(r => r.key));
  const index = list.findIndex(p => p.id === from);
  return [...list.slice(index + 1), ...list.slice(0, index)].find(p => !played.has(String(p.id)));
}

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

function setup(mode, label, backLink) {
  document.body.className = 'playing';
  document.body.dataset.phase = 'play';
  const content = gameScreen.cloneNode(true);
  delete document.body.dataset.page;
  document.body.replaceChildren(content);
  $('#brand').href = href();
  $('#round-link').textContent = label;
  document.title = label + ' · Netto';
  document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', tr(e.getAttribute('aria-label'))));
  navigation(mode, backLink);
  $('#ask button:first-child').innerHTML = minus;
  $('#ask button:last-child').innerHTML = plus;
}
// Zonder 3D: een foto van het onderwerp of, als die er niet is, het rekenteken van de som.
function makeArt(puzzle, signAt) {
  let shown;
  const container = $('#picture');
  container.hidden = false;
  $('#c').hidden = true;
  $('#labels').hidden = true;
  document.body.classList.remove('story');
  return (item, i) => {
    const next = puzzle.hasWorld ? picture(puzzle.id, puzzle.items.indexOf(item)) : signAt(i);
    if (shown === next) return;
    shown = next;
    setColour(item.palette || worldColours[item.world] || 'marine');
    container.innerHTML = puzzle.hasWorld ? `<img src="${next}" alt="">` : `<span class="big-sign">${next}</span>`;
  };
}
function setColour(colour) {
  $('#view').dataset.world = document.body.dataset.world = colour;
  // De kop heeft bij de uitslag het blauw van de site; de balk van de telefoon volgt die.
  document.querySelector('meta[name=theme-color]').content = getComputedStyle($('header')).getPropertyValue('--bg').trim();
}

function controls(mode, key, list, puzzle) {
  if (mode === 'daily') return { text: t('Mijn Daily’s', 'My Dailies'), url:href('calendar', { month:key.slice(0,7) }) };
  const view = listOptions();
  const next = nextPuzzle(mode, selection(list,view), puzzle.id);
  if (!next) return { text:names[mode], url:returnToList(mode,puzzle.id) };
  const extra = params.get('from') === 'list' ? { from:'list', ...view } : {};
  return { text:mode === 'chain' ? t('Volgende ketting', 'Next chain') : tr('Next puzzle'), url:gameLink(mode, next.id, extra) };
}

const listOptions = () => params.get('from') === 'list'
  ? { filter:params.get('filter'), q:params.get('q')?.slice(0,100) } : {};
const returnToList = (mode,id) => href(mode,listOptions()) + (params.get('from') === 'list' ? '#puzzle-' + id : '');

// Een echte maat, zoals km of seconden. 'In één nest' is dat niet; dan staat er gewoon de naam.
const sameUnit = item => item.name.toLowerCase() === item.lab.toLowerCase();

function difference(guess, truth) {
  const delta = guess - truth;
  if (!delta) return t('Precies goed', 'Exact');
  return fmt(Math.abs(delta)) + (delta < 0 ? t(' te laag', ' too low') : t(' te hoog', ' too high'));
}

function countUp(el, goal) {
  const start = performance.now();
  const step = now => {
    const k = Math.min(1, Math.max(0, now - start) / 900);
    el.textContent = Math.round(goal * (1 - (1 - k) ** 3));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  step(start);
}

function showDailyProgress() {
  const days = dailyStreak().current;
  const streak = t(days === 1 ? '1 dag op rij' : days + ' dagen op rij', days + '-day streak');
  $('#say').insertAdjacentHTML('beforeend', `<span class="result-streak">${icon('flame')}${streak}</span>`);
  $('#foot').insertAdjacentHTML('beforebegin', `<p id="daily-next">
    ${icon('clock')}${t('Volgende Daily over', 'Next Daily in')} <span role="timer" id="countdown"></span>
  </p>`);
  nextDaily($('#countdown'), () => {
    $('#daily-next').innerHTML = `<a href="${gameLink('daily', dateKey())}">${t('Speel de nieuwe Daily', 'Play the new Daily')}${icon('arrow')}</a>`;
  });
}

// Eén bord voor de Daily, puzzels, verborgen verbanden, kettingen en wedstrijden.
export async function play({ mode, key, list, puzzle, review = false, timed = null }) {
  const track = event => {
    if (timed) return;
    if (mode === 'daily') window.nettoTrack?.('daily_' + event, { mode:key === dateKey() ? 'daily' : 'archive', once:key });
    else window.nettoTrack?.('puzzle_' + event, { mode:mode === 'library' ? 'library' : 'connection', once:puzzle.id });
  };
  const daily = mode === 'daily', connection = mode === 'connection';
  const gameName = { library:t('Puzzel','Puzzle'), connection:t('Verband','Connection'), chain:t('Ketting','Chain') };
  const label = timed?.label || (daily ? 'Daily · ' + dateText(key) : gameName[mode] + ' #' + puzzle.id);
  const old = !timed && read('result.' + mode + '.' + key);
  const saved = timed?.saved || ((daily || review) && old);
  const draftKey = 'draft.' + mode + '.' + key;
  const draft = timed ? timed.draft : read(draftKey);
  const max = limit(puzzle), count = puzzle.items.length;
  const indices = puzzle.items.map((_, i) => i);
  const body = document.body;
  const from = params.get('from');
  const parent = from === 'stats' ? href('stats', { mode }) : daily
    ? from === 'calendar' ? href('calendar', { month:key.slice(0,7) }) : href()
    : returnToList(mode,puzzle.id);
  setup(mode, label, timed?.back || parent);
  body.dataset.mode = mode;
  if (timed) timed.mounted();
  const options = settings();
  // De vraag is meteen speelbaar. Alleen het beeld wacht op de 3D-modellen.

  const active = saved || draft;
  let order = indices.slice(), deal;
  let op = puzzle.op;
  if (connection) {
    const permutation = value => Array.isArray(value) && value.length === count && indices.every(i => value.includes(i));
    // De letters verwijzen naar de uitgedeelde vragen. Een nummer uit de bron zou de oplossing verklappen.
    deal = permutation(active?.deal) ? active.deal : shuffled(indices);
    if (!active && deal.every((v,i) => v === i)) deal.push(deal.shift());
    order = permutation(active?.order) ? active.order.slice() : deal.slice();
    puzzle = { ...puzzle, items:puzzle.items.map((it,i) => ({
      ...it, name:t('Vraag ', 'Question ') + 'ABC'[deal.indexOf(i)],
    })) };
    op = ops.includes(active?.op) ? active.op : '';
  }
  const values = indices.map(i => valid(active?.guesses?.[i], max) ? active.guesses[i] : 0);
  let at = indices.includes(active?.at) ? active.at : 0;
  let phase, when, tiles = [], current, auto;
  // Tijdens het spelen staat onder elk vakje altijd de eenheid; de namen komen pas bij de antwoorden.
  const calm = !timed && !connection && count === 3;
  body.classList.toggle('calm', calm);
  const equation = () => ({ op, op2:puzzle.op2 });
  const sign = i => i === count - 1 ? '=' : i === 1 ? op || '?' : puzzle.op2;
  // Bij een verband is het teken zelf de vraag; daar blijft het gekozen teken staan.
  const draw = () => makeArt(puzzle, i => connection ? sign(1) : sign(i || 1));
  let scene, illustrate = draw();
  const items = () => order.map(i => puzzle.items[i]);
  const answers = () => items().map(it => it.truth);
  const input = i => tiles[i].querySelector('input');
  const g = () => order.map(i => values[i]);
  const updatePhase = p => { phase = body.dataset.phase = p; when = performance.now(); };
  const save = () => {
    if (phase !== 'play') return;
    if (timed) timed.save({ guesses:values, at });
    else write(draftKey, { order, deal, op, guesses:values, at });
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
    for (const field of document.querySelectorAll('.tile input')) field.enterKeyHint = g().every(Boolean) ? 'done' : 'next';
  }
  function look() {
    const it = items()[at];
    if (scene) scene.look(it, values[order[at]]);
    else illustrate(it, at);
  }
  function highlight(i) {
    at = i;
    tiles.forEach((c, k) => c.classList.toggle('on', k === i));
  }
  function pick(i, focus = false) {
    const changed = i !== at;
    highlight(i);
    const question = items()[i].q;
    $('#ask p').textContent = question;
    $('#ask p').dataset.size = question.length > 115 ? 'long' : question.length > 78 ? 'medium' : 'short';
    paint();
    if (changed && values.some(Boolean)) save();
    if (focus) input(i).focus({ preventScroll:true });
  }
  function number(i, value, keep = false) {
    const el = tiles[i].querySelector('.num');
    if (!keep) {
      if (el.tagName === 'INPUT') el.value = value || '';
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
  function swap(i) {
    if (phase !== 'play') return;
    [order[i], order[i + 1]] = [order[i + 1], order[i]];
    at = at === i ? i + 1 : at === i + 1 ? i : at;
    build();
    pick(at);
    save();
  }
  function build() {
    $('#sum').innerHTML = items().map((it, i) =>
      (i ? `<div class="op ${i === count - 1 ? 'eq' : ''}">${sign(i)}</div>` : '') +
      `<section class="tile" data-i="${i}"><p id="q${i}" hidden>${esc(it.q)}</p>
        <div class="row"><input class="num" inputmode="numeric" autocomplete="off" placeholder="?" aria-labelledby="q${i}"></div>
        <div class="lab"><i>${esc(it.name)}</i><span>${!calm && sameUnit(it) ? '' : esc(it.lab)}</span></div></section>`).join('');
    tiles = [...document.querySelectorAll('.tile')];
    tiles.forEach((tile, i) => {
      const field = input(i);
      number(i, values[order[i]]);
      field.addEventListener('focus', () => { pick(i); field.select(); });
      field.addEventListener('input', () => {
        if (phase !== 'play') return;
        const s = field.value.replace(/[,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\..*$/, '').replace(/\D/g, '').replace(/^0+/, '').slice(0, String(max).length);
        if (field.value !== s) field.value = s;
        values[order[i]] = Number(s) || 0;
        number(i, values[order[i]], true);
        paint();
        save();
      });
      field.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        if (!e.repeat && !$('#go').disabled) $('#go').click();
      });
      tile.addEventListener('click', e => {
        if (phase === 'done') return facts(i);
        if (phase === 'play' && e.target !== field) field.focus({ preventScroll:true });
      });
      tile.addEventListener('keydown', e => {
        if (phase === 'done' && ['Enter',' '].includes(e.key)) { e.preventDefault(); facts(i); }
      });
    });
    if (connection) tools();
  }
  function tools() {
    const bar = $('#connect');
    bar.hidden = false;
    const letter = i => 'ABC'[deal.indexOf(order[i])];
    const change = i => t('Wissel vraag ', 'Swap questions ') + letter(i) + t(' en ', ' and ') + letter(i+1);
    bar.innerHTML = `<button data-swap="0" aria-label="${change(0)}" title="${change(0)}">${letter(0)}${icon('swap')}${letter(1)}</button>
      ${['+', '−', '×', '÷'].map(sign => `<button data-sign="${sign}" aria-pressed="${sign === op}">${sign}</button>`).join('')}
      <button data-swap="1" aria-label="${change(1)}" title="${change(1)}">${letter(1)}${icon('swap')}${letter(2)}</button>`;
    bar.onclick = e => {
      const button = e.target.closest('button');
      if (!button || phase !== 'play') return;
      const { sign, swap:index } = button.dataset;
      if (index != null) {
        swap(Number(index));
        if (e.detail === 0) bar.querySelector('[data-swap="' + index + '"]').focus();
      } else {
        op = sign;
        bar.querySelectorAll('[data-sign]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sign === op));
        $('#sum .op').textContent = op;
        paint();
        save();
      }
    };
  }
  function paint() {
    if (phase !== 'play') return;
    look();
    const filled = values.every(Boolean), ok = filled && fits(equation(), g());
    const rest = g().some((x, i) => i !== at && !x);
    $('#sum').className = ok ? 'fit' : filled && op ? 'bad' : '';
    say(!filled ? '' : tr(ok ? 'The sum fits' : 'The sum does not fit'));
    if (!filled) {
      if (rest) go(tr(g()[at] ? 'Next' : 'Skip'), true, g()[at] ? '' : 'soft');
      else go(tr('Type a number'), false);
    } else if (!op) go(t('Kies een teken', 'Pick a sign'), false);
    else if (!ok) go(tr('Make the sum fit'), false);
    else go(tr('Final answer'));
  }
  function getStep(dir) {
    const i = at;
    const aim = () => {
      const n = target(equation(), g(), i);
      return valid(n, max) ? n : null;
    };
    function step(k) {
      if (phase !== 'play' || at !== i) return false;
      const old = values[order[i]], goal = aim();
      let x = Math.min(max, Math.max(1, old + dir * k)), stop = false;
      if (old && goal != null && goal !== old && (goal - old) * (goal - x) <= 0) {
        x = goal;
        stop = true;
      }
      if (x === old) return false;
      values[order[i]] = x;
      number(i, x);
      paint();
      save();
      return !stop;
    }
    step.speed = held => {
      const goal = aim(), n = values[order[i]], ramp = Math.min(1, .3 + held * .8);
      return ramp * (goal !== null && Math.sign(goal - n) === dir ? Math.max(6, Math.abs(goal - n) * 1.8) : Math.max(6, n * .7));
    };
    return step;
  }
  function next() {
    if (performance.now() - when < 330) return;
    if (phase === 'done') {
      if (timed) timed.next();
      else location.assign(controls(mode, key, list, puzzle).url);
    } else if (phase === 'reveal') {
      scene?.skip(current);
      finish();
    } else if (phase === 'play') {
      if (fits(equation(), g())) return submit();
      const next = indices.map(k => (at + k + 1) % count).find(i => !g()[i]);
      if (next != null) pick(next, true);
    }
  }

  function submit() {
    if (phase !== 'play' || !fits(equation(), g())) return;
    // Leg de ene kans vast vóór de animatie, ook als iemand het venster meteen sluit.
    const result = {
      id:puzzle.id, score:score(g(), answers()), guesses:values.slice(), order:order.slice(), op,
      ...(connection && { deal, found:fits(equation(), answers()) }),
    };
    if (timed) {
      if (!timed.submit(result)) return;
    } else {
      const previous = daily && read('result.daily.' + key);
      if (previous) { location.reload(); return; }
      record(mode, key, result);
      track('finish');
    }
    reveal(result, false);
  }
  function reveal(result, instant) {
    updatePhase('reveal');
    document.activeElement?.blur();
    if (connection && !result.found) {
      order = indices.slice();
      op = puzzle.op;
      build();
    }
    $('#connect').hidden = true;
    $('#sum').className = '';
    go(tr('Skip'), true, 'soft');
    say(tr('The real answers'));
    tiles.forEach((c, i) => {
      fix(i, null);
      c.querySelector('.lab span').textContent = tr('you: #', fmt(g()[i]));
    });
    const truth = answers();
    current = {
      result, items:items(), op, guesses:g(), truth, say, done:finish,
      on(i) { highlight(i); say(items()[i].name); if (!scene) look(); },
      set: (i, n) => fix(i, n, n === truth[i]),
      land(i) {
        const it = items()[i];
        fix(i, truth[i], true);
        say((sameUnit(it) ? '' : it.name + ' · ') + fmt(truth[i]) + (it.lab ? ' ' + it.lab : ''), difference(g()[i], truth[i]));
      },
      close() {
        tiles.forEach(tile => tile.classList.remove('on'));
        $('#sum').className = 'whole';
        say(tr('The sum fits'));
      },
    };
    // In een race loopt de klok door, dus daar staan de antwoorden er meteen.
    current.fresh = !instant && !timed && options.motion;
    if (!current.fresh) {
      scene?.skip(current);
      finish();
    } else if (scene) scene.reveal(current);
    else {
      let i = 0;
      const step = () => {
        if (phase !== 'reveal') return;
        if (i === count) return finish();
        current.on(i);
        current.land(i);
        i++;
        auto = setTimeout(step, 1500);
      };
      auto = setTimeout(step, 450);
    }
  }
  function facts(i) {
    // Nog niets gekozen: alle drie even groot in beeld. Nog eens tikken zet dat terug.
    const all = i < 0 || Boolean(scene?.together) && tiles[i].getAttribute('aria-pressed') === 'true';
    highlight(Math.max(0, i));
    tiles.forEach((tile, k) => {
      // Op een telefoon past één uitleg tegelijk, dus daar is altijd te zien bij welk getal die hoort.
      tile.classList.toggle('on', k === at && (!all || !matchMedia('(min-width:860px)').matches));
      tile.setAttribute('aria-pressed', k === i && !all);
    });
    if (!scene) look();
    else scene.together?.(current, all ? -1 : i);
    const html = items().map((it, k) => {
      const fact = it.src ? it.fact?.replace(/\s*\((Wikipedia|Guinness World Records|[\w-]+(\.[\w-]+)+)\)\s*$/, '') : it.fact; // de bron staat er al als link achter
      const value = fmt(it.truth);
      const what = it.is ? value + ' ' + it.is + '.' : it.fact && !it.lab ? it.q
        : (sameUnit(it) ? '' : it.name + ' · ') + value + (it.lab ? ' ' + it.lab : '') + '.';
      const source = it.src ? ` <a href="${esc(it.src)}" target="_blank" rel="noopener noreferrer">${tr('Source')}</a>` : '';
      // Bij een verborgen verband heten de vragen A, B en C; daar hoort de hele vraag erbij.
      if (connection && it.lab && it.fact) {
        return `<span class="f${k === at ? ' on' : ''}"><strong>${esc(it.q)} ${esc(value + ' ' + it.lab)}.</strong> ${esc(fact)}${source}</span>`;
      }
      return `<span class="f${k === at ? ' on' : ''}"><strong>${esc(what)}</strong> ${esc(fact || it.q)}${source}</span>`;
    });
    $('#ask p').innerHTML = html.join('');
    $('#ask p').scrollTop = all ? 0 : $('#ask .f.on').offsetTop - $('#ask p').offsetTop;
  }
  function finish() {
    if (phase !== 'reveal') return;
    clearTimeout(auto);
    updatePhase('done');
    setColour(body.dataset.world);
    const { result, truth, guesses } = current;
    const verdict = connection ? result.found ? t('Verband gevonden', 'Connection found') : t('Ander verband', 'Different connection') : '';
    const praise = result.score === 100 ? t('Perfect', 'Perfect') : result.score >= 90 ? t('Bijna perfect', 'Nearly perfect')
      : result.score >= 80 ? t('Heel dichtbij', 'Very close') : result.score >= 60 ? t('Goed geschat', 'Good guess')
        : result.score >= 40 ? t('Niet gek', 'Not bad') : t('Dat was een lastige', 'That was a tough one');
    const summary = tr('# out of 100', result.score);
    $('#say').innerHTML = `<b aria-label="${summary}"><i>${result.score}</i><small> / 100</small></b><span>${verdict || praise}</span>`;
    if (current.fresh) countUp($('#say i'), result.score);
    body.classList.toggle('fresh', Boolean(current.fresh));
    if (daily) showDailyProgress();
    tiles.forEach((tile, i) => {
      fix(i, truth[i]);
      tile.insertAdjacentHTML('afterbegin', `<b class="answer-name">${esc(items()[i].name)}</b>`);
      tile.querySelector('.lab').textContent = tr('you: #', guesses[i] ? fmt(guesses[i]) : '–');
      const error = guesses[i] ? difference(guesses[i], truth[i]) : '';
      if (error) {
        const detail = document.createElement('span');
        detail.className = 'difference' + (guesses[i] === truth[i] ? ' exact' : '');
        detail.textContent = error;
        tile.append(detail);
      }
      tile.tabIndex = 0;
      tile.setAttribute('role','button');
      tile.setAttribute('aria-label', [items()[i].q, fmt(truth[i]), tr('you: #', fmt(guesses[i])), error].filter(Boolean).join(' · '));
    });
    document.querySelectorAll('#ask button').forEach(button => { button.hidden = true; });
    const cp = $('#copy');
    cp.hidden = Boolean(timed);
    cp.innerHTML = icon('copy') + '<span>' + tr('Copy result') + '</span>';
    cp.setAttribute('aria-label', tr('Copy result'));
    cp.onclick = () => copy(cp, `Netto · ${label} · ${summary}\n${squares(guesses, truth)}${verdict ? '\n' + verdict : ''}`);
    facts(-1);
    go(timed ? timed.action : controls(mode, key, list, puzzle).text);
    if (timed) timed.after(result);
  }

  let lastClick = -10000;
  $('#go').onclick = e => {
    if (e.detail > 1 || (e.detail && e.timeStamp - lastClick < 420)) return;
    lastClick = e.timeStamp;
    next();
  };
  $('#go').onkeydown = e => { if (e.repeat) e.preventDefault(); };
  for (const b of document.querySelectorAll('#ask button')) hold(b, () => getStep(+b.dataset.d));
  updatePhase('play');
  build();
  if (saved) reveal(saved, true);
  else {
    pick(at, matchMedia('(hover:hover)').matches);
    track('start');
  }
  if (timed) timed.ready(() => {
    if (phase !== 'play') return;
    const result = { id:puzzle.id, score:0, guesses:values.slice(), expired:true };
    if (timed.submit(result)) reveal(result, true);
  });
  if (!puzzle.hasWorld || !options.worlds) return;
  const canvas = $('#c'), view = $('#view');
  view.onclick = e => {
    if (phase === 'done' && scene?.partAt) facts(scene.partAt(e.clientX));
  };
  view.classList.add('loading');
  const fallback = () => {
    if (!canvas.isConnected) return;
    scene = null;
    illustrate = draw();
    if (phase === 'reveal') finish();
    else look();
  };
  try {
    const open = await loadScenes(puzzle);
    // Wie al antwoordt terwijl het beeld nog laadt, krijgt de scène zodra de onthulling klaar is.
    while (canvas.isConnected && phase === 'reveal') await new Promise(done => setTimeout(done, 150));
    if (!canvas.isConnected) return;
    scene = open(canvas, setColour);
    canvas.addEventListener('webglcontextlost', fallback, { once:true });
    canvas.hidden = false;
    $('#labels').hidden = false;
    body.classList.toggle('story', Boolean(puzzle.finale));
    if (phase === 'done') {
      scene.skip(current);
      // Op de telefoon of laptop kan er al een getal gekozen zijn voordat het beeld klaar was.
      const chosen = tiles.findIndex(tile => tile.getAttribute('aria-pressed') === 'true');
      if (chosen >= 0) scene.together?.(current, chosen);
    }
    else look();
    requestAnimationFrame(() => { if (canvas.isConnected && scene) $('#picture').hidden = true; });
  } catch {
    fallback();
  } finally {
    view.classList.remove('loading');
  }
}
