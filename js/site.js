{
window.__siteOK = true;

const $ = s => document.querySelector(s);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const site = $('#site'), hero = $('#top'), intro = $('#intro'), gate = $('#gate');
root.classList.add('js');
if (!reduce) root.classList.add('fx-on');
const clamp = v => Math.max(0, Math.min(1, v));
const easeOut = k => 1 - (1 - k) ** 3;
const rand = (a, b) => a + Math.random() * (b - a);
const xmas = CONFIG.look === 'christmas';
/* the ink colours come from the stylesheet, so a palette change there reaches the canvases too */
const INK = {};
{
  const probe = document.createElement('i'), cs = getComputedStyle(probe);
  document.body.append(probe);
  for (const k of ['void', 'ink', 'shrine', 'violet', 'red', 'brush', 'gold', 'panel']) {
    probe.style.color = `var(--${k})`;
    INK[k] = cs.color.match(/[\d.]+/g).slice(0, 3).map(v => v / 255);
  }
  probe.remove();
}

/* optional media */
if (CONFIG.avatarVideo) {
  const v = Object.assign(document.createElement('video'), { src: CONFIG.avatarVideo, muted: true, loop: true, autoplay: true, playsInline: true });
  v.setAttribute('aria-hidden', 'true');
  v.addEventListener('error', () => v.remove());
  $('.face').append(v);
}
if (CONFIG.bgVideo) {
  const v = Object.assign(document.createElement('video'), { src: CONFIG.bgVideo, muted: true, loop: true, autoplay: true, playsInline: true, className: 'bgv' });
  v.setAttribute('aria-hidden', 'true');
  v.addEventListener('error', () => v.remove());
  hero.prepend(v);
}

/* smooth scrolling */
let lenis = null;
if (!reduce && typeof window.Lenis === 'function') {
  try { lenis = new window.Lenis({ autoRaf: true, anchors: true, lerp: 0.085 }); } catch { lenis = null; }
}

/* song player */
const song = $('#song'), np = $('.np'), playBtn = $('#play'), npState = $('#np-state');
const mini = $('#mini'), miniPlay = $('#mini-play');
let unlocking = false, wantPlay = false, everPlayed = false, heroPlayerSeen = true;
/* the mini player shows once the song has played, and only while the big player is off screen */
function miniSync() { mini.classList.toggle('show', everPlayed && !heroPlayerSeen && !np.classList.contains('nofile')); }
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { heroPlayerSeen = e.isIntersecting; miniSync(); }).observe($('.player'));
miniPlay.addEventListener('click', () => playBtn.click());
function setPlaying(on) {
  np.classList.toggle('playing', on);
  mini.classList.toggle('playing', on);
  playBtn.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + CONFIG.songTitle);
  miniPlay.setAttribute('aria-label', (on ? 'Pause ' : 'Play ') + CONFIG.songTitle);
  if (on && !everPlayed) { everPlayed = true; miniSync(); }
  if (!np.classList.contains('nofile')) npState.textContent = on ? 'Now playing' : 'Paused';
  if (on) startBeat();
}
if (CONFIG.song) song.src = !CONFIG.songFallback || song.canPlayType('audio/mp4; codecs="mp4a.40.2"') ? CONFIG.song : CONFIG.songFallback;
song.addEventListener('play', () => { if (!song.muted) setPlaying(true); });
song.addEventListener('playing', () => { if (!song.muted) { setPlaying(true); fadeStart(); } });
song.addEventListener('pause', () => setPlaying(false));
song.addEventListener('error', () => { np.classList.add('nofile'); setPlaying(false); npState.textContent = 'Song file not found'; });
/* seek bar: drag to any minute or second of the song */
const seekIn = $('#seek'), tCur = $('#t-cur'), tDur = $('#t-dur');
let seeking = false;
const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function songLen() { return isFinite(song.duration) && song.duration > 0 ? song.duration : CONFIG.songLength; }
function showPos(t) {
  const len = songLen();
  seekIn.max = String(Math.round(len));
  seekIn.value = String(Math.round(t));
  seekIn.style.setProperty('--v', (Math.min(1, t / len) * 100).toFixed(2) + '%');
  seekIn.setAttribute('aria-valuetext', fmt(t) + ' of ' + fmt(len));
  tCur.textContent = fmt(t);
  tDur.textContent = fmt(len);
}
song.addEventListener('loadedmetadata', () => showPos(song.currentTime));
song.addEventListener('timeupdate', () => { if (!seeking) showPos(song.currentTime); });
seekIn.addEventListener('input', () => { seeking = true; showPos(+seekIn.value); });
seekIn.addEventListener('change', () => {
  seeking = false;
  try { song.currentTime = +seekIn.value; } catch {}
  showPos(+seekIn.value);
});
seekIn.addEventListener('blur', () => { seeking = false; });
showPos(0);
function playSong() {
  if (!CONFIG.song || np.classList.contains('nofile')) return;
  wantPlay = true;
  if (unlocking) return;
  const p = song.play();
  if (p) p.catch(() => setPlaying(false));
}
function unlockSong() {
  if (!CONFIG.song || unlocking || !song.paused) return;
  unlocking = true;
  song.muted = true;
  const p = song.play();
  const done = () => { unlocking = false; song.muted = false; };
  if (!p) { done(); return; }
  const at = +seekIn.value || 0;
  p.then(() => { done(); if (wantPlay) { setPlaying(true); fadeStart(); } else { song.pause(); song.currentTime = at; } }).catch(done);
}
playBtn.addEventListener('click', () => {
  if (!CONFIG.song) { npState.textContent = 'Song file not added yet'; return; }
  audioInit();
  if (song.paused) playSong(); else { wantPlay = false; song.pause(); }
});

