// Vergelijken met andere spelers. Zonder server, of met te weinig spelers, is het antwoord null en laat de uitslag niets zien.
import { read, write } from './store.js';

const enough = 20;
// Op localhost en in de oude browsers zonder verbinding is er geen server.
export const online = () => Boolean(window.nettoUsageClient?.ask);
async function ask(name, body) {
  try { return online() ? await window.nettoUsageClient.ask(name, body) : null; } catch { return null; }
}
function player() {
  let who = read('player');
  if (!who) write('player', who = crypto.randomUUID());
  return who;
}
// De server bewaart per dag alleen de eerste uitslag van een speler.
function send(day, result) {
  const [g1, g2, g3] = result.guesses;
  return ask('netto_daily_compare', { p_day:day, p_player:player(), p_puzzle:result.id, p_g1:g1, p_g2:g2, p_g3:g3, p_score:result.score });
}
export async function compare(day, result) {
  // Wie niet gevolgd wil worden, stuurt niets mee, behalve als die zelf op de ranglijst is gaan staan.
  const closed = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (closed && !read('name')) return null;
  const data = await send(day, result);
  return data?.players >= enough ? data : null;
}
// Het deel van de andere spelers met een lagere score, in hele procenten.
export function beaten({ players, lower }) {
  return players > 1 && Number.isInteger(lower) ? Math.floor(100 * lower / (players - 1)) : null;
}

// De ranglijst: { today:[{ place, name, value, you }], streaks:[…] }, of null zonder server.
export async function board(day) {
  const mine = read('name') && read('result.daily.' + day);
  if (mine) await send(day, mine);
  return ask('netto_leaderboard', { p_day:day, p_player:player() });
}
// 'ok', 'taken', 'invalid' of null als het niet lukte. Een lege naam haalt de speler van de lijst.
export async function join(day, name) {
  const result = name && read('result.daily.' + day);
  if (result) await send(day, result);
  const answer = await ask('netto_leaderboard_name', { p_player:player(), p_name:name });
  if (answer === 'ok') write('name', name || null);
  return answer;
}
