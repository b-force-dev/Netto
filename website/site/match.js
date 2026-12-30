import { $, setupPage, title, action, href, names, icon, params, clock, copy } from './ui.js';
import { t, fmt, LOCALE } from './taal.js';
import { collection, byNumber } from './catalog.js';
import { read, write, record, results } from './store.js';
import { play } from './game.js';
import { startMatch, addEntry, advance, demoRank, samplePlayers } from './course.js';

const live = params.get('page') === 'live';
const type = live ? 'live' : params.get('type') === 'duel' ? 'duel' : 'solo';
const demo = type !== 'solo';
const page = live ? 'live' : 'race';
const matchKey = 'match.' + type;
const route = extra => href(page, { type: type === 'duel' ? type : '', ...extra });
const copyDemo = t('Lokale demo', 'Local demo');
const demoLabel = `<span class="demo-label">${copyDemo}</span>`;
const player = t('Jij','You');
const themes = {
  all:t('Alles door elkaar','Mixed topics'), nature:t('Natuur','Nature'), science:t('Wetenschap en techniek','Science and technology'),
  culture:t('Cultuur en geschiedenis','Arts and history'), sport:t('Sport en spellen','Sports and games'),
};
const tolerances = [1,1.25,1.5,2,3];
const factor = n => n === 1 ? t('Precies','Exact') : n.toLocaleString(LOCALE)+'×';
const saved = read(matchKey);
const seconds = s => Math.max(0, Math.ceil((s.until - Date.now()) / 1000));
let pool;
const sample = { type, duration:live ? 30 : 180, tolerance:1.5, theme:'all', rivals:live ? 2 : 1, rounds:3, code:live ? 'NETTO3' : 'NETTO2' };
const summary = s => live
  ? s.rounds + (s.rounds === 1 ? t(' ronde · ', ' round · ') : t(' rondes · ', ' rounds · ')) + s.duration + t(' sec per ronde',' sec per round')
  : clock(s.duration) + ' · ' + factor(s.tolerance) + ' · ' + themes[s.theme];

