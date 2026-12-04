# DESIGN.md — rules for every UI change in Pottery Log

Read this before touching any screen. If a change breaks a rule here, change the rule first (in this file) or don't ship it.

## 0. What this repo actually is (audit, 2026-12-01)

The standard checklist assumes `package.json`, a Tailwind config, `globals.css` and shadcn/ui. **This repo has none of them**, so this file is written for what is actually here:

- **No build step, no framework.** `index.html` (~310 KB) is the whole app: one inline `<style>` (lines ~18–434) plus vanilla JS that builds HTML strings. `designer.html` is the Vase Designer and has its own `<style>`. `privacy.html` and `terms.html` are static pages. `sw.js` is the offline cache.
- **No Tailwind, no shadcn/ui, no React.** Don't add them. The "primitives" are the CSS classes and JS helpers listed in §5. Reuse those and don't hand-roll new ones.
- **The stylesheet has three layers.** The newest, *"Pottery Log 3: DESIGN.md rules"* (just before `</style>`), applies this file's tokens on top of everything else; put new token-level rules there. Under it, the original iOS-settings base sits at the top. The *"Glass theme (Pottery Log 2)"* block (line ~273) overrides it: a warm clay background, frosted cards and a terracotta accent. **The glass theme is the look the owner likes. It's the soul to keep and sharpen, not to replace.** Four from-scratch redirections (lab sheet, kiln-dark, colour-block zine, Habán folk) were rejected as "AI-looking, no soul". Evolve what's here; don't reinvent it.
- **Some current values break the rules below.** Fix them as you touch each area (see §7):
  - The system/Inter/Roboto font stack.
  - The three-colour radial "ground" (terracotta, teal and amber blobs).
  - Spacing values of 6, 10, 12 and 14px.
  - Soft drop shadows on every piece card.
  - Centred empty states and login screen.

## 1. Fonts

| Role | Family | Weights | Use |
|---|---|---|---|
| Display | **Vollkorn** | 900 and 400 only | Page titles, glaze names (900); counts and stat numbers (400) |
| Body | **Ysabeau Office** | 400, 600 | Everything else: lists, forms, buttons |
| Label | **Ysabeau Office**, uppercase, letter-spacing .12em, tabular lining figures | 600 | Section labels, cone numbers, temperatures, invite codes (no separate mono face) |

- All three cover Hungarian (ő, ű). They are **self-hosted** in `fonts/` (woff2, latin + latin-ext, OFL licences alongside), declared with `@font-face` at the top of the *Pottery Log 3* block in `index.html`, and listed in the `sw.js` shell cache so the app works offline. Don't load them from Google Fonts.
- Chosen 2026-12-01 from five pairings (Gloock + Hanken, Vollkorn + Ysabeau, Alegreya, Besley + Schibsted, Familjen + Fragment Mono): earthy and bookish, like a studio notebook. Fraunces and Figtree were tried first and rejected.
- Ysabeau Office has a small x-height, so body text carries `font-size-adjust: ex-height .5` (it reads like a normal 16px sans); Vollkorn titles turn it off.
- Fallbacks: `Vollkorn, Georgia, serif` · `"Ysabeau Office", "Gill Sans", sans-serif`.
- **Never use:** Inter, Roboto, Open Sans, Arial, system-ui, `-apple-system`/SF Pro as the named face, Segoe UI, Space Grotesk, Poppins, Montserrat.
- Text the user types (piece names, glaze names, notes) keeps `data-noi18n` and is set in the body font. Only fixed headings use the display face, except glaze names on glaze pages, which are display-set.

## 2. Colour

**One dominant colour, one accent.** Every other value is mixed from those two plus the ink.

```css
:root{
  --dom: light-dark(#f4ede5, #15110f);   /* dominant: unglazed clay / dark kiln brick */
  --acc: light-dark(#8a4b2f, #e3a37f);   /* accent: terracotta, used for action and "current" only */
  --ink: light-dark(#2a1d16, #f5efe9);
  /* derived only, never new hues */
  --mute: color-mix(in oklab, var(--ink) 62%, var(--dom));
  --line: color-mix(in oklab, var(--ink) 14%, transparent);
  --gl:   color-mix(in oklab, var(--dom) 55%, transparent);  /* glass */
  --glx:  color-mix(in oklab, var(--dom) 85%, transparent);  /* solid glass */
  --accInk: var(--dom);
}
```

