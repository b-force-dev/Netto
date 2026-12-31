import { icon } from './ui.js';
import { t } from './taal.js';

// Een gewone rekenmachine, rechtsonder tijdens het spelen. Uit te zetten bij Instellingen.
const keys = ['C', '⌫', '÷', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.'];
const spoken = { 'C':'Clear', '⌫':'Delete', '÷':'Divide', '×':'Multiply', '−':'Minus', '+':'Plus', '=':'Equals', '.':'Point' };
const typed = { '*':'×', 'x':'×', '/':'÷', ':':'÷', '-':'−', ',':'.', 'Enter':'=', 'Backspace':'⌫', 'Delete':'C', 'c':'C' };

// Eerst keer en delen, dan plus en min.
export function evaluate(text) {
  const parts = text.match(/^−?[\d.]+|[+−×÷]|[\d.]+/g) || [];
  const number = part => Number(part.replace('−', '-'));
  const sum = [number(parts[0] || '0')];
  for (let i = 1; i + 1 < parts.length; i += 2) {
    const n = number(parts[i + 1]);
    if (parts[i] === '×') sum.push(sum.pop() * n);
    else if (parts[i] === '÷') sum.push(sum.pop() / n);
    else sum.push(parts[i] === '−' ? -n : n);
  }
  return Number(sum.reduce((a, b) => a + b).toFixed(6));
}

export function calculator() {
  const label = t('Rekenmachine', 'Calculator');
  document.querySelector('#board').insertAdjacentHTML('beforeend', `<div id="calculator">
    <div class="pad" role="group" aria-label="${label}" tabindex="-1" hidden><output>0</output>${keys.map(key =>
    `<button type="button" data-key="${key}" ${spoken[key] ? `aria-label="${spoken[key]}"` : ''}>${key}</button>`).join('')}</div>
    <button type="button" class="open" aria-label="${label}" title="${label}" aria-expanded="false">${icon('calculator')}</button></div>`);
  const box = document.querySelector('#calculator'), pad = box.querySelector('.pad'), open = box.querySelector('.open'), out = box.querySelector('output');
  let text = '', done = false;

  function press(key) {
    if (key === 'C') text = '';
    else if (key === '⌫') text = done ? '' : text.slice(0, -1);
    else if (key === '=') {
      const answer = evaluate(text.replace(/[+−×÷.]$/, ''));
      text = Number.isFinite(answer) && Math.abs(answer) < 1e15 ? String(answer).replace('-', '−') : '';
      if (!text) { out.textContent = 'Error'; return; }
    } else if (/\d/.test(key)) text = (done ? '' : text).replace(/(^|[+−×÷])0$/, '$1') + key;
    else if (key === '.') text = done ? '0.' : /\.\d*$/.test(text) ? text : text + (/\d$/.test(text) ? '.' : '0.');
    else if (text) text = text.replace(/[+−×÷.]$/, '') + key;
    done = key === '=';
    text = text.slice(0, 24);
    out.textContent = text.replace(/\d+(\.\d*)?/g, n => n.replace(/^\d+/, whole => whole.replace(/\B(?=(\d{3})+$)/g, ','))) || '0';
    out.scrollLeft = out.scrollWidth;
  }
  function show(on) {
    pad.hidden = !on;
    open.setAttribute('aria-expanded', on);
    open.innerHTML = icon(on ? 'exit' : 'calculator');
    pad.style.translate = '';
    if (!on) return;
    pad.style.translate = `0 ${Math.max(0, 8 - pad.getBoundingClientRect().top)}px`; // nooit boven het scherm uit
    pad.focus({ preventScroll:true });
  }
  open.onclick = () => show(pad.hidden);
  pad.onclick = e => { if (e.target.dataset.key) press(e.target.dataset.key); };
  pad.onkeydown = e => {
    if (e.key === 'Escape') { show(false); return open.focus(); }
    // Enter en spatie op een knop drukken gewoon die knop in.
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Enter' && e.target.dataset.key) return;
    const key = typed[e.key] || e.key;
    if (!keys.includes(key)) return;
    e.preventDefault();
    press(key);
  };
}
