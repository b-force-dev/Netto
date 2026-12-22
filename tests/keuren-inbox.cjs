// Inbox van de Vragenbank: platte tekst, veilige links, en je tekst blijft staan als opslaan mislukt.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Net genoeg DOM voor js/keuren-inbox.js. innerHTML bestaat hier bewust niet.
class Node {
  constructor(tag) {
    Object.assign(this, { tag, kids: [], className: '', hidden: false, value: '', dataset: {}, attrs: {} });
    this.classList = { toggle: () => {} };
  }
  set innerHTML(_) { throw new Error('De Inbox mag geen innerHTML gebruiken'); }
  set textContent(t) { this.kids = [String(t)]; }
  get textContent() { return this.kids.map(k => typeof k === 'string' ? k : k.textContent).join(''); }
  append(...kids) { for (const k of kids) { if (k instanceof Node) k.parentElement = this; this.kids.push(k); } }
  replaceChildren(...kids) { this.kids = []; this.append(...kids); }
  setAttribute(name, value) { this.attrs[name] = value; }
  focus() {}
  all(test) { return this.kids.flatMap(k => k instanceof Node ? [...(test(k) ? [k] : []), ...k.all(test)] : []); }
  querySelector(tag) { return this.all(n => n.tag === tag)[0]; }
}
const el = (tag, cls, text) => { const n = new Node(tag); n.className = cls || ''; if (text != null) n.textContent = text; return n; };
const settle = () => new Promise(resolve => setTimeout(resolve, 5));

function page({ respond, session = {}, storage = new Map() }) {
  const ids = {}, calls = [], toasts = [];
  for (const id of ['ibMsg', 'ibNew', 'ibList', 'ibTabs', 'ibBadge', 'ibAll', 'ibAllText', 'ibRefresh']) ids[id] = new Node('div');
  new Node('label').append(ids.ibAll);
  ids.ibMsg.hidden = true;
  const tabs = ['spelers', 'concepten'].map(i => { const b = new Node('button'); b.dataset.i = i; b.append(new Node('b')); return b; });
  const window = {};
  vm.runInNewContext(fs.readFileSync('js/keuren-inbox.js', 'utf8'), {
    window, URL, crypto, Date, setTimeout,
    document: { getElementById: id => ids[id], querySelectorAll: () => tabs },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
  });
  const client = {
    auth: { getSession: async () => ({ data: { session } }) },
    rpc: async (name, args) => { calls.push({ name, args }); return respond(name, args); },
  };
  const inbox = window.nettoInbox({ client: () => client, el, toast: (text, error) => toasts.push({ text, error }) });
  const go = i => ids.ibTabs.onclick({ target: { closest: () => tabs.find(b => b.dataset.i === i) } });
  const click = text => ids.ibList.all(n => n.tag === 'button' && n.textContent === text)[0].onclick();
  return { ids, calls, toasts, inbox, go, click, storage };
}
const player = { id: 's1', type: 'vraag', q1: '<img src=x onerror=alert(1)>', a1: 5, status: 'nieuw', beoordeling: 'nieuw', gemaakt_op: '2026-12-22T10:00:00Z', notitie: '', claude_antwoord: '',
  note: 'zie https://example.com/a?b=1. en javascript:alert(1) en ftp://x.nl' };
const own = { id: 'c1', idee: 'Ruw idee', antwoord: '', eenheid: '', bron: 'javascript:alert(1)', notitie: 'leuk?', status: 'bespreken',
  claude_antwoord: 'Ja, <b>houden</b>', claude_antwoord_op: '2026-12-22T12:00:00Z', gemaakt_op: '2026-12-22T10:00:00Z', gewijzigd_op: '2026-12-22T11:00:00Z' };
const list = { data: { spelers: [player, { ...player, id: 's2', status: 'weg' }], concepten: [own], spelers_totaal: 2 } };

(async () => {
  // Tekst van spelers blijft platte tekst; alleen http(s) wordt een link.
  let p = page({ respond: () => list });
  await p.inbox.load();
  assert.equal(p.ids.ibList.kids.length, 1, 'weggedaan staat niet in de open lijst');
  assert.match(p.ids.ibList.textContent, /<img src=x onerror=alert\(1\)>/);
  let links = p.ids.ibList.all(n => n.tag === 'a');
  assert.deepEqual(links.map(a => a.href), ['https://example.com/a?b=1']);
  assert.match(links[0].rel, /noopener/);
  assert.equal(p.ids.ibBadge.textContent, '1');
  p.click('💬 Bespreken');
  await settle();
  assert.deepEqual({ ...p.calls.find(c => c.name === 'netto_inbox_zet').args }, { p_soort: 'speler', p_id: 's1', p_status: 'bespreken' });

  // Concepten: antwoord van Claude als tekst, verwijderen pas na bevestigen in de pagina.
  p.go('concepten');
  assert.match(p.ids.ibList.textContent, /Ja, <b>houden<\/b>/);
  assert.equal(p.ids.ibList.all(n => n.tag === 'a').length, 0, 'javascript: is nooit een link');
  const removed = () => p.calls.filter(c => c.name === 'netto_inbox_verwijderen').length;
  p.click('Verwijderen');
  assert.equal(removed(), 0);
  p.click('Nee');
  p.click('Verwijderen');
  p.click('Ja, verwijder');
  await settle();
  assert.equal(removed(), 1);

  // Opslaan mislukt (tabel bestaat nog niet): duidelijke melding, tekst blijft staan, ook na herladen.
  const missing = { error: { code: 'PGRST202', message: 'not found' } };
  let broken = true;
  p = page({ respond: () => broken ? missing : list });
  await p.inbox.load();
  assert.match(p.ids.ibMsg.textContent, /keuren_inbox\.sql/);
  const form = p.ids.ibNew.querySelector('form'), idea = form.querySelector('textarea');
  const submit = () => form.onsubmit({ preventDefault() {} });
  await submit();
  assert.equal(p.calls.filter(c => c.name === 'netto_inbox_concept_opslaan').length, 0, 'leeg idee gaat niet weg');
  idea.value = 'Hoe hoog is de Domtoren?';
  form.oninput();
  await submit();
  assert.equal(idea.value, 'Hoe hoog is de Domtoren?');
  assert.match(form.textContent, /Niet opgeslagen\. Je tekst blijft staan\..*keuren_inbox\.sql/);
  const again = page({ respond: () => missing, storage: p.storage });
  assert.equal(again.ids.ibNew.querySelector('textarea').value, 'Hoe hoog is de Domtoren?');
  // Tweede poging gebruikt hetzelfde id (geen dubbel concept) en leegt daarna het veld.
  broken = false;
  await submit();
  const saves = p.calls.filter(c => c.name === 'netto_inbox_concept_opslaan');
  assert.equal(saves.length, 2);
  assert.equal(saves[0].args.p_id, saves[1].args.p_id);
  assert.equal(idea.value, '');
  assert.equal(p.storage.has('netto-inbox-concept'), false);

  // Niet ingelogd: niets opvragen, wel zeggen wat je moet doen.
  p = page({ respond: () => list, session: null });
  await p.inbox.load();
  assert.equal(p.calls.length, 0);
  assert.match(p.ids.ibMsg.textContent, /Log eerst in/);
  console.log('Inbox: platte tekst, veilige links, verwijderen na bevestiging en behoud van tekst kloppen.');
})().catch(error => { console.error(error); process.exitCode = 1; });
