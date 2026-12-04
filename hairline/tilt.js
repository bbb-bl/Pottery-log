/* Tilt card: glaze cards and piece photo cards lean toward the pointer, with a soft glare that follows it.
 * Ported to plain JS from "Tilt Card", karaui.kamisama-v0.my.id/components/motion/tilt-card
 * (https://21st.dev/@my/components/tilt-card). Same spring (stiffness 200, damping 15, mass 0.3) and 12° tilt.
 * Like the original it only runs with a real hover (mouse or trackpad) and without reduced motion:
 * on a phone the cards stay flat. One delegated listener, because the app re-renders cards as HTML strings.
 * The CSS reads --rx, --ry (tilt) and --gx, --gy (glare centre) while a card has .tilting. */
(() => {
  const SEL = '.gz-card, .prow', MAX = 12, K = 200, D = 15, M = 0.3;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = new Map();
  let hover = null, raf = 0, last = 0;

  const state = (el) => {
    let s = cards.get(el);
    if (!s) { s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }; cards.set(el, s); el.classList.add('tilting'); }
    return s;
  };
  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000); last = now;
    for (const [el, s] of cards) {
      if (!el.isConnected) { cards.delete(el); continue; }
      // semi-implicit Euler, in two halves so the stiff spring stays stable on slow frames
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        s.vx += ((K * (s.tx - s.x) - D * s.vx) / M) * h; s.x += s.vx * h;
        s.vy += ((K * (s.ty - s.y) - D * s.vy) / M) * h; s.y += s.vy * h;
      }
      el.style.setProperty('--rx', s.x.toFixed(2) + 'deg');
      el.style.setProperty('--ry', s.y.toFixed(2) + 'deg');
      if (el !== hover && Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) < 0.02) {
        cards.delete(el); el.classList.remove('tilting');
        for (const p of ['--rx', '--ry', '--gx', '--gy']) el.style.removeProperty(p);
      }
    }
    raf = cards.size ? requestAnimationFrame(step) : 0;
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const release = () => { if (hover && cards.has(hover)) { const s = cards.get(hover); s.tx = 0; s.ty = 0; } hover = null; run(); };

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !fine.matches || still.matches) return;
    const el = e.target.closest && e.target.closest(SEL);
    if (el !== hover) release();
    if (!el) return;
    hover = el;
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    const s = state(el);
    s.ty = (px - 0.5) * MAX; s.tx = (0.5 - py) * MAX;
    el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    run();
  }, { passive: true });
  document.addEventListener('pointerleave', release);
  addEventListener('blur', release);
})();
