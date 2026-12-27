/* The drawings on the paper slide and the one on the mouse pad. Each has the real number of marks in it:
   240 dabs a second, 8,960 dots, 28 hairs, 44.5 centimetres. They only run while they are on the screen. */
{
  const { INK, reduce, clamp, inkGet } = window.Mint, $ = s => document.querySelector(s);
  const css = (c, a = 1) => `rgb(${c.map(v => Math.round(v * 255)).join(' ')} / ${a})`;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  /* calls draw(now, dt) every frame while the element can be seen, and draw(…) once when it cannot move */
  function live(el, fit, draw) {
    let on = false, raf = 0, last = 0;
    const loop = now => { raf = 0; if (!on || document.hidden) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (draw(now, dt) !== false) raf = requestAnimationFrame(loop); };
    const go = () => { if (reduce) { draw(0, 0); return; } if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const size = () => { if (el.clientWidth) { fit(); go(); } };
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(el); else { addEventListener('resize', size); size(); }
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; go(); }, { rootMargin: '60px' }).observe(el); else { on = true; go(); }
    document.addEventListener('visibilitychange', go);
    return go;
  }
  /* a piece of the brush art in this page's red */
  const red = url => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = css(INK.red); x.fillRect(0, 0, c.width, c.height); ok(c); }; im.src = url; });
  const dpr = () => Math.min(2, devicePixelRatio || 1);
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /* ---------- the monitor. Two brushes cross the paper at the same speed. Each may only touch it when its
     screen redraws, so the slower screen leaves gaps ---------- */
  {
    const cv = $('#hz'), g = cv.getContext('2d'), GAP = 1.6; /* at 60 a second the dabs land this many dab widths apart */
    let SPAN = 0.1, W = 1, H = 1, yours = 60, t = reduce ? 1 : 0, aim = 1, dab = null, done = false;
    /* one press of the brush, cut out of the painted bands */
    const dabs = [];
    inkGet().then(art => {
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas'); c.width = 150; c.height = 100;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(art, 140 + i * 290, (i % 4) * 128 + 4, 420, 120, 0, 0, 150, 100);
        const d = x.getImageData(0, 0, 150, 100), q = d.data;
        for (let k = 0; k < q.length; k += 4) {
          const px = (k / 4) % 150, py = Math.floor(k / 600), u = (px - 62) / (px < 62 ? 56 : 86), v = (py - 50) / 46, r = u * u + v * v * (1 + 0.35 * u);
          const n = q[k] / 255, edge = clamp((1 - r) * 3.2), a = clamp((n - (1.04 - 1.02 * edge)) * 9);
          q[k] = INK.void[0] * 255; q[k + 1] = INK.void[1] * 255; q[k + 2] = INK.void[2] * 255; q[k + 3] = a * 255;
        }
        x.putImageData(d, 0, 0); dabs.push(c);
      }
      kick();
    }, () => {});
    /* how often does this visitor's own screen redraw? */
    function measure(done_) {
      const ts = []; let n = 0;
      const f = now => { ts.push(now); if (++n < 50) { requestAnimationFrame(f); return; } const d = ts.slice(8).map((v, i, a) => (i ? v - a[i - 1] : 0)).slice(1).sort((a, b) => a - b), hz = 1000 / (d[Math.floor(d.length / 2)] || 16.7); done_([30, 48, 60, 72, 75, 90, 100, 120, 144, 160, 165, 170, 180, 200, 240, 280, 300, 360, 390, 480, 500, 540].reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a))); };
      requestAnimationFrame(f);
    }
    const say = () => { $('#hz-you').textContent = yours >= 240 ? `Yours manages ${yours}, so it keeps up.` : `The screen you are on: ${yours}.`; };
    if (reduce) say(); else measure(v => { yours = v; say(); });
    function lane(y, hz, label, name) {
      const x0 = 0, x1 = W, n = Math.floor(SPAN * hz), h = H * 0.27;
      for (let i = 0; i <= n; i++) {
        const k = i / hz / SPAN; if (k > t) break;
        const im = dabs[Math.floor(hash(i + hz) * dabs.length)]; if (!im) continue;
        const w = h * (1.22 + 0.2 * hash(i * 3 + hz)), x = x0 + (x1 - x0 - h) * k + h * 0.5;
        g.save(); g.translate(x, y + (hash(i * 7 + hz) - 0.5) * h * 0.10); g.rotate((hash(i * 5) - 0.5) * 0.16 - 0.05); if (i % 2) g.scale(1, -1); g.drawImage(im, -w * 0.45, -h / 2, w, h); g.restore();
      }
      g.fillStyle = css(INK.void); g.textBaseline = 'alphabetic';
      g.font = `600 ${W < 520 ? 14 : 15.5}px "Be Vietnam Pro", sans-serif`; g.fillText(label, 0, y - h * 0.5 - 10);
    }
    const kick = live(cv, () => { const d = dpr(); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); SPAN = (W - H * 0.27) / (H * 0.27 * 1.3 * GAP) / 60; done = false; }, (now, dt) => {
      if (dabs.length && !reduce) t = aim < t ? aim : Math.min(aim, t + dt / 1.7);
      if (reduce) t = 1;
      g.clearRect(0, 0, W, H);
      lane(H * 0.30, yours, `Your screen, ${yours} times a second`); lane(H * 0.84, 240, 'Mine, 240 times a second');
      return !(t >= aim && dabs.length && document.fonts && document.fonts.status === 'loaded' && now - (done || (done = now)) > 400);
    });
    /* the pointer pulls both brushes back and forth */
    if (fine) { cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); aim = t = clamp((e.clientX - r.left) / r.width); done = false; kick(); }); cv.addEventListener('pointerleave', () => { aim = 1; done = false; kick(); }); }
  }

  /* ---------- the graphics card: 8,960 dots, one for each core. A small copy of the opening runs out of sight,
     and every dot is as big as its bit of that picture is dark ---------- */
  {
    const cv = $('#cores'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    let W = 1, H = 1, d = 1, nx = 0, ny = 0, eng = null, src = null, val = null, dot = null, at = 0, mx = -9e3, my = -9e3, U = null;
    if (gl) {
      const pr = gl.createProgram();
      for (const [t, q] of [[gl.VERTEX_SHADER, 'attribute vec3 a;uniform vec2 R;varying float r;void main(){r=a.z;gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0.,1.);gl_PointSize=a.z*2.+2.;}'],
        [gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec3 C;varying float r;void main(){float a=clamp(r+.5-length(gl_PointCoord-.5)*(r*2.+2.),0.,1.);gl_FragColor=vec4(C*a,a);}']]) { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); gl.attachShader(pr, o); }
      gl.linkProgram(pr);
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl.useProgram(pr); U = { R: gl.getUniformLocation(pr, 'R') }; gl.uniform3fv(gl.getUniformLocation(pr, 'C'), INK.void);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
    }
    function make() {
      const tall = W < 560; nx = tall ? 80 : 128; ny = tall ? 112 : 70; /* both make 8,960 */
      src = document.createElement('canvas'); eng = window.Opening ? window.Opening(src, null, INK, [nx * 3, ny * 3, tall ? 1.06 : 1.42]) : null;
      val = new Float32Array(nx * ny); dot = new Float32Array(nx * ny * 3); at = 0;
      for (let y = 0, i = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) { dot[i * 3] = (x + 0.5) * W / nx * d; dot[i * 3 + 1] = (y + 0.5) * W / nx * d; }
    }
    function look() { /* read the small picture */
      eng.draw(1 / 12, 0.6);
      const q = src.getContext('2d').getImageData(0, 0, nx * 3, ny * 3).data;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        let l = 0;
        for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const k = ((y * 3 + b) * nx * 3 + x * 3 + a) * 4; l += q[k] * 0.35 + q[k + 1] * 0.45 + q[k + 2] * 0.2; }
        val[y * nx + x] = 1 - clamp(l / 9 / 235);
      }
    }
    if (U) {
      live(cv, () => { d = dpr(); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height); make(); }, (now, dt) => {
        if (!eng) return false;
        if (!at || now - at > 83) { at = now || 1; look(); }
        const s = W / nx * d, k = reduce ? 1 : 1 - Math.exp(-dt * 16), R = s * 11, X = mx * d, Y = my * d;
        for (let y = 0, i = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) {
          const cx = (x + 0.5) * s, cy = (y + 0.5) * s, dx = cx - X, dy = cy - Y, q = dx * dx + dy * dy;
          let ox = 0, oy = 0; if (q < R * R) { const m = Math.sqrt(q) || 1, f = (1 - m / R) ** 2 * s * 5.2; ox = dx / m * f; oy = dy / m * f; }
          dot[i * 3] += (cx + ox - dot[i * 3]) * k * 0.7; dot[i * 3 + 1] += (cy + oy - dot[i * 3 + 1]) * k * 0.7;
          dot[i * 3 + 2] += (s * (0.105 + 0.50 * val[i] ** 0.85) - dot[i * 3 + 2]) * k;
        }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferData(gl.ARRAY_BUFFER, dot, gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, nx * ny);
      });
      if (!reduce) { const set = e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }; cv.addEventListener('pointermove', set, { passive: true }); cv.addEventListener('pointerdown', set, { passive: true }); cv.addEventListener('pointerleave', () => { mx = my = -9e3; }); }
    }
  }

  /* ---------- the processor: 28 threads as 28 hairs. 8 fast cores hold a thick pair each, 12 small cores a thin one.
     They hang in the wind, and the pointer combs them ---------- */
  {
    const cv = $('#hairs'), g = cv.getContext('2d'), N = 18, hairs = [];
    let W = 1, H = 1, T = 3, px = null, py = 0, pull = 0;
    /* thick pairs and thin ones are mixed, the way hair is */
    const order = []; { let f = 0, e = 0; for (let i = 0; i < 20; i++) if (f < 8 && (i % 5 === 0 || i % 5 === 2)) { order.push(2); f++; } else { order.push(1); e++; } while (order.filter(v => v === 2).length < 8) order[order.lastIndexOf(1)] = 2; }
    function make() {
      hairs.length = 0; let i = 0; const total = 28, w = W * 0.30;
      order.forEach((n, c) => { for (let q = 0; q < n; q++, i++) { const u = i / (total - 1), len = H * (0.90 + 0.10 * hash(c + 3)) * (1 - 0.16 * Math.abs(u - 0.45)); hairs.push({ x: W * 0.17 + w * u, thick: n === 2, ph: c * 0.55 + q * 0.12, seg: len / N, p: Array.from({ length: N + 1 }, (_, k) => ({ x: W * 0.17 + w * u + k * 3, y: k * len / N, ox: W * 0.17 + w * u + k * 3, oy: k * len / N })) }); } });
      for (let k = 0; k < 160; k++) step(1 / 60);
    }
    function step(h) {
      T += h;
      for (const s of hairs) {
        for (let k = 1; k <= N; k++) {
          const q = s.p[k], f = k / N, w = 0.62 + 0.30 * Math.sin(T * 1.15 - f * 2.6 + s.ph) + 0.16 * Math.sin(T * 2.7 - f * 5 + s.ph * 2);
          let ax = H * 1.25 * w, ay = H * 1.55;
          if (px !== null) { const dx = q.x - px, dy = q.y - py, r = Math.hypot(dx, dy); if (r < H * 0.16) { ax += pull * 26 * (1 - r / (H * 0.16)); ay += Math.sign(dy || 1) * 40; } }
          const vx = (q.x - q.ox) * 0.965, vy = (q.y - q.oy) * 0.965; q.ox = q.x; q.oy = q.y; q.x += vx + ax * h * h; q.y += vy + ay * h * h;
        }
        for (let it = 0; it < 9; it++) { s.p[0].x = s.x; s.p[0].y = 8; for (let k = 1; k <= N; k++) { const a = s.p[k - 1], b = s.p[k], dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy) || 1, e = (r - s.seg) / r * (k === 1 ? 1 : 0.5); b.x -= dx * e; b.y -= dy * e; if (k > 1) { a.x += dx * e; a.y += dy * e; } } }
      }
      pull *= 0.92;
    }
    let tie = null; red('assets/ink-dab.webp').then(c => { tie = c; kick(); });
    const kick = live(cv, () => { const d = dpr(); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); make(); }, (now, dt) => {
      for (let k = Math.max(1, Math.round(dt * 120)); k > 0 && dt; k--) step(1 / 120);
      g.clearRect(0, 0, W, H); g.fillStyle = css(INK.void);
      for (const s of hairs) {
        const a = [], b = [], w0 = s.thick ? Math.max(4.6, W * 0.0165) : Math.max(1.5, W * 0.0048);
        for (let k = 0; k <= N; k++) { const q0 = s.p[Math.max(0, k - 1)], q1 = s.p[Math.min(N, k + 1)], dx = q1.x - q0.x, dy = q1.y - q0.y, r = Math.hypot(dx, dy) || 1, f = k / N, w = w0 / 2 * (0.55 + 0.75 * Math.sin(Math.min(1, f * 1.25 + 0.15) * 2.7)) * (1 - f ** 5) + 0.25; a.push([s.p[k].x - dy / r * w, s.p[k].y + dx / r * w]); b.unshift([s.p[k].x + dy / r * w, s.p[k].y - dx / r * w]); }
        g.beginPath(); g.moveTo(...a[0]);
        for (const L of [a, b]) { for (let k = 1; k < L.length - 1; k++) g.quadraticCurveTo(L[k][0], L[k][1], (L[k][0] + L[k + 1][0]) / 2, (L[k][1] + L[k + 1][1]) / 2); g.lineTo(...L[L.length - 1]); }
        g.fill();
      }
      /* the tie that holds them */
      if (tie) g.drawImage(tie, W * 0.10, 0, W * 0.44, Math.max(22, H * 0.075));
    });
    if (!reduce) { let lx = null; cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left; if (lx !== null) pull = Math.max(-W * 1.2, Math.min(W * 1.2, pull + (x - lx) * 9)); lx = px = x; py = e.clientY - r.top; }, { passive: true }); cv.addEventListener('pointerleave', () => { px = lx = null; }); }
  }

  /* ---------- the mouse pad. Valorant turns 0.07 degrees for each step of the mouse, times the sensitivity ---------- */
  {
    const cv = $('#turn'), g = cv.getContext('2d'), mat = $('#mat'), V = CONFIG.valorant;
    const CM = 360 / (0.07 * V.sens * V.dpi) * 2.54, PAD = 49; /* centimetres */
    let W = 1, H = 1, k = reduce ? 1 : 0, aim = 1, stroke = null, seen = 0;
    red('assets/ink-stroke.webp').then(c => { stroke = c; kick(); });
    const kick = live(cv, () => { const d = dpr(); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }, (now, dt) => {
      if (!seen) seen = now;
      if (!reduce) { if (now - seen > 350) k += (aim - k) * (1 - Math.exp(-dt * (aim === 1 && k < 0.98 ? 3.2 : 16))); if (Math.abs(aim - k) < 0.002) k = aim; } else k = 1;
      g.clearRect(0, 0, W, H);
      /* the canvas is a little larger than the pad: 3% on each side, 4% above */
      const pad = W / 1.06, x0 = W * (0.03 / 1.06), top = H * (0.04 / 1.16), ph = H / 1.16, cm = pad / PAD, sx = x0 + (PAD - CM) / 2 * cm, y = top + ph * 0.845, h = Math.max(26, pad * 0.088), len = CM * cm * k;
      if (stroke) { g.save(); g.beginPath(); g.rect(0, 0, sx + len, H); g.clip(); g.drawImage(stroke, sx - cm * 0.5, y - h / 2, (CM + 1.6) * cm, h); g.restore(); }
      /* a mark every quarter turn, under the pad */
      const by = top + ph + 12, fs = Math.max(12.5, pad * 0.0225);
      g.font = `600 ${fs}px "Be Vietnam Pro", sans-serif`; g.textBaseline = 'top'; g.lineCap = 'round';
      for (let q = 0; q <= 4; q++) { const x = sx + CM * cm * q / 4, on = k >= q / 4 - 0.003; g.strokeStyle = css(INK.ink, on ? 0.95 : 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(x, by); g.lineTo(x, by + 9); g.stroke(); g.fillStyle = css(INK.ink, on ? 0.95 : 0.45); g.textAlign = q === 0 ? 'left' : q === 4 ? 'right' : 'center'; g.fillText(q * 90 + '°', q === 0 ? x - 1 : q === 4 ? x + 5 : x + 3, by + 14); }
      /* where the hand is now, and which way that has turned me */
      if (k < 0.995 || aim < 1) {
        const x = sx + len, t = `${Math.round(k * 360)}°  ${(CM * k).toFixed(1)} cm`; g.font = `600 ${fs * 1.12}px "Be Vietnam Pro", sans-serif`; const w = g.measureText(t).width + 24, bx = Math.max(x0 + 6, Math.min(x0 + pad - w - 6, x - w / 2));
        g.fillStyle = css(INK.void, 0.94); g.beginPath(); g.roundRect(bx, y - h * 0.5 - fs * 2.7, w, fs * 2.1, 4); g.fill(); g.fillStyle = css(INK.ink); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, bx + 12, y - h * 0.5 - fs * 1.62);
      }
      if (aim < 1 || k < 0.995) { /* a dial: me from above */
        const r = pad * 0.058, cx = x0 + pad - r * 1.55, cy = top + r * 1.55, a = -Math.PI / 2 + k * Math.PI * 2;
        g.fillStyle = css(INK.void, 0.94); g.beginPath(); g.arc(cx, cy, r * 1.18, 0, 7); g.fill();
        g.fillStyle = css(INK.red, 0.9); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, -Math.PI / 2, a); g.closePath(); g.fill();
        g.strokeStyle = css(INK.ink); g.lineWidth = Math.max(2, r * 0.10); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 1.02, cy + Math.sin(a) * r * 1.02); g.stroke(); g.fillStyle = css(INK.ink); g.beginPath(); g.arc(cx, cy, r * 0.17, 0, 7); g.fill();
      }
      return !(k === aim && stroke && now - seen > 400);
    });
    if (fine && !reduce) { mat.addEventListener('pointermove', e => { const r = mat.getBoundingClientRect(), cm = (e.clientX - r.left) / r.width * PAD - (PAD - CM) / 2; aim = clamp(cm / CM); kick(); }, { passive: true }); mat.addEventListener('pointerleave', () => { aim = 1; kick(); }); }
  }
}
