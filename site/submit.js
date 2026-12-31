// Een speler stuurt een vraag in. Die komt in de Vragenbank bij Inbox, na supabase/submit_question.sql.
import { $, setupPage, names } from './ui.js';
import { t } from './taal.js';
import { online } from './others.js';
import { poster } from './home.js';
import { practice } from './practice.js';

export function showSubmit() {
  const page = setupPage('submit');
  page.innerHTML = `<section class="intro-day"><h1>${names.submit}</h1>
    <p>${t('Een goede vraag heeft één heel getal als antwoord. Je kunt erover nadenken, en over tien jaar is het antwoord nog hetzelfde.',
      'A good question has one whole number as its answer. You can reason about it, and the answer will be the same in ten years.')}</p>
    <form class="join send">
    <label>${t('Je vraag', 'Your question')}
      <textarea name="question" rows="2" maxlength="200" required placeholder="${practice.items[0].q}"></textarea></label>
    <div class="pair"><label>${t('Antwoord', 'Answer')} <small>${t('een heel getal, mag leeg', 'a whole number, optional')}</small>
      <input name="answer" inputmode="numeric" autocomplete="off" maxlength="20"></label>
    <label>${t('Waar vond je dit?', 'Where did you find it?')} <small>${t('een link of boek, mag leeg', 'a link or book, optional')}</small>
      <input name="source" autocomplete="off" maxlength="300"></label></div>
    <p role="status">${t('Vul geen persoonlijke gegevens in.', 'Please leave out personal details.')}</p>
    <button class="action primary">${t('Verstuur', 'Send')}</button></form></section>`;
  poster('submit');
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
