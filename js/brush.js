/* The brush that draws the opening and the winter night: dry strokes made of many hairs, firs under snow, a moon.
   Its random numbers start from a fixed seed, so a picture comes out the same every time. */
window.Brush = function (INK) {
  'use strict';
  const css = (c, a = 1) => `rgb(${c.map(v => Math.round(v * 255)).join(' ')} / ${a})`;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const NIGHT = INK.void, SNOW = INK.ink, PINE = INK.shrine, RED = INK.red, GOLD = INK.gold, SHADE = mix(INK.ink, INK.shrine, 0.30);
  let seed = 7;
  const reseed = n => { seed = n; };
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = k => k * k * (3 - 2 * k);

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

  /* one white disc laid down in a few wide strokes, with a brush edge and grey seas in thinned ink */
  function moon(c, x, y, r) {
    c.save(); c.translate(x, y); c.rotate(-0.32);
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
  }
  return { css, mix, clamp, ease, rnd, reseed, brush, pine, flick, moon, NIGHT, SNOW, PINE, RED, GOLD, SHADE };
};
