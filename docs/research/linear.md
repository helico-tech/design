# Linear-inspired design: research and build spec for "Lampblack"

Date 2026-12-26. Follows owner decision 6. Part 1 says what Linear looks like now. Parts 3 to 8 are **our** design. Values in our design are ours unless a line says otherwise.

## 0. Decisions

1. Name: **Lampblack**. `data-design="lampblack"`, private tokens `--lb-*`, package `@helico-tech/design-lampblack`.
2. One inset content panel on a darker frame. Two 44 px bars inside that panel: where you are, then how you look at it.
3. 13 px text, 28 px controls, 44 px list rows, 36 px group headers.
4. Buttons, tabs and icon buttons are flat pills. No blur, no gloss, no gradient on a control. Pills here are plain opaque fills and have nothing to do with Liquid Glass (owner decision 5). If the owner dislikes the shape, one private token changes all of them (`--lb-radius-control`).
5. Neutral greys with a trace of violet. One accent, iris, used only for the main button, focus, checks and selection.
6. Menus open with no animation. Dialogs take 200 ms.
7. Where Linear is below WCAG AA, we deviate (section 3.9).
8. **Build it after the changes A1 to A9** of [contract-changes.md](contract-changes.md). They close C1, C2, C3 and C7 of part 9, and the layouts in part 5 are written for them.

## 1. Evidence

### 1.1 Labels and sources

**MEASURED** = read from a rendered page or from pixels. **SOURCED** = a public text. **ASSUMED** = our judgement. All pages were read on 2026-12-26.

