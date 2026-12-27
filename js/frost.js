/* Snow falling over the first screen while the Christmas look is on. A few flakes are close to you, so they are large and soft. */
{
  const { reduce, root } = window.Mint, hero = document.querySelector('#top');
  if (!reduce) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'air'; cv.setAttribute('aria-hidden', 'true'); hero.append(cv);
    let W = 1, H = 1, D = 1, seen = false, raf = 0, last = 0, T = 0;
    const flakes = Array.from({ length: innerWidth < 700 ? 46 : 110 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2.2, a: Math.random() * 6 }));
    const size = () => { D = Math.min(2, devicePixelRatio || 1); W = hero.clientWidth; H = hero.clientHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); };
    function step(now) {
      raf = 0; if (!seen || document.hidden) return; raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
      if (!root.classList.contains('hero-in') || root.classList.contains('sea')) return;
      g.fillStyle = '#eef7fb'; const u = Math.min(W, H);
      for (const f of flakes) {
        f.y += (0.035 + 0.12 * f.z) * dt; f.x += (0.022 + 0.014 * Math.sin(T * 0.7 + f.a)) * (0.5 + 1.6 * f.z) * dt;
        if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } if (f.x > 1.03) f.x = -0.03;
        g.globalAlpha = f.z > 0.72 ? 0.15 : 0.40 + 0.55 * f.z; g.beginPath(); g.arc(f.x * W, f.y * H, u * (0.0011 + 0.0036 * f.z + (f.z > 0.72 ? 0.006 : 0)), 0, 6.2832); g.fill();
      }
      g.globalAlpha = 1;
    }
    const go = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(step); } };
    new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; go(); }).observe(hero);
    document.addEventListener('visibilitychange', go);
    new ResizeObserver(size).observe(hero);
  }
}
