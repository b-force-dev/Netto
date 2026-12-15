// Netto · vragen keuren, als spel. Leest de kandidaatvragen van GitHub
// (branch develop), laat je eerst zelf raden en dan beoordelen. Oordelen gaan
// naar Supabase (ingelogd als admin) of anders naar deze browser. Exporteer
// geeft JSON voor tools/pas_beoordelingen_toe.py. XP, levels, dagdoel, streak,
// combo en badges staan alleen in deze browser.
(() => {
  const REPO = 'b-force-dev/Netto';
  const BRANCH = 'develop';
  const DIR = 'feiten/kandidaten';
  const SUPABASE_URL = 'https://bqatnnouxkjdzvvhqbly.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
  const LOCAL_KEY = 'netto-keuren-v1';
  const GAME_KEY = 'netto-keuren-spel-v1';
  const DAILY_GOAL = 25;
  const LABELS = { afgekeurd: 'Afkeuren', oke: 'Oké', goed: 'Goed', fantastisch: 'Fantastisch' };
  const LEAVE = { afgekeurd: 'leave-af', oke: 'leave-ok', goed: 'leave-goed', fantastisch: 'leave-fan' };
  const ORDER = ['afgekeurd', 'oke', 'goed', 'fantastisch'];
  const TITLES = ['Proever', 'Snuffelaar', 'Keurder', 'Fijnproever', 'Smaakmaker', 'Kenner', 'Meesterkeurder', 'Grootmeester', 'Netto-orakel', 'Netto-legende'];
  const BADGES = [
    ['eerste', '🍪', 'Eerste hap', 'Je eerste beoordeling', g => g.total >= 1],
    ['tien', '🚀', 'Op dreef', '10 beoordelingen', g => g.total >= 10],
    ['honderd', '💯', 'Centurion', '100 beoordelingen', g => g.total >= 100],
    ['vijfhonderd', '🏛️', 'Pilaar van Netto', '500 beoordelingen', g => g.total >= 500],
    ['dagdoel', '🎯', 'Dagdoel', `${DAILY_GOAL} op één dag`, g => g.goalsHit >= 1],
    ['streak3', '🔥', 'Drie op rij', '3 dagen op rij gekeurd', g => g.bestStreak >= 3],
    ['streak7', '🌋', 'Week vol vuur', '7 dagen op rij gekeurd', g => g.bestStreak >= 7],
    ['spoton', '🎯', 'Spot on', 'Een antwoord precies goed geraden', g => g.exact >= 1],
    ['scherp', '🏹', 'Scherpschutter', '10 keer binnen 10% geraden', g => g.close >= 10],
    ['combo10', '⚡', 'Op stoom', 'Combo x10', g => g.bestCombo >= 10],
    ['fan', '🤩', 'Fan', '10 keer Fantastisch', g => (g.by.fantastisch || 0) >= 10],
    ['streng', '🧐', 'Streng maar eerlijk', '25 keer afgekeurd', g => (g.by.afgekeurd || 0) >= 25],
    ['leeg', '🧹', 'Bezemwagen', 'Een hele categorie afgemaakt', g => g.catsDone >= 1],
    ['level5', '👑', 'Smaakmaker', 'Level 5 gehaald', g => levelOf(g.xp).level >= 5],
  ];

  const $ = id => document.getElementById(id);
  const today = () => new Date().toLocaleDateString('sv-SE');
  const state = {
    all: [], mine: new Map(), cat: null, mineFilter: 'todo', modelFilter: 'goedgekeurd',
    search: '', shuffle: true, guessMode: true, queue: [], index: 0, client: null, useDb: false,
    revealed: false, guess: null, combo: 0, lastRateAt: 0, busy: false,
  };

  // ---------- spelstand ----------
  const game = Object.assign({
    xp: 0, total: 0, by: {}, exact: 0, close: 0, bestCombo: 0, streak: 0, bestStreak: 0,
    lastDay: '', todayDay: '', todayCount: 0, goalsHit: 0, catsDone: 0, badges: [], sound: true,
  }, JSON.parse(localStorage.getItem(GAME_KEY) || '{}'));
  const saveGame = () => localStorage.setItem(GAME_KEY, JSON.stringify(game));

  function levelOf(xp) {
    let level = 1, need = 100, floor = 0;
    while (xp >= floor + need) { floor += need; level++; need = 100 + (level - 1) * 60; }
    return { level, floor, need, into: xp - floor };
  }

  function rollDay() {
    const d = today();
    if (game.todayDay !== d) { game.todayDay = d; game.todayCount = 0; }
  }

  function renderGame(bump) {
    rollDay();
    const L = levelOf(game.xp);
    $('levelNum').textContent = L.level;
    $('levelTitle').textContent = TITLES[Math.min(L.level - 1, TITLES.length - 1)];
    $('xpText').textContent = `${L.into} / ${L.need} XP`;
    $('xpFill').style.width = `${(100 * L.into) / L.need}%`;
    const p = Math.min(100, (100 * game.todayCount) / DAILY_GOAL);
    $('goalRing').style.setProperty('--p', p);
    $('goalText').textContent = game.todayCount;
    $('goal').classList.toggle('done', game.todayCount >= DAILY_GOAL);
    $('goal').title = `Dagdoel: ${game.todayCount} van ${DAILY_GOAL}`;
    const alive = game.lastDay === today() || game.lastDay === yesterday();
    $('streakNum').textContent = alive ? game.streak : 0;
    $('combo').hidden = state.combo < 2;
    $('comboNum').textContent = `x${state.combo}`;
    if (bump) { $('combo').classList.remove('bump'); void $('combo').offsetWidth; $('combo').classList.add('bump'); }
    $('soundBtn').textContent = game.sound ? '🔊' : '🔇';
    renderBadges();
  }

  function yesterday() {
    const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('sv-SE');
  }

  function renderBadges(newId) {
    const box = $('badges');
    box.replaceChildren(...BADGES.map(([id, emo, name, desc]) => {
      const got = game.badges.includes(id);
      const el = document.createElement('div');
      el.className = 'badge' + (got ? ' got' : '') + (id === newId ? ' new' : '');
      el.textContent = emo;
      el.title = `${name}: ${desc}${got ? ' ✓' : ''}`;
      return el;
    }));
    $('badgeCount').textContent = `${game.badges.length}/${BADGES.length}`;
  }

  function checkBadges() {
    for (const [id, emo, name, , test] of BADGES) {
      if (!game.badges.includes(id) && test(game)) {
        game.badges.push(id);
        saveGame();
        renderBadges(id);
        setTimeout(() => { toast(`${emo} Badge: ${name}!`, 'big'); confetti(90); sound('badge'); }, 350);
      }
    }
  }

  // XP, combo, dagdoel, streak bijwerken na een beoordeling
  function award(oordeel, bonus, origin) {
    rollDay();
    const now = Date.now();
    state.combo = now - state.lastRateAt < 25000 ? state.combo + 1 : 1;
    state.lastRateAt = now;
    game.bestCombo = Math.max(game.bestCombo, state.combo);
    const mult = 1 + Math.min(state.combo - 1, 10) * 0.1;
    const gained = Math.round((10 + bonus) * mult);
    const before = levelOf(game.xp).level;
    game.xp += gained;
    game.total++;
    game.by[oordeel] = (game.by[oordeel] || 0) + 1;
    if (game.lastDay !== today()) {
      game.streak = game.lastDay === yesterday() ? game.streak + 1 : 1;
      game.lastDay = today();
      game.bestStreak = Math.max(game.bestStreak, game.streak);
    }
    game.todayCount++;
    if (game.todayCount === DAILY_GOAL) {
      game.goalsHit++;
      setTimeout(() => { toast(`🎯 Dagdoel gehaald: ${DAILY_GOAL} vragen!`, 'big'); confetti(160); sound('level'); }, 500);
    } else if (game.todayCount % 10 === 0) {
      confetti(40);
    }
    saveGame();
    floatText(`+${gained} XP${mult > 1 ? `  ⚡x${mult.toFixed(1)}` : ''}`, origin);
    const after = levelOf(game.xp).level;
    if (after > before) {
      $('levelNum').classList.remove('up'); void $('levelNum').offsetWidth; $('levelNum').classList.add('up');
      setTimeout(() => { toast(`⭐ Level ${after}: ${TITLES[Math.min(after - 1, TITLES.length - 1)]}!`, 'big'); confetti(200); sound('level'); }, 250);
    }
    renderGame(state.combo >= 2);
    checkBadges();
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
      state.mine.set(r.vraag_id, { oordeel: r.oordeel, opmerking: r.opmerking || '', op: r.beoordeeld_op, gok: r.gok ?? null });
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
      p_opmerking: entry?.opmerking || '', p_gok: entry?.gok ?? null,
    });
    if (error) toast('Niet opgeslagen in de database: ' + error.message + ' (wel in deze browser)', 'error');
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
    const prevKey = state.queue[state.index]?.key;
    state.queue = queue;
    const i = keepKey ? queue.findIndex(q => q.key === keepKey) : -1;
    state.index = i >= 0 ? i : Math.min(state.index, Math.max(queue.length - 1, 0));
    renderCats();
    render(state.queue[state.index]?.key !== prevKey);
  }

  function renderCats() {
    const themes = new Map();
    for (const q of state.all) {
      if (!modelOk(q)) continue;
      const t = themes.get(q.theme) || { n: 0, done: 0 };
      t.n++; if (state.mine.has(q.key)) t.done++;
      themes.set(q.theme, t);
    }
    let full = 0;
    $('cats').replaceChildren(...[...themes].sort((a, b) => a[0].localeCompare(b[0], 'nl')).map(([name, t]) => {
      if (t.done === t.n) full++;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = (state.cat === name ? 'on ' : '') + (t.done === t.n ? 'full' : '');
      const label = document.createElement('span'); label.textContent = name[0].toUpperCase() + name.slice(1);
      const n = document.createElement('span'); n.className = 'n';
      n.textContent = t.done === t.n ? `✓ ${t.n}` : t.done ? `${t.done}/${t.n}` : `${t.n}`;
      const bar = document.createElement('span'); bar.className = 'bar';
      const fill = document.createElement('i'); fill.style.width = `${(100 * t.done) / t.n}%`; bar.append(fill);
      b.append(label, n, bar);
      b.onclick = () => { state.cat = state.cat === name ? null : name; state.index = 0; rebuild(); };
      li.append(b);
      return li;
    }));
    if (full > game.catsDone) { game.catsDone = full; saveGame(); checkBadges(); }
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
        ? '<strong>Alles gedaan hier 🎉</strong>Kies een andere categorie of zet het filter op "Alles".'
        : '<strong>Niets gevonden</strong>Pas de filters of de zoekterm aan.';
      return;
    }
    card.className = 'card';
    if (animate) { void card.offsetWidth; card.classList.add('enter'); }
    $('cCat').textContent = q.theme;
    $('cSub').textContent = q.category && q.category !== q.theme ? q.category : '';
    $('cPos').textContent = `${state.index + 1} / ${state.queue.length}`;
    $('cQ').textContent = q.question_nl || q.question_en;
    $('cQen').textContent = q.question_nl ? q.question_en : '';

    const mine = state.mine.get(q.key);
    state.guess = mine?.gok ?? null;
    state.revealed = !state.guessMode || !!mine;
    $('guessForm').hidden = state.revealed;
    $('reveal').hidden = !state.revealed;
    $('guessInput').value = '';
    if (state.revealed) fillReveal(q, false);
    else setTimeout(() => { if (!document.activeElement?.matches('#search')) $('guessInput').focus(); }, 30);

    document.querySelectorAll('#rate button').forEach(b => b.classList.toggle('on', mine?.oordeel === b.dataset.o));
    $('cNote').value = mine?.opmerking || '';
    $('cMine').textContent = mine ? `Jouw oordeel: ${LABELS[mine.oordeel]}` : '';
  }

  function fillReveal(q, countUp) {
    const num = $('cAns');
    if (countUp && typeof q.answer === 'number' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const t0 = performance.now(), dur = 650;
      const step = t => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - (1 - p) ** 3;
        num.textContent = fmt(Math.round(q.answer * e));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else num.textContent = fmt(q.answer);
    $('cUnit').textContent = q.unit || '';

    const res = $('guessResult');
    res.hidden = state.guess == null;
    if (state.guess != null) {
      const s = scoreGuess(state.guess, q.answer);
      res.className = 'verdict-guess ' + s.cls;
      res.innerHTML = '';
      res.append(Object.assign(document.createElement('strong'), { textContent: s.label }),
        document.createTextNode(`Jij: ${fmt(state.guess)} · ${s.diff}`));
    }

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
  }

  function scoreGuess(guess, answer) {
    if (typeof answer !== 'number' || answer <= 0 || guess <= 0) {
      return guess === answer ? { bonus: 50, label: 'Spot on! 🎯', cls: 'hot', diff: 'precies goed' } : { bonus: 2, label: 'Mis', cls: 'cold', diff: '' };
    }
    const ratio = guess / answer;
    const off = Math.abs(ratio - 1);
    const diff = guess === answer ? 'precies goed' : `${Math.round(off * 100)}% ${ratio > 1 ? 'te hoog' : 'te laag'}`;
    if (guess === answer) return { bonus: 50, label: 'Spot on! 🎯', cls: 'hot', diff, exact: true };
    if (off <= 0.05) return { bonus: 30, label: 'Bloedheet! 🔥', cls: 'hot', diff, close: true };
    if (off <= 0.10) return { bonus: 20, label: 'Heel dichtbij!', cls: 'warm', diff, close: true };
    if (off <= 0.30) return { bonus: 10, label: 'Warm', cls: 'warm', diff };
    if (Math.abs(Math.log10(ratio)) <= 0.5) return { bonus: 5, label: 'Lauw', cls: 'cold', diff };
    return { bonus: 2, label: 'IJskoud 🥶', cls: 'cold', diff };
  }

  // ---------- acties ----------
  function submitGuess(e) {
    e?.preventDefault();
    const q = state.queue[state.index];
    if (!q || state.revealed) return;
    const raw = $('guessInput').value.replace(/[^\d-]/g, '');
    if ($('guessInput').value.trim() && !raw) { $('guessForm').classList.remove('shake'); void $('guessForm').offsetWidth; $('guessForm').classList.add('shake'); return; }
    state.guess = raw ? Number(raw) : null;
    state.revealed = true;
    $('guessForm').hidden = true;
    $('reveal').hidden = false;
    fillReveal(q, true);
    if (state.guess != null) {
      const s = scoreGuess(state.guess, q.answer);
      if (s.exact) { game.exact++; confetti(120); sound('level'); }
      else if (s.close) { game.close++; sound('badge'); }
      else sound('tick');
      saveGame();
      checkBadges();
    }
    document.activeElement?.blur();
  }

  async function rate(oordeel, origin) {
    const q = state.queue[state.index];
    if (!q || state.busy) return;
    if (!state.revealed) { submitGuess(); return; }
    const had = state.mine.get(q.key);
    const entry = oordeel ? { oordeel, opmerking: $('cNote').value.trim(), op: new Date().toISOString(), gok: state.guess } : null;
    state.busy = true;
    if (entry && !had) {
      const s = state.guess != null ? scoreGuess(state.guess, q.answer) : { bonus: 0 };
      award(oordeel, s.bonus, origin);
      sound(oordeel === 'fantastisch' ? 'fan' : 'rate');
      if (oordeel === 'fantastisch') confetti(30);
    }
    const card = $('card');
    if (entry && state.mineFilter === 'todo') { card.classList.add(LEAVE[oordeel]); await wait(240); }
    await persist(q.key, entry);
    state.busy = false;
    if (!entry) toast('Oordeel gewist');
    if (state.mineFilter === 'todo' && entry) rebuild();
    else {
      if (entry) state.index = Math.min(state.index + 1, state.queue.length - 1);
      rebuild(state.queue[state.index]?.key);
    }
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
      href: URL.createObjectURL(blob), download: `netto-beoordelingen-${today()}.json`,
    });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- effecten ----------
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let toastTimer;
  function toast(text, kind = '') {
    const t = $('toast');
    t.textContent = text; t.className = 'toast ' + kind; t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, kind === 'error' ? 5000 : kind === 'big' ? 2600 : 1400);
  }

  function floatText(text, origin) {
    const el = document.createElement('div');
    el.className = 'float' + (text.includes('⚡') ? ' gold' : '');
    el.textContent = text;
    const r = origin?.getBoundingClientRect?.() || $('card').getBoundingClientRect();
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top - 8}px`;
    $('floats').append(el);
    setTimeout(() => el.remove(), 1200);
  }

  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  let parts = [], raf = 0;
  function confetti(n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio;
    const colors = ['#4f46e5', '#8b5cf6', '#16a065', '#d9930b', '#e0483b', '#06b6d4'];
    for (let i = 0; i < n; i++) {
      parts.push({
        x: innerWidth * (0.3 + Math.random() * 0.4), y: innerHeight * 0.35,
        vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4, r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4, s: 5 + Math.random() * 6, c: colors[i % colors.length], life: 0,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    const d = devicePixelRatio;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(p => p.life < 140 && p.y < innerHeight + 20);
    for (const p of parts) {
      p.life++; p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x * d, p.y * d); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - p.life / 140);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s * d / 2, -p.s * d / 4, p.s * d, p.s * d / 2);
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  let audio;
  function sound(kind) {
    if (!game.sound) return;
    try {
      audio ||= new AudioContext();
      const notes = { tick: [520], rate: [660, 880], fan: [660, 880, 1175], badge: [784, 988, 1319], level: [523, 659, 784, 1047] }[kind] || [600];
      notes.forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        const t = audio.currentTime + i * 0.07;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.18);
      });
    } catch { /* geen geluid beschikbaar */ }
  }

  // ---------- bediening ----------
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
    $('guessMode').onchange = e => { state.guessMode = e.target.checked; render(false); };
    $('allCats').onclick = () => { state.cat = null; state.index = 0; rebuild(); };
    let t;
    $('search').oninput = e => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim().toLowerCase(); state.index = 0; rebuild(); }, 150); };
    $('guessForm').onsubmit = submitGuess;
    $('skipGuess').onclick = () => { $('guessInput').value = ''; submitGuess(); };
    $('rate').onclick = e => { const b = e.target.closest('button'); if (b) rate(b.dataset.o, b); };
    $('prevBtn').onclick = () => move(-1);
    $('nextBtn').onclick = () => move(1);
    $('exportBtn').onclick = exportJson;
    $('soundBtn').onclick = () => { game.sound = !game.sound; saveGame(); renderGame(); sound('tick'); };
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
      else if (e.key >= '1' && e.key <= '4' && state.revealed) {
        rate(ORDER[Number(e.key) - 1], document.querySelector(`#rate [data-o="${ORDER[Number(e.key) - 1]}"]`));
      }
      else if (e.key === 'Enter' && !state.revealed) submitGuess();
      else if (e.key === '0') rate(null);
      else if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key.toLowerCase() === 'n' && state.revealed) { e.preventDefault(); $('cNote').focus(); }
    });
  }

  async function start() {
    bind();
    renderGame();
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
      $('empty').hidden = false;
      $('empty').innerHTML = '<strong>Kon de vragen niet laden</strong>';
      $('empty').append(document.createTextNode(err.message));
    }
  }

  start();
})();
