# Rulingpen: design spec

Date: 2026-12-26. Status: built as `packages/design-rulingpen`; where this text and the package differ, the package is right. The owner chose this look from `idea-rulingpen-light.png` and
`idea-rulingpen-dark.png` (`000-owner-decisions.md`, decision 9). This spec refines that look and does not replace it.

**How to read the labels.** VERIFIED: read in the code, in the package itself or at the registry on the date above.
DRAWN: built with the real components of `packages/ui` and looked at in Chromium. ASSUMED: not checked, so check it
before you rely on it.

**What was proven.** The package was built in a worktree of commit `4457d7f`, with the contract changes A1 to A9
([ADR 2](../adr/0002-the-frame-of-an-app-in-six-designs.md)). `pnpm check` says `styles all 118 slots of 20 components, with
every variant and state` and `contrast rulingpen: 10122 pairs`. The page Departures and every kit page were looked at in
Chromium, and Departures and the buttons in Firefox. WebKit runs on GitHub.

**It needs the changes A1 to A9** of [contract-changes.md](contract-changes.md). This spec is written for them.

## 0. Decisions

| No. | Question | Decision |
| --- | --- | --- |
| **D1** | Cancelled, late and destructive things did not stand out | A **red pencil** is the second ink, as on a real corrected drawing. Red words mean wrong or lost. A red line under words in ink means late or watch. Everything else stays ink. **Red is the standard: the coordinator chose it as the default and told the owner. The owner has not confirmed it.** The version without red stays one attribute: `data-rp-pencil="none"` |
| **D2** | The numeral 1 in titles was a bare stroke | **National Park Variable** at weight 480 replaces Routed Gothic. Same drawn letters, but the 1 has a flag and there is kerning |
| **D3** | Focus marks touched the neighbours in bars and tables | Three forms of one mark. Free controls: outline with lines that run past the corners. Bars and small controls: outline only. Rows and cells: outline inside |
| **D4** | Hatch on 1x screens | At 1x the hatch is made of whole pixels: no grey, no moiré. Sharper screens get a gradient |
| **D5** | Many outlined boxes in long forms | From four fields in one section on, the fields of that page or dialog join into one block with thin lines, as in a parts list |
| **D6** | No paper margin on phones | The top bar carries a scale ruler instead of the margin. The title block becomes the last strip |
| **D7** | Fonts and licences | Everything is OFL-1.1 and on npm. Table in 3.4. Text is IBM Plex Sans and IBM Plex Mono, as in the pictures that the owner chose. The name is only a name in a font stack: IBM did not inspire this design |

Pictures, all in `.shots/`:

| File | Shows |
| --- | --- |
| `idea-rulingpen-controls-light.png`, `-dark.png` | Every state of the main controls. At the bottom **the two inks side by side**: A with the red pencil, B with one ink |
| `idea-rulingpen-phone-light.png`, `-dark.png` | The ferry page at 390 x 844, touch sizes. Real components, unchanged page |
| `idea-rulingpen-dense-light.png`, `-dark.png` | Survey of a lock, 1440 x 900, density compact: drawing, 13 measured points, chart, inspector |

Shell, sidebar, bars, buttons, fields, select, dialogs, breadcrumbs and tooltip in the pictures are the real components
(the open menus and dialogs on the controls picture are their markup, placed still). Table, badge, menu, tabs, choices,
slider, meter, chart and canvas do not exist yet: those are drawings.

## 1. The idea

Every screen is a drawing sheet. By day blue ink on white, by night white lines on blueprint blue. Only the weight and
the type of a line make structure.

| Line | Means |
| --- | --- |
| 2 px solid | Edge of a thing: sheet, window, dialog, selected row, head of a table |
| 1 px solid, ink | Edge of a control |
| 1 px solid, lighter | Division inside a thing: between rows, between joined fields |
| 1 px dashed | Not available, hidden |
| Dash-dot | Guide, centre line, drop target, limit |
| Hatch at 45 degrees | A cut surface: chosen, filled, done |
| Red | Marked by a person with a pencil: wrong, lost, late |

**It never does this:**

1. No shadow, blur, gradient, glass or rounded corner. Round exists only for a radio, a count and a person, as the
   numbered balloons on a drawing.
2. No hatch, grid or red ground behind words.
3. No colour as decoration. Categories have coloured pencils, always next to a name.
4. No line thinner than 1 px as the only edge of a control.
5. No movement. A thing appears, it does not travel.
6. No invented drawing text: no "sheet 1 of 3", dates or signatures that the app did not give.
7. No green for good news. What is right is simply drawn in ink.

## 2. The weak points, solved

### 2.1 The red pencil

Real corrected drawings use two inks: the drawing, and the corrector. So red has one meaning: *somebody must look here.*

| Meaning | With red pencil | One ink (`data-rp-pencil="none"`) |
| --- | --- | --- |
| Destructive, secondary | Red edge, red words | 2 px ink edge |
| Destructive, primary | Solid red | Solid ink: **the same as every main button** |
| Question before a loss | Dense red hatch along the start edge, red framed icon | The same in ink |
| Error in a field | 2 px red edge, red name, icon and words | 2 px ink edge, icon and words |
| Late, watch (`tone="warning"`) | Words in ink, 2 px red line under them, red icon | 2 px ink line under them |
| Cancelled (`tone="danger"` with `struck="Cancelled"`) | Red words with icon; the name is struck through, thin and red | Bold with a double line; name struck through in ink |
| Corrected value | Old value struck in red, new value red | Old value struck, new value bold |
| Good, on time | Ink in 500, with icon | The same |

**Standard: A, the red pencil.** This is the default that the coordinator chose and told the owner; the owner has not
confirmed it. If the owner takes one ink, use the
design as `{ ...rulingpen, attributes: { 'data-rp-pencil': 'none' } }`, or make `none` the default of the modifier. The
attribute on `<html>` alone is not enough: every element with `data-design` gets its own tokens (MEASURED). The one-ink version is purer, and it still says everything in words and icons. But its
Delete button looks exactly like Save, and in a list a late crossing is hard to find. Both were drawn, light and dark.

Red against ink is also safe for people who are colour-blind: difference 14.7 for red-blind (protan) and 28.2 for normal
sight, in OKLab times 100, where 8 and 15 are the lower limits we use. At night the red becomes `#FF9C93`, because dark
red on blueprint blue cannot reach 3:1.

### 2.2 The numeral 1

| | Routed Gothic (mock-up) | National Park (this spec) |
| --- | --- | --- |
| The 1 | A bare stroke, 352 units wide, others 672 | With a flag |
| Kerning | None | Yes |
| Letters | 85 of 128 in Latin Extended-A. No Ł, Ą, Ę, Ő, Ű, Đ, Œ | Latin, Latin Extended, Vietnamese |
| On npm | No | `@fontsource-variable/national-park` 6.0.0 |
| Licence | OFL-1.1 with a reserved name | OFL-1.1 |

All VERIFIED in the font files, the npm registry and the repositories. If the owner misses the old letters, one other way
stays open: Routed Gothic for the letters, and only the numerals from National Park through `unicode-range`. That needs
font files that we host ourselves, so it is not our advice.

### 2.3 Focus

| Where | Mark | Room it needs |
| --- | --- | --- |
| Free button, field, select; sizes `md` and `lg` | 2 px outline at 2 px, lines run 6 px past each corner | 10 px, so a gap of 12 px between buttons and 12 px padding in a part that scrolls |
| In a bar or toolbar, sizes `xs` and `sm`, `chip`, icon button | 2 px outline at 2 px (icon button 1 px) | 4 px, fits the 8 px gap |
| Row, cell, menu item, joined field | 2 px outline inside the edge | 0 |
| Chosen row with focus | A second frame inside the first, starting after the hatch | 0 |

The run-on lines are a background on `::after`, so they add no element. The outline is a real `outline`, so forced
colours keep it. Focus uses ink, 9.2:1 or more on every ground, and never red.

### 2.4 Hatch

- Above 1 dppx: a 6 px tile with four hard stops, a thin line every 4.2 px.
- At 1 dppx or less: a 5 x 5 px tile of five `conic-gradient` dots, one per row, each one pixel aside. Every pixel is ink
  or ground.
- DRAWN and looked at enlarged at 1x, 1.25x, 1.5x and 2x. 1x, 1.5x and 2x are crisp. At 1.25x (a common Windows setting)
  the lines are softer and lighter, but even; the pixel tile looked worse there, so it stops at 1x.
- The hatch uses `currentColor`, so ink, red and forced colours need no second pattern.
- In SVG and canvas: a tile of whole pixels, never `patternTransform` with a rotation.
- Dense hatch (4 px, at 1x 3 px) is for danger and for the chosen bar in a chart only.

### 2.5 Long forms

Four ways were drawn with eight fields: (A) separate notched boxes; (B) the same with lighter edges; (C) joined cells;
(D) only the bottom line. B is quieter but as busy. D loses the edge of the control. C is clearly the calmest and is a
real form of the drawing world, the parts list.

- One to three fields in each section: A, as in the mock-up.
- As soon as one section has **four or more** fields, all sections of that page or dialog use C. So two looks never stand
  on one page. This is `:has(... :nth-child(4))` in CSS.
- In C the cell is the control for the eye: hover, focus, error and disabled are drawn on the cell.
- **Weak point:** if a fourth field appears because of a choice, the form changes its look while a person fills it in.
  Gap R4 in part 9 is the clean answer.

### 2.6 Phones

- The bar has a 2 px line with a ruler under it: a division every 8 px, a long one every 40 px, the first long one on the
  content edge (16 px).
- The title block is a strip of 44 px at the bottom: name of the app, then the person. It keeps the safe area free.
- Words stay on buttons, icons go: three actions fit on one line of 358 px. What does not fit goes into the menu "More".
- Dialogs come from the bottom edge with a 2 px line on top. The red hatch stays at the start edge.

## 3. Tokens

All public tokens of `packages/ui/src/design/tokens.ts`, in its order. Files: `base`, `light`, `dark`,
`density-compact`, `density-relaxed`, `pointer-coarse`, `contrast-more`, `motion-reduced`, `pencil-none` and
`rulingpen.resolver.json`. Order of the modifiers: scheme, density, pointer, pencil, contrast, motion. `pencil` is a
private modifier with the contexts `red` (the default, no file) and `none`; the token tool turns it into
`[data-rp-pencil='none']` (VERIFIED). Its values are in 3.8.

### 3.1 Colour

`rgb(...)` values lie on top of a surface. In the dark scheme hover and active make the ground **darker**. A lighter
ground would cost contrast, and pressing a sheet down is the better picture.

| `--ui-color-…` | Light | Dark | Note |
| --- | --- | --- | --- |
| `canvas` | `#EEF2F7` | `#162D54` | The desk around the sheet |
| `surface` | `#FBFCFD` | `#1B3766` | The sheet |
| `raised` | `#FFFFFF` | `#1F3D70` |  |
| `sunken` | `#F1F5F9` | `#17305A` |  |
| `overlay` | `#FFFFFF` | `#24457D` | Menus and dialogs |
| `chrome` | `#FBFCFD` | `#1B3766` |  |
| `sidebar` | `#FBFCFD` | `#1B3766` |  |
| `scrim` | `rgb(226 233 243 / 0.78)` | `rgb(14 30 58 / 0.72)` | Tracing paper |
| `text` | `#1F3F77` | `#FFFFFF` | Ink |
| `text-secondary` | `#456092` | `#BBD0F2` |  |
| `text-tertiary` | `#7F95B9` | `#7E9CCF` |  |
| `text-disabled` | `#6D83A9` | `#91ACDB` |  |
| `text-placeholder` | `#4D6796` | `#B0C7ED` |  |
| `link` | `#1F3F77` | `#FFFFFF` |  |
| `text-selection` | `rgb(31 63 119 / 0.2)` | `rgb(255 255 255 / 0.3)` |  |
| `separator` | `#A6B7D2` | `#51719F` | Between rows, zone ticks |
| `border` | `#6F87AF` | `#86A3D3` | Lighter edges, scrollbar |
| `border-control` | `#1F3F77` | `#FFFFFF` | Edge of a control |
| `hover` | `rgb(31 63 119 / 0.06)` | `rgb(8 18 40 / 0.24)` |  |
| `active` | `rgb(31 63 119 / 0.13)` | `rgb(8 18 40 / 0.44)` |  |
| `selected` | `rgb(31 63 119 / 0.07)` | `rgb(8 18 40 / 0.3)` |  |
| `accent` | `#1F3F77` | `#FFFFFF` | The ink |
| `accent-hover` | `#17315F` | `#E3ECFA` |  |
| `accent-active` | `#0F2347` | `#C9DAF5` |  |
| `on-accent` | `#FBFCFD` | `#1B3766` |  |
| `accent-text` | `#1F3F77` | `#FFFFFF` |  |
| `accent-tint` | `#E3EAF4` | `#2C4C82` |  |
| `focus` | `#1F3F77` | `#FFFFFF` |  |
| `brand` | `#1F3F77` | `#FFFFFF` |  |
| `on-brand` | `#FBFCFD` | `#1B3766` |  |
| `brand-text` | `#1F3F77` | `#FFFFFF` |  |
| `brand-tint` | `#E3EAF4` | `#2C4C82` |  |
| `success` | `#1F3F77` | `#FFFFFF` | Ink |
| `on-success` | `#FBFCFD` | `#1B3766` |  |
| `success-text` | `#1F3F77` | `#FFFFFF` |  |
| `success-tint` | `#E3EAF4` | `#2C4C82` |  |
| `warning` | `#D9746D` | `#C98A92` | A softer red, for fills |
| `on-warning` | `#2E0508` | `#2A0A12` |  |
| `warning-text` | `#1F3F77` | `#FFFFFF` | Ink: the red line under it comes from `rp-pencil` |
| `warning-tint` | `#FCEFED` | `#33416E` |  |
| `danger` | `#B4232A` | `#FFA199` | Red pencil, solid |
| `on-danger` | `#FFFFFF` | `#3B0A0E` |  |
| `danger-text` | `#AE1F27` | `#FFB0A8` | Red words |
| `danger-tint` | `#FBE6E4` | `#46406B` |  |
| `info` | `#4A6594` | `#B4CBF0` |  |
| `on-info` | `#FFFFFF` | `#162D54` |  |
| `info-text` | `#3F5B8D` | `#C6D8F6` |  |
| `info-tint` | `#EAF0F8` | `#26467C` |  |
| `selection-focused` | `#DAE4F2` | `#34568F` |  |
| `on-selection-focused` | `#1F3F77` | `#FFFFFF` |  |
| `selection-unfocused` | `#EAEFF6` | `#26467C` |  |
| `on-selection-unfocused` | `#1F3F77` | `#FFFFFF` |  |
| `selection-range` | `#E3EAF4` | `#2C4C82` |  |
| `selection-cell` | `#1F3F77` | `#FFFFFF` | Active cell |

### 3.2 Categories: coloured pencils

Fill, text and muted are only for tags, avatars and local accents. `line` is for charts and maps.

| Category |  | `fill` | `on-fill` | `line` | `muted` | `text` |
| --- | --- | --- | --- | --- | --- | --- |
| **blue** | light | `#3B5EA1` | `#FFFFFF` | `#335AA6` | `#E4EDFE` | `#2E4B83` |
|  | dark | `#A0BEF5` | `#101A2D` | `#6FA7EE` | `#3D4D6B` | `#C2D8FF` |
| **orange** | light | `#8F4D05` | `#FFFFFF` | `#CE6A1E` | `#FAE9DE` | `#743C01` |
|  | dark | `#E8B187` | `#281506` | `#F69C51` | `#64452E` | `#F7CFB1` |
| **teal** | light | `#006F6D` | `#FFFFFF` | `#007B76` | `#E0F1F0` | `#005A58` |
|  | dark | `#8DCBC8` | `#00201F` | `#15B6A9` | `#235755` | `#B6E1DF` |
| **yellow** | light | `#D9B23A` | `#33270A` | `#AA8300` | `#F2EDDB` | `#614A00` |
|  | dark | `#E7C654` | `#2A2006` | `#DEBA42` | `#584C28` | `#E6D7AB` |
| **purple** | light | `#704D94` | `#FFFFFF` | `#6D3DA4` | `#F0E9FA` | `#5A3D78` |
|  | dark | `#CAB0EA` | `#1F1629` | `#AA7FE4` | `#544565` | `#E0CEF8` |
| **pink** | light | `#923E6D` | `#FFFFFF` | `#D25186` | `#FBE6F0` | `#763058` |
|  | dark | `#EBA5C8` | `#28121E` | `#FB99B0` | `#644152` | `#FAC6DF` |
| **green** | light | `#2D7040` | `#FFFFFF` | `#287C42` | `#E3F1E5` | `#225A31` |
|  | dark | `#9BCCA4` | `#0B2010` | `#69C27E` | `#37563D` | `#BFE2C5` |
| **gray** | light | `#5B6472` | `#FFFFFF` | `#687284` | `#EBEDF0` | `#474D59` |
|  | dark | `#B7BECA` | `#101A2D` | `#A7B2C5` | `#3D4D6B` | `#D3D8E0` |

