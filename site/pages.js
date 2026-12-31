import { $, setupPage, title, action, href, names, params } from './ui.js';
import { fmt, t } from './taal.js';
import { dateKey } from './rules.js';
import { settings, configure, clearProgress, canSave } from './store.js';
import { asset } from './address.js';
import { account } from './session.js';
import { practice } from './practice.js';
import { dayCards, pastDays, photoRow } from './photos.js';

function how(page) {
  // Wie een uitdaging kreeg en eerst de uitleg leest, gaat daarna verder met diezelfde uitdaging.
  const vs = params.get('vs');
  const steps = [
    t('Schat voor elke vraag een heel getal.', 'Answer each question with a whole number.'),
    t('Pas je drie antwoorden aan tot de som klopt.', 'Adjust your three answers until they add up.'),
    t('Lever één keer in. Hoe dichter je bij elk antwoord zit, hoe hoger je score.',
      'Submit once. The closer each guess, the higher your score.'),
  ];
  // Gokken bij de oefenpuzzel, niet de antwoorden. De 100 bij de boom wordt 110, want dan klopt de som.
  const guesses = ['<b>60</b>', '<b>+ 50</b>', '<b><s>100</s> 110</b>'];
  page.innerHTML = title(names.how) +
    `<div class="sides"><div><ol class="steps">${steps.map(text => `<li>${text}</li>`).join('')}</ol>
    <div class="page-actions try">
      ${action(href('', { practice:1, vs }), t('Probeer een oefenpuzzel', 'Try a practice puzzle'), 'play')}
      ${action(vs ? href('', { vs }) : href('', { daily:dateKey() }), t('Speel de Daily', 'Play the Daily'), 'arrow', 'quiet')}
    </div></div>
    <section class="panel example">
      <h2>${t('Stel, dit zijn je gokken', 'Say these are your guesses')}</h2>
      ${practice.items.map((item, i) => photoRow(practice.id, i, item.q, guesses[i])).join('')}
      <p>${t('Met 100 klopte de som niet. Met 110 wel.', '100 didn’t add up. 110 does.')}</p>
    </section></div>
    <div class="questions">
      <details open><summary>${t('Hoe werkt mijn score?', 'How is my score calculated?')}</summary>
        <p>${t('Per vraag kun je 100 punten halen. Hoe dichter je bij het echte antwoord zit, hoe meer punten. Stel, het echte antwoord is 100:',
          'Each question is worth up to 100 points. The closer you are to the real answer, the more you get. Say the real answer is 100:')}</p>
        <dl class="points">${[[100, 100], [90, 90], [50, 50], [200, 50], [1000, 10]].map(([guess, points]) =>
          `<div><dt>${t('Jij zegt', 'You say')} <b>${fmt(guess)}</b></dt><dd>${points}<small> ${t('punten', 'points')}</small></dd></div>`).join('')}</dl>
        <p>${t('De helft of het dubbele is dus allebei 50 punten. Je score is het gemiddelde van je drie vragen. Alleen als alle drie precies goed zijn, krijg je 100.',
          'So half the answer and double the answer both get 50. Your score is the average of your three questions. You only get 100 if all three are exactly right.')}</p></details>
      <details><summary>${t('Wat telt voor mijn reeks?', 'What counts towards my streak?')}</summary>
      <p>${t('Maak de Daily af vóór middernacht op je eigen klok. Elke dag telt één keer, ongeacht je score. Eerdere dagen kun je nog spelen via de kalender.',
       'Finish the Daily before midnight, your time. Each day counts once, whatever your score. You can still play previous days in the calendar.')}</p></details>
    </div>`;
}

