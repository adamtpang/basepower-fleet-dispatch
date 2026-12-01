# Base Power design language, for megawatt.fun

I measured this on 2026-12-01 from basepowercompany.com: `/`, `/pricing`, `/how-it-works`, `/compare` and `/get-started`. Pages were measured at 1280px and 390px wide.

The values come from two places: what the browser actually draws, and the colour variables Base declares in its own CSS. This folder records measurements and structure only. Their logo, wordmark, photos, illustrations, video, copy and font files are not here and must not be copied.

megawatt.fun stays its own site and carries "Not affiliated with or endorsed by Base Power".

- `base-tokens.css`: the colour, type and spacing settings, in the format Tailwind v4 and shadcn expect (light theme). It compiles against `web/`'s own Tailwind (checked).
- `screens/`: reference screenshots at 1280 and 390 for home, pricing, how-it-works, compare and get-started. They're for looking at only; don't ship them or reuse anything in them.

## 1. Your `--bpc-*` tokens: correct, but overridden

The first `:root` block in `site.css` (lines 34 to 60, extracted 2026-11-05) matches Base's live colour variables exactly. That includes `#1e4d2b`, `#b2dd79`, `#ed6c30`, `#f0eeeb` and `#292826`, and every other step I checked.

There is a catch. `site.css` line ~486, the "Carbon theme, 2026-11-13" block, redefines every `--bpc-*` token with IBM Carbon values. For example, `--bpc-color-green-90` becomes `#0043ce` (a blue), `grey-100` becomes `#161616`, and `grid-off` becomes `#da1e28`. The same block also sets `a:hover { color: #0043ce }` and Carbon table headers.

So the old pages currently render Carbon, not Base. If megawatt is going back to Base's look, that block has to go, or be scoped away. I have not edited `site.css`.

Base defines a few tokens your first block lacks; they are now in `base-tokens.css`:
- `orange-90` `#742c0b`
- yellow `5/10/20/60/80`
- red `5/20/80`
- `timeline-active` `#084d41` and `timeline-inactive` `#cdd3cf`

## 2. Colour: where each colour is used

| Role | Token | Value | Where Base uses it |
|---|---|---|---|
| Page | `--background` | `#f0eeeb` grey-5 | Body background on every page. Warm off-white, never pure white. |
| Surface | `--card` | `#ffffff` | Cards and panels sitting on grey-5 |
| Ink | `--foreground` | `#292826` grey-100 | Body text and most headings |
| Secondary text | `--muted-foreground` | `#54524f` grey-80 | Supporting lines, feature labels |
| Tertiary text | grey-40 | `#a9a8a7` | Mostly footer text on the dark footer |
| Border | `--border` | `#d8d7d5` grey-20 | 1px rules, list rows, icon buttons. Also a muted panel fill. |
| Brand green | `--brand` | `#1e4d2b` green-90 | Section H2s on light pages, stat numbers, primary button text, focus ring, dark filter pills |
| Action green | `--primary` | `#b2dd79` green-20 | Primary button fill; accent text on dark sections |
| Hover | `--accent` | `#d6f0b4` green-5 | Primary button hover fill |
| Dark section | `--inverse` | `#292826` | Footer and the "grid goes down" band. Text is white, and secondary text is white at 85%. |
| Photo scrim | `--scrim` | `rgb(0 0 0 / .55)` | Over the hero photo under white text |
| Accent orange | orange-60 | `#ed6c30` | Rare. On home it is a small, slightly rotated tag above a section heading. Not used for buttons or text. |
| Selected | | inset `0 0 0 2px #b2dd79` | Selected option ring on /compare |

## 3. Type

- **Font:** Base uses PP Neue Montreal, a commercial font from Pangram Pangram, at weights 400, 500, 600 and 700. Do not ship it.
- **Stand-in:** use Instrument Sans (OFL), as megawatt already does.
- **Fitting Instrument Sans:** its letters are a little wider than Neue Montreal's, so keep Base's sizes and let lines wrap. Drop display tracking slightly (`-0.01em`) if headings look loose.
- **Other faces:** Base uses two display fonts once each, Clarendon Wide and Dahlia Blues. Ignore them.

| Style | Desktop | Mobile (390) | Weight | Tracking | Notes |
|---|---|---|---|---|---|
| Display / H1 | 48 / 52.8 | 40 / 44 | 600 | normal | how-it-works H1 is 46 at -0.02em, 30px on mobile |
| H2 | 40 / 44 | 32 / 38.4 | 600 | normal | Green-90 on light sections, often centred |
| Stat number | 44 / 44 | | 600 | -0.03em | Green-90, e.g. price and rate figures |
| H3 | 32 / 38.4 | 20 / 27 | 600 | normal | |
| H4 / card title | 20 / 27 | 20 / 27 | 600 | 0.2px | |
| Body | 16 / 24 | 16 / 24 | 400-500 | +0.2px | |
| Small | 14 / 21 | 14 / 21 | 400-500 | +0.2px | |
| Caption | 12 / 18 | 12 / 18 | 400 | +0.2px | |
| Label | 12 / 18 | | 500 | +0.48px | |

