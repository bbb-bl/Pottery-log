/**
 * Shelf: a ware board holding one pot at five stages, Formed to Finished. The
 * pot shrinks as it goes, the way clay does; Formed still has its heavy wet
 * base and throwing rings, Trimmed has a foot, Glazed and Finished carry the
 * line where the glaze stops above the foot. The pot under the pointer lifts
 * off the board and the others slide aside to make room, staggered outwards.
 * The read-out names the stage. The slider is the lift.
 *
 * The pattern: one of many. Tweens, a stagger by distance, a hit test on the
 * pots' resting centres along the row, identity carried by the pot's form.
 */
const {
  Cam, clamp, fit, open, poly, proj, rrect, rings, prism, facing, put, solid,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const STAGES = ["formed", "trimmed", "bisqued", "glazed", "finished"];
const SHRINK = [1, 0.98, 0.92, 0.92, 0.87];
// the thrown form as [height, radius] from foot to rim; Formed has no foot yet
const FORM = [[0, 7.5], [2.2, 7.5], [2.8, 9.6], [9, 13.2], [15, 14], [23, 12], [28, 8], [31, 6.2], [34.5, 7.2]];
const WET = [[0, 11.4], [4, 12.4], [9, 13.6], [15, 14.2], [23, 12.2], [28, 8.2], [31, 6.4], [34.5, 7.4]];
// rest places along the board: not a regular row (rule 05)
const XS = [0, 41, 80, 119, 156], YS = [3, -4, 4, -3, 1];
const GAP = 9, STAG = 45, A = 40;
const BX0 = -24, BX1 = 180, BY0 = -19, BY1 = 19, BT = 4;

/** A level ring of the pot at world centre (cx, cy), height z, radius r: its projected points. */
const ring = (P, cx, cy, z, r) => {
  const pts = [];
  for (let k = 0; k < A; k++) { const t = (k / A) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), cy + r * Math.sin(t), z)); }
  return pts;
};
/** The ring split at its left and right extremes into its far arc and its near arc, each left to right. */
function arcs(pts) {
  let iL = 0, iR = 0;
  pts.forEach((p, k) => { if (p[0] < pts[iL][0]) iL = k; if (p[0] > pts[iR][0]) iR = k; });
  const walk = (a, b) => { const out = []; for (let k = a; ; k = (k + 1) % pts.length) { out.push(pts[k]); if (k === b) break; } return out; };
  const one = walk(iL, iR), two = walk(iR, iL).reverse();
  const mean = (q) => q.reduce((s, p) => s + p[1], 0) / q.length;
  return mean(one) < mean(two) ? { far: one, near: two, L: pts[iL], R: pts[iR] } : { far: two, near: one, L: pts[iL], R: pts[iR] };
}