Six chart lines, neighbours next to each other in the fixed order, checked with a palette checker (OKLab times 100).
Light: colour-blind 11.8, normal 20.2, contrast 3:1 or more. Dark: 11.3, 18.0 and 3:1 or more. The light teal is a
little grey (chroma 0.091, wanted 0.1). Four dark lines are lighter than that checker likes; its limit is for
nearly black grounds, and here they need it for contrast. Hue is never alone: dash, hatch and a name come first.

### 3.3 Private tokens

| `--rp-…` | Light | Dark | Use |
| --- | --- | --- | --- |
| `line-field` | `#7389B1` | `#86A3D3` | Lighter edge: joined fields, chips |
| `line-off` | `#8CA0C2` | `#7E9CCF` | Dashed edge of what is not available |
| `pencil` | `#B4232A` | `#FF9C93` | Red pencil: lines and icons |
| `danger-hover` | `#981A21` | `#FFB9B3` |  |
| `danger-active` | `#7C1118` | `#FFCCC7` |  |

**These come with a later component.** No CSS uses them yet, so they are not in the token files of the first build. Add
them with `ChartFrame` (batch 13) or `Canvas` (batch 18), together with their pair in `contrast.json`: `text` on `grid`.

| `--rp-…` of later | Light | Dark | More contrast, light | More contrast, dark | Use |
| --- | --- | --- | --- | --- | --- |
| `grid` | `#CBD7E8` | `#34548A` | `#A6B7D2` | `#51719F` | Lines of 40 px |
| `grid-minor` | `#E7EDF5` | `#24426F` | | | Lines of 8 px |


| `--rp-…` | Value | Compact | Relaxed | Touch | Use |
| --- | --- | --- | --- | --- | --- |
| `font-lettering` | `"National Park Variable", "National Park", "IBM Plex Sans Variable", "IBM Plex Sans", sans-serif` |  |  |  | Titles, names, heads |
| `weight-lettering` | `480` |  |  |  |  |
| `line-thin` | `1px` |  |  |  | Rows, margin (see G3) |
| `line-regular` | `1px` |  |  |  |  |
| `line-strong` | `2px` |  |  |  |  |
| `strip` | `12px` |  |  |  | Hatch strip of what is chosen |
| `field` | `40px` | 36px | 48px | 48px | Box with a name in its edge |
| `margin` | `20px` |  |  |  | Paper around the frame |
| `nav-row` | `32px` | 28px | 40px | 44px |  |
| `bar-strip` | `44px` | 36px |  | 44px | Row of views under the title |
| `focus-reach` | `10px` |  |  |  | How far the marks come out |

`--rp-ground`, `--rp-hatch`, `--rp-hatch-dense`, `--rp-focus-marks` and the two letter spacings `--rp-tracking` and
`--rp-tracking-capitals` are made in `design-root.css`, because they depend on the element, the screen or the language.

### 3.4 Type

| Token | Value |
| --- | --- |
| `font-ui` | `"IBM Plex Sans Variable", "IBM Plex Sans", system-ui, sans-serif` |
| `font-reading` | `"IBM Plex Sans Variable", "IBM Plex Sans", system-ui, sans-serif` |
| `font-mono` | `"IBM Plex Mono", ui-monospace, monospace` |

| Ramp | Text / leading | Use |
| --- | --- | --- |
| `ui-xs` | 12 / 16 px | Captions |
| `ui-sm` | 13 / 18 px | Help, names, badges |
| `ui-md` | 14 / 20 px | **Body** |
| `ui-lg` | 18 / 24 px | Section titles |
| `ui-xl` | 20 / 28 px | Name of the app |
| `ui-2xl` | 25 / 32 px | Page title |
| `reading-sm` | 14 / 22 px |  |
| `reading-md` | 16 / 26 px | Articles |
| `reading-lg` | 18 / 28 px |  |
| `reading-xl` | 22 / 30 px |  |
| `reading-2xl` | 28 / 36 px |  |
| `reading-3xl` | 36 / 44 px |  |

Weights: 400, 500, 600. Lettering: 480, letter spacing 0.03em, capitals 0.06em. Lettering is used for titles, section
names, field names, table heads and the name of the app. Everything a person types or reads at length is Plex Sans.
Numbers that must line up are Plex Mono or Plex Sans (MEASURED: all ten figures are 0.6 em wide in both, in 400 and in 600).
Not National Park: in this package its figures are 0.48 to 0.64 em wide, also with `tabular-nums` (MEASURED).

| Script | Package (all version 6.0.0, OFL-1.1, VERIFIED) | Weight of the file |
| --- | --- | --- |
| Text: Latin, Extended | `@fontsource-variable/ibm-plex-sans`, one file for all weights | 46 + 29 kB |
| Text: Greek, Cyrillic, Vietnamese | the same package, other files | 18, 28 (extended 23) and 12 kB |
| Titles: Latin, Extended, Vietnamese | `@fontsource-variable/national-park` | 38 + 30 + 10 kB |
| Mono: Latin, Extended, Cyrillic, Vietnamese | `@fontsource/ibm-plex-mono` (400, 500, 600) | per weight 14, 12, 8 and 5 kB |
| Arabic, Hebrew, Devanagari, Thai, Chinese, Japanese, Korean | none: the font of the system | |

- The app loads the fonts, the design does not (no `@font-face` in a design). The minimum is Plex Sans, National Park and
  Plex Mono in Latin.
- Why Plex: it is the font of the pictures that the owner chose, and it has the look of an engineer's drawing: square ends, a
  1 with a flag and a foot, a clear difference between I, l and 1. Greek and Cyrillic have the same drawing.
- Plex exists for Arabic, Hebrew, Devanagari, Thai, Japanese, Korean and Chinese too (`@fontsource/ibm-plex-sans-arabic` and
  so on). An app that needs one loads it and puts its name in `--ui-font-ui`.
- National Park has no Greek and no Cyrillic. Titles then fall to Plex Sans, which has. That is planned.
- Plex Mono has **no Greek**. Greek code falls back to the mono font of the system.
- Scripts without capitals (Arabic, Persian, Urdu, Hebrew, Hindi, Thai) get letter spacing 0. The space would break
  Arabic words apart.
- `font-synthesis: none`: no false bold or slant.

### 3.5 Space, shape, size, density, touch

| Token | Regular | Compact | Relaxed | Touch |
| --- | --- | --- | --- | --- |
| `space-2xs` | 2px |  |  |  |
| `space-xs` | 4px |  |  |  |
| `space-sm` | 8px |  |  |  |
| `space-md` | 12px |  |  |  |
| `space-lg` | 16px |  |  |  |
| `space-xl` | 24px |  |  |  |
| `space-2xl` | 32px |  |  |  |
| `space-3xl` | 48px |  |  |  |
| `radius-sm` | 0px |  |  |  |
| `radius-md` | 0px |  |  |  |
| `radius-lg` | 0px |  |  |  |
| `radius-xl` | 0px |  |  |  |
| `radius-full` | 999px |  |  |  |
| `control-xs` | 24px |  |  | 36px |
| `control-sm` | 28px |  |  | 40px |
| `control-md` | 32px | 28px | 36px | 44px |
| `control-lg` | 40px | 36px | 44px | 48px |
| `target-size` | 24px |  |  | 44px |
| `icon-sm` | 14px |  |  |  |
| `icon-md` | 18px |  |  |  |
| `row-xs` | 24px |  |  |  |
| `row-sm` | 28px | 24px |  |  |
| `row-md` | 32px |  |  |  |
| `row-lg` | 36px |  |  |  |
| `row-xl` | 44px |  |  |  |
| `row` | 36px | 28px | 44px | 48px |
| `pane-padding` | 24px | 16px | 32px |  |
| `toolbar-height` | 56px |  |  |  |
| `sidebar-width` | 228px |  |  |  |
| `sidebar-rail-width` | 56px |  |  |  |
| `inspector-width` | 320px |  |  |  |
| `sticky-offset` | 0px |  |  |  |

Touch: icons keep their size, targets grow. A text field gets 16 px text, or Safari zooms in. Touch wins over density (A1),
and no size is smaller on touch than in relaxed. An empty cell means: as regular. Touch also sets `color-accent-hover` to
`color-accent`, because after a tap `:hover` stays on.

### 3.6 Elevation and motion

All four shadow tokens are `none`. In the token file that is an empty list (VERIFIED in the tool). Layers differ by line
weight, and at night also by a lighter ground.

| Token | Value |
| --- | --- |
| `duration-fast` | `80ms` |
| `duration-base` | `80ms` |
| `duration-slow` | `120ms` |
| `ease-standard` | `cubic-bezier(0, 0, 1, 1)` |
| `ease-emphasized` | `cubic-bezier(0.2, 0, 0.4, 1)` |

Only opacity moves, for popups, dialogs and drawers. Hover, pressed and focus change at once. `motion-reduced` sets all
three durations to 0. The spinner is a circle that is three quarters drawn, with its centre point; `ui` turns it.

### 3.7 More contrast

`contrast-more` changes only these. A file of a modifier has one value for light and dark together. So these values stand as
private tokens `--rp-more-…` in `light.tokens.json` and `dark.tokens.json`, and `contrast-more.tokens.json` only points to
them, for example `{rp.more-text}`. Red words are not in the list: they already reach 6.7:1, and a red here would win from
one ink (3.8), because `contrast` comes after `pencil`.

| Token | Light | Dark |
| --- | --- | --- |
| `ui-color-text` | `#12294F` | `#FFFFFF` |
| `ui-color-text-secondary` | `#1F3F77` | `#E3ECFA` |
| `ui-color-text-tertiary` | `#456092` | `#BBD0F2` |
| `ui-color-text-disabled` | `#506A99` | `#B0C7ED` |
| `ui-color-text-placeholder` | `#1F3F77` | `#E3ECFA` |
| `ui-color-separator` | `#6F87AF` | `#86A3D3` |
| `ui-color-border` | `#1F3F77` | `#FFFFFF` |
| `rp-line-field` | `#1F3F77` | `#FFFFFF` |
| `rp-line-off` | `#456092` | `#BBD0F2` |

### 3.8 One ink: `data-rp-pencil="none"`

`pencil-none.tokens.json` sets the danger and warning group to ink. It points to private tokens `--rp-plain-…` in the files
of the schemes, as 3.7 does.

| Token | Light | Dark |
| --- | --- | --- |
| `ui-color-warning` | `#1F3F77` | `#FFFFFF` |
| `ui-color-on-warning` | `#FBFCFD` | `#1B3766` |
| `ui-color-warning-tint` | `#E3EAF4` | `#2C4C82` |
| `ui-color-danger` | `#1F3F77` | `#FFFFFF` |
| `ui-color-on-danger` | `#FBFCFD` | `#1B3766` |
| `ui-color-danger-text` | `#1F3F77` | `#FFFFFF` |
| `ui-color-danger-tint` | `#E3EAF4` | `#2C4C82` |
| `rp-pencil` | `#1F3F77` | `#FFFFFF` |
| `rp-danger-hover` | `#17315F` | `#E3ECFA` |
| `rp-danger-active` | `#0F2347` | `#C9DAF5` |

### 3.9 Contrast, computed

| Check of the repo, with `tokens/contrast.json` | Result |
| --- | --- |
| At `e550aa5`: light and dark, each modifier by itself | 3374 pairs, 0 too weak |
| After A1: also every two modifiers together, such as one ink with more contrast, or touch with compact | 10122 pairs, 0 too weak |

The weakest pairs (needed: 4.5:1 for text, 3:1 for edges):

| Ratio | Scheme | Pair |
| --- | --- | --- |
| 4.57:1 | light | yellow-on-fill on yellow-fill, 16% darker |
| 4.67:1 | dark | text-secondary on selection-focused |
| 4.67:1 | light | danger-text on surface+danger-tint+active |
| 4.67:1 | light | danger-text on overlay+danger-tint+active |
| 4.90:1 | light | text-secondary on surface+active |
| 4.90:1 | light | text-secondary on sidebar+active |
| 4.90:1 | light | text-secondary on selection-focused |
| 4.92:1 | light | text-placeholder on surface+selected |

Read for daily use:

| On top | Ground | Light | Dark |
| --- | --- | --- | --- |
| `text` | `surface` | 10.0:1 | 11.8:1 |
| `text-secondary` | `surface` | 6.1:1 | 7.5:1 |
| `text-placeholder` | `surface` | 5.5:1 | 6.9:1 |
| `text` | `overlay` | 10.3:1 | 9.4:1 |
| `text-secondary` | `overlay` + `active` | 5.0:1 | 8.5:1 |
| `on-accent` | `accent` | 10.0:1 | 11.8:1 |
| `danger-text` | `surface` | 6.8:1 | 6.7:1 |
| `danger-text` | `overlay` | 6.9:1 | 5.4:1 |
| `on-danger` | `danger` | 6.5:1 | 8.7:1 |
| `rp-pencil` | `surface` | 6.4:1 | 5.8:1 |
| `rp-pencil` | `overlay` | 6.5:1 | 4.7:1 |
| `border-control` | `surface` | 10.0:1 | 11.8:1 |
| `rp-line-field` | `surface` | 3.4:1 | 4.6:1 |
| `focus` | `surface` | 10.0:1 | 11.8:1 |
| `focus` | `canvas` | 9.2:1 | 13.7:1 |
| `text-disabled` | `surface` | 3.7:1 | 5.1:1 |
| `text-tertiary` | `surface` | 3.0:1 | 4.2:1 |
| `separator` | `surface` | 2.0:1 | 2.4:1 |

`text-tertiary` is below 4.5:1, `separator` is below 3:1, on purpose. They never carry information and are never
the only edge of a control. Disabled text is not checked by rule, and is 3.7:1 (light) and 5.1:1 (dark) here.

## 4. Icons

- **Shared glyphs:** `createIcons({ strokeWidth: 1.75, overrides })`. Own drawings, no artwork of others: crumb (a slash),
  danger (the revision triangle of a drawing), clear, sidebar, inspector, spinner, more (three square dots).
- **Square ends, mitred corners.** `createIcons` writes round ones. CSS overrides that for all icons, also those that an
  app brings. Thin line icons work best (Tabler 3.62.0 is MIT, VERIFIED; Lucide is what the showcase uses).
- **Sizes:** 18 px, in small controls 14 px.
- Status icons: `check-circle`, `clock`, `ban`, triangle, `pencil`. The triangle is danger, the pencil a warning. Each
  stands next to a word.

## 5. DesignOptions and layout

The full code is in the appendix. It passes `defineDesign` (VERIFIED).

| Option | Value | Why |
| --- | --- | --- |
| `density` | `regular` | 32 px controls, 36 px rows |
| `select.overlapTrigger` | `false` | The list hangs below its box |
| `dialog` | `center`, close button | A sheet on the sheet |
| `tooltip` | 400 ms, 6 px | |
| `formSection.fieldOrientation` | `vertical` | The name stands in the edge of the box |
| `collapsedSidebar` | `hidden` | A strip of icons is not a drawing |
| `closed` | `null` | No part stands on the sidebar, so nothing moves when it is closed |
| `breadcrumbs` | `full` | The title block stands far from the title, so the path names the page too |
| `sidebarRange`, `inspectorRange` | 200 to 360, 280 to 480 | |

**Regular (700 px and wider)**

| Region | Rows | Size, display |
| --- | --- | --- |
| `contentBar` | 1: start: sidebarToggle, title; end: search, actions, inspectorToggle. 2: start: views; end: viewActions | `md`, words |
| `contentFooter` (title block) | 1: brand, account; 2: breadcrumbs | `md`, icons |
| `omit` | history | |

**Narrow (below 700 px)**

| Region | Rows | Size, display |
| --- | --- | --- |
| `contentBar` | start: sidebarToggle, title; end: inspectorToggle | `md`, icons |
| `pageHeader` | 1: start: views; end: search, viewActions. 2: actions | `md`, words |
| `contentFooter` | brand, account | `md`, icons |
| `omit` | breadcrumbs, history | |

**The second row** is a strip of 44 px (36 in compact) under the title row, parted from it by a thin line. A page without
views and view options has no such row and no line. Views are full-height cells of the strip, with thin lines between them.
The view that is on has a tint and a 4 px bar that stands on the line of the strip.

**On a phone** the views and the search share one row, and the search takes what is left. So two rows stand above the content
and not three.

**The title block has two forms, one markup:**

- **Page, window 600 px or higher:** 428 px wide, two rows, in the bottom end corner of the content. The page gets 112 px
  padding below and `scroll-padding-block-end: 100px`, so it hides nothing and focus never ends up behind it. In a column under
  500 px it takes the whole width, and its line lies on the line of the sidebar.
- **`flush` content, a page with a `Table`, low window or phone:** one strip under the content: brand, path, person. When the
  whole path has no room, `ui` shows only the way back. Where even that has no room its cell is 48 px with three dots, so that
  the name of the app stays whole. On a phone under 375 px that name is 18 px, and under 350 px its icon goes.

**The bar adapts to its own width, not to the window:**

| Bar | Change |
| --- | --- |
| any | The search is 200 px wide and gives way first, down to 84 px |
| under 1000 px | The second line stands under the title and not beside it, and the title is 20 px. A row that wraps keeps the width of both, and the search has to pay for it |
| under 940 px | Buttons lose their icon, never their word |
| under 700 px | Less space in the buttons and in the search, no separators. A row stays one line: what has no room goes into "More" (ADR 2) |
| under 500 px | The title is 18 px, less space between the parts. The search is only its icon, in a box as large as the button "More", until people type in it: then it is 140 px or more |

