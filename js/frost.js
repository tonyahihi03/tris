/* Christmas on the first screen: a little snow in the air that settles on the name, and a hat on the picture.
   Sweep the pointer over the letters and the snow falls off again. Only loaded while the Christmas look is on. */
{
  const { INK, reduce, root } = window.Mint, $ = s => document.querySelector(s), B = window.Brush(INK), { css, mix, rnd, reseed, brush, SNOW, SHADE, RED, NIGHT } = B;
  const hero = $('#top'), name = $('.name'), top = $('.name .a'), domain = $('.domain');

  /* ---------- the hat: painted once, red with a dry edge, and white fur ---------- */
  {
    const cv = document.createElement('canvas'), S = 620; cv.className = 'hat'; cv.width = cv.height = S; cv.setAttribute('aria-hidden', 'true');
    const g = cv.getContext('2d'); reseed(5);
    const body = new Path2D('M96 434C108 291 167 140 282 87C372 47 462 93 515 205C541 260 551 310 553 360C527 378 505 376 489 360C471 304 443 264 409 248C456 304 481 366 485 434Z');
    const dab = (x0, y0, x1, y1, w, col, o) => brush(g, x0 * S, y0 * S, x1 * S, y1 * S, w * S, col, { ...o, bend: (o.bend || 0) * S });
    g.fillStyle = css(RED); g.fill(body); g.save(); g.clip(body);
    const dark = mix(RED, NIGHT, 0.36);
    for (const [x0, y0, x1, y1, w, b] of [[.70, .30, .87, .60, .075, -.02], [.62, .40, .77, .72, .10, .03], [.19, .74, .33, .40, .075, -.03], [.44, .74, .50, .46, .035, .01], [.33, .74, .37, .55, .025, .01]]) dab(x0, y0, x1, y1, w, dark, { dry: 0.8, bend: b, a: 0.9 });
    dab(.33, .33, .50, .185, .026, mix(RED, SNOW, 0.42), { dry: 0.9, bend: -.02, a: 0.9 });
    g.restore();
    /* fur: rounded tufts, a grey row underneath and a white one on top */
    const tuft = (x, y, r, col) => { g.fillStyle = css(col); g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832, q = r * S * (i % 2 ? 0.86 : 1.08) * (0.94 + rnd() * 0.12); g.lineTo(x * S + Math.cos(a) * q, y * S + Math.sin(a) * q); } g.fill(); };
    const at = k => [.135 + .665 * k, .728 - .030 * Math.sin(k * 3.14)];
    for (let i = 0; i <= 11; i++) { const [x, y] = at(i / 11); tuft(x, y + .024, .062, SHADE); }
    for (let i = 0; i <= 11; i++) { const [x, y] = at(i / 11); tuft(x, y - .004, .057, SNOW); }
    tuft(.850, .640, .082, SHADE); tuft(.842, .626, .075, SNOW);
    for (let i = 0; i < 16; i++) { const [x, y] = at(rnd()); const a = 0.9 + rnd() * 0.8; dab(x, y, x + Math.cos(a) * .03, y + Math.sin(a) * .03, .007, SHADE, { dry: 0.7 }); }
    domain.append(cv);
  }

  /* ---------- snow in the air, and on top of the letters ---------- */
  if (!reduce) {
    const air = document.createElement('canvas'), cap = document.createElement('canvas'); air.className = 'air'; cap.className = 'cap';
    for (const c of [air, cap]) c.setAttribute('aria-hidden', 'true');
    hero.append(air); name.append(cap); window.Mint.heroParts.push(cap);
    const a = air.getContext('2d'), c = cap.getContext('2d');
    let W = 1, H = 1, D = 1, CW = 1, UP = 22, seen = false, raf = 0, last = 0, T = 0, grown = 0;
    let runs = []; /* the tops of the letters: stretches of columns with a height for each */
    const flakes = Array.from({ length: innerWidth < 700 ? 34 : 80 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 1.6, a: Math.random() * 6 })), bits = [];
    /* find the top edge of every letter by drawing the same word out of sight */
    function outline() {
      const r = top.getBoundingClientRect(), cs = getComputedStyle(name), w = name.offsetWidth, h = name.offsetHeight; if (!w) return;
      CW = w; UP = Math.round(h * 0.17);
      const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d', { willReadFrequently: true });
      x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
      const m = x.measureText('MINT'), base = (h - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent; x.fillText('MINT', 0, base);
      const d = x.getImageData(0, 0, w, h).data, tops = [];
      for (let i = 0; i < w; i++) { let y = -1; for (let j = 0; j < h * 0.5; j++) if (d[(j * w + i) * 4 + 3] > 120) { y = j; break; } tops.push(y); }
      runs = []; let cur = null;
      tops.forEach((y, i) => { if (y < 0) { cur = null; return; } if (!cur || Math.abs(y - cur.y[cur.y.length - 1]) > 5) { cur = { x: i, y: [], h: [] }; runs.push(cur); } cur.y.push(y); cur.h.push(0); });
      runs = runs.filter(q => q.y.length > 10);
      cap.width = Math.round(w * D); cap.height = Math.round((h * 0.62 + UP) * D); cap.style.width = w + 'px'; cap.style.height = h * 0.62 + UP + 'px'; cap.style.top = -UP + 'px';
    }
    function size() { D = Math.min(2, devicePixelRatio || 1); W = hero.clientWidth; H = hero.clientHeight; air.width = Math.round(W * D); air.height = Math.round(H * D); outline(); }
    const most = (q, i) => { const n = q.h.length, e = Math.min(i, n - 1 - i) / Math.min(16, n / 2); return UP * 0.62 * Math.min(1, e) ** 0.5 * (0.72 + 0.28 * Math.sin(i * 0.11 + q.x)); };
    function step(now) {
      raf = 0; if (!seen || document.hidden) return; raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!root.classList.contains('hero-in')) return; T += dt; grown += dt;
      if (!root.classList.contains('sea')) {
        a.setTransform(D, 0, 0, D, 0, 0); a.clearRect(0, 0, W, H); a.fillStyle = css(SNOW);
        for (const f of flakes) { f.y += (0.035 + 0.075 * f.z) * dt; f.x += (0.012 + 0.016 * Math.sin(T * 0.7 + f.a)) * (0.5 + f.z) * dt; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } if (f.x > 1.02) f.x -= 1.04; a.globalAlpha = 0.25 + 0.5 * f.z; a.beginPath(); a.arc(f.x * W, f.y * H, 0.7 + 2.5 * f.z, 0, 7); a.fill(); }
        a.globalAlpha = 1;
      } else a.clearRect(0, 0, air.width, air.height);
      /* it settles quickly at first, then more slowly */
      c.setTransform(D, 0, 0, D, 0, UP * D); c.clearRect(0, -UP, CW, cap.height);
      const rate = (grown < 9 ? 2.4 : 0.8) * dt;
      for (const q of runs) {
        const n = q.h.length;
        for (let k = 0; k < Math.max(1, n / 26); k++) { const i = Math.floor(Math.random() * n), w = 5 + Math.random() * 9; for (let j = Math.max(0, i - w | 0); j < Math.min(n, i + w); j++) q.h[j] = Math.min(most(q, j), q.h[j] + rate * 7 * (1 - ((j - i) / w) ** 2)); }
        for (let i = 1; i < n - 1; i++) q.h[i] += ((q.h[i - 1] + q.h[i + 1]) / 2 - q.h[i]) * 0.22;
        c.fillStyle = css(SHADE); c.beginPath(); c.moveTo(q.x, q.y[0]); for (let i = 0; i < n; i++) c.lineTo(q.x + i, q.y[i] - q.h[i]); for (let i = n - 1; i >= 0; i--) c.lineTo(q.x + i, q.y[i] + Math.min(2.2, q.h[i] * 0.4)); c.fill();
        c.fillStyle = css(SNOW); c.beginPath(); c.moveTo(q.x, q.y[0]); for (let i = 0; i < n; i++) c.lineTo(q.x + i, q.y[i] - q.h[i]); for (let i = n - 1; i >= 0; i--) c.lineTo(q.x + i, q.y[i] - q.h[i] * 0.12); c.fill();
      }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > 0.8) { bits.splice(i, 1); continue; } c.fillStyle = css(SNOW, 1 - b.t / 0.8); c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
    }
    const go = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(step); } };
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; go(); }).observe(hero);
    document.addEventListener('visibilitychange', go);
    new ResizeObserver(size).observe(hero);
    (document.fonts && document.fonts.load ? document.fonts.load('800 80px "Shippori Mincho B1"', 'MINT') : Promise.resolve()).then(size, size);
    name.addEventListener('pointermove', e => { /* sweep it off */
      const r = top.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (const q of runs) for (let i = 0; i < q.h.length; i++) { const X = q.x + i; if (Math.abs(X - x) < 15 && Math.abs(q.y[i] - y) < 40 && q.h[i] > 1.2) { if (i % 3 === 0 && bits.length < 140) bits.push({ x: X, y: q.y[i] - q.h[i] / 2, vx: (e.movementX || 0) * 9 + (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 90, r: 0.9 + Math.random() * 2, t: 0 }); q.h[i] *= 0.15; } }
    }, { passive: true });
  }
}
