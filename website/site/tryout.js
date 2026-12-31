// Het stukje spel bij How to play: één vraag van de oefenpuzzel, met een beeld dat meteen meedoet.
import { $ } from './ui.js';
import { fmt, t } from './taal.js';
import { coarse, settings } from './store.js';
import { fits, limit } from './rules.js';
import { loadScenes } from './catalog.js';
import { asset } from './address.js';
import { practice } from './practice.js';
import { digits } from './keys.js';

// Gokken voor de andere twee vragen, niet de antwoorden. De som klopt bij 40; ook dat is niet het antwoord.
const at = 1, others = [60, 0, 100], item = practice.items[at];

export function tryout() {
  const tile = (it, i) => `<div class="tile ${i === at ? 'on' : ''}">${i === at
    ? '<input class="num" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="?" aria-labelledby="ask-one" aria-describedby="verdict">'
    : `<span class="num" data-len="${String(others[i]).length}">${others[i]}</span>`}<span class="lab">${it.lab}</span></div>`;
  const [a, b, c] = practice.items.map(tile);
  return `<section id="tryout" data-world="${item.palette}" aria-label="${t('Probeer het', 'Try it')}">
    <div class="scene" aria-hidden="true"><img src="${asset('pics/how.webp')}" alt="" width="1068" height="534"><canvas></canvas><div id="labels" hidden></div></div>
    <h2 id="ask-one">${item.q}</h2>
    <div class="sum">${a}<span class="op">${practice.op}</span>${b}<span class="op eq">=</span>${c}</div>
    <p id="verdict" aria-live="polite"></p></section>`;
}

export function startTryout() {
  const box = $('#tryout'), field = box.querySelector('input'), sum = box.querySelector('.sum'), max = limit(practice);
  const { keys, worlds } = settings(), tapping = keys && coarse; // dan komt er nooit een toetsenbord in beeld
  let value = 0, scene;
  function enter(text) {
    const s = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, String(max).length);
    value = Number(s) || 0;
    if (field.value !== s) field.value = s;
    field.dataset.len = s.length;
    const [a, , c] = others, ok = value && fits(practice, [a, value, c]);
    sum.className = 'sum ' + (ok ? 'fit' : value ? 'bad' : '');
    $('#verdict').textContent = !value ? t(`Vul een getal in. ${a} en ${c} zijn een voorbeeld.`, `Type a number. ${a} and ${c} are examples.`)
      : ok ? t('Je som klopt. Maar is het ook goed?', 'The sum fits. But is it right?')
      : t(`${a} + ${fmt(value)} is ${fmt(a + value)}, geen ${c}.`, `${a} + ${fmt(value)} is ${fmt(a + value)}, not ${c}.`);
    scene?.look(item, value);
  }
  field.addEventListener('input', () => enter(field.value));
  field.addEventListener('focus', () => field.select());
  field.addEventListener('keydown', e => { if (e.key === 'Enter') field.blur(); });
  if (keys) digits(key => enter(key ? field.value + key : field.value.slice(0, -1)), sum, [field], true);
  if (!tapping) window.visualViewport?.addEventListener('resize', () => { // boven het toetsenbord blijven beeld en som samen staan
    if (document.activeElement === field) box.scrollIntoView({ block:'end' });
  });
  enter('');
  if (!worlds) return;
  // Pas 3D als het beeld bijna te zien is, en stil zodra het uit beeld schuift.
  const canvas = box.querySelector('canvas');
  let asked = false;
  new IntersectionObserver(async ([{ isIntersecting }]) => {
    if (isIntersecting) delete canvas.dataset.away;
    else canvas.dataset.away = 1;
    if (!isIntersecting || asked) return;
    asked = true;
    try {
      const open = await loadScenes(practice);
      canvas.addEventListener('webglcontextlost', () => box.classList.remove('ready'), { once:true });
      scene = open(canvas, () => {});
      await scene.look(item, value);
      requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ready')));
    } catch { /* De foto blijft staan. */ }
  }, { rootMargin:'100px' }).observe(canvas);
}