/* the song on the phone lock screen and in the browser's media controls; keyboard media keys work too */
if ('mediaSession' in navigator && window.MediaMetadata) {
  const ms = navigator.mediaSession;
  try {
    ms.metadata = new MediaMetadata({ title: CONFIG.songTitle, artist: 'Kensuke Ushio', album: 'Chainsaw Man – The Movie: Reze Arc',
      artwork: [{ src: 'assets/avatar.webp', sizes: '512x512', type: 'image/webp' }, { src: 'assets/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }] });
  } catch {}
  const msPos = () => { try { if (isFinite(song.duration)) ms.setPositionState({ duration: song.duration, position: Math.min(song.currentTime, song.duration), playbackRate: 1 }); } catch {} };
  const act = (k, fn) => { try { ms.setActionHandler(k, fn); } catch {} };
  act('play', () => { audioInit(); playSong(); });
  act('pause', () => { wantPlay = false; song.pause(); });
  act('seekto', d => { song.currentTime = d.seekTime; msPos(); });
  act('seekbackward', d => { song.currentTime = Math.max(0, song.currentTime - (d.seekOffset || 10)); msPos(); });
  act('seekforward', d => { song.currentTime = Math.min(songLen(), song.currentTime + (d.seekOffset || 10)); msPos(); });
  song.addEventListener('play', () => { ms.playbackState = 'playing'; msPos(); });
  song.addEventListener('pause', () => { ms.playbackState = 'paused'; });
  song.addEventListener('seeked', msPos);
  song.addEventListener('loadedmetadata', msPos);
}
/* a tiny buzz on phones that support it (Android), for the slash and for copying */
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} };

/* the bars and the avatar pulse follow the beat (only for a song file on this site) */
const face = $('.face'), barEls = [...np.querySelectorAll('.bars i')];
let an = null, songGain = null, fbins = null, beatRaf = 0, bassAvg = 0, beat = 0;
function hookSong() {
  if (an || !ac || reduce || ac.state !== 'running') return;
  try {
    if (new URL(song.currentSrc || song.src, location.href).origin !== location.origin) return;
    const src = ac.createMediaElementSource(song);
    an = ac.createAnalyser();
    an.fftSize = 512;
    an.smoothingTimeConstant = 0.6;
    songGain = ac.createGain();
    src.connect(an); an.connect(songGain); songGain.connect(ac.destination);
    fbins = new Uint8Array(an.frequencyBinCount);
    np.classList.add('live');
    applyVol(true);
    if (seaState === 'on' || seaState === 'moving') seaMuffle(true);
  } catch { an = null; }
}
function startBeat() {
  hookSong();
  if (!an || beatRaf) return;
  const hz = ac.sampleRate / an.fftSize;
  const bands = [[40, 130], [130, 600], [600, 2500], [2500, 9000]].map(([a, b]) => [Math.max(1, Math.round(a / hz)), Math.max(2, Math.round(b / hz))]);
  const tick = () => {
    if (song.paused) {
      beatRaf = 0; beat = 0;
      barEls.forEach(b => { b.style.transform = ''; });
      face.style.setProperty('--beat', '0');
      return;
    }
    an.getByteFrequencyData(fbins);
    bands.forEach(([a, b], i) => {
      let sum = 0;
      for (let k = a; k < b; k++) sum += fbins[k];
      const v = sum / (b - a) / 255;
      barEls[i].style.transform = `scaleY(${Math.max(0.14, Math.min(1, v * (1 + i * 0.35))).toFixed(3)})`;
    });
    let bass = 0;
    for (let k = bands[0][0]; k < bands[0][1]; k++) bass += fbins[k];
    bass /= (bands[0][1] - bands[0][0]) * 255;
    bassAvg += (bass - bassAvg) * 0.04;
    beat = Math.max(clamp((bass - bassAvg * 0.9) * 3.5), beat * 0.86);
    if (!inkOn || reduce) face.style.setProperty('--beat', beat.toFixed(3));
    beatRaf = requestAnimationFrame(tick);
  };
  beatRaf = requestAnimationFrame(tick);
}
/* volume: starts at 50%, the slider and mute button change it, and it is remembered */
const volBox = $('.vol'), volIn = $('#vol'), muteBtn = $('#mute');
let vol = CONFIG.songVolume, isMuted = false, duckK = 1;
try { const v = parseFloat(localStorage.getItem('tris-volume')); if (v >= 0 && v <= 1) vol = v; } catch {}
function applyVol(now) {
  const v = (isMuted ? 0 : vol) * duckK;
  if (songGain && ac) { song.volume = 1; songGain.gain.setTargetAtTime(v, ac.currentTime, now ? 0.005 : 0.06); }
  else song.volume = v;
  const shown = isMuted ? 0 : vol;
  volIn.value = String(Math.round(vol * 100));
  volIn.style.setProperty('--v', (shown * 100).toFixed(0) + '%');
  volIn.setAttribute('aria-valuetext', isMuted ? 'Muted' : Math.round(vol * 100) + '%');
  volBox.dataset.l = shown === 0 ? '0' : shown < 0.5 ? '1' : '2';
  muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
  muteBtn.setAttribute('aria-label', isMuted ? 'Unmute' : 'Mute');
}
volIn.addEventListener('input', () => {
  vol = volIn.value / 100;
  isMuted = vol === 0;
  applyVol();
  try { localStorage.setItem('tris-volume', String(vol)); } catch {}
});
muteBtn.addEventListener('click', () => {
  if (isMuted && vol === 0) vol = CONFIG.songVolume;
  isMuted = !isMuted;
  applyVol();
});
function duck(k) { duckK = k; applyVol(); }
let fadeNext = false, fadeRaf = 0;
function fadeArm() { fadeNext = true; cancelAnimationFrame(fadeRaf); duckK = 0; applyVol(true); }
function fadeStart() {
  if (!fadeNext) return;
  fadeNext = false;
  if (reduce) { duck(1); return; }
  const t0 = performance.now(), ms = 2000;
  const step = t => {
    const k = Math.min(1, (t - t0) / ms);
    duckK = k * k; applyVol(true);
    fadeRaf = k < 1 ? requestAnimationFrame(step) : 0;
  };
  fadeRaf = requestAnimationFrame(step);
}

/* the ink ring: one big brush circle painted around the picture, hair by hair, on a small WebGL canvas.
   assets/ink.webp holds four painted brush bands and four splashes. Its brightness says how hard the brush must press
   before ink shows, so the same art can go from soaked to dry. Everything is drawn 12 times a second, like hand-drawn anime.
   - the brush keeps circling: the front is wet, the tail dries out. The song's bass presses it harder
   - pointing at the picture makes the ink lean toward the mouse
   - each slash is a red brush cut with a splash: one cut for the first kill, two for the second, up to four
   - an ACE drowns the picture in ink; it dries off while the ring paints itself again, and a full ring means ready */
const inkCv = $('#ink');
let inkSlash = () => {}, inkPaint = () => {}, inkOn = false;
function inkStart(img) {
  const FPS = 12, TAU = Math.PI * 2, domain = $('.domain'), face = $('#face'), MAX = 6, LAP = 1.12, LEAD = 0.41;
  const gl = inkCv.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const VS = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x,-a.y)*.72;gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
varying vec2 p;uniform sampler2D T;
uniform vec4 uR;   /* brush position in turns, painted length, bass, thrown out by an ace */
uniform vec3 uL;   /* lean x and y, which of the 3 wobble drawings */
uniform vec3 uInk,uRed,uDark;
uniform vec4 uK[${MAX}],uKb[${MAX}],uS[${MAX}],uSb[${MAX}];
const float TAU=6.2831853;
float band(float row,float u,float v){return abs(v)>1.?0.:texture2D(T,vec2(u,(row+.5+v*.485)*.125),-.8).r;}
float blot(float cell,vec2 q){return max(abs(q.x),abs(q.y))>1.?0.:texture2D(T,vec2((cell+.5+q.x*.496)*.25,.75+q.y*.248)).r;}
float press(float n,float P){P=min(P,.98);return smoothstep(1.-P,1.07-P,n);} /* never past full: that would ink the empty space too */
vec2 turn(vec2 q,float a){float c=cos(a),s=sin(a);return vec2(c*q.x+s*q.y,c*q.y-s*q.x);}
float ring(float a,float r,float k){
  float age=fract(uR.x-a)+k,s=uR.x-age;
  if(age>uR.y+.03)return 0.;
  float lean=max(0.,dot(normalize(p),uL.xy));
  float r0=.334+.0075*sin(TAU*s*2.+1.)+.0045*sin(TAU*s*3.125)+.0016*sin(TAU*s*5.+uL.z*2.1)+.03*(age-.5)+uR.w*.2;
  float w=.059*(1.+.2*sin(TAU*s*1.375+2.)+.32*uR.z+.45*lean)*mix(1.,.74,smoothstep(.5,1.1,age));
  float v=(r-r0)/w,n=band(0.,s*1.125,v),hair=band(1.,.37,v); /* 1.125 bands a lap, so every lap looks different */
  float P=.88-.40*smoothstep(.03,.34,age)-.42*smoothstep(.36,1.1,age)+.26*uR.z+.18*lean-uR.w*1.05;
  float m=press(n,P)*smoothstep(0.,.007,age-.004-.055*(1.-hair)*(.3+v*v));
  m*=1.-smoothstep(uR.y-.05*hair,uR.y-.05*hair+.02,age);
  /* drops the brush throws outward as it passes */
  m*=mix(.86,1.,smoothstep(.1,.7,n));
  if(k<.5&&r>r0+w*.7)m=max(m,press(blot(1.,turn(p,2.)/.56),.95-smoothstep(.10,.55,age)-uR.w)*step(age,uR.y));
  return m;
}
void main(){
  float a=fract(atan(p.y,p.x)/TAU+1.),r=length(p);
  float k=0.,red=0.,flood=0.,shade=0.,edge=0.;
  if(r>.2)k=max(ring(a,r,0.),ring(a,r,1.));
  for(int i=0;i<${MAX};i++){
    if(uK[i].w>0.){ /* a cut: angle, side step, how far the brush got, pressure | band, width, length, bend */
      vec2 q=turn(p,uK[i].x);q.y-=uK[i].y+uKb[i].w*(q.x*q.x-.1);
      float t=q.x/uKb[i].z*.5+.5;
      if(t>0.&&t<1.){
        float w=uKb[i].y*(.10+.90*pow(smoothstep(0.,.5,t),.8))*(1.+.10*sin(t*13.+uK[i].x*9.)),v=q.y/w;
        float n=band(uKb[i].x,q.x*.46+uKb[i].x*.3,v),hair=band(3.-uKb[i].x,.61,v);
        float m=press(n,uK[i].w-.44*smoothstep(.22,.60,t)-.34*smoothstep(.6,1.,t))*(1.-smoothstep(-.012,.012,t-uK[i].z*(.62+.42*hair)));
        red=max(red,m);shade=max(shade,m*(1.-smoothstep(.40,.46,hair))*smoothstep(.05,.3,t));
      }
    }
    if(uSb[i].y>0.){ /* a splash: x, y, size, turned | which one, ink, dryness, black or red */
      vec2 o=p-uS[i].xy,q=turn(o,uS[i].w)/uS[i].z,l=turn(vec2(.012,.02),uS[i].w)/uS[i].z,g=turn(o,-.4636)/uS[i].z;
      float n=blot(uSb[i].x,q),hair=band(uSb[i].x,g.x*.36+.2,abs(fract(g.y*.9+uSb[i].x*.21+.1)*2.-1.)*1.7-.85);
      float dry=smoothstep(uSb[i].z*1.1-.08,uSb[i].z*1.1,hair*.8+.2*n),m=press(n,uSb[i].y)*dry,lit=press(blot(uSb[i].x,q+l),uSb[i].y);
      if(uSb[i].w>.5){flood=max(flood,m);}
      else{red=max(red,m);shade=max(shade,m*(1.-lit));}
    }
  }
  /* black ink at the bottom, the ring over it, red cuts on top */
  vec3 c=uDark*flood;float o=flood;
  c=mix(c,uInk,k);o=mix(o,1.,k);
  c=mix(c,mix(uRed,uRed*vec3(.66,.42,.55),shade),red);o=mix(o,1.,red);
  gl_FragColor=vec4(c,o);
}`;
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  let U = null;
  function build() {
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindAttribLocation(pr, 0, 'a'); gl.enableVertexAttribArray(gl.getAttribLocation(pr, 'a')); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    U = {}; for (const n of ['uR', 'uL', 'uInk', 'uRed', 'uDark', 'uK', 'uKb', 'uS', 'uSb']) U[n] = gl.getUniformLocation(pr, n);
    gl.uniform3fv(U.uInk, xmas ? [0.055, 0.12, 0.25] : INK.ink); /* at Christmas the ring lies on the moon, so it is painted dark */ gl.uniform3fv(U.uRed, INK.red); gl.uniform3fv(U.uDark, INK.void);
    return true;
  }
  if (!build()) return false;
  inkCv.width = inkCv.height = 8; gl.viewport(0, 0, 8, 8); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();

  let d = 0, head = LEAD + LAP, len = LAP, thrown = 0, speed = 0.05, bass = 0, seen = true, timer = 0, paint = null, cuts = [], blots = [];
  let tx = 0, ty = 0, lx = 0, ly = 0;
  const K = new Float32Array(MAX * 4), Kb = new Float32Array(MAX * 4), S = new Float32Array(MAX * 4), Sb = new Float32Array(MAX * 4);
  function size() {
    const w = Math.round(Math.min(1100, inkCv.offsetWidth * Math.min(2, devicePixelRatio || 1)));
    if (w && inkCv.width !== w) { inkCv.width = inkCv.height = w; gl.viewport(0, 0, w, w); }
    return !!w;
  }
  function render() {
    if (!size() || gl.isContextLost()) return;
    K.fill(0); Sb.fill(0);
    cuts.forEach((k, i) => { const n = d - k.at; if (n < 0) return;
      K.set([k.ang, k.off, n < 1 ? 0.75 : 2, 0.98 - Math.max(0, n - k.hold) * 0.125], i * 4); Kb.set([k.row, k.w, k.len, k.bend], i * 4); });
    blots.forEach((b, i) => { const n = d - b.at; if (n < 0) return;
      S.set([b.x, b.y, b.s, b.r], i * 4); Sb.set([b.cell, [0.5, 0.78, 0.92][n] || 0.97, b.dry(n), b.dark ? 1 : 0], i * 4); });
    gl.uniform4f(U.uR, head % 8, len, bass, thrown); gl.uniform3f(U.uL, lx, ly, Math.floor(d / 3) % 3);
    gl.uniform4fv(U.uK, K); gl.uniform4fv(U.uKb, Kb); gl.uniform4fv(U.uS, S); gl.uniform4fv(U.uSb, Sb);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* one new drawing */
  function step() {
    d++;
    const on = !song.paused && !song.muted;
    bass = on ? Math.max(beat, bass * 0.55) : bass * 0.6;
    speed += ((on ? 0.085 + bass * 0.14 : 0.045) - speed) * (on ? 0.5 : 0.12);
    lx += (tx - lx) * 0.45; ly += (ty - ly) * 0.45;
    if (paint) {
      const now = performance.now();
      if (paint.thrown !== undefined) thrown = Math.min(1, thrown + 0.3);
      if (now >= paint.t0) {
        const k = clamp((now - paint.t0) / paint.ms);
        thrown = 0; len = k * LAP; head = paint.h0 + len;
        if (k >= 1) { paint = null; len = LAP; }
      }
    } else head += speed / FPS;
    cuts = cuts.filter(k => d - k.at < k.hold + 8); blots = blots.filter(b => b.dry(d - b.at) < 1);
    face.style.setProperty('--beat', bass.toFixed(3));
    render();
  }
  if (reduce) { render(); if ('ResizeObserver' in window) new ResizeObserver(render).observe(inkCv); return true; }
  const loop = () => {
    timer = 0; if (!seen || document.hidden) return;
    /* nothing to paint behind the start screen or under the sea */
    if (!root.classList.contains('hero-in') || seaState === 'on') { timer = setTimeout(loop, 250); return; }
    step(); timer = setTimeout(loop, 1000 / FPS);
  };
  const now = () => { clearTimeout(timer); timer = 0; loop(); };
  inkCv.addEventListener('webglcontextlost', e => { e.preventDefault(); clearTimeout(timer); timer = 0; });
  inkCv.addEventListener('webglcontextrestored', () => { if (build()) { inkCv.width = 0; now(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen && !timer) loop(); }, { rootMargin: '80px' }).observe(domain);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !timer) loop(); });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', e => {
    if (!seen) return;
    const b = domain.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, q = Math.hypot(x, y) / b.width;
    const pull = q > 0.03 ? clamp((1.1 - q) / 0.6) / (q * b.width) : 0; tx = x * pull; ty = y * pull;
  }, { passive: true });

  const SLANT = -0.4636, FAN = [0, 1.32, -0.5, 0.62], any = (a, b) => a + Math.random() * (b - a);
  /* paint the whole ring from nothing, in ms */
  inkPaint = (ms, wait = 0, throwOff = false) => { paint = { t0: performance.now() + wait, ms, h0: LEAD }; if (throwOff) paint.thrown = 1; else { len = 0; head = LEAD; thrown = 0; cuts = []; blots = []; } now(); };
  function cut(i, at, wide, hold = 3) {
    const ang = SLANT + FAN[i % 4] + any(-0.06, 0.06), flip = i % 2 ? Math.PI : 0;
    cuts.push({ at, hold, ang: ang + flip, off: i ? any(0.03, 0.09) * (i % 2 ? 1 : -1) : any(-0.015, 0.015), row: (i + 2) % 4, w: wide, len: any(0.6, 0.68) * (i ? any(0.72, 0.9) : 1), bend: any(0.1, 0.3) * (i % 2 ? 1 : -1) });
    if (cuts.length > MAX) cuts.shift();
    return ang + flip;
  }
  inkSlash = (n, ace, cooldown) => {
    if (ace) {
      cuts = []; blots = [];
      for (let i = 0; i < 3; i++) cut(i, d + 1 + i, 0.058 - i * 0.01, 8 - i);
      const t0 = performance.now(), dry = () => clamp((performance.now() - t0 - 1500) / (cooldown - 1900));
      blots.push({ at: d + 3, x: 0.01, y: 0, s: 0.98, r: any(0, TAU), cell: 0, dark: 1, dry }, { at: d + 4, x: any(-0.12, -0.05), y: any(0.05, 0.1), s: 0.86, r: any(0, TAU), cell: 2, dark: 1, dry });
      inkPaint(cooldown - 700, 700, true);
      return;
    }
    for (let i = 0; i < n; i++) {
      const a = cut(i, d + 1 + i, 0.052 - i * 0.006), far = any(0.30, 0.36);
      blots.push({ at: d + 2 + i, x: Math.cos(a) * far, y: Math.sin(a) * far, s: any(0.2, 0.27) - i * 0.02, r: any(0, TAU), cell: (i + 1) % 4, dry: k => clamp((k - 4) / 8) });
    }
    while (blots.length > MAX) blots.shift();
    now();
  };
  loop();
  return true;
}
/* the ink art, shared by the opening and the ring. It loads after the opening picture, so it never slows the first screen down */
let inkArt = null;
const inkGet = () => inkArt || (inkArt = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'assets/ink.webp'; }));
if (inkCv) {
  const get = () => {
    const plain = () => $('.domain').classList.add('plain');
    inkGet().then(img => {
      try { inkOn = inkStart(img); } catch { inkOn = false; }
      if (!inkOn) { plain(); return; }
      if (!reduce) { $('.domain').classList.add('inked'); if (root.classList.contains('hero-in')) inkPaint(1100); }
    }, plain);
  };
  if (document.readyState === 'complete') get(); else addEventListener('load', get, { once: true });
}
applyVol(true);

/* one-shot reveals */
const hasIO = 'IntersectionObserver' in window;
const revealIO = hasIO ? new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    revealIO.unobserve(e.target);
  }
}, { threshold: 0.15 }) : null;
document.querySelectorAll('.rv').forEach(el => (revealIO ? revealIO.observe(el) : el.classList.add('in')));

/* ranks: one panel is open at a time (point at it, tap it or tab to it) */
const rankLis = [...document.querySelectorAll('.ranks li')];
let rankPicked = false;
function openRank(li) {
  if (li.classList.contains('sel')) return;
  rankLis.forEach(l => { const on = l === li; l.classList.toggle('sel', on); l.querySelector('.rk').setAttribute('aria-pressed', on ? 'true' : 'false'); });
}
rankLis.forEach(li => {
  const btn = li.querySelector('.rk');
  const pick = () => { rankPicked = true; openRank(li); };
  btn.addEventListener('click', pick);
  btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) pick(); });
  btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(); });
});

/* the PC's numbers count up when they come into view */
if (hasIO && !reduce) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const n = e.target.querySelector('[data-n]'), to = +n.dataset.n, dp = (n.dataset.n.split('.')[1] || '').length, t0 = performance.now();
    const tick = now => { const k = clamp((now - t0) / 1100); n.textContent = (to * (1 - (1 - k) ** 4)).toFixed(dp); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  document.querySelectorAll('.spec li').forEach(li => { li.querySelector('[data-n]').textContent = '0'; io.observe(li); });
}

/* she moves beside the settings. Video can't be see-through everywhere, so the file holds her twice, one above the other:
   the picture and her outline. A few lines of WebGL put them back together. Without it the still picture stays */
if (hasIO && !reduce) {
  const box = $('#her'), io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); start(); }, { rootMargin: '700px 0px' });
  io.observe(box);
  function start() {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }), v = document.createElement('video');
    if (!gl || !v.canPlayType('video/mp4')) return;
    cv.width = 720; cv.height = 860; gl.viewport(0, 0, 720, 860); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = 'assets/her.mp4';
    const pr = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D t;varying vec2 u;void main(){float m=clamp((texture2D(t,vec2(u.x,.5+u.y*.5)).g-.03)*1.07,0.,1.);gl_FragColor=vec4(min(texture2D(t,vec2(u.x,u.y*.5)).rgb,vec3(m)),m);}']]) { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    let seen = true, raf = 0, at = -1;
    const draw = () => {
      raf = seen ? requestAnimationFrame(draw) : 0;
      if (v.readyState < 2 || v.currentTime === at) return;
      at = v.currentTime; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!cv.parentNode) { box.append(cv); box.classList.add('moving'); }
    };
    const go = on => { seen = on; if (on) { const p = v.play(); if (p) p.catch(() => {}); if (!raf) raf = requestAnimationFrame(draw); } else v.pause(); };
    cv.addEventListener('webglcontextlost', () => { go(false); cv.remove(); box.classList.remove('moving'); });
    new IntersectionObserver(es => go(es[es.length - 1].isIntersecting)).observe(box);
  }
}

/* gear loadout: choose a piece (click, tap, arrow keys, or rest the mouse on it) and it is cut onto the stage */
const gStage = $('#gear-stage'), picksEl = $('.picks'), picks = [...picksEl.querySelectorAll('[role=tab]')], shots = [...gStage.querySelectorAll('.shot')], stageJp = gStage.querySelector('.sk');
let gearOn = picks[0];
/* the slash between gear pieces. Every cut is a slanted line sweeping left to right; the newest piece shows left of
   the newest line and each older piece shows in the strip between the line after it and its own line. One timer
   draws all of them, so the old piece is cut away exactly where the new one arrives, even when the pointer sweeps
   across the whole list: no overlap (the cutouts are see-through), no empty gap, nothing left behind to pop off. */
const WIPE_MS = 420, wipeEase = k => 1 - (1 - k) ** 4;
const slashPoly = (a, b) => `polygon(${(130 * a).toFixed(2)}% 0,${(130 * b).toFixed(2)}% 0,${(130 * b - 30).toFixed(2)}% 100%,${(130 * a - 30).toFixed(2)}% 100%)`;
let wipeLayers = [], wipeRaf = 0;
function drawWipe(now) {
  wipeRaf = 0;
  let left = 0;
  const pos = wipeLayers.map(L => wipeEase(Math.min(1, Math.max(0, (now - L.t0) / WIPE_MS))));
  wipeLayers.forEach((L, i) => { const right = Math.max(left, pos[i]); L.el.style.clipPath = slashPoly(left, right); left = right; });
  if (pos[0] >= 1) {
    wipeLayers.slice(1).forEach(L => { L.el.style.clipPath = slashPoly(0, 0); L.el.classList.remove('leaving'); });
    wipeLayers.length = 1;
  } else wipeRaf = requestAnimationFrame(drawWipe);
}
function cutIn(next) {
  wipeLayers = wipeLayers.filter(L => L.el !== next);
  wipeLayers.forEach(L => { L.el.classList.remove('on'); L.el.classList.add('leaving'); L.el.setAttribute('aria-hidden', 'true'); });
  next.classList.remove('leaving'); next.classList.add('on'); next.removeAttribute('aria-hidden');
  if (reduce) {
    wipeLayers.forEach(L => { L.el.style.clipPath = slashPoly(0, 0); L.el.classList.remove('leaving'); });
    next.style.clipPath = slashPoly(0, 1); wipeLayers = [{ el: next, t0: -1e9 }]; return;
  }
  next.style.clipPath = slashPoly(0, 0);
  wipeLayers.unshift({ el: next, t0: performance.now() });
  if (!wipeRaf) wipeRaf = requestAnimationFrame(drawWipe);
}
// the first piece is cut in when the section scrolls into view
{
  const first = shots.find(f => f.classList.contains('on')), lo = gStage.closest('.loadout');
  if (reduce || !lo.classList.contains('rv') || !('IntersectionObserver' in window)) { first.style.clipPath = slashPoly(0, 1); wipeLayers = [{ el: first, t0: -1e9 }]; }
  else {
    first.style.clipPath = slashPoly(0, 0);
    const go = () => { if (!wipeLayers.length) cutIn(first); };
    if (lo.classList.contains('in')) go();
    else { const mo = new MutationObserver(() => { if (lo.classList.contains('in')) { mo.disconnect(); setTimeout(go, 150); } }); mo.observe(lo, { attributes: true, attributeFilter: ['class'] }); }
  }
}
function equip(tab, focus) {
  if (focus) tab.focus();
  if (tab === gearOn) return;
  picks.forEach(b => { const on = b === tab; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
  gStage.setAttribute('aria-labelledby', tab.id);
  cutIn(shots.find(f => f.dataset.k === tab.dataset.k));
  stageJp.textContent = tab.dataset.zh;
  gearOn = tab;
}
/* the hidden photos are clipped to nothing, so the browser never lazy-loads them by itself;
   fetch and decode all four once the visitor gets near, so the first pick is not empty */
let gearWarm = false;
const warmGear = () => {
  if (gearWarm) return; gearWarm = true;
  shots.forEach(f => { const i = f.querySelector('img'); i.loading = 'eager'; if (i.decode) i.decode().catch(() => {}); });
};
if ('IntersectionObserver' in window) {
  const wio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { warmGear(); wio.disconnect(); } }, { rootMargin: '900px 0px' });
  wio.observe(gStage);
} else warmGear();
picksEl.addEventListener('pointerenter', warmGear, { once: true });
picksEl.addEventListener('focusin', warmGear, { once: true });
const fineHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
picks.forEach(b => {
  b.addEventListener('click', () => { if (b !== gearOn && typeof sfxTick === 'function') sfxTick(); equip(b); });
  if (!fineHover) return;
  b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') equip(b); });
});
picksEl.addEventListener('keydown', e => {
  const i = picks.indexOf(document.activeElement);
  if (i < 0) return;
  const k = e.key, n = picks.length;
  const to = k === 'ArrowDown' || k === 'ArrowRight' ? (i + 1) % n : k === 'ArrowUp' || k === 'ArrowLeft' ? (i + n - 1) % n : k === 'Home' ? 0 : k === 'End' ? n - 1 : -1;
  if (to < 0) return;
  e.preventDefault();
  equip(picks[to], true);
});

/* scroll engine: progress line, active section, hero split, scene progress */
const bar = $('.prog i'), topbar = $('#topbar');
const secs = [...document.querySelectorAll('main section')];
const slots = secs.filter(s => !s.dataset.nav); /* the slides with a number of their own */
const navLinks = [...document.querySelectorAll('.top nav a, .rail a')];
let activeId = '', ticking = false, lastP = '';
/* the parts that follow the scroll: the hero's split name and picture, and each section's entrance */
const heroParts = [hero, ...hero.querySelectorAll('.copy, .name .a, .name .b, .side, .domain')];
const moving = secs.map(s => ({ e: '', parts: [...s.querySelectorAll('.ranks li, .grp, .links li')], ghost: s.querySelector('.ghost') }));
function update() {
  ticking = false;
  const vh = innerHeight, y = scrollY;
  const rects = secs.map(s => s.getBoundingClientRect());
  let act = activeId;
  rects.forEach((r, i) => { if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) act = secs[i].id; });
  const max = root.scrollHeight - vh;
  bar.style.transform = `translateX(${max > 0 ? (clamp(y / max) * 100 - 100).toFixed(2) : -100}%)`;
  topbar.classList.toggle('solid', y > 40);
  if (act !== activeId) {
    activeId = act; root.dataset.at = act;
    const sec = document.getElementById(act), nav = '#' + (sec && sec.dataset.nav || act);
    navLinks.forEach(a => a.setAttribute('aria-current', a.hash === nav ? 'true' : 'false'));
  }
  if (reduce) return;
  const p = clamp(y / vh).toFixed(4);
  if (p !== lastP) { lastP = p; heroParts.forEach(el => el.style.setProperty('--p', p)); }
  rects.forEach((r, i) => {
    const s = secs[i];
    if (!s.classList.contains('scene') || r.bottom < -80 || r.top > vh + 80) return;
    const e = clamp((vh - r.top) / vh).toFixed(4), c = clamp((vh - r.top) / (vh + r.height)).toFixed(4), k = moving[i];
    if (e !== k.e) { k.e = e; k.parts.forEach(el => el.style.setProperty('--e', e)); }
    if (k.ghost) k.ghost.style.setProperty('--c', c);
  });
}
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

/* game switch */
const sw = $('.sw');
const tabs = [...sw.querySelectorAll('[role=tab]')];
function pick(tab, focus) {
  tabs.forEach(b => {
    const on = b === tab;
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    panel.hidden = !on;
    if (!on) return;
  });
  sw.dataset.g = tab.id.slice(2);
  if (focus) tab.focus();
}
let tabPicked = false;
tabs.forEach(b => b.addEventListener('click', () => { tabPicked = true; pick(b); }));
sw.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement);
  if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  e.preventDefault();
  tabPicked = true;
  pick(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
});

/* kill feed: what the visitor just did, reported at the top right the way a shooter reports a kill */
const kf = $('.kf');
const KF_ICON = {
  star: '<svg viewBox="0 0 24 24" style="stroke:var(--gold)"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>',
  blade: '<svg viewBox="0 0 24 24"><path d="M20 4 9.5 14.5"/><path d="m6.5 12.5 5 5"/><path d="M9 15 4 20"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15H9"/></svg>',
  xh: '<svg viewBox="0 0 24 24" style="stroke:var(--red)"><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></svg>'
};
function feed(icon, victim, extra) {
  const row = document.createElement('div');
  row.className = 'kfe' + (icon === 'ace' ? ' ace' : '');
  row.innerHTML = icon === 'star' ? '<span class="me">You</span>' + KF_ICON.star + '<span class="vic">the tree</span>'
    : icon === 'found' ? '<span class="vic">Something</span>' + KF_ICON.xh + '<span class="me">You</span>'
    : icon === 'ace' ? '<span class="me">You</span><span class="big">ACE</span>'
    : '<span class="me">You</span>' + KF_ICON[icon] + '<span class="vic"></span>' + (extra ? '<span class="x"></span>' : '');
  if (icon !== 'ace' && icon !== 'found' && icon !== 'star') {
    row.querySelector('.vic').textContent = victim;
    if (extra) row.querySelector('.x').textContent = extra;
  }
  kf.append(row);
  while (kf.children.length > 4) kf.firstElementChild.remove();
  setTimeout(() => row.classList.add('out'), icon === 'ace' ? 4200 : 3200);
  setTimeout(() => row.remove(), icon === 'ace' ? 4600 : 3600);
}

/* live game sync: while Discord shows one of these games, its rank card says "Playing now", its
   settings tab gets a red dot, and Settings opens on it (unless the visitor already picked a tab) */
const GAMES = [['val', /valorant/i], ['cs', /counter-strike|\bcs2\b|cs:go|csgo/i], ['pubg', /pubg|battlegrounds/i], ['df', /delta force/i]];
let liveGame = '';
function syncGame(name) {
  const hit = name ? GAMES.find(([, re]) => re.test(name)) : null, k = hit ? hit[0] : '';
  if (k === liveGame) return;
  liveGame = k;
  rankLis.forEach(li => { const on = li.dataset.game === k; li.classList.toggle('on', on); if (on && !rankPicked) openRank(li); });
  tabs.forEach(b => b.classList.toggle('live', b.id === 't-' + k));
  const tab = k && document.getElementById('t-' + k);
  if (tab && !tabPicked && tab.getAttribute('aria-selected') !== 'true') pick(tab);
}

/* copy discord name */
const copyBtn = $('#copy-discord');
copyBtn.addEventListener('click', async () => {
  const lab = copyBtn.querySelector('.act');
  try { await navigator.clipboard.writeText('tris_shiki'); lab.textContent = 'Copied'; buzz(15); feed('copy', 'tris_shiki'); }
  catch { lab.textContent = 'Copy blocked, select the name instead'; }
  setTimeout(() => { lab.textContent = 'Copy'; }, 2200);
});

/* copy crosshair code */
const xhBtn = $('#copy-xh');
xhBtn.addEventListener('click', async () => {
  const lab = xhBtn.querySelector('span');
  try { await navigator.clipboard.writeText($('#xh-code').textContent.trim()); lab.textContent = 'Copied'; buzz(15); feed('xh', 'crosshair'); }
  catch { lab.textContent = 'Copy blocked, select the code instead'; }
  setTimeout(() => { lab.textContent = 'Copy code'; }, 2200);
});

/* a "keep out" sign on the usual ways into the browser's developer tools and the page source:
   F12, Ctrl+Shift+I / J / C / K / E, Cmd+Option+I / J / C / U on a Mac, Ctrl+U, Ctrl+S, and the right-click menu.
   It only stops casual poking: the browser's own menu still opens the tools, and the code is public on GitHub. */
addEventListener('keydown', e => {
  const c = e.code || '', mod = e.ctrlKey || e.metaKey;
  if (e.key === 'F12' || c === 'F12' ||
      (mod && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyE'].includes(c)) ||
      (e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].includes(c)) ||
      (mod && !e.shiftKey && !e.altKey && (c === 'KeyU' || c === 'KeyS'))) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);
addEventListener('contextmenu', e => e.preventDefault());

/* ---------- sound effects, made with Web Audio ---------- */
let ac = null, master = null, noiseBuf = null;
function audioInit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.8;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
  if (ac) for (const k in sfxBytes) if (!sfxBufs[k]) sfxDecode(k);
}
function noise(t, dur) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  s.start(t, Math.random() * 1.5); s.stop(t + dur);
  return s;
}
function env(g, t, peak, a, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
/* a recorded sound (CC0, from the SFX Kit): the slash.
   The synth slash below is only a fallback if the file cannot load. */
const sfxBytes = {}, sfxBufs = {};
function sfxDecode(k) {
  sfxBytes[k].then(b => b && ac.decodeAudioData(b.slice(0))).then(buf => { if (buf) sfxBufs[k] = buf; }).catch(() => {});
}
function sfxLoad(k, url) {
  if (!url || sfxBytes[k]) return;
  sfxBytes[k] = fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  if (ac) sfxDecode(k);
}
if (!reduce) sfxLoad('slash', CONFIG.slashSound);
/* the kill sounds are small; they load once the page itself has finished loading */
const loadKills = () => CONFIG.killSounds.forEach((u, i) => sfxLoad('kill' + (i + 1), u));
if (document.readyState === 'complete') loadKills(); else addEventListener('load', loadKills, { once: true });
function playSample(k, out, t, gain, offset) {
  const buf = sfxBufs[k];
  if (!buf || !ac) return false;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf;
  g.gain.value = gain;
  s.connect(g); g.connect(out); s.start(t, Math.max(0, Math.min(offset || 0, buf.duration - 0.05)));
  return true;
}
function sfxSlash(out, t, pan, big) {
  const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
  if (p.pan) p.pan.value = pan;
  p.connect(out);
  const n = noise(t, 0.32), bp = ac.createBiquadFilter(), g = ac.createGain();
  bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(big ? 6500 : 8000, t); bp.frequency.exponentialRampToValueAtTime(big ? 900 : 1300, t + (big ? 0.22 : 0.17));
  env(g, t, 0.95, 0.008, big ? 0.3 : 0.21);
  n.connect(bp); bp.connect(g); g.connect(p);
  [[2900, 'triangle', 0.07], [4370, 'sine', 0.05], [6150, 'sine', 0.03]].forEach(([fr, type, v]) => {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(fr * 1.06, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.2);
    env(og, t, v * (big ? 1.4 : 1), 0.004, big ? 1.1 : 0.5);
    o.connect(og); og.connect(p); o.start(t); o.stop(t + (big ? 1.2 : 0.6));
  });
  const k = ac.createOscillator(), kg = ac.createGain();
  k.type = 'sine';
  k.frequency.setValueAtTime(160, t); k.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  env(kg, t, 0.6, 0.006, 0.2);
  k.connect(kg); kg.connect(out); k.start(t); k.stop(t + 0.25);
}

/* a soft blade swish for the section cut, and a bright three-note chime for an ace */
function sfxSwish(out, t, g) {
  const n = noise(t, 0.42), bp = ac.createBiquadFilter(), gg = ac.createGain();
  bp.type = 'bandpass'; bp.Q.value = 1.3;
  bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 0.15); bp.frequency.exponentialRampToValueAtTime(1100, t + 0.36);
  gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(g, t + 0.11); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  n.connect(bp); bp.connect(gg); gg.connect(out);
}
function sfxAce(out, t, g) {
  [[1318.5, 0], [1975.5, 0.075], [2637, 0.15]].forEach(([f, d]) => {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = 'sine'; o.frequency.value = f;
    env(og, t + d, g, 0.005, 0.55);
    o.connect(og); og.connect(out); o.start(t + d); o.stop(t + d + 0.62);
  });
}
/* a pistol shot: a crack, a thump underneath, and the hills answering */
function sfxGun(out, t, g) {
  const shot = (at, dur, f0, f1, v, type) => {
    const n = noise(at, dur + 0.05), f = ac.createBiquadFilter(), gg = ac.createGain();
    f.type = type; f.Q.value = 0.7; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    env(gg, at, v * g, 0.0015, dur); n.connect(f); f.connect(gg); gg.connect(out);
  };
  shot(t, 0.055, 9000, 2600, 1.1, 'highpass'); shot(t, 0.19, 5200, 420, 1.25, 'lowpass'); shot(t + 0.05, 0.85, 1500, 170, 0.30, 'lowpass'); shot(t + 0.24, 0.9, 900, 140, 0.13, 'lowpass');
  const o = ac.createOscillator(), og = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
  env(og, t, 1.15 * g, 0.002, 0.20); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.26);
}
/* the slide goes back and forward */
/* glass: a bright crash made of many small rings, none of them in tune with another */
function sfxGlass(out, t, g, pieces) {
  const n = noise(t, 0.5), hp = ac.createBiquadFilter(), gg = ac.createGain();
  hp.type = 'highpass'; hp.frequency.setValueAtTime(3200, t); hp.frequency.exponentialRampToValueAtTime(6800, t + 0.35);
  env(gg, t, 0.42 * g, 0.002, 0.34); n.connect(hp); hp.connect(gg); gg.connect(out);
  for (let i = 0; i < pieces; i++) {
    const at = t + (i < 6 ? rand(0, 0.03) : rand(0, 1) ** 1.7 * 0.95), f = rand(2300, 8600), o = ac.createOscillator(), og = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = rand(-0.8, 0.8);
    o.type = 'sine'; o.frequency.value = f;
    env(og, at, rand(0.02, 0.075) * g, 0.001, rand(0.05, 0.30)); o.connect(og); og.connect(p); p.connect(out); o.start(at); o.stop(at + 0.36);
  }
}
const sfxOn = () => ac && master && !isMuted && vol > 0;
/* a soft tick when you pick a piece of gear */
function sfxTick() {
  audioInit();
  if (!sfxOn()) return;
  const t = ac.currentTime + 0.005, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(1050, t + 0.05);
  env(g, t, 0.07 * Math.min(1, vol * 1.6), 0.003, 0.07);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
}
let killNow = null;
function playKill(n, t) {
  const buf = sfxBufs['kill' + n];
  if (!buf) return false;
  if (killNow) {
    const pg = killNow.g.gain;
    pg.cancelScheduledValues(t); pg.setValueAtTime(pg.value, t); pg.linearRampToValueAtTime(0, t + 0.06);
    killNow.s.stop(t + 0.07);
  }
  const s = ac.createBufferSource(), g = ac.createGain(), me = { s, g };
  s.buffer = buf;
  g.gain.value = CONFIG.killGain * (CONFIG.killLevel[n - 1] || 1) * Math.min(1, vol * 1.6);
  s.connect(g); g.connect(master); s.start(t);
  s.onended = () => { if (killNow === me) killNow = null; };
  killNow = me;
  return true;
}

/* click or tap the picture: a purple slash cuts it, with the slash sound (quiet when muted) */
const faceBtn = $('#face');
let cutT = 0;
/* every slash is a kill: slashes less than 3 seconds apart make a streak, each with its own kill sound,
   and the 5th is an ACE. After an ace the picture recharges for 5 seconds (the length of the ace sound),
   so nobody can spam it; clicks faster than about 4 a second don't count either */
let streak = 0, streakAt = 0, cdUntil = 0, cdRaf = 0;
function recharge(t0) {
  const dur = CONFIG.aceCooldown;
  cdUntil = t0 + dur;
  faceBtn.classList.remove('ready');
  faceBtn.classList.add('cd');
  faceBtn.setAttribute('aria-disabled', 'true');
  faceBtn.title = 'Recharging';
  const step = now => {
    const k = clamp((now - t0) / dur);
    faceBtn.style.setProperty('--cd', k.toFixed(4));
    if (k < 1) { cdRaf = requestAnimationFrame(step); return; }
    faceBtn.classList.remove('cd');
    faceBtn.removeAttribute('aria-disabled');
    faceBtn.title = 'Slash';
    if (!reduce) { void faceBtn.offsetWidth; faceBtn.classList.add('ready'); }
  };
  cancelAnimationFrame(cdRaf);
  cdRaf = requestAnimationFrame(step);
}
faceBtn.addEventListener('click', () => {
  const now = performance.now();
  if (now < cdUntil) {
    if (!reduce) { faceBtn.classList.remove('no'); void faceBtn.offsetWidth; faceBtn.classList.add('no'); }
    return;
  }
  if (now - streakAt < CONFIG.killMinGap) return;
  audioInit();
  buzz([18, 40, 10]);
  streak = now - streakAt < CONFIG.streakGap ? streak + 1 : 1;
  streakAt = now;
  const ace = streak >= 5;
  if (sfxOn()) {
    const t = ac.currentTime + 0.005, lv = Math.min(1, vol * 1.6);
    if (!playSample('slash', master, t, 0.7 * lv, CONFIG.slashHit - 0.03)) sfxSlash(master, t, 0, false);
    if (!playKill(Math.min(streak, 5), t + 0.03) && ace) sfxAce(master, t + 0.12, 0.09 * lv);
  }
  if (ace) {
    streak = 0;
    feed('ace');
    inkSlash(5, true, CONFIG.aceCooldown);
    recharge(now);
  } else {
    feed('blade', 'Mint', streak > 1 ? '\u00d7' + streak : '');
    inkSlash(Math.min(streak, 4), false);
  }
  if (reduce) return;
  faceBtn.style.setProperty('--av', `url("${(faceBtn.querySelector('img').currentSrc || '').replace(/"/g, '%22')}")`);
  faceBtn.classList.remove('cut');
  void faceBtn.offsetWidth;
  faceBtn.classList.add('cut');
  clearTimeout(cutT);
  cutT = setTimeout(() => faceBtn.classList.remove('cut'), 850);
});