function optionsRow(key, choices, selected, cls='') {
  return `<div class="select-row ${cls}">${choices.map(([value,label]) => `
    <label><input type="radio" name="${key}" value="${value}" ${value === selected ? 'checked':''}>
      <span>${label}</span></label>`).join('')}</div>`;
}
const plain = (list, suffix='') => list.map(n => [n,n+suffix]);
function fields(opted) {
  if (live) return `
    <fieldset><legend>${t('Tijd per ronde','Time per round')}</legend>${optionsRow('duration',plain([15,30,60,90],' s'),opted.duration)}</fieldset>
    <fieldset><legend>${t('Aantal rondes','Rounds')}</legend>${optionsRow('rounds',plain([1,3,5,10]),opted.rounds)}</fieldset>
    <fieldset><legend>${t('Voorbeeldspelers','Sample players')}</legend>${optionsRow('rivals',plain([1,2,3]),opted.rivals)}</fieldset>`;
  return `
    <fieldset><legend>${t('Speeltijd','Duration')}</legend>
      ${optionsRow('duration',[1,3,5,10].map(n => [n,`<b>${n}</b> min`]),opted.duration/60,'minutes')}</fieldset>
    <fieldset aria-describedby="margin-label"><legend>${t('Speling','Tolerance')}</legend>
      ${optionsRow('margin',tolerances.map((n,i) => [i,i ? n.toLocaleString(LOCALE)+'×' : 'Exact']),Math.max(0,tolerances.indexOf(opted.tolerance)))}
      <small id="margin-label" aria-live="polite"></small></fieldset>
    <label>${t('Thema','Theme')}<select name="theme">${Object.entries(themes).map(([v,label]) =>
      `<option value="${v}" ${v===opted.theme?'selected':''}>${label}</option>`).join('')}</select></label>`;
}
function setup(el) {
  const preferred = read('options.'+type,{});
  const opted = { ...sample, duration:live ? 60 : 180, tolerance:1.25, ...preferred };
  const draft = saved && !saved.finished;
  // Een race waarvan de klok nog loopt gaat voor een nieuwe.
  const running = draft && (live || seconds(saved) > 0);
  const resume = draft ? `<a class="${demo ? 'action quiet' : running ? 'play' : 'subtle'}" href="${route({run:saved.id})}">
    ${running ? icon('play') + t('Speel verder','Resume') : t('Naar de uitslag','View result') + icon('next')}</a>` : '';
  if (demo) el.innerHTML = title(names[page], demoLabel) + `
    ${draft ? `<div class="resume">${resume}</div>` : ''}
    <div class="split match-layout">
      <form class="panel form setup-form"><h2>${t('Maak een kamer','Create a room')}</h2>${fields(opted)}
        <button class="action primary">${t('Naar wachtkamer','Go to lobby')}${icon('arrow')}</button></form>
      ${demoPanel()}
    </div>`;
  else el.innerHTML = `
    <form class="stage setup-form">
      <div class="lead"><h1>${names.race}</h1>
        <p>${t('Een punt voor elke som die klopt.','One point for every equation that fits.')}</p></div>
      <div class="panel form">${fields(opted)}</div>
      <div class="go">
        ${running ? resume : ''}
        <button class="${running ? 'action quiet' : 'play'}">${running ? '' : icon('play')}${running ? t('Nieuwe race','New race') : t('Start race','Start race')}</button>
        ${running ? '' : resume}
        <a class="subtle" id="best" href="${href('stats',{mode:'race'})}"></a>
      </div>
    </form>`;
  const form = $('.setup-form');
  function options() {
    const data = Object.fromEntries(new FormData(form));
    return {
      ...sample, code:live ? 'PLAY42':'DUEL42', duration:Number(data.duration)*(live ? 1:60),
      ...(live ? { rounds:+data.rounds, rivals:+data.rivals } : { tolerance:tolerances[data.margin], theme:data.theme }),
    };
  }
  function refresh() {
    if (live) return;
    const s = options(), i = tolerances.indexOf(s.tolerance);
    $('#margin-label').textContent = i === 0 ? t('Alle drie precies goed.','All three exactly right.') :
      t('Je mag er gemiddeld ','Average error up to ') + factor(s.tolerance) + t(' naast zitten.','.');
    if (demo) return;
    const races = results('race'), scores = races.filter(r => r.theme === s.theme && r.duration === s.duration && r.tolerance === s.tolerance);
    $('#best').hidden = !races.length;
    $('#best').innerHTML = `${t('Persoonlijk record','Personal best')} <b>${scores.length ? Math.max(...scores.map(r=>r.points)) : '–'}</b>${icon('next')}`;
  }
  form.oninput = refresh;
  refresh();
  form.onsubmit = e => {
    e.preventDefault();
    const s = options();
    write('options.' + type,s);
    if (demo) lobby(s);
    else start(s);
  };
  if (demo) {
    $('#join-open').onclick = () => lobby(sample);
    const form = $('#join');
    form.onsubmit = e => {
      e.preventDefault();
      const code = form.elements.code.value.trim().toUpperCase();
      if (code === sample.code) lobby(sample);
      else if (code === preferred.code) lobby(preferred);
      else $('#join-err').textContent = t('Probeer de democode ', 'Try the demo code ') + sample.code + '.';
    };
  }
}
function demoPanel() {
  return `<section class="panel demo-room">
    <p>${t('Je speelt met voorbeeldspelers op dit apparaat. Er is geen online verbinding.', 'This demo uses sample players on your device. It does not connect to other players.')}</p>
    <h2>${t('Open voorbeeldkamer','Sample room')}</h2>
    <button id="join-open" class="room-row"><span><b>${sample.code}</b><small>${summary(sample)}</small></span>${icon('arrow')}</button>
    <form id="join" class="form"><label>${t('Kamercode','Room code')}<input name="code" placeholder="${sample.code}" autocomplete="off" maxlength="6" required></label>
    <button class="action quiet">${t('Meedoen','Join')}${icon('arrow')}</button><small id="join-err" role="alert"></small></form>
  </section>`;
}
function lobby(s) {
  const el = setupPage(page, names[page], route());
  window.scrollTo(0,0);
  el.innerHTML = title(t('Wachtkamer','Lobby'),demoLabel)+
    `<div class="split"><section class="panel match-help">
       <h2>${names[page]}</h2><p>${summary(s)}</p>
       <strong class="room-code">${s.code}</strong>
       <p>${t('Deze kamer werkt alleen als demo in deze browser.', 'This room works as a demo in this browser only.')}</p>
     </section>
     <section class="panel lobby"><h2>${t('Spelers','Players')}</h2>
       ${[player,...samplePlayers.slice(0,s.rivals)].map((name,i)=>`<div class="player">${icon('person')}${name}${i ? '<small>Demo</small>':''}${icon('check')}</div>`).join('')}
       <button class="action primary" id="start-demo">${t('Start demo','Start demo')}${icon('play')}</button>
     </section></div>`;
  $('#start-demo').onclick = () => start(s);
}