What still does not fit goes into the menu "More" of the toolbar (C6 of [contract-changes.md](contract-changes.md), already
built), the main action last. A5 offers `primaryLabel` for this width. This design does not need it: words are its look, and
a word without its icon is shorter than a word with one. A `Toolbar` of an app may still use it: then the other actions are
icons, 6 px apart and not 4, because the main one is a solid box.

DRAWN at 1440, 1280, 1280 x 560, 1180, 1000, 860, 760 and 390 px. MEASURED at 700 to 860 px with the sidebar open and at 320
to 390 px: a title of 14 letters and the name of the app are whole at each width.

## 6. Recipes: the components that exist

The repo has 20 at commit `e550aa5`; `form`, `icon`, `stack` and `portal-root` need no CSS. Every slot, axis value and state
of `slots.json` has a rule in the appendix or a reason why not. Here is what a person should see.

### 6.1 `design-root`, `portal-root`

Sets the ink, Plex Sans 14/20, the hatch, the focus marks and `--rp-ground`. **`--rp-ground` is the colour behind a
control.** Everything with an own ground (dialog, popup, later card) sets it, so a field name can cut a gap in its line.
`portal-scope` gets the same. Selected text: ink at 20%.

**The root of a scope needs `:scope`.** The page, a `design-root`, the `app-shell` and the `portal-scope` each carry
`data-design`, so each is the root of its own scope and the limit of the one around it. A rule that starts with
`[data-slot='app-shell']`, `[data-narrow]` or `[data-rp-pencil='none']` alone then matches nothing on that element (MEASURED
in Chromium), and `pnpm check` does not see it. Write `:scope[data-slot='app-shell']`, or name the root before a nested `&`,
as in `[data-rp-pencil='none'] &`.

### 6.2 `button`

| | Rest | Hover | Pressed | Focus | Disabled | Loading |
| --- | --- | --- | --- | --- | --- | --- |
| `secondary` | 1 px ink edge, no fill | `hover` | `active` | 2.3 | dashed edge, grey words | Words hidden, circle in their place |
| `primary` | solid ink, words in paper colour, 600 | `accent-hover` | `accent-active` | 2.3 | dashed, **no fill** | the same |
| `ghost` | no edge, 8 px padding | `hover` | `active` | 2.3 | grey words | the same |
| `danger` + `secondary` | red edge, red words | `hover` | `active` | ink | dashed | red |
| `danger` + `primary` | solid red | `rp-danger-hover` | `rp-danger-active` | ink | dashed | red |
| `danger` + `ghost` | red words | `hover` | `active` | ink | grey | red |

Sizes: `xs` 24 px, 12 px text, padding 6; `sm` 28 px, 13 px, padding 10; `md` 32 px, padding 12; `lg` 40 px, padding 16.
`button-icon` 18 px, in `xs` and `sm` 14 px, 2 px closer to the edge. `button-label` never wraps. `button-spinner` has the
colour of the words. On touch the small sizes keep their look and take a target of 44 px from `::before`; `::after` belongs to
the focus marks. A button with an open menu keeps the look of `active`. CSS asks for `[aria-haspopup][aria-expanded='true']`,
because `[data-popup-open]` also comes with an open tooltip.

`ButtonLink` is a link that looks like a button: an `<a>` with the slot `button`, a variant, a tone and a size. It is never
disabled or busy. So no rule may ask for the element `button`. In forced colours the main one sets its own colours, the
others keep the link colour, and that is right: it is a link.

### 6.3 `icon-button`

Square. `ghost` in secondary ink, ink on hover; `secondary` with edge; `primary` solid. `danger` red. **`pressed`:** ink
edge (red for `danger`) and a 4 px bar at the foot; on `primary` the bar is a light line. Sizes as Button. Disabled: dashed edge, `ghost`
without edge. Loading: only the circle. Focus never has run-on lines. Target 44 px on touch. With its menu open: as Button.

### 6.4 `text-field`

1 px ink edge, no fill, padding 12. Alone 32 px, in a Field 40 px (small 36), so that the name in the edge has room.
`search`: icon before, clear button 24 px. `cell`: no edge, the ruled row is its box, focus inside. `chip`: 28 px, lighter
edge. States: focus 2.3; invalid 2 px red; readonly only the line it stands on; disabled dashed. Prefix and suffix in
secondary ink. All icons, also those of a search, are 14 px in `xs` and `sm`, and in `xs` the clear button is 20 px. Hover does nothing: the text cursor says enough (`@unstyled`). The colour of a placeholder comes from the
token `text-placeholder` in `ui`; a design has no `::placeholder` rule (A2). When disabled the input sets that token to
`currentcolor`.

### 6.5 `select`

Trigger as TextField. **Hover, pressed and open make the edge 2 px**, the same line as the frame of the list. A tint would
show the gap behind the name as a light patch. `cell` may use the tint, because it has no name. Readonly hides the arrow. Placeholder has its own ink.
Popup: 2 px frame, overlay ground, as wide as its trigger. Group name: small capitals; groups are parted by a 1 px line.
Item 32 px: **highlighted** = 12 px hatch strip and 1 px frame; **selected** = 600 and a check at the end; description
13 px in secondary ink; disabled grey. Scroll arrows 24 px on overlay ground.

### 6.6 `field`

Name: lettering capitals, 13 px, in the flow, so a long name wraps upward and its last line stands in the gap. Required: a
star in the colour of the name, because red only means that something is wrong. Help and error 13 px, indented to the text in
the box, 9 px below it, so that the focus frame stays free. Error: triangle and words in red, the name turns red too. `horizontal`: name at the start in a third of the width, on the middle line of the box. In `cell` and `chip`
the Field adds nothing. Disabled: the name is grey, but not
the help, because it often says why the field is off.

### 6.7 `form-section`

Title 18/24 lettering, description 13 px, 10 px between boxes, at most 640 px wide. Footer at the end side, 12 px between
buttons. Four or more fields: see 2.5. `form` itself has no look: it is `structural`.

### 6.8 `dialog`, `confirm-dialog`

Scrim is tracing paper: the page stays visible but pale. Frame 2 px. `sm` 400, `md` 520, `lg` 760 px; the confirm dialog
440. Head with a line under it, close button at 12 px from the corner. Body padding 20 px (focus marks need 10). Buttons at
the end. A dialog behind another one lies under tracing paper too. A thin line stands where a body that scrolls hides
more. Confirm: icon in a square frame, and beside it title and one sentence.
`danger`: dense red hatch along the start edge, red icon frame, red button. The error line stands above the buttons.

### 6.9 `sidebar`

Items 32 px, 20 px in from the edge so the hatch strip has room. Hover tint, pressed tint, focus frame inside. **Open
page:** 2 px frame, hatch strip of 12 px, 600. With focus: a second frame after the strip. Disabled: dashed frame, and a dashed
strip when it is the open page too. Badge:
mono 13 px. **Tone:** `warning` keeps the ink and gets a 2 px red line under the badge, or under the name
when there is no badge; `danger` makes icon, name and badge
red. **Struck:** the name in secondary ink with a thin red line through it. So a cancelled crossing is a struck name with a
red icon and a red badge. The reason, for example "Cancelled", is hidden text that `ui` makes from `struck`. Section name: small capitals; its toggle 24 px. A strip of icons does not exist
here: a closed sidebar is gone (`@unstyled rail`).

### 6.10 `app-shell`

- **Sheet:** desk colour outside, a thin line at 5 px, 14 px margin with eight zones across and six down, centring marks
  of 2 px that run through the frame, then the 2 px frame. All inside one padding of 20 px.
- **Bar:** 56 px, a 1 px line below. Title 25/32 lettering, second line beside it on one base line, below it under
  1000 px.
  Views and view options: a row of 44 px under it, between two lines.
- **Panes:** sidebar 2 px line, inspector 1 px line. Same ground as the sheet.
- **Resizer:** hover shows a second line beside the first, pressed 4 px, focus 6 px.
- **Skip link:** a 2 px framed box. **Drawers:** 2 px line at the free side, head 56 px, scrim. Opacity only.
- `content="page"` has 24 px padding, 20 above; `flush` has none.
- **Ruled rows:** in the page, the inspector and a drawer, a `Stack` with exactly a name and a value at both ends stands on a
  1 px line, and so do words with a caption under them. A heading right above the first name gets a 2 px line, as the head of a
  table. This is CSS on the slots `stack` and `text` until `ui` has a component for facts and one for a list. Then these three
  rules move there.
- **Print:** the title block prints with the page. Without backgrounds, as most people print, Chrome paints white under every
  gradient. So the sheet keeps its colours (`print-color-adjust: exact`), and there are no focus marks on paper (MEASURED).

### 6.11 The rest

- **`toolbar`:** `label` 8 px gap, `primaryLabel` 6, `icon` 4 px. A group shares its edges. Separator 1 x 20 px in
  `separator`. A toggle that is on: tint and a 4 px bar at its foot, with words and as an icon. "More" looks like the others.
- **`menu`:** the frame and rows of the select popup, 32 px, touch 44. Highlighted: hatch strip and 1 px frame. A check at
  the end when `checked`. Shortcut in mono, secondary ink. Groups in small capitals, a 1 px line between them. `danger`: red
  words and icon, no red ground, strip in ink. Disabled: grey.
- **`breadcrumbs`:** 13 px, slash between, last one 600. Link: underline on hover, tint when pressed, frame on focus.
  Without room for the whole path only the way back, with an arrow (`breadcrumbs-back`); `ui` does that.
- **`tooltip`:** overlay ground, 1 px ink edge, 13 px, shortcut in mono. No arrow.
- **`text`:** `title` 25/32 and `heading` 18/24 in lettering; `body` 14/20; `label` 13/18; `caption` 12/16; `code` mono
  13; `reading` 16/26, at most 68 characters. Tones as in 2.1: `warning` is ink with a red line, `success` is ink in 500,
  `accent` is ink in 600, `secondary` the lighter ink.
- **`stack`, `icon`:** structure only.

## 7. Recipes: components that come later

Names are from `components.md`. All use the same few parts: frame, hatch strip, dashed edge, double line, red mark.

### Batch 1: choice and value

| Component | Look |
| --- | --- |
| Checkbox | 20 px box, 1 px edge, a heavy check in ink. Mixed: small hatched square. Never filled |
| CheckboxGroup, RadioGroup | 28 px rows. `card`: framed boxes that share edges; chosen = 2 px frame and hatch strip |
| Radio | Circle 20 px with a dot of 10 px |
| Switch | 36 x 20 box, square knob 14 px. On: hatch behind the knob, knob solid. Works without colour |
| Toggle, ToggleGroup | IconButton `pressed`: 3 px bar at the foot. Groups share edges |
| SegmentedControl | Joined boxes. Chosen: hatch strip, 2 px frame, 600 |
| TextArea | TextField with free height; resize corner of two slanted lines |
| NumberField | Plus and minus as two cells with 1 px lines. `scrub`: arrows of a dimension line on the name |
| Slider | A dimension line with end ticks; the chosen part 4 px thick; knob 10 x 20 px box with a stroke. Marks are ticks |
| Label, Fieldset | Lettering capitals. A legend stands in the gap of its frame, as a field name does |

### Batch 2: layers

| Component | Look |
| --- | --- |
| ContextMenu, submenus | As `menu` in 6.11. The row that opened a submenu keeps its strip |
| Popover, HoverCard, InfoTip | 2 px frame, overlay ground, no arrow; a 1 px leader line to the trigger is allowed |
| Drawer | 2 px line at the free side. From below on phones |
| Toast | 1 px frame, hatch strip at the start: ink, red for danger. Bottom end, above the title block |
| Tabs | Folder tabs: open tab has a 2 px frame without a bottom line and joins the panel. Others words only. `vertical`: strip as in the sidebar |
| ScrollArea | Square thumb of 6 px in `border`. Fade: none; a dashed line shows that there is more |
| ButtonGroup, SplitButton | Shared edges, one line between |
| Kbd | 18 px box, lighter edge, mono 12 px |

### Batch 3: status and surfaces

| Component | Look |
| --- | --- |
| Badge | Icon and word without a box. `outline` lighter edge. `count` in a balloon, mono 12 px. Tones as in 2.1 |
| Tag | 24 px box, lighter edge, 8 px strip in the coloured pencil at the start |
| Progress | 10 px box, done part hatched, with an end line. Ring: thick on thin |
| Meter | Dimension line with a 5 px bar. Above the limit: whole meter red, with the word |
| Spinner | Circle three quarters drawn, centre point |
| Skeleton | Dashed boxes in `separator`, no shimmer |
| Avatar | Balloon of 28 px with initials in lettering. A photo keeps its 1 px ring |
| Card | 1 px frame, no fill, title with a line under it. A card in a card has a thin line only. Chosen: 2 px and hatch strip |
| Item | Ruled row, the parts as a table row |
| Banner | 1 px frame, hatch strip, icon, words. Danger: frame, strip and icon red, words in ink |
| EmptyState | A large cross from corner to corner in `separator`, as an empty field on a drawing; words on paper ground above it |
| Separator | 1 px. Collapsible and Accordion: ruled rows, chevron |

### Batches 4 and 5: text, tables, search

| Component | Look |
| --- | --- |
| Heading, Link | Lettering; levels differ by size and by the line below. Link: ink, 1 px underline, 2 px on hover |
| Code, CopyButton | Mono. Code in a sentence without box; a block has a 1 px frame |
| BulletList | Short dashes; numbers in mono |
| Table | See 7.1 |
| DescriptionList | The ruled rows of 6.10: name 13 px at the start, value at the end, 32 px high |
| FormattedNumber, RelativeTime | Mono in tables; missing value is a dash |
| Image | 1 px frame. Loading: the empty field cross |
| InputGroup | Cells inside one edge, 1 px lines between |
| Combobox, Autocomplete, TagInput, Listbox | Select popup and Tag. Match: 600 and underline, never a coloured ground |
| CommandPalette | 640 px, 2 px frame, search row with a line under it, footer with keys |
| Pagination | Joined numbers; the current one 2 px frame and 600 |
| ShowMore, OverflowList | Words `+3`, underlined. AsyncBoundary: a hatched line at the top while refreshing |

### 7.1 Tables and data grids

Head: lettering capitals 13 px, 30 px high, 2 px line below. Rows 36 px (compact 28), 1 px `separator`, no stripes, no
vertical lines except in a grid that can be edited. First column 22 px in, for the strip. Numbers mono, at the end side.
Hover tint. Chosen: 2 px frame, strip, 600; neighbours that are chosen form one frame. Focus on a row: frame inside.
Focus on a chosen row: second, thin frame. Active cell: 2 px frame; range: `selection-range` with a 1 px edge. Frozen
column: 2 px line. Sum: 1 px line above and 2 px below. Drop: dash-dot line. **Cancelled row:** struck words in secondary
ink, red line, status cell not struck.

### 7.2 Charts

- Ground: grid of 8 and 40 px (add `rp-grid` here, see 3.3). Base line 2 px. Numbers mono 12 px in secondary ink. Names in ink.
- **Series in ink first:** 1 solid, 2 dashed 7-3, 3 dotted, 4 dash-dot, 5 long dash, 6 double. The named series is 2 px
  (`line-strong`, F1 of [contract-changes.md](contract-changes.md)) with ringed points, the others 1 px. No line is wider than
  2 px. A second tint (`line` of a category) only from the fourth series, or when the app asks.
- **Bars and areas:** hatch, dense hatch, cross hatch, dots, horizontal lines, empty. With a 1 px edge. Cancelled or
  missing: dashed edge, empty.
- Names at the end of the line, not in a legend, for four series or less.
- Limit: red dash-dot with its word. Values are shown as a dimension line with arrows, for the chosen mark only.
- One axis. Hover: a thin vertical line and a framed tooltip.

### 7.3 Canvas, graph, timeline

Grid of 8 and 40 px in `rp-grid` (add it here, see 3.3). Objects 2 px, helper lines 1 px, hidden parts dashed, centre lines dash-dot, cut
surfaces hatched. Numbers of parts in balloons of 20 px on leader lines. Chosen object: 2 px frame with 6 px square grips
and its size as dimension lines. Comments and problems: red cloud, red leader, red balloon. Connections turn at right
angles, 1 px; running ones 2 px. Tools: a small framed bar in the corner. The dense picture shows most of this.

## 8. Access

| Mode | What happens |
| --- | --- |
| **Forced colours** | DRAWN in Chromium, which really repaints in this mode. WebKit only reports the mode and keeps its colours. Fills go, lines stay, and this design is lines. Chosen rows take `Highlight`, and red words and lines in them take its text colour. Pressed and primary take `ButtonText`. Invalid is 3 px instead of red. Hidden edges (`transparent`) become `Canvas`, because this mode paints them. Meter, slider and progress must draw their value with a border, not a background: on the first drawing the value was gone |
| **More contrast** | Ink `#12294F`, secondary text in ink, field lines in ink. Checked with the red pencil and with one ink |
| **Less movement** | All durations 0 |
| **Right to left** | DRAWN at 1280. Everything mirrors through logical properties. The hatch keeps its direction, as on drawings |
| **Touch** | Controls 44, targets 44, nav rows 44, fields 48 with 16 px text. Also when the density is compact (A1) |
| **Colour-blind** | Each status has a word and an icon |
| **Zoom to 200%** | Actions go into "More", then the narrow layout. ASSUMED, not looked at |
| **Print** | Ink on white, with the title block. ASSUMED, not printed |