/* with a mouse, every click leaves a small hit marker */
const hm = $('.hm');
if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    hm.style.left = e.clientX + 'px'; hm.style.top = e.clientY + 'px';
    hm.animate([{ opacity: 1, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 260, easing: 'ease-out' });
  }, { passive: true });
}

/* jumping to a section: a giant stroke of ink paints over the screen, the section's Chinese title shows on it,
   and the brush carries on and off the far side, leaving the section behind.
   The menu, the side rail, the MINT wordmark, "Back to top" and the keys 1 to 6 all use it. */
const wipe = $('.wipe'), wBrush = wipe.querySelector('.wb'), wTitle = wipe.querySelector('.wt');
let wiping = false;
function secTitle(sec) {
  if (sec.id === 'top') return ['薄荷', 'MINT'];
  const h = sec.querySelector('h2'), jp = h ? h.querySelector('.hk') : null, j = jp ? jp.textContent : '';
  return [j, h ? h.textContent.replace(j, '').trim() : ''];
}
const secTop = sec => (sec.id === 'top' ? 0 : Math.round(sec.getBoundingClientRect().top + scrollY));
function scrollNow(y, smooth) {
  if (lenis) lenis.scrollTo(y, smooth ? { duration: 0.95, easing: easeOut, force: true } : { immediate: true, force: true });
  else scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' });
}
function landOn(sec, focus) {
  if (!focus) return;
  if (!sec.hasAttribute('tabindex')) sec.setAttribute('tabindex', '-1');
  sec.focus({ preventScroll: true });
}
/* the giant stroke itself: it covers the screen, holds a title for a moment, then carries on off the far side.
   cover() runs while nothing can be seen, leave() as the brush starts to move away, done() at the end */
