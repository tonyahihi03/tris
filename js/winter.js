/* The night behind the page, for "Let it snow". It has the same controls as js/sea.js, so the page can use either.
   It is one tall painting (assets/down.webp). Scrolling is the way down: the moon, then through the clouds, past the
   towers, to a square with a tree that lights up when you reach it. A click throws up snow; on the tree it hangs a bauble. */
window.WinterEngine = function (cv, fx, opts) {
  'use strict';
  const g = cv.getContext('2d'), f = fx.getContext('2d'), still = !!opts.still, small = Math.min(innerWidth, innerHeight) < 600;
  if (!g || !f) return null;
  const clamp = v => Math.min(1, Math.max(0, v)), TAU = Math.PI * 2;
  /* the bulbs on the painted tree: x, y (of 10000), colour, how early they light (of 100) */
  const BULB = ['255,205,120', '255,84,84', '127,236,200', '255,246,220'], STAR = [0.72, 0.6771], DATA = [5290,9088,0,0,5480,9112,3,0,5737,9105,2,0,5903,9144,0,0,6219,9139,2,0,6346,9125,3,0,6589,9156,2,0,6829,9176,2,0,7137,9157,0,0,7467,9143,3,0,7521,9158,0,0,7808,9163,3,0,8017,9127,1,0,8126,9143,0,0,8474,9125,0,0,8735,9100,2,0,8917,9076,1,0,9232,9052,2,0,5367,8928,2,7,5564,8946,2,7,5916,8966,2,7,6032,8979,1,7,6299,8972,2,7,6600,8988,2,7,6749,8963,2,7,7051,9002,3,7,7199,8992,1,7,7425,8965,2,7,7666,8981,1,7,7889,8968,3,7,8176,8959,3,7,8301,8940,2,7,8572,8930,2,7,8729,8932,2,7,9004,8894,1,7,5528,8774,1,14,5722,8777,1,14,5962,8811,0,14,6234,8818,2,14,6417,8820,1,14,6705,8803,2,14,6801,8825,0,14,7017,8831,2,14,7273,8850,1,14,7497,8801,1,14,7737,8837,1,14,8020,8812,3,14,8182,8818,1,14,8416,8803,0,14,8730,8752,1,14,8928,8762,1,14,5661,8607,2,21,5765,8629,3,21,6178,8643,3,21,6345,8638,1,21,6522,8671,2,21,6739,8655,3,21,6934,8655,1,21,7205,8656,3,21,7461,8665,0,21,7699,8668,0,21,7818,8658,3,21,8074,8650,0,21,8332,8652,1,21,8579,8619,0,21,8869,8569,3,21,5776,8423,0,29,5963,8466,3,29,6200,8464,2,29,6357,8467,3,29,6603,8485,0,29,6771,8503,3,29,7100,8489,3,29,7268,8514,2,29,7555,8498,3,29,7675,8516,0,29,7852,8500,3,29,8097,8495,0,29,8357,8452,2,29,8741,8443,1,29,5925,8273,0,36,6138,8278,2,36,6346,8304,0,36,6504,8317,0,36,6832,8334,3,36,6968,8324,0,36,7212,8320,0,36,7379,8343,1,36,7613,8315,3,36,7877,8314,3,36,8158,8279,0,36,8299,8291,2,36,8585,8264,1,36,5989,8119,2,43,6230,8145,3,43,6443,8137,2,43,6701,8158,3,43,6916,8199,0,43,7064,8161,0,43,7342,8202,2,43,7474,8177,2,43,7801,8183,2,43,7956,8147,1,43,8135,8164,3,43,8408,8085,3,43,6124,7962,3,50,6363,7993,3,50,6572,7992,0,50,6799,8021,3,50,7037,8027,2,50,7174,8020,2,50,7456,8033,1,50,7605,8008,1,50,7832,7982,1,50,7974,8001,0,50,8167,7990,3,50,6317,7802,2,57,6481,7829,1,57,6626,7807,1,57,6914,7844,1,57,7105,7860,3,57,7273,7876,3,57,7559,7844,2,57,7745,7818,2,57,7878,7845,0,57,8123,7818,2,57,6367,7648,2,64,6557,7629,2,64,6774,7659,1,64,7021,7690,2,64,7166,7694,1,64,7409,7667,1,64,7602,7669,2,64,7848,7673,2,64,8012,7653,1,64,6509,7464,3,71,6748,7515,0,71,6862,7511,0,71,7164,7514,1,71,7334,7500,3,71,7471,7512,2,71,7643,7495,3,71,7867,7456,2,71,6644,7312,3,79,6843,7353,3,79,7013,7331,1,79,7188,7341,2,79,7383,7377,2,79,7566,7362,3,79,7776,7303,2,79,6776,7137,0,86,6933,7204,2,86,7137,7216,1,86,7278,7176,1,86,7466,7206,3,86,7620,7183,0,86,6915,6975,0,93,7071,7050,2,93,7182,7026,1,93,7356,7048,1,93,7481,7014,2,93,7033,6815,2,100,7126,6867,0,100,7197,6864,1,100,7274,6892,2,100,7356,6837,0,100];
  const bulbs = []; for (let i = 0; i < DATA.length; i += 4) bulbs.push({ x: DATA[i] / 1e4, y: DATA[i + 1] / 1e4, c: DATA[i + 2], k: DATA[i + 3] / 100, ph: Math.random() * 6 });
  const TREE = { x: 0.72, half: 0.245, top: 0.674, foot: 0.928 };
  let W = 1, H = 1, D = 1, S = 1, ox = 0, T = 0, P = 0, last = 0, raf = 0, level = 1.4, vis = 1, lit = 0, awake = false, wind = 0.3, gust = 0, px = 0.5, stale = false;
  const flakes = [], puffs = [], baubles = [], art = new Image(); art.src = 'assets/down.webp';
  art.onload = () => { stale = true; if (still && raf === 0 && level > 1.2) { size(); api.redraw(); } };
  const glow = BULB.map(c => { const e = document.createElement('canvas'); e.width = e.height = 64; const x = e.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(255,255,255,1)`); q.addColorStop(0.10, `rgba(${c},1)`); q.addColorStop(0.28, `rgba(${c},.42)`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return e; });

  function size() {
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; D = Math.min(devicePixelRatio || 1, small ? 2 : 1.5);
    for (const c of [cv, fx]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
    const iw = art.naturalWidth || 1500, ih = art.naturalHeight || 4800;
    S = Math.max(W / iw, H * 3.1 / ih); ox = Math.min(0, Math.max(W - iw * S, W * 0.52 - TREE.x * iw * S));
    if (!flakes.length) for (let i = 0, n = still ? 0 : small ? 90 : 190; i < n; i++) flakes.push({ x: Math.random() * 1.1, y: Math.random(), z: Math.random() ** 1.7, a: Math.random() * 6, s: Math.random() });
  }
  const at = (x, y) => [ox + x * art.naturalWidth * S, y * art.naturalHeight * S - P * (art.naturalHeight * S - H)];

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (level < 1.25) { whiteout(); return; }
    g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#0a1836'; g.fillRect(0, 0, W, H);
    if (art.naturalWidth) {
      const [x, y] = at(0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(art, x, y, art.naturalWidth * S, art.naturalHeight * S);
      if (lit > 0) {
        const beat = opts.beat(), u = art.naturalWidth * S; g.globalCompositeOperation = 'lighter';
        for (const b of bulbs) { const on = clamp((lit * 1.15 - b.k) * 8); if (!on) continue; const [a, c] = at(b.x, b.y), r = u * 0.021 * on * (0.74 + 0.26 * Math.sin(T * 2.2 + b.ph)) * (1 + beat * 0.5); g.drawImage(glow[b.c], a - r, c - r, r * 2, r * 2); }
        const top = clamp((lit - 0.84) * 7); if (top) { const [a, c] = at(STAR[0], STAR[1]), r = u * 0.115 * top * (1 + beat * 0.25); g.drawImage(glow[0], a - r, c - r, r * 2, r * 2); star(a, c, u * 0.030 * top); }
        g.globalCompositeOperation = 'source-over';
      }
      for (const b of baubles) { const [a, c] = at(b.x, b.y), r = art.naturalWidth * S * 0.0125 * Math.min(1, b.age * 6), sw = Math.sin(T * 2 + b.ph) * 0.12 * Math.exp(-b.age * 0.3); bauble(a + sw * r * 3, c, r, b.c); }
    }
    fall(g, false);
    if (vis < 1) { g.globalAlpha = (1 - vis) ** 1.5; g.fillStyle = '#eef7fb'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function star(x, y, r) { g.fillStyle = '#fff6d8'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function bauble(x, y, r, c) {
    const q = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(0.22, `rgb(${BULB[c]})`); q.addColorStop(0.62, `rgb(${BULB[c]})`); q.addColorStop(0.64, `rgba(${BULB[c].split(',').map(v => v * 0.55 | 0)},1)`); q.addColorStop(1, `rgba(${BULB[c].split(',').map(v => v * 0.55 | 0)},1)`);
    g.fillStyle = '#ffd58a'; g.fillRect(x - r * 0.22, y - r * 1.32, r * 0.44, r * 0.42); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function fall(c, near) {
    const w = wind + gust, u = Math.min(W, H); c.fillStyle = '#f2f9fc';
    for (const q of flakes) { if ((q.z > 0.80) !== near) continue; const r = u * (0.0012 + 0.0058 * q.z ** 1.6), v = 0.05 + 0.16 * q.z; c.globalAlpha = (near ? 0.40 : 0.35 + 0.6 * q.z) * vis; c.beginPath(); c.ellipse(q.x * W, q.y * H, r * (1 + Math.abs(w) * 0.4), r, Math.atan2(v, w * 0.09), 0, TAU); c.fill(); }
    if (near) for (const p of puffs) { c.globalAlpha = clamp(1.4 - p.age * 1.6) * vis; c.beginPath(); c.arc(p.x * W, p.y * H, u * p.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  /* the blizzard that covers the page, and blows off again when it thaws: a soft white wall with flakes torn off its edge */
  function whiteout() {
    g.clearRect(0, 0, cv.width, cv.height); g.setTransform(D, 0, 0, D, 0, 0);
    const y = H * (1 - level), q = g.createLinearGradient(0, y - H * 0.22, 0, y + H * 0.16);
    q.addColorStop(0, 'rgba(238,247,251,0)'); q.addColorStop(0.55, 'rgba(238,247,251,.72)'); q.addColorStop(1, 'rgba(238,247,251,1)'); g.fillStyle = q; g.fillRect(0, y - H * 0.22, W, H * 1.4);
    g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
    for (let i = 0, n = small ? 130 : 300; i < n; i++) { const a = (i * 0.61803) % 1, b = (i * 0.75488 + T * (0.6 + a)) % 1, x = ((a * 1.7 + T * (1.1 + (i % 7) * 0.2)) % 1.4 - 0.2) * W, yy = y + H * 0.12 - b ** 1.7 * H * 0.95, r = H * (0.0010 + 0.0040 * a * a); g.globalAlpha = (1 - b) * 0.95; g.lineWidth = r * 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x - H * (0.02 + 0.05 * a), yy + H * (0.006 + 0.014 * a)); g.stroke(); }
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
    /* the tree lights up from the bottom when you get to it */
    lit = clamp(lit + (P > 0.88 ? dt * 0.55 : -dt * 1.6));
    if (lit > 0.95 && !awake) { awake = true; if (opts.onWake) opts.onWake(); }
    if (P < 0.5) awake = false;
    draw();
    f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height);
    if (level > 1.2) { f.setTransform(D, 0, 0, D, 0, 0); fall(f, true); }
  }
  const api = {
    start() { if (raf) return; size(); P = opts.world().p; if (still) { api.redraw(); return; } last = performance.now(); raf = requestAnimationFrame(step); },
    stop() { cancelAnimationFrame(raf); raf = 0; lit = 0; awake = false; baubles.length = 0; f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height); },
    redraw() { P = opts.world().p; lit = P > 0.88 ? 1 : 0; draw(); },
    level(v) { level = v; }, show(v) { vis = v; },
    resize() { if (still) { size(); api.redraw(); } else stale = true; },
    point(x) { const n = x / W; gust = Math.max(-3, Math.min(3, gust + (n - px) * 6)); px = n; },
    poke(x, y) {
      if (art.naturalWidth) { /* on the tree? */
        const ix = (x - ox) / (art.naturalWidth * S), iy = (y + P * (art.naturalHeight * S - H)) / (art.naturalHeight * S), k = (iy - TREE.top) / (TREE.foot - TREE.top);
        if (k > 0.05 && k < 0.97 && Math.abs(ix - TREE.x) < TREE.half * k * 0.92) { baubles.push({ x: ix, y: iy, c: baubles.length % 3, age: 0, ph: baubles.length * 2 }); if (baubles.length > 60) baubles.shift(); return true; }
      }
      for (let i = 0; i < 22; i++) { const a = -Math.PI * (0.1 + 0.8 * Math.random()), v = 0.10 + 0.42 * Math.random(); puffs.push({ x: x / W, y: y / H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.0016 + 0.0052 * Math.random() ** 2, age: Math.random() * 0.15 }); }
      return false;
    }
  };
  return api;
};
