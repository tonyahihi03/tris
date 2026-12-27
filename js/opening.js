/* The opening: a girl with a pistol in the snow, in front of a very large moon. All of it is drawn here, there is no
   picture or video behind it. The wind follows the pointer. When Start is pressed she turns the gun on you and fires,
   the bullet hits your screen, and the page is behind the broken glass.
   Lengths inside the figure are fractions of her height; she stands on y = 1 and looks to the left. */
window.Opening = function (cv, glassCv, INK) {
  'use strict';
  const g = cv.getContext('2d', { alpha: false });
  if (!g) return null;
  const css = (c, a = 1) => `rgb(${c.map(v => Math.round(v * 255)).join(' ')} / ${a})`;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const NIGHT = INK.void, SNOW = INK.ink, PINE = INK.shrine, RED = INK.red, GOLD = INK.gold, SHADE = mix(INK.ink, INK.shrine, 0.30), DIM = mix(INK.void, INK.shrine, 0.55);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = k => k * k * (3 - 2 * k);

  let W = 1, H = 1, D = 1, back = null, front = null;
  const moon = { x: 0, y: 0, r: 0 }, girl = { x: 0, y: 0, h: 0 };

  /* a dry brush line: a bundle of hairs side by side that run out of ink at different moments */
  function brush(c, x0, y0, x1, y1, w, col, { dry = 0.5, bend = 0, hairs = Math.max(6, Math.round(w / 1.6)), a = 1 } = {}) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    c.strokeStyle = css(col, a); c.lineCap = 'round';
    for (let i = 0; i < hairs; i++) {
      const v = (i + 0.5) / hairs * 2 - 1, edge = 1 - Math.abs(v) ** 3, s = rnd() * 0.05 * (1.4 - edge), e = 1 - dry * rnd() * (1.25 - 0.8 * edge);
      const off = v * w / 2, bx = nx * bend, by = ny * bend;
      c.lineWidth = Math.max(0.5, w / hairs * (0.9 + rnd() * 0.9));
      const at = k => [x0 + dx * k + nx * off * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.6))) + bx * 4 * k * (1 - k), y0 + dy * k + ny * off * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.6))) + by * 4 * k * (1 - k)];
      let gap = rnd() < dry * 0.5 ? 0.45 + rnd() * 0.4 : 2;
      c.beginPath();
      for (let k = s, n = 0; k < e; k += 0.045, n++) {
        const [x, y] = at(k);
        if (k > gap && k < gap + 0.07 * dry) { c.stroke(); c.beginPath(); continue; }
        n && k <= gap ? c.lineTo(x, y) : (k > gap + 0.07 * dry && k - 0.045 <= gap + 0.07 * dry ? c.moveTo(x, y) : n ? c.lineTo(x, y) : c.moveTo(x, y));
      }
      c.stroke();
    }
  }
  const layer = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.scale(D, D); return [c, x]; };
  /* a fir under snow: boughs from the top down, each one dark first and then loaded with white */
  function pine(c, x, y, h) {
    c.fillStyle = css(NIGHT); c.fillRect(x - h * 0.011, y - h * 0.90, h * 0.022, h * 0.92);
    const rows = 17;
    for (let i = 0; i < rows; i++) {
      const k = i / (rows - 1), yy = y - h * (1.0 - k * 0.86), w = h * (0.018 + 0.225 * k ** 0.9) * (0.82 + rnd() * 0.36), sag = h * (0.030 + 0.045 * k);
      for (const s of rnd() < 0.5 ? [-1, 1] : [1, -1]) {
        const l = w * (0.86 + rnd() * 0.28);
        brush(c, x - s * w * 0.12, yy, x + s * l, yy + sag, h * (0.030 + 0.044 * k), NIGHT, { dry: 0.42, bend: s * h * 0.010 });
        brush(c, x - s * w * 0.06, yy - h * 0.006, x + s * l * 0.92, yy + sag * 0.82, h * (0.010 + 0.022 * k), SNOW, { dry: 0.72, bend: s * h * 0.012 });
        if (k > 0.3) brush(c, x + s * l * 0.30, yy + sag * 0.45, x + s * l * 0.80, yy + sag * 0.98, h * 0.010, SHADE, { dry: 0.9, bend: s * h * 0.006 });
      }
    }
  }
  /* a far tree is only a flick of the brush */
  const flick = (c, x, y, h, col) => { c.fillStyle = css(col); c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + h * 0.07, y - h * 0.4, x + h * (0.15 + rnd() * 0.05), y + h * 0.1); c.lineTo(x - h * (0.15 + rnd() * 0.05), y + h * 0.1); c.quadraticCurveTo(x - h * 0.07, y - h * 0.4, x, y - h); c.fill(); };

  function build() {
    seed = 7;
    const tall = H > W * 1.05;
    moon.r = tall ? Math.min(W * 0.46, H * 0.27) : Math.min(H * 0.375, W * 0.24);
    moon.x = tall ? W * 0.52 : W * 0.655; moon.y = tall ? H * 0.40 : H * 0.455;
    girl.h = moon.r * 1.62; girl.x = moon.x - moon.r * 0.06; girl.y = moon.y + moon.r * 1.02;
    const ground = girl.y, u = Math.min(W, H);
    let c;
    [back, c] = layer();
    c.fillStyle = css(NIGHT); c.fillRect(0, 0, W, H);
    /* night air: long pale strokes, almost out of ink */
    for (let i = 0; i < 15; i++) {
      const y = H * (0.02 + 0.70 * i / 15) + rnd() * H * 0.03, x = W * (rnd() * 1.1 - 0.35), l = W * (0.35 + rnd() * 0.7);
      brush(c, x, y, x + l, y - l * 0.02, H * (0.02 + rnd() * 0.05), DIM, { dry: 0.95, a: 0.20 + rnd() * 0.30, bend: H * 0.006 });
    }
    /* the moon: one white disc laid down in a few wide strokes, so its edge is a brush edge */
    c.save(); c.translate(moon.x, moon.y); c.rotate(-0.32);
    const r = moon.r;
    c.fillStyle = css(SNOW); c.beginPath();
    for (let i = 0; i <= 260; i++) { const a = i / 260 * 6.2832, j = 1 + 0.0025 * Math.sin(a * 7 + 1) + 0.0015 * Math.sin(a * 19) + 0.0016 * (rnd() - 0.5); c.lineTo(Math.cos(a) * r * j, Math.sin(a) * r * j); }
    c.fill();
    /* where the brush left the paper, on one side only */
    for (let i = 0; i < 30; i++) { const v = (rnd() * 1.5 - 0.78), hw = Math.sqrt(1 - v * v) * r, l = r * (0.02 + 0.10 * rnd() * rnd()); brush(c, hw * 0.9, v * r, hw + l, v * r + l * 0.1, r * (0.006 + rnd() * 0.030), SNOW, { dry: 0.8 }); }
    /* its grey seas, in thinned ink */
    c.beginPath(); c.arc(0, 0, r * 0.985, 0, 7); c.clip();
    for (const [x, y, w, h, a] of [[-0.36, -0.50, 0.95, 0.30, 0.085], [-0.22, -0.30, 0.70, 0.22, 0.07], [0.44, -0.46, 0.44, 0.22, 0.075], [0.50, 0.06, 0.62, 0.34, 0.08], [0.10, 0.46, 0.90, 0.20, 0.06], [-0.66, 0.10, 0.50, 0.30, 0.07], [-0.52, 0.26, 0.42, 0.14, 0.06]])
      for (let i = 0; i < 4; i++) { const jx = (rnd() - 0.5) * w * 0.35, jy = (rnd() - 0.5) * h * 0.9, l = w * (0.55 + rnd() * 0.5); brush(c, (x + jx - l / 2) * r, (y + jy) * r, (x + jx + l / 2) * r, (y + jy + 0.03) * r, h * r * (0.35 + rnd() * 0.5), PINE, { dry: 0.95, a: a * 0.55, bend: r * (rnd() - 0.5) * 0.06 }); }
    c.restore();
    /* far hills in mist */
    const ridge = (base, amp, f, col, ph, th) => {
      c.fillStyle = css(col); c.beginPath(); c.moveTo(-5, H + 5);
      const pt = [];
      for (let x = -5; x <= W + 8; x += 4) { const k = x / u; const y = base - amp * (0.55 * Math.sin(k * f + ph) + 0.30 * Math.sin(k * f * 2.3 + ph * 2) + 0.12 * Math.sin(k * f * 6.1 + ph)) - rnd() * u * 0.0025; pt.push([x, y]); c.lineTo(x, y); }
      c.lineTo(W + 5, H + 5); c.fill();
      for (let i = 2; i < pt.length; i += 1 + Math.floor(rnd() * 3)) if (Math.sin(pt[i][0] / u * 9 + ph * 3) > -0.55 + rnd() * 0.5) flick(c, pt[i][0], pt[i][1] + u * 0.004, u * th * (0.6 + rnd() * 0.8), col);
    };
    ridge(ground - u * 0.055, u * 0.055, 5.2, mix(NIGHT, PINE, 0.86), 0.6, 0.030);
    ridge(ground - u * 0.012, u * 0.028, 7.5, mix(NIGHT, PINE, 0.42), 2.4, 0.050);
    if (!tall) { pine(c, W * 0.955, ground + u * 0.02, u * 0.62); pine(c, W * 0.885, ground + u * 0.005, u * 0.36); pine(c, W * 0.045, ground + u * 0.06, u * 0.40); }
    else { pine(c, W * 0.94, ground + u * 0.03, u * 0.72); pine(c, W * 0.05, ground + u * 0.03, u * 0.46); }

    /* the snow she stands on, in front of everything */
    [front, c] = layer();
    c.fillStyle = css(SNOW); c.beginPath(); c.moveTo(-5, H + 5);
    const top = x => ground + u * (0.020 - 0.030 * Math.exp(-(((x - girl.x) / (moon.r * 1.1)) ** 2)) + 0.012 * Math.sin(x / u * 3.1 + 1) + 0.05 * ((x - girl.x) / W) ** 2);
    for (let x = -5; x <= W + 8; x += 3) c.lineTo(x, top(x) + rnd() * u * 0.002);
    c.lineTo(W + 5, H + 5); c.fill();
    for (let i = 0; i < 46; i++) {
      const x = rnd() * W * 1.1 - W * 0.05, k = rnd(), y = top(x) + u * 0.012 + (H - ground) * k * 0.95, l = u * (0.08 + rnd() * 0.34);
      brush(c, x, y, x + l, y + l * 0.05, u * (0.004 + 0.016 * k), SHADE, { dry: 0.95, a: 0.55, bend: -u * 0.004 });
    }
    /* her shadow, and the footprints that led here */
    brush(c, girl.x - girl.h * 0.10, ground + u * 0.012, girl.x + girl.h * 0.52, ground + u * 0.050, girl.h * 0.055, PINE, { dry: 0.7, a: 0.55 });
    for (let i = 0; i < 9; i++) { const k = i / 8; c.fillStyle = css(PINE, 0.55 - 0.03 * i); c.beginPath(); c.ellipse(girl.x + girl.h * (0.13 + 0.17 * i), top(girl.x + girl.h * (0.13 + 0.17 * i)) + u * (0.022 + 0.030 * k * k * 3 + (i % 2) * 0.010), u * (0.010 + 0.006 * k), u * (0.0038 + 0.003 * k), 0.1, 0, 7); c.fill(); }
  }

  /* ---------- what moves: hair, scarf and coat are ropes in the wind ---------- */
  let wind = 0.9, gust = 0, push = 0, T = 0;
  const rope = (x, y, n, len, w, o = {}) => ({ x, y, n, seg: len / n, w, dir: o.dir, lift: o.lift || 0, ph: rnd() * 6, drag: o.drag || 1, p: Array.from({ length: n + 1 }, (_, i) => ({ x: x + i * len / n * 0.85, y: y + i * len / n * 0.5, ox: x + i * len / n * 0.85, oy: y + i * len / n * 0.5 })) });
  seed = 11;
  const hair = [], TIE = [0.056, 0.026];
  /* the ponytail: every strand leaves the tie pointing up and back, then the wind takes it */
  for (let i = 0; i < 24; i++) { const k = i / 23 * 2 - 1; hair.push(rope(TIE[0] + 0.004, TIE[1] + k * 0.010, 12, 0.36 + 0.16 * rnd() - 0.08 * k * k, 0.021 * (1.1 - 0.5 * Math.abs(k)), { drag: 0.80 + rnd() * 0.42, lift: (rnd() - 0.5) * 0.7 - k * 0.25, dir: [0.80 + 0.12 * k, -0.42 + 0.46 * k] })); }
  /* loose hair at the nape */
  for (let i = 0; i < 5; i++) hair.push(rope(0.040 + i * 0.004, 0.092 + i * 0.006, 7, 0.10 + 0.05 * rnd(), 0.009, { drag: 0.7 + rnd() * 0.3 }));
  const lock = [rope(-0.020, 0.060, 7, 0.118, 0.019, { drag: 0.20, dir: [-0.16, 0.98] }), rope(-0.008, 0.062, 7, 0.098, 0.012, { drag: 0.32, dir: [0.02, 0.99] })];
  const scarf = [rope(0.036, 0.142, 16, 0.62, 0.060, { drag: 1.05, dir: [0.96, 0.20] }), rope(0.030, 0.158, 13, 0.45, 0.050, { drag: 0.86, lift: -0.5, dir: [0.80, 0.55] })];
  const coat = [rope(0.074, 0.405, 7, 0.27, 0, { drag: 0.62, dir: [0.42, 0.90] }), rope(0.012, 0.420, 7, 0.20, 0, { drag: 0.34, dir: [0.10, 0.99] })];
  const cord = rope(0.036, 0.520, 6, 0.095, 0, { drag: 0.30 });
  const ropes = [...hair, ...lock, ...scarf, ...coat, cord];
  function blow(dt, set) {
    const w = wind + gust, n = 2, h = dt / n;
    for (let s = 0; s < n; s++) for (const r of set) {
      const p = r.p;
      for (let i = 1; i <= r.n; i++) {
        const q = p[i], k = i / r.n;
        const fl = Math.sin(T * (5.2 + 1.3 * r.drag) - k * 5.5 + r.ph) * 0.55 + Math.sin(T * 2.3 - k * 3 + r.ph * 1.7) * 0.45;
        const ax = (w * 2.35 + 0.25 * fl * w) * r.drag, ay = 1.32 - w * r.drag * (0.95 + r.lift * 0.5) + fl * w * (1.25 + 0.6 * k) * r.drag;
        const vx = (q.x - q.ox) * 0.955, vy = (q.y - q.oy) * 0.955;
        q.ox = q.x; q.oy = q.y; q.x += vx + ax * h * h * 1.6; q.y += vy + ay * h * h * 1.6;
      }
      for (let it = 0; it < 5; it++) {
        p[0].x = r.x; p[0].y = r.y;
        if (r.dir) { p[1].x = r.x + r.dir[0] * r.seg; p[1].y = r.y + r.dir[1] * r.seg; }
        for (let i = 1; i <= r.n; i++) {
          const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, e = (d - r.seg) / d * (i === 1 ? 1 : 0.5);
          b.x -= dx * e; b.y -= dy * e; if (i > 1) { a.x += dx * e; a.y += dy * e; }
        }
      }
    }
  }
  /* a rope drawn as one tapered stroke */
  function ribbon(r, w0, col, soft) {
    const p = r.p, a = [], b = [];
    for (let i = 0; i <= r.n; i++) {
      const q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(r.n, i + 1)], dx = q1.x - q0.x, dy = q1.y - q0.y, d = Math.hypot(dx, dy) || 1, k = i / r.n;
      const w = w0 / 2 * ((1 - k) ** 0.75 * (0.8 + 0.7 * Math.sin(Math.min(1, k * 1.4 + 0.12) * 2.6)) + 0.04 * (1 - k)) * (soft ? Math.min(1, k * 3.2) : 1);
      a.push([p[i].x - dy / d * w, p[i].y + dx / d * w]); b.unshift([p[i].x + dy / d * w, p[i].y - dx / d * w]);
    }
    curve([...a, ...b], col);
  }
  function curve(pt, col) {
    const n = pt.length;
    g.beginPath(); g.moveTo((pt[0][0] + pt[1][0]) / 2, (pt[0][1] + pt[1][1]) / 2);
    for (let i = 1; i <= n; i++) { const a = pt[i % n], b = pt[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    g.closePath(); g.fillStyle = col; g.fill();
  }
  function shape(d, col) { g.fillStyle = col; g.fill(new Path2D(d)); }
  function line(d, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); }

  /* white fur along an edge: a soft line made of small round dabs */
  function fur(d, w) {
    const p = new Path2D(d); g.strokeStyle = css(SNOW); g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = w * 0.72; g.stroke(p); g.setLineDash([w * 0.05, w * 0.62]); g.lineWidth = w * 1.12; g.stroke(p); g.setLineDash([]);
  }
  /* the end of a scarf tail is cut square and has a fringe */
  function fringe(r, w, col) {
    const p = r.p, e = p[r.n], b = p[r.n - 1], dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    g.strokeStyle = col; g.lineCap = 'butt'; g.lineWidth = w * 0.085;
    for (let i = 0; i < 6; i++) { const v = (i / 5 - 0.5) * w * 0.86, l = 0.036 + 0.007 * Math.sin(T * 7 + i * 1.7 + r.ph), sw = 0.010 * Math.sin(T * 6 - i + r.ph); g.beginPath(); g.moveTo(e.x - uy * v - ux * 0.012, e.y + ux * v - uy * 0.012); g.lineTo(e.x - uy * (v + sw) + ux * l, e.y + ux * (v + sw) + uy * l); g.stroke(); }
  }
  function tail(r, w, col, turn) {
    const p = r.p, a = [], b = [];
    for (let i = 0; i <= r.n; i++) {
      const q0 = p[Math.max(0, i - 1)], q1 = p[Math.min(r.n, i + 1)], dx = q1.x - q0.x, dy = q1.y - q0.y, d = Math.hypot(dx, dy) || 1, k = i / r.n;
      const hw = w / 2 * (0.74 + 0.26 * Math.cos(k * 5.2 - T * 2.6 + r.ph) * turn) * (0.72 + 0.34 * k);
      a.push([p[i].x - dy / d * hw, p[i].y + dx / d * hw]); b.unshift([p[i].x + dy / d * hw, p[i].y - dx / d * hw]);
    }
    const all = [...a, ...b];
    g.beginPath(); g.moveTo(...a[0]);
    for (const L of [a, b]) { for (let i = 1; i < L.length - 1; i++) g.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); g.lineTo(...L[L.length - 1]); if (L === a) g.lineTo(...b[0]); }
    g.closePath(); g.fillStyle = col; g.fill();
    return all;
  }

  /* lean: 0 standing, 1 low and ready to draw */
  function drawGirl(lean) {
    const ink = css(NIGHT), fold = css(mix(NIGHT, PINE, 0.95)), red = css(RED), deep = css(mix(RED, NIGHT, 0.40)), N = v => v.toFixed(4);
    g.save();
    g.translate(girl.x - lean * girl.h * 0.035, girl.y + girl.h * 0.014); g.scale(girl.h, girl.h); g.translate(0, -1);
    const breath = Math.sin(T * 1.6) * 0.0022, dip = lean * 0.080, sp = lean * 0.055, d2 = dip * 0.55;
    /* boots */
    shape(`M${N(-0.070 - sp)} .82L${N(-0.076 - sp)} .950Q${N(-0.112 - sp)} .970 ${N(-0.118 - sp)} .994L${N(-0.034 - sp)} 1L${N(-0.028 - sp)} .82Z`, ink);
    shape(`M${N(0.056 + sp)} .82L${N(0.062 + sp)} .950Q${N(0.040 + sp)} .970 ${N(0.034 + sp)} .996L${N(0.122 + sp)} 1L${N(0.112 + sp)} .82Z`, ink);
    /* wide pleated trousers; the hem follows the wind */
    const f = coat[0].p[7], fx = Math.max(-0.02, (f.x - 0.13) * 0.30), h1 = 0.010 * Math.sin(T * 3.1), h2 = 0.010 * Math.sin(T * 3.1 + 1.4);
    const L = v => N(v - sp), R = v => N(v + sp), top = N(0.385 + dip);
    shape(`M-.060 ${top}C-.074 ${N(0.52 + d2)} ${L(-0.098)} .70 ${L(-0.128)} ${N(0.868 + h1 * 0.4)}Q${L(-0.076)} ${N(0.892 + h1)} ${L(-0.012)} .872Q${L(-0.004)} ${N(0.80)} .010 ${N(0.735 + d2)}Q${R(0.022)} .80 ${N(0.034 + sp + fx * 0.4)} .876Q${N(0.106 + sp + fx * 0.7)} ${N(0.900 + h2)} ${N(0.178 + sp + fx)} ${N(0.860 + h2)}C${N(0.136 + sp + fx * 0.4)} .72 .096 ${N(0.54 + d2)} .066 ${top}Z`, ink);
    for (const [a, b, c, e, w] of [[-0.040, -0.062, 0.62, -0.092, 5], [-0.022, -0.034, 0.64, -0.052, 3.4], [0.030, 0.048, 0.66, 0.078, 5], [0.046, 0.076, 0.64, 0.118, 3.4], [0.058, 0.100, 0.66, 0.150, 2.6]])
      line(`M${a} ${N(0.50 + dip)}Q${N(b + Math.sign(b) * sp * 0.5)} ${c} ${N(e + Math.sign(e) * sp + (e > 0 ? fx * 0.7 : 0))} ${N(0.848 + h2 * 0.5)}`, w / 1000, fold);

    /* from the belt up she leans as one */
    g.save(); g.translate(0, dip + breath); g.transform(1, 0, lean * 0.20, 1, -lean * 0.085, 0);
    /* the far arm, hand in her pocket */
    shape('M-.040 .174C-.070 .188 -.084 .224 -.088 .270Q-.092 .330 -.082 .392L-.040 .410Z', ink);
    /* the coat: narrow shoulders, and a hem that lifts behind her */
    const a = coat[0].p, m = coat[1].p, t = a[7], q = a[4], n_ = m[7];
    const hem = `Q-.074 .580 ${N(n_.x * 0.55 - 0.010)} ${N(Math.max(0.52, n_.y * 0.955))}Q${N(q.x * 0.80)} ${N(q.y * 1.06)} ${N(t.x)} ${N(t.y)}`;
    shape(`M-.050 .166C-.070 .180 -.074 .212 -.074 .250L-.072 .384Q-.092 .47 -.108 .560${hem}Q${N(q.x * 1.10)} ${N(q.y * 0.95)} .082 .398L.080 .262C.079 .206 .068 .178 .050 .164Z`, ink);
    fur(`M-.108 .560${hem}`, 0.0170);
    line(`M-.046 .44Q-.056 .50 -.070 .545M-.006 .45Q-.004 .51 -.010 .55M.040 .44Q.064 .50 ${N(q.x * 0.72)} ${N(q.y * 0.99)}`, 0.0040, fold);
    line('M-.074 .398Q-.004 .418 .078 .400', 0.0170, deep);
    /* the near arm holds a pistol out in front of the moon, pointed at the ground; it comes up as she gets ready.
       A small gold bell hangs from the grip, the way players hang a charm on a gun */
    const aim = -0.66 + lean * 0.62 + 0.012 * Math.sin(T * 1.6), ax = -0.006, ay = 0.212, ca = Math.cos(aim), sa = Math.sin(aim);
    const at = (x, y) => [ax + x * ca - y * sa, ay + x * sa + y * ca];
    [cord.x, cord.y] = at(-0.206, 0.066);
    const c_ = cord.p; g.strokeStyle = red; g.lineWidth = 0.0048; g.lineCap = 'round'; g.beginPath(); g.moveTo(cord.x, cord.y); for (let i = 1; i <= 6; i++) g.lineTo(c_[i].x, c_[i].y); g.stroke();
    g.fillStyle = css(GOLD); g.beginPath(); g.arc(c_[6].x, c_[6].y + 0.008, 0.0125, 0, 7); g.fill(); line(`M${N(c_[6].x - 0.007)} ${N(c_[6].y + 0.011)}h.014M${N(c_[6].x)} ${N(c_[6].y + 0.011)}v.008`, 0.0028, ink);
    g.save(); g.translate(ax, ay); g.rotate(aim);
    shape('M-.346 -.034L-.206 -.034L-.200 -.004L-.206 .008L-.196 .062L-.222 .068L-.236 .014L-.256 .012Q-.262 .032 -.280 .030L-.280 .024Q-.266 .024 -.264 .010L-.326 .008L-.330 -.006L-.346 -.008Z', ink);
    line('M-.336 -.020L-.268 -.020', 0.0030, css(SHADE)); line('M-.232 -.028L-.224 -.012M-.224 -.028L-.216 -.012', 0.0022, css(SHADE, 0.8));
    g.fillStyle = ink; g.beginPath(); g.ellipse(-0.212, 0.022, 0.0195, 0.0215, 0.3, 0, 7); g.fill();
    const dr = 0.010 * Math.sin(T * 2.3), sl = `M.022 -.034C-.020 -.052 -.090 -.038 -.186 -.026Q-.196 .006 ${N(-0.186 + dr)} .062Q-.110 .086 -.052 .074Q.010 .070 .036 .030Z`;
    line(sl, 0.0060, fold); shape(sl, ink);
    fur(`M-.186 -.026Q-.196 .006 ${N(-0.186 + dr)} .062`, 0.0155);
    line('M-.004 -.020Q-.070 -.010 -.160 -.004M.006 .020Q-.060 .044 -.140 .040', 0.0040, fold);
    g.restore();

    /* head, in profile: brow and nose, the rest is behind the scarf */
    for (const r of hair) ribbon(r, r.w * 1.9, ink);
    shape('M-.020 .050L-.0465 .062L-.0480 .0740L-.0625 .0880Q-.0640 .0915 -.0520 .0940L-.0500 .1060Q-.0470 .1180 -.0300 .1200L.0020 .1150L.004 .156L.040 .156L.036 .070Z', ink);
    shape('M.004 -.006C.040 -.010 .062 .012 .063 .040C.066 .076 .056 .108 .036 .130C.022 .132 .004 .124 -.004 .104L-.014 .080L-.021 .092L-.031 .074L-.039 .087L-.047 .069L-.0600 .0790C-.0665 .052 -.060 .030 -.046 .016C-.034 .004 -.016 -.004 .004 -.006Z', ink);
    /* flyaway hairs */
    line('M.006 -.002Q.024 -.018 .046 -.014M-.026 .008Q-.006 -.012 .018 -.008', 0.0030, ink);
    /* light on the hair, and the tie */
    line('M-.030 .034Q-.004 .010 .034 .022', 0.0042, css(SHADE, 0.9)); line('M-.018 .046Q.006 .026 .040 .038', 0.0026, css(SHADE, 0.55));
    line(`M${TIE[0]} ${TIE[1] - 0.012}L${TIE[0] + 0.006} ${TIE[1] + 0.014}`, 0.0130, red);
    /* scarf: two tails, then two loops over them */
    tail(scarf[1], 0.062, deep, 0.9); fringe(scarf[1], 0.060, deep);
    tail(scarf[0], 0.074, red, 1); fringe(scarf[0], 0.072, red);
    shape('M-.054 .102C-.066 .112 -.066 .134 -.052 .146C-.056 .160 -.048 .176 -.030 .182C-.002 .192 .034 .190 .052 .174C.064 .162 .064 .148 .056 .140C.064 .124 .056 .106 .040 .100C.016 .116 -.026 .118 -.054 .102Z', red);
    line('M-.054 .146Q-.004 .166 .056 .140', 0.0055, deep); line('M-.048 .122Q-.010 .138 .034 .126M-.034 .168Q.004 .180 .040 .166', 0.0034, deep);
    for (const r of lock) ribbon(r, r.w * 1.5, ink);
    g.restore();
    g.restore();
  }

  /* ---------- snow ---------- */
  const flakes = Array.from({ length: 170 }, () => ({ x: rnd() * 1.3 - 0.15, y: rnd(), z: rnd() ** 1.8, a: rnd() * 6, s: rnd() }));
  function snow(dt, near) {
    const u = Math.min(W, H), w = wind + gust;
    g.fillStyle = css(SNOW);
    for (const f of flakes) {
      if ((f.z > 0.55) !== near) continue;
      const v = 0.045 + 0.20 * f.z;
      f.y += v * dt * (1 + gust * 0.12); f.x += (w * 0.085 * (0.5 + f.z) + 0.012 * Math.sin(T * 1.3 + f.a)) * dt * (H / W);
      if (f.y > 1.03) { f.y = -0.03; f.x = f.s * 1.3 - 0.25; } if (f.x > 1.08) f.x -= 1.2; if (f.x < -0.15) f.x += 1.2;
      const x = f.x * W, y = f.y * H, r = u * (0.0011 + 0.0048 * f.z ** 1.4), st = 1 + gust * 1.1 * f.z;
      /* over the moon white snow would vanish, so there it is a cool shadow colour */
      const on = (x - moon.x) ** 2 + (y - moon.y) ** 2 < (moon.r * 0.985) ** 2 || y > girl.y + u * 0.01;
      g.fillStyle = on ? css(SHADE, 0.95) : css(SNOW, 0.55 + 0.45 * f.z);
      g.beginPath(); g.ellipse(x, y, r * st * 1.15, r, Math.atan2(v, w * 0.085 * (0.5 + f.z)) + (gust > 0.5 ? 0 : f.a), 0, 7); g.fill();
    }
  }

  /* ---------- the close-up: she looks at you over the sights ----------
     Origin between her eyes, 1 is a little more than the height of her head. */
  const MINT = INK.violet, HAIR = mix(NIGHT, PINE, 0.10), HAIR2 = mix(NIGHT, PINE, 0.95), SKIN = [1, 0.937, 0.898], SKIN2 = [0.925, 0.745, 0.702], STEEL = mix(PINE, SNOW, 0.62), METAL = mix(NIGHT, PINE, 0.62);
  seed = 23;
  const mane = [];
  for (let i = 0; i < 20; i++) { const k = i / 19 * 2 - 1; mane.push(rope(0.215 + 0.012 * k, -0.455 + 0.045 * k, 11, 0.95 + 0.35 * rnd() - 0.2 * k * k, 0.072 * (1.1 - 0.45 * Math.abs(k)), { drag: 0.8 + rnd() * 0.4, lift: (rnd() - 0.5) * 0.7 - k * 0.3, dir: [0.80, -0.36 + 0.40 * k] })); }
  const sides = [rope(-0.262, -0.060, 8, 0.44, 0.066, { drag: 0.10, dir: [-0.10, 0.99] }), rope(-0.232, -0.040, 8, 0.33, 0.040, { drag: 0.14, dir: [-0.02, 0.99] }), rope(0.262, -0.060, 8, 0.47, 0.066, { drag: 0.24, dir: [0.12, 0.99] }), rope(0.236, -0.040, 8, 0.35, 0.040, { drag: 0.30, dir: [0.04, 0.99] })];
  const charm = rope(0.130, 0.915, 6, 0.110, 0, { drag: 0.10 });
  const close = [...mane, ...sides, charm];

  function eye(x, y, m, shut) {
    g.save(); g.translate(x, y); g.scale(m, 1); g.rotate(-0.05);
    const o = 1 - 0.42 * shut, lid = new Path2D(`M-.068 .006C-.052 ${-0.050 * o} -.010 ${-0.066 * o} .030 ${-0.054 * o}C.052 ${-0.046 * o} .068 ${-0.026 * o} .078 -.012C.070 .022 .044 ${0.044 * o} .008 ${0.046 * o}C-.026 ${0.047 * o} -.054 .034 -.068 .006Z`);
    g.fillStyle = css(mix(SNOW, SKIN, 0.3)); g.fill(lid);
    g.save(); g.clip(lid);
    /* iris: dark above, bright mint below, a sight in the pupil */
    const ix = 0.004, iy = -0.006;
    g.fillStyle = css(mix(NIGHT, MINT, 0.42)); g.beginPath(); g.ellipse(ix, iy, 0.0435, 0.0560, 0, 0, 7); g.fill();
    g.fillStyle = css(mix(NIGHT, MINT, 0.78)); g.beginPath(); g.ellipse(ix, iy + 0.016, 0.0365, 0.0390, 0, 0, 7); g.fill();
    g.fillStyle = css(MINT); g.beginPath(); g.ellipse(ix, iy + 0.029, 0.0270, 0.0210, 0, 0, 7); g.fill();
    g.fillStyle = css(NIGHT); g.beginPath(); g.ellipse(ix, iy + 0.002, 0.0165, 0.0235, 0, 0, 7); g.fill();
    g.strokeStyle = css(SNOW, 0.9); g.lineWidth = 0.0030; g.lineCap = 'butt';
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(ix + a * 0.0085, iy + 0.002 + b * 0.0085); g.lineTo(ix + a * 0.0250, iy + 0.002 + b * 0.0300); g.stroke(); }
    g.strokeStyle = css(NIGHT); g.lineWidth = 0.0040; g.beginPath(); g.ellipse(ix, iy, 0.0435, 0.0560, 0, 0, 7); g.stroke();
    /* shadow of the lid */
    g.fillStyle = css(mix(NIGHT, PINE, 0.6), 0.55); g.fill(new Path2D(`M-.08 -.08H.09V${-0.020 * o}Q.02 ${-0.046 * o} -.08 .006Z`));
    g.fillStyle = css([1, 1, 1]); g.beginPath(); g.ellipse(-0.016 * m, -0.026, 0.0125, 0.0155, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.020 * m, 0.026, 0.0062, 0.0074, 0, 0, 7); g.fill();
    g.restore();
    /* lids and lashes */
    shape(`M-.074 .010C-.058 ${-0.052 * o} -.012 ${-0.074 * o} .032 ${-0.063 * o}C.056 ${-0.056 * o} .074 ${-0.036 * o} .102 -.040C.094 -.026 .088 -.018 .079 -.008C.066 ${-0.024 * o} .050 ${-0.038 * o} .028 ${-0.044 * o}C-.008 ${-0.052 * o} -.044 ${-0.036 * o} -.074 .010Z`, css(NIGHT));
    shape(`M.070 -.026L.112 -.010L.080 -.004Z`, css(NIGHT)); shape('M.056 -.042L.106 -.062L.080 -.034Z', css(NIGHT));
    line(`M.078 -.004C.070 .024 .050 ${0.044 * o} .026 ${0.048 * o}`, 0.0052, css(NIGHT)); line(`M.020 ${0.050 * o}Q-.012 ${0.054 * o} -.034 ${0.044 * o}`, 0.0024, css(mix(SKIN2, NIGHT, 0.45)));
    line(`M-.050 ${-0.066 * o}C-.024 ${-0.090 * o} .026 ${-0.094 * o} .066 ${-0.070 * o}`, 0.0030, css(mix(SKIN2, NIGHT, 0.35)));
    g.restore();
  }
  function star(x, y, r, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.20 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  /* manga speed lines that all point at one place; three drawings of them take turns, twelve a second */
  function rush(x, y, r0, col, n, pick) {
    let h = 1 + pick * 977; const q = () => ((h = (h * 16807) % 2147483647) - 1) / 2147483646, R = Math.hypot(W, H);
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const a = (i + q() * 0.9) / n * 6.2832, w = 0.004 + 0.020 * q() ** 1.4, r = r0 * (0.82 + 0.55 * q()); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); g.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); }
    g.fill();
  }
  const view = () => { const tall = H > W * 1.05, U = tall ? Math.min(H * 0.56, W * 1.00) : Math.min(H * 0.625, W * 0.60); return { U, x: W * 0.5, y: H * (tall ? 0.42 : 0.425) }; };

  /* k: how far the camera has pushed in; kick: recoil, 0 to 1 */
  function drawAim(k, kick) {
    const v = view(), z = 1 + 0.07 * k, U = v.U * z, ink = css(NIGHT), pick = Math.floor(T * 12) % 3, N = q => q.toFixed(4);
    const gy = 0.455 - kick * 0.085, sway = Math.sin(T * 2.2) * 0.004;
    g.fillStyle = css(PINE); g.fillRect(0, 0, W, H);
    /* the moon is still behind her */
    g.fillStyle = css(mix(SNOW, MINT, 0.30)); g.beginPath(); g.arc(v.x + U * 0.08, v.y - U * 0.10, U * 0.86, 0, 7); g.fill();
    rush(v.x, v.y + gy * U, U * 1.02, css(NIGHT), 118, pick + 1);
    g.save(); g.translate(v.x, v.y + gy * U); g.rotate(-0.085); g.translate(0, -gy * U + kick * U * 0.012); g.scale(U, U);

    for (const r of mane) ribbon(r, r.w * 1.75, css(HAIR));
    for (let i = 2; i < 18; i += 5) ribbon(mane[i], mane[i].w * 0.46, css(HAIR2), true);
    g.save(); g.rotate(-0.055 + sway - kick * 0.03);
    /* back of the hair, neck */
    shape('M-.300 -.10C-.350 -.44 -.170 -.640 .030 -.632C.240 -.622 .350 -.40 .312 -.08C.316 .10 .268 .24 .210 .30L-.200 .30C-.270 .22 -.296 .08 -.300 -.10Z', css(HAIR));
    shape('M-.300 .300C-.240 .210 .240 .210 .300 .300L.280 .460L-.280 .460Z', css(mix(RED, NIGHT, 0.55)));
    shape('M-.110 .16L.105 .16L.120 .42L-.125 .42Z', css(SKIN2)); shape('M-.112 .19Q.010 .330 .108 .19L.112 .26Q.010 .400 -.118 .26Z', css(mix(SKIN2, RED, 0.22)));
    /* face */
    shape('M-.262 -.200C-.268 -.060 -.262 .040 -.236 .108C-.206 .178 -.120 .262 -.030 .306Q-.004 .316 .022 .304C.108 .262 .200 .178 .230 .108C.256 .040 .262 -.060 .256 -.200Z', css(SKIN));
    /* shade: under the fringe, and down the side away from the moon */
    shape('M-.264 -.210L.258 -.210L.250 -.075Q.200 -.128 .150 -.070Q.110 -.142 .052 -.082Q.010 -.130 -.040 -.060Q-.092 -.140 -.140 -.072Q-.196 -.120 -.240 -.030L-.250 .060Q-.236 .150 -.170 .216Q-.216 .120 -.222 .020L-.264 -.06Z', css(SKIN2));
    for (const x of [-0.165, 0.158]) for (let i = 0; i < 3; i++) line(`M${N(x - 0.020 + i * 0.016)} .100l-.011 .017`, 0.0034, css(RED, 0.55));
    line('M-.006 .098Q.004 .108 -.006 .114', 0.0042, css(mix(SKIN2, NIGHT, 0.35))); line('M.006 .080L.004 .094', 0.0050, css([1, 1, 1], 0.9));
    /* half a smile */
    line('M-.044 .196Q-.006 .208 .050 .184', 0.0056, css(mix(RED, NIGHT, 0.55))); line('M.050 .184Q.058 .180 .062 .172', 0.0040, css(mix(RED, NIGHT, 0.55))); line('M-.014 .222Q.004 .226 .020 .220', 0.0036, css(SKIN2));
    eye(-0.138, 0.006, -1, 0.22); eye(0.132, 0.002, 1, 0.22);
    /* brows, set */
    shape('M-.228 -.100Q-.150 -.126 -.056 -.054Q-.142 -.100 -.228 -.100Z', css(HAIR)); shape('M.220 -.108Q.140 -.132 .050 -.058Q.134 -.106 .220 -.108Z', css(HAIR));
    /* the fringe */
    shape('M-.290 -.10L-.236 -.14L-.232 .02L-.290 .04ZM.296 -.10L.240 -.14L.238 .02L.296 .04Z', css(HAIR));
    shape('M-.318 .030C-.372 -.30 -.240 -.622 .020 -.632C.268 -.632 .372 -.34 .326 .030C.318 .086 .300 .120 .286 .150C.292 .060 .272 -.010 .246 -.066C.236 -.030 .216 .000 .196 .016C.206 -.040 .192 -.096 .164 -.140C.140 -.100 .112 -.072 .080 -.056C.092 -.100 .084 -.140 .062 -.176C.040 -.112 .008 -.054 -.032 -.020C-.022 -.080 -.030 -.130 -.050 -.176C-.076 -.126 -.110 -.086 -.150 -.062C-.136 -.104 -.138 -.144 -.152 -.180C-.186 -.116 -.214 -.050 -.226 .020C-.244 -.010 -.252 -.036 -.254 -.066C-.276 .010 -.284 .080 -.278 .156C-.298 .120 -.312 .080 -.318 .030Z', css(HAIR));
    /* planes in the hair, then one band of moonlight */
    shape('M-.292 -.18C-.300 -.36 -.200 -.540 -.060 -.590C-.170 -.500 -.236 -.36 -.236 -.200C-.250 -.150 -.262 -.110 -.268 -.080C-.282 -.11 -.290 -.14 -.292 -.18ZM.060 -.600C.200 -.560 .292 -.42 .298 -.200C.300 -.150 .296 -.110 .290 -.070C.268 -.120 .254 -.170 .244 -.220C.226 -.36 .170 -.500 .060 -.600ZM-.110 -.22C-.100 -.36 -.060 -.48 .000 -.560C-.020 -.44 -.030 -.33 -.020 -.21C-.030 -.180 -.036 -.150 -.040 -.130C-.060 -.170 -.084 -.200 -.110 -.22ZM.110 -.20C.110 -.32 .090 -.42 .060 -.500C.130 -.42 .170 -.32 .180 -.19C.170 -.160 .164 -.150 .158 -.140C.146 -.160 .130 -.180 .110 -.20Z', css(HAIR2));
    for (const [x, y, w, h, t] of [[-0.262, -0.300, 0.022, 0.050, -0.10], [-0.218, -0.322, 0.030, 0.082, -0.09], [-0.150, -0.345, 0.040, 0.096, -0.07], [-0.092, -0.352, 0.016, 0.050, -0.04], [-0.046, -0.362, 0.034, 0.092, -0.02], [0.020, -0.360, 0.020, 0.060, 0.01], [0.066, -0.360, 0.038, 0.090, 0.03], [0.128, -0.346, 0.018, 0.054, 0.06], [0.176, -0.336, 0.034, 0.080, 0.08], [0.236, -0.312, 0.024, 0.062, 0.10]])
      shape(`M${N(x - w)} ${N(y)}Q${N(x - w * 0.4 + t * 0.10)} ${N(y - h * 0.35)} ${N(x - w * 0.2 - t * 0.25)} ${N(y - h * 0.78)}Q${N(x + w * 0.6)} ${N(y - h * 0.4)} ${N(x + w)} ${N(y + h * 0.06)}Q${N(x + w * 0.4 + t * 0.2)} ${N(y + h * 0.10)} ${N(x + w * 0.2 + t * 0.12)} ${N(y + h * 0.42)}Q${N(x - w * 0.2)} ${N(y + h * 0.12)} ${N(x - w)} ${N(y)}Z`, css(MINT, 0.95));
    for (const r of sides) ribbon(r, r.w * 1.7, css(HAIR)); ribbon(sides[0], 0.034, css(HAIR2), true); ribbon(sides[2], 0.034, css(HAIR2), true);
    /* stray hairs, tie, star clip */
    line('M-.02 -.628Q.05 -.700 .13 -.690M.03 -.632Q.10 -.672 .17 -.650M-.150 -.560Q-.210 -.600 -.262 -.580', 0.0060, css(HAIR));
    line('M.196 -.505L.236 -.405', 0.044, css(RED)); line('M.206 -.500L.246 -.402', 0.010, css(mix(RED, NIGHT, 0.4)));
    star(-0.222, -0.232, 0.058, css(GOLD)); star(-0.222, -0.232, 0.026, css([1, 0.96, 0.80]));
    g.restore();

    /* coat, fur hood, scarf */
    shape('M-1.30 1.40L-1.06 .80Q-.86 .560 -.420 .470L.420 .470Q.86 .560 1.06 .80L1.30 1.40Z', ink);
    const tuft = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.9, r * 0.9, -r * 0.35, r * 1.25); g.quadraticCurveTo(-r * 0.2, r * 0.9, r * 0.05, r * 1.42); g.quadraticCurveTo(r * 0.3, r * 0.9, r * 0.6, r * 1.15); g.quadraticCurveTo(r, r * 0.7, r, 0); g.quadraticCurveTo(0, -r * 1.1, -r, 0); g.fill(); g.restore(); };
    for (const [q, w, col] of [[0.236, 0.050, SNOW], [0.196, 0.040, mix(SNOW, SHADE, 0.55)], [0.160, 0.036, SHADE]]) { g.fillStyle = css(col); for (let i = 0; i <= 30; i++) { const a = Math.PI * i / 30, j = Math.sin(i * 2.4) * 0.010; tuft(-Math.cos(a) * (0.215 + q), 0.330 + Math.sin(a) * (q + j), w * (1 + 0.25 * Math.sin(i * 1.7)), (Math.PI / 2 - a) * -0.9); } }
    shape('M-.292 .286C-.340 .320 -.350 .400 -.300 .452C-.180 .540 .180 .540 .300 .452C.350 .400 .340 .320 .286 .286C.180 .360 -.190 .360 -.292 .286Z', css(RED));
    shape('M-.300 .452C-.180 .540 .180 .540 .300 .452C.320 .432 .328 .410 .328 .390C.200 .470 -.200 .470 -.330 .388C-.330 .410 -.322 .432 -.300 .452Z', css(mix(RED, NIGHT, 0.40)));
    line('M-.292 .330Q-.120 .410 .080 .392M.120 .380Q.230 .358 .296 .320', 0.0090, css(mix(RED, NIGHT, 0.40)));

    /* arms: both come in from the sides to one grip */
    const a = gy - 0.455;
    shape(`M-1.20 1.40L-.800 .840Q-.560 .640 -.250 ${N(0.690 + a)}L-.120 ${N(0.760 + a)}L-.170 ${N(0.960 + a)}Q-.440 1.060 -.560 1.40Z`, ink);
    shape(`M1.20 1.40L.800 .840Q.560 .640 .250 ${N(0.690 + a)}L.120 ${N(0.760 + a)}L.170 ${N(0.960 + a)}Q.440 1.060 .560 1.40Z`, ink);
    for (const m of [-1, 1]) {
      line(`M${m * 1.18} 1.30Q${m * 0.86} .800 ${m * 0.300} ${N(0.665 + a)}`, 0.0110, css(mix(PINE, MINT, 0.22)));
      line(`M${m * 0.98} 1.24Q${m * 0.74} .900 ${m * 0.340} ${N(0.760 + a)}M${m * 0.80} 1.28Q${m * 0.62} .980 ${m * 0.330} ${N(0.850 + a)}M${m * 0.90} .700Q${m * 0.72} .600 ${m * 0.560} .560`, 0.0085, css(PINE));
    }
    for (const m of [-1, 1]) for (const [o, col] of [[0.030, SHADE], [0, SNOW]]) { g.fillStyle = css(col); for (let i = 0; i < 9; i++) { const q = i / 8; tuft(m * (0.268 + o - 0.040 * q + 0.022 * Math.sin(q * 3.1)), 0.640 + a + 0.300 * q, 0.044 + 0.006 * Math.sin(i * 2.2), m * -1.35); } }

    /* gloves: the fingers of one hand over the other, around the grip */
    charm.x = 0.130; charm.y = 0.915 + a;
    const glove = css(mix(NIGHT, PINE, 0.30)), seam = css(mix(PINE, MINT, 0.28));
    shape(`M-.225 ${N(0.660 + a)}Q-.150 ${N(0.590 + a)} -.060 ${N(0.600 + a)}L.070 ${N(0.600 + a)}Q.160 ${N(0.590 + a)} .225 ${N(0.660 + a)}L.226 ${N(0.860 + a)}Q.120 ${N(0.950 + a)} .000 ${N(0.945 + a)}Q-.120 ${N(0.950 + a)} -.226 ${N(0.860 + a)}Z`, glove);
    /* thumbs, one along each side */
    for (const m of [-1, 1]) { g.save(); g.translate(m * 0.118, 0.640 + a); g.rotate(m * 0.35); g.fillStyle = css(mix(NIGHT, PINE, 0.62)); g.beginPath(); g.roundRect(-0.030, -0.075, 0.060, 0.150, 0.030); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.007; g.stroke(); g.restore(); }
    /* the pistol, straight on */
    g.save(); g.translate(0, gy); g.rotate(-kick * 0.05); g.scale(1.72, 1.72);
    const steel = css(METAL), edge = css(STEEL), dark = css(mix(NIGHT, PINE, 0.22));
    shape('M-.050 .094L.050 .094L.046 .148Q.042 .166 .024 .166L-.024 .166Q-.042 .166 -.046 .148Z', dark);
    shape('M-.032 .104L.032 .104L.028 .142Q.026 .152 .016 .152L-.016 .152Q-.026 .152 -.028 .142Z', css(mix(NIGHT, PINE, 0.78))); line('M-.030 .118Q0 .128 .030 .116', 0.0044, css(mix(PINE, MINT, 0.45)));
    shape('M-.064 .040L.064 .040L.070 .098L-.070 .098Z', steel); line('M-.050 .058H.050M-.052 .074H.052', 0.0052, dark);
    g.fillStyle = dark; g.beginPath(); g.roundRect(-0.086, -0.082, 0.172, 0.136, 0.020); g.fill();
    g.fillStyle = steel; g.beginPath(); g.roundRect(-0.072, -0.072, 0.144, 0.118, 0.014); g.fill();
    line('M-.078 -.060V.040', 0.0050, edge); line('M-.066 -.077H.050', 0.0050, css(MINT)); line('M.079 -.050V.030', 0.0034, css(PINE));
    g.fillStyle = dark; g.fillRect(-0.012, -0.104, 0.024, 0.026); g.fillStyle = css(RED); g.beginPath(); g.arc(0, -0.092, 0.0062, 0, 7); g.fill();
    g.fillStyle = edge; g.beginPath(); g.arc(0, -0.020, 0.0455, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(0, -0.020, 0.0375, 0, 7); g.fill();
    g.strokeStyle = css(PINE); g.lineWidth = 0.0040; for (let i = 0; i < 6; i++) { const q = i * 1.0472 + 0.3; g.beginPath(); g.arc(Math.cos(q) * 0.010, -0.020 + Math.sin(q) * 0.010, 0.022, q, q + 1.1); g.stroke(); }
    g.fillStyle = css([0, 0, 0]); g.beginPath(); g.arc(0, -0.020, 0.0225, 0, 7); g.fill(); line('M-.030 -.046A.040 .040 0 0 1 .006 -.058', 0.0052, css(SNOW));
    g.fillStyle = dark; g.beginPath(); g.arc(0, 0.032, 0.0120, 0, 7); g.fill();
    g.restore();

    for (let i = 0; i < 4; i++) {
      const y = 0.722 + a + i * 0.064, w = 0.152 - 0.008 * i;
      g.fillStyle = css(mix(NIGHT, PINE, 0.78)); g.beginPath(); g.roundRect(-w, y, w * 1.94, 0.060, 0.028); g.fill(); g.strokeStyle = ink; g.lineWidth = 0.008; g.stroke();
      line(`M${N(-w * 0.76)} ${N(y + 0.014)}Q${N(-w * 0.2)} ${N(y + 0.007)} ${N(w * 0.42)} ${N(y + 0.013)}`, 0.0060, css(mix(PINE, MINT, 0.45)));
      line(`M${N(w * 0.40)} ${N(y + 0.006)}Q${N(w * 0.46)} ${N(y + 0.030)} ${N(w * 0.38)} ${N(y + 0.054)}`, 0.0050, ink);
    }

    /* the bell */
    const c_ = charm.p; g.strokeStyle = css(RED); g.lineWidth = 0.0120; g.lineCap = 'round'; g.beginPath(); g.moveTo(charm.x, charm.y); for (let i = 1; i <= 6; i++) g.lineTo(c_[i].x, c_[i].y + a * (1 - i / 9)); g.stroke();
    const bx = c_[6].x, by = c_[6].y + 0.026; g.fillStyle = css(GOLD); g.beginPath(); g.arc(bx, by, 0.040, 0, 7); g.fill(); line(`M${N(bx - 0.024)} ${N(by + 0.008)}h.048M${N(bx)} ${N(by + 0.008)}v.026`, 0.0080, ink); line(`M${N(bx - 0.020)} ${N(by - 0.018)}Q${N(bx - 0.008)} ${N(by - 0.030)} ${N(bx + 0.006)} ${N(by - 0.028)}`, 0.0070, css([1, 0.97, 0.84]));
    g.restore();
    return { x: v.x, y: v.y + (gy - 0.0344) * U, U };
  }

  /* ---------- the shot ----------
     Seconds after Start: she raises the pistol, the camera whips round to her face, she fires, the bullet comes
     at you and hits your screen, the glass cracks, and then it falls away with the page behind it. */
  const AT = { whip: 0.16, face: 0.30, fire: 1.02, hit: 1.15, burst: 1.42, end: 2.75 };
  function whip(k) { /* what a very fast camera turn looks like: nothing but streaks */
    const q = Math.floor(T * 60), r = i => { const v = Math.sin(i * 127.1 + q * 3.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 46; i++) { const y = r(i) * H, h = H * (0.004 + 0.05 * r(i + 50) ** 3), l = W * (0.4 + r(i + 90)), x = r(i + 130) * W * 1.6 - W * 0.3; g.globalAlpha = k; g.fillStyle = css([SNOW, PINE, NIGHT, PINE, SNOW, NIGHT, RED][i % 7 === 6 && i > 30 ? 6 : i % 6]); g.beginPath(); g.moveTo(x - l / 2, y); g.quadraticCurveTo(x, y - h, x + l / 2, y); g.quadraticCurveTo(x, y + h, x - l / 2, y); g.fill(); }
    g.globalAlpha = 1;
  }
  function burst(x, y, U, k, pick) { /* the muzzle flash: a star of flat colours, a new shape for each drawing */
    const r0 = U * (0.95 * ease(clamp(k * 3)) * (1 - 0.75 * clamp((k - 0.3) / 0.7)));
    for (const [m, col] of [[1, RED], [0.74, GOLD], [0.44, [1, 1, 1]]]) {
      g.fillStyle = css(col); g.beginPath();
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832 + pick, q = i % 2 ? 0.30 : 0.62 + 0.38 * Math.abs(Math.sin(i * 5.3 + pick * 9)); g.lineTo(x + Math.cos(a) * r0 * m * q, y + Math.sin(a) * r0 * m * q); }
      g.closePath(); g.fill();
    }
  }
  function bullet(x, y, r) { /* straight at you, spinning, with the air folding around it */
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const q = r * (1.35 + 0.55 * i), a = T * 31 + i * 1.9; g.strokeStyle = css(i % 2 ? SNOW : MINT); g.lineWidth = r * (0.17 - 0.03 * i); g.beginPath(); g.arc(x, y, q, a, a + 4.4 - i * 0.6); g.stroke(); }
    for (const [m, col] of [[1, NIGHT], [0.90, mix(GOLD, NIGHT, 0.35)], [0.72, GOLD], [0.40, mix(GOLD, SNOW, 0.55)]]) { g.fillStyle = css(col); g.beginPath(); g.arc(x - r * (1 - m) * 0.12, y - r * (1 - m) * 0.16, r * m, 0, 7); g.fill(); }
    g.strokeStyle = css(mix(GOLD, NIGHT, 0.55)); g.lineWidth = r * 0.055; for (let i = 0; i < 5; i++) { const a = T * 40 + i * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.42, a + 0.6, a + 1.9); g.stroke(); }
  }

  /* ---------- the glass: the last picture, broken into pieces around the hole ---------- */
  let glass = null;
  function glassInit() {
    if (glass !== null) return glass;
    glass = false;
    const gl = glassCv && glassCv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return false;
    const VS = `attribute vec2 p,c;attribute vec4 r;attribute vec2 e;uniform vec2 R,P;uniform float uB,uH;varying vec2 vU;varying float vE,vD,vL;
void main(){
  float d=length(c-P)/R.y,t=max(0.,uB-d*.17-r.w*.05);
  vec2 q=p-c;vU=(p+(uB>0.?vec2(0.):(r.xy-.5)*R.y*.010*step(d,uH)))/R;
  float a=t*(1.6+r.x*5.5)*(r.y>.5?1.:-1.),b=t*(1.+r.z*5.),ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
  vec3 v=vec3(q.x*ca-q.y*sa,q.x*sa+q.y*ca,0.);v=vec3(v.x,v.y*cb,v.y*sb);
  vec2 o=normalize(c-P+vec2(.01,.02));
  vec3 w=vec3(c+o*R.y*(t*(.55+r.x*.5)/(.55+d*1.6)),0.);
  w.y+=R.y*(1.55*t*t-.10*t*r.y);w.z=R.y*t*(.35+1.25*r.z);
  w+=v;float s=1./max(.12,1.-w.z/(R.y*1.7));vec2 x=(w.xy-P)*s+P;
  vE=e.x;vD=d;vL=.5+.5*sin(b*1.3+a+r.x*6.);gl_Position=vec4(x.x/R.x*2.-1.,1.-x.y/R.y*2.,0.,1.);
}`;
    const FS = `precision highp float;uniform sampler2D X;uniform float uH,uB;uniform vec3 uW,uD;varying vec2 vU;varying float vE,vD,vL;
void main(){
  vec3 c=texture2D(X,vU).rgb;float on=step(vD,uH);
  float l=smoothstep(2.1,1.0,vE),n=smoothstep(4.6,2.6,vE)*.8;
  c=mix(c,uD,n*on);c=mix(c,uW,l*on);
  if(uB>0.)c=mix(c,uW,pow(vL,14.)*.75*step(.001,uB-vD*.17));
  gl_FragColor=vec4(c,1.);
}`;
    const pr = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.info('glass:', gl.getShaderInfoLog(o)); return false; } gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.info('glass:', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    const u = {}; for (const k of ['R', 'P', 'uB', 'uH', 'uW', 'uD']) u[k] = gl.getUniformLocation(pr, k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    gl.uniform3fv(u.uW, SNOW); gl.uniform3fv(u.uD, NIGHT);
    return (glass = { gl, u, pr, n: 0, buf: gl.createBuffer() });
  }
  function glassBreak(px, py) {
    const b = glassInit(); if (!b || b.gl.isContextLost()) return false;
    const { gl, u, pr } = b, d = Math.min(1.5, devicePixelRatio || 1);
    glassCv.width = Math.round(W * d); glassCv.height = Math.round(H * d); gl.viewport(0, 0, glassCv.width, glassCv.height);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); } catch { return false; }
    /* cracks run out from the hole and are joined by rings, none of it regular */
    const far = Math.hypot(Math.max(px, W - px), Math.max(py, H - py)) * 1.08, spokes = W < 600 ? 15 : 21, rings = [0.045, 0.11, 0.21, 0.36, 0.56, 0.80, 1.15].map(v => v * far);
    const R = Math.random, ang = Array.from({ length: spokes }, (_, i) => (i + R() * 0.62) / spokes * 6.2832), grid = rings.map((r, j) => ang.map((a, i) => { const q = r * (j === rings.length - 1 ? 1 : 0.78 + 0.44 * R()), aa = a + (R() - 0.5) * 0.16 * (j ? 1 : 0.3); return [px + Math.cos(aa) * q, py + Math.sin(aa) * q]; }));
    const out = [], put = poly => {
      const cx = poly.reduce((t, q) => t + q[0], 0) / poly.length, cy = poly.reduce((t, q) => t + q[1], 0) / poly.length, r = [R(), R(), R(), R()];
      poly.forEach((q, i) => {
        const w = poly[(i + 1) % poly.length], L = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1, h = Math.abs((w[0] - q[0]) * (q[1] - cy) - (w[1] - q[1]) * (q[0] - cx)) / L;
        out.push(q[0], q[1], cx, cy, ...r, 0, 0, w[0], w[1], cx, cy, ...r, 0, 0, cx, cy, cx, cy, ...r, h, 0);
      });
    };
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < spokes; i++) {
      const n = (i + 1) % spokes, A = grid[j][i], B = grid[j][n], C = grid[j + 1][n], E = grid[j + 1][i];
      if (j > 0 && R() < 0.62) { if (R() < 0.5) { put([A, B, C]); put([A, C, E]); } else { put([A, B, E]); put([B, C, E]); } } else put([A, B, C, E]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    [['p', 2, 0], ['c', 2, 8], ['r', 4, 16], ['e', 2, 32]].forEach(([k, n, o]) => { const l = gl.getAttribLocation(pr, k); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    b.n = out.length / 10;
    gl.uniform2f(u.R, W, H); gl.uniform2f(u.P, px, py);
    return true;
  }
  function glassDraw(sinceHit, sinceBurst) {
    const { gl, u, n } = glass;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uH, 1.9 * ease(clamp(sinceHit / 0.17)) + 0.04); gl.uniform1f(u.uB, Math.max(0, sinceBurst));
    gl.drawArrays(gl.TRIANGLES, 0, n);
  }

  let last = 0, raf = 0, t0 = -1, acc = 0, shot = 1, muzzle = null, broken = false, hooks = {}, told = {};
  const tell = k => { if (!told[k]) { told[k] = true; if (hooks[k]) hooks[k](); } };
  const api = {
    moon, girl, AT, get size() { return [W, H]; },
    resize() {
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * H)));
      cv.width = Math.round(W * D); cv.height = Math.round(H * D);
      build();
      if (!T) for (let i = 0; i < 130; i++) { T += 1 / 60; blow(1 / 60, ropes); blow(1 / 60, close); }
      if (!raf) api.draw(0);
    },
    /* draw one picture; dt is how much time has passed, at is where we are in the shot (left out: she just stands there) */
    draw(dt, at = t0 < 0 ? -1 : (performance.now() - t0) / 1000) {
      T += dt;
      if (at >= AT.hit) { /* from here on only the glass moves */
        if (!broken) { /* the bullet has gone through: what is left on the glass is her, and a little smoke */
          g.setTransform(D, 0, 0, D, 0, 0); muzzle = drawAim(1, 0.16);
          for (let i = 0; i < 7; i++) { g.fillStyle = css(i % 2 ? SHADE : SNOW, 0.9); g.beginPath(); g.arc(muzzle.x + muzzle.U * (0.03 * i + 0.02 * Math.sin(i * 3)), muzzle.y - muzzle.U * (0.02 + 0.052 * i), muzzle.U * (0.034 - 0.0036 * i), 0, 7); g.fill(); }
          broken = glassBreak(muzzle.x, muzzle.y) ? 1 : -1; tell('hit'); if (broken > 0) cv.style.visibility = 'hidden'; }
        if (broken > 0) glassDraw(at - AT.hit, at - AT.burst);
        if (at >= AT.burst) tell('burst');
        if (at >= AT.end) { api.stop(); tell('end'); }
        return;
      }
      shot = at >= AT.face ? 2 : 1;
      gust = at >= 0 ? 5.2 * ease(clamp(at / 0.3)) * (shot === 2 ? 0.16 : 1) : gust * (1 - Math.min(1, dt * 2));
      if (at >= AT.fire) gust = 6;
      push *= 1 - Math.min(1, dt * 1.6);
      wind = 0.86 + 0.20 * Math.sin(T * 0.7) + 0.12 * Math.sin(T * 1.9) + push;
      acc = Math.min(0.06, acc + dt);
      while (acc >= 1 / 120) { blow(1 / 120, shot === 2 ? close : ropes); acc -= 1 / 120; }
      if (shot === 2) {
        const f = at - AT.fire, kick = f < 0 ? 0 : Math.exp(-f * 7) * clamp(f / 0.025);
        g.setTransform(D, 0, 0, D, 0, 0);
        if (f > 0 && f < 0.12) g.translate((f < 0.04 ? 1 : -0.6) * H * 0.008, H * 0.006 * (f < 0.07 ? -1 : 1));
        muzzle = drawAim(ease(clamp((at - AT.face) / 0.55)), kick);
        /* a glint runs along the barrel just before */
        const s = (at - AT.fire + 0.36) / 0.24;
        if (s > 0 && s < 1) { const r = muzzle.U * 0.30 * Math.sin(s * Math.PI); star(muzzle.x + muzzle.U * 0.085, muzzle.y - muzzle.U * 0.13, r, css([1, 1, 1])); }
        if (f >= 0) {
          tell('fire');
          burst(muzzle.x, muzzle.y, muzzle.U, f / (AT.hit - AT.fire), Math.floor(f * 24));
          const k = clamp((f - 0.015) / (AT.hit - AT.fire - 0.015)); if (k > 0) bullet(muzzle.x, muzzle.y, muzzle.U * (0.03 + 0.80 * k ** 3.2));
          if (f < 0.045) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(-W, -H, W * 3, H * 3); g.globalCompositeOperation = 'source-over'; }
        }
        const c = (at - AT.face) / 0.07; if (c < 1) whip(1 - c);
        return;
      }
      const w = clamp((at - AT.whip) / (AT.face - AT.whip)), dx = -W * 1.3 * w ** 2.2;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(PINE); g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(back, dx * D, 0);
      g.setTransform(D, 0, 0, D, dx * D, 0);
      snow(dt, false); drawGirl(at < 0 ? 0 : ease(clamp(at / 0.18)));
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(front, dx * D, 0); g.setTransform(D, 0, 0, D, dx * D, 0);
      snow(dt, true);
      if (w > 0) { g.setTransform(D, 0, 0, D, 0, 0); whip(clamp(w * 1.6)); }
    },
    start() { if (raf) return; last = performance.now(); const f = now => { raf = requestAnimationFrame(f); const dt = Math.min(0.05, (now - last) / 1000); last = now; api.draw(dt); }; raf = requestAnimationFrame(f); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    /* back to her standing in the snow */
    rest() { t0 = -1; gust = 0; muzzle = null; broken = false; told = {}; cv.style.visibility = ''; if (glass) glass.gl.clear(glass.gl.COLOR_BUFFER_BIT); },
    /* after(seconds), then the shot. calls: fire, hit, burst, end */
    shoot(after, calls) { hooks = calls; told = {}; glassInit(); t0 = performance.now() + after * 1000; },
    /* the pointer stirs the air */
    stir(v) { push = Math.max(-1.6, Math.min(2.2, push + v)); }
  };
  api.resize();
  return api;
};
