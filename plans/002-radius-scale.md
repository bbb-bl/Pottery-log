# 002 — Put every corner radius on the 8 / 16 / 24 / pill scale

**Blocking status:** `TOUCHES-DS` (adds `--r-*` tokens to the *Pottery Log 3* block of `index.html` and `designer.html`). Not `REQUIRES-APPROVAL`: DESIGN.md §3 already decides the scale.

Canon: UNSLOP `public-2026.11.06-1`, judgement against DESIGN.md §3; KR-1 (concentric radii). Detector: E-5 was dropped, because 24px on cards is the documented choice.

## Problem
DESIGN.md §3: "Radii: 8, 16, 24 and pill (999px). Nothing else (no 10, 12, 14, 18, 20, 22 or 26)." The stylesheet still has 4 × 22px, 3 × 26px, 5 × 20px, 4 × 18px, 7 × 14px, 11 × 10px and 12 × 12px. These survive the *Pottery Log 3* overrides:

| File:line | Selector | Now | Target |
|---|---|---|---|
| index.html:294 | `.mbox` (modal) | 26px | 24px |
| index.html:320 | `.carousel figure` | 26px | 24px |
| index.html:292 | `.bulkbar` | 22px | 24px |
| index.html:302 / 486 | `.frow2` | 16 (ok after 486) | — |
| index.html:334 | `.gz-up` | 20px | 999px (pill) |
| index.html:351 | `.aileft` | 17px | 999px |
| index.html:370 | `.pvb` | 20px | 999px |
| index.html:378 | `.tipbox` | 14px | 16px |
| index.html:393 | `.sd-from img` | 12px | 16px |
| index.html:394 | `.qr-img` | 12px | 16px |
| index.html:398 | `.tour-hole` | 18px | 16px |
| index.html:401 | `.tour-card` | 20px | 24px |
| index.html:408 | `.sd-wait` | 18px | 16px |
| index.html:420 | `.sd-ph button` | 20px | 24px |
| index.html:440 | `.sd-thumbs span` | 12px | 16px |
| index.html:444 | `input[type=search]` | 10px | 8px (inputs are 8) |
| index.html:366 | `.pvstage img` | 6px | 8px |
| index.html:343 | `.st-track`, `.st-track i` | 6px | 999px |
| index.html:389 | `.sd-bar` | 3px | 999px |

Small radii on tiny marks (`.strip` 2px, the tooltip arrow `::after`, `.st-months i` 8/4) are drawing details, not containers: leave them.

**KR-1 check:** `.prow` (24px) holds `.pinfo` at 8px inset, so the inner radius should be 24 − 8 = 16px, which it is (line 482). `.gz-card` (24px, padding 8px) holds `.gz-tile` at 16px: correct. Keep both.

## Target
Add to the *Pottery Log 3* `:root` in `index.html` (~line 458) and `designer.html` (~line 209):
```css
--r1:8px;--r2:16px;--r3:24px;--rp:999px;
```
Append before `</style>` in `index.html`:
```css
/* radius scale: 8 / 16 / 24 / pill only */
.mbox,.carousel figure,.bulkbar,.tour-card,.sd-ph button{border-radius:var(--r3)}
.tipbox,.sd-from img,.qr-img,.tour-hole,.sd-wait,.sd-thumbs span{border-radius:var(--r2)}
input[type=search],.pvstage img{border-radius:var(--r1)}
.gz-up,.aileft,.pvb,.st-track,.st-track i,.sd-bar{border-radius:var(--rp)}
```
In `designer.html`, run `grep -nE "border-radius:\s*(10|12|14|18|20|22|26)px"` over its `<style>` blocks and map each hit the same way (container → 24, inner tile/tooltip → 16, input → 8, button/chip → 999px).

## Repo conventions
`index.html:494`: `.group,.panel,.card,fieldset,.banner,.scard{border-radius:24px}`. The *Pottery Log 3* block overrides older layers by appending rules.

## Steps
1. Add the four tokens to both `:root` blocks.
2. Append the override block to `index.html`.
3. Do the designer.html grep and append its overrides to its *Pottery Log 3* block.
4. Run the verification.

## Scope bounds
Don't edit the base or Glass layers in place. Don't touch `.strip`, `::after` arrows, chart bars, or any `border-radius:50%` (circles stay circles).

## Verification
Serve the folder, open each screen (pieces, piece sheet, glazes, studio home, stats, settings, modal, tour, photo viewer, Vase Designer) and run:
```js
[...document.querySelectorAll('body *')].filter(e=>e.offsetParent).map(e=>[getComputedStyle(e).borderTopLeftRadius,e.className||e.tagName])
 .filter(([r])=>!['0px','8px','16px','24px','50%'].includes(r)&&parseFloat(r)<900)
```
Expected: only the small drawing details listed under Scope bounds. Compare light and dark at 390px and 1280px.