There are two Base habits in this scale:
- Body text gets slightly positive tracking (+0.2px). Headings get none.
- Weight 600 for every heading, and nothing heavier.

## 4. Space, shape, layout

**Spacing.** Gaps used, in px: 2, 4, 6, 8, 12, 16, 24, 32. 8 and 16 are by far the most common.

**Section rhythm:**
- Desktop sections are padded 96px top and bottom. Lighter sections use 32 to 80 on top and 40 on the bottom.
- Mobile sections are padded 64px top and bottom.

**Container.**
- Max width 1376px.
- Side gutters are 32px on desktop and 16px on mobile.
- Reading columns sit between 440 and 700px.

**Breakpoints.** These are Webflow's: 478, 768, 991 and 1440. There are also queries at 640 and 68rem (1088).

**Radii:**
- Cards: 20px. This is the signature shape.
- Buttons and nav links: 8px.
- Media panels: 16px.
- List rows: 4px.
- Pills and toggles: 9999px.

**Shadows.** Cards are flat: white on grey-5, with no border and no shadow. Shadows show up only on floating bits:
- `0 1px 2px / .04`
- `0 2px 8px / .08`
- `0 4px 12px / .1`
- `0 12px 32px / .16`

**Motion.** Colour and background transitions take 150ms `cubic-bezier(.4,0,.2,1)`.

## 5. Components

**Header.**
- Fixed nav, 69px tall on desktop and 53px on mobile.
- Transparent over the hero, then a solid white bar once you scroll. No border, shadow or blur.
- Links are 16/500 grey-100, padded 8 by 14, with 8px radius.
- On the right sit a text "Sign in" (14/600 green-90) and the primary button, small size.
- Build megawatt's own mark here. Do not imitate Base's.

**Buttons:**
- *Primary:* fill `#b2dd79`, text `#1e4d2b`, weight 600, radius 8.
  - Small: 14px, padding 8 by 12, height 37 to 44.
  - Medium: 16px, padding 12 by 16, height 48 to 52.
  - Hover: fill changes to `#d6f0b4`, with no movement.
  - Focus: `2px solid #1e4d2b` outline at 2px offset.
- *Secondary:* white or transparent with a 1px dark outline, same sizes.
- *Icon buttons:* white, 1px `#d8d7d5`, radius 8, 44px square.
- *Filter pill:* green-90 fill, white 12/500 text, fully rounded, padding 8 by 16, 44px tall.

**Cards.** White, radius 20, padding 24, no border or shadow. They sit in rows of three on desktop (about 380 by 280 at 1280).

**Stat blocks.** A big 44px green-90 number with a 14 or 16px grey-80 label under it. No boxes around them.

**Lists and tables.** The pricing area list uses rows with a 1px `#d8d7d5` border and 4px radius. /compare has no HTML table; it uses cards and stat figures. For megawatt's data tables:
- Header: 12/500 grey-80.
- Rows: 1px grey-20 dividers, 14 to 16px body.
- Numbers right-aligned, `tabular-nums`.
- White card behind the table, radius 20.

**Inputs.**
- The hero address field is a white, fully rounded bar with the primary button inside it on the right.
- The text input itself is bare: 16px, grey-100, no border of its own.
- Elsewhere, use white fields with 1px grey-20 borders, radius 8, 44px tall, and the green-90 focus outline.
- I did not measure the multi-step form on /get-started past its first screen.

**Footer.** A dark band: grey-100 background, white headings, and grey-40 / white-85% links.

**Charts.** None appear in the DOM on the pages measured, and the SVG icons use `currentColor`. The `--chart-*` order in the tokens is a suggestion built from Base's palette, not a measurement.

## 6. What makes it read as Base, and what megawatt should not take

What gives it the Base feel, and is fine to use as style:
- Warm grey-5 page with flat white 20px cards.
- One action colour: the lime green with dark green text.
- Dark green headings.
- Weight 600 headings with no negative tracking.
- Calm 96px section rhythm.

What not to take:
- The logo and wordmark.
- Photos and the illustrated house.
- The tilted orange tag shape.
- The hero layout (full-bleed family photo, address field, rating row).
- Any copy or headline.
- Their page structure section by section.

Use the tokens, then give megawatt its own layouts, mark and imagery.