## 9. What the shared contract lacks

Checked against `packages/ui/src` on 2026-12-26. C2 is from `linear.md`, G2 and G3 are from `more-designs.md`.
[contract-changes.md](contract-changes.md) puts the gaps of all designs together and decides. **Closed there before this
design is built:** R1 (A7), C2 (A5 and C6). Later: R5 (B1), R2 (D2), G3 (F1), G2 (F2). Rejected, and CSS does it: R3, R4.

| No. | Gap | Where | General change | Weight |
| --- | --- | --- | --- | --- |
| **R1** | An app cannot say that a row is late or cancelled. The ferry page can only change the icon, so the red pencil cannot reach the sidebar | `sidebar/sidebar.tsx` (`SidebarItemProps`), `sidebar.spec.ts`; later `Item`, `List`, `TableRow` | `tone?: 'neutral' \| 'warning' \| 'danger'` as axis `tone`. For cancelled also `struck?: string`: the reason in words. The name stands in `<s>`, and the reason, for example "Cancelled", is hidden text. A plain yes or no is not enough, because most screen readers do not read `<s>` out (ASSUMED) | High |
| **G2** | A chart series differs by colour only | `design/definition.ts`, new `chart` | `chart.seriesMark: 'color' \| 'pattern'`, `chart.seriesLabels: 'legend' \| 'direct'`. `ui` draws a fixed set of six dashes and six patterns in the text colour, with tiles of whole pixels | High, before batch 13 |
| **G3** | Charts, canvas and graph cannot read line widths | `design/tokens.ts`, `design/use-resolved-tokens.ts` | Public tokens `line-thin`, `line-regular`, `line-strong` | High, before batch 13 |
| **C2** | A bar shows all words or all icons. At 700 to 1000 px three words, a search field and a title are too much. Our CSS now removes icons and shrinks the search | `design/shell-layout.ts` (`toolbarDisplay`), `toolbar/toolbar.tsx` | Value `'primaryLabel'`, and actions that do not fit move into a menu | Medium |
| **R2** | The title block ends at the inspector. On a real sheet it lies under everything | `design/shell-layout.ts`, `app-shell/app-shell.tsx` | New region `footer` below content and inspector. Useful for each design with a status bar | Low |
| **R3** | `createIcons` always writes round ends and corners | `icons/create-icons.tsx` line 59 | Options `lineCap` and `lineJoin`, round by default. CSS works around it | Low |
| **R4** | A design cannot know that a form is long, except by counting fields | `form-section/form-section.tsx`, `form-section.spec.ts` | `layout?: 'separate' \| 'joined'` as an axis, chosen by the app; the design may keep its own default. Batch 1 already plans `Fieldset layout: stacked, joined` | Medium |
| **R5** | A meter, slider or progress that draws its value as a background vanishes in forced colours, in every design | Batches 1 and 3 | Write in the component guide: the value is an element, filled with a border or `CanvasText`. Add it to the tests | Medium |

## 10. Rubric

0 = no, 1 = partly, 2 = yes. Pass is 90% and **no zero on a bold line**. Look at 1440 x 900 and 390 x 844, light and dark,
at 1x and 2x.

**The idea**

1. **It reads as a drawing sheet at first sight, and still as a normal, quick app.**
2. In greyscale everything can still be told apart, except which button deletes.
3. **No shadow, gradient, blur or rounded corner, except radio, count and avatar.**
4. No made-up drawing text, and no name, font or artwork of a company.
5. Three line weights at most on one page, and each keeps its meaning.

**Sheet and shell**

6. Margin, zone ticks and four centring marks are crisp at 1x.
7. **The title block stands in the bottom end corner of the content and hides nothing. Tab through a long page to prove it.**
8. In a low window, under a grid and on a phone the title block is one strip.
9. The title is never cut to make room for actions, at 1100 and at 768 px.
10. The sidebar has a 2 px line, the inspector 1 px.
11. Printing keeps the title block.

**Ink and red**

12. **Red shows only for error, loss, late and correction.** Count it on five pages.
13. **A destructive button cannot be taken for the main one.**
14. **Every red thing has a word or an icon.**
15. Late is ink with a red line; cancelled is red. The two cannot be mixed up.
16. Good news has no colour.
17. With `data-rp-pencil="none"` no red is left and nothing is lost in words.
18. **All pairs of the contrast check pass, normal and more contrast.**
19. The dark sheet is blue, not black, and pleasant after one working day.

**Type**

20. **The 1 in `11:10` is clear in titles.**
21. Title, heading, field name and table head are lettering; everything else is Plex.
22. National Park, Plex Sans and Plex Mono really load; no false bold.
23. Numbers in a column line up.
24. Polish, Vietnamese, Greek, Cyrillic and Arabic text shows without boxes.
25. Arabic and Hebrew names have no letter spacing.

**Controls**

26. **All six states of a button can be told apart in a still picture.**
27. Disabled is dashed everywhere, also for the main button.
28. The name of a field stands in the gap, on paper, on overlay and in a dialog, without a patch.
29. A name of two lines pushes the box down and does not cover it.
30. **A form with eight fields is one block with one frame.**
31. A checked box, radio and switch are clear without colour.

**Focus and choice**

32. **Focus is visible on each control and never touches its neighbour.**
33. Run-on corners only where there is 12 px of room; none is cut off by a scroll box.
34. **A chosen row with focus shows two frames.**
35. The hatch never lies behind words.
36. At 1x each pixel of the hatch is ink or ground.

**Layers and motion**

37. Dialogs and menus stand out by their 2 px frame in both schemes.
38. **A dialog that destroys has the red strip.**
39. Nothing moves; with less movement nothing fades.

**Phone and access**

40. **At 390 px nothing scrolls sideways, targets are 44 px, and the three actions fit on one line.**
41. The ruler starts at the content edge and the title block keeps the safe area free.
42. **In forced colours each state and each value is still there.**
43. Mirrored, strip, name, slash and title block change sides.

**Data**

44. Series can be told apart in a black and white print.
45. A table of 13 rows, a drawing and a chart fit 1440 x 900 and stay calm.
46. An old value struck through can still be read.

## 11. Order of work

1. The contract changes A1 to A9, with their ADR (decision 6 of the owner). Without them the layout of part 5 does not
   compile.
2. Take tokens, options and CSS from this file, run `pnpm gen` and `pnpm check rulingpen`. Build with the red pencil, and ask
   the owner to confirm it with new pictures.
3. Tests in three browsers, then the kit pages.
4. Add Plex Sans, Plex Mono and National Park to the showcase and `THIRD_PARTY_NOTICES.md`.
5. Give the ferry page `tone` and `struck`, if that did not come with A7.
6. Score with part 10. Use it for one full day in the dark scheme before the later batches.
7. F1 and F2 before batch 13.

## 12. Limits

- The pictures were made in Chromium only. `:has()`, `@scope`, `conic-gradient` and container queries are in all current browsers (ASSUMED for the
  exact versions of the tests).
- The tables, chart and canvas in the pictures are drawings with scratch CSS.
- The names of fonts in other scripts were checked in packages, not looked at on screen, except in the font test.
- A photo or a colourful logo looks foreign here. The 1 px frame helps, more is not possible.
- `docs/research/more-designs.md` still names Routed Gothic and Tabler. This spec is newer.

## Appendix: working source

A copy of the package, made by script. Change the package, not this copy. `tokens/*.json` follow from the tables in
part 3. The keys `closed` and `breadcrumbs`, the parts `views` and `viewActions`, `data-tone` and `data-struck` on a sidebar
item and the display `primaryLabel` come with A3 to A7 of [contract-changes.md](contract-changes.md).

### `src/index.ts`

```ts
import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { rulingpenIcons } from './icons';

/**
 * A drawing sheet: one ink, line weights and hatch, a title block, and a red pencil for what is wrong. Import
 * `@helico-tech/design-rulingpen/styles.css` once. The app loads the fonts
 * IBM Plex Sans, IBM Plex Mono and National Park.
 */
export const rulingpen: DesignDefinition = defineDesign({
  id: 'rulingpen',
  name: 'Rulingpen',
  icons: rulingpenIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 400, offset: 6 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        contentBar: {
          rows: [
            { start: ['sidebarToggle', 'title'], end: ['search', 'actions', 'inspectorToggle'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        // The title block.
        contentFooter: {
          rows: [{ start: ['brand'], end: ['account'] }, { start: ['breadcrumbs'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        omit: ['history'],
      },
      narrow: {
        contentBar: {
          rows: [{ start: ['sidebarToggle', 'title'], end: ['inspectorToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [{ start: ['views'], end: ['search', 'viewActions'] }, { start: ['actions'] }],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        contentFooter: { rows: [{ start: ['brand'], end: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        // The bar already names the page, and the drawer shows where it belongs.
        omit: ['breadcrumbs', 'history'],
      },
      // No part stands on the sidebar.
      closed: null,
      // The title block stands far from the title, so the path names the page too.
      breadcrumbs: 'full',
      collapsedSidebar: 'hidden',
      sidebarRange: [200, 360],
      inspectorRange: [280, 480],
    },
  },
});
```

### `src/icons.tsx`

```tsx
import { createIcons, type IconSet } from '@helico-tech/ui';

const draw = (d: string, extra?: React.ReactNode): React.ReactNode => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="square">
    <path d={d} />
    {extra}
  </svg>
);

/** Square ends and corners. CSS sets the caps of the shared glyphs, see `design-root.css`. */
export const rulingpenIcons: IconSet = createIcons({
  strokeWidth: 1.75,
  overrides: {
    breadcrumbSeparator: draw('M15 5 9 19'),
    // The revision triangle of a drawing.
    danger: draw('M12 3.5 22 20.5H2ZM12 10v4.5M12 17.4v.1'),
    clear: draw('m7 7 10 10M17 7 7 17'),
    inspector: draw('M3.5 4.5h17v15h-17ZM15 4.5v15M17.6 8.5h.4M17.6 12h.4'),
    sidebar: draw('M3.5 4.5h17v15h-17ZM9 4.5v15M6 8.5h.4M6 12h.4'),
    more: draw('M4.5 11h2v2h-2ZM11 11h2v2h-2ZM17.5 11h2v2h-2Z'),
    // A circle still being drawn: three quarters done.
    spinner: draw('M12 3.5a8.5 8.5 0 1 1-8.5 8.5M12 12h.01'),
  },
});
```

### `tokens/contrast.json`, as a list

| Text or line | Grounds, from back to front | Minimum |
| --- | --- | --- |
| `ui.color.text` | `ui.color.overlay`, `ui.color.selected` | 4.5 |
| `ui.color.text-secondary` | `ui.color.overlay`, `ui.color.active` | 4.5 |
| `ui.color.danger-text` | `ui.color.overlay`, `ui.color.active` | 4.5 |
| `ui.color.danger-text` | `ui.color.surface`, `ui.color.danger-tint`, `ui.color.active` | 4.5 |
| `ui.color.on-danger` | `rp.danger-hover` | 4.5 |
| `ui.color.on-danger` | `rp.danger-active` | 4.5 |
| `ui.color.border-control` | `ui.color.surface` | 3 |
| `rp.line-field` | `ui.color.surface` | 3 |
| `rp.pencil` | `ui.color.surface` | 3 |
| `ui.color.border-control` | `ui.color.overlay` | 3 |
| `rp.line-field` | `ui.color.overlay` | 3 |
| `rp.pencil` | `ui.color.overlay` | 3 |
| `ui.color.border-control` | `ui.color.raised` | 3 |
| `rp.line-field` | `ui.color.raised` | 3 |
| `rp.pencil` | `ui.color.raised` | 3 |
| `ui.color.border-control` | `ui.color.canvas` | 3 |
| `rp.line-field` | `ui.color.canvas` | 3 |
| `rp.pencil` | `ui.color.canvas` | 3 |
| `ui.color.warning` | `ui.color.surface` | 3 |
| `ui.color.danger-text` | `ui.color.sidebar`, `ui.color.active` | 4.5 |
| `ui.color.danger-text` | `ui.color.sidebar`, `ui.color.selected` | 4.5 |
| `ui.color.danger-text` | `ui.color.overlay`, `ui.color.selected` | 4.5 |
| `rp.pencil` | `ui.color.sidebar`, `ui.color.active` | 3 |
| `rp.pencil` | `ui.color.sidebar`, `ui.color.selected` | 3 |

### CSS

Each file stands inside this wrapper. `src/styles.css` imports `tokens.gen.css` and all of them.

```css
@layer components {
  @scope ([data-design='rulingpen']) to (:scope [data-design]) {
    /* the file */
  }
}
```

#### `src/app-shell.css`

