/* hairline.js — built by hairline/build-app.mjs from the Hairline kernel, hairline/shelf.js, potkit.js, art.js, topo.js and tilt.js. Don't edit by hand.
 * Hairline kernel: https://github.com/lucasmarkes/hairline, MIT © Lucas Marques. */
/* Hairline kernel, vendored from https://github.com/lucasmarkes/hairline, MIT © Lucas Marques. */
/* hairline kernel sha256:346b48bdef2cdfafd5343eba01494255cf75f9c078e6fcd1aafc62bab62980a1 */
/*
 * HL: everything a figure may call. Read this index; the code under it is the
 * package's src/core, unchanged, and a figure should not need to read it.
 *
 * Every figure is drawn in a 400 × 320 viewBox. World space is x/y on the
 * ground and z up. Plates are filled with the ground colour and painted back
 * to front, so a nearer one covers a farther one: append in that order. At
 * the default camera, Cam(45, 0.5, S), +x runs down to the right and +y down
 * to the left, so the corner with the largest x and y is nearest the viewer:
 * append by ascending x + y, from the far corner (smallest x and y) to it.
 *
 * Camera
 *   Cam(azDeg, k, S)                       a camera: azimuth in degrees, k = sin(elevation) (0.5 is the 2:1 view), S = scale
 *   fit(C, points, cx, cy)                 centres the box of [x, y, z] points on (cx, cy); call it once, before proj
 *                                          it only centres, it never scales: choose S by trying values, with the most extreme pose in points.
 *                                          The six figures use S 1.42 to 2.12; the boxes they fit come out 230 to 310 wide and 180 to 245 tall
 *   proj(C)                                returns P(x, y, z), which gives [sx, sy]
 *   unproj(C, sx, sy, z)                   the world [x, y] under a screen point, on the plane at height z
 *   facing(C)                              returns front(sample): whether a ring sample faces the camera
 * Rounded solids
 *   rrect(u0, v0, u1, v1, r, n)            a rounded rectangle, as a ring of samples {u, v, nu, nv}
 *   circ(R, n)                             a circle, as a ring
 *   rings(x0, y0, x1, y1, r, b)            [ring, inner]: a rounded footprint and its crease ring, inset by b
 *                                          r, the corner radius, is cut to half the shorter side. b, the crease's inset in world units
 *                                          (0.6 to 2.2 in the figures), must stay under half the shorter side or the crease turns inside out
 *   prism(P, front, ring, inner, z0, z1)   {sil, crease}: a solid standing from z0 to z1, as two path strings
 *   ringAt(P, ring, z)                     the ring's points, projected at height z
 *   run(ring, keep)                        the one cyclic run of samples that pass keep
 *   hull(points)                           the convex hull of screen points
 *   extremes(P, ring)                      [left, right, nearest] samples: where dashed drops fall from
 *   fillet(points, radii, n)               rounds every vertex of a closed polygon; returns the new points
 *                                          radii is an array, one radius per vertex, each cut to half its shorter edge; a single number gives NaN.
 *                                          n is the steps round each corner, default 4: each vertex becomes n + 1 points
 *   ghost(P, front, ring, z0, depth)       a reflection's path {d, y0, y1}; reflect() draws it for you
 * Paths and numbers
 *   poly(points)                           a closed path string
 *   open(points)                           an open polyline string
 *   seg(a, b)                              one segment between two screen points [sx, sy], as its own subpath; project world points with P first
 *   clamp(v, a, b)
 *   lerp(a, b, t)
 *   rad(deg)
 *   r2(n)                                  two decimals
 * The continuous clock: one spring per moving number
 *   spring(x, opts)                        at rest on x; write .t to retarget; opts {k, c, m, eps}, default k 100, c 18, m 1
 *   stepS(sp, dt)                          advances by dt seconds; returns whether it is still moving
 * The discrete clock: a 700ms tween on (.32, .72, 0, 1)
 *   tween(v, dur)                          at rest on v; dur defaults to 700 (ms)
 *   tset(tw, to, now, delay)               retargets from where it is, after delay ms: the stagger
 *                                          the same target again does nothing, so calling it on every pointer move is safe
 *   tval(tw, now)                          its value at now
 *   tdone(tw, now)                         whether it has landed
 *   bezier(x1, y1, x2, y2)                 a CSS cubic-bezier, as a function of progress
 *   EASE_LIFT                              the lift curve itself
 *   reducedMotion()                        true when the reader asked for less motion; springs and tweens already land at once
 *   setReducedMotion(on)                   the loop's business, not a figure's
 * Drawing
 *   mk(tag, attrs, parent)                 one svg element: the only way a figure makes a node
 *   solid(parent)                          {g, sil, cr}: a group holding a silhouette path and a crease path
 *   put(solid, paths)                      writes prism()'s {sil, crease} into solid()'s {sil, cr}: sil into sil, crease into cr
 *   flatDot(parent, C, r, cls)             a dot lying on the ground plane; cls is "dot", "dot m" or "dot off"
 *   place(el, point)                       moves a dot or a circle to [sx, sy]
 *   reflect(svg, parent, P, front, ring, z0, depth)   a fading mirror under a solid
 *   fade(svg, y0, y1, a0)                  a vertical fade, as a mask; returns the value for a mask attribute
 * Life
 *   register(stage, tick)                  joins the one frame loop; tick(dt in seconds, now in ms) returns true to ask for another frame; gives {wake, unregister}
 *   pointer(stage, handlers)               {move(point), down(point), leave()}, points in viewBox units; returns its disposer
 *   disposer()                             {add, on, dispose}: collects tear-down, so destroy is bag.dispose
 * The bench's business, not a figure's
 *   css(lightDark)
 *   inject(root)
 *   tour(stage, stops, onStop)             an unseen pointer that walks the stops, [x, y] in viewBox units or null to leave, and gives way to a real one; onStop(i) on each arrival; returns {stop}
 *   LAP                                    the default stops: a diamond around the centre, then a leave
 *
 * Classes, on path, polygon, ellipse and line. They are the whole palette; a
 * figure sets no colour, width or fill of its own.
 *     (none)   filled with the ground colour, medium stroke
 *     sil      the silhouette's stroke        hi    the bright stroke: the only highlight
 *     lo       the dim stroke                 nf    no fill        fo   fill only, no stroke
 *     dash     a dashed guide
 *     dot      a bright dot                   dot m   a medium dot     dot off   a dim dot
 */
