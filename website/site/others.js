// Vergelijken met andere spelers. Zonder server, of met te weinig spelers, is het antwoord null en laat de uitslag niets zien.
import { account, ask, loggedIn, offset, online, player, sync } from './session.js';
import { read, write } from './store.js';
import { dateKey } from './rules.js';

export { online };
const enough = 20;
// De server bewaart per dag alleen de eerste uitslag van een speler.
async function send(day, result) {
  const [g1, g2, g3] = result.guesses;
  const data = await ask('netto_daily_compare', { p_day:day, p_player:player(), p_puzzle:result.id, p_g1:g1, p_g2:g2, p_g3:g3,
    p_score:result.score, p_offset:offset() });
  if (data && day === dateKey()) write('sent', day);
  return data;
}
// Wie niet gevolgd wil worden, stuurt niets mee, behalve als die zelf een account heeft gemaakt.
const closed = () => (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') && !account();
// Lukte versturen niet, bijvoorbeeld zonder internet? Dan later op dezelfde dag nog eens, anders breekt de reeks op de ranglijst.
export async function resend(day = dateKey()) {
  if (loggedIn()) return void await sync();
  const result = read('result.daily.' + day);
  if (result && read('sent') !== day && !closed()) await send(day, result);
}
export async function compare(day, result) {
  if (closed()) return null;
  const data = await send(day, result);
  return data?.players >= enough ? data : null;
}
// Het deel van de andere spelers met een lagere score, in hele procenten.
export function beaten({ players, lower }) {
  return players > 1 && Number.isInteger(lower) ? Math.min(99, Math.floor(100 * lower / (players - 1))) : null;
}

// De ranglijst: { today:[{ place, name, value, you }], streaks:[…] }, of null zonder server.
export async function board(day) {
  if (account()) await resend(day);
  return ask('netto_leaderboard', { p_day:day, p_player:player() });
}
