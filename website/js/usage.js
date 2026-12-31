// Telt hoe vaak Netto wordt geopend en gespeeld (supabase/news.sql). Zonder bezoekersnummer: er staat niets
// voor in de browser en de server bewaart alleen dagtotalen.
(() => {
  // Van een eerdere versie, die elke browser een nummer gaf.
  try { localStorage.removeItem('netto_usage_visitor'); } catch { /* opslag staat uit */ }
  const events = ['visit', 'daily_start', 'daily_finish', 'share', 'install'];
  const seen = new Set(), waiting = [];
  let ready = false, off = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'
    || !/^https?:$/.test(location.protocol) || /^(localhost|127(\.\d+){3}|\[::1\]|.*\.localhost)$/i.test(location.hostname);
  function count(event, { mode = '', once } = {}, referrer = '') {
    const key = once && [event, mode, once].join();
    if (off || !navigator.onLine || !events.includes(event) || seen.has(key)) return;
    if (!ready) return void waiting.push([event, { mode, once }]);
    if (key) seen.add(key);
    // Lukt het niet, dan telt deze pagina verder niets meer. Spelen gaat gewoon door.
    Promise.resolve(window.nettoUsageClient?.rpc('netto_count', { p_event:event, p_mode:mode, p_referrer:referrer,
      p_device:matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop' })).then(r => { if (!r || r.error) off = true; }, () => { off = true; });
  }
  window.nettoTrack = (event, props) => count(event, props);
  addEventListener('load', () => setTimeout(() => {
    ready = true;
    // Een bezoek begint buiten Netto. Doorklikken, herladen en teruggaan tellen niet. Van een andere site gaat alleen de naam mee.
    let from = '';
    try { from = new URL(document.referrer).hostname.toLowerCase(); } catch { /* rechtstreeks */ }
    if (from !== location.hostname && (performance.getEntriesByType('navigation')[0]?.type ?? 'navigate') === 'navigate') count('visit', {}, from);
    waiting.splice(0).forEach(args => count(...args));
  }));
  addEventListener('appinstalled', () => count('install'));
})();
