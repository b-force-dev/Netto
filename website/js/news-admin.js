// Berichten aan spelers (supabase/news.sql). Gebruikt de ingelogde verbinding van js/admin.js.
window.NettoMessagesAdmin = {
  async load(client) {
    const $ = id => document.getElementById(id), form = $('messageForm'), list = $('messageList');
    const say = (text = '', error = false) => { $('messageStatus').textContent = text; $('messageStatus').classList.toggle('error', error); };
    const call = async (name, args) => {
      const { data, error } = await client.rpc(name, args);
      if (error) throw error;
      return data;
    };
    const failed = 'Dit lukt nu niet. Is supabase/news.sql uitgevoerd?';
    const nice = day => new Date(day + 'T12:00').toLocaleDateString('nl-NL', { day:'numeric', month:'long' });
    async function refresh() {
      const { today, messages } = await call('netto_admin_messages');
      const { from, until } = form.elements;
      from.min = until.min = today;
      from.value ||= today;
      until.value ||= today;
      // Spelers zien één bericht: het nieuwste dat vandaag loopt.
      const live = messages.find(m => m.from <= today && m.until >= today);
      list.replaceChildren(...messages.map(m => {
        const item = document.createElement('li'), text = document.createElement('span'), when = document.createElement('small'), remove = document.createElement('button');
        text.textContent = m.text;
        when.textContent = `${nice(m.from)}${m.until === m.from ? '' : ' t/m ' + nice(m.until)}${m === live ? ' · nu te zien' : m.until < today ? ' · voorbij' : ''}`;
        remove.type = 'button';
        remove.textContent = 'Weghalen';
        remove.setAttribute('aria-label', 'Weghalen: ' + m.text);
        remove.onclick = async () => {
          remove.disabled = true;
          try { await call('netto_admin_message_remove', { p_id:m.id }); await refresh(); say('Weggehaald.'); }
          catch { remove.disabled = false; say(failed, true); }
        };
        item.append(text, when, remove);
        return item;
      }));
    }
    form.onsubmit = async event => {
      event.preventDefault();
      const { text, from, until } = form.elements, button = form.querySelector('button');
      if (!text.value.trim()) return say('Schrijf eerst een bericht.', true);
      if (until.value < from.value) return say('De laatste dag ligt vóór de eerste.', true);
      if (new Date(until.value) - new Date(from.value) > 60 * 864e5) return say('Een bericht kan hoogstens 60 dagen blijven staan.', true);
      button.disabled = true;
      try {
        await call('netto_admin_message_add', { p_text:text.value, p_from:from.value, p_until:until.value });
        form.reset();
        await refresh();
        say('Geplaatst.');
      } catch { say(failed, true); }
      button.disabled = false;
    };
    try { await refresh(); } catch { say(failed, true); }
  },
};
