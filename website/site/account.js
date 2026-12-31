// De pagina Account, en het formulier om een account te maken of in te loggen (ook op de ranglijst).
import { $, setupPage, title, names, esc, href, icon } from './ui.js';
import { t } from './taal.js';
import { dateKey } from './rules.js';
import { clearProgress, dailyStreak, results } from './store.js';
import { covers, face, myPortraits } from './catalog.js';
import { account, changePassword, choosePicture, create, login, loggedIn, logout, remove, rename } from './session.js';

const later = t('Dit werkt nu even niet. Probeer het later opnieuw.', 'This isn’t working right now. Please try again later.');
const busy = t('Te veel pogingen. Wacht een kwartier.', 'Too many tries. Please wait 15 minutes.');
const shortName = t('Gebruik 2 tot 16 letters of cijfers.', 'Use 2 to 16 letters or numbers.');
const taken = t('Die naam is al bezet.', 'That name is taken.');
const otherName = t('Kies een andere naam.', 'Choose a different name.');
const wrongPassword = t('Het wachtwoord klopt niet.', 'That password is wrong.');
const tidy = name => name.normalize('NFC').trim().replace(/\s+/g, ' ');
const goodName = name => /^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,14}[\p{L}\p{N}]$/u.test(name);
const bytes = text => new TextEncoder().encode(text).length;
function badPassword(password, name) {
  return bytes(password) < 8 ? t('Gebruik minstens 8 tekens.', 'Use at least 8 characters.')
    : bytes(password) > 72 ? t('Dit wachtwoord is te lang.', 'This password is too long.')
      : password.toLowerCase() === name.toLowerCase() ? t('Je wachtwoord mag niet je naam zijn.', 'Your password cannot be your name.') : '';
}

// Een veld met zijn eigen foutmelding eronder.
let count = 0;
function field(name, label, attributes, value = '') {
  const id = `${name}-${++count}`, secret = attributes.includes('type="password"');
  return `<div class="field"><label for="${id}">${label}</label>
    <div><input id="${id}" name="${name}" value="${esc(value)}" ${attributes} spellcheck="false" aria-describedby="${id}-error">
    ${secret ? `<button type="button" class="reveal" aria-pressed="false" aria-label="${t('Toon wachtwoord', 'Show password')}">${t('Toon', 'Show')}</button>` : ''}</div>
    <p class="wrong" id="${id}-error" role="alert"></p></div>`;
}
const secret = (name, label, kind) => field(name, label, `type="password" autocomplete="${kind}" autocapitalize="none" autocorrect="off"`);

// run(velden) geeft null als alles goed ging, anders { veldnaam of form: melding }.
function onSubmit(form, run) {
  const say = form.querySelector('[data-form]');
  form.querySelectorAll('.reveal').forEach(button => {
    const input = button.previousElementSibling;
    button.onclick = () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? t('Verberg', 'Hide') : t('Toon', 'Show');
      button.setAttribute('aria-pressed', show);
    };
  });
  form.oninput = ({ target }) => {
    target.removeAttribute('aria-invalid');
    form.querySelector('#' + target.id + '-error').textContent = '';
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.ariaBusy === 'true') return;
    const inputs = [...form.querySelectorAll('.field input')];
    const values = Object.fromEntries(inputs.map(input => [input.name, input.type !== 'password' && input.name === 'username' ? tidy(input.value) : input.value.normalize('NFC')]));
    form.querySelectorAll('.wrong').forEach(p => { p.textContent = ''; });
    inputs.forEach(input => input.removeAttribute('aria-invalid'));
    form.ariaBusy = 'true';
    const button = form.querySelector('.action:not([type=button])');
    button.disabled = true;
    const wrong = await run(values);
    if (!form.isConnected) return;
    form.ariaBusy = 'false';
    button.disabled = false;
    if (!wrong) return;
    if (wrong.form) say.textContent = wrong.form;
    const bad = inputs.filter(input => wrong[input.name]);
    for (const input of bad) {
      input.setAttribute('aria-invalid', 'true');
      $('#' + input.id + '-error').textContent = wrong[input.name];
    }
    if (bad.length) bad[0].focus();
    else button.focus();
  };
}

