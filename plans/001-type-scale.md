# 001 — Collapse off-scale font sizes into the four DESIGN.md type tokens

**Blocking status:** `TOUCHES-DS` (adds `--t-*` tokens to the *Pottery Log 3* block in `index.html` and `designer.html`). Not `REQUIRES-APPROVAL`: DESIGN.md §4 already decides the scale.

Canon: UNSLOP `public-2026.11.06-1` (checksum `2ff9cedd…`), judgement against DESIGN.md §4. Detector: J-10, J-5 (unslop 1.0.3).

## Problem
DESIGN.md §4 allows exactly four sizes: 48 (`--t-hero`/`--t-num`), 16 (`--t-body`), 13 (`--t-meta`), plus 32 for `h1.fit` and the 11px tab-label exception. The detector counted 23 distinct literal font sizes in `index.html`. After the *Pottery Log 3* overrides, these still render off-scale (verified by reading the cascade):

| File:line | Selector | Now | Target |
|---|---|---|---|
| index.html:331 / 500 | `.gz-card small` | 13 (ok after 500) | — |
| index.html:341 | `.st-bar` | 14px | 16px |
| index.html:346 | `.st-months div` | 11.5px | 13px |
| index.html:368 | `.pvtop` | 15px | 16px |
| index.html:370 | `.pvb` | 14px | 16px |
| index.html:374 | `.pvhint` | 12px | 13px |
| index.html:390 | `.sd-badge` | 12.5px | 13px |
| index.html:391 | `.sd-badge span` | 15px | 16px |
| index.html:395 | `.qr-url` | 17px | 16px |
| index.html:404 | `.tour-card h3` | 19px | 16px, weight 600 |
| index.html:405 | `.tour-step` | 12.5px | 13px |
| index.html:407 | `.tour-skip` | 14px | 16px |
| index.html:409 | `.sd-wait span` | 14px | 16px |
| index.html:411 | `.adm-st` | 12px | 13px |
| index.html:442 | `.sd-up` | 12px | 13px |
| index.html:334 | `.gz-up` | 14px | 16px |
| index.html:351 | `.aileft` | 14px | 13px (label style: 600, uppercase not required) |
| index.html:314 | `.prow .badge` | 11px | 13px |
| index.html:325 | `.newdot` | 11px | 13px |
| designer.html:190 | `.wbadge span` | 12.5px | 13px |
| designer.html:73 | `.ctl .unit` | 11.5px | 13px |

`.tbadge` (index.html:327, 11px inside an 18px circle) is a count badge on the tab bar and inherits the tab-label exception: leave it.

## Target
Add to the *Pottery Log 3* `:root` in `index.html` (line ~458, after `--s8`):
```css
--t-hero:48px;--t-body:16px;--t-meta:13px;--t-fit:32px;--t-tab:11px;
```
Add the same line to the `:root` at `designer.html` ~line 209. Then add override rules at the END of each *Pottery Log 3* block (just before `</style>`), using the tokens, e.g.:
```css
/* type scale: collapse leftovers onto the four tokens */
.st-bar,.pvtop,.pvb,.sd-badge span,.qr-url,.tour-skip,.sd-wait span,.gz-up{font-size:var(--t-body)}
.st-months div,.pvhint,.sd-badge,.tour-step,.adm-st,.sd-up,.aileft,.prow .badge,.newdot{font-size:var(--t-meta)}
.tour-card h3{font-size:var(--t-body);font-weight:600}
```
designer.html: `.wbadge span,.ctl .unit{font-size:var(--t-meta)}`.

## Repo conventions
The *Pottery Log 3* block already overrides older layers this way, e.g. `index.html:500` `.gz-card b{font-size:16px}.gz-card small{font-size:13px}`. Follow that: append overrides, don't edit the old layers.

## Steps
1. Add the token line to both `:root` blocks.
2. Append the override rules before `</style>` in both files.
3. Replace the literal `16px`/`13px`/`48px` in the existing *Pottery Log 3* rules with the tokens only where it is a plain `font-size:` declaration (not inside `font:` shorthands). Optional; skip if unsure.
4. Run the verification snippet below.

## Scope bounds
- Do not touch the base layer (lines 18–272) or the Glass layer (273–444) text; override only.
- Do not change `h1`, `h1.fit`, `.tab`, `.tbadge`, `.sd-code` (32px invite code is display text).
- Do not change sizes set inside JS strings for canvas drawing in `designer.html` (that's plan 004).

## Verification
Serve the folder (`npx serve .` or `python -m http.server`), open `index.html`, log in or use demo data, visit every tab, then run in DevTools:
```js
[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&e.childNodes[0]?.nodeType===3&&e.textContent.trim())
 .map(e=>[getComputedStyle(e).fontSize,e.className||e.tagName]).filter(([s])=>!['11px','13px','16px','32px','48px'].includes(s))
```
Expected: empty, or only items listed in Scope bounds. Check light + dark, English + Hungarian, at 390px. Uncovered: the guided tour and photo viewer need to be opened manually to be checked.
