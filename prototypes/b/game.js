(function () {
  const $ = s => document.querySelector(s), W = World, RM = W.RM;
  const fmt = n => n.toLocaleString("en-US"), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), MAX = 99999;
  window.Netto = { fmt };
  const el = { ask: $("#ask"), num: $("#num"), unit: $("#unit"), flag: $("#flag"), count: $("#count"), panel: $("#panel"), say: $("#say"), strip: $("#strip"), slam: $("#slam"), result: $("#result") };

  // ================= sound (all synthesised) =================
  const S = (() => {
    let ac, out, noise, rainG, on = true, lt = 0; try { on = localStorage.getItem("nettoB.sound") !== "0"; } catch (e) {}
    const btn = $("#snd"); const show = () => btn.setAttribute("aria-pressed", on); show();
    btn.onclick = () => { on = !on; show(); try { localStorage.setItem("nettoB.sound", on ? "1" : "0"); } catch (e) {} wake(); if (out) out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .03); };
    function wake() {
      if (ac) { if (ac.state === "suspended") ac.resume(); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? .8 : 0;
      const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      rainG = nz(1200, "lowpass", .045, 0, 0, true);
    }
    function nz(f, type, vol, dur, f2, loop) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noise; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random()); if (!loop) { g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.stop(t + dur); } return g; }
    function osc(type, fs, dur, vol, delay) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0); o.type = type; o.frequency.setValueAtTime(fs[0], t); fs.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + dur * (i + 1) / (fs.length - 1))); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02); }
    const penta = [0, 2, 4, 7, 9], note = n => 262 * Math.pow(2, (penta[n % 5] + 12 * Math.floor((n % 15) / 5)) / 12), r = (a, b) => a + Math.random() * (b - a);
    const F = {
      zap(n) { nz(2600, "highpass", .1, .12); osc("triangle", [note(n), note(n)], .13, .16); if (n % 6 === 1) nz(170, "lowpass", .7, .9, 60); },
      yip(n) { const p = r(.85, 1.3); osc("triangle", [520 * p, 1050 * p, 640 * p], .11, .2); },
      jet(n) { osc("triangle", [note(n) / 2, note(n) / 2], .16, .2); nz(700, "bandpass", .12, .22, 1700); },
      wood(n) { osc("square", [note(n) / 2, note(n) / 2.02], .07, .06); osc("sine", [210, 120], .08, .3); },
      step() { osc("sine", [330, 240], .06, .22); }, clunk() { osc("sine", [150, 48], .3, .9); nz(900, "bandpass", .3, .08); [523, 784].forEach((f, i) => osc("triangle", [f, f], .4, .13, .06 + i * .08)); },
      crack() { nz(1900, "bandpass", .9, .3, 300); osc("sawtooth", [190, 40], .4, .3); nz(110, "lowpass", 1, 1.4, 50); },
      thud() { osc("sine", [130, 38], .5, 1); nz(300, "lowpass", .6, .25, 80); }, pass() { osc("square", [380, 190], .22, .1); osc("sine", [160, 70], .25, .5); },
      howl() { osc("sine", [420, 760, 720, 430], .9, .16); }, hm() { osc("sawtooth", [92, 74], .28, .22); osc("sine", [130, 88], .3, .4); },
      roar() { const g = nz(140, "lowpass", .001, 5, 900, true), t = ac.currentTime; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(1.1, t + 1.2); g.gain.setValueAtTime(1.1, t + 2.6); g.gain.exponentialRampToValueAtTime(.0008, t + 5.4); osc("sawtooth", [42, 70, 58], 4.6, .22); },
      win() { [262, 330, 392, 523, 659].forEach((f, i) => { osc("triangle", [f, f], 2.2, .14, i * .07); osc("sine", [f / 2, f / 2], 2.4, .1, i * .07); }); }
    }, min = { zap: .07, yip: .075, jet: .07, wood: .06, step: .05 };
    const api = { wake, rain(v) { if (rainG) rainG.gain.setTargetAtTime(v, ac.currentTime, .8); } };
    Object.keys(F).forEach(k => api[k] = n => { if (!ac || !on || ac.state !== "running") return; const t = ac.currentTime; if (min[k]) { if (t - lt < min[k]) return; lt = t; } F[k](n || 0); });
    return api;
  })();
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const VOICE = { spark: "zap", pup: "yip", belt: "yip", plane: "jet", flyer: "wood", rocket: "wood" };

  // ================= Tia talks =================
  let sayTimer = 0;
  function say(txt, hold) {
    clearTimeout(sayTimer); const m = W.mum;
    el.say.textContent = txt; const side = innerWidth >= 900; el.say.classList.toggle("side", side); el.say.style.maxWidth = P.scene === "rocket" && innerWidth < 760 ? "132px" : ""; 
    // no room above her head? then the words go under her chin
    requestAnimationFrame(() => { const L = W.L; el.say.style.left = (L.mx + (side ? 96 : 52) * L.ms) + "px"; el.say.style.top = (L.my - (side ? 168 : 216) * L.ms) + "px"; const text = $("#sky").offsetTop + el.ask.offsetHeight, low = !side && L.my - 216 * L.ms - el.say.offsetHeight < text + 2; el.say.classList.toggle("low", low); if (low) { el.say.style.left = Math.min(innerWidth - 8, L.mx + 90 * L.ms) + "px"; el.say.style.top = (L.my - 74 * L.ms) + "px"; } el.say.classList.add("on"); });
    m.mouthT = .7; m.lidT = .85; S.hm(); setTimeout(() => m.mouthT = 0, 260); setTimeout(() => m.lidT = .55, 1500);
    sayTimer = setTimeout(hush, hold || 2600);
  }
  function hush() { el.say.classList.remove("on"); }

  // ================= small ui helpers =================
  function panel(html) { W.compact = html.includes('class="cols'); el.panel.innerHTML = html; el.panel.classList.remove("away"); measure(); }
  function away() { el.panel.classList.add("away"); W.panelH = 0; W.compact = false; W.layout(); }
  function measure() { W.panelH = el.panel.classList.contains("away") ? 0 : el.panel.offsetHeight; W.topH = $("#sky").offsetTop + el.ask.offsetHeight; W.layout(); }
  const click = b => new Promise(r => { b.onclick = () => { S.wake(); S.step(); r(); }; });
  function fit(n) { const s = Math.max(1, fmt(n || 0).length), w = el.count.clientWidth || 200, h = innerWidth >= 760 ? 96 : innerHeight <= 720 ? 60 : 84; el.num.style.fontSize = Math.min(h, w / (s * .86)) + "px"; }
  // Press and hold: calls fn(step) faster and faster. fn returns false to stop.
  function holdable(b, fn, mul) {
    let on = false, t0, acc;
    const stop = () => { if (!on) return; on = false; b.classList.remove("down"); b.dispatchEvent(new Event("letgo")); };
    const start = e => { if (b.disabled || on) return; if (e.type === "pointerdown") { if (e.button) return; e.preventDefault(); if (document.activeElement === el.num) el.num.blur(); try { b.setPointerCapture(e.pointerId); } catch (x) {} } S.wake(); on = true; b.classList.add("down"); t0 = performance.now(); acc = 0; let last = t0;
      if (fn(1) === false) return stop();
      const tick = now => { if (!on || !b.isConnected) return stop(); const dt = Math.min(.1, (now - last) / 1000); last = now; const held = now - t0;
        if (held > 260) { acc += dt * mul(held / 1000); const k = Math.floor(acc); if (k) { acc -= k; if (fn(k) === false) return stop(); } } requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
    b.addEventListener("pointerdown", start); ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach(x => b.addEventListener(x, stop));
    b.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(e); } }); b.addEventListener("keyup", stop); b.addEventListener("contextmenu", e => e.preventDefault());
  }

  // ================= the game =================
  let P, g, icons = {}, run = 0;
  const icon = k => icons[k] || (icons[k] = Art.icon(k));
  const SUMS = { "−": v => v[0] - v[1] - v[2], "+": v => v[0] + v[1] - v[2], "×": v => v[0] * v[1] - v[2], "÷": v => v[0] - v[1] * v[2] };
  // The value of fact i that makes the sum true, given the other two.
  function solve(i, v) {
    const [a, b, c] = v;
    return { "−": [b + c, a - c, a - b], "+": [c - b, c - a, a + b], "×": [c / b, c / a, a * b], "÷": [b * c, a / c, a / b] }[P.op][i];
  }
  const mult = () => P.op === "×" || P.op === "÷", total = () => P.op === "−" || P.op === "÷" ? 0 : 2;
  const close = (x, i) => { const t = P.facts[i].a; return Math.min(x, t) / Math.max(x, t); };
  const score = v => { const s = v.reduce((q, x, i) => q + close(x, i), 0) / 3; return s === 1 ? 100 : Math.min(99, Math.round(s * 100)); };

  function strip(now) {
    el.strip.innerHTML = P.facts.map((f, i) => `<span class="${i === now ? "now" : ""}"><img src="${icon(f.icon)}" alt="${f.short}">${g.v[i] ? fmt(g.v[i]) : "?"}</span>`).map((h, i) => h + (i === 0 ? P.op : i === 1 ? "=" : "")).join("");
  }
  function ask(html, hot) { el.ask.className = hot ? "hot" : ""; el.ask.innerHTML = html; }
  function unit(i, n) { el.unit.textContent = P.facts[i].unit[n === 1 ? 0 : 1]; }

  const MILE = [[10, "Ten."], [50, "Fifty. Go on."], [100, "A hundred. Bold."], [300, "I’m not judging."], [1000, "A thousand. Right."], [10000, "Are you all right?"]];

  async function guess(i, my) {
    const f = P.facts[i]; let n = 0, mile = 0;
    ask(f.q); el.count.classList.remove("off"); el.flag.textContent = ""; el.num.readOnly = false; el.num.value = ""; el.num.placeholder = "0"; fit(0); unit(i, 0); strip(i);
    panel(`<div class="hold"><button class="big key" aria-label="One less">−</button><button class="big main">Hold</button><button class="big key" aria-label="One more">+</button></div><button class="big go" disabled>${i ? "Hold until it feels right" : "Hold the button. Let go when it feels right."}</button>`);
    W.scene.solo(i, 0);
    const [less, main, more] = el.panel.querySelectorAll(".hold button"), go = el.panel.querySelector(".go");
    const set = (x, typed) => {
      x = clamp(Math.round(x), 0, MAX); const up = x > n; if (x === n && !typed) return; n = x; g.v[i] = n; if (!typed) el.num.value = n ? fmt(n) : ""; fit(n); unit(i, n); strip(i); W.scene.solo(i, n);
      if (up) S[VOICE[f.icon]](n); go.disabled = !n; go.textContent = n ? "That’s my guess" : "Hold until it feels right"; main.textContent = n ? "Hold for more" : "Hold"; main.classList.toggle("sm", !!n);
      let m = 0; MILE.forEach((q, k) => { if (n >= q[0]) m = k + 1; }); if (m > mile) { mile = m; say(MILE[m - 1][1], 1500); }
    };
    holdable(main, k => set(n + k), () => Math.max(5, n * .6)); holdable(more, k => set(n + k), s => 4 + s * 5); holdable(less, k => set(n - k), s => 4 + s * Math.max(5, n * .08));
    el.num.oninput = () => { const raw = el.num.value.replace(/\D|^0+(?=\d)/g, "").slice(0, 5); el.num.value = raw; set(+raw || 0, true); };
    el.num.onkeydown = e => { if (e.key === "Enter" && n) { el.num.blur(); go.click(); } };
    if (i === 0 && !g.again) W.sleep(700).then(() => { if (my === run && !n) say("Well? Go on.", 3200); });
    await click(go); el.num.blur(); el.num.readOnly = true; g.v[i] = n; hush();
  }

  // Repair the sum. `lock` = index of the opened fact, or -1.
  async function repair(lock) {
    const v = g.v, F = P.facts; el.count.classList.add("off"); let touched = false, was = SUMS[P.op](v) === 0;
    const bits = F.map((f, i) => i === lock
      ? `<div class="col true"><div class="was">you said<br>${fmt(g.first[i])}</div><div class="v"></div><div class="was">real answer</div><p>${f.short}</p></div>`
      : `<div class="col"><button class="ar" data-i="${i}" data-d="1" aria-label="More: ${f.short}"><svg viewBox="0 0 24 24"><path d="M12 5 3 18h18z"/></svg></button><div class="v"></div><button class="ar" data-i="${i}" data-d="-1" aria-label="Fewer: ${f.short}"><svg viewBox="0 0 24 24"><path d="M12 19 3 6h18z"/></svg></button><p>${f.short}</p></div>`);
    const html = `<div class="cols">${bits[0]}<b>${P.op}</b>${bits[1]}<b>=</b>${bits[2]}</div><button class="big go"></button>`;
    ask("&nbsp;<br>&nbsp;<small>&nbsp;<br>&nbsp;</small>"); panel(html);
    const cols = [...el.panel.querySelectorAll(".col")], box = el.panel.querySelector(".cols"), go = el.panel.querySelector(".go");
    const paint = () => {
      const r = SUMS[P.op](v), ok = r === 0; strip(lock);
      cols.forEach((q, i) => { const d = q.querySelector(".v"), s = fmt(v[i]); d.textContent = s; d.className = "v" + (s.length > 5 ? " s" : s.length > 3 ? " m" : ""); });
      box.classList.toggle("ok", ok);
      el.panel.querySelectorAll(".ar").forEach(b => { const i = +b.dataset.i, t = solve(i, v); b.classList.toggle("help", !ok && t >= .5 && Math.abs(t - v[i]) >= 1 && Math.sign(t - v[i]) === +b.dataset.d); });
      const note = lock < 0 ? P.rule : "Last repair. Now you know one for sure.";
      ask(ok ? `<em>The sum is true.</em> ${P.holds}<small>${lock < 0 ? "But are your numbers? Keep changing them, or open one." : "Still changing your mind? You can."}</small>` : `${P.broken(v)}<small>${note}</small>`, !ok);
      go.disabled = !ok; go.classList.toggle("hot", ok); go.textContent = ok ? (lock < 0 ? "Open one real answer" : "Show me what’s true") : "Which number gives way?";
      W.scene.sum(v, ok); W.topH = $("#sky").offsetTop + el.ask.offsetHeight;
      if (ok && !was) { S.clunk(); buzz(30); W.quake(4); box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump"); if (touched) say(["There.", "Tidy.", "That’ll do."][Math.floor(Math.random() * 3)], 1500); }
      was = ok;
    };
    el.panel.querySelectorAll(".ar").forEach(b => {
      const i = +b.dataset.i, d = +b.dataset.d, T = total(); let pace = 0;
      holdable(b, k => {
        touched = true; const t = solve(i, v), old = v[i]; let x = old, stop = false;
        // With one factor known, the total clicks along in whole pieces.
        const unit = mult() && i === T && lock >= 0 && lock !== T ? v[lock] : 1; k = unit > 1 ? Math.max(1, Math.round(k / unit)) * unit : k;
        x = clamp(old + d * k, 1, MAX);
        if (unit > 1) x = clamp(d > 0 ? Math.floor(x / unit) * unit : Math.ceil(x / unit) * unit, unit, Math.floor(MAX / unit) * unit);
        if (t >= .5 && old !== t && (t - old) * (t - x) <= 0) { // reached (or crossed) the point where the sum is true
          stop = true; x = Math.max(1, Math.round(t));
          if (mult() && i !== T) { // no whole number fits exactly: a tiny remainder goes into the total, a big one stays broken
            if (x === old && x !== t) { stop = false; x = clamp(old + d, 1, MAX); }
            const w = v.slice(); w[i] = x; const s = solve(T, w); if (stop && s <= MAX && Math.abs(s - v[T]) <= v[T] * .03) v[T] = s;
          }
        }
        if (x === old && !stop) return false;
        v[i] = x; S.step(); paint(); return stop ? false : undefined;
      }, s => { if (!pace || s < .3) pace = Math.abs(solve(i, v) - v[i]) / 1.9; return Math.max(5, pace, s * 6); });
    });
    paint(); if (!was) { S.crack(); buzz([40, 30, 60]); W.quake(9); el.panel.querySelector(".cols").classList.add("shake"); }
    await click(go);
  }

  async function openOne() {
    const T = total(), F = P.facts; ask(`Open one.<small>It counts as you guessed it. The other two get one last repair.</small>`);
    panel(`<div class="cols">${F.map((f, i) => `<div class="col"><button class="open" data-i="${i}" ${mult() && i === T ? "disabled>Opens last" : ">Open"}</button><div class="v ${fmt(g.v[i]).length > 5 ? "s" : fmt(g.v[i]).length > 3 ? "m" : ""}">${fmt(g.v[i])}</div><p>${f.short}</p></div>`).join("").replace(/<\/div><div class="col">/, `</div><b>${P.op}</b><div class="col">`).replace(/<\/div><div class="col">(?!.*<div class="col">)/, `</div><b>=</b><div class="col">`)}</div>`);
    say("No peeking.", 2600);
    return new Promise(r => el.panel.querySelectorAll(".open").forEach(b => b.onclick = () => { S.step(); r(+b.dataset.i); }));
  }

  // Count up to the real answer, past (or not quite to) the player's flag.
  async function countUp(i, to, sec, onN) {
    const f = P.facts[i], mine = g.v[i]; let last = 0, passed = false;
    await W.run(RM ? .6 : sec, k => {
      const n = Math.max(k >= 1 ? to : 0, Math.min(to, Math.round(to * (k < .7 ? k * 1.18 : .826 + (1 - Math.pow(1 - (k - .7) / .3, 2)) * .174)))); if (n === last) return;
      const crossed = !passed && n > mine; last = n; onN(n, crossed); S[VOICE[f.icon]](n); if (crossed) { passed = true; S.pass(); }
    });
    return mine;
  }
  function verdict(mine, t, u) {
    if (mine === t) return ["Dead on.", true]; const d = Math.abs(mine - t), r = Math.min(mine, t) / Math.max(mine, t), w = mine > t ? "too many" : "too few";
    return [`You said ${fmt(mine)}. ${fmt(d)} ${w}.`, r >= .85];
  }

  async function reveal(i) {
    const f = P.facts[i]; away(); hush(); ask(f.q); el.count.classList.remove("off"); el.num.value = "0"; fit(f.a); unit(i, 0); el.flag.className = ""; el.flag.textContent = `you: ${fmt(g.v[i])}`; W.scene.clear(); W.scene.solo(i, 0); W.cinema(true); measure();
    await W.sleep(700);
    await countUp(i, f.a, 1.6 + Math.min(2.2, f.a * .06), (n, crossed) => { el.num.value = fmt(n); unit(i, n); W.scene.solo(i, n); if (crossed) el.flag.classList.add("hit"); });
    W.cinema(false); await W.sleep(350); const [txt, good] = verdict(g.v[i], f.a); el.flag.textContent = g.v[i] === f.a ? "you: dead on!" : `you: ${fmt(g.v[i])}`; el.flag.classList.add(good ? "near" : "x"); S.thud(); W.quake(5); el.num.classList.add("bump");
    ask(`${f.truth}.<small>${f.fact} ${txt}</small>`); say(f.mum, 4200);
    const alone = SUMS[P.op](g.v.map((x, j) => j === i ? f.a : x)) === 0;
    panel(`<button class="big go hot">${alone ? "And my sum survives" : "Now fix my sum"}</button>`); await click(el.panel.querySelector(".go")); el.num.classList.remove("bump"); hush();
  }

  async function finale(my) {
    away(); hush(); el.count.classList.add("off"); el.flag.textContent = ""; ask(""); el.strip.innerHTML = ""; W.cinema(true); const F = P.facts, len = F.map(f => fmt(f.a)).join("").length;
    { const w = Math.min(innerWidth, 900) - 36; el.slam.style.fontSize = Math.min(innerWidth >= 760 ? 84 : 60, w / ((len + 2) * .8 + 1.1)) + "px"; } const it = F.map((f, i) => `<div data-i="${i}" class="${i === g.lock ? "lit" : ""}"><span>?</span><small>${i === g.lock ? "opened" : "you: " + fmt(g.v[i])}</small></div>`); el.slam.innerHTML = it[0] + `<div>${P.op}</div>` + it[1] + "<div>=</div>" + it[2]; W.topH = 150; measure(); W.topH = 150; W.layout();
    const slot = i => el.slam.querySelector(`[data-i="${i}"]`);
    await W.sleep(900);
    await W.scene.finale({
      truth: F.map(f => f.a), beat: n => { S.thud(); W.quake(4); },
      count: async (i, to, sec, cb) => { const s = slot(i), b = s.querySelector("span"), sm = s.querySelector("small"); s.classList.add("on"); if (i) s.previousElementSibling.classList.add("on");
        await countUp(i, to, sec, (n, crossed) => { b.textContent = fmt(n); if (crossed) sm.style.color = "#ff9b80"; cb(n); });
        s.classList.add("lit"); b.classList.add("thud"); b.style.display = "inline-block"; S.thud(); W.quake(5); if (g.v[i] === to && i !== g.lock) { sm.textContent = "you: dead on!"; sm.style.color = "#ffd93b"; } },
      launch: () => { S.roar(); S.rain(0); buzz([200, 60, 300]); W.sleep(1100).then(() => { if (my === run) { W.mum.lidT = 1; } }); }
    });
    W.cinema(false); el.slam.querySelectorAll("div").forEach((d, i) => { d.classList.add("on"); W.sleep(i * 90).then(() => { d.classList.add("thud"); S.thud(); }); });
    await W.sleep(620); S.win(); W.quake(6); W.mum.lidT = .55; await W.sleep(1100);
  }

  function title(s) { return s === 100 ? "Every number. Dead on." : s >= 90 ? "Frighteningly true." : s >= 75 ? "More true than not." : s >= 55 ? "Half true. The good half." : s >= 30 ? "A sum from another planet." : "Magnificently untrue."; }
  function quip(s) { return s >= 90 ? "I’d adopt you." : s >= 55 ? "Good human." : "Points for confidence."; }
  async function finish() {
    const end = P.facts.map((f, i) => i === g.lock ? g.first[i] : g.v[i]), s = score(end), s0 = score(g.raw), d = s - s0;
    const how = d > 0 ? `Your first guesses were ${s0}% true. Fixing the sum took you to ${s}%.` : d < 0 ? `Your first guesses were ${s0}% true. You should have argued with the sum: it ended at ${s}%.` : `${s}% true from start to finish.`;
    el.result.style.setProperty("--rt", Math.min(innerHeight * .5, W.L.my - 40 * W.L.ms) + "px"); el.result.hidden = false; el.result.scrollTop = 0;
    el.result.innerHTML = `<h2>${s}% true. ${title(s)}</h2><p class="lead">${how}</p>` + P.facts.map((f, i) => { const [t, good] = verdict(end[i], f.a); return `<div class="fact"><img src="${icon(f.icon)}" alt=""><div><b>${f.truth}</b><p>${f.fact}</p><p class="you ${good ? "good" : ""}">${t}${i === g.lock ? " You opened this one." : ""}</p></div></div>`; }).join("") +
      `<p class="lead" style="border-top:2px solid #0f1a3022;padding-top:14px">${P.lead}</p><div class="btns"><button class="big go hot" id="nx">${P.next}</button><button class="big go" id="cp">Copy my result</button><button class="txt" id="ag">Play this one again</button></div>`;
    say(quip(s), 5000);
    $("#cp").onclick = async () => { const t = `Netto #${P.id}: my sum is ${s}% true (first guess ${s0}%).\n${end.map((x, i) => { const r = close(x, i); return r === 1 ? "🎯" : r >= .85 ? "🟢" : r >= .5 ? "🟡" : "🔴"; }).join(` `)}`; try { await navigator.clipboard.writeText(t); $("#cp").textContent = "Copied"; } catch (e) { $("#cp").textContent = "Copying didn’t work here"; } };
    const pick = await new Promise(r => { $("#nx").onclick = () => r(PUZZLES[(PUZZLES.indexOf(P) + 1) % PUZZLES.length]); $("#ag").onclick = () => r(P); });
    play(pick, pick === P);
  }

  async function play(p, again) {
    const my = ++run; P = p; g = { v: [0, 0, 0], raw: null, first: null, lock: -1, again }; W.g = g;
    el.result.hidden = true; el.slam.innerHTML = ""; hush(); W.clearT = 0; W.windT = 0; S.rain(.045); W.use(P.scene);
    for (let i = 0; i < 3; i++) await guess(i, my);
    g.raw = g.v.slice(); if (P.op === "÷") g.v[0] = Math.max(g.v[0], g.v[1]);
    say(SUMS[P.op](g.v) === 0 ? "Huh. It works." : "That doesn’t add up.", 2600);
    await repair(-1); g.first = g.v.slice();
    g.lock = await openOne(); await reveal(g.lock); g.v[g.lock] = P.facts[g.lock].a;
    await repair(g.lock); await finale(my); await finish();
  }

  // ================= touching the world =================
  addEventListener("pointermove", e => { W.aim = [e.clientX, e.clientY]; }); addEventListener("pointerdown", e => { W.aim = [e.clientX, e.clientY]; S.wake(); W.skip(); }, true);
  const POKE = ["That’s my face.", "Yes. All of it is me.", "Careful. It drools.", "Again? Fine."]; let poke = 0;
  $("#world").addEventListener("pointerdown", e => { if (W.scene && W.scene.tap(e.clientX, e.clientY)) return S.yip(); if (W.hitMum(e.clientX, e.clientY)) { W.mum.poke = 1; if (!el.say.classList.contains("on")) say(POKE[poke++ % 4], 1600); } });
  document.addEventListener("visibilitychange", () => S.rain(document.hidden ? 0 : W.clearT ? 0 : .045));
  addEventListener("resize", () => { measure(); if (g && !el.num.readOnly) fit(g.v.find((x, i) => i) || 0); });
  const want = +new URLSearchParams(location.search).get("p");
  W.layout(); W.start(); play(PUZZLES.find(p => p.id === want) || PUZZLES[0]);
  document.fonts && document.fonts.ready.then(measure);
})();