// Zonder account: aanmaken of inloggen. done() volgt als de speler binnen is.
export function signForm(box, mode, done, focus) {
  const old = account(), making = mode === 'create' && !old, played = results('daily').length > 0;
  box.innerHTML = `<form class="join" novalidate>
    <h2>${making ? t('Maak een account', 'Create an account') : old ? t('Log opnieuw in', 'Log in again') : t('Inloggen', 'Log in')}</h2>
    ${old ? `<p>${t('Je bent uitgelogd. Je voortgang staat hier nog.', 'You were logged out. Your progress is still here.')}</p>` : ''}
    ${field('username', t('Naam', 'Name'), `autocomplete="username" autocapitalize="words" ${making ? 'maxlength="16"' : ''}`, old?.name)}
    ${secret('password', t('Wachtwoord', 'Password'), making ? 'new-password' : 'current-password')}
    <p>${making ? t('Iedereen kan je naam en score zien. We vragen geen e-mailadres, dus een vergeten wachtwoord kunnen we niet herstellen.',
      'Everyone can see your name and score. We don’t ask for an email address, so we can’t recover a lost password.')
      : played && !old ? t('De uitslagen in deze browser komen bij je account.', 'The results in this browser will be added to your account.') : ''}</p>
    <button class="action primary">${making ? t('Account maken', 'Create account') : t('Inloggen', 'Log in')}</button>
    <p class="wrong" data-form role="alert"></p>
    <button type="button" class="subtle" id="switch">${making ? t('Ik heb al een account', 'I already have an account')
      : old ? t(`Niet ${esc(old.name)}?`, `Not ${esc(old.name)}?`) : played ? t('Maak een account', 'Create an account') : ''}</button>
  </form>`;
  const form = box.querySelector('form'), other = $('#switch');
  if (!making && !old && !played) other.outerHTML = `<p>${t('Nog geen account?', 'No account yet?')} <a href="${href('', { daily:dateKey() })}">${t('Speel eerst een Daily', 'Play a Daily first')}</a></p>`;
  other.onclick = () => old ? startOver(old.name, done) : signForm(box, making ? 'login' : 'create', done, true);
  onSubmit(form, async ({ username, password }) => {
    if (making) {
      const wrong = { username:goodName(username) ? '' : shortName, password:badPassword(password, username) };
      if (wrong.username || wrong.password) return wrong;
    } else if (!username || !password) {
      return { username:username ? '' : t('Vul je naam in.', 'Enter your name.'), password:password ? '' : t('Vul je wachtwoord in.', 'Enter your password.') };
    }
    const status = await (making ? create : login)(username, password);
    if (status === 'ok') { done(); return null; }
    return ({
      name:{ username:otherName }, taken:{ username:taken },
      password:{ password:t('Kies een ander wachtwoord.', 'Choose a different password.') },
      play:{ form:t('Speel eerst een Daily.', 'Play a Daily first.') },
      player:{ form:t('Deze browser heeft al een account. Log daarmee in.', 'This browser already has an account. Log in instead.') },
      wrong:{ form:t('Naam of wachtwoord klopt niet.', 'Name or password is wrong.') },
      other:{ form:t(`In deze browser staat nog de voortgang van ${old?.name}.`, `This browser still has ${old?.name}’s progress.`) },
      busy:{ form:busy },
    })[status] ?? { form:later };
  });
  if (focus) form.elements.username.focus();
}

// Een venster met een vraag vooraf. run() geeft null als het gelukt is, anders de foutmelding(en).
function ask({ heading, text, button, danger, fields = '', run }) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'ask-title');
  dialog.innerHTML = `<form class="join" novalidate><h2 id="ask-title">${heading}</h2><p>${text}</p>${fields}
    <p class="wrong" data-form role="alert"></p>
    <div class="page-actions"><button type="button" class="action quiet" ${fields ? '' : 'autofocus'}>${t('Annuleren', 'Cancel')}</button>
    <button class="action ${danger ? 'remove' : 'primary'}">${button}</button></div></form>`;
  document.body.append(dialog);
  dialog.onclose = () => dialog.remove();
  dialog.querySelector('.quiet').onclick = () => dialog.close();
  onSubmit(dialog.querySelector('form'), async values => {
    const wrong = await run(values);
    if (!wrong) dialog.close();
    return wrong;
  });
  dialog.showModal();
}
const startOver = (name, done) => ask({
  heading:t(`Voortgang van ${esc(name)} weghalen?`, `Remove ${esc(name)}’s progress?`), danger:true, button:t('Weghalen', 'Remove'),
  text:t('Wat al in het account staat, blijft daar. Wat daarna in deze browser is gespeeld, ben je kwijt.',
    'Results already saved in the account stay there. Anything played in this browser since then is lost.'),
  run() { clearProgress(); done(); return null; },
});

