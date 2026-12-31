import { $, setupPage, title, href, names, icon, params, dateText, nextDaily } from './ui.js';
import { t } from './taal.js';
import { dateKey, asDate, firstDay, isDate, near, shiftDay } from './rules.js';
import { read, results, dailyStreak, dailyDays } from './store.js';
import { gameLink } from './game.js';
import { puzzleOf } from './catalog.js';
import { fmt } from './taal.js';
import { dayRow, pastDays, photoRow } from './photos.js';

const figures = data => `<dl class="figures">${data.map(([label, value]) =>
  `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;

function calendar(page) {
  const today = dateKey(), month = today.slice(0,7);
  const completed = new Map(results('daily').map(r => [r.key, r]));
  const playedOnTime = new Set(dailyDays());
  const { current, best } = dailyStreak();
  const earliest = [...completed.keys(), firstDay].sort()[0];
  const asked = params.get('month');
  let visible = isDate(asked + '-01') && asked <= month && asked >= earliest.slice(0,7) ? asked : month;
  const score = completed.get(today)?.score;
  const done = score != null, started = !done && read('draft.daily.' + today);
  const missed = pastDays(7).find(day => day.score == null);
  page.innerHTML = `<div class="stage calendar">
      <section class="lead">
        <p class="date">${dateText(today,{weekday:'long',month:'long',day:'numeric'})}</p>
        <h1>${t('Kalender','Calendar')}</h1>
        <a class="play" href="${gameLink(today,{from:'calendar'})}">${done
          ? icon('check') + t('Uitslag','Result') + '<b>' + score + '/100</b>'
          : icon('play') + (started ? t('Speel verder','Continue') : t('Speel de Daily','Play the Daily'))}</a>
        <p class="wait" ${done ? '' : 'hidden'}>${t('Volgende Daily over','Next Daily in')} <span id="countdown" role="timer"></span></p>
        ${best ? figures([[t('Op rij','Day streak'),current],[t('Langste reeks','Best streak'),best]]) : ''}
        ${missed ? `<div class="missed"><h2>${t('Nog te spelen','Still to play')}</h2>${dayRow(missed,'calendar')}</div>` : ''}
      </section>
      <section class="panel month">
        <div class="month-top">
          <button id="prev" aria-label="${t('Vorige maand','Previous month')}">${icon('prev')}</button>
          <h2 id="month-title" aria-live="polite"></h2>
          <button id="next" aria-label="${t('Volgende maand','Next month')}">${icon('next')}</button>
        </div>
        <div class="weekdays" aria-hidden="true">${Array.from({length:7},(_,i) =>
          `<span>${dateText(shiftDay('2026-01-05',i),{weekday:'short'})}</span>`).join('')}</div>
        <div class="dates" id="dates"></div>
        <div class="legend"><span class="on-time">${t('Op de dag zelf, telt voor je reeks','On the day, counts towards your streak')}</span>
          <span class="late">${t('Ingehaald','Played late')}</span><span>${t('Te spelen','To play')}</span></div>
      </section>
    </div>`;
  function move(delta) {
    const d = asDate(visible + '-01');
    d.setMonth(d.getMonth() + delta);
    visible = dateKey(d).slice(0,7);
    history.replaceState(null,'',href('calendar',{ month:visible }));
    render();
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
      const played = playedOnTime.has(key);
      if (key > today || (key < firstDay && !result)) {
        days.push(`<span class="inactive">${n}</span>`);
        continue;
      }
      const label = dateText(key) + (result ? ' · ' + result.score + '/100 · ' + (played ? t('op de dag zelf','on the day') : t('ingehaald','played late')) : '');
      // Dagen op rij lopen als één band door binnen de week.
      const linked = played && n > 1 && (offset+n-1)%7 && playedOnTime.has(shiftDay(key,-1));
      const state = played ? 'on-time' + (linked ? ' linked' : '') : result ? 'late' : '';
      days.push(`<a href="${gameLink(key,{from:'calendar'})}" aria-label="${label}" title="${label}"
        class="${state}" ${key===today?'aria-current="date"':''}>${n}</a>`);
    }
    $('#dates').innerHTML = days.join('');
  }
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  render();
  nextDaily($('#countdown'), () => location.reload());
}

