import { $, setupPage, title, action, href, names, icon, esc, copy } from './ui.js';
import { NL, t } from './taal.js';
import { dateKey } from './rules.js';
import { read, write, settings, configure, clearProgress, canSave } from './store.js';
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
      <details><summary>${t('Hoe speel ik de andere spelvormen?', 'How do the other modes work?')}</summary>
        <p>${t('Bij Zoek het verband verwissel je vragen en kies je zelf het rekenteken. Ook een omgekeerde som kan goed zijn. In Kettingen beantwoord je vier vragen en reken je van links naar rechts.',
             'In Find the connection, swap questions and choose a sign. Inverse equations work too. Chains have four questions and are evaluated from left to right.')}</p>
        <p>${t('In de Puzzelrace probeer je zo veel mogelijk punten te halen voor de tijd om is.',
             'In Puzzle Race, score as many points as possible before time runs out.')}</p></details>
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
      <p>${t('Deze browser bewaart je scores, reeks en instellingen.', 'This browser stores your scores, streak and settings.')}</p>
      <div class="page-actions">${action(href('stats'),names.stats,'arrow','quiet')}
      <button class="subtle danger" id="clear-data">${t('Voortgang wissen','Clear progress')}</button></div>
    </section>
    <dialog aria-labelledby="confirm-title"><form method="dialog">
      <h2 id="confirm-title">${t('Voortgang wissen?', 'Clear progress?')}</h2>
      <p>${t('Je wist je scores, reeks, open spellen en kladblok in deze browser. Je instellingen blijven bewaard.',
        'This deletes your scores, streak, unfinished games and draft in this browser. Your settings will be kept.')}</p>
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
      <p>${t('Elke nacht om twaalf uur verschijnt een nieuwe Daily. Na afloop zie je de bron bij elk antwoord. Je scores en reeks blijven in deze browser.',
        'A new Daily arrives at midnight. After you play, you can check the source for each answer. Your scores and streak stay in this browser.')}</p>
      <div class="page-actions">${action(href('how'), names.how)}
        <a class="subtle" href="${classic()}">Netto Classic ${icon('arrow')}</a></div>
      <details><summary>${t('Makers en licenties','Credits and licenses')}</summary>
        <p>${t('Netto is gemaakt door B-Force.', 'Netto is made by B-Force.')}</p>
        <p>${t('Gemaakt met','Made with')} <a href="${asset('vendor/three.LICENSE.txt')}">Three.js</a>, <a href="${asset('vendor/archivo-black.OFL.txt')}">Archivo Black</a> ${t('en','and')} <a href="${asset('vendor/space-grotesk.OFL.txt')}">Space Grotesk</a>. ${t('De foto van de Mona Lisa is rechtenvrij (C2RMF, Wikimedia Commons).','The photo of the Mona Lisa is in the public domain (C2RMF, Wikimedia Commons).')}</p>
      </details>
    </section>`;
}

function submit(page) {
  const draft = read('question', {});
  page.innerHTML = title(names.submit) +
    `<form id="idea" class="form">
      <p>${t('Noem de eenheid in je vraag. Kies een positief geheel getal als antwoord.', 'Include the unit in your question. The answer must be a positive whole number.')}</p>
      <label>${t('Vraag','Question')}<textarea required name="question" rows="2" maxlength="300">${esc(draft.question)}</textarea></label>
      <div class="idea-fields"><label>${t('Antwoord','Answer')}<input type="text" name="answer" pattern="[1-9][0-9]{0,8}" required inputmode="numeric" maxlength="9" value="${esc(draft.answer)}"></label>
      <label>${t('Bron','Source')}<input type="url" name="source" placeholder="https://" pattern="https?://.+" required maxlength="600" value="${esc(draft.source)}"></label></div>
      <div class="page-actions">
        <button class="action primary">${t('Kopieer vraag','Copy question')}${icon('copy')}</button>
        <button class="subtle" type="button" id="clear-idea">${t('Leegmaken','Clear')}</button>
      </div>
      <small role="status" id="draft-status"></small>
    </form>`;
  const local = t('Je concept blijft in deze browser. Er wordt niets verstuurd.', 'Your draft stays in this browser. Nothing is sent.');
  $('#draft-status').textContent = local;
  const form = $('#idea');
  form.oninput = () => {
    write('question', Object.fromEntries(new FormData(form)));
    $('#draft-status').textContent = canSave() ? t('Concept opgeslagen in deze browser.','Draft saved in this browser.') : local;
  };
  form.onsubmit = e => {
    e.preventDefault();
    copy(form.querySelector('button'), Array.from(new FormData(form).values()).join('\n'));
  };
  $('#clear-idea').onclick = () => {
    for (const field of form.querySelectorAll('input,textarea')) field.value = '';
    write('question', null);
    $('#draft-status').textContent = local;
    form.elements.question.focus();
  };
}

export function showPage(page) {
  ({ how, settings:preferences, submit, about })[page](setupPage(page));
}