| Short name | Source | Date of the content |
|---|---|---|
| **DEMO** | [linear.app/demo](https://linear.app/demo), Linear's public demo workspace, opened without an account in headless Chromium, 1440x900, light and dark. Computed styles plus 1x and 2x screenshots. Requests that change data were blocked | Live app on 2026-12-26 |
| **REFRESH** | [A calmer interface for a product in motion](https://linear.app/now/behind-the-latest-design-refresh) and [changelog](https://linear.app/changelog/2026-03-12-ui-refresh) | 2026-03-12 |
| **REDESIGN** | [How we redesigned the Linear UI, part II](https://linear.app/now/how-we-redesigned-the-linear-ui) | 2024-03-28 |
| **DOCS** | [filters](https://linear.app/docs/filters), [search](https://linear.app/docs/search), [inbox](https://linear.app/docs/inbox), [board](https://linear.app/docs/board-layout), [triage](https://linear.app/docs/triage) | Read 2026-12-26 |
| **BRAND**, **TERMS** | [brand guidelines](https://linear.app/brand), [terms](https://linear.app/terms) | Read 2026-12-26 |

Raw captures stay in the session scratch folder. No Linear image goes into this repo.

### 1.2 Which Linear is current

| Release | What it was | Use it? |
|---|---|---|
| Before 2024 | Blue-grey theme, busier headers | No |
| 2024-03 redesign | Dimmer chrome, theme made from base colour, accent and contrast, Inter plus Inter Display | Background only |
| **2026-03-12 refresh** | Dimmer sidebar, fewer and softer separators, compact rounded tabs, smaller icons, no coloured icon tiles, warmer and less saturated grey, same header on every page | **Yes, this is the target** |
| 2026-12-17 launches | Workbench (beta), documents, agents | Same visual language, new page types |

Many articles and kits on the web still describe the 2024 look: square 4 px buttons, text buttons "Filter" and "Display", a blue tint. Do not follow them. The REFRESH images show old and new next to each other: the new view bar has round icon buttons and pill tabs.

### 1.3 The product today (MEASURED, DEMO)

| Part | Light | Dark | Geometry |
|---|---|---|---|
| Frame and sidebar | `#efeff0` | `#09090a` | Sidebar 244 px. The dark pixel reads `#080809` |
| Content panel | `#f9f9fa` | `#121213` | Inset 8 px at top, right and bottom, 0 at the sidebar. Radius 12, 1 px border |
| Panel border | `#e2e2e2` | `#212224` | 1.2:1 against the panel: felt, not seen |
| Location bar | same as panel | same | 44 px, then a 1 px rule. Breadcrumb left, page actions right |
| View bar | same | same | 44 px, no rule. Tabs left, round buttons right |
| Tab | off `#ffffff`, on `#ececed` | off `#1c1c1d`, on `#29292b` | 28 high, padding 10, 12 px medium, pill, 8 px apart |
| Icon button | `#ffffff` | `#1b1c1d` | 28x28 round, icon 14 |
| Nav row | active `#e1e1e2` | active `#232325` | 28 high plus 1 px gap, radius 8, icon 14, 13 px medium |
| List row | hover `#efeff0` | hover `#1a1a1b` | 44 high, radius 8, inset 8 from the panel edge |
| Selected row | `#e7e8f4` | `#1c1e37` | Neighbours join into one block |
| Group header | status tint over grey | same | 36 high, radius 8, count next to the name |
| Chip in a row | | border `#28282b` | 24 high, pill, 12 px, dot 9 |
| Filter bar | `#efeff0` | `#1a1a1b` | 46 high box; each filter is one 24 px block in four parts |
| Menu | `#ffffff`, border `#e8e8e8` | `#212122`, border `#3c3d40` | Radius 12, rows 32, inner highlight inset 6, radius 8 |
| Command palette | `#ffffff` | `#212122` | 720x450 at 117 px from the top, rows 46, **no scrim** |
| Create dialog | `#ffffff` | `#1a1a1b` | 750 wide at 117 px from the top, radius 21, scrim |
| Confirm dialog | `#ffffff` | `#1a1a1b` | 480 wide, radius 12, 32 px pill buttons |
| Tooltip | | `#212122` | 30 high, radius 8, 11 px text plus key caps |
| Toast | | `#212122` | 384x42 at the bottom right, radius 12 |
| Card on a board | | `#1a1a1b` on a `#0f0f10` column | 308 wide, about 8 px apart, no visible border |

Type (MEASURED): Inter. 13 px at weight 500 for titles and navigation, 12 px at 450 for metadata, 11 px for keys, counts and tooltips, 15/24 at 450 for descriptions, 24/32 at 600 for a page title. Body weight is 450, not 400.

Motion (MEASURED): colour changes 150 ms. **Menus and the command palette have no opening animation.** The dialog scales from 0.95 and fades in 300 ms; its scrim fades in 400 ms. Toasts move in 400 ms. First tooltip after about 460 ms, the next one at once.

### 1.4 Marketing site: keep it out

linear.app itself uses large display headings, dark full-bleed artwork, scroll animation, gradients and glow, and a separate landing-page rhythm. None of that is in the product. Lampblack has no hero type, no glow, no gradient text and no grain. Linear's mobile app has its own glass-like material ([article](https://linear.app/now/linear-liquid-glass)); owner decision 5 forbids that too.

### 1.5 What we may and may not reuse

A summary of published terms, not legal advice.

| Item | Allowed? | Reason |
|---|---|---|
| Ideas: inset panel, two bars, dense rows, keyboard first | Yes | General ideas, expressed our own way |
| Names, wordmark, logo, app icon | **No** | BRAND: proprietary, no implied relationship. "Linear" appears only in `docs/research` |
| Product icons, status glyphs, illustrations | **No** | Draw ours on a 14 px grid, or use Lucide (ISC) or Phosphor (MIT) |
| Copy, demo data, screenshots | **No** | Showcase text is written by us |
| Colour values and the theme formula | **No** | Ours come from our own OKLCH table in part 3 |
| Fonts | Inter and JetBrains Mono: yes, both OFL-1.1 (`@fontsource-variable/*` 6.0.0). Any commercial font: no | Font licence |

**Read this before going further.** TERMS 2.2 tells customers not to reverse engineer the service, not to make derivative works of it, and not to use it to build something that competes with it. We are not customers and never signed in, but the demo is part of the service. Therefore:

- We measured what a visitor sees and wrote it down as facts. We did not copy code or assets.
- An earlier research run rebuilt Linear's theme formula from its public bundle in a scratch script (`model.py`). **No Lampblack value comes from it.** Only its standard colour conversion was used, to compute the ratios of Linear's measured colours in 3.9. Do not move it into the repo.
- If Lampblack is ever published or sold, ask a lawyer first.

Safe README line: "Lampblack is an independent design system for dense, keyboard-first work tools. It is not affiliated with or endorsed by any other product."

## 2. Names

Checked on 2026-12-26: npm registry for the name and for `@name/ui`, a web search with "design system", and GitHub repository names. No trademark search was done.

| Name | npm | Clash check | Idea |
|---|---|---|---|
| **Lampblack** (recommended) | Free, scope too | Only tiny GitHub projects, one of them a set of dark Mac icons | The soot pigment in black ink. Works for the dark theme and for ink on paper |
| Quietfield | Free, scope too | None found, but close to the existing library "Quiet UI" | Structure you feel but do not see |
| Nightdesk | Free, scope too | Several small unrelated repositories | The night editors' desk: a queue and a keyboard |
| Hushwork | Free, scope too | None found | Calm working |
| Lamproom | Free, scope too | None found; lighting trade word | Next to Switchyard in tone |

Rejected: Homerow (a Mac keyboard app), Penumbra, Vesper, Understory, Inkstone, Undertone, Sotto and Gloaming (all taken on npm). Publish only under our own scope.

## 3. Tokens

Contract: `packages/ui/src/design/tokens.ts`, all 94 colour tokens and every other name. Colours are OKLCH and inside sRGB; hex is the rounded result. All values are ours (ASSUMED as design choices, contrast COMPUTED).

**Idea.** Neutral hue 290 with chroma .002 to .006: grey to the eye, never blue. Accent hue 288 (iris). Linear's accent is a bluer indigo, `#5e6ad2`; do not use that value.

### 3.1 Surfaces, text, lines

| Token | Light | Dark |
|---|---|---|
| `color-canvas` | `oklch(0.947 0.004 290)` #ededf0 | `oklch(0.135 0.004 290)` #08080a |
| `color-surface` | `oklch(0.985 0.002 290)` #fafafb | `oklch(0.182 0.004 290)` #121214 |
| `color-raised` | `#fff` | `oklch(0.217 0.004 290)` #1a1a1c |
| `color-sunken` | `oklch(0.962 0.003 290)` #f2f2f4 | `oklch(0.155 0.004 290)` #0c0c0e |
| `color-overlay` | `#fff` | `oklch(0.245 0.005 290)` #202023 |
| `color-chrome` | `oklch(0.985 0.002 290)` #fafafb | `oklch(0.182 0.004 290)` #121214 |
| `color-sidebar` | `oklch(0.947 0.004 290)` #ededf0 | `oklch(0.135 0.004 290)` #08080a |
| `color-scrim` | `rgb(0 0 0 / 0.28)` | `rgb(0 0 0 / 0.55)` |
| `color-text` | `oklch(0.205 0.005 290)` #171719 | `oklch(0.985 0.002 290)` #fafafb |
| `color-text-secondary` | `oklch(0.455 0.006 290)` #56565a | `oklch(0.735 0.006 290)` #a9a9ad |
| `color-text-tertiary` | `oklch(0.6 0.006 290)` #808084 | `oklch(0.565 0.006 290)` #767579 |
| `color-text-disabled` | `oklch(0.72 0.005 290)` #a4a4a7 | `oklch(0.44 0.006 290)` #525256 |
| `color-text-placeholder` | `oklch(0.515 0.006 290)` #67676b | `oklch(0.675 0.006 290)` #96969a |
| `color-link` | `oklch(0.475 0.19 288)` #5d3ebe | `oklch(0.775 0.115 288)` #b2aafb |
| `color-text-selection` | `oklch(0.53 0.19 288 / 0.24)` | `oklch(0.68 0.16 288 / 0.38)` |
| `color-separator` | `rgb(0 0 0 / 0.075)` | `rgb(255 255 255 / 0.07)` |
| `color-border` | `rgb(0 0 0 / 0.12)` | `rgb(255 255 255 / 0.115)` |
| `color-border-control` | `rgb(0 0 0 / 0.46)` | `rgb(255 255 255 / 0.37)` |

How to use the surfaces:

- `canvas` and `sidebar` are one colour: the frame. `surface` and `chrome` are one colour: the panel. The bars are part of the panel.
- `raised`: board cards, the inspector, fields. `sunken`: board columns, code, tracks. `overlay`: every floating layer.
- In dark, each step forward is lighter. In light, everything in front of the panel is white and is separated by a border and a shadow.
- `text-tertiary` and `text-disabled` never carry information: fold arrows, submenu arrows, separators.

### 3.2 Interaction, accent, brand

| Token | Light | Dark |
|---|---|---|
| `color-hover` | `rgb(0 0 0 / 0.035)` | `rgb(255 255 255 / 0.05)` |
| `color-active` | `rgb(0 0 0 / 0.08)` | `rgb(255 255 255 / 0.1)` |
| `color-selected` | `rgb(0 0 0 / 0.065)` | `rgb(255 255 255 / 0.105)` |
| `color-accent` | `oklch(0.53 0.19 288)` #6b4fd1 | `oklch(0.56 0.185 288)` #735ad8 |
| `color-accent-hover` | `oklch(0.48 0.185 288)` #5e41bd | `oklch(0.52 0.185 288)` #684ecb |
| `color-accent-active` | `oklch(0.43 0.17 288)` #5035a5 | `oklch(0.47 0.175 288)` #5b41b5 |
| `color-on-accent` | `#fff` | `#fff` |
| `color-accent-text` | `oklch(0.475 0.19 288)` #5d3ebe | `oklch(0.775 0.115 288)` #b2aafb |
| `color-accent-tint` | `oklch(0.945 0.026 288)` #ebebfe | `oklch(0.29 0.066 288)` #2a254a |
| `color-focus` | `oklch(0.53 0.19 288)` #6b4fd1 | `oklch(0.69 0.15 288)` #988af2 |
| `color-brand` | `oklch(0.205 0.005 290)` #171719 | `oklch(0.985 0.002 290)` #fafafb |
| `color-on-brand` | `#fff` | `oklch(0.135 0.004 290)` #08080a |
| `color-brand-text` | `oklch(0.205 0.005 290)` #171719 | `oklch(0.985 0.002 290)` #fafafb |
| `color-brand-tint` | `oklch(0.935 0.004 290)` #e9e9ec | `oklch(0.26 0.005 290)` #242426 |

- Neutral fills are transparent, so one value works on frame, panel and menu.
- Hover on the main button goes **darker** in both schemes, so white text stays above 4.5:1.
- Brand is ink: black on light, white on dark. Lampblack has no brand hue, so nothing competes with status or accent.

Private fills for controls that have a ground at rest (secondary button, tab, icon button):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--lb-fill` | `rgb(0 0 0 / .06)` | `rgb(255 255 255 / .06)` | Rest |
| `--lb-fill-hover` | `rgb(0 0 0 / .09)` | `rgb(255 255 255 / .1)` | Hover |
| `--lb-fill-active` | `rgb(0 0 0 / .13)` | `rgb(255 255 255 / .14)` | Pressed, open. Label must be `color-text` here |
| `--lb-overlay-high` | `#fff` | `oklch(0.28 0.005 290)` | Ground of menu, Select list and tooltip. In dark they lie lighter on a dialog, which has `color-overlay` |

The first light values were .04, .07 and .1. A quiet button then had only 1.09:1 against its ground, and nobody saw it.

### 3.3 Status and selection

| Token | Light | Dark |
|---|---|---|
| `color-success` | `oklch(0.545 0.13 152)` #208548 | `oklch(0.72 0.155 152)` #48c072 |
| `color-on-success` | `#fff` | `oklch(0.17 0.03 152)` #051309 |
| `color-success-text` | `oklch(0.455 0.11 152)` #146736 | `oklch(0.8 0.14 152)` #71d790 |
| `color-success-tint` | `oklch(0.955 0.032 152)` #e1f7e6 | `oklch(0.265 0.042 152)` #142b1b |
| `color-warning` | `oklch(0.79 0.15 84)` #e8b12d | `oklch(0.82 0.145 86)` #eebc43 |
| `color-on-warning` | `oklch(0.24 0.04 84)` #281d06 | `oklch(0.2 0.03 86)` #1c1505 |
| `color-warning-text` | `oklch(0.475 0.098 76)` #7b5304 | `oklch(0.85 0.125 86)` #f2c867 |
| `color-warning-tint` | `oklch(0.965 0.04 90)` #fef3d6 | `oklch(0.285 0.045 84)` #35280d |
| `color-danger` | `oklch(0.55 0.195 18)` #ca2844 | `oklch(0.56 0.19 18)` #cc3148 |
| `color-on-danger` | `#fff` | `#fff` |
| `color-danger-text` | `oklch(0.485 0.175 18)` #ac1e37 | `oklch(0.775 0.125 18)` #fb9497 |
| `color-danger-tint` | `oklch(0.955 0.02 18)` #fdebeb | `oklch(0.275 0.065 18)` #42181b |
| `color-info` | `oklch(0.535 0.105 234)` #1776a0 | `oklch(0.72 0.115 232)` #4db1e0 |
| `color-on-info` | `#fff` | `oklch(0.17 0.03 232)` #02121a |
| `color-info-text` | `oklch(0.465 0.092 236)` #146086 | `oklch(0.8 0.098 232)` #79c9f2 |
| `color-info-tint` | `oklch(0.955 0.022 232)` #e2f3fd | `oklch(0.27 0.042 236)` #0f2938 |
| `color-selection-focused` | `oklch(0.905 0.045 288)` #dddcfd | `oklch(0.305 0.075 288)` #2e2752 |
| `color-on-selection-focused` | `oklch(0.205 0.005 290)` #171719 | `oklch(0.985 0.002 290)` #fafafb |
| `color-selection-unfocused` | `oklch(0.915 0.004 290)` #e3e2e5 | `oklch(0.275 0.005 290)` #27272a |
| `color-on-selection-unfocused` | `oklch(0.205 0.005 290)` #171719 | `oklch(0.985 0.002 290)` #fafafb |
| `color-selection-range` | `oklch(0.935 0.031 288)` #e8e7fe | `oklch(0.265 0.054 288)` #24203e |
| `color-selection-cell` | `oklch(0.53 0.19 288)` #6b4fd1 | `oklch(0.69 0.15 288)` #988af2 |

- `selection-focused`: the selected row that also has the keyboard. `selection-range`: other rows of a multiple selection. `selection-unfocused`: the list lost the focus. `selection-cell`: 2 px outline of the active grid cell.
- Text on a selection keeps its own colour. Lampblack never puts white text on a full accent row; Cupertino does.

### 3.4 Categories

Each cell is the inside of `oklch(...)` and the hex.

| Category | Scheme | `-fill` | `-on-fill` | `-line` | `-muted` | `-text` |
|---|---|---|---|---|---|---|
| blue | light | `0.56 0.17 254` #1274d4 | `#fff` | `0.57 0.17 254` #1877d8 | `0.945 0.026 254` #e1eefe | `0.47 0.15 254` #005aac |
| | dark | `0.6 0.16 254` #2e81dc | `0.15 0.03 254` #030c17 | `0.62 0.165 254` #3187e6 | `0.28 0.058 254` #132a45 | `0.785 0.11 254` #87bdfe |
| orange | light | `0.575 0.155 44` #c05319 | `#fff` | `0.62 0.17 44` #d65c19 | `0.95 0.028 50` #ffeade | `0.485 0.13 44` #984112 |
| | dark | `0.7 0.155 48` #ea7c3d | `0.18 0.03 48` #1c0d06 | `0.665 0.16 46` #e16f31 | `0.28 0.05 48` #3d2112 | `0.81 0.11 52` #faad7d |
| teal | light | `0.53 0.09 196` #027c7d | `#fff` | `0.62 0.105 192` #0a9a96 | `0.95 0.024 196` #ddf4f4 | `0.45 0.075 196` #066263 |
| | dark | `0.7 0.11 192` #2eb4b0 | `0.17 0.03 196` #001314 | `0.66 0.11 190` #18a7a1 | `0.27 0.036 196` #0d2c2c | `0.81 0.095 190` #70d5ce |
| yellow | light | `0.82 0.155 90` #ebbe30 | `0.24 0.04 84` #281d06 | `0.655 0.134 82` #b98705 | `0.965 0.045 92` #fef3d2 | `0.475 0.095 82` #775607 |
| | dark | `0.83 0.15 90` #edc23e | `0.2 0.03 86` #1c1505 | `0.69 0.139 84` #c4920e | `0.285 0.045 86` #34280d | `0.86 0.13 90` #f2cd64 |
| purple | light | `0.535 0.19 308` #8c44c0 | `#fff` | `0.545 0.205 308` #9141c9 | `0.95 0.026 308` #f3eafc | `0.475 0.18 308` #7834a8 |
| | dark | `0.575 0.185 308` #9752cb | `#fff` | `0.6 0.19 308` #a058d5 | `0.285 0.07 308` #341f44 | `0.79 0.12 308` #d0a5f6 |
| pink | light | `0.57 0.19 352` #c43783 | `#fff` | `0.64 0.19 354` #de4f94 | `0.95 0.022 352` #fbe9f0 | `0.49 0.165 352` #a12a6a |
| | dark | `0.73 0.15 352` #ed7db2 | `0.18 0.035 352` #1d0b13 | `0.68 0.17 356` #e6659c | `0.28 0.06 352` #3f1b2c | `0.81 0.105 352` #f6a5c8 |
| green | light | `0.54 0.135 146` #2e833a | `#fff` | `0.61 0.15 146` #3a9a47 | `0.955 0.034 146` #e2f7e3 | `0.455 0.115 146` #21672c |
| | dark | `0.72 0.16 146` #58be64 | `0.17 0.03 146` #071307 | `0.68 0.16 146` #4ab257 | `0.265 0.043 146` #172b18 | `0.81 0.14 146` #82d989 |
| gray | light | `0.47 0.006 290` #5b5a5e | `#fff` | `0.58 0.006 290` #7a7a7e | `0.94 0.004 290` #ebebee | `0.44 0.006 290` #525256 |
| | dark | `0.7 0.006 290` #9e9ea2 | `0.15 0.004 290` #0b0b0d | `0.63 0.006 290` #89898d | `0.27 0.005 290` #262629 | `0.8 0.005 290` #bdbdc1 |

Work states and priority use categories. The contract has no tokens for them and needs none.

| State | Glyph (14 px, ours) | Colour |
|---|---|---|
| Backlog | Dashed ring | gray |
| Planned | Ring | gray |
| Started | Ring with half filled | yellow |
| In review | Ring with three quarters filled | teal |
| Done | Full disc with a check cut out | green |
| Blocked | Ring with a horizontal bar | orange |
| Cancelled | Full disc with a slash cut out | gray |

| Priority | Glyph | Colour |
|---|---|---|
| None | Short dash | `text-secondary` |
| Low, medium, high | Three rising bars, 1, 2 or 3 of them full, the rest at 35% | `text-secondary` |
| Urgent | Three full bars | `orange-text` |

Glyph rule: `-line` colours reach 3:1 on the panel, but light teal, yellow and green drop to 2.65 to 2.93 on a selected row. So glyphs use private `--lb-glyph-<category>`: the `-line` value, except in light teal `oklch(0.57 0.095 192)`, yellow `oklch(0.595 0.122 80)`, green `oklch(0.565 0.14 146)`. A glyph always has a name for screen readers and a tooltip.

### 3.5 Charts

Series take `-line` in the fixed contract order: blue, orange, teal, yellow, purple, pink. Six at most, then "Other". Checked with the palette validator on `#ffffff` and `#1a1a1c`: lightness, chroma, 3:1 contrast and colour blindness pass; worst neighbours purple and pink, ΔE 13.1 light, 13.3 dark.

| Scale | Light, low to high | Dark, low to high |
|---|---|---|
| Sequential (iris) | `#e3e1ff #bab3fe #9282f1 #6e53d4 #483194` | `#2d274f #493a8b #6a55c6 #9284eb #c1bbfc` |
| Diverging | `#016968 #50b0af #e8e7ea #f09866 #a84815` | `#58cdc9 #207f7e #353538 #ab572a #f6a069` |

In a heat map the value stands on the colour in `text`. The dark step 2 was `#218180`: only 4.46 against `text` (`#fafafb`), too little. `#207f7e` has 4.58 (CALCULATED).

A chart by state or priority uses the state colours and shows the glyph or the word next to each one.

### 3.6 Type

`font-ui` and `font-reading`: `"Inter Variable", Inter, ui-sans-serif, system-ui, sans-serif`. `font-mono`: `"JetBrains Mono Variable", ui-monospace, Menlo, monospace`. `weight-regular` **445**, `weight-medium` **500**, `weight-strong` **600**. They need the variable font; the fallback rounds 445 to 400. Not 450: Inter has no Arabic or Japanese letters, and from 450 on Chromium on a Mac takes the bold cut of the system font for them (MEASURED). In Inter nobody sees the difference.

| Ramp `ui` | Size/line | Use |
|---|---|---|
| `xs` | 11/14 | Key caps, counts in navigation, chart ticks |
| `sm` | 12/16 | Metadata, chips, tabs, field labels, section labels |
| `md` | 13/18 | Body: rows, menus, navigation, fields |
| `lg` | 15/22 | Dialog title, section title in a page |
| `xl` | 18/24 | Title field in a create dialog |
| `2xl` | 24/32 | Page title in the content, big number |

| Ramp `reading` | Size/line | Use |
|---|---|---|
| `sm` | 13/20 | Captions, quoted text |
| `md` | 15/24 | Paragraph |
| `lg` | 17/26 | Lead paragraph |
| `xl` | 19/28 | Heading 3 |
| `2xl` | 24/32 | Heading 2, document title in the app |
| `3xl` | 30/38 | Heading 1 of a long document |

Letter spacing: 0 up to 13 px, `-0.005em` at 15 to 19, `-0.012em` from 24. `font-optical-sizing: auto`. Numbers in columns, ids, dates and counts: `tabular-nums`. Mono only for code, paths and raw ids in a table, never as decoration.

### 3.7 Space, shape, size

| Token | Value | Token | Value |
|---|---|---|---|
| `space-2xs` `xs` `sm` `md` | 2, 4, 8, 12 | `space-lg` `xl` `2xl` `3xl` | 16, 24, 32, 56 |
| `radius-sm` | 4: checkbox, key cap | `radius-md` | 6: row, menu item, field, nav item |
| `radius-lg` | 10: panel, menu, card, toast | `radius-xl` | 16: dialog, command palette |
| `radius-full` | 9999 | `--lb-radius-control` | `var(--ui-radius-full)` |
| `icon-sm` `icon-md` | 14, 16 | `target-size` | 24 (44 for a coarse pointer) |
| `toolbar-height` | 44 | `--lb-view-bar` | 44 |
| `sidebar-width` | 240 | `sidebar-rail-width` | 48 (unused by default) |
| `inspector-width` | 320 | `--lb-panel-gap` | 8 |
| `sticky-offset` | 0; the app shell adds its bars | `--lb-nav-row` | 28, plus 1 px gap |

Menus are concentric: outer radius 10 = item radius 6 + inset 4.

| Density | `row` | `pane-padding` | `--lb-nav-row` |
|---|---|---|---|
| compact | 36 | 12 | 26 |
| **regular** (default) | 44 | 16 | 28 |
| relaxed | 52 | 24 | 32 |

| Row token | Height | For |
|---|---|---|
| `row-xs` | 24 | Tree, code outline, log line |
| `row-sm` | 28 | Navigation, property list |
| `row-md` | 32 | Menu item, data grid |
| `row-lg` | 36 | Group header, compact list |
| `row-xl` | 44 | List row, command palette item |

| Control | Height | Horizontal padding | Text | Icon | Coarse pointer |
|---|---|---|---|---|---|
| `xs` | 20 | 6 | 11 | 12 | 28 |
| `sm` | 24 | 8 | 12 | 14 | 32 |
| `md` | 28 | 10 | 12 | 14 | 40 |
| `lg` | 32 | 14 | 13 | 16 | 44 |

With a coarse pointer `row` is 52 and `target-size` is 44. An `xs` control extends its hit area to 24 px without changing its look.

### 3.8 Elevation and motion

Shadows are black with low alpha. Every floating layer also has a 1 px `color-border` ring; in dark the ring does most of the work.

| Token | Light | Dark |
|---|---|---|
| `shadow-control` | `0 1px 1px rgb(0 0 0 / .05)` | `0 1px 1px rgb(0 0 0 / .3)` |
| `shadow-raised` | `0 1px 1px rgb(0 0 0 / .04), 0 2px 6px -1px rgb(0 0 0 / .05)` | `0 1px 1px rgb(0 0 0 / .3), 0 2px 6px -1px rgb(0 0 0 / .25)` |
| `shadow-overlay` | `0 1px 1px rgb(0 0 0 / .06), 0 4px 10px rgb(0 0 0 / .05), 0 12px 28px -4px rgb(0 0 0 / .1)` | `0 1px 1px rgb(0 0 0 / .3), 0 4px 10px rgb(0 0 0 / .25), 0 12px 28px -4px rgb(0 0 0 / .4)` |
| `shadow-dialog` | `0 2px 4px rgb(0 0 0 / .06), 0 12px 32px rgb(0 0 0 / .12), 0 24px 64px rgb(0 0 0 / .12)` | `0 2px 4px rgb(0 0 0 / .3), 0 12px 32px rgb(0 0 0 / .35), 0 24px 64px rgb(0 0 0 / .4)` |

Light and dark have the same number of layers with the same sizes, and only other colours: `pnpm gen` refuses anything else.

| Token | Value | Use |
|---|---|---|
| `duration-fast` | 100 ms | Colour going back to rest, focus ring |
| `duration-base` | 200 ms | Dialog, scrim, selection bar, fold |
| `duration-slow` | 300 ms | Toast, sidebar opening, board card moving |
| `ease-standard` | `cubic-bezier(0.2, 0.6, 0.35, 1)` | Everything small |
| `ease-emphasized` | `cubic-bezier(0.16, 1, 0.3, 1)` | Dialog, toast, sidebar |

Reduced motion: all durations 0. More contrast: `separator` takes the value of `border`, `border` that of `border-control`, `text-secondary` that of `text`, `text-tertiary` that of `text-secondary`, and whatever is on, open or highlighted gets a 1 px ring in `text` (`--lb-on-edge`): tab, toggle, selected sidebar item, row in a menu. Forced colours: keep `outline` for focus and a transparent 1 px border on fills. Print: light scheme, no shadow, no inset panel, no bars.

### 3.9 Contrast

WCAG 2 ratios, light / dark, transparent colours mixed with the ground first. 161 pairs were computed. **All text pairs reach 4.5:1 and all control edges, chart lines and focus rings reach 3:1** on the grounds listed. The two exempt tokens are at the end.

| Text | canvas | surface | raised | sunken | overlay |
|---|---|---|---|---|---|
| `text` | 15.32 / 19.18 | 17.16 / 17.94 | 17.90 / 16.66 | 16.01 / 18.74 | 17.90 / 15.58 |
| `text-secondary` | 6.25 / 8.54 | 7.00 / 7.99 | 7.31 / 7.42 | 6.53 / 8.34 | 7.31 / 6.94 |
| `text-placeholder` | 4.82 / 6.79 | 5.40 / 6.35 | 5.63 / 5.90 | 5.04 / 6.63 | 5.63 / 5.51 |
| `link` | 6.20 / 9.56 | 6.95 / 8.94 | 7.25 / 8.30 | 6.48 / 9.34 | 7.25 / 7.77 |
| `success-text` | 5.95 / 11.27 | 6.66 / 10.54 | 6.95 / 9.79 | 6.21 / 11.00 | 6.95 / 9.15 |
| `warning-text` | 5.83 / 12.61 | 6.53 / 11.79 | 6.82 / 10.95 | 6.10 / 12.31 | 6.82 / 10.24 |
| `danger-text` | 6.00 / 9.32 | 6.72 / 8.72 | 7.01 / 8.10 | 6.27 / 9.11 | 7.01 / 7.57 |
| `info-text` | 5.90 / 10.91 | 6.61 / 10.20 | 6.89 / 9.47 | 6.16 / 10.66 | 6.89 / 8.86 |

`accent-text` is equal to `link`.

| On an interaction ground | Ratio | On a selection | Ratio |
|---|---|---|---|
| text on canvas + hover | 14.24 / 17.64 | text on selection-focused | 13.41 / 13.17 |
| text on canvas + selected | 13.33 / 15.22 | text-secondary on selection-focused | 5.47 / 5.87 |
| text on surface + hover | 15.86 / 15.96 | accent-text on selection-focused | 5.43 / 6.57 |
| text on surface + active | 14.35 / 13.73 | text on selection-unfocused | 13.88 / 14.28 |
| text on overlay + hover | 16.57 / 13.53 | text-secondary on selection-unfocused | 5.66 / 6.36 |
| text on overlay + active | 15.02 / 11.55 | accent-text on selection-unfocused | 5.62 / 7.12 |
| text on overlay + selected | 15.43 / 11.37 | text on selection-range | 14.74 / 14.90 |
| text-secondary on canvas + hover | 5.81 / 7.85 | text-secondary on selection-range | 6.02 / 6.64 |
| text-secondary on canvas + selected | 5.44 / 6.78 | accent-text on selection-range | 5.97 / 7.43 |
| text-secondary on surface + hover | 6.47 / 7.11 |  |  |
| text-secondary on surface + active | 5.86 / 6.12 |  |  |
| text-secondary on overlay + hover | 6.76 / 6.03 |  |  |
| text-secondary on overlay + active | 6.13 / 5.14 |  |  |
| text-secondary on overlay + selected | 6.30 / 5.07 |  |  |
| text-placeholder on overlay + hover | 5.21 / 4.79 |  |  |
| danger-text on surface + hover | 6.21 / 7.75 |  |  |
| danger-text on overlay + hover | 6.49 / 6.58 |  |  |

| Text on a solid fill | Ratio | Text on a tint | Ratio |
|---|---|---|---|
| on-accent on accent | 5.73 / 5.02 | accent-text on accent-tint | 6.16 / 6.86 |
| on-accent on accent-hover | 7.08 / 5.93 | text on accent-tint | 15.21 / 13.77 |
| on-accent on accent-active | 8.77 / 7.32 | text-secondary on accent-tint | 6.21 / 6.13 |
| on-brand on brand | 17.90 / 19.18 | brand-text on brand-tint | 14.78 / 14.85 |
| on-success on success | 4.66 / 8.21 | text on brand-tint | 14.78 / 14.85 |
| on-warning on warning | 8.48 / 10.28 | text-secondary on brand-tint | 6.03 / 6.61 |
| on-danger on danger | 5.39 / 5.12 | success-text on success-tint | 6.17 / 8.50 |
| on-info on info | 5.08 / 7.86 | text on success-tint | 15.90 / 14.47 |
|  |  | text-secondary on success-tint | 6.49 / 6.44 |
|  |  | warning-text on warning-tint | 6.17 / 9.06 |
|  |  | text on warning-tint | 16.20 / 13.78 |
|  |  | text-secondary on warning-tint | 6.61 / 6.14 |
|  |  | danger-text on danger-tint | 6.10 / 7.10 |
|  |  | text on danger-tint | 15.57 / 14.61 |
|  |  | text-secondary on danger-tint | 6.35 / 6.51 |
|  |  | info-text on info-tint | 6.06 / 8.21 |
|  |  | text on info-tint | 15.75 / 14.44 |
|  |  | text-secondary on info-tint | 6.43 / 6.43 |

| Category | on-fill on fill | text on muted | text on surface | text on overlay | line on surface | line on raised |
|---|---|---|---|---|---|---|
| blue | 4.69 / 4.95 | 5.84 / 7.43 | 6.58 / 9.57 | 6.87 / 8.31 | 4.31 / 5.11 | 4.50 / 4.75 |
| orange | 4.67 / 6.71 | 5.83 / 7.96 | 6.49 / 10.10 | 6.77 / 8.77 | 3.73 / 5.81 | 3.89 / 5.40 |
| teal | 5.02 / 7.50 | 6.24 / 8.56 | 6.86 / 10.78 | 7.16 / 9.36 | 3.31 / 6.31 | 3.46 / 5.86 |
| yellow | 9.41 / 10.69 | 6.08 / 9.41 | 6.46 / 12.20 | 6.73 / 10.60 | 3.08 / 6.65 | 3.22 / 6.18 |
| purple | 5.67 / 4.79 | 6.30 / 7.29 | 7.05 / 9.26 | 7.35 / 8.04 | 5.29 / 4.32 | 5.52 / 4.01 |
| pink | 4.97 / 7.37 | 5.90 / 7.93 | 6.59 / 9.92 | 6.87 / 8.62 | 3.56 / 5.98 | 3.72 / 5.55 |
| green | 4.75 / 8.11 | 6.13 / 8.77 | 6.62 / 10.90 | 6.91 / 9.47 | 3.42 / 6.95 | 3.56 / 6.45 |
| gray | 6.84 / 7.37 | 6.54 / 8.06 | 7.46 / 9.99 | 7.78 / 8.68 | 4.10 / 5.37 | 4.27 / 4.99 |

| Not text (3:1) | Ratio | Exempt, decoration only | Ratio |
|---|---|---|---|
| border-control on surface | 3.44 / 3.46 | text-tertiary on surface | 3.77 / 4.09 |
| border-control on raised | 3.45 / 3.46 | text-tertiary on overlay | 3.93 / 3.55 |
| border-control on overlay | 3.45 / 3.43 | text-disabled on surface | 2.38 / 2.41 |
| border-control on sunken | 3.39 / 3.41 | text-disabled on overlay | 2.49 / 2.09 |
| focus on canvas | 4.90 / 6.91 |  |  |
| focus on surface | 5.49 / 6.46 |  |  |
| focus on raised | 5.73 / 6.00 |  |  |
| focus on overlay | 5.73 / 5.61 |  |  |
| focus on selection-focused | 4.29 / 4.75 |  |  |
| accent (fill edge) on surface | 5.49 / 3.73 |  |  |
| accent (fill edge) on raised | 5.73 / 3.46 |  |  |
| accent (fill edge) on overlay | 5.73 / 3.24 |  |  |

One combination to avoid: `text-secondary` on `--lb-fill-active` inside a menu in dark is 4.48. Pressed and open controls use `color-text`.

Where Linear is below AA and what we do (MEASURED colours, ratios computed):

| Linear today | Ratio, light / dark | Lampblack |
|---|---|---|
| Label on the main button | **3.92** / 4.68 | Darker accent: 5.73 / 5.02 |
| Faint text: placeholders, secondary counts | **2.58 / 2.59** | Placeholder 5.40 / 6.35; faint is decoration only |
| Focus outline: 1 px, accent | 3.75 / 3.98 | 2 px, 5.49 / 6.46 |
| Title and filter fields have no edge at all | none | Form fields: 1 px `border-control`, 3.4 or more |
| 11 px tooltip text | size, not contrast | 12 px |

## 4. Recipes

Notes for all recipes:

- "Focus" means `:focus-visible`: `outline: 2px solid var(--ui-color-focus)`, offset 2 px on filled controls, offset -2 px (inside) on rows, nav items, menu items and cells.
- Hover colours appear **at once** and fade back in 100 ms: put `transition` on the rest state and `transition-duration: 0s` on `:hover`.
- Disabled: `color-text-disabled`, no fill change on hover, `cursor: default`. Never opacity on a whole component.
- Slot names are those in the `*.spec.ts` files. Names marked *new* do not exist yet.

### 4.1 Button (`button`)

Pill (`--lb-radius-control`), weight 500, sizes from 3.7, gap 6. No border, no shadow except on primary.

| Variant | Rest | Hover | Active | Disabled |
|---|---|---|---|---|
| `secondary` | `--lb-fill`, `text` | `--lb-fill-hover` | `--lb-fill-active` | `--lb-fill`, `text-disabled` |
| `primary` | `accent`, `on-accent`, `shadow-control` | `accent-hover` | `accent-active`, no shadow | `--lb-fill`, `text-disabled` |
| `ghost` | none, `text` | `color-hover` | `color-active` | none, `text-disabled` |
| `secondary` + danger | `--lb-fill`, `danger-text` | `danger-tint` | `danger-tint` plus `color-active` | as secondary |
| `primary` + danger | `danger`, `on-danger` | `color-mix(in oklab, var(--ui-color-danger) 90%, black)` | 82% | as primary |
| `ghost` + danger | none, `danger-text` | `danger-tint` | `danger-tint` plus `color-active` | as ghost |

Loading: the label stays in place at zero opacity, the 14 px spinner is centred, the width does not change. Icon 14 (16 at `lg`), `text-secondary` in secondary and ghost, inherits in primary; the side with an icon loses 2 px padding. At most one primary per region, and in lists there is none: the page action is a ghost button with a plus.

### 4.2 IconButton (`icon-button`)

A circle as wide as it is high. Icon `text-secondary`, `text` on hover, open or pressed.

| Variant | Rest | Hover | Active | Pressed / open |
|---|---|---|---|---|
| `ghost` | none | `color-hover` | `color-active` | `color-active`, icon `text` |
| `secondary` (view bar) | `--lb-fill` | `--lb-fill-hover` | `--lb-fill-active` | `--lb-fill-active` |
| `primary` | `accent` | `accent-hover` | `accent-active` | `accent-active` |

Changed from default (a filter is set, display options differ): a 6 px `accent` dot at the top right with a 2 px `surface` ring, plus text in the label ("Filter, 1 active"). Needs C9.

### 4.3 Select (`select`)

| Appearance | Trigger |
|---|---|
| `form` | Height of the control, radius 6, `raised` ground, 1 px inset `border-control`, padding 8 left and 6 right, arrow 14 in `text-secondary`. Hover: ground plus `color-hover`. Open or focus: 2 px `focus` ring, offset 0, replaces the edge. Invalid: 1 px `danger` edge. Read-only: no ground, `separator` edge, no arrow |
| `cell` | No edge or ground. Fills the cell, padding 8. Hover `color-hover`; open `selection-cell` outline |
| `chip` | Pill, 24, 1 px `border`, 12 px, `text-secondary`. Hover: edge `border-control`, `text`. Open: `--lb-fill-active` |

Popup: `--lb-overlay-high`, radius 10, 1 px `border` ring, `shadow-overlay`, inset 4, 4 px wider than the trigger on both sides, so that its words stand below the words of the trigger, 4 px below it, at most 320 high. Item: `row-md` 32, radius 6, padding 8, gap 8. Highlighted: `color-active`. Selected: check 14 **on the right**, text stays regular. Description: second line 12 px, row grows to 44. Group label: 12/16 medium, `text-secondary`, padding 8 top and 4 bottom. Disabled item: `text-disabled`. No animation.

### 4.4 Dialog (`dialog`)

- `overlay` ground, radius 16, 1 px `border` ring, `shadow-dialog`. Widths: `sm` 400, `md` 560, `lg` 760, at most the window minus 24.
- The viewport is anchored to the **top**: `align-items: start; padding-top: min(13vh, 120px)`. The dialog grows downward and its title never moves.
- Header: padding 16 20 0, title 15/22 at 600, description 13/18 `text-secondary`. Body: padding 12 20, scrolls by itself with a 1 px `separator` at a scrolled edge. Footer: padding 12 16 16, right aligned, gap 8, `lg` buttons, **no line above it**. Close: ghost IconButton 28, 12 from the corner.
- Backdrop: `scrim`. Opening: backdrop opacity and dialog opacity plus `scale(.97)` to 1, 200 ms `ease-emphasized`. Closing: 100 ms, opacity only.
- `sheet` presentation is not used. Below 700 px: 8 px from the edges, same radius, buttons share the width.

### 4.5 ConfirmDialog (`confirm-dialog`)

As Dialog with these differences: 400 wide, no close button, no icon for `neutral`; for `danger` a 16 px `danger-text` icon stands before the title on the same line. Title 15/22 at 600, description 13/18, 4 apart. Footer: cancel (`secondary`) and confirm (`primary`, tone from the prop), `lg`. The confirm button of a neutral dialog has the first focus; a danger dialog starts on cancel. Typed confirmation: field below the description with 12 above, confirm stays disabled until it matches. Error: 12/16 `danger-text` with an icon, above the footer. A second dialog on top of a first one keeps the first visible under the scrim.

### 4.6 Tooltip (`tooltip`)

`--lb-overlay-high` ground, 1 px `border` ring, `shadow-overlay`, radius 6, padding 5 8, 12/16 at `weight-regular`, `text`. Not inverted. At most 260 wide. Shortcut: key caps at the right, 8 from the text. One cap per key, 2 px apart: at least 16x16, radius 4, padding 0 3, 1 px `border`, 11 px, `text-secondary`; "then" between two strokes is plain text (C4). First tooltip after 450 ms, next ones at once, no animation, no arrow.

### 4.7 Field (`field`) and TextField (`text-field`)

- Label 12/16 medium `text-secondary`, 4 above the control. Horizontal: label left on the control's centre line, control right aligned, `row-lg` 36, no line between rows inside a group. Description 12/16 `text-secondary`, 4 below. Error replaces the description: 12/16 `danger-text` plus icon. Required: a word or a `danger-text` mark, never only colour.
- `form`: radius 6, `raised` ground, 1 px inset `border-control`, padding 8, placeholder colour from the token. Hover: ground plus `color-hover`. Focus: 2 px `focus` at offset 0. Invalid: `danger` edge, and the focus ring stays iris. Disabled: `sunken` ground, `separator` edge. Read-only: no ground, `separator` edge, normal text.
- `cell`: no edge; focus shows the cell outline. `chip`: pill, 24, `border`.
- `kind="search"` inside `sidebarBar`: no `border-control` edge at rest, ground `color-hover`, magnifier 14, hint cap "/" at the right. Its words identify it, so the 3:1 edge is not needed; on focus it gets the normal ring.
- The title field of a create dialog is a borderless `lg` field at 18/24 weight 600 (an appearance we do not have, C10).

### 4.8 AppShell (`app-shell`)

```css
@layer components {
  @scope ([data-design='lampblack']) to (:scope [data-design]) {
    :scope[data-slot='app-shell'] {
      background: var(--ui-color-canvas);
    }

    [data-slot='app-shell-column'] {
      margin: var(--lb-panel-gap) var(--lb-panel-gap) var(--lb-panel-gap) 0;
      background: var(--ui-color-surface);
      border: 1px solid var(--ui-color-separator);
      border-radius: var(--ui-radius-lg);
      overflow: clip;
    }

    [data-pane='sidebar'][data-state='closed'] ~ [data-slot='app-shell-column'] {
      margin-inline-start: var(--lb-panel-gap);
    }
  }
}
```

The page, a `design-root`, the `app-shell` and the `portal-scope` each carry `data-design`, so each is the root of its own scope. A rule for such an element, or for `[data-narrow]`, needs `:scope`: without it the rule matches nothing (MEASURED in Chromium), and `pnpm check` does not see it.

- `sidebarBar`: 44 high and aligned with the location bar (it starts 8 lower, so its padding does too). Row 1: brand. Row 2: search. The account stands in the footer of the sidebar: two names do not fit in 240.
- `contentBar` row 1, location bar: 44, 1 px `separator` below, padding 8 end and 16 start. Breadcrumbs and title left, page actions right.
- `contentBar` row 2, view bar: 44, **no line**, padding 8. `views` left, `viewActions` right. A page without them has no second bar.
- With the sidebar closed (`closed`): account at the end of row 1, search at the end of row 2, and the brand is left out. Search is then 200 wide.
- There is no `pageHeader` region. Only the *content* may repeat the title in large type, on a document or a detail page.
- Inspector: inside the panel. Its pane is a `raised` card with radius 6, 1 px `separator`, 4 from the panel edges. It starts below the view bar.
- Resizer: invisible 8 px strip on the gap between sidebar and panel. Hover or drag: a 2 px line in `border`, `focus` when it has the keyboard.
- Below 700 px: panel margin, radius and border are 0; the sidebar is a drawer on `canvas`, 288 wide, with the scrim.
- `data-window="inactive"`: no change. This is a web app, not a window.

### 4.9 Sidebar (`sidebar`)

- Ground `sidebar`, no line to the panel, padding 8. Item: 28 high, 1 px apart, radius 6, padding 8, icon 14, gap 8, 13/18 at 500.

| State | Ground | Text and icon |
|---|---|---|
| Rest | none | `text-secondary` |
| Hover | `color-hover` | `text` |
| Active | `color-active` | `text` |
| Selected | `color-selected` | `text`; no accent, no bar at the side |
| Disabled | none | `text-disabled` |

- Section: label 12/16 medium `text-secondary`, 16 above and 4 below, fold arrow right after the text; the arrow shows on hover or focus and always while folded. Section action (plus) at the right on hover (C5).
- Nested items (C5): indent 16 per level; from level 2 a 1 px `separator` guide line under the parent's icon centre.
- Badge: 11 px tabular `text-secondary`, no pill. The list fades out over 24 px where it is cut at the bottom.

### 4.10 Toolbar (`toolbar`) and Breadcrumbs (`breadcrumbs`)

- Toolbar: `md` controls, gap 4 in the location bar (ghost) and 6 in the view bar (secondary). No group outline. Separator: 1x16 `border`, 4 at both sides. When space runs out, actions go into a "More" menu, the main one last.
- Breadcrumbs: 13/18 at 500. Links `text-secondary`, hover `text` on `color-hover`, radius 6, padding 2 4. Separator: small angle in `text-tertiary`. An icon in its category colour may stand before a crumb. Truncate the middle first.
- Without room for the whole path, `ui` shows only the way back, with an arrow before it: slot `breadcrumbs-back`, `text-tertiary`, `icon-sm` (ADR 2).
- The path stops before the page itself (`appShell.breadcrumbs: 'parents'`), and the `h1` follows the last separator, 13/18 at 500 in `text`. `ui` says `aria-current` on it. No CSS hides a crumb. In a `Breadcrumbs` outside the shell the current page is `text`.
- Beside the history buttons the arrow of that way back is left out, and a name that does not fit becomes three dots (`data-cut` of `ui`).
- `views`: until `Tabs` exists they are the free pills of 4.16, gap 6.
- `primaryLabel`: the main action is a pill with its name between ghost icons, with 8 before and after it.
- Sidebar item with a tone (A7): only the icon gets the colour (`warning-text`, `danger-text`), its words stay neutral. `struck`: a 1 px line through the name in `text-secondary`.

### 4.11 List rows and group headers (*new* `list`)

Row, left to right: check box 14 (hover, focus or any selection), priority, id 13 px tabular `text-secondary` in a fixed column, state glyph, title 13/18 at 500, then a flexible gap, chips, avatar 18, date 12 px right aligned in a fixed column.

| State | Look |
|---|---|
| Rest | No ground, no line between rows |
| Hover or active row | `color-hover`, radius 6, 8 from the panel edges; check box appears |
| Keyboard focus | The same plus the 2 px inner ring |
| Selected | `selection-range`; the focused one `selection-focused`; neighbours join: inner corners are square |
| Selected, list without focus | `selection-unfocused` |
| Dragged | `overlay` ground, `shadow-overlay`, a 2 px `focus` line shows the target |
| Loading | Skeleton bars at the final positions, `color-hover`, no shimmer |

- Chips give way from the right to the left when space is short; then the id; the title never drops under 200 px.
- Chip: 24, pill, 1 px `border`, 12/16, `text-secondary`, dot 8 or icon 14, gap 6. Hover: edge `border-control`, text `text`. At most three, then "+2".
- Group header: `row-lg` 36, radius 6, 8 from the edges, sticky. Ground `linear-gradient(90deg, color-mix(in oklab, var(--ui-color-<category>-muted) 60%, transparent), transparent 60%)` over opaque `surface` plus `color-hover`. Fold arrow, glyph, name 13 at 500, count 12 `text-secondary` ("2 of 11" with a filter), plus button at the right. 0 above the first row, 8 between groups.
- Selection bar: floating pill, 44 high, centred, 16 from the panel's bottom, `overlay`, ring, `shadow-overlay`. "2 selected", up to three actions, "Actions" with its shortcut, close. It comes up 8 px in 200 ms and covers no row at the end of the list: the list gets 72 px bottom padding.
- Board: columns 320 on `sunken`, radius 10, gap 8. Card: `raised`, radius 6, padding 10 12, gap 6, `shadow-raised`; light adds a 1 px `separator`. Header as a group header without tint.

### 4.12 Menu and context menu (*new* `menu`)

Same surface as the Select popup. Item 32, icon 14 `text-secondary`, label 13 at `weight-regular`, shortcut at the right as plain 11 px text without caps, submenu arrow `text-tertiary`. Highlighted `color-active` with icon `text`. Danger item: `danger-text`; highlighted `danger-tint`. Separator: 1 px over the full width, 4 above and below. Long menus start with a borderless filter field, 36 high, with a `separator` below. Submenu: opens after 100 ms of pointer rest or at once with the arrow key, 4 overlap, with a safe triangle. Width 180 to 320.

### 4.13 Command palette (*new* `command`)

640 wide, at most 440 high, `padding-top: min(13vh, 120px)`, radius 16, `overlay`, ring, `shadow-dialog`, **no scrim**, no animation. Context chip ("2 items") above the field if something is selected. Field: 48 high, 15/22, no edge, no ring because it is the only focus. Item: 44, inset 4, radius 6, icon 16, label 13 at `weight-regular`, detail `text-secondary`, key caps at the right. First item highlighted from the start; highlight `color-active`. Group label as in a menu. Empty: one line in `text-secondary` with the typed words. Loading: a 2 px moving line under the field; results never jump. Esc goes one level back, then closes.

### 4.14 Filter bar (*new* `filter-bar`)

- Only visible with at least one filter. 44 high box, 8 from the panel edges, radius 6, `color-hover`, 1 px `separator`, padding 10, gap 8. It wraps and grows.
- One filter is one block with parts: property, operator, value, remove. 24 high, radius 6, `raised`, 1 px `border`, 1 px `border` between the parts, 12 px. Operator `text-secondary`. Each part is a button with its own menu; hover `color-hover` on that part only. Remove: icon 12, hit area 24.
- "+" after the last block. Right: "Clear" (`ghost` `sm`), "Save view" (`secondary` `sm`).
- Block with an error: edge `danger`, icon and words. The button in the view bar shows the dot from 4.2 and is pressed while its menu is open.

### 4.15 Table and data grid (*new* `table`)

- Rows `row-md` 32 in a grid, 36 in a settings table, 44 in a page list. Header 32, 12/16 medium `text-secondary`, opaque ground, 1 px `separator` below, sort arrow after the word.
- Plain table: no lines at all, hover as a list row. Data grid: 1 px `separator` rows and columns. Never zebra.
- Numbers right, tabular. Total row: top line `border`, weight 500.
- Active cell: 2 px `selection-cell` outline inside. Range: `selection-range`. Editing: `raised` ground, same outline. Invalid cell: 1 px `danger` outline and a corner mark. Frozen column: opaque, 1 px `border` at its edge while scrolled.

### 4.16 Tabs (*new* `tabs`)

Pills in a row, `md` 28, gap 6, 12/16 at 500, no container, no sliding underline.

| State | Ground | Text |
|---|---|---|
| Rest | `--lb-fill` | `text-secondary` |
| Hover | `--lb-fill-hover` | `text` |
| Selected | `--lb-fill-active` | `text` |
| Disabled | none | `text-disabled` |

The difference between selected and rest is below 3:1, so `aria-selected` and the brighter text go with it, and more contrast adds a ring. A segmented control uses the same pills with equal widths. Tabs that do not fit go into a "More" menu; the selected one always stays visible.

### 4.17 Toast (*new* `toast`)

Bottom right, 16 from the window edge, 360 wide, at least 40 high, `overlay`, radius 10, ring, `shadow-overlay`, padding 12. Icon 14, 13/18 at 500, optional second line `text-secondary`, one text action in `accent-text`, close 24. Status only through icon and words; the ground stays neutral. Comes up 8 px in 300 ms, leaves in 100. Stays 5 s, stops while hovered or focused, errors stay. At most three, stacked with 8 between them.

### 4.18 Charts (*new* `chart`)

- Colours from 3.5. Bars at most 24 wide, 2 px `surface` gap between stacked parts, top corners radius 2. Lines 2 px, no fill below, points only on hover.
- Grid: horizontal, 1 px dashed `separator`; the zero line solid `border`. Axis text 11 px `text-secondary`, tabular, **value axis at the right**, near the newest data.
- Legend for two or more series, above the plot, with glyph or dot plus name. Tooltip: menu surface, date on top, then name and value in columns. Crosshair 1 px `border`.
- Hover on a bar: others go to 45%. Click filters the list next to it. A table under the chart shows the same numbers and shares the hover.
- No animation at load. Empty: the axes stay, with one line of text in the middle.

## 5. `DesignDefinition`

```ts
export const lampblack = defineDesign({
  id: 'lampblack',
  name: 'Lampblack',
  icons, // drawn for this design or Lucide at 1.5 px stroke; 14 px grid
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 450, offset: 6 },
    formSection: { fieldOrientation: 'horizontal' },
    appShell: {
      collapsedSidebar: 'hidden',
      sidebarRange: [208, 320],
      inspectorRange: [280, 480],
      regular: {
        sidebarBar: {
          rows: [{ start: ['brand'] }, { start: ['search'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentBar: {
          rows: [
            { start: ['sidebarToggle', 'history', 'breadcrumbs', 'title'], end: ['actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'primaryLabel',
        },
        omit: [],
      },
      // No sidebar: the person and search move into the panel, and the path says enough without the brand.
      closed: {
        contentBar: {
          rows: [
            {
              start: ['sidebarToggle', 'history', 'breadcrumbs', 'title'],
              end: ['actions', 'inspectorToggle', 'account'],
            },
            { start: ['views'], end: ['viewActions', 'search'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'primaryLabel',
        },
        omit: ['brand'],
      },
      // The title stands right after the path and ends it.
      breadcrumbs: 'parents',
      narrow: {
        contentBar: {
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['actions', 'inspectorToggle'] },
            { start: ['views'], end: ['search', 'viewActions'] },
          ],
          controlSize: 'lg',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'lg', toolbarDisplay: 'icon' },
        omit: ['brand', 'breadcrumbs', 'history'],
      },
    },
  },
});
```

All three layouts pass `checkShellLayout`, and the definition passes TypeScript, in a scratch copy with A3 to A6. The delay is MEASURED at about 460 ms, rounded. The ranges are ASSUMED.

Icon choices: `selectArrow` one chevron down; `disclosure` a thin angle, as heavy as the other signs; `breadcrumbSeparator` a thin angle; `sidebar` and `inspector` a rounded rectangle with a filled strip; `spinner` an arc of 270 degrees, 1.5 px, one turn in 800 ms.

## 6. Interaction

| Trait | Rule | Evidence |
|---|---|---|
| Everything has a key | Each action is in the palette, in a menu and has a shortcut that the tooltip shows | DEMO, DOCS |
| Common keys | `Mod+K` palette, `/` search, `F` filter, `C` create, `X` select, `Shift+X` range, `J` `K` or arrows, `Space` peek, `Mod+B` list or board, `G` then a letter to go somewhere | DOCS, DEMO. The app owns the bindings, not the design |
| Pointer and keyboard share one active row | Hover makes a row active; the next key acts on it. The pointer takes over only after it **moves**, not when the list scrolls below it | MEASURED: `X` selected the hovered row |
| Hover | At once in, 100 ms out. Reveals the check box and row actions in **reserved** space; nothing moves | Linear fades 150 ms (MEASURED); ours is faster |
| Reveal is never the only way | The same actions are in the context menu and appear on focus. Touch shows them always | ASSUMED, accessibility |
| Selection | Tint plus check box plus the floating bar. Click on a row opens it, click on the check box selects it. Esc clears | MEASURED, except Esc |
| Menus | Open and close in the same frame as the key press. Target: under 50 ms from press to paint | MEASURED: no animation |
| Property menus | Open on the chip itself, filter while you type, close after one choice, stay open for several | Filter field and submenu seen in DEMO; the rest ASSUMED |
| Dialogs | 200 ms in, 100 ms out | MEASURED 300 and 400 ms; ours is faster |
| Changes | Show at once, roll back with a toast on failure; undo in the toast | ASSUMED |
| What may move | Dialog, toast, selection bar, fold, dragged cards. Nothing loops, nothing moves at load | ASSUMED |

Two safety rules. Single-letter shortcuts work only when no field has the focus and can be turned off (WCAG 2.1.4). Esc closes the top layer, then clears the selection, and stops there; Linear's Esc also leaves the page (seen in DEMO), which loses people's place.

## 7. How it differs in structure

| | Cupertino | Switchyard | **Lampblack** |
|---|---|---|---|
| Outer frame | Window that fills the view, edge to edge | Top bar over sidebar and page | One inset rounded panel on a frame; no top bar |
| Sidebar | Own material, full height, line at its edge | Card colour, line at its edge | Same ground as the frame, no line: it recedes |
| Bars | One unified toolbar, 52 | Top bar 56 plus page header | Two bars of 44 inside the panel |
| Page title | In the toolbar | Large, in a page header above tabs | The last breadcrumb, 13 px |
| Tabs | Segmented control | Segmented track or underline tabs below the title | Free pills in the view bar, no track |
| Main button | Default button in dialogs, icons in the toolbar | Filled blue at the page header | Filled only in dialogs; ghost with a plus in the bar |
| Content unit | Panes and source lists | Cards with a header tray, metric strips | Grouped list, full width, no cards around it |
| Separation | Lines and materials | 1 px rings and trays | Space and hover; lines nearly gone |
| Row | 24 | 40 with lines | 44 without lines, 36 tinted group header |
| Control shape | Radius 5, edged | Radius 8, ring | Pill, filled, no edge |
| Selection | Full accent row, white text | Neutral or blue tint row | Iris tint blocks, check boxes, floating bar |
| Select | Opens over the trigger | Opens below | Opens below, filterable, neutral highlight |
| Dialog | Sheet or centred alert | Centred | Anchored near the top, grows down |
| Inspector | Pane with a line | 320 rail or cards | Card inside the panel |
| Colour in the frame | System accent in navigation | Orange for the live route | None at all |
| Main input | Pointer, menu bar | Pointer, forms | Keyboard; every tooltip teaches a key |

**Recolour test.** Show the same page in all three designs in greyscale. A reviewer must name the design from structure alone: inset panel, bar count, title place, tab shape, group headers. If Lampblack in greyscale can be mistaken for Switchyard in dark, it fails.

## 8. Visual rubric

0 = no, 1 = partly, 2 = yes. Pass is 90% with **no zero on a bold item**. Look at 1440x900 in light and dark, at 2x, on the list, board, detail, settings and dashboard pages.

**Identity**

1. **No Linear name, logo, icon, artwork or copy anywhere, including code, metadata and demo data.**
2. **`#5e6ad2`, `#6d78d5` and Linear's surface hex values are not tokens.**
3. Someone who uses Linear daily sees a relative, not a copy.
4. **It passes the greyscale recolour test of part 7.**
5. No glass, blur, glow, grain or gradient on any control.

**Frame**

6. **One inset panel: 8 px gap at top, end and bottom, 0 next to the sidebar, radius 10.**
7. Sidebar and frame are one colour, without a line between them.
8. Location bar and view bar are both 44 px. Only the first has a line.
9. The title appears once in the chrome, right after the path.
10. The first list row starts at most 150 px from the top (without a filter bar).
11. Sidebar text is clearly quieter than row titles; the selected item is grey, not accent.
12. With the sidebar closed the panel has an 8 px gap at the start too.
13. The inspector is a card inside the panel, below the view bar.

**Colour**

14. **Accent shows only on the main button, focus, checks, switches, selection and links.**
15. Outside data, glyphs and avatars, under 2% of the pixels have a hue.
16. Greys look neutral next to `#808080`; no blue cast.
17. **Text reaches 4.5:1 and control edges 3:1, also on hover, selection and tints.**
18. Status always has a glyph or word.
19. Each layer in dark is lighter than the one behind it.
20. In light, menus and dialogs are visible on the panel through ring and shadow, not colour.

**Type**

21. **Rows, menus and navigation are 13 px; metadata 12 px; nothing readable under 11 px.**
22. Weights are 445, 500 and 600 only. The variable font really loads: 445 is not drawn as 400. Arabic and Japanese body text is not bold.
23. Titles are heavier than metadata by weight and colour, not by size.
24. Ids, dates and counts are tabular and line up from row to row.
25. Sentence case everywhere, no capitals for section labels.

**Shape and density**

26. Controls in both bars are 28 px and share one centre line.
27. **List rows are 44, group headers 36, menu items 32, nav items 28.**
28. At least 15 rows and two group headers show at 1440x900.
29. Buttons, tabs, chips and icon buttons are full pills; rows, fields and menu items have radius 6.
30. Menu corners are concentric: 10 outside, 6 inside, 4 between.
31. No lines between list rows. No zebra.
32. No card around a list or table that fills the panel.
33. Icons are 14 px in rows and navigation and have one stroke width.

**States**

34. **Focus is a visible 2 px ring on every control and row, in both schemes.**
35. Hover appears at once and moves nothing.
36. Selected neighbours form one block with square inner corners.
37. The four selection looks can be told apart side by side.
38. The selection bar never hides the last row.
39. Loading, empty, error, long text and 125% text zoom are designed for each page.

**Layers**

40. **Menus and the command palette open without animation.**
41. Dialogs sit near the top and grow downward; the title does not jump when content grows.
42. The palette has no scrim; dialogs have one.
43. Tooltips show the shortcut in key caps, one cap per key.
44. Highlight in menus is neutral grey, never accent.
45. Long property menus have a filter field and a visible first match.

**Data**

46. A filter is one block with property, operator, value and remove, each usable alone.
47. Group headers show their colour faintly and stay readable; the count follows a filter.
48. Charts use the fixed order, a value axis at the right, dashed grid and no load animation.
49. Data grids have an active cell outline and a range tint that work together.

**Input and access**

50. **The main flow works without a pointer: open, filter, select three, change a property, undo.**
51. Single-letter keys do nothing while typing and can be turned off.
52. Reduced motion removes movement; more contrast makes edges and tabs clear; forced colours keep edges.
53. At 390 px the panel fills the screen, the sidebar is a drawer, targets are 44 and nothing scrolls sideways.
54. 10 000 rows scroll at 60 frames per second and keep the active row.

## 9. What the shared contract lacks

Checked against `packages/ui/src` on 2026-12-26 (other agents are still changing it). Decision 6 says to record each accepted change in an ADR. [contract-changes.md](contract-changes.md) puts the gaps of all designs together and decides, with other names than here. **Closed there before this design is built:** C1 (A4), C2 (A5), C3 (A6), C7 (A3, as the required key `closed`). Later: C4 and C4b (C1), C5 (C3), C6 (C2), C8 (F3), C9 (C4), C10 (B2).

| No. | Gap | Where | Change | Weight |
|---|---|---|---|---|
| **C1** | No place for the second bar. `shellParts` has nothing for page tabs and view tools (filter, display), so an app would put them in the content and they would scroll away or look different per page | `shell-layout.ts`, `AppShellProps` | Add parts `'views'` and `'viewActions'` with props `views?: ReactNode` (a `Tabs`) and `viewActions?: ReactNode` (`ToolbarButton`s). Cupertino: segmented control in the toolbar centre. Switchyard: under the title in `pageHeader`. Lampblack: row 2 of `contentBar` | **Blocks** |
| **C2** | A region shows all actions as icons or all as words. In `icon` mode `ToolbarButton` drops `primary` without a sign. Lampblack needs "New item" as words between icons | `ShellRegion.toolbarDisplay`, `toolbar.tsx` | Add `'primaryLabel'`: the `primary` action shows icon and text, the others icons. Also add `variant: 'ghost' \| 'secondary'` per region or let CSS decide by `data-region` | **Blocks** |
| **C3** | `breadcrumbs` includes the current page and `title` is its own part. In one bar the name appears twice. Hiding the last crumb with CSS works but removes `aria-current` | `breadcrumbs.tsx`, `app-shell.tsx` | When `breadcrumbs` and `title` stand in the same row, `AppShell` leaves out the last crumb and gives the `h1` `aria-current="page"` | High |
| **C4** | `shortcut` is one string and is drawn as one `kbd`. Key caps and "N then P" are impossible | `tooltip.tsx`, `icon-button.tsx` | Type `Shortcut = readonly (readonly string[])[]`, strokes of keys, for example `[['N'], ['P']]`. One `kbd data-slot="shortcut-key"` per key and `shortcut-then` between strokes. Platform signs in one place in `core` | High |
| **C4b** | In label mode `ToolbarButton` takes `shortcut` and does nothing with it; `Button` has no `shortcut`. No component sets `aria-keyshortcuts` | `toolbar.tsx`, `button.tsx` | `shortcut` on `Button`, shown in a tooltip, plus `aria-keyshortcuts` on both. This is a defect for all designs | High |
| **C5** | `SidebarItem` has no levels, no children and no row action; `SidebarSection` has no action | `sidebar.tsx` | `SidebarGroup` (label, icon, href, collapsible, children) with `data-level`; `action?: { label, icon, onClick }` on item and section | High |
| **C6** | `SelectOption` has no icon. A state or priority select cannot show its glyph in the list or the trigger | `select.tsx` | `icon?: ReactNode`; slots `select-item-icon`, `select-value-icon` | High |
| **C7** | With the sidebar closed, `withoutSidebar` moves **all** its parts into the content bar: brand, account and search crowd the breadcrumbs | `app-shell.tsx` | Optional `withoutSidebar?: ShellLayout` in `DesignOptions.appShell`, checked like the others; the present rule stays the fallback | Medium |
| **C8** | No tokens for chart scales. `useResolvedTokens` cannot give a canvas a sequential or diverging colour | `tokens.ts` | `color-scale-1` to `-5` and `color-diverge-1` to `-5` | Medium, before charts |
| **C9** | A toggle cannot say "changed from default" | `icon-button.tsx`, `toolbar.tsx` | `marker?: string`: the words go into the accessible name, `data-marker` drives the dot | Medium |
| **C10** | No quiet large field for a title or a comment | `FieldAppearance` | Add `'plain'`: no edge at rest, visible focus. Useful in cells of a detail page in all designs | Low |

No change needed for: the inset panel, the top anchored dialog, pills, menu without animation, tinted group headers, private fills. CSS on slots does all of these.

**Demands on components that do not exist yet.** Each one must allow both this design and the other two:

| Component | Must expose |
|---|---|
| `List` | Slots for check, leading, id, title, meta and trailing; `data-active`, `data-selected`, `data-selection-edge="start\|middle\|end\|single"` (for joined blocks; plain CSS cannot see the neighbour in a virtual list); group header with `data-category`, count and total. One active row for pointer and keyboard, the same behaviour in every design |
| `SelectionBar` | Its own component and a place in the shell above `contentFooter`, so it floats over the panel and not over the page |
| `Menu` | Optional filter field, icon, structured shortcut, danger tone, submenu |
| `CommandPalette` | Nested pages, context chip, strokes, loading state. The scrim is decided by CSS, so the backdrop element must always exist |
| `FilterBar` | Blocks as data (`property`, `operator`, `value`); slots for the four parts |
| `Tabs` | `appearance` decided by the design through CSS; the indicator element must be optional; overflow menu |
| `Toast` | Position through CSS, a list region, `data-tone`, pause on hover and focus |
| `StateGlyph`, `PriorityGlyph` | Closed value lists. The glyph drawings belong to the design, like `IconSet` |
| `Chart` | Axis side and corner radius from tokens or options, never from the page |

## 10. Order of work

1. The contract changes A1 to A9 with their ADR. 2. Token files with the pairs of 3.9 as a test. 3. Shell, Sidebar, Breadcrumbs, Toolbar, Button, IconButton. 4. List, group header, chips, glyphs, selection bar: score the list page with the rubric. 5. Menu, Select, Tooltip, palette, dialogs, toast. 6. Filter bar, tabs, table, charts, board.

A static specimen with these exact colours and the main sizes (shell, list, filter bar, menu, dialog, selection bar, in both schemes) was rendered in Chromium and looked at. Its shadows were single approximations, not the `shadow-*` tokens of 3.8, and it had no motion, chart, table or toast: check those when built. It led to two changes: the group tint went down to 60% and the sidebar search lost its strong edge. Those two changes were not rendered again. It lives in scratch only.

## 11. Check of the evidence

Values read from computed styles were compared with the pixels of the saved screenshots, a second and independent route. 22 of 24 have both routes and agree; two rest on pixels alone, as marked.

| Value | Computed style | Pixels |
|---|---|---|
| Dark panel ground | `lch(5.52 .4 272)` = `#121213` | `#121213` |
| Light panel ground | `lch(97.94 .5 282)` = `#f9f9fa` | `#f9f9fa` |
| Dark sidebar | `lch(2.595 .4 272)` = `#09090a` | `#080809` under the sidebar, `#09090a` in the gap |
| Light sidebar | `lch(94.44 .5 282)` = `#efeff0` | `#efeff0` |
| Sidebar width | 244 | Panel border starts at x = 244 |
| Panel inset | 8 top, right, bottom | Border at y = 8 and x = 1431 of 1440 |
| Panel border, light | `lch(89.84 0 282)` = `#e2e2e2` | `#e2e2e2`, 1 px |
| Location bar | 44.5 with a 1 px rule | Rule at y = 53, panel content starts at y = 9 |
| Tab height | 28, y = 61 to 88 | Fill of an inactive tab from y = 61 to 88 with soft edges |
| Active tab, dark | `lch(16.7 .98 272)` = `#29292b` | `#29292b` |
| Nav item | 28 high, x 31 to 217 or 232 | y = 607 to 634, 28 pixels |
| Active nav, light and dark | `#e1e1e2`, `#232325` | Same |
| Group header | 36 high, inset 8 | y = 97 to 132, x from 253 |
| List row | 44 high | Hover fill y = 399 to 442, 44 pixels |
| Row hover, light and dark | `#efeff0`, `#1a1a1b` | Same |
| Selected rows | Pixels only (the style was read while hovered: `lch(88.75 5.9 282.5)`, `lch(15.97 18.2 286.4)`) | At rest `#e7e8f4`, `#1c1e37`; two rows are one block of 88 |
| Palette | 720 wide, x = 360, ground `#212122` | Border at x = 360, ground `#212122` |
| Palette item | 46, radius 8 | Highlight 42 pixels high in a 46 step: 2 px gap at both sides |
| Menu border, dark | `lch(25.68 1.93 272)` = `#3c3d40` | `#3c3d40`, 1 px |
| Menu ground, dark | `#212122` | `#202021`: one step darker, same colour within rounding |
| Dialog top | 117 | Edge at y = 117 |
| Main button | `#6d78d5` light, `#5e6ad2` dark | Same |
| Filter bar | 46 high with border, y = 97 | y = 97 to 142, 46 pixels |
| Scrim, dark | Pixels only | Row ground `#121213` becomes `#0b0b0c`, about 38% |

## 12. Limits

- Only the public demo was used. Settings pages, sign-in flows, the desktop app with its tab strip and the Workbench beta were not opened. The demo sends `/settings` back to the list, so **text fields and forms are our own design (ASSUMED)**.
- Not measured: sidebar width limits, pressed states, error states, disabled states, the detail of the drawer below 700 px. Those recipes are ours.
- Motion was read from running animations in headless Chromium. Times are the declared values, except the tooltip delay, which was timed once with two buttons.
- The demo's right gutter for scroll bars can shift widths by 15 px between captures.
- Contrast uses WCAG 2 ratios on computed sRGB values. Real screens and small text can still look weaker; reviewers must look.
- Name checks cover npm, a web search and GitHub. They are not a trademark search.
- Linear changes its interface often. The visual target is the March 2026 refresh as live on 2026-12-26.
