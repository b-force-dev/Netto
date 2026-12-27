import { $, setupPage, title, action, href, names, icon, esc, copy } from './ui.js';
import { NL, t } from './taal.js';
import { dateKey } from './rules.js';
import { read, write, settings, configure, clearProgress, canSave } from './store.js';
import { drawing } from './art.js';

function how(page) {
  // Voorbeeld uit data/netto_practice_puzzles.js, practice-01.
  const steps = [
    [t('Schat drie antwoorden','Estimate three answers'),
      t('Geef per vraag een heel getal. Tik op een vakje om terug te gaan. Je mag een vraag even overslaan.',
        'Enter a whole number for each question. Tap a tile to go back. You can skip a question and return to it later.')],
    [t('Maak de som kloppend','Make the sum fit'),
      t('De drie antwoorden vormen samen een som. Pas je getallen aan met het toetsenbord of houd + of − ingedrukt.',
        'The answers form an equation. Type to adjust your numbers, or hold + or −.')],
    [t('Lever één keer in','Submit once'),
      t('Nu zie je de echte antwoorden. Hoe dichter je bij elk antwoord zit, hoe hoger je score. Drie keer precies goed levert 100 punten op.',
        'The real answers are revealed. The closer each estimate, the higher your score. Get all three exactly right for 100 points.')],
  ];
  page.innerHTML = title(names.how) +
    `<div class="split instructions"><ol class="steps">${steps.map(([heading,text],i) =>
      `<li><b>${i+1}</b><div><h2>${heading}</h2><p>${text}</p></div></li>`).join('')}</ol>
      <section class="panel example">
        <h2>${t('Probeer het eens','Try it out')}</h2>
        <p>${t('Een jaar heeft 12 maanden. Een boter-kaas-en-eierenbord heeft 9 vakjes. Hoeveel kaarten zitten er in een standaard Uno-spel?',
          'A year has 12 months. A tic-tac-toe board has 9 squares. How many cards are in a standard Uno deck?')}</p>
        <div class="sample"><b>12</b> × <b>9</b> <span id="equals">≠</span> <b id="example-count">107</b></div>
        <div class="sample-tools"><button aria-label="${t('Minder','Less')}">−</button>
          <strong id="feedback" aria-live="polite">${t('Maak de som kloppend','Make the sum fit')}</strong>
          <button aria-label="${t('Meer','More')}">+</button></div>
        ${action(href('',{daily:dateKey()}),t('Naar de Daily','Go to the Daily'),'play')}
      </section>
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
        <p>${t('In de Puzzelrace probeer je zo veel mogelijk punten te halen voor de tijd om is. Online duels en Live rondes gebruiken hier lokale voorbeelden.',
             'In Puzzle Race, score as many points as possible before time runs out. Online duels and Live Rounds use local examples here.')}</p></details>
    </div>`;
  let n = 107;
  const buttons = page.querySelectorAll('.sample-tools button');
  buttons.forEach((b,i) => b.onclick = () => {
    n = Math.min(999, Math.max(1, n + (i ? 1 : -1)));
    $('#example-count').textContent = n;
    $('#equals').textContent = n === 108 ? '=' : '≠';
    $('#feedback').textContent = n === 108 ? t('De som klopt!', 'It fits!') : t('Maak de som kloppend','Make the sum fit');
    $('.sample').classList.toggle('correct',n === 108);
    buttons[0].disabled = n === 1;
    buttons[1].disabled = n === 999;
  });
}

