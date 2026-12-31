import { icon } from './ui.js';
import { t } from './taal.js';
import { coarse } from './store.js';

// Eigen cijfers onder de som. Het toetsenbord van een telefoon zou het halve beeld bedekken.
// Op een pc zijn ze aan te zetten bij Instellingen; daar blijft het gewone toetsenbord ook werken.
export function digits(press, spot = document.querySelector('#ask'), fields = document.querySelectorAll('.tile input'), scrolls = false) {
  document.body.toggleAttribute('data-digits', true);
  spot.insertAdjacentHTML('afterend', `<div class="keys" role="group" aria-label="${t('Cijfers', 'Digits')}">${[...'1234567890'].map(n =>
    `<button type="button" data-key="${n}">${n}</button>`).join('')}<button type="button" data-key="" aria-label="${t('Wissen', 'Delete')}">${icon('erase')}</button></div>`);
  const box = spot.nextElementSibling;
  for (const field of fields) {
    field.inputMode = 'none';
    if (coarse) field.addEventListener('mousedown', e => { if (box.isConnected) e.preventDefault(); });
  }
  // Op een pagina die schuift telt pas de tik, anders typt een veeg over de toetsen mee.
  if (!scrolls) box.addEventListener('pointerdown', e => {
    const button = e.target.closest('button');
    if (button && !e.button) press(button.dataset.key);
  });
  box.addEventListener('mousedown', e => e.preventDefault()); // het vakje houdt de cursor
  // Een klik van een toetsenbord of schermlezer heeft geen aanraking vooraf.
  box.addEventListener('click', e => { if ((scrolls || !e.detail) && e.target.closest('button')) press(e.target.closest('button').dataset.key); });
  box.addEventListener('contextmenu', e => e.preventDefault());
  // Haalt ze weer weg, bijvoorbeeld als iemand ze tijdens het spelen uitzet.
  return () => {
    box.remove();
    document.body.removeAttribute('data-digits');
    for (const field of fields) field.inputMode = 'numeric';
  };
}