function brushOver(zh, en, { cover, leave, done }) {
  if (wiping) return false;
  wiping = true;
  wTitle.querySelector('.wk').textContent = zh; wTitle.querySelector('.wn').textContent = en;
  wTitle.style.opacity = '0';
  audioInit();
  if (sfxOn()) sfxSwish(master, ac.currentTime + 0.005, 0.32 * Math.min(1, vol * 1.6));
  const W = innerWidth, H = innerHeight, far = 1.24 * W + 0.8 * H, off = 1.24 * W + 1.5 * H;
  const put = x => { wBrush.style.transform = `translateX(${x.toFixed(1)}px) rotate(-7deg)`; };
  put(-far); wipe.classList.add('on');
  const T1 = 250, T2 = 210, T3 = 420, t0 = performance.now();
  let phase = 0;
  const step = now => {
    const t = now - t0;
    if (t < T1 - 50) put(-far * (1 - easeOut(t / (T1 - 50))));
    else if (t < T1 + T2) {
      if (phase < 1) { phase = 1; put(0); if (cover) cover(); }
      const k = clamp((t - T1 + 50) / 110);
      wTitle.style.opacity = k.toFixed(2); wTitle.style.transform = `scale(${(1.14 - 0.14 * easeOut(k)).toFixed(3)})`;
    } else if (t < T1 + T2 + T3) {
      if (phase < 1) { phase = 1; if (cover) cover(); }
      if (phase < 2) {
        phase = 2; wTitle.style.opacity = '1';
        if (sfxOn()) sfxSwish(master, ac.currentTime + 0.005, 0.2 * Math.min(1, vol * 1.6));
        if (leave) leave();
      }
      const x = off * ((t - T1 - T2) / T3) ** 1.9;
      put(x); wTitle.style.transform = `translateX(${x.toFixed(1)}px)`;
    } else {
      /* a long stall (another tab, a slow phone) can skip straight here: nothing may be left out */
      if (phase < 1 && cover) cover();
      if (phase < 2 && leave) leave();
      wipe.classList.remove('on');
      wTitle.style.transform = ''; wTitle.style.opacity = '0';
      wiping = false;
      if (done) done();
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return true;
}
function slashTo(sec, focus) {
  if (wiping || root.classList.contains('lock')) return;
  if (reduce) { scrollNow(secTop(sec), false); landOn(sec, focus); return; }
  const [zh, en] = secTitle(sec), y0 = scrollY, goal = secTop(sec), pre = Math.max(0, goal + (goal >= y0 ? -1 : 1) * innerHeight * 0.35);
  brushOver(zh, en, {
    cover: () => { if (Math.abs(pre - y0) > 2 || Math.abs(goal - y0) > 2) scrollNow(goal === y0 ? goal : pre, false); },
    leave: () => scrollNow(goal, true),
    done: () => landOn(sec, focus)
  });
}
addEventListener('click', e => {
  if (reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
  const sec = a && secs.find(s => '#' + s.id === a.getAttribute('href'));
  if (!sec) return;
  e.preventDefault();
  e.stopPropagation();
  slashTo(sec, e.detail === 0);
}, true);
/* weapon-slot keys: 1 is the profile, 2 ranks, 3 gear, 4 settings, 5 the range, 6 find me */
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-6]$/.test(e.key) || root.classList.contains('lock')) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  const sec = slots[+e.key - 1];
  if (!sec) return;
  e.preventDefault();
  slashTo(sec, true);
});