/** Pot i's paths at centre (cx, cy), lifted by z0. */
function pot(P, i, cx, cy, z0) {
  const s = SHRINK[i], prof = (i === 0 ? WET : FORM).map(([z, r]) => [z * s + z0, r * s]);
  const rs = prof.map(([z, r]) => arcs(ring(P, cx, cy, z, r)));
  const foot = rs[0], top = rs[rs.length - 1], zt = prof[prof.length - 1][0], rt = prof[prof.length - 1][1];
  const outline = [...foot.near, ...rs.slice(1).map((a) => a.R), ...top.far.slice().reverse(), ...rs.slice(1, -1).reverse().map((a) => a.L)];
  const lip = arcs(ring(P, cx, cy, zt, rt - 1.3));
  const marks = [];
  if (i === 0) for (const z of [10, 18]) marks.push(open(arcs(ring(P, cx, cy, z * s + z0, (z < 14 ? 13.9 : 13.6) * s)).near));
  const glaze = i >= 3 ? open(arcs(ring(P, cx, cy, 5.2 * s + z0, 11.6 * s)).near) : "";
  return { sil: poly(outline), mouth: poly([...lip.far, ...lip.near.slice().reverse()]), marks: marks.join(""), glaze };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;

  const C = Cam(45, 0.5, 1.72);
  fit(C, [[BX0, BY0, -BT - 16], [BX1, BY1, -BT - 16], [BX0, BY1, -BT - 16], [BX1, BY0, 36 + 28], [XS[0], 0, 36 + 28]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // two bearers under the board, then the board itself (back to front)
  for (const x of [BX0 + 14, BX1 - 22]) {
    const [r, inr] = rings(x, BY0 + 3, x + 8, BY1 - 3, 2, 1);
    put(solid(g), prism(P, front, r, inr, -BT - 16, -BT));
  }
  const [br, bin] = rings(BX0, BY0, BX1, BY1, 4, 1.6);
  put(solid(g), prism(P, front, br, bin, -BT, 0));

  const pots = STAGES.map((_, i) => {
    const grp = mk("g", {}, g);
    const print = mk("path", { class: "dash nf" }, grp), sil = mk("path", { class: "sil" }, grp), mouth = mk("path", { class: "lo" }, grp);
    const marks = mk("path", { class: "nf lo" }, grp), glaze = mk("path", { class: "nf" }, grp);
    return { print, sil, mouth, marks, glaze, dx: tween(0), z: tween(0), last: "" };
  });
  // the rest mark: the finished pot's glaze line, where the eye starts
  pots[4].glaze.classList.add("hi");

  function draw(i, dx, z) {
    const pt = pots[i], key = dx.toFixed(2) + "," + z.toFixed(2);
    if (key === pt.last) return;
    pt.last = key;
    const q = pot(P, i, XS[i] + dx, YS[i], z);
    pt.sil.setAttribute("d", q.sil); pt.mouth.setAttribute("d", q.mouth);
    pt.marks.setAttribute("d", q.marks); pt.glaze.setAttribute("d", q.glaze);
    // where it stood: a dashed footprint on the board, only while it is off it
    const f = SHRINK[i] * (i === 0 ? WET[0][1] : FORM[0][1]);
    pt.print.setAttribute("d", z > 0.5 ? poly(ring(P, XS[i] + dx, YS[i], 0, f)) : "");
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    pots.forEach((pt, i) => { draw(i, tval(pt.dx, now), tval(pt.z, now)); if (!tdone(pt.dx, now) || !tdone(pt.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // hit: the pot whose RESTING centre is nearest the pointer's screen x, within the board's reach (rule 01)
  const cxs = XS.map((x, i) => P(x, YS[i], 14)[0]), half = (cxs[1] - cxs[0]) * 0.75;
  const top = P(BX0, BY0, 70)[1], bottom = P(BX1, BY1, -BT - 16)[1];
  function hit([x, y]) {
    if (y < top || y > bottom) return -1;
    let best = -1, bd = Infinity;
    cxs.forEach((c, i) => { const d = Math.abs(x - c); if (d < bd) { bd = d; best = i; } });
    return bd <= half ? best : -1;
  }

  let act = -1;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pots.forEach((pt, i) => {
      const delay = Math.abs(i - from) * STAG;
      tset(pt.dx, a < 0 || i === a ? 0 : i < a ? -GAP : GAP, now, delay);
      tset(pt.z, i === a ? clamp(lift, 0, 30) : 0, now, delay);
      pt.sil.classList.toggle("hi", i === a);
    });
    pots[4].glaze.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : STAGES[a];
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { lift = v; if (act >= 0) { pots[act].z = tween(tval(pots[act].z, performance.now())); tset(pots[act].z, clamp(v, 0, 30), performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shelf",
  means: "One pot on a ware board at five stages, shrinking as it goes: the one under the pointer lifts and the others make room.",
  rules: [1, 2, 5, 10],
  range: [6, 16, 28],
  tour: [[110, 150], [200, 140], [290, 130], null],
  mount,
});
