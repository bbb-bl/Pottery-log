# 006 — Small motion and numeral fixes (tour spotlight, Vase Designer digits)

**Blocking status:** neither.

Canon: UNSLOP `public-2026.11.06-1`: KR-13/KR-16 (motion), TY-1 (plain numerals). Detector: G-6. DESIGN.md §1 (tabular figures only in the label style).

## Problem
1. `index.html:398` `.tour-hole{… transition:left .25s,top .25s,width .25s,height .25s; animation:tourPulse 1.6s ease-in-out infinite}`: the spotlight animates layout properties (janky on phones), and its outline pulses forever while each tour step is open.
2. `designer.html:211` `body{… font-variant-numeric:tabular-nums lining-nums}` and `designer.html:217` `*{font-variant-numeric:lining-nums tabular-nums}` set tabular digits on **all** text in the Vase Designer. `index.html:518` uses `*{font-variant-numeric:lining-nums}` and keeps tabular figures for labels only, as DESIGN.md §1 says. The two pages disagree.

## Target
1. Keep the `left/top/width/height` positioning (the tour JS sets those), but make the motion cheaper and calmer:
   - change the transition to `transition:left .2s cubic-bezier(.2,0,0,1),top .2s cubic-bezier(.2,0,0,1),width .2s cubic-bezier(.2,0,0,1),height .2s cubic-bezier(.2,0,0,1)`;
   - change `infinite` to `2` (pulse twice to draw the eye, then rest).
   The existing `prefers-reduced-motion` rule at `index.html:400` stays.
2. `designer.html:211`: `font-variant-numeric:lining-nums`; `designer.html:217`: `*{font-variant-numeric:lining-nums}`. Keep `tabular-nums` only where digits must line up or would jitter: the live readouts (`.wp b,.hud b` at line 220; `.ctl input[type="number"], .readout` at line 75–77), the data table (`table`, line 117) and the stats values (`.stats dd`, line 218). These rules come later in the cascade than `*` or are more specific, so they keep working.

## Steps
1. Edit `index.html:398` as above.
2. Edit `designer.html:211` and `217`; leave lines 75–77, 117, 218 and 220 as they are.

## Scope bounds
Don't rewrite the tour's positioning JS. Don't touch `index.html` numerals.

## Verification
Run the guided tour on a phone-sized window: the spotlight glides between steps and stops pulsing after two cycles. In the Vase Designer, drag a profile point: the readout numbers don't jitter, and the body text and notes show proportional digits.
