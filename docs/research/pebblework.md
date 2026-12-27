# Pebblework: build spec

Date 2026-12-26. Follows owner decisions 4, 6 and 9, and the brief in [more-designs.md](more-designs.md#31-pebblework). Inspired by Material 3 Expressive (Google). Google's own values are in part 1, everything after that is **ours**.

Pictures: `.shots/idea-pebblework-controls-{light,dark}.png`, `-phone-{light,dark}.png`, `-dense-{light,dark}.png`. The look that the owner chose is `.shots/idea-pebblework-{light,dark}.png`.

How sure we are: the CSS of appendix A dresses the **real components** of `packages/ui`. On 2026-12-26 this file was repaired: tables, CSS and definition were taken out of it by script and built as a package in a copy of the repo at `e550aa5`. `gen` and `check` pass there. Only the parts marked *new* are drawings. The pictures are older than the repair: they show the Material icons and a path that ends with the page itself.

## 0. Decisions

1. Name **Pebblework**. `data-design="pebblework"`, private tokens `--pb-*`, package `@helico-tech/design-pebblework`.
2. **5-3-2.** A control has corners of 0.5 of its height at rest, 0.3 when it is on, 0.2 while you press it. This one rule gives every shape for every size (part 5).
3. **2 px apart, 4 px where they meet.** Neighbours form one block of stones. This replaces lines.
4. **Green means: you can use it, or you chose it.** Never decoration, data, brand or status. This answers "too much green all day" (part 3.6).
5. **A real compact size.** Rows of 28, controls of 32, text of 13, half the padding. One attribute (`density="compact"`) turns the friendly page into a tool. There are no shape changes in table cells.
6. **Phone: a bar for the thumb, not a tab bar.** Menu at the start, actions at the end, the main one with its name (`primaryLabel`). The menu opens as a sheet from below, and so does the inspector. A real tab bar is a later option (gap 4).
7. A selected navigation item does not grow. The first mock-up let it grow from 40 to 48, which would push the whole list down at each click.
8. Springs work today: `linear()` in a private variable of `design-root.css`. Gap G5 of more-designs.md can be closed without a change.
9. **Build it after the changes A1 to A9** of [contract-changes.md](contract-changes.md). They close gaps 1, 2, 7, 8 and 10 of part 12, and this spec is written for them.

## 1. Evidence

**VERIFIED** = read at the source on 2026-12-26. **MEASURED** = measured in our own browser test. **CALCULATED** = by script. **ASSUMED** = our judgement.

| What | Value | Label and source |
|---|---|---|
| Button heights | 32, 40, 56, 96 (and 136) | VERIFIED, [Compose tokens](https://android.googlesource.com/platform/frameworks/support/+/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/) |
| Corner while pressed | 8 at 32 and 40, 12 at 56, 16 at 96 | VERIFIED, same. That is 0.25, 0.2, 0.21 and 0.17 of the height: our **0.2** |
| Corner when on (round button) | 12 at 32 and 40, 16 at 56, 28 at 96 | VERIFIED, same. 0.38, 0.3, 0.29, 0.29: our **0.3** |
| Joined buttons | inner corner 8, pressed 4, the chosen one a pill | VERIFIED, same. We use 4 (3 in compact), because our controls are smaller |
| Switch | 52 x 32, edge 2, thumb 16 off, 24 on, 28 pressed | VERIFIED, same |
| Slider | track 16, handle 4 x 44, 2 wide while pressed | VERIFIED, same |
| Navigation | bar 64, pill 56 x 32, side rail 96 or 80 | VERIFIED, same. Our rail is 72 because it has no names under the icons (gap 5) |
| Hover, press, focus layer | 8%, 10%, 10% of the text colour; dragging 16%; off 38% | VERIFIED, same. We use 8% and **12%**, so that press differs from hover |
| Springs | fast 0.6/800, default 0.8/380, slow 0.8/200; colour never springs | VERIFIED, same |
| How far a spring goes too far | 9.5% (0.6), 1.5% (0.8) | CALCULATED |
| List row corners | 4 at rest, 12 hover, 16 pressed or chosen | VERIFIED, same. We leave hover out: rows that change shape under a moving pointer are noise |
| Material Web is in maintenance mode | since 2024-06-10 | VERIFIED, [discussion 5642](https://github.com/material-components/material-web/discussions/5642). So take values from Compose |
| Figtree has numbers of one width | yes, all ten digits, 400, 500 and 600, upright and italic | MEASURED in Chromium. This was still open in more-designs.md |
| Compact sizes for tables and canvas | Material defines none that is good enough | ASSUMED. Ours come from our own dense page |

**Rights.** Compose is Apache-2.0, Figtree and JetBrains Mono are OFL-1.1 (VERIFIED on npm). Do not use the names Google or Material, a logo, Material Symbols, or the standard purple in `packages` or `apps`. Our colours come from our own seed `#6B7F10`. `design-pebblework` is free on npm (VERIFIED: 404).

## 2. The idea

**Flat river stones on pale sand. You press one and it gives.** Tinted areas do the work of lines. Shape says what happens: round is ready, soft square is on, small corners are under your finger.

What it never does:

1. No line where a tint or a gap of 2 px can do it. Only a field, an unchecked box and a table that scrolls sideways get an edge.
2. No shadow on something that lies on the page. Only what floats (menu, dialog, palette on a canvas) has one.
3. No blur, gloss, gradient or see-through surface. Pills are plain opaque fills (owner decision 5: no Liquid Glass).
4. No change of size on hover, press or selection. Only corners and colour change, so nothing beside it moves.
5. No shape change in a table cell, a tree row or a canvas object while the pointer passes.
6. No green for data, brand, avatars or "all is well".
7. No status by colour alone: shape, icon and word go with it.
8. No ripple. The change of shape is the answer to a press.
9. No floating round button over the content. The main action has a fixed place: top right, or the thumb bar.
10. No label that moves into the edge of a field. The label stands above it.

## 3. Colour tokens

`light / dark`. `#hex/.10` means 10% of that colour. In the token files a colour is the DTCG object, as in Switchyard.

### 3.1 Surfaces, text, lines and interaction

| Token | Light | Dark | Use |
|---|---|---|---|
| `color-canvas` | `#FCFBF2` | `#13140F` | the page |
| `color-surface` | `#F1F0E6` | `#1E1F1A` | stones on the page: cards, form sections, table rows |
| `color-raised` | `#F9F8EE` | `#292A24` | fields, handles |
| `color-sunken` | `#E5E4D9` | `#181914` | wells, code, a switch that is off |
| `color-overlay` | `#EBEADF` | `#2B2C26` | menus, dialogs, palettes |
| `color-chrome` | `#FCFBF2` | `#13140F` | bars; the same as the page |
| `color-sidebar` | `#F1F0E6` | `#1B1C17` | sidebar, inspector, thumb bar |
| `color-scrim` | `#1B1C15/.38` | `#000000/.6` | behind a dialog |
| `color-text` | `#1B1C15` | `#E5E4DA` |  |
| `color-text-secondary` | `#46483C` | `#C7C8BB` |  |
| `color-text-tertiary` | `#77786A` | `#8F9083` | separators and icons only |
| `color-text-disabled` | `#9D9E91` | `#6B6C61` |  |
| `color-text-placeholder` | `#5C5E50` | `#AEAFA1` |  |
| `color-link` | `#4C5819` | `#C6D68A` |  |
| `color-text-selection` | `#DAEA98/.8` | `#404C0A/.9` |  |
| `color-separator` | `#1B1C15/.10` | `#E5E4DA/.10` | the few lines there are |
| `color-border` | `#1B1C15/.18` | `#E5E4DA/.18` | dots on a canvas, frozen columns |
| `color-border-control` | `#75766A` | `#919283` | edge of a field or an empty box |
| `color-hover` | `#1B1C15/.06` | `#E5E4DA/.08` | layer for hover |
| `color-active` | `#1B1C15/.11` | `#E5E4DA/.13` | layer for press; counts |
| `color-selected` | `#1B1C15/.09` | `#E5E4DA/.12` | chosen but not focused, neutral |
| `color-accent` | `#576421` | `#BECE7F` | main button, checks, slider |
| `color-accent-hover` | `#4B5719` | `#CBDB8C` |  |
| `color-accent-active` | `#3F4A11` | `#DAEA98` |  |
| `color-on-accent` | `#FFFFFF` | `#2A3400` |  |
| `color-accent-text` | `#4C5819` | `#C6D68A` |  |
| `color-accent-tint` | `#E4EDB8` | `#363F12` |  |
| `color-focus` | `#576421` | `#BECE7F` |  |
| `color-brand` | `#2F6359` | `#A1D0C4` | mark of the app, avatars |
| `color-on-brand` | `#FFFFFF` | `#08372E` |  |
| `color-brand-text` | `#2A574E` | `#A1D0C4` |  |
| `color-brand-tint` | `#CDEBE2` | `#204E45` |  |

### 3.2 Status and selection

| Token | Light | Dark | Use |
|---|---|---|---|
| `color-success` | `#1F6E48` | `#8FD3A8` |  |
| `color-on-success` | `#FFFFFF` | `#00391F` |  |
| `color-success-text` | `#1B5C3C` | `#9BDBB2` |  |
| `color-success-tint` | `#CDEFD9` | `#17422B` |  |
| `color-warning` | `#EDB73B` | `#F0C158` |  |
| `color-on-warning` | `#2E2100` | `#3A2A00` |  |
| `color-warning-text` | `#664A00` | `#F3CD78` |  |
| `color-warning-tint` | `#FFE5AE` | `#4C3A08` |  |
| `color-danger` | `#BA1A1A` | `#FFB4AB` |  |
| `color-on-danger` | `#FFFFFF` | `#5C0A08` |  |
| `color-danger-text` | `#A01212` | `#FFC0B8` |  |
| `color-danger-tint` | `#FFDCD7` | `#6A1713` |  |
| `color-info` | `#2C6390` | `#9FC9EC` |  |
| `color-on-info` | `#FFFFFF` | `#08324F` |  |
| `color-info-text` | `#28557B` | `#A8CFEF` |  |
| `color-info-tint` | `#D5E7F7` | `#1D405C` |  |
| `color-selection-focused` | `#DAEA98` | `#404C0A` | the row with the keyboard |
| `color-on-selection-focused` | `#404C0A` | `#DAEA98` |  |
| `color-selection-unfocused` | `#DCDBCE` | `#3A3B33` | a selection without focus |
| `color-on-selection-unfocused` | `#1B1C15` | `#E5E4DA` |  |
| `color-selection-range` | `#EAF1C8` | `#2F360F` | further rows of a selection |
| `color-selection-cell` | `#576421` | `#BECE7F` | edge around a cell or canvas object |

### 3.3 Categories: a beach of pebbles

Names in the kit: lake (blue), clay (orange), river (teal), sand (yellow), heather (purple), rose (pink), moss (green), stone (gray).

| `color-…` | `-fill` | `-on-fill` | `-line` | `-muted` | `-text` |
|---|---|---|---|---|---|
| `blue` | `#2F6590` / `#87BCE9` | `#FFFFFF` / `#0D2436` | `#3876AB` / `#5A98CF` | `#D2E8FB` / `#1E384D` | `#1F4F75` / `#A2CFF5` |
| `orange` | `#974522` / `#F39D7B` | `#FFFFFF` / `#341A10` | `#C76239` / `#E27E56` | `#FADED3` / `#4B2C20` | `#7A3314` / `#FEB599` |
| `teal` | `#056F6C` / `#74C7C3` | `#FFFFFF` / `#002827` | `#048F85` / `#3CB3AA` | `#CBEDEA` / `#0D3D3C` | `#025856` / `#94D8D4` |
| `yellow` | `#E5B650` / `#EDC062` | `#2E2100` / `#2C1F05` | `#AF7E12` / `#C59222` | `#FAE7C4` / `#413315` | `#694902` / `#E9C377` |
| `purple` | `#724D90` / `#C8A4E9` | `#FFFFFF` / `#281B32` | `#744CA1` / `#966FCC` | `#EBDFF7` / `#3C2E49` | `#5B3B75` / `#D9BAF6` |
| `pink` | `#993A5B` / `#F793B0` | `#FFFFFF` / `#331820` | `#CA516E` / `#E9718B` | `#FADBE3` / `#4B2A33` | `#7C2A47` / `#FEAFC4` |
| `green` | `#586919` / `#ACC076` | `#FFFFFF` / `#1E250A` | `#687C1B` / `#93AA4A` | `#E1E9CF` / `#31391B` | `#445309` / `#C0D294` |
| `gray` | `#595851` / `#B7B6AE` | `#FFFFFF` / `#22221C` | `#75756D` / `#909087` | `#E5E5DC` / `#36362F` | `#4C4C45` / `#CAC9C1` |

**Charts** use the six `-line` colours in this order: blue, orange, teal, yellow, purple, pink. Green and gray are not in the order: green is for use, gray is for "other". Checked with the palette script of the dataviz skill, light on `#F1F0E6` and dark on `#1E1F1A`: no failure in either. Worst neighbours for colour-blind people: ΔE 10.9 light, 12.2 dark (8 is the target).

### 3.4 Private colours

| Token | Light | Dark | Use |
|---|---|---|---|
| `--pb-tonal` | `#E1E3CB` | `#40443A` | second-tone button, segments, filters |
| `--pb-on-tonal` | `#3D422B` | `#E2E5CF` | text on it |
| `--pb-tonal-on` | `#4F5638` | `#A9AE92` | a toggle or segment that is on. Dark is quieter than the main action (1.35:1) |
| `--pb-on-tonal-on` | `#FFFFFF` | `#2C311C` | text on it |
| `--pb-lime` | `#DAEA98` | `#404C0A` | the open page in the navigation. Does not follow a local accent |
| `--pb-on-lime` | `#404C0A` | `#DAEA98` | text on it |
| `--pb-danger-hover` | `#9E1414` | `#FFCBC4` | the filled danger button under the pointer |
| `--pb-danger-active` | `#851010` | `#FFDAD4` | the same while pressed |

**Private tokens that come with a later component.** No CSS uses them yet, so they are not in the token files of the first build. Add each one together with the component that needs it, and add its pair to `tokens/contrast.json` in the same change.

| Private token of later | Light | Dark | Comes with |
|---|---|---|---|
| `--pb-badge` | `#5A4300` | `#FFDF9E` | `Badge` (batch 3): a count that asks for attention, solid |
| `--pb-on-badge` | `#FFDF9E` | `#5A4300` | same. 7.28 on `badge` |
| `--pb-track` | `#D3D3C6` | `#45463C` | `Slider` (batch 1), `Meter` (batch 3): the free part. `accent` on it: 4.28 light, 5.62 dark |
| `--pb-grid` | `#1B1C15/.09` | `#E5E4DA/.10` | `ChartFrame` (batch 13) |
| `--pb-canvas-ground` | `#F5F4EA` | `#181914` | `Canvas` (batch 18) |
| `--pb-status-stone` | 28, compact 20 (a size) | same | `StatusIcon` (batch 3), with the soft shapes of part 5 |

### 3.5 More contrast (`prefers-contrast: more`)

| Token | Light | Dark |
|---|---|---|
| `color-text` | `#0E0F0A` | `#FFFFF6` |
| `color-text-secondary` | `#2C2E23` | `#E5E4DA` |
| `color-text-tertiary` | `#46483C` | `#C7C8BB` |
| `color-text-placeholder` | `#3B3D31` | `#D5D5C9` |
| `color-separator` | `#46483C` | `#C7C8BB` |
| `color-border` | `#46483C` | `#C7C8BB` |
| `color-border-control` | `#1B1C15` | `#E5E4DA` |

A file of a modifier has one value for light and dark together. So these values stand as private tokens `--pb-more-…` in `light.tokens.json` and `dark.tokens.json`, and `contrast-more.tokens.json` only points to them, for example `{pb.more-text}`. Switchyard does the same with `--sy-strong-…`.

Two more things change there, in CSS: the stones of a form and the panes get an edge of 1 px in `--ui-color-border`, and a selected item gets an inner edge of 2 px in its own text colour. Tested on the ferry page.

### 3.6 Less green over a day

| Was | Is |
|---|---|
| Meters, charts and progress in green | Lake blue for amounts, categories for kinds. Green only on a slider, because you move it |
| Avatars and the brand mark in moss | River (`--ui-color-brand`), a cooler hue |
| Second buttons in clear light green | A stone colour with a trace of green (`--pb-tonal`) |
| Page and cards yellow-green | The same warmth with less colour |
| Every selected row lime | Lime only where the keyboard is. Without focus: stone. Further rows of the same selection: pale lime |

MEASURED: pixels that are clearly green (OKLCH hue 95 to 150, chroma above 0.035): first mock-up **12.0%** light, 12.1% dark. New ferry page **1.5%** in both. Dense page 7.0% light, 6.7% dark, of which most is the three selected rows. The pages do not show the same content, so read this as a direction and not as a score. Part of the drop is that second buttons now fall under the limit.

An area with its own accent (`data-accent`) turns buttons, checks, focus and selection into that colour. The generator makes that block, as for every design: `accent` = `-fill`, hover and active = the fill with 8% and 16% black, `accent-text` = `-text`, `accent-tint` = `-muted`. In this design a selection stays a **tint** there, not a solid fill. The rule is in `design-root.css`.

## 4. Type, size, space

### 4.1 Fonts

| Token | Value | Package | Scripts |
|---|---|---|---|
| `font-ui`, `font-reading` | `"Figtree Variable", Figtree, ui-sans-serif, system-ui, sans-serif` | `@fontsource-variable/figtree` 6.0.0, OFL-1.1, 300 to 900, upright and italic, 19.5 kB for basic Latin | Latin and extended Latin. **No** Greek, Cyrillic, Vietnamese or Arabic: those fall back to the system font |
| `font-mono` | `"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace` | `@fontsource-variable/jetbrains-mono` 6.0.0, OFL-1.1 | Latin, extended Latin, Greek, Cyrillic, Vietnamese |

The app loads fonts, the design only names them. Weights: 400, 500, 600. Never 700. Numbers in columns, badges and steppers get `font-variant-numeric: tabular-nums`. Titles of 28 px and up get `letter-spacing: -0.011em`. No capitals.

### 4.2 Sizes that are the same everywhere

| Group | Tokens and values |
|---|---|
| Weight | `weight-regular` 400, `weight-medium` 500, `weight-strong` 600 |
| Reading, size | `text-reading-sm` 14, `text-reading-md` 16, `text-reading-lg` 18, `text-reading-xl` 22, `text-reading-2xl` 28, `text-reading-3xl` 40 |
| Reading, line | `leading-reading-sm` 22, `leading-reading-md` 26, `leading-reading-lg` 28, `leading-reading-xl` 30, `leading-reading-2xl` 36, `leading-reading-3xl` 48 |
| Space | `space-2xs` 2, `space-xs` 4, `space-sm` 8, `space-md` 12, `space-lg` 16, `space-xl` 24, `space-2xl` 32, `space-3xl` 48 |
| Rows by name | `row-xs` 24, `row-sm` 28 (compact 24), `row-md` 36, `row-lg` 44, `row-xl` 56 |
| Rest | `radius-full` 9999 (never animated), `icon-sm` 16, `sticky-offset` 0, `--pb-gap` 2 |

### 4.3 Sizes that change with density and touch

An empty cell means: as regular. Touch (`pointer: coarse`) wins over density, because a compact page on a tablet needs large targets (A1 of [contract-changes.md](contract-changes.md)). So no size may be smaller on touch than in `relaxed`: a relaxed page would then shrink on a tablet. Write a touch value also when it is the same as the regular one, or `compact` would keep its own (`--pb-field-text` is such a value). Touch also sets `color-hover` to transparent, `color-accent-hover` to `color-accent` and the hover layer to 0%, because after a tap `:hover` stays on. Switchyard does the same.

| Token | Regular | Compact | Relaxed | Touch |
|---|---|---|---|---|
| `text-ui-xs` | 12 | 11 |  |  |
| `text-ui-sm` | 13 | 12 |  |  |
| `text-ui-md` | 14 | 13 |  |  |
| `text-ui-lg` | 16 | 14 |  |  |
| `text-ui-xl` | 22 | 18 |  |  |
| `text-ui-2xl` | 36 | 24 |  |  |
| `leading-ui-xs` | 16 | 14 |  |  |
| `leading-ui-sm` | 18 | 16 |  |  |
| `leading-ui-md` | 20 | 18 |  |  |
| `leading-ui-lg` | 24 | 20 |  |  |
| `leading-ui-xl` | 28 | 24 |  |  |
| `leading-ui-2xl` | 44 | 32 |  |  |
| `radius-sm` | 6 | 4 |  |  |
| `radius-md` | 12 | 8 |  |  |
| `radius-lg` | 16 | 12 |  |  |
| `radius-xl` | 28 | 20 |  |  |
| `control-xs` | 28 | 24 | 32 | 36 |
| `control-sm` | 32 | 28 | 36 | 40 |
| `control-md` | 40 | 32 | 44 | 48 |
| `control-lg` | 48 | 40 | 56 | 56 |
| `target-size` | 24 |  |  | 44 |
| `icon-md` | 20 | 18 |  | 24 |
| `row` | 44 | 28 | 56 | 56 |
| `pane-padding` | 28 | 16 | 36 |  |
| `toolbar-height` | 64 | 48 |  |  |
| `sidebar-width` | 272 | 232 | 296 |  |
| `sidebar-rail-width` | 72 | 56 |  |  |
| `inspector-width` | 320 | 280 |  |  |
| `--pb-radius-inner` | 4 | 3 |  |  |
| `--pb-control-hero` | 56 | 40 | 64 | 64 |
| `--pb-field-xs` | 28 | 24 |  | 36 |
| `--pb-field-sm` | 40 | 28 | 44 | 44 |
| `--pb-field-md` | 56 | 36 | 60 | 60 |
| `--pb-field-lg` | 64 | 40 | 68 | 68 |
| `--pb-field-text` | 16 | 13 |  | 16 |
| `--pb-nav-row` | 44 | 32 | 48 | 48 |
| `--pb-stone-pad` | 20 | 12 | 24 |  |
| `--pb-cell-pad` | 8 | 6 |  |  |

Rows by name: `row-xs` 24, `row-sm` 28, `row-md` 36, `row-lg` 44, `row-xl` 56. `row` is the default for the density: 44, compact 28, relaxed 56, touch 56.

**A field has two heights.** In a bar it is as high as the buttons beside it. Inside a `Field` it is a stone of its own: 56, or 36 in compact and 60 in relaxed and on touch. `field.css` does this with four local variables (`--pb-control-box-*`) that the box reads first, so no prop is needed. Text in a field is 16 px, 13 in compact, 16 on touch (below 16 a phone zooms in).

## 5. Shape

Corners are `calc(var(--_h) * factor)`, where `--_h` is the height of the control. A corner of 9999 px cannot be used: the browser would animate from 9999 and nothing would happen for most of the time.

| State | Factor | Also |
|---|---|---|
| Rest | 0.5 | |
| Hover | 0.5 | a layer of 8% of the text colour (`--pb-veil-hover`, 0% on touch). No change of shape |
| Pressed | **0.2** | a layer of 12% (`--pb-veil-active`). 140 ms in, 240 ms out |
| Busy | 0.2 | keeps the pressed shape until the work is done |
| On (toggle) | **0.3** | dark tone (`--pb-tonal-on`) and a filled icon |
| On and pressed | 0.2 | |
| Focus | as its state | 3 px ring, 2 px away |
| Off (disabled) | 0.5 | |
| Field, rest | 0.3, at most `radius-md` | 1 px edge |
| Choice box, pressed | 0.15 | layer of 12% |
| Choice box, open | 0.5 | 2 px accent edge: it stays a pill as long as its list is open |
| Navigation item | `radius-md`, chosen 0.5, pressed 0.2 | |
| Inner corner in a block | 4 (compact 3) | the outer ends keep 0.5 |

In pixels, for `rest / on / pressed`:

| Height | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 56 | 64 |
|---|---|---|---|---|---|---|---|---|---|
| Rest | 12 | 14 | 16 | 18 | 20 | 22 | 24 | 28 | 32 |
| On | 7.2 | 8.4 | 9.6 | 10.8 | 12 | 13.2 | 14.4 | 16.8 | 19.2 |
| Pressed | 4.8 | 5.6 | 6.4 | 7.2 | 8 | 8.8 | 9.6 | 11.2 | 12.8 |

Which size has which height: regular `xs` 28, `sm` 32, `md` 40, `lg` 48, main action 56. Compact 24, 28, 32, 40 and 40. Relaxed 32, 36, 44, 56 and 64. Touch 36, 40, 48, 56 and 64.

**Easing.** Corners go with `--ui-ease-emphasized`: `cubic-bezier(0.2, 0.9, 0.25, 1)`. A spring is of no use there: a pill cannot get rounder than round, so the overshoot is cut off. Springs are for things that travel.

| Name | Value | For |
|---|---|---|
| `--ui-ease-standard` | `cubic-bezier(0.25, 0, 0.15, 1)` | colour, fading |
| `--ui-ease-emphasized` | `cubic-bezier(0.2, 0.9, 0.25, 1)` | corners |
| `--pb-ease-spring` | `linear(…)`, damping 0.8, 1.5% too far | panels, menus, dialogs, resizers |
| `--pb-ease-pop` | `linear(…)`, damping 0.6, 9.5% too far | thumb of a switch, a check that appears, a reaction |

**Soft shapes.** Three `polygon()` clip paths of 60 points, made from `r = R(1 + a cos n(t - t0))`: three-lobed (a 0.11, t0 -90°), four-lobed (0.10, 45°), six-lobed (0.085, 0°), with R = 50% / (1 + a). They are for status stones and the mark of an item, at 20 to 40 px. Never for something you press, never around text. **They are not in the first build**, because no component that exists uses them. `StatusIcon` (batch 3) brings them as private variables `--pb-stone-three`, `-four` and `-six`, declared in `design-root.css` like the springs. Point k of 60 is `x = 50% + r cos t`, `y = 50% + r sin t` with `t = 6° k`, on one digit; t runs clockwise, because y points down. The brand mark uses `border-radius: 58% 42% 48% 52% / 50% 56% 44% 50%`.

| State of a thing | Shape | Colours |
|---|---|---|
| Good | circle | success |
| Look at this | three lobes | warning |
| Wrong, stopped | four lobes | danger |
| Being worked on | six lobes | info |
| Finished, not started | circle | stone, icon differs |

## 6. Elevation and motion

| Token | Light | Dark | Used by |
|---|---|---|---|
| `shadow-control` | `none` | `none` | |
| `shadow-raised` | `0 1px 2px #282A14/.10` | `0 1px 2px #000000/.35` | a card that is being dragged |
| `shadow-overlay` | `0 1px 2px #282A14/.18, 0 8px 24px #282A14/.16` | `0 1px 2px #000000/.5, 0 8px 24px #000000/.45` | menus, choice lists, palettes on a canvas |
| `shadow-dialog` | `0 2px 6px #282A14/.16, 0 24px 64px #282A14/.24` | `0 2px 6px #000000/.5, 0 24px 64px #000000/.55` | dialogs, drawers |

`duration-fast` 140 ms, `duration-base` 240, `duration-slow` 360. All 0 with `prefers-reduced-motion`.

| What | How |
|---|---|
| Press | corners in 140 ms, colour at once |
| Let go | corners in 240 ms, colour in 140 |
| Menu, choice list | opacity 140, scale from 0.96 x 0.9 in 240 with the spring, from the side of the trigger |
| Dialog | opacity 140, 16 px up and scale from 0.96 in 360 with the spring. Closing 140 |
| Sheet on a phone | from below in 360 with the spring |
| Panels opening and closing | width in 360 with the spring, not while dragging |
| Error under a field | drops 4 px in 240 (`pb-settle`) |
| Lists, tables, canvas, charts | nothing moves by itself |

## 7. Contrast

CALCULATED by `pnpm check` of the repo, on the tokens of this file: **0 failures**. It takes all public pairs plus the private ones below, in light and dark, with every density, on touch, with more contrast, and with every two of those together. Lowest text ratio: 5.01 light, 4.61 dark, both `danger-text` on `tonal` with `active`. The rows with a 12% layer are calculated apart, because the check can only stack tokens.

| Pair | Needs | Light | Dark |
|---|---|---|---|
| `text` on `surface` | 4.5 | 14.99 | 12.99 |
| `text-secondary` on `surface` | 4.5 | 8.14 | 9.80 |
| `text-secondary` on `sunken` | 4.5 | 7.29 | 10.44 |
| `text-placeholder` on `raised` | 4.5 | 6.21 | 6.51 |
| `link` on `canvas` | 4.5 | 7.44 | 11.80 |
| `accent-text` on `surface` with 12% layer | 4.5 | 5.66 | 7.99 |
| `on-accent` on `accent` | 4.5 | 6.46 | 7.75 |
| `on-accent` on `accent-active` | 4.5 | 9.55 | 10.19 |
| `on-danger` on `danger` with 8% layer | 4.5 | 5.78 | 7.16 |
| `danger-text` on `tonal` | 4.5 | 6.20 | 6.40 |
| `danger-text` on `tonal` with 12% layer | 4.5 | 5.04 | 4.93 |
| `danger-text` on `tonal` with `active` | 4.5 | 5.01 | 4.61 |
| `on-tonal` on `tonal` with 12% layer | 4.5 | 6.60 | 5.74 |
| `on-tonal-on` on `tonal-on` with 12% layer | 4.5 | 5.63 | 6.76 |
| `on-lime` on `lime` | 4.5 | 7.18 | 7.18 |
| `on-lime` on `lime` with 12% layer | 4.5 | 5.99 | 5.38 |
| `text-secondary` on `selection-range` | 4.5 | 7.95 | 7.50 |
| `on-selection-unfocused` on `surface` + `selection-unfocused` | 4.5 | 12.31 | 8.87 |
| `success-text` on `surface` + `success-tint` | 4.5 | 6.41 | 7.12 |
| `warning-text` on `surface` + `warning-tint` | 4.5 | 6.71 | 7.21 |
| `danger-text` on `surface` + `danger-tint` | 4.5 | 6.36 | 7.73 |
| `info-text` on `surface` + `info-tint` | 4.5 | 6.21 | 6.62 |
| `border-control` on `surface` | 3 | 4.03 | 5.25 |
| `border-control` on `raised` | 3 | 4.32 | 4.58 |
| `focus` on `canvas` | 3 | 6.22 | 10.86 |
| `focus` on `tonal` | 3 | 4.94 | 5.85 |
| `focus` on `lime` | 3 | 4.99 | 5.46 |
| `tonal-on` on `tonal` | 3 | 5.90 | 6.11 |
| `blue-line` on `raised` | 3 | 4.53 | 4.71 |
| `yellow-line` on `surface` | 3 | 3.15 | 5.93 |

Below 3:1 on purpose: the tint of a selected item (about 1.2:1 on the sidebar), so it always has three more signs: pill shape, bolder text and a filled or heavier icon. In a table the check is the second sign. Disabled text is exempt. `text-tertiary` is only for separators and icons that repeat a word.

`tokens/contrast.json`. It can only stack tokens, and our layers are a mix with the text colour, so `active` (11% to 13%) stands in for the 12% layer. The dark `danger-text` was `#FFB9B0` and failed exactly here: 4.38 on `tonal` with `active`.

```json
{
  "pairs": [
    { "text": "ui.color.text-secondary", "grounds": ["ui.color.selection-range"], "minimum": 4.5 },
    { "text": "ui.color.danger-text", "grounds": ["pb.tonal"], "minimum": 4.5 },
    { "text": "ui.color.danger-text", "grounds": ["pb.tonal", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.danger-text", "grounds": ["ui.color.sidebar", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.danger-text", "grounds": ["ui.color.overlay", "ui.color.active"], "minimum": 4.5 },
    { "text": "pb.on-tonal", "grounds": ["pb.tonal"], "minimum": 4.5 },
    { "text": "pb.on-tonal", "grounds": ["pb.tonal", "ui.color.active"], "minimum": 4.5 },
    { "text": "pb.on-tonal-on", "grounds": ["pb.tonal-on"], "minimum": 4.5 },
    { "text": "pb.on-tonal-on", "grounds": ["pb.tonal-on", "ui.color.active"], "minimum": 4.5 },
    { "text": "pb.on-lime", "grounds": ["pb.lime"], "minimum": 4.5 },
    { "text": "pb.on-lime", "grounds": ["pb.lime", "ui.color.active"], "minimum": 4.5 },
    { "text": "pb.lime", "grounds": ["pb.on-lime"], "minimum": 4.5 },
    { "text": "ui.color.text", "grounds": ["ui.color.overlay", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.text-secondary", "grounds": ["ui.color.overlay", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.accent-text", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.on-danger", "grounds": ["ui.color.danger", "ui.color.active"], "minimum": 4.5 },
    { "text": "ui.color.warning-text", "grounds": ["ui.color.warning-tint"], "minimum": 4.5 },
    { "text": "ui.color.danger-text", "grounds": ["ui.color.danger-tint"], "minimum": 4.5 },
    { "text": "ui.color.border-control", "grounds": ["ui.color.surface"], "minimum": 3 },
    { "text": "ui.color.border-control", "grounds": ["ui.color.raised"], "minimum": 3 },
    { "text": "ui.color.focus", "grounds": ["pb.tonal"], "minimum": 3 },
    { "text": "ui.color.focus", "grounds": ["pb.lime"], "minimum": 3 },
    { "text": "pb.tonal-on", "grounds": ["pb.tonal"], "minimum": 3 },
    { "text": "ui.color.blue-line", "grounds": ["ui.color.raised"], "minimum": 3 }
  ]
}
```

## 8. Icons

The outlines that `createIcons` of `ui` already has, with a line of **2.25** on the grid of 24 and round ends, and four drawings of our own. The first draft and the pictures use Material Symbols. **They are out:** the repo may not have symbols of Google in `packages` or `apps`. The lines of 2.25 look just as thick at 20 px, and an icon name that `ui` adds later, such as `more`, comes by itself.

| Our own | Drawing | Why |
|---|---|---|
| `back`, `forward` | an arrow with a stem | an angle alone is `disclosure` here |
| `clear` | a cross without a circle | the button around it is already a circle |
| `danger` | a filled circle with the sign cut out | the sign of an error is the heaviest one |

`spinner`, `more`, `check` and the rest are those of `createIcons`. `src/icons.tsx`:

```tsx
import { createIcons, type IconSet } from '@helico-tech/ui';

const line = (path: string): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

/** The sign is a hole, so it has the colour of whatever the icon lies on. */
const danger = (
  <svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
    <path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 4.75c-.7 0-1.25.55-1.25 1.25v4.5a1.25 1.25 0 0 0 2.5 0V8c0-.7-.55-1.25-1.25-1.25Zm0 8a1.35 1.35 0 1 0 0 2.7 1.35 1.35 0 0 0 0-2.7Z" />
  </svg>
);

/** Thick lines with round ends. The rest comes from `ui`, so a new icon name needs no change here. */
export const pebbleworkIcons: IconSet = createIcons({
  strokeWidth: 2.25,
  overrides: {
    back: line('M20 12H4m6.5-6.5L4 12l6.5 6.5'),
    clear: line('M17.5 6.5 6.5 17.5m0-11 11 11'),
    danger,
    forward: line('M4 12h16m-6.5-6.5L20 12l-6.5 6.5'),
  },
});
```

Sizes: 16 in `xs` and `sm`, 20 otherwise (compact 18, touch 24). App icons come from the app, mostly thin line icons. Here they get a line of 2.5 when their item is selected. If the app supplies a filled one for the selected item, the design uses it as it is.

## 9. `DesignDefinition`

Written for the contract with the changes A3 to A6 of [contract-changes.md](contract-changes.md): the parts `views` and `viewActions`, `closed`, `breadcrumbs` and `primaryLabel`. A scratch copy with those changes compiles it and `checkShellLayout` accepts both layouts. On the commit `e550aa5`, before those changes, TypeScript refuses the new keys.

```ts
import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { pebbleworkIcons } from './icons';

export const pebblework: DesignDefinition = defineDesign({
  id: 'pebblework',
  name: 'Pebblework',
  icons: pebbleworkIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 500, offset: 8 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        sidebarBar: {
          rows: [{ start: ['brand'], end: ['sidebarToggle'] }],
          controlSize: 'sm',
          toolbarDisplay: 'icon',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentBar: {
          rows: [
            { start: ['breadcrumbs'], end: ['inspectorToggle'] },
            { start: ['title'], end: ['search', 'actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'lg',
          toolbarDisplay: 'label',
        },
        // The browser has its own back and forward.
        omit: ['history'],
      },
      narrow: {
        contentBar: {
          rows: [{ start: ['breadcrumbs'], end: ['inspectorToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [{ start: ['title'] }, { start: ['views'], end: ['viewActions'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        // The bar for the thumb: only the main action has its name.
        contentFooter: {
          rows: [{ start: ['sidebarToggle'], end: ['actions'] }],
          controlSize: 'lg',
          toolbarDisplay: 'primaryLabel',
        },
        // Below 700 px this region is the foot of the drawer: close to the thumb.
        sidebarFooter: {
          rows: [{ start: ['search'] }, { start: ['account'] }],
          controlSize: 'lg',
          toolbarDisplay: 'icon',
        },
        // The drawer shows the name of the product as its title.
        omit: ['brand', 'history'],
      },
      // The strip of icons keeps brand, button and account. Only a page without a sidebar moves them beside the title.
      closed: null,
      // The title stands right below the path.
      breadcrumbs: 'parents',
      collapsedSidebar: 'rail',
      sidebarRange: [208, 384],
      inspectorRange: [260, 480],
    },
  },
});
```

**Wide.** The title is part of the page and not of a frame: path above it, actions beside it, 56 px main button (compact 40). The button for the inspector stands at the end of the path row, above the pane that it opens, and as on a phone. Beside the title it took the room of an action: at 1280 px with both panes open "Cancel crossing" went into the menu "More" (MEASURED). The inspector is a stone that comes out of the right edge: round corners at its start only, free above and below. No lines between the columns. Other views of the page and its filters stand in a third row, 8 px below the title and with controls of `control-md`, so that they are smaller than the main action. A page without them has no such row. The sidebar has the page mark, the button to close it, and the person at its foot. Closed, it is a strip of 72 px (compact 56) with pills of 56 x 32 to 44.

**Narrow (below 700 px).** From top to bottom: a bar with the way up and the button for the inspector, the title in the page, the views with the filters as icons, the content, the thumb bar. The bar has round upper corners and a seam of 2 px; the page goes on behind its corners. The menu button opens the sidebar as a sheet from below, at most 100% minus 72 px high, with search and the person at its foot, close to the thumb.

**Why not a tab bar.** A tab bar is right for 3 to 5 equal destinations. Our sidebar holds lists of any length: crossings, harbours, saved views. The first four of those would be a wrong choice made by a design. So the honest answer is one button that is always in reach, plus the action that people came for. An app that does have 3 to 5 main places can get a tab bar after gap 4, and then it takes the place of the menu button.

**The words in the thumb bar.** `toolbarDisplay: 'primaryLabel'` (A5) shows the main action with its name and the others as circles, so this design needs no CSS that hides words. The table of A5 says `icon` for this bar. That would also hide the name of the main action, against decision 6 and rubric 35, so this spec keeps the name. What does not fit goes into the menu "More" at the end, the main action last; `Toolbar` does that by itself.

## 10. Recipes: what exists

Each slot, axis value and state of `slots.json` at commit `e550aa5`: 20 components, of which `form`, `icon`, `stack` and `portal-root` need no CSS. The exact CSS is in appendix A. "Layer" = a mix of the text colour of the control into its own ground.

### 10.1 `button`

| Part | Look |
|---|---|
| `button` | Height `control-*`, side padding 0.45 of the height, text 600, gap 8. Ring 3 px, 2 px away |
| variant `secondary` | `--pb-tonal`. `primary`: accent, with its own hover and active colours. `ghost`: no ground, text in `accent-text` |
| tone `neutral`, `danger` | `secondary` and `ghost`: text in `danger-text`. `primary`: ground `danger`, layer of the text colour of the page, so that it gets darker by day and lighter by night |
| size `xs` 28, `sm` 32, `md` 40, `lg` 48 | Text 12, 13, 14, 14. Icon 16 in `xs` and `sm`. In a shell bar the main action has `--pb-control-hero` and text of 16 |
| `hover`, `active`, `focus` | Part 5 |
| `disabled` | Ground `selected` (not `hover`, which is transparent on touch), text `text-disabled`; `ghost` has no ground |
| `loading` | Pressed shape, words stay in place but unseen, spinner in the middle |
| `button-icon`, `button-label`, `button-spinner` | Icon 4 px nearer to the edge; label in the middle; spinner in the text colour |

`ButtonLink` is a link that looks like a button: an `<a>` with the slot `button`, a variant, a tone and a size. It is never disabled or busy. So no rule may ask for the element `button`. In forced colours a browser paints a link in `LinkText`; the main button sets its own colours there, the others keep the link colour, and that is right: it is a link.

### 10.2 `icon-button`

A circle of `control-*`. `ghost` (default): no ground, `text-secondary`. `secondary`: `--pb-tonal`. `primary`: accent. `pressed`: soft square 0.3 in `--pb-tonal-on`, and danger when the tone is danger. `loading`: soft square 0.2 with the spinner. Disabled and on at once: no ground, the filled icon stays. `::after` makes the target at least `target-size`. `icon-button-icon`: 20, or 16 in `xs` and `sm`.

### 10.3 `text-field`

| Part | Look |
|---|---|
| `text-field` | Ground `raised`, edge 1 px `border-control`, corner 0.3 of the height up to `radius-md` |
| kind `text`; kind `search` | Search is always a pill, on `surface`, as high as the buttons beside it |
| appearance `form`, `cell`, `chip` | `cell`: no ground, no edge, fills the cell, ring inside. `chip`: pill of `control-sm`, as wide as its text |
| size `xs` to `lg` | In a bar 28, 32, 40, 48. In a `Field` 28, 40, 56, 64 (touch 36, 44, 60, 68) |
| `focus` | Ring outside. The edge does not get thicker, so the text does not move |
| `readonly` | No ground, soft edge. `disabled`: ground `selected`, no edge. `invalid`: 2 px edge in `danger` |
| `text-field-prefix`, `-suffix` | `text-secondary`. `-input`: placeholder in `text-placeholder`. `-clear`: circle of 24 with a target of `target-size` |

### 10.4 `select`

The box is as `text-field`, plus: `hover` layer 8%; `active` corner 0.15 and layer 12%; `open` pill with 2 px accent edge. `readonly` hides the arrow (`select-icon`). `select-value`: placeholder colour when empty.

`select-positioner` has no look. `select-popup`: `overlay`, corner `radius-lg`, `shadow-overlay`, at least as wide as the box, under it (not over it). `select-list`: inset 4. `select-group`: a gap of 2 px in the colour of the page between two groups. `select-group-label`: 12, 600, secondary. `select-item`: as high as `control-md`, corner `radius-lg` minus 4; `highlighted` ground `active`; `selected` lime pill, 600, with a check (`select-item-indicator`) at the end; both at once: a 2 px inner ring too; `disabled` pale. `select-item-text` cuts with an ellipsis, `select-item-description` 13 secondary. `select-scroll-arrow`: 24 high, ground of the list.

### 10.5 `field` and `form-section`

`field`: label above, gap 8 (compact 4). `horizontal`: label 2 parts, control 3 parts. `field-label` 14, 600; pale when `disabled`. `field-required` in `danger-text`. `field-control` sets the taller boxes. `field-description` 13 secondary. `field-error` 13, 500, `danger-text`, icon 16, drops in when `invalid`; `field-error-text` may break.

`form-section`: a stack of stones 2 px apart. Header, each field and footer are areas of their own (`surface`, padding `stone-pad`), 4 px corners inside, `radius-lg` at the ends. `form-section-title` 16, 600. `-description` secondary. `-body` is the stack; from 600 wide two fields share a row, and with an odd number the first one has a row of its own. `-footer`: 0.8 of the padding, buttons at the end. No lines at all.

### 10.6 `dialog` and `confirm-dialog`

Both: `overlay`, `radius-xl`, `shadow-dialog`, scrim `scrim`, in the middle. `dialog` sizes `sm` 400, `md` 560, `lg` 800; close button top right. Header 24 px padding, `dialog-title` 22, 600; `-description` secondary; `-body` scrolls; `-footer` buttons at the end, 8 apart. If the viewport is narrower than 600: a sheet at the bottom, full width, buttons share the width.

`confirm-dialog`: 440 wide. `confirm-dialog-icon` stands on a stone of 48: a circle in `info-tint` (it is no button, so it is not green), or for `danger` a soft square in `danger-tint`. The way back is the second-tone button and has the focus, the danger is a filled button. `-error`: a stone in `danger-tint`. `-title`, `-description`, `-body`, `-footer`, `-backdrop`, `-viewport`: as the dialog.

### 10.7 `tooltip`

Turned around: ground `text`, words `canvas`, 12, 500, corner 14, delay 500 ms, 8 px away. `tooltip-shortcut` after the words. `tooltip-positioner` has no look. No arrow.

### 10.8 `toolbar` and `breadcrumbs`

`toolbar` with display `label`: neighbours are one block, 2 px apart with 4 px inner corners. The main action never joins: a `toolbar-separator` before it is a gap of 10 px without a line. The one you press or turn on lets go of the block and shows its own shape. Display `icon`: circles 4 px apart. Display `primaryLabel`: 8 px apart, and the main action is the only pill. `toolbar-group` as the toolbar. The button "More" is always there and hidden while there is room, so a block looks past what is hidden (`data-overflow`) to find its last stone. A toggle with its name that is on takes `--pb-tonal-on` and a corner of 0.3.

`breadcrumbs`: 13 secondary. `-list`, `-item` 2 px apart. `-link` is a quiet pill of 28 (touch 44): hover ground, pressed corner 6, ring. `-item` when `selected`: text colour, 600; only a path outside the shell has one, because `appShell.breadcrumbs` is `parents`. `-separator`: small arrow, tertiary, and none after the last item. On a phone, and where the path has no room, only the last item with `-back`, an arrow before it: the way up. The words stand exactly above the title, the pill sticks out 8 px.

### 10.9 `sidebar`

`sidebar`: padding 12 (compact 8), sections 20 apart. `sidebar-section-label` 13, 600, secondary. `sidebar-section-toggle`: circle of 28 whose arrow turns with the spring. `sidebar-list`: 2 px gaps. `sidebar-item`: `--pb-nav-row` high (44, compact 32), corner `radius-md`; `hover`, `active` (0.2), `focus` ring inside; `selected` lime pill, 600, heavier icon; `disabled` pale. `-icon` secondary, `-label` cuts off, `-badge` a pill in `active`, turned around when selected. With a `tone` the badge takes the tint and the text colour of its status, also when selected; nothing at the edge. `struck`: a line of 1 px through words in `text-secondary`. In the strip: only icons, sections parted by one short line.

### 10.10 `app-shell`

| Slot | Look |
|---|---|
| `app-shell`, `-main`, `-content` | `canvas`. `page`: 20 above the content, of which 12 (compact 8 of 12) belong to the bar, so that what scrolls away does not touch the buttons. `flush`: padding 12 above, `pane-padding` around; the page scrolls inside itself |
| `-skip-link` | Pill in the accent, seen on focus |
| `-bar`, `-row`, `-side`, `-part` | Rows with gaps of 12 (compact 8). The row of `views` and `viewActions` has 8 above it and controls of `control-md`. `sidebarBar` 24 from the top, `contentBar` 20 (compact 12 and 12). No line under a bar |
| `-brand`, `-brand-icon`, `-brand-name` | Name 16, 600; unseen in the strip, but a screen reader still hears it. The mark is the only uneven stone: 40 (compact 28), `brand` |
| `-title`, `-subtitle` | 36/44, 600 (compact 24, phone 28). Below it 16 secondary |
| `-pane` | `sidebar` ground. Inspector: `radius-xl` at its start, free above and below |
| `-pane-scroll` | Thin scrollbar; `stone-pad` in the inspector |
| `-resizer` | Nothing at rest. `hover`: a handle of 4 x 48. `active`: 4 x 80 in the accent. `focus`: full height |
| `-drawer`, `-drawer-backdrop`, `-drawer-bar`, `-drawer-title` | `side=start`, and on a phone (`data-narrow`) also `side=end`: sheet from below. `side=end` on a wider page: from the end, round at its start. Title 22, 600 |
| account in `sidebarFooter` | A pill of 48 (compact 36) in `--pb-tonal`, full width |

### 10.11 `text`, `design-root` and the structural ones

`text`: `caption` 12, `label` 600, `heading` 16/600, `title` 36/600, `code` mono on `sunken` with corner 6, `reading` 16/26 with at most 66 characters. Tones use the `-text` colours; `accent` uses `info-text`, because green text would look like a button. `label` with `secondary` is 400: the name of a fact is lighter than its value. `design-root` and `portal-scope` set the font, the springs and `accent-color`. `icon`, `stack`, `portal-root` have no look.

### 10.12 `menu` and `form`

`menu`: the surface of the choice list, at least 200 wide, `menu-positioner` has no look. `menu-item`: as high as `control-md`, corner `radius-lg` minus 4; `highlighted` ground `active`; `disabled` pale; tone `danger` in `danger-text`. `menu-item-icon` 20, secondary. `menu-item-indicator`: the check at the end, seen when `checked`; the row does not turn lime, because a menu has many of them. `menu-item-shortcut` 13 secondary. `menu-separator`: the gap of 2 px in the colour of the page, over the full width. `menu-group` parted by 4 px, `menu-group-label` as in the choice list. It opens as the choice list does.

`form` has no look: it is `structural`.

## 11. Recipes: what is not built yet

Sizes are regular, with compact in brackets. All use the 5-3-2 rule unless the table says otherwise. Most of these are drawn in the pictures.

### 11.1 Batch 1, choices and values

| Component | Look |
|---|---|
| `Checkbox` | 20 (16) with corner 0.3, edge 2 px `border-control`. Checked: accent, check drawn in 140 ms. Mixed: accent with a bar. **Pressed: a circle.** Invalid: `danger` edge. Off: `text-disabled` |
| `CheckboxGroup`, `RadioGroup` | List: rows of `control-md`. Card: a block of stones 2 px apart; the chosen card is lime with corner `radius-lg` |
| Radio | Always a circle, 20 (16), dot of 50%, 70% while pressed. The box is a stone, the radio a drop: they never look the same |
| `Switch` | 52 x 32 (33 x 20). Off: `sunken`, 2 px edge, thumb 0.5. On: accent, thumb 0.75 with a check. Pressed: thumb 0.875 and a little square. Travels with `--pb-ease-pop` |
| `Toggle` | As `icon-button` or second-tone button with `pressed` |
| `ToggleGroup` | A block. Those that are on become `--pb-tonal-on` with corner 0.3 all around |
| `SegmentedControl` | A block. The chosen one is a full pill in `--pb-tonal-on` **with a check** |
| `TextArea` | As `text-field`, corner `radius-md`, at least three lines, no handle: it grows |
| `NumberField` | A block of three: minus, value, plus. Outer ends round, the value has the edge of a field. 56 (28). Value 28/600 (13/500) |
| `Slider` | Two stones and a bar: track 16 (8), 4 px free on both sides of a handle of 4 x 36 (20). The free part is `--pb-track` (add it here, see 3.4). Pressed: handle 2 wide. Value beside it or in a tooltip |
| `Label`, `Fieldset` | 14/600. A fieldset is a `form-section` |

### 11.2 Batch 2, menus and tabs

| Component | Look |
|---|---|
| `ContextMenu`, submenus | As `menu` (10.12). The row that opened a submenu stays highlighted |
| `Popover`, `HoverCard`, `InfoTip` | `overlay`, `radius-lg`, padding 16 (12), no arrow |
| `Drawer` | As the drawers of the shell |
| `Toast` | Turned around like the tooltip, corner `radius-lg`, 48 high, status stone at the start, one quiet action. Bottom middle; on a phone above the thumb bar |
| `Tabs` | Quiet pills of `control-md` with 4 px between. Chosen: lime pill, 600. No line below. Count as `Badge`. The mark moves with the spring |
| `ScrollArea` | Thumb 8 px in `border-control`, 4 px from the edge, 12 while dragging |
| `ButtonGroup`, `SplitButton` | A block. The arrow half has a corner of 4 inside; when its menu is open it becomes a circle |
| `Kbd` | 20 high, corner 6, `active` ground, no edge. Held: corner 10 |

### 11.3 Batch 3, status and surfaces

| Component | Look |
|---|---|
| `Badge` | 20 high, pill, 12/600. Status: tint with text. Count: `active`; a count that asks for attention: `--pb-badge` (add it here, see 3.4). Dot: 8 |
| `Tag` | `control-xs` high, corner 0.3, category `-muted` with `-text`. So a tag is never taken for a badge |
| `Avatar` | Circle in the river colour, or a category by name. Group: 2 px of the ground between them |
| `Card` | `surface`, `radius-lg`, no edge, no shadow. Clickable: layer of 8%, corner `radius-md` while pressed. Dragged: `shadow-raised` |
| `Item` | A row in a block: 56 (28), 4 px inside, `radius-lg` at the ends |
| `Progress`, `Meter` | Two stones: filled and free, 2 px apart, 8 high (8), both with round ends. `Meter` is lake blue, or a status colour at a limit. Ring: the same with a gap |
| `Spinner` | Three quarters of a circle. Large (48): a six-lobed stone that turns once in 1.6 s |
| `Skeleton` | `hover` ground in the shape of what comes, no shimmer |
| `EmptyState` | An uneven stone of 96 in `accent-tint` with an icon of 40, title 22, one main button |
| `Banner` | A stone in the tint of its status, `radius-lg`, status shape at the start |
| `Collapsible`, `Accordion` | A block of stones. The open one gets 12 px room and `radius-lg` all around |
| `Separator` | 1 px `separator`. Think first whether a gap would do |

### 11.4 Batch 4, text and simple tables

| Component | Look |
|---|---|
| `Heading` | 16, 22, 28, 36, 57; 600; -0.011em from 28 |
| `Link` | In text: `link`, underlined 1 px, 2 px on hover. Quiet: underline on hover only |
| `Code`, `CopyButton` | Mono on `sunken`, corner 6. Copied: the check pops in |
| `Table` | Head on a layer of 6%, 12/600. Rows on `surface`, **no lines**. `radius-md` around it |
| `DescriptionList` | Term secondary, value at the end. Rows 28 (22) |
| `Image`, `AspectRatio` | `radius-lg`, inner line of 1 px `border` |
| `Grid`, `Container`, `BulletList`, `FormattedNumber`, `RelativeTime`, `VisuallyHidden` | No look of their own. Grid gap 16 (8); flush cells 2 px. Bullets are dots of 6 |

### 11.5 Batch 5, picking and searching

| Component | Look |
|---|---|
| `InputGroup` | The box is one stone. A button in it is a circle, 4 px from the edge |
| `Listbox`, `Combobox`, `Autocomplete` | The rows of the choice list. Several values: check at the start. The match is 600, not coloured |
| `TagInput` | Tags inside the box, 4 px apart; the box grows |
| `CommandPalette` | 640 wide, `radius-xl`, 96 px from the top. Search 64 high, no edge. Rows 44 (32). The active row is lime |
| `Pagination` | Circles of `control-md`, the present page a soft square in `--pb-tonal-on` |
| `ShowMore`, `OverflowList` | Second-tone `xs` button; "+3" is a count badge |
| `Highlight` | `accent-tint`, corner 4 |
| `ShortcutSheet`, `AsyncBoundary` | A dialog `lg` with two columns; `Skeleton`, then `EmptyState` for errors |

### 11.6 Lists, trees and tables (batch 8)

This is where the design has to prove that it can work. See the dense picture.

| Part | Regular | Compact |
|---|---|---|
| Row | 44 | **28** (24 with `row-xs`) |
| Text, head | 14, 12/600 | 13, 12/600 |
| Cell padding | 8 | 6 |
| Row with a line below | no | no |
| Head | sticks, layer of 6% | same, 30 high |
| Group row | 44, colour dot, name 600, count | 28 |
| Gap between groups | 2 px of the page | 2 px |

- **Selection is one stone.** Rows next to each other that are selected join: round (14) above the first and below the last, 4 px from both sides of the table. The row with the keyboard is lime, the others pale lime, all of them stone when the table has no focus. The check is the second sign.
- Hover: a layer of 6%, straight, no shape.
- A cell in edit: 2 px ring of `selection-cell` inside the cell, corner 4 (3). It never grows.
- Frozen columns: a line of 1 px `border` on the edge, only while scrolled.
- Numbers at the end, tabular. An amount in a cell: a bar of 64 x 8 plus the number.
- Status: stone of 20 plus a word. If there is no room for the word, the tooltip and the screen reader have it.
- `Tree`: indent 20 (16), arrow in a circle of 24, no guide lines. Drop target: 2 px accent line with a round end, or the row in `accent-tint`.
- `FilterBar`: a filter is a block of small stones (property, operator, value, remove), corners 8 around, 2 px between, `control-sm` high.
- `BulkActionBar`: in the table bar or floating at the bottom, count 600, second-tone `sm` buttons.
- `Sparkline`: 2 px line in lake blue, end point of 4.

### 11.7 Charts (batch 13)

- Bars at most 24 wide, 2 px free between parts, 7 px round at the top end, 2 px on inner ends. The base stands on the axis.
- Lines 2 px with round ends, last point 9 px with a ring in the colour of the ground.
- Grid `--pb-grid` (add it here, see 3.4), 1 px, only horizontal; no axis lines. Labels 11 or 12, secondary.
- Names in words beside a round dot of 8. Direct numbers on the largest or the present bar only.
- "Now" or the chosen period: the label on the axis is a lime pill, not another bar colour.
- A goal range: a stone in `success-tint` behind the line.
- One scale per chart. Kinds keep their colour when others are filtered away.
- `Heatmap`: cells are stones with corner 4, 2 px apart. It needs scale colours (gap 6).
- `PieChart`: ring with 3 px between parts and round corners, the total in the middle.
- `Stat`: number 36/600 (24), no coloured ground. `StatusGrid`: soft squares of 16, 2 px apart.
- Pointer: a line of 1 px and a card like a popover, with the values in one table.

### 11.8 Canvas, tools and graph (batches 18 and 19)

- Ground `--pb-canvas-ground` (add it here, see 3.4) with dots of 1.6 px, 16 apart, in `border`. Objects keep their own colours.
- **Selection:** 2 px `selection-cell`, 3 px outside the object. Handles are **circles** of 8 with `raised` inside, target 24. Further selected objects have 1.5 px without handles.
- Guides and distances in rose (`pink-line`) with the number in a pill. Never green, because the selection is green.
- `ToolPalette`: `overlay`, `shadow-overlay`, corner 20, 8 px from the edge. Tools are circles of 32, 2 px apart; the active one is a soft square in `--pb-tonal-on`. Zoom is the same shape at the other end.
- `LayersPanel`: rows of 24. Selected without focus: stone. Lock and eye at the end, always seen when they are not at their default.
- Property panel: rows of 28, label 88 wide, control fills the rest. X, Y, W, H as four small fields with their letter as prefix. Sections fold and are parted by 1 px, because gaps of 2 px do not show inside one stone.
- `NodeGraph`: nodes are cards with `radius-md`, ports are circles of 10, wires 2 px, the running one in the info colour with a moving dash (none with less motion).
- Nothing on a canvas changes shape, except in the palettes.

## 12. What the shared contract lacks

Checked against `packages/ui/src` on 2026-12-26. All changes are general and help other designs too. [contract-changes.md](contract-changes.md) puts the gaps of all designs together and decides. **Closed there before this design is built:** 1 (A3), 2 (A5), 7 and 8 (A8), 10 (A1). Later: 3 (E1), 4 (D1), 6 (F3), 9 (C4, as `selectedIcon`). Open: 5.

| No. | Gap | Where | Change | Weight |
|---|---|---|---|---|
| 1 | `withoutSidebar()` moves the parts of the sidebar into `contentBar`, or else `topBar`. If a layout has neither, or the first has no rows, it returns the layout as it is and brand, search, account and the **button that opens the sidebar** are gone without a message. A design that puts everything in `pageHeader` and `contentFooter` hits this. Ours has a `contentBar` in both, so we are safe | `packages/ui/src/app-shell/app-shell.tsx`, `withoutSidebar`; `packages/ui/src/design/shell-layout.ts`, `checkShellLayout` | Make a `contentBar` with one row when there is none. Or let `checkShellLayout` report: "parts in sidebarBar or sidebarFooter need a contentBar or a topBar". Goes well with C7 of linear.md | High |
| 2 | In icon display `ToolbarButton` drops `primary` without a sign, so CSS cannot draw the main action. Same as C2 in linear.md | `packages/ui/src/toolbar/toolbar.tsx` | Pass `variant={primary ? 'primary' : 'ghost'}` to `IconButton`, which already has it, and add `'primaryLabel'` to `toolbarDisplay` | High |
| 3 | Row heights in the plan are pixels (20, 24, 28, 32, 40). Ours are 24, 28, 36, 44, 56. Same as G4 | `docs/research/components.md`, `DataTable`, `List`, `Tree`, `MatrixGrid`, `PivotTable`; later `packages/ui/src` | `rowHeight?: 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'`, read from `--ui-row-*`. Default `--ui-row` | High, before batch 8 |
| 4 | No tab bar on phones for an app with 3 to 5 main places. Same as G1. A design should not choose the places, the app must name them | `AppShellProps` in `app-shell.tsx`, `shellParts` in `shell-layout.ts` | Optional prop `destinations` (at most 5: label, icon, href, selected, badge) and part `'destinations'`. A design puts it in `contentFooter`, or in `omit` when the sidebar already shows them. Better than an option `narrowNavigation`, because that one would have to guess | Medium |
| 5 | A closed sidebar shows icons without names. For a design made for thumbs, names under the icons are better, but the name is hidden in a way that CSS should not undo, and the tooltip would repeat it | `packages/ui/src/design/definition.ts`, `collapsedSidebar`; `packages/ui/src/sidebar/sidebar.tsx` | Third value `'labelledRail'`: the name stays, no tooltip, `data-rail="labelled"` | Medium |
| 6 | No colours for amounts (light to dark) or for two directions. Same as C8 in linear.md | `packages/ui/src/design/tokens.ts` | `color-scale-1` to `-5`, `color-diverge-1` to `-5` | Medium, before batch 13 |
| 7 | The brand name is loose text in `app-shell-brand`. In the strip CSS cannot hide it without hiding the mark too | `packages/ui/src/app-shell/app-shell.tsx`, `brand` | Slot `app-shell-brand-name` around the name | Low |
| 8 | The drawers are in the portal and do not know that the app is narrow. The inspector is a drawer below 1000 px **and** on a phone, but only on a phone should it be a sheet | `app-shell.tsx`, `Drawer` | `data-narrow` on `app-shell-drawer` and its backdrop, as on `app-shell` | Low |
| 9 | A selected item often has a filled icon, and the app cannot give one. Same as G6 | `packages/ui/src/sidebar/sidebar.tsx`; later `Tabs`, `Toggle` | `iconSelected?: ReactNode`; without it, `icon` | Low |
| 10 | **Density beats touch.** The resolver files say that `pointer` comes after `density`, but the generated CSS does not follow: `[data-design][data-density='compact']` is stronger than `[data-design]` inside `@media (pointer: coarse)`. So a compact page on a tablet gets buttons and rows of 28 to 32 px. MEASURED in our copy: `--ui-control-md` was 32 and not 48. Switchyard sets the same tokens in both files, and Cupertino sets `--ui-row` in its compact file. `accent-hover` of a local accent also stays visible after a tap | `tools/design-build/src/tokens.ts`, the selectors of `density` and of the local accents | Write the extra attribute inside `:where()`: `[data-design='x']:where([data-density='compact'])`. All blocks are then equally strong and their order decides, as the resolver says. Tested in our copy: 48. **This does not repair `accent-hover`**: the blocks of the accents come after the touch block and win again. It needs a touch block of its own after them, `--ui-color-accent-hover: var(--ui-color-accent)` | High |

Already planned for batch 1, and this design needs all of them: the states `checked`, `indeterminate`, `dragging`, `target`, `empty` and `complete`. For joined rows a list must give `data-selection-edge="start|middle|end|single"`, as linear.md asks: in a virtual list CSS cannot see the neighbour.

For the plan of List and Table: see also part 9 of linear.md.

**Solved without a change:** springs (G5), taller fields inside a `Field`, blocks of buttons, the sheet on a phone, tinted selection with a local accent.

## 13. Accessibility

- **Forced colours.** Controls and floating surfaces have a border of 1 px that is see-through otherwise. Selected and "on" use `Highlight` and `HighlightText`, main buttons `ButtonText`, off `GrayText`. The focus ring on these is set again (`Highlight` or `CanvasText`), because `forced-color-adjust: none` would keep the green. An invalid field has 3 px. Stones keep icon and word. Tested in Chromium for all components that exist. **The drawings of new parts have no such rules yet**: switch, check, slider and segments must get an edge when they are built.
- **More contrast.** Part 3.5.
- **Less motion.** All times are 0. Tested: no element has a transition above 0 s. Shapes still change, at once.
- **Right to left.** Only logical sides. Arrows turn, brackets of blocks turn, drawers come from the other side. Tested on the ferry page.
- **Touch.** 44 px targets, also where the look is smaller. Rows and fields grow with `pointer: coarse`, also in compact (A1). No hover that stays after a tap.
- **Zoom.** Phone layout at 390 has no sideways scroll. Text in fields is at least 16 on touch.
- **Colour-blind.** Part 3.3. Olive against amber: the warning has three lobes, an icon and a word. Olive against danger: the main button and the delete button differ in ratio too, and the delete button has a word.

## 14. Visual rubric

One point per line. 38 of 42 is good enough. **Bold** lines must pass.

**Idea**
1. The page reads as tinted areas on pale sand; you see no line between columns, bars and cards.
2. **It is clearly the picture that the owner chose, only calmer.**
3. No name, logo, purple or icon of Google, so no Material Symbols either.
4. Nothing blurs, shines or lets the ground through.

**Shape**
5. **A resting button is a full pill, a pressed one has corners of 0.2 of its height.**
6. The change is visible at 100% speed for every size from 24 to 64.
7. Nothing beside a control moves when you point at, press, open or select it.
8. A toggle that is on differs in shape **and** tone from one that is off.
9. Neighbours are 2 px apart with 4 px inner corners; the outer ends are round.
10. The main action never joins a block.
11. A busy button keeps the pressed shape and its width.
12. An open choice box is a pill with a 2 px edge.
13. A search field is a pill, a normal field is not.
14. Table cells, tree rows and canvas objects do not change shape.

**Colour**
15. **Green appears only on what you can use or have chosen.**
16. Charts and meters start with lake blue.
17. The brand mark and avatars are river, not moss.
18. Lime appears in one region at a time: the one with the keyboard.
19. **Every text pair reaches 4.5:1, every edge and icon 3:1, in light, dark and more contrast.**
20. Dark is warm and nearly black, not grey-blue; selection is dark lime with light text.
21. Status has shape, icon and word.
22. A tag, a badge and a button cannot be mistaken for each other.

**Type and space**
23. Figtree 400, 500, 600 only.
24. Numbers in columns stand exactly below each other.
25. The words of the path stand exactly above the title.
26. Fields in a form are 56 high (60 on touch), in a bar as high as the buttons.
27. All sizes come from tokens; density changes them without a rule for a single page.

**Dense**
28. **At 1440x900 in compact: 14 rows, 3 groups, a plan, a chart and a property panel, without a scrollbar in the shell.**
29. Rows are 28, text 13, and nothing is cut off.
30. Selected rows next to each other are one stone.
31. The palette on the canvas is the same family as the toolbar.
32. Guides on the canvas are not green.
33. The property panel shows about 15 settings without scrolling.

**Phone**
34. **At 390 px menu, second actions and the main action are in reach of the thumb.**
35. Only the main action has a word; a screen reader hears all of them.
36. The menu comes from below and has search at its foot. The inspector comes from below too.
37. The page goes on behind the round corners of the bar.
38. The home indicator of the phone covers nothing.

**Modes**
39. **With forced colours you can see each control, its state and the focus.**
40. With less motion nothing travels.
41. Right to left is a true mirror.
42. With a local accent the area is clearly another colour and still Pebblework.

## 15. Order of work

0. First the contract changes A1 to A9, with their ADR (decision 6 of the owner). Without them the shell of part 9 does not compile.
1. Token files (parts 3 and 4) and `contrast.json` (part 7). `pnpm gen` must say that nothing is missing.
2. `icons.tsx` (part 8), `index.ts` (part 9), the 16 CSS files and `styles.css` (appendix A). `pnpm check pebblework`.
3. Kit pages in light, dark, compact, touch, forced colours, right to left.
4. Batch 1 with the drawings of part 11.1. Gap 3 before batch 8, gap 6 before batch 13.

## 16. Limits

- The proof ran on two **copies** in a scratch folder. The first is the repo at `e550aa5`: `gen` and `check` pass, but the shell of part 9 needs keys that do not exist there. The second has the changes A1 to A9 as they were in the repo later that day, not yet committed ([ADR 2](../adr/0002-the-frame-of-an-app-in-six-designs.md)): 117 slots, 7230 pairs, and the types, the build and the browser tests pass, in Chromium and WebKit. Of the component tests one fails: "the search gets smaller before a name is cut" starts at 1500 px, and its title of 60 letters never fits there in this large size. From 2100 px the same test passes. `check-source.test.ts` fails too: it holds a list with the names of two designs. Firefox was not run.
- Between about 700 and 900 px wide, with the sidebar open, the search field shrinks to 120 px, only the main action has a button (the rest is in "More"), and a title of 14 letters is still cut at 820 px. Close the sidebar, or make search a button in a later step.
- Search at the foot of the sheet: when the keyboard of a phone opens, it may cover the field. ASSUMED to be fine because the browser scrolls to a field; test on a real iPhone.
- In the closed sidebar a person without an avatar is cut off ("Ine…"). `Avatar` (batch 3) solves it.
- Not drawn: the parts of batches 9 to 12 and 14 to 20 except table, chart and canvas, and most of batches 2 to 5. Their recipes are ASSUMED.
- How it feels to work in it for a whole day is ASSUMED. The number for green says something about colour, not about comfort.

## 17. Sources

Read on 2026-12-26: [Compose tokens and motion](https://android.googlesource.com/platform/frameworks/support/+/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/) (Apache-2.0), [Material Web status](https://github.com/material-components/material-web/discussions/5642), npm pages of [Figtree](https://www.npmjs.com/package/@fontsource-variable/figtree), [JetBrains Mono](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono) and [Material Symbols](https://www.npmjs.com/package/@material-symbols/svg-500). In this repo: [owner decisions](000-owner-decisions.md), [more-designs.md](more-designs.md), [linear.md](linear.md), [components.md](components.md), [ADR 1](../adr/0001-one-library-many-designs.md).

## Appendix A. The CSS that made the pictures

The files are complete: `pnpm check` passes with them. Token values are in parts 3 and 4, so `tokens.gen.css` is left out, and so is `styles.css`, which only imports `tokens.gen.css` and every file below. The slot `app-shell-brand-name`, `data-narrow` on a drawer, `data-tone` and `data-struck` on a sidebar item and the display `primaryLabel` come with the changes A5, A7 and A8 of [contract-changes.md](contract-changes.md). The colour of a placeholder comes from `ui` after A2. **The root of a scope needs `:scope`.** The page, a `design-root`, the `app-shell` and the `portal-scope` each carry `data-design`, so each is the root of its own scope and the limit of the one around it. A rule that starts with `[data-slot='app-shell']` or `[data-narrow]` alone then matches nothing (MEASURED), and `pnpm check` does not see it. Write `:scope[data-slot='app-shell']`, or name the root before a nested `&`, as in `[data-density='compact'] &`. To save room the wrapper of each file is written once:

```css
@layer components {
  @scope ([data-design='pebblework']) to (:scope [data-design]) {
    /* the rules of the file */
  }
}
```

<details>
<summary><code>app-shell.css</code></summary>

```css
:scope[data-slot='app-shell'] {
  background: var(--ui-color-canvas);

  &[data-narrow] {
    --ui-pane-padding: 16px;
    --ui-text-ui-2xl: 28px;
    --ui-leading-ui-2xl: 36px;
    --pb-stone-pad: 16px;
  }
}

[data-slot='app-shell-skip-link'] {
  padding: 12px 20px;
  border-radius: 24px;
  background: var(--ui-color-accent);
  color: var(--ui-color-on-accent);
  font-weight: var(--ui-weight-strong);

  &:is(:focus, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 2px;
  }
}

/* ---- Bars ---- */

[data-slot='app-shell-bar'] {
  color: var(--ui-color-text);
}

[data-slot='app-shell-row'],
[data-slot='app-shell-side'] {
  gap: 12px;

  [data-density='compact'] & {
    gap: 8px;
  }
}

[data-region='sidebarBar'] {
  padding: 24px 12px 12px 20px;

  &:dir(rtl) {
    padding-inline: 20px 12px;
  }

  [data-density='compact'] & {
    padding: 12px 8px 4px 12px;
  }

  /* The strip is one icon wide: the mark above, the button below it. */
  [data-state='rail'] > & {
    padding: 16px 0 8px;

    [data-slot='app-shell-row'] {
      flex-direction: column;
    }

    [data-slot='app-shell-side'] {
      margin: 0;
    }
  }
}

[data-region='contentBar'] {
  gap: 4px;
  padding: 20px var(--ui-pane-padding) 0;

  [data-density='compact'] & {
    padding-block-start: 12px;
  }

  [data-narrow] & {
    min-block-size: 56px;
    justify-content: center;
    padding: 4px 8px;
  }
}

[data-region='pageHeader'] {
  padding: 8px var(--ui-pane-padding) 0;
}

/* The path is small text, and so is what stands beside it. */
[data-region='contentBar'] > [data-slot='app-shell-row']:has([data-part='breadcrumbs']) {
  --ui-control-lg: var(--ui-control-sm);
}

/* Views and filters: below the title, and smaller than the main action next to it. */
:is([data-region='contentBar'], [data-region='pageHeader'])
  > [data-slot='app-shell-row']:has([data-part='views'], [data-part='viewActions']) {
  --ui-control-lg: var(--ui-control-md);

  margin-block-start: 8px;
}

[data-region='sidebarFooter'] {
  gap: 8px;
  padding: 8px 12px 12px;

  :is([data-slot='app-shell-side'], [data-slot='app-shell-part'], [data-slot='app-shell-part'] > *) {
    flex: 1;
    min-inline-size: 0;
  }

  [data-slot='text-field'] {
    inline-size: 100%;
    max-inline-size: none;
  }

  [data-state='rail'] > & {
    padding-inline: 4px;
  }

  /* The person is a stone of its own at the foot of the column. */
  [data-part='account'] > [data-slot='button'] {
    --_h: max(var(--pb-nav-row), 48px);
    --_r: 0.3;
    --_face: color-mix(in srgb, var(--ui-color-text) 6%, transparent);
    --_text: var(--ui-color-text);

    justify-content: flex-start;
    padding-inline: 16px;

    &:is(:active, [data-look='active']) {
      --_r: 0.2;
    }
  }

  [data-density='compact'] & {
    padding: 4px 8px 8px;

    [data-part='account'] > [data-slot='button'] {
      --_h: 36px;
    }
  }
}

/* The main action is the largest pill on the page. */
:is([data-region='contentBar'], [data-region='contentFooter']) [data-slot='button'][data-variant='primary'] {
  --_h: var(--pb-control-hero);

  padding-inline: calc(var(--_h) * 0.38) calc(var(--_h) * 0.5);
  font-size: var(--ui-text-ui-lg);
}

/* Phone: the bar for the thumb. Menu at the start, actions at the end, the main one with its name. It lies over the end
 * of the page, so that the page is seen in its round corners. */
[data-region='contentFooter'] {
  position: relative;
  z-index: 1;
  margin-block-start: calc(-1 * var(--ui-radius-xl));
  /* The seam of 2 px that every group of stones has. */
  box-shadow: 0 -2px 0 var(--ui-color-canvas);
  padding: 8px 12px calc(8px + env(safe-area-inset-bottom));
  border-start-start-radius: var(--ui-radius-xl);
  border-start-end-radius: var(--ui-radius-xl);
  background: var(--ui-color-sidebar);

  /* Circles with a ground of their own: they lie on a bar and not in a line of text. */
  [data-slot='icon-button'][data-variant='ghost'] {
    --_face: var(--pb-tonal);
    --_text: var(--pb-on-tonal);
  }
}

/* `ui` lets the search give way before the title is cut, down to this smallest width. */
[data-region='contentBar'] [data-part='search'] {
  min-inline-size: 120px;
  max-inline-size: 200px;
}

[data-slot='app-shell-brand'] {
  gap: 12px;
  font-size: var(--ui-text-ui-lg);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-lg);

  [data-state='rail'] & {
    gap: 0;
  }
}

/* The strip shows only the mark. A screen reader still hears the name. */
[data-state='rail'] [data-slot='app-shell-brand-name'] {
  position: absolute;
  clip-path: inset(50%);
  inline-size: 1px;
  block-size: 1px;
}

/* The one stone that is not regular: the mark of the app. */
[data-slot='app-shell-brand-icon'] {
  inline-size: 40px;
  block-size: 40px;
  padding: 8px;
  border-radius: 58% 42% 48% 52% / 50% 56% 44% 50%;
  background: var(--ui-color-brand);
  color: var(--ui-color-on-brand);

  [data-density='compact'] & {
    inline-size: 28px;
    block-size: 28px;
    padding: 5px;
  }
}

[data-slot='app-shell-title'] {
  font-size: var(--ui-text-ui-2xl);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-2xl);
  letter-spacing: -0.011em;
}

[data-slot='app-shell-subtitle'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-lg);
  line-height: var(--ui-leading-ui-lg);
}

/* ---- Panes ---- */

[data-slot='app-shell-pane'] {
  background: var(--ui-color-sidebar);
  transition:
    margin var(--ui-duration-slow) var(--pb-ease-spring),
    inline-size var(--ui-duration-slow) var(--pb-ease-spring),
    visibility var(--ui-duration-slow);

  &[data-pane='inspector'] {
    margin-block: 20px;

    [data-density='compact'] & {
      margin-block: 12px 16px;
    }

    border-start-start-radius: var(--ui-radius-xl);
    border-end-start-radius: var(--ui-radius-xl);
  }

  [data-dragging] & {
    transition: none;
  }
}

[data-slot='app-shell-pane-scroll'] {
  scrollbar-width: thin;

  [data-pane='inspector'] > & {
    padding: var(--pb-stone-pad);
  }
}

[data-slot='app-shell-resizer'] {
  /* No line at rest: the tints meet. A handle appears under the pointer. */
  &::after {
    position: absolute;
    inset-block: calc(50% - 24px);
    inset-inline-start: -2px;
    inline-size: 4px;
    border-radius: 2px;
    content: '';
    transition: inset-block var(--ui-duration-base) var(--pb-ease-spring);
  }

  &:is(:hover, [data-look='hover'])::after {
    background: var(--ui-color-border-control);
  }

  &:is(:active, [data-look='active'])::after {
    inset-block: calc(50% - 40px);
    background: var(--ui-color-accent);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: none;

    &::after {
      inset-block: 8px;
      background: var(--ui-color-focus);
    }
  }
}

/* ---- Content ---- */

[data-slot='app-shell-main'] {
  scroll-padding-block-start: var(--ui-sticky-offset);
}

[data-slot='app-shell-content'] {
  &[data-content='page'] {
    padding-block-start: 20px;
  }

  &[data-content='flush'] {
    padding: 12px var(--ui-pane-padding) var(--ui-pane-padding);
  }

  [data-slot='app-shell-center']:has(> [data-region='contentFooter']) & {
    padding-block-end: calc(var(--ui-pane-padding) + var(--ui-radius-xl));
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
  background: var(--ui-color-sidebar);
  box-shadow: var(--ui-shadow-dialog);
  color: var(--ui-color-text);
  outline: none;
  transition: translate var(--ui-duration-slow) var(--pb-ease-spring);

  &[data-side='end']:not([data-narrow]) {
    border-start-start-radius: var(--ui-radius-xl);
    border-end-start-radius: var(--ui-radius-xl);

    > [data-slot='app-shell-pane-scroll'] {
      padding: 8px 20px 20px;
    }

    &:is([data-starting-style], [data-ending-style]) {
      translate: 100%;

      &:dir(rtl) {
        translate: -100%;
      }
    }
  }

  /* On a phone every drawer comes from below, close to the thumb. The menu is a drawer only there. */
  &:is([data-side='start'], [data-narrow]) {
    inset-inline: 0;
    inset-block: auto 0;
    inline-size: 100%;
    max-block-size: calc(100dvh - 72px);
    padding-block-end: env(safe-area-inset-bottom);
    border-start-start-radius: var(--ui-radius-xl);
    border-start-end-radius: var(--ui-radius-xl);

    &:is([data-starting-style], [data-ending-style]) {
      translate: 0 100%;
    }
  }

  &[data-side='end'][data-narrow] > [data-slot='app-shell-pane-scroll'] {
    padding: 8px 16px 20px;
  }
}

[data-slot='app-shell-drawer-bar'] {
  min-block-size: 64px;
  padding-inline: 28px 12px;
}

[data-slot='app-shell-drawer-title'] {
  font-size: var(--ui-text-ui-xl);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xl);
}

@media (prefers-contrast: more) {
  [data-slot='app-shell-pane'] {
    box-shadow: 0 0 0 1px var(--ui-color-border);
  }
}

@media (forced-colors: active) {
  [data-slot='app-shell-pane'],
  [data-slot='app-shell-drawer'],
  [data-region='contentFooter'] {
    border: 1px solid CanvasText;
  }

  [data-slot='app-shell-resizer']:is(:hover, :active, :focus-visible)::after {
    background: Highlight;
    forced-color-adjust: none;
  }
}
```

</details>

<details>
<summary><code>breadcrumbs.css</code></summary>

```css
[data-slot='breadcrumbs'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

/* The words, not the pointer targets, stand above the title. */
[data-slot='breadcrumbs-list'] {
  margin-inline-start: -8px;
  gap: 2px;
}

[data-slot='breadcrumbs-item'] {
  gap: 2px;

  &[data-selected] {
    color: var(--ui-color-text);
    font-weight: var(--ui-weight-strong);

    > span {
      padding-inline: 8px;
    }
  }
}

[data-slot='breadcrumbs-link'] {
  min-block-size: 28px;
  padding: 5px 8px;
  border-radius: 14px;
  transition: border-radius var(--ui-duration-base) var(--ui-ease-emphasized);

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
    color: var(--ui-color-text);
  }

  &:is(:active, [data-look='active']) {
    border-radius: 6px;
    background: var(--ui-color-active);
    transition-duration: var(--ui-duration-fast);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 0;
  }

  @media (pointer: coarse) {
    min-block-size: var(--ui-target-size);
    padding-block: 13px;
    border-radius: 22px;
  }
}

/* The arrow back, when there is room for one step only: `ui` then shows just the level above. */
[data-slot='breadcrumbs-back'] {
  margin-block-start: -2px;
  margin-inline-end: 4px;
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

[data-slot='breadcrumbs-separator'] {
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

/* The shell leaves out the page itself, so the last item is its parent. An arrow after it would point at nothing. */
[data-slot='breadcrumbs-item']:last-child > [data-slot='breadcrumbs-separator'] {
  display: none;
}

:scope[data-narrow] [data-slot='breadcrumbs-list'] {
  margin-inline-start: 0;
}

/* A phone shows only the way up, with its arrow. */
:scope[data-narrow] [data-slot='breadcrumbs-item']:not(:last-child) {
  display: none;
}

:scope[data-narrow] [data-slot='breadcrumbs-back'] {
  display: inline-flex;
}
```

</details>

<details>
<summary><code>button.css</code></summary>

```css
[data-slot='button'] {
  /* 5-3-2: half the height at rest, 0.3 of it when on, 0.2 while pressed. A radius of 9999 px cannot animate. */
  --_h: var(--ui-control-md);
  --_r: 0.5;
  --_face: var(--pb-tonal);
  --_text: var(--pb-on-tonal);
  --_veil: 0%;
  --_over: var(--_text);

  gap: 8px;
  block-size: var(--_h);
  padding-inline: calc(var(--_h) * 0.45);
  font-size: var(--ui-text-ui-md);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-md);
  border: 1px solid transparent;
  border-radius: calc(var(--_h) * var(--_r));
  background: color-mix(in srgb, var(--_over) var(--_veil), var(--_face)) border-box;
  color: var(--_text);
  position: relative;
  cursor: pointer;
  user-select: none;
  /* Release: slow and round. Press: fast, see :active. */
  transition:
    border-radius var(--ui-duration-base) var(--ui-ease-emphasized),
    background-color var(--ui-duration-fast) var(--ui-ease-standard);

  /* Small to the eye, large enough for a finger. */
  &::after {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }

  &:is(:hover, [data-look='hover']) {
    --_veil: var(--pb-veil-hover);
  }

  &:is(:active, [data-look='active']) {
    --_veil: var(--pb-veil-active);
    --_r: 0.2;
    transition-duration: var(--ui-duration-fast), 0s;
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 2px;
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }
}

[data-slot='button'][data-variant='primary'] {
  --_face: var(--ui-color-accent);
  --_text: var(--ui-color-on-accent);

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-accent-hover);
    --_veil: 0%;
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-accent-active);
    --_veil: 0%;
  }

  &[data-tone='danger'] {
    --_face: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);
    /* Darker in light and lighter in dark, as the green one. */
    --_over: var(--ui-color-text);

    &:is(:hover, [data-look='hover']) {
      --_veil: var(--pb-veil-hover);
    }

    &:is(:active, [data-look='active']) {
      --_veil: var(--pb-veil-active);
    }
  }
}

[data-slot='button'][data-variant='ghost'] {
  --_face: transparent;

  --_text: var(--ui-color-accent-text);

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }
}

[data-slot='button'][data-size='xs'] {
  --_h: var(--ui-control-xs);

  gap: 4px;
  font-size: var(--ui-text-ui-xs);
  line-height: var(--ui-leading-ui-xs);
}

[data-slot='button'][data-size='sm'] {
  --_h: var(--ui-control-sm);

  gap: 6px;
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='button'][data-size='lg'] {
  --_h: var(--ui-control-lg);
}

[data-slot='button-icon'] {
  &:first-child {
    margin-inline-start: -4px;
  }

  &:not(:first-child) {
    margin-inline-end: -4px;
  }

  :is([data-size='xs'], [data-size='sm']) > & {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

[data-slot='button-label'] {
  text-align: center;
}

[data-slot='button'][data-size][data-disabled]:not([data-loading]) {
  --_face: var(--ui-color-selected);
  --_text: var(--ui-color-text-disabled);
  --_veil: 0%;
  --_r: 0.5;
  cursor: default;

  &[data-variant='ghost'] {
    --_face: transparent;
  }
}

/* Busy: it stays in the pressed shape until the work is done. */
[data-slot='button'][data-loading] {
  --_r: 0.2;
  --_veil: 0%;
  cursor: progress;

  > :is([data-slot='button-label'], [data-slot='button-icon']) {
    opacity: 0;
  }
}

[data-slot='button-spinner'] {
  color: inherit;
}

@media (forced-colors: active) {
  [data-slot='button'][data-variant='primary']:not([data-disabled]) {
    background: ButtonText;
    color: ButtonFace;
    outline-color: Highlight;
    forced-color-adjust: none;
  }

  [data-slot='button'][data-disabled]:not([data-loading]) {
    border-color: GrayText;
    color: GrayText;
  }
}
```

</details>

<details>
<summary><code>confirm-dialog.css</code></summary>

```css
[data-slot='confirm-dialog-backdrop'] {
  background: var(--ui-color-scrim);
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

[data-slot='confirm-dialog-viewport'] {
  container: pb-confirm-dialog / inline-size;
}

[data-slot='confirm-dialog'] {
  --pb-stone-pad: 24px;

  inline-size: min(440px, 100% - 32px);
  max-block-size: calc(100% - 64px);
  border: 1px solid transparent;
  border-radius: var(--ui-radius-xl);
  background: var(--ui-color-overlay);
  box-shadow: var(--ui-shadow-dialog);
  color: var(--ui-color-text);
  outline: none;
  transition:
    opacity var(--ui-duration-fast) var(--ui-ease-standard),
    transform var(--ui-duration-slow) var(--pb-ease-spring);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }

  &[data-ending-style] {
    transition-duration: var(--ui-duration-fast);
  }
}

@container pb-confirm-dialog (inline-size < 600px) {
  [data-slot='confirm-dialog'],
  [data-slot='confirm-dialog'][data-size] {
    align-self: end;
    inline-size: 100%;
    max-block-size: calc(100% - 32px);
    padding-block-end: env(safe-area-inset-bottom);
    border-end-start-radius: 0;
    border-end-end-radius: 0;

    &:is([data-starting-style], [data-ending-style]) {
      opacity: 1;
      transform: translateY(100%);
    }
  }

  [data-slot='confirm-dialog-footer'] > * {
    flex: 1 1 auto;
  }
}

[data-slot='confirm-dialog'] {
  padding: 24px;

  &[data-tone='danger'] {
    --_stone: var(--ui-color-danger-tint);
    --_mark: var(--ui-color-danger-text);
  }
}

/* The icon stands on a stone: round for a question, a soft square for something that is lost. */
[data-slot='confirm-dialog-icon'] {
  inline-size: 48px;
  block-size: 48px;
  margin-block-end: 16px;
  border-radius: 24px;
  background: var(--_stone, var(--ui-color-accent-tint));
  color: var(--_mark, var(--ui-color-accent-text));

  [data-tone='danger'] > & {
    border-radius: 14px;
  }

  > svg {
    inline-size: 24px;
    block-size: 24px;
  }
}

[data-slot='confirm-dialog-title'] {
  font-size: var(--ui-text-ui-xl);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xl);
  text-wrap-style: balance;
}

[data-slot='confirm-dialog-description'] {
  margin-block-start: 8px;
  color: var(--ui-color-text-secondary);
}

[data-slot='confirm-dialog-body'] {
  margin-block-start: 16px;
  padding: 4px;
}

[data-slot='confirm-dialog-error'] {
  display: flex;
  gap: 8px;
  margin-block-start: 16px;
  padding: 12px 16px;
  border-radius: var(--ui-radius-md);
  background: var(--ui-color-danger-tint);
  color: var(--ui-color-danger-text);
}

[data-slot='confirm-dialog-footer'] {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  margin-block-start: 24px;
}
```

</details>

<details>
<summary><code>design-root.css</code></summary>

```css
:scope:is(:root, [data-slot='design-root'], [data-slot='portal-scope'], [data-slot='app-shell']) {
  /* Springs. A token can only be a cubic Bezier, so these live here. Damping 0.8 goes 1.5% too far, 0.6 goes 9.5%. */
  --pb-ease-spring: linear(0, 0.016 2.5%, 0.069 5.5%, 0.174 9.5%, 0.538 21.3%, 0.687 27%, 0.799 32.5%, 0.885 38.3%, 0.949 44.8%, 0.991 52.5%, 1.013 63.2%, 1.006 94.3%, 1);
  --pb-ease-pop: linear(0, 0.013 1.8%, 0.063 4%, 0.159 6.8%, 0.349 11%, 0.639 17.3%, 0.796 21.3%, 0.912 25%, 0.997 28.7%, 1.055 32.8%, 1.088 37.3%, 1.093 43%, 1.007 66.8%, 0.991 80.5%, 1);

  /* Hover and press: a layer of the text colour of the control itself. A finger does not hover: after a tap `:hover`
   * stays on until the next tap. */
  --pb-veil-hover: 8%;
  --pb-veil-active: 12%;

  @media (pointer: coarse) {
    --pb-veil-hover: 0%;
  }

  color: var(--ui-color-text);
  font-family: var(--ui-font-ui);
  font-size: var(--ui-text-ui-md);
  font-style: normal;
  font-weight: var(--ui-weight-regular);
  font-variant: normal;
  font-synthesis: weight style small-caps;
  line-height: var(--ui-leading-ui-md);
  letter-spacing: normal;
  text-align: start;
  text-transform: none;
  accent-color: var(--ui-color-accent);
  caret-color: auto;
  cursor: auto;
  scrollbar-color: var(--ui-color-border-control) transparent;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

:scope:root,
:scope[data-slot='design-root'][data-painted] {
  background: var(--ui-color-canvas);
}

/* A selection is a tint here, also with a local accent. */
:scope:not([data-accent='default'], :root) {
  --ui-color-selection-focused: var(--ui-color-accent-tint);
  --ui-color-on-selection-focused: var(--ui-color-accent-text);
}

::selection {
  background: var(--ui-color-text-selection);
}
```

</details>

<details>
<summary><code>dialog.css</code></summary>

```css
[data-slot='dialog-backdrop'] {
  background: var(--ui-color-scrim);
  transition: opacity var(--ui-duration-base) var(--ui-ease-standard);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
  }
}

[data-slot='dialog-viewport'] {
  container: pb-dialog / inline-size;
}

[data-slot='dialog'] {
  --pb-stone-pad: 24px;

  inline-size: min(560px, 100% - 32px);
  max-block-size: calc(100% - 64px);
  border: 1px solid transparent;
  border-radius: var(--ui-radius-xl);
  background: var(--ui-color-overlay);
  box-shadow: var(--ui-shadow-dialog);
  color: var(--ui-color-text);
  outline: none;
  transition:
    opacity var(--ui-duration-fast) var(--ui-ease-standard),
    transform var(--ui-duration-slow) var(--pb-ease-spring);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    transform: translateY(16px) scale(0.96);
  }

  &[data-ending-style] {
    transition-duration: var(--ui-duration-fast);
  }
}

@container pb-dialog (inline-size < 600px) {
  [data-slot='dialog'],
  [data-slot='dialog'][data-size] {
    align-self: end;
    inline-size: 100%;
    max-block-size: calc(100% - 32px);
    padding-block-end: env(safe-area-inset-bottom);
    border-end-start-radius: 0;
    border-end-end-radius: 0;

    &:is([data-starting-style], [data-ending-style]) {
      opacity: 1;
      transform: translateY(100%);
    }
  }

  [data-slot='dialog-footer'] > * {
    flex: 1 1 auto;
  }
}

[data-slot='dialog'][data-size='sm'] {
  inline-size: min(400px, 100% - 32px);
}

[data-slot='dialog'][data-size='lg'] {
  inline-size: min(800px, 100% - 32px);
}

[data-slot='dialog'] > [data-slot='icon-button']:last-child {
  position: absolute;
  inset-block-start: 20px;
  inset-inline-end: 20px;
}

[data-slot='dialog-header'] {
  display: grid;
  flex: none;
  gap: 4px;
  padding: 24px 72px 16px 24px;

  &:dir(rtl) {
    padding-inline: 24px 72px;
  }
}

[data-slot='dialog-title'] {
  font-size: var(--ui-text-ui-xl);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xl);
}

[data-slot='dialog-description'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='dialog-body'] {
  padding: 4px 24px 8px;
}

[data-slot='dialog-footer'] {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  padding: 16px 24px 24px;
}
```

</details>

<details>
<summary><code>field.css</code></summary>

```css
[data-slot='field'] {
  display: grid;
  gap: 8px;
  align-content: start;

  &[data-orientation='horizontal'] {
    grid-template-columns: minmax(88px, 2fr) minmax(0, 3fr);
    column-gap: 12px;
    align-items: center;

    > :is([data-slot='field-description'], [data-slot='field-error']) {
      grid-column: 2;
    }
  }

  &[data-appearance='cell'],
  &[data-appearance='chip'] {
    gap: 2px;
  }

  [data-density='compact'] & {
    row-gap: 4px;
  }
}

[data-slot='field-label'] {
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-md);

  [data-slot='field'][data-disabled] > & {
    color: var(--ui-color-text-disabled);
  }
}

[data-slot='field-required'] {
  margin-inline-start: 4px;
  color: var(--ui-color-danger-text);
}

/* Inside a Field a control is a stone of its own: taller than the same control in a bar. */
[data-slot='field-control'] {
  --pb-control-box-xs: var(--pb-field-xs);
  --pb-control-box-sm: var(--pb-field-sm);
  --pb-control-box-md: var(--pb-field-md);
  --pb-control-box-lg: var(--pb-field-lg);
}

[data-slot='field-description'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='field-error'] {
  display: flex;
  gap: 6px;
  align-items: flex-start;
  color: var(--ui-color-danger-text);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--ui-weight-medium);
  line-height: var(--ui-leading-ui-sm);

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-leading-ui-sm);
  }

  [data-slot='field'][data-invalid] > & {
    animation: pb-settle var(--ui-duration-base) var(--ui-ease-emphasized);
  }
}

[data-slot='field-error-text'] {
  min-inline-size: 0;
}

@keyframes pb-settle {
  from {
    translate: 0 -4px;
    opacity: 0;
  }
}
```

</details>

<details>
<summary><code>form-section.css</code></summary>

```css
/* A stack of stones: every field is its own tinted area, 2 px from the next one. */
[data-slot='form-section'] {
  display: flex;
  flex-direction: column;
  gap: var(--pb-gap);

  > *,
  > [data-slot='form-section-body'] > * {
    border-radius: var(--pb-radius-inner);
  }

  > :first-child {
    border-start-start-radius: var(--ui-radius-lg);
    border-start-end-radius: var(--ui-radius-lg);
  }

  > [data-slot='form-section-footer'],
  > [data-slot='form-section-body']:last-child > :last-child {
    border-end-start-radius: var(--ui-radius-lg);
    border-end-end-radius: var(--ui-radius-lg);
  }
}

[data-slot='form-section-header'],
[data-slot='form-section-footer'],
[data-slot='form-section-body'] > * {
  padding: var(--pb-stone-pad);
  background: var(--ui-color-surface);
}

[data-slot='form-section-title'] {
  font-size: var(--ui-text-ui-lg);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-lg);
}

[data-slot='form-section-description'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='form-section-body'] {
  display: flex;
  flex-direction: column;
  gap: var(--pb-gap);
}

[data-slot='form-section-footer'] {
  padding-block: calc(var(--pb-stone-pad) * 0.8);
}

@media (prefers-contrast: more) {
  [data-slot='form-section-header'],
  [data-slot='form-section-footer'],
  [data-slot='form-section-body'] > * {
    box-shadow: inset 0 0 0 1px var(--ui-color-border);
  }
}

@media (forced-colors: active) {
  [data-slot='form-section'] {
    outline: 1px solid CanvasText;
  }
}
```

</details>

<details>
<summary><code>icon-button.css</code></summary>

```css
[data-slot='icon-button'] {
  /* 5-3-2: half the height at rest, 0.3 of it when on, 0.2 while pressed. A radius of 9999 px cannot animate. */
  --_h: var(--ui-control-md);
  --_r: 0.5;
  --_face: var(--pb-tonal);
  --_text: var(--pb-on-tonal);
  --_veil: 0%;
  --_over: var(--_text);

  inline-size: var(--_h);
  block-size: var(--_h);
  border: 1px solid transparent;
  border-radius: calc(var(--_h) * var(--_r));
  background: color-mix(in srgb, var(--_over) var(--_veil), var(--_face)) border-box;
  color: var(--_text);
  cursor: pointer;
  user-select: none;
  /* Release: slow and round. Press: fast, see :active. */
  transition:
    border-radius var(--ui-duration-base) var(--ui-ease-emphasized),
    background-color var(--ui-duration-fast) var(--ui-ease-standard);

  &:is(:hover, [data-look='hover']) {
    --_veil: var(--pb-veil-hover);
  }

  &:is(:active, [data-look='active']) {
    --_veil: var(--pb-veil-active);
    --_r: 0.2;
    transition-duration: var(--ui-duration-fast), 0s;
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 2px;
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }
}

[data-slot='icon-button'][data-variant='primary'] {
  --_face: var(--ui-color-accent);
  --_text: var(--ui-color-on-accent);

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-accent-hover);
    --_veil: 0%;
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-accent-active);
    --_veil: 0%;
  }

  &[data-tone='danger'] {
    --_face: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);
    /* Darker in light and lighter in dark, as the green one. */
    --_over: var(--ui-color-text);

    &:is(:hover, [data-look='hover']) {
      --_veil: var(--pb-veil-hover);
    }

    &:is(:active, [data-look='active']) {
      --_veil: var(--pb-veil-active);
    }
  }
}

[data-slot='icon-button'][data-variant='ghost'] {
  --_face: transparent;

  --_text: var(--ui-color-text-secondary);

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }
}

[data-slot='icon-button'][data-variant='secondary'] {
  --_face: var(--pb-tonal);
}

[data-slot='icon-button'][data-size='xs'] {
  --_h: var(--ui-control-xs);
}

[data-slot='icon-button'][data-size='sm'] {
  --_h: var(--ui-control-sm);
}

[data-slot='icon-button'][data-size='lg'] {
  --_h: var(--ui-control-lg);
}

/* Small to the eye, large enough for the pointer. */
[data-slot='icon-button']::after {
  position: absolute;
  inset: min(0px, calc((var(--_h) - var(--ui-target-size)) / 2 - 1px));
  content: '';
}

[data-slot='icon-button'] {
  position: relative;
}

[data-slot='icon-button-icon'] {
  :is([data-size='xs'], [data-size='sm']) > & {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }
}

/* On: another shape and another tone. The shape alone would be too little, and so would the tone. */
[data-slot='icon-button'][data-pressed][data-tone] {
  --_face: var(--pb-tonal-on);
  --_text: var(--pb-on-tonal-on);
  --_r: 0.3;

  &[data-tone='danger'] {
    --_face: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);
  }

  &:is(:active, [data-look='active']) {
    --_r: 0.2;
  }
}

[data-slot='icon-button'][data-size][data-disabled]:not([data-loading]) {
  --_face: var(--ui-color-selected);
  --_text: var(--ui-color-text-disabled);
  --_veil: 0%;
  --_r: 0.5;
  cursor: default;

  &[data-variant='ghost'] {
    --_face: transparent;
  }
}

[data-slot='icon-button'][data-loading] {
  --_r: 0.2;
  cursor: progress;
}

@media (forced-colors: active) {
  [data-slot='icon-button'][data-pressed]:not([data-disabled]) {
    background: Highlight;
    color: HighlightText;
    outline-color: CanvasText;
    forced-color-adjust: none;
  }

  [data-slot='icon-button'][data-disabled]:not([data-loading]) {
    color: GrayText;
  }
}
```

</details>

<details>
<summary><code>menu.css</code></summary>

```css
[data-slot='menu-positioner'] {
  outline: none;
}

[data-slot='menu'] {
  min-inline-size: 200px;
  padding: 3px;
  border: 1px solid transparent;
  border-radius: var(--ui-radius-lg);
  background: var(--ui-color-overlay);
  box-shadow: var(--ui-shadow-overlay);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  outline: none;
  scrollbar-width: thin;
  transform-origin: var(--transform-origin);
  transition:
    opacity var(--ui-duration-fast) var(--ui-ease-standard),
    scale var(--ui-duration-base) var(--pb-ease-spring);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: 0.96 0.9;
  }
}

/* The same rows as in the choice list: inset 4, so the corner is the corner of the menu minus 4. */
[data-slot='menu-item'] {
  gap: 12px;
  min-block-size: max(var(--ui-control-md), var(--ui-target-size));
  padding: 4px 12px;
  border-radius: calc(var(--ui-radius-lg) - 4px);
  outline: none;
  cursor: pointer;
  user-select: none;

  &[data-tone='danger'] {
    color: var(--ui-color-danger-text);
  }

  &[data-highlighted] {
    background: var(--ui-color-active);
  }

  &[data-disabled] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: default;
  }
}

[data-slot='menu-item-icon'] {
  color: var(--ui-color-text-secondary);

  :is([data-disabled], [data-tone='danger']) > & {
    color: inherit;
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

[data-slot='menu-item-label'] {
  padding-inline-end: 16px;
}

[data-slot='menu-item-shortcut'] {
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  line-height: var(--ui-leading-ui-sm);

  [data-disabled] > & {
    color: inherit;
  }
}

/* The 2 px gap between two stones, over the full width. */
[data-slot='menu-separator'] {
  block-size: var(--pb-gap);
  margin: 4px -3px;
  background: var(--ui-color-canvas);
}

[data-slot='menu-group'] + [data-slot='menu-group'] {
  margin-block-start: 4px;
}

[data-slot='menu-group-label'] {
  padding: 8px 12px 4px;
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-xs);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xs);
}

@media (forced-colors: active) {
  [data-slot='menu-separator'] {
    background: CanvasText;
  }

  [data-slot='menu-item'][data-highlighted] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    > * {
      color: inherit;
    }
  }

  [data-slot='menu-item'][data-disabled] {
    color: GrayText;
  }
}
```

</details>

<details>
<summary><code>select.css</code></summary>

```css
[data-slot='select-trigger'] {
  --_h: var(--pb-control-box-md, var(--ui-control-md));
  --_r: min(var(--ui-radius-md), calc(var(--_h) * 0.3));
  --_edge: var(--ui-color-border-control);
  --_line: 1px;
  --_inset: calc(var(--_h) * 0.28);
  --_face: var(--ui-color-raised);

  position: relative;
  isolation: isolate;
  block-size: var(--_h);
  border: 1px solid var(--_edge);
  border-radius: var(--_r);
  background: color-mix(in srgb, var(--ui-color-text) var(--_veil, 0%), var(--_face)) border-box;
  box-shadow: inset 0 0 0 calc(var(--_line) - 1px) var(--_edge);
  color: var(--ui-color-text);
  font-size: var(--pb-field-text);
  line-height: var(--ui-leading-ui-lg);
  transition:
    border-radius var(--ui-duration-base) var(--ui-ease-emphasized),
    background-color var(--ui-duration-fast) var(--ui-ease-standard);

  /* Small to the eye, large enough for a finger. Below the text, so that a press still goes to it. */
  &:not([data-appearance='cell'])::after {
    position: absolute;
    z-index: -1;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 2px;
  }
}

[data-slot='select-trigger'][data-size='xs'] {
  --_h: var(--pb-control-box-xs, var(--ui-control-xs));

  gap: 4px;
}

[data-slot='select-trigger'][data-size='sm'] {
  --_h: var(--pb-control-box-sm, var(--ui-control-sm));

  gap: 6px;
}

[data-slot='select-trigger'][data-size='lg'] {
  --_h: var(--pb-control-box-lg, var(--ui-control-lg));
}

@media (pointer: fine) {
  [data-slot='select-trigger'][data-size='xs'] {
    font-size: var(--ui-text-ui-xs);
    line-height: var(--ui-leading-ui-xs);
  }

  [data-slot='select-trigger'][data-size='sm'] {
    font-size: var(--ui-text-ui-md);
    line-height: var(--ui-leading-ui-md);
  }
}

[data-slot='select-trigger'][data-appearance='cell'] {
  --_face: transparent;
  --_edge: transparent;
  --_h: 100%;
  --_r: var(--pb-radius-inner);
  --_inset: var(--pb-cell-pad);

  min-block-size: var(--ui-row-xs);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);

  &:is(:focus-visible, [data-look='focus']) {
    outline-offset: -3px;
  }
}

[data-slot='select-trigger'][data-appearance='chip'] {
  --_h: var(--ui-control-sm);
  --_r: calc(var(--_h) * 0.5);
  --_inset: 12px;

  inline-size: auto;
  max-inline-size: 100%;
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--ui-weight-medium);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='select-trigger'][data-readonly] {
  --_face: transparent;
  --_edge: var(--ui-color-border);
}

[data-slot='select-trigger'][data-disabled] {
  --_face: var(--ui-color-selected);
  --_edge: transparent;
  color: var(--ui-color-text-disabled);
  cursor: default;

  > * {
    color: inherit;
  }
}

/* Wrong: a thicker edge as well as another colour, and the words below it. */
[data-slot='select-trigger'][data-invalid] {
  --_edge: var(--ui-color-danger);
  --_line: 2px;
}

@media (forced-colors: active) {
  [data-slot='select-trigger'][data-invalid] {
    border-width: 3px;
  }

  [data-slot='select-trigger'][data-disabled] {
    border-color: GrayText;
    color: GrayText;
  }
}

[data-slot='select-trigger'] {
  gap: 8px;
  padding-inline: var(--_inset) calc(var(--_inset) - 4px);
  cursor: pointer;
  user-select: none;

  &:is(:hover, [data-look='hover']) {
    --_veil: var(--pb-veil-hover);
  }

  &:is(:active, [data-look='active']) {
    --_veil: var(--pb-veil-active);
    --_r: calc(var(--_h) * 0.15);
    transition-duration: var(--ui-duration-fast), 0s;
  }

  /* Open: the box becomes a pill, as long as its list hangs on it. */
  &[data-popup-open] {
    --_r: calc(var(--_h) * 0.5);
    --_edge: var(--ui-color-accent);
    --_line: 2px;
  }

  &[data-disabled],
  &[data-readonly] {
    --_veil: 0%;
  }
}

[data-slot='select-value'] {
  text-align: start;

  [data-placeholder] > & {
    color: var(--ui-color-text-placeholder);
  }
}

[data-slot='select-icon'] {
  color: var(--ui-color-text-secondary);

  [data-readonly] > & {
    visibility: hidden;
  }
}

[data-slot='select-positioner'] {
  outline: none;
}

[data-slot='select-popup'] {
  min-inline-size: var(--anchor-width);
  border: 1px solid transparent;
  border-radius: var(--ui-radius-lg);
  background: var(--ui-color-overlay);
  box-shadow: var(--ui-shadow-overlay);
  color: var(--ui-color-text);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);
  outline: none;
  transform-origin: var(--transform-origin);
  transition:
    opacity var(--ui-duration-fast) var(--ui-ease-standard),
    scale var(--ui-duration-base) var(--pb-ease-spring);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: 0.96 0.9;
  }
}

/* Inset 4, so the corner of a row is the corner of the list minus 4. */
[data-slot='select-list'] {
  max-block-size: min(400px, var(--available-height));
  padding: 3px;
  border-radius: inherit;
  outline: none;
  scroll-padding-block: 28px;
  scrollbar-width: thin;
}

[data-slot='select-group'] {
  + :is([data-slot='select-group'], [data-slot='select-item']),
  [data-slot='select-item'] + & {
    /* The 2 px gap between two stones, over the full width. */
    margin-block-start: 4px;
    box-shadow: 0 -3px 0 -1px var(--ui-color-canvas);
    padding-block-start: 4px;
  }
}

[data-slot='select-group-label'] {
  padding: 8px 12px 4px;
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-xs);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xs);
}

[data-slot='select-item'] {
  --_h: var(--ui-control-md);

  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--ui-icon-md);
  column-gap: 12px;
  align-content: center;
  align-items: center;
  min-block-size: max(var(--_h), var(--ui-target-size));
  padding: 4px 12px;
  border-radius: calc(var(--ui-radius-lg) - 4px);
  outline: none;
  cursor: default;
  user-select: none;

  &[data-highlighted] {
    background: var(--ui-color-active);
  }

  &[data-selected] {
    border-radius: calc(var(--_h) * 0.5);
    background: var(--ui-color-selection-focused);
    color: var(--ui-color-on-selection-focused);
    font-weight: var(--ui-weight-strong);

    &[data-highlighted] {
      outline: 2px solid var(--ui-color-focus);
      outline-offset: -2px;
    }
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

  :is([data-selected], [data-disabled]) > & {
    color: inherit;
  }
}

[data-slot='select-scroll-arrow'] {
  block-size: 24px;
  border-radius: inherit;
  background: var(--ui-color-overlay);
  color: var(--ui-color-text-secondary);
}

@media (prefers-contrast: more) {
  [data-slot='select-item'][data-selected] {
    box-shadow: inset 0 0 0 2px currentcolor;
  }
}

@media (forced-colors: active) {
  [data-slot='select-item']:is([data-highlighted], [data-selected]) {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    &[data-highlighted] {
      outline-color: CanvasText;
    }
  }

  [data-slot='select-item'][data-disabled] {
    color: GrayText;
  }
}
```

</details>

<details>
<summary><code>sidebar.css</code></summary>

```css
[data-slot='sidebar'] {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 8px 12px 12px;

  [data-density='compact'] & {
    gap: 12px;
    padding-inline: 8px;
  }
}

[data-slot='sidebar-section'] {
  min-inline-size: 0;
}

[data-slot='sidebar-section-label'] {
  min-block-size: 28px;
  padding-inline: 16px 8px;
  color: var(--ui-color-text-secondary);
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='sidebar-section-toggle'] {
  inline-size: max(28px, var(--ui-target-size));
  block-size: max(28px, var(--ui-target-size));
  border-radius: 14px;
  cursor: pointer;
  transition: border-radius var(--ui-duration-base) var(--ui-ease-emphasized);

  > [data-slot='icon'] {
    transition: rotate var(--ui-duration-base) var(--pb-ease-spring);
  }

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    border-radius: 6px;
    background: var(--ui-color-active);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: -2px;
  }
}

[data-slot='sidebar-list'] {
  display: flex;
  flex-direction: column;
  gap: var(--pb-gap);
}

[data-slot='sidebar-item'] {
  --_h: var(--pb-nav-row);

  gap: 12px;
  min-block-size: var(--_h);
  padding-inline: 16px;
  border: 1px solid transparent;
  border-radius: var(--ui-radius-md);
  color: var(--ui-color-text);
  cursor: pointer;
  user-select: none;
  transition: border-radius var(--ui-duration-base) var(--ui-ease-emphasized);

  [data-density='compact'] & {
    gap: 8px;
    padding-inline: 12px;
  }

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    border-radius: calc(var(--_h) * 0.2);
    background: var(--ui-color-active);
    transition-duration: var(--ui-duration-fast);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: -3px;
  }

  /* Tint, shape, weight and a filled icon: four signs, because the tint alone has only 1.2:1. */
  &[data-selected] {
    border-radius: calc(var(--_h) * 0.5);
    background: var(--pb-lime);
    color: var(--pb-on-lime);
    font-weight: var(--ui-weight-strong);
  }

  &[data-disabled] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: default;
  }
}

[data-slot='sidebar-item-icon'] {
  color: var(--ui-color-text-secondary);

  :is([data-selected], [data-disabled]) > & {
    color: inherit;
  }

  /* An app icon is a drawing with lines: a filled one is not ours to make, so it gets heavier. */
  [data-selected] > & > svg[stroke] {
    stroke-width: 2.5;
  }
}

[data-slot='sidebar-item-label'] {
  text-align: start;
}

[data-slot='sidebar-item-badge'] {
  padding: 2px 8px;
  border-radius: 10px;
  background: var(--ui-color-active);
  font-size: var(--ui-text-ui-xs);
  font-variant-numeric: tabular-nums;
  font-weight: var(--ui-weight-strong);
  line-height: var(--ui-leading-ui-xs);

  [data-selected] > & {
    background: var(--pb-on-lime);
    color: var(--pb-lime);
  }

  /* A status keeps its own tint, also in the item that is open. */
  [data-tone='warning'] > & {
    background: var(--ui-color-warning-tint);
    color: var(--ui-color-warning-text);
  }

  [data-tone='danger'] > & {
    background: var(--ui-color-danger-tint);
    color: var(--ui-color-danger-text);
  }
}

/* Cancelled: struck through and still easy to read. */
[data-slot='sidebar-item'][data-struck] s {
  color: var(--ui-color-text-secondary);
  text-decoration-thickness: 1px;

  :is([data-selected], [data-disabled]) & {
    color: inherit;
  }
}

/* Closed: a pill of 56 by 32 around each icon. */
[data-slot='sidebar'][data-rail] {
  padding-inline: 8px;

  [data-slot='sidebar-section-label'] {
    min-block-size: 0;
    block-size: 0;
    overflow: hidden;
  }

  [data-slot='sidebar-item'] {
    padding-inline: 0;
  }

  [data-slot='sidebar-section'] + [data-slot='sidebar-section'] {
    padding-block-start: 12px;
    box-shadow: 0 -2px 0 -1px var(--ui-color-border);
  }
}

@media (prefers-contrast: more) {
  [data-slot='sidebar-item'][data-selected] {
    box-shadow: inset 0 0 0 2px currentcolor;
  }
}

@media (forced-colors: active) {
  [data-slot='sidebar-item'][data-selected] {
    background: Highlight;
    color: HighlightText;
    outline-color: CanvasText;
    forced-color-adjust: none;

    > [data-slot='sidebar-item-badge'] {
      background: HighlightText;
      color: Highlight;
    }
  }

  [data-slot='sidebar-item'][data-disabled] {
    color: GrayText;
  }
}
```

</details>

<details>
<summary><code>text-field.css</code></summary>

```css
[data-slot='text-field'] {
  --_h: var(--pb-control-box-md, var(--ui-control-md));
  --_r: min(var(--ui-radius-md), calc(var(--_h) * 0.3));
  --_edge: var(--ui-color-border-control);
  --_line: 1px;
  --_inset: calc(var(--_h) * 0.28);
  --_face: var(--ui-color-raised);

  position: relative;
  isolation: isolate;
  block-size: var(--_h);
  border: 1px solid var(--_edge);
  border-radius: var(--_r);
  background: color-mix(in srgb, var(--ui-color-text) var(--_veil, 0%), var(--_face)) border-box;
  box-shadow: inset 0 0 0 calc(var(--_line) - 1px) var(--_edge);
  color: var(--ui-color-text);
  font-size: var(--pb-field-text);
  line-height: var(--ui-leading-ui-lg);
  transition:
    border-radius var(--ui-duration-base) var(--ui-ease-emphasized),
    background-color var(--ui-duration-fast) var(--ui-ease-standard);

  /* Small to the eye, large enough for a finger. Below the text, so that a press still goes to it. */
  &:not([data-appearance='cell'])::after {
    position: absolute;
    z-index: -1;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }

  &:is(:focus-within, [data-look='focus']) {
    outline: 3px solid var(--ui-color-focus);
    outline-offset: 2px;
  }
}

[data-slot='text-field'][data-size='xs'] {
  --_h: var(--pb-control-box-xs, var(--ui-control-xs));

  gap: 4px;
}

[data-slot='text-field'][data-size='sm'] {
  --_h: var(--pb-control-box-sm, var(--ui-control-sm));

  gap: 6px;
}

[data-slot='text-field'][data-size='lg'] {
  --_h: var(--pb-control-box-lg, var(--ui-control-lg));
}

@media (pointer: fine) {
  [data-slot='text-field'][data-size='xs'] {
    font-size: var(--ui-text-ui-xs);
    line-height: var(--ui-leading-ui-xs);
  }

  [data-slot='text-field'][data-size='sm'] {
    font-size: var(--ui-text-ui-md);
    line-height: var(--ui-leading-ui-md);
  }
}

[data-slot='text-field'][data-appearance='cell'] {
  --_face: transparent;
  --_edge: transparent;
  --_h: 100%;
  --_r: var(--pb-radius-inner);
  --_inset: var(--pb-cell-pad);

  min-block-size: var(--ui-row-xs);
  font-size: var(--ui-text-ui-md);
  line-height: var(--ui-leading-ui-md);

  &:is(:focus-within, [data-look='focus']) {
    outline-offset: -3px;
  }
}

[data-slot='text-field'][data-appearance='chip'] {
  --_h: var(--ui-control-sm);
  --_r: calc(var(--_h) * 0.5);
  --_inset: 12px;

  inline-size: auto;
  max-inline-size: 100%;
  font-size: var(--ui-text-ui-sm);
  font-weight: var(--ui-weight-medium);
  line-height: var(--ui-leading-ui-sm);
}

[data-slot='text-field'][data-readonly] {
  --_face: transparent;
  --_edge: var(--ui-color-border);
}

[data-slot='text-field'][data-disabled] {
  --_face: var(--ui-color-selected);
  --_edge: transparent;
  color: var(--ui-color-text-disabled);
  cursor: default;

  > * {
    color: inherit;
  }
}

/* Wrong: a thicker edge as well as another colour, and the words below it. */
[data-slot='text-field'][data-invalid] {
  --_edge: var(--ui-color-danger);
  --_line: 2px;
}

@media (forced-colors: active) {
  [data-slot='text-field'][data-invalid] {
    border-width: 3px;
  }

  [data-slot='text-field'][data-disabled] {
    border-color: GrayText;
    color: GrayText;
  }
}

[data-slot='text-field'] {
  cursor: text;
}

[data-slot='text-field-input'] {
  block-size: 100%;
  padding-inline: var(--_inset);
  outline: none;

  /* `ui` paints the placeholder with this token. Firefox does not paint a `::placeholder` rule of a design. */
  :is([data-disabled] > &, &[data-disabled]) {
    --ui-color-text-placeholder: currentcolor;
  }
}

:is([data-slot='text-field-prefix'], [data-slot='text-field-suffix']) {
  color: var(--ui-color-text-secondary);
  white-space: nowrap;
}

[data-slot='text-field-prefix'] {
  padding-inline-start: var(--_inset);

  + [data-slot='text-field-input'] {
    padding-inline-start: 8px;
  }
}

[data-slot='text-field-suffix'] {
  padding-inline-end: var(--_inset);
}

[data-slot='text-field-clear'] {
  position: relative;
  inline-size: 24px;
  block-size: 24px;
  margin-inline-end: calc((var(--_h) - 24px) / 2);
  border-radius: 12px;
  color: var(--ui-color-text-secondary);
  cursor: pointer;

  > [data-slot='icon'] {
    inline-size: var(--ui-icon-sm);
    block-size: var(--ui-icon-sm);
  }

  &::after {
    position: absolute;
    inset: calc((24px - var(--ui-target-size)) / 2);
    content: '';
  }

  &:hover {
    background: var(--ui-color-hover);
    color: var(--ui-color-text);
  }
}

/* Searching is the one field that is a pill: you leave it again at once. */
[data-slot='text-field'][data-kind='search'] {
  --_h: var(--ui-control-md);
  --_r: calc(var(--_h) * 0.5);
  --_inset: calc(var(--_h) * 0.33);
  --_face: var(--ui-color-surface);

  &[data-size='xs'] {
    --_h: var(--ui-control-xs);
  }

  &[data-size='sm'] {
    --_h: var(--ui-control-sm);
  }

  &[data-size='lg'] {
    --_h: var(--ui-control-lg);
  }
}

[data-slot='text-field'][data-appearance='chip'] > [data-slot='text-field-input'] {
  field-sizing: content;
  min-inline-size: 6ch;
  max-inline-size: 28ch;
}
```

</details>

<details>
<summary><code>text.css</code></summary>

```css
[data-slot='text'] {
  color: var(--ui-color-text);
  overflow-wrap: break-word;

  &[data-variant='caption'] {
    font-size: var(--ui-text-ui-xs);
    line-height: var(--ui-leading-ui-xs);
  }

  &[data-variant='label'] {
    font-weight: var(--ui-weight-strong);
  }

  &[data-variant='heading'] {
    font-size: var(--ui-text-ui-lg);
    font-weight: var(--ui-weight-strong);
    line-height: var(--ui-leading-ui-lg);
    text-wrap-style: balance;
  }

  &[data-variant='title'] {
    font-size: var(--ui-text-ui-2xl);
    font-weight: var(--ui-weight-strong);
    line-height: var(--ui-leading-ui-2xl);
    letter-spacing: -0.011em;
    text-wrap-style: balance;
  }

  &[data-variant='code'] {
    inline-size: fit-content;
    padding: 2px 6px;
    border-radius: var(--ui-radius-sm);
    background: var(--ui-color-sunken);
    font-family: var(--ui-font-mono);
    font-size: 0.9em;
  }

  &[data-variant='reading'] {
    max-inline-size: 66ch;
    font-family: var(--ui-font-reading);
    font-size: var(--ui-text-reading-md);
    line-height: var(--ui-leading-reading-md);
    text-wrap-style: pretty;
  }

  &[data-tone='secondary'] {
    color: var(--ui-color-text-secondary);
  }

  &[data-tone='accent'] {
    color: var(--ui-color-accent-text);
  }

  &[data-tone='success'] {
    color: var(--ui-color-success-text);
  }

  &[data-tone='warning'] {
    color: var(--ui-color-warning-text);
  }

  &[data-tone='danger'] {
    color: var(--ui-color-danger-text);
  }
}
```

</details>

<details>
<summary><code>toolbar.css</code></summary>

```css
[data-slot='toolbar'] {
  gap: var(--pb-gap);
}

[data-slot='toolbar-group'] {
  gap: var(--pb-gap);
}

/* No line: a wider gap. It starts a new block. */
[data-slot='toolbar-separator'] {
  inline-size: 10px;
  block-size: 1px;
}

/* Neighbours are one block of stones: round outside, 4 px where they meet. The one you press gets smaller corners. The main
 * action never joins, and what has no room (`data-overflow`) is in the page but not on the screen. */
[data-slot='toolbar'][data-display='label']
  :is([data-slot='button'], [data-slot='icon-button']):not([data-variant='primary']):not(:active, [data-look='active'], [data-pressed]) {
  &:has(+ :is([data-slot='button'], [data-slot='icon-button']):not([data-variant='primary'], [data-overflow])) {
    border-start-end-radius: var(--pb-radius-inner);
    border-end-end-radius: var(--pb-radius-inner);
  }

  :is([data-slot='button'], [data-slot='icon-button']):not([data-variant='primary'], [data-overflow]) + & {
    border-start-start-radius: var(--pb-radius-inner);
    border-end-start-radius: var(--pb-radius-inner);
  }

  /* Between the last stone and "More" stand only hidden ones. */
  &:has(+ [data-overflow]):has(~ [data-overflow-menu]:not([data-overflow])):not(
      :has(~ [data-variant='primary']:not([data-overflow]))
    ) {
    border-start-end-radius: var(--pb-radius-inner);
    border-end-end-radius: var(--pb-radius-inner);
  }

  :is([data-slot='button'], [data-slot='icon-button']):not([data-variant='primary'], [data-overflow])
    ~ [data-overflow]
    + &[data-overflow-menu] {
    border-start-start-radius: var(--pb-radius-inner);
    border-end-start-radius: var(--pb-radius-inner);
  }
}

/* On, with its name: it lets go of the block and has its own shape and tone. */
[data-slot='toolbar'] [data-slot='button'][data-pressed]:not([data-disabled]) {
  --_face: var(--pb-tonal-on);
  --_text: var(--pb-on-tonal-on);

  &:not(:active, [data-look='active']) {
    --_r: 0.3;
  }
}

[data-slot='toolbar'][data-display='icon'] {
  gap: 4px;
}

/* A pill between circles needs a little more air. */
[data-slot='toolbar'][data-display='primaryLabel'] {
  gap: 8px;
}

/* The main action never joins: not with the stone before it, and not with "More". */
[data-slot='toolbar'][data-display='label'] > :is([data-slot='button'], [data-slot='icon-button']) + [data-variant='primary'] {
  margin-inline-start: 8px;
}

[data-slot='toolbar'][data-display='label'] > [data-variant='primary']:not([data-overflow]) ~ [data-overflow-menu] {
  margin-inline-start: 8px;
}

@media (forced-colors: active) {
  [data-slot='toolbar-separator'] {
    inline-size: 1px;
    block-size: 24px;
    margin-inline: 5px;
    background: CanvasText;
  }

  [data-slot='toolbar'] [data-slot='button'][data-pressed]:not([data-disabled]) {
    background: Highlight;
    color: HighlightText;
    outline-color: CanvasText;
    forced-color-adjust: none;
  }
}
```

</details>

<details>
<summary><code>tooltip.css</code></summary>

```css
[data-slot='tooltip-positioner'] {
  outline: none;
}

/* Dark on light and light on dark, so that it is never taken for a menu. */
[data-slot='tooltip'] {
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: var(--ui-color-text);
  color: var(--ui-color-canvas);
  font-size: var(--ui-text-ui-xs);
  font-weight: var(--ui-weight-medium);
  line-height: var(--ui-leading-ui-xs);
  transform-origin: var(--transform-origin);
  transition:
    opacity var(--ui-duration-fast) var(--ui-ease-standard),
    scale var(--ui-duration-base) var(--pb-ease-spring);

  &:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    scale: 0.9;
  }

  &[data-instant] {
    transition: none;
  }
}

[data-slot='tooltip-shortcut'] {
  margin-inline-start: 8px;
  font-variant-numeric: tabular-nums;
}
```

</details>
