/* UnpicHe Confetti — ledakan kertas warna-warni di atas layar (canvas).
   UP.confetti({count, colors, power}) — sekali pakai, auto-bersih.
   Menghormati prefers-reduced-motion (skip animasi). */
(function () {
  const UP = window.UP; if (!UP) return;
  const COLORS = ['#ffd400', '#ff3d8b', '#3d6bff', '#3ddc1e', '#ff7a00', '#a23be8', '#2bb9d8', '#ffffff'];
  let canvas = null, ctx = null, particles = [], raf = null, alive = 0;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;';
    document.body.appendChild(canvas);
    ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) { canvas = null; return; }
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize(); window.addEventListener('resize', resize);
  }
  function burst(opts) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    opts = opts || {};
    ensureCanvas();
    if (!ctx) return;
    const cx = window.innerWidth / 2, cy = window.innerHeight * 0.32;
    const count = opts.count || 140;
    const colors = opts.colors || COLORS;
    const power = opts.power || 1;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2, spd = (4 + Math.random() * 9) * power;
      particles.push({
        x: cx + (Math.random() - 0.5) * 60, y: cy + (Math.random() - 0.5) * 30,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 6 * power,
        g: 0.22 + Math.random() * 0.1, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        size: 6 + Math.random() * 8, color: UP.pick(colors), life: 1, shape: Math.random() < 0.5 ? 'rect' : 'circ'
      });
    }
    alive = Math.max(alive, 90);
    if (!raf) loop();
  }
  function loop() {
    if (!particles.length && alive <= 0) { raf = null; if (canvas) { ctx.clearRect(0, 0, canvas.width, canvas.height); } return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr; p.life -= 0.006;
      if (p.y > window.innerHeight + 40 || p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4)); ctx.fillStyle = p.color;
      if (p.shape === 'rect') ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); else { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, 6.28); ctx.fill(); }
      ctx.restore();
    }
    alive--;
    raf = requestAnimationFrame(loop);
  }
  UP.confetti = burst;
})();
