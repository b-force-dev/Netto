// Een speler stuurt een vraag in. Die komt in de Vragenbank bij Inbox, na supabase/submit_question.sql.
import { $, setupPage, names } from './ui.js';
import { t } from './taal.js';
import { online } from './others.js';
import { poster } from './home.js';
import { practice } from './practice.js';
import { asset } from './address.js';
import { remember } from './news.js';

// Voor elke ingestuurde vraag valt er een knikker in de pot. Er zijn er twee; daarna vallen ze opnieuw.
let sent = 0;
function dropMarble() {
  const n = sent++ % 2 + 1;
  document.querySelector(`.marble-${n}`)?.remove();
  document.querySelector('.day').insertAdjacentHTML('beforeend', `<picture class="marble marble-${n}"><source media="(max-width:859px)" srcset="${asset(`pics/marble-${n}-tall.webp`)}">
    <img src="${asset(`pics/marble-${n}.webp`)}" alt="" width="1600" height="900"></picture>`);
  const marble = document.querySelector(`.marble-${n} img`);
  marble.decode().catch(() => {}).then(() => marble.classList.add('falls'));
  scrollTo({ top:0, behavior:document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth' });
}

export function showSubmit() {
  const page = setupPage('submit');
  page.innerHTML = `<section class="intro-day"><h1>${names.submit}</h1>
    <p>${t('Een goede vraag heeft één heel getal als antwoord. Je kunt erover nadenken, en over tien jaar is het antwoord nog hetzelfde.',
      'A good question has one whole number as its answer. You can reason about it, and the answer will be the same in ten years.')}</p>
    <form class="join send">
    <label><span>${t('Je vraag', 'Your question')} <b aria-hidden="true">*</b></span>
      <textarea name="question" rows="2" maxlength="200" required placeholder="${practice.items[0].q}"></textarea></label>
    <div class="pair"><label>${t('Antwoord', 'Answer')}
      <input name="answer" inputmode="numeric" autocomplete="off" maxlength="7"></label>
    <label>${t('Waar vond je dit?', 'Where did you find it?')}
      <input name="source" autocomplete="off" maxlength="300"></label></div>
    <p role="status"></p>
    <button class="action primary">${t('Verstuur', 'Send')}</button></form></section>`;
  poster('submit');
  const form = $('.send'), say = form.querySelector('[role=status]'), button = form.querySelector('button');
  // Een fout staat bij zijn veld, zodat je hem ook op een kleine telefoon ziet.
  const wrong = (text, field) => {
    if (field) field.closest('label').append(say); else button.before(say);
    say.className = 'wrong';
    say.textContent = text;
    (field || button).focus();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const { question, answer, source } = form.elements;
    const asked = question.value.trim().replace(/\s+/g, ' '), digits = answer.value.trim().replace(/[\s,.](?=\d{3}(\D|$))/g, '');
    if (asked.length < 8) return wrong(t('Schrijf je vraag voluit.', 'Please write your question in full.'), question);
    if (digits && !/^\d{1,15}$/.test(digits)) return wrong(t('Het antwoord moet een heel getal zijn.', 'The answer must be a whole number.'), answer);
    // Meer past in het spel ook niet in een vakje.
    if (Number(digits) > 999999) return wrong(t('Het antwoord mag hooguit 999.999 zijn.', 'The answer can be up to 999,999.'), answer);
    button.disabled = true;
    let result = null;
    try {
      if (online()) result = await window.nettoUsageClient.ask('netto_submit_question',
        { p_question:asked, p_answer:digits ? Number(digits) : null, p_source:source.value.trim() });
    } catch { /* geen verbinding: zelfde melding als hieronder */ }
    button.disabled = false;
    if (!form.isConnected) return;
    if (result === 'busy') return wrong(t('Er komen nu veel vragen binnen. Probeer het over een uur opnieuw.', 'We are getting a lot of questions. Please try again in an hour.'));
    if (!/^[0-9a-f-]{36}$/.test(result)) return wrong(t('Versturen lukt niet. Je vraag staat er nog; probeer het later opnieuw.', 'Could not send. Your question is still here, so please try again later.'));
    remember(result, asked);
    form.reset();
    form.prepend(say); // bovenaan, bij de knikker die valt
    say.className = 'sent';
    say.textContent = t('Bedankt! Je vraag is binnen. Keuren we hem goed, dan zie je dat hier op het startscherm.', 'Thanks. We’ve got your question. If we approve it, you’ll see a note on the home page.');
    say.tabIndex = -1;
    say.focus({ preventScroll:true });
    dropMarble();
  };
}
