import { $, setupPage, title, action, href, names, params } from './ui.js';
import { fmt, t } from './taal.js';
import { dateKey, firstDay } from './rules.js';
import { practice } from './practice.js';
import { startTryout, tryout } from './tryout.js';
import { covers, puzzleOf } from './catalog.js';
import { backdrop } from './home.js';

function how(page) {
  // Wie een uitdaging kreeg en eerst de uitleg leest, gaat daarna verder met diezelfde uitdaging.
  const vs = params.get('vs');
  const steps = [
    t('Schat voor elke vraag een heel getal.', 'Guess a whole number for each question.'),
    t('Verander je antwoorden tot de som klopt: +, −, × of ÷. Tip bij ÷: begin met vraag 2 en 3 en vermenigvuldig ze.', 'Change your answers until the sum is right: +,\u00a0−,\u00a0×\u00a0or\u00a0÷. Tip for\u00a0÷: start with questions 2 and 3, then multiply them.'),
    t('Lever één keer in. Hoe dichter je bij elk antwoord zit, hoe hoger je score.',
      'You get one try. The closer each guess, the higher your score.'),
  ];
  page.innerHTML = `<div class="learn"><div>${title(names.how)}<ol class="steps">${steps.map(text => `<li>${text}</li>`).join('')}</ol></div>
    ${tryout()}
    <div class="page-actions try">
      ${action(href('', { practice:1, vs }), t('Probeer een oefenpuzzel', 'Try a practice puzzle'), 'play')}
      ${action(vs ? href('', { vs }) : href('', { daily:dateKey() }), t('Speel de Daily', 'Play the Daily'), 'arrow', 'quiet')}
    </div></div>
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
  startTryout();
}

function about(page) {
  // De eerste Daily, met de Concorde. Komt die puzzel vandaag terug, dan staat hier de oefenpuzzel: zo verklapt de pagina niets.
  const first = puzzleOf(firstDay), today = dateKey(), plane = today > firstDay && puzzleOf(today).id !== first.id;
  const [puzzle, at] = plane ? [first, covers[first.id]] : [practice, 2];
  page.innerHTML = `
    <section class="intro-day">
      <h1>${names.about}</h1>
      <p>${puzzle.items[at].q} ${t('Netto stelt elke dag drie van zulke vragen. Je antwoorden vormen samen één som, dus een getal dat je zeker weet, helpt je bij de rest.',
        'Netto asks three questions like this every day. Your answers must form one sum, so a number you are sure of helps you guess the rest.')}</p>
      <h2>${t('Zo maken we een Daily', 'How we make a Daily')}</h2>
      <p>${t('We zoeken getallen waar je over kunt nadenken, elk met een bron. We kiezen er drie die precies één som vormen en maken bij elke vraag een 3D-beeld. Om middernacht op jouw klok staat er een nieuwe.',
        'We look for numbers you can reason about, each with a source. We choose three that form one exact sum and make a 3D picture for each question. A new Daily starts at midnight, your time.')}</p>
      <h2>${t('Gratis', 'Free to play')}</h2>
      <p>${t(`Netto is gratis en heeft geen advertenties. Het is gemaakt door B‑Force. Wat we bewaren, staat op de pagina <a href="${href('privacy')}">Privacy</a>.`,
        `Netto is free and has no ads. It is made by B‑Force. The <a href="${href('privacy')}">Privacy page</a> says what we save.`)}</p>
      <div class="page-actions">${action(href('how'), names.how)}${action(href('submit'), names.submit, 'pen', 'quiet')}</div>
    </section>`;
  backdrop(puzzle, at, plane ? { photo:'about' } : {});
}

// Termijnen komen uit supabase/accounts.sql, daily_compare.sql en submit_question.sql. Verander je die, dan ook deze tekst.
function privacy(page) {
  const part = (heading, ...lines) => `<h2>${heading}</h2>${lines.map(line => `<p>${line}</p>`).join('')}`;
  const link = (id, text) => `<a href="${href(id)}">${text}</a>`;
  page.innerHTML = title(names.privacy) + `<section class="about privacy">
    ${part(t('Als je speelt', 'When you play'),
      t('We bewaren je drie antwoorden, je score, de dag en het tijdstip onder een willekeurig nummer, zonder naam. Zo kun je je vergelijken met andere spelers.',
        'We save your three answers, your score, the day and the time under a random number, without a name. That is how you can compare your result with other players.'),
      t('We tellen ook hoe vaak Netto per dag wordt geopend, gespeeld, gedeeld en geïnstalleerd, op een telefoon of een computer, en vanaf welke site mensen komen. Dat zijn alleen totalen, zonder nummer of naam.',
        'We also count how often Netto is opened, played, shared and installed each day, on phones and on computers, and which sites people come from. These are only totals, with no number or name.'),
      t('Vraagt je browser om je niet te volgen? Dan bewaren we dit allebei niet, tenzij je een account maakt. Dan bewaren we wel je uitslagen.',
        'Does your browser ask sites not to track you? Then we save none of this. If you create an account, we do save your results.'),
      t('Een vraag die je instuurt, bewaren we met het tijdstip en het antwoord en de bron die je invult. Je browser onthoudt een code, zodat je hoort of we hem goedkeuren.',
        'If you submit a question, we save it with the time and the answer and source you enter. Your browser keeps a code, so we can tell you if we approve it.'))}
    ${part(t('Met een account', 'With an account'),
      t('Dan bewaren we ook je naam, wanneer je het account maakte, het beeld dat je kiest, je wachtwoord in onleesbare vorm en een code voor elke browser waarin je bent ingelogd. Iedereen kan je naam, beeld, score en reeks op de ranglijst zien.',
        'We also save your name, when you created the account, the picture you choose, a scrambled form of your password and a code for each browser you are logged in on. Everyone can see your name, picture, score and streak on the leaderboard.'))}
    ${part(t('Alleen in je browser', 'Only in your browser'),
      t('Je instellingen en spellen die nog niet af zijn. Zonder account staan ook je reeks en je statistieken alleen hier. We gebruiken geen cookies.',
        'Your settings and unfinished games. Without an account, your streak and statistics are only kept here too. We don’t use cookies.'))}
    ${part(t('Hoe lang', 'How long'),
      t('Een account blijft tot je het verwijdert. Een browser die je 180 dagen niet gebruikt, wordt uitgelogd. Uitslagen zonder account, totalen en ingestuurde vragen hebben geen vaste einddatum.',
        'An account stays until you delete it. A browser you haven’t used for 180 days is logged out. Results without an account, totals and submitted questions have no fixed end date.'),
      t('Tegen misbruik bewaren we een onleesbare code van je internetadres, en bij het inloggen ook van de naam die je invult. Die is hooguit een uur in gebruik. Daarna wordt hij gewist zodra een speler weer zoiets verstuurt.',
        'To stop abuse, we save a scrambled form of your IP address and, when you log in, of the name you enter. We use it for an hour at most. It is then deleted as soon as any player sends the same kind of request.'))}
    ${part(t('Wie dit verwerkt', 'Who handles it'),
      t('De site staat op GitHub Pages en de gegevens staan bij Supabase. Beide krijgen je internetadres als je Netto opent. Er zijn geen advertenties en geen trackers van anderen.',
        'The site runs on GitHub Pages and the data is stored with Supabase. Both receive your IP address when you use Netto. There are no ads and no trackers from other companies.'))}
    ${part(t('Weghalen', 'How to remove it'),
      t(`Verwijder je account bij ${link('account', 'Account')}. Je naam, wachtwoord en uitslagen gaan dan van onze server.`,
        `Delete your account under ${link('account', 'Account')}. That removes your name, password and results from our server.`),
      t(`Geen account? Kies Voortgang wissen bij ${link('settings', 'Instellingen')}. Deze browser krijgt dan een nieuw nummer voor je uitslagen. De oude uitslagen blijven staan, maar zijn niet meer aan je browser te koppelen.`,
        `No account? Choose Clear progress in ${link('settings', 'Settings')}. This browser then gets a new number for your results. The old results stay, but your browser no longer holds the number they belong to.`))}
    </section>`;
}

export function showPage(page) {
  ({ how, about, privacy })[page](setupPage(page));
}
