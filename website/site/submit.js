// Een speler stuurt een vraag in. Die komt in de Vragenbank bij Inbox, na supabase/submit_question.sql.
import { $, setupPage, title, names } from './ui.js';
import { t } from './taal.js';
import { online } from './others.js';
import { pastDays, photoRow, practiceRow } from './photos.js';

// Vragen die een goed voorbeeld zijn: [puzzel, vraag]. Ze komen pas op de pagina als hun dag voorbij is.
const wanted = [[1,2], [13,0], [2,1]];
function examples() {
  const past = new Map(pastDays().map(({ puzzle }) => [puzzle.id, puzzle]));
  const rows = wanted.filter(([id]) => past.has(id)).map(([id, i]) => photoRow(id, i, past.get(id).items[i].q));
  return [...rows, ...[0,1,2].map(practiceRow)].slice(0, 3).join('');
}

export function showSubmit() {
  const page = setupPage('submit');
  page.innerHTML = title(names.submit) + `<div class="sides"><form class="join send">
    <label>${t('Je vraag', 'Your question')}
      <textarea name="question" rows="3" maxlength="200" required placeholder="${t('Hoeveel ballonnen tilden een man in een tuinstoel op?', 'How many balloons lifted a man in a lawn chair?')}"></textarea></label>
    <label>${t('Antwoord', 'Answer')} <small>${t('een heel getal, mag leeg', 'a whole number, optional')}</small>
      <input name="answer" inputmode="numeric" autocomplete="off" maxlength="20"></label>
    <label>${t('Waar vond je dit?', 'Where did you find it?')} <small>${t('een link of boek, mag leeg', 'a link or book, optional')}</small>
      <input name="source" autocomplete="off" maxlength="300"></label>
    <p role="status">${t('Vul geen persoonlijke gegevens in.', 'Please leave out personal details.')}</p>
    <button class="action primary">${t('Verstuur', 'Send')}</button></form>
    <section class="panel">
      <h2>${t('Wat is een goede vraag?', 'What makes a good question?')}</h2>
      <ul class="plain">
        <li>${t('Het antwoord is één heel getal.', 'The answer is one whole number.')}</li>
        <li>${t('Je kunt erover nadenken, ook als je het niet weet.', 'You can reason about it, even if you don’t know it.')}</li>
        <li>${t('Het antwoord is over tien jaar nog hetzelfde.', 'The answer will be the same in ten years.')}</li>
      </ul>
      <h3>${t('Bijvoorbeeld', 'For example')}</h3>
      ${examples()}
    </section></div>`;
  const form = $('.send'), say = form.querySelector('[role=status]'), button = form.querySelector('button');
  const wrong = (text, field) => { say.className = 'wrong'; say.textContent = text; field?.focus(); };
  form.onsubmit = async event => {
    event.preventDefault();
    const { question, answer, source } = form.elements;
    const asked = question.value.trim().replace(/\s+/g, ' '), digits = answer.value.trim().replace(/[\s,.](?=\d{3}(\D|$))/g, '');
    if (asked.length < 8) return wrong(t('Schrijf je vraag voluit.', 'Please write your question in full.'), question);
    if (digits && !/^\d{1,15}$/.test(digits)) return wrong(t('Het antwoord moet een heel getal zijn.', 'The answer must be a whole number.'), answer);
    button.disabled = true;
    let result = null;
    try {
      if (online()) result = await window.nettoUsageClient.ask('netto_submit_question',
        { p_question:asked, p_answer:digits ? Number(digits) : null, p_source:source.value.trim() });
    } catch { /* geen verbinding: zelfde melding als hieronder */ }
    button.disabled = false;
    if (!form.isConnected) return;
    if (result === 'busy') return wrong(t('Er komen nu veel vragen binnen. Probeer het over een uur opnieuw.', 'We are getting a lot of questions. Please try again in an hour.'));
    if (result !== 'ok') return wrong(t('Versturen lukt niet. Je vraag staat er nog; probeer het later opnieuw.', 'Could not send. Your question is still here, so please try again later.'));
    form.reset();
    say.className = 'sent';
    say.textContent = t('Bedankt! Je vraag is binnen.', 'Thanks. We’ve got your question.');
  };
}
