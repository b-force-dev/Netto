import { $, setupPage, title, action, href, names, icon, params, dateText, clock, copy } from './ui.js';
import { LOCALE, t, fmt } from './taal.js';
import { dateKey, asDate, isDate, shiftDay, dailyId } from './rules.js';
import { results, dailyStreak, dailyDays } from './store.js';
import { gameLink } from './game.js';
import { library, byNumber } from './catalog.js';
import { equationArt } from './library.js';

function tiles(data) {
  return `<div class="numbers">${data.map(([label, value, glyph]) =>
    `<div><span>${glyph ? icon(glyph) : ''}${label}</span><b>${value}</b></div>`).join('')}</div>`;
}
function nextDaily(today) {
  const update = () => {
    if (dateKey() !== today) { location.reload(); return; }
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const seconds = Math.ceil((next - now) / 1000);
    $('#countdown').textContent = String(Math.floor(seconds / 3600)).padStart(2,'0') + ':' + clock(seconds % 3600);
  };
  update();
  setInterval(update, 1000);
}

function calendar(page) {
  const today = dateKey(), month = today.slice(0,7);
  const completed = new Map(results('daily').map(r => [r.key, r]));
  const playedOnTime = new Set(dailyDays());
  const { current, best } = dailyStreak();
  const earliest = [...completed.keys(), shiftDay(today, -library.length + 1)].sort()[0];
  const asked = params.get('month');
  let visible = isDate(asked + '-01') && asked <= month && asked >= earliest.slice(0,7) ? asked : month;
  const daily = byNumber(library, dailyId(today));
  const score = completed.get(today)?.score;
  page.innerHTML = title(names.calendar, action(href('stats'),names.stats,'stats','quiet')) +
    `<div class="split calendar-wrap">
      <section class="panel month">
        <div class="month-top">
          <button id="prev" aria-label="${t('Vorige maand','Previous month')}">${icon('prev')}</button>
          <h2 id="month-title" aria-live="polite"></h2>
          <button id="next" aria-label="${t('Volgende maand','Next month')}">${icon('next')}</button>
        </div>
        <div class="dates" id="dates"></div>
        <div class="legend"><span>${icon('flame')}${t('Op de dag zelf','On the day')}</span>
          <span>${icon('check')}${t('Ingehaald','Caught up')}</span></div>
      </section>
      <aside class="column">
        ${tiles([[t('Op rij','Day streak'), current,'flame'],[t('Langste reeks','Best streak'),best,'trophy']])}
        <section class="panel today">
          <h2>${t('Vandaag','Today')} <span>· ${dateText(today)}</span></h2>
          ${equationArt(daily)}
          ${action(gameLink('daily',today,{from:'calendar'}), score == null ? t('Speel de Daily','Play today’s Daily') : t('Uitslag','Result') + ' · ' + score + '/100',score == null ? 'play' : 'arrow')}
          <p>${t('Volgende Daily over','Next Daily in')} <span id="countdown" role="timer"></span></p>
        </section>
      </aside>
    </div>
    <p class="note">${t('Je kunt de laatste 18 Daily’s spelen. Alleen een Daily die je op de dag zelf afmaakt telt voor je reeks.', 'Play the last 18 Dailies. Only a Daily finished on its own day counts towards your streak.')}</p>`;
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
    const days = Array.from({length:7},(_,i) =>
      `<span class="weekday">${dateText(shiftDay('2026-01-05',i),{weekday:'short'})}</span>`);
    const offset = (d.getDay()+6)%7;
    for (let i=0; i<offset; i++) days.push('<span></span>');
    for (let n=1; n<=end; n++) {
      const key = shiftDay(start,n-1), result = completed.get(key);
      const played = playedOnTime.has(key);
      if (key > today || (key < shiftDay(today,1-library.length) && !result)) {
        days.push(`<span class="inactive">${n}</span>`);
        continue;
      }
      const label = dateText(key) + (result ? ' · ' + result.score + '/100' : '');
      days.push(`<a href="${gameLink('daily',key,{from:'calendar'})}" aria-label="${label}" title="${label}"
        class="${result ? 'completed' : ''}" ${key===today?'aria-current="date"':''}>${n}${result ? icon(played ? 'flame':'check') : ''}</a>`);
    }
    $('#dates').innerHTML = days.join('');
  }
  $('#prev').onclick = () => move(-1);
  $('#next').onclick = () => move(1);
  render();
  nextDaily(today);
}