function preferences(page) {
  const options = settings(), me = account();
  const switches = [
    ['motion',t('Animaties','Animations'),t('Beweging in de beelden en op de pagina’s.','Movement in the pictures and on the pages.')],
    ['worlds',t('3D-werelden','3D worlds'),t('Uit: een foto bij elke vraag.','Off: a still picture for each question.')],
    ['calculator',t('Rekenmachine','Calculator'),t('Staat rechtsonder tijdens het spelen.','In the bottom right corner while you play.')],
    ['keys',t('Cijfers op het scherm','Number keys on screen'),t('Handig op een aanraakscherm.','Handy on a touchscreen.')],
  ];
  page.innerHTML = title(names.settings) + `
    <div class="sides"><div><div class="preferences">
      ${switches.map(([key,label,about]) => `<label class="setting"><span>${label}${about ? `<small>${about}</small>` : ''}</span>
        <input type="checkbox" role="switch" name="${key}" ${options[key] ? 'checked':''}></label>`).join('')}
    </div>
    <p class="tip">${t('Speel je met een toetsenbord? Druk op <kbd>=</kbd> in een vakje, dan verandert dat getal zo dat je som klopt.','Playing with a keyboard? Press <kbd>=</kbd> in a box to change that number so it all adds up.')}</p>
    <p role="status" id="saved"></p></div>
    <section class="panel data-panel">
      <h2>${t('Op dit apparaat','On this device')}</h2>
      <p>${me ? t('Deze browser bewaart je scores, reeks en instellingen. Je uitslagen staan ook in je account. Log uit of verwijder je account om ze hier weg te halen.',
        'This browser stores your scores, streak and settings. Your results are also saved in your account. Log out or delete your account to remove them here.')
        : t('Deze browser bewaart je scores, reeks en instellingen. Om je uitslag met andere spelers te vergelijken, sturen we je antwoorden en score zonder naam mee. Op de ranglijst staat alleen wie een account maakt.',
        'This browser stores your scores, streak and settings. To compare your result with other players, your answers and score are sent without a name. You only appear on the leaderboard if you create an account.')}</p>
      <div class="page-actions">${action(href('stats'),names.stats,'arrow','quiet')}
      ${me ? action(href('account'), names.account, 'arrow', 'quiet') : `<button class="subtle danger" id="clear-data">${t('Voortgang wissen','Clear progress')}</button>`}</div>
    </section></div>
    <dialog aria-labelledby="confirm-title"><form method="dialog">
      <h2 id="confirm-title">${t('Voortgang wissen?', 'Clear progress?')}</h2>
      <p>${t('Je wist je scores, reeks en open spellen in deze browser. Je instellingen blijven bewaard.',
        'This deletes your scores, streak and unfinished games in this browser. Your settings will be kept.')}</p>
      <div class="page-actions"><button class="action quiet" value="cancel" autofocus>${t('Annuleren','Cancel')}</button>
      <button class="action remove" value="delete">${t('Wissen','Delete')}</button></div>
    </form></dialog>`;
  for (const input of page.querySelectorAll('[role=switch]')) input.onchange = () => {
    configure({[input.name]:input.checked});
    if (input.name === 'motion') document.documentElement.dataset.motion = input.checked ? 'on' : 'off';
    $('#saved').textContent = canSave() ? t('Opgeslagen','Saved') : '';
  };
  const dialog = $('dialog[aria-labelledby="confirm-title"]');
  if (!me) $('#clear-data').onclick = () => { dialog.returnValue = ''; dialog.showModal(); };
  dialog.onclose = () => {
    if (dialog.returnValue === 'delete') { clearProgress(); location.reload(); }
  };
}

function about(page) {
  page.innerHTML = title(names.about) + `
    <div class="sides"><section class="about">
      <p>${t('Hoe vaak bliksemt het elke seconde op aarde? Hoeveel puppy’s had het grootste nest? In Netto vormen drie antwoorden op zulke vragen samen één som.',
        'How many lightning flashes happen on Earth every second? How many puppies were in the biggest litter? In Netto, three answers like these have to add up.')}</p>
      <p>${t('Elke nacht om twaalf uur verschijnt een nieuwe Daily. Na afloop zie je de bron bij elk antwoord.',
        'A new Daily arrives at midnight. After you play, you can check the source for each answer.')}</p>
      <div class="page-actions">${action(href('how'), names.how)}${action(href('submit'), names.submit, 'pen', 'quiet')}</div>
    </section>
    <section class="panel">
      <h2>${t('Zo maken we een Daily', 'How we make a Daily')}</h2>
      <ol class="steps">
        <li>${t('We zoeken getallen waar je over kunt nadenken, met een bron.', 'We look for numbers you can reason about, each with a source.')}</li>
        <li>${t('We kiezen er drie die samen precies een som vormen.', 'We pick three that add up exactly.')}</li>
        <li>${t('We maken een 3D-beeld bij elke vraag.', 'We make a 3D picture for each question.')}</li>
      </ol>
    </section></div>
    ${dayCards(t('Eerdere Daily’s', 'Earlier Dailies'), pastDays(4))}
    <section class="about small-print">
      <p><a href="${href('privacy')}">Privacy</a></p>
      <details><summary>${t('Makers en licenties','Credits and licences')}</summary>
        <p>${t('Netto is gemaakt door B-Force.', 'Netto is made by B-Force.')}</p>
        <p>${t('Gemaakt met','Made with')} <a href="${asset('vendor/three.LICENSE.txt')}">Three.js</a>, <a href="${asset('vendor/archivo-black.OFL.txt')}">Archivo Black</a> ${t('en','and')} <a href="${asset('vendor/space-grotesk.OFL.txt')}">Space Grotesk</a>. ${t('De foto van de Mona Lisa is rechtenvrij (C2RMF, Wikimedia Commons).','The photo of the Mona Lisa is in the public domain (C2RMF, Wikimedia Commons).')}</p>
      </details>
    </section>`;
}