/* ---------- the opening (js/opening.js): an anime clip. She waits on a roof in the snow; Start makes her turn round and
   fire at you. The bullet hits the screen, and the page is behind the broken glass ---------- */
const glassCv = intro.querySelector('.glass');
let run = null, scene = null;
if (!reduce) { try { scene = window.Opening ? window.Opening(intro, intro.querySelector('.shot'), glassCv) : null; } catch { scene = null; } }
function heroIn() { root.classList.add('hero-in'); inkPaint(1100, 280); }

function lockSite(on) {
  root.classList.toggle('lock', on);
  site.inert = on;
  if (lenis) { if (on) lenis.stop(); else lenis.start(); }
}
function openGate() {
  intro.hidden = false;
  intro.classList.remove('done', 'open');
  intro.classList.add('gating');
  lockSite(true);
  scrollTo(0, 0);
  if (scene) scene.rest();
  gate.focus({ preventScroll: true, focusVisible: false });
}
function endIntro(skipped) {
  if (!run) return;
  const me = run;
  run = null;
  if (skipped && me.bus && ac) { try { me.bus.gain.setTargetAtTime(0, ac.currentTime, 0.03); } catch {} }
  if (me.ducked) duck(1);
  intro.classList.add('done');
  lockSite(false);
  if (!root.classList.contains('hero-in')) heroIn();
  if (me.autoplay && CONFIG.autoplaySong) { if (song.paused) fadeArm(); playSong(); }
  onScroll();
  setTimeout(() => { if (run) return; if (scene) scene.stop(); intro.hidden = true; }, 450);
}
function playIntro(autoplay) {
  if (run) return;
  seaReset();
  if (!scene) { intro.hidden = true; lockSite(false); heroIn(); return; }
  root.classList.remove('hero-in');
  intro.hidden = false;
  intro.classList.remove('done', 'open', 'gating');
  lockSite(true);
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  scrollTo(0, 0);
  if (scene.size[0] !== intro.clientWidth || scene.size[1] !== intro.clientHeight) scene.resize();
  const me = { w: innerWidth, autoplay, bus: null, ducked: false };
  run = me;
  if (!song.paused) { duck(0.3); me.ducked = true; }
  if (ac) { me.bus = ac.createGain(); me.bus.connect(master); }
  const on = fn => () => { if (run === me) fn(me.bus && ac.currentTime + 0.004); };
  scene.rest();
  /* replayed from the bottom of the page, she stands there for a moment first */
  scene.shoot(autoplay ? 0 : 0.9, {
    roll: on(() => clipSound(me)),
    fire: on(() => buzz([40, 30, 70])),
    hit: on(t => { if (t) sfxGlass(me.bus, t, 0.6, 9); }),
    burst: on(t => { if (t) sfxGlass(me.bus, t, 1, 26); heroIn(); }),
    end: on(() => endIntro(false))
  });
}
/* the clip's sound is a file of its own, started when the first frame shows. If it is still loading, it joins in later */
let clipBuf = null;
const clipBytes = reduce ? null : new Promise(ok => addEventListener('load', () => fetch('assets/opening.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then(ok), { once: true }));
function clipSound(me) {
  if (!me.bus || !clipBytes) return;
  (clipBuf || (clipBuf = clipBytes.then(b => b && ac.decodeAudioData(b)))).then(buf => {
    if (!buf || run !== me) return;
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(me.bus); src.start(ac.currentTime, Math.max(0, scene.time));
  }).catch(() => {});
}

gate.addEventListener('click', e => {
  e.stopPropagation();
  audioInit();
  unlockSong();
  playIntro(true);
});
addEventListener('keydown', e => { if (run && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); endIntro(true); } });
intro.addEventListener('click', () => { if (run) endIntro(true); });
addEventListener('resize', () => {
  if (run && Math.abs(innerWidth - run.w) > 60) endIntro(true);
  else if (!run && scene && !intro.hidden) scene.resize();
});
$('#replay').addEventListener('click', () => {
  if (reduce) { scrollTo(0, 0); return; }
  audioInit();
  playIntro(false);
});

/* ---------- live Discord status, from Lanyard (api.lanyard.rest). It works once the site is on a normal
   web host and the Discord account is in the Lanyard server. Where the API can't be reached
   the card simply stays hidden. ---------- */
const pres = $('#pres'), pv = pres.querySelector('.pv'), pImg = pv.querySelector('img'), pLetter = pv.querySelector('.lt'), pDot = pv.querySelector('.pdot');
const pLink = $('#p-link');
const pEl = { st: $('#p-st'), kind: $('#p-kind'), tm: $('#p-tm'), name: $('#p-name'), det: $('#p-det'), ext: $('#p-ext'), bar: $('#p-bar') };
const P_KIND = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' };
const P_STATUS = { online: 'Online', idle: 'Away', dnd: 'Do not disturb', offline: 'Offline' };
let presView = null, presTimer = 0, presPolling = 0;

function clock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = String(sec % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : m + ':' + s;
}
function actImage(a) {
  const v = a.assets && a.assets.large_image;
  const app = /^\d+$/.test(a.application_id || '') ? a.application_id : '';
  if (!v || typeof v !== 'string') return app ? 'https://dcdn.dstn.to/app-icons/' + app + '?size=128' : '';
  if (v.startsWith('mp:external/')) return 'https://media.discordapp.net/external/' + v.slice(12);
  if (v.startsWith('mp:')) return 'https://media.discordapp.net/' + v.slice(3);
  if (v.startsWith('spotify:')) return 'https://i.scdn.co/image/' + encodeURIComponent(v.slice(8));
  return /^\d+$/.test(a.application_id || '') ? 'https://cdn.discordapp.com/app-assets/' + a.application_id + '/' + encodeURIComponent(v) + '.png?size=160' : '';
}
function avatarUrl(u, size) {
  if (!u || !u.avatar || !/^\d+$/.test(u.id || '')) return 'assets/avatar.webp';
  return 'https://cdn.discordapp.com/avatars/' + u.id + '/' + encodeURIComponent(u.avatar) + '.' + (u.avatar.startsWith('a_') ? 'gif' : 'webp') + '?size=' + (size || 160);
}
/* your Discord avatar replaces the big picture (once it has loaded), and your Discord name and
   @username sit under it, linking to your profile */
const who = $('#who'), faceImg = $('.face img');
let faceWant = '';
function presIdentity(u) {
  if (!u || !/^\d+$/.test(u.id || '')) return;
  const name = u.global_name || u.display_name || u.username || '';
  $('#who-n').textContent = name;
  $('#who-u').textContent = u.username ? '@' + u.username : '';
  who.href = 'https://discord.com/users/' + u.id;
  if (who.hidden && name) {
    who.hidden = false;
    if (root.classList.contains('hero-in')) who.classList.add('late');
  }
  const url = avatarUrl(u, 512);
  if (url === faceWant || url.startsWith('assets/')) return;
  faceWant = url;
  const im = new Image();
  im.onload = () => { if (faceWant === url) faceImg.src = url; };
  im.src = url;
}
function presText(el, t) { el.textContent = t || ''; el.hidden = !t; }
function presTick() {
  const v = presView; if (!v || !v.start) return;
  const now = Date.now();
  if (v.end && v.end > v.start) {
    const len = (v.end - v.start) / 1000, at = Math.min(len, (now - v.start) / 1000);
    pEl.tm.textContent = clock(at) + ' / ' + clock(len);
    pEl.bar.style.setProperty('--f', (at / len).toFixed(4));
  } else {
    pEl.tm.textContent = clock((now - v.start) / 1000);
  }
}
function presRender(d) {
  if (!d || !d.discord_user) return;
  presIdentity(d.discord_user);
  const status = P_STATUS[d.discord_status] ? d.discord_status : 'offline';
  const acts = Array.isArray(d.activities) ? d.activities : [];
  const sp = d.listening_to_spotify && d.spotify ? d.spotify : null;
  const custom = acts.find(a => a.type === 4);
  const main = acts.find(a => a.type !== 4 && !(sp && a.name === 'Spotify'));
  const artist = sp ? String(sp.artist || '').replace(/;/g, ',') : '';
  const ts = o => (o && o.timestamps) || {};
  let v;
  if (main) {
    v = { img: actImage(main), letter: main.name, kind: P_KIND[main.type] || 'Playing', name: main.name,
      det: [main.details, main.state].filter(Boolean).join(' · '), start: ts(main).start, end: main.type === 2 ? ts(main).end : 0,
      ext: sp ? '♪ ' + sp.song + ' — ' + artist : '' };
  } else if (sp) {
    v = { img: sp.album_art_url || '', letter: sp.song, kind: 'Listening to Spotify', name: sp.song, det: artist && 'by ' + artist,
      start: ts(sp).start, end: ts(sp).end };
  } else {
    const say = custom ? [custom.emoji && !custom.emoji.id ? custom.emoji.name : '', custom.state].filter(Boolean).join(' ') : '';
    v = { img: avatarUrl(d.discord_user), avatar: true, kind: say ? P_STATUS[status] + ' on Discord' : 'Discord', name: say || P_STATUS[status] };
  }
  presView = v;
  pDot.dataset.s = status;
  pEl.st.textContent = 'Discord: ' + P_STATUS[status] + '. ';
  pEl.kind.textContent = v.kind;
  pEl.name.textContent = v.name || '';
  presText(pEl.det, v.det);
  presText(pEl.ext, v.ext);
  pEl.tm.textContent = '';
  pEl.bar.hidden = !(v.start && v.end);
  pv.classList.toggle('av', !!v.avatar);
  pLetter.textContent = String(v.letter || '?').trim().charAt(0).toUpperCase();
  const src = /^https:\/\/|^assets\//.test(v.img || '') ? v.img : '';
  pImg.dataset.want = src;
  if (src && pImg.getAttribute('src') !== src) { pImg.hidden = true; pImg.src = src; }
  pImg.hidden = !src || !pImg.complete || !pImg.naturalWidth;
  pLetter.hidden = !!src;
  syncGame(main && main.type === 0 ? main.name : '');
  const tid = !main && sp && /^[A-Za-z0-9]{10,40}$/.test(sp.track_id || '') ? sp.track_id : '';
  pLink.hidden = !tid;
  if (tid) {
    pLink.href = 'https://open.spotify.com/track/' + tid;
    pLink.setAttribute('aria-label', 'Listen along on Spotify: ' + sp.song + (artist ? ' by ' + artist : ''));
  } else pLink.removeAttribute('href');
  clearInterval(presTimer);
  if (v.start) { presTick(); presTimer = setInterval(presTick, 1000); }
  if (pres.hidden) {
    pres.hidden = false;
    if (root.classList.contains('hero-in')) pres.classList.add('late');
  }
}
pImg.addEventListener('load', () => { if (pImg.dataset.want && pImg.getAttribute('src') === pImg.dataset.want) { pImg.hidden = false; pLetter.hidden = true; } });
pImg.addEventListener('error', () => {
  if (presView && presView.avatar && !pImg.src.endsWith('assets/avatar.webp')) { pImg.dataset.want = 'assets/avatar.webp'; pImg.src = 'assets/avatar.webp'; return; }
  pImg.hidden = true; pLetter.hidden = false;
});

function presFetch(id) {
  return fetch('https://api.lanyard.rest/v1/users/' + id, { cache: 'no-store' }).then(r => r.json());
}
function presPoll(id) {
  if (presPolling) return;
  presPolling = setInterval(() => presFetch(id).then(j => j && j.success && presRender(j.data)).catch(() => {}), 30000);
}
function presSocket(id, tries) {
  let ws, hb = 0, live = false;
  try { ws = new WebSocket('wss://api.lanyard.rest/socket'); } catch (e) { presPoll(id); return; }
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (_) { return; }
    if (m.op === 1 && m.d) {
      hb = setInterval(() => { if (ws.readyState === 1) ws.send('{"op":3}'); }, Math.max(5000, m.d.heartbeat_interval || 30000));
      ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }));
    } else if (m.op === 0 && (m.t === 'INIT_STATE' || m.t === 'PRESENCE_UPDATE')) {
      live = true;
      presRender(m.d);
    }
  };
  ws.onclose = () => {
    clearInterval(hb);
    const n = live ? 0 : tries + 1;
    if (n < 6) setTimeout(() => presSocket(id, n), 1500 * 2 ** n); else presPoll(id);
  };
}
function presInit() {
  const id = String(CONFIG.discordId || '').trim();
  if (!/^\d{15,21}$/.test(id)) return;
  presFetch(id).then(j => {
    if (!j || !j.success) { console.info('Discord status: Lanyard is not tracking this account yet. Join discord.gg/lanyard with it.'); return; }
    presRender(j.data);
    presSocket(id, 0);
  }).catch(() => {});
}

