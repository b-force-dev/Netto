import { $, seeResult, setupPage, title, href, names, icon, params, dateText, nextDaily, esc } from './ui.js';
import { fmt, t } from './taal.js';
import { dateKey, asDate, firstDay, isDate, near, shiftDay, valid } from './rules.js';
import { read, results, settings, dailyStreak, dailyDays } from './store.js';
import { gameLink, graph } from './game.js';
import { glow, poster, setColour } from './home.js';
import { amount } from './invite.js';
import { covers, loadScenes, photoOf, picture, puzzleOf } from './catalog.js';
import { worldColours } from './puzzles.js';

const figures = data => `<dl class="figures">${data.map(([label, value]) =>
  `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;

// Wie van een uitslag komt die net binnen is, ziet dat beeld in de kalender landen.
function justPlayed(completed) {
  if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate' || !document.referrer.startsWith(location.origin)) return '';
  const from = new URL(document.referrer).searchParams, day = from.has('daily') ? from.get('daily') || dateKey() : '';
  return Date.now() - completed.get(day)?.when < 600000 ? day : '';
}

// De kalender is een verzameling: elke gespeelde dag laat zijn beeld van het startscherm zien.
function calendar(page) {
  const today = dateKey(), month = today.slice(0,7);
  const completed = new Map(results('daily').filter(r => isDate(r.key)).map(r => [r.key, r]));
  const playedOnTime = new Set(dailyDays());
  const { current, best } = dailyStreak();
  const earliest = [...completed.keys(), firstDay].sort()[0];
  const asked = params.get('month');
  let visible = isDate(asked + '-01') && asked <= month && asked >= earliest.slice(0,7) ? asked : month;
  let arriving = justPlayed(completed);
  const score = completed.get(today)?.score;
  const done = score != null;
  // Is die van vandaag klaar, dan staat de laatste Daily klaar die je nog niet speelde.
  let open = today;
  if (done) for (let day = shiftDay(today,-1); day >= firstDay; day = shiftDay(day,-1)) if (!completed.has(day)) { open = day; break; }
  const missed = open !== today, started = (missed || !done) && read('draft.daily.' + open);
  const days = Math.max(completed.size, Math.round((asDate(today) - asDate(firstDay))/864e5) + 1);
  page.innerHTML = `<div class="stage calendar">
      <section class="lead">
        <p class="date">${dateText(today,{weekday:'long',month:'long',day:'numeric'})}</p>
        <h1>${t('Kalender','Calendar')}</h1>
        ${completed.size ? '' : `<p class="hint">${t('Elke Daily die je speelt, geeft je zijn beeld.','Every Daily you play adds its picture.')}</p>`}
        <a class="play" href="${gameLink(open,{from:'calendar'})}">${missed
          ? icon('play') + t('Speel ','Play ') + dateText(open,{month:'long',day:'numeric'}) : done
          ? seeResult(score)
          : icon('play') + (started ? t('Speel verder','Continue') : t('Speel de Daily','Play the Daily'))}</a>
        <p class="wait" ${done ? '' : 'hidden'}>${missed ? `${t('Vandaag','Today')} <b>${score}/100</b><i></i>` : ''}${t('Volgende Daily over','Next Daily in')} <span id="countdown" role="timer"></span></p>
        ${completed.size ? figures([[t('Verzameld','Collected'),`${completed.size}<small> ${t('van','of')} ${days}</small>`],[t('Op rij','Day streak'),(current ? icon('flame') : '') + current],
          [t('Langste reeks','Best streak'),Math.max(best,current)]]) : ''}
      </section>
      <section class="month">
        <div class="month-top">
          <h2 id="month-title" aria-live="polite"></h2>
          <button id="prev" aria-label="${t('Vorige maand','Previous month')}">${icon('prev')}</button>
          <button id="next" aria-label="${t('Volgende maand','Next month')}">${icon('next')}</button>
        </div>
        <div class="weekdays" aria-hidden="true">${Array.from({length:7},(_,i) =>
          `<span>${dateText(shiftDay('2026-01-05',i),{weekday:'short'})}</span>`).join('')}</div>
        <div class="dates" id="dates"></div>
        <div class="peek" id="peek" aria-hidden="true" hidden></div>
      </section>
    </div>`;
  glow(puzzleOf(open));
  const dates = $('#dates'), peek = $('#peek');
  // Het beeld en de vraag van een gespeelde dag. Zonder uitslag blijft de dag dicht.
  function cover(key) {
    const result = completed.get(key), puzzle = result && puzzleOf(key), i = covers[puzzle?.id];
    return puzzle && puzzle.id === result.id && i != null ? { src:picture(puzzle.id,i), q:puzzle.items[i].q } : null;
  }
  function move(delta) {
    const d = asDate(visible + '-01');
    d.setMonth(d.getMonth() + delta);
    visible = dateKey(d).slice(0,7);
    history.replaceState(null,'',href('calendar',{ month:visible }));
    render();
    if (document.activeElement?.disabled) $(delta < 0 ? '#next' : '#prev').focus();
  }
  function render() {
    const start = visible + '-01', d = asDate(start);
    const end = new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    $('#month-title').textContent = dateText(start,{month:'long',year:'numeric'});
    $('#prev').disabled = visible <= earliest.slice(0,7);
    $('#next').disabled = visible >= month;
    const days = [];
    const offset = (d.getDay()+6)%7;
    for (let i=0; i<offset; i++) days.push('<span></span>');
    for (let n=1; n<=end; n++) {
      const key = shiftDay(start,n-1), result = completed.get(key);
      if (key > today || (key < firstDay && !result)) {
        days.push(`<span class="inactive"><b>${n}</b></span>`);
        continue;
      }
      const label = dateText(key) + ' · ' + (result ? result.score + '/100 · ' + (playedOnTime.has(key) ? t('op de dag zelf','on the day') : t('ingehaald','played late')) : t('nog niet gespeeld','not played yet'));
      const image = cover(key);
      days.push(`<a href="${gameLink(key,{from:'calendar'})}" aria-label="${label}" data-day="${key}"
        class="${result ? 'got' : ''}${key === arriving ? ' arriving' : ''}" ${key===today?'aria-current="date"':''}>${
        image ? `<img src="${image.src}" alt="" width="390" height="520" loading="lazy" decoding="async">` : icon(result ? 'check' : 'play')}<b>${n}</b>${result && !playedOnTime.has(key) ? `<i class="late">${icon('clock')}</i>` : ''}</a>`);
    }
    arriving = '';
    hide();
    dates.style.setProperty('--weeks', Math.max(5,Math.ceil((offset+end)/7)));
    dates.innerHTML = days.join('');
  }
  // Ontbreekt een beeld, dan krijgt de dag een vinkje.
  dates.addEventListener('error', e => { if (e.target.matches('img')) e.target.outerHTML = icon('check'); }, true);

  // Met de muis of het toetsenbord: het beeld groter, met de score en de vraag van die dag.
  let wait;
  function hide() { clearTimeout(wait); peek.hidden = true; }
  function show(day) {
    const image = cover(day.dataset.day), result = completed.get(day.dataset.day);
    if (!image || !day.querySelector('img')) return hide();
    peek.innerHTML = `<img src="${image.src}" alt="" width="390" height="520"><div><strong>${result.score}<small>/100</small></strong>${
      `<small>${playedOnTime.has(day.dataset.day) ? t('Op de dag zelf','On the day') : t('Ingehaald','Played late')}</small>`}<p>${image.q}</p></div>`;
    peek.hidden = false;
    const box = peek.offsetParent.getBoundingClientRect(), at = day.getBoundingClientRect();
    const place = (middle, size, low, high) => Math.max(low, Math.min(high - size, middle - size/2));
    const x = place(at.left + at.width/2, peek.offsetWidth, 12, document.documentElement.clientWidth - 12);
    const y = place(at.top + at.height/2, peek.offsetHeight, Math.max(12, box.top), innerHeight - 12);
    peek.style.left = x - box.left + 'px';
    peek.style.top = y - box.top + 'px';
    peek.style.transformOrigin = `${at.left + at.width/2 - x}px ${at.top + at.height/2 - y}px`;
  }
  dates.onpointerover = e => {
    const day = e.pointerType === 'mouse' && e.target.closest('a');
    if (!day || day.contains(e.relatedTarget)) return;
    clearTimeout(wait);
    wait = setTimeout(show, peek.hidden ? 220 : 60, day);
  };
  dates.onpointerleave = hide;
  dates.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) show(e.target); });
  dates.addEventListener('focusout', hide);
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  addEventListener('scroll', () => { if (!dates.querySelector(':focus-visible')) hide(); }, { passive:true });
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  render();
  nextDaily($('#countdown'), () => location.reload());
}

