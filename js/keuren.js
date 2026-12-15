// Netto · vragen keuren. Leest de kandidaatvragen van GitHub (branch develop),
// toont vraag + antwoord en laat je snel beoordelen, met labels als "foto nodig".
// Oordelen gaan naar Supabase (ingelogd als admin) of anders naar deze
// browser. Exporteer geeft JSON voor tools/pas_beoordelingen_toe.py.
(() => {
  const REPO = 'b-force-dev/Netto';
  const BRANCH = 'develop';
  const DIR = 'feiten/kandidaten';
  const SUPABASE_URL = 'https://bqatnnouxkjdzvvhqbly.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
  const LOCAL_KEY = 'netto-keuren-v1';
  const DAY_KEY = 'netto-keuren-dag-v1';
  const DAILY_GOAL = 25;
  const LABELS = { afgekeurd: 'Afkeuren', oke: 'Oké', goed: 'Goed', fantastisch: 'Fantastisch' };
  const ORDER = ['afgekeurd', 'oke', 'goed', 'fantastisch'];
  const TAG_KEYS = { f: 'foto', s: 'stippellijn', k: 'te_lang', o: 'onduidelijk', b: 'bron' };
  const TAG_NAMES = { foto: 'foto nodig', stippellijn: 'stippellijn nodig', te_lang: 'zin korter', onduidelijk: 'begrip onduidelijk', bron: 'bron twijfelachtig' };

  const $ = id => document.getElementById(id);
  const today = () => new Date().toLocaleDateString('sv-SE');
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('sv-SE'); };
  const state = {
    all: [], mine: new Map(), cat: '', mineFilter: 'todo', modelFilter: 'goedgekeurd', search: '',
    queue: [], index: 0, client: null, useDb: false, tags: new Set(), busy: false,
  };

  // ---------- dagteller en streak ----------
  const day = Object.assign({ day: '', count: 0, streak: 0, lastDay: '' }, JSON.parse(localStorage.getItem(DAY_KEY) || '{}'));
  function countToday() {
    if (day.day !== today()) { day.day = today(); day.count = 0; }
    day.count++;
    if (day.lastDay !== today()) { day.streak = day.lastDay === yesterday() ? day.streak + 1 : 1; day.lastDay = today(); }
    localStorage.setItem(DAY_KEY, JSON.stringify(day));
    if (day.count === DAILY_GOAL) { toast(`Dagdoel gehaald: ${DAILY_GOAL} vragen 🎉`); confetti(); }
    renderDay();
  }
  function renderDay() {
    const n = day.day === today() ? day.count : 0;
    $('todayText').textContent = `${n} van ${DAILY_GOAL} vandaag`;
    $('todayFill').style.width = `${Math.min(100, (100 * n) / DAILY_GOAL)}%`;
    document.querySelector('.today').classList.toggle('done', n >= DAILY_GOAL);
    const alive = day.lastDay === today() || day.lastDay === yesterday();
    $('streak').textContent = `🔥 ${alive ? day.streak : 0} ${alive && day.streak === 1 ? 'dag' : 'dagen'}`;
  }

  // ---------- opslag ----------
  const loadLocal = () => {
    try { return new Map(Object.entries(JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'))); }
    catch { return new Map(); }
  };
  const saveLocal = () => localStorage.setItem(LOCAL_KEY, JSON.stringify(Object.fromEntries(state.mine)));

  async function initDb() {
    if (!window.supabase?.createClient) return false;
    state.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data } = await state.client.auth.getSession();
    if (!data?.session) return false;
    const { data: rows, error } = await state.client.rpc('netto_keur_lijst');
    if (error) { console.warn('Database niet beschikbaar:', error.message); return false; }
    for (const r of rows || []) {
      state.mine.set(r.vraag_id, { oordeel: r.oordeel, opmerking: r.opmerking || '', op: r.beoordeeld_op, gok: r.gok ?? null, labels: r.labels || [] });
    }
    return true;
  }

  async function persist(key, entry) {
    const q = state.all.find(x => x.key === key);
    if (entry) state.mine.set(key, entry); else state.mine.delete(key);
    saveLocal();
    if (!state.useDb) return;
    const { error } = await state.client.rpc('netto_keur_opslaan', {
      p_vraag_id: key, p_bestand: q?.file || '', p_oordeel: entry ? entry.oordeel : 'wissen',
      p_opmerking: entry?.opmerking || '', p_gok: entry?.gok ?? null, p_labels: entry?.labels || [],
    });
    if (error) toast('Niet in de database opgeslagen (wel in deze browser): ' + error.message, true);
  }

  // ---------- laden ----------
  async function loadQuestions() {
    const list = await fetch(`https://api.github.com/repos/${REPO}/contents/${DIR}?ref=${BRANCH}`).then(r => {
      if (!r.ok) throw new Error('GitHub gaf ' + r.status + ' (probeer het over een paar minuten opnieuw)');
      return r.json();
    });
    const files = list.filter(f => f.name.endsWith('.json'));
    const parts = await Promise.all(files.map(async f => {
      const d = await fetch(f.download_url).then(r => r.json());
      const qs = Array.isArray(d) ? d : (d.questions || Object.values(d).find(Array.isArray) || []);
      const theme = (!Array.isArray(d) && d.theme) || f.name.replace(/\.json$/, '').replace(/_/g, ' ');
      return qs.map(q => ({ ...q, file: f.name, theme, key: `${f.name.replace(/\.json$/, '')}/${q.id}` }));
    }));
    return parts.flat();
  }

  // ---------- filteren ----------
  function order(items) {
    const seed = Number(localStorage.getItem('netto-keuren-seed')) || Math.floor(Math.random() * 1e9);
    localStorage.setItem('netto-keuren-seed', seed);
    const h = s => { let x = seed; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 2654435761) >>> 0; return x; };
    return [...items].sort((a, b) => h(a.key) - h(b.key));
  }
  const modelVerdict = q => (q.keuring?.oordeel || '').startsWith('goedgekeurd') ? 'goedgekeurd' : (q.keuring?.oordeel || 'geen');
  const modelOk = q => state.modelFilter === 'all' || modelVerdict(q) === state.modelFilter;
  const matches = q => {
    if (!state.search) return true;
    const hay = [q.question_nl, q.question_en, q.answer, q.unit, q.source_url, q.evidence_nl, q.category, q.theme].join(' ').toLowerCase();
    return state.search.split(/\s+/).every(w => hay.includes(w));
  };

  function rebuild(keepKey) {
    const base = state.all.filter(q => (!state.cat || q.theme === state.cat) && modelOk(q) && matches(q));
    const prevKey = state.queue[state.index]?.key;
    state.queue = order(base.filter(q => state.mineFilter === 'all' || (state.mineFilter === 'done') === state.mine.has(q.key)));
    const i = keepKey ? state.queue.findIndex(q => q.key === keepKey) : -1;
    state.index = i >= 0 ? i : Math.min(state.index, Math.max(state.queue.length - 1, 0));
    renderCats();
    render(state.queue[state.index]?.key !== prevKey);
  }

  function renderCats() {
    const themes = new Map();
    let n = 0, done = 0;
    for (const q of state.all) {
      if (!modelOk(q)) continue;
      const t = themes.get(q.theme) || { n: 0, done: 0 };
      t.n++; n++;
      if (state.mine.has(q.key)) { t.done++; done++; }
      themes.set(q.theme, t);
    }
    const opt = (value, text) => Object.assign(document.createElement('option'), { value, textContent: text });
    const sel = $('catSelect');
    sel.replaceChildren(opt('', `Alle categorieën (${done}/${n})`),
      ...[...themes].sort((a, b) => a[0].localeCompare(b[0], 'nl')).map(([name, t]) =>
        opt(name, `${name[0].toUpperCase() + name.slice(1)} (${t.done === t.n ? '✓ ' : ''}${t.done}/${t.n})`)));
    sel.value = state.cat;
  }

  // ---------- tonen ----------
  const fmt = n => typeof n === 'number' ? n.toLocaleString('nl-NL') : String(n ?? '');

  function render(animate = true) {
    const q = state.queue[state.index];
    const card = $('card');
    card.hidden = !q;
    $('empty').hidden = !!q;
    if (!q) {
      $('empty').innerHTML = state.mineFilter === 'todo'
        ? '<strong>Klaar met deze selectie 🎉</strong>Kies een andere categorie.'
        : '<strong>Niets gevonden</strong>Pas de filters of de zoekterm aan.';
      return;
    }
    card.className = 'card';
    if (animate) { void card.offsetWidth; card.classList.add('enter'); }
    $('cCat').textContent = q.theme;
    $('cPos').textContent = `${state.index + 1} / ${state.queue.length}`;
    $('cQ').textContent = q.question_nl || q.question_en;
    $('cQen').textContent = q.question_nl ? q.question_en : '';

    const mine = state.mine.get(q.key);
    state.tags = new Set(mine?.labels || []);
    fillReveal(q);

    document.querySelectorAll('#rate button').forEach(b => b.classList.toggle('on', mine?.oordeel === b.dataset.o));
    renderTags();
    $('cNote').value = mine?.opmerking || '';
    $('cMine').textContent = mine ? `Jouw oordeel: ${LABELS[mine.oordeel]}` : '';
  }

  function renderTags() {
    document.querySelectorAll('#labels button').forEach(b => b.classList.toggle('on', state.tags.has(b.dataset.l)));
  }

  function fillReveal(q) {
    $('cAns').textContent = fmt(q.answer);
    $('cUnit').textContent = q.unit || '';
    const k = q.keuring || {};
    const model = $('cModel');
    model.replaceChildren(Object.assign(document.createElement('span'), {
      textContent: k.oordeel ? `Model: ${k.oordeel.replace(/_/g, ' ')}` : 'Nog niet gekeurd door een model',
    }));
    if (k.plezier) model.append(Object.assign(document.createElement('span'), { className: 'stars', textContent: '★'.repeat(k.plezier) + '☆'.repeat(5 - k.plezier) }));
    if (q.uitleg_of_foto) model.append(Object.assign(document.createElement('span'), { textContent: 'uitleg of foto al gemarkeerd' }));
    if (k.opmerking) model.append(Object.assign(document.createElement('span'), { className: 'remark', textContent: k.opmerking }));
    $('cEvidence').textContent = k.brongetal || q.evidence_nl || 'Geen bronzin opgeslagen.';
    $('cSource').textContent = q.source_url || '';
    $('cSource').href = q.source_url || '#';
    $('cExpl').textContent = q.explanation_nl || '';
  }


  // ---------- acties ----------

  async function rate(oordeel) {
    const q = state.queue[state.index];
    if (!q || state.busy) return;
    const had = state.mine.get(q.key);
    const entry = oordeel
      ? { oordeel, opmerking: $('cNote').value.trim(), op: new Date().toISOString(), gok: had?.gok ?? null, labels: [...state.tags] }
      : null;
    state.busy = true;
    if (entry && !had) countToday();
    if (entry && state.mineFilter === 'todo') { $('card').classList.add('leave'); await new Promise(r => setTimeout(r, 120)); }
    await persist(q.key, entry);
    state.busy = false;
    if (!entry) toast('Oordeel gewist');
    if (state.mineFilter === 'todo' && entry) rebuild();
    else {
      if (entry) state.index = Math.min(state.index + 1, state.queue.length - 1);
      rebuild(state.queue[state.index]?.key);
    }
  }

  function toggleTag(tag) {
    const q = state.queue[state.index];
    if (!q) return;
    state.tags.has(tag) ? state.tags.delete(tag) : state.tags.add(tag);
    renderTags();
    const m = state.mine.get(q.key);
    if (m) persist(q.key, { ...m, labels: [...state.tags] });
    toast(`${state.tags.has(tag) ? '+' : '–'} ${TAG_NAMES[tag]}`);
  }

  function move(step) {
    if (!state.queue.length) return;
    state.index = (state.index + step + state.queue.length) % state.queue.length;
    render();
  }

  function exportJson() {
    const byKey = new Map(state.all.map(q => [q.key, q]));
    const items = [...state.mine].map(([key, m]) => {
      const q = byKey.get(key);
      return { vraag_id: key, bestand: q?.file, vraag_nl: q?.question_nl, antwoord: q?.answer, ...m };
    });
    const blob = new Blob([JSON.stringify({ versie: 2, gemaakt_op: new Date().toISOString(), beoordelingen: items }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `netto-beoordelingen-${today()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- kleine effecten ----------
  let toastTimer;
  function toast(text, error = false) {
    const t = $('toast');
    t.textContent = text; t.className = 'toast' + (error ? ' error' : ''); t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, error ? 5000 : 1300);
  }

  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = $('confetti'), ctx = c.getContext('2d'), d = devicePixelRatio;
    c.width = innerWidth * d; c.height = innerHeight * d;
    const colors = ['#0f766e', '#a86a00', '#2f7d4f', '#b9412f'];
    let parts = Array.from({ length: 90 }, (_, i) => ({
      x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 11 - 3,
      r: Math.random() * 3, s: 5 + Math.random() * 5, c: colors[i % colors.length], life: 0,
    }));
    const tick = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      parts = parts.filter(p => p.life < 120);
      for (const p of parts) {
        p.life++; p.vy += 0.3; p.x += p.vx; p.y += p.vy; p.r += 0.1;
        ctx.save(); ctx.translate(p.x * d, p.y * d); ctx.rotate(p.r); ctx.globalAlpha = 1 - p.life / 120;
        ctx.fillStyle = p.c; ctx.fillRect(-p.s * d / 2, -p.s * d / 4, p.s * d, p.s * d / 2); ctx.restore();
      }
      if (parts.length) requestAnimationFrame(tick); else ctx.clearRect(0, 0, c.width, c.height);
    };
    requestAnimationFrame(tick);
  }

  // ---------- bediening ----------
  function bind() {
    $('catSelect').onchange = e => { state.cat = e.target.value; state.index = 0; rebuild(); };
    $('mineSelect').onchange = e => { state.mineFilter = e.target.value; state.index = 0; rebuild(); };
    $('modelSelect').onchange = e => { state.modelFilter = e.target.value; state.index = 0; rebuild(); };
    let t;
    $('search').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim().toLowerCase(); state.index = 0; rebuild(); }, 150); };
    $('rate').onclick = e => { const b = e.target.closest('button'); if (b) rate(b.dataset.o); };
    $('labels').onclick = e => { const b = e.target.closest('button'); if (b) toggleTag(b.dataset.l); };
    $('prevBtn').onclick = () => move(-1);
    $('nextBtn').onclick = () => move(1);
    $('exportBtn').onclick = exportJson;
    $('cNote').addEventListener('change', () => {
      const q = state.queue[state.index]; const m = q && state.mine.get(q.key);
      if (m) persist(q.key, { ...m, opmerking: $('cNote').value.trim() });
    });
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.matches('input, textarea, select')) {
        if (e.key === 'Escape' || (e.key === 'Enter' && e.target.id === 'cNote')) e.target.blur();
        return;
      }
      const key = e.key.toLowerCase();
      if (e.key >= '1' && e.key <= '4') rate(ORDER[Number(e.key) - 1]);
      else if (TAG_KEYS[key]) toggleTag(TAG_KEYS[key]);
      else if (key === 'n') { e.preventDefault(); $('cNote').focus(); }
      else if (e.key === '0') rate(null);
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === '/') { e.preventDefault(); $('search').focus(); }
    });
  }

  async function start() {
    bind();
    renderDay();
    state.mine = loadLocal();
    try {
      const [questions, db] = await Promise.all([loadQuestions(), initDb().catch(() => false)]);
      state.all = questions;
      state.useDb = db;
      const badge = $('storeBadge');
      badge.textContent = db ? 'Opslag: database' : 'Opslag: deze browser';
      badge.classList.toggle('local', !db);
      badge.title = db ? 'Ingelogd als admin; oordelen gaan naar Supabase.' : 'Niet ingelogd: oordelen blijven in deze browser. Log in via Admin.';
      rebuild();
    } catch (err) {
      $('empty').hidden = false;
      $('empty').innerHTML = '<strong>Kon de vragen niet laden</strong>';
      $('empty').append(document.createTextNode(err.message));
    }
  }

  start();
})();
