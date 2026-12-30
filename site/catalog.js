import bank from './bank/library.js';
import { PUZZLES } from './puzzles.js';
import { translate, local, t } from './taal.js';
import { asset } from './address.js';

const worlds = translate(PUZZLES);
const worldArt = { 1: ['bolt', 'dog', 'jet'], 5: ['elephant', 'plane', 'paper'], 13: ['dog', 'plane', 'rocket'] };
function unpack(p) {
  const world = !p.items && worlds.find(item => p.id === item.id);
  return {
    ...p, ...world,
    items: (world || p).items.map((it, i) => ({
      ...it, q: local(it.q), fact: local(it.fact), name: local(it.name) || t('Vraag ', 'Question ') + (i + 1),
      lab: local(it.lab) || '', art: it.art || worldArt[p.id][i],
    })),
  };
}
const sets = {
  2: { palettes:['nebula','sunset','teal'], load:() => import('./mini/culture.js') },
  3: { palettes:['altitude','lagoon','summit'], load:() => import('./mini/journey.js') },
  4: { palettes:['teal','indigo','orchid'], load:() => import('./mini/years.js') },
  6: { palettes:['nebula','orchid','marine'], load:() => import('./mini/records.js') },
  7: { palettes:['sunset','teal','marine'], load:() => import('./mini/sizes.js') },
  8: { palettes:['sunset','lagoon','indigo'], load:() => import('./mini/ages.js') },
  9: { palettes:['marine','nebula','sunset'], load:() => import('./mini/editions.js') },
  10: { palettes:['teal','nebula','marine'], load:() => import('./mini/athletics.js') },
  11: { palettes:['lagoon','marine','indigo'], load:() => import('./mini/water.js') },
  12: { palettes:['nebula','sunset','teal'], load:() => import('./mini/devices.js') },
  14: { palettes:['indigo','summit','teal'], load:() => import('./mini/italy.js') },
  15: { palettes:['indigo','sunset','orchid'], load:() => import('./mini/liberty.js') },
  16: { palettes:['marine','lagoon','orchid'], load:() => import('./mini/heights.js') },
  17: { palettes:['nebula','marine','sunset'], load:() => import('./mini/family.js') },
  18: { palettes:['nebula','indigo','orchid'], load:() => import('./mini/nursery.js') },
};
export const library = bank.map(entry => {
  const puzzle = unpack(entry);
  const set = sets[puzzle.id];
  if (set) {
    puzzle.loadModels = set.load;
    puzzle.items.forEach((item,i) => { item.palette = set.palettes[i]; });
  }
  return puzzle;
});
// Het mooiste beeld van elke puzzel, voor het startscherm en voor de vraag van morgen: per puzzel het nummer van de vraag.
export const covers = { 1:2, 2:2, 3:1, 4:0, 5:0, 6:0, 7:2, 8:2, 9:1, 10:1, 11:1, 12:2, 13:2, 14:2, 15:2, 16:2, 17:2, 18:1 };

// Vaste foto van een onderwerp, zonder getal. Gemaakt uit het 3D-beeld zelf.
export const picture = (id, i) => asset(`pics/${id}-${i}.webp`);
// Haalt de 3D-code en modellen op. Het resultaat zet de beelden van deze puzzel op een canvas.
export async function loadScenes(puzzle) {
  const [{ scenes }, models] = puzzle.loadModels
    ? await Promise.all([import('./mini/scenes.js'), puzzle.loadModels()])
    : [await import('./scenes.js')];
  return (canvas, setColour) => scenes(puzzle, canvas, setColour, models?.default);
}
export const byNumber = (list, number) => list.find(p => p.id === Number(number));
