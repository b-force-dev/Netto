// Een taal in de URL heeft voorrang op de voorkeur in de instellingen.
import { read } from './store.js';
import { params } from './address.js';
const asked = params.get('lang');
const old = () => { try { return localStorage.getItem('netto_language'); } catch { return null; } };
const here = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'nl' : 'en';
export const NL = (asked || read('options')?.lang || old() || here) === 'nl', LOCALE = NL ? 'nl-NL' : 'en-US';
export const KEEP = asked ? `lang=${NL ? 'nl' : 'en'}&` : '';
export const t = (nl, en) => NL ? nl : en;
export const local = pair => Array.isArray(pair) ? t(...pair) : pair;
export const fmt = n => n.toLocaleString(LOCALE, { useGrouping: 'always' });
const UI = {
  'Skip': 'Overslaan', 'Next': 'Volgende', 'Type a number': 'Typ een getal', 'Make the sum fit': 'Maak de som kloppend', 
  'The real answers': 'De echte antwoorden', 'Next puzzle': 'Volgende puzzel',
  'Copy result': 'Kopieer uitslag', 'Copied': 'Gekopieerd', 'Could not copy': 'Kopiëren lukt niet', 'Source': 'Bron', 'you: #': 'jij: #',
  'This is my sum': 'Dit is mijn som', 'Your sum fits. Which real answer do you want to see?': 'Je som klopt. Welk echt antwoord wil je zien?', 'Final answer': 'Dit is mijn antwoord', 'That does not fit': 'Dat past niet',
  '# out of 100': '# van de 100', '# better than your own sum': '# beter dan je eigen som',
  'The sum fits': 'De som klopt', 'The sum does not fit': 'De som klopt niet',
  'Less': 'Minder', 'More': 'Meer', 'Your numbers': 'Je getallen', 'This game needs 3D graphics (WebGL), and this browser has it switched off.': 'Dit spel heeft 3D-beeld (WebGL) nodig, en dat staat uit in deze browser.',
};
export const tr = (s, ...v) => { let k = 0; return (NL && UI[s] || s).replace(/#/g, () => v[k++]); };
// naambordjes in het beeld
const LABEL = [['Christ the<br>Redeemer', 'Christusbeeld<br>in Rio'], ['Statue of<br>Liberty', 'Vrijheids-<br>beeld'], ['Statue of Liberty', 'Vrijheidsbeeld'], ['Eiffel Tower', 'Eiffeltoren'], ['tennis court', 'tennisbaan'], ['double-decker', 'dubbeldekker'], ['lying down', 'liggend'], ['× speed', '× zo snel']];
export const label = s => NL ? s === 'you' ? 'jij' : LABEL.reduce((t, [a, b]) => t.replace(a, b), s) : s;
const PUZZEL = {
  1: { items: [
    { name: 'Flitsen', lab: 'per seconde', q: 'Hoeveel bliksemflitsen zijn er elke seconde op aarde?', is: 'bliksemflitsen per seconde', fact: 'Dat zijn er zo’n 2.640 per minuut.' },
    { name: 'Puppy’s', lab: 'in één nest', q: 'Hoeveel puppy’s zaten er in het grootste nest ooit?', is: 'puppy’s in één nest', fact: 'Allemaal van Tia, een Mastino Napoletano, in 2004.' },
    { name: 'Concordes', lab: 'ooit gebouwd', q: 'Hoeveel Concorde-vliegtuigen zijn er ooit gebouwd?', is: 'Concordes gebouwd', fact: '14 daarvan gingen in de lijndienst vliegen.' }],
    beats: { a: '44 flitsen', b: 'Elke puppy pakt een flits', lift: 'Er blijven 20 flitsen over', done: '44 − 24 = 20' } },
  13: { items: [
    { name: 'Honden', lab: 'gered', q: 'Hoeveel honden overleefden de ondergang van de Titanic?', is: 'honden overleefden de Titanic', fact: 'Ze waren allemaal klein en zaten in de hut bij hun baasje.' },
    { name: 'Eerste vlucht', lab: 'meter', q: 'Hoeveel meter vloog de Wright Flyer bij zijn eerste gemotoriseerde vlucht in 1903?', is: 'meter, de eerste motorvlucht', fact: 'Van de gebroeders Wright, op 17 december 1903.' },
    { name: 'Maanraket', lab: 'meter', q: 'Hoe hoog was de raket die mensen naar de maan bracht?', is: 'meter, de maanraket', fact: 'De Saturn V was hoger dan het Vrijheidsbeeld met sokkel.' }],
    beats: { a: '3 honden, elk één vlucht', b: 'De eerste vlucht', lift: 'Drie vluchten op elkaar', done: '3 × 37 = 111' } },
  5: { items: [
    { name: 'Eerste video', lab: 'seconden', q: 'Hoe lang duurt de eerste YouTube-video ooit?', is: 'seconden, de eerste YouTube-video', fact: 'Een bezoeker van de dierentuin van San Diego vertelt over olifanten.' },
    { name: 'Eerste vlucht', lab: 'seconden', q: 'Hoeveel seconden duurde de eerste geslaagde motorvlucht van de gebroeders Wright?', is: 'seconden, de eerste motorvlucht', fact: 'Dat was op 17 december 1903.' },
    { name: 'Vliegtuigje', lab: 'seconden', q: 'Wat is de langste tijd dat een papieren vliegtuigje in de lucht bleef?', is: 'seconden, de langste vlucht van een papieren vliegtuigje', fact: 'Gehaald door een team uit China in 2026.' }],
    beats: { a: 'Eerst de video', lift: 'Dan de vlucht', done: '19 + 12 = 31' } },
};
export const translate = list => NL ? list.map(p => PUZZEL[p.id] ? { ...p, beats: PUZZEL[p.id].beats, items: p.items.map((it, i) => ({ ...it, ...PUZZEL[p.id].items[i] })) } : p) : list;
