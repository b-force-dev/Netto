// Het 3D-toneel van het startscherm gaat mee het spel in. De motor en de eerste vraag zijn er dan al als iemand op Play drukt.
import { params } from './address.js';

// Het speelscherm uit index.html. Een andere pagina haalt dat uit het document, dus bewaar het meteen.
export const gameScreen = document.querySelector('#game-screen')?.content;

let kept = null;
// { puzzle, box, side, colour, scene, opening }: box is het vak met het canvas, side het vak met de tekst, opening belooft de scène.
export const keep = stage => { kept = stage; };
export function take(puzzle) {
  const stage = kept?.puzzle === puzzle && kept.box.isConnected ? kept : null;
  kept = null;
  return stage;
}
// Een ander adres zonder de pagina opnieuw te laden. Terug in de browser laadt wel gewoon opnieuw (site.js).
export function move(url) {
  history.pushState(null, '', url);
  for (const key of [...params.keys()]) params.delete(key);
  for (const [key, value] of new URLSearchParams(location.search)) params.set(key, value);
}
// Eén rustig moment van de pagina.
export const calmly = () => new Promise(done => (window.requestIdleCallback || setTimeout)(done));
