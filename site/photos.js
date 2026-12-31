// Foto's op de gewone pagina's. Alleen van dagen die voorbij zijn of van de oefenpuzzel: zo verklapt geen pagina iets.
import { dateKey, firstDay, shiftDay } from './rules.js';
import { picture, puzzleOf } from './catalog.js';
import { practice } from './practice.js';

const photo = (id, i) => `<img class="photo" src="${picture(id, i)}" alt="" width="390" height="520" loading="lazy" decoding="async">`;

// De laatste dagen voor vandaag, nieuwste eerst. Een puzzel die vandaag terugkomt, doet niet mee.
export function pastDays(most = 100) {
  const now = puzzleOf(dateKey()).id, days = [];
  for (let day = shiftDay(dateKey(), -1); day >= firstDay && days.length < most; day = shiftDay(day, -1)) {
    const puzzle = puzzleOf(day);
    if (puzzle && puzzle.id !== now) days.push({ day, puzzle });
  }
  return days;
}
// Een vraag met zijn foto, en rechts eventueel iets erbij. Met een adres is de hele regel een link.
export const photoRow = (id, i, text, right = '', url = '') =>
  `<${url ? `a href="${url}"` : 'div'} class="photo-row">${photo(id, i)}<span>${text}</span>${right}</${url ? 'a' : 'div'}>`;
export const practiceRow = i => photoRow(practice.id, i, practice.items[i].q);