var HL = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/hairline/src/core/kernel.ts
  var kernel_exports = {};
  __export(kernel_exports, {
    Cam: () => Cam,
    EASE_LIFT: () => EASE_LIFT,
    LAP: () => LAP,
    bezier: () => bezier,
    circ: () => circ,
    clamp: () => clamp,
    css: () => css,
    disposer: () => disposer,
    extremes: () => extremes,
    facing: () => facing,
    fade: () => fade,
    fillet: () => fillet,
    fit: () => fit,
    flatDot: () => flatDot,
    ghost: () => ghost,
    hull: () => hull,
    inject: () => inject,
    lerp: () => lerp,
    mk: () => mk,
    open: () => open,
    place: () => place,
    pointer: () => pointer,
    poly: () => poly,
    prism: () => prism,
    proj: () => proj,
    put: () => put,
    r2: () => r2,
    rad: () => rad,
    reducedMotion: () => reducedMotion,
    reflect: () => reflect,
    register: () => register,
    ringAt: () => ringAt,
    rings: () => rings,
    rrect: () => rrect,
    run: () => run,
    seg: () => seg,
    setReducedMotion: () => setReducedMotion,
    solid: () => solid,
    spring: () => spring,
    stepS: () => stepS,
    tdone: () => tdone,
    tour: () => tour,
    tset: () => tset,
    tval: () => tval,
    tween: () => tween,
    unproj: () => unproj
  });

  // packages/hairline/src/core/iso.ts
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var rad = (d) => d * Math.PI / 180;
  var r2 = (n) => Math.round(n * 100) / 100;
  var poly = (pts) => "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + "Z";
  var seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
  var open = (pts) => pts.length < 2 ? "" : "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L");
  var Cam = (azDeg, k, S) => ({ az: rad(azDeg), k, S, ox: 0, oy: 0 });
  function proj(C) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    return (x, y, z) => {
      const X = x * c - y * s, Y = x * s + y * c;
      return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
    };
  }
  function unproj(C, sx, sy, z) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const X = (sx - C.ox) / C.S, Y = ((sy - C.oy) / C.S + z * zf) / C.k;
    return [X * c + Y * s, -X * s + Y * c];
  }
  function fit(C, pts, cx, cy) {
    C.ox = 0;
    C.oy = 0;
    const P = proj(C);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) {
      const q = P(p[0], p[1], p[2]);
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    }
    C.ox = cx - (a + b) / 2;
    C.oy = cy - (c + d) / 2;
  }
  function rrect(u0, v0, u1, v1, r, n = 4) {
    r = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
    const out = [];
    for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]])
      for (let k = 0; k <= n; k++) {
        const a = rad(a0 + 90 * k / n), ca = Math.cos(a), sa = Math.sin(a);
        out.push({ u: cu + r * ca, v: cv + r * sa, nu: ca, nv: sa });
      }
    return out;
  }
  function circ(R, n = 96) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa });
    }
    return out;
  }
  function hull(input) {
    const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) {
      while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  var ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));
  var facing = (C) => {
    const s = Math.sin(C.az), c = Math.cos(C.az);
    return (q) => q.nu * s + q.nv * c >= -1e-6;
  };
  function run(ring, keep) {
    const n = ring.length;
    let s = -1;
    for (let i = 0; i < n; i++) if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i;
      break;
    }
    if (s < 0) return keep(ring[0]) ? ring.slice() : [];
    const out = [];
    for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) out.push(ring[(s + k) % n]);
    return out;
  }
  function prism(P, front, ring, inner, z0, z1) {
    return {
      sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
      crease: inner ? open(ringAt(P, run(inner, front), z1)) : ""
    };
  }
  var rings = (x0, y0, x1, y1, r, b) => [
    rrect(x0, y0, x1, y1, r),
    rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b))
  ];
  function extremes(P, ring) {
    const pr = ring.map((q) => P(q.u, q.v, 0));
    let a = 0, b = 0, c = 0;
    pr.forEach((p, k) => {
      if (p[0] < pr[a][0]) a = k;
      if (p[0] > pr[b][0]) b = k;
      if (p[1] > pr[c][1]) c = k;
    });
    return [ring[a], ring[b], ring[c]];
  }
  function fillet(pts, rs, n = 4) {
    const m = pts.length, out = [];
    for (let i = 0; i < m; i++) {
      const a = pts[(i + m - 1) % m], p = pts[i], b = pts[(i + 1) % m];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const t = Math.min(rs[i], la / 2, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t];
      const p2 = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
      for (let k = 0; k <= n; k++) {
        const s = k / n, w = 1 - s;
        out.push([w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0], w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1]]);
      }
    }
    return out;
  }
  function ghost(P, front, ring, z0, depth) {
    const f = run(ring, front), lowP = ringAt(P, f, z0 - depth);
    return {
      d: open(lowP) + [f[0], f[f.length - 1]].map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(""),
      y0: Math.min(...ringAt(P, f, z0).map((p) => p[1])),
      y1: Math.max(...lowP.map((p) => p[1])) + 2
    };
  }

  // packages/hairline/src/core/motion.ts
  var reduced = false;
  var setReducedMotion = (on) => {
    reduced = on;
  };
  var reducedMotion = () => reduced;
  function spring(x, o = {}) {
    return { x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.01 };
  }
  function stepS(sp, dt) {
    if (reduced) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
      sp.v += a * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    return true;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 8; i++) {
        const e = X(u) - t;
        if (Math.abs(e) < 1e-5) break;
        const d = dX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
        let lo = 0, hi = 1;
        u = t;
        for (let i = 0; i < 24; i++) {
          if (X(u) < t) lo = u;
          else hi = u;
          u = (lo + hi) / 2;
        }
      }
      return Y(u);
    };
  }
  var EASE_LIFT = bezier(0.32, 0.72, 0, 1);
  var tween = (v, dur = 700) => ({ from: v, to: v, t0: -1e9, dur });
  var tval = (tw, now) => {
    const p = clamp((now - tw.t0) / tw.dur, 0, 1);
    return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p));
  };
  var tset = (tw, to, now, delay) => {
    if (tw.to === to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    tw.t0 = now + delay;
  };
  var tdone = (tw, now) => reduced || now >= tw.t0 + tw.dur;

  // packages/hairline/src/core/stage.ts
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function solid(parent) {
    const g = mk("g", {}, parent);
    return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  }
  var put = (el, s) => {
    el.sil.setAttribute("d", s.sil);
    el.cr.setAttribute("d", s.crease);
  };
  var flatDot = (parent, C, r, cls) => mk("ellipse", { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent);
  var place = (el, q) => {
    el.setAttribute("cx", String(r2(q[0])));
    el.setAttribute("cy", String(r2(q[1])));
  };
  var fid = 0;
  function fade(svg, y0, y1, a0 = 0.7) {
    const id = "hl-fd" + ++fid, defs = mk("defs", {}, svg);
    const lg = mk("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) }, defs);
    mk("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": a0 }, lg);
    mk("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, lg);
    const m = mk("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 400, height: 320 }, defs);
    mk("rect", { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m);
    return `url(#${id})`;
  }
  function reflect(svg, parent, P, front, ring, z0, depth) {
    const r = ghost(P, front, ring, z0, depth);
    const gh = mk("g", { class: "ghost", mask: fade(svg, r.y0, r.y1) }, parent);
    mk("path", { d: r.d }, gh);
  }
  var boards = [];
  var byStage = /* @__PURE__ */ new Map();
  var raf = 0;
  var last = 0;
  var io = null;
  var rm = null;
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
    last = now;
    let any = false;
    for (const b of boards.slice()) if (b.vis && b.awake) {
      try {
        b.awake = !!b.tick(dt, now);
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      any = any || b.awake;
    }
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function wake(b) {
    b.awake = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  var onMotion = () => {
    setReducedMotion(!!rm?.matches);
    boards.forEach(wake);
  };
  function start() {
    if (io) return;
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        const set = byStage.get(e.target);
        if (!set) continue;
        for (const b of set) {
          b.vis = e.isIntersecting;
          if (b.vis) wake(b);
        }
      }
    }, { rootMargin: "80px" });
    rm = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(rm.matches);
    rm.addEventListener("change", onMotion);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
    rm?.removeEventListener("change", onMotion);
    rm = null;
  }
  function register(stage, tick) {
    start();
    const b = { stage, tick, vis: false, awake: true };
    boards.push(b);
    const peers = byStage.get(stage);
    if (peers) {
      for (const p of peers) b.vis = p.vis;
      peers.add(b);
      if (b.vis) wake(b);
    } else {
      byStage.set(stage, /* @__PURE__ */ new Set([b]));
      io.observe(stage);
    }
    tick(0, performance.now());
    let gone = false;
    return {
      wake: () => {
        if (!gone) wake(b);
      },
      unregister: () => {
        if (gone) return;
        gone = true;
        boards = boards.filter((x) => x !== b);
        const set = byStage.get(stage);
        if (set) {
          set.delete(b);
          if (!set.size) {
            byStage.delete(stage);
            io?.unobserve(stage);
          }
        }
        if (!boards.length) stop();
      }
    };
  }
  var handlers = /* @__PURE__ */ new WeakMap();
  var touring = /* @__PURE__ */ new WeakMap();
  function pointer(stage, on) {
    handlers.set(stage, on);
    let tm = 0;
    const pt = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320];
    };
    const move = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      on.move(pt(e), e);
    };
    const down = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      if (e.pointerType !== "mouse") stage.releasePointerCapture?.(e.pointerId);
      if (on.down) on.down(pt(e), e);
      else on.move(pt(e), e);
    };
    const leave = (e) => {
      clearTimeout(tm);
      tm = window.setTimeout(() => {
        on.leave(e);
        touring.get(stage)?.release();
      }, e.pointerType === "mouse" ? 0 : 1400);
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(tm);
      if (handlers.get(stage) === on) handlers.delete(stage);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
    };
  }
  var LAP = [[128, 150], [200, 118], [272, 150], [200, 206], null];
  var TRAVEL = 900;
  var DWELL = 1200;
  var REST = 1800;
  var RESUME = 1200;
  var STAGGER = 450;
  var GHOST = { pointerType: "ghost" };
  var started = 0;
  function entry([x, y]) {
    const dx = x - 200, dy = y - 160;
    if (!dx && !dy) return [200, 320];
    const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
    return [200 + dx * k, 160 + dy * k];
  }
  function tour(stage, stops, onStop) {
    let i = 0;
    let wait = RESUME + STAGGER * (started++ % 4);
    let t = -1;
    let at = null;
    let origin = [200, 320];
    let hand = false, keys = stage.contains(stage.ownerDocument.activeElement);
    let gone = false;
    const leave = () => {
      at = null;
      t = -1;
      handlers.get(stage)?.leave(GHOST);
    };
    const tick = (dt) => {
      if (hand || keys || !stops.length) return false;
      if (reducedMotion()) {
        if (at) leave();
        return false;
      }
      if (wait > 0) {
        wait -= dt * 1e3;
        return true;
      }
      const stop2 = stops[i];
      if (stop2 === null) {
        if (at) leave();
        onStop?.(i);
        i = (i + 1) % stops.length;
        wait = REST;
        return true;
      }
      const h = handlers.get(stage);
      if (!h) return true;
      if (t < 0) {
        origin = at ?? entry(stop2);
        t = 0;
      }
      t = Math.min(TRAVEL, t + dt * 1e3);
      const k = EASE_LIFT(t / TRAVEL);
      at = [origin[0] + (stop2[0] - origin[0]) * k, origin[1] + (stop2[1] - origin[1]) * k];
      h.move(at, GHOST);
      if (t < TRAVEL) return true;
      onStop?.(i);
      i = (i + 1) % stops.length;
      t = -1;
      wait = DWELL;
      return true;
    };
    const take = () => {
      at = null;
      t = -1;
    };
    const give = () => {
      if (hand || keys) return;
      i = 0;
      t = -1;
      wait = RESUME;
      board.wake();
    };
    const me = {
      hold: () => {
        hand = true;
        take();
      },
      release: () => {
        if (!hand) return;
        hand = false;
        give();
      }
    };
    const focusIn = () => {
      keys = true;
      take();
    };
    const focusOut = (e) => {
      if (keys && !stage.contains(e.relatedTarget)) {
        keys = false;
        give();
      }
    };
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("focusout", focusOut);
    touring.set(stage, me);
    const board = register(stage, tick);
    return {
      stop: () => {
        if (gone) return;
        gone = true;
        board.unregister();
        stage.removeEventListener("focusin", focusIn);
        stage.removeEventListener("focusout", focusOut);
        if (touring.get(stage) === me) touring.delete(stage);
        if (at) leave();
      }
    };
  }
  function disposer() {
    let fns = [];
    return {
      add: (fn) => {
        fns.push(fn);
      },
      on: (target, type, fn, opts) => {
        const h = fn;
        target.addEventListener(type, h, opts);
        fns.push(() => target.removeEventListener(type, h, opts));
      },
      dispose: () => {
        const run2 = fns;
        fns = [];
        for (let i = run2.length - 1; i >= 0; i--) run2[i]();
      }
    };
  }

  // packages/hairline/src/core/styles.ts
  var LIGHT = { plate: "#ffffff", hi: "#232327", edge: "#a4a4ac", mid: "#c3c3c9", lo: "#e0e0e4" };
  var DARK = { plate: "#08090a", hi: "#d0d6e0", edge: "#5b5d64", mid: "#3e3e44", lo: "#29292d" };
  var KEYS = ["plate", "hi", "edge", "mid", "lo"];
  var vars = (p) => KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join("");
  var EASE = "cubic-bezier(0.5,0,0.1,1)";
  var SVG = ":where([data-hairline]>svg)";
  function css(lightDark) {
    const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]));
    return [
      // the box, and the palette: light unless something below says otherwise
      `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(LIGHT)}}`,
      // the page's color-scheme
      lightDark ? `:where([data-hairline]){${vars(both)}}` : "",
      // an ancestor that says dark
      `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
      // the figure's own theme option
      `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
      `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
      `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
      `${SVG}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
      // Riffle's live region: read, not seen
      `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      // the drawing: plates are filled with the plate colour and painted back to front
      `${SVG} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
      `${SVG} :where(.nf){fill:none}`,
      `${SVG} :where(.fo){stroke:none}`,
      `${SVG} :where(.sil){stroke:var(--hl-edge)}`,
      `${SVG} :where(.hi){stroke:var(--hl-hi)}`,
      `${SVG} :where(.lo){stroke:var(--hl-lo)}`,
      `${SVG} :where(.dash){stroke-dasharray:1 3}`,
      `${SVG} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
      `${SVG} :where(.dot.m){fill:var(--hl-edge)}`,
      `${SVG} :where(.dot.off){fill:var(--hl-lo)}`,
      `${SVG} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`
    ].join("");
  }
  var done = /* @__PURE__ */ new WeakSet();
  function inject(root) {
    if (done.has(root)) return;
    done.add(root);
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const win = doc.defaultView;
    const text = css(!!win?.CSS?.supports?.("color", "light-dark(#000,#fff)"));
    if (win && "adoptedStyleSheets" in root) {
      try {
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(text);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
      }
    }
    const style = doc.createElement("style");
    style.setAttribute("data-hairline-style", "");
    style.textContent = text;
    (root.nodeType === 9 ? doc.head ?? doc.documentElement : root).appendChild(style);
  }
  return __toCommonJS(kernel_exports);
})();
/* /hairline kernel */