/* ---------- visitor count, from GoatCounter (no cookies). count.js records this visit;
   TOTAL.json is the site's visitor total. Hidden when the code is empty or the count can't load. */
function visitsInit() {
  const code = (CONFIG.goatcounter || '').trim();
  if (!/^[a-z0-9-]+$/i.test(code)) return;
  const base = 'https://' + code + '.goatcounter.com';
  const sc = document.createElement('script');
  sc.async = true; sc.src = 'https://gc.zgo.at/count.js'; sc.dataset.goatcounter = base + '/count';
  document.head.appendChild(sc);
  const box = $('#vis'), out = $('#vis-n');
  let total = 0, raf = 0;
  const fmt = n => n.toLocaleString('en-US');
  const run = () => {
    cancelAnimationFrame(raf);
    if (reduce) { out.textContent = fmt(total); return; }
    out.textContent = '0';
    const t0 = performance.now() + 700, dur = Math.min(1600, 600 + total * 4);
    const step = now => {
      const k = clamp((now - t0) / dur);
      out.textContent = fmt(Math.round(total * easeOut(k)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  fetch(base + '/counter/TOTAL.json', { cache: 'no-store' })
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      const n = j ? parseInt(String(j.count).replace(/\D/g, ''), 10) : NaN;
      if (!(n >= 0)) return;
      total = n; box.hidden = false;
      out.setAttribute('aria-label', fmt(n) + ' visitors');
      if (root.classList.contains('hero-in')) run();
      // count up again whenever the hero comes back in (Replay intro)
      new MutationObserver(() => { if (root.classList.contains('hero-in')) { if (!box.dataset.on) { box.dataset.on = 1; run(); } } else delete box.dataset.on; })
        .observe(root, { attributes: true, attributeFilter: ['class'] });
      if (root.classList.contains('hero-in')) box.dataset.on = 1;
    })
    .catch(() => {});
}

/* ---------- the world behind the page. At Christmas the button says "Let it snow": a blizzard covers the page and leaves
   it standing in a winter night (js/winter.js). The rest of the year it is the sea (js/sea.js), described next.
   Both have the same controls, so everything below works for either.
   "Dive in": water rises over the page and the whole site is under the sea. Scrolling down
   goes deeper: fish, then a whale, then jellyfish in the dark, and something at the bottom behind
   "Find me". The song goes muffled under water. js/sea.js is only fetched on the first dive. */
const diveBtn = $('#dive'), surfBtn = $('#surf'), surfM = $('#surf-m'), seaCv = $('#seacv'), seaFx = $('#seafx');
let sea = null, seaState = 'off', seaLoading = null, seaRaf = 0, seaLP = null, seaLPT = 0, seaDepth = -1;
const secFind = $('#find-me'), secGear = $('#gear'), secSet = $('#game-settings');
function seaWorld() {
  const vh = innerHeight, max = root.scrollHeight - vh, p = max > 0 ? clamp(scrollY / max) : 0, asp = innerWidth / vh;
  const at = (el, k, par, base) => { const r = el.getBoundingClientRect(); return base - ((r.top + r.height * k) - vh * .5) / vh * par; };
  const m = xmas ? Math.round(2400 * (1 - p)) : Math.round(3 + 10932 * p ** 2.2);
  if (m !== seaDepth) { seaDepth = m; surfM.textContent = m.toLocaleString('en-US') + ' m'; }
  const pic = $('.domain').getBoundingClientRect();
  return { p, moon: [pic.left + pic.width / 2, pic.top + scrollY + pic.height / 2, pic.width * .52], s: scrollY / vh, eye: [asp * (asp > 1 ? .60 : .5), at(secFind, .54, .8, .47)], whale: at(secGear, .30, .5, .50), jelly: at(secSet, .72, .62, .50) };
}
function seaLoad() {
  return seaLoading || (seaLoading = new Promise(done => {
    const sc = document.createElement('script');
    sc.src = xmas ? 'js/winter.js' : 'js/sea.js';
    sc.onload = () => {
      let e = null;
      try { e = (xmas ? window.WinterEngine : window.SeaEngine)(seaCv, seaFx, { INK, still: reduce, whale: 'assets/sea-whale.webp', jelly: 'assets/sea-jelly.webp', world: seaWorld, beat: () => beat, onWake: seaWake,
        onLost: () => { seaReset(); sea = null; diveBtn.hidden = true; } }); } catch (_) {}
      root.__sea = e;
      done(e);
    };
    sc.onerror = () => { seaLoading = null; done(null); };
    document.head.appendChild(sc);
  }));
}
function seaTween(ms, fn, end) {
  cancelAnimationFrame(seaRaf);
  const t0 = performance.now();
  const step = now => {
    const k = clamp((now - t0) / ms);
    fn(k);
    if (k < 1) seaRaf = requestAnimationFrame(step); else if (end) end();
  };
  seaRaf = requestAnimationFrame(step);
}
/* the song through water: a low-pass filter closes over it, and opens again at the surface */
function seaMuffle(on) {
  if (!songGain || !ac || xmas) return; /* only water does this */
  clearTimeout(seaLPT);
  try {
    if (!seaLP) { seaLP = ac.createBiquadFilter(); seaLP.type = 'lowpass'; seaLP.Q.value = .8; seaLP.frequency.value = 18000; seaLP.connect(ac.destination); }
    const f = seaLP.frequency, t = ac.currentTime;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.max(200, f.value), t);
    if (on) {
      songGain.disconnect(); songGain.connect(seaLP);
      f.exponentialRampToValueAtTime(420, t + .7); f.exponentialRampToValueAtTime(1500, t + 3.2);
    } else {
      f.exponentialRampToValueAtTime(18000, t + .9);
      seaLPT = setTimeout(() => { songGain.disconnect(); songGain.connect(ac.destination); }, 1100);
    }
  } catch (_) {}
}
function sfxWater(inn) {
  if (!sfxOn()) return;
  if (xmas) { sfxStorm(inn); return; }
  const t = ac.currentTime + .01, lv = Math.min(1, vol * 1.6), n = noise(t, 2.2), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'lowpass'; f.Q.value = 1.1;
  f.frequency.setValueAtTime(inn ? 900 : 260, t);
  f.frequency.exponentialRampToValueAtTime(inn ? 4200 : 5200, t + (inn ? .55 : .5)); f.frequency.exponentialRampToValueAtTime(inn ? 180 : 700, t + 1.9);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.42 * lv, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 2.1);
  n.connect(f); f.connect(g); g.connect(master);
  for (let i = 0; i < (inn ? 16 : 5); i++) sfxBubble(t + .7 + Math.random() * 1.5, .05 * lv);
}
/* a gust of wind, and sleigh bells going by */
function sfxStorm(inn) {
  const t = ac.currentTime + .01, lv = Math.min(1, vol * 1.6), n = noise(t, 2.6), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(inn ? 1250 : 700, t + .9); f.frequency.exponentialRampToValueAtTime(220, t + 2.4);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.55 * lv, t + .8); g.gain.exponentialRampToValueAtTime(.0001, t + 2.5);
  n.connect(f); f.connect(g); g.connect(master);
  if (inn) for (let i = 0; i < 14; i++) sfxBell(t + .9 + i * .17 + (i % 2 ? .02 : 0), (i % 2 ? .035 : .07) * lv * Math.sin((i + 1) / 15 * Math.PI));
}
function sfxBell(t, v) {
  [[5230, 1], [6890, .7], [8420, .5], [3920, .4]].forEach(([f, k]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * rand(.985, 1.015); env(g, t, Math.max(.0002, v * k), .002, .13); o.connect(g); g.connect(master); o.start(t); o.stop(t + .17); });
}
function sfxChime(t, f, v) {
  [[1, 1], [2.01, .35], [3.98, .12]].forEach(([k, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * k; env(g, t, v * a, .004, 1.5 / k); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.7); });
}
function sfxBubble(t, v) {
  const o = ac.createOscillator(), g = ac.createGain(), f = rand(260, 900);
  o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + .09);
  env(g, t, v, .008, .1);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + .13);
}
/* the thing at the bottom wakes up: a low groan, and the kill feed knows about it */
function seaWake() {
  buzz([30, 60, 90]);
  if (xmas) { /* the tree is lit: a few notes climbing up it */
    feed('star');
    if (sfxOn()) [587.3, 784, 880, 987.8, 1174.7, 1568].forEach((f, i) => sfxChime(ac.currentTime + .02 + i * .13, f, .10 * Math.min(1, vol * 1.6)));
    return;
  }
  feed('found');
  if (!sfxOn()) return;
  const t = ac.currentTime + .02, lv = Math.min(1, vol * 1.6);
  [[41, .34], [61.5, .16], [82.8, .10]].forEach(([fr, v]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(fr * 1.35, t); o.frequency.exponentialRampToValueAtTime(fr, t + 1.7);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * lv, t + .7); g.gain.exponentialRampToValueAtTime(.0001, t + 3.6);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 3.7);
  });
}
async function seaDive() {
  if (seaState !== 'off') return;
  seaState = 'load';
  audioInit();
  diveBtn.classList.add('busy');
  if (!sea) sea = await seaLoad();
  diveBtn.classList.remove('busy');
  if (seaState !== 'load') return;
  if (!sea) { seaState = 'off'; diveBtn.textContent = xmas ? 'Your browser can\u2019t draw the snow' : 'Your browser can\u2019t draw the sea'; diveBtn.disabled = true; return; }
  if (reduce) { seaState = 'on'; root.classList.add('sea'); seaCv.className = 'on'; sea.level(1.4); sea.show(1); sea.start(); surfBtn.focus({ preventScroll: true, focusVisible: false }); return; }
  seaState = 'moving';
  sea.level(-.12); sea.show(0);
  seaCv.className = 'on front';
  sea.start(); sfxWater(true); seaMuffle(true); buzz([20, 30, 60]);
  seaTween(1900, k => sea.level(-.10 + 1.36 * (k * k * (3 - 2 * k))), () => {
    sea.level(1.4);
    root.classList.remove('hero-in');
    root.classList.add('sea');
    seaCv.className = 'on';
    surfBtn.focus({ preventScroll: true, focusVisible: false });
    void site.offsetWidth;
    heroIn();
    site.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
    seaState = 'on';
    seaTween(1400, k => sea.show(k));
  });
}
function seaSurface() {
  if (seaState !== 'on') return;
  if (reduce) { seaReset(); diveBtn.focus({ preventScroll: true, focusVisible: false }); return; }
  seaState = 'moving';
  audioInit(); sfxWater(false); seaMuffle(false);
  seaTween(280, k => { site.style.opacity = 1 - k; sea.show(1 - k); }, () => {
    seaCv.className = 'on front';
    root.classList.remove('sea');
    site.style.opacity = '';
    diveBtn.focus({ preventScroll: true, focusVisible: false });
    seaTween(1500, k => sea.level(1.26 - 1.40 * (k * k * (3 - 2 * k))), () => { sea.stop(); seaCv.className = ''; seaState = 'off'; });
  });
}
/* back to dry land at once (the intro is about to play again) */
function seaReset() {
  if (seaState === 'off') return;
  cancelAnimationFrame(seaRaf);
  if (sea) sea.stop();
  if (seaState !== 'load') seaMuffle(false);
  root.classList.remove('sea'); seaCv.className = ''; site.style.opacity = '';
  seaState = 'off';
}
/* while under water "Dive in" is hidden and the depth button in the corner takes over, focus included */
diveBtn.addEventListener('click', seaDive);
surfBtn.addEventListener('click', seaSurface);
diveBtn.addEventListener('pointerenter', () => { if (!sea) seaLoad().then(e => { sea = sea || e; }); }, { once: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && seaState === 'on') seaSurface(); });
addEventListener('pointermove', e => { if (sea && seaState !== 'off') sea.point(e.clientX, e.clientY); }, { passive: true });
addEventListener('pointerdown', e => {
  if (!sea || seaState !== 'on' || reduce) return;
  sea.point(e.clientX, e.clientY);
  const hung = sea.poke(e.clientX, e.clientY);
  if (xmas) { if (hung && sfxOn()) sfxChime(ac.currentTime + .01, [784, 880, 987.8, 1174.7, 1318.5][Math.floor(rand(0, 5))], .07 * Math.min(1, vol * 1.6)); return; }
  if (sfxOn()) for (let i = 0; i < 3; i++) sfxBubble(ac.currentTime + .02 + i * .06, .035 * Math.min(1, vol * 1.6));
}, { passive: true });
addEventListener('resize', () => { if (sea && seaState !== 'off') sea.resize(); });
if (reduce) addEventListener('scroll', () => { if (sea && seaState === 'on') requestAnimationFrame(sea.redraw); }, { passive: true });