```css
   /* ---- The sheet ---- */

   /*
    * Desk, paper with a margin, and a thick frame. Ticks make eight zones across and six down. Each is a line of its own
    * behind the whole sheet, because a browser puts that on whole pixels, and the steps of a pattern not.
    */
   :scope[data-slot='app-shell'] {
     isolation: isolate;
     padding: var(--rp-margin);
     background: var(--ui-color-canvas);

     &::before {
       --_l: linear-gradient(var(--ui-color-separator) 0 0) no-repeat;

       position: absolute;
       z-index: -1;
       inset: 5px;
       border: var(--rp-line-thin) solid var(--ui-color-separator);
       background:
         var(--_l) 12.5% 0 / 1px 100%,
         var(--_l) 25% 0 / 1px 100%,
         var(--_l) 37.5% 0 / 1px 100%,
         var(--_l) 62.5% 0 / 1px 100%,
         var(--_l) 75% 0 / 1px 100%,
         var(--_l) 87.5% 0 / 1px 100%,
         var(--_l) 0 16.667% / 100% 1px,
         var(--_l) 0 33.333% / 100% 1px,
         var(--_l) 0 66.667% / 100% 1px,
         var(--_l) 0 83.333% / 100% 1px,
         var(--ui-color-surface);
       content: '';
     }

     /* Centring marks run through the frame. */
     &::after {
       --_c: linear-gradient(var(--ui-color-border-control) 0 0) no-repeat;

       position: absolute;
       z-index: 1;
       inset: 6px;
       background:
         var(--_c) 50% 0 / 2px 20px,
         var(--_c) 50% 100% / 2px 20px,
         var(--_c) 0 50% / 20px 2px,
         var(--_c) 100% 50% / 20px 2px;
       content: '';
       pointer-events: none;
     }

     > [data-slot='app-shell-body'] {
       border: var(--rp-line-strong) solid var(--ui-color-border-control);
       background: var(--ui-color-surface);
     }
   }

   [data-slot='app-shell-skip-link'] {
     padding: var(--ui-space-sm) var(--ui-space-md);
     border: var(--rp-line-strong) solid var(--ui-color-border-control);
     background: var(--ui-color-overlay);
     font-weight: var(--ui-weight-strong);

     &:focus {
       outline: 2px solid var(--ui-color-focus);
       outline-offset: 2px;
     }
   }

   /* ---- Bars ---- */

   [data-slot='app-shell-bar'] {
     background: var(--ui-color-surface);

     &:is([data-region='topBar'], [data-region='contentBar'], [data-region='sidebarBar']) {
       justify-content: center;
       min-block-size: var(--ui-toolbar-height);
       padding-inline: var(--ui-pane-padding);
       border-block-end: var(--rp-line-regular) solid var(--ui-color-border-control);
     }

     &[data-region='contentBar'] {
       container: rp-bar / inline-size;
     }

     &[data-region='sidebarFooter'] {
       padding: var(--ui-space-sm) var(--ui-space-md);
       border-block-start: var(--rp-line-regular) solid var(--ui-color-border-control);
     }

     &[data-region='pageHeader'] {
       gap: var(--ui-space-md);
       padding: var(--ui-pane-padding) var(--ui-pane-padding) 0;
     }
   }

   [data-slot='app-shell-row'],
   [data-slot='app-shell-side'] {
     gap: var(--ui-space-sm);
   }

   [data-region='contentBar'] > [data-slot='app-shell-row'] {
     gap: var(--ui-space-lg);

     /* Views and view options: a strip under the title, between two lines. */
     &:has(> [data-slot='app-shell-side'] > :is([data-part='views'], [data-part='viewActions'])) {
       min-block-size: calc(var(--rp-bar-strip) + var(--rp-line-thin));
       margin-inline: calc(-1 * var(--ui-pane-padding));
       padding-inline: var(--ui-pane-padding);
       border-block-start: var(--rp-line-thin) solid var(--ui-color-separator);
     }

     /* With a second row the bar grows, and the title keeps its own 56 px. */
     &:has([data-part='title']):not(:only-child) {
       min-block-size: var(--ui-toolbar-height);
     }
   }

   [data-slot='app-shell-part'] {
     /* The second line of the title comes beside it, and moves below when there is no room. */
     &[data-part='title'] {
       flex-flow: row wrap;
       align-items: baseline;
       column-gap: var(--ui-space-md);
     }

     /* `ui` lets the search give way before the title is cut, down to its smallest width. */
     &[data-part='search'] {
       min-inline-size: 84px;
       max-inline-size: 200px;
     }

     /* The drawing in the button, not its box, stands on the edge of the text. */
     &[data-part='sidebarToggle'] {
       margin-inline-start: calc((var(--ui-icon-md) - var(--ui-control-md)) / 2 - 1px);
     }

     &[data-part='inspectorToggle'] {
       flex: none;
       max-inline-size: none;
       margin-inline-end: calc((var(--ui-icon-md) - var(--ui-control-md)) / 2 - 1px);
     }

     /* A person without a menu is plain text, with the same room beside it as a button. */
     &[data-part='account']:not(:has(> :is([data-slot='button'], [data-slot='icon-button']))) {
       padding-inline: var(--ui-space-sm);
     }
   }

   /* A small window: words stay, icons go. Those rules are about buttons, so they stand in `toolbar.css`. */
   [data-slot='app-shell-title'] {
     font-family: var(--rp-font-lettering);
     font-size: var(--ui-text-ui-2xl);
     font-weight: var(--rp-weight-lettering);
     line-height: var(--ui-leading-ui-2xl);
     letter-spacing: var(--rp-tracking);
   }

   [data-slot='app-shell-subtitle'] {
     color: var(--ui-color-text-secondary);
   }

   /*
    * Not enough room for title and second line beside each other. A row that wraps keeps the width of both, and the search
    * needs that. A smaller title is better than a cut one.
    */
   @container rp-bar (inline-size < 1000px) {
     [data-slot='app-shell-part'][data-part='title'] {
       flex-flow: column nowrap;
       align-items: flex-start;
     }

     [data-slot='app-shell-title'] {
       font-size: var(--ui-text-ui-xl);
       line-height: 26px;
     }

     [data-slot='app-shell-subtitle'] {
       font-size: var(--ui-text-ui-sm);
       line-height: var(--ui-leading-ui-sm);
     }
   }

   @container rp-bar (inline-size < 500px) {
     [data-slot='app-shell-title'] {
       font-size: var(--ui-text-ui-lg);
       line-height: var(--ui-leading-ui-lg);
     }

     [data-region='contentBar'] > [data-slot='app-shell-row'] {
       gap: var(--ui-space-sm);
     }

     [data-slot='app-shell-side'] {
       gap: 5px;
     }

     /* Half a word helps nobody. The search is its icon until people type, and the title keeps its words. */
     [data-slot='app-shell-part'][data-part='search'] {
       &:focus-within {
         min-inline-size: 140px;
       }

       &:not(:focus-within):has(input:placeholder-shown) {
         min-inline-size: var(--ui-control-md);
         max-inline-size: var(--ui-control-md);
       }
     }
   }

   [data-slot='app-shell-brand'] {
     gap: 10px;
     font-family: var(--rp-font-lettering);
     font-size: var(--ui-text-ui-xl);
     font-weight: var(--rp-weight-lettering);
     line-height: var(--ui-leading-ui-xl);
     letter-spacing: var(--rp-tracking);
   }

   [data-slot='app-shell-brand-icon'] {
     inline-size: 24px;
     block-size: 24px;
     color: var(--ui-color-brand);
   }

   /* ---- The title block ---- */

   [data-slot='app-shell-center'] {
     position: relative;
   }

   /* One strip: name, place, person. So under a grid or canvas, in a low window and on a phone. */
   [data-region='contentFooter'] {
     /* Above the centring mark of the sheet, which would run into its words. */
     position: relative;
     z-index: 2;
     flex-flow: row;
     border-block-start: 2px solid var(--ui-color-border-control);

     > [data-slot='app-shell-row'] {
       display: contents;

       > [data-slot='app-shell-side'] {
         min-block-size: 36px;
         padding-inline: var(--ui-space-lg);

         &[data-side='start'] {
           flex: 0 1 auto;
           min-inline-size: 0;
         }

         &[data-side='end'] {
           order: 2;
           flex: none;
           padding-inline: var(--ui-space-sm);
           border-inline-start: 1px solid var(--ui-color-border-control);
         }
       }

       /* The place takes what is left. */
       + [data-slot='app-shell-row'] > [data-side='start'],
       &:only-child > [data-side='start'] {
         order: 1;
         flex: 1 0 0;
         min-inline-size: 0;
       }

       + [data-slot='app-shell-row'] > [data-side='start'] {
         flex: 1 0 48px;
         border-inline-start: 1px solid var(--ui-color-border-control);
       }
     }
   }

   /* On a page it stands in the corner of the sheet, in two rows. The page keeps free what lies behind it. */
   @media (height >= 600px) {
     :scope:not([data-narrow]) > [data-slot='app-shell-body'] [data-slot='app-shell-main'][data-content='page'] {
       scroll-padding-block-end: 100px;

       > [data-slot='app-shell-content'] {
         padding-block-end: 112px;
       }

       + [data-region='contentFooter'] {
         position: absolute;
         inset-block-end: 0;
         inset-inline-end: 0;
         flex-flow: column;
         /* In a small window it takes the whole width: its line lies on the line of the sidebar, never just beside it. */
         inline-size: min(100% + 2px, max(428px, (500px - 100%) * 999));
         border-inline-start: 2px solid var(--ui-color-border-control);

         > [data-slot='app-shell-row'] {
           display: flex;
           gap: 0;
           min-block-size: 44px;

           > [data-side='start'] {
             flex: 1;
           }

           > [data-side='end'] {
             align-self: stretch;
           }

           + [data-slot='app-shell-row'] {
             min-block-size: 36px;
             border-block-start: 1px solid var(--ui-color-border-control);

             > [data-side='start'] {
               border-inline-start: 0;
             }
           }
         }
       }
     }
   }

   /* ---- Panes ---- */

   [data-slot='app-shell-pane'] {
     background: var(--ui-color-sidebar);

     &[data-pane='sidebar'] {
       border-inline-end: var(--rp-line-strong) solid var(--ui-color-border-control);
     }

     &[data-pane='inspector'] {
       border-inline-start: var(--rp-line-regular) solid var(--ui-color-border-control);
     }
   }

   [data-slot='app-shell-pane-scroll'] {
     scrollbar-width: thin;

     &:focus-visible {
       outline: 2px solid var(--ui-color-focus);
       outline-offset: -2px;
     }

     [data-pane='inspector'] > & {
       padding: 20px var(--ui-space-lg);
     }
   }

   [data-slot='app-shell-resizer'] {
     &::after {
       position: absolute;
       inset-block: 0;
       inset-inline-start: -2px;
       inline-size: 2px;
       content: '';
     }

     /* The line gets a second line beside it, as an edge that can move. */
     &:is(:hover, [data-look='hover'])::after {
       inset-inline-start: 2px;
       inline-size: 1px;
       background: var(--ui-color-border-control);
     }

     &:is(:active, [data-look='active'])::after {
       inline-size: 4px;
       background: var(--ui-color-border-control);
     }

     &:is(:focus-visible, [data-look='focus']) {
       outline: none;

       &::after {
         inset-inline-start: -4px;
         inline-size: 6px;
         background: var(--ui-color-focus);
       }
     }
   }

   /* ---- Content ---- */

   [data-slot='app-shell-main'] {
     scroll-padding-block-start: var(--ui-sticky-offset);

     &:focus-visible:not([tabindex='-1']) {
       outline: 2px solid var(--ui-color-focus);
       outline-offset: -2px;
     }
   }

   [data-slot='app-shell-content'][data-content='page'] {
     padding-block-start: 20px;
   }

   [data-slot='app-shell-content'][data-content='flush'] {
     background: var(--ui-color-surface);
   }

   /*
    * Rows of a parts list: a name with its value at the other end, or words with a caption under them. Each stands on a
    * ruled line, and a heading right above the first name gets the thick line of a head.
    */
   :is([data-slot='app-shell-content'], [data-slot='app-shell-pane-scroll']) {
     [data-slot='stack'][data-direction='row'][data-justify='between']:has(
         > [data-slot='text']:first-child + [data-slot='text']:last-child
       ) {
       padding-block: 1px 6px;
       border-block-end: var(--rp-line-thin) solid var(--ui-color-separator);
     }

     [data-slot='stack'][data-direction='column'][data-gap='none']:has(
         > [data-slot='text']:first-child + [data-slot='text'][data-variant='caption']:last-child
       ) {
       padding-block-end: 11px;
       border-block-end: var(--rp-line-thin) solid var(--ui-color-separator);
     }

     [data-slot='text'][data-variant='heading']:has(
         + [data-slot='stack'][data-direction='row'][data-justify='between']
           > [data-slot='text']:first-child
           + [data-slot='text']:last-child
       ) {
       padding-block-end: 5px;
       border-block-end: var(--rp-line-strong) solid var(--ui-color-border-control);
     }
   }

   /* ---- Phone ---- */

   /*
* No room for a margin. The bar at the top becomes the scale ruler of the sheet: thick line, a division every 8 px, a
* long one every 40. The title block is the last strip.
*/
   :scope[data-narrow] {
     --ui-pane-padding: var(--ui-space-lg);

     padding: 0;
     background: var(--ui-color-surface);

     &::before,
     &::after {
       display: none;
     }

     > [data-slot='app-shell-body'] {
       border: 0;
     }

     [data-region='contentBar'] {
       position: relative;
       container: none;
       min-block-size: calc(56px + env(safe-area-inset-top));
       padding-block-start: env(safe-area-inset-top);
       border-block-end-width: 2px;

       /* The long lines start at the edge of the text. */
       --_from: 90deg;

       &:dir(rtl) {
         --_from: 270deg;
       }

       &::after {
         --_ink: var(--ui-color-border-control);

         position: absolute;
         z-index: 1;
         inset-inline: 0;
         inset-block-start: calc(100% + 2px);
         block-size: 9px;
         background:
           repeating-linear-gradient(var(--_from), transparent 0 15px, var(--_ink) 0 16px, transparent 0 40px),
           repeating-linear-gradient(var(--_from), transparent 0 7px, var(--_ink) 0 8px) 0 0 / 100% 5px no-repeat,
           var(--ui-color-surface);
         content: '';
       }
     }

     /* 2 px less than on a wide screen, or the edge of the window cuts the focus outline. */
     [data-region='contentBar'] {
       [data-part='sidebarToggle'] {
         margin-inline-start: -12px;
       }

       [data-part='inspectorToggle'] {
         margin-inline-end: -12px;
       }
     }

     [data-slot='app-shell-title'] {
       font-size: 22px;
       line-height: 26px;
     }

     [data-slot='app-shell-subtitle'] {
       font-size: var(--ui-text-ui-sm);
       line-height: var(--ui-leading-ui-sm);
     }

     [data-region='pageHeader'] {
       padding-block-start: 26px;
     }

     [data-region='pageHeader'] > [data-slot='app-shell-row']:has([data-part='search']) {
       > [data-side='start'] {
         flex-grow: 0;
       }

       > [data-side='end'] {
         flex-grow: 1;
       }

       [data-part='search'] {
         max-inline-size: none;
       }

       /* `ui` keeps the room of a large button for "More", and then it does not end where the page ends. */
       [data-part='viewActions'] {
         min-inline-size: var(--ui-control-md);
       }
     }

     /* Three actions fit beside each other without their icons. The rest goes into the menu "More". */
     [data-region='pageHeader'] {
       [data-slot='toolbar'] {
         justify-content: flex-start;
       }

       [data-slot='toolbar-separator'],
       [data-slot='button-icon'] {
         display: none;
       }
     }

     /* The smallest phones: the name of the app stays whole. First it gets smaller, then its sign goes. */
     @media (width < 375px) {
       [data-slot='app-shell-brand'] {
         gap: 6px;
         font-size: var(--ui-text-ui-lg);
       }
     }

     @media (width < 350px) {
       [data-slot='app-shell-brand-icon'] {
         display: none;
       }
     }

     [data-region='contentFooter'] {
       padding-block-end: env(safe-area-inset-bottom);

       > [data-slot='app-shell-row'] > [data-slot='app-shell-side'] {
         min-block-size: 44px;
       }
     }
   }

   /* ---- Drawers ---- */

   [data-slot='app-shell-drawer-backdrop'] {
     background: var(--ui-color-scrim);
     transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

     &:is([data-starting-style], [data-ending-style]) {
       opacity: 0;
     }
   }

   [data-slot='app-shell-drawer'] {
     border: 0 solid var(--ui-color-border-control);
     background: var(--ui-color-surface);
     color: var(--ui-color-text);
     outline: none;
     transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

     &[data-side='start'] {
       border-inline-end-width: 2px;
     }

     &[data-side='end'] {
       border-inline-start-width: 2px;

       > [data-slot='app-shell-pane-scroll'] {
         padding: var(--ui-space-lg);
       }
     }

     &:is([data-starting-style], [data-ending-style]) {
       opacity: 0;
     }
   }

   [data-slot='app-shell-drawer-bar'] {
     min-block-size: var(--ui-toolbar-height);
     padding-inline: var(--ui-space-lg) var(--ui-space-sm);
     border-block-end: 2px solid var(--ui-color-border-control);
   }

   [data-slot='app-shell-drawer-title'] {
     font-family: var(--rp-font-lettering);
     font-size: var(--ui-text-ui-xl);
     font-weight: var(--rp-weight-lettering);
     line-height: 26px;
     letter-spacing: var(--rp-tracking);
   }

   /* A printed page is the drawing itself, with its title block. */
   @media print {
     /* Without backgrounds, as most people print, Chrome makes this layer white, and it lies over the whole page. */
     :scope[data-slot='app-shell']::before,
     :scope[data-slot='app-shell']::after {
       print-color-adjust: exact;
     }

     :scope[data-slot='app-shell'] [data-region='contentFooter'] {
       display: flex;
     }
   }
```

#### `src/breadcrumbs.css`

```css
[data-slot='breadcrumbs'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='breadcrumbs-list'],
[data-slot='breadcrumbs-item'] {
  gap: var(--ui-space-xs);
}

[data-slot='breadcrumbs-link'] {
  padding: 3px 4px;
  margin-inline: -4px;
  text-decoration: underline 1px transparent;
  text-underline-offset: 3px;

  &:is(:hover, [data-look='hover']) {
    color: var(--ui-color-text);
    text-decoration-color: currentColor;
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
    color: var(--ui-color-text);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: -1px;
  }

  @media (pointer: coarse) {
    padding-block: calc((var(--ui-target-size) - var(--ui-leading-ui-sm)) / 2);
  }
}

[data-slot='breadcrumbs-item'][data-selected] {
  color: var(--ui-color-text);
  font-weight: var(--ui-weight-strong);
}

/*
 * Cut to less than 72 px the way back would be one or two letters. Then it is only the three dots. The percentage is
 * the room of the step, and the empty first piece lets browsers put the dots before the first letter.
 */
[data-cut] [data-kept] > [data-slot='breadcrumbs-link'] {
  max-inline-size: max(var(--ui-target-size), (100% - 72px) * 999);

  &::before {
    display: inline-block;
    inline-size: 1px;
    content: '';
  }
}

/* The arrow back, when there is room for one step only: `ui` then shows just the level above. */
[data-slot='breadcrumbs-back'] {
  margin-block-start: -2px;
  margin-inline-end: var(--ui-space-xs);
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: 14px;
    block-size: 14px;
  }
}

[data-slot='breadcrumbs-separator'] {
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: 14px;
    block-size: 14px;
  }
}
```

#### `src/button.css`

