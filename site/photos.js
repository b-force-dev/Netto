// Foto's op de gewone pagina's. Alleen van dagen die voorbij zijn of van de oefenpuzzel: zo verklapt geen pagina iets.
import { dateKey, firstDay, shiftDay } from './rules.js';
import { read } from './store.js';
import { covers, picture, puzzleOf } from './catalog.js';
import { practice } from './practice.js';
import { dateText, href, icon } from './ui.js';

const photo = (id, i) => `<img class="photo" src="${picture(id, i)}" alt="" width="390" height="520" loading="lazy" decoding="async">`;

// De laatste dagen voor vandaag, nieuwste eerst. Een puzzel die vandaag terugkomt, doet niet mee.
export function pastDays(most = 100) {
  const now = puzzleOf(dateKey()).id, days = [];
  for (let day = shiftDay(dateKey(), -1); day >= firstDay && days.length < most; day = shiftDay(day, -1)) {
    const puzzle = puzzleOf(day);
    if (puzzle && puzzle.id !== now) days.push({ day, puzzle, score:read('result.daily.' + day)?.score });
  }
  return days;
}
// Een vraag met zijn foto, en rechts eventueel iets erbij. Met een adres is de hele regel een link.
export const photoRow = (id, i, text, right = '', url = '') =>
  `<${url ? `a href="${url}"` : 'div'} class="photo-row">${photo(id, i)}<span>${text}</span>${right}</${url ? 'a' : 'div'}>`;
export const dayRow = ({ day, puzzle, score }, from) => {
  const i = covers[puzzle.id];
  return photoRow(puzzle.id, i, `<small>${dateText(day, { weekday:'long', month:'long', day:'numeric' })}</small>${puzzle.items[i].q}`,
    score == null ? icon('next') : `<b>${score}/100</b>`, href('', { daily:day, from }));
};
export const practiceRow = i => photoRow(practice.id, i, practice.items[i].q);
// Een rij van de laatste dagen, elk met foto, datum, score en vraag.
export const dayCards = (heading, days) => days.length ? `<section class="past"><h2>${heading}</h2><div>${days.map(dayCard).join('')}</div></section>` : '';
const dayCard = ({ day, puzzle, score }) => {
  const i = covers[puzzle.id];
  return `<a href="${href('', { daily:day })}">${photo(puzzle.id, i)}<small>${dateText(day)}${score == null ? '' : ' · ' + score + '/100'}</small>${puzzle.items[i].q}</a>`;
};
