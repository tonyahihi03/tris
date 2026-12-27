/* The opening: a short anime clip. She waits on a snowy roof (a loop); Start plays the clip, she turns and fires at
   you, the bullet hits your screen, and the page is behind the broken glass.
   There are two cuts of both videos, wide and tall, so a phone gets its own framing instead of a cropped one.
   The videos have no sound of their own: js/site.js plays assets/opening.mp3 along with the picture. */
window.Opening = function (root, cv, glassCv) {
  'use strict';
  const clamp = v => Math.min(1, Math.max(0, v)), ease = v => 1 - (1 - v) ** 3;
  const loop = root.querySelector('.loop'), clip = root.querySelector('.clip'), g = cv.getContext('2d', { alpha: false });
  if (!g || !clip || !clip.canPlayType || !clip.canPlayType('video/mp4')) return null;
  const AT = { fire: 4.58, burst: 0.27, end: 1.62 };   /* fire: seconds into the clip. The other two: after the glass is hit */
  let W = 1, H = 1, tall = null;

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
    gl.uniform3fv(u.uW, [1, 1, 1]); gl.uniform3fv(u.uD, [0.02, 0.05, 0.10]);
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

  /* the frame on the screen, exactly as CSS shows it (cover), so the glass breaks out of the same picture */
  function grab(v) {
    const d = Math.min(1.5, devicePixelRatio || 1), vw = v.videoWidth, vh = v.videoHeight;
    if (!vw) return false;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const s = Math.max(cv.width / vw, cv.height / vh), w = vw * s, h = vh * s, [ox, oy] = getComputedStyle(v).objectPosition.split(' ').map(n => parseFloat(n) / 100);
    try { g.drawImage(v, (cv.width - w) * ox, (cv.height - h) * oy, w, h); } catch { return false; }
    return true;
  }

  let raf = 0, wait = 0, began = 0, seen = 0, t0 = 0, broken = 0, hooks = {}, told = {};
  const tell = k => { if (!told[k]) { told[k] = true; if (hooks[k]) hooks[k](); } };
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  function smash(v) {
    broken = grab(v) && glassBreak(W / 2, H / 2) ? 1 : -1; t0 = performance.now(); root.classList.add('hit'); tell('hit');
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (broken) {
      const s = (now - t0) / 1000;
      if (broken > 0) glassDraw(s, s - AT.burst);
      if (s >= AT.burst) tell('burst');
      if (s >= AT.end) { api.stop(); tell('end'); }
      return;
    }
    const t = clip.currentTime;
    if (!seen && t > 0.001 && clip.readyState > 1) { seen = now; root.classList.add('playing'); tell('roll'); }
    if (seen) {
      if (t >= AT.fire) tell('fire');
      if (clip.ended || t >= clip.duration - 0.03) smash(clip);
    } else if (now - began > 5000) smash(loop); /* the clip never arrived: she still breaks the glass */
  }
  const api = {
    AT, get size() { return [W, H]; },
    /* seconds of the clip already shown, so sound can join in the right place */
    get time() { return clip.currentTime || 0; },
    resize() {
      W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
      const t = H > W;
      if (t === tall) return;
      tall = t; const k = t ? 'tall' : 'wide';
      loop.poster = `assets/opening-${k}.webp`; loop.src = `assets/opening-loop-${k}.mp4`; clip.src = `assets/opening-${k}.mp4`;
      if (root.classList.contains('gating')) play(loop);
    },
    /* she waits on the roof */
    rest() {
      clearTimeout(wait); cancelAnimationFrame(raf); raf = 0; seen = broken = 0; told = {};
      root.classList.remove('playing', 'hit'); clip.pause(); try { clip.currentTime = 0; } catch {}
      if (glass) glass.gl.clear(glass.gl.COLOR_BUFFER_BIT);
      play(loop);
    },
    stop() { clearTimeout(wait); cancelAnimationFrame(raf); raf = 0; loop.pause(); clip.pause(); },
    /* after(seconds), then the clip. calls: roll (first frame is up), fire, hit, burst, end */
    shoot(after, calls) {
      hooks = calls; told = {}; glassInit();
      const go = () => { began = performance.now(); play(clip); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
      if (after) wait = setTimeout(go, after * 1000); else go();
    }
  };
  api.resize();
  return api;
};
