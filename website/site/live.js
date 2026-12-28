// Alleen op de echte site: bezoekersmeting (js/usage.js) en installeren als app.
import { NL } from './taal.js';

const url = 'https://bqatnnouxkjdzvvhqbly.supabase.co/rest/v1/rpc/';
// Openbare sleutel voor de browser; dezelfde als in js/core.js.
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
window.nettoUsageClient = {
  rpc: (name, body) => fetch(url + name, {
    method: 'POST', keepalive: true, body: JSON.stringify(body),
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
  }).then(answer => ({ error: answer.ok ? null : answer.status })),
};
try { localStorage.setItem('netto_language', NL ? 'nl' : 'en'); } catch { /* opslag staat uit */ }

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && !local) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}), { once: true });
}
