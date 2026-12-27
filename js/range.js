/* The range: a night sea with a red sun and five targets. On a computer the mouse is captured and turns the view
   exactly as far as Valorant would on my settings: 0.07 degrees for each step of the mouse, times the sensitivity.
   On a phone (or where the mouse can't be captured) the view stays still and you tap or click the targets.
   A result can be sent as a link: it holds the time and the seed, so a friend on the same kind of device gets the
   same five targets. */
{
  const M = window.Mint, { INK, reduce, clamp, rand } = M, V = CONFIG.valorant, $ = s => document.querySelector(s), RAD = Math.PI / 180;
  const sec = $('#range'), cv = $('#range-cv'), fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const N = 6, S = 8, VFOV = 70.53; /* Valorant shows 103 degrees across on a 16:9 screen, which is 70.53 up and down */

  /* ---------- the picture ---------- */
  const FS = `precision highp float;
uniform vec2 R,A;uniform float F,T,G;uniform sampler2D K;uniform vec3 cV,cD,cP,cB,cM,cW,cR,cG;
uniform vec4 uT[${N}],uS[${S}],uQ[${S}];
const float TAU=6.2831853;
float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*91.3458);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float band(float row,float u,float v){return abs(v)>1.?0.:texture2D(K,vec2(u,(row+.5+v*.485)*.125)).r;}
float blot(float c,vec2 q){return max(abs(q.x),abs(q.y))>1.?0.:texture2D(K,vec2((c+.5+q.x*.496)*.25,.75+q.y*.248)).r;}
float press(float n,float p){p=min(p,.98);return smoothstep(1.-p,1.07-p,n);}
/* a hill line that closes on itself all the way round */
float ridge(float az,float r,float s){vec2 p=vec2(cos(az),sin(az))*r+s;return vn(p)*.62+vn(p*2.3+7.)*.28+vn(p*6.1+3.)*.10;}
void main(){
  vec2 q=(gl_FragCoord.xy*2.-R)/R.y*F;
  vec3 d=normalize(vec3(q,1.));
  float cy=cos(A.y),sy=sin(A.y),cx=cos(A.x),sx=sin(A.x);
  d=vec3(d.x,d.y*cy+d.z*sy,d.z*cy-d.y*sy);d=vec3(d.x*cx+d.z*sx,d.y,d.z*cx-d.x*sx);
  float az=atan(d.x,d.z),el=asin(clamp(d.y,-1.,1.)),turn=az/TAU;
  vec3 c;
  float hair=band(mod(floor(el*38.),4.),turn*7.+floor(el*38.)*.37,fract(el*38.)*1.9-.95);
  if(el>0.){
    /* night, brushed on in three tones */
    float t=el*1.9+(hair-.5)*.16;
    c=mix(cP,cD,smoothstep(.20,.26,t));c=mix(c,cV,smoothstep(.62,.70,t));
    c=mix(cB,c,smoothstep(.055,.075,t));
    /* the sun: one big red disc, dry at the bottom where the sea air is */
    vec2 s=vec2(az,(el-.115))/.265;float l=length(s);
    float str=band(1.,s.x*.21+.3,fract(s.y*3.6)*1.9-.95);
    float dry=.98-.86*smoothstep(-.05,-.62,s.y);
    float sun=smoothstep(1.006,.994,l+(hair-.5)*.012)*press(str*.8+.22,dry);
    c=mix(c,cR,sun);
    /* long clouds */
    for(int i=0;i<4;i++){
      float f=float(i),y0=.10+.105*f+.02*sin(f*4.),a0=f*1.9+T*.004*(1.+f*.4),x=fract((az-a0)/TAU+.5)-.5,L=.10+.05*sin(f*2.3+1.);
      float v=(el-y0-.010*sin(x*40.+f))/(.016+.007*f),u=x/L*.5+.5;
      if(u>0.&&u<1.&&abs(v)<1.){float n=band(f,u*.55+f*.21,v);float m=press(n,.92-.75*smoothstep(.35,1.,u))*smoothstep(0.,.03,u);c=mix(c,i==1?cW:cV,m);}
    }
    /* stars, only where it is dark */
    vec2 g=vec2(az*26.,el*26.),id=floor(g);float st=h1(id);if(st>.93){vec2 o=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.6;c=mix(c,cW,smoothstep(.075*st,.03,length(o))*smoothstep(.42,.55,el)*(.5+.5*sin(T*2.+st*90.)));}
    /* three rows of hills, each one fading into mist at its foot */
    for(int i=0;i<3;i++){
      float f=float(i),open=smoothstep(.15,.75,abs(az)),r=ridge(az,2.6+f*1.5,f*17.+2.)*(.150-.034*f)*(.30+.70*open)+.006*(2.-f);
      float k=(r-el);
      if(k>-.004){float mist=press(band(mod(f+1.,4.),turn*(9.+f*3.),fract(el*30.+f*.4)*1.9-.95),1.02-smoothstep(.010,.075,k)*(.92-.18*f));
        vec3 hc=i==0?cB:i==1?cP:cD;c=mix(c,hc,smoothstep(-.0015,.0015,k+(hair-.5)*.006)*max(mist,smoothstep(.03,.0,k)));}
    }
  }else{
    /* the sea: strokes that get finer toward the horizon */
    float z=1./max(.004,-el),row=log(z)*7.,id=floor(row),v=fract(row)*2.-1.;
    float wob=sin(az*9.*min(z,30.)*.12+T*.9+id*1.7)*.18,u=turn*(5.+min(z,60.)*.16)+id*.37+T*.004*(mod(id,2.)*2.-1.);
    float n=band(mod(id,4.),u,clamp(v+wob,-1.,1.));
    c=mix(cD,cV,smoothstep(-.02,-.42,el));
    c=mix(c,cP,press(n,.52)*.9);
    c=mix(c,cB,press(n,.24+.22*exp(el*9.)));
    float w=.27+.10*-el,col=1.-smoothstep(w*.55,w,abs(az)+(hair-.5)*.05);
    c=mix(c,cR,press(n,.30+.42*col*(.6+.4*sin(id*2.3+T*1.4)))*step(.02,col)*smoothstep(-.75,-.30,el));
    c=mix(c,cW,press(n,.10+.14*col)*smoothstep(.5,1.,vn(vec2(az*18.,id+T*.7)))*.9);
  }
  /* targets: a brush ring and a solid middle, on a dark breath so they stand off the sun */
  for(int i=0;i<${N};i++){
    if(uT[i].w<=0.)continue;
    vec3 o=uT[i].xyz;float cs=dot(d,o);if(cs<.985)continue;
    vec3 rt=normalize(vec3(o.z,0.,-o.x)),up=cross(o,rt);vec2 p=vec2(dot(d,rt),dot(d,up))/G;float l=length(p),a=atan(p.y,p.x)/TAU+.5,k=uT[i].w;
    c=mix(c,cV,smoothstep(1.62,1.30,l)*.88*min(1.,k));
    float rr=band(0.,a*.8+float(i)*.17,(l-1.)/.30),grow=step(a,k*1.02);
    c=mix(c,cW,press(rr,.90-.34*a)*grow);
    c=mix(c,i==5?cG:cW,smoothstep(.52,.47,l+(vn(p*7.)-.5)*.05)*step(.55,k));
  }
  /* hits and misses, drying off */
  for(int i=0;i<${S};i++){
    if(uQ[i].y<=0.)continue;
    vec3 o=uS[i].xyz;if(dot(d,o)<.93)continue;
    vec3 rt=normalize(vec3(o.z,0.,-o.x)),up=cross(o,rt);vec2 p=vec2(dot(d,rt),dot(d,up))/uS[i].w;float ca=cos(uQ[i].x*7.),sa=sin(uQ[i].x*7.);p=vec2(ca*p.x+sa*p.y,ca*p.y-sa*p.x);
    float n=blot(mod(floor(uQ[i].x*13.),4.),p),hr=band(1.,p.x*.36+.2,fract(p.y*1.4)*1.9-.95),m=press(n,uQ[i].y)*smoothstep(uQ[i].z*1.1-.08,uQ[i].z*1.1,hr*.8+.2*n);
    c=mix(c,uQ[i].w>.5?cR:cM,m);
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
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, art); 
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    for (const [k, v] of [['cV', INK.void], ['cD', mix(INK.void, INK.shrine, 0.5)], ['cP', INK.shrine], ['cB', INK.brush], ['cM', INK.violet], ['cW', INK.ink], ['cR', INK.red], ['cG', INK.gold]]) gl.uniform3fv(U[k], v);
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
    const tk = Math.floor(T * 12) / 12;
    gl.uniform2f(U.R, W, H); gl.uniform2f(U.A, yaw, pitch); gl.uniform1f(U.F, Math.tan(VFOV / 2 * RAD)); gl.uniform1f(U.T, tk); gl.uniform1f(U.G, size0());
    const a = new Float32Array(N * 4), b = new Float32Array(S * 4), c = new Float32Array(S * 4);
    targets.forEach((o, i) => { if (o.on) a.set([...dir(o.y, o.p), Math.min(1, (now - o.at) / 260 + 0.02)], (o.first ? 5 : i) * 4); });
    splats.forEach((s, i) => { const k = (now - s.at) / 1000; b.set([...s.d, s.r], i * 4); c.set([s.s, Math.min(0.97, 0.5 + k * 8), clamp((k - s.keep) / 0.7), s.hit ? 1 : 0], i * 4); });
    gl.uniform4fv(U.uT, a); gl.uniform4fv(U.uS, b); gl.uniform4fv(U.uQ, c);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    raf = 0; if (!gl || (!playing && (!seen || document.hidden))) return;
    const ms = now - last; last = now; T += Math.min(0.05, ms / 1000);
    splats = splats.filter(s => now - s.at < (s.keep + 0.75) * 1000);
    if (!playing) { /* the view on the page drifts, and leans toward the pointer */
      const wide = innerWidth > 900; /* on a wide screen the sun stands beside the words, on a phone above them */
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
    splats.push({ d: hit ? dir(hit.y, hit.p) : v, r: hit ? size0() * 4.6 : size0() * 1.5, s: Math.random(), at: now, keep: hit ? 0.35 : 0.1, hit: !!hit });
    if (!hit) return;
    hit.on = false; M.buzz(20);
    if (hit.first) { if (snd) M.sfxTick(); begin(now); return; }
    hits++; fast = Math.min(fast, (now - tLast) / 1000); tLast = now; pips[hits - 1].classList.add('hit');
    if (snd) M.playKill(hits, snd.t + 0.02);
    if (hits === 5) finish(now); else M.feed('xh', 'target', hits > 1 ? '\u00d7' + hits : '');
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
    if (!fine && navigator.share) { try { await navigator.share({ title: 'Five targets', text: `I did it in ${endT.firstChild.textContent} s. Same five targets, your turn.`, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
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
  M.inkGet().then(art => {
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
