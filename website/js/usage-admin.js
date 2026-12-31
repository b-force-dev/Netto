// Cijfers in Admin (supabase/news.sql). Gebruikt de ingelogde verbinding van js/admin.js.
window.NettoUsageAdmin = {
  async load(client) {
    const section = document.getElementById('usagePanel');
    const make = (tag, text = '', name = '') => Object.assign(document.createElement(tag), { textContent:text, className:name });
    section.replaceChildren(make('h2', 'Spelers en bezoeken'), make('p', 'Laatste 30 dagen. Spelers zijn verschillende mensen die de Daily op de dag zelf afmaakten. De andere kolommen tellen hoe vaak iets gebeurde, zonder te weten door wie. Wie volgen uitzet in de browser, telt niet mee.', 'muted-dark'));
    const { data, error } = await client.rpc('netto_admin_counts');
    if (error) return section.append(make('p', 'De cijfers zijn er nu niet. Is supabase/news.sql uitgevoerd?'));
    const table = make('table'), head = table.createTHead().insertRow(), body = table.createTBody();
    for (const label of ['Dag', 'Spelers', 'Bezoeken', 'Op telefoon', 'Begonnen', 'Afgemaakt', 'Oude Dailies', 'Gedeeld', 'Geïnstalleerd']) {
      head.append(Object.assign(make('th', label), { scope:'col' }));
    }
    for (const d of data.days) {
      const row = body.insertRow();
      for (const value of [d.day, d.players, d.visits, d.visits ? Math.round(100 * d.mobile / d.visits) + '%' : '—', d.started, d.finished, d.archive, d.shares, d.installs]) row.insertCell().textContent = value;
    }
    const scroll = make('div', '', 'wide-table');
    scroll.append(table);
    section.append(scroll, make('p', 'Accounts: ' + data.accounts), make('p', 'Bezoeken komen van: '
      + (data.referrers.map(r => `${r.site || 'rechtstreeks of onbekend'} (${r.visits})`).join(', ') || 'nog geen bezoeken')));
  },
};
