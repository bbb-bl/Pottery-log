# 003 — Replace iOS system colours (incl. purple) in status dots and studio states

**Blocking status:** `REQUIRES-APPROVAL` + `TOUCHES-DS` (adds status tokens to the *Pottery Log 3* `:root`).

**Decision for the owner, before Step 1:** the piece status dots need 6 distinguishable states, but DESIGN.md §2 allows only `--dom`, `--acc`, `--ink`, `--ok`, `--danger` and mixes of them.
- **Route A (recommended): palette-derived dots.** Each status gets a mix of the existing tokens (table below). Fully on-brand, but "Gifted" and "Traded" become closer in tone, so the status *word* next to the dot carries the meaning.
- **Route B: drop the dots,** show the status word only (13px meta). Simplest and quietest; loses the at-a-glance colour.

Canon: UNSLOP `public-2026.11.06-1`, judgement; DESIGN.md §2 ("Banned: purple or indigo anywhere … iOS blue"). Detector: B-7.

## Problem
`index.html:1168`:
```js
const STATDOT={'Not for sale':'#8e8e93','Available':'var(--acc)','Sold':'var(--ok)','Gifted':'#ff9f0a','Traded':'#bf5af2','Archived':'#636366'};
```
`#bf5af2` is iOS system purple (banned), `#ff9f0a` iOS orange, `#8e8e93`/`#636366` iOS greys. Also used inline at `index.html:1203` (`background:${STATDOT[ed.status]||'#8e8e93'}`).

Studio state backgrounds add two more hues outside the palette:
- `index.html:408, 412, 414`: `#c9a227` (amber) for `.sd-wait`, `.adm-st.pending`, `.sd-note`.
- `index.html:412`: `#2e8b57` (sea green) for `.adm-st.approved`. `--ok` already exists for this.

## Target (Route A)
Add to the *Pottery Log 3* `:root` (index.html ~line 458):
```css
--st-none:color-mix(in oklab,var(--ink) 35%,var(--dom));
--st-gift:color-mix(in oklab,var(--acc) 55%,var(--dom));
--st-trade:color-mix(in oklab,var(--acc) 50%,var(--ink));
--st-arch:color-mix(in oklab,var(--ink) 55%,var(--dom));
--warn:color-mix(in oklab,var(--acc) 40%,#c9a227);
```
Then:
```js
const STATDOT={'Not for sale':'var(--st-none)','Available':'var(--acc)','Sold':'var(--ok)','Gifted':'var(--st-gift)','Traded':'var(--st-trade)','Archived':'var(--st-arch)'};
```
and at line 1203 replace the fallback `'#8e8e93'` with `'var(--st-none)'`.

Append before `</style>`:
```css
.sd-wait,.sd-note{background:color-mix(in oklab,var(--acc) 12%,var(--card))!important}
.adm-st.pending{background:color-mix(in oklab,var(--acc) 22%,var(--card))}
.adm-st.approved{background:color-mix(in oklab,var(--ok) 22%,var(--card))}
```
(`--warn` is then unused; delete that line if nothing references it.)

For Route B: delete the dot `<span>` at line 1203 and wherever `STATDOT` is read (`grep -n STATDOT index.html`), and keep the status text.

## Repo conventions
`index.html:457`: `--clay:color-mix(in oklab,var(--acc) 14%,var(--dom));` is the house way to derive a colour.

## Steps
1. Owner picks A or B.
2. A: add tokens, edit `STATDOT`, edit the fallback at 1203, append the CSS. B: remove the dots.
3. `grep -nE "#(bf5af2|ff9f0a|8e8e93|636366|c9a227|2e8b57)" index.html` → expect no hits outside the base layer (lines 18–272).

## Scope bounds
Glaze colours, `strip()` bars and the user's colour pickers are content and stay as they are (DESIGN.md §2). Don't change `--ok` or `--danger`.

## Verification
Open a piece's Status picker and the pieces grid with one piece in each status. In light and dark mode, check that the 6 dots are distinguishable side by side, or with Route B that the words show. Open studio admin requests (pending/approved/rejected) and a studio note.
