/* The winter night behind the page, for "Let it snow". It has the same controls as js/sea.js, so the page can use either.
   Scrolling is the way down: the moon and a sleigh at the top, then mountains, a village, a forest, and at the bottom
   a fir that lights up when you reach it. A click throws up snow; on the fir it hangs a bauble. */
window.WinterEngine = function (cv, fx, opts) {
  'use strict';
  const B = window.Brush(opts.INK), { css, mix, clamp, ease, rnd, reseed, brush, NIGHT, SNOW, PINE, RED, GOLD, SHADE } = B;
  const g = cv.getContext('2d'), f = fx.getContext('2d'), still = !!opts.still, small = Math.min(innerWidth, innerHeight) < 600;
  if (!g || !f) return null;
  const DUSK = mix(NIGHT, PINE, 0.62), FAR = mix(NIGHT, PINE, 0.95), DIMSNOW = mix(PINE, SNOW, 0.42);
  let W = 1, H = 1, D = 1, L = {}, T = 0, P = 0, last = 0, raf = 0, level = 1.4, vis = 1, lit = 0, awake = false, wind = 0.3, gust = 0, px = 0.5, stale = false, moonAt = null;
  const flakes = [], puffs = [], baubles = [], lights = [];

  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * D); c.height = Math.ceil(h * D); const x = c.getContext('2d'); x.scale(D, D); return [c, x]; };
  /* a fir, but in the half light: its snow is not white */
  function fir(c, x, y, h, dark, snow) {
    c.fillStyle = css(dark); c.fillRect(x - h * 0.011, y - h * 0.9, h * 0.022, h * 0.92);
    const rows = 15;
    for (let i = 0; i < rows; i++) {
      const k = i / (rows - 1), yy = y - h * (1 - k * 0.86), w = h * (0.018 + 0.225 * k ** 0.9) * (0.82 + rnd() * 0.36), sag = h * (0.03 + 0.045 * k);
      for (const s of [-1, 1]) { const l = w * (0.86 + rnd() * 0.28); brush(c, x - s * w * 0.12, yy, x + s * l, yy + sag, h * (0.032 + 0.046 * k), dark, { dry: 0.42, bend: s * h * 0.01 }); brush(c, x - s * w * 0.06, yy - h * 0.006, x + s * l * 0.92, yy + sag * 0.82, h * (0.009 + 0.018 * k), snow, { dry: 0.8, bend: s * h * 0.012 }); }
    }
  }
  function ridgeLine(w, amp, k, ph) { const p = []; for (let x = -6; x <= w + 8; x += 5) { const q = x / H; p.push([x, amp * (1.1 - 0.62 * Math.abs(Math.sin(q * k + ph)) ** 0.8 - 0.30 * Math.abs(Math.sin(q * k * 2.3 + ph * 2)) - 0.10 * Math.sin(q * k * 7 + ph) - rnd() * 0.02)]); } return p; }
  function build() {
    reseed(41); const m = Math.max(W, 700), lo = small ? 0.8 : 1; let c, x;
    /* night, with long pale strokes */
    [c, x] = sheet(W, H * 1.7);
    for (let i = 0; i < 24; i++) { const y = H * 1.7 * (i + rnd() * 0.8) / 24, l = m * (0.4 + rnd() * 0.7); brush(x, m * (rnd() * 1.1 - 0.35), y, m * (rnd() * 0.4) + l, y - l * 0.02, H * (0.02 + rnd() * 0.05), mix(NIGHT, PINE, 0.55), { dry: 0.95, a: 0.18 + rnd() * 0.25 }); }
    for (let i = 0; i < 90; i++) { x.fillStyle = css(SNOW, 0.25 + rnd() * 0.6); x.beginPath(); x.arc(rnd() * W, rnd() * H * 1.0, 0.5 + rnd() * 1.1, 0, 7); x.fill(); }
    L.sky = c;
    moonAt = opts.world().moon;
    { const r = moonAt ? moonAt[2] : Math.min(H * 0.21, W * 0.27); [c, x] = sheet(r * 2.5, r * 2.5); B.moon(x, r * 1.25, r * 1.25, r); L.moon = c; L.mr = r; }
    /* mountains: dark, with snow laid down their left sides */
    [c, x] = sheet(W, H * 0.9);
    for (const [amp, k, ph, col, sn, oy] of [[H * 0.34, 3.1, 0.4, mix(NIGHT, PINE, 0.70), mix(PINE, SNOW, 0.26), 0], [H * 0.27, 4.3, 2.1, mix(NIGHT, PINE, 0.42), mix(PINE, SNOW, 0.18), H * 0.10]]) {
      const p = ridgeLine(W, amp, k, ph); x.fillStyle = css(col); x.beginPath(); x.moveTo(-6, H); for (const [a, b] of p) x.lineTo(a, b + oy); x.lineTo(W + 8, H); x.fill();
      for (let i = 2; i < p.length - 2; i += 2) { const s = p[i + 1][1] - p[i - 1][1]; if (s < 1.2) brush(x, p[i][0], p[i][1] + oy, p[i][0] - H * (0.02 + rnd() * 0.05), p[i][1] + oy + H * (0.03 + rnd() * 0.10), H * 0.010, sn, { dry: 0.95, hairs: 5, a: 0.8 }); }
      for (let i = 0; i < 9; i++) { const y = oy + amp * (1.0 + i * 0.16); brush(x, rnd() * W - m * 0.2, y, rnd() * W + m * 0.4, y, H * 0.05, col, { dry: 0.9, a: 0.7 }); }
    }
    L.far = c;
    /* the village */
    [c, x] = sheet(W, H * 0.8); L.win = [];
    { const top = a => H * (0.13 + 0.030 * Math.sin(a / H * 3.4 + 1) + 0.012 * Math.sin(a / H * 9)); x.fillStyle = css(DUSK); x.beginPath(); x.moveTo(-6, H); for (let a = -6; a < W + 8; a += 5) x.lineTo(a, top(a)); x.lineTo(W + 8, H); x.fill();
      for (let a = 0; a < W; a += 5 + rnd() * 9) if (Math.sin(a / H * 7) > 0.1) B.flick(x, a, top(a) + 3, H * (0.018 + rnd() * 0.030), DUSK);
      const n = small ? 5 : 11; for (let i = 0; i < n; i++) {
        const a = W * (0.06 + 0.88 * (i + 0.5 * rnd()) / n), s = H * (0.028 + rnd() * 0.022), y = top(a) + H * 0.016 + rnd() * H * 0.05, w = s * (1.1 + rnd() * 0.7);
        x.fillStyle = css(mix(NIGHT, PINE, 0.18)); x.fillRect(a - w / 2, y - s * 0.62, w, s * 0.75); x.fillRect(a + w * 0.18, y - s * 1.40, s * 0.16, s * 0.6);
        x.fillStyle = css(DIMSNOW); x.beginPath(); x.moveTo(a - w * 0.66, y - s * 0.56); x.quadraticCurveTo(a - w * 0.3, y - s * 0.85, a, y - s * 1.28); x.quadraticCurveTo(a + w * 0.3, y - s * 0.85, a + w * 0.66, y - s * 0.56); x.quadraticCurveTo(a, y - s * 0.72, a - w * 0.66, y - s * 0.56); x.fill();
        for (let q = 0; q < 2; q++) if (rnd() < 0.85) L.win.push([a + w * (q ? 0.10 : -0.30), y - s * 0.40, s * 0.20, s * 0.24, rnd() * 9]);
        L.win.push([a + w * 0.26, y - s * 1.5, 0, s, rnd() * 9]); /* smoke starts here */
      } }
    L.mid = c;
    /* the forest */
    [c, x] = sheet(W, H * 0.95);
    { const top = a => H * (0.42 + 0.020 * Math.sin(a / H * 4 + 2)); const n = small ? 7 : 15, q = Array.from({ length: n }, (_, i) => [W * (i + 0.2 + rnd() * 0.6) / n, H * (0.17 + rnd() * 0.22)]).sort((a, b) => a[1] - b[1]);
      for (const [a, h] of q) fir(x, a, top(a) + H * 0.02, h, mix(NIGHT, PINE, 0.12), mix(PINE, SNOW, 0.30));
      x.fillStyle = css(mix(NIGHT, PINE, 0.12)); x.beginPath(); x.moveTo(-6, H); for (let a = -6; a < W + 8; a += 5) x.lineTo(a, top(a) + H * 0.01); x.lineTo(W + 8, H); x.fill(); }
    L.wood = c;
    /* the ground and the big fir */
    [c, x] = sheet(W, H * 0.45); L.top = a => H * (0.045 - 0.026 * Math.exp(-(((a - W * tx()) / (H * 0.5)) ** 2)) + 0.007 * Math.sin(a / H * 5));
    x.fillStyle = css(mix(PINE, SNOW, 0.80)); x.beginPath(); x.moveTo(-6, H); for (let a = -6; a < W + 8; a += 4) x.lineTo(a, L.top(a) + rnd() * 1.5); x.lineTo(W + 8, H); x.fill();
    for (let i = 0; i < 26; i++) { const a = rnd() * W * 1.1 - W * 0.05, y = L.top(a) + H * (0.02 + 0.3 * rnd()), l = H * (0.1 + rnd() * 0.35); brush(x, a, y, a + l, y + l * 0.03, H * (0.004 + rnd() * 0.012), SHADE, { dry: 0.95, a: 0.6 }); }
    L.ground = c;
    { const h = H * 0.98 * lo; [c, x] = sheet(h * 0.62, h * 1.04); reseed(7); fir(x, h * 0.31, h * 1.02, h * 0.97, mix(NIGHT, PINE, 0.10), mix(PINE, SNOW, 0.62)); L.fir = c; L.fh = h;
      lights.length = 0; for (let i = 0; i < 46; i++) { const k = (i + 0.5) / 46, q = 0.20 * k ** 0.92 + 0.012, a = i * 2.39996; lights.push({ x: Math.sin(a) * q * 0.98, y: -(1 - k * 0.86) * 0.97 + 0.035 + Math.abs(Math.sin(a)) * 0.030 * (1 + k), c: i % 5 === 1 ? RED : i % 5 === 3 ? SNOW : GOLD, k, ph: i * 1.7 }); } }
    /* one soft dot of light, reused for every lamp */
    L.glow = {}; for (const [n, col] of [['g', GOLD], ['r', RED], ['s', SNOW]]) { const q = document.createElement('canvas'); q.width = q.height = 64; const y = q.getContext('2d'), r = y.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, css(col, 0.75)); r.addColorStop(0.35, css(col, 0.22)); r.addColorStop(1, css(col, 0)); y.fillStyle = r; y.fillRect(0, 0, 64, 64); L.glow[n] = q; }
  }
  const tx = () => (W < 760 ? 0.72 : 0.775);
  const groundY = () => H * (0.875 + (1 - P) * 2.6);

  function size() {
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; D = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (W * H)));
    for (const c of [cv, fx]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
    build();
    if (!flakes.length) { const n = small ? 130 : 260; for (let i = 0; i < n; i++) flakes.push({ x: rnd(), y: rnd(), z: rnd() ** 1.7, a: rnd() * 6, s: rnd() }); }
  }

  /* two reindeer, a sleigh, and someone with a red scarf */
  function sleigh(x, y, s) {
    g.save(); g.translate(x, y + Math.sin(T * 1.7) * s * 0.12); g.rotate(-0.10 + Math.sin(T * 1.7 + 1) * 0.03); g.scale(s, s);
    const ink = css(L.over ? NIGHT : SHADE); g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';
    const line = (d, w) => { g.lineWidth = w; g.stroke(new Path2D(d)); }, fill = d => g.fill(new Path2D(d));
    for (let i = 0; i < 2; i++) { g.save(); g.translate(-2.5 + i * 1.35, 0); const r = Math.sin(T * 9 + i * 1.6) * 0.16;
      fill('M-.42 -.06C-.36 -.24 .20 -.26 .36 -.14C.44 -.04 .40 .12 .26 .12C.06 .06 -.16 .12 -.34 .10C-.46 .08 -.46 0 -.42 -.06Z'); fill('M-.40 .02C-.52 -.14 -.58 -.30 -.60 -.40L-.80 -.36C-.84 -.42 -.80 -.48 -.72 -.52L-.60 -.60C-.52 -.60 -.48 -.52 -.44 -.42C-.40 -.28 -.32 -.16 -.24 -.12Z');
      line(`M-.34 .08L${(-0.56 - r).toFixed(2)} .30L${(-0.44 - r * 1.6).toFixed(2)} .46M-.28 .08L${(-0.40 + r).toFixed(2)} .32L${(-0.56 + r).toFixed(2)} .44M.28 .08L${(0.42 + r).toFixed(2)} .28L${(0.60 + r).toFixed(2)} .42M.22 .08L${(0.22 - r).toFixed(2)} .32L${(0.40 - r).toFixed(2)} .46`, 0.055);
      line('M-.56 -.58C-.52 -.76 -.40 -.86 -.30 -.90M-.52 -.72L-.38 -.72M-.46 -.80L-.48 -.94M-.62 -.60C-.62 -.76 -.58 -.88 -.52 -.98', 0.035); g.restore(); }
    line('M-1.0 -.10Q-.2 -.22 .62 -.06', 0.022); line('M.36 .50Q.20 .50 .22 .36M.30 .50H1.72M.62 .50V.36M1.40 .50V.36', 0.05);
    fill('M.44 -.10C.46 .20 .56 .38 .84 .38L1.40 .38C1.66 .36 1.78 .02 1.80 -.40C1.66 -.30 1.52 -.12 1.36 -.08C1.02 .02 .74 -.02 .60 -.14C.54 -.20 .46 -.18 .44 -.10Z');
    fill('M.86 -.02C.84 -.24 .92 -.40 1.02 -.40C1.14 -.40 1.22 -.20 1.24 -.02Z'); g.beginPath(); g.arc(1.02, -0.50, 0.125, 0, 7); g.fill(); line('M1.08 -.56Q1.34 -.66 1.60 -.52', 0.07);
    g.strokeStyle = css(RED); line(`M.94 -.38Q1.10 -.34 1.16 -.40Q1.46 ${(-0.42 + 0.06 * Math.sin(T * 6)).toFixed(3)} 1.86 ${(-0.34 + 0.10 * Math.sin(T * 6 - 1)).toFixed(3)}`, 0.10);
    g.restore();
  }
  const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.24 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (level < 1.25) { drift(); return; }
    const put = (c, y) => { if (y < H && y + c.height / D > 0) g.drawImage(c, 0, Math.round(y * D)); };
    g.fillStyle = css(mix(NIGHT, DUSK, clamp(P * 1.2 - 0.1) * 0.75)); g.fillRect(0, 0, cv.width, cv.height);
    put(L.sky, -P * H * 0.7);
    g.setTransform(D, 0, 0, D, 0, 0);
    /* the moon hangs right behind the picture, like a halo, and is left behind on the way down */
    const [hx, hy] = moonAt || [W * 0.7, H * 0.37], mx = hx, my = hy - P * H * 1.5;
    if (my > -L.mr * 1.4) g.drawImage(L.moon, mx - L.mr * 1.25, my - L.mr * 1.25, L.mr * 2.5, L.mr * 2.5);
    { /* the sleigh crosses the moon again and again */
      const s = H * (small ? 0.026 : 0.036), k = (T * 0.045 + 0.32) % 1, x = W * 1.2 - k * W * 1.5, y = my + L.mr * 0.12 + (x - mx) * 0.10; L.over = Math.hypot(x - s * 0.4 - mx, y - my) < L.mr * 0.92; if (y > -s * 2 && y < H + s) sleigh(x, y, s); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    put(L.far, H * (0.34 + (1 - P) * 0.95));
    const my2 = H * (0.50 + (1 - P) * 1.45); put(L.mid, my2);
    g.setTransform(D, 0, 0, D, 0, 0);
    if (my2 < H) for (const [x, y, w, h, ph] of L.win) {
      if (w) { const a = 0.72 + 0.28 * Math.sin(T * 1.3 + ph) * Math.sin(T * 0.37 + ph * 2); g.globalAlpha = a; g.fillStyle = css(GOLD); g.fillRect(x, my2 + y, w, h); g.globalAlpha = a * 0.55; g.drawImage(L.glow.g, x + w / 2 - h * 2.4, my2 + y + h / 2 - h * 2.4, h * 4.8, h * 4.8); g.globalAlpha = 1; }
      else for (let i = 0; i < 5; i++) { const k = (T * 0.10 + i / 5 + ph) % 1; g.fillStyle = css(DIMSNOW, 0.30 * (1 - k)); g.beginPath(); g.arc(x + (wind * 60 + 14) * k * k + Math.sin(k * 7 + ph) * 3, my2 + y - k * h * 2.6, h * (0.07 + 0.20 * k), 0, 7); g.fill(); }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    put(L.wood, H * (0.46 + (1 - P) * 2.0));
    g.setTransform(D, 0, 0, D, 0, 0);
    const gy = groundY(), fx0 = W * tx(), base = gy + L.top(fx0) + H * 0.02, fh = L.fh;
    if (base - fh < H) {
      g.drawImage(L.fir, fx0 - fh * 0.31, base - fh * 1.02, L.fir.width / D, L.fir.height / D);
      const beat = opts.beat();
      for (const l of lights) { const on = clamp((lit - (1 - l.k) * 0.80) * 9); const x = fx0 + l.x * fh, y = base + l.y * fh, r = fh * 0.0068; if (!on) { g.fillStyle = css(mix(NIGHT, l.c, 0.35)); g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); continue; }
        const tw = (0.72 + 0.28 * Math.sin(T * 2.1 + l.ph)) * on * (1 + beat * 0.6), q = r * 7 * tw; g.drawImage(L.glow[l.c === RED ? 'r' : l.c === GOLD ? 'g' : 's'], x - q, y - q, q * 2, q * 2); g.fillStyle = css(mix(l.c, SNOW, 0.35)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      for (const b of baubles) { const x = fx0 + b.x * fh, y = base + b.y * fh, r = fh * 0.0155 * Math.min(1, b.age * 6), a = Math.sin(T * 2 + b.ph) * 0.10 * Math.exp(-b.age * 0.3); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = css(GOLD); g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, -r * 1.8); g.lineTo(0, -r); g.stroke(); g.fillStyle = css(b.c); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = css(SNOW, 0.85); g.beginPath(); g.ellipse(-r * 0.32, -r * 0.36, r * 0.22, r * 0.13, -0.7, 0, 7); g.fill(); g.restore(); }
      const top = clamp((lit - 0.86) * 8), sy = base - fh * 0.985; if (top > 0) { const q = fh * 0.17 * top * (1 + beat * 0.25); g.drawImage(L.glow.g, fx0 - q, sy - q, q * 2, q * 2); } star(g, fx0, sy, fh * (0.030 + 0.012 * top), css(top > 0 ? mix(GOLD, SNOW, 0.3 * top) : mix(NIGHT, GOLD, 0.45)));
    }
    g.setTransform(1, 0, 0, 1, 0, 0); put(L.ground, gy); g.setTransform(D, 0, 0, D, 0, 0);
    fall(g, false);
    if (vis < 1) { g.globalAlpha = (1 - vis) ** 1.5; g.fillStyle = css(SNOW); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function fall(c, near) {
    const w = wind + gust, u = Math.min(W, H);
    c.fillStyle = css(SNOW);
    for (const q of flakes) { if ((q.z > 0.80) !== near) continue; const r = u * (0.0011 + 0.0046 * q.z ** 1.4), v = 0.05 + 0.16 * q.z; c.globalAlpha = (near ? 0.62 : 0.35 + 0.6 * q.z) * vis; c.beginPath(); c.ellipse(q.x * W, q.y * H, r * (1.15 + Math.abs(w) * 0.5), r, Math.atan2(v, w * 0.09), 0, 7); c.fill(); }
    if (near) for (const p of puffs) { c.globalAlpha = clamp(1.4 - p.age * 1.6) * vis; c.beginPath(); c.arc(p.x * W, p.y * H, u * p.r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  /* the blizzard that covers the page, and sinks away again when it thaws */
  function drift() {
    g.clearRect(0, 0, cv.width, cv.height); g.setTransform(D, 0, 0, D, 0, 0);
    const y = x => H * (1 - level) + H * (0.030 * Math.sin(x / H * 4.1 + T * 1.6) + 0.018 * Math.sin(x / H * 9.7 - T * 2.3) + 0.006 * Math.sin(x / H * 31 + T * 5));
    g.fillStyle = css(SHADE); g.beginPath(); g.moveTo(0, H + 9); for (let x = -8; x <= W + 8; x += 6) g.lineTo(x, y(x + 60) - H * 0.022); g.lineTo(W, H + 9); g.fill();
    g.fillStyle = css(SNOW); g.beginPath(); g.moveTo(0, H + 9); for (let x = -8; x <= W + 8; x += 6) g.lineTo(x, y(x)); g.lineTo(W, H + 9); g.fill();
    const n = small ? 90 : 210; for (let i = 0; i < n; i++) { const a = (i * 0.61803) % 1, b = (i * 0.75488 + T * (0.5 + a)) % 1, x = ((a * 1.6 + T * (0.9 + (i % 7) * 0.16)) % 1.3 - 0.15) * W, yy = y(x) - b ** 2.2 * H * 0.75; g.globalAlpha = 1 - b; g.beginPath(); g.ellipse(x, yy, H * (0.004 + 0.007 * a), H * (0.0016 + 0.002 * a), -0.35, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (stale) { stale = false; size(); }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    const p = opts.world().p; P += (p - P) * (1 - Math.exp(-dt * 9));
    wind = 0.35 + 0.22 * Math.sin(T * 0.31) + 0.12 * Math.sin(T * 0.83); gust *= 1 - Math.min(1, dt * 1.4);
    const w = wind + gust;
    for (const q of flakes) { const v = 0.05 + 0.16 * q.z; q.y += v * dt; q.x += (w * 0.09 * (0.5 + q.z) + 0.010 * Math.sin(T * 1.2 + q.a)) * dt * H / W; if (q.y > 1.03) { q.y = -0.03; q.x = q.s * 1.2 - 0.15; } if (q.x > 1.06) q.x -= 1.12; if (q.x < -0.06) q.x += 1.12; }
    for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.age += dt; q.vy += 0.75 * dt; q.vx *= 1 - 1.4 * dt; q.x += q.vx * dt * H / W; q.y += q.vy * dt; if (q.age > 0.9) puffs.splice(i, 1); }
    for (const b of baubles) b.age += dt;
    /* the fir lights up from the bottom when you get to it */
    lit = clamp(lit + (P > 0.90 ? dt * 0.62 : -dt * 1.6));
    if (lit > 0.95 && !awake) { awake = true; if (opts.onWake) opts.onWake(); }
    if (P < 0.5) awake = false;
    draw();
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height);
    if (level > 1.2) { f.setTransform(D, 0, 0, D, 0, 0); fall(f, true); }
  }
  const api = {
    start() { if (raf) return; size(); P = opts.world().p; if (still) { api.redraw(); return; } last = performance.now(); raf = requestAnimationFrame(step); },
    stop() { cancelAnimationFrame(raf); raf = 0; lit = 0; awake = false; baubles.length = 0; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height); },
    redraw() { P = opts.world().p; lit = P > 0.9 ? 1 : 0; draw(); },
    level(v) { level = v; }, show(v) { vis = v; },
    resize() { if (still) { size(); api.redraw(); } else stale = true; },
    point(x) { const n = x / W; gust = Math.max(-3, Math.min(3, gust + (n - px) * 6)); px = n; },
    poke(x, y) {
      const fh = L.fh, fx0 = W * tx(), base = groundY() + L.top(fx0) + H * 0.02, bx = (x - fx0) / fh, by = (y - base) / fh, k = clamp((by + 0.97) / 0.84);
      if (by > -0.95 && by < -0.08 && Math.abs(bx) < 0.02 + 0.215 * k) { baubles.push({ x: bx, y: by, c: [RED, GOLD, opts.INK.violet, SNOW][baubles.length % 4], age: 0, ph: baubles.length * 2 }); if (baubles.length > 60) baubles.shift(); return true; }
      for (let i = 0; i < 22; i++) { const a = -Math.PI * (0.1 + 0.8 * Math.random()), v = 0.10 + 0.42 * Math.random(); puffs.push({ x: x / W, y: y / H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.0016 + 0.0052 * Math.random() ** 2, age: Math.random() * 0.15 }); }
      return false;
    }
  };
  return api;
};
