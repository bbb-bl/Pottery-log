/* art.js: the drawn pieces of Pottery Log, on the Hairline kernel (HL) and potkit (PK).
 * The app renders placeholders with a JSON data-pk attribute; this mounts into them:
 *   .pk-pot      a piece's pot (form, stage, glaze colours); data-drag="1" lets you tilt it
 *   .pk-shrink   the piece shrinking through its measured heights
 *   .pk-shelves  the year's pieces on a shelf per month; tapping one calls window.plOpenPiece(id)
 *   .pk-tile     the decoration layers as a dipped test tile, turned by dragging or tilting the phone
 * and window.PLArt.fire(piece, from, to) plays the kiln when a piece is fired. */
(() => {
  const { Cam, fit, proj, mk, poly, hull, open, spring, stepS, register, clamp, lerp, bezier, tween, tset, tval, tdone, rings, prism, facing, put, solid } = HL;
  const ease = bezier(.32, .72, 0, 1), inout = bezier(.65, 0, .35, 1);
  const hu = () => document.documentElement.lang === 'hu';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* how the clay looks at each stage: grey wet clay, pale bisque, raw (chalky) glaze, fired glaze */
  function look(stage, colors) {
    const s = String(stage || '');
    if (/^(Idea|Formed|Trimmed|Wet|Leather|Bone)/i.test(s)) return { clay: 'var(--pk-green)', clayIn: 'var(--pk-green-in)', layers: [] };
    if (/bisq/i.test(s)) return { layers: [] };
    const layers = (colors || []).filter(Boolean).map((c) => ({ color: c }));
    if (/^Glazed$/i.test(s)) return { layers: layers.map((l) => ({ color: 'color-mix(in oklab, ' + l.color + ' 32%, #f3ede6)' })), bandOpacity: 0.95 };
    return { layers };
  }
  const svgIn = (el, h = 320) => { el.setAttribute('data-hairline', 'pot'); return mk('svg', { viewBox: '0 0 400 ' + h, 'aria-hidden': 'true' }, el); };
  const data = (el) => { try { return JSON.parse(el.getAttribute('data-pk') || '{}'); } catch (e) { return {}; } };

  /* ---------- a piece's pot ---------- */
  function mountPot(el) {
    const d = data(el);
    // a test tile is drawn as a tile, not a pot
    if (/test tile/i.test(d.f || '')) return mountTile(el, { l: (look(d.s, d.l).layers || []).map((l) => ({ c: l.color, n: 1 })), still: d.drag !== 1 });
    const prof = PK.profileFor(d.f), H = PK.heightOf(prof), R = PK.widthOf(prof);
    const svg = svgIn(el), g = mk('g', {}, svg);
    const k0 = PK.viewFor(d.f), k = spring(k0), az = spring(45);
    const lk = look(d.s, d.l), extra = { handle: PK.handleFor(d.f), knob: PK.knobFor(d.f) };
    const sc = Math.min(62 / R, 118 / H);
    let last = '';
    const draw = () => {
      const key = k.x.toFixed(3) + az.x.toFixed(2); if (key === last) return; last = key;
      const C = Cam(az.x, k.x, 2.1);
      fit(C, [[-R * sc, -R * sc, 0], [R * sc, R * sc, 0], [-R * sc, R * sc, 0], [R * sc, -R * sc, 0], [0, 0, H * sc], [-R * sc, -R * sc, H * sc]], 200, 168);
      PK.drawPot(g, proj(C), prof, { scale: sc, ...lk, ...extra });
    };
    draw();
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', (d.f || (hu() ? 'Darab' : 'Piece')) + (lk.layers.length ? (hu() ? ', mázzal' : ', glazed') : ''));
    if (d.drag !== 1) return () => {};
    const B = register(el, (dt) => { const a = stepS(k, dt), b = stepS(az, dt); draw(); return a || b; });
    let drag = null;
    const down = (e) => { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); };
    const move = (e) => { if (!drag) return; k.t = clamp(k0 - (e.clientY - drag.y) / 260, 0.12, 0.95); az.t = clamp(45 + (e.clientX - drag.x) / 3, 10, 80); B.wake(); };
    const up = () => { drag = null; k.t = k0; az.t = 45; B.wake(); };
    el.style.touchAction = 'none'; el.style.cursor = 'grab';
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => B.unregister();
  }

  /* ---------- the shrinkage pot: drag across to walk the measured heights ---------- */
  function mountShrink(el) {
    const d = data(el), L = (d.m || []).filter((x) => x && x.h > 0);
    if (L.length < 2) return () => {};
    const prof = PK.profileFor(d.f), H = PK.heightOf(prof), WET = L[0].h, MAX = L.length - 1;
    const wrap = document.createElement('div'); wrap.className = 'pk-stage'; el.append(wrap);
    const svg = svgIn(wrap);
    const read = document.createElement('div'); read.className = 'pk-read';
    read.innerHTML = '<b></b><span></span>'; el.append(read);
    // fit the wet pot to the frame; heights are drawn to scale against it
    const unit = 150 / Math.max(WET, 1), R = PK.widthOf(prof) * (WET * unit / H);
    const C = Cam(45, 0.38, 1);
    fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, WET * unit]], 182, 166);
    const P = proj(C), gG = mk('g', {}, svg), gP = mk('g', {}, svg), gR = mk('g', {}, svg);
    mk('path', { d: PK.pot(P, prof, { scale: WET * unit / H }).sil, class: 'nf pk-dash' }, gG);
    const rx = R + 18, ry = -(R + 18), b0 = P(rx, ry, 0), b1 = P(rx, ry, WET * unit);
    mk('path', { d: `M${b0[0]},${b0[1]} L${b1[0]},${b1[1]}`, class: 'nf lo' }, gR);
    const step = WET > 30 ? 5 : 1;
    for (let z = 0; z <= WET + 1e-6; z += step) { const p = P(rx, ry, z * unit); mk('path', { d: `M${p[0]},${p[1]} h${Math.round(z / step) % 5 ? 5 : 10}`, class: 'nf lo' }, gR); }
    mk('path', { d: `M${b1[0] - 8},${b1[1]} h18`, class: 'nf pk-dash' }, gR);
    const mark = mk('path', { class: 'nf hi' }, gR);
    const pos = spring(MAX);
    const hAt = (x) => { const i = Math.floor(clamp(x, 0, MAX - 1e-3)), f = clamp(x, 0, MAX) - i; return L[i].h + (L[Math.min(MAX, i + 1)].h - L[i].h) * f; };
    let last = '';
    const draw = () => {
      const x = pos.x, key = x.toFixed(3); if (key === last) return; last = key;
      const i = Math.round(clamp(x, 0, MAX)), h = hAt(x);
      PK.drawPot(gP, P, prof, { scale: h * unit / H, ...look(L[i].s, d.l), handle: PK.handleFor(d.f), knob: PK.knobFor(d.f) });
      const m = P(rx, ry, h * unit); mark.setAttribute('d', `M${m[0] - 8},${m[1]} h18`);
      const pct = (1 - h / WET) * 100;
      read.firstChild.textContent = L[i].s;
      read.lastChild.textContent = (d.u ? (Math.round(h * 10) / 10) + ' ' + d.u + ' · ' : '') + (pct < 0.05 ? '0' : '−' + pct.toFixed(1)) + ' %';
    };
    const B = register(wrap, (dt) => { const m = stepS(pos, dt); draw(); return m; });
    draw();
    const toX = (e) => { const r = wrap.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * MAX; };
    let drag = false;
    wrap.style.touchAction = 'pan-y'; wrap.style.cursor = 'ew-resize';
    wrap.addEventListener('pointerdown', (e) => { drag = true; wrap.setPointerCapture(e.pointerId); pos.t = toX(e); B.wake(); });
    wrap.addEventListener('pointermove', (e) => { if (drag) { pos.t = toX(e); B.wake(); } });
    const up = () => { if (drag) { drag = false; pos.t = Math.round(pos.t); B.wake(); } };
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
    return () => B.unregister();
  }

  /* ---------- the year on shelves ---------- */
  function mountShelves(el) {
    const d = data(el), pieces = d.p || [], MONTHS = d.mn || [];
    const VH = 420, svg = svgIn(el, VH); el.style.aspectRatio = '400 / ' + VH;
    const BW = 100, D = 44, LH = 62, T = 3.5, POST = 4.5, LEVELS = 4, BAYS = 3, W = BW * BAYS;
    const C = Cam(28, 0.3, 1.18);
    fit(C, [[0, 0, 0], [W, D, 0], [0, D, 0], [W, 0, 0], [0, 0, LH * LEVELS + T], [W, D, LH * LEVELS + T]], 200, 206);
    const P = proj(C), front = facing(C);
    const gBack = mk('g', {}, svg), gMid = mk('g', {}, svg), gFront = mk('g', {}, svg);
    const post = (g, x, y) => { const [r, i] = rings(x - POST / 2, y - POST / 2, x + POST / 2, y + POST / 2, 1.2, 0.6); put(solid(g), prism(P, front, r, i, 0, LH * LEVELS + T)); };
    for (let b = 0; b <= BAYS; b++) post(gBack, b * BW, 0);
    const pots = [];
    for (let lv = 0; lv < LEVELS; lv++) {
      const z = lv * LH, g = mk('g', {}, gMid);
      const [r, i] = rings(-3, -2, W + 3, D + 2, 2, 0.9);
      put(solid(g), prism(P, front, r, i, z, z + T));
      for (let b = 0; b < BAYS; b++) {
        const m = (LEVELS - 1 - lv) * BAYS + b, list = pieces.filter((p) => p.m === m);
        const lp = P(b * BW + BW / 2, D + 2, z + T * 0.2);
        const txt = mk('text', { x: lp[0], y: lp[1] + 12, class: 'pk-mlbl', 'text-anchor': 'middle' }, g);
        txt.textContent = MONTHS[m] || '';
        const show = list.slice(0, 6), n = show.length, gap = (BW - 16) / Math.max(1, n);
        show.forEach((p, k) => {
          const prof = PK.profileFor(p.f), H = PK.heightOf(prof), R = PK.widthOf(prof);
          const sc = Math.min(16 / R, 48 / H, n > 3 ? 0.56 : 0.78);
          pots.push({ p, prof, sc, cx: b * BW + 8 + gap * (k + 0.5), cy: D * 0.5 + (k % 2 ? 4 : -4), z: z + T, g: mk('g', {}, g), lift: tween(0), last: '' });
        });
      }
    }
    for (let b = 0; b <= BAYS; b++) post(gFront, b * BW, D);
    const drawPot = (q, now) => {
      const l = tval(q.lift, now), key = l.toFixed(2); if (key === q.last) return; q.last = key;
      PK.drawPot(q.g, P, q.prof, { cx: q.cx, cy: q.cy, z0: q.z + l, scale: q.sc, ...look(q.p.s, q.p.l), handle: PK.handleFor(q.p.f) });
    };
    const B = register(el, (_dt, now) => { let mv = false; pots.forEach((q) => { drawPot(q, now); if (!tdone(q.lift, now)) mv = true; }); return mv; });
    pots.forEach((q) => drawPot(q, performance.now()));
    const rest = pots.map((q) => P(q.cx, q.cy, q.z + PK.heightOf(q.prof) * q.sc * 0.5));
    const read = el.parentElement && el.parentElement.querySelector('.pk-read');
    const hit = (x, y) => { let best = -1, bd = 22; rest.forEach((r, i) => { const dd = Math.hypot(r[0] - x, (r[1] - y) * 0.8); if (dd < bd) { bd = dd; best = i; } }); return best; };
    const pt = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * VH]; };
    let act = -1;
    const setActive = (a) => {
      if (a === act) return;
      const now = performance.now();
      if (act >= 0) { tset(pots[act].lift, 0, now, 0); pots[act].g.__n.sil.classList.remove('hi'); }
      act = a;
      if (a >= 0) { tset(pots[a].lift, 9, now, 0); pots[a].g.__n.sil.classList.add('hi'); }
      if (read) { read.firstChild.textContent = a >= 0 ? pots[a].p.t : ''; read.lastChild.textContent = a >= 0 ? (MONTHS[pots[a].p.m] || '') + ' · ' + (pots[a].p.st || '') : (hu() ? 'Koppints egy edényre' : 'Tap a pot to open its piece'); }
      el.style.cursor = a >= 0 ? 'pointer' : '';
      B.wake();
    };
    el.addEventListener('pointermove', (e) => setActive(hit(...pt(e))));
    el.addEventListener('pointerleave', () => setActive(-1));
    el.addEventListener('click', (e) => { const a = hit(...pt(e)); if (a >= 0 && window.plOpenPiece) window.plOpenPiece(pots[a].p.id); });
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', hu() ? 'Polcok hónaponként, minden darab egy edény' : 'A shelf for each month, a pot for each piece');
    return () => B.unregister();
  }

  /* ---------- the test tile ---------- */
  function mountTile(el, given) {
    const d = given || data(el), LAYERS = (d.l || []).filter((l) => l && l.c);
    if (!LAYERS.length && !given) return () => {};
    const svg = svgIn(el);
    const W = 62, TH = 96, RR = 14, T = 4.5, COAT = 1.5, HOLE = [0, TH - 16, 5];
    const outline = [[-W / 2, 0], [W / 2, 0]];
    for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; outline.push([W / 2 - RR + RR * Math.cos(a), TH - RR + RR * Math.sin(a)]); }
    for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + k / 8 * Math.PI / 2; outline.push([-W / 2 + RR + RR * Math.cos(a), TH - RR + RR * Math.sin(a)]); }
    const above = (pg, zb) => { const out = []; for (let i = 0; i < pg.length; i++) { const a = pg[i], b = pg[(i + 1) % pg.length], ia = a[1] >= zb, ib = b[1] >= zb; if (ia) out.push(a); if (ia !== ib) { const t = (zb - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, zb]); } } return out; };
    const hole = Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; return [HOLE[0] + HOLE[2] * Math.cos(a), HOLE[1] + HOLE[2] * Math.sin(a)]; });
    const C = Cam(45, 0.34, 2.05);
    fit(C, [[-W / 2, -W / 2, 0], [W / 2, W / 2, 0], [-W / 2, W / 2, 0], [W / 2, -W / 2, 0], [0, 0, TH]], 200, 168);
    const P = proj(C);
    const foot = rings(-20, -14, 20, 14, 4, 1.2);
    put(solid(mk('g', {}, svg)), prism(P, facing(C), foot[0], foot[1], -6, 0));
    const g = mk('g', {}, svg), sil = mk('path', { class: 'sil' }, g), faces = mk('g', {}, g), holeEl = mk('path', { class: 'lo pk-hole' }, g);
    // one face per layer (plus the bare clay); a layer linked to a studio glaze with a photo (l.p)
    // shows that photo, clipped to its face and squeezed as the tile turns; the colour stays under it
    const defs = mk('defs', {}, svg), uid = 'pkt' + Math.random().toString(36).slice(2, 7), facePaths = [], pics = [];
    for (let i = 0; i <= LAYERS.length; i++) {
      facePaths.push(mk('path', {}, faces));
      const l = LAYERS[i - 1];
      if (l && l.p) {
        const id = uid + i, clip = mk('path', {}, mk('clipPath', { id }, defs));
        const img = mk('image', { href: l.p, preserveAspectRatio: 'none', 'clip-path': 'url(#' + id + ')', class: 'pk-photo' }, faces);
        pics[i] = { clip, img };
      }
    }
    const depth = (i) => 0.8 - i * (0.36 / Math.max(1, LAYERS.length - 1 || 1));
    const phi = spring(-26);
    let last = '';
    const draw = () => {
      const f = phi.x, key = f.toFixed(2); if (key === last) return; last = key;
      const c = Math.cos(f * Math.PI / 180), s = Math.sin(f * Math.PI / 180);
      const at = (u, y, z) => P(u * c - y * s, u * s + y * c, z);
      const side = (c - s) >= 0 ? 1 : -1;
      const total = LAYERS.reduce((a, l) => a + (l.n || 1) * COAT, 0);
      sil.setAttribute('d', poly(hull([...outline.map(([u, z]) => at(u, T / 2 + total, z)), ...outline.map(([u, z]) => at(u, -T / 2 - total, z))])));
      const list = [{ pg: outline, y: T / 2, fill: 'var(--pk-clay)', cls: 'sil' }];
      let cum = T / 2;
      LAYERS.forEach((l, i) => { cum += (l.n || 1) * COAT; list.push({ pg: above(outline, TH * (1 - depth(i))), y: cum, fill: l.c, cls: 'lo' }); });
      list.forEach((it, i) => {
        const pts = it.pg.map(([u, z]) => at(u, side * it.y, z)), d = poly(pts), p = facePaths[i];
        p.setAttribute('d', d); p.setAttribute('class', it.cls); p.style.fill = it.fill;
        const pic = pics[i]; if (!pic) return;
        pic.clip.setAttribute('d', d);
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
        pic.img.setAttribute('x', x0); pic.img.setAttribute('y', y0);
        pic.img.setAttribute('width', Math.max(0.1, Math.max(...xs) - x0)); pic.img.setAttribute('height', Math.max(0.1, Math.max(...ys) - y0));
      });
      holeEl.setAttribute('d', poly(hole.map(([u, z]) => at(u, side * cum, z))));
    };
    const B = register(el, (dt) => { const m = stepS(phi, dt); draw(); return m; });
    draw();
    if (d.still) return () => B.unregister();
    let drag = null;
    el.style.touchAction = 'pan-y'; el.style.cursor = 'grab';
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, p: phi.t }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (drag) { phi.t = clamp(drag.p + (e.clientX - drag.x) * 0.6, -150, 150); B.wake(); } });
    const up = () => { drag = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const tilt = (e) => { if (drag || e.gamma == null || !el.isConnected) return; phi.t = clamp(-26 + e.gamma * 2.2, -150, 150); B.wake(); };
    let tiltOn = false;
    const enable = () => { if (tiltOn) return; tiltOn = true; addEventListener('deviceorientation', tilt); };
    if (typeof DeviceOrientationEvent !== 'undefined') {
      if (DeviceOrientationEvent.requestPermission) el.addEventListener('click', () => DeviceOrientationEvent.requestPermission().then((r) => { if (r === 'granted') enable(); }).catch(() => {}), { once: true });
      else enable();
    }
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', (hu() ? 'Tesztlap: ' : 'Test tile: ') + LAYERS.map((l) => l.t || '').filter(Boolean).join(', '));
    return () => { B.unregister(); removeEventListener('deviceorientation', tilt); };
  }

  /* ---------- the firing ---------- */
  let firing = null;
  function fire(piece, from, to) {
    const kind = /bisq/i.test(to) ? 'bisque' : 'glaze';
    if (reduced() || firing) return;
    const ov = document.createElement('div'); ov.className = 'pk-fire'; ov.setAttribute('role', 'status');
    ov.innerHTML = '<div class="pk-fire-card"><div class="pk-fire-stage"></div><div class="pk-read"><b></b><span></span></div></div>';
    document.body.append(ov);
    const st = ov.querySelector('.pk-fire-stage'), readB = ov.querySelector('.pk-read b'), readS = ov.querySelector('.pk-read span');
    readB.textContent = kind === 'bisque' ? (hu() ? 'Zsengeégetés' : 'Bisque firing') : (hu() ? 'Mázégetés' : 'Glaze firing');
    const svg = svgIn(st);
    const KR = 52, KH = 66, LEG = 12, LID = 7;
    const C = Cam(45, 0.5, 1.42);
    fit(C, [[-KR, -KR, -LEG], [KR, KR, -LEG], [-KR, KR, -LEG], [KR, -KR, -LEG], [0, 0, KH + 96], [-KR, -KR, KH + 2 * KR]], 186, 162);
    const P = proj(C);
    const gLegs = mk('g', {}, svg), gBody = mk('g', {}, svg), gLid = mk('g', {}, svg), gPot = mk('g', {}, svg), gFront = mk('g', {}, svg);
    for (const a of [0.25, 0.92, 1.58]) { const t = a * Math.PI * 1.27 + 0.6, x = Math.cos(t) * KR * 0.8, y = Math.sin(t) * KR * 0.8; mk('path', { d: poly(hull([...PK.ring(P, x, y, -LEG, 3.4).all, ...PK.ring(P, x, y, 0, 3.4).all])), class: 'sil' }, gLegs); }
    const bot = PK.ring(P, 0, 0, 0, KR), top = PK.ring(P, 0, 0, KH, KR);
    mk('path', { d: poly(hull([...bot.all, ...top.all])), class: 'sil' }, gBody);
    for (const z of [KH * 0.32, KH * 0.7]) mk('path', { d: open(PK.ring(P, 0, 0, z, KR).near), class: 'nf lo' }, gBody);
    const inner = PK.ring(P, 0, 0, KH, KR - 5);
    mk('path', { d: poly([...top.far, ...top.near.slice().reverse()]) }, gBody);
    mk('path', { d: poly([...inner.far, ...inner.near.slice().reverse()]), class: 'lo pk-brick' }, gBody);
    const defs = mk('defs', {}, svg), cid = 'pkabove' + Math.random().toString(36).slice(2, 7), cp = mk('clipPath', { id: cid }, defs);
    const rn = inner.near;
    mk('path', { d: poly([...rn, [rn[rn.length - 1][0], -50], [rn[0][0], -50]]) }, cp);
    gPot.setAttribute('clip-path', 'url(#' + cid + ')');
    const fx = KR * Math.SQRT1_2, [sx, sy] = P(fx + 0.5, fx + 0.5, KH * 0.5);
    const glow = mk('circle', { r: 9, cx: sx, cy: sy, class: 'fo pk-glow' }, gFront);
    const spy = mk('circle', { r: 4.2, cx: sx, cy: sy, class: 'sil' }, gFront);
    const cb = (u, v) => P(KR * 0.92 + u * Math.cos(0.35) * 0.6, KR * 0.2 - u * Math.sin(0.35) * 0.6, KH * 0.62 + v * 0.8);
    mk('path', { d: poly([[0, 0], [16, 0], [16, 22], [0, 22]].map(([u, v]) => cb(u, v))), class: 'sil' }, gFront);
    mk('path', { d: poly([[3, 12], [13, 12], [13, 18], [3, 18]].map(([u, v]) => cb(u, v))), class: 'lo' }, gFront);
    const CX0 = 268, CY0 = 70, CW = 112, CHh = 56;
    const curveG = mk('g', {}, svg);
    mk('path', { d: `M${CX0},${CY0} V${CY0 + CHh} H${CX0 + CW}`, class: 'nf lo' }, curveG);
    const curve = mk('path', { class: 'nf hi pk-curve' }, curveG);
    const U = [Math.SQRT1_2, Math.SQRT1_2], V = [Math.SQRT1_2, -Math.SQRT1_2], HINGE = [-U[0] * KR, -U[1] * KR, KH];
    const lidPath = mk('path', { class: 'sil' }, gLid), lidTop = mk('path', { class: 'nf lo' }, gLid), knob = mk('path', { class: 'sil' }, gLid);
    const lidPts = (th, z0, r) => { const out = [], c0 = Math.cos(th), s0 = Math.sin(th); for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, x = r * Math.cos(t), y = r * Math.sin(t), a = (x - HINGE[0]) * U[0] + (y - HINGE[1]) * U[1], b = x * V[0] + y * V[1], a2 = a * c0 - z0 * s0, c2 = a * s0 + z0 * c0; out.push(P(HINGE[0] + a2 * U[0] + b * V[0], HINGE[1] + a2 * U[1] + b * V[1], HINGE[2] + c2)); } return out; };
    const drawLid = (th) => { lidPath.setAttribute('d', poly(hull([...lidPts(th, 0, KR + 1.5), ...lidPts(th, LID, KR + 1.5)]))); lidTop.setAttribute('d', poly(lidPts(th, LID, KR - 4))); knob.setAttribute('d', poly(hull([...lidPts(th, LID + 4, 6), ...lidPts(th, LID, 6)]))); if (th > 1.0) gBody.after(gLid); else gPot.after(gLid); };
    const prof = PK.profileFor(piece.f), H = PK.heightOf(prof), R = PK.widthOf(prof);
    const SC = Math.min(30 / R, 46 / H);
    const before = look(from, piece.l), after = look(to, piece.l), extra = { handle: PK.handleFor(piece.f), knob: PK.knobFor(piece.f) };
    const peak = kind === 'bisque' ? 1000 : 1240;
    const T = { open: 380, lower: 520, close: 320, fire: 1500, open2: 320, rise: 520, close2: 300 };
    const total = Object.values(T).reduce((a, b) => a + b, 0), ABOVE = KH + 34, INSIDE = 6;
    const heatAt = (x) => x < 0.5 ? x / 0.5 : x < 0.62 ? 1 : 1 - inout((x - 0.62) / 0.38);
    const seg = (t, a, dd) => clamp((t - a) / dd, 0, 1);
    let t0 = performance.now(), skip = false, closing = 0;
    const done = () => { if (!firing) return; firing = null; B.unregister(); ov.classList.add('out'); setTimeout(() => ov.remove(), 260); };
    const frame = (now) => {
      let t = now - t0; if (skip) { t = total; t0 = now - total; skip = false; }
      let a = 0;
      const o1 = ease(seg(t, a, T.open)); a += T.open; const lw = inout(seg(t, a, T.lower)); a += T.lower;
      const c1 = ease(seg(t, a, T.close)); a += T.close; const fr = seg(t, a, T.fire); a += T.fire;
      const o2 = ease(seg(t, a, T.open2)); a += T.open2; const rs = inout(seg(t, a, T.rise)); a += T.rise; const c2 = ease(seg(t, a, T.close2));
      drawLid((o1 - c1) * 1.95 + (o2 - c2) * 1.95);
      PK.drawPot(gPot, P, prof, { z0: fr < 1 ? lerp(ABOVE, INSIDE, lw) : lerp(INSIDE, ABOVE, rs), scale: SC * (fr >= 0.5 ? (kind === 'bisque' ? 0.97 : 0.94) : 1), ...(fr >= 0.5 ? after : before), ...extra });
      const heat = fr > 0 ? heatAt(fr) : 0;
      readS.textContent = Math.round(20 + (peak - 20) * heat).toLocaleString(hu() ? 'hu-HU' : undefined) + ' °C';
      glow.style.opacity = fr > 0 && fr < 1 ? 0.25 + 0.55 * heat : 0;
      spy.style.fill = fr > 0 && fr < 1 ? 'color-mix(in oklab, var(--acc) ' + Math.round(30 + 60 * heat) + '%, #ffd9a0)' : '';
      curveG.style.opacity = fr > 0 ? 1 : 0;
      const pts = [], n = Math.round(fr * 40);
      for (let i = 0; i <= n; i++) { const f = i / 40; pts.push([CX0 + f * CW, CY0 + CHh - heatAt(f) * CHh * 0.92]); }
      curve.setAttribute('d', pts.length > 1 ? 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' L') : '');
      if (t >= total) { if (!closing) closing = now; if (now - closing > 450) { done(); return false; } }
      return true;
    };
    firing = { ov };
    const B = register(st, (_dt, now) => frame(now));
    ov.addEventListener('click', () => { if (performance.now() - t0 < total) skip = true; else done(); });
    frame(performance.now());
  }

  /* ---------- mounting ---------- */
  const KINDS = [['.pk-pot', mountPot], ['.pk-shrink', mountShrink], ['.pk-shelves', mountShelves], ['.pk-tile', mountTile]];
  const live = [];
  function sweep() {
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].el.isConnected) { try { live[i].off(); } catch (e) {} live.splice(i, 1); }
    for (const [sel, fn] of KINDS) document.querySelectorAll(sel + ':not([data-pk-on])').forEach((el) => {
      el.setAttribute('data-pk-on', '1');
      el.querySelectorAll(':scope > svg').forEach((s) => s.remove()); // the static fallback drawing
      try { live.push({ el, off: fn(el) || (() => {}) }); } catch (e) { console.warn('pk', e); }
    });
  }
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; sweep(); }); } }).observe(document.body, { childList: true, subtree: true });
  sweep();
  window.PLArt = { fire };
})();