- The accent marks **actions and current state only**: the primary button, the active tab, the selected item, the next-stage pill. It's never used as decoration, as a section background or as a heading colour.
- Content colour is exempt. Glaze swatches, `strip()` layer bars and photos are the user's data and carry the real colour in the app. Let them be the colourful part.
- `--ok` and `--danger` are allowed for status only (saved, error, delete), never for decoration.
- Piece status dots (`STATDOT`) use derived tokens only: `--st-none`, `--st-gift`, `--st-trade`, `--st-arch` (mixes of ink, accent and dom), plus `--acc` (Available) and `--ok` (Sold). The status word always sits next to the dot. No iOS system colours. Decided 2026-12-02.
- The background ground is **one** soft terracotta wash from a single corner over `--dom`, or flat `--dom`. Never use multi-hue blobs.
- **Banned:** purple or indigo anywhere, gradients on white, rainbow or multi-stop gradients, neon glows, iOS blue `#0a84ff` (still in `.okc`, so replace it).
- Contrast: text at least 4.5:1 against what it actually sits on, glass included. Check in both light and dark.

## 3. Spacing and shape

- **8px rhythm:** `--s1:8px --s2:16px --s3:24px --s4:32px --s6:48px --s8:64px`. Padding, gaps and margins come only from these. 4px is allowed only inside a chip or between an icon and its label.
- Touch targets are at least 48px (44px is the absolute floor for existing controls).
- **Radii: 8, 16, 24 and pill (999px).** Nothing else (no 10, 12, 14, 18, 20, 22 or 26). Cards use 24, inner tiles 16, inputs 8, chips and primary buttons pill. Tokens: `--r1:8px --r2:16px --r3:24px --rp:999px`.
- Page side margin is 16px on phones and 24px from 600px wide.

## 4. Type scale

Hierarchy comes from **weight extremes and 3× size jumps**, not from many sizes close together.

| Token | Size / line | Font and weight | Where |
|---|---|---|---|
| `--t-hero` | 48 / 1.0 | Vollkorn 900 | Page title (Darabok, Mázak, Műhely…), glaze name on its page |
| `--t-num` | 48 / 1.0 | Vollkorn 400, lining figures, `--mute` colour | Stat numbers and counts in a big context (a light numeral next to a heavy title) |
| `--t-body` | 16 / 1.45 | Ysabeau Office 400; 600 for row titles | Everything readable |
| `--t-meta` | 13 / 1.3 | Ysabeau Office 400, or 600 uppercase as a label | Meta lines, labels |

- A title that cannot fit at 48px (one long Hungarian word such as *Műhelyigénylések*) steps down to 32px. `fitTitles()` in `index.html` does this automatically after every render; never go smaller.
- In CSS the tokens are `--t-hero:48px --t-body:16px --t-meta:13px --t-fit:32px --t-tab:11px` (in the *Pottery Log 3* `:root` of both pages).
- One exception: tab bar labels are 11px Ysabeau Office 600, because six Hungarian labels (Beállítások…) must fit across a 390px phone.
- That is the whole scale: 48 is 3× 16, and 13 is a sub-size of body, not a separate level. Don't add 17, 19, 20, 22, 26 or 34; current uses of those collapse into the four tokens above.
- Section headings inside a page are Ysabeau Office 600, 13px, uppercase, letter-spacing .12em. They are **not** a mid-size heading.
- Pair 900 with 400 deliberately: a heavy title next to a light count, e.g. **Darabok** 14.

## 5. Components — reuse these, don't hand-roll

All live in `index.html` unless noted. Find them by class name or function.

**JS helpers**
- `esc(v)` (line ~691) escapes every user string. It's mandatory.
- `strip(layers)` (~788) draws the glaze layer bar. It's the app's signature: use it wherever a combination appears.
- `toast(msg)` (~790) and `toastUndo(msg, fn)` (~801) are the only kind of feedback message. Destructive actions get the undo version.
- `grow(act, id, label, right, sub)` (~975) builds a settings-style row with a chevron.
- `modal(html)` / `closeModal()` (~1238) are the only dialog. Use the `.mbox` content plus `.mact` for buttons.
- `openSheet(mode, id)` (~1036) opens a full-screen sheet: the piece editor or piece detail.
- `IC.*` (~1059) and `CHEV` (~699) are the icon set: inline stroke SVG. Add new icons there in the same stroke style and never use emoji as icons.

