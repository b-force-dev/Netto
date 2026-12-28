// Vaste adressen zoals /daily/ hebben hun instelling in de pagina staan; het adres zelf gaat voor.
const fixed = document.querySelector('meta[name=netto-route]')?.content || '';
const asked = new URLSearchParams(location.search);
// Snelkoppelingen en links van vóór december 2026 gebruikten ?screen=.
const screens = { daily:'daily=', archive:'page=calendar', puzzles:'page=library', connection:'page=connection', brain:'page=chain', race:'page=race', how:'page=how', about:'page=about' };
export const params = new URLSearchParams(['page', 'p', 'daily'].some(key => asked.has(key)) ? '' : screens[asked.get('screen')] || fixed);
for (const [key, value] of asked) if (key !== 'screen') params.set(key, value);
// Alles van deze site staat naast dit bestand, ook als de pagina zelf een map hoger staat.
export const asset = path => new URL(path, import.meta.url).href;
// De site met accounts, ranglijst en live rondes.
export const classic = (screen = '') => 'classic.html' + (screen && '?screen=' + screen);