// Alle gokken van de gespeelde dagen, van dichtbij naar ver ernaast. De wildste gok is het grappigst, dus die staat groot in beeld.
// De puzzel van vandaag telt pas mee als hij gespeeld is: hij kan een eerdere Daily zijn, en dan zou het antwoord hier staan.
function guesses(data) {
  const today = dateKey(), open = data.some(r => r.key === today) ? 0 : puzzleOf(today)?.id;
  return data.filter(r => r.id !== open && r.guesses?.length === 3 && r.guesses.every(n => valid(n, 999999999))).flatMap(r => {
    const puzzle = puzzleOf(r.key);
    return puzzle?.id === r.id ? puzzle.items.map((item, i) => ({ item, i, day:r.key, puzzle, guess:r.guesses[i], ratio:near(r.guesses[i], item.truth) })) : [];
  }).sort((a, b) => b.ratio - a.ratio || b.item.truth - a.item.truth); // bij gelijk spel telt het grootste getal: dat was knapper
}
const said = ({ item, guess, ratio }) => ratio === 1 ? [t(`Jij zei ${fmt(guess)}.`, `You said ${fmt(guess)}.`), t('Precies goed.', 'Exactly right.')]
  : [t(`Jij zei ${fmt(guess)}.`, `You said ${fmt(guess)}.`), t(`Het antwoord is ${esc(amount(item, item.truth))}.`, `The answer is ${esc(amount(item, item.truth))}.`)];

