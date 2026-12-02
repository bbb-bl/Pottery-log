# 005 — Drop the sparkle "AI" glyphs and the ☑ / ○ text icons

**Blocking status:** neither. DESIGN.md §6 already bans sparkles/"AI" glyphs and emoji-as-icons.

Canon: UNSLOP `public-2026.11.06-1`: ST-2 (AI features are named by what they do), ST-11 (emoji are content, not interface icons), ST-1 (icons from one set). DESIGN.md §5 (`IC.*` is the icon set), §6.

## Problem
1. `index.html:1182`: the "Name it for me" button starts with `${IC.spark}` (sparkle SVG defined at `index.html:1165`). The label already says what it does; the sparkle only signals "AI".
2. `designer.html:1443`: `el.textContent = '✦ ' + n + T(' AI left today', ' AI ma');`: a sparkle glyph as the AI-quota icon.
3. `index.html:1034`: filter chips use text glyphs as icons: `['stage','Stage','☑']`, `['status','Status','○']`, next to letter codes `GL`, `UG`. ☑ renders as an emoji on many phones.

## Target
1. Remove `${IC.spark}` from the "Name it for me" button at line 1182 (keep the `<span>` label). If no other code references `IC.spark` (`grep -n "IC.spark" index.html`), delete the `spark:` entry from `IC`.
2. `designer.html:1443`: `el.textContent = n + T(' AI left today', ' AI ma');` (drop `'✦ '`).
3. `index.html:1034`: replace `'☑'` and `'○'` with `''` (empty icon, like the `arch` chip already uses), so these chips show their text label only. Check how the third array item is rendered (`grep -n "FCHIPS" index.html`) and confirm an empty string renders no icon box.

## Repo conventions
The `arch` chip at `index.html:1034` already uses `['arch','','']`: an empty icon slot is the existing pattern.

## Steps
1–3 as above.
4. `grep -nP "[\x{2600}-\x{27BF}\x{1F300}-\x{1FAFF}]" index.html designer.html` → only ✓, ✕, ↑ and ↓ in text controls should remain (allowed by DESIGN.md §6).

## Scope bounds
Keep ✓ (selection tick, `index.html:1013`) and ✕ / ↑ ↓ (layer controls, `index.html:1214`); DESIGN.md allows these. Don't rename the AI feature; "Name it for me" / "Nevezd el" already passes ST-2.

## Verification
Open a piece → "Name it for me" shows the text only, aligned like its neighbours. Open the Vase Designer while logged in → the counter reads "N AI left today". Open the filter row on My Pieces in English and Hungarian at 390px: the chips line up, and no emoji box appears on iOS or Android.
