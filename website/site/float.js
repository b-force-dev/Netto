// Account en Instellingen zweven over de pagina waar je bent, in net zo'n paneel als het menu.
// Het is een gewone dialog: Escape sluit hem, en op Android ook de terugknop.
import { $, href, icon, steady } from './ui.js';
import { t } from './taal.js';
import { coarse } from './store.js';

const screens = { account:() => import('./account.js'), settings:() => import('./settings.js') };
const root = document.documentElement;
let box = null, aim = null, tidy = null;
export const isOpen = () => Boolean(box);
export const close = () => { box?.close(); tidy?.(); };

// Vertelt de pagina erachter wat er veranderde: 'account', of de naam van een instelling.
export const changed = what => document.dispatchEvent(new CustomEvent('netto:change', { detail:what }));

// Zet een scherm in het paneel. back is een stap terug; focus het veld waar je begint te typen.
export function view(heading, html, { back, focus } = {}) {
  const key = box.querySelector('.back'), body = box.querySelector('.float-body');
  $('#float-title').textContent = heading;
  key.hidden = !back;
  key.onclick = back;
  body.innerHTML = html;
  box.scrollTop = 0;
  aim = $('#float-title');
  if (focus) begin(body.querySelector(focus));
  else if (box.open) begin(aim);
  return body;
}
// Hier begint de speler. Op een telefoon springt het toetsenbord niet vanzelf open.
export function begin(el = aim) {
  if (!coarse || !el.matches('input')) aim = el;
  if (!box.open) return;
  aim.focus({ preventScroll:true });
  if (aim.name === 'username') aim.select();
}

// Kwam je van Instellingen bij Account, dan gaat de pijl daarheen terug.
export const up = () => box.dataset.via && (() => { delete box.dataset.via; open('settings'); });

// from is de link waarop je klikte; show een ander scherm dan het gewone van dit onderdeel.
export async function open(id, from, show) {
  show ||= (await screens[id]()).show;
  if (box && !box.open) tidy(); // net met Escape gesloten; de browser meldt dat soms pas later
  if (box) {
    if (id === 'account' && from?.closest('#float')) box.dataset.via = 'settings';
    return void show(from);
  }
  const menu = $('#sidebar'), opener = from?.closest('#sidebar') ? null : from;
  box = document.createElement('dialog');
  box.id = 'float';
  box.className = 'portal'; // knoppen en letters zoals op de pagina's, ook boven het spel
  box.dataset.side = id === 'account' ? 'right' : 'left';
  box.toggleAttribute('data-swap', Boolean(menu)); // neemt de plek van het menu over
  box.setAttribute('aria-labelledby', 'float-title');
  box.innerHTML = `<div class="float-head"><button type="button" class="nav-key back" aria-label="${t('Terug', 'Back')}" hidden>${icon('prev')}</button>
    <h2 id="float-title" tabindex="-1"></h2>
    <button type="button" class="nav-key exit" aria-label="${t('Sluiten', 'Close')}">${icon('exit')}</button></div><div class="float-body"></div>`;
  document.body.append(box);
  box.querySelector('.exit').onclick = close;
  // Alleen een klik die buiten begint en eindigt sluit. Tekst selecteren tot over de rand dus niet.
  const outside = ({ target, clientX:x, clientY:y }) => {
    const { left, right, top, bottom } = box.getBoundingClientRect();
    return target === box && (x < left || x > right || y < top || y > bottom);
  };
  let began = false;
  box.onpointerdown = event => { began = outside(event); };
  box.onclick = event => { if (began && outside(event)) close(); };
  const mine = box;
  mine.onclose = tidy = () => {
    if (box !== mine) return;
    mine.remove();
    box = aim = tidy = null;
    delete root.dataset.still;
    root.style.scrollbarGutter = '';
    // Kwam je via het adres van Account of Instellingen, dan is dit nu gewoon het startscherm.
    const { pathname, search } = location, asked = new URLSearchParams(search);
    if (screens[asked.get('page')] || /\/(account|settings)\/$/.test(pathname)) {
      asked.delete('page');
      history.replaceState(null, '', href('', Object.fromEntries(asked)));
    }
    [opener, id === 'account' && $('.tool.account'), $('#nav-open')].find(el => el && el.isConnected && el.checkVisibility?.() !== false)?.focus({ preventScroll:true });
  };
  show(from);
  steady();
  root.dataset.still = ''; // het 3D-beeld erachter staat stil
  box.showModal();
  begin();
  menu?.close();
}
