// All drawings, made in code. Sprites are drawn once in a 100x100 box and cached.
(function () {
  const INK = "#0f1a30";
  const TAU = Math.PI * 2;
  function path(c, d, fill, stroke, w) {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineJoin = c.lineCap = "round"; c.stroke(p); }
  }
  function ell(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
  }

  const COATS = [
    ["#8493a5", "#5f6d80", "#b9c4d0"], // blue-grey
    ["#c98f5d", "#94623b", "#ecc99f"], // tawny
    ["#4c5160", "#2f3442", "#8b91a1"], // black
    ["#a5604a", "#75402f", "#dca58d"]  // mahogany
  ];

  function pup(c, coat, mood, belt) {
    const [m, d, l] = COATS[coat];
    // tail, body, paws
    path(c, "M70 80 Q84 78 86 66", null, d, 9);
    path(c, "M26 94 Q22 62 50 58 Q78 62 74 94 Z", m);
    path(c, "M38 94 Q34 70 50 66 Q66 70 62 94 Z", l);
    ell(c, 35, 94, 11, 6, l); ell(c, 65, 94, 11, 6, l);
    if (belt) {
      c.lineWidth = 12; c.strokeStyle = "#fff3d6"; c.beginPath(); c.ellipse(50, 74, 27, 13, 0, 0, TAU); c.stroke();
      c.strokeStyle = "#ff7352";
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(50, 74, 27, 13, 0, i * TAU / 4 + .5, i * TAU / 4 + 1.15); c.stroke(); }
    }
    c.save();
    if (mood === "howl") { c.translate(50, 44); c.rotate(-.42); c.translate(-50, -44); }
    // head, then big ears that hang down over it
    path(c, "M22 36 Q22 8 50 8 Q78 8 78 36 Q80 62 50 63 Q20 62 22 36 Z", m);
    path(c, "M50 9 Q44 26 46 40 L54 40 Q56 26 50 9 Z", l);
    path(c, "M30 12 Q8 10 5 38 Q4 62 14 66 Q26 62 27 40 Q27 26 36 15 Z", d);
    path(c, "M70 12 Q92 10 95 38 Q96 62 86 66 Q74 62 73 40 Q73 26 64 15 Z", d);
    // snout with two small jowls
    path(c, "M35 51 Q36 39 50 39 Q64 39 65 51 Q67 63 58 63 Q52 63 50 58 Q48 63 42 63 Q33 63 35 51 Z", l);
    if (mood === "howl") ell(c, 50, 60, 6, 8, "#51232a");
    if (mood === "glad") path(c, "M45 58 H55 V66 Q50 73 45 66 Z", "#ff7352");
    ell(c, 50, 44, 7.5, 5, INK);
    if (mood === "sit") {
      ell(c, 37, 33, 4.6, 5.4, INK); ell(c, 63, 33, 4.6, 5.4, INK);
      ell(c, 38.6, 31, 1.7, 1.9, "#fff"); ell(c, 64.6, 31, 1.7, 1.9, "#fff");
    } else path(c, "M31 34 Q37 27 43 34 M57 34 Q63 27 69 34", null, INK, 3.6);
    c.restore();
  }

  function spark(c) {
    const g = c.createRadialGradient(50, 50, 6, 50, 50, 50);
    g.addColorStop(0, "#ffe45cb0"); g.addColorStop(.55, "#ffc62e38"); g.addColorStop(1, "#ffc62e00");
    c.fillStyle = g; c.fillRect(0, 0, 100, 100);
    path(c, "M58 10 L25 56 H46 L38 92 L76 42 H54 Z", "#ffd93b", INK, 5);
    path(c, "M58 10 L25 56 H46 L38 92 L76 42 H54 Z", "#ffd93b");
    path(c, "M54 24 L35 51 H47", null, "#fff8cf", 5);
  }

  function plane(c, lit) {
    const w = lit ? "#fff8e8" : "#5a6b84", s = lit ? "#c9d3de" : "#43536b", k = lit ? "#7e8b9b" : "#33425a";
    // ogival delta wing, seen from above
    path(c, "M50 2 Q53 10 53.6 22 Q56 40 66 54 Q78 68 84 82 L84 87 L56 86 L50 97 L44 86 L16 87 L16 82 Q22 68 34 54 Q44 40 46.4 22 Q47 10 50 2 Z", w, INK, 2.5);
    path(c, "M54 34 Q57 44 66 54 Q78 68 84 82 L84 87 L56 86 Z", s);
    c.fillStyle = k;
    [28, 37, 58, 67].forEach(x => c.fillRect(x, 76, 6, 13));
    path(c, "M50 72 L50 95", null, k, 3);
    path(c, "M48 13 H52", null, INK, 2.5);
  }

  function flyer(c) {
    const cloth = "#fff3d6", wood = "#a8713f";
    path(c, "M18 70 H86 M22 48 V70 M40 48 V70 M58 48 V70 M10 60 H34 M58 62 H92", null, wood, 2.6);
    path(c, "M14 44 Q40 36 66 44 L66 49 Q40 42 14 49 Z", cloth, INK, 2);
    path(c, "M14 66 Q40 58 66 66 L66 71 Q40 64 14 71 Z", cloth, INK, 2);
    path(c, "M84 46 h7 v24 h-7 Z", cloth, INK, 2);
    path(c, "M4 54 h12 v4 h-12 Z M4 62 h12 v4 h-12 Z", cloth, INK, 1.6);
    path(c, "M70 44 V74", null, "#d8b27e", 4);
    c.save(); c.translate(16, 10); c.scale(.54, .54); pup(c, 1, "glad"); c.restore();
  }

  // Saturn V in a box of any height; x is the centre, y the ground.
  function rocket(c, x, y, h, bright) {
    const w = Math.max(5, h * .1), a = w / 2, W = bright === false ? "#8d9bb0" : "#fff8e8", K = INK, u = h / 100;
    const box = (y0, y1, half, f) => { c.fillStyle = f; c.fillRect(x - half, y - y1 * u, half * 2, (y1 - y0) * u); };
    c.fillStyle = K; c.beginPath(); c.moveTo(x - a * 1.7, y); c.lineTo(x - a, y - 9 * u); c.lineTo(x + a, y - 9 * u); c.lineTo(x + a * 1.7, y); c.fill();
    box(1.5, 38, a, W); box(3, 13, a * .5, K); box(31, 34.5, a, K); box(38, 40, a, K);
    box(40, 62, a, W); box(44, 47, a, K); box(59, 62, a * .5, K);
    c.fillStyle = W; c.beginPath(); c.moveTo(x - a, y - 62 * u); c.lineTo(x - a * .66, y - 66 * u); c.lineTo(x + a * .66, y - 66 * u); c.lineTo(x + a, y - 62 * u); c.fill();
    box(66, 80, a * .66, W); box(70, 74, a * .33, K);
    c.fillStyle = "#c9d3de"; c.beginPath(); c.moveTo(x - a * .66, y - 80 * u); c.lineTo(x - a * .4, y - 88 * u); c.lineTo(x + a * .4, y - 88 * u); c.lineTo(x + a * .66, y - 80 * u); c.fill();
    c.fillStyle = W; c.beginPath(); c.moveTo(x - a * .4, y - 88 * u); c.lineTo(x, y - 93 * u); c.lineTo(x + a * .4, y - 88 * u); c.fill();
    c.fillStyle = "#ff7352"; c.fillRect(x - Math.max(.7, a * .09), y - h, Math.max(1.4, a * .18), 8 * u);
  }

  const DRAW = {
    spark, plane: c => plane(c, true), dark: c => plane(c, false), flyer,
    pup: (c, v) => pup(c, v, "sit"), glad: (c, v) => pup(c, v, "glad"), howl: (c, v) => pup(c, v, "howl"),
    belt: (c, v) => pup(c, v, "sit", true), beltglad: (c, v) => pup(c, v, "glad", true),
    rocket: c => { c.translate(50, 0); c.scale(3.2, 1); rocket(c, 0, 98, 96); }
  };
  const cache = {};
  function sprite(kind, v) {
    const key = kind + (v || 0);
    if (!cache[key]) {
      const e = cache[key] = document.createElement("canvas"); e.width = e.height = 160;
      const c = e.getContext("2d"); c.scale(1.6, 1.6); DRAW[kind](c, v || 0);
    }
    return cache[key];
  }

  // The mother. Origin = middle of her paws; about 200 wide, 220 tall.
  // o: look [-1..1], lid 0..1 (open), mouth 0..1, wind 0..1, poke 0..1, happy
  function mum(c, t, o) {
    const m = "#66758a", d = "#4a576a", dd = "#374253", l = "#8494a8", breathe = Math.sin(t * 1.5) * 1.6;
    const wob = Math.sin(t * 34) * 9 * o.wind + Math.sin(t * 22) * 5 * o.poke, back = -o.wind * 9;
    c.save();
    ell(c, 0, -2, 104, 11, "#0a122470");
    // haunches and body: a mountain
    path(c, "M-98 -4 Q-108 -62 -66 -92 L66 -92 Q108 -62 98 -4 Z", d);
    c.save(); c.translate(0, -breathe);
    path(c, "M-72 -4 Q-86 -84 -48 -128 L48 -128 Q86 -84 72 -4 Z", m);
    path(c, "M-56 -72 Q-62 -40 -52 -22 M56 -72 Q62 -40 52 -22", null, d, 4);
    c.restore();
    // chest, legs and paws
    path(c, "M-32 -110 Q-42 -56 -20 -30 L20 -30 Q42 -56 32 -110 Z", l);
    path(c, "M-52 -66 Q-58 -24 -52 -4 L-16 -4 Q-14 -34 -20 -60 Z M52 -66 Q58 -24 52 -4 L16 -4 Q14 -34 20 -60 Z", m);
    path(c, "M-60 -2 Q-62 -20 -36 -20 Q-10 -20 -12 -2 Z M60 -2 Q62 -20 36 -20 Q10 -20 12 -2 Z", l);
    path(c, "M-44 -3 V-12 M-28 -3 V-12 M44 -3 V-12 M28 -3 V-12", null, d, 3);
    // dewlap: folds and folds of neck
    c.save(); c.translate(wob * .35, -breathe * 1.4 + back);
    path(c, "M-52 -120 Q-58 -80 -30 -70 Q0 -56 30 -70 Q58 -80 52 -120 Z", d);
    path(c, "M-40 -92 Q0 -66 40 -92 M-30 -80 Q0 -60 30 -80", null, dd, 4);
    // ears
    const e = o.wind * 24;
    path(c, `M-50 -196 Q${-88 - e} ${-190 - e} ${-84 - e} ${-146 - e} Q-70 -138 -54 -158 Z M50 -196 Q${88 + e} ${-190 - e} ${84 + e} ${-146 - e} Q70 -138 54 -158 Z`, dd);
    // skull
    path(c, "M-60 -150 Q-68 -212 -24 -212 Q0 -207 24 -212 Q68 -212 60 -150 Q56 -112 0 -108 Q-56 -112 -60 -150 Z", m);
    // forehead wrinkles
    path(c, "M-34 -200 Q-14 -190 -5 -202 M34 -200 Q14 -190 5 -202 M-44 -190 Q-18 -176 -4 -190 M44 -190 Q18 -176 4 -190 M-9 -184 Q-4 -174 -8 -166 M9 -184 Q4 -174 8 -166", null, d, 4);
    // eyes
    for (const s of [-1, 1]) {
      const ex = s * 29, ey = -163;
      ell(c, ex, ey + 2, 13, 11, "#c96f62"); // droopy red lid
      ell(c, ex, ey, 12, 9.5, "#fff3d6");
      c.save(); c.beginPath(); c.ellipse(ex, ey, 12, 9.5, 0, 0, TAU); c.clip();
      const px = ex + o.look[0] * 5, py = ey + 1 + o.look[1] * 3;
      ell(c, px, py, 7, 7, "#e39a12"); ell(c, px, py, 3.6, 3.6, INK); ell(c, px + 2, py - 2.4, 1.5, 1.5, "#fff");
      c.restore();
      const shut = 1 - o.lid;
      c.save(); c.beginPath(); c.ellipse(ex, ey, 14, 12, 0, 0, TAU); c.clip();
      c.fillStyle = l; c.save(); c.translate(ex, ey - 13 + shut * 22); c.rotate(s * .2); c.fillRect(-20, -24, 40, 24); c.restore(); c.restore();
      path(c, `M${ex - s * 17} ${ey - 7 + shut * 5} Q${ex} ${ey - 21 + shut * 5} ${ex + s * 17} ${ey - 1}`, null, d, 5);
      path(c, `M${ex - s * 13} ${ey + 14} Q${ex} ${ey + 21} ${ex + s * 15} ${ey + 11}`, null, d, 3.4);
    }
    // mouth
    if (o.mouth > .04) path(c, `M-25 -124 Q0 ${-110 + o.mouth * 38} 25 -124 Z`, "#51232a");
    if (o.mouth > .3) ell(c, 0, -122 + o.mouth * 15, 11, 6 * o.mouth, "#ff7352");
    // jowls: the best part
    const j = wob, f = o.wind * 16;
    path(c, `M0 -146 Q-40 -150 -50 -126 Q${-62 - f - j} ${-98 - f} ${-42 - f - j} ${-88 - f} Q-24 ${-84 - f * .5} -15 -110 Q-6 -120 0 -122 Z`, l);
    path(c, `M0 -146 Q40 -150 50 -126 Q${62 + f - j} ${-98 - f} ${42 + f - j} ${-88 - f} Q24 ${-84 - f * .5} 15 -110 Q6 -120 0 -122 Z`, l);
    path(c, "M0 -132 V-121 M-34 -124 h.1 M-26 -116 h.1 M-38 -113 h.1 M34 -124 h.1 M26 -116 h.1 M38 -113 h.1", null, d, 3.4);
    path(c, "M-17 -147 Q-17 -157 0 -157 Q17 -157 17 -147 Q14 -134 0 -132 Q-14 -134 -17 -147 Z", INK);
    ell(c, -5, -152, 6, 2.2, "#56647a");
    // drool, on schedule
    const q = (t * .16) % 1;
    if (q < .72 && !o.wind) {
      const len = q * 26; path(c, `M-40 -90 V${-90 + len}`, null, "#cfe3efb0", 3); ell(c, -40, -88 + len, 3.4, 4.6, "#cfe3efd0");
    }
    c.restore(); c.restore();
  }

  // Backdrop, drawn once per size. mode: "storm" | "clear"
  function backdrop(W, H, hy, mode) {
    const e = document.createElement("canvas"), q = .75; e.width = Math.ceil(W * q); e.height = Math.ceil(H * q);
    const c = e.getContext("2d"); c.scale(q, q);
    const storm = mode === "storm", g = c.createLinearGradient(0, 0, 0, hy + 40);
    (storm ? [[0, "#131f3a"], [.5, "#24405c"], [.82, "#4d6f7c"], [1, "#c98d5b"]] : [[0, "#173a73"], [.4, "#3f6fa6"], [.74, "#f0a07c"], [1, "#ffd98a"]])
      .forEach(s => g.addColorStop(s[0], s[1]));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!storm) {
      const sx = W / 2 - Math.min(W, 700) * .27, s = c.createRadialGradient(sx, hy - 4, 20, sx, hy - 4, 230);
      s.addColorStop(0, "#fff3c0"); s.addColorStop(.2, "#ffe49acc"); s.addColorStop(1, "#ffd98a00");
      c.fillStyle = s; c.fillRect(0, 0, W, H); ell(c, sx, hy - 4, 44, 44, "#fff6d0");
    }
    const hill = (base, amp, len, ph, col) => {
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, base - Math.sin((x - W / 2) / len + ph) * amp - Math.sin((x - W / 2) / len * 2.3 + ph) * amp * .3);
      c.lineTo(W + 8, H); c.fillStyle = col; c.fill();
    };
    hill(hy - 4, 20, 90, 1, storm ? "#38566a" : "#b97c78"); hill(hy + 14, 15, 130, 3, storm ? "#2a4558" : "#6f6b80");
    hill(hy + 40, 24, Math.max(150, W / 5), 1.2, storm ? "#25483f" : "#4a7a4c");
    const f = c.createLinearGradient(0, hy + 60, 0, H); f.addColorStop(0, storm ? "#25483f" : "#4a7a4c"); f.addColorStop(1, storm ? "#10252c" : "#23503f");
    c.fillStyle = f; c.fillRect(0, hy + 60, W, H);
    // grass tufts
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    c.strokeStyle = storm ? "#3d6a55" : "#7fae5a"; c.lineWidth = 2; c.lineCap = "round";
    for (let i = 0; i < W * H / 5200; i++) {
      const x = rnd() * W, y = hy + 62 + rnd() * (H - hy - 60), k = 3 + (y - hy) / 90;
      c.beginPath(); c.moveTo(x - k, y - k); c.lineTo(x, y); c.lineTo(x + .3 * k, y - k * 1.5); c.moveTo(x, y); c.lineTo(x + k * 1.2, y - k * .8); c.stroke();
    }
    return e;
  }
  function cloud(w, h, seed, a, b) {
    const e = document.createElement("canvas"); e.width = w; e.height = h; const c = e.getContext("2d");
    let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, blobs = [];
    for (let i = 0; i < 11; i++) { const x = w * (.24 + .52 * i / 10); blobs.push([x, h * (.52 - .2 * Math.sin(Math.PI * i / 10)) + rnd() * h * .08, h * (.16 + rnd() * .13)]); }
    blobs.forEach(q => ell(c, q[0], q[1] + 5, q[2] * 1.45, q[2], b));
    blobs.forEach(q => ell(c, q[0], q[1] - 6, q[2] * 1.3, q[2] * .82, a));
    return e;
  }
  window.Art = { sprite, mum, rocket, backdrop, cloud, ell, path, INK, icon: k => sprite(k, k === "pup" ? 0 : 1).toDataURL() };
})();