(() => {
  const hairline = (fig) => { window.__hlShelf = fig; };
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

})();

/* Pottery Log host: mounts the shelf into every .hl-shelf, and tears down the ones the app has re-rendered away. */
(() => {
  const FIG = window.__hlShelf;
  const NAMES = { formed: 'Formed', trimmed: 'Trimmed', bisqued: 'Bisqued', glazed: 'Glazed', finished: 'Finished' };
  const hu = () => document.documentElement.lang === 'hu';
  const live = [];
  function mount(el) {
    HL.inject(document);
    el.setAttribute('data-hairline', FIG.name);
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', hu() ? 'Egy edény öt állapotban egy polcon, formázástól a kész darabig.' : 'One pot on a ware board at five stages, from formed to finished.');
    const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, el);
    const cap = document.createElement('span');
    cap.className = 'hl-read';
    cap.setAttribute('aria-hidden', 'true');
    el.append(cap);
    const read = { set textContent(v) { cap.textContent = NAMES[v] || ''; } };
    live.push({ el, h: FIG.mount({ stage: el, svg, read }, FIG.range[1]) });
  }
  function sweep() {
    for (let i = live.length - 1; i >= 0; i--) if (!live[i].el.isConnected) { live[i].h.destroy(); live.splice(i, 1); }
    document.querySelectorAll('.hl-shelf:not([data-hairline])').forEach(mount);
  }
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; sweep(); }); } })
    .observe(document.body, { childList: true, subtree: true });
  sweep();
})();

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