// Gok je te laag of te hoog? Negen balken, van ver te laag naar ver te hoog. Het midden is alleen voor precies goed.
function aim(all) {
  const bars = Array(9).fill(0), low = all.filter(g => g.guess < g.item.truth).length, high = all.filter(g => g.guess > g.item.truth).length;
  for (const { guess, item } of all) {
    const off = Math.log2(guess / item.truth), step = [0, .25, .7, 1.5].filter(edge => Math.abs(off) > edge).length;
    bars[4 + Math.sign(off) * step]++;
  }
  const most = Math.max(...bars);
  const exact = all.length - low - high;
  const says = [t(`${low} te laag`, `${low} too low`), exact && t(`${exact} precies goed`, `${exact} exactly right`), t(`${high} te hoog`, `${high} too high`)].filter(Boolean).join(', ');
  return `<section class="panel distribution aim"><h2>${t('Te laag of te hoog?', 'Too low or too high?')}</h2><p>${says}</p>
    <span class="graph" aria-hidden="true">${bars.map((n, i) => `<i ${i === 4 ? 'class="me"' : ''} style="--n:${n / most}"></i>`).join('')}</span>
    <span class="scale" aria-hidden="true"><span>${t('Te laag', 'Too low')}</span><span>${t('Precies goed', 'Exactly right')}</span><span>${t('Te hoog', 'Too high')}</span></span></section>`;
}

// Het beeld van de vraag met de gok van de speler erin. Zonder 3D staat er de gewone foto.
async function showGuess(box, { item, i, puzzle, guess }) {
  const canvas = box.querySelector('canvas');
  const photo = () => {
    box.classList.remove('ready');
    if (canvas.isConnected) canvas.replaceWith(Object.assign(new Image(), { src:photoOf(puzzle.id, i), alt:'' }));
  };
  const colour = world => { box.dataset.world = world; }; // alleen het vlak; de pagina houdt de kleur van het veld
  colour(item.palette || worldColours[item.world]);
  if (!settings().worlds) return photo();
  canvas.addEventListener('webglcontextlost', photo, { once:true });
  try {
    const scene = (await loadScenes(puzzle))(canvas, colour);
    await scene.look(item, guess);
    // Uit beeld gescrold staat het beeld stil.
    new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) delete canvas.dataset.away; else canvas.dataset.away = 1; }).observe(canvas);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready')));
  } catch { photo(); }
}

