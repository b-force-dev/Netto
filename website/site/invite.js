// Een vraag naar een vriend sturen, en alvast de eerste vraag van morgen schatten.
import { params } from './address.js';
import { t, fmt } from './taal.js';
import { dateKey, limit, shiftDay } from './rules.js';
import { write, settings, coarse } from './store.js';
import { covers, loadScenes, picture, puzzleOf } from './catalog.js';
import { openGame } from './round.js';
import { $, esc, href, icon, nextDaily } from './ui.js';
import { digits } from './keys.js';

// ?ask=1.2.2027-01-02: vraag 1 van die dag, en de vriend zat er 2 naast.
export function asked(day) {
  const [, at, off, on] = /^([1-3])\.(\d{1,9})\.([\d-]{10})$/.exec(params.get('ask')) || [];
  return on === day ? { at:at - 1, off:Number(off) } : null;
}

const words = { sec:'seconds', min:'minutes', 'beats/min':'beats per minute' };
function unit(item, n) {
  const word = item.u || words[item.lab] || item.lab || '';
  return n === 1 ? item.one || { children:'child', people:'person', 'beats per minute':'beat per minute', teeth:'tooth', volcanoes:'volcano', calories:'calorie', patches:'patch' }[word] || word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : word;
}
export const amount = (item, n) => fmt(n) + ' ' + unit(item, n);
// Zegt hoe ver iemand ernaast zat, maar niet of het te hoog of te laag was. Dat zou het antwoord verklappen.
const gap = (item, n) => item.lab === 'times' ? fmt(n) : amount(item, n); // '3 times off' betekent iets anders
export function dare(item, off, friend = false) {
  const far = gap(item, off);
  if (friend) return off ? t(`Je vriend zat er ${far} naast. En jij?`, `Your friend was ${far} off. Can you get closer?`)
    : t('Je vriend had dit precies goed. En jij?', 'Your friend got this exactly right. Can you?');
  return off ? t(`Ik zat er ${far} naast. Wat denk jij?`, `I was ${far} off. Your guess?`)
    : t('Ik had het precies goed. Wat denk jij?', 'I got it exactly right. Your guess?');
}

// Wie zat er dichter bij? Beiden hebben deze vraag al gespeeld.
export function against(item, mine, theirs) {
  const off = n => n ? t(`${gap(item, n)} ernaast`, `${gap(item, n)} off`) : t('precies goed', 'exactly right');
  return [t(`Jij: ${off(mine)}`, `You: ${off(mine)}`), t(`Je vriend: ${off(theirs)}`, `Your friend: ${off(theirs)}`)];
}

