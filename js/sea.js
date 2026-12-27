/* The sea under the page. Loaded the first time someone presses "Dive in".
   One WebGL canvas draws the water, the light, the plankton, a school of fish, a whale, jellyfish and
   whatever is lying at the bottom. A small 2D canvas on top of the page draws the bubbles.
   Units inside: 1 = the height of the screen, y goes up, x runs from 0 to the aspect ratio. */
window.SeaEngine = function (cv, fx, opts) {
  'use strict';
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); raf = 0; if (opts.onLost) opts.onLost(); });
  const still = !!opts.still, small = Math.min(innerWidth, innerHeight) < 600;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  /* ---------- shaders ---------- */
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const NOISE = `
float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*91.3458);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
vec3 ramp(float d){
  vec3 c=mix(vec3(.190,.105,.440),vec3(.135,.062,.350),smoothstep(0.,.10,d));
  c=mix(c,vec3(.085,.036,.235),smoothstep(.08,.30,d));
  c=mix(c,vec3(.042,.018,.130),smoothstep(.28,.56,d));
  c=mix(c,vec3(.014,.007,.052),smoothstep(.52,.80,d));
  return mix(c,vec3(.006,.003,.020),smoothstep(.78,1.,d));
}`;
  const BG_FS = PREC + `
uniform vec2 uR,uM;uniform float uT,uP,uS,uL,uB;uniform vec4 uK[4];uniform vec4 uE,uI;
` + NOISE + `
/* light bent by the moving surface: thin bright lines where two warped fields fold */
float web(vec2 p,float t){
  float w=vn(p*.9+t*.35);
  float a=abs(vn(p*1.6+w*2.1-t*.22)-.5),b=abs(vn(p*2.3-w*1.7+t*.18+7.)-.5);
  return pow(max(0.,1.-a*3.2),5.)+.7*pow(max(0.,1.-b*3.4),6.);
}
/* floating specks, brighter around the pointer */
vec3 specks(vec2 q,float sc,float par,float seed){
  vec2 p=vec2(q.x,q.y-uS*par)*sc+vec2(sin(uT*.11+seed)*.6+uT*.05,uT*.07);
  vec2 c=floor(p),f=fract(p)-.5;
  float n=h1(c+seed),m=h1(c+seed+31.7);
  if(n<.42)return vec3(0.);
  vec2 o=(vec2(m,h1(c+seed+77.1))-.5)*.62;
  o+=.08*vec2(sin(uT*.7+n*40.),cos(uT*.6+m*40.));
  float r=length(f-o),near=exp(-dot(q-uM,q-uM)*26.);
  float tw=.55+.45*sin(uT*(.8+m*1.6)+n*50.);
  float deep=smoothstep(.30,.75,uP);
  float g=exp(-r*r*(620.-380.*near))*(.16+.5*deep*tw+1.7*near*(.35+deep))+exp(-r*r*70.)*(.06*deep*tw+.30*near*(.3+deep));
  vec3 tint=mix(vec3(.78,.74,1.),mix(vec3(.50,.72,1.),vec3(.86,.55,1.),m),deep);
  return tint*g*(1.+uB*.8);
}
vec3 eye(vec3 col,vec2 q){
  vec2 e=(q-uE.xy)/uE.z;
  e=mat2(.996,.087,-.087,.996)*e;
  float op=uE.w,far=dot(e*vec2(.78,1.12),e*vec2(.78,1.12));
  if(far>7.)return col;
  float X=1.-e.x*e.x,b=max(X,0.),mid=-.12*b;
  float up=mid+op*.64*pow(b,.80),lo=mid-op*.47*pow(b,.92);
  float dU=e.y-up,dL=lo-e.y,od=max(dU,dL);
  if(X<0.)od=length(vec2(abs(e.x)-1.,e.y*1.2))+.0;
  /* hide around it: folds that follow the lids, seen only by the light you bring and the glow of the iris */
  float wr=fbm(vec2(e.x*2.4,od*7.)+fbm(e*2.6+4.)*1.5),rid=pow(1.-abs(2.*wr-1.),4.);
  float pore=vn(e*46.)*vn(e*23.+9.);
  float lamp=exp(-length(q-uM)*3.6);
  vec3 skin=mix(vec3(.010,.005,.026),vec3(.125,.075,.27),rid*.75+pore*.25)*(.35+1.9*lamp);
  skin+=vec3(.62,.07,.17)*exp(-max(od,0.)*8.)*op*(.10+.55*rid)*(1.+uB*.5);
  col=mix(col,skin,exp(-far*.62)*.94);
  col+=vec3(.9,.10,.24)*exp(-far*1.5)*.055*op;
  float in_=smoothstep(.006,-.012,od);
  if(in_>0.){
    vec2 ic=(e-vec2(uI.x*.34,uI.y*.17+.05*op-.05))/.50;
    float r=length(ic);vec2 d=ic/max(r,1e-4);
    float st=vn(d*6.+3.)*.45+vn(d*15.+r*1.1+11.)*.35+vn(d*38.+r*.6)*.30;
    float pu=uI.z*(1.+.06*(st-.5));
    vec3 ball=vec3(.060,.026,.105)+vec3(.34,.02,.07)*pow(1.-abs(2.*fbm(e*5.5+2.)-1.),9.)*.55;
    vec3 ir=mix(vec3(.20,.006,.045),vec3(1.,.20,.345),smoothstep(.22,.95,st+.22*(1.-r)));
    ir*=.50+.85*smoothstep(1.02,.40,r);
    ir+=vec3(1.,.52,.44)*exp(-max(r-pu,0.)*10.)*(.40+.6*st);
    ir*=1.+uB*.35;
    ball=mix(ball,ir*smoothstep(1.03,.84,r),smoothstep(1.03,.985,r));
    float pk=smoothstep(pu+.022,pu-.022,r);
    ball=mix(ball,vec3(.004,.001,.008),pk);
    /* the red crosshair, reflected in the pupil */
    vec2 ac=abs(mat2(.996,-.087,.087,.996)*ic)/max(pu,.01);
    float arm=max(smoothstep(.055,.030,ac.x)*smoothstep(.17,.20,ac.y)*smoothstep(.60,.57,ac.y),
                  smoothstep(.055,.030,ac.y)*smoothstep(.17,.20,ac.x)*smoothstep(.60,.57,ac.x));
    ball+=vec3(1.,.20,.345)*arm*pk*.9;
    ball*=mix(.16,1.,smoothstep(0.,.30,-dU))*mix(.45,1.,smoothstep(0.,.14,-dL))*(1.-.42*smoothstep(.35,1.05,abs(e.x)));
    vec2 s1=e-vec2(-.17+uI.x*.10,.23*op),s2=e-vec2(.20+uI.x*.12,-.17*op);
    float bar=smoothstep(.006,.016,abs(s1.x+s1.y*.25+.012));
    ball+=vec3(.93,.90,1.)*(smoothstep(.0062,.0012,dot(s1*vec2(1.05,1.35),s1*vec2(1.05,1.35)))*.62*mix(.35,1.,bar)+exp(-dot(s1,s1)*60.)*.16)*op;
    ball+=vec3(.70,.60,1.)*exp(-dot(s2,s2)*190.)*.22*op;
    ball*=uI.w;
    col=mix(col,ball,in_);
  }
  return col;
}
void main(){
  vec2 q=gl_FragCoord.xy/uR.y;float asp=uR.x/uR.y;
  float ringLight=0.;
  for(int i=0;i<4;i++){
    if(uK[i].w<=0.)continue;
    vec2 dl=q-uK[i].xy;float l=length(dl),w=exp(-pow((l-uK[i].z*.62)*20.,2.))*uK[i].w;
    q+=dl/max(l,1e-3)*w*.035;ringLight+=w;
  }
  float d=uP+(1.-q.y)*.085;
  vec3 col=ramp(d);
  /* the sun is up and to the right; its rays thin out as you go down */
  float lit=exp(-uP*6.5);
  vec2 sun=vec2(asp*.70,1.42+uS*.55),v=q-sun;float a=atan(v.x,-v.y),dist=length(v);
  float ry=smoothstep(.34,.92,vn(vec2(a*8.+uT*.10,uT*.05))*.62+vn(vec2(a*21.-uT*.16,3.+uT*.07))*.48);
  float side=mix(.34,1.,smoothstep(asp*.25,asp*.75,q.x+(1.-q.y)*.25));
  col+=vec3(.50,.36,.95)*ry*exp(-dist*.95)*lit*.72*side*(1.+uB*.5);
  col+=vec3(.40,.27,.88)*exp(-dist*1.7)*lit*.50;
  /* the surface from below */
  float hz=.80+uS*.62,up=q.y-hz;
  if(up>0.){
    float z=.16/(up+.045);
    vec2 sp=vec2((q.x-sun.x)*z*2.2,z*2.8);
    float f=smoothstep(0.,.16,up);
    col+=vec3(.72,.62,1.)*web(sp*1.35,uT*1.25)*f*.42*(1.+uB*.6);
    col+=vec3(.40,.28,.86)*f*.13;
  }
  /* slow drifting haze gives the dark some body */
  float hz2=fbm(vec2(q.x*1.3+uT*.012,(q.y-uS*.35)*1.7-uT*.010));
  col*=.80+.44*hz2;
  float deep=smoothstep(.30,.75,uP);
  col+=vec3(.36,.26,.78)*exp(-length(q-uM)*3.4)*.13*deep;
  if(uE.w>=0.)col=eye(col,q);
  col+=specks(q,9.,.55,1.)+specks(q,16.,.38,5.)*.75+specks(q,27.,.24,9.)*.5;
  col+=vec3(.75,.68,1.)*ringLight*.20;
  float al=1.;
  if(uL<1.25){
    /* the waterline while the page goes under (or comes back up) */
    float x=q.x,t=uT;
    float s=uL+.020*sin(x*5.2+t*3.1)+.011*sin(x*12.7-t*4.4)+.034*(vn(vec2(x*2.6+t*1.3,t*.9))-.5);
    float dd=s-q.y;
    if(dd<0.){gl_FragColor=vec4(0.);return;}
    float foam=smoothstep(.50,.86,fbm(vec2(x*13.+t*.6,dd*26.-t*2.2)))*exp(-dd*11.);
    col=mix(col,vec3(.33,.19,.72),exp(-dd*5.)*.55);
    col+=vec3(.86,.82,1.)*(foam*.85+exp(-dd*130.)*.95);
    al=mix(.62,1.,smoothstep(0.,.30,dd))*smoothstep(0.,.004,dd);
    al=max(al,min(1.,foam+exp(-dd*130.))*smoothstep(0.,.003,dd));
  }
  col+=(h1(gl_FragCoord.xy+fract(uT)*61.)-.5)*.011;
  gl_FragColor=vec4(max(col,0.)*al,al);
}`;
  const FULL_VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* whale and jellyfish: one picture on a bendy sheet */
  const SP_VS = PREC + `
attribute vec2 a;uniform vec2 uC,uZ;uniform float uT,uAsp,uMode,uSeed;varying vec2 vU;varying vec2 vQ;
void main(){
  vU=a;vec2 p=vec2(a.x*2.-1.,1.-a.y*2.);
  if(uMode<.5){
    float k=a.x;
    p.y+=sin(uT*1.05-k*3.0)*(.05+.42*k*k);
    p.x-=.05*k*k*cos(uT*1.05-k*3.0);
  }else{
    float k=a.y,ps=sin(uT*1.7+uSeed),bell=smoothstep(.5,0.,k);
    p.x*=1.+bell*ps*.13;p.y*=1.-bell*ps*.07;
    p.x+=smoothstep(.22,1.,k)*(.20*sin(uT*.9+k*5.+uSeed)+.09*sin(uT*1.6-k*9.+uSeed));
    p.y+=.05*sin(uT*1.7+uSeed+1.3);
  }
  vec2 q=uC+p*uZ;vQ=q;
  gl_Position=vec4(q.x/uAsp*2.-1.,q.y*2.-1.,0.,1.);
}`;
  const SP_FS = PREC + `
uniform sampler2D uTex;uniform float uA,uMode,uT,uB;uniform vec3 uFog;uniform float uHaze;uniform vec2 uM;varying vec2 vU;varying vec2 vQ;
` + NOISE + `
void main(){
  vec4 c=texture2D(uTex,vU);
  if(uMode<.5){
    float w=vn(vQ*5.+vec2(uT*.35,-uT*.2)),l=pow(max(0.,1.-abs(vn(vQ*8.+w*2.)-.5)*3.2),4.);
    vec3 k=c.rgb*(1.05+l*.75*smoothstep(.75,.15,vU.y));
    k+=vec3(.45,.35,.95)*exp(-length(vQ-uM)*4.)*.35*c.a;
    k=mix(k,uFog*c.a,uHaze);
    gl_FragColor=vec4(k,c.a)*uA;
  }else gl_FragColor=vec4(max(c.rgb-.035,0.)*(1.05+uB*.6)*uA,0.);
}`;
  /* fish: drawn by the shader, one small quad each */
  const FI_VS = PREC + 'attribute vec2 p,a;attribute vec2 b;uniform float uAsp;varying vec2 vU,vB;void main(){vU=a;vB=b;gl_Position=vec4(p.x/uAsp*2.-1.,p.y*2.-1.,0.,1.);}';
  const FI_FS = PREC + `
uniform float uA;uniform vec3 uFog;varying vec2 vU,vB;
void main(){
  vec2 u=vU;float back=smoothstep(.5,-1.,u.x);
  u.y-=sin(u.x*2.4+vB.x)*.20*back;
  float x=(u.x+.18)/.80,body=.40*pow(max(0.,1.-x*x),.75)*(1.-.25*x);
  float m=smoothstep(.05,-.03,abs(u.y)-body)*step(-1.,x)*step(x,1.);
  float tx=-u.x-.80,tail=smoothstep(.05,-.03,abs(abs(u.y)-tx*.62)-tx*.42)*step(0.,tx+.12)*smoothstep(1.,.96,-u.x);
  m=max(m,tail);
  vec3 c=mix(vec3(.80,.74,1.),vec3(.24,.14,.52),smoothstep(-.10,.30,u.y))*(.50+.62*vB.y);
  c=mix(c,vec3(.02,.01,.06),smoothstep(.075,.045,length((u-vec2(.40,.05))*vec2(1.,1.1))));
  c=mix(uFog*1.5,c,.40+.45*vB.y);
  m*=uA;gl_FragColor=vec4(c*m,m);
}`;
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u, at: nm => gl.getAttribLocation(p, nm) };
  }
  let bg, sp, fi;
  try { bg = prog(FULL_VS, BG_FS); sp = prog(SP_VS, SP_FS); fi = prog(FI_VS, FI_FS); } catch (e) { console.info('sea:', e.message); return null; }
  const buf = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); return b; };
  const tri = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const sheet = (() => {
    const X = 36, Y = 18, o = [];
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
      const x0 = i / X, x1 = (i + 1) / X, y0 = j / Y, y1 = (j + 1) / Y;
      o.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
    }
    return { b: buf(new Float32Array(o)), n: o.length / 2 };
  })();
  function picture(url) {
    const o = { tex: gl.createTexture(), ok: false, ar: 1 }, im = new Image();
    im.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, o.tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      o.ar = im.naturalWidth / im.naturalHeight; o.ok = true;
      if (still) draw();
    };
    im.src = url;
    return o;
  }
  const whale = picture(opts.whale), jelly = picture(opts.jelly);

  /* ---------- state ---------- */
  let W = 1, H = 1, asp = 1, q = 1, T = 20, last = 0, raf = 0, level = 1.4, vis = 1;
  let P = 0, S = 0, sPrev = null, world = { p: 0, s: 0, eye: [0, -9], whale: 9, jelly: 9 };
  const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, at: -1e9 }, look = [0, 0];
  let pupil = 0.4, lid = 0, blinkAt = 4, blink = 0, awake = false;
  const rings = [], bubbles = [];
  const cssH = () => cv.clientHeight || innerHeight;

  function size() {
    const w = cv.clientWidth || innerWidth, h = cssH();
    const base = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.7e6 / (w * h)));
    W = Math.max(2, Math.round(w * base * q)); H = Math.max(2, Math.round(h * base * q));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    asp = w / h;
    const d = Math.min(1.5, devicePixelRatio || 1);
    const fw = Math.round(w * d), fh = Math.round(h * d);
    if (fx.width !== fw || fx.height !== fh) { fx.width = fw; fx.height = fh; }
  }

  /* the school: each fish keeps some distance, heads where its neighbours head, and wants to stay with
     the others; the pointer scares it, a click scares it a lot */
  const N = small ? 46 : 110, fish = [], fbuf = gl.createBuffer(), fdata = new Float32Array(N * 6 * 6);
  for (let i = 0; i < N; i++) fish.push({ x: -0.4 - Math.random() * 0.6, y: 0.45 + Math.random() * 0.3, vx: 0.2, vy: 0, z: 0.35 + 0.65 * Math.random(), ph: Math.random() * 6 });
  function swim(dt, dS) {
    const cx = asp * (0.5 + 0.40 * Math.sin(T * 0.17)), cy = 0.52 + 0.24 * Math.sin(T * 0.23 + 1) + Math.max(0, P - 0.42) * 9;
    const hot = performance.now() - mouse.at < 4000;
    for (let i = 0; i < N; i++) {
      const f = fish[i];
      let sx = 0, sy = 0, ax = 0, ay = 0, gx = 0, gy = 0, n = 0;
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const g = fish[j], dx = g.x - f.x, dy = g.y - f.y, d2 = dx * dx + dy * dy;
        if (d2 > 0.02) continue;
        n++; ax += g.vx; ay += g.vy; gx += dx; gy += dy;
        if (d2 < 0.0016) { const k = 1 / (d2 + 0.0002); sx -= dx * k; sy -= dy * k; }
      }
      let fx_ = (cx - f.x) * 0.22 + sx * 0.0011, fy_ = (cy - f.y) * 0.30 + sy * 0.0011;
      if (n) { fx_ += (ax / n - f.vx) * 1.5 + gx / n * 1.3; fy_ += (ay / n - f.vy) * 1.5 + gy / n * 1.3; }
      if (hot) {
        const dx = f.x - mouse.x, dy = f.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 0.035) { const k = (0.035 - d2) / 0.035 * 2.6 / (Math.sqrt(d2) + 0.05); fx_ += dx * k; fy_ += dy * k; }
      }
      f.vx += fx_ * dt; f.vy += fy_ * dt; f.vy *= 1 - 0.7 * dt;
      const sp_ = Math.hypot(f.vx, f.vy) || 1, want = clamp(sp_, 0.09, 0.62), slow = sp_ > 0.24 ? 1 - 1.3 * dt : 1;
      f.vx = f.vx / sp_ * want * slow; f.vy = f.vy / sp_ * want * slow;
      f.x += f.vx * dt; f.y += f.vy * dt + dS * (0.35 + 0.35 * f.z);
      f.ph += dt * (6 + 34 * want);
    }
  }
  function packFish() {
    let o = 0;
    const C = [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]];
    for (const f of fish) {
      const v = Math.hypot(f.vx, f.vy) || 1, c = f.vx / v, s = f.vy / v, L = (small ? 0.017 : 0.021) * (0.55 + 0.75 * f.z), flip = c < 0 ? -1 : 1;
      for (const [u, w] of C) {
        const lx = u * L, ly = w * L * 0.62 * flip;
        fdata[o++] = f.x + lx * c - ly * s; fdata[o++] = f.y + lx * s + ly * c;
        fdata[o++] = u; fdata[o++] = w; fdata[o++] = f.ph; fdata[o++] = f.z;
      }
    }
  }
  const jellies = [[0.80, 0.02, 0.30, 0], [0.10, -0.34, 0.20, 2.1], [0.56, -0.62, 0.15, 4.0], [0.93, -0.80, 0.21, 5.2], [0.30, 0.34, 0.12, 1.2]];
  const rampAt = d => { /* the same ramp as the shader, for the haze colour */
    const st = [[0, .190, .105, .440], [.10, .135, .062, .350], [.30, .085, .036, .235], [.56, .042, .018, .130], [.80, .014, .007, .052], [1, .006, .003, .020]];
    for (let i = 1; i < st.length; i++) if (d <= st[i][0]) { const k = (d - st[i - 1][0]) / (st[i][0] - st[i - 1][0]); return [1, 2, 3].map(c => mix(st[i - 1][c], st[i][c], k)); }
    return st[5].slice(1);
  };

  function draw() {
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    const beat = still ? 0 : opts.beat();
    gl.useProgram(bg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    let l = bg.at('a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const u = bg.u;
    gl.uniform2f(u.uR, W, H); gl.uniform2f(u.uM, mouse.x, mouse.y);
    gl.uniform1f(u.uT, T); gl.uniform1f(u.uP, P); gl.uniform1f(u.uS, S); gl.uniform1f(u.uL, level); gl.uniform1f(u.uB, beat);
    const k = new Float32Array(16);
    rings.slice(-4).forEach((r, i) => { k[i * 4] = r.x; k[i * 4 + 1] = r.y; k[i * 4 + 2] = r.age; k[i * 4 + 3] = Math.max(0, 1 - r.age / 1.3); });
    gl.uniform4fv(u.uK, k);
    const ez = clamp(asp * 0.60, 0.27, 0.56), ey = world.eye[1], seen = ey > -1.1 && ey < 2.1 && P > 0.55;
    gl.uniform4f(u.uE, world.eye[0], ey, ez, seen ? lid * (1 - blink) : -1);
    gl.uniform4f(u.uI, look[0], look[1], pupil, small ? 0.56 : 0.86);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (level < 1.24 || vis <= 0) return;

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const fog = rampAt(clamp(P + 0.04, 0, 1));
    const sprite = (pic, mode, x, y, hw, a, haze, seed) => {
      const hh = hw / pic.ar;
      if (!pic.ok || a <= 0.01 || y - hh * 1.5 > 1 || y + hh * 1.5 < 0 || x - hw * 1.2 > asp || x + hw * 1.2 < 0) return;
      gl.useProgram(sp.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, sheet.b);
      const la = sp.at('a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
      const s = sp.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic.tex); gl.uniform1i(s.uTex, 0);
      gl.uniform2f(s.uC, x, y); gl.uniform2f(s.uZ, hw, hh); gl.uniform1f(s.uT, T); gl.uniform1f(s.uAsp, asp);
      gl.uniform1f(s.uMode, mode); gl.uniform1f(s.uSeed, seed || 0); gl.uniform1f(s.uA, a * vis); gl.uniform1f(s.uB, beat);
      gl.uniform3f(s.uFog, fog[0], fog[1], fog[2]); gl.uniform1f(s.uHaze, haze); gl.uniform2f(s.uM, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, sheet.n);
    };
    /* the whale crosses from right to left, again and again, at its own depth */
    const wl = small ? 0.62 : 0.86, span = asp + wl * 2.6, wx = asp + wl * 1.2 - ((T - 20) * 0.052 + span * 0.42) % span;
    sprite(whale, 0, wx, world.whale + 0.03 * Math.sin(T * 0.3), wl, mix(0.95, 0.70, smooth(0.44, 0.62, P)), mix(0.18, 0.55, smooth(0.44, 0.62, P)), 0);
    for (const [jx, jy, js, sd] of jellies) {
      const y = world.jelly + jy + 0.05 * Math.sin(T * 0.25 + sd) + 0.02 * Math.sin(T * 1.7 + sd);
      sprite(jelly, 1, asp * jx + 0.04 * Math.sin(T * 0.13 + sd), y, js * (small ? 0.6 : 1) * 0.62, (0.50 + 0.28 * js) * (1 - smooth(0.80, 0.92, P)), 0, sd);
    }
    if (P < 0.62) {
      packFish();
      gl.useProgram(fi.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, fbuf); gl.bufferData(gl.ARRAY_BUFFER, fdata, gl.DYNAMIC_DRAW);
      [['p', 0], ['a', 8], ['b', 16]].forEach(([nm, off]) => { const a = fi.at(nm); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 24, off); });
      gl.uniform1f(fi.u.uAsp, asp); gl.uniform1f(fi.u.uA, vis * 0.95); gl.uniform3f(fi.u.uFog, fog[0], fog[1], fog[2]);
      gl.drawArrays(gl.TRIANGLES, 0, N * 6);
    }
  }

  /* ---------- bubbles, in front of the page ---------- */
  const fc = fx.getContext('2d');
  const mk = px => { /* one picture per size range, so small ones stay smooth */
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d'); if (!g) return c;
    g.scale(px / 96, px / 96);
    let r = g.createRadialGradient(48, 48, 20, 48, 48, 45);
    r.addColorStop(0, 'rgba(200,190,255,0)'); r.addColorStop(0.72, 'rgba(200,190,255,.10)'); r.addColorStop(0.92, 'rgba(226,220,255,.75)'); r.addColorStop(1, 'rgba(226,220,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 96, 96);
    r = g.createRadialGradient(34, 32, 0, 34, 32, 11);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 96, 96);
    return c;
  }, drops = [14, 26, 52, 96].map(mk);
  function bubble(x, y, r, push) { if (bubbles.length < 90) bubbles.push({ x, y, r, vx: (Math.random() - 0.5) * (push || 0.02), vy: (push || 0) * (Math.random() - 0.3), ph: Math.random() * 6, age: 0 }); }
  let nextB = 0;
  function drawBubbles(dt) {
    const w = fx.width, h = fx.height;
    fc.clearRect(0, 0, w, h);
    if (level < 1.2) { bubbles.length = 0; return; }
    if (T > nextB) { nextB = T + 0.7 + Math.random() * 1.6; const x = Math.random() * asp; for (let i = 0, n = 1 + Math.random() * 3; i < n; i++) bubble(x + Math.random() * 0.03, -0.04 - Math.random() * 0.08, 0.0045 + Math.random() ** 3 * 0.014); }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt; b.vx *= 1 - 1.8 * dt; b.vy += (0.13 + b.r * 9 - b.vy) * 1.6 * dt;
      b.x += (b.vx + Math.sin(b.age * 4 + b.ph) * 0.018) * dt; b.y += b.vy * dt;
      if (b.y > 1.06) { bubbles.splice(i, 1); continue; }
      fc.globalAlpha = Math.min(1, b.age * 5) * vis;
      const R = b.r * h; fc.drawImage(drops[R < 7 ? 0 : R < 13 ? 1 : R < 26 ? 2 : 3], b.x * h - R, (1 - b.y) * h - R, R * 2, R * 2);
    }
    fc.globalAlpha = 1;
  }

  /* ---------- time ---------- */
  let slowN = 0, slowT = 0, stale = false; /* stale: change the canvas size right before the next frame, so it never shows empty */
  function pace(ms) { /* too slow on this machine: draw fewer pixels */
    if (ms > 400) return;
    slowT += ms; slowN++;
    if (slowN < 40) return;
    const avg = slowT / slowN; slowN = slowT = 0;
    if (avg > 23 && q > 0.42 && !api.fixed) { q = Math.max(0.42, q * 0.8); stale = true; }
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now;
    if (stale) { stale = false; size(); }
    T += dt;
    world = opts.world();
    const e = 1 - Math.exp(-dt * 9);
    P += (world.p - P) * e;
    const s0 = S; S += (world.s - S) * (1 - Math.exp(-dt * 14));
    if (sPrev === null) { S = world.s; P = world.p; }
    const dS = sPrev === null ? 0 : S - s0; sPrev = S;
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 11)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 11));
    if (Math.abs(dS) < 0.4) swim(dt, dS); else swim(dt, 0);
    for (let i = rings.length - 1; i >= 0; i--) if ((rings[i].age += dt) > 1.3) rings.splice(i, 1);
    /* the eye */
    const near = world.eye[1] > -0.02 && world.eye[1] < 1.25;
    lid += ((near ? 1 : 0) - lid) * (1 - Math.exp(-dt * (near ? 1.5 : 4)));
    if (near && !awake && lid > 0.12) { awake = true; if (opts.onWake) opts.onWake(); }
    if (!near) awake = awake && world.p > 0.6;
    blinkAt -= dt;
    if (blinkAt < 0) blinkAt = 3.5 + Math.random() * 5;
    blink = blinkAt < 0.26 ? Math.sin(blinkAt / 0.26 * Math.PI) : 0;
    const idle = performance.now() - mouse.at > 6000;
    const lx = idle ? 0.7 * Math.sin(T * 0.6) * Math.sin(T * 0.23) : clamp((mouse.x - world.eye[0]) * 1.5, -1, 1);
    const ly = idle ? 0.5 * Math.sin(T * 0.37) : clamp((mouse.y - world.eye[1]) * 1.9, -1, 1);
    look[0] += (lx - look[0]) * (1 - Math.exp(-dt * 7)); look[1] += (ly - look[1]) * (1 - Math.exp(-dt * 7));
    const close = Math.hypot(mouse.x - world.eye[0], mouse.y - world.eye[1]);
    pupil += ((idle ? 0.40 : mix(0.30, 0.50, smooth(0.05, 0.7, close))) + opts.beat() * 0.04 - pupil) * (1 - Math.exp(-dt * 5));
    draw(); drawBubbles(dt);
    if (level > 1.2) pace(ms);
  }
  const api = {
    fixed: false,
    start() { if (raf) return; size(); sPrev = null; if (still) { api.redraw(); return; } last = performance.now(); raf = requestAnimationFrame(step); },
    stop() { cancelAnimationFrame(raf); raf = 0; bubbles.length = 0; fc.clearRect(0, 0, fx.width, fx.height); },
    redraw() { size(); world = opts.world(); P = world.p; S = world.s; lid = 1; draw(); },
    level(v) { level = v; }, show(v) { vis = v; },
    resize() { if (still) { if (cv.classList.contains('on')) api.redraw(); } else stale = true; },
    point(x, y) { const h = cssH(); mouse.tx = x / h; mouse.ty = 1 - y / h; mouse.at = performance.now(); },
    poke(x, y) {
      const h = cssH(), px = x / h, py = 1 - y / h;
      rings.push({ x: px, y: py, age: 0 });
      for (const f of fish) { const dx = f.x - px, dy = f.y - py, d = Math.hypot(dx, dy) + 0.02; if (d < 0.6) { const k = (0.6 - d) * 1.5; f.vx += dx / d * k; f.vy += dy / d * k; } }
      for (let i = 0; i < 9; i++) bubble(px + (Math.random() - 0.5) * 0.02, py + (Math.random() - 0.5) * 0.02, 0.0045 + Math.random() ** 2 * 0.012, 0.22);
      const ez = clamp(asp * 0.60, 0.27, 0.56);
      const hit = lid > 0.6 && Math.abs(px - world.eye[0]) < ez * 0.8 && Math.abs(py - world.eye[1]) < ez * 0.4;
      if (hit) blinkAt = 0.26;
      return hit;
    },
  };
  return api;
};
