// Netto · vragenbank. Leest de kandidaatvragen en puzzels van GitHub (branch
// develop) en, voor admins, de geplande Dailies uit Supabase. Vragen filter je
// op het oordeel van de agent; zelf kun je labels zetten (zoals "foto nodig")
// en een oordeel geven. Lijst = veel tegelijk en in bulk, Kaart = één groot.
// Oordelen gaan naar Supabase (ingelogd als admin) of anders naar deze
// browser. Exporteer geeft JSON voor tools/pas_beoordelingen_toe.py.
// Agents kunnen twijfel melden met keuring.twijfel = "<reden>".
(() => {
  const REPO = 'b-force-dev/Netto';
  const BRANCH = 'develop';
  const DIR = 'feiten/kandidaten';
  const SUPABASE_URL = 'https://bqatnnouxkjdzvvhqbly.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
  const LOCAL_KEY = 'netto-keuren-v1';
  const DAY_KEY = 'netto-keuren-dag-v1';
  const VIEW_KEY = 'netto-keuren-weergave';
  const DAILY_GOAL = 25;
  const LABELS = { afgekeurd: 'Afkeuren', oke: 'Oké', goed: 'Goed', fantastisch: 'Fantastisch' };
  const ORDER = ['afgekeurd', 'oke', 'goed', 'fantastisch'];
  const SHORT = { afgekeurd: '✕', oke: '~', goed: '✓', fantastisch: '★' };
  const RATE_CLASS = { afgekeurd: 'r-af', oke: 'r-ok', goed: 'r-goed', fantastisch: 'r-fan' };
  const TAG_KEYS = { f: 'foto', s: 'stippellijn', k: 'te_lang', z: 'herformuleren', e: 'eenheid_weg', o: 'onduidelijk', b: 'bron', l: 'alleen_nl' };
  const TAG_NAMES = {
    foto: 'foto nodig', stippellijn: 'stippellijn nodig', te_lang: 'zin korter', herformuleren: 'zin onduidelijk',
    eenheid_weg: 'eenheid uit vraag', onduidelijk: 'begrip onduidelijk', bron: 'bron twijfelachtig', alleen_nl: '🇳🇱 alleen NL',
  };
  const CHANGE_NAMES = { eigenaar: '✏️ Aangepast na jouw opmerking', herschreven: '✏️ Herschreven door Claude', keuring: '🔧 Aangepast bij keuring' };

  const $ = id => document.getElementById(id);
  const today = () => new Date().toLocaleDateString('sv-SE');
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('sv-SE'); };
  // Labels die betekenen dat Claude de vraag eerst moet aanpassen (foto niet:
  // die komt later bij de uitleg en houdt de vraag niet tegen).
  const FIX_TAGS = new Set(['stippellijn', 'te_lang', 'herformuleren', 'eenheid_weg', 'onduidelijk', 'bron']);
  const STATUS_NAMES = { todo: 'Nog te bekijken', fix: '🔧 Bij Claude', herkeur: '⭐ Final selection', klaar: '✅ Definitief', af: '✕ Door jou afgekeurd' };
  const ASK_KEY = 'netto-keuren-review-gevraagd';
  const SEEN_KEY = 'netto-keuren-gezien';
  const LOOK_KEY = 'netto-keuren-meekijken-gevraagd';
  const WAIT_KEY = 'netto-keuren-wacht-sinds';
  const FILES_KEY = 'netto-keuren-bestanden';
  const SORT_KEY = 'netto-keuren-sorteren';
  const MIN = 60 * 1000;
  const state = {
    all: [], dailies: null, tab: 'vragen', mine: new Map(), cat: '', bak: 'alles', search: '',
    queue: [], index: 0, client: null, useDb: false, tags: new Set(), busy: false,
    view: localStorage.getItem(VIEW_KEY) === 'kaart' ? 'kaart' : 'lijst', sort: ['plezier', 'spelers', 'spelers-laag'].includes(localStorage.getItem(SORT_KEY)) ? localStorage.getItem(SORT_KEY) : '', offset: 0, frozen: null, pageSize: 25,
    rowTags: new Map(), resend: [], overviewCat: '', randomKey: '',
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
    $('todayText').textContent = `${n} vandaag`;
    $('todayFill').style.width = `${Math.min(100, (100 * n) / DAILY_GOAL)}%`;
    document.querySelector('.today').classList.toggle('done', n >= DAILY_GOAL);
    const alive = day.lastDay === today() || day.lastDay === yesterday();
    $('streak').textContent = alive && day.streak > 1 ? `🔥 ${day.streak} dagen` : '';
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
      const row = { oordeel: r.oordeel, opmerking: r.opmerking || '', op: r.beoordeeld_op, gok: r.gok ?? null, labels: r.labels || [] };
      // Staat er in deze browser iets nieuwers dat niet is aangekomen (database
      // even weg)? Dan wint dat en sturen we het zo opnieuw.
      const local = state.mine.get(r.vraag_id);
      const same = local && local.oordeel === row.oordeel && (local.opmerking || '') === row.opmerking && (local.labels || []).join() === row.labels.join();
      if (local && !same && stamp(local.op) > stamp(row.op) + 60000) { state.resend.push(r.vraag_id); continue; }
      state.mine.set(r.vraag_id, row);
    }
    return true;
  }

  // Eenmalig per browser: vragen die je vóór 17-12-2026 definitief maakte,
  // krijgen het merkteken 'definitief' (eerder leidden we dat af uit tijden).
  const MIGRATE_KEY = 'netto-keuren-definitief-merk';
  async function afterLoad() {
    for (const key of state.resend.splice(0)) {
      if (state.mine.has(key)) await persist(key, state.mine.get(key), true);
    }
    if (!state.useDb || localStorage.getItem(MIGRATE_KEY)) return;
    const until = stamp('2026-12-17T04:00:00Z');
    for (const q of state.all) {
      const m = state.mine.get(q.key), rv = reviewAt(q);
      if (hasVerdict(m) && m.oordeel !== 'afgekeurd' && !isDone(m) && !ask(m) && rv && stamp(m.op) > rv && stamp(m.op) < until) {
        await persist(q.key, { ...m, opmerking: DONE }, true);
      }
    }
    localStorage.setItem(MIGRATE_KEY, '1');
  }

  async function persist(key, entry, quiet = false) {
    const q = state.all.find(x => x.key === key);
    if (!key.startsWith('puzzel:')) candidates = null;
    if (entry) state.mine.set(key, entry); else state.mine.delete(key);
    saveLocal();
    if (!state.useDb) return null;
    const { error } = await state.client.rpc('netto_keur_opslaan', {
      p_vraag_id: key, p_bestand: key.startsWith('puzzel:') ? 'puzzels' : q?.file || '', p_oordeel: entry ? entry.oordeel : 'wissen',
      p_opmerking: entry?.opmerking || '', p_gok: entry?.gok ?? null, p_labels: entry?.labels || [],
    });
    if (error && !quiet) toast('Niet in de database opgeslagen (wel in deze browser): ' + error.message, true);
    return error || null;
  }

  // ---------- laden ----------
  // De nieuwste commit op de tak. GitHub staat zonder inlog 60 vragen per uur toe,
  // dus hier zuinig mee zijn (zie pollGap).
  let apiLeft = 60, loadedSha = '', headSha = '';
  const fileCache = new Map();
  async function branchSha() {
    const r = await fetch(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, { headers: { Accept: 'application/vnd.github.sha' }, cache: 'no-store' });
    const left = r.headers.get('x-ratelimit-remaining');
    if (left !== null && left !== '') apiLeft = Number(left);
    if (!r.ok) throw new Error('GitHub gaf ' + r.status);
    return (await r.text()).trim();
  }
  // Laadt de vragen van precies die commit: de gewone tak-link loopt bij GitHub
  // tot vijf minuten achter. Alleen gewijzigde bestanden worden opnieuw opgehaald.
  async function loadQuestions(known = '') {
    let sha = known;
    if (!sha) { try { sha = await branchSha(); } catch { /* dan de tak zelf */ } }
    const ref = sha || BRANCH;
    let files;
    try {
      const list = await fetch(`https://api.github.com/repos/${REPO}/contents/${DIR}?ref=${ref}`).then(r => {
        if (!r.ok) throw new Error('GitHub gaf ' + r.status + ' (probeer het over een paar minuten opnieuw)');
        return r.json();
      });
      files = list.filter(f => f.name.endsWith('.json')).map(f => ({ name: f.name, sha: f.sha || '' }));
      localStorage.setItem(FILES_KEY, JSON.stringify(files.map(f => f.name)));
    } catch (err) {
      // Te vaak gevraagd bij GitHub: dan de bestandenlijst van de vorige keer.
      let names = [];
      try { names = JSON.parse(localStorage.getItem(FILES_KEY) || '[]'); } catch { /* leeg */ }
      if (!names.length) throw err;
      files = names.map(name => ({ name, sha: '' }));
    }
    const parts = await Promise.all(files.map(async f => {
      const had = fileCache.get(f.name);
      let d = had && f.sha && had.sha === f.sha ? had.d : null;
      if (!d) {
        d = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/${DIR}/${f.name}`).then(r => r.json());
        fileCache.set(f.name, { sha: f.sha, d });
      }
      const qs = Array.isArray(d) ? d : (d.questions || Object.values(d).find(Array.isArray) || []);
      const theme = categoryFor(f.name);
      return qs.map(q => ({ ...q, file: f.name, theme, key: `${f.name.replace(/\.json$/, '')}/${q.id}` }));
    }));
    // Begrippen met een stippellijn (zelfde idee als in het spel).
    try {
      const b = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/feiten/begrippen.json`).then(r => r.json());
      setTerms(Array.isArray(b?.begrippen) ? b.begrippen : []);
    } catch { setTerms([]); }
    try {
      const v = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/puzzels/claude_voorstel.json`).then(r => r.ok ? r.json() : null);
      claudePick = new Map((v?.puzzels || []).map(x => [x.sleutel, x.waarom || '']));
      claudeSwap = new Map((v?.puzzels || []).filter(x => x.vervangt).map(x => [x.sleutel, x.vervangt]));
    } catch { claudePick = new Map(); }
    loadedSha = sha;
    return parts.flat();
  }

  // ---------- stippellijn: begrip met uitleg ----------
  let termRe = null;
  const termTips = new Map();
  function setTerms(list) {
    termTips.clear();
    const names = [];
    for (const b of list) {
      for (const t of [b.term, ...(b.aliassen || [])]) {
        if (typeof t === 'string' && t.trim()) { termTips.set(t.toLowerCase(), b.nl || b.en || ''); names.push(t); }
      }
    }
    names.sort((a, b) => b.length - a.length);
    const esc = names.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    termRe = esc.length ? new RegExp('(?<![\\p{L}\\p{N}_])(' + esc.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu') : null;
  }
  // Zet de tekst in een element; herkende begrippen krijgen een stippellijn.
  function setQuestionText(node, text) {
    node.replaceChildren();
    if (!termRe) { node.textContent = text; return false; }
    let last = 0, found = false;
    for (const m of text.matchAll(termRe)) {
      node.append(text.slice(last, m.index));
      const span = el('span', 'begrip', m[0]);
      span.dataset.tip = termTips.get(m[0].toLowerCase()) || '';
      span.title = span.dataset.tip;
      node.append(span);
      last = m.index + m[0].length;
      found = true;
    }
    node.append(text.slice(last));
    return found;
  }

  // ---------- filteren ----------
  function order(items) {
    const seed = Number(localStorage.getItem('netto-keuren-seed')) || Math.floor(Math.random() * 1e9);
    localStorage.setItem('netto-keuren-seed', seed);
    const h = s => { let x = seed; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 2654435761) >>> 0; return x; };
    const list = [...items].sort((a, b) => h(a.key) - h(b.key));
    // In Definitief staat wat je het laatst definitief maakte bovenaan.
    if (state.bak === 'mijn') list.sort((a, b) => stamp(state.mine.get(b.key)?.op) - stamp(state.mine.get(a.key)?.op));
    // Sorteren op plezier: meeste sterren eerst; bij gelijke sterren blijft de volgorde van hierboven.
    if (state.sort === 'plezier') list.sort((a, b) => (b.keuring?.plezier || 0) - (a.keuring?.plezier || 0));
    // Sorteren op de spelerstest; vragen zonder score komen achteraan.
    if (state.sort === 'spelers') list.sort((a, b) => (spOf(b)?.gem ?? -1) - (spOf(a)?.gem ?? -1));
    if (state.sort === 'spelers-laag') list.sort((a, b) => (spOf(a)?.gem ?? 9) - (spOf(b)?.gem ?? 9));
    return list;
  }
  // Het oordeel van de agent zelf. Na het verwerken van jouw oordeel staat dat
  // in keuring.model_oordeel; keuring.oordeel is dan jouw oordeel.
  const agentRaw = q => { const k = q.keuring || {}; return (k.model_oordeel ? k.model_oordeel.oordeel : k.oordeel) || ''; };
  const modelVerdict = q => agentRaw(q).startsWith('goedgekeurd') ? 'goedgekeurd' : (agentRaw(q) || 'geen');
  const doubt = q => { const t = q.keuring?.twijfel; return t ? (typeof t === 'string' ? t : 'geen reden opgegeven') : ''; };
  // Wat Claude van de vraag vindt nadat jij hem bekeken hebt:
  // keuring.claude_mening = { oordeel: goed|twijfel|afkeuren, eens, tekst, op }.
  const opinion = q => q.keuring?.claude_mening || null;
  const claudeVerdict = q => { const o = opinion(q); return !o ? 'goed' : o.oordeel || (o.eens ? 'goed' : 'twijfel'); };
  const CLAUDE_TEXT = { goed: '🤖 Claude: ✅ eens', twijfel: '🤖 Claude: ⚠️ twijfelt nog', afkeuren: '🤖 Claude: ✕ zou afkeuren' };
  function opinionEl(q, tag = 'p') {
    const o = opinion(q);
    if (!o) return null;
    const v = claudeVerdict(q);
    const box = el(tag, 'mening ' + (v === 'goed' ? 'm-ok' : 'm-twijfel'));
    box.append(el('b', '', CLAUDE_TEXT[v]), document.createTextNode(o.tekst ? ' — ' + o.tekst : ''));
    return box;
  }
  // De route van een vraag:
  //   todo    jij hebt hem nog niet bekeken
  //   fix     jij vroeg iets (label, opmerking, twijfel): hij ligt bij Claude
  //   herkeur Final selection: gewoon goedgekeurd door jou, of Claude heeft
  //           gekeken (dan kan het ook 'Claude twijfelt' zijn)
  //   klaar   jij hebt hem daarna definitief gemaakt
  //   af      door jou afgekeurd
  // Claude kijkt = keuring.claude_mening.op of keuring.aangepast_op. Een
  // opmerking of label zonder oordeel heeft oordeel 'opmerking'.
  const hasVerdict = m => !!m && m.oordeel !== 'opmerking';
  const stamp = t => (t ? new Date(t).getTime() || 0 : 0);
  const reviewAt = q => Math.max(stamp(q.keuring?.claude_mening?.op), stamp(q.keuring?.aangepast_op));
  // Merktekens in het opmerkingenveld (de database heeft er geen eigen veld voor).
  const DONE = '✅ definitief';
  const DOUBT = '🤔 twijfel';
  const isDone = m => hasVerdict(m) && m.oordeel !== 'afgekeurd' && (m.opmerking || '').startsWith(DONE);
  // Twijfel mag samen met een oordeel: "Goed, maar ik weet het niet zeker".
  const isDoubt = m => !!m && m.oordeel !== 'afgekeurd' && (m.opmerking || '').startsWith(DOUBT);
  // De opmerking zoals je hem ziet (zonder 'definitief') en wat jij zelf typte.
  const shownNote = m => { const t = m?.opmerking || ''; return t.startsWith(DONE) ? '' : t; };
  const userText = m => { const t = shownNote(m); return t.startsWith(DOUBT) ? t.slice(DOUBT.length).replace(/^( opnieuw)?:?\s*/, '') : t; };
  // Wat jij aan Claude vraagt: je opmerking plus de aanpas-labels. Leeg = niets te doen.
  const ask = m => [shownNote(m), ...(m?.labels || []).filter(l => FIX_TAGS.has(l)).sort()].join('|');
  // Claude schrijft bij een review op welke versie van jouw oordeel hij zag
  // (claude_mening.voor). Verander jij daarna je opmerking of labels, of keur je
  // af, dan telt die review niet meer. Zo hangt er niets af van klokken.
  function status(q) {
    const m = state.mine.get(q.key);
    if (!m) return 'todo';
    const rv = reviewAt(q);
    const older = stamp(m.op) < rv;
    // Definitief blijft definitief, tenzij Claude daarna de zin aanpaste of bezwaar maakte.
    // Een herschrijving op verzoek van de eigenaar zelf hoeft niet opnieuw bekeken te worden.
    const own = q.vorige_vraag?.op_verzoek_eigenaar;
    const rewritten = Math.max(stamp(q.keuring?.aangepast_op), own ? 0 : stamp(q.vorige_vraag?.herschreven_op)) > stamp(m.op);
    if (isDone(m)) return older && (rewritten || claudeVerdict(q) !== 'goed') ? 'herkeur' : 'klaar';
    const no = m.oordeel === 'afgekeurd';
    const cm = q.keuring?.claude_mening;
    const snap = cm?.voor && stamp(cm.op) >= rv ? cm.voor : null;
    const seen = !!rv && (snap
      ? no === (snap.oordeel === 'afgekeurd') && (!ask(m) || ask(m) === ask(snap))
      : older || (!no && !ask(m)));
    if (seen) return 'herkeur';
    if (no) return 'af';
    // Een aanpas-label, opmerking of twijfel: de vraag ligt bij Claude.
    if (ask(m)) return 'fix';
    // Gewoon goedgekeurd, niets te vragen: meteen naar Final selection.
    return hasVerdict(m) ? 'herkeur' : 'todo';
  }
  // Heeft Claude naar deze vraag gekeken (en geldt dat nog)?
  const reviewed = q => status(q) === 'herkeur' && reviewAt(q) > 0;
  // Een agent kan een sterke vraag die jij nog niet zag voordragen (keuring.voorgedragen):
  // die staat dan meteen in Final selection, zodat jij hem in één klik definitief maakt.
  const proposed = q => !!q.keuring?.voorgedragen && modelVerdict(q) === 'goedgekeurd' && status(q) === 'todo';
  const inFinal = q => (status(q) === 'herkeur' && claudeVerdict(q) === 'goed') || proposed(q);
  // Claude keek al vóór jou en twijfelt of zou afkeuren: jij beslist (Definitief of Afkeuren).
  const claudeDoubt = q => status(q) === 'todo' && !proposed(q) && !!opinion(q) && claudeVerdict(q) !== 'goed';
  const claudeNo = q => (status(q) === 'herkeur' && claudeVerdict(q) !== 'goed') || claudeDoubt(q);
  // Claude keek al vóór jou en vindt hem goed: eigen bak, jij beslist per vraag (niet in Final selection).
  const claudeLikes = q => status(q) === 'todo' && !proposed(q) && !!opinion(q) && claudeVerdict(q) === 'goed';
  const claudeSaw = q => claudeDoubt(q) || claudeLikes(q);

  // Wat is er aan de vraag veranderd? eigenaar = na jouw opmerking of label
  // (keuring.aangepast_op), herschreven = door Claude (vorige_vraag),
  // keuring = door de agent tijdens het keuren (oud in keuring.oud).
  function changeKind(q) {
    if (q.keuring?.aangepast_op) return 'eigenaar';
    if (q.vorige_vraag) return 'herschreven';
    if (agentRaw(q) === 'goedgekeurd_na_aanpassing') return 'keuring';
    return '';
  }
  const oldText = q => q.vorige_vraag?.nl || q.keuring?.oud?.question_nl || '';
  const isNl = q => !!q.alleen_nl || (state.mine.get(q.key)?.labels || []).includes('alleen_nl');
  // Afgekeurd = jouw oordeel als je er een gaf, anders dat van de agent.
  function rejected(q) {
    const m = state.mine.get(q.key);
    if (status(q) === 'herkeur' || status(q) === 'klaar' || status(q) === 'fix') return false;
    return hasVerdict(m) ? m.oordeel === 'afgekeurd' : modelVerdict(q) === 'afgekeurd';
  }
  // De bakken bovenaan: precies één tegelijk.
  function bakOk(q, bak = state.bak) {
    if (bak === 'afgekeurd') return rejected(q);
    if (rejected(q)) return false;
    switch (bak) {
      case 'todo': return status(q) === 'todo' && !proposed(q) && !claudeSaw(q);
      case 'goed': return claudeLikes(q);
      case 'final': return inFinal(q);
      case 'nee': return claudeNo(q);
      case 'fix': return status(q) === 'fix';
      case 'mijn': return status(q) === 'klaar';
      case 'twijfel': return !!doubt(q) && status(q) === 'todo' && !claudeSaw(q);
      case 'geen': return modelVerdict(q) === 'geen';
      case 'nl': return isNl(q);
      case 'herschreven': return !!changeKind(q);
      default: return true;
    }
  }
  const statusText = q => {
    const s = status(q);
    if (s === 'herkeur') return { goed: '⭐ Final selection', twijfel: '⚠️ Claude twijfelt', afkeuren: '🤖 Claude zou afkeuren' }[claudeVerdict(q)];
    if (claudeDoubt(q)) return { twijfel: '⚠️ Claude twijfelt', afkeuren: '🤖 Claude zou afkeuren' }[claudeVerdict(q)];
    if (claudeLikes(q)) return '👍 Claude vindt deze goed';
    if (proposed(q)) return '⭐ Voorgedragen door agent';
    if (s !== 'fix') return STATUS_NAMES[s];
    const m = state.mine.get(q.key);
    if (isDoubt(m)) return '🤔 Jij twijfelt · bij Claude';
    const todo = (m.labels || []).filter(l => FIX_TAGS.has(l)).map(l => TAG_NAMES[l]);
    if (shownNote(m)) todo.push('opmerking');
    return STATUS_NAMES.fix + (todo.length ? `: ${todo.join(', ')}` : '');
  };
  const matches = q => {
    if (!state.search) return true;
    const hay = [q.question_nl, q.question_en, q.answer, q.unit, q.source_url, q.evidence_nl, q.category, q.theme].join(' ').toLowerCase();
    return state.search.split(/\s+/).every(w => hay.includes(w));
  };

  function rebuild(keepKey) {
    if ($('qUsage').value) state.frozen = null;
    if (state.tab === 'puzzels') renderPuzzles();
    else indexPuzzles();
    const filter = $('qUsage').value;
    const base = state.all.filter(q => (!filter || used.has(q.key) === (filter === 'used')) && (!state.cat || q.theme === state.cat) && matches(q));
    const prevKey = state.queue[state.index]?.key;
    document.querySelectorAll('#bakken button').forEach(b => {
      const n = base.filter(q => bakOk(q, b.dataset.b)).length;
      b.querySelector('b').textContent = n;
      b.classList.toggle('on', b.dataset.b === state.bak);
      // lege bakken die je zelden nodig hebt verbergen
      b.hidden = b.hasAttribute('data-hide-empty') && !n && b.dataset.b !== state.bak;
    });
    state.queue = order(base.filter(q => bakOk(q)));
    const i = keepKey ? state.queue.findIndex(q => q.key === keepKey) : -1;
    state.index = i >= 0 ? i : Math.min(state.index, Math.max(state.queue.length - 1, 0));
    renderNews();
    renderView(state.queue[state.index]?.key !== prevKey);
  }

  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

  // Alleen voor de indeling halen we reeksnummers weg. De sleutel blijft bestand/id.
  const CATEGORIES = [
    ['Aardrijkskunde', '🌍', ['aardrijkskunde_europa', 'aardrijkskunde_wereld', 'geografie']],
    ['Dagelijks leven', '🛒', ['dagelijks_leven', 'huis_spullen', 'kleding', 'school_kantoor', 'gewone_dingen', 'economie_geld']],
    ['Dieren', '🐾', ['dieren']],
    ['Eten & drinken', '🍫', ['eten_drinken']],
    ['Feestdagen', '🎄', ['feestdagen', 'kerst_winter']],
    ['Gebouwen', '🏛️', ['bouwwerken', 'gebouwen_en_infrastructuur', 'pretparken_tunnels']],
    ['Gemengd', '🧩', ['gemengd', 'overig', 'eten_lichaam_dieren', 'achter_de_schermen', 'dieren_eten', 'lichaam_uitvindingen',
      'plekken_voorwerpen', 'sport_natuur', 'verhalen', 'verrassend']],
    ['Geschiedenis', '📜', ['geschiedenis', 'geschiedenis_reizen']],
    ['Kunst & cultuur', '🎭', ['boeken_taal', 'cultuur', 'film_tv_strips', 'kunst_geld', 'muziek_instrumenten', 'popcultuur',
      'muziek', 'films_en_series', 'boeken_en_literatuur', 'taal', 'filosofie_psychologie_en_relig', 'kunst_en_cultuur', 'popmuziek']],
    ['Lichaam', '🫀', ['lichaam', 'biologie_gezondheid']],
    ['Natuur & wetenschap', '🌱', ['natuur_wetenschap', 'planten', 'weer_zee', 'scheikunde', 'wiskunde', 'milieu_en_duurzaamheid']],
    ['Nieuws & politiek', '📰', ['nieuws', 'politiek_en_recht']],
    ['Records', '🏆', ['mensenrecords', 'records_en_vergelijkingen']],
    ['Ruimte', '🚀', ['ruimtevaart', 'sterrenkunde_ruimte']],
    ['Spellen', '🎲', ['spellen_speelgoed', 'spellen_en_speelgoed']],
    ['Sport', '⚽', ['sport', 'olympische_spelen_wk']],
    ['Technologie', '💻', ['computers_games', 'merken_uitvindingen', 'technologie', 'wereld_techniek', 'landbouw_en_industrie']],
    ['Vervoer', '🚗', ['vervoer', 'verkeer_vervoer', 'schepen_zeevaart']],
  ];
  function categoryFor(file) {
    const topic = file.replace(/\.json$/, '').replace(/^(oud_\d+|nieuw)_/, '')
      .replace(/^nieuws_(?:week_)?\d+_\d+$/, 'nieuws').replace(/_\d+$/, '');
    return CATEGORIES.find(([, , topics]) => topics.includes(topic))?.[0] || 'Gemengd';
  }
  const themeIcon = name => CATEGORIES.find(([label]) => label === name)?.[1] || '📋';
  const usable = q => modelVerdict(q) === 'goedgekeurd' && !rejected(q);
  const progress = t => `${fmt(t.done)} van ${fmt(t.usable)} · ${pct(t.done, t.usable)}%`;
  function progressBar(t) {
    const bar = el('span', 'bar');
    const fill = el('i');
    fill.style.width = `${pct(t.done, t.usable)}%`;
    bar.append(fill);
    return bar;
  }

  function renderCats() {
    const counts = () => ({ usable: 0, done: 0, shown: 0 });
    const themes = new Map();
    const sum = counts();
    let mineCount = 0, todo = 0;
    for (const q of state.all) {
      const t = themes.get(q.theme) || counts();
      if (usable(q)) {
        t.usable++; sum.usable++;
        if (status(q) === 'klaar') { t.done++; sum.done++; }
      }
      if (matches(q) && bakOk(q)) { t.shown++; sum.shown++; }
      if (state.mine.has(q.key)) mineCount++;
      if (bakOk(q, 'todo')) todo++;
      themes.set(q.theme, t);
    }
    $('totalPct').textContent = progress(sum);
    $('totalFill').style.width = `${pct(sum.done, sum.usable)}%`;
    $('totalText').textContent = `👀 ${fmt(todo)} nog te bekijken · 👤 ${fmt(mineCount)} door jou bekeken`;

    const overview = state.view === 'overzicht';
    const active = overview ? state.overviewCat : state.cat;
    const row = (name, t) => {
      const b = el('button', active === name ? 'on' : '');
      b.type = 'button';
      b.title = `${t.done} van ${t.usable} bruikbare vragen door jou definitief gemaakt (${pct(t.done, t.usable)}%)`;
      const count = overview ? t.usable : t.shown;
      b.append(el('span', 'cat-name', `${themeIcon(name)} ${name || 'Alle categorieën'}`),
        el('span', 'pct', `${count} · ${pct(t.done, t.usable)}%`), progressBar(t));
      b.onclick = () => {
        const next = active === name ? '' : name;
        if (overview) return openOverview(next);
        state.cat = next; state.index = 0; state.offset = 0; state.frozen = null; rebuild();
      };
      const li = el('li');
      li.append(b);
      return li;
    };
    const sorted = [...themes].sort(([a], [b]) => a.localeCompare(b, 'nl'));
    $('cats').replaceChildren(row('', sum), ...sorted.map(([name, t]) => row(name, t)));
    return sorted;
  }

  // ---------- tonen ----------
  const fmt = n => (typeof n === 'number' ? n.toLocaleString('nl-NL') : String(n ?? ''));
  // Jaartallen zonder punt (1825, niet 1.825).
  const isYear = q => /^(jaar|year|jaartal)$/i.test(String(q.unit || '').trim()) || /^in (welk|what) (jaar|year)/i.test(q.question_nl || q.question_en || '');
  const fmtAns = q => (isYear(q) ? String(q.answer) : fmt(q.answer));
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Spelerstest: hoe nieuwsgierig vijf AI-spelers naar het antwoord zijn
  // (keuring.spelers = { gem, kent, onduidelijk, scores: { Sanne: { leuk, reactie } } }).
  const SPELERS = ['Sanne', 'Mark', 'Priya', 'Lena', 'Aiko'];
  const SPELER_INFO = 'Sanne 17 NL · Mark 46 UK · Priya 29 CA · Lena 62 DE · Aiko 35 JP';
  function spOf(q) { return q.keuring?.spelers || null; }
  const fmt1 = x => x.toFixed(1).replace('.', ',');
  const spClass = x => 'sp' + Math.min(5, Math.max(1, Math.round(x)));
  const spTitle = s => 'Spelerstest: hoe nieuwsgierig zijn spelers? (1–5)\n' +
    SPELERS.filter(n => s.scores?.[n]).map(n => `${n} ${s.scores[n].leuk} · ${s.scores[n].reactie}`).join('\n');
  function spelersEl(q) {
    const s = spOf(q);
    if (!s) return null;
    const box = el('span', 'sp');
    box.title = spTitle(s);
    box.append(el('b', spClass(s.gem), `👥 ${fmt1(s.gem)}`));
    for (const n of SPELERS) if (s.scores?.[n]) box.append(el('i', spClass(s.scores[n].leuk)));
    return box;
  }

  // Het overzicht staat los van de zoekterm, filters en positie in de keurlijst.
  function openOverview(category = '', randomKey = '') {
    state.overviewCat = category;
    state.randomKey = randomKey;
    renderView();
    $('overviewTitle').focus({ preventScroll: true });
    $('overview').scrollIntoView({ block: 'start' });
  }

  function quizCard(q) {
    const card = el('button', 'quiz-card');
    card.type = 'button';
    const label = status(q) === 'klaar' ? STATUS_NAMES.klaar : inFinal(q) ? STATUS_NAMES.herkeur : 'Open';
    const answer = el('span', 'quiz-answer', `${fmtAns(q)} ${q.unit || ''}`.trim());
    const prompt = el('span', 'quiz-prompt', 'Toon antwoord');
    answer.hidden = true;
    card.setAttribute('aria-expanded', 'false');
    card.append(el('span', 'muted', label), el('strong', '', q.question_nl), prompt, answer);
    if (spOf(q)) card.append(spelersEl(q));
    card.onclick = () => {
      answer.hidden = !answer.hidden;
      prompt.hidden = !answer.hidden;
      card.setAttribute('aria-expanded', String(!answer.hidden));
    };
    return card;
  }

  function renderSpelersChart(show) {
    const box = $('overviewChart');
    const qs = state.all.filter(q => usable(q) && spOf(q));
    box.hidden = !show || !qs.length;
    if (box.hidden) return;
    const avg = list => list.reduce((t, q) => t + spOf(q).gem, 0) / list.length;

    // Verdeling in halve punten (1–1,5 … 4,5–5).
    const bins = [];
    for (let lo = 1; lo < 5; lo += 0.5) {
      bins.push({ lo, n: qs.filter(q => spOf(q).gem >= lo && (spOf(q).gem < lo + 0.5 || lo === 4.5)).length });
    }
    const max = Math.max(1, ...bins.map(b => b.n));
    const hist = el('div', 'sp-hist');
    for (const b of bins) {
      const col = el('div', 'sp-col');
      col.title = `${b.n} vragen tussen ${fmt1(b.lo)} en ${fmt1(b.lo + 0.5)}`;
      const track = el('div', 'sp-bar');
      const bar = el('i', spClass(b.lo + 0.25));
      bar.style.height = `${Math.round(100 * b.n / max)}%`;
      track.append(bar);
      col.append(el('span', 'sp-n', String(b.n)), track, el('span', 'sp-lo', fmt1(b.lo)));
      hist.append(col);
    }

    // Per categorie: gemiddelde, klik voor de vragen.
    const cats = [...new Set(qs.map(q => q.theme))]
      .map(name => { const list = qs.filter(q => q.theme === name); return { name, n: list.length, avg: avg(list) }; })
      .sort((a, b) => b.avg - a.avg);
    const catBox = el('div', 'sp-cats');
    for (const c of cats) {
      const row = el('button', 'sp-cat');
      row.type = 'button';
      row.title = `${c.n} vragen · klik om ze te bekijken`;
      const track = el('span', 'sp-track');
      const fill = el('i', spClass(c.avg));
      fill.style.width = `${Math.round((c.avg - 1) / 4 * 100)}%`;
      track.append(fill);
      row.append(el('span', 'sp-name', `${themeIcon(c.name)} ${c.name}`), track, el('b', '', fmt1(c.avg)));
      row.onclick = () => openOverview(c.name);
      catBox.append(row);
    }

    // De leukste en saaiste vragen; klik om de kaart te openen.
    const sorted = [...qs].sort((a, b) => spOf(b).gem - spOf(a).gem);
    const list = (title, items) => {
      const wrap = el('div', 'sp-box');
      wrap.append(el('h3', '', title));
      const ol = el('ol', 'sp-list');
      for (const q of items) {
        const li = el('li');
        const btn = el('button', '');
        btn.type = 'button';
        btn.title = spTitle(spOf(q));
        btn.append(el('b', spClass(spOf(q).gem), fmt1(spOf(q).gem)), el('span', '', q.question_nl));
        btn.onclick = () => openOverview('', q.key);
        li.append(btn);
        ol.append(li);
      }
      wrap.append(ol);
      return wrap;
    };
    const card = (title, body) => { const c = el('div', 'sp-box'); c.append(el('h3', '', title), body); return c; };

    const head = el('h2', '', '👥 Spelerstest');
    head.id = 'spTitle';
    box.replaceChildren(head,
      el('p', 'muted', `Vijf AI-spelers (${SPELER_INFO}) gaven elke vraag 1 tot 5 voor hoe nieuwsgierig ze zijn naar het antwoord. ` +
        `Gemiddeld ${fmt1(avg(qs))} over ${qs.length} vragen.`),
      Object.assign(el('div', 'sp-grid'), {}),
    );
    const grid = box.lastChild;
    grid.append(card('Verdeling', hist), card('Per categorie', catBox),
      list('⭐ Leukste 10', sorted.slice(0, 10)), list('😴 Saaiste 10', sorted.slice(-10).reverse()));
  }

  function renderOverview(themes) {
    const grid = $('overviewGrid');
    const cat = state.overviewCat;
    const ready = state.all.filter(q => status(q) === 'klaar');
    const random = state.all.find(q => q.key === state.randomKey);
    $('randomQuestion').disabled = !ready.length;
    $('randomQuestion').onclick = () => {
      const pool = ready.length > 1 ? ready.filter(q => q !== random) : ready;
      openOverview('', pool[Math.floor(Math.random() * pool.length)].key);
    };
    $('overviewBack').hidden = !cat && !random;
    const name = random?.theme || cat;
    $('overviewTitle').textContent = name ? `${themeIcon(name)} ${name}` : 'Categorieën';
    grid.classList.toggle('questions', !!name);
    grid.classList.toggle('single', !!random);
    if (name) {
      const questions = random ? [random] : state.all.filter(q => q.theme === cat && usable(q));
      $('overviewHint').textContent = questions.length ? 'Raad het antwoord en tik op de kaart om het te zien.' : 'Nog geen bruikbare vragen in deze categorie.';
      grid.replaceChildren(...questions.map(quizCard));
      renderSpelersChart(false);
      return;
    }
    renderSpelersChart(true);
    $('overviewHint').textContent = 'Per categorie zie je hoeveel bruikbare vragen je definitief maakte.' +
      (ready.length ? '' : ' Maak eerst een vraag definitief om te kunnen dobbelen.');
    grid.replaceChildren(...themes.map(([name, t]) => {
      const tile = el('button', 'category-tile');
      tile.type = 'button';
      tile.append(el('span', 'tile-icon', themeIcon(name)), el('strong', '', name),
        el('span', 'muted', `${t.done} van ${t.usable} definitief`), progressBar(t));
      tile.onclick = () => openOverview(name);
      return tile;
    }));
  }

  function renderView(animate = true) {
    const themes = renderCats();
    const overview = state.view === 'overzicht';
    $('tabVragen').classList.toggle('overview-mode', overview);
    $('overview').hidden = !overview;
    document.querySelectorAll('#viewSeg button').forEach(b => {
      b.classList.toggle('on', b.dataset.v === state.view);
      b.setAttribute('aria-pressed', String(b.dataset.v === state.view));
    });
    $('keys').hidden = state.view !== 'kaart';
    if (overview) {
      $('empty').hidden = $('card').hidden = $('list').hidden = true;
      renderOverview(themes);
      return;
    }
    const empty = !state.queue.length;
    $('empty').hidden = !empty;
    if (empty) {
      $('card').hidden = true;
      $('list').hidden = true;
      $('empty').innerHTML = state.bak === 'todo' || state.bak === 'final'
        ? '<strong>Alles bekeken in deze selectie 🎉</strong>Lekker bezig! Kies een andere categorie of filter.'
        : '<strong>Hier staat (nog) niets 🌱</strong>Kies een ander filter, een andere categorie of zoekterm.';
      return;
    }
    $('card').hidden = state.view !== 'kaart';
    $('list').hidden = state.view !== 'lijst';
    if (state.view === 'kaart') render(animate); else renderList();
  }

  function render(animate = true) {
    const q = state.queue[state.index];
    if (!q) return;
    const card = $('card');
    card.className = 'card';
    if (animate) { void card.offsetWidth; card.classList.add('enter'); }
    $('cCat').textContent = `${themeIcon(q.theme)} ${q.theme}`;
    $('cPos').textContent = `${state.index + 1} / ${state.queue.length}`;
    setQuestionText($('cQ'), q.question_nl || q.question_en);
    $('cUsage').textContent = usage(q);
    $('cQen').textContent = q.question_nl ? q.question_en : '';

    const mine = state.mine.get(q.key);
    state.tags = startTags(q);
    fillDetails(q);

    const again = reviewed(q);
    document.querySelectorAll('#rate button').forEach(b => b.classList.toggle('on',
      !again && (b.dataset.o === 'twijfel' ? isDoubt(mine) : mine?.oordeel === b.dataset.o)));
    renderTags();
    $('cNote').value = again ? '' : userText(mine);
    $('cMine').textContent = (mine && status(q) !== 'todo') || proposed(q) || claudeSaw(q) ? statusText(q) : '';
  }

  // Bij opnieuw keuren beginnen de aanpas-labels leeg; foto blijft staan.
  function startTags(q) {
    const labels = state.mine.get(q.key)?.labels || [];
    return new Set(status(q) === 'herkeur' ? labels.filter(l => !FIX_TAGS.has(l)) : labels);
  }

  function agentText(q) {
    // Het oordeel van de agent zelf (na verwerken staat dat in model_oordeel).
    const own = agentRaw(q);
    if (!own) return { text: 'Agent: nog niet gekeurd', cls: 'pill' };
    const ok = String(own).startsWith('goedgekeurd');
    // Heb jij al geoordeeld, dan telt jouw oordeel; dat van de agent staat er klein bij.
    const st = status(q);
    if (st === 'klaar' || st === 'af' || st === 'fix') return { text: `agent vond: ${ok ? 'goed' : 'afgekeurd'}`, cls: 'pill p-quiet' };
    return { text: ok ? 'Agent: goedgekeurd' : 'Agent: afgekeurd', cls: 'pill ' + (ok ? 'p-ok' : 'p-no') };
  }

  function renderTags() {
    document.querySelectorAll('#labels button').forEach(b => b.classList.toggle('on', state.tags.has(b.dataset.l)));
  }

  function fillDetails(q) {
    $('cAns').textContent = fmtAns(q);
    $('cUnit').textContent = q.unit || '';
    const k = q.keuring || {};
    const model = $('cModel');
    const agent = agentText(q);
    model.replaceChildren(el('span', agent.cls, agent.text));
    if (k.plezier) model.append(el('span', 'stars', '★'.repeat(k.plezier) + '☆'.repeat(5 - k.plezier)));
    if (q.uitleg_of_foto) model.append(el('span', '', 'uitleg of foto al gemarkeerd'));
    if (k.opmerking) model.append(el('span', 'remark', k.opmerking));
    $('cEvidence').textContent = k.brongetal || q.evidence_nl || 'Geen bronzin opgeslagen.';
    $('cSource').textContent = q.source_url || '';
    $('cSource').href = q.source_url || '#';
    $('cExpl').textContent = q.explanation_nl || '';
    const sp = spOf(q);
    $('cSpelers').hidden = !sp;
    $('cSpelers').replaceChildren();
    if (sp) {
      $('cSpelers').append(el('strong', '', `👥 Spelerstest: ${fmt1(sp.gem)} van 5`));
      for (const n of SPELERS) {
        const v = sp.scores?.[n];
        if (!v) continue;
        const row = el('div', 'sp-r');
        row.append(el('i', spClass(v.leuk), String(v.leuk)), el('b', '', n), el('span', '', v.reactie));
        $('cSpelers').append(row);
      }
    }
    $('cDoubt').hidden = !doubt(q);
    $('cDoubt').textContent = doubt(q);
    const kind = changeKind(q);
    $('cFixed').hidden = !kind && !opinion(q);
    $('cFixed').replaceChildren();
    if (!kind && opinion(q)) $('cFixed').append(opinionEl(q, 'span'));
    if (kind) {
      const when = String(k.aangepast_op || q.vorige_vraag?.herschreven_op || '').slice(0, 10);
      $('cFixed').append(el('b', '', CHANGE_NAMES[kind]), document.createTextNode(when ? ` · ${when}` : ''));
      const line = (label, text, cls) => {
        const row = el('span', 'fx ' + (cls || ''));
        row.append(el('i', '', label), el('span', '', text));
        $('cFixed').append(row);
      };
      if (oldText(q)) line('Was', oldText(q), 'fx-was');
      if (oldText(q)) line('Nu', q.question_nl || q.question_en, 'fx-nu');
      if (q.vorige_vraag?.answer != null && q.vorige_vraag.answer !== q.answer) line('Antwoord', `${fmt(q.vorige_vraag.answer)} → ${fmt(q.answer)}`);
      if (k.aanpassing) line('Wat', k.aanpassing);
      const said = state.mine.get(q.key);
      if (status(q) === 'herkeur' && shownNote(said)) line('Jij zei', shownNote(said));
      const o = opinionEl(q, 'span');
      if (o) $('cFixed').append(o);
    }
  }

  // ---------- lijst ----------
  // De pagina blijft staan terwijl je keurt (ook als een vraag daardoor uit de
  // bak valt); pas bij Volgende/Vorige of een ander filter komt er een nieuwe.
  function pageItems() {
    if (!state.frozen) {
      state.offset = Math.max(0, Math.min(state.offset, Math.max(0, state.queue.length - 1)));
      state.frozen = state.queue.slice(state.offset, state.offset + state.pageSize);
    }
    return state.frozen;
  }
  const stillQueued = () => { const keys = new Set(state.queue.map(q => q.key)); return pageItems().filter(q => keys.has(q.key)).length; };

  function renderList() {
    const items = pageItems();
    $('rows').replaceChildren(...items.map(q => {
      const mine = state.mine.get(q.key);
      const st = status(q);
      const again = reviewed(q);
      if (!state.rowTags.has(q.key)) state.rowTags.set(q.key, startTags(q));
      const tags = state.rowTags.get(q.key);
      const li = el('li', `row s-${st}` + (claudeNo(q) ? ' s-nee' : '') + (rejected(q) && state.bak !== 'afgekeurd' ? ' dim' : ''));

      const body = el('div', 'row-body');
      if (used.has(q.key)) body.append(el('div','muted',usage(q)));
      const head = el('div', 'row-head');
      const agent = agentText(q);
      if ((mine && st !== 'todo') || claudeSaw(q)) head.append(el('span', `pill st st-${st}` + (claudeNo(q) ? ' st-nee' : ''), statusText(q)));
      if (proposed(q)) { const p = el('span', 'pill st st-herkeur', '⭐ Voorgedragen door agent'); p.title = q.keuring.voorgedragen.reden || ''; head.append(p); }
      head.append(el('span', agent.cls, agent.text));
      if ((st === 'herkeur' || st === 'klaar') && hasVerdict(mine)) head.append(el('span', 'pill p-quiet', `jij: ${LABELS[mine.oordeel].toLowerCase()}`));
      const kind = changeKind(q);
      const showChange = kind === 'eigenaar' || (kind && state.bak === 'herschreven');
      if (showChange) head.append(el('span', `pill p-chg chg-${kind}`, CHANGE_NAMES[kind]));
      if (isNl(q)) head.append(el('span', 'pill p-nl', '🇳🇱 alleen NL'));
      const op = opinion(q);
      const k = q.keuring || {};
      if (k.plezier) head.append(el('span', 'stars', '★'.repeat(k.plezier) + '☆'.repeat(5 - k.plezier)));
      if (spOf(q)) head.append(spelersEl(q));
      if (!state.cat) head.append(el('span', 'row-theme', `${themeIcon(q.theme)} ${q.theme}`));
      body.append(head);

      const qText = el('button', 'row-q');
      setQuestionText(qText, q.question_nl || q.question_en);
      qText.type = 'button';
      qText.title = 'Open als kaart (met bron)';
      qText.onclick = () => openCard(q.key);
      body.append(qText);

      const sub = el('div', 'row-sub');
      sub.append(el('span', 'row-ans', `${fmtAns(q)} ${isYear(q) ? '' : q.unit || ''}`.trim()));
      if (q.source_url) {
        const a = Object.assign(el('a', '', 'bron ↗'), { href: q.source_url, target: '_blank', rel: 'noopener noreferrer' });
        a.title = k.brongetal || q.evidence_nl || q.source_url;
        sub.append(a);
      }
      if (doubt(q)) sub.append(el('span', 'row-doubt', doubt(q)));
      if (k.aanpassing) sub.append(el('span', 'row-fixed', k.aanpassing));
      if (showChange && oldText(q)) sub.append(el('span', 'row-was', oldText(q)));
      if (op?.tekst) sub.append(el('span', 'row-mening ' + (claudeVerdict(q) === 'goed' ? 'm-ok' : 'm-twijfel'), op.tekst));
      // 'twijfel' staat al in het statuslabel; hier alleen wat jij typte.
      if (userText(mine)) sub.append(el('span', 'row-comment', (again ? 'Jij zei: ' : '') + userText(mine)));
      else if (again && isDoubt(mine)) sub.append(el('span', 'row-comment', 'Jij twijfelde'));
      body.append(sub);

      const tagBox = el('div', 'row-tags');
      const note = Object.assign(document.createElement('input'), {
        type: 'text', className: 'row-note', value: again ? '' : userText(mine), maxLength: 1000, placeholder: '💬 Opmerking… (Enter)',
      });
      for (const [tag, name] of Object.entries(TAG_NAMES)) {
        const b = el('button', tags.has(tag) ? 'on' : '', name);
        b.type = 'button';
        b.onclick = async () => {
          if (tags.has(tag)) tags.delete(tag); else tags.add(tag);
          b.classList.toggle('on', tags.has(tag));
          await saveExtra(q, note.value.trim(), [...tags]);
          rebuild();
        };
        tagBox.append(b);
      }
      note.onchange = async () => {
        const was = status(q);
        await saveExtra(q, note.value.trim(), [...tags]);
        const moved = status(q) === 'fix' && (was === 'herkeur' || was === 'klaar');
        toast(moved ? 'Opmerking bewaard: de vraag gaat terug naar Claude' : note.value.trim() ? 'Opmerking bewaard' : 'Opmerking gewist');
        // Even wachten: een klik op een knop in dezelfde rij mag niet verloren gaan.
        setTimeout(() => { if (!typing()) rebuild(); }, 300);
      };
      tagBox.append(note);
      body.append(tagBox);

      const rateBox = el('div', 'row-rate');
      const btn = (cls, text, fn, title) => {
        const b = el('button', cls, text);
        b.type = 'button';
        if (title) b.title = title;
        b.onclick = fn;
        rateBox.append(b);
      };
      if (again || claudeSaw(q) || (st === 'herkeur' && state.bak === 'final')) {
        // Claude heeft gekeken, of je staat in Final selection: jij beslist.
        rateBox.classList.add('two');
        btn('r-goed big', '✅ Definitief', () => finalize([q.key]), 'Deze vraag is klaar voor het spel');
        btn('r-twijfel', '🔧 Naar Claude', () => doubtIt(q, note.value.trim(), [...tags]),
          'Toch niet zeker: stuur deze vraag (terug) naar Claude. Hij gaat dan niet mee met "Hele pagina definitief". Typ er een opmerking bij als je wilt.');
        btn('r-af', '✕ Afkeuren', () => rateKeys([q.key], 'afgekeurd'));
      } else if (st === 'klaar') {
        rateBox.classList.add('two');
        btn('r-ok', '↩ Terug', () => sendBack(q), 'Terug naar Final selection (nog niet definitief)');
        btn('r-af', '✕ Afkeuren', () => rateKeys([q.key], 'afgekeurd'));
      } else {
        for (const o of ORDER) btn(RATE_CLASS[o] + (mine?.oordeel === o ? ' on' : ''), `${SHORT[o]} ${LABELS[o]}`, () => rateKeys([q.key], o));
        btn('r-twijfel side' + (isDoubt(mine) ? ' on' : ''), '🤔', () => doubtIt(q, note.value.trim(), [...tags]),
          'Twijfel aan/uit: je weet het niet zeker, Claude kijkt er dan echt naar. Kan samen met een oordeel.');
        rateBox.lastChild.setAttribute('aria-label', 'Twijfel');
      }
      li.append(body, rateBox);
      return li;
    }));
    // Samenvatting: waar gaan de vragen van deze pagina heen?
    const tally = { klaar: 0, fix: 0, af: 0, open: 0, final: 0 };
    const deciding = state.bak === 'final' || state.bak === 'nee';
    for (const q of items) {
      const t = rejected(q) ? 'af' : status(q);
      tally[t === 'todo' || (t === 'herkeur' && (deciding || claudeNo(q))) ? 'open' : t === 'herkeur' ? 'final' : t]++;
    }
    const sum = $('pgText');
    sum.replaceChildren();
    const part = (n, cls, text) => { if (n) sum.append(el('span', 'tl ' + cls, `${n} ${text}`)); };
    part(tally.klaar, 'tl-ok', 'definitief');
    part(tally.final, 'tl-final', 'in Final selection');
    part(tally.fix, 'tl-fix', 'bij Claude');
    part(tally.af, 'tl-af', 'afgekeurd');
    part(tally.open, 'tl-open', 'nog te doen');
    const left = state.queue.length - stillQueued();
    sum.append(el('span', 'tl', `· ${state.queue.length} in deze bak`));
    $('pgPrev').disabled = state.offset === 0;
    $('pgNext').disabled = state.offset + stillQueued() >= state.queue.length;
    $('pgNext').textContent = tally.open ? 'Volgende →' : 'Klaar, volgende →';
    $('pgNext').classList.toggle('go', !tally.open && !$('pgNext').disabled);
    void left;
    // Final selection: de hele pagina in één klik definitief.
    const ready = items.filter(inFinal);
    $('pageFinal').hidden = !(state.bak === 'final' && ready.length);
    $('pageFinal').textContent = `✅ Hele pagina definitief (${ready.length})`;
    const look = unseenFinal();
    const asked = look.length && localStorage.getItem(LOOK_KEY) === look.join(',');
    $('lookBtn').hidden = !(state.bak === 'final' && look.length);
    $('lookBtn').textContent = asked ? `📨 Meekijken aangevraagd (${look.length})` : `🔍 Laat Claude meekijken (${look.length})`;
    $('listTitle').textContent = `${document.querySelector('#bakken button.on')?.firstChild.textContent.trim() || ''} · ${state.queue.length}`;
  }

  // Definitief maken: jouw eerdere oordeel blijft, anders 'goed'.
  async function finalize(keys) {
    if (state.busy || !keys.length) return;
    state.busy = true;
    const byKey = new Map(state.all.map(q => [q.key, q]));
    const results = await Promise.all(keys.map(key => {
      const had = state.mine.get(key);
      const oordeel = hasVerdict(had) && had.oordeel !== 'afgekeurd' ? had.oordeel : 'goed';
      const labels = [...(state.rowTags.get(key) || startTags(byKey.get(key)))].filter(l => !FIX_TAGS.has(l));
      countToday();
      return persist(key, { oordeel, opmerking: DONE, op: new Date().toISOString(), gok: had?.gok ?? null, labels }, true);
    }));
    state.busy = false;
    keys.forEach(k => state.rowTags.delete(k));
    const failed = results.filter(Boolean);
    if (failed.length) toast(`${failed.length} niet in de database opgeslagen (wel in deze browser): ${failed[0].message}`, true);
    else toast(keys.length > 1 ? `${keys.length} vragen definitief ✅` : 'Definitief ✅');
    rebuild();
  }

  // Twijfel: een vlaggetje naast je oordeel (of zonder oordeel). Claude kijkt
  // dan echt naar de vraag. Nog een keer klikken haalt de twijfel weer weg.
  const withDoubt = text => DOUBT + (text ? `: ${text}` : '');
  async function doubtIt(q, text, labels) {
    const had = state.mine.get(q.key);
    const st = status(q);
    const answered = st === 'herkeur' || st === 'klaar';
    const oordeel = hasVerdict(had) && had.oordeel !== 'afgekeurd' ? had.oordeel : 'opmerking';
    let entry;
    if (isDoubt(had) && !answered) {
      // twijfel uit: je oordeel en je tekst blijven
      entry = oordeel !== 'opmerking' || text || labels.length || reviewAt(q)
        ? { oordeel, opmerking: text, op: new Date().toISOString(), gok: had?.gok ?? null, labels } : null;
    } else {
      let note = withDoubt(text);
      // Claude heeft al op precies deze twijfel gereageerd: maak er een nieuwe vraag van.
      if (answered && note === (q.keuring?.claude_mening?.voor?.opmerking || '')) note = DOUBT + ' opnieuw' + (text ? `: ${text}` : '');
      if (!hasVerdict(had)) countToday();
      entry = { oordeel, opmerking: note, op: new Date().toISOString(), gok: had?.gok ?? null, labels };
    }
    const on = !!entry && isDoubt(entry);
    await persist(q.key, entry);
    state.rowTags.delete(q.key);
    toast(on ? '🤔 Twijfel: Claude kijkt ernaar' : 'Twijfel weg');
    // Kaart: de vraag blijft staan, zodat je er nog een oordeel bij kunt geven.
    if (state.view === 'kaart') { render(false); renderNews(); renderCats(); return; }
    rebuild();
  }

  // Uit Definitief terug naar Final selection; je oordeel (zoals Fantastisch) blijft.
  async function sendBack(q) {
    const had = state.mine.get(q.key);
    await persist(q.key, { oordeel: had?.oordeel || 'opmerking', opmerking: '', op: new Date().toISOString(), gok: had?.gok ?? null, labels: (had?.labels || []).filter(l => !FIX_TAGS.has(l)) });
    state.rowTags.delete(q.key);
    toast('Terug naar Final selection');
    rebuild();
  }

  // Review aanvragen: Claude leest het exportbestand uit je Downloads.
  // Welke vragen wachten op Claude, en met welke vraag van jou erbij.
  const waitingSig = () => state.all.filter(q => status(q) === 'fix')
    .map(q => { const m = state.mine.get(q.key); return `${q.key}=${m.oordeel}|${ask(m)}`; }).sort().join('\n');
  // Final selection: vragen waar Claude nog niet naar keek. Op verzoek leest hij ze snel na.
  const unseenFinal = () => state.all.filter(q => inFinal(q) && !proposed(q) && !reviewed(q)).map(q => q.key).sort();
  function requestLook() {
    const keys = unseenFinal();
    if (!keys.length) return;
    exportJson(keys);
    startWaiting(keys);
    localStorage.setItem(LOOK_KEY, keys.join(','));
    if (state.view === 'lijst') renderList();
    toast(`Bestand gedownload. Claude leest ${keys.length} ${keys.length === 1 ? 'vraag' : 'vragen'} snel na (of typ in de chat: review)`);
  }
  function requestReview() {
    exportJson();
    startWaiting(state.all.filter(q => status(q) === 'fix').map(q => q.key));
    localStorage.setItem(ASK_KEY, JSON.stringify({ op: new Date().toISOString(), sig: waitingSig() }));
    renderNews();
    toast('Bestand gedownload. Claude pakt het op (of typ in de chat: review)');
  }

  async function rateKeys(keys, oordeel) {
    if (state.busy || !keys.length) return;
    state.busy = true;
    const byKey = new Map(state.all.map(q => [q.key, q]));
    const results = await Promise.all(keys.map(key => {
      const had = state.mine.get(key);
      const q = byKey.get(key);
      if (!hasVerdict(had) || (q && reviewed(q))) countToday();
      const labels = [...(state.rowTags.get(key) || (q ? startTags(q) : new Set()))];
      const again = q && reviewed(q);
      // Je opmerking en je twijfel blijven staan (behalve als je afkeurt).
      const note = again ? '' : oordeel === 'afgekeurd' ? userText(had) : shownNote(had);
      return persist(key, { oordeel, opmerking: note, op: new Date().toISOString(), gok: had?.gok ?? null, labels }, true);
    }));
    state.busy = false;
    keys.forEach(k => state.rowTags.delete(k));
    const failed = results.filter(Boolean);
    if (failed.length) toast(`${failed.length} niet in de database opgeslagen (wel in deze browser): ${failed[0].message}`, true);
    rebuild();
  }

  // Bewaar opmerking en labels. Zonder (geldig) oordeel wordt het een
  // 'opmerking'-regel, zodat niets verloren gaat.
  async function saveExtra(q, opmerking, labels) {
    const m = state.mine.get(q.key);
    const fixes = labels.some(l => FIX_TAGS.has(l));
    // Merktekens blijven staan: 'definitief' zolang je niets nieuws vraagt, 'twijfel' altijd.
    if (isDone(m) && !opmerking && !fixes) opmerking = DONE;
    else if (isDoubt(m)) opmerking = withDoubt(opmerking);
    let entry;
    if (hasVerdict(m)) entry = { ...m, opmerking, labels };
    else if (opmerking || labels.length) entry = { oordeel: 'opmerking', opmerking, labels, op: new Date().toISOString(), gok: m?.gok ?? null };
    else if (m) entry = reviewAt(q) ? { ...m, opmerking: '', labels: [] } : null;
    else return null;
    if (m && entry && m.oordeel === entry.oordeel && (m.opmerking || '') === opmerking
      && (m.labels || []).join() === labels.join()) return null;
    const error = await persist(q.key, entry);
    if (state.view === 'kaart') renderCats();
    return error;
  }

  function openCard(key) {
    let i = state.queue.findIndex(q => q.key === key);
    // De vraag is al uit deze bak (net beoordeeld): zoek hem in Alles of Afgekeurd.
    for (const bak of ['alles', 'afgekeurd']) {
      if (i >= 0) break;
      state.bak = bak;
      rebuild();
      i = state.queue.findIndex(q => q.key === key);
    }
    if (i < 0) return;
    state.index = i;
    state.view = 'kaart';
    localStorage.setItem(VIEW_KEY, state.view);
    renderView();
    scrollTo({ top: 0 });
  }

  // ---------- acties (kaart) ----------
  async function rate(oordeel) {
    const q = state.queue[state.index];
    if (!q || state.busy) return;
    const had = state.mine.get(q.key);
    const st = status(q);
    if (!oordeel && st === 'klaar') { sendBack(q); return; }
    const seenByClaude = reviewed(q);
    if (!oordeel && seenByClaude) { toast('Claude heeft al gekeken: kies een oordeel of ✕ afkeuren'); return; }
    let text = $('cNote').value.trim();
    const labels = [...state.tags];
    // Na de review van Claude is jouw oordeel meteen definitief, behalve als je
    // iets nieuws vraagt (opmerking of aanpas-label): dan gaat hij terug naar Claude.
    const deciding = st === 'klaar' || seenByClaude || claudeSaw(q) || (st === 'herkeur' && state.bak === 'final');
    const final = !!oordeel && oordeel !== 'afgekeurd' && deciding && !text && !labels.some(l => FIX_TAGS.has(l));
    if (final) text = DONE;
    else if (isDoubt(had) && !seenByClaude && oordeel && oordeel !== 'afgekeurd') text = withDoubt(text);
    const entry = oordeel ? { oordeel, opmerking: text, op: new Date().toISOString(), gok: had?.gok ?? null, labels } : null;
    state.busy = true;
    if (entry && (!hasVerdict(had) || seenByClaude)) countToday();
    if (entry && (state.bak !== 'alles' || oordeel === 'afgekeurd')) { $('card').classList.add('leave'); await new Promise(r => setTimeout(r, 120)); }
    await persist(q.key, entry);
    state.busy = false;
    if (!entry) toast('Oordeel gewist');
    else if (final && st === 'herkeur') toast('Definitief ✅');
    else if (seenByClaude && oordeel !== 'afgekeurd') toast('Terug naar Claude met je opmerking');
    else if (st === 'todo' && status(q) === 'herkeur') toast('⭐ Naar Final selection');
    const stays = bakOk(q);
    if (!stays) rebuild();
    else {
      if (entry) state.index = Math.min(state.index + 1, state.queue.length - 1);
      rebuild(state.queue[state.index]?.key);
    }
  }

  function toggleTag(tag) {
    const q = state.queue[state.index];
    if (!q) return;
    if (state.tags.has(tag)) state.tags.delete(tag); else state.tags.add(tag);
    renderTags();
    saveExtra(q, $('cNote').value.trim(), [...state.tags]);
    toast(`${state.tags.has(tag) ? '+' : '–'} ${TAG_NAMES[tag]}`);
  }

  function move(step) {
    if (!state.queue.length) return;
    state.index = (state.index + step + state.queue.length) % state.queue.length;
    render();
  }

  function exportJson(meekijken = []) {
    const byKey = new Map(state.all.map(q => [q.key, q]));
    const items = [...state.mine].map(([key, m]) => {
      const q = byKey.get(key);
      return { vraag_id: key, bestand: key.startsWith('puzzel:') ? 'puzzels' : q?.file, vraag_nl: q?.question_nl, antwoord: q?.answer, stap: q ? status(q) : '', ...m };
    });
    const blob = new Blob([JSON.stringify({ versie: 2, gemaakt_op: new Date().toISOString(), meekijken, beoordelingen: items }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `netto-beoordelingen-${today()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- tabbladen: puzzels, Daily en Inbox (js/keuren-inbox.js) ----------
  const inbox = window.nettoInbox({ client: () => state.client, el, toast });
  function showTab(tab) {
    state.tab = tab;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $('tabVragen').hidden = tab !== 'vragen';
    $('tabPuzzels').hidden = tab !== 'puzzels';
    $('tabDaily').hidden = tab !== 'daily';
    $('tabInbox').hidden = tab !== 'inbox';
    if (tab === 'puzzels') renderPuzzles();
    if (tab === 'daily') loadDailies();
    if (tab === 'inbox') inbox.load();
  }

  const hit = (text, ws) => ws.every(w => text.includes(w));
  const words = id => $(id).value.trim().toLowerCase().split(/\s+/).filter(Boolean);

  function threeQuestions(title, sub, items) {
    const box = el('article', 'pz');
    const head = el('div', 'pz-head');
    head.append(el('b', '', title), el('span', 'muted', sub));
    box.append(head);
    const ol = el('ol', 'pz-qs');
    for (const it of items) {
      const li = el('li');
      li.append(el('span', '', it.q || '—'), el('b', 'row-ans', it.a));
      ol.append(li);
    }
    box.append(ol);
    return box;
  }

  const operations = {
    '+': (a,b) => a+b, '−': (a,b) => a-b, '×': (a,b) => a*b,
    '÷': (a,b) => b && a % b === 0 ? a/b : NaN,
  };
  const ops = Object.keys(operations);
  const used = new Map();
  let saved = [], rejectedPuzzles = [], candidates, focused = '', limit = 24;
  const category = q => q.theme && q.theme !== 'Gemengd' ? q.theme : String(q.category || 'Gemengd').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
  const question = q => q.question_nl || q.question_en;
  const calculation = ([a,b,c], op) => `${fmtAns(a)} ${op} ${fmtAns(b)} = ${fmtAns(c)}`;
  const usage = q => used.has(q.key) ? '🧩 in puzzel: ' + used.get(q.key).join(' · ') : '';

  function indexPuzzles() {
    used.clear();
    saved = [];
    const byKey = new Map(state.all.map(q => [q.key,q]));
    // Bij herstel van een oude puzzel houdt de nieuwste keuze voorrang.
    const decisions = [...state.mine].filter(([key,m]) => key.startsWith('puzzel:') && isDone(m));
    decisions.sort((a,b) => stamp(b[1].op) - stamp(a[1].op) || a[0].localeCompare(b[0]));
    for (const [key] of decisions) {
      const [a,op,b,c] = key.slice(7).split('|');
      const qs = [a,b,c].map(k => byKey.get(k));
      const missing = [a,b,c].filter(k => !byKey.has(k));
      const reason = missing.length ? 'Verdwenen: ' + missing.join(', ')
        : qs.some(q => status(q) !== 'klaar') ? 'Niet meer definitief: ' + qs.filter(q => status(q) !== 'klaar').map(question).join(' ')
        : !ops.includes(op) || new Set(qs).size !== 3 || !qs.every(q => Number.isSafeInteger(q.answer))
          || operations[op](qs[0].answer,qs[1].answer) !== qs[2].answer ? 'De som klopt niet meer.'
        : qs.some(q => used.has(q.key)) ? 'Een vraag zit al in een nieuwere definitieve puzzel.' : '';
      saved.push({key,op,qs,reason});
      if (!reason) for (const q of qs) used.set(q.key, [...(used.get(q.key) || []), calculation(qs,op)]);
    }
    // Afgekeurde puzzels: terug te halen, nieuwste eerst.
    rejectedPuzzles = [...state.mine].filter(([key,m]) => key.startsWith('puzzel:') && m.oordeel === 'afgekeurd')
      .sort((a,b) => stamp(b[1].op) - stamp(a[1].op))
      .map(([key]) => { const [a,op,b,c] = key.slice(7).split('|'); return {key, op, qs: [a,b,c].map(k => byKey.get(k)), rejected: true}; });
  }

  const stop = new Set('about after again against although among around because before being between could does during every first from have having many much number other over since some than that their there these they this those through total under until were what when where which while whose will with within without would world whole ever most more only each into also then them been official officially originally exactly approximately theres often weigh weighs metres meters recorded record records grams heaviest kilometres deepest oldest tallest second seconds largest biggest smallest fastest longest highest people great above below centimetres millimetres kilograms measured built standard reach heavy hours minutes years known point level published height length weight long tall single place holds'.split(' '));
  function describe(q) {
    const owner = state.mine.get(q.key)?.oordeel || q.keuring?.eigenaar?.oordeel;
    const gem = Number(q.keuring?.spelers?.gem) || 0;
    const rating = {oke:3,goed:4,fantastisch:5}[owner] || 0;
    return {
      keywords: (q.question_en?.toLowerCase().match(/[a-z]{5,}/g) || []).filter(w => !stop.has(w)),
      term: !!(q.uitleg_of_foto || q.begrip || (termRe && question(q)?.match(termRe)) ||
        state.mine.get(q.key)?.labels?.some(l => ['foto','stippellijn'].includes(l))),
      year: isYear(q) && q.answer >= 1000 && q.answer <= 2100,
      top: rating >= 4 || gem >= 3.5,
      points: rating + (q.keuring?.plezier || 0) + gem,
      text: [question(q),q.question_en,q.answer,q.unit,category(q)].join(' ').toLowerCase(),
    };
  }

  // Eén index op antwoord. Voor elk paar zoeken we alleen passende derde vragen.
  function generate(pool) {
    const answers = new Map(), result = [];
    const info = new Map();
    for (const q of pool) {
      if (!answers.has(q.answer)) answers.set(q.answer, []);
      answers.get(q.answer).push(q);
      info.set(q,describe(q));
    }
    for (const a of pool) for (const b of pool) {
      if (a === b) continue;
      for (const op of ops) {
        if ((op === '+' || op === '×') && a.key > b.key) continue;
        const matches = answers.get(operations[op](a.answer,b.answer));
        if (!matches) continue;
        for (const c of matches) {
          if (c === a || c === b) continue;
          const qs = [a,b,c], meta = qs.map(q => info.get(q));
          const nums = qs.map(q => q.answer), max = Math.max(...nums);
          const simple = max < 20 || (['×','÷'].includes(op) && nums.includes(1));
          const balanced = !['+','−'].includes(op) || Math.min(...nums)*10 >= max;
          const themes = qs.map(q => q.theme).filter(t => t !== 'Gemengd');
          const varied = new Set(qs.map(category)).size === 3 && new Set(themes).size === themes.length;
          const distinct = !meta.some((m,i) => meta.slice(i+1).some(n => m.keywords.some(w => n.keywords.includes(w))));
          const checks = [!simple, balanced, varied, distinct, meta.filter(m => m.year).length <= 1,
            meta.filter(m => m.term).length <= 1, !qs.some(q => q.veroudert), meta.some(m => m.top)];
          const quality = Math.round(meta.reduce((s,m) => s+m.points,0));
          const bonus = varied ? 5 : 0, help = balanced && !simple ? 5 : 0;
          result.push({key:`puzzel:${a.key}|${op}|${b.key}|${c.key}`, op,qs,checks,meta,
            score:quality+bonus+help, explanation:`Vragen (plezier, jij en spelers) ${quality} · variatie ${bonus} · verband ${help}`});
        }
      }
    }
    // A + B = C, C − A = B en C − B = A zijn dezelfde drie vragen: één kaart met vormen.
    const groups = new Map();
    for (const p of result) {
      const id = p.qs.map(q => q.key).sort().join('|') + (['+','−'].includes(p.op) ? '+' : '×');
      const num = p.qs.map(q => q.answer).sort((x, y) => x - y).join('|') + id.slice(-1);
      if (!groups.has(id)) groups.set(id, { ...p, id, num, variants: [] });
      groups.get(id).variants.push(p);
    }
    return [...groups.values()].sort((a,b) => b.score-a.score);
  }
  const OP_ORDER = ['×','÷','+','−'];
  const picked = new Map();
  // Welke vorm toon je? Eigen keuze, anders de bewerking die het minst in je definitieve puzzels zit.
  function variantOf(g, op) {
    if (op) return g.variants.find(v => v.op === op);
    if (picked.has(g.id)) return g.variants.find(v => v.key === picked.get(g.id)) || g.variants[0];
    const count = o => saved.filter(p => !p.reason && p.op === o).length;
    return [...g.variants].sort((a,b) => count(a.op)-count(b.op) || OP_ORDER.indexOf(a.op)-OP_ORDER.indexOf(b.op) || a.key.localeCompare(b.key))[0];
  }

  const RULES = ['Geen × 1, ÷ 1 of drie getallen onder 20', 'Bij + en − is het kleinste getal minstens 10% van het grootste',
    'Drie verschillende onderwerpen', 'Geen gedeeld kernwoord', 'Hoogstens één jaartal', 'Hoogstens één begrip of foto',
    'Geen verouderende vragen', 'Minstens één topvraag (goed, fantastisch of hoge spelersscore)'];
  const pz = { mode: 'new', view: 'puzzels', op: '', chosen: false };
  let claudePick = new Map(), claudeSwap = new Map();
  const swapped = new Map();

  function bindMaker() {
    for (const title of RULES) {
      const label = el('label');
      label.append(Object.assign(el('input'), {type:'checkbox',checked:true}), ' ' + title);
      $('pRules').append(label);
    }
    $('pOps').replaceChildren(...['', ...ops].map(op => {
      const b = el('button', op ? 'op' : '', op || 'Alle');
      b.type = 'button';
      b.dataset.op = op;
      b.title = op ? {'+':'Optellen','−':'Aftrekken','×':'Vermenigvuldigen','÷':'Delen'}[op] : 'Alle bewerkingen';
      return b;
    }));
    const again = () => { limit = 24; renderPuzzles(); };
    $('pOps').onclick = e => { const b = e.target.closest('button'); if (b) { pz.op = b.dataset.op; again(); } };
    $('pModes').onclick = e => { const b = e.target.closest('button'); if (b) { pz.mode = b.dataset.m; pz.chosen = true; again(); } };
    $('pView').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      pz.view = b.dataset.v; if (pz.view === 'vragen') { pz.mode = 'new'; pz.chosen = true; } else focused = ''; again();
    };
    $('pControls').oninput = again;
    $('pBar').oninput = e => { if (e.target.id === 'pQSort') focused = ''; again(); };
    $('pFocus').onclick = () => { focused = ''; again(); };
    $('pMore').onclick = () => { limit += 24; renderPuzzles(); };
  }

  function pickQuestion(key) {
    focused = key; limit = 24;
    if (pz.view !== 'vragen') { pz.mode = 'new'; $('pSearch').value = ''; }
    renderPuzzles();
    if (pz.view !== 'vragen' || matchMedia('(max-width: 760px)').matches) $('pBar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function puzzleCard(p) {
    const box = el('article','pz' + (p.reason ? ' pz-bad' : !p.checks ? ' pz-done' : ''));
    const head = el('div','pz-head');
    const sum = el('div','pz-sum');
    if (p.qs.every(Boolean)) {
      const [a,b,c] = p.qs.map(fmtAns);
      sum.append(a + ' ', el('i','',p.op), ' ' + b + ' = ' + c);
    } else sum.textContent = 'Vraag ontbreekt';
    const badge = p.rejected ? el('span','pill p-no','👎 Afgekeurd') : p.reason ? el('span','pill p-no','⚠️ Ongeldig') : !p.checks ? el('span','pill st st-klaar','✅ Definitief')
      : el('span','pill pz-score', p.score + ' punten');
    if (p.explanation) badge.title = p.explanation;
    head.append(sum, badge);
    box.append(head);
    if (p.reason) box.append(el('p','pz-reason',p.reason));
    if (p.claude) box.append(el('p','pz-claude','🤖 ' + p.claude));
    if (p.replaces) box.append(el('p','pz-swapnote',`🔁 Vervangt je definitieve puzzel ${calculation(p.replaces.qs,p.replaces.op)}. Die gaat dan naar 👎 Afgekeurd.`));
    for (const q of p.qs.filter(Boolean)) {
      const row = el('div','p-row');
      const btn = el('button','p-question' + (q.key === focused ? ' on' : ''));
      btn.type = 'button';
      btn.title = 'Alle puzzels met deze vraag';
      const label = el('span','p-text');
      setQuestionText(label,question(q));
      const ans = el('span','p-ans');
      ans.append(el('b','',fmtAns(q)), el('small','',isYear(q) && q.answer >= 1000 ? '' : q.unit || ''));
      btn.append(label, ans, el('small','p-cat',`${themeIcon(category(q))} ${category(q)}` + (used.has(q.key) && p.checks && !p.replaces?.qs.some(x => x.key === q.key) ? ' · al gebruikt' : '')));
      btn.onclick = () => pickQuestion(q.key);
      row.append(btn);
      // Andere vragen met hetzelfde antwoord: wisselen zonder dat de som verandert.
      const swaps = p.swaps?.get(q.key) || [];
      if (swaps.length) {
        const sw = el('button','p-swap','🔁 ' + swaps.length);
        sw.type = 'button';
        sw.title = `Wissel: nog ${swaps.length} ${swaps.length === 1 ? 'vraag' : 'vragen'} met antwoord ${fmtAns(q)}`;
        sw.onclick = () => { swapped.set(p.num, swaps[0].id); renderPuzzles(); };
        row.append(sw);
      }
      box.append(row);
    }
    const others = (p.group?.variants || []).filter(v => v.key !== p.key);
    if (others.length) {
      const forms = el('div','pz-forms');
      forms.append(el('span','','Of:'));
      for (const v of others) {
        const b = el('button','',calculation(v.qs,v.op));
        b.type = 'button';
        b.title = 'Gebruik deze vorm';
        b.onclick = () => { picked.set(p.group.id, v.key); pz.op = ''; renderPuzzles(); };
        forms.append(b);
      }
      box.append(forms);
    }
    const mineOld = q => p.replaces?.qs.some(x => x.key === q.key);
    const occupied = (p.checks || p.rejected) && p.qs.some(q => q && used.has(q.key) && !mineOld(q));
    if (occupied) box.append(el('p','pz-reason','Een vraag zit al in een definitieve puzzel.'));
    const actions = el('div','pz-actions');
    const usable = p.qs.every(q => q && status(q) === 'klaar');
    for (const verdict of p.rejected ? ['goed','wissen'] : p.checks ? ['goed','afgekeurd'] : ['afgekeurd']) {
      const yes = verdict === 'goed';
      const btn = el('button', yes ? 'r-goed' : verdict === 'wissen' ? 'r-ok' : 'r-af',
        yes ? '👍 Definitief' : verdict === 'wissen' ? '↩️ Terug naar voorstellen' : p.checks ? '👎 Niet' : '↩️ Toch niet');
      btn.type = 'button';
      btn.disabled = yes && (occupied || !usable);
      btn.onclick = () => {
        if (yes && p.qs.some(q => !q || (used.has(q.key) && !mineOld(q)))) return;
        if (yes && p.replaces) persist(p.replaces.key, {oordeel:'afgekeurd',opmerking:'',op:new Date().toISOString(),labels:[]});
        if (verdict === 'wissen') { persist(p.key, null); toast('Terug bij de voorstellen: ' + calculation(p.qs,p.op)); rebuild(); return; }
        persist(p.key,{oordeel:verdict,opmerking:yes ? DONE : '',op:new Date().toISOString(),labels:[]});
        if (yes) toast('Puzzel definitief: ' + calculation(p.qs,p.op));
        rebuild();
      };
      actions.append(btn);
    }
    box.append(actions);
    return box;
  }

  function renderPuzzles() {
    indexPuzzles();
    const pool = state.all.filter(q => status(q) === 'klaar' && Number.isSafeInteger(q.answer));
    const valid = saved.filter(p => !p.reason);
    if (!candidates) {
      candidates = generate(pool);
      const cat = $('pCat').value;
      $('pCat').length = 1;
      for (const name of [...new Set(pool.map(category))].sort((a,b) => a.localeCompare(b,'nl'))) $('pCat').add(new Option(name,name));
      $('pCat').value = cat;
    }
    const enabled = [...$('pRules').querySelectorAll('input')].map(i => i.checked);
    $('pRulesSum').textContent = `⚙️ Regels · ${enabled.filter(Boolean).length} van ${enabled.length} aan`;
    const showUsed = $('pUsed').checked, cat = $('pCat').value, op = pz.op, w = words('pSearch');
    const fits = (p, withFocus = true) => {
      if (op && !(p.variants || [p]).some(v => v.op === op)) return false;
      if (p.checks && ((p.variants || [p]).some(v => state.mine.has(v.key)) || enabled.some((on,i) => on && !p.checks[i])
          || (!showUsed && p.qs.some(q => used.has(q.key))))) return false;
      if (withFocus && focused && !p.qs.some(q => q?.key === focused)) return false;
      if (cat && !p.qs.some(q => q && category(q) === cat)) return false;
      return !w.length || hit((p.meta || p.qs.filter(Boolean).map(describe)).map(m => m.text).join(' '),w);
    };
    const fresh = candidates.filter(p => fits(p, false));
    // Voorstellen van Claude: alleen zolang alle drie de vragen definitief en vrij zijn en je nog niet koos.
    const variantAt = new Map();
    for (const g of candidates) for (const v of g.variants) variantAt.set(v.key, g);
    const claude = [...claudePick.keys()].flatMap(key => {
      const g = variantAt.get(key);
      const old = valid.find(x => x.key === claudeSwap.get(key));
      if (claudeSwap.has(key) && !old) return [];
      const free = q => !used.has(q.key) || old?.qs.some(x => x.key === q.key);
      if (!g || g.variants.some(v => state.mine.has(v.key)) || !g.qs.every(free)) return [];
      if ((op && !g.variants.some(v => v.op === op)) || (cat && !g.qs.some(q => category(q) === cat))) return [];
      if (focused && !g.qs.some(q => q.key === focused)) return [];
      if (w.length && !hit(g.meta.map(m => m.text).join(' '), w)) return [];
      return [{ ...g.variants.find(v => v.key === key), group: g, num: g.num, claude: claudePick.get(key), replaces: old }];
    });
    const lists = { new: fresh, claude, done: valid, bad: saved.filter(p => p.reason), nee: rejectedPuzzles };
    if (!pz.chosen && claude.length && pz.mode === 'new') pz.mode = 'claude';
    if (pz.mode === 'claude' && !claude.length && !claudePick.size) pz.mode = 'new';

    // Bovenaan: de bakjes en de stand.
    if ((pz.mode === 'bad' || pz.mode === 'nee') && !lists[pz.mode].length) pz.mode = 'new';
    const names = { claude: '🤖 Claude stelt voor', new: '💡 Alle voorstellen', done: '✅ Definitief', nee: '👎 Afgekeurd', bad: '⚠️ Ongeldig' };
    $('pModes').replaceChildren(...Object.keys(names).filter(m => (!['bad','nee'].includes(m) || lists[m].length) && (m !== 'claude' || claudePick.size)).map(m => {
      const b = el('button', (pz.mode === m ? 'on' : '') + (m === 'bad' ? ' hot' : ''), names[m]);
      b.type = 'button';
      b.dataset.m = m; b.append(el('b','',fmt(m === 'new' ? new Set(fresh.map(g => g.num)).size : lists[m].length)));
      return b;
    }));
    $('pSummary').replaceChildren(...ops.map(o => el('span','pz-stat',`${o} ${valid.filter(p => p.op === o).length}`)),
      el('span','pz-stat',`${fmt(pool.length - used.size)} vrije vragen`));
    $('pOps').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.op === op));
    $('pView').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === pz.view));

    // Per vraag: elke vraag met het aantal puzzels waarin hij nog past.
    const perQuestion = pz.view === 'vragen' && pz.mode === 'new';
    $('pQList').hidden = $('pQSort').hidden = !perQuestion;
    $('pSplit').classList.toggle('split', perQuestion);
    if (perQuestion) {
      const nums = new Map(pool.map(q => [q.key, new Set()]));
      for (const p of fresh) for (const q of p.qs) nums.get(q.key)?.add(p.num);
      const count = new Map([...nums].map(([k, v]) => [k, v.size]));
      const qsort = $('pQSort').value;
      const points = new Map(pool.map(q => [q.key, describe(q).points]));
      const qs = pool.filter(q => (showUsed || !used.has(q.key)) && (!cat || category(q) === cat)
        && (!w.length || hit(describe(q).text, w)));
      qs.sort(qsort === 'veel' ? (a,b) => count.get(b.key) - count.get(a.key)
        : qsort === 'leuk' ? (a,b) => points.get(b.key) - points.get(a.key)
        : qsort === 'onderwerp' ? (a,b) => category(a).localeCompare(category(b),'nl') || question(a).localeCompare(question(b),'nl')
        : (a,b) => (count.get(a.key) || 1e9) - (count.get(b.key) || 1e9));
      if (!focused || !qs.some(q => q.key === focused)) focused = qs.find(q => count.get(q.key))?.key || '';
      $('pQList').replaceChildren(...qs.map(q => {
        const li = el('li'), b = el('button', q.key === focused ? 'on' : '');
        b.type = 'button';
        const n = count.get(q.key) || 0;
        b.append(el('span','q-text',question(q)), el('span','q-n' + (n ? '' : ' zero'), fmt(n)));
        b.title = `${fmtAns(q)} ${q.unit || ''} · ${category(q)} · past in ${n} puzzels`;
        b.onclick = () => pickQuestion(q.key);
        li.append(b);
        return li;
      }));
      if (!qs.length) $('pQList').append(el('li','muted','Geen vragen bij deze keuze.'));
      $('pQList').querySelector('button.on')?.scrollIntoView({ block: 'nearest' });
    }

    // Eén kaart per som: drietallen met dezelfde getallen (andere vraag, zelfde antwoord) zijn wisselvragen.
    const sums = new Map();
    if (pz.mode === 'new') {
      for (const g of fresh) {
        if (focused && !g.qs.some(q => q.key === focused)) continue;
        if (!sums.has(g.num)) sums.set(g.num, []);
        sums.get(g.num).push(g);
      }
    }
    const shown = g => {
      if (g.claude !== undefined) return g;
      const list = sums.get(g.num);
      const cur = list.find(x => x.id === swapped.get(g.num)) || list[0];
      const v = { ...variantOf(cur, op), group: cur, num: cur.num, swaps: new Map() };
      // Per vraag: de drietallen die de andere twee vragen houden; de volgende komt eerst.
      const at = list.indexOf(cur);
      const ring = [...list.slice(at + 1), ...list.slice(0, at)];
      for (const q of cur.qs) {
        const rest = cur.qs.filter(x => x !== q).map(x => x.key);
        v.swaps.set(q.key, ring.filter(x => rest.every(k => x.qs.some(y => y.key === k))));
      }
      const pick = cur.variants.find(x => claudePick.has(x.key));
      if (pick) v.claude = claudePick.get(pick.key);
      return v;
    };
    let source = pz.mode === 'new' ? [...sums.values()].map(list => list[0]) : pz.mode === 'claude' ? claude : lists[pz.mode].filter(p => fits(p, false));
    if (pz.mode === 'new' && !focused) {
      // Afwisseling: eerst puzzels met vragen die hoger in de lijst nog niet voorkwamen.
      const seen = new Set(), first = [], later = [];
      for (const g of source) {
        if (g.qs.some(q => seen.has(q.key))) later.push(g);
        else { first.push(g); g.qs.forEach(q => seen.add(q.key)); }
      }
      source = [...first, ...later];
    }
    const fq = state.all.find(q => q.key === focused);
    $('pFocus').hidden = !fq || perQuestion;
    $('pFocus').replaceChildren(el('span','','Met: ' + (fq ? question(fq) : '')), el('b','','×'));
    $('pCount').textContent = fmt(source.length) + (source.length === 1 ? ' puzzel' : ' puzzels');
    $('puzzles').replaceChildren(...source.slice(0,limit).map(g => puzzleCard(['new','claude'].includes(pz.mode) ? shown(g) : g)));
    $('pMore').hidden = source.length <= limit;
    $('pMore').textContent = `Meer puzzels (nog ${fmt(source.length - limit)})`;
    if (!source.length) $('puzzles').append(el('div','empty', pz.mode === 'done' ? 'Nog geen definitieve puzzels. Kies er een bij de voorstellen.'
      : pz.mode === 'claude' ? 'Alle voorstellen van Claude zijn bekeken. Typ "review" in de chat voor nieuwe.'
      : perQuestion && focused ? 'Deze vraag past met deze regels in geen enkele puzzel.' : 'Geen puzzels bij deze keuze.'));
  }

  async function loadDailies() {
    if (state.dailies) { renderDailies(); return; }
    if (!state.useDb) {
      $('dailies').replaceChildren(el('div', 'empty', 'Log eerst in via Admin; de Dailies (met antwoorden) staan alleen in de database.'));
      return;
    }
    $('dailies').replaceChildren(el('div', 'empty', 'Dailies laden…'));
    const rows = [];
    try {
      for (let offset = 0; ; offset += 200) {
        const { data, error } = await state.client.rpc('netto_admin_daily_all').range(offset, offset + 199);
        if (error) throw error;
        rows.push(...(data || []));
        if (!data || data.length < 200) break;
      }
      state.dailies = rows.filter(r => r.scheduled_date).sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
      renderDailies();
    } catch (err) {
      $('dailies').replaceChildren(el('div', 'empty', 'Dailies niet beschikbaar: ' + err.message));
    }
  }

  function renderDailies() {
    if (!state.dailies) return;
    const w = words('dSearch'), when = $('dWhen').value, now = today();
    const list = state.dailies.filter(r => (when === 'alles' || (when === 'komend' ? r.scheduled_date >= now : r.scheduled_date < now))
      && hit(JSON.stringify(r).toLowerCase(), w));
    if (when === 'geweest') list.reverse();
    $('dCount').textContent = `${list.length} Dailies`;
    $('dailies').replaceChildren(...list.slice(0, 200).map(r => {
      const qs = [1, 2, 3].map(i => ({
        q: r[`question_${i}`] || (i === 3 ? `antwoord 1 ${r.operator || '?'} antwoord 2` : ''),
        a: fmt(Number(r[`true_answer_${i}`])),
      }));
      return threeQuestions(r.scheduled_date, `${r.daily_edition || 'Daily'}${r.status && r.status !== 'scheduled' ? ' · ' + r.status : ''}`, qs);
    }));
    if (list.length > 200) $('dailies').append(el('p', 'muted', `Eerste 200 van ${list.length}; zoek om te verfijnen.`));
    if (!list.length) $('dailies').append(el('div', 'empty', 'Niets gevonden.'));
  }

  // ---------- melding: aangepast door Claude ----------
  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch { return {}; } };
  const fresh = () => { const sn = seen(); return state.all.filter(q => reviewed(q) && sn[q.key] !== reviewAt(q)); };
  function markSeen() {
    const sn = seen();
    for (const q of state.all) if (reviewed(q)) sn[q.key] = reviewAt(q);
    localStorage.setItem(SEEN_KEY, JSON.stringify(sn));
  }
  function renderNews() {
    // 1. Claude heeft gekeken
    const list = fresh();
    $('news').hidden = !list.length || state.bak === 'final' || state.bak === 'nee';
    document.title = list.length ? `(${list.length}) Netto · Vragenbank` : 'Netto · Vragenbank';
    if (list.length) {
      const no = list.filter(claudeNo).length;
      $('newsText').textContent = `Claude heeft ${list.length} ${list.length === 1 ? 'vraag' : 'vragen'} nagekeken: ${list.length - no} in Final selection`
        + (no ? `, bij ${no} twijfelt Claude of keurt hij af.` : '.');
    }
    // 2. Vragen die op Claude wachten
    const waiting = state.all.filter(q => status(q) === 'fix').length;
    let asked = null;
    try { asked = JSON.parse(localStorage.getItem(ASK_KEY) || 'null'); } catch { /* leeg */ }
    $('ask').hidden = !waiting;
    const done = !!asked && asked.sig === waitingSig();
    $('askText').textContent = done
      ? `Review aangevraagd om ${new Date(asked.op).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })} voor ${waiting} ${waiting === 1 ? 'vraag' : 'vragen'}. Claude is ermee bezig; deze pagina ververst vanzelf als hij klaar is (staat de chat niet open, typ dan: review).`
      : `${waiting} ${waiting === 1 ? 'vraag met een label, opmerking of twijfel ligt' : 'vragen met een label, opmerking of twijfel liggen'} klaar voor Claude.`;
    $('askBtn').textContent = done ? 'Opnieuw aanvragen' : '📨 Vraag review aan';
  }

  // De pagina ververst zichzelf: hij vraagt GitHub of er een nieuwe versie van de
  // vragen is en laadt die dan meteen. Ook als het tabblad niet voor staat, zodat
  // je een melding krijgt.
  const typing = () => !!document.activeElement?.matches?.('.row-note, #cNote');
  async function refresh(sha = '') {
    if (state.busy) return;
    // Niet verversen terwijl je een opmerking typt; even later opnieuw proberen.
    if (typing()) { setTimeout(() => refresh(sha), 20000); return; }
    try {
      const before = fresh().length;
      const all = await loadQuestions(sha);
      if (typing() || state.busy) return;
      candidates = null;
      state.all = all;
      headSha = loadedSha;
      state.rowTags.clear();
      const byKey = new Map(state.all.map(q => [q.key, q]));
      if (state.frozen) state.frozen = state.frozen.map(q => byKey.get(q.key) || q);
      rebuild(state.queue[state.index]?.key);
      if (fresh().length > before) {
        const text = $('newsText').textContent;
        toast('⭐ ' + text, false, 6000);
        notify(text);
      }
    } catch { /* volgende keer beter */ }
  }
  // Wacht je nog op Claude? Ja zolang een vraag uit je laatste aanvraag nog bij
  // hem ligt (of nog niet is meegekeken), tot een half uur na de aanvraag.
  function awaiting() {
    let w = null;
    try { w = JSON.parse(localStorage.getItem(WAIT_KEY) || 'null'); } catch { /* leeg */ }
    if (!w || !Array.isArray(w.keys) || Date.now() - w.op > 30 * MIN) return false;
    const keys = new Set(w.keys);
    return state.all.some(q => keys.has(q.key) && (status(q) === 'fix' || (inFinal(q) && !reviewed(q))));
  }
  // Hoe vaak kijken? Elke minuut zolang je op Claude wacht, anders elke vijf minuten.
  function pollGap() {
    if (apiLeft < 10) return 10 * MIN;
    return awaiting() ? MIN : 5 * MIN;
  }
  let lastPoll = Date.now(), polling = false;
  async function poll() {
    if (polling || state.busy) return;
    polling = true; lastPoll = Date.now();
    try {
      const sha = await branchSha();
      if (sha && sha !== headSha) await refresh(sha);
    } catch { /* volgende keer beter */ } finally { polling = false; }
  }
  const pollIfDue = (gap = pollGap()) => { if (Date.now() - lastPoll >= gap) poll(); };

  // Melding op je scherm als Claude klaar is en je ergens anders bezig bent.
  const canNotify = () => 'Notification' in window;
  function notify(text) {
    if (!canNotify() || Notification.permission !== 'granted' || document.hasFocus()) return;
    try {
      const n = new Notification('Netto · Vragenbank', { body: text, tag: 'netto-review' });
      n.onclick = () => { window.focus(); n.close(); };
    } catch { /* deze browser kan het niet */ }
  }
  function renderBell() {
    const b = $('bellBtn');
    b.hidden = !canNotify();
    if (b.hidden) return;
    const p = Notification.permission;
    b.textContent = p === 'granted' ? '🔔 Meldingen aan' : p === 'denied' ? '🔕 Meldingen geblokkeerd' : '🔔 Meldingen aanzetten';
    b.title = p === 'granted' ? 'Je krijgt een melding op je scherm als Claude je vragen heeft nagekeken.'
      : p === 'denied' ? 'Je browser blokkeert meldingen voor deze site. Zet ze aan via het slotje links van het adres.'
        : 'Krijg een melding op je scherm als Claude je vragen heeft nagekeken.';
  }
  async function askNotify(loud = false) {
    if (!canNotify()) return;
    if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* geen keuze */ } }
    renderBell();
    if (loud) toast(Notification.permission === 'granted' ? '🔔 Meldingen staan aan' : 'Meldingen staan uit in je browser (klik op het slotje naast het adres)', Notification.permission !== 'granted');
  }
  // Na een aanvraag: vaker kijken en om meldingen vragen.
  function startWaiting(keys) {
    localStorage.setItem(WAIT_KEY, JSON.stringify({ op: Date.now(), keys }));
    askNotify();
  }

  // ---------- kleine effecten ----------
  let toastTimer;
  function toast(text, error = false, ms = 0) {
    const t = $('toast');
    t.textContent = text; t.className = 'toast' + (error ? ' error' : ''); t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || (error ? 5000 : 1300));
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
    const reset = () => { state.index = 0; state.offset = 0; state.frozen = null; rebuild(); };
    // Nog een keer klikken op de actieve bak zet hem weer uit (terug naar Alles).
    $('bakken').onclick = e => {
      const b = e.target.closest('button');
      if (b) { state.bak = state.bak === b.dataset.b ? 'alles' : b.dataset.b; reset(); }
    };
    $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.t); };
    bindMaker();
    $('qUsage').onchange = reset;
    $('dSearch').oninput = renderDailies;
    $('dWhen').onchange = renderDailies;
    let t;
    $('search').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim().toLowerCase(); reset(); }, 150); };
    $('overviewBack').onclick = () => openOverview();
    $('viewSeg').onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.dataset.v === state.view) return;
      state.view = b.dataset.v;
      if (state.view === 'overzicht') return openOverview();
      localStorage.setItem(VIEW_KEY, state.view);
      if (state.view === 'lijst') { state.offset = Math.floor(state.index / state.pageSize) * state.pageSize; state.frozen = null; }
      renderView();
    };
    $('sortBy').value = state.sort;
    $('sortBy').onchange = e => { state.sort = e.target.value; localStorage.setItem(SORT_KEY, state.sort); reset(); };
    $('pageSize').onchange = e => { state.pageSize = Number(e.target.value); state.offset = 0; state.frozen = null; renderList(); };
    const goPage = step => {
      // vooruit: alleen de vragen overslaan die nog in de bak zitten
      state.offset = step > 0 ? state.offset + stillQueued() : Math.max(0, state.offset - state.pageSize);
      state.frozen = null;
      renderList();
      $('list').scrollIntoView({ block: 'start' });
    };
    $('newsGo').onclick = () => { const all = fresh(); markSeen(); state.bak = all.some(inFinal) ? 'final' : 'nee'; state.cat = ''; reset(); };
    $('askBtn').onclick = requestReview;
    $('lookBtn').onclick = requestLook;
    $('pageFinal').onclick = () => finalize(pageItems().filter(inFinal).map(q => q.key));
    $('newsClose').onclick = () => { markSeen(); renderNews(); };
    $('pgPrev').onclick = () => goPage(-1);
    $('pgNext').onclick = () => goPage(1);

    $('rate').onclick = e => {
      const b = e.target.closest('button');
      const q = state.queue[state.index];
      if (!b || !q) return;
      if (b.dataset.o === 'twijfel') doubtIt(q, $('cNote').value.trim(), [...state.tags]); else rate(b.dataset.o);
    };
    $('labels').onclick = e => { const b = e.target.closest('button'); if (b) toggleTag(b.dataset.l); };
    $('prevBtn').onclick = () => move(-1);
    $('nextBtn').onclick = () => move(1);
    $('exportBtn').onclick = () => exportJson();
    $('bellBtn').onclick = () => askNotify(true);
    renderBell();
    // Terug op het tabblad: meteen kijken of er iets nieuws is.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pollIfDue(Math.min(MIN, pollGap())); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && state.tab === 'inbox') inbox.load(true); });
    window.addEventListener('focus', () => pollIfDue(Math.min(MIN, pollGap())));
    // Opmerking: bewaren tijdens het typen (na een korte pauze) en bij verlaten.
    let noteTimer;
    $('cNote').addEventListener('input', () => {
      clearTimeout(noteTimer);
      const q = state.queue[state.index], text = $('cNote').value.trim(), tags = [...state.tags];
      if (q) noteTimer = setTimeout(() => saveExtra(q, text, tags), 700);
    });
    $('cNote').addEventListener('change', async () => {
      clearTimeout(noteTimer);
      const q = state.queue[state.index];
      if (!q) return;
      const err = await saveExtra(q, $('cNote').value.trim(), [...state.tags]);
      if (!err) toast($('cNote').value.trim() ? 'Opmerking bewaard' : 'Opmerking gewist');
      $('cMine').textContent = status(q) !== 'todo' || proposed(q) ? statusText(q) : '';
    });
    if (localStorage.getItem('netto-keuren-hint') === 'weg') $('hint').hidden = true;
    $('hintClose').onclick = () => { $('hint').hidden = true; localStorage.setItem('netto-keuren-hint', 'weg'); };
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.matches('input, textarea, select')) {
        if (e.key === 'Escape' || (e.key === 'Enter' && e.target.id === 'cNote')) e.target.blur();
        return;
      }
      const key = e.key.toLowerCase();
      if (state.tab !== 'vragen' || state.view === 'overzicht') return;
      if (e.key === '/') { e.preventDefault(); $('search').focus(); return; }
      if (state.view !== 'kaart') {
        if (e.key === 'ArrowRight' && !$('pgNext').disabled) $('pgNext').click();
        else if (e.key === 'ArrowLeft' && !$('pgPrev').disabled) $('pgPrev').click();
        return;
      }
      if (e.key >= '1' && e.key <= '4') rate(ORDER[Number(e.key) - 1]);
      else if (e.key === '5' && state.queue[state.index]) doubtIt(state.queue[state.index], $('cNote').value.trim(), [...state.tags]);
      else if (TAG_KEYS[key]) toggleTag(TAG_KEYS[key]);
      else if (key === 'n') { e.preventDefault(); $('cNote').focus(); }
      else if (e.key === '0') rate(null);
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
    });
  }

  async function start() {
    bind();
    renderDay();
    state.mine = loadLocal();
    try {
      const ready = initDb().catch(() => false);
      ready.then(db => { if (db) inbox.load(true); });
      const [questions, db] = await Promise.all([loadQuestions(), ready]);
      state.all = questions;
      candidates = null;
      state.useDb = db;
      const badge = $('storeBadge');
      badge.textContent = db ? 'Bewaard in database' : '';
      if (!db) {
        const login = document.createElement('a');
        login.href = 'admin.html';
        login.textContent = 'Niet ingelogd: log in om te bewaren';
        badge.append(login);
      }
      badge.classList.toggle('local', !db);
      badge.title = db ? 'Ingelogd als admin; oordelen gaan naar Supabase.' : 'Niet ingelogd: oordelen blijven in deze browser. Log in via Admin.';
      headSha = loadedSha;
      await afterLoad();
      rebuild();
      setInterval(pollIfDue, 15000);
    } catch (err) {
      $('empty').hidden = false;
      $('empty').innerHTML = '<strong>Kon de vragen niet laden</strong>';
      $('empty').append(document.createTextNode(err.message));
    }
  }

  start();
})();
