import bank from './bank/library.js';
import { PUZZLES } from './puzzles.js';
import { translate, local, t } from './taal.js';
import { asset } from './address.js';
import { dailyId, dateKey, firstDay, shiftDay } from './rules.js';
import { read, results } from './store.js';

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
  3: { palettes:['altitude','indigo','summit'], load:() => import('./mini/journey.js') },
  4: { palettes:['teal','indigo','orchid'], load:() => import('./mini/years.js') },
  6: { palettes:['teal','orchid','marine'], load:() => import('./mini/records.js') },
  7: { palettes:['sunset','teal','marine'], load:() => import('./mini/sizes.js') },
  8: { palettes:['sunset','lagoon','indigo'], load:() => import('./mini/ages.js') },
  9: { palettes:['marine','nebula','sunset'], load:() => import('./mini/editions.js') },
  10: { palettes:['indigo','nebula','marine'], load:() => import('./mini/athletics.js') },
  11: { palettes:['lagoon','marine','sunset'], load:() => import('./mini/water.js') },
  12: { palettes:['nebula','sunset','teal'], load:() => import('./mini/devices.js') },
  14: { palettes:['indigo','sunset','teal'], load:() => import('./mini/italy.js') },
  15: { palettes:['indigo','sunset','altitude'], load:() => import('./mini/liberty.js') },
  16: { palettes:['marine','lagoon','dune'], load:() => import('./mini/heights.js') },
  17: { palettes:['nebula','marine','sunset'], load:() => import('./mini/family.js') },
  18: { palettes:['orchid','indigo','sunset'], load:() => import('./mini/nursery.js') },
  19: { palettes:['sunset','lagoon','nebula'], load:() => import('./mini/eggs.js') },
  20: { palettes:['indigo','sunset','marine'], load:() => import('./mini/storms.js') },
  21: { palettes:['orchid','summit','teal'], load:() => import('./mini/survivors.js') },
  22: { palettes:['lagoon','dune','altitude'], load:() => import('./mini/speeds.js') },
  23: { palettes:['marine','summit','teal'], load:() => import('./mini/blooms.js') },
  24: { palettes:['sunset','lagoon','indigo'], load:() => import('./mini/bargains.js') },
  25: { palettes:['marine','sunset','teal'], load:() => import('./mini/stretch.js') },
  26: { palettes:['nebula','altitude','dune'], load:() => import('./mini/titans.js') },
  27: { palettes:['sunset','indigo','teal'], load:() => import('./mini/aloft.js') },
  28: { palettes:['sunset','orchid','marine'], load:() => import('./mini/sparks.js') },
  29: { palettes:['indigo','lagoon','sunset'], load:() => import('./mini/days.js') },
  30: { palettes:['nebula','altitude','teal'], load:() => import('./mini/night.js') },
  31: { palettes:['orchid','indigo','altitude'], load:() => import('./mini/giants.js') },
  32: { palettes:['teal','marine','sunset'], load:() => import('./mini/bidders.js') },
  33: { palettes:['indigo','lagoon','nebula'], load:() => import('./mini/falling.js') },
  34: { palettes:['lagoon','sunset','indigo'], load:() => import('./mini/climbs.js') },
  35: { palettes:['teal','altitude','summit'], load:() => import('./mini/bunches.js') },
  36: { palettes:['marine','indigo','teal'], load:() => import('./mini/heights2.js') },
  37: { palettes:['sunset','altitude','indigo'], load:() => import('./mini/rides.js') },
  38: { palettes:['lagoon','nebula','marine'], load:() => import('./mini/coils.js') },
  39: { palettes:['altitude','summit','teal'], load:() => import('./mini/surges.js') },
  40: { palettes:['marine','lagoon','indigo'], load:() => import('./mini/splashes.js') },
  41: { palettes:['sunset','altitude','summit'], load:() => import('./mini/wings.js') },
  42: { palettes:['summit','indigo','sunset'], load:() => import('./mini/storm.js') },
  43: { palettes:['marine','teal','sunset'], load:() => import('./mini/depths.js') },
  44: { palettes:['nebula','lagoon','sunset'], load:() => import('./mini/heaps.js') },
  45: { palettes:['sunset','summit','marine'], load:() => import('./mini/entrances.js') },
  46: { palettes:['nebula','marine','orchid'], load:() => import('./mini/keystairsgiraffe.js') },
  47: { palettes:['teal','orchid','indigo'], load:() => import('./mini/oddities.js') },
  48: { palettes:['summit','teal','indigo'], load:() => import('./mini/tallies.js') },
  49: { palettes:['altitude','nebula','lagoon'], load:() => import('./mini/heavies.js') },
  50: { palettes:['sunset','orchid','altitude'], load:() => import('./mini/pileup.js') },
  51: { palettes:['sunset','lagoon','summit'], load:() => import('./mini/mirrorhall.js') },
  52: { palettes:['lagoon','nebula','marine'], load:() => import('./mini/skyward.js') },
  53: { palettes:['sunset','lagoon','nebula'], load:() => import('./mini/caravels.js') },
  54: { palettes:['sunset','indigo','orchid'], load:() => import('./mini/leapday.js') },
  55: { palettes:['indigo','sunset','nebula'], load:() => import('./mini/patches.js') },
  56: { palettes:['lagoon','indigo','sunset'], load:() => import('./mini/lostdays.js') },
  57: { palettes:['sunset','orchid','teal'], load:() => import('./mini/sugarrush.js') },
  58: { palettes:['teal','indigo','lagoon'], load:() => import('./mini/dogtongue.js') },
  59: { palettes:['teal','sunset','indigo'], load:() => import('./mini/boardgame.js') },
  60: { palettes:['altitude','teal','summit'], load:() => import('./mini/freshpaint.js') },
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
export const covers = { 1:2, 2:2, 3:1, 4:0, 5:0, 6:0, 7:2, 8:2, 9:1, 10:1, 11:1, 12:2, 13:2, 14:2, 15:2, 16:2, 17:2, 18:1,
  19:0, 20:2, 21:2, 22:1, 23:2, 24:1, 25:1, 26:2, 27:0, 28:2, 29:1, 30:0,
  31:2, 32:2, 33:2, 34:2, 35:0, 36:0, 37:1, 38:0, 39:0, 40:0, 41:1, 42:2, 43:0, 44:1, 45:0, 47:0, 46:1, 51:0, 52:0, 49:0, 53:0, 54:0, 50:2, 48:0, 55:0,
  56:1, 57:2, 58:0, 59:0, 60:1 };

