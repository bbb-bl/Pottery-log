# Unslop fix plans

Audit 2026-12-02 · unslop 1.0.3 · canon `public-2026.11.06-1` (checksum `2ff9cedd3abd…`), read over MCP. The routed canon helper wasn't installed (it needs an npm download), so the canon wasn't checksum-verified and **no pass was issued**. Judgement findings are checked against DESIGN.md, which outranks generic rules.

Run one plan at a time: `unslop execute plans/NNN-….md` (works in an isolated worktree and shows the diff).

## Execution order (design-system plans first)

| # | Plan | Flags | Status |
|---|---|---|---|
| 001 | [Type scale: collapse off-scale sizes](001-type-scale.md) | TOUCHES-DS | done (unslop-fixes, uncommitted) |
| 002 | [Radius scale: 8/16/24/pill](002-radius-scale.md) | TOUCHES-DS | done (unslop-fixes, uncommitted) |
| 003 | [Status colours: no iOS purple/orange/grey](003-status-colours.md) | TOUCHES-DS | done, owner chose route A (2026-12-02) |
| 004 | [Last live system/Inter font stacks](004-banned-font-stacks.md) | — | done (unslop-fixes, uncommitted) |
| 005 | [Sparkle AI glyphs, ☑/○ text icons](005-ai-sparkle-and-glyph-icons.md) | — | done (unslop-fixes, uncommitted) |
| 006 | [Tour spotlight motion, Vase Designer digits](006-motion-and-numerals.md) | — | done (unslop-fixes, uncommitted) |

## Decision outside the plans (owner)
**Three stacked stylesheet layers.** `index.html` has the base iOS layer (18–272), the Glass layer (273–444) and the *Pottery Log 3* overrides (445–525). Most detector hits (C-6, E-8, J-3a, J-5 and part of E-3) are in older rules that later rules already override. They're dead code, but they keep misleading audits and agents. Folding the layers into one is a sizeable refactor that needs a careful visual regression check. Decide whether and when to do it; no plan is written yet.

## Dropped during verification (not findings)
- E-5 (24px card radius): DESIGN.md §3 chooses 24px for cards.
- J-5 13px text: that's DESIGN.md's `--t-meta` token. The 11px tab labels are its documented exception.
- B-7 inline glaze/strip colours and designer swatches: user content colour (DESIGN.md §2).
- E-3 / E-8 on `.tabbar`, `.tour-card`, `.cropbox`, `.tour-hole`: real floating layers or scrims.
- TY-1 on label styles: DESIGN.md §1 specifies tabular figures for labels.
- J-6 heading jumps, H-1 (one em dash), J-4 (× button glyph): too minor, or not as the detector described them.
