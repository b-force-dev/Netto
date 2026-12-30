import { $, setupPage, title, href, names, icon, params, dateText, copy, nextDaily } from './ui.js';
import { t } from './taal.js';
import { dateKey, asDate, firstDay, isDate, shiftDay } from './rules.js';
import { read, results, dailyStreak, dailyDays } from './store.js';
import { gameLink } from './game.js';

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
  page.innerHTML = `<div class="stage calendar">
      <section class="lead">
        <p class="date">${dateText(today,{weekday:'long',month:'long',day:'numeric'})}</p>
        <h1>${t('Kalender','Calendar')}</h1>
        <a class="play" href="${gameLink(today,{from:'calendar'})}">${done
          ? icon('check') + t('Uitslag','Result') + '<b>' + score + '/100</b>'
          : icon('play') + (started ? t('Speel verder','Continue') : t('Speel de Daily','Play the Daily'))}</a>
        <p class="wait" ${done ? '' : 'hidden'}>${t('Volgende Daily over','Next Daily in')} <span id="countdown" role="timer"></span></p>
        ${best ? figures([[t('Op rij','Day streak'),current],[t('Langste reeks','Best streak'),best]]) : ''}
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
        <div class="legend"><span class="on-time">${t('Op de dag zelf','On the day')}</span>
          <span class="late">${t('Ingehaald','Caught up')}</span><span>${t('Te spelen','To play')}</span></div>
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
      const label = dateText(key) + (result ? ' · ' + result.score + '/100 · ' + (played ? t('op de dag zelf','on the day') : t('ingehaald','caught up')) : '');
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
    `<li><b>${n || ''}</b><i style="height:${most ? 100*n/most : 0}%"></i><span>${label}</span></li>`).join('');
  const history = data.map(r => `<a href="${gameLink(r.key,{from:'stats'})}"><span>${dateText(r.key,{day:'numeric',month:'long',year:'numeric'})}</span>
    <strong>${r.score}/100</strong>${icon('next')}</a>`).join('');
  page.innerHTML = title(names.stats, count ? `<button class="subtle" id="copy-stats">${icon('copy')}${t('Kopieer','Copy')}</button>` : '') +
    (count ? figures(figureList) + `<div class="split stats-body">
       <section class="panel distribution"><h2>${t('Scores','Scores')}</h2><ol>${distribution}</ol></section>
       <section class="panel history"><h2>${t('Uitslagen','Results')}</h2><div>${history}</div>
         ${count > 5 ? `<button class="subtle" id="all-results">${t('Toon alles','Show all')}${icon('down')}</button>` : ''}</section>
     </div>` :
     `<section class="nothing"><h2>${t('Nog geen uitslagen','No results yet')}</h2>
       <a class="play" href="${gameLink(dateKey(),{from:'stats'})}">${icon('play')}${t('Speel de Daily','Play the Daily')}</a></section>`);
  if ($('#all-results')) $('#all-results').onclick = e => {
    const list = $('.history');
    list.classList.add('all');
    e.currentTarget.remove();
    list.querySelector('a:nth-child(6)').focus({ preventScroll:true });
  };
  if (count) $('#copy-stats').onclick = e => copy(e.currentTarget,'Netto · Daily\n'+figureList.map(([name,value])=>name+' '+value).join(' · '));
}

export function showProgress(page) {
  const el = setupPage(page);
  if (page === 'calendar') calendar(el);
  else statistics(el);
}
