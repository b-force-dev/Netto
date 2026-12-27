// Alle geluiden worden live gemaakt met WebAudio. Pas na de eerste tik.
import { settings, configure } from './store.js';
let ac, out, noise, on = settings().sound, last = {};
export const isOn = () => on;
export function wake() {
  if (!on) return;
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .55; out.connect(v); v.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (on && ac.state === 'suspended') ac.resume();
}
export function toggle() { on = !on; configure({ sound: on }); wake(); if (ac) on ? ac.resume() : ac.suspend(); return on; }
const ok = (k, gap) => { if (!ac || !on || ac.state !== 'running') return false; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return false; last[k] = t; return true; };
function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(type, f0, f1, d, peak, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, .008, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05);
}
function hiss(type, f0, f1, q, a, d, peak, delay = 0) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, t, a, peak, d);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + a + d + .05);
}
export const key = n => ok('key', .02) && tone('triangle', 260 + n * 34, 240 + n * 34, .09, .22);
export const zap = (p = 0) => { if (ok('zap', .045)) { hiss('bandpass', 3800 - p * 900, 500, 1.2, .003, .13, .5); tone('sawtooth', 1500 + p * 300, 90, .1, .07); } };
export const thunder = (v = 1) => { if (ok('thunder', .35)) { hiss('lowpass', 420, 50, .6, .02, 1.5, .9 * v); tone('sine', 82, 34, .7, .5 * v); } };
export const squeak = (p = Math.random()) => { if (ok('squeak', .04)) { const f = 620 + p * 520; tone('triangle', f, f * 1.7, .07, .24); tone('triangle', f * 1.6, f * .85, .1, .2, .07); } };
export const whoosh = (v = 1) => { if (ok('whoosh', .06)) hiss('bandpass', 300, 1500, .8, .12, .5, .5 * v); };
export const boom = () => { if (ok('boom', .2)) for (const d of [0, .13]) { hiss('lowpass', 900, 40, .5, .004, .8, 1, d); tone('sine', 120, 30, .5, .8, d); } };
export const poof = () => { if (ok('poof', .05)) { hiss('bandpass', 900, 250, .9, .01, .28, .5); tone('sine', 420, 130, .22, .16); } };
export const tick = p => ok('tick', .03) && tone('square', 440 * 2 ** (p * 1.5), 440 * 2 ** (p * 1.5), .035, .05);
export const chord = (n = 0) => { if (ok('chord', .1)) [0, 4, 7, 12].forEach((s, i) => tone('triangle', 262 * 2 ** ((s + n) / 12), 262 * 2 ** ((s + n) / 12), .9, .17, i * .07)); };
export const pop = () => { if (ok('pop', .05)) tone('sine', 380, 190, .07, .16); };
export const near = p => { if (ok('near', .035)) tone('triangle', 220 * 2 ** (p * 2), 226 * 2 ** (p * 2), .06, .13); };   // hoger naarmate de som bijna klopt
export const clunk = () => { if (!ok('clunk', .1)) return; tone('sine', 170, 46, .32, .8); hiss('bandpass', 900, 500, 1, .004, .18, .5); [523, 784, 1047].forEach((f, i) => tone('triangle', f, f, .5, .16, .05 + i * .07)); };
export const roar = () => { if (ok('roar', 1)) { hiss('lowpass', 160, 900, .6, 1.1, 3, 1); tone('sawtooth', 44, 66, 3.6, .18); } };
export const tock = i => { if (ok('tock', .05)) { tone('square', i % 2 ? 1150 : 1500, 700, .025, .07); hiss('bandpass', 2600, 1800, 3, .001, .03, .2); } };   // een seconde
export const stomp = () => { if (ok('stomp', .08)) tone('sine', 105, 42, .13, .34); };
export const trumpet = () => { if (ok('trumpet', .4)) { tone('sawtooth', 320, 760, .28, .1); tone('sawtooth', 700, 520, .5, .1, .24); tone('square', 352, 262, .5, .035, .24); } };
export const flap = p => { if (ok('flap', .06)) { tone('square', 95 + p * 90, 100 + p * 90, .05, .07); hiss('bandpass', 700, 500, 1, .01, .06, .16); } };