function statistics(page) {
  const modes = ['daily','library','connection','chain','race'];
  const mode = modes.includes(params.get('mode')) ? params.get('mode') : 'daily';
  const data = results(mode);
  const count = data.length, daily = mode === 'daily', race = mode === 'race';
  const exact = data.filter(r => r.score === 100).length;
  const average = count ? Math.round(data.reduce((sum,r) => sum+r.score,0)/count) : '–';
  const peak = count ? Math.max(...data.map(r=>r.score)) : '–';
  const { current, best } = dailyStreak();
  const goal = daily ? gameLink('daily',dateKey(),{from:'stats'}) : href(mode);
  const grouped = race ? [
    [t('Races','Races'),count],
    [t('Punten','Points'), data.reduce((s,r)=>s+r.points,0)],
    [t('Puzzels','Puzzles'), data.reduce((s,r)=>s+r.entries.length,0)],
    [t('Beste reeks','Best run'), count ? Math.max(...data.map(r=>r.streak)) : '–'],
  ] : [
    [t('Gespeeld','Played'),count],
    [t('Gemiddeld','Average'),average],
    [mode === 'connection' ? t('Gevonden','Found') : t('Precies goed','Perfect'),mode === 'connection' ? data.filter(r=>r.found).length : exact],
    [t('Beste score','Best score'),peak],
  ];
  const bands = [[100,100],[80,99],[60,79],[40,59],[20,39],[0,19]];
  const distribution = bands.map(([a,b]) => {
    const n = data.filter(r => r.score >= a && r.score <= b).length;
    return `<div class="bar"><span>${a===b ? a : a+'–'+b}</span><div><i style="width:${100*n/count}%"></i></div><b>${n}</b></div>`;
  }).join('');
  const history = data.map(r => {
    const name = daily ? dateText(r.key,{day:'numeric', month:'short',year:'numeric'}) : race ? clock(r.duration) + ' · ' + fmt(r.tolerance) + '×' : '#' + r.key;
    const url = race ? href('race',{ result:r.key }) : gameLink(mode,r.key,{review:1,from:'stats'});
    return `<a href="${url}"><span>${name}</span><strong>${race ? r.points + '/' + r.entries.length : r.score + '/100'}</strong>${icon('next')}</a>`;
  }).join('');
  const records = `<section class="panel history"><h2>${t('Uitslagen','Results')}</h2><div>${history}</div></section>`;
  page.innerHTML = title(names.stats, `
    <a class="action quiet" href="${href('calendar')}">${icon('flame')}${current} ${t('op rij','in a row')}${icon('next')}</a>`) +
    `<nav class="filters stats-tabs" aria-label="${t('Spelvorm','Game mode')}">${modes.map(m =>
      `<a href="${href('stats',{mode:m})}" ${m === mode?'aria-current="page"':''}>${names[m]}</a>`).join('')}</nav>
    ${tiles(grouped)}
    ${count ? `<div class="split stats-body ${race ? 'race-stats':''}">
       ${race ? '' : `<section class="panel distribution"><h2>${t('Scoreverdeling','Score distribution')}</h2>${distribution}</section>`}
       ${records}
     </div>
     <div class="stats-foot">
       <p class="note">${daily ? t('Langste reeks','Longest streak')+' · '+best : race ? t('Alleen soloraces tellen mee.', 'Only solo races count.') : t('Alleen je eerste score telt.', 'Only your first score counts.')}</p>
       <button class="subtle" id="copy-stats">${icon('copy')}${t('Kopieer statistieken','Copy stats')}</button>
     </div>` :
     `<section class="empty panel"><p>${t('Je hebt hier nog geen uitslag.', 'No results here yet.')}</p>${action(goal, daily?t('Naar de Daily','Go to the Daily'):names[mode],'play')}</section>`}`;
  if (count) $('#copy-stats').onclick = e => copy(e.currentTarget,'Netto · '+names[mode]+'\n'+grouped.map(([name,value])=>name+' '+value).join(' · '));
}

export function showProgress(page) {
  const el = setupPage(page);
  if (page === 'calendar') calendar(el);
  else statistics(el);
}
