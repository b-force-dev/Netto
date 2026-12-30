import { $, setupPage, title, action, href, names, icon } from './ui.js';
import { NL, t } from './taal.js';
import { dateKey } from './rules.js';
import { settings, configure, clearProgress, canSave } from './store.js';
import { asset, classic } from './address.js';

function how(page) {
  const steps = [
    t('Schat voor elke vraag een heel getal.', 'Estimate a whole number for each question.'),
    t('Pas je drie antwoorden aan tot de som klopt.', 'Adjust your three answers until the equation works.'),
    t('Lever één keer in. Hoe dichter je bij elk antwoord zit, hoe hoger je score.',
      'Submit once. The closer each guess, the higher your score.'),
  ];
  page.innerHTML = title(names.how) +
    `<div class="split instructions">
      <ol class="steps">${steps.map(text => `<li>${text}</li>`).join('')}</ol>
      <section class="example">
        <h2>${t('Probeer het zelf','Try it yourself')}</h2>
        <div class="sample"><b>12</b> × <b>9</b> <span id="equals">≠</span> <b id="example-count">107</b></div>
        <div class="sample-tools"><button aria-label="${t('Eén minder','Subtract one')}">−</button>
          <strong id="feedback" aria-live="polite"></strong>
          <button aria-label="${t('Eén meer','Add one')}">+</button></div>
      </section>
      ${action(href('',{daily:dateKey()}),t('Speel de Daily','Play the Daily'),'play')}
    </div>
    <div class="questions">
      <details><summary>${t('Hoe werkt mijn score?', 'How is my score calculated?')}</summary><p>
        ${t('Per vraag delen we het kleinste getal door het grootste. Een schatting van 9 bij een antwoord van 12 is dus 75%. Het gemiddelde van de drie percentages is je score. Alleen met alle antwoorden precies goed krijg je 100.',
          'For each question, divide the smaller number by the larger one. A guess of 9 for an answer of 12 is 75%. Your score is the average of all three percentages. Only an exact match on every question earns 100.')}
      </p><p>🟩 ${t('Precies goed','Exact')} · 🟨 ${t('Minstens 80%','At least 80%')} · ⬛ ${t('Onder 80%','Below 80%')}</p></details>
      <details><summary>${t('Wat telt voor mijn reeks?', 'What counts towards my streak?')}</summary>
      <p>${t('Maak de Daily af vóór middernacht op je eigen klok. Elke dag telt één keer, ongeacht je score. Eerdere dagen kun je nog spelen via de kalender.',
       'Finish the Daily before local midnight. Each day counts once, whatever your score. You can still play previous days in the calendar.')}</p></details>
    </div>`;
  let n = 107;
  const buttons = page.querySelectorAll('.sample-tools button');
  function update() {
    $('#example-count').textContent = n;
    $('#equals').textContent = n === 108 ? '=' : '≠';
    $('#feedback').textContent = n === 108 ? t('De som klopt!', 'Correct!') : t('Pas het laatste getal aan','Adjust the last number');
    $('.sample').classList.toggle('correct',n === 108);
    buttons[0].disabled = n === 1;
    buttons[1].disabled = n === 999;
  }
  update();
  buttons.forEach((b,i) => b.onclick = () => { n += i ? 1 : -1; update(); });
}