// Termijnen komen uit supabase/accounts.sql, daily_compare.sql en submit_question.sql. Verander je die, dan ook deze tekst.
function privacy(page) {
  const part = (heading, ...lines) => `<h2>${heading}</h2>${lines.map(line => `<p>${line}</p>`).join('')}`;
  const link = (id, text) => `<a href="${href(id)}">${text}</a>`;
  page.innerHTML = title(names.privacy) + `<section class="about privacy">
    ${part(t('Als je speelt', 'When you play'),
      t('We bewaren je drie antwoorden, je score en de dag onder een willekeurig nummer, zonder naam. Zo kun je je vergelijken met andere spelers.',
        'We save your three answers, your score and the day under a random number, without a name. That is how you can compare your result with other players.'),
      t('We tellen ook bezoeken, spellen, gedeelde uitslagen en installaties. Daar horen een ander willekeurig nummer, je eerste bezoek of niet, telefoon of computer, je taal en de site waar je vandaan kwam bij.',
        'We also count visits, games, shares and installs, with a second random number, whether it is your first visit, whether you use a phone or a computer, your language and the site you came from.'),
      t('Vraagt je browser om je niet te volgen? Dan bewaren we dit allebei niet, tenzij je een account maakt. Dan bewaren we wel je uitslagen.',
        'Does your browser ask sites not to track you? Then we save neither, unless you create an account. In that case we do save your results.'),
      t('Een vraag die je instuurt, bewaren we met het antwoord en de bron die je invult.', 'If you submit a question, we save it with the answer and source you enter.'))}
    ${part(t('Met een account', 'With an account'),
      t('Dan bewaren we ook je naam, je wachtwoord in onleesbare vorm en een code voor elke browser waarin je bent ingelogd. Iedereen kan je naam, score en reeks op de ranglijst zien.',
        'We also save your name, a scrambled form of your password and a code for each browser you are logged in on. Everyone can see your name, score and streak on the leaderboard.'))}
    ${part(t('Alleen in je browser', 'Only in your browser'),
      t('Je instellingen en spellen die nog niet af zijn. Zonder account staan ook je reeks en je statistieken alleen hier. We gebruiken geen cookies.',
        'Your settings and unfinished games. Without an account, your streak and statistics are only kept here too. We don’t use cookies.'))}
    ${part(t('Hoe lang', 'How long'),
      t('Een account blijft tot je het verwijdert. Een browser die je 180 dagen niet gebruikt, wordt uitgelogd. Uitslagen zonder account, bezoeken en ingestuurde vragen hebben geen vaste einddatum.',
        'An account stays until you delete it. A browser you haven’t used for 180 days is logged out. Results without an account, visit counts and submitted questions have no fixed end date.'),
      t('Tegen misbruik bewaren we een onleesbare code van je internetadres, en bij het inloggen ook van de naam die je invult. Die is hooguit een uur in gebruik. Daarna wordt hij gewist zodra een speler weer zoiets verstuurt.',
        'To stop abuse, we save a scrambled form of your IP address and, when you log in, of the name you enter. It is used for an hour at most. After that, it is deleted the next time any player sends the same kind of request.'))}
    ${part(t('Wie dit verwerkt', 'Who handles it'),
      t('De site staat op GitHub Pages en de gegevens staan bij Supabase. Beide krijgen je internetadres als je Netto opent. Er zijn geen advertenties en geen trackers van anderen.',
        'The site runs on GitHub Pages and the data is stored with Supabase. Both receive your IP address when you use Netto. There are no ads and no trackers from other companies.'))}
    ${part(t('Weghalen', 'How to remove it'),
      t(`Verwijder je account op de pagina ${link('account', 'Account')}. Je naam, wachtwoord en uitslagen gaan dan van onze server.`,
        `Delete your account on the ${link('account', 'Account page')}. That removes your name, password and results from our server.`),
      t(`Geen account? Kies Voortgang wissen bij ${link('settings', 'Instellingen')}. Deze browser krijgt dan een nieuw nummer voor je uitslagen. De oude uitslagen blijven staan, maar zijn niet meer aan je browser te koppelen.`,
        `No account? Choose Clear progress in ${link('settings', 'Settings')}. This browser then gets a new number for your results. The old results stay, but your browser no longer holds the number they belong to.`),
      t('Getelde bezoeken blijven staan. Het nummer daarvan haal je weg door in je browser de gegevens van deze site te wissen.',
        'Visit counts stay. To remove the number they use, clear this site’s data in your browser.'))}
    </section>`;
}

export function showPage(page) {
  ({ how, settings:preferences, about, privacy })[page](setupPage(page));
}
