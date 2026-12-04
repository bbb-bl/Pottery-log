/* Topographic lines: a slowly breathing contour map behind the login screen and the studio Home page.
 * Ported to plain JS from "Topographic Lines", PrequelUI Animate, MIT, https://prequeluianimate.terravidhal.me
 * (https://21st.dev/@infiniterraetincelle/components/topographic-lines).
 * Changes: no background of its own (the canvas is transparent, so the app's clay ground shows through),
 * lines take the ink colour, one shared clock so a re-rendered page carries on where it was,
 * a still first frame (motion starts after a beat), and pointer events read from the window.
 * Mounts into every canvas.hl-topo; tears down the ones the app has re-rendered away. */
(() => {
  const CELL = 15, LEVELS = 13, SCALE = 170, FRAME = 33, START = 1200;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const live = [];
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, raise: 0, target: 0, placed: false };
  let ripples = [], clock = 0, frame = 0, last = 0, wait = 0, ready = false;

  // marching squares: the segment(s) of one contour level through one cell
  function contour(path, x, y, size, a, b, c, d, level) {
    const at = (from, to) => (from === to ? 0.5 : (level - from) / (to - from));
    const line = (p, q) => { path.moveTo(p[0], p[1]); path.lineTo(q[0], q[1]); };
    const top = () => [x + at(a, b) * size, y], right = () => [x + size, y + at(b, c) * size];
    const bottom = () => [x + at(d, c) * size, y + size], left = () => [x, y + at(a, d) * size];
    const code = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
    switch (code) {
      case 0: case 15: return;
      case 1: case 14: return line(left(), bottom());
      case 2: case 13: return line(bottom(), right());
      case 3: case 12: return line(left(), right());
      case 4: case 11: return line(top(), right());
      case 6: case 9: return line(top(), bottom());
      case 7: case 8: return line(left(), top());
      default:
        if ((code === 5) === (a + b + c + d) / 4 > level) { line(left(), top()); line(bottom(), right()); }
        else { line(left(), bottom()); line(top(), right()); }
    }
  }

  function draw(t) {
    const tz = t * 0.00008;
    for (const v of live) {
      const { cv } = v, w = cv.clientWidth, h = cv.clientHeight;
      if (w < 2 || h < 2) continue;
      const dpr = Math.max(1, Math.min(devicePixelRatio || 1, 2));
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const ctx = cv.getContext('2d'); if (!ctx) continue;
      const cols = Math.ceil(w / CELL) + 1, rows = Math.ceil(h / CELL) + 1, field = new Float32Array(cols * rows);
      const reach = Math.hypot(w, h) * 0.8;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c * CELL, y = r * CELL, nx = x / SCALE, ny = y / SCALE;
        let val = (Math.sin(nx * 1.7 + tz) * 0.55 + Math.sin(ny * 2.1 - tz * 0.8) * 0.45 +
          Math.sin((nx + ny) * 1.15 + tz * 0.55) * 0.3 + Math.sin(nx * 3.1 - ny * 2.3 + tz * 1.3) * 0.18) / 1.48;
        if (ptr.raise > 0.001) val += ptr.raise * 0.95 * Math.exp(-Math.hypot(x - ptr.sx, y - ptr.sy) / 105);
        for (const rp of ripples) {
          const pr = Math.min(1, Math.max(0, (t - rp.start) / 2600)); if (pr >= 1) continue;
          const dd = Math.hypot(x - rp.x, y - rp.y) - pr * reach;
          val += 0.72 * (1 - pr) * Math.cos((dd / 58) * 1.8) * Math.exp(-(dd * dd) / (2 * 58 * 58));
        }
        field[r * cols + c] = val;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const step = 1.8 / LEVELS, minor = new Path2D(), major = new Path2D();
      for (let li = -LEVELS; li <= LEVELS; li++) {
        const level = li * step, path = li % 5 === 0 ? major : minor;
        for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
          const a = field[r * cols + c], b = field[r * cols + c + 1], cc = field[(r + 1) * cols + c + 1], d = field[(r + 1) * cols + c];
          if (level < Math.min(a, b, cc, d) || level > Math.max(a, b, cc, d)) continue;
          contour(path, c * CELL, r * CELL, CELL, a, b, cc, d, level);
        }
      }
      ctx.strokeStyle = v.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalAlpha = v.minor; ctx.lineWidth = 1; ctx.stroke(minor);
      ctx.globalAlpha = v.major; ctx.lineWidth = 1.4; ctx.stroke(major);
      ctx.globalAlpha = 1;
    }
  }

  // colours and strengths come from CSS (color, --topo-minor, --topo-major); read on mount and on a theme change, not per frame
  function readStyle(v) {
    const cs = getComputedStyle(v.cv);
    v.color = cs.color || '#2a1d16';
    v.minor = parseFloat(cs.getPropertyValue('--topo-minor')) || 0.2;
    v.major = parseFloat(cs.getPropertyValue('--topo-major')) || 0.45;
  }

  const shown = () => live.some((v) => v.cv.clientWidth > 1);
  const playing = () => ready && !still.matches && !document.hidden && shown();
  function tick(now) {
    frame = 0;
    if (!playing()) return;
    const dt = Math.min(64, now - last); last = now; wait += dt;
    if (wait >= FRAME) {
      clock += wait; wait = 0;
      ptr.sx += (ptr.x - ptr.sx) * 0.14; ptr.sy += (ptr.y - ptr.sy) * 0.14;
      ptr.raise += (ptr.target - ptr.raise) * 0.09;
      ripples = ripples.filter((r) => clock - r.start < 2700);
      draw(clock);
    }
    frame = requestAnimationFrame(tick);
  }
  function play() { if (!frame && playing()) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  function mount(cv) {
    cv.setAttribute('data-topo', '1'); cv.setAttribute('aria-hidden', 'true');
    const v = { cv }; readStyle(v); live.push(v);
    v.ro = new ResizeObserver(() => { if (!frame) draw(clock); play(); });
    v.ro.observe(cv);
  }
  function sweep() {
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].cv.isConnected) { live[i].ro.disconnect(); live.splice(i, 1); }
    const fresh = document.querySelectorAll('canvas.hl-topo:not([data-topo])');
    fresh.forEach(mount);
    if (fresh.length) { draw(clock); play(); }
  }

  addEventListener('pointermove', (e) => {
    if (!live.length || still.matches) return;
    if (!ptr.placed) { ptr.sx = e.clientX; ptr.sy = e.clientY; ptr.placed = true; }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.target = 1;
    if (!ready) { ready = true; play(); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { ptr.target = 0; });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ptr.target = 0; }, { passive: true });
  // a tap on bare ground sends a ripple; taps on fields, buttons and links don't
  addEventListener('pointerdown', (e) => {
    if (!live.length || still.matches || !shown()) return;
    if (e.target.closest && e.target.closest('input,button,a,label,select,textarea,[data-act],.panel,.card')) return;
    ripples = [...ripples.slice(-3), { x: e.clientX, y: e.clientY, start: clock }];
    ready = true; play();
  }, { passive: true });
  document.addEventListener('visibilitychange', play);
  const restyle = () => { live.forEach(readStyle); draw(clock); };
  dark.addEventListener('change', restyle);
  still.addEventListener('change', () => { draw(clock); play(); });

  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; sweep(); }); } })
    .observe(document.body, { childList: true, subtree: true });
  setTimeout(() => { ready = true; play(); }, START);
  sweep();
})();