function preferences(page) {
  const options = settings();
  const switches = [
    ['motion',t('Animaties','Animations')],
    ['worlds',t('3D-werelden','3D worlds')],
  ];
  page.innerHTML = title(names.settings) + `
    <div class="preferences">
      <div class="language"><h2 id="language-title">${t('Taal','Language')}</h2>
        <div class="filters" role="group" aria-labelledby="language-title"><button lang="nl" data-lang="nl" aria-pressed="${NL}">Nederlands</button>
          <button lang="en" data-lang="en" aria-pressed="${!NL}">English</button></div></div>
      ${switches.map(([key,label]) => `<label class="setting">${label}
        <input type="checkbox" role="switch" name="${key}" ${options[key] ? 'checked':''}></label>`).join('')}
    </div>
    <p role="status" id="saved"></p>
    <section class="data-panel">
      <h2>${t('Op dit apparaat','On this device')}</h2>
      <p>${t('Deze browser bewaart je scores, reeks en instellingen. Om je uitslag met andere spelers te vergelijken, sturen we je antwoorden en score zonder naam mee.',
        'This browser stores your scores, streak and settings. To compare your result with other players, your answers and score are sent without your name.')}</p>
      <div class="page-actions">${action(href('stats'),names.stats,'arrow','quiet')}
      <button class="subtle danger" id="clear-data">${t('Voortgang wissen','Clear progress')}</button></div>
    </section>
    <dialog aria-labelledby="confirm-title"><form method="dialog">
      <h2 id="confirm-title">${t('Voortgang wissen?', 'Clear progress?')}</h2>
      <p>${t('Je wist je scores, reeks, open spellen in deze browser. Je instellingen blijven bewaard.',
        'This deletes your scores, streak and unfinished games in this browser. Your settings will be kept.')}</p>
      <div class="page-actions"><button class="action quiet" value="cancel" autofocus>${t('Annuleren','Cancel')}</button>
      <button class="action remove" value="delete">${t('Wissen','Delete')}</button></div>
    </form></dialog>`;
  for (const b of page.querySelectorAll('[data-lang]')) b.onclick = () => {
    configure({lang:b.dataset.lang});
    location.replace(href('settings',{lang:b.dataset.lang}));
  };
  for (const input of page.querySelectorAll('[role=switch]')) input.onchange = () => {
    configure({[input.name]:input.checked});
    if (input.name === 'motion') document.documentElement.dataset.motion = input.checked ? 'on' : 'off';
    $('#saved').textContent = canSave() ? t('Opgeslagen','Saved') : '';
  };
  const dialog = $('dialog[aria-labelledby="confirm-title"]');
  $('#clear-data').onclick = () => { dialog.returnValue = ''; dialog.showModal(); };
  dialog.onclose = () => {
    if (dialog.returnValue === 'delete') { clearProgress(); location.reload(); }
  };
}

function about(page) {
  page.innerHTML = title(names.about) + `
    <section class="about">
      <p>${t('Hoeveel maanden telt een jaar? Hoeveel vakjes heeft een boter-kaas-en-eierenbord? In Netto vormen drie antwoorden op zulke vragen samen één som.',
        'How many months are in a year? How many squares are on a tic-tac-toe board? In Netto, three answers like these form one equation.')}</p>
      <p>${t('Elke nacht om twaalf uur verschijnt een nieuwe Daily. Na afloop zie je de bron bij elk antwoord.',
        'A new Daily arrives at midnight. After you play, you can check the source for each answer.')}</p>
      <div class="page-actions">${action(href('how'), names.how)}
        <a class="subtle" href="${classic()}">Netto Classic ${icon('arrow')}</a></div>
      <details><summary>${t('Makers en licenties','Credits and licenses')}</summary>
        <p>${t('Netto is gemaakt door B-Force.', 'Netto is made by B-Force.')}</p>
        <p>${t('Gemaakt met','Made with')} <a href="${asset('vendor/three.LICENSE.txt')}">Three.js</a>, <a href="${asset('vendor/archivo-black.OFL.txt')}">Archivo Black</a> ${t('en','and')} <a href="${asset('vendor/space-grotesk.OFL.txt')}">Space Grotesk</a>. ${t('De foto van de Mona Lisa is rechtenvrij (C2RMF, Wikimedia Commons).','The photo of the Mona Lisa is in the public domain (C2RMF, Wikimedia Commons).')}</p>
      </details>
    </section>`;
}

export function showPage(page) {
  ({ how, settings:preferences, about })[page](setupPage(page));
}