function start(options) {
  const match = startMatch(pool,options);
  if (!demo) window.nettoTrack?.('race_start',{ mode:'race' });
  if (!match.queue.length) return;
  write(matchKey,match);
  history.pushState(null,'',route({run:match.id}));
  run(match);
}
function run(state) {
  const persist = () => write(matchKey,state);
  let timer, auto, expire;
  function stop() {
    clearInterval(timer);
    clearTimeout(auto);
  }
  function finish() {
    if (state.finished) return;
    stop();
    state.finished = true;
    const result = {
      type, duration:state.duration, tolerance:state.tolerance, theme:state.theme, rounds:state.rounds, rivals:state.rivals,
      entries:state.entries, points:state.points, streak:state.streak,
    };
    if (!demo) { record('race',state.id,result); window.nettoTrack?.('race_finish',{ mode:'race' }); }
    else write('demo.'+type,{ ...result, id:state.id });
    write(matchKey,null);
    history.replaceState(null,'',route({result:state.id}));
    showResult(result);
  }
  function tick() {
    const n = seconds(state);
    const el = $('#time-left');
    if (!el || state.finished) return stop();
    el.textContent = clock(n);
    el.classList.toggle('urgent',n<=10);
    if (!n) {
      if (!live) finish();
      else if (!state.pending && expire) expire();
    }
  }
  function next() {
    stop();
    if (!advance(state) || (!live && !seconds(state))) return finish();
    persist();
    round();
  }
  function round() {
    if (!live && !seconds(state)) return finish();
    const index = state.entries.length - Number(!!state.pending);
    const puzzle = byNumber(pool,state.queue[index]);
    if (!puzzle) return finish();
    expire = null;
    const last = index+1 === state.queue.length;
    const timed = {
      label:live ? 'Demo · '+(index+1)+'/'+state.rounds : (demo ? 'Demo' : 'Solo')+' · '+state.points+' p',
      back:route(), draft:state.draft, saved:state.pending && state.entries.at(-1),
      action:last ? t('Eindstand','Final score') : live ? t('Volgende ronde','Next round') : t('Volgende','Next'),
      save(draft) { state.draft = draft; persist(); },
      mounted() {
        $('#round-link').insertAdjacentHTML('afterend',
          `<span id="time-left" role="timer">${clock(seconds(state))}</span>
          <button id="end-match" type="button" aria-label="${t('Afronden','Finish')}" title="${t('Afronden','Finish')}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4q4-3 7 0t8 0v10q-4 3-8 0t-7 0"/></svg>
          </button>`);
        document.body.insertAdjacentHTML('beforeend',`<dialog class="end-dialog">
          <form method="dialog"><h2>${t('Nu afronden?','Finish now?')}</h2>
          <p>${t('Je ingeleverde antwoorden tellen mee. De klok loopt door.','Your submitted answers count. The clock keeps running.')}</p>
          <button value="cancel" autofocus>${t('Verder','Continue')}</button><button value="end">${t('Afronden','Finish')}</button></form></dialog>`);
        const dialog = $('.end-dialog');
        $('#end-match').onclick = () => { dialog.returnValue=''; dialog.showModal(); };
        dialog.onclose = () => { if (dialog.returnValue === 'end') finish(); };
      },
      ready(onTimeout) {
        expire = onTimeout;
        timer = setInterval(tick,200);
        tick();
      },
      submit(entry) {
        if (!seconds(state) && !live) { finish(); return false; }
        if (state.finished || !addEntry(state,puzzle,entry,Boolean(entry.expired) || !seconds(state))) return false;
        persist();
        return true;
      },
      after() {
        const entry = state.entries.at(-1);
        $('#say').innerHTML = `<b>${entry.expired ? t('Tijd om','Time’s up') : entry.score + '/100'}</b>
          <span>${live ? t('Totaal ','Total ') + state.points : '+' + entry.point + ' · ' + state.points + ' p'}</span>`;
        if (!live) auto = setTimeout(next,1800);
      },
      next,
    };
    window.scrollTo(0,0);
    play({mode:page,key:puzzle.id,puzzle,list:pool,timed});
  }
  window.addEventListener('popstate', () => { stop(); location.reload(); },{once:true});
  window.addEventListener('pagehide',stop,{once:true});
  round();
}

