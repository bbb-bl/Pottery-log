/* potkit: line-drawn pots for Pottery Log, on the Hairline kernel's camera (HL).
 * A pot is a body of revolution from a profile, [height, radius] pairs from foot to rim.
 * Glaze layers are dipped bands: layer 1 goes on first and deepest, each later layer
 * stops a little higher, so every layer shows as a band in its own colour.
 * Everything is world units; one unit is about a millimetre at S 1. */
(() => {
  const { Cam, fit, proj, poly, open } = HL;

  // forms the app knows, as profiles; handles and lids are extras on top
  const F = {
    bowl: [[0, 14], [3, 14], [4, 18], [10, 28], [18, 35], [24, 38], [25.5, 37.4]],
    plate: [[0, 22], [2, 22], [2.6, 30], [5, 44], [7, 50], [7.8, 49.4]],
    platter: [[0, 26], [2, 26], [2.6, 36], [5, 52], [7, 58], [7.8, 57.4]],
    vase: [[0, 13], [3, 13], [4, 16], [16, 21], [30, 22], [46, 16], [58, 9], [66, 7.5], [72, 9]],
    jar: [[0, 18], [3, 18], [4, 23], [12, 30], [24, 32], [34, 28], [39, 20], [41, 17], [44, 17.6]],
    moonjar: [[0, 14], [3, 14], [5, 22], [14, 34], [26, 38], [38, 34], [47, 22], [50, 14], [53, 15]],
    urn: [[0, 18], [6, 16], [9, 22], [20, 32], [32, 34], [44, 27], [50, 18], [54, 20], [57, 21]],
    mug: [[0, 15], [2, 15], [3, 17], [20, 18], [36, 18.5], [37.5, 18]],
    cup: [[0, 11], [2, 11], [3, 15], [12, 22], [22, 26], [24, 25.6]],
    teacup: [[0, 10], [2, 10], [3, 14], [10, 22], [18, 27], [19.5, 26.6]],
    coffeecup: [[0, 12], [2, 12], [3, 14], [14, 17], [26, 18], [27.5, 17.6]],
    planter: [[0, 20], [3, 20], [4, 21], [30, 28], [34, 30], [36, 29.4]],
    testtile: null, // drawn by the tile figure, not as a pot
  };
  const KEY = { 'Bowl': 'bowl', 'Plate': 'plate', 'Platter': 'platter', 'Vase': 'vase', 'Jar': 'jar', 'Moon jar': 'moonjar', 'Urn': 'urn', 'Mug': 'mug', 'Cup': 'cup', 'Tea cup': 'teacup', 'Coffee cup': 'coffeecup', 'Planter': 'planter', 'Teapot': 'jar' };
  const KNOB = { jar: true };
  const VIEW = { plate: 0.66, platter: 0.66, bowl: 0.52, teacup: 0.5, cup: 0.5 };
  const HANDLE = { mug: [8, 30], cup: [8, 20], teacup: [6, 16], coffeecup: [8, 22] };
  const profileFor = (form) => F[KEY[form] || 'vase'] || F.vase;
  const handleFor = (form) => HANDLE[KEY[form]] || null;
  const knobFor = (form) => !!KNOB[KEY[form]], viewFor = (form) => VIEW[KEY[form]] || 0.42;
  const heightOf = (prof) => prof[prof.length - 1][0];
  const widthOf = (prof) => Math.max(...prof.map((p) => p[1]));

  /** radius of the profile at height z (linear between points) */
  function rAt(prof, z) {
    // Catmull-Rom through the profile points, so walls curve instead of bending at each point
    for (let i = 1; i < prof.length; i++) {
      const [z0, r0] = prof[i - 1], [z1, r1] = prof[i];
      if (z <= z1) {
        const t = Math.max(0, Math.min(1, (z - z0) / Math.max(1e-6, z1 - z0)));
        const rm = (prof[i - 2] || prof[i - 1])[1], rp = (prof[i + 1] || prof[i])[1];
        const t2 = t * t, t3 = t2 * t;
        return 0.5 * ((2 * r0) + (-rm + r1) * t + (2 * rm - 5 * r0 + 4 * r1 - rp) * t2 + (-rm + 3 * r0 - 3 * r1 + rp) * t3);
      }
    }
    return prof[prof.length - 1][1];
  }
  const A = 48;
  /** a level ring at (cx, cy, z) of radius r, split at its screen extremes into far and near arcs, each left to right */
  function ring(P, cx, cy, z, r) {
    const pts = [];
    for (let k = 0; k < A; k++) { const t = (k / A) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), cy + r * Math.sin(t), z)); }
    let iL = 0, iR = 0;
    pts.forEach((p, k) => { if (p[0] < pts[iL][0]) iL = k; if (p[0] > pts[iR][0]) iR = k; });
    const walk = (a, b) => { const out = []; for (let k = a; ; k = (k + 1) % A) { out.push(pts[k]); if (k === b) break; } return out; };
    const one = walk(iL, iR), two = walk(iR, iL).reverse();
    const mean = (q) => q.reduce((s, p) => s + p[1], 0) / q.length;
    const [far, near] = mean(one) < mean(two) ? [one, two] : [two, one];
    return { far, near, L: pts[iL], R: pts[iR], all: pts };
  }
  /** resample a profile into n levels between z0 and z1, for smooth outlines and band edges */
  function levels(prof, za, zb, n) { const out = []; for (let i = 0; i <= n; i++) { const z = za + (zb - za) * (i / n); out.push([z, rAt(prof, z)]); } return out; }

  /** The paths of one pot. o: { cx, cy, z0, scale, layers: [{color, coats}], glazeTo (0..1 of height), squash } */
  function pot(P, prof, o = {}) {
    const cx = o.cx || 0, cy = o.cy || 0, z0 = o.z0 || 0, s = o.scale || 1;
    const H = heightOf(prof);
    const lv = levels(prof, 0, H, 28).map(([z, r]) => [z * s + z0, r * s]);
    const rs = lv.map(([z, r]) => ring(P, cx, cy, z, r));
    const foot = rs[0], top = rs[rs.length - 1];
    const sil = poly([...foot.near, ...rs.slice(1).map((a) => a.R), ...top.far.slice().reverse(), ...rs.slice(1, -1).reverse().map((a) => a.L)]);
    const [zt, rt] = lv[lv.length - 1];
    const lip = ring(P, cx, cy, zt, Math.max(1, rt - 1.6 * s));
    const mouth = poly([...lip.far, ...lip.near.slice().reverse()]);
    // the inside wall seen through the mouth: the far half of the inner rim dropped a little
    const inner = open(ring(P, cx, cy, zt - Math.min(6, H * 0.12) * s, Math.max(1, rt - 2.4 * s)).far);
    // glaze bands: layer i dipped from the rim down to its own depth
    const L = o.layers || [];
    const glazeTo = o.glazeTo == null ? 0.82 : o.glazeTo; // the first layer covers this share of the height, from the rim
    const bands = L.map((l, i) => {
      const depth = glazeTo - i * (glazeTo * 0.5 / Math.max(1, L.length)); // later layers stop higher
      const zb = H * (1 - depth), za = H;
      const bl = levels(prof, zb, za, 14).map(([z, r]) => [z * s + z0, r * s]);
      const br = bl.map(([z, r]) => ring(P, cx, cy, z, r));
      const d = poly([...br[0].near, ...br.slice(1).map((a) => a.R), ...br[br.length - 1].far.slice().reverse(), ...br.slice(1, -1).reverse().map((a) => a.L)]);
      return { d, line: open(br[0].near), color: l.color };
    });
    // a handle: an open loop on the right side, from z a to z b
    let handle = '';
    if (o.handle) {
      const [ha, hb] = o.handle, pts = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16, z = ha + (hb - ha) * t, bulge = Math.sin(Math.PI * t) * (H * 0.22);
        const rr = (rAt(prof, z) + bulge) * s * Math.SQRT1_2; pts.push(P(cx + rr, cy - rr, z * s + z0));
      }
      handle = open(pts);
    }
    let knob = '';
    if (o.knob) { const kr = ring(P, cx, cy, zt + 3 * s, 3.2 * s); knob = poly([...kr.far, ...kr.near.slice().reverse()]); }
    return { sil, mouth, inner, bands, handle, knob, footNear: open(foot.near), top: zt, width: widthOf(prof) * s };
  }

  /** Draws a pot into a group, reusing its nodes on later calls. Returns the group. */
  function drawPot(g, P, prof, o) {
    const q = pot(P, prof, o);
    if (!g.__n) {
      g.__n = {
        handleBack: HL.mk('path', { class: 'nf sil' }, g),
        sil: HL.mk('path', { class: 'sil' }, g),
        bands: HL.mk('g', {}, g),
        mouth: HL.mk('path', { class: 'lo' }, g),
        inner: HL.mk('path', { class: 'nf lo' }, g),
        handle: HL.mk('path', { class: 'nf sil' }, g),
        knob: HL.mk('path', { class: 'sil' }, g),
      };
    }
    const n = g.__n;
    n.sil.setAttribute('d', q.sil);
    n.sil.style.fill = o.clay || 'var(--pk-clay)';
    n.mouth.setAttribute('d', q.mouth);
    // the inside is glazed with the first layer, seen through the mouth (on a plate it is most of what shows)
    const L0 = (o.layers || [])[0];
    n.mouth.style.fill = L0 ? 'color-mix(in oklab, ' + L0.color + ' 78%, var(--hl-plate))' : (o.clayIn || 'var(--pk-clay-in)');
    n.inner.setAttribute('d', q.inner);
    n.handle.setAttribute('d', q.handle); n.knob.setAttribute('d', q.knob);
    // bands: colour is the user's glaze, so it is the one fill the drawing allows
    while (n.bands.childNodes.length > q.bands.length * 2) n.bands.lastChild.remove();
    q.bands.forEach((b, i) => {
      let f = n.bands.childNodes[i * 2], l = n.bands.childNodes[i * 2 + 1];
      if (!f) { f = HL.mk('path', { class: 'fo pk-band' }, n.bands); l = HL.mk('path', { class: 'nf lo' }, n.bands); }
      f.setAttribute('d', b.d); f.style.fill = b.color; f.style.fillOpacity = o.bandOpacity == null ? 0.82 : o.bandOpacity;
      l.setAttribute('d', b.line);
    });
    return q;
  }

  /** a camera fitted to one pot in a 400 × 320 box, k = sin(elevation) */
  function camFor(prof, k = 0.5, S = 2.2, extra = 0) {
    const C = Cam(45, k, S), H = heightOf(prof) + extra, R = widthOf(prof);
    fit(C, [[-R, -R, 0], [R, R, 0], [-R, R, 0], [R, -R, 0], [0, 0, H], [-R, -R, H], [R, R, H]], 200, 166);
    return C;
  }

  window.PK = { F, KEY, profileFor, handleFor, knobFor, viewFor, heightOf, widthOf, rAt, ring, pot, drawPot, camFor, proj };
})();