// De gok die er het dichtst bij zat en die er het verst naast zat, over alle gespeelde dagen.
function guesses(data) {
  const all = data.filter(r => r.guesses?.length === 3).flatMap(r => {
    const puzzle = puzzleOf(r.key);
    return puzzle?.id === r.id ? puzzle.items.map((item, i) => ({ item, i, day:r.key, id:r.id, guess:r.guesses[i], ratio:near(r.guesses[i], item.truth) })) : [];
  }).sort((a, b) => b.ratio - a.ratio);
  const card = (heading, { item, i, day, id, guess, ratio }) => `<section class="panel guess"><h2>${heading}</h2>${photoRow(id, i,
    `${item.q}<small>${ratio === 1 ? t(`Precies goed: ${fmt(guess)}`, `Spot on: ${fmt(guess)}`)
      : t(`Jij zei ${fmt(guess)}. Het antwoord is ${fmt(item.truth)}.`, `You said ${fmt(guess)}. The answer is ${fmt(item.truth)}.`)}</small>`, icon('next'), gameLink(day, { from:'stats' }))}</section>`;
  const last = all.at(-1);
  return all.length && last.ratio < 1 ? `<div class="split">${card(t('Dichtstbij', 'Closest guess'), all[0])}${card(t('Verst ernaast', 'Furthest off'), last)}</div>` : '';
}

function statistics(page) {
  const data = results('daily');
  const count = data.length;
  const figureList = [
    [t('Gespeeld','Played'),count],
    [t('Gemiddeld','Average'),count ? Math.round(data.reduce((sum,r) => sum+r.score,0)/count) : 0],
    [t('Precies goed','Perfect'),data.filter(r => r.score === 100).length],
    [t('Beste score','Best score'),Math.max(...data.map(r => r.score))],
  ];
  const bands = [[0,19],[20,39],[40,59],[60,79],[80,99],[100,100]].map(([from,to]) =>
    [from === to ? from : from+'–'+to, data.filter(r => r.score >= from && r.score <= to).length]);
  const most = Math.max(...bands.map(([,n]) => n));
  const distribution = bands.map(([label,n]) =>
    `<li><i style="height:${most ? 100*n/most : 0}%"><b>${n || ''}</b></i><span>${label}</span></li>`).join('');
  const history = [...data].sort((a,b) => b.key.localeCompare(a.key)).map(r => `<a href="${gameLink(r.key,{from:'stats'})}"><span>${dateText(r.key,{day:'numeric',month:'long',year:'numeric'})}</span>
    <strong>${r.score}/100</strong>${icon('next')}</a>`).join('');
  const missed = count ? [] : pastDays(4);
  page.innerHTML = title(names.stats) +
    (count ? figures(figureList) + `<div class="split stats-body">
       <section class="panel distribution"><h2>${t('Scores','Scores')}</h2><ol>${distribution}</ol></section>
       <section class="panel history"><h2>${t('Uitslagen','Results')}</h2><div>${history}</div>
         ${count > 5 ? `<button class="subtle" id="all-results">${t('Toon alles','Show all')}${icon('down')}</button>` : ''}</section>
     </div>` + guesses(data) :
     `<div class="sides"><section class="nothing"><h2>${t('Nog geen uitslagen','No results yet')}</h2>
       <a class="play" href="${gameLink(dateKey(),{from:'stats'})}">${icon('play')}${read('draft.daily.' + dateKey()) ? t('Speel verder','Continue') : t('Speel de Daily','Play the Daily')}</a></section>
       ${missed.length ? `<section class="panel"><h2>${t('Eerdere Daily’s','Earlier Dailies')}</h2>${missed.map(day => dayRow(day,'stats')).join('')}</section>` : ''}</div>`);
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