function preferences(page) {
  const options = settings();
  const switches = [
    ['sound','sound',t('Geluid','Sound'),t('Geluidseffecten tijdens het spelen','Sound effects while playing')],
    ['motion','motion',t('Animaties','Animation'),t('Beweging en de uitgebreide onthulling','Motion and the full reveal')],
    ['worlds','cube',t('3D-werelden','3D worlds'),t('Voor de startpagina en puzzels 1, 5 en 13','For the home page and puzzles 1, 5 and 13')],
  ];
  page.innerHTML = title(names.settings) + `
    <div class="split preferences"><section class="panel">
      <div class="language"><h2>${icon('globe')}${t('Taal','Language')}</h2>
        <div class="filters"><button lang="nl" data-lang="nl" aria-pressed="${NL}">Nederlands</button>
          <button lang="en" data-lang="en" aria-pressed="${!NL}">English</button></div></div>
      ${switches.map(([key,glyph,label,note]) => `<label class="setting">${icon(glyph)}
        <span><b>${label}</b><small>${note}</small></span><input type="checkbox" role="switch" name="${key}" ${options[key] ? 'checked':''}></label>`).join('')}
    </section>
    <section class="panel data-panel">
      <h2>${t('Op dit apparaat','On this device')}</h2>
      <p>${t('Je scores, je reeks en je instellingen blijven in deze browser. Je hebt geen account nodig.',
        'Your scores, streak and settings stay in this browser. You don’t need an account.')}</p>
      ${action(href('stats'),names.stats,'stats','quiet')}
      <button class="subtle danger" id="clear-data">${t('Lokale voortgang wissen','Clear local progress')}</button>
      <p role="status" id="saved"></p>
    </section></div>
    <dialog aria-labelledby="confirm-title"><form method="dialog">
      <h2 id="confirm-title">${t('Voortgang wissen?', 'Clear progress?')}</h2>
      <p>${t('Alle scores, open spellen, je reeks en je eigen vraag in dit prototype gaan verloren. Je instellingen blijven bewaard.',
        'This will remove all scores, games in progress, your streak and your question in this prototype. Your settings will be kept.')}</p>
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
  const dialog = $('dialog');
  $('#clear-data').onclick = () => { dialog.returnValue = ''; dialog.showModal(); };
  dialog.onclose = () => {
    if (dialog.returnValue === 'delete') { clearProgress(); location.reload(); }
  };
}

function about(page) {
  page.innerHTML = title(names.about) + `
    <div class="split">
      <section class="panel about">
        ${drawing('planet')}
        <h2>${t('Een spel over schatten', 'A game of estimates')}</h2>
        <p>${t('Wat hebben bliksemflitsen, puppy’s en Concordes met elkaar te maken? Hun aantallen vormen samen één som. Bij Netto zoek je uit welke getallen daarbij passen.',
          'What do lightning flashes, puppies and Concordes have in common? Their numbers make an equation. In Netto you work out which numbers fit.')}</p>
        ${action(href('how'), names.how)}
      </section>
      <section class="panel about">
        <h2>${t('Dit prototype', 'This prototype')}</h2>
        <p>${t('De Daily wisselt om middernacht en gebruikt de 18 puzzels uit de bibliotheek. De puzzels met het 3D-teken hebben een eigen wereld.',
          'The Daily changes at midnight and rotates through the 18 library puzzles. Puzzles with the 3D symbol have their own world.')}</p>
        <p>${t('Je speelt lokaal. De scores blijven in je eigen browser. Online duels en Live rondes zijn demo’s. Bronlinks bij de antwoorden openen de oorspronkelijke websites.',
          'You play locally. Scores stay in your browser. Online duels and Live Rounds are demos. Source links in the results open the original websites.')}</p>
        <p>${t('Gemaakt met','Made with')} <a href="vendor/three.LICENSE.txt">Three.js</a>, <a href="vendor/archivo-black.OFL.txt">Archivo Black</a> ${t('en','and')} <a href="vendor/space-grotesk.OFL.txt">Space Grotesk</a>.</p>
      </section>
    </div>`;
}

function submit(page) {
  const draft = read('question', {});
  page.innerHTML = title(names.submit) +
    `<div class="split"><form id="idea" class="panel form">
      <label>${t('Vraag','Question')}<textarea required name="question" rows="3" maxlength="300">${esc(draft.question)}</textarea></label>
      <label>${t('Antwoord','Answer')}<input type="text" name="answer" pattern="[1-9][0-9]{0,8}" required inputmode="numeric" maxlength="9" value="${esc(draft.answer)}"></label>
      <label>${t('Bron','Source')}<input type="url" name="source" placeholder="https://" pattern="https?://.+" required maxlength="600" value="${esc(draft.source)}"></label>
      <div class="page-actions">
        <button class="action primary">${t('Kopieer vraag','Copy question')}${icon('copy')}</button>
        <button class="subtle" type="button" id="clear-idea">${t('Leegmaken','Clear')}</button>
      </div>
      <small role="status" id="draft-status"></small>
    </form>
    <section class="panel about">
      ${drawing('book')}<h2>${t('Jouw idee','Your idea')}</h2>
      <p>${t('Bedenk een vraag met één positief, heel getal als antwoord. Noem de eenheid en voeg een betrouwbare bron toe.',
        'Write a question with one positive whole number as the answer. Include the unit and a reliable source.')}</p>
      <p>${t('Dit is een lokaal kladblok. Je concept blijft in deze browser. Er wordt niets verstuurd.',
        'This is a local draft. It stays in this browser. Nothing is sent.')}</p>
    </section></div>`;
  const form = $('#idea');
  form.oninput = () => {
    write('question', Object.fromEntries(new FormData(form)));
    $('#draft-status').textContent = canSave() ? t('Concept opgeslagen','Draft saved') : '';
  };
  form.onsubmit = e => {
    e.preventDefault();
    copy(form.querySelector('button'), Array.from(new FormData(form).values()).join('\n'));
  };
  $('#clear-idea').onclick = () => {
    for (const field of form.querySelectorAll('input,textarea')) field.value = '';
    write('question', null);
    $('#draft-status').textContent = '';
    form.elements.question.focus();
  };
}

export function showPage(page) {
  ({ how, settings:preferences, submit, about })[page](setupPage(page));
}
