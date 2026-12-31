// De verbinding met de server: bezoekersmeting (js/usage.js), andere spelers en installeren als app.
import { NL } from './taal.js';

const url = 'https://bqatnnouxkjdzvvhqbly.supabase.co/rest/v1/rpc/';
// Openbare sleutel voor de browser; dezelfde als in js/admin.js.
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
function post(name, data) {
  const body = JSON.stringify(data);
  // Een browser weigert keepalive boven 64 kB; na een paar jaar spelen kan een nieuw account daar overheen gaan.
  return fetch(url + name, {
    method: 'POST', keepalive: body.length < 60000, signal: AbortSignal.timeout?.(8000), body,
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
  });
}
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
window.nettoUsageClient = {
  rpc: (name, body) => post(name, body).then(answer => ({ error: answer.ok ? null : answer.status })),
  // Lokaal gespeelde uitslagen horen niet tussen die van echte spelers.
  ask: local ? null : (name, body) => post(name, body).then(answer => answer.ok ? answer.json() : null),
};
try { localStorage.setItem('netto_language', NL ? 'nl' : 'en'); } catch { /* opslag staat uit */ }

if ('serviceWorker' in navigator && !local) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}), { once: true });
}
