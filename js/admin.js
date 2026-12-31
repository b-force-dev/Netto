// Admin van Netto: inloggen (in twee stappen), wachtwoord herstellen, berichten aan spelers en de cijfers.
// De echte controle zit in de database: elke functie vraagt daar public.is_admin().
(() => {
  // In een frame van een andere site kan iemand je laten klikken op iets wat je niet ziet.
  if (window.top !== window.self) return;
  const url = 'https://bqatnnouxkjdzvvhqbly.supabase.co';
  // Openbare sleutel voor de browser; dezelfde als in site/live.js.
  const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJxYXRubm91eGtqZHp2dmhxYmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4MzMwMDAsImV4cCI6MjEwMzQwOTAwMH0.KtjxuC3gyixJjQqKpwPd1b7wzg0VPbm-_EgeUc9iZAI';
  const $ = id => document.getElementById(id);
  const forms = ['loginForm', 'forgotForm', 'codeForm', 'passwordForm'];

  function say(id, text = '', error = false) {
    $(id).textContent = text;
    $(id).classList.toggle('error', error);
  }
  function showForm(name, text, error) {
    $('authView').hidden = false;
    $('dashboardView').hidden = true;
    for (const form of forms) {
      $(form).hidden = form !== name;
      if (form !== name) $(form).reset();
    }
    say('authMessage', text, error);
    say('securityMessage');
    $(name).querySelector('input:not([hidden])').focus();
  }
  if (!window.supabase) {
    showForm('loginForm', 'Inloggen lukt nu niet: een onderdeel is niet geladen. Ververs de pagina.', true);
    return;
  }

  // Vastleggen vóór createClient: Supabase haalt deze gegevens zelf uit het adres.
  const link = new URLSearchParams(location.hash.slice(1));
  let recovery = link.get('type') === 'recovery' && link.has('access_token');
  const expired = link.has('error_code');
  if (expired) history.replaceState(null, '', location.pathname + location.search);
  const { auth, ...client } = (c => ({ auth:c.auth, from:c.from.bind(c), rpc:c.rpc.bind(c) }))(window.supabase.createClient(url, key));

  const messages = {
    invalid_credentials: 'E-mailadres of wachtwoord klopt niet.',
    over_email_send_rate_limit: 'Er zijn net al mails verstuurd. Probeer het over een uur opnieuw.',
    over_request_rate_limit: 'Te vaak geprobeerd. Wacht een paar minuten.',
    mfa_verification_failed: 'Deze code klopt niet. Probeer de nieuwste code.',
    mfa_challenge_expired: 'Deze code is verlopen. Probeer de nieuwste code.',
    same_password: 'Dit is je huidige wachtwoord. Kies een ander.',
    weak_password: 'Dit wachtwoord is te zwak of ooit gelekt. Kies een ander.',
  };
  const explain = error => messages[error.code] || error.message;
  async function ask(promise) {
    const { data, error } = await promise;
    if (error) throw error;
    return data;
  }
  // Eén keer tegelijk, en elke fout komt onder het formulier te staan.
  function handle(id, event, place, work) {
    $(id).addEventListener(event, async e => {
      e.preventDefault();
      const button = e.submitter || e.currentTarget;
      if (button.disabled) return;
      button.disabled = true;
      say(place);
      try { await work(); }
      catch (error) { say(place, explain(error), true); }
      finally { button.disabled = false; }
    });
  }
  const digits = id => $(id).value.replace(/\D/g, '');

  // Staat inloggen in twee stappen aan en is de code nog niet ingevuld?
  const factors = async () => (await ask(auth.mfa.listFactors())).totp;
  async function needsCode() {
    if (!(await factors()).length) return false;
    return (await ask(auth.mfa.getAuthenticatorAssuranceLevel())).currentLevel !== 'aal2';
  }
  let afterCode;
  async function withCode(next) {
    if (!await needsCode()) return next();
    afterCode = next;
    showForm('codeForm');
  }

  async function leave(text = '', error = false) {
    // Zonder verbinding blijft de sessie anders gewoon staan; wis haar dan in elk geval hier.
    if ((await auth.signOut()).error) await auth.signOut({ scope:'local' });
    recovery = false;
    showForm('loginForm', text, error);
  }
  async function dashboard() {
    const { user } = await ask(auth.getUser());
    const row = await ask(client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle());
    if (!row) return leave('Dit account is geen admin.', true);
    $('authView').hidden = true;
    $('dashboardView').hidden = false;
    $('identity').textContent = user.email;
    $('twoStepForm').hidden = true;
    const on = (await factors()).length > 0;
    $('twoStepStart').hidden = on;
    $('twoStepState').textContent = on ? 'Inloggen in twee stappen staat aan.'
      : 'Inloggen in twee stappen staat nog uit. Zet het aan, dan is alleen je wachtwoord niet genoeg om binnen te komen.';
    window.NettoUsageAdmin.load(client);
    window.NettoMessagesAdmin.load(client);
  }

  handle('loginForm', 'submit', 'authMessage', async () => {
    await ask(auth.signInWithPassword({ email:$('email').value.trim(), password:$('password').value }));
    $('password').value = '';
    await withCode(dashboard);
  });
  handle('codeForm', 'submit', 'authMessage', async () => {
    const [factor] = await factors();
    await ask(auth.mfa.challengeAndVerify({ factorId:factor.id, code:digits('code') }));
    await afterCode();
  });
  $('forgotButton').onclick = () => {
    const email = $('email').value;
    showForm('forgotForm');
    $('resetEmail').value = email;
  };
  handle('forgotForm', 'submit', 'authMessage', async () => {
    await ask(auth.resetPasswordForEmail($('resetEmail').value.trim(), { redirectTo:new URL('admin.html', document.baseURI).href }));
    say('authMessage', 'Als dit adres bij een account hoort, komt de mail binnen een paar minuten. Kijk ook bij je spam.');
  });

  // Hetzelfde formulier voor de link uit de mail en voor de knop in het dashboard.
  function passwordForm() {
    showForm('passwordForm');
    $('currentRow').hidden = $('cancelPassword').hidden = recovery;
    $('currentPassword').required = !recovery;
    $(recovery ? 'newPassword' : 'currentPassword').focus();
  }
  $('changePassword').onclick = passwordForm;
  handle('cancelPassword', 'click', 'authMessage', dashboard);
  async function savePassword(password) {
    try { await ask(auth.updateUser({ password })); }
    // Na de code staat het codescherm er nog: terug naar het formulier, met de melding erbij.
    catch (error) { passwordForm(); throw error; }
    // signOut werkt op alle apparaten: wie het oude wachtwoord had, is er dan ook uit.
    await leave('Je wachtwoord is gewijzigd. Log opnieuw in.');
  }
  handle('passwordForm', 'submit', 'authMessage', async () => {
    const password = $('newPassword').value;
    if (password !== $('confirmPassword').value) throw new Error('De wachtwoorden zijn niet gelijk.');
    if (!recovery) {
      const { user } = await ask(auth.getUser());
      try { await ask(auth.signInWithPassword({ email:user.email, password:$('currentPassword').value })); }
      catch (error) { throw error.code === 'invalid_credentials' ? new Error('Je huidige wachtwoord klopt niet.') : error; }
    }
    await withCode(() => savePassword(password));
  });

  let newFactor;
  handle('twoStepStart', 'click', 'securityMessage', async () => {
    // Een eerdere poging die niet is afgemaakt, zit anders in de weg.
    for (const factor of (await ask(auth.mfa.listFactors())).all) {
      if (factor.status !== 'verified') await ask(auth.mfa.unenroll({ factorId:factor.id }));
    }
    newFactor = await ask(auth.mfa.enroll({ factorType:'totp', friendlyName:'Netto Admin' }));
    $('qr').src = newFactor.totp.qr_code;
    $('secret').textContent = newFactor.totp.secret;
    $('twoStepStart').hidden = true;
    $('twoStepForm').hidden = false;
    $('firstCode').focus();
  });
  handle('twoStepForm', 'submit', 'securityMessage', async () => {
    await ask(auth.mfa.challengeAndVerify({ factorId:newFactor.id, code:digits('firstCode') }));
    $('twoStepForm').reset();
    $('qr').removeAttribute('src');
    $('secret').textContent = '';
    await dashboard();
    say('securityMessage', 'Gelukt. Vanaf nu heb je bij het inloggen ook een code nodig.');
  });

  for (const button of document.querySelectorAll('[data-logout]')) button.onclick = () => leave('Je bent uitgelogd.');
  document.querySelector('[data-back]').onclick = () => showForm('loginForm');

  (async () => {
    const { session } = await ask(auth.getSession());
    if (session) return withCode(recovery ? passwordForm : dashboard);
    if (recovery || expired) showForm('forgotForm', 'Deze link is verlopen of al gebruikt. Vraag een nieuwe mail aan.', true);
    else showForm('loginForm');
  })().catch(error => showForm('loginForm', explain(error), true));
})();
