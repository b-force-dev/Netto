// Een berichtje op het startscherm: een ingestuurde vraag is goedgekeurd, of B‑Force heeft iets te zeggen (supabase/news.sql).
import { esc, icon } from './ui.js';
import { t } from './taal.js';
import { read, results, write } from './store.js';
import { ask, online } from './session.js';

// Vragen die in deze browser zijn ingestuurd: { id, q }. Met die code hoort alleen deze browser hoe het afloopt.
const mine = () => read('questions', []);
export const remember = (id, q) => write('questions', [...mine(), { id, q }].slice(-20));
const drop = ids => write('questions', mine().filter(({ id }) => !ids.includes(id)));

export async function news() {
  if (!online()) return;
  const data = await ask('netto_news', { p_questions:mine().map(({ id }) => id) });
  if (!data) return;
  const answers = data.questions ?? {};
  drop(Object.keys(answers).filter(id => answers[id] === 'no'));
  const cards = mine().filter(({ id }) => answers[id] === 'yes').map(({ id, q }) => ({
    title:t('Je vraag is goedgekeurd', 'Your question was approved'), text:q, done:() => drop([id]) }));
  const { id, text } = data.message ?? {};
  // Een bericht is voor wie al eens speelde; een nieuwe speler ziet eerst alleen de Daily.
  if (id && results('daily').length && read('news') !== id) cards.push({ title:t('Bericht van B‑Force', 'A note from B‑Force'), text, done:() => write('news', id) });
  show(cards);
}

function show([card, ...rest]) {
  document.querySelector('.news')?.remove();
  if (!card || document.body.dataset.page !== 'home') return;
  document.querySelector('.intro-day').insertAdjacentHTML('beforebegin', `<aside class="news" aria-label="${card.title}">
    <div><b>${card.title}</b><p>${esc(card.text)}</p></div>
    <button type="button" aria-label="${t('Sluiten', 'Close')}">${icon('exit')}</button></aside>`);
  const button = document.querySelector('.news button');
  button.onclick = () => {
    const keyboard = button.matches(':focus-visible');
    card.done();
    show(rest);
    if (keyboard) (document.querySelector('.news button') ?? document.querySelector('.start a'))?.focus();
  };
}