// Vaste foto van een onderwerp, zonder getal. Gemaakt uit het 3D-beeld zelf.
export const picture = (id, i) => asset(`pics/${id}-${i}.webp`);
// Deze bestanden gebruikt elk 3D-beeld. Vooraf genoemd komen ze tegelijk binnen, anders ontdekt de browser ze pas na elkaar.
export const shared = ['vendor/three.module.min.js', 'vendor/three.core.min.js', 'worlds.js', 'models.js', 'animals.js', 'craft.js', 'scenery.js',
  'studio.js', 'globe.js', 'framing.js', 'reveal.js', 'clay.js', 'slow.js', 'land.js', 'mini/kit.js'];
// Haalt de 3D-code en modellen op. Het resultaat zet de beelden van deze puzzel op een canvas.
export async function loadScenes(puzzle) {
  for (const file of shared) document.head.append(Object.assign(document.createElement('link'), { rel:'modulepreload', href:asset(file) }));
  const [{ scenes }, models] = puzzle.loadModels
    ? await Promise.all([import('./mini/scenes.js'), puzzle.loadModels()])
    : [await import('./scenes.js')];
  return (canvas, setColour, own = puzzle) => scenes(own, canvas, setColour, models?.default);
}
const byNumber = number => library.find(p => p.id === number);
// Wie een dag al speelde, houdt de puzzel die er toen stond, ook als de volgorde daarna verandert.
export const puzzleOf = day => byNumber(read('result.daily.' + day)?.id) || byNumber(dailyId(day));

// De puzzels waarvan een beeld bij een naam mag staan: die van de Daily's vóór vandaag. Het nummer komt van een andere speler,
// dus een onbekend of toekomstig nummer telt niet. Komt een puzzel vandaag terug, dan ziet alleen wie hem al speelde het beeld.
let portraits;
export function maybePortrait(id, today = dateKey()) {
  if (portraits?.today !== today) {
    portraits = { today, ids:new Set() };
    for (let day = firstDay; day < today; day = shiftDay(day, 1)) portraits.ids.add(dailyId(day));
  }
  return portraits.ids.has(id) && id in covers && (id !== dailyId(today) || results('daily').some(r => r.id === id));
}
// Waaruit een speler kan kiezen: eigen gespeelde puzzels, de nieuwste dag eerst.
export const myPortraits = () => [...new Set(results('daily').sort((a, b) => b.key.localeCompare(a.key)).map(r => r.id))]
  .filter(id => maybePortrait(id)).map(byNumber);
// Het ronde beeld bij een naam. De eerste letter staat eronder, en blijft staan zonder beeld.
export const face = (name, id) => `<i class="face" aria-hidden="true">${/^[\p{L}\p{N}]/u.exec(name)?.[0].toUpperCase() ?? ''}${
  maybePortrait(id) ? `<img src="${picture(id, covers[id])}" alt="" width="390" height="520" loading="lazy" decoding="async">` : ''}</i>`;
