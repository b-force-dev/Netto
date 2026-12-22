// Netto frontend module.
// Loaded as a classic script so the existing shared global scope stays intact.

// ===== VRAAG INSTUREN — eigen vraag óf puzzel opsturen voor review =====
  let submitMode = 'vraag';

  function openSubmitQuestion() {
    closeMenu();
    // Voorkom dat een gast eerst een heel formulier invult voordat inloggen nodig blijkt.
    if (!currentUser) { openAuthModal(); return; }
    showScreen('submit');
    document.getElementById('submitScreen').classList.add('active');
    switchSubmitMode(submitMode);
    const un = document.getElementById('subUsername');
    if (un && currentUser) un.placeholder = currentUser.username || 'bijv. Berend';
    updateSubmitPreview();
    checkSubmissionNotifications();
  }

  function closeSubmitQuestion() {
    document.getElementById('submitScreen').classList.remove('active');
    showScreen('home');
  }

  function switchSubmitMode(mode) {
    submitMode = mode === 'puzzel' ? 'puzzel' : 'vraag';
    const isPuzzel = submitMode === 'puzzel';
    document.getElementById('submitTabVraag').classList.toggle('is-active', !isPuzzel);
    document.getElementById('submitTabPuzzel').classList.toggle('is-active', isPuzzel);
    document.querySelectorAll('#submitPuzzelGrid [data-puzzel-only]').forEach(el => { el.style.display = isPuzzel ? '' : 'none'; });
    document.getElementById('submitPuzzelExtra').style.display = isPuzzel ? '' : 'none';
    document.getElementById('subA1').placeholder = isPuzzel ? 'Antwoord' : 'Antwoord (mag leeg)';
    document.getElementById('submitModeHint').textContent = isPuzzel
      ? 'Maak drie vragen waarvan de antwoorden samen een kloppende formule vormen: A ×/÷/+/− B = C.'
      : 'Stuur één heldere vraag in. Weet je het antwoord niet zeker? Laat het leeg en voeg je bron of context toe.';
    updateSubmitPreview();
  }

  function submitNumber(value) {
    const v = parseFormattedNumber(String(value || '').trim());
    return Number.isFinite(v) && v > 0 ? v : null;
  }

  function updateSubmitPreview() {
    const preview = document.getElementById('submitPreview');
    if (!preview) return;
    const q1 = document.getElementById('subQ1').value.trim();
    const isPuzzel = submitMode === 'puzzel';
    const q2 = document.getElementById('subQ2').value.trim();
    const q3 = document.getElementById('subQ3').value.trim();
    const a1 = submitNumber(document.getElementById('subA1').value);
    const a2 = submitNumber(document.getElementById('subA2').value);
    const a3 = submitNumber(document.getElementById('subA3').value);
    const op = document.getElementById('subOperator').value;
    document.getElementById('subOperatorBadge').textContent = op;
    if (!q1) {
      preview.textContent = isPuzzel ? 'Begin bij vraag 1 om je puzzel te zien.' : 'Je voorbeeld verschijnt zodra je een vraag invult.';
      preview.className = 'submit-preview';
      return;
    }
    if (!isPuzzel) {
      const known = a1 !== null;
      preview.innerHTML = `<span class="submit-preview-calc">${escapeHtml(q1)}</span>` +
        (known
          ? `<span class="submit-preview-ok">✓ Antwoord: ${fmt(a1)}</span>`
          : '<span class="submit-preview-ok">Antwoord controleren we tijdens de review</span>');
      preview.className = 'submit-preview is-ok';
      return;
    }
    if (!q2 || !q3 || a1 === null || a2 === null || a3 === null) {
      preview.textContent = 'Vul alle drie de vragen en antwoorden in om je som te zien.';
      preview.className = 'submit-preview';
      return;
    }
    const expected = op === '×' ? a1 * a2 : op === '÷' ? a1 / a2 : op === '+' ? a1 + a2 : a1 - a2;
    const exact = Number.isInteger(expected) && Math.abs(expected - a3) < 1e-9;
    preview.innerHTML = `<span class="submit-preview-calc">${fmt(a1)} ${op} ${fmt(a2)} = ${fmt(a3)}</span>` +
      (exact
        ? '<span class="submit-preview-ok">✓ De berekening klopt</span>'
        : `<span class="submit-preview-bad">✗ Klopt niet: ${fmt(a1)} ${op} ${fmt(a2)} = ${fmt(expected)}</span>`);
    preview.className = 'submit-preview ' + (exact ? 'is-ok' : 'is-bad');
  }

  // Meldingen: is een eerdere inzending geaccepteerd/geweigerd? Dan toast.
  // Realtime is de hoofdroute: keurt een admin goed terwijl de speler al is
  // ingelogd, dan komt de rij meteen binnen zonder verversen. De poll (60 s) en
  // de check bij terugkeer naar het tabblad zijn het vangnet voor als Realtime
  // voor deze tabel niet aanstaat. `read` blijft de bron van waarheid, zodat
  // dezelfde rij nooit twee keer als toast verschijnt.
  let submissionNotificationsRunning = false;
  let submissionNotificationsAgain = false;
  let submissionNotificationsUserId = null;
  let submissionNotificationsChannel = null;
  let submissionNotificationsPollTimer = null;
  let submissionNotificationsAuthBound = false;
  let submissionNotificationsVisibilityBound = false;
  let submissionNotificationsGeneration = 0;
  const submissionNotificationsSeen = new Set();

  function submissionNotificationText(notification) {
    const english = window.NettoI18n?.locale() !== 'nl';
    const message = String(notification.message || '').trim();
    const details = message.match(/^Je (vraag|puzzel) "([\s\S]*)" is (geaccepteerd|deze keer niet geaccepteerd)\./i);
    if (details) {
      const item = details[1].toLowerCase() === 'puzzel' ? (english ? 'puzzle' : 'puzzel') : (english ? 'question' : 'vraag');
      const accepted = details[3].toLowerCase() === 'geaccepteerd';
      if (english) return `Your ${item} “${details[2]}” was ${accepted ? 'accepted' : 'not accepted this time'}. ${accepted ? 'It may appear in a future Daily or puzzle.' : 'Thanks for your submission. You can send another one any time.'}`;
      return message.replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
    }
    if (notification.type === 'submission_accepted') return english ? 'Your submission was accepted.' : (message || 'Je inzending is geaccepteerd.');
    if (notification.type === 'submission_denied') return english ? 'Your submission was reviewed.' : (message || 'Je inzending is beoordeeld.');
    return message || (english ? 'You have a new notification.' : 'Je hebt een nieuwe melding.');
  }

  async function loadUserNotifications() {
    const list = document.getElementById('profileNotificationsList');
    const status = document.getElementById('profileNotificationsStatus');
    if (!list || !status) return;
    const userId = currentUser?.id;
    if (!supabaseClient || !userId) {
      list.replaceChildren();
      status.textContent = statsCopy('Log in om je meldingen te bekijken.', 'Sign in to view your notifications.');
      return;
    }
    const generation = submissionNotificationsGeneration;
    status.textContent = statsCopy('Meldingen laden…', 'Loading notifications…');
    const { data, error } = await supabaseClient.from('user_notifications')
      .select('id, type, message, created_at, read')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
    if (generation !== submissionNotificationsGeneration || currentUser?.id !== userId) return;
    if (error) {
      status.textContent = statsCopy('Meldingen konden niet worden geladen.', 'Notifications could not be loaded.');
      list.replaceChildren();
      return;
    }
    list.innerHTML = (data || []).map(item => {
      const date = item.created_at ? new Date(item.created_at).toLocaleString(window.NettoI18n?.locale() === 'nl' ? 'nl-NL' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '';
      return `<li class="profile-notification${item.read ? '' : ' is-unread'}"><span>${escapeHtml(submissionNotificationText(item))}</span><time>${escapeHtml(date)}</time></li>`;
    }).join('');
    status.textContent = data?.length ? '' : statsCopy('Je hebt nog geen meldingen.', 'You have no notifications yet.');
  }

  async function checkSubmissionNotifications() {
    if (!supabaseClient || !currentUser) return;
    const userId = currentUser.id;
    const generation = submissionNotificationsGeneration;
    // Loopt er al een check? Dan na afloop nog één keer, zodat een rij die
    // tijdens de query binnenkwam niet tussen wal en schip valt.
    if (submissionNotificationsRunning) { submissionNotificationsAgain = true; return; }
    submissionNotificationsRunning = true;
    try {
      const { data, error } = await supabaseClient
        .from('user_notifications')
        .select('id, type, message, created_at')
        .eq('user_id', userId)
        .eq('read', false)
        .order('created_at', { ascending: true })
        .limit(20);
      if (generation !== submissionNotificationsGeneration || currentUser?.id !== userId || error || !data || !data.length) return;
      let getoond = 0;
      for (const n of data) {
        const key = String(n.id);
        const isNieuw = !submissionNotificationsSeen.has(key);
        const accepted = n.type === 'submission_accepted';
        const denied = n.type === 'submission_denied';
        // Beperk stapelen tot vijf, maar laat de rest ongelezen voor de volgende ronde.
        if (isNieuw && getoond >= 5) break;
        if (isNieuw) {
          showNoticeToast(
            submissionNotificationText(n),
            '',
            accepted
              ? statsCopy('Inzending geaccepteerd', 'Submission approved')
              : denied
                ? statsCopy('Inzending beoordeeld', 'Submission reviewed')
                : statsCopy('Nieuwe melding', 'New notification'));
          getoond++;
          submissionNotificationsSeen.add(key);
        }
        if (generation !== submissionNotificationsGeneration || currentUser?.id !== userId) return;
        await supabaseClient.from('user_notifications').update({ read: true }).eq('id', n.id).eq('user_id', userId);
      }
    } catch (e) { /* meldingen zijn niet-kritiek */ }
    finally {
      if (generation !== submissionNotificationsGeneration) return;
      submissionNotificationsRunning = false;
      if (submissionNotificationsAgain) {
        submissionNotificationsAgain = false;
        checkSubmissionNotifications();
      }
    }
  }

  function submissionNotificationsVisible() {
    return document.visibilityState !== 'hidden';
  }

  // Realtime-kanaal: luistert alleen naar nieuwe meldingen van deze speler.
  // De RLS-policy op user_notifications bepaalt wat Realtime mag doorgeven.
  function ensureSubmissionNotificationChannel() {
    if (!supabaseClient || !submissionNotificationsUserId || submissionNotificationsChannel) return;
    const userId = submissionNotificationsUserId;
    let channel = null;
    try {
      channel = supabaseClient
        .channel('netto-submission-notifications-' + userId)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'user_notifications',
          filter: `user_id=eq.${userId}`
        }, () => { checkSubmissionNotifications(); })
        .subscribe(status => {
          if (submissionNotificationsChannel !== channel) return;
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            // Realtime is hier (nog) niet beschikbaar. De poll neemt het over en
            // de volgende poll-ronde probeert het kanaal rustig opnieuw.
            const kapot = channel;
            submissionNotificationsChannel = null;
            Promise.resolve(supabaseClient.removeChannel(kapot)).catch(() => {});
          }
        });
    } catch (e) {
      channel = null;
    }
    if (channel) submissionNotificationsChannel = channel;
  }

  function stopSubmissionNotificationWatch() {
    submissionNotificationsGeneration++;
    if (submissionNotificationsChannel && supabaseClient) {
      const channel = submissionNotificationsChannel;
      submissionNotificationsChannel = null;
      Promise.resolve(supabaseClient.removeChannel(channel)).catch(() => {});
    }
    submissionNotificationsChannel = null;
    if (submissionNotificationsPollTimer) {
      clearInterval(submissionNotificationsPollTimer);
      submissionNotificationsPollTimer = null;
    }
    submissionNotificationsUserId = null;
    submissionNotificationsRunning = false;
    submissionNotificationsAgain = false;
    submissionNotificationsSeen.clear();
  }

  // Bij uitloggen of wisselen van account: netjes stoppen en de staat leegmaken,
  // zodat de volgende speler alleen zijn eigen meldingen ziet.
  function syncSubmissionNotificationWatch() {
    const userId = currentUser && currentUser.id;
    if (!supabaseClient || !userId) { stopSubmissionNotificationWatch(); return; }
    if (submissionNotificationsUserId === userId) return;
    stopSubmissionNotificationWatch();
    submissionNotificationsUserId = userId;
    if (!submissionNotificationsVisibilityBound) {
      submissionNotificationsVisibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (submissionNotificationsVisible()) checkSubmissionNotifications();
      });
    }
    submissionNotificationsPollTimer = setInterval(submissionNotificationsPoll, 60000);
    ensureSubmissionNotificationChannel();
    checkSubmissionNotifications();
  }

  function submissionNotificationsPoll() {
    if (!submissionNotificationsUserId) return;
    // In een ander tabblad uitgelogd of gewisseld? Volg die sessie.
    const huidige = currentUser && currentUser.id;
    if (huidige !== submissionNotificationsUserId) { syncSubmissionNotificationWatch(); return; }
    if (!submissionNotificationsVisible()) return;
    ensureSubmissionNotificationChannel();
    checkSubmissionNotifications();
  }

  function initSubmissionNotificationAuth() {
    if (!supabaseClient || submissionNotificationsAuthBound) return;
    submissionNotificationsAuthBound = true;
    supabaseClient.auth.onAuthStateChange((event, session) => {
      // Auth-callbacks mogen niet direct op een nieuwe Supabase-call wachten.
      setTimeout(() => {
        if (event === 'SIGNED_OUT' || !session) { stopSubmissionNotificationWatch(); return; }
        syncSubmissionNotificationWatch();
      }, 0);
    });
  }

  function startSubmissionNotifications() {
    initSubmissionNotificationAuth();
    syncSubmissionNotificationWatch();
  }

  // De Supabase-bibliotheek laadt met defer, dus bij het uitvoeren van dit
  // bestand bestaat de client nog niet. Daarom ook op DOMContentLoaded en load.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSubmissionNotifications, { once: true });
  } else {
    startSubmissionNotifications();
  }
  window.addEventListener('load', startSubmissionNotifications);

  async function submitQuestion(event) {
    event.preventDefault();
    // Inloggen is verplicht: zo is elke inzending herleidbaar en review-baar per account.
    if (!currentUser) {
      const box = document.getElementById('submitErrorBox');
      box.textContent = 'Log eerst in om een vraag in te sturen.';
      box.style.display = 'block';
      openAuthModal();
      return;
    }
    const box = document.getElementById('submitErrorBox');
    const showErr = (msg) => { box.textContent = msg; box.style.display = 'block'; };
    box.style.display = 'none';
    const isPuzzel = submitMode === 'puzzel';
    const q1 = document.getElementById('subQ1').value.trim();
    const q2 = document.getElementById('subQ2').value.trim();
    const q3 = document.getElementById('subQ3').value.trim();
    const a1raw = document.getElementById('subA1').value.trim();
    const a1 = submitNumber(a1raw);
    const a2 = submitNumber(document.getElementById('subA2').value);
    const a3 = submitNumber(document.getElementById('subA3').value);
    const op = document.getElementById('subOperator').value;
    const note = document.getElementById('subNote').value.trim() || null;
    const username = (document.getElementById('subUsername').value.trim() || currentUser.username || currentUser.email.split('@')[0]).slice(0, 20);
    if (q1.length < 8) { showErr('Vraag 1 is te kort — omschrijf hem echt als vraag.'); return; }
    if (!isPuzzel) {
      // Losse vraag: antwoord is optioneel; als het er staat moet het een getal zijn.
      if (a1raw && a1 === null) { showErr('Het antwoord moet een heel getal groter dan 0 zijn (of laat het veld leeg).'); return; }
    } else {
      if (!q2 || !q3) { showErr('Vul bij een puzzel alle drie de vragen in.'); return; }
      if (a1 === null || a2 === null || a3 === null) { showErr('Bij een puzzel moeten alle antwoorden hele getallen groter dan 0 zijn.'); return; }
      const expected = op === '×' ? a1 * a2 : op === '÷' ? a1 / a2 : op === '+' ? a1 + a2 : a1 - a2;
      if (!Number.isInteger(expected) || Math.abs(expected - a3) >= 1e-9) {
        showErr(`De som klopt niet: ${fmt(a1)} ${op} ${fmt(a2)} = ${fmt(expected)}. Pas de antwoorden of bewerking aan.`);
        return;
      }
      if (q3.length < 5) { showErr('Vraag 3 is te kort — omschrijf het resultaat echt als vraag.'); return; }
    }
    const btn = document.getElementById('submitQuestionBtn');
    btn.disabled = true;
    btn.textContent = 'Versturen…';
    try {
      if (!supabaseClient) throw new Error('Kan geen verbinding maken met de server. Probeer het later opnieuw.');
      const { error } = await supabaseClient.from('question_submissions').insert({
        type: submitMode,
        q1, a1: isPuzzel ? a1 : (a1raw ? a1 : null),
        q2: isPuzzel ? q2 : null, a2: isPuzzel ? a2 : null,
        q3: isPuzzel ? q3 : null, a3: isPuzzel ? a3 : null,
        operator: isPuzzel ? op : null,
        note, username,
        user_id: currentUser.id
      });
      if (error) throw error;
      ['subQ1','subQ2','subQ3','subA1','subA2','subA3','subNote'].forEach(id => { document.getElementById(id).value = ''; });
      updateSubmitPreview();
      showNoticeToast(
        statsCopy('Inzending ontvangen. Je krijgt bericht zodra de review klaar is.', 'Submission received. We will notify you when the review is complete.'),
        '✓', statsCopy('Inzending ontvangen', 'Submission received'));
    } catch (err) {
      // De server remt te veel inzendingen (supabase/keuren_inbox.sql).
      showErr(/submission rate limit/i.test(err.message || '')
        ? statsCopy('Even te veel inzendingen. Je tekst blijft staan; probeer het over een uur opnieuw.', 'Too many submissions right now. Your text is kept; please try again in an hour.')
        : mapAuthError(err.message));
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Verstuur inzending <span aria-hidden="true">→</span>';
    }
  }

  window.openSubmitQuestion = openSubmitQuestion;
  window.closeSubmitQuestion = closeSubmitQuestion;
  window.submitQuestion = submitQuestion;
  window.updateSubmitPreview = updateSubmitPreview;
  window.switchSubmitMode = switchSubmitMode;
  window.checkSubmissionNotifications = checkSubmissionNotifications;
  window.startSubmissionNotifications = startSubmissionNotifications;
  window.stopSubmissionNotifications = stopSubmissionNotificationWatch;
  window.loadUserNotifications = loadUserNotifications;