**CSS primitives** (base block plus glass overrides)
- Buttons: `.btn` / `.btn.pri` / `.btn.del`; `.pill` / `.pill.pri` + `.plus` for the "New" action in a title bar; `.ib` for icon-only buttons (needs `aria-label`); `.navb` for text actions in nav bars; `.savepill`.
- Navigation: `.tabbar` + `.tab[aria-current=page]`; `.subnav` with a back `.navb` for pushed pages; `.sheetbar`; `.fchips` / `.fchip.on` for filters; `.dchips` / `.dchip`.
- Lists: `.group` + `.grow` (grouped rows); `.flist` / `.frow2` / `.shead` (folding stage sections); `.prow` (piece tile, which carries `.thumb`, `.pinfo`, `.pt`, `.meta`, `.badge` and `.nx`); `.erow` (editor rows).
- Containers: `.panel`, `.card`, `fieldset` + `legend`, `.scard` + `.scrow`, `.banner`.
- Studio: `.gz-card` + `.gz-tile` (glaze or combination card), `.gz-hero`, `.newdot`, `.tbadge`, `.sd-*`.
- Stats: `.st-card`, `.st-bar` + `.st-track`, `.st-months`.
- Forms: native `input`/`select`/`textarea` (already styled), `label` wrapping its field, `.row` for side-by-side fields, `.cbx` for checkboxes, `.hint`.
- Media: `.carousel`, `.photos`, `.phtile`, `.mini`, the cropper (`.cropwrap`, `.cropbox`).
- Progress: `.stepper` (stage track).
- Drawn pieces (`hairline/art.js` + `hairline/potkit.js`, bundled into `hairline.js`): `potArt(p)` draws a piece without a photo from its form and glaze colours; `shrinkArt(p)` (Measurements, needs heights at two stages), `tileArt(layers)` (Decoration layers), `shelvesArt()` (Stats) and `fireArt(p, from, to)` (the kiln, on a move to Bisqued or the last stage). Glaze colours are content, so they are the one fill these drawings use.
- Illustration: `<div class="hl-shelf"></div>` mounts the Hairline ware shelf (one pot at five stages; the pointed-at pot lifts in `--acc`, and the stage name shows in the label style). It's used on the login screen and the "no pieces yet" empty states. Source is `hairline/shelf.js`. Rebuild the bundled `hairline.js` with `node hairline/build-app.mjs`, never by hand. Line colours come from the `--hl-*` variables on `.hl-shelf`, which are mixed from ink/dom.

**Vase Designer (`designer.html`):** it has its own style block, ending with a *Pottery Log 3* section that loads the same fonts from `fonts/`. When the main app's tokens change, change them there too so both pages read as one product.

If something new is needed, first try to compose it from the above. Only if that truly can't work, add **one** new class in the matching commented section of the stylesheet, using the tokens, and list it here.

## 6. Forbidden

- Three (or four) identical rounded cards in a row as a layout device. Piece and glaze grids are content grids of the user's photos, which is fine, but never feature, stat or "benefit" triplets.
- Centred-everything screens: heroes and empty states. Align left with a strong title, then the action. The current `.empty` is centred; left-align it when touched.
- Exception (owner's decision, 2026-12-04): the login page is centred inside its glass panel: shelf, title, subtitle, Cloudflare check and links. Form labels stay left above their fields.
- 0.1-opacity drop shadows on everything. Glass cards get depth from blur plus a 1px `--line` hairline and **no shadow**. Only things that float above the page get one shadow: modal, toast, tab bar, bulk bar. The current `.prow` shadow and the coloured glow under primary buttons go.
- Purple or indigo, gradients on white, multi-colour blob backgrounds.
- Emoji as icons or decoration. ✓ and × in text controls are fine.
- Generic fonts (§1) and sizes off the scale (§4).
- Stock filler copy ("Unlock your creativity", "Seamless", "Elevate"). Write like a studio member: short, Hungarian first, concrete ("Mázazásra vár", "Két réteg elég").
- Left-border accent cards, pill-shaped badges on every row, sparkles or "AI" glyphs.

## 7. Where the soul comes from (protect these)

1. **Real photos of real pieces** are the main visual. UI chrome stays quiet so the photos can carry the screens.
2. **The glaze layer strip and the cross-section** are ours. Show them wherever layers exist.
3. **The warm clay ground and frosted glass** make it feel like a studio shelf in daylight. Keep it, with one hue.
4. **The Hungarian studio voice:** stage names and short notes in the potter's own words.
5. **A heavy Vollkorn title beside a light number**, e.g. **Darabok** 14: one strong typographic gesture per screen, not many weak ones.

## 8. Checklist before any UI change ships

- [ ] Reused a helper or class from §5, or added one and listed it here
- [ ] Only `--dom`, `--acc`, `--ink` (and derived values) used; accent only on action or current state
- [ ] Spacing and radii on the 8px / 8-16-24-pill scales
- [ ] Only the four type tokens; display uses 900 or 400
- [ ] No item from §6
- [ ] Checked in light and dark, English and Hungarian, at 390px wide
- [ ] User text escaped with `esc()` and marked `data-noi18n`