```css
[data-slot='button'] {
  --_ground: transparent;
  --_text: var(--ui-color-text);
  --_line: var(--ui-color-border-control);

  gap: var(--ui-space-sm);
  block-size: var(--ui-control-md);
  padding-inline: var(--ui-space-md);
  border: var(--rp-line-regular) solid var(--_line);
  background: var(--_ground);
  color: var(--_text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  cursor: pointer;
  user-select: none;

  &:is(:hover, [data-look='hover']) {
    --_ground: var(--ui-color-hover);
  }

  /* Also while its menu is open. Not `[data-popup-open]`: a button with an open tooltip has that too. */
  &:is(:active, [data-look='active'], [aria-haspopup][aria-expanded='true']) {
    --_ground: var(--ui-color-active);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: 2px;

    /* Not in a bar, a row or a small size: there the neighbour is too close. */
    &:is([data-size='md'], [data-size='lg']):not([data-slot='toolbar'] > *, [data-slot='app-shell-bar'] *)::after {
      position: absolute;
      inset: calc(-1px - var(--rp-focus-reach));
      background: var(--rp-focus-marks);
      content: '';
      pointer-events: none;
    }
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
    --_line: var(--rp-pencil);
  }

  /* The pointer target may be larger than the picture: 44 px for a finger. `::after` belongs to the focus marks. */
  &::before {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }
}

[data-slot='button'][data-variant='primary'] {
  --_ground: var(--ui-color-accent);
  --_text: var(--ui-color-on-accent);
  --_line: var(--_ground);

  font-weight: var(--ui-weight-strong);

  &:is(:hover, [data-look='hover']) {
    --_ground: var(--ui-color-accent-hover);
  }

  &:is(:active, [data-look='active'], [aria-haspopup][aria-expanded='true']) {
    --_ground: var(--ui-color-accent-active);
  }

  &[data-tone='danger'] {
    --_ground: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);

    &:is(:hover, [data-look='hover']) {
      --_ground: var(--rp-danger-hover);
    }

    &:is(:active, [data-look='active'], [aria-haspopup][aria-expanded='true']) {
      --_ground: var(--rp-danger-active);
    }
  }
}

[data-slot='button'][data-variant='ghost'] {
  --_line: transparent;

  padding-inline: var(--ui-space-sm);
}

[data-slot='button'][data-size='xs'] {
  gap: var(--ui-space-xs);
  block-size: var(--ui-control-xs);
  padding-inline: 6px;
  font-size: var(--ui-text-ui-xs);
  line-height: var(--ui-leading-ui-xs);
}

[data-slot='button'][data-size='sm'] {
  gap: 6px;
  block-size: var(--ui-control-sm);
  padding-inline: 10px;
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='button'][data-size='lg'] {
  block-size: var(--ui-control-lg);
  padding-inline: var(--ui-space-lg);
}

[data-slot='button-icon'] {
  &:first-child {
    margin-inline-start: -2px;
  }

  :is([data-size='xs'], [data-size='sm']) > & {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

/* One ink: nothing is red, so what destroys gets the thick line. */
[data-slot='button'][data-tone='danger']:not([data-variant='ghost'], [data-disabled]) {
  [data-rp-pencil='none'] & {
    border-width: var(--rp-line-strong);
  }
}

/* Not available: a broken line, as for an edge that is hidden. */
[data-slot='button'][data-disabled]:not([data-loading]) {
  border: var(--rp-line-regular) dashed var(--rp-line-off);
  background: none;
  color: var(--ui-color-text-disabled);
  cursor: default;

  &[data-variant='ghost'] {
    border-color: transparent;
  }
}

[data-slot='button'][data-loading] {
  cursor: progress;

  > :is([data-slot='button-label'], [data-slot='button-icon']) {
    opacity: 0;
  }
}

[data-slot='button-label'] {
  text-align: center;
}

[data-slot='button-spinner'] {
  color: inherit;
}

@media (forced-colors: active) {
  [data-slot='button'][data-variant='primary']:not([data-disabled]) {
    border-color: ButtonText;
    background: ButtonText;
    color: ButtonFace;
    forced-color-adjust: none;
  }

  [data-slot='button'][aria-haspopup][aria-expanded='true'] {
    border-width: 2px;
  }

  [data-slot='button']:is(:focus-visible, [data-look='focus']) {
    outline-color: Highlight;
  }

  [data-slot='button'][data-disabled]:not([data-loading]) {
    border-color: GrayText;
    color: GrayText;
  }
}
```

#### `src/confirm-dialog.css`

```css
[data-slot='confirm-dialog-backdrop'] {
  background: var(--ui-color-scrim);
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

[data-slot='confirm-dialog-viewport'] {
  container: rp-confirm / inline-size;
}

[data-slot='confirm-dialog'] {
  --rp-ground: var(--ui-color-overlay);
  --_mark: var(--ui-color-border-control);

  display: grid;
  /* Title, body, error, buttons. The words stand beside the icon, and only the body gives way and scrolls. */
  grid-template: auto minmax(0, 1fr) auto auto / auto minmax(0, 1fr);
  inline-size: min(440px, 100% - 2 * var(--ui-space-xl));
  max-block-size: calc(100% - 2 * var(--ui-space-xl));
  padding: 20px;
  overflow: hidden auto;
  border: var(--rp-line-strong) solid var(--ui-color-border-control);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  outline: none;
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }

  /* What will be lost is marked along the whole edge, in red pencil. */
  &[data-tone='danger'] {
    --_mark: var(--rp-pencil);

    padding-inline-start: calc(20px + var(--rp-strip));

    &::before {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: var(--rp-strip);
      border-inline-end: 1px solid;
      background: var(--rp-hatch-dense);
      color: var(--rp-pencil);
      content: '';
    }
  }
}

[data-slot='confirm-dialog-icon'] {
  grid-area: 1 / 1 / 3;
  align-self: start;
  inline-size: 36px;
  block-size: 36px;
  margin-inline-end: 14px;
  border: 1px solid;
  color: var(--_mark);

  > svg {
    inline-size: 20px;
    block-size: 20px;
  }
}

[data-slot='confirm-dialog-title'] {
  grid-column: 2;
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-lg);
  font-weight: var(--rp-weight-lettering);
  line-height: var(--ui-leading-ui-lg);
  letter-spacing: var(--rp-tracking);
  overflow-wrap: anywhere;
}

[data-slot='confirm-dialog-description'] {
  text-wrap-style: pretty;
}

/* Ten pixels of room, or the scroll edge cuts the focus marks of the field. */
[data-slot='confirm-dialog-body'] {
  grid-area: 2 / 2;
  margin: 3px -10px 0;
  padding: 2px 10px 1px;
  scroll-padding-block: var(--ui-space-lg);
  /*
   * A thin line where more is hidden, and at both sides of it what covers it elsewhere. A body often starts between two
   * pixels, and then a line at its very edge would show through.
   */
  background:
    linear-gradient(var(--rp-ground) 0 0) 0 0 / 100% 3px local,
    linear-gradient(var(--rp-ground) 0 0) 0 100% / 100% 3px local,
    linear-gradient(var(--ui-color-separator) 0 0) 0 1px / 100% 1px scroll,
    linear-gradient(var(--ui-color-separator) 0 0) 0 calc(100% - 1px) / 100% 1px scroll;
  background-repeat: no-repeat;
  scrollbar-width: thin;

  &:focus-visible {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: -2px;
  }

  &:has([data-slot='field']) {
    padding-block-end: 10px;
  }
}

[data-slot='confirm-dialog-body'] > * + [data-slot='field'] {
  margin-block-start: var(--ui-space-md);
}

[data-slot='confirm-dialog-error'] {
  grid-area: 3 / 2;
  display: flex;
  gap: 6px;
  margin-block-start: var(--ui-space-md);
  color: var(--ui-color-danger-text);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='confirm-dialog-footer'] {
  grid-area: 4 / 1 / auto / -1;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ui-space-md);
  justify-content: flex-end;
  margin-block-start: 20px;

  [data-slot='confirm-dialog-body']:has([data-slot='field']) ~ & {
    margin-block-start: 10px;
  }
}

@container rp-confirm (inline-size < 600px) {
  [data-slot='confirm-dialog'] {
    align-self: end;
    inline-size: 100%;
    border-width: 2px 0 0;
    padding-block-end: max(20px, env(safe-area-inset-bottom));
  }

  [data-slot='confirm-dialog-footer'] > * {
    flex: 1 1 auto;
  }
}
```

#### `src/design-root.css`

```css
:scope {
  /* What lies behind a control. Dialogs, popups and cards set it, so that a label can cut a gap in a line. */
  --rp-ground: var(--ui-color-surface);

  --rp-tracking: 0.03em;
  --rp-tracking-capitals: 0.06em;

  /* Hatch in the text colour of the element. One tile, so every strip starts the same. */
  --rp-hatch: linear-gradient(
      135deg,
      currentColor 5.9%,
      transparent 0 44.1%,
      currentColor 0 55.9%,
      transparent 0 94.1%,
      currentColor 0
    )
    0 0 / 6px 6px;
  --rp-hatch-dense: linear-gradient(
      135deg,
      currentColor 12.5%,
      transparent 0 37.5%,
      currentColor 0 62.5%,
      transparent 0 87.5%,
      currentColor 0
    )
    0 0 / 4px 4px;

  /* The four lines of a focus outline, drawn on past its corners. Lies in a box of 10 px around the control. */
  --_f: linear-gradient(var(--ui-color-focus) 0 0) no-repeat;
  --_e: calc(100% - 6px);
  --rp-focus-marks:
    var(--_f) 0 6px / 6px 2px, var(--_f) 100% 6px / 6px 2px, var(--_f) 0 var(--_e) / 6px 2px,
    var(--_f) 100% var(--_e) / 6px 2px, var(--_f) 6px 0 / 2px 6px, var(--_f) var(--_e) 0 / 2px 6px,
    var(--_f) 6px 100% / 2px 6px, var(--_f) var(--_e) 100% / 2px 6px;
}

/* On a 1x screen a slanted gradient turns grey. There the hatch is built from whole pixels: one dot per row, one step aside. */
@media (resolution <= 1dppx) {
  :scope {
    --_d: conic-gradient(from 270deg at 1px 1px, currentColor 90deg, transparent 0);
    --rp-hatch:
      var(--_d) 0 4px / 5px 5px, var(--_d) 1px 3px / 5px 5px, var(--_d) 2px 2px / 5px 5px,
      var(--_d) 3px 1px / 5px 5px, var(--_d) 4px 0 / 5px 5px;
    --rp-hatch-dense: var(--_d) 0 2px / 3px 3px, var(--_d) 1px 1px / 3px 3px, var(--_d) 2px 0 / 3px 3px;
  }
}

/* These scripts have no capitals, and space between their letters breaks words apart. */
:scope,
* {
  &:is(:lang(ar), :lang(fa), :lang(ur), :lang(he), :lang(hi), :lang(th)) {
    --rp-tracking: 0;
    --rp-tracking-capitals: 0;
  }
}

/*
 * The outline stays. The marks are a background, and the browser takes those away from some controls only. On paper
 * Chrome makes them a white box over the control.
 */
@media print, (forced-colors: active) {
  :scope {
    --rp-focus-marks: none;
  }
}

:scope:is(:root, [data-slot='design-root'], [data-slot='portal-scope'], [data-slot='app-shell']) {
  color: var(--ui-color-text);
  font-family: var(--ui-font-ui);
  font-size: var(--ui-text-ui-md);
  font-style: normal;
  font-weight: var(--ui-weight-regular);
  font-variant: normal;
  line-height: var(--ui-leading-ui-md);
  letter-spacing: normal;
  text-align: start;
  text-transform: none;
  font-synthesis: none;
  accent-color: var(--ui-color-accent);
  caret-color: auto;
  cursor: auto;
  scrollbar-color: var(--ui-color-border) transparent;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

:scope:root,
:scope[data-slot='design-root'][data-painted] {
  background: var(--ui-color-surface);
}

::selection {
  background: var(--ui-color-text-selection);
}

/* Drawn with a pen of one width: square ends, sharp corners. Also for icons that the app brings. */
:is([data-slot='icon'], [data-slot$='-icon']) > svg {
  stroke-width: 1.75;
  stroke-linecap: square;
  stroke-linejoin: miter;
}
```

#### `src/dialog.css`

```css
/* Tracing paper over the drawing. */
[data-slot='dialog-backdrop'] {
  background: var(--ui-color-scrim);
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

[data-slot='dialog-viewport'] {
  container: rp-dialog / inline-size;
}

[data-slot='dialog'] {
  --rp-ground: var(--ui-color-overlay);

  inline-size: min(520px, 100% - 2 * var(--ui-space-xl));
  max-block-size: calc(100% - 2 * var(--ui-space-xl));
  border: var(--rp-line-strong) solid var(--ui-color-border-control);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  outline: none;
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &[data-size='sm'] {
    inline-size: min(400px, 100% - 2 * var(--ui-space-xl));
  }

  &[data-size='lg'] {
    inline-size: min(760px, 100% - 2 * var(--ui-space-xl));
  }

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }

  &[data-nested-dialog-open]::after {
    position: absolute;
    inset: 0;
    background: var(--ui-color-scrim);
    content: '';
  }

  > [data-slot='icon-button']:last-child {
    position: absolute;
    inset-block-start: 11px;
    inset-inline-end: 12px;
  }
}

[data-slot='dialog-header'] {
  flex: none;
  padding: 13px 20px 12px;
  padding-inline-end: 56px;
  border-block-end: var(--rp-line-regular) solid var(--ui-color-border-control);
}

[data-slot='dialog-title'] {
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-lg);
  font-weight: var(--rp-weight-lettering);
  line-height: var(--ui-leading-ui-lg);
  letter-spacing: var(--rp-tracking);
}

[data-slot='dialog-description'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

/* At least 10 px at every side, so that the focus marks are not cut off. */
[data-slot='dialog-body'] {
  padding: 14px 20px 10px;
  scroll-padding-block: var(--ui-space-lg);
  /*
   * A thin line where more is hidden, and at both sides of it what covers it elsewhere. A body often starts between two
   * pixels, and then a line at its very edge would show through.
   */
  background:
    linear-gradient(var(--rp-ground) 0 0) 0 0 / 100% 3px local,
    linear-gradient(var(--rp-ground) 0 0) 0 100% / 100% 3px local,
    linear-gradient(var(--ui-color-separator) 0 0) 0 1px / 100% 1px scroll,
    linear-gradient(var(--ui-color-separator) 0 0) 0 calc(100% - 1px) / 100% 1px scroll;
  background-repeat: no-repeat;
  scrollbar-width: thin;

  &:focus-visible {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: -2px;
  }
}

[data-slot='dialog-footer'] {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: var(--ui-space-md);
  justify-content: flex-end;
  padding: 10px 20px 20px;
}

/* Phone: the sheet lies at the bottom edge, close to the thumb. */
@container rp-dialog (inline-size < 600px) {
  [data-slot='dialog'],
  [data-slot='dialog']:is([data-size='sm'], [data-size='lg']) {
    align-self: end;
    inline-size: 100%;
    border-width: 2px 0 0;
    padding-block-end: env(safe-area-inset-bottom);
  }

  [data-slot='dialog-footer'] > * {
    flex: 1 1 auto;
  }
}
```

#### `src/field.css`

```css
[data-slot='field'] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);

  &:is([data-appearance='cell'], [data-appearance='chip']) {
    block-size: 100%;
  }

  /* Room for a name in the line. A small control in an inspector needs it too. */
  &:not([data-appearance='cell'], [data-appearance='chip'])
    :is([data-slot='text-field'], [data-slot='select-trigger']) {
    block-size: var(--rp-field);

    &:is([data-size='xs'], [data-size='sm']) {
      block-size: calc(var(--rp-field) - 4px);
      --_inset: var(--ui-space-md);
      --_start: var(--ui-space-md);
    }
  }
}

[data-slot='field-label'] {
  color: var(--ui-color-text-secondary);
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--rp-weight-lettering);
  line-height: 16px;
  letter-spacing: var(--rp-tracking-capitals);
  text-transform: uppercase;
}

/* The name stands in a gap of the top edge. If it needs two lines, the last one stands in the gap. */
[data-slot='field'][data-orientation='vertical'] > [data-slot='field-label']:not([data-visually-hidden]) {
  z-index: 1;
  justify-self: start;
  max-inline-size: calc(100% - 16px);
  margin-block-end: -8px;
  margin-inline-start: 8px;
  padding-inline: 5px;
  background: var(--rp-ground);

  /* While it divides a page, Chrome forgets a negative margin in a grid, and the name leaves its gap. */
  @media print {
    position: relative;
    inset-block-start: 8px;
    margin-block-end: 0;
  }
}

[data-slot='field-required'] {
  margin-inline-start: 2px;
}

/* The frame that a design draws around the control. */
[data-slot='field-control'] {
  position: relative;
}

/* Below the focus frame, which ends 4 px under the box. */
[data-slot='field-description'] {
  margin-block-start: 9px;
  padding-inline-start: 13px;
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
  text-wrap-style: pretty;
}

[data-slot='field-error'] {
  display: flex;
  gap: 6px;
  margin-block-start: 9px;
  padding-inline-start: 13px;
  color: var(--ui-color-danger-text);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-leading-ui-sm);
  }
}

[data-slot='field-error-text'] {
  min-inline-size: 0;
}

/* Name beside the control, on the middle line of the box. */
[data-slot='field'][data-orientation='horizontal']:not([data-appearance='cell'], [data-appearance='chip']) {
  grid-template-columns: minmax(112px, 1fr) minmax(0, 2fr);
  column-gap: var(--ui-space-lg);

  > [data-slot='field-label'] {
    align-self: start;
    margin-block-start: calc((var(--rp-field) - 16px) / 2);
  }

  > :not([data-slot='field-label']) {
    grid-column: 2;
  }
}

[data-slot='field'][data-invalid] > [data-slot='field-label'] {
  color: var(--ui-color-danger-text);
}

/* Not the help below it: that often says why the field is off, so people must be able to read it. */
[data-slot='field'][data-disabled] > [data-slot='field-label'] {
  color: var(--ui-color-text-disabled);
}
```

#### `src/form-section.css`

