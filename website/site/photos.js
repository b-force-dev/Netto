// Foto's op de gewone pagina's. Alleen van vragen die je al speelde: zo verklapt geen pagina iets.
import { picture } from './catalog.js';

const photo = (id, i) => `<img class="photo" src="${picture(id, i)}" alt="" width="390" height="520" loading="lazy" decoding="async">`;

// Een vraag met zijn foto, en rechts eventueel iets erbij. Met een adres is de hele regel een link.
export const photoRow = (id, i, text, right = '', url = '') =>
  `<${url ? `a href="${url}"` : 'div'} class="photo-row">${photo(id, i)}<span>${text}</span>${right}</${url ? 'a' : 'div'}>`;