function statistics(page) {
  const data = results('daily'), all = guesses(data);
  const count = data.length;
  const figureList = [
    [t('Gespeeld','Played'),count],
    count > 1 && [t('Gemiddeld','Average'),count ? Math.round(data.reduce((sum,r) => sum+r.score,0)/count) : 0],
    count > 1 && [t('Beste score','Best score'),Math.max(...data.map(r => r.score))],
    [t('Precies goed','Exactly right'),all.filter(g => g.ratio === 1).length],
  ].filter(Boolean);
  // Dezelfde grafiek als na een Daily, maar dan met al je eigen scores.
  const bands = Array(10).fill(0);
  for (const { score } of data) bands[Math.min(9,Math.floor(score/10))]++;
  const history = [...data].sort((a,b) => b.key.localeCompare(a.key)).map(r => `<a href="${gameLink(r.key,{from:'stats'})}"><span>${dateText(r.key,{day:'numeric',month:'long',year:'numeric'})}</span>
    <strong>${r.score}/100</strong>${icon('next')}</a>`).join('');
  const wild = all.at(-1), close = all[0], perfect = wild?.ratio === 1;
  const link = guess => gameLink(guess.day,{from:'stats'});
  page.innerHTML = !count ? `<section class="intro-day none"><h1>${names.stats}</h1><p>${t('Nog geen uitslagen.','No results yet.')}</p>
       <a class="play" href="${gameLink(dateKey(),{from:'stats'})}">${icon('play')}${read('draft.daily.' + dateKey()) ? t('Speel verder','Continue') : t('Speel de Daily','Play the Daily')}</a></section>`
    : title(names.stats) + (wild ? `<section class="panel wild"><div class="view" aria-hidden="true"><canvas></canvas><div id="labels"></div></div>
       <div><h2>${perfect ? t('Je beste gok','Your best guess') : t('Je wildste gok','Your wildest guess')}</h2>
       <p>${esc(wild.item.q)}</p>
       <dl><div><dt>${t('Jij zei','You said')}</dt><dd>${fmt(wild.guess)}</dd></div><div><dt>${t('Antwoord','Answer')}</dt><dd>${esc(amount(wild.item, wild.item.truth))}</dd></div></dl>
       <a class="cover" href="${link(wild)}" aria-label="${dateText(wild.day,{day:'numeric',month:'long',year:'numeric'})}"></a></div></section>` : '') +
     figures(figureList) + `<div class="split stats-body">
       ${count > 2 ? `<section class="panel distribution"><h2>${t('Scores','Scores')}</h2>${graph(bands,data[0]?.score,t('Hoe vaak je elke score haalde','How often you got each score'),t('Laatste','Latest'))}</section>` : ''}
       ${count > 2 && all.length > 5 ? aim(all) : ''}
       <section class="panel history"><h2>${t('Uitslagen','Results')}</h2><div>${history}</div>
         ${count > 5 ? `<button class="subtle" id="all-results">${t('Toon alles','Show all')}${icon('down')}</button>` : ''}</section>
       ${wild && !perfect ? `<section class="panel guess"><h2>${t('Dichtstbij','Your closest guess')}</h2><a href="${link(close)}"><img src="${photoOf(close.puzzle.id, close.i)}" alt="" loading="lazy" decoding="async">
         <span>${esc(close.item.q)}<small>${said(close).join(' ')}</small></span></a></section>` : ''}
     </div>`;
  if (wild) showGuess($('.view'), wild);
  poster('stats'); // de schietschijf: bijna alles net ernaast
  setColour('field');
  if ($('#all-results')) $('#all-results').onclick = e => {
    const list = $('.history');
    list.classList.add('all');
    e.currentTarget.remove();
    list.querySelector('a:nth-child(6)').focus({ preventScroll:true });
  };
}

export function showProgress(page) {
  const el = setupPage(page);
  if (page === 'calendar') calendar(el);
  else statistics(el);
}
