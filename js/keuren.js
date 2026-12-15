// Netto · vragen keuren. Leest de kandidaatvragen van GitHub (branch develop)
// en bewaart jouw oordeel in Supabase (als je als admin bent ingelogd) of
// anders in deze browser. Exporteer geeft een JSON-bestand dat
// tools/pas_beoordelingen_toe.py in de kandidatenbestanden verwerkt.
(() => {
  const REPO = 'b-force-dev/Netto';
  const BRANCH = 'develop';
  const DIR = 'feiten/kandidaten';
  const SUPABASE_URL = 'https://bqatnnouxkjdzvvhqbly.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
  const LOCAL_KEY = 'netto-keuren-v1';
  const LABELS = { afgekeurd: 'Afkeuren', oke: 'Oké', goed: 'Goed', fantastisch: 'Fantastisch' };
  const ORDER = ['afgekeurd', 'oke', 'goed', 'fantastisch'];

  const $ = id => document.getElementById(id);
  const state = {
    all: [], mine: new Map(), cat: null, mineFilter: 'todo', modelFilter: 'goedgekeurd',
    search: '', shuffle: true, queue: [], index: 0, client: null, useDb: false,
  };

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
      state.mine.set(r.vraag_id, { oordeel: r.oordeel, opmerking: r.opmerking || '', op: r.beoordeeld_op });
    }
    return true;
  }

  async function persist(key, entry) {
    const q = state.all.find(x => x.key === key);
    if (entry) state.mine.set(key, entry); else state.mine.delete(key);
    saveLocal();
    if (!state.useDb) return;
    const { error } = await state.client.rpc('netto_keur_opslaan', {
      p_vraag_id: key, p_bestand: q?.file || '', p_oordeel: entry ? entry.oordeel : 'wissen', p_opmerking: entry?.opmerking || '',
    });
    if (error) toast('Niet opgeslagen in de database: ' + error.message + ' (wel in deze browser)', true);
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
  function seededOrder(items) {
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
    let queue = base.filter(q => state.mineFilter === 'all' || (state.mineFilter === 'done') === state.mine.has(q.key));
    queue = state.shuffle ? seededOrder(queue) : queue;
    state.queue = queue;
    const i = keepKey ? queue.findIndex(q => q.key === keepKey) : -1;
    state.index = i >= 0 ? i : Math.min(state.index, Math.max(queue.length - 1, 0));
    const done = base.filter(q => state.mine.has(q.key)).length;
    $('progressText').textContent = `${done} van ${base.length} beoordeeld in deze selectie · ${state.mine.size} in totaal`;
    $('progressFill').style.width = base.length ? `${(100 * done) / base.length}%` : '0';
    renderCats();
    render();
  }

  function renderCats() {
    const themes = new Map();
    for (const q of state.all) {
      if (!modelOk(q)) continue;
      const t = themes.get(q.theme) || { n: 0, done: 0 };
      t.n++; if (state.mine.has(q.key)) t.done++;
      themes.set(q.theme, t);
    }
    const ul = $('cats');
    ul.replaceChildren(...[...themes].sort((a, b) => a[0].localeCompare(b[0], 'nl')).map(([name, t]) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = state.cat === name ? 'on' : '';
      const label = document.createElement('span'); label.textContent = name[0].toUpperCase() + name.slice(1);
      const n = document.createElement('span'); n.className = 'n';
      n.innerHTML = t.done ? `<b>${t.done}</b>/${t.n}` : `${t.n}`;
      b.append(label, n);
      b.onclick = () => { state.cat = state.cat === name ? null : name; state.index = 0; rebuild(); };
      li.append(b);
      return li;
    }));
  }

  // ---------- tonen ----------
  const fmt = n => typeof n === 'number' ? n.toLocaleString('nl-NL') : String(n ?? '');

  function render() {
    const q = state.queue[state.index];
    $('card').hidden = !q;
    $('empty').hidden = !!q;
    if (!q) {
      $('empty').innerHTML = state.mineFilter === 'todo'
        ? '<strong>Alles gedaan hier 🎉</strong>Kies een andere categorie of zet het filter op "Alles".'
        : '<strong>Niets gevonden</strong>Pas de filters of de zoekterm aan.';
      return;
    }
    $('cCat').textContent = q.theme;
    $('cSub').textContent = q.category && q.category !== q.theme ? q.category : '';
    $('cPos').textContent = `${state.index + 1} / ${state.queue.length}`;
    $('cQ').textContent = q.question_nl || q.question_en;
    $('cQen').textContent = q.question_nl ? q.question_en : '';
    $('cAns').textContent = fmt(q.answer);
    $('cUnit').textContent = q.unit || '';

    const k = q.keuring || {};
    const model = $('cModel');
    model.replaceChildren();
    const v = document.createElement('span');
    v.className = 'verdict ' + (modelVerdict(q) === 'goedgekeurd' ? 'goed' : 'af');
    v.textContent = k.oordeel ? `Model: ${k.oordeel.replace(/_/g, ' ')}` : 'Nog niet gekeurd';
    model.append(v);
    if (k.plezier) {
      const s = document.createElement('span'); s.className = 'stars';
      s.textContent = '★'.repeat(k.plezier) + '☆'.repeat(5 - k.plezier); s.title = `plezier ${k.plezier}/5`;
      model.append(s);
    }
    if (q.uitleg_of_foto) model.append(Object.assign(document.createElement('span'), { textContent: '· uitleg of foto nodig' }));
    if (q.alleen_race) model.append(Object.assign(document.createElement('span'), { textContent: '· alleen Race' }));
    if (k.opmerking) model.append(Object.assign(document.createElement('span'), { className: 'remark', textContent: k.opmerking }));

    $('cEvidence').textContent = k.brongetal || q.evidence_nl || 'Geen bronzin opgeslagen.';
    $('cSource').textContent = q.source_url || '';
    $('cSource').href = q.source_url || '#';
    $('cExpl').textContent = q.explanation_nl || '';

    const mine = state.mine.get(q.key);
    document.querySelectorAll('#rate button').forEach(b => b.classList.toggle('on', mine?.oordeel === b.dataset.o));
    $('cNote').value = mine?.opmerking || '';
    $('cMine').textContent = mine ? `Jouw oordeel: ${LABELS[mine.oordeel]}` : '';
  }

  // ---------- acties ----------
  async function rate(oordeel) {
    const q = state.queue[state.index];
    if (!q) return;
    const entry = oordeel ? { oordeel, opmerking: $('cNote').value.trim(), op: new Date().toISOString() } : null;
    await persist(q.key, entry);
    toast(entry ? `${LABELS[oordeel]} ✓` : 'Oordeel gewist');
    if (state.mineFilter === 'todo' && entry) rebuild();
    else { if (entry) state.index = Math.min(state.index + 1, state.queue.length - 1); rebuild(state.queue[state.index]?.key); }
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
    const blob = new Blob([JSON.stringify({ versie: 1, gemaakt_op: new Date().toISOString(), beoordelingen: items }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob), download: `netto-beoordelingen-${new Date().toISOString().slice(0, 10)}.json`,
    });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  let toastTimer;
  function toast(text, error = false) {
    const t = $('toast');
    t.textContent = text; t.className = 'toast' + (error ? ' error' : ''); t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, error ? 5000 : 1400);
  }

  function segmented(id, key) {
    $(id).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      state[key] = b.dataset.v; state.index = 0; rebuild();
    });
  }

  function bind() {
    segmented('mineFilter', 'mineFilter');
    segmented('modelFilter', 'modelFilter');
    $('shuffle').onchange = e => { state.shuffle = e.target.checked; rebuild(state.queue[state.index]?.key); };
    $('allCats').onclick = () => { state.cat = null; state.index = 0; rebuild(); };
    let t;
    $('search').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim().toLowerCase(); state.index = 0; rebuild(); }, 150); };
    $('rate').onclick = e => { const b = e.target.closest('button'); if (b) rate(b.dataset.o); };
    $('prevBtn').onclick = () => move(-1);
    $('nextBtn').onclick = () => move(1);
    $('exportBtn').onclick = exportJson;
    $('cNote').addEventListener('change', () => {
      const q = state.queue[state.index]; const m = q && state.mine.get(q.key);
      if (m) persist(q.key, { ...m, opmerking: $('cNote').value.trim() });
    });
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea')) {
        if (e.key === 'Escape' || (e.key === 'Enter' && e.target.id === 'cNote')) e.target.blur();
        return;
      }
      if (e.key === '/') { e.preventDefault(); $('search').focus(); }
      else if (e.key >= '1' && e.key <= '4') rate(ORDER[Number(e.key) - 1]);
      else if (e.key === '0') rate(null);
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key.toLowerCase() === 'n') { e.preventDefault(); $('cNote').focus(); }
    });
  }

  async function start() {
    bind();
    state.mine = loadLocal();
    try {
      const [questions, db] = await Promise.all([loadQuestions(), initDb().catch(() => false)]);
      state.all = questions;
      state.useDb = db;
      const badge = $('storeBadge');
      badge.textContent = db ? 'Opslag: database' : 'Opslag: deze browser';
      badge.classList.toggle('local', !db);
      badge.title = db ? 'Ingelogd als admin; oordelen gaan naar Supabase.' : 'Niet ingelogd (of database nog niet klaar): oordelen blijven in deze browser. Log in via Admin.';
      rebuild();
    } catch (err) {
      $('progressText').textContent = 'Laden mislukt';
      $('empty').hidden = false;
      $('empty').innerHTML = '<strong>Kon de vragen niet laden</strong>';
      $('empty').append(document.createTextNode(err.message));
    }
  }

  start();
})();