```css
   [data-slot='form-section'] {
     display: grid;
   }

   [data-slot='form-section-header'] {
     max-inline-size: 60ch;
   }

   [data-slot='form-section-title'] {
     font-family: var(--rp-font-lettering);
     font-size: var(--ui-text-ui-lg);
     font-weight: var(--rp-weight-lettering);
     line-height: var(--ui-leading-ui-lg);
     letter-spacing: var(--rp-tracking);
   }

   [data-slot='form-section-description'] {
     color: var(--ui-color-text-secondary);
     font-size: var(--ui-text-ui-sm);
     line-height: var(--ui-leading-ui-sm);
     text-wrap-style: pretty;
   }

   [data-slot='form-section-body'] {
     display: grid;
     gap: 10px;
     max-inline-size: 640px;
     margin-block-start: 10px;
   }

   [data-slot='form-section-footer'] {
     display: flex;
     flex-wrap: wrap;
     gap: var(--ui-space-md);
     justify-content: flex-end;
     max-inline-size: 640px;
     margin-block-start: var(--ui-space-lg);

     /* Room for the focus marks between two buttons. */
     > [data-slot='stack'] {
       gap: var(--ui-space-md);
     }
   }

   /*
* A long form is a parts list: one frame, thin lines between the cells, the name inside its cell. From four fields on,
* and then for all sections of that page or dialog, so that two looks never stand on one page.
*/
   :is([data-slot='app-shell-content'], [data-slot='dialog-body']):has(
       [data-slot='form-section-body'] > [data-slot='field'][data-orientation='vertical']:nth-child(4)
     )
     [data-slot='form-section-body'] {
     gap: 0;
     border: var(--rp-line-regular) solid var(--ui-color-border-control);

     > [data-slot='field'] {
       position: relative;
       padding-block-end: 2px;

       + [data-slot='field'] {
         border-block-start: 1px solid var(--rp-line-field);
       }

       /* The cell is the control now: hover, focus and error are drawn on it. */
       &:is(:focus-within, :has([data-look='focus'])) {
         outline: 2px solid var(--ui-color-focus);
         outline-offset: -4px;
       }

       &:has(> :not([data-slot='field-label']) [data-slot='select-trigger']:is(:hover, [data-look='hover'])),
       &:has([data-slot='select-trigger']:is(:active, [data-popup-open])) {
         background: var(--ui-color-hover);
       }

       &[data-invalid] {
         box-shadow: inset 0 0 0 2px var(--rp-pencil);

         &:is(:focus-within, :has([data-look='focus'])) {
           outline-offset: -6px;
         }
       }

       &[data-disabled] {
         outline: 1px dashed var(--rp-line-off);
         outline-offset: -4px;
       }

       > [data-slot='field-label'] {
         margin-block: 7px -3px;
         inset-block-start: 0;
         margin-inline: 8px 0;
         background: none;
       }

       > :is([data-slot='field-description'], [data-slot='field-error']) {
         margin-block-start: -3px;
         padding-block-end: 6px;
       }

       :is([data-slot='text-field'], [data-slot='select-trigger']) {
         block-size: max(32px, var(--ui-target-size));
         border-color: transparent;
         outline: none;
         box-shadow: none;

         &::after {
           display: none;
         }
       }
     }
   }

   /* Here a line without colour gets one, and would cut a gap in the frame. A shadow gets none. */
   @media (forced-colors: active) {
     :is([data-slot='app-shell-content'], [data-slot='dialog-body']):has(
         [data-slot='form-section-body'] > [data-slot='field'][data-orientation='vertical']:nth-child(4)
       )
       [data-slot='form-section-body']
       > [data-slot='field'] {
       isolation: isolate;

       /* The ground of a control has a colour here, so it lies under the focus frame of the cell. */
       :is([data-slot='text-field'], [data-slot='select-trigger']) {
         --_width: 0px;

         z-index: -1;
         border-width: 0;
       }

       &[data-invalid] {
         outline: 3px solid CanvasText;
         outline-offset: -3px;
       }

       &:focus-within {
         outline-color: Highlight;
       }
     }
   }
```

#### `src/icon-button.css`

```css
[data-slot='icon-button'] {
  --_ground: transparent;
  --_text: var(--ui-color-text-secondary);
  --_line: transparent;

  position: relative;
  inline-size: var(--ui-control-md);
  block-size: var(--ui-control-md);
  border: var(--rp-line-regular) solid var(--_line);
  background: var(--_ground);
  color: var(--_text);
  cursor: pointer;

  &:is(:hover, [data-look='hover']) {
    --_ground: var(--ui-color-hover);
    --_text: var(--ui-color-text);
  }

  /* Also while its menu is open, see `button.css`. */
  &:is(:active, [data-look='active'], [aria-haspopup][aria-expanded='true']) {
    --_ground: var(--ui-color-active);
    --_text: var(--ui-color-text);
  }

  /* No marks past the corners: icon buttons nearly always have a neighbour. */
  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: 1px;
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }

  &[data-pressed] {
    --_ground: var(--ui-color-selected);
    --_text: var(--ui-color-text);
    --_line: var(--ui-color-border-control);

    background:
      linear-gradient(var(--_line) 0 0) 0 100% / 100% 4px no-repeat border-box,
      var(--_ground);
  }

  &[data-pressed][data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }

  /* The pointer target may be larger than the picture: 44 px for a finger. */
  &::after {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px);
    content: '';
  }
}

[data-slot='icon-button'][data-variant='secondary'] {
  --_line: var(--ui-color-border-control);
  --_text: var(--ui-color-text);

  &[data-tone='danger'] {
    --_line: var(--rp-pencil);
    --_text: var(--ui-color-danger-text);
  }
}

[data-slot='icon-button'][data-variant='primary'] {
  --_ground: var(--ui-color-accent);
  --_text: var(--ui-color-on-accent);
  --_line: var(--_ground);

  &:is(:hover, [data-look='hover']) {
    --_ground: var(--ui-color-accent-hover);
  }

  &:is(:active, [data-look='active'], [data-pressed], [aria-haspopup][aria-expanded='true']) {
    --_ground: var(--ui-color-accent-active);
  }

  &[data-pressed] {
    background:
      linear-gradient(var(--_text) 0 0) 0 calc(100% - 3px) / 100% 2px no-repeat border-box,
      var(--_ground);
  }

  &[data-tone='danger'] {
    --_ground: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);

    &:is(:hover, [data-look='hover']) {
      --_ground: var(--rp-danger-hover);
    }

    &:is(:active, [data-look='active'], [data-pressed], [aria-haspopup][aria-expanded='true']) {
      --_ground: var(--rp-danger-active);
    }
  }
}

[data-slot='icon-button'][data-size='xs'] {
  inline-size: var(--ui-control-xs);
  block-size: var(--ui-control-xs);
}

[data-slot='icon-button'][data-size='sm'] {
  inline-size: var(--ui-control-sm);
  block-size: var(--ui-control-sm);
}

[data-slot='icon-button'][data-size='lg'] {
  inline-size: var(--ui-control-lg);
  block-size: var(--ui-control-lg);
}

[data-slot='icon-button-icon'] {
  :is([data-size='xs'], [data-size='sm']) > & {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

[data-slot='icon-button'][data-disabled]:not([data-loading]) {
  border: var(--rp-line-regular) dashed var(--rp-line-off);
  background: none;
  color: var(--ui-color-text-disabled);
  cursor: default;

  &[data-variant='ghost'] {
    border-color: transparent;
  }
}

[data-slot='icon-button'][data-loading] {
  cursor: progress;
}

@media (forced-colors: active) {
  [data-slot='icon-button'][data-variant='primary']:not([data-disabled]) {
    border-color: ButtonText;
    background: ButtonText;
    color: ButtonFace;
    forced-color-adjust: none;
  }

  /* The light bar of a main action that is on. */
  [data-slot='icon-button'][data-variant='primary'][data-pressed]:not([data-disabled]) {
    background: linear-gradient(ButtonFace 0 0) 0 calc(100% - 3px) / 100% 2px no-repeat border-box ButtonText;
  }

  /* On is not the same as the main action, so it keeps the bar at its foot and no fill. */
  [data-slot='icon-button'][data-pressed]:not([data-variant='primary'], [data-disabled]) {
    border-block-end: 4px solid;
  }

  [data-slot='icon-button'][aria-haspopup][aria-expanded='true'] {
    border: 2px solid;
  }

  [data-slot='icon-button']:is(:focus-visible, [data-look='focus']) {
    outline-color: Highlight;
  }

  [data-slot='icon-button'][data-disabled]:not([data-loading]) {
    color: GrayText;
  }
}
```

#### `src/menu.css`

```css
[data-slot='menu-positioner'] {
  outline: none;
}

[data-slot='menu'] {
  --rp-ground: var(--ui-color-overlay);

  min-inline-size: 200px;
  padding: var(--ui-space-xs);
  border: var(--rp-line-strong) solid var(--ui-color-border-control);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  outline: none;
  scrollbar-width: thin;
  transition: opacity var(--ui-duration-fast) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

/* The same row as in the list of a select: the hatched strip marks it. */
[data-slot='menu-item'] {
  position: relative;
  gap: var(--ui-space-sm);
  min-block-size: max(var(--ui-row-md), var(--ui-target-size));
  padding-block: 5px;
  padding-inline: 20px 10px;
  outline: none;
  cursor: pointer;
  user-select: none;

  &[data-tone='danger'] {
    color: var(--ui-color-danger-text);
  }

  &[data-highlighted] {
    outline: 1px solid var(--ui-color-border-control);
    outline-offset: -1px;

    &::before {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: var(--rp-strip);
      border-inline-end: 1px solid;
      background: var(--rp-hatch);
      color: var(--ui-color-text);
      content: '';
    }
  }

  &[data-disabled] {
    color: var(--ui-color-text-disabled);
    cursor: default;
  }
}

/* The check stands at the end, where it does not push the names to the side. */
[data-slot='menu-item-indicator'] {
  order: 1;
  visibility: hidden;

  [data-checked] > & {
    visibility: visible;
  }
}

[data-slot='menu-item-icon'] {
  color: var(--ui-color-text-secondary);

  :is([data-disabled], [data-tone='danger']) > & {
    color: inherit;
  }
}

[data-slot='menu-item-label'] {
  padding-inline-end: var(--ui-space-lg);
}

[data-slot='menu-item-shortcut'] {
  color: var(--ui-color-text-secondary);
  font-family: var(--ui-font-mono);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);

  [data-disabled] > & {
    color: inherit;
  }
}

[data-slot='menu-separator'] {
  block-size: var(--rp-line-thin);
  margin-block: var(--ui-space-xs);
  background: var(--ui-color-separator);
}

[data-slot='menu-group'] + [data-slot='menu-group'] {
  margin-block-start: var(--ui-space-xs);
}

[data-slot='menu-group-label'] {
  padding-block: 6px 4px;
  padding-inline: 20px 10px;
  color: var(--ui-color-text-secondary);
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--rp-weight-lettering);
  line-height: 16px;
  letter-spacing: var(--rp-tracking-capitals);
  text-transform: uppercase;
}

@media (forced-colors: active) {
  [data-slot='menu-separator'] {
    background: CanvasText;
  }

  [data-slot='menu-item'][data-highlighted] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    &::before {
      color: inherit;
    }

    > * {
      color: inherit;
    }
  }

  [data-slot='menu-item'][data-disabled] {
    color: GrayText;
  }
}
```

#### `src/select.css`

```css
[data-slot='select-trigger'] {
  --_line: var(--ui-color-border-control);
  --_ground: transparent;
  /* One line that gets thicker, as in `text-field.css`. The words stay in their place. */
  --_width: var(--rp-line-regular);
  --_start: var(--ui-space-md);
  --_end: 10px;

  position: relative;
  gap: var(--ui-space-sm);
  block-size: var(--ui-control-md);
  padding-inline: calc(var(--_start) + 1px - var(--_width)) calc(var(--_end) + 1px - var(--_width));
  border: var(--_width) solid var(--_line);
  background: var(--_ground);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  cursor: pointer;
  user-select: none;

  /* The edge gets thicker. A tint would show the gap behind the label as a light patch. */
  &:is(:hover, [data-look='hover'], :active, [data-look='active'], [data-popup-open]) {
    --_width: var(--rp-line-strong);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: 2px;

    &:is([data-size='md'], [data-size='lg'])[data-appearance='form']:not([data-slot='app-shell-bar'] *)::after {
      position: absolute;
      inset: calc(-1 * var(--_width) - var(--rp-focus-reach));
      background: var(--rp-focus-marks);
      content: '';
      pointer-events: none;
    }
  }

  &:not([data-appearance='cell'])::before {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }
}

[data-slot='select-value'] {
  [data-placeholder] > & {
    color: var(--ui-color-text-placeholder);
  }
}

[data-slot='select-icon'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='select-trigger'][data-size='xs'] {
  --_start: 6px;
  --_end: 4px;

  gap: var(--ui-space-xs);
  block-size: var(--ui-control-xs);
  font-size: var(--ui-text-ui-xs);
}

[data-slot='select-trigger'][data-size='sm'] {
  --_start: 10px;
  --_end: 6px;

  block-size: var(--ui-control-sm);
  font-size: var(--ui-text-ui-sm);
}

[data-slot='select-trigger'][data-size='lg'] {
  block-size: var(--ui-control-lg);
}

:is([data-size='xs'], [data-size='sm']) > [data-slot='select-icon'] {
  inline-size: var(--ui-icon-sm);
  block-size: var(--ui-icon-sm);
}

@media (pointer: coarse) {
  [data-slot='select-trigger']:not([data-appearance='chip']) {
    font-size: 16px;
  }
}

[data-slot='select-trigger'][data-appearance='cell'] {
  --_line: transparent;
  --_start: var(--ui-space-sm);
  --_end: var(--ui-space-sm);

  block-size: 100%;
  min-block-size: var(--ui-control-sm);

  &:is(:hover, [data-look='hover']) {
    --_ground: var(--ui-color-hover);
    --_width: var(--rp-line-regular);
  }

  &:is(:active, [data-look='active'], [data-popup-open]) {
    --_ground: var(--ui-color-active);
    --_width: var(--rp-line-regular);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline-offset: -2px;
  }
}

[data-slot='select-trigger'][data-appearance='chip'] {
  --_line: var(--rp-line-field);
  --_start: var(--ui-space-sm);
  --_end: 4px;

  inline-size: auto;
  max-inline-size: 100%;
  block-size: var(--ui-control-sm);
  font-size: var(--ui-text-ui-sm);
}

[data-slot='select-trigger'][data-readonly] {
  --_ground: transparent;
  --_width: var(--rp-line-regular);

  border-color: transparent transparent var(--rp-line-field);
  cursor: default;

  > [data-slot='select-icon'] {
    visibility: hidden;
  }
}

[data-slot='select-trigger'][data-invalid],
[data-slot='field'][data-invalid] [data-slot='select-trigger'] {
  --_line: var(--rp-pencil);
  --_width: var(--rp-line-strong);
}

[data-slot='select-trigger'][data-disabled] {
  --_width: var(--rp-line-regular);

  border: var(--rp-line-regular) dashed var(--rp-line-off);
  background: none;
  color: var(--ui-color-text-disabled);
  cursor: default;

  > * {
    color: inherit;
  }
}

/* ---- The list ---- */

[data-slot='select-positioner'] {
  outline: none;
}

[data-slot='select-popup'] {
  --rp-ground: var(--ui-color-overlay);

  min-inline-size: var(--anchor-width);
  border: var(--rp-line-strong) solid var(--ui-color-border-control);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  outline: none;
  transition: opacity var(--ui-duration-fast) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

[data-slot='select-list'] {
  max-block-size: min(360px, var(--available-height));
  padding: var(--ui-space-xs);
  outline: none;
  scroll-padding-block: 28px;
  scrollbar-width: thin;
}

[data-slot='select-group'] {
  + :is([data-slot='select-group'], [data-slot='select-item']),
  [data-slot='select-item'] + & {
    margin-block-start: var(--ui-space-xs);
    border-block-start: var(--rp-line-thin) solid var(--ui-color-separator);
    padding-block-start: var(--ui-space-xs);
  }
}

[data-slot='select-group-label'] {
  padding-block: 6px 4px;
  padding-inline: 20px 10px;
  color: var(--ui-color-text-secondary);
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--rp-weight-lettering);
  line-height: 16px;
  letter-spacing: var(--rp-tracking-capitals);
  text-transform: uppercase;
}

/* The hatched strip marks the row, the check the value. */
[data-slot='select-item'] {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--ui-icon-md);
  column-gap: var(--ui-space-md);
  align-content: center;
  align-items: center;
  min-block-size: max(var(--ui-row-md), var(--ui-target-size));
  padding-block: 5px;
  padding-inline: 20px 10px;
  outline: none;
  cursor: default;
  user-select: none;

  &[data-highlighted] {
    outline: 1px solid var(--ui-color-border-control);
    outline-offset: -1px;

    &::before {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: var(--rp-strip);
      border-inline-end: 1px solid;
      background: var(--rp-hatch);
      content: '';
    }
  }

  &[data-selected] {
    font-weight: var(--ui-weight-strong);
  }

  &[data-disabled] {
    color: var(--ui-color-text-disabled);
  }
}

[data-slot='select-item-indicator'] {
  grid-area: 1 / 2;
  display: inline-flex;
  visibility: hidden;

  [data-selected] > & {
    visibility: visible;
  }
}

[data-slot='select-item-text'] {
  grid-area: 1 / 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-slot='select-item-description'] {
  grid-area: 2 / 1;
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--ui-weight-regular);
  line-height: var(--ui-leading-ui-sm);

  [data-disabled] > & {
    color: inherit;
  }
}

[data-slot='select-scroll-arrow'] {
  block-size: 24px;
  background: var(--ui-color-overlay);
  color: var(--ui-color-text-secondary);
}

@media (forced-colors: active) {
  [data-slot='select-trigger'][data-readonly] {
    border-color: Canvas Canvas CanvasText;
  }

  [data-slot='select-item'][data-highlighted] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    > * {
      color: inherit;
    }
  }

  [data-slot='select-trigger'][data-invalid] {
    --_width: 3px;
  }

  :is([data-slot='select-trigger'], [data-slot='select-item'])[data-disabled] {
    border-color: GrayText;
    color: GrayText;
  }
}
```