// Je eigen cijfers naast het formulier of de instellingen van je account.
function mine() {
  const data = results('daily'), { current, best } = dailyStreak();
  if (!data.length) return '';
  const average = Math.round(data.reduce((sum, r) => sum + r.score, 0) / data.length);
  return `<dl class="figures">${[[t('Gespeeld', 'Played'), data.length], [t('Gemiddeld', 'Average'), average], [t('Op rij', 'Day streak'), current], [t('Langste reeks', 'Best streak'), best]]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

export function showAccount(focus) {
  const page = setupPage('account'), again = () => showAccount(true);
  const start = () => { const h1 = page.querySelector('h1'); h1.tabIndex = -1; h1.focus({ preventScroll:true }); };
  if (!loggedIn()) {
    page.innerHTML = title(names.account) + `<div class="sides"><div id="sign"></div>
      <section class="panel"><h2>${t('Met een account', 'With an account')}</h2>
        <ul class="plain">
          <li>${t('Je naam staat op de ranglijst.', 'Your name appears on the leaderboard.')}</li>
          <li>${t('Je uitslagen en reeks staan op al je apparaten.', 'Your results and streak are on all your devices.')}</li>
          ${results('daily').length ? '' : `<li>${t('Je hebt geen e-mailadres nodig.', 'You don’t need an email address.')}</li>`}
        </ul>
        ${mine() && `<h3>${t('Je uitslagen tot nu toe', 'Your results so far')}</h3>${mine()}`}</section></div>`;
    signForm($('#sign'), results('daily').length ? 'create' : 'login', again);
    if (focus) start();
    return;
  }
  const { name, picture = null } = account(), choices = myPortraits();
  page.innerHTML = title(names.account) + `<div class="sides"><div><div class="preferences">
      <details class="change"><summary><span>${t('Beeld', 'Picture')}</span>${face(name, picture)}${icon('pen')}</summary>
        <div class="faces" role="group" aria-label="${t('Beeld', 'Picture')}">${[null, ...choices].map(p => `<button value="${p?.id ?? ''}" aria-pressed="${(p?.id ?? null) === picture}"
          aria-label="${p ? esc(p.items[covers[p.id]].name) : t('Eerste letter', 'First letter')}">${face(name, p?.id)}</button>`).join('')}</div>
        <p>${choices.length ? t('Beelden van de Daily’s die je hebt gespeeld. Iedereen ziet jouw keuze op de ranglijst.', 'From the Dailies you’ve finished. Everyone can see your choice on the leaderboard.')
          : t('Speel een Daily. Vanaf de dag erna kun je het beeld ervan kiezen.', 'Finish a Daily, and from the next day you can use its picture.')}</p>
        <p class="wrong" role="alert"></p></details>
      <details class="change"><summary><span>${t('Naam', 'Name')}</span><b>${esc(name)}</b>${icon('pen')}</summary>
        <form class="join" novalidate>${field('username', t('Nieuwe naam', 'New name'), 'autocomplete="username" autocapitalize="words" maxlength="16"', name)}
          <p class="wrong" data-form role="alert"></p><button class="action primary">${t('Opslaan', 'Save')}</button></form></details>
      <details class="change"><summary><span>${t('Wachtwoord', 'Password')}</span>${icon('pen')}</summary>
        <form class="join" novalidate><input name="account" value="${esc(name)}" autocomplete="username" hidden>
          ${secret('old', t('Huidig wachtwoord', 'Current password'), 'current-password')}${secret('fresh', t('Nieuw wachtwoord', 'New password'), 'new-password')}
          <p>${t('Je wordt op andere apparaten uitgelogd.', 'You will be logged out on other devices.')}</p>
          <p class="wrong" data-form role="alert"></p><button class="action primary">${t('Wijzigen', 'Change password')}</button></form></details>
    </div>
    <p role="status" id="saved"></p>
    <div class="page-actions leave"><button class="action quiet" id="log-out">${t('Uitloggen', 'Log out')}</button>
      <button class="subtle danger" id="delete-account">${t('Account verwijderen', 'Delete account')}</button></div></div>
    <section class="panel"><h2 class="who">${face(name, picture)}<span>${esc(name)}</span></h2>${mine() || `<p>${t('Nog geen uitslagen.', 'No results yet.')}</p>`}</section></div>`;
  const [nameForm, passwordForm] = page.querySelectorAll('form');
  // Een verlopen sessie: opnieuw inloggen.
  const known = status => status === 'expired' ? (again(), null) : { form:status === 'busy' ? busy : later };
  const faces = page.querySelector('.faces');
  let latest = 0, saving = Promise.resolve();
  faces.onclick = async ({ target }) => {
    const button = target.closest('button'), id = Number(button?.value) || null, nr = ++latest;
    if (!button) return;
    const show = id => {
      document.querySelectorAll('.tool.account .face, .who .face, .change summary .face').forEach(el => { el.outerHTML = face(name, id); });
      faces.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (Number(b.value) || null) === id));
    };
    const say = faces.parentElement.querySelector('.wrong');
    say.textContent = $('#saved').textContent = '';
    show(id);
    // Na elkaar opslaan, zodat de laatste keuze blijft staan.
    const status = await (saving = saving.then(() => nr === latest ? choosePicture(id) : null));
    if (nr !== latest || !faces.isConnected) return;
    if (status === 'ok') return void ($('#saved').textContent = t('Opgeslagen', 'Saved'));
    if (status === 'expired') return again();
    show(account()?.picture ?? null);
    say.textContent = later;
  };
  onSubmit(nameForm, async ({ username }) => {
    if (!goodName(username)) return { username:shortName };
    const status = await rename(username);
    if (status === 'ok') { again(); $('#saved').textContent = t('Opgeslagen', 'Saved'); return null; }
    return status === 'taken' ? { username:taken } : status === 'name' ? { username:otherName } : known(status);
  });
  onSubmit(passwordForm, async ({ old, fresh }) => {
    const bad = badPassword(fresh, name);
    if (!old || bad) return { old:old ? '' : t('Vul je wachtwoord in.', 'Enter your password.'), fresh:bad };
    const status = await changePassword(old, fresh);
    if (status === 'ok') { again(); $('#saved').textContent = t('Wachtwoord gewijzigd', 'Password changed'); return null; }
    return status === 'wrong' ? { old:wrongPassword } : status === 'password' ? { fresh:t('Kies een ander wachtwoord.', 'Choose a different password.') } : known(status);
  });
  $('#log-out').onclick = () => ask({
    heading:t('Uitloggen?', 'Log out?'), button:t('Uitloggen', 'Log out'),
    text:t('Je voortgang blijft in je account en verdwijnt uit deze browser.', 'Your progress stays in your account and is removed from this browser.'),
    async run() {
      const status = await logout();
      if (['ok', 'expired'].includes(status)) { again(); return null; }
      return { form:t('Je voortgang kon niet worden opgeslagen, dus je bent nog ingelogd. Probeer het later opnieuw.',
        'We could not save your progress, so you are still logged in. Please try again later.') };
    },
  });
  $('#delete-account').onclick = () => ask({
    heading:t('Account verwijderen?', 'Delete your account?'), danger:true, button:t('Verwijderen', 'Delete'),
    text:t('Je naam, wachtwoord, uitslagen en reeks gaan weg, hier en op onze server. Dit kun je niet terugdraaien.',
      'This deletes your name, password, results and streak, here and on our server. You can’t undo this.'),
    fields:secret('password', t('Wachtwoord', 'Password'), 'current-password'),
    async run({ password }) {
      if (!password) return { password:t('Vul je wachtwoord in.', 'Enter your password.') };
      const status = await remove(password);
      if (status === 'ok') { again(); return null; }
      return status === 'wrong' ? { password:wrongPassword } : known(status);
    },
  });
  if (focus) start();
}
