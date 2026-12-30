import { $, href, icon, names, dateText, esc, copy, navigation, params, nextDaily } from './ui.js';
import { t, fmt, tr } from './taal.js';
import { fits, target, score, limit, valid, squares, near, dateKey, shiftDay, firstDay } from './rules.js';
import { read, record, write, settings, dailyStreak } from './store.js';
import { worldColours } from './puzzles.js';
import { loadScenes, picture } from './catalog.js';
import { compare, beaten, online } from './others.js';
import { calculator } from './calculator.js';

const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>';
const minus = plus.replace('M12 4v16', '');
const gameScreen = $('#game-screen').content;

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

function setup(label, backLink) {
  document.body.className = 'playing';
  document.body.dataset.phase = 'play';
  const content = gameScreen.cloneNode(true);
  delete document.body.dataset.page;
  document.body.replaceChildren(content);
  $('#brand').href = href();
  $('#round-link').textContent = label;
  document.title = label + ' · Netto';
  document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', tr(e.getAttribute('aria-label'))));
  navigation('daily', backLink);
  $('#ask button:first-child').innerHTML = minus;
  $('#ask button:last-child').innerHTML = plus;
}
// Zonder 3D: een foto van het onderwerp.
function makeArt(puzzle) {
  let shown;
  const container = $('#picture');
  container.hidden = false;
  $('#c').hidden = true;
  $('#labels').hidden = true;
  document.body.classList.remove('story');
  return item => {
    const next = picture(puzzle.id, puzzle.items.indexOf(item));
    if (shown === next) return;
    shown = next;
    setColour(item.palette || worldColours[item.world] || 'marine');
    container.innerHTML = `<img src="${next}" alt="">`;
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
  if (!delta) return t('Precies goed', 'Exact');
  return fmt(Math.abs(delta)) + (delta < 0 ? t(' te laag', ' too low') : t(' te hoog', ' too high'));
}

// Het midden is het echte antwoord, links is te laag en rechts te hoog. Meer dan twee keer ernaast is een volle helft.
function gauge(guess, truth) {
  const off = (guess < truth ? -1 : guess > truth ? 1 : 0) * Math.min(50, Math.max(7, 100 * (1 - near(guess, truth))));
  return `<i class="gauge" aria-hidden="true" style="--from:${Math.min(0, off)}%;--size:${Math.abs(off)}%"></i>`;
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

// De andere spelers staan op plekken die anders leeg zijn. Zo verschuift er niets als hun uitslag later binnenkomt.
function showOthers(data, mine) {
  const better = beaten(data), { bands, middle } = data;
  const line = better ? t(`Beter dan ${better}% van de spelers`, `Better than ${better}% of players`)
    : Number.isFinite(data.average) ? t(`Gemiddelde score: ${data.average}`, `Average score: ${data.average}`) : '';
  const most = Array.isArray(bands) && bands.length === 10 ? Math.max(...bands) : 0;
  const me = Math.min(9, Math.floor(mine / 10));
  if (line || most) $('#say').insertAdjacentHTML('beforeend', `<span id="others"><span class="spread" aria-hidden="true">${most > 0
    ? bands.map((n, i) => `<i ${i === me ? 'class="me"' : ''} style="height:${100 * n / most}%"></i>`).join('') : ''}</span>${line}</span>`);
  document.querySelectorAll('.tile').forEach((tile, i) => {
    if (!(middle?.[i] > 0)) return;
    const text = t('Anderen: ', 'Others: ') + fmt(middle[i]);
    tile.insertAdjacentHTML('beforeend', `<span class="middle">${text}</span>`);
    tile.setAttribute('aria-label', tile.getAttribute('aria-label') + ' · ' + text);
  });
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

function showDailyProgress() {
  const days = dailyStreak().current;
  const streak = t(days === 1 ? '1 dag op rij' : days + ' dagen op rij', days + '-day streak');
  if (days) $('#say').insertAdjacentHTML('beforeend', `<span class="result-streak">${icon('flame')}${streak}</span>`);
  $('#foot').insertAdjacentHTML('beforebegin', `<p id="daily-next">
    ${icon('clock')}${t('Volgende Daily over', 'Next Daily in')} <span role="timer" id="countdown"></span>
    ${online() ? `<a href="${href('leaderboard', { from:'daily' })}">${icon('trophy')}${names.leaderboard}</a>` : ''}
  </p>`);
  nextDaily($('#countdown'), () => {
    $('#daily-next').innerHTML = `<a href="${gameLink(dateKey())}">${t('Speel de nieuwe Daily', 'Play the new Daily')}${icon('arrow')}</a>`;
  });
}

// Het speelbord: vraag voor vraag, de som kloppend maken, één kans.
export async function play(key, puzzle) {
  const track = event => {
    window.nettoTrack?.('daily_' + event, { mode:key === dateKey() ? 'daily' : 'archive', once:key });
  };
  const label = 'Daily · ' + dateText(key);
  const saved = read('result.daily.' + key);
  const draftKey = 'draft.daily.' + key;
  const max = limit(puzzle);
  const body = document.body;
  const from = params.get('from');
  setup(label, ['stats', 'leaderboard'].includes(from) ? href(from) : from === 'calendar' ? href('calendar', { month:key.slice(0,7) }) : href());
  const options = settings();
  const active = saved || read(draftKey);
  const values = [0, 1, 2].map(i => valid(active?.guesses?.[i], max) ? active.guesses[i] : 0);
  let at = [0, 1, 2].includes(active?.at) ? active.at : 0;
  let phase, when, tiles = [], current, auto;
  let scene, illustrate = makeArt(puzzle);
  const items = puzzle.items, truth = items.map(it => it.truth);
  const input = i => tiles[i].querySelector('input');
  const updatePhase = p => { phase = body.dataset.phase = p; when = performance.now(); };
  const save = () => {
    if (phase === 'play') write(draftKey, { guesses:values, at });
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
    if (scene) scene.look(items[at], values[at]);
    else illustrate(items[at]);
  }
  function highlight(i) {
    at = i;
    tiles.forEach((c, k) => c.classList.toggle('on', k === i));
  }
  function pick(i, focus = false) {
    const changed = i !== at;
    highlight(i);
    const question = items[i].q;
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
      field.addEventListener('input', () => {
        if (phase !== 'play') return;
        const digits = field.value.replace(/[,\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\..*$/, '').replace(/\D/g, '').replace(/^0+/, '');
        const s = digits.slice(0, String(max).length);
        if (field.value !== s) field.value = s;
        values[i] = Number(s) || 0;
        number(i, values[i], true);
        paint();
        if (s !== digits) say(tr('Up to #', fmt(max)));
        save();
      });
      field.addEventListener('keydown', e => {
        if (!['Enter', '='].includes(e.key) || e.isComposing) return;
        e.preventDefault();
        if (e.key === '=') makeFit(i);
        // Enter verandert nooit je eigen getal.
        else if (!e.repeat && !$('#go').disabled && !(values.every(Boolean) && !fits(puzzle, values))) $('#go').click();
      });
      tile.addEventListener('click', e => {
        if (phase === 'done') return facts(i);
        if (phase === 'play' && e.target !== field) field.focus({ preventScroll:true });
      });
      tile.addEventListener('keydown', e => {
        if (phase === 'done' && ['Enter',' '].includes(e.key)) { e.preventDefault(); facts(i); }
      });
    });
  }
  // De =-toets en de knop: dit vakje krijgt het getal waarmee de som klopt. Bestaat dat getal niet, dan verandert er niets.
  function makeFit(i) {
    const n = target(puzzle, values, i);
    if (phase !== 'play' || !valid(n, max)) return;
    values[i] = n;
    number(i, n);
    paint();
    save();
  }
  function paint() {
    if (phase !== 'play') return;
    look();
    const filled = values.every(Boolean), ok = filled && fits(puzzle, values);
    const rest = values.some((x, i) => i !== at && !x);
    $('#sum').className = ok ? 'fit' : filled ? 'bad' : '';
    say(!filled ? '' : tr(ok ? 'The sum fits' : 'The sum does not fit'));
    if (!filled) {
      if (rest) go(tr('Next'), true, values[at] ? '' : 'soft');
      else go(tr('Type a number'), false);
    } else if (!ok) go(tr('Make the sum fit'), valid(target(puzzle, values, at), max), 'soft');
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
      number(i, x);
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
      makeFit(at);
      when = performance.now() + 500; // een dubbele tik levert niet meteen in
    }
  }

  function submit() {
    if (phase !== 'play' || !fits(puzzle, values)) return;
    // Leg de ene kans vast vóór de animatie, ook als iemand het venster meteen sluit.
    const result = { id:puzzle.id, score:score(values, truth), guesses:values.slice() };
    if (read('result.daily.' + key)) { location.reload(); return; }
    record('daily', key, result);
    track('finish');
    reveal(result, false);
  }
  // Eerst de Daily van een dag eerder, als die nog open staat. Anders de kalender.
  const before = shiftDay(key, -1);
  const open = before >= firstDay && !read('result.daily.' + before);
  const onward = () => open ? gameLink(before, { from }) : href('calendar', { month:key.slice(0,7) });

  function reveal(result, instant) {
    updatePhase('reveal');
    document.activeElement?.blur();
    $('#sum').className = '';
    go(tr('Skip'), true, 'soft');
    say(tr('The real answers'));
    tiles.forEach((c, i) => {
      fix(i, null);
      c.querySelector('.lab span').textContent = tr('you: #', fmt(values[i]));
    });
    current = {
      result, others:compare(key, result), items, op:puzzle.op, guesses:values.slice(), truth, say, done:finish,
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
  function facts(i) {
    // Nog niets gekozen: alle drie even groot in beeld. Nog eens tikken zet dat terug.
    const all = i < 0 || Boolean(scene?.together) && tiles[i].getAttribute('aria-pressed') === 'true';
    highlight(Math.max(0, i));
    tiles.forEach((tile, k) => {
      // Op een telefoon of lage laptop past één uitleg tegelijk, dus daar is altijd te zien bij welk getal die hoort.
      tile.classList.toggle('on', k === at && (!all || !matchMedia('(min-width:860px) and (min-height:880px)').matches));
      tile.setAttribute('aria-pressed', k === i && !all);
    });
    if (!scene) look();
    else scene.together?.(current, all ? -1 : i);
    const html = items.map((it, k) => {
      const fact = it.src ? it.fact?.replace(/\s*\((Wikipedia|Guinness World Records|[\w-]+(\.[\w-]+)+)\)\s*$/, '') : it.fact; // de bron staat er al als link achter
      const value = fmt(it.truth);
      const what = it.is ? value + ' ' + it.is + '.' : it.fact && !it.lab ? it.q
        : (sameUnit(it) ? '' : it.name + ' · ') + value + (it.lab ? ' ' + it.lab : '') + '.';
      const source = it.src ? ` <a href="${esc(it.src)}" target="_blank" rel="noopener noreferrer">${tr('Source')}</a>` : '';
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
    const { result, guesses } = current, friend = challenge(key);
    const praise = result.score === 100 ? t('Perfect', 'Perfect') : result.score >= 90 ? t('Bijna perfect', 'Nearly perfect')
      : result.score >= 80 ? t('Heel dichtbij', 'Very close') : result.score >= 60 ? t('Goed geschat', 'Good guess')
        : result.score >= 40 ? t('Niet gek', 'Not bad') : t('Dat was een lastige', 'That was a tough one');
    const summary = tr('# out of 100', result.score);
    $('#say').innerHTML = `<b aria-label="${summary}"><i>${result.score}</i>${result.score < 100 ? '<small> / 100</small>' : ''}</b>
      <span class="praise">${friend ? t(`Jij ${result.score}, je vriend ${friend}`, `You ${result.score}, your friend ${friend}`) : praise}</span>`;
    if (current.fresh) countUp($('#say i'), result.score);
    body.classList.toggle('fresh', Boolean(current.fresh));
    showDailyProgress();
    tiles.forEach((tile, i) => {
      fix(i, truth[i]);
      tile.insertAdjacentHTML('afterbegin', `<b class="answer-name">${esc(items[i].name)}</b>`);
      tile.querySelector('.lab').textContent = tr('you: #', guesses[i] ? fmt(guesses[i]) : '–');
      const error = guesses[i] ? difference(guesses[i], truth[i]) : '';
      if (error) tile.querySelector('.lab').insertAdjacentHTML('beforebegin', gauge(guesses[i], truth[i])
        + `<strong class="difference${guesses[i] === truth[i] ? ' exact' : ''}">${error}</strong>`);
      tile.tabIndex = 0;
      tile.setAttribute('role','button');
      tile.setAttribute('aria-label', [items[i].q, fmt(truth[i]), tr('you: #', fmt(guesses[i])), error].filter(Boolean).join(' · '));
    });
    document.querySelectorAll('#ask button').forEach(button => { button.hidden = true; });
    const cp = $('#copy');
    cp.hidden = false;
    cp.textContent = t('Daag een vriend uit', 'Challenge a friend');
    // Wie de uitslag van een ander ziet, moet meteen weten wat het is en waar het staat.
    const site = new URL('./', document.baseURI);
    const link = site + (result.score ? `?vs=${result.score}.${key}` : `?daily=${key}`);
    cp.onclick = () => share(cp, [`Netto · ${label} · ${summary}`, squares(guesses, truth),
      t('Schat drie getallen die samen één som vormen.', 'Guess three numbers that make one sum.'), link].join('\n'));
    facts(-1);
    go(!open ? t('Mijn Daily’s', 'My Dailies') : key === dateKey() ? t('Speel die van gisteren', 'Play yesterday’s')
      : t('Speel ', 'Play ') + dateText(before, { day:'numeric', month:'short' }), true, 'soft');
    current.others.then(data => { if (data) showOthers(data, result.score); });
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
    if (options.calculator) calculator();
    pick(at, matchMedia('(hover:hover)').matches);
    track('start');
  }
  // De vraag is meteen speelbaar. Alleen het beeld wacht op de 3D-modellen.
  if (!options.worlds) return;
  const canvas = $('#c'), view = $('#view');
  view.onclick = e => {
    if (phase === 'done' && scene?.partAt) facts(scene.partAt(e.clientX));
  };
  view.classList.add('loading');
  const fallback = () => {
    if (!canvas.isConnected) return;
    scene = null;
    illustrate = makeArt(puzzle);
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