function showResult(s) {
  window.scrollTo(0,0);
  const el = setupPage(page, names[page], route());
  const label = live ? t('Eindstand','Final score') : t('Race voorbij','Race finished');
  const rank = demo ? demoRank(s,player).map((who,i)=>`<div class="player"><b>${i+1}</b>${who.name}
    ${who.sample ? '<small>Demo</small>':''}<strong>${who.points} p</strong></div>`).join('') : '';
  const review = s.entries.map((entry,i) => {
    const p = byNumber(pool,entry.id);
    if (!p) return '';
    const point = entry.point ? '+' + entry.point : '0';
    return `<details><summary><b>${live ? t('Ronde ','Round ')+ (i+1) : t('Puzzel ','Puzzle ')+p.id}</b>
      <span>${entry.expired ? t('Tijd om','Time’s up') : entry.score+'/100'}</span>
      ${live ? '' : `<span class="mark" role="img" aria-label="${point} p" title="${point} p">${entry.point ? icon('check') : '–'}</span>`}</summary>
      ${p.items.map((it,j)=>`<div class="review-q"><p>${it.q}
        ${it.src ? ` <a href="${it.src}" rel="noopener noreferrer" target="_blank">${t('Bron','Source')}</a>` : ''}</p>
        <div><strong>${fmt(it.truth)}</strong><small>${t('Jij','You')} ${entry.guesses[j] ? fmt(entry.guesses[j]) : '–'}</small></div></div>`).join('')}
    </details>`;
  }).join('');
  el.innerHTML = `<div class="stage outcome">
      <section class="lead">
        ${demo ? demoLabel : ''}
        <p>${label}</p>
        <h1>${s.points} ${s.points === 1 ? t('punt','point'):t('punten','points')}</h1>
        <p class="meta">${summary(s)}${demo || !s.streak ? '' : `<br>${t('Beste reeks','Best run')} ${s.streak}`}</p>
        ${rank ? `<div class="ranking">${rank}</div>` : ''}
        <a class="play" href="${route()}">${icon('play')}${t('Nog een keer','Play again')}</a>
        ${demo ? '' : `<div class="links"><button id="share-match" class="subtle">${icon('copy')}${t('Kopieer uitslag','Copy result')}</button>
          <a class="subtle" href="${href('stats',{mode:'race'})}">${t('Mijn races','My races')}${icon('next')}</a></div>`}
      </section>
      ${review ? `<section class="panel review"><h2>${t('Je antwoorden','Your answers')}</h2>${review}</section>` : ''}
    </div>`;
  if (!demo) $('#share-match').onclick = e => copy(e.currentTarget,`Netto · ${names.race}\n${summary(s)}\n${s.points}/${s.entries.length}`);
}

export async function matchPage() {
  pool = await collection('race');
  const resultId = params.get('result');
  if (resultId) {
    const result = demo ? read('demo.'+type) : read('result.race.'+resultId);
    if (result && (!demo || result.id === resultId)) return showResult(result);
  }
  if (saved && params.get('run') === saved.id) return run(saved);
  setup(setupPage(page));
}
