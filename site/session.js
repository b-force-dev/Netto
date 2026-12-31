// Het spelersaccount in deze browser (server: supabase/accounts.sql). Spelen kan altijd zonder.
// Hier staan alleen de naam en een sleutel, nooit het wachtwoord.
import './live.js';
import { read, write, results, unsaved, fill, forget } from './store.js';
import { dateKey } from './rules.js';

// Op localhost en in de oude browsers zonder verbinding is er geen server.
export const online = () => Boolean(window.nettoUsageClient?.ask);
export async function ask(name, body) {
  try { return online() ? await window.nettoUsageClient.ask(name, body) : null; } catch { return null; }
}
// Onder dit nummer bewaart de server de uitslagen. Na uitloggen krijgt de browser vanzelf een nieuw.
export function player() {
  let who = read('player');
  if (!who) write('player', who = crypto.randomUUID());
  return who;
}
// { id, name, token, picture }. Zonder token is de sessie verlopen, maar staat de voortgang van dit account nog in deze browser.
export const account = () => read('account');
export const loggedIn = () => Boolean(account()?.token);
export const offset = () => -new Date().getTimezoneOffset();
// Een ander tabblad kan intussen zijn uitgelogd. Dan hoort het antwoord niet meer in deze browser.
const still = me => account()?.token === me.token;

async function mine(name, args = {}) {
  const me = account();
  if (!me?.token) return { status:'expired' };
  const data = await ask('netto_account_' + name, { p_token:me.token, ...args });
  if (!still(me)) return null;
  if (data?.status === 'expired') write('account', { ...me, token:null });
  return data;
}

// Stuurt dagen die de server mist en vult hier dagen aan die op een ander apparaat zijn gespeeld.
// Antwoord: { status:'ok', saved, added } of { status:'expired' }; null als het niet lukte of nog niet nodig was.
let running = null;
export async function sync(now = false) {
  // Eén tegelijk. Wie nu alles veilig wil hebben, wacht op de vorige en doet het daarna zelf nog eens.
  if (now) await running;
  return running ??= exchange(now).finally(() => { running = null; });
}
async function exchange(now) {
  if (!loggedIn()) return null;
  const today = dateKey(), waiting = read('result.daily.' + today) && read('sent') !== today;
  if (!now && !waiting && Math.abs(Date.now() - read('synced', 0)) < 600000) return null;
  let data = await mine('progress');
  const todo = data?.status === 'ok' ? unsaved(data.results) : [];
  if (todo.length) data = await mine('progress', { p_results:todo, p_offset:offset() });
  if (data?.status !== 'ok') return data?.status === 'expired' ? data : null;
  // Na een wachtwoordwijziging heeft het account een nieuw spelernummer.
  write('account', { ...account(), name:data.name, picture:data.picture ?? null });
  write('player', data.player);
  write('synced', Date.now());
  if (data.results.some(r => r.day === today)) write('sent', today);
  return { status:'ok', saved:data.results, added:fill(data.results) };
}

async function enter(data) {
  if (data?.status !== 'ok') return data?.status ?? null;
  // Er komt altijd een sleutel terug. Alleen als die werkt, klopte het wachtwoord (waarom: zie netto_account_login).
  const me = await ask('netto_account_progress', { p_token:data.token });
  if (me?.status !== 'ok') return me ? 'wrong' : null;
  write('account', { id:me.id, name:me.name, token:data.token, picture:me.picture ?? null });
  write('player', me.player);
  await sync(true);
  return 'ok';
}
// 'ok', of wat er misging. null: de server is er niet.
export const create = async (name, password) => enter(await ask('netto_account_create',
  { p_name:name, p_password:password, p_player:player(), p_results:unsaved([]), p_offset:offset() }));
export const login = async (name, password) => enter(await ask('netto_account_login',
  { p_name:name, p_password:password, p_player:player(), p_account:account()?.id ?? null }));

export async function rename(name) {
  const data = await mine('rename', { p_name:name });
  if (data?.status === 'ok') write('account', { ...account(), name:data.name });
  return data?.status ?? null;
}
// Het nummer van een puzzel, of null voor de eerste letter.
export async function choosePicture(id) {
  const data = await mine('picture', { p_picture:id });
  if (data?.status === 'ok') write('account', { ...account(), picture:data.picture });
  return data?.status ?? null;
}
export async function changePassword(old, fresh) {
  const data = await mine('password', { p_old:old, p_new:fresh });
  if (data?.status === 'ok') write('player', data.player);
  return data?.status ?? null;
}
// Pas als elke uitslag op de server staat, gaat de voortgang hier weg. Anders blijft alles zoals het was.
export async function logout() {
  const me = account(), state = await sync(true);
  if (state?.status !== 'ok') return state?.status ?? null;
  if (unsaved(state.saved).length) return null;
  // Alles staat op de server. Ook als het antwoord nu wegblijft, moet het van een gedeelde computer af.
  await mine('logout');
  if (account()?.id === me.id) forget(state.saved.map(r => r.day));
  return 'ok';
}
export async function remove(password) {
  const me = account();
  let data = await mine('delete', { p_password:password });
  // Geen antwoord, maar de sleutel werkt niet meer: dan is het account wel verwijderd.
  if (!data && me && account()?.id === me.id && (await mine('progress'))?.status === 'expired') data = { status:'ok' };
  if (data?.status === 'ok') forget(results('daily').map(r => r.key));
  return data?.status ?? null;
}
