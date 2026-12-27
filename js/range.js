/* The range: the roof from the opening, all the way round, with five baubles to shoot. On a computer the mouse is captured and turns the view
   exactly as far as Valorant would on my settings: 0.07 degrees for each step of the mouse, times the sensitivity.
   On a phone (or where the mouse can't be captured) the view stays still and you tap or click the targets.
   A result can be sent as a link: it holds the time and the seed, so a friend on the same kind of device gets the
   same five targets. */
{
  const M = window.Mint, { reduce, clamp, rand } = M, V = CONFIG.valorant, $ = s => document.querySelector(s), RAD = Math.PI / 180;
  const sec = $('#range'), cv = $('#range-cv'), fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const N = 6, S = 8, VFOV = 70.53; /* Valorant shows 103 degrees across on a 16:9 screen, which is 70.53 up and down */

  /* ---------- the picture ---------- */
  const FS = `precision highp float;
uniform vec2 R,A;uniform float F,T,G;uniform sampler2D K;uniform vec4 uT[${N}],uS[${S}],uQ[${S}];
const float TAU=6.2831853;
float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*91.3458);}
/* the flat patch of sky around a point: x to the right, y up, 1 is one radius */
vec2 near(vec3 d,vec3 o,float r){vec3 rt=normalize(vec3(o.z,0.,-o.x)),up=cross(o,rt);return vec2(dot(d,rt),dot(d,up))/r;}
float spark(vec2 p,float n,float sharp){float a=atan(p.y,p.x),l=length(p);return smoothstep(.06,.0,l-mix(sharp,1.,pow(abs(cos(a*n*.5)),9.)));}
void main(){
  vec2 q=(gl_FragCoord.xy*2.-R)/R.y*F;
  vec3 d=normalize(vec3(q,1.));
  float cy=cos(A.y),sy=sin(A.y),cx=cos(A.x),sx=sin(A.x);
  d=vec3(d.x,d.y*cy+d.z*sy,d.z*cy-d.y*sy);d=vec3(d.x*cx+d.z*sx,d.y,d.z*cx-d.x*sx);
  float az=atan(d.x,d.z),el=asin(clamp(d.y,-1.,1.));
  /* the painting goes all the way round: 360 degrees across, from 55 above the horizon to 35 below */
  vec3 c=texture2D(K,vec2(az/TAU+.5,clamp((55.-el*57.29578)/90.,.004,.996))).rgb;
  /* snow, two sheets of it */
  for(int i=0;i<2;i++){float f=float(i),k=26.-11.*f;vec2 g=vec2(az*k+T*(.35+.3*f)+f*9.,el*k+T*(1.1+.9*f)),id=floor(g);float h=h1(id+f*51.);
    if(h>.72){vec2 o=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6;c=mix(c,vec3(.95,.98,1.),smoothstep(.055+.05*f*h,.02,length(o))*(.75-.35*f));}}
  /* targets: glass baubles, shaded in flat tones like the rest of the picture */
  for(int i=0;i<${N};i++){
    if(uT[i].w<=0.)continue;
    vec3 o=uT[i].xyz;if(dot(d,o)<.96)continue;
    float w=uT[i].w,pop=w<1.?w*(1.+.35*sin(w*3.1416)):1.;vec2 p=near(d,o,G*pop);p.y+=.04*sin(T*1.7+float(i)*2.);float l=length(p);
    vec3 b=i==5?vec3(1.,.78,.34):mod(float(i),2.)<.5?vec3(.95,.17,.25):vec3(.30,.86,.68);
    c+=b*.42*exp(-max(l-1.,0.)*3.6)*step(1.,l);
    vec2 h=vec2(p.x,p.y-1.09);if(abs(h.x)<.26&&abs(h.y)<.17)c=abs(h.x)>.21||abs(h.y)>.12?vec3(.10,.08,.12):h.x<-.02?vec3(1.,.90,.62):vec3(.83,.60,.27);
    float ring=abs(length(p-vec2(0.,1.36))-.13);c=mix(c,vec3(.95,.76,.40),smoothstep(.05,.03,ring));
    if(l<1.){
      vec3 n=vec3(p,sqrt(max(0.,1.-l*l)));float t=dot(n,normalize(vec3(-.55,.62,.60)));
      float z=p.y+.16*n.z,band=step(abs(z),.24)*step(.045,abs(abs(z)-.17));vec3 m=mix(b,vec3(.97,.99,1.),band);
      m*=t>.34?vec3(1.08):t>-.05?vec3(.74,.72,.82):vec3(.40,.40,.58);
      m=mix(m,vec3(1.),step(length((p-vec2(-.40,.46))*mat2(.8,.6,-.6,.8)*vec2(1.,1.9)),.21));m=mix(m,vec3(1.),step(length(p-vec2(-.62,.12)),.055));
      m+=vec3(.25,.75,.70)*step(.80,l)*step(dot(p,normalize(vec2(.7,-.6))),1.)*smoothstep(.55,.62,dot(p/l,normalize(vec2(.7,-.6))));
      c=mix(vec3(.05,.06,.12),m,smoothstep(.97,.93,l));
    }
  }
  /* a hit: a white star, then the pieces fly. a miss: a small ring */
  for(int i=0;i<${S};i++){
    if(uQ[i].x<=0.)continue;
    vec3 o=uS[i].xyz;if(dot(d,o)<.90)continue;
    vec2 p=near(d,o,uS[i].w);float k=uQ[i].y,s=uQ[i].x,l=length(p);
    if(uQ[i].w<.5){c=mix(c,vec3(.9,1.,1.),smoothstep(.10,.04,abs(l-.25-k*3.2))*max(0.,1.-k*4.));continue;}
    vec3 b=uQ[i].w>2.5?vec3(1.,.78,.34):uQ[i].w<1.5?vec3(.95,.17,.25):vec3(.30,.86,.68);
    float e=1.-exp(-k*7.),fl=max(0.,1.-k*6.);
    for(int j=0;j<11;j++){float f=float(j),a=f*.571+s*6.,v=.35+.65*h1(vec2(f,s*40.)),r=e*v*.95;vec2 m=p-vec2(cos(a)*r,sin(a)*r-k*k*.85);float t=k*(6.+f)+f,ca=cos(t),sa=sin(t);m=vec2(ca*m.x+sa*m.y,ca*m.y-sa*m.x)/(.105*(.6+v));
      if(m.y>-.6&&m.y<1.-abs(m.x)*1.9&&k<.62)c=mod(f,3.)<.5?vec3(.96,.99,1.):b*(mod(f,2.)<.5?1.05:.66);}
    c=mix(c,vec3(1.),smoothstep(.06,.0,abs(l-e*1.05))*max(0.,1.-k*3.));
    if(fl>0.){vec2 m=p/(.35+k*5.);c=mix(c,mix(b,vec3(1.),.65),spark(m,8.,.22)*fl);c=mix(c,vec3(1.),spark(m*1.7,8.,.30)*fl);}
  }
  gl_FragColor=vec4(c,1.);
}`;
  let gl = null, U = null, W = 1, H = 1, q = 1;
  function init(art) {
    gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', desynchronized: true });
    if (!gl) return false;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.info('range:', gl.getShaderInfoLog(o)); return false; } gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); U = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(pr, i).name.replace('[0]', ''); U[nm] = gl.getUniformLocation(pr, nm); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art);
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; leave(true); $('#range-go').hidden = true; });
    return true;
  }
  function size() {
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1, d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3.2e6 / (w * h))) * q;
    W = Math.max(2, Math.round(w * d)); H = Math.max(2, Math.round(h * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  }

  /* ---------- state ---------- */
  let yaw = innerWidth > 900 ? -0.4 : 0, pitch = innerWidth > 900 ? 0.075 : -0.06, T = 0, last = 0, raf = 0, seen = false, playing = false, mode = 'lock', phase = 'idle', slow = [0, 0];
  let targets = [], splats = [], shots = 0, hits = 0, t0 = 0, tLast = 0, best = 99, seed = 0, friend = null, fast = 9;
  let dpi = 800;
  const size0 = () => (mode === 'tap' ? 3.0 : 1.75) * RAD; /* how big a target looks, from its middle to its edge */
  const dir = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
  { const v = parseFloat(store('tris-range')); if (v > 0.3 && v < 99) best = v; const p = parseInt(store('tris-dpi'), 10); if ([400, 800, 1600, 3200].includes(p)) dpi = p; }
  { const m = location.hash.match(/^#range=(\d{1,2}\.\d{2})-(\d{1,6})(t?)$/); if (m && +m[1] >= 0.5) friend = { t: +m[1], seed: +m[2], tap: !!m[3] }; }

  /* five places on the sky, always the same five for the same seed */
  function spread(n) {
    let s = n * 7919 + 13; const r = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
    const asp = innerWidth / innerHeight, half = Math.atan(Math.tan(VFOV / 2 * RAD) * asp), tap = mode === 'tap';
    const yr = Math.min(44 * RAD, half * 0.84), lo = tap ? -14 * RAD : -5 * RAD, hi = tap ? 25 * RAD : 17 * RAD, out = [];
    for (let i = 0; out.length < 5 && i < 4000; i++) {
      const y = (r() * 2 - 1) * yr, p = lo + r() * (hi - lo), gap = (tap ? 9 : 13) * RAD * (1 - i / 5000);
      if (Math.hypot(y, p - 0.04) > 8 * RAD && out.every(o => Math.hypot(o.y - y, o.p - p) > gap)) out.push({ y, p });
    }
    return out;
  }

  function draw(now) {
    size(); gl.viewport(0, 0, W, H);
    gl.uniform2f(U.R, W, H); gl.uniform2f(U.A, yaw, pitch); gl.uniform1f(U.F, Math.tan(VFOV / 2 * RAD)); gl.uniform1f(U.T, T); gl.uniform1f(U.G, size0());
    const a = new Float32Array(N * 4), b = new Float32Array(S * 4), c = new Float32Array(S * 4);
    targets.forEach((o, i) => { if (o.on) a.set([...dir(o.y, o.p), Math.min(1, (now - o.at) / 260 + 0.02)], (o.first ? 5 : i) * 4); });
    splats.forEach((s, i) => { const k = (now - s.at) / 1000; b.set([...s.d, s.r], i * 4); c.set([s.s + 0.01, k, 0, s.hit], i * 4); });
    gl.uniform4fv(U.uT, a); gl.uniform4fv(U.uS, b); gl.uniform4fv(U.uQ, c);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    raf = 0; if (!gl || (!playing && (!seen || document.hidden))) return;
    const ms = now - last; last = now; T += Math.min(0.05, ms / 1000);
    splats = splats.filter(s => now - s.at < 700);
    if (!playing) { /* the view on the page drifts, and leans toward the pointer */
      const wide = innerWidth > 900; /* on a wide screen the moon stands beside the words, on a phone above them */
      yaw += ((wide ? -0.40 : 0) + Math.sin(T * 0.09) * 0.10 + lean[0] * 0.12 - yaw) * 0.04; pitch += ((wide ? 0.075 : -0.06) + lean[1] * 0.05 - pitch) * 0.04;
    } else if (phase === 'play') clock.textContent = ((now - t0) / 1000).toFixed(2);
    if (ms < 300) { slow[0] += ms; if (++slow[1] >= 45) { const avg = slow[0] / slow[1]; slow = [0, 0]; if (avg > 22 && q > 0.45) q *= 0.8; } }
    draw(now); raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && gl) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const lean = [0, 0];

  /* ---------- the screen you play on ---------- */
  const rg = document.createElement('div'); rg.id = 'rg'; rg.setAttribute('role', 'dialog'); rg.setAttribute('aria-label', 'The range'); rg.tabIndex = -1;
  rg.innerHTML = '<div class="rhud"><b></b><span></span><ul aria-hidden="true"><li></li><li></li><li></li><li></li><li></li></ul></div><i class="rx" aria-hidden="true"></i><div class="rend" role="status"><p class="rt0"></p><p class="won"></p><p class="more"></p><div class="rbtn"><button type="button" class="shoot again">Again</button><button type="button" class="pill send"><span aria-live="polite"></span></button></div></div><button type="button" class="pill rout">Leave</button>';
  document.body.append(rg);
  const clock = rg.querySelector('.rhud b'), tip = rg.querySelector('.rhud span'), pips = [...rg.querySelectorAll('.rhud li')], endT = rg.querySelector('.rt0'), won = rg.querySelector('.won'), more = rg.querySelector('.more'), send = rg.querySelector('.send'), home = cv.parentNode, mark = document.createComment('');
  home.insertBefore(mark, cv);

  function ready(now) {
    phase = 'ready'; shots = hits = 0; fast = 9; splats = []; rg.classList.remove('over'); rg.classList.add('play'); rg.classList.toggle('tap', mode === 'tap');
    seed = friend ? friend.seed : Math.floor(rand(1, 999999));
    targets = [{ y: 0, p: 0.045, on: true, at: now, first: true }]; if (mode === 'tap') { yaw = 0; pitch = 0.05; }
    clock.textContent = '0.00'; tip.textContent = mode === 'tap' ? (fine ? 'Click the gold one to start' : 'Tap the gold one to start') : 'Shoot the gold one to start'; pips.forEach(p => p.classList.remove('hit'));
  }
  function begin(now) { phase = 'play'; t0 = tLast = now; tip.textContent = friend ? `Beat ${friend.t.toFixed(2)}` : ''; targets = spread(seed).map(o => ({ ...o, on: true, at: now })); }
  function finish(now) {
    phase = 'end'; const t = Math.round((now - t0) / 10) / 100, rec = t < best, miss = shots - hits;
    clock.textContent = t.toFixed(2); tip.textContent = '';
    M.feed('ace');
    setTimeout(() => {
      if (!playing) return;
      if (document.pointerLockElement) document.exitPointerLock();
      if (rec) { best = t; store('tris-range', String(t)); showBest(); }
      endT.innerHTML = ''; endT.append(t.toFixed(2)); { const s = document.createElement('small'); s.textContent = 's'; endT.append(s); }
      const goal = friend ? friend.t : CONFIG.rangeBest || 0;
      won.textContent = goal ? (t < goal ? `You beat ${friend ? 'them' : 'me'} by ${(goal - t).toFixed(2)}.` : t === goal ? 'A dead heat.' : `${(t - goal).toFixed(2)} short of ${friend ? 'theirs' : 'mine'}.`) : rec ? 'Your best so far.' : '';
      won.hidden = !won.textContent;
      more.textContent = `${miss === 0 ? 'No misses.' : miss === 1 ? 'One miss.' : miss + ' misses.'} Quickest flick ${fast.toFixed(2)} s.${rec ? '' : ` Your best is ${best.toFixed(2)}.`}`;
      send.firstChild.textContent = 'Challenge a friend'; send.dataset.url = `${location.origin}${location.pathname}#range=${t.toFixed(2)}-${seed}${mode === 'tap' ? 't' : ''}`;
      rg.classList.remove('play'); rg.classList.add('over'); rg.querySelector('.again').focus({ preventScroll: true, focusVisible: false });
    }, 1100);
  }
  function fire(vy, vp, now) {
    if (phase !== 'ready' && phase !== 'play') return;
    const v = dir(vy, vp), snd = M.sound(); let hit = null, near = 9;
    for (const o of targets) if (o.on) { const w = dir(o.y, o.p), a = Math.acos(clamp(v[0] * w[0] + v[1] * w[1] + v[2] * w[2])); if (a < size0() * (mode === 'tap' ? 1.45 : 1.05) && a < near) { near = a; hit = o; } }
    if (snd) M.sfxGun(snd.out, snd.t, 0.30 * snd.lv);
    if (phase === 'play') shots++;
    if (splats.length >= S) splats.shift();
    splats.push({ d: hit ? dir(hit.y, hit.p) : v, r: hit ? size0() * 4.2 : size0() * 1.5, s: Math.random(), at: now, hit: !hit ? 0 : hit.first ? 3 : 1 + targets.indexOf(hit) % 2 });
    if (!hit) return;
    hit.on = false; M.buzz(20);
    if (hit.first) { if (snd) M.sfxTick(); begin(now); return; }
    hits++; fast = Math.min(fast, (now - tLast) / 1000); tLast = now; pips[hits - 1].classList.add('hit');
    if (snd) M.playKill(hits, snd.t + 0.02);
    if (hits === 5) finish(now); else M.feed('xh', 'bauble', hits > 1 ? '\u00d7' + hits : '');
  }

  function lock() {
    if (!rg.requestPointerLock) return Promise.reject(new Error('no lock'));
    /* ask for the mouse's own steps, without the acceleration the system adds */
    const plain = () => Promise.resolve(rg.requestPointerLock());
    try { const p = rg.requestPointerLock({ unadjustedMovement: true }); return p && p.then ? p.catch(plain) : Promise.resolve(); } catch { return plain(); }
  }
  function enter() {
    if (playing || !gl || M.busy()) return;
    M.audioInit(); M.seaReset();
    mode = fine && !reduce ? 'lock' : 'tap'; if (/[?&]tap\b/.test(location.search)) mode = 'tap';
    rg.style.visibility = 'hidden'; rg.classList.add('on');
    if (mode === 'lock') lock().catch(() => { mode = 'tap'; rg.classList.add('tap'); });
    const go = () => {
      rg.prepend(cv); rg.style.visibility = ''; playing = true; yaw = 0; pitch = 0.045; M.root.classList.add('rg-on'); M.lockSite(true); M.duck(0.35); rg.focus({ preventScroll: true });
      q = Math.max(q, 0.7); wake(); ready(performance.now());
    };
    if (reduce) go(); else M.brushOver('靶场', 'The range', { cover: go });
  }
  function leave(now_) {
    if (!playing) return;
    if (document.pointerLockElement) document.exitPointerLock();
    phase = 'idle';
    const go = () => { playing = false; targets = []; splats = []; mark.after(cv); rg.className = ''; M.root.classList.remove('rg-on'); M.lockSite(false); M.duck(1); goBtn.focus({ preventScroll: true, focusVisible: false }); wake(); };
    if (reduce || now_ || !M.brushOver('靶场', 'The range', { cover: go })) go();
  }

  addEventListener('mousemove', e => {
    if (playing) { if (document.pointerLockElement === rg && phase !== 'end') { const k = 0.07 * V.sens * (V.dpi / dpi) * RAD; yaw += e.movementX * k; pitch = Math.max(-1.4, Math.min(1.4, pitch - e.movementY * k)); } return; }
    lean[0] = e.clientX / innerWidth * 2 - 1; lean[1] = 1 - e.clientY / innerHeight * 2;
  }, { passive: true });
  rg.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target.closest && e.target.closest('button'))) return;
    const now = performance.now();
    if (mode === 'lock') { if (document.pointerLockElement === rg) fire(yaw, pitch, now); else if (phase === 'ready') lock().catch(() => {}); return; }
    const f = Math.tan(VFOV / 2 * RAD), x = (e.clientX * 2 - innerWidth) / innerHeight * f, y = (innerHeight - e.clientY * 2) / innerHeight * f, l = Math.hypot(x, y, 1), cy = Math.cos(pitch), sy = Math.sin(pitch), dy = (y * cy + sy) / l, dz = (cy - y * sy) / l;
    fire(yaw + Math.atan2(x / l, dz), Math.asin(dy), now);
  });
  /* Esc gives the mouse back; the browser does that by itself, so letting go means leaving */
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing && mode === 'lock' && (phase === 'ready' || phase === 'play')) leave(); });
  addEventListener('keydown', e => { if (!playing) return; if (e.key === 'Escape') { e.preventDefault(); leave(); } else if ((e.key === 'r' || e.key === 'R') && phase === 'end') again(); });
  rg.addEventListener('keydown', e => { /* keep Tab inside while it covers the page */
    if (e.key !== 'Tab') return; const f = [...rg.querySelectorAll('button')].filter(b => b.offsetParent); if (!f.length) return;
    const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
  });
  function again() { if (phase !== 'end') return; if (mode === 'lock') lock().catch(() => { mode = 'tap'; }); ready(performance.now()); yaw = 0; pitch = 0.045; }
  rg.querySelector('.again').addEventListener('click', again);
  rg.querySelector('.rout').addEventListener('click', () => leave());
  send.addEventListener('click', async () => {
    const url = send.dataset.url, lab = send.firstChild;
    if (!fine && navigator.share) { try { await navigator.share({ title: 'Five baubles', text: `I did it in ${endT.firstChild.textContent} s. Same five, your turn.`, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); lab.textContent = 'Link copied. They get the same five'; } catch { lab.textContent = 'Copying is blocked here'; }
    setTimeout(() => { lab.textContent = 'Challenge a friend'; }, 2600);
  });

  /* ---------- the slide on the page ---------- */
  const goBtn = $('#range-go'), bestEl = $('#range-best'), beatEl = $('#range-beat');
  function showBest() { const mine = CONFIG.rangeBest ? `My best is ${CONFIG.rangeBest.toFixed(2)} s. ` : ''; bestEl.textContent = mine + (best < 99 ? `Yours is ${best.toFixed(2)} s.` : ''); bestEl.hidden = !bestEl.textContent; }
  showBest();
  if (friend) { beatEl.textContent = friend.tap === !fine ? `A friend did these five in ${friend.t.toFixed(2)} s. Beat that.` : `A friend did five in ${friend.t.toFixed(2)} s ${friend.tap ? 'on a phone' : 'with a mouse'}. Beat that.`; beatEl.hidden = false; }
  const radios = [...document.querySelectorAll('.dpi button')];
  const setDpi = (b, focus) => { dpi = +b.textContent; store('tris-dpi', String(dpi)); radios.forEach(r => { const on = r === b; r.setAttribute('aria-checked', on ? 'true' : 'false'); r.tabIndex = on ? 0 : -1; }); if (focus) b.focus(); };
  setDpi(radios.find(r => +r.textContent === dpi) || radios[1]);
  radios.forEach((b, i) => { b.addEventListener('click', () => { M.sfxTick(); setDpi(b); }); b.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); setDpi(radios[(i + s + radios.length) % radios.length], true); } }); });
  goBtn.addEventListener('click', enter);
  goBtn.disabled = true;
  new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'assets/range.webp'; }).then(art => {
    if (!init(art)) { gl = null; goBtn.hidden = true; return; }
    goBtn.disabled = false;
    if (reduce) { const once = () => { if (!playing) { size(); draw(performance.now()); } }; new ResizeObserver(once).observe(cv); return; }
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }, { rootMargin: '80px' }).observe(sec);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && seen) wake(); });
  }, () => { goBtn.hidden = true; });
  if (friend) { const y = () => { const t = sec.getBoundingClientRect().top + scrollY; scrollTo({ top: t, behavior: 'instant' }); }; if (document.readyState === 'complete') setTimeout(y, 60); else addEventListener('load', () => setTimeout(y, 60), { once: true }); }
  /* a small door for testing */
  M.range = { get state() { return { phase, mode, yaw, pitch, hits, shots, targets, seed, friend }; }, aim: (y, p) => { yaw = y; pitch = p; }, fire: () => fire(yaw, pitch, performance.now()) };
}
