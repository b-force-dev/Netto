// Vergelijken met andere spelers. Zonder server, of met te weinig spelers, is het antwoord null en laat de uitslag niets zien.
import { read, write } from './store.js';

const enough = 20;
export async function compare(day, result) {
  const call = window.nettoUsageClient?.ask;
  // Wie niet gevolgd wil worden, stuurt niets mee.
  if (!call || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return null;
  let who = read('player');
  if (!who) write('player', who = crypto.randomUUID());
  try {
    const [g1, g2, g3] = result.guesses;
    const data = await call('netto_daily_compare', { p_day:day, p_player:who, p_puzzle:result.id, p_g1:g1, p_g2:g2, p_g3:g3, p_score:result.score });
    return data?.players >= enough ? data : null;
  } catch { return null; }
}
// Het deel van de andere spelers met een lagere score, in hele procenten.
export function beaten({ players, lower }) {
  return players > 1 && Number.isInteger(lower) ? Math.floor(100 * lower / (players - 1)) : null;
}
