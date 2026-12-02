# 004 — Remove the last live system/Inter font stacks

**Blocking status:** neither. DESIGN.md §1 already bans these faces; this only points leftovers at the existing `--f-body` / `--f-display` tokens.

Canon: UNSLOP `public-2026.11.06-1`, judgement; DESIGN.md §1 ("Never use: Inter, Roboto, … system-ui, -apple-system/SF Pro"). Detector: none (found during recon).

## Problem
The body font was fixed in the *Pottery Log 3* block, but these rules set their own `font` shorthand and are **not** overridden, so they still render in SF Pro / Segoe / Inter:

1. `index.html:378` `.tipbox{… font:500 13px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,system-ui,sans-serif; …}` (every tooltip in the app).
2. `designer.html:1489` `.tipbox` (same rule, second `<style>` block at 1488).
3. `designer.html:188` `.pph{… font:8.5pt -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; …}` (printed page header).
4. `designer.html:1096`, `1102`, `1113` canvas text: `x.font = '600 ' + 10.5 * u + 'px system-ui, sans-serif'` (labels drawn on the vase canvas and export).

`designer.html:143` (`--f-display`/`--f-body` with Inter) is dead: `designer.html:209` redefines both later in the cascade. Not a finding.
`index.html:1119` (backup JSON textarea in `ui-monospace`) is machine data shown for copying, allowed by KR-19. Not a finding.

## Target
1. Append to the *Pottery Log 3* block of `index.html` (before `</style>` at ~525): `.tipbox{font:500 13px/1.4 var(--f-body)}`. Ysabeau has 400 and 600 only, so use **600** if 500 renders as a faux weight: `.tipbox{font:600 13px/1.4 var(--f-body)}`.
2. `designer.html:1489`: replace the font stack in the `.tipbox` rule with `var(--f-body)` (same weight note).
3. `designer.html:188`: change `font:8.5pt -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif` to `font:8.5pt "Ysabeau Office","Gill Sans",sans-serif`.
4. Canvas: in each of the three lines replace `'px system-ui, sans-serif'` with `'px "Ysabeau Office", "Gill Sans", sans-serif'`. Before the first canvas draw, make sure the font is loaded: wrap the first render call in `document.fonts.ready.then(() => …)`, or call `document.fonts.load('600 12px "Ysabeau Office"')` at start-up and redraw once it resolves.

## Repo conventions
`index.html:459` defines `--f-body:"Ysabeau Office","Gill Sans",sans-serif`; `designer.html:209` defines the same token.

## Steps
1–4 as above.
5. `grep -nE "apple-system|system-ui|Inter|Segoe|Roboto" index.html designer.html privacy.html terms.html` → the only remaining hits should be in the base layers that the later blocks override (index.html:27, 278; designer.html:24–26, 143).

## Scope bounds
Don't touch font sizes (plan 001) or the dead base-layer stacks; deleting dead layers is a separate decision (see `README.md`).

## Verification
Hover an `.info` (i) tooltip in the app and in the Vase Designer; in DevTools → Computed → *Rendered fonts* should list Ysabeau Office. Draw a vase with edge labels and export/print it; the labels and print header must be in Ysabeau Office, Hungarian accents (ő, ű) included.
