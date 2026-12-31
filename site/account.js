// Account, in het zwevende paneel. Het formulier om een account te maken of in te loggen staat ook op de ranglijst.
import { $, names, esc, href, icon, renewTools } from './ui.js';
import { t } from './taal.js';
import { dateKey } from './rules.js';
import { clearProgress, dailyStreak, results } from './store.js';
import { covers, face, myPortraits } from './catalog.js';
import { begin, changed, close, isOpen, open, up, view } from './float.js';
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

// Wat er al getypt was, voor als het paneel tussendoor dichtgaat. Een wachtwoord bewaren we nooit.
const typed = {};
let resume = null; // het scherm waar iemand halverwege was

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
    if (target.name === 'username') typed[form.dataset.keep] = target.value;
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

// Zonder account: aanmaken of inloggen. done() volgt als de speler binnen is. In het paneel kies je bovenin met twee tabs.
export function signForm(box, mode, done, focus, tabs) {
  const old = account(), making = mode === 'create' && !old, played = results('daily').length > 0;
  const choice = tabs && !old ? `<div class="tabs">${[['login', t('Inloggen', 'Log in')], ['create', t('Account maken', 'Create account')]].map(([id, label]) =>
    `<button type="button" data-mode="${id}" aria-pressed="${(id === 'create') === making}">${label}</button>`).join('')}</div>` : '';
  const why = choice && making ? `<p class="lead-in why">${t('Je naam komt op de ranglijst en je uitslagen staan op al je apparaten.', 'Your name appears on the leaderboard, and your results are on all your devices.')}</p>` : '';
  const pick = () => box.querySelectorAll('.tabs button').forEach(button => {
    button.onclick = () => {
      const had = box.querySelector('[name=password]')?.value;
      signForm(box, typed.mode = button.dataset.mode, done, false, tabs);
      const secret = box.querySelector('[name=password]');
      if (secret && had) secret.value = had;
      box.querySelector('[aria-pressed=true]').focus({ preventScroll:true });
    };
  });
  // Een account hoort bij een speler, dus eerst een Daily.
  if (choice && making && !played) {
    const play = document.querySelector('#content .play')?.getAttribute('href') || href('', { daily:dateKey() });
    box.innerHTML = choice + `<div class="join">${why}<p>${t('Speel eerst een Daily. Daarna kun je een account maken.', 'Play a Daily first. Then you can create an account.')}</p>
      ${document.body.classList.contains('playing') ? '' : `<a class="action primary" href="${play}">${t('Speel de Daily', 'Play the Daily')}</a>`}</div>`;
    return pick();
  }
  box.innerHTML = choice + `<form class="join" method="post" novalidate data-keep="sign">
    ${why}${tabs ? '' : `<h2>${making ? t('Maak een account', 'Create an account') : old ? t('Log opnieuw in', 'Log in again') : t('Inloggen', 'Log in')}</h2>`}
    ${old ? `<p>${t('Je bent uitgelogd. Je voortgang staat hier nog.', 'You were logged out. Your progress is still here.')}</p>` : ''}
    ${field('username', t('Naam', 'Name'), `autocomplete="username" autocapitalize="words" ${making ? 'maxlength="16"' : ''}`, typed.sign ?? old?.name)}
    ${secret('password', t('Wachtwoord', 'Password'), making ? 'new-password' : 'current-password')}
    <p>${making ? t('Iedereen kan je naam en score zien. We vragen geen e-mailadres, dus een vergeten wachtwoord kunnen we niet herstellen.',
      'Everyone can see your name and score. We don’t ask for an email address, so we can’t recover a lost password.')
      : played && !old ? t('De uitslagen in deze browser komen bij je account.', 'The results in this browser will be added to your account.') : ''}</p>
    <button class="action primary">${making ? t('Account maken', 'Create account') : t('Inloggen', 'Log in')}</button>
    <p class="wrong" data-form role="alert"></p>
    ${choice ? '' : `<button type="button" class="subtle" data-switch>${making ? t('Ik heb al een account', 'I already have an account')
      : old ? t(`Niet ${esc(old.name)}?`, `Not ${esc(old.name)}?`) : played ? t('Maak een account', 'Create an account') : ''}</button>`}
  </form>`;
  pick();
  const form = box.querySelector('form'), other = box.querySelector('[data-switch]');
  if (other && !making && !old && !played) other.outerHTML = `<p>${t('Nog geen account?', 'No account yet?')} <a href="${href('', { daily:dateKey() })}">${t('Speel eerst een Daily', 'Play a Daily first')}</a></p>`;
  if (other) other.onclick = () => old ? startOver(other, old.name, done) : signForm(box, making ? 'login' : 'create', done, true);
  onSubmit(form, async ({ username, password }) => {
    if (making) {
      const wrong = { username:goodName(username) ? '' : shortName, password:badPassword(password, username) };
      if (wrong.username || wrong.password) return wrong;
    } else if (!username || !password) {
      return { username:username ? '' : t('Vul je naam in.', 'Enter your name.'), password:password ? '' : t('Vul je wachtwoord in.', 'Enter your password.') };
    }
    const status = await (making ? create : login)(username, password);
    if (status === 'ok') { delete typed.sign; delete typed.mode; done(); return null; }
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

// Een vraag vooraf, in het paneel. run() geeft null als het gelukt is, anders de foutmelding(en).
export function ask({ heading, text, button, danger, fields = '', run, back }) {
  const body = view(heading, `<form class="join" method="post" novalidate><p class="lead-in">${text}</p>${fields}
    <p class="wrong" data-form role="alert"></p>
    <div class="page-actions"><button type="button" class="action quiet">${t('Annuleren', 'Cancel')}</button>
    <button class="action ${danger ? 'remove' : 'primary'}">${button}</button></div></form>`, { focus:fields ? 'input' : '.quiet' });
  body.querySelector('.quiet').onclick = () => back();
  onSubmit(body.querySelector('form'), run);
}
// Vanaf de ranglijst gaat het paneel hiervoor even open, en daarna weer dicht.
function startOver(from, name, done) {
  const had = isOpen() && from.closest('#float');
  open('account', from, () => ask({
    heading:t(`Voortgang van ${name} weghalen?`, `Remove ${name}’s progress?`), danger:true, button:t('Weghalen', 'Remove'),
    text:t('Wat al in het account staat, blijft daar. Wat daarna in deze browser is gespeeld, ben je kwijt.',
      'Results already saved in the account stay there. Anything played in this browser since then is lost.'),
    back:had ? main : close,
    run() { clearProgress(); delete typed.sign; done(); if (!had) close(); return null; },
  }));
}

// Je eigen cijfers onder je naam.
function mine() {
  const data = results('daily'), { current, best } = dailyStreak();
  if (!data.length) return '';
  const average = Math.round(data.reduce((sum, r) => sum + r.score, 0) / data.length);
  return `<dl class="figures">${[[t('Gespeeld', 'Played'), data.length], [t('Gemiddeld', 'Average'), average], [t('Op rij', 'Day streak'), current], [t('Langste reeks', 'Best streak'), best]]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

const saved = t('Opgeslagen', 'Saved');
// Ingelogd, uitgelogd of iets gewijzigd: ook de pagina achter het paneel klopt meteen. Is het paneel intussen dicht, dan blijft het dicht.
function news(message) {
  resume = null;
  renewTools();
  changed('account');
  if (isOpen()) main(message);
}
const back = () => { resume = null; delete typed.rename; main(); };
// Een verlopen sessie: opnieuw inloggen.
const known = status => status === 'expired' ? (news(), null) : { form:status === 'busy' ? busy : later };

function main(message = '') {
  const status = `<p role="status" class="saved">${typeof message === 'string' ? message : ''}</p>`;
  if (!loggedIn()) {
    const old = account(), played = results('daily').length > 0;
    resume = null;
    const body = view(old ? t('Log opnieuw in', 'Log in again') : names.account, `${status}<div class="sign"></div>`, { back:up() });
    signForm(body.querySelector('.sign'), typed.mode ?? (played ? 'create' : 'login'), () => news(), false, true);
    return begin(body.querySelector('input') ?? undefined);
  }
  const { name, picture = null } = account();
  const row = (id, label) => `<button type="button" class="row" data-go="${id}">${label}${icon('next')}</button>`;
  const body = view(names.account, `<p class="who">${face(name, picture)}<b>${esc(name)}</b></p>
    ${mine() || `<p class="lead-in">${t('Nog geen uitslagen.', 'No results yet.')}</p>`}
    <div class="rows">${row('picture', t('Beeld wijzigen', 'Change picture'))}${row('name', t('Naam wijzigen', 'Change name'))}${row('password', t('Wachtwoord wijzigen', 'Change password'))}</div>
    ${status}
    <div class="page-actions leave"><button type="button" class="action quiet" data-go="leave">${t('Uitloggen', 'Log out')}</button>
      <button type="button" class="subtle danger" data-go="remove">${t('Account verwijderen', 'Delete account')}</button></div>`, { back:up() });
  const go = { picture:portrait, name:naming, password:secrets, leave, remove:leaveForGood };
  body.onclick = ({ target }) => go[target.closest('[data-go]')?.dataset.go]?.();
}

function portrait() {
  const { name, picture = null } = account(), choices = myPortraits();
  const body = view(t('Beeld wijzigen', 'Change picture'), `
    <div class="faces" role="group" aria-label="${t('Beeld', 'Picture')}">${[null, ...choices].map(p => `<button type="button" value="${p?.id ?? ''}" aria-pressed="${(p?.id ?? null) === picture}"
      aria-label="${p ? esc(p.items[covers[p.id]].name) : t('Eerste letter', 'First letter')}">${face(name, p?.id)}</button>`).join('')}</div>
    <p>${choices.length ? t('Beelden van de Daily’s die je hebt gespeeld. Iedereen ziet jouw keuze op de ranglijst.', 'From the Dailies you’ve finished. Everyone can see your choice on the leaderboard.')
      : t('Speel een Daily. Vanaf de dag erna kun je het beeld ervan kiezen.', 'Finish a Daily, and from the next day you can use its picture.')}</p>
    <p class="wrong" role="alert"></p><p role="status" class="saved"></p>`, { back });
  const faces = body.querySelector('.faces'), say = body.querySelector('.wrong'), done = body.querySelector('.saved');
  let latest = 0, saving = Promise.resolve();
  faces.onclick = async ({ target }) => {
    const button = target.closest('button'), id = Number(button?.value) || null, nr = ++latest;
    if (!button) return;
    const show = id => {
      document.querySelectorAll('.tool.account .face').forEach(el => { el.outerHTML = face(name, id); });
      faces.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (Number(b.value) || null) === id));
    };
    say.textContent = done.textContent = '';
    show(id);
    // Na elkaar opslaan, zodat de laatste keuze blijft staan.
    const status = await (saving = saving.then(() => nr === latest ? choosePicture(id) : null));
    if (nr !== latest) return;
    if (status === 'expired') return news();
    if (status !== 'ok') { show(account()?.picture ?? null); say.textContent = later; return; }
    done.textContent = saved;
    changed('account');
  };
}
function naming() {
  const { name } = account();
  const body = view(t('Naam wijzigen', 'Change name'), `<form class="join" method="post" novalidate data-keep="rename">
    ${field('username', t('Nieuwe naam', 'New name'), 'autocomplete="username" autocapitalize="words" maxlength="16"', typed.rename ?? name)}
    <p class="wrong" data-form role="alert"></p><button class="action primary">${t('Opslaan', 'Save')}</button></form>`, { back, focus:'input' });
  resume = naming;
  onSubmit(body.querySelector('form'), async ({ username }) => {
    if (!goodName(username)) return { username:shortName };
    const status = await rename(username);
    if (status === 'ok') { delete typed.rename; news(saved); return null; }
    return status === 'taken' ? { username:taken } : status === 'name' ? { username:otherName } : known(status);
  });
}
function secrets() {
  const { name } = account();
  const body = view(t('Wachtwoord wijzigen', 'Change password'), `<form class="join" method="post" novalidate><input name="account" value="${esc(name)}" autocomplete="username" hidden>
    ${secret('old', t('Huidig wachtwoord', 'Current password'), 'current-password')}${secret('fresh', t('Nieuw wachtwoord', 'New password'), 'new-password')}
    <p>${t('Je wordt op andere apparaten uitgelogd.', 'You will be logged out on other devices.')}</p>
    <p class="wrong" data-form role="alert"></p><button class="action primary">${t('Wijzigen', 'Change password')}</button></form>`, { back, focus:'.field input' });
  onSubmit(body.querySelector('form'), async ({ old, fresh }) => {
    const bad = badPassword(fresh, name);
    if (!old || bad) return { old:old ? '' : t('Vul je wachtwoord in.', 'Enter your password.'), fresh:bad };
    const status = await changePassword(old, fresh);
    if (status === 'ok') { news(t('Wachtwoord gewijzigd', 'Password changed')); return null; }
    return status === 'wrong' ? { old:wrongPassword } : status === 'password' ? { fresh:t('Kies een ander wachtwoord.', 'Choose a different password.') } : known(status);
  });
}
const leave = () => ask({
  heading:t('Uitloggen?', 'Log out?'), button:t('Uitloggen', 'Log out'), back,
  text:t('Je voortgang blijft in je account en verdwijnt uit deze browser.', 'Your progress stays in your account and is removed from this browser.'),
  async run() {
    const status = await logout();
    if (['ok', 'expired'].includes(status)) { news(status === 'ok' ? t('Je bent uitgelogd.', 'You’re logged out.') : ''); return null; }
    return { form:t('Je voortgang kon niet worden opgeslagen, dus je bent nog ingelogd. Probeer het later opnieuw.',
      'We could not save your progress, so you are still logged in. Please try again later.') };
  },
});
const leaveForGood = () => ask({
  heading:t('Account verwijderen?', 'Delete your account?'), danger:true, button:t('Verwijderen', 'Delete'), back,
  text:t('Je naam, wachtwoord, uitslagen en reeks gaan weg, hier en op onze server. Dit kun je niet terugdraaien.',
    'This deletes your name, password, results and streak, here and on our server. You can’t undo this.'),
  fields:secret('password', t('Wachtwoord', 'Password'), 'current-password'),
  async run({ password }) {
    if (!password) return { password:t('Vul je wachtwoord in.', 'Enter your password.') };
    const status = await remove(password);
    if (status === 'ok') { news(t('Je account is verwijderd.', 'Your account is deleted.')); return null; }
    return status === 'wrong' ? { password:wrongPassword } : known(status);
  },
});

export const show = () => loggedIn() && resume && typed.rename != null ? resume() : main();