// De schatting wordt het begin van de Daily van morgen. Je kunt hem dan nog veranderen.
export function tomorrow(today, hold) {
  const day = shiftDay(today, 1), key = 'draft.daily.' + day;
  const puzzle = puzzleOf(day), i = covers[puzzle.id], item = puzzle.items[i], max = limit(puzzle);
  let value = openGame(day, puzzle.id)?.guesses?.[i] || 0, scene, canvas, watcher;
  const wide = matchMedia('(min-width:860px)'), tapping = coarse && settings().keys && !wide.matches; // breed is er geen plek voor eigen cijfers
  document.body.insertAdjacentHTML('beforeend', `<section id="tomorrow" data-world="marine" aria-label="${t('Morgen', 'Tomorrow')}">
    <div class="scene" aria-hidden="true"></div>
    <div class="words"><p class="when">${t('Morgen', 'Tomorrow')} <span>${icon('clock')}<i role="timer"></i></span></p>
      <h2>${esc(item.q)}</h2><p class="note" aria-live="polite"></p></div>
    <div class="guess"><button type="button" aria-label="${t('Minder', 'Less')}">−</button>
      <label><input inputmode="numeric" autocomplete="off" placeholder="?" aria-label="${esc(item.q)}"><span>${esc(item.lab)}</span></label>
      <button type="button" aria-label="${t('Meer', 'More')}">+</button></div>
    <button type="button" class="keep"></button>
    <button type="button" class="opener" aria-label="${t('Schat een vraag van morgen', 'Guess one of tomorrow’s questions')}"></button></section>`);
  const box = $('#tomorrow'), field = box.querySelector('input'), stage = box.querySelector('.scene');

  function paint(typing) {
    if (!typing) field.value = value && tapping ? fmt(value) : value || '';
    field.dataset.len = String(value || '').length;
    box.querySelector('.note').textContent = !value ? t('Doe je eerste gok', 'Make your first guess')
      : t('Bewaard. Je kunt het morgen nog veranderen.', 'Saved. You can still change it tomorrow.');
    box.querySelector('.keep').textContent = value ? t('Klaar', 'Done') : t('Terug', 'Back');
    scene?.look(item, value);
  }
  function set(n, typing) {
    value = n;
    const guesses = openGame(day, puzzle.id)?.guesses || [0, 0, 0];
    guesses[i] = n;
    write(key, guesses.some(Boolean) ? { id:puzzle.id, guesses, at:i } : null);
    paint(typing);
  }
  const photo = () => { stage.innerHTML = `<img src="${picture(puzzle.id, i)}" alt="">`; };
  // Op een laptop hoort het beeld bij de blauwe strook; op een telefoon krijgt het een eigen scherm.
  async function live() {
    box.dataset.world = wide.matches ? 'marine' : item.palette || 'marine';
    if (canvas || !settings().worlds || !puzzle.loadModels) {
      if (!canvas) photo();
      return;
    }
    const mine = canvas = document.createElement('canvas');
    stage.replaceChildren(canvas);
    // Zonder 3D, of als die later wegvalt, de foto.
    const fallback = () => { if (mine.isConnected) { scene = null; photo(); } };
    mine.addEventListener('webglcontextlost', fallback);
    try {
      const open = await loadScenes(puzzle);
      if (!mine.isConnected) return;
      scene = open(mine, () => {});
      await scene.look(item, value);
      requestAnimationFrame(() => requestAnimationFrame(() => mine.classList.add('ready')));
    } catch { fallback(); }
  }
  let fresh = true; // het eerste cijfer begint een nieuw getal, net als in het spel
  function show(on) {
    fresh = true;
    box.classList.toggle('open', on);
    // De terugknop van Android sluit dit scherm en verlaat de uitslag niet.
    watcher?.destroy();
    watcher = on && window.CloseWatcher ? new CloseWatcher() : null;
    if (watcher) watcher.onclose = () => show(false);
    if (on) live();
    else { stage.replaceChildren(); canvas = scene = null; box.dataset.world = 'marine'; } // de 3D-code stopt zelf als het beeld weg is
    (on ? box.querySelector('.guess button:last-child') : box.querySelector('.opener')).focus({ preventScroll:true });
  }
  field.oninput = () => {
    const digits = field.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, String(max).length);
    if (field.value !== digits) field.value = digits;
    set(Math.min(max, Number(digits) || 0), true);
  };
  if (tapping) digits(key => {
    const old = String(value || ''), text = key ? (fresh ? '' : old) + key : old.slice(0, -1);
    if (fresh && key === '0' || text.length > String(max).length) return;
    fresh = false;
    set(Number(text));
  }, box.querySelector('.guess'), [field]);
  field.onfocus = () => field.select();
  field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
  box.querySelectorAll('.guess button').forEach((button, k) => hold(button, () => {
    const step = n => {
      const next = Math.min(max, Math.max(1, value + (k ? n : -n)));
      if (next === value) return false;
      fresh = true;
      set(next);
      return true;
    };
    step.speed = held => Math.min(1, .3 + held * .8) * Math.max(6, value * .7);
    return step;
  }));
  box.querySelector('.opener').onclick = () => show(true);
  box.querySelector('.keep').onclick = () => show(false);
  box.onkeydown = e => { if (e.key === 'Escape' && box.classList.contains('open')) show(false); };
  wide.addEventListener('change', () => {
    if (!box.isConnected) return;
    stage.replaceChildren();
    canvas = scene = null;
    box.classList.remove('open');
    if (wide.matches) live();
    else box.dataset.world = 'marine';
  });
  paint();
  // Eerst telt je score op; daarna pas wordt het beeld van morgen gebouwd.
  setTimeout(() => { if (wide.matches && box.isConnected) live(); }, 1100);
  nextDaily(box.querySelector('[role=timer]'), () => {
    box.className = 'new';
    box.innerHTML = `<a href="${href('', { daily:dateKey() })}">${t('Speel de nieuwe Daily', 'Play the new Daily')}${icon('arrow')}</a>`;
  });
}
