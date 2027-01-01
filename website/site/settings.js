// Instellingen, in het zwevende paneel. Elke knop werkt meteen, ook midden in een spel.
import { names, href, icon, esc } from './ui.js';
import { t } from './taal.js';
import { canSave, clearProgress, coarse, configure, settings } from './store.js';
import { account } from './session.js';
import { ask } from './account.js';
import { changed, view } from './float.js';

export function show(message) {
  const options = settings(), me = account();
  const switches = [
    ['motion', t('Animaties', 'Animations'), t('Beweging in beelden en pagina’s.', 'Movement in pictures and on pages.')],
    ['worlds', t('3D-beelden', '3D pictures'), t('Uit: een foto bij elke vraag.', 'Off: a still picture for each question.')],
    ['calculator', t('Rekenmachine', 'Calculator'), t('Rechtsonder tijdens het spelen.', 'At the bottom right while you play.')],
    ['keys', t('Cijfers op het scherm', 'Number keys on screen'), t('Handig op een aanraakscherm.', 'Handy on a touchscreen.')],
  ];
  const body = view(names.settings, `<div class="rows">${switches.map(([key, label, about]) => `<label class="setting"><span>${label}<small>${about}</small></span>
      <input type="checkbox" role="switch" name="${key}" ${options[key] ? 'checked' : ''}></label>`).join('')}</div>
    ${coarse ? '' : `<p class="tip">${t('Speel je met een toetsenbord? Druk op <kbd>=</kbd> in een vakje, dan verandert dat getal zo dat je som klopt.', 'Playing with a keyboard? Press <kbd>=</kbd> in a box to change that number so the sum fits.')}</p>`}
    <div class="rows"><a class="row" href="${href('account')}" ${me ? '' : 'data-mode="login"'}>${names.account}<span>${me ? esc(me.name) : t('Inloggen', 'Log in')}</span>${icon('next')}</a></div>
    <p class="kept">${me ? t('Deze browser bewaart je scores, reeks en instellingen. Je uitslagen staan ook in je account.', 'This browser stores your scores, streak and settings. Your results are also saved in your account.')
      : t('Deze browser bewaart je scores, reeks en instellingen. Om je uitslag met andere spelers te vergelijken, sturen we je antwoorden en score zonder naam mee.',
        'This browser stores your scores, streak and settings. To compare your result with other players, your answers and score are sent without a name.')}
      <a href="${href('privacy')}">${names.privacy}</a></p>
    <p role="status" class="saved">${typeof message === 'string' ? message : ''}</p>
    ${me ? '' : `<button type="button" class="subtle danger">${t('Voortgang wissen', 'Clear progress')}</button>`}`);
  for (const input of body.querySelectorAll('[role=switch]')) input.onchange = () => {
    configure({ [input.name]:input.checked });
    if (input.name === 'motion') document.documentElement.dataset.motion = input.checked ? 'on' : 'off';
    if (!canSave()) body.querySelector('.saved').textContent = t('Je browser bewaart dit niet. Het geldt tot je de pagina sluit.', 'Your browser won’t save this. It lasts until you leave the page.');
    changed(input.name);
  };
  if (!me) body.querySelector('.danger').onclick = () => ask({
    heading:t('Voortgang wissen?', 'Clear progress?'), danger:true, button:t('Wissen', 'Clear'), back:show,
    text:t('Je wist je scores, reeks en open spellen in deze browser. Je instellingen blijven bewaard.',
      'This deletes your scores, streak and unfinished games in this browser. Your settings will be kept.'),
    run() {
      clearProgress();
      // Een spel dat openstaat, begint ook opnieuw.
      if (document.body.classList.contains('playing')) location.reload();
      else { changed('account'); show(t('Je voortgang is gewist.', 'Your progress has been cleared.')); }
      return null;
    },
  });
}
