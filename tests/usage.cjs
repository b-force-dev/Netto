// js/usage.js: telt zonder iets over de bezoeker te bewaren.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync('js/usage.js', 'utf8');
function browser({ host = 'game.example', from = 'https://search.example/private?q=secret', type = 'navigate', error = null, ...navigator } = {}) {
  const calls = [], gone = [], listeners = {};
  const window = { nettoUsageClient:{ rpc:(name, args) => { calls.push({ name, ...args }); return Promise.resolve({ error }); } } };
  vm.runInNewContext(source, { window, URL, Promise, navigator:{ onLine:true, ...navigator }, location:{ protocol:'https:', hostname:host }, document:{ referrer:from },
    // Schrijven of lezen mag niet; alleen het oude nummer gaat weg.
    localStorage:{ removeItem:key => gone.push(key) }, performance:{ getEntriesByType:() => [{ type }] },
    matchMedia:() => ({ matches:true }), addEventListener:(name, run) => { listeners[name] = run; }, setTimeout:run => run() });
  return { calls, gone, window, load:() => listeners.load(), install:() => listeners.appinstalled() };
}
(async () => {
  for (const options of [{ host:'localhost' }, { host:'127.0.0.1' }, { host:'[::1]' }, { doNotTrack:'1' }, { globalPrivacyControl:true }, { onLine:false }]) {
    const b = browser(options);
    b.window.nettoTrack('daily_start', { mode:'daily', once:'x' });
    b.load();
    assert.equal(b.calls.length, 0, JSON.stringify(options));
  }
  const b = browser();
  assert.deepEqual(b.gone, ['netto_usage_visitor']);
  b.window.nettoTrack('daily_start', { mode:'daily', once:'today', answer:'never sent' });
  assert.equal(b.calls.length, 0); // de server is pas na het laden bereikbaar
  b.load();
  b.window.nettoTrack('daily_start', { mode:'daily', once:'today' });
  b.window.nettoTrack('unknown');
  b.install();
  assert.deepEqual(b.calls, [
    { name:'netto_count', p_event:'visit', p_mode:'', p_referrer:'search.example', p_device:'mobile' },
    { name:'netto_count', p_event:'daily_start', p_mode:'daily', p_referrer:'', p_device:'mobile' },
    { name:'netto_count', p_event:'install', p_mode:'', p_referrer:'', p_device:'mobile' }]);
  // Doorklikken binnen Netto, herladen en teruggaan zijn geen nieuw bezoek.
  for (const options of [{ from:'https://game.example/about/' }, { type:'reload' }, { type:'back_forward' }]) {
    const again = browser(options);
    again.load();
    assert.equal(again.calls.length, 0);
  }
  const direct = browser({ from:'' });
  direct.load();
  assert.equal(direct.calls[0].p_referrer, '');
  const broken = browser({ error:true });
  broken.load();
  await new Promise(resolve => setImmediate(resolve));
  broken.window.nettoTrack('share', { mode:'daily' });
  assert.equal(broken.calls.length, 1);
  console.log('Counting without a visitor number passed.');
})().catch(error => { console.error(error); process.exit(1); });
