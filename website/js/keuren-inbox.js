// Netto · vragenbank, tabblad Inbox. Twee lijsten uit Supabase (alleen admins):
// inzendingen van spelers (formulier "Submit a question" op de site) en eigen
// conceptvragen. Claude antwoordt via SQL, zie docs/review_agent.md.
// Database: supabase/keuren_inbox.sql. Alle tekst gaat als platte tekst de
// pagina in (textContent), nooit als HTML.
window.nettoInbox = ({ client, el, toast }) => {
  const $ = id => document.getElementById(id);
  const TAB_KEY = 'netto-inbox-tab';
  const DRAFT_KEY = 'netto-inbox-concept';
  const STATUS = { nieuw: 'Nieuw', bespreken: '💬 Bespreken', verwerkt: '✅ Verwerkt', weg: 'Weg' };
  const SAVED = { nieuw: 'Staat weer bij Nieuw', bespreken: 'Klaargezet voor Claude', verwerkt: 'Verwerkt', weg: 'Weggedaan' };
  const isOpen = item => item.status === 'nieuw' || item.status === 'bespreken';
  // Maxima gelijk aan de tabel.
  const IDEA = { name: 'idee', label: 'Jouw idee', max: 2000, rows: 3, hint: 'Typ je ruwe idee…' };
  const NOTE = { name: 'notitie', label: 'Notitie of vraag aan Claude', max: 2000, rows: 2 };
  const EXTRA = [
    { name: 'antwoord', label: 'Antwoord', max: 200 },
    { name: 'eenheid', label: 'Eenheid', max: 60 },
    { name: 'bron', label: 'Bronlink', max: 500, mode: 'url' },
    NOTE,
  ];
  const data = { spelers: [], concepten: [], total: 0, loaded: false };
  const forms = new Map(); // open bewerkformulieren: die blijven staan als de lijst ververst
  let tab = localStorage.getItem(TAB_KEY) === 'concepten' ? 'concepten' : 'spelers';
  let loadNr = 0, deleting = '';

  // ---------- database ----------
  function errorText(err) {
    const code = err?.code || '', text = err?.message || 'onbekende fout';
    if (code === 'login') return 'Log eerst in via Admin; de Inbox staat alleen in de database.';
    if (code === '42501' || code === 'PGRST301' || code === 'PGRST303') return 'Geen toegang. Log opnieuw in via Admin.';
    if (code === 'PGRST202' || code === '42P01' || code === '42883') return 'De Inbox bestaat nog niet in de database. Eerst moet supabase/keuren_inbox.sql gedraaid worden.';
    if (/fetch|network|load failed/i.test(text)) return 'Geen verbinding met de database. Probeer het zo nog eens.';
    return text;
  }
  async function call(name, args) {
    const db = client();
    const session = db && (await db.auth.getSession()).data?.session;
    if (!session) throw { code: 'login' };
    const { data: result, error } = await db.rpc(name, args);
    if (error) throw error;
    return result;
  }
  function message(err) {
    const box = $('ibMsg');
    box.hidden = !err;
    box.textContent = err ? errorText(err) + ' ' : '';
    if (err && ['login', '42501', 'PGRST301', 'PGRST303'].includes(err.code)) {
      const a = el('a', '', 'Naar Admin');
      a.href = 'admin.html';
      box.append(a);
    }
  }
  // quiet = op de achtergrond: een fout dan niet melden, en niets doen zolang je
  // iets bewerkt (de lijst opnieuw tekenen kost je de cursor).
  async function load(quiet = false) {
    if (quiet && forms.size) return;
    const nr = ++loadNr;
    if (!quiet) render();
    try {
      const result = await call('netto_inbox_lijst');
      if (nr !== loadNr) return; // er loopt al een nieuwere
      Object.assign(data, { spelers: result?.spelers || [], concepten: result?.concepten || [], total: result?.spelers_totaal || 0, loaded: true });
      message(null);
    } catch (err) {
      if (nr !== loadNr) return;
      if (!quiet) message(err);
    }
    render();
  }

  // ---------- tekst ----------
  // Platte tekst; alleen een geldige http(s)-link wordt klikbaar.
  function safeLink(text) {
    try {
      const url = new URL(text);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch { return ''; }
  }
  function putText(node, text) {
    for (const part of String(text ?? '').split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?])/i)) {
      const href = /^https?:\/\//i.test(part) ? safeLink(part) : '';
      if (!href) { node.append(part); continue; }
      const a = el('a', '', part);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer nofollow';
      node.append(a);
    }
    return node;
  }
  const when = t => (t ? new Date(t).toLocaleString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
  const num = n => (n == null ? '?' : Number(n).toLocaleString('nl-NL'));

  // ---------- formulier ----------
  // Leegt of sluit pas als opslaan gelukt is; bij een fout blijft de tekst staan.
  function makeForm({ fields, extra = [], values = {}, button = 'Opslaan', onSave, onCancel, onInput }) {
    const form = el('form', 'ib-form');
    form.noValidate = true;
    const inputs = new Map();
    const field = f => {
      const label = el('label', '', f.label);
      const input = el(f.rows ? 'textarea' : 'input');
      if (f.rows) input.rows = f.rows; else { input.type = 'text'; input.autocomplete = 'off'; }
      if (f.mode) input.inputMode = f.mode;
      input.maxLength = f.max;
      input.placeholder = f.hint || '';
      input.value = values[f.name] || '';
      inputs.set(f.name, input);
      label.append(input);
      return label;
    };
    form.append(...fields.map(field));
    if (extra.length) {
      const more = el('details');
      more.open = extra.some(f => values[f.name]);
      const [answer, unit, ...rest] = extra.map(field);
      const two = el('div', 'ib-two');
      two.append(answer, unit);
      more.append(el('summary', '', 'Antwoord, bron of notitie erbij (mag leeg)'), two, ...rest);
      form.append(more);
    }
    const error = el('p', 'ib-err');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    const actions = el('div', 'ib-actions');
    const save = el('button', 'plain go', button);
    save.type = 'submit';
    actions.append(save);
    if (onCancel) {
      const cancel = el('button', 'plain', 'Annuleer');
      cancel.type = 'button';
      cancel.onclick = onCancel;
      actions.append(cancel);
    }
    form.append(error, actions);
    const read = () => Object.fromEntries([...inputs].map(([name, input]) => [name, input.value]));
    form.oninput = () => onInput?.(read());
    form.onsubmit = async e => {
      e.preventDefault();
      if (save.disabled) return;
      const sent = read();
      error.hidden = true;
      if (inputs.has('idee') && !sent.idee.trim()) {
        error.textContent = 'Typ eerst je idee.';
        error.hidden = false;
        inputs.get('idee').focus();
        return;
      }
      save.disabled = true;
      save.textContent = 'Opslaan…';
      try {
        await onSave(sent);
        // Alleen legen wat verstuurd is, niet wat je intussen doortypte.
        if (!onCancel) for (const [name, input] of inputs) if (input.value === sent[name]) input.value = '';
        onInput?.(read());
      } catch (err) {
        error.textContent = 'Niet opgeslagen. Je tekst blijft staan. ' + errorText(err);
        error.hidden = false;
      } finally {
        save.disabled = false;
        save.textContent = button;
      }
    };
    return form;
  }

  const saveConcept = (id, v) => call('netto_inbox_concept_opslaan', {
    p_id: id, p_idee: v.idee, p_antwoord: v.antwoord, p_eenheid: v.eenheid, p_bron: v.bron, p_notitie: v.notitie,
  });
  // Het nieuwe concept staat ook in deze browser, voor als je telefoon de pagina herlaadt.
  function newForm() {
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') || {}; } catch { /* leeg */ }
    let id = draft.id || crypto.randomUUID();
    return makeForm({
      fields: [IDEA], extra: EXTRA, values: draft, button: 'Bewaar idee',
      onInput: v => {
        if (Object.values(v).some(Boolean)) localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...v, id }));
        else localStorage.removeItem(DRAFT_KEY);
      },
      onSave: async v => {
        await saveConcept(id, v);
        id = crypto.randomUUID();
        toast('Idee bewaard');
        load();
      },
    });
  }
  function openForm(item) {
    const player = tab === 'spelers';
    const close = () => { forms.delete(item.id); render(); };
    forms.set(item.id, makeForm({
      fields: player ? [NOTE] : [IDEA], extra: player ? [] : EXTRA, values: item, onCancel: close,
      onSave: async v => {
        await (player ? call('netto_inbox_zet', { p_soort: 'speler', p_id: item.id, p_notitie: v.notitie }) : saveConcept(item.id, v));
        toast('Bewaard');
        close();
        load();
      },
    }));
    render();
    forms.get(item.id).querySelector('textarea').focus();
  }

  // ---------- acties ----------
  async function act(buttons, name, args, done) {
    buttons.forEach(b => { b.disabled = true; });
    try {
      await call(name, args);
      toast(done);
      deleting = '';
      await load();
    } catch (err) {
      buttons.forEach(b => { b.disabled = false; });
      toast('Niet gelukt: ' + errorText(err), true);
    }
  }
  function button(cls, text, onclick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = onclick;
    return b;
  }

  // ---------- tonen ----------
  function submission(item) {
    const parts = [];
    if (item.type === 'puzzel') {
      const list = el('ol');
      for (const i of [1, 2, 3]) list.append(el('li', '', `${item['q' + i] || '—'} (${num(item['a' + i])})`));
      parts.push(list, el('p', 'muted', `${num(item.a1)} ${item.operator || '?'} ${num(item.a2)} = ${num(item.a3)}`));
    } else {
      parts.push(el('p', 'ib-text', item.q1), el('p', 'muted', 'Antwoord: ' + (item.a1 == null ? 'niet ingevuld' : num(item.a1))));
    }
    if (item.note) parts.push(putText(el('p', '', 'Toelichting speler: '), item.note));
    return parts;
  }
  function concept(item) {
    const parts = [el('p', 'ib-text', item.idee)];
    const answer = [item.antwoord, item.eenheid].filter(Boolean).join(' ');
    if (answer) parts.push(el('p', '', 'Antwoord: ' + answer));
    if (item.bron) parts.push(putText(el('p', '', 'Bron: '), item.bron));
    return parts;
  }
  function card(item) {
    const player = tab === 'spelers';
    const box = el('article', 'ib-card');
    const meta = el('div', 'ib-meta');
    const kind = !player ? '✏️ Concept' : item.type === 'puzzel' ? '🧩 Puzzel' : '❓ Vraag';
    meta.append(el('span', '', kind + (player && item.beoordeling !== 'nieuw' ? ` · in Admin ${item.beoordeling}` : '')), el('time', '', when(item.gemaakt_op)));
    box.append(meta);
    const form = forms.get(item.id);
    if (!form || player) box.append(...(player ? submission(item) : concept(item)));
    if (form) box.append(form);
    else if (item.notitie) box.append(putText(el('p', '', '💬 Jij: '), item.notitie));

    if (item.claude_antwoord) {
      const reply = el('div', 'ib-claude');
      const newer = item.claude_antwoord_op && new Date(item.gewijzigd_op) > new Date(item.claude_antwoord_op);
      reply.append(el('small', 'muted', `🤖 Claude · ${when(item.claude_antwoord_op)}`), putText(el('p'), item.claude_antwoord));
      box.append(reply);
      if (newer && item.status === 'bespreken') box.append(el('p', 'muted', 'Je paste dit daarna aan; wacht op een nieuw antwoord van Claude.'));
    } else if (item.status === 'bespreken') box.append(el('p', 'muted', '🤖 Wacht op antwoord van Claude.'));

    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Status');
    // Een speler krijgt een melding op het startscherm zodra zijn vraag is goedgekeurd (supabase/news.sql).
    const choices = Object.entries(player ? { ...STATUS, verwerkt:'✅ Goedgekeurd' } : STATUS).map(([status, name]) => {
      const on = item.status === status;
      const b = button(on ? 'on' : '', name, () => {
        if (!on) act(choices, 'netto_inbox_zet', { p_soort: player ? 'speler' : 'concept', p_id: item.id, p_status: status }, player && status === 'verwerkt' ? 'Goedgekeurd. De speler krijgt een melding.' : SAVED[status]);
      });
      b.setAttribute('aria-pressed', String(on));
      return b;
    });
    seg.append(...choices);
    box.append(seg);

    if (form) return box;
    const actions = el('div', 'ib-actions');
    if (deleting === item.id) {
      const yes = button('plain danger', 'Ja, verwijder', () => act([yes, no], 'netto_inbox_verwijderen', { p_id: item.id }, 'Verwijderd'));
      const no = button('plain', 'Nee', () => { deleting = ''; render(); });
      actions.append(el('span', '', 'Echt verwijderen?'), yes, no);
    } else {
      actions.append(button('plain', player ? (item.notitie ? 'Notitie bewerken' : 'Notitie toevoegen') : 'Bewerken', () => openForm(item)));
      if (!player) actions.append(button('plain', 'Verwijderen', () => { deleting = item.id; render(); }));
    }
    box.append(actions);
    return box;
  }
  function render() {
    const fresh = data.spelers.filter(i => i.status === 'nieuw').length;
    $('ibBadge').hidden = !fresh;
    $('ibBadge').textContent = fresh || '';
    document.querySelectorAll('#ibTabs button').forEach(b => {
      const on = b.dataset.i === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('b').textContent = data[b.dataset.i].filter(isOpen).length || '';
    });
    $('ibNew').hidden = tab !== 'concepten';
    const items = data[tab], closed = items.filter(i => !isOpen(i)).length;
    $('ibAll').parentElement.hidden = !closed;
    $('ibAllText').textContent = `Toon ook verwerkt en weg (${closed})`;
    const list = items.filter(i => isOpen(i) || $('ibAll').checked || forms.has(i.id));
    $('ibList').replaceChildren(...list.map(card));
    if (tab === 'spelers' && data.total > items.length) $('ibList').append(el('p', 'muted', `Je ziet ${items.length} van ${data.total} inzendingen; open vragen eerst.`));
    if (!list.length && (data.loaded || $('ibMsg').hidden)) {
      $('ibList').append(el('div', 'empty', !data.loaded ? 'Laden…'
        : tab === 'spelers' ? 'Geen open vragen van spelers.' : 'Nog geen open concepten. Typ hierboven je eerste idee.'));
    }
  }

  $('ibTabs').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    tab = b.dataset.i;
    deleting = '';
    localStorage.setItem(TAB_KEY, tab);
    render();
  };
  $('ibAll').onchange = render;
  $('ibRefresh').onclick = () => load();
  $('ibNew').append(newForm());
  return { load };
};