#### `src/sidebar.css`

```css
/* @unstyled rail: a closed sidebar is gone, a strip of icons is not a drawing */
[data-slot='sidebar'] {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: var(--ui-space-lg) var(--ui-space-md);
}

[data-slot='sidebar-section'] {
  min-inline-size: 0;
}

[data-slot='sidebar-section-label'] {
  min-block-size: 24px;
  padding-inline: var(--ui-space-sm);
  color: var(--ui-color-text-secondary);
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--rp-weight-lettering);
  line-height: 16px;
  letter-spacing: var(--rp-tracking-capitals);
  text-transform: uppercase;
}

[data-slot='sidebar-section-toggle'] {
  inline-size: max(24px, var(--ui-target-size));
  block-size: max(24px, var(--ui-target-size));
  margin-inline-end: -4px;
  color: var(--ui-color-text-secondary);
  cursor: pointer;

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
    color: var(--ui-color-text);
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: -2px;
  }
}

/* Never wider than the sidebar, or one long name pushes the numbers of all rows out of it. */
[data-slot='sidebar-list'] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

[data-slot='sidebar-item'] {
  position: relative;
  gap: 10px;
  min-block-size: var(--rp-nav-row);
  padding-inline: 20px 10px;
  color: var(--ui-color-text);
  cursor: pointer;
  user-select: none;

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
  }

  /* One line inside the row. On the open page it lies inside the frame, so both can be seen. */
  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: -2px;

    /* A second frame inside the first, beside the hatch. */
    &[data-selected] {
      outline: none;

      &::after {
        position: absolute;
        inset: 4px;
        inset-inline-start: calc(var(--rp-strip) + 5px);
        outline: 2px solid var(--ui-color-focus);
        outline-offset: -2px;
        content: '';
        pointer-events: none;
      }
    }
  }

  /* The cut surface of a section: thick outline, hatch in a strip, never behind the words. */
  &[data-selected] {
    box-shadow: inset 0 0 0 2px var(--ui-color-border-control);
    font-weight: var(--ui-weight-strong);

    /* In ink, also when the words are red: red is only for what is wrong. */
    &::before {
      position: absolute;
      inset: 2px auto;
      inset-inline-start: 2px;
      block-size: calc(100% - 4px);
      inline-size: var(--rp-strip);
      border-inline-end: 1px solid;
      background: var(--rp-hatch);
      color: var(--ui-color-border-control);
      content: '';
    }
  }

  &[data-disabled] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: default;

    &::after {
      position: absolute;
      inset: 3px 0;
      inset-inline-start: 12px;
      border: 1px dashed var(--rp-line-off);
      content: '';
    }

    /* The open page stays the open page, in the lighter line. */
    &[data-selected] {
      box-shadow: none;

      &::before {
        inset-block: 3px;
        inset-inline-start: 0;
        block-size: auto;
        border: 1px dashed var(--rp-line-off);
        border-inline-end: 0;
        color: var(--rp-line-off);
      }
    }
  }
}

[data-slot='sidebar-item-icon'] {
  color: var(--ui-color-text-secondary);

  :is([data-selected], [data-disabled]) > & {
    color: inherit;
  }
}

[data-slot='sidebar-item-label'] {
  text-align: start;
}

[data-slot='sidebar-item-badge'] {
  font-family: var(--ui-font-mono);
  font-size: var(--ui-text-ui-sm);
}

/*
 * Late: still valid, so the words stay ink, and the red pencil draws a line. Under the number that says how much, and
 * under the name only when there is no number.
 */
[data-slot='sidebar-item'][data-tone='warning']:not([data-disabled])
  > :is([data-slot='sidebar-item-badge'], [data-slot='sidebar-item-label']:last-child) {
  text-decoration: underline 2px var(--rp-pencil);
  text-underline-offset: 3px;
  text-decoration-skip-ink: none;
}

/* Wrong or lost: the words themselves are red. */
[data-slot='sidebar-item'][data-tone='danger']:not([data-disabled]) {
  color: var(--ui-color-danger-text);

  > [data-slot='sidebar-item-icon'] {
    color: var(--rp-pencil);
  }

  > [data-slot='sidebar-item-badge'] {
    font-weight: var(--ui-weight-medium);
  }

  [data-rp-pencil='none'] & > [data-slot='sidebar-item-badge'] {
    font-weight: var(--ui-weight-strong);
    text-decoration: underline double 1px;
    text-underline-offset: 3px;
  }
}

/* Cancelled: a thin red line through the name, which can still be read. */
[data-slot='sidebar-item'][data-struck]:not([data-disabled]) s {
  color: var(--ui-color-text-secondary);
  text-decoration: line-through 1px var(--rp-pencil);
}

@media (forced-colors: active) {
  /* On the colour of a selection every line and word has the one colour that belongs on it. */
  [data-slot='sidebar-item'][data-selected]:not([data-disabled]) {
    --ui-color-border-control: HighlightText;
    --ui-color-danger-text: HighlightText;
    --ui-color-focus: HighlightText;
    --ui-color-text-secondary: HighlightText;
    --rp-pencil: HighlightText;

    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }

  [data-slot='sidebar-item'][data-disabled] {
    color: GrayText;
  }
}
```

#### `src/text-field.css`

```css
[data-slot='text-field'] {
  --_line: var(--ui-color-border-control);
  /* Thicker is one line and not two beside each other: on a 1.5x screen a light seam would lie between them. */
  --_width: var(--rp-line-regular);
  --_inset: var(--ui-space-md);

  position: relative;
  isolation: isolate;
  gap: var(--ui-space-sm);
  block-size: var(--ui-control-md);
  padding-inline: calc(var(--_inset) + 1px - var(--_width));
  border: var(--_width) solid var(--_line);
  color: var(--ui-color-text);
  cursor: text;

  &:is(:focus-within, [data-look='focus']) {
    outline: 2px solid var(--ui-color-focus);
    outline-offset: 2px;

    &:is([data-size='md'], [data-size='lg'])[data-appearance='form']:not([data-slot='app-shell-bar'] *)::after {
      position: absolute;
      inset: calc(-1 * var(--_width) - var(--rp-focus-reach));
      background: var(--rp-focus-marks);
      content: '';
      pointer-events: none;
    }
  }

  /* The pointer target may be larger than the picture: 44 px for a finger. */
  &:not([data-appearance='cell'])::before {
    position: absolute;
    z-index: -1;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }
}

[data-slot='text-field-input'] {
  block-size: 100%;
  outline: none;

  /* Safari zooms in on smaller text. */
  @media (pointer: coarse) {
    font-size: 16px;
  }
}

[data-slot='text-field-prefix'],
[data-slot='text-field-suffix'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='text-field-clear'] {
  position: relative;
  inline-size: 24px;
  block-size: 24px;
  margin-inline-end: -4px;
  color: var(--ui-color-text-secondary);
  cursor: pointer;

  &:hover {
    background: var(--ui-color-hover);
    color: var(--ui-color-text);
  }

  &::after {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2);
    content: '';
  }
}

[data-slot='text-field'][data-kind='search'] {
  --_inset: 10px;
}

/* In a narrow bar the search gets as small as 100 px. This is the room for its first word. */
@container rp-bar (inline-size < 700px) {
  [data-slot='text-field'][data-kind='search'] {
    --_inset: 7px;

    gap: 6px;
  }
}

/* There the search is only its icon (see `app-shell.css`). The input lies over it, so that a click finds it. */
@container rp-bar (inline-size < 500px) {
  [data-part='search'] [data-slot='text-field'] {
    --_inset: calc((var(--ui-control-md) - var(--ui-icon-md)) / 2 - 1px);
  }

  [data-part='search']
    [data-slot='text-field']:not(:focus-within)
    > [data-slot='text-field-input']:placeholder-shown {
    --ui-color-text-placeholder: transparent;

    margin-inline-start: calc(-1 * var(--ui-icon-md) - 6px);
    cursor: pointer;
  }
}

:is([data-size='xs'], [data-size='sm'])
  > :is([data-slot='text-field-prefix'], [data-slot='text-field-suffix'], [data-slot='text-field-clear'])
  > :is(svg, [data-slot='icon']) {
  inline-size: var(--ui-icon-sm);
  block-size: var(--ui-icon-sm);
}

[data-slot='text-field'][data-size='xs'] {
  --_inset: 6px;

  gap: var(--ui-space-xs);
  block-size: var(--ui-control-xs);
  font-size: var(--ui-text-ui-xs);

  > [data-slot='text-field-clear'] {
    inline-size: 20px;
    block-size: 20px;
  }
}

[data-slot='text-field'][data-size='sm'] {
  --_inset: 10px;

  block-size: var(--ui-control-sm);
  font-size: var(--ui-text-ui-sm);
}

[data-slot='text-field'][data-size='lg'] {
  block-size: var(--ui-control-lg);
}

/* In a table the ruled row is the box. */
[data-slot='text-field'][data-appearance='cell'] {
  --_line: transparent;
  --_inset: var(--ui-space-sm);

  block-size: 100%;
  min-block-size: var(--ui-control-sm);

  &:is(:focus-within, [data-look='focus']) {
    outline-offset: -2px;
  }
}

[data-slot='text-field'][data-appearance='chip'] {
  --_line: var(--rp-line-field);
  --_inset: var(--ui-space-sm);

  inline-size: auto;
  max-inline-size: 100%;
  block-size: var(--ui-control-sm);
  font-size: var(--ui-text-ui-sm);
}

/* Fixed text: only the ruled line that it stands on. */
[data-slot='text-field'][data-readonly] {
  border-color: transparent transparent var(--rp-line-field);
}

[data-slot='text-field'][data-invalid],
[data-slot='field'][data-invalid] [data-slot='text-field'] {
  --_line: var(--rp-pencil);
  --_width: var(--rp-line-strong);
}

[data-slot='text-field'][data-disabled] {
  border: var(--rp-line-regular) dashed var(--rp-line-off);
  color: var(--ui-color-text-disabled);
  cursor: default;

  > * {
    color: inherit;
  }

  > [data-slot='text-field-input'] {
    --ui-color-text-placeholder: currentcolor;
  }
}

@media (forced-colors: active) {
  [data-slot='text-field'][data-readonly] {
    border-color: Canvas Canvas CanvasText;
  }

  [data-slot='text-field'][data-invalid],
  [data-slot='field'][data-invalid] [data-slot='text-field'] {
    --_width: 3px;
  }

  [data-slot='text-field']:is(:focus-within, [data-look='focus']) {
    outline-color: Highlight;
  }

  [data-slot='text-field'][data-disabled] {
    border-color: GrayText;
    color: GrayText;
  }
}
```

#### `src/text.css`

```css
[data-slot='text'] {
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
}

[data-slot='text'][data-variant='caption'] {
  font-size: var(--ui-text-ui-xs);
  line-height: var(--ui-leading-ui-xs);
}

[data-slot='text'][data-variant='label'] {
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='text'][data-variant='heading'] {
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-lg);
  font-weight: var(--rp-weight-lettering);
  line-height: var(--ui-leading-ui-lg);
  letter-spacing: var(--rp-tracking);
}

[data-slot='text'][data-variant='title'] {
  font-family: var(--rp-font-lettering);
  font-size: var(--ui-text-ui-2xl);
  font-weight: var(--rp-weight-lettering);
  line-height: var(--ui-leading-ui-2xl);
  letter-spacing: var(--rp-tracking);
}

[data-slot='text'][data-variant='code'] {
  font-family: var(--ui-font-mono);
  font-size: var(--ui-text-ui-sm);
}

[data-slot='text'][data-variant='reading'] {
  max-inline-size: 68ch;
  font-family: var(--ui-font-reading);
  font-size: var(--ui-text-reading-md);
  line-height: var(--ui-leading-reading-md);
}

[data-slot='text'][data-tone='secondary'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='text'][data-tone='accent'] {
  color: var(--ui-color-accent-text);
  font-weight: var(--ui-weight-strong);
}

/* Good news needs no colour: the same ink, with a little more pressure. */
[data-slot='text'][data-tone='success'] {
  color: var(--ui-color-success-text);
  font-weight: var(--ui-weight-medium);
}

/* Late: still valid, so the ink stays, and the red pencil draws a line under it. */
[data-slot='text'][data-tone='warning'] {
  color: var(--ui-color-warning-text);
  text-decoration: underline 2px var(--rp-pencil);
  text-underline-offset: 4px;
  text-decoration-skip-ink: none;
}

/* Cancelled or wrong: the words themselves are red. */
[data-slot='text'][data-tone='danger'] {
  color: var(--ui-color-danger-text);
  font-weight: var(--ui-weight-medium);

  [data-rp-pencil='none'] & {
    font-weight: var(--ui-weight-strong);
    text-decoration: underline double 1px;
    text-underline-offset: 3px;
  }
}
```

#### `src/toolbar.css`

```css
[data-slot='toolbar'] {
  gap: var(--ui-space-xs);

  /* Outlined buttons need 8 px between them, or their focus outlines touch the next one. */
  &[data-display='label'] {
    gap: var(--ui-space-sm);
  }

  /* Icons without an edge beside one solid box. */
  &[data-display='primaryLabel'] {
    gap: 6px;
  }
}

/* A toggle with words that is on: a bar at the foot. */
[data-slot='toolbar'] [data-slot='button'][data-pressed]:not([data-disabled]) {
  background:
    linear-gradient(var(--_text) 0 0) 0 100% / 100% 4px no-repeat border-box,
    var(--ui-color-selected);

  &[data-variant='primary'] {
    background:
      linear-gradient(var(--_text) 0 0) 0 calc(100% - 3px) / 100% 2px no-repeat border-box,
      var(--_ground);
  }
}

/* Actions of one kind share their edges. */
[data-slot='toolbar-group'] {
  gap: 0;

  > :not(:first-child) {
    margin-inline-start: -1px;
  }

  > :is(:hover, :focus-visible, [data-pressed]) {
    z-index: 1;
  }
}

/*
 * The views of a page are cells of the strip under its title, from line to line. The bar of the open one stands on the
 * line of the strip, and the others have the lighter ink.
 */
[data-region='contentBar'] [data-part='views'] [data-slot='button'] {
  block-size: var(--rp-bar-strip);
  padding-inline: var(--ui-space-lg);
  border-block: 0;

  &:not([data-pressed], [data-variant='primary'], [data-disabled]) {
    --_line: var(--ui-color-separator);
    --_text: var(--ui-color-text-secondary);
  }

  &:not([data-pressed], [data-disabled]):is(:hover, :active, [data-look='hover'], [data-look='active']) {
    --_text: var(--ui-color-text);
  }

  &[data-pressed]:not([data-disabled], [data-variant='primary']) {
    --_line: var(--ui-color-separator);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline-offset: -2px;
  }
}

[data-slot='toolbar-separator'] {
  inline-size: var(--rp-line-regular);
  block-size: 20px;
  margin-inline: var(--ui-space-xs);
  background: var(--ui-color-separator);
}

/* The bar of the page in a small window: words stay, icons go. */
@container rp-bar (inline-size < 940px) {
  [data-slot='toolbar'] [data-slot='button']:has([data-slot='button-label']) > [data-slot='button-icon'] {
    display: none;
  }
}

@container rp-bar (inline-size < 700px) {
  [data-slot='toolbar-separator'] {
    display: none;
  }

  [data-slot='toolbar'] [data-slot='button'] {
    padding-inline: var(--ui-space-sm);
  }
}

@container rp-bar (inline-size < 500px) {
  [data-slot='toolbar'][data-display='label'] {
    gap: 5px;
  }

  [data-slot='toolbar'] [data-slot='button'] {
    padding-inline: 7px;
  }
}

@media (forced-colors: active) {
  [data-slot='toolbar-separator'] {
    background: CanvasText;
  }

  :is([data-region='contentBar'] [data-part='views'], [data-slot='toolbar'])
    [data-slot='button'][data-pressed]:not([data-disabled]) {
    border-block-end: 4px solid;
  }
}
```

#### `src/tooltip.css`

```css
[data-slot='tooltip-positioner'] {
  z-index: 1;
  /* It never answers to the pointer, so it cannot cover the control below it. */
  pointer-events: none;
}

[data-slot='tooltip'] {
  display: flex;
  gap: var(--ui-space-sm);
  align-items: baseline;
  max-inline-size: min(280px, var(--available-width));
  padding: 3px 7px;
  border: var(--rp-line-regular) solid var(--ui-color-border-control);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
  transition: opacity var(--ui-duration-fast) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]):not([data-instant]) {
    opacity: 0;
  }
}

[data-slot='tooltip-shortcut'] {
  color: var(--ui-color-text-secondary);
  font-family: var(--ui-font-mono);
}
```
