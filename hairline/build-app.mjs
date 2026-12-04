// Builds ../hairline.js for the app: the Hairline kernel, the shelf figure
// sealed in its own scope, and a small host that mounts the figure into every
// .hl-shelf element the app renders. Run: node hairline/build-app.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const kernel = fs.readFileSync(path.join(here, 'kernel.js'), 'utf8');
const figure = fs.readFileSync(path.join(here, 'shelf.js'), 'utf8');
const potkit = fs.readFileSync(path.join(here, 'potkit.js'), 'utf8');
const art = fs.readFileSync(path.join(here, 'art.js'), 'utf8');
const topo = fs.readFileSync(path.join(here, 'topo.js'), 'utf8');
const tilt = fs.readFileSync(path.join(here, 'tilt.js'), 'utf8');

const host = `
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
`;

const out = `/* hairline.js — built by hairline/build-app.mjs from the Hairline kernel, hairline/shelf.js, potkit.js, art.js, topo.js and tilt.js. Don't edit by hand.
 * Hairline kernel: https://github.com/lucasmarkes/hairline, MIT © Lucas Marques. */
${kernel}
(() => {
  const hairline = (fig) => { window.__hlShelf = fig; };
${figure}
})();
${host}
${potkit}
${art}
${topo}
${tilt}`;
fs.writeFileSync(path.join(here, '../hairline.js'), out);
console.log('wrote hairline.js', out.length, 'bytes');