/* what the range and the falling snow (js/range.js, js/frost.js) need from this file */
window.Mint = {
  INK, reduce, xmas, root, heroParts, clamp, easeOut, rand, inkGet, audioInit, buzz, feed, brushOver, lockSite, duck, seaReset, sfxTick, sfxGun, sfxGlass, sfxSwish, playKill,
  sound: () => (sfxOn() ? { ac, out: master, t: ac.currentTime + 0.004, lv: Math.min(1, vol * 1.6) } : null),
  busy: () => root.classList.contains('lock') || wiping
};
/* the range is only fetched when someone gets near it, or arrives on a friend's challenge link */
{
  const sec = $('#range');
  let asked = false;
  const get = () => { if (asked) return; asked = true; const sc = document.createElement('script'); sc.src = 'js/range.js'; document.head.append(sc); };
  if (hasIO && !/^#range=/.test(location.hash)) new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); get(); } }, { rootMargin: '1200px 0px' }).observe(sec); else get();
}

if (xmas) { diveBtn.textContent = 'Let it snow'; surfBtn.lastChild.textContent = 'Thaw'; const sc = document.createElement('script'); sc.src = 'js/frost.js'; document.body.append(sc); }

/* start */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
presInit();
visitsInit();
if (reduce || location.hash.length > 1) {
  intro.hidden = true;
  heroIn();
} else {
  openGate();
}
update();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
addEventListener('load', update);
}