/* Tilt card: glaze cards and piece photo cards lean toward the pointer, with a soft glare that follows it.
 * Ported to plain JS from "Tilt Card", karaui.kamisama-v0.my.id/components/motion/tilt-card
 * (https://21st.dev/@my/components/tilt-card). Same spring (stiffness 200, damping 15, mass 0.3) and 12° tilt.
 * With a mouse or trackpad it follows the hover, like the original. On a touch screen the card leans toward
 * your finger while you press it and springs back when you let go or start scrolling (a smaller 8°).
 * Off under reduced motion. Delegated listeners, because the app re-renders cards as HTML strings.
 * The CSS reads --rx, --ry (tilt) and --gx, --gy (glare centre) while a card has .tilting. */
(() => {
  const SEL = '.gz-card, .prow', MAX = 12, TOUCH = 8, K = 200, D = 15, M = 0.3;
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

  const aim = (el, e, max) => {
    hover = el;
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    const s = state(el);
    s.ty = (px - 0.5) * max; s.tx = (0.5 - py) * max;
    el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    run();
  };
  let pressed = false;
  document.addEventListener('pointermove', (e) => {
    if (still.matches) return;
    if (e.pointerType === 'mouse') {
      if (!fine.matches) return;
      const el = e.target.closest && e.target.closest(SEL);
      if (el !== hover) release();
      if (el) aim(el, e, MAX);
    } else if (pressed && hover) aim(hover, e, TOUCH);
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || still.matches) return;
    const el = e.target.closest && e.target.closest(SEL);
    if (!el) return;
    pressed = true; release(); aim(el, e, TOUCH);
  }, { passive: true });
  const lift = (e) => { if (e.pointerType !== 'mouse' && pressed) { pressed = false; release(); } };
  document.addEventListener('pointerup', lift);
  document.addEventListener('pointercancel', lift);
  document.addEventListener('pointerleave', release);
  addEventListener('blur', release);
})();
