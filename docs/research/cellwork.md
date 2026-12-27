# Cellwork: build spec

Date 2026-12-26. Follows owner decisions 4, 6 and 9, and the brief in [more-designs.md](more-designs.md#34-cellwork). Inspired by text terminals: the genre, not one product.

Pictures: `.shots/idea-cellwork-controls-{light,dark}.png`, `-phone-{light,dark}.png`, `-dense-{light,dark}.png`. The look that the owner chose is `.shots/idea-cellwork-{light,dark}.png`.

How sure we are: the CSS of appendix A dresses the **real components** of `packages/ui`. On 2026-12-26 this file was repaired: tables, code and CSS were taken out of it by script and built as the package `design-cellwork` in a copy of the repo. At commit `e550aa5` its own checks say `styles all 115 slots of 20 components, with every variant and state` and `contrast cellwork: 2530 pairs`. A second copy has the contract changes A1 to A9 as they were in the repo later that day, not yet committed ([ADR 2](../adr/0002-the-frame-of-an-app-in-six-designs.md)). There it says 117 slots and 5060 pairs, and the build, the types and the browser tests of the repo pass for this design in Chromium and WebKit. Of the other tests **three fail, because this design has no movement at all** (part 13, row 12), and one because it holds a list with the names of two designs (`check-source.test.ts`). The tests of the grid in part 1 are older and were not run again. Only the parts marked *new* are drawings. The pictures are older than the repair.

## 0. Decisions

1. Name **Cellwork**. `data-design="cellwork"`, private tokens `--cw-*`, package `@helico-tech/design-cellwork`.
2. **Two cells, no more.** The work cell is 8 x 20 px. The cell for reading and for fingers is 9 x 24 px. One size of text at a time.
3. **The unit down the page is the half line** (10 px, on touch 12), as on a typewriter. Compact is single spacing, regular is line and a half, relaxed is double. The first mock-up had rows of 28, which are off the grid. They are now 30.
4. **Reverse video means "you are here".** The page title is a plate in reverse video, two lines high, with an amber cell in front. The open page in the sidebar has the same look. So the title leads without a second text size.
5. **Amber means "do this".** One amber button per area. Quiet buttons have a grey ground and tall brackets, so they still look like something to press.
6. **Brackets close when it matters.** One private token, `--cw-tick`, sets how long the bracket arms are. In relaxed density, on touch and with more contrast they meet and make a full box. This is how forms for consumers get normal buttons.
7. **Names are never cut.** Buttons, menu items, field labels and navigation go on to the next line, in whole lines.
8. **Nothing decorative is text.** Boxes, brackets, tree lines and icons are drawn by CSS and SVG. A screen reader gets words only. This changes the brief, which wanted icons as characters: three of the characters we needed are not in the font (part 1).
9. **Two small changes to the picture you chose:** search is a magnifier, not `/`, and the chosen option has a tick, not a dot. Both are clearer for people who never used a terminal.
10. **Build it after the changes A1 to A9** of [contract-changes.md](contract-changes.md). They repair two defects that hurt every design today (gaps 1 and 2 in part 13) and close gaps 10 and 11. This spec is written for them.

## 1. Evidence

**VERIFIED** = read at the source on 2026-12-26. **MEASURED** = our own test in real browsers. **CALCULATED** = by script. **ASSUMED** = our judgement.

| What | Value | Label |
|---|---|---|
| Width of one character of JetBrains Mono | 0.6 em: 8.4 px at 14 px, 9.6 px at 16 px | MEASURED |
| 14 px with `letter-spacing: -0.4px` | exactly 8.000 px, regular and bold | MEASURED in Chromium 161, WebKit 27.2 and Firefox 162 |
| 16 px with `letter-spacing: -0.6px` | exactly 9.000 px, regular and bold | MEASURED, same |
| Real pages at pixel ratios 1, 1.25, 1.5 and 2 | every run of Latin text is a whole number of cells wide; every control is a whole number of half lines high | MEASURED in the three browsers: ferry page in three densities, dense page, 390 px and 820 px with touch |
| What is off the grid | only things that fill the space they get: a button over the full width, the title plate on a phone | MEASURED |
| Characters missing in the font | `○` `✓` `⏎` come from another font and have another width | MEASURED. So status marks and ticks are drawn or come from the list in part 5 |
| Characters that are one cell | `● ◇ ◆ ■ □ ▲ ▼ ▶ ◀ ✕ × … –` box lines, blocks, arrows, `⌘ ⇧ ⌥`, `€ £ ß ä ö ü ĳ ø å æ ł ş ğ Č Ž`, Greek, Cyrillic, Vietnamese | MEASURED |
| Text needs more room than a normal sans of 14 px | 20 to 25% | MEASURED on Dutch and German labels |
| Font packages | `@fontsource/jetbrains-mono` 6.0.0 and `@fontsource-variable/jetbrains-mono` 6.0.0, OFL-1.1 | VERIFIED on npm |
| `content: '●' / ''` (a mark without a spoken name) | Chrome 77, Safari 17.4, Firefox 128 | VERIFIED, MDN compatibility data |
| Firefox paints no `::placeholder` rule inside `@scope` | placeholder is `#838483`, 3.8:1, in place of our colour | MEASURED in Firefox 162 with a page of five lines. Chromium and WebKit are right |
| Firefox drops CSS gradients in forced colours | brackets disappear | MEASURED. A real line takes over (part 11) |
| Package name is free | `design-cellwork` | VERIFIED: 404 on npm |

**Rights.** The genre is free. No name, colour theme, logo or screenshot of a terminal program. All colours are our own. All data in the pictures is invented.

## 2. The idea

**The whole app lies on squared paper.** Every letter has its cell, every box is drawn along the cells, and light and dark swap to show where you are.

What it never does:

1. No second text size on a page to make something important. Position, bold, reverse video and lines do that.
2. No radius, shadow, blur, gradient as decoration, or see-through surface.
3. No thing between two cells. What cannot be a whole cell wide fills the rest of its box.
4. No movement, except a caret and a spinner that jumps in 8 steps.
5. No decoration as text. Nobody hears "left bracket Save right bracket".
6. No green on black, no scan lines, no fake boot text, no typing effect. It is a tool, not a film.
7. No amber for decoration or data that nobody has to act on.
8. No status by colour alone: a mark and a word go with it.
9. No cut-off names. Only a table cell, the path and a text that asks for `truncate` may end in three dots.
10. No capital letters or stretched letters for headings.

## 3. Colour tokens

Grounds are flat: canvas, surface, raised, overlay and sidebar are the same colour, and lines make the difference. `sunken` and `chrome` are the one second ground: quiet buttons, status line, code.

| Token `--ui-color-…` | Light | Dark |
|---|---|---|
| **Surfaces** | | |
| `canvas` | `#FFFFFF` | `#101210` |
| `surface` | `#FFFFFF` | `#101210` |
| `raised` | `#FFFFFF` | `#101210` |
| `sunken` | `#F0F1EE` | `#1C1F1C` |
| `overlay` | `#FFFFFF` | `#101210` |
| `chrome` | `#F0F1EE` | `#1C1F1C` |
| `sidebar` | `#FFFFFF` | `#101210` |
| `scrim` | `#1A1C1A` at 36% | `#000000` at 60% |
| **Text** | | |
| `text` | `#1A1C1A` | `#DADDD6` |
| `text-secondary` | `#5A5F59` | `#9DA299` |
| `text-tertiary` | `#767B74` | `#7D837A` |
| `text-disabled` | `#8B9088` | `#666B63` |
| `text-placeholder` | `#5F645E` | `#8F948B` |
| `link` | `#1D4FA3` | `#86B0FF` |
| `text-selection` | `#FFC24B` at 60% | `#FFC24B` at 32% |
| **Lines** | | |
| `separator` | `#C9CDC4` | `#363B35` |
| `border` | `#767B74` | `#7D837A` |
| `border-control` | `#767B74` | `#7D837A` |
| **Interaction** | | |
| `hover` | `#E4E6E0` | `#262A26` |
| `active` | `#D6D9D1` | `#303530` |
| `selected` | `#DDE0D8` | `#2C312C` |
| `accent` | `#FFC24B` | `#FFC24B` |
| `accent-hover` | `#FFD27A` | `#FFD27A` |
| `accent-active` | `#EEAB27` | `#EEAB27` |
| `on-accent` | `#1A1C1A` | `#101210` |
| `accent-text` | `#775300` | `#FFC24B` |
| `accent-tint` | `#FFF0CF` | `#35290F` |
| `focus` | `#1A1C1A` | `#FFC24B` |
| **Brand** | | |
| `brand` | `#1A1C1A` | `#DADDD6` |
| `on-brand` | `#FFFFFF` | `#101210` |
| `brand-text` | `#1A1C1A` | `#DADDD6` |
| `brand-tint` | `#E6E8E2` | `#2A2E29` |
| **Status** | | |
| `success` | `#1F6B2E` | `#7FD07A` |
| `on-success` | `#FFFFFF` | `#101210` |
| `success-text` | `#1F6B2E` | `#7FD07A` |
| `success-tint` | `#DCEFDD` | `#17331A` |
| `warning` | `#775300` | `#D99A1C` |
| `on-warning` | `#FFFFFF` | `#101210` |
| `warning-text` | `#775300` | `#FFC24B` |
| `warning-tint` | `#FFF0CF` | `#35290F` |
| `danger` | `#A8231C` | `#FF7A70` |
| `on-danger` | `#FFFFFF` | `#101210` |
| `danger-text` | `#A8231C` | `#FF7A70` |
| `danger-tint` | `#FBE1DF` | `#431A17` |
| `info` | `#1D4FA3` | `#86B0FF` |
| `on-info` | `#FFFFFF` | `#101210` |
| `info-text` | `#1D4FA3` | `#86B0FF` |
| `info-tint` | `#DFE8F8` | `#1B2A47` |
| **Selection** | | |
| `selection-focused` | `#1A1C1A` | `#DADDD6` |
| `on-selection-focused` | `#FFFFFF` | `#101210` |
| `selection-unfocused` | `#5A5F59` | `#8F948B` |
| `on-selection-unfocused` | `#FFFFFF` | `#101210` |
| `selection-range` | `#FFE7B3` | `#3F3110` |
| `selection-cell` | `#1A1C1A` | `#FFC24B` |

**More contrast** (`prefers-contrast: more`) changes only these, and `--cw-tick` becomes 999, so every bracket closes. A file of a modifier has one value for light and dark together. So these values stand as private tokens `--cw-more-…` in `light.tokens.json` and `dark.tokens.json`, and `contrast-more.tokens.json` only points to them, for example `{cw.more-border}`.

| Token | Light | Dark |
|---|---|---|
| `ui-color-text-secondary` | `#1A1C1A` | `#DADDD6` |
| `ui-color-text-tertiary` | `#1A1C1A` | `#DADDD6` |
| `ui-color-text-placeholder` | `#1A1C1A` | `#DADDD6` |
| `ui-color-border` | `#1A1C1A` | `#DADDD6` |
| `ui-color-border-control` | `#1A1C1A` | `#DADDD6` |
| `ui-color-text-disabled` | `#5A5F59` | `#9DA299` |
| `ui-color-separator` | `#5A5F59` | `#9DA299` |
| `cw-rev-secondary` | `#FFFFFF` | `#101210` |
| `cw-rev-line` | `#FFFFFF` | `#101210` |

**On touch:** `hover` is fully transparent and `accent-hover` equals `accent` (`{ui.color.accent}`), because after a tap the browser keeps `:hover` on. So a contrast pair on `hover` always names a ground under it, as in `["ui.color.surface", "ui.color.hover"]`. Without that `pnpm check` says that the colour is see-through.

### 3.1 Categories

Fixed order for charts. The first six pass every check of our chart palette test: no two neighbours are closer than 12.7 for people who are colour-blind (8 is needed) or 17.6 for others (15 is needed). With pink and green next to each other (six and seven) light drops to 7.7, so a seventh colour is never used in a chart, as `tokens.ts` already says. CALCULATED.

| Name | Mode | `-fill` | `-on-fill` | `-line` | `-muted` | `-text` |
|---|---|---|---|---|---|---|
| `blue` | light | `#1D4FA3` | `#FFFFFF` | `#2F66C4` | `#DFE8F8` | `#1D4FA3` |
|  | dark | `#86B0FF` | `#101210` | `#5B8DF0` | `#1B2A47` | `#86B0FF` |
| `orange` | light | `#9A4100` | `#FFFFFF` | `#C25A0C` | `#FBE5D6` | `#8F3D00` |
|  | dark | `#FF9D5C` | `#101210` | `#D9722C` | `#40240F` | `#FFAB74` |
| `teal` | light | `#00636C` | `#FFFFFF` | `#007F9E` | `#D5EEEF` | `#00636C` |
|  | dark | `#63D2D6` | `#101210` | `#1FA3B4` | `#0F3234` | `#63D2D6` |
| `yellow` | light | `#FFC24B` | `#1A1C1A` | `#A87700` | `#FFF0CF` | `#775300` |
|  | dark | `#FFC24B` | `#101210` | `#BD8A1F` | `#35290F` | `#FFC24B` |
| `purple` | light | `#5B3A9E` | `#FFFFFF` | `#6B4FD0` | `#E9E2F7` | `#5B3A9E` |
|  | dark | `#B79CFF` | `#101210` | `#8A6AE6` | `#2C2247` | `#B79CFF` |
| `pink` | light | `#862C82` | `#FFFFFF` | `#C23B80` | `#F7E0F2` | `#862C82` |
|  | dark | `#E59BE0` | `#101210` | `#D9609C` | `#3C1F3A` | `#E59BE0` |
| `green` | light | `#1F6B2E` | `#FFFFFF` | `#37893F` | `#DCEFDD` | `#1F6B2E` |
|  | dark | `#7FD07A` | `#101210` | `#55A552` | `#17331A` | `#7FD07A` |
| `gray` | light | `#5A5F59` | `#FFFFFF` | `#767B74` | `#E6E8E2` | `#4D524C` |
|  | dark | `#9DA299` | `#101210` | `#82877E` | `#2A2E29` | `#B4B9B0` |

### 3.2 Private colours

A row in reverse video is light on dark in light mode and the other way round in dark mode. CSS cannot switch `color-scheme` for that without breaking the public tokens, so these tokens hold the colours of the other side. A selected row maps them on the public names (`--ui-color-text-secondary: var(--cw-rev-secondary)` and so on), so that everything inside it stays readable.

| Token `--cw-…` | Light | Dark | For |
|---|---|---|---|
| `accent-line` | `#1A1C1A` | `#FFC24B` | box of the amber button |
| `rev-secondary` | `#C6CAC2` | `#40453F` | secondary on a plate |
| `rev-line` | `#8B9088` | `#5A5F59` | lines, tertiary text and marks on a plate |
| `rev-accent` | `#FFC24B` | `#5F4200` | accent on a plate |
| `rev-success` | `#7FD07A` | `#17531F` | success on a plate |
| `rev-warning` | `#FFC24B` | `#5F4200` | warning on a plate |
| `rev-danger` | `#FF8F86` | `#8F1A14` | danger on a plate |
| `rev-info` | `#86B0FF` | `#173F86` | info on a plate |

Later, not in the first build: `rev-ground` (`#333733` / `#C4C8BF`), the hover on a plate. No CSS uses it yet. Add it with `DataTable` (batch 8), where a selected row can be hovered.

## 4. Type, size, space

### 4.1 Type

| Token | Value | On touch |
|---|---|---|
| `font-ui`, `font-reading`, `font-mono` | `'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace` | same |
| `weight-regular`, `weight-medium` | 400 | same |
| `weight-strong` | 700. Same width as 400 | same |
| `text-ui-xs` to `text-ui-2xl` | 14 | 16 |
| `leading-ui-xs` to `leading-ui-2xl` | 20 | 24 |
| `text-reading-sm` to `text-reading-3xl` | 16 | 16 |
| `leading-reading-sm` to `leading-reading-3xl` | 24 | 24 |
| `--cw-tracking` / `--cw-reading-tracking` | -0.4px / -0.6px | -0.6px / -0.6px |

16 px on touch also stops iOS from zooming in on a field (ASSUMED, known behaviour).

**Ligatures are off** (`font-variant-ligatures: none`), or `->` in a log becomes an arrow of two cells. **Fallback fonts** of 0.6 em (Menlo, Consolas) keep the look but not the grid (ASSUMED).

**The font.** The app installs it, as with the other designs. Weights 400 and 700 in Latin are 40 kB together; Latin extended 13 kB, Cyrillic 10 kB, Greek 7 kB, Vietnamese 7 kB, and `extra` with the symbols of part 5 16 kB. The browser loads only what a page uses. **No Arabic, Hebrew, Chinese, Japanese or Korean:** these come from a font of the system. They keep the line height, but not the cells. Letters that join (Arabic) or stack (Hindi, Thai) get `letter-spacing: normal` by `:lang()`, because WebKit would push them over each other. So a page must set `lang` (MEASURED).

### 4.2 Sizes that change

| Token | Compact | Regular | Relaxed | Touch, any density |
|---|---|---|---|---|
| `control-xs` | 20 | 20 | 20 | 36 |
| `control-sm` | 20 | 20 | 30 | 48 |
| `control-md` | 20 | 30 | 40 | 48 |
| `control-lg` | 30 | 40 | 50 | 60 |
| `row-xs` | 20 | 20 | 20 | 36 |
| `row-sm` | 20 | 30 | 30 | 48 |
| `row-md`, `row` | 20 | 30 | 40 | 48 |
| `row-lg` | 30 | 40 | 50 | 60 |
| `row-xl` | 40 | 60 | 70 | 72 |
| `target-size` | 24 | 24 | 24 | 48 |
| `pane-padding` | 10 | 20 | 30 | 36 |
| `space-2xs`, `space-xs` | 0 | 0 | 0 | 0 |
| `space-sm` | 10 | 10 | 10 | 12 |
| `space-md` | 10 | 10 | 20 | 24 |
| `space-lg` | 10 | 20 | 20 | 24 |
| `space-xl` | 10 | 20 | 30 | 36 |
| `space-2xl` | 20 | 30 | 40 | 48 |
| `space-3xl` | 60 | 60 | 80 | 84 |
| `--cw-field` (a field with its label) | 30 | 40 | 40 | 48 |
| `--cw-nav-row` | 30 | 30 | 40 | 48 |
| `--cw-margin` (left and right of the page) | 8 | 16 | 24 | 27, on a phone 9 |
| `--cw-bar-gap` | 0 | 10 | 10 | 12 |
| `--cw-tick` (arm of a bracket) | 6 | 6 | 999 | 999 |

Touch wins over density (A1), and it is never smaller than relaxed: a relaxed page would shrink on a tablet. So the touch sizes are whole half lines of 12 px, at or above relaxed. Three cells of margin are too much at 390 px. There `app-shell.css` sets `--cw-margin` to one cell, by `[data-narrow]` and not by the token.

### 4.3 Sizes that do not change

| Token | Mouse | Touch |
|---|---|---|
| `--cw-cell` / `--cw-line` / `--cw-half` | 8 / 20 / 10 | 9 / 24 / 12 |
| `radius-sm` to `radius-full` | 0 | 0 |
| `icon-sm`, `icon-md` | 16 (2 cells) | 18 |
| `toolbar-height` | 40 | 48 |
| `sidebar-width` / `sidebar-rail-width` | 272 / 48 | 288 / 54 |
| `inspector-width` | 320 | 324 |
| `sticky-offset` | 0 | 0 |
| `shadow-control`, `-raised`, `-overlay`, `-dialog` | none | none |
| `duration-fast`, `-base`, `-slow` | 0 ms | 0 ms |
| `ease-standard`, `-emphasized` | linear | linear |

**Compact and small targets.** Rows and buttons of 20 px are smaller than the 24 px that WCAG 2.5.8 asks for. Buttons get a hit area of 24 px by `::after`. Rows that touch each other cannot, so the rows of the sidebar, a menu and a select stay 30 px in compact (`--cw-nav-row`); a test of the repo refuses 20. Table rows of 20 px have the same problem. A page that must meet WCAG 2.2 AA uses regular density, or opens rows with a control that is 24 px high.

**The space tokens are one number for both directions**, and our cell is not square. They count half lines. In a row (`Stack direction="row"`) CSS replaces them with cells: xs and sm 1, md and lg 2, xl 3, 2xl 4 (gap 5).

### 4.4 The five kinds of line

| Line | Means |
|---|---|
| 1 px solid, `border` | a box, an edge between panes |
| 1 px `text`, twice with 2 px between | a dialog: this is on top and must be answered. Also from the title to the actions |
| 2 px `danger` | wrong |
| 1 px dotted, `text-disabled` | not available |
| 1 px `separator`, only below | read only |

## 5. Icons and marks

The 17 icons of the contract are drawn on 16 px, which is two cells. 1.5 px strokes with square ends, or solid shapes. Paths: appendix B.

| Name | Drawing | Name | Drawing |
|---|---|---|---|
| `back`, `forward` | thin angle | `menu` | three lines |
| `breadcrumbSeparator` | slash, one cell wide | `search` | magnifier |
| `check` | tick | `sidebar`, `inspector` | box with the left or right part filled |
| `clear`, `close` | cross, small and normal | `scrollUp`, `scrollDown`, `selectArrow`, `disclosure` | solid triangle |
| `danger` | solid square with `!` | `spinner` | eight blocks in a ring, one bright |
| `more` | three blocks | | |

Icons of the app keep their own drawing (G6). They get 16 px and `text-secondary`, with one cell between icon and name.

**Status marks** are the same everywhere, in `text` size, always before the word: `●` good, `▲` look at this, `✕` wrong or failed, `◇` off or closed, `◆` info. Cancelled is a circle with a line through it. In CSS: `content: '▲ ' / ''`. As markup: `aria-hidden="true"`.

## 6. `DesignDefinition`

Complete: every part has one place or stands in `omit`.

```ts
import { defineDesign, type DesignDefinition } from '@helico-tech/ui';
import { cellworkIcons } from './icons';

export const cellwork: DesignDefinition = defineDesign({
  id: 'cellwork',
  name: 'Cellwork',
  icons: cellworkIcons,
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 400, offset: 4 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: {
        sidebarBar: {
          rows: [{ start: ['brand'], end: ['sidebarToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        contentBar: {
          rows: [
            { start: ['breadcrumbs'], end: ['search', 'inspectorToggle'] },
            { start: ['title'], end: ['actions'] },
            { start: ['views'], end: ['viewActions'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        contentFooter: { rows: [{ start: ['history'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        omit: [],
      },
      narrow: {
        contentBar: {
          rows: [{ start: ['sidebarToggle', 'brand'], end: ['inspectorToggle'] }],
          controlSize: 'md',
          toolbarDisplay: 'icon',
        },
        pageHeader: {
          rows: [
            { start: ['breadcrumbs'] },
            { start: ['title'] },
            { start: ['views'], end: ['viewActions'] },
            { start: ['actions'] },
            { start: ['search'] },
          ],
          controlSize: 'md',
          toolbarDisplay: 'label',
        },
        sidebarFooter: { rows: [{ start: ['account'] }], controlSize: 'md', toolbarDisplay: 'icon' },
        // A phone has its own way back.
        omit: ['history'],
      },
      // Brand and account go beside the path when the sidebar is closed.
      closed: null,
      // The title stands right below the path and ends it.
      breadcrumbs: 'parents',
      collapsedSidebar: 'hidden',
      // 26 to 48 cells, and 32 to 60.
      sidebarRange: [208, 384],
      inspectorRange: [256, 480],
    },
  },
});
```

**Regular.** No top bar. The sidebar has the brand; the content bar has three lines: path, search and details; title and actions; views and view options. A page without views has no third line. Account and history form one grey status line at the bottom of the window. `closed` is `null`: if the sidebar closes, its parts go into the first line of the content bar. **A row is always one line.** If title, subtitle and actions do not fit on it, actions go into the menu "More" and the title is cut last: `ui` decides that order for every design ([ADR 2](../adr/0002-the-frame-of-an-app-in-six-designs.md)). An earlier version of this spec gave the actions a line of their own; the tests of the repo refuse that.

**Narrow** (below 700 px). Bar: menu, brand, details. Then, scrolling with the page: path, title over the full width, subtitle, views and view options, actions that share the width, search. The drawer has a double line on its open side.

**Why the path ends in a slash.** With `breadcrumbs: 'parents'` (A6) the path stops before the page itself, and the title right below it goes on where the slash points. `ui` says `aria-current` on the title. So this design has no CSS that hides a crumb.

**Words or icons.** `toolbarDisplay` is `label`: words are the look. What has no room goes into the menu "More". A `Toolbar` of an app may still use `primaryLabel` (A5): the main action has its name, the others are icons, one cell apart, because the amber box must not touch its neighbour.

## 7. Recipes: what exists

"Ring" is the focus look: 2 px amber outline with 1 px `focus` around it. "Plate" is reverse video: `selection-focused` with `on-selection-focused`, bold, and the private `cw-rev` colours inside. `[data-look]` stands next to each real state in the CSS.

### 7.1 The rule for states

| State | Look | Why it cannot be mistaken |
|---|---|---|
| hover | grey ground, lines go to full text colour | only the ground |
| active | darker grey; brackets close to a box | it "clicks shut" |
| focus | ring | only the outline. The label of a field also gets bold |
| selected, list has the keyboard | plate | light and dark swapped |
| selected, keyboard is elsewhere | grey plate, `selection-unfocused` | half as strong |
| one of several selected | amber tint, `selection-range` | no swap |
| pressed (toggle is on) | `accent-tint`, amber text, closed box | a box that stays |
| disabled | no ground, `text-disabled`, dotted box for a field | no line that invites |

### 7.2 Buttons

| Slot, value or state | Recipe |
|---|---|
| `button` | min height `control-*`, padding 2 cells left and right, gap 1 cell. Never a fixed height |
| `secondary` | ground `sunken`; brackets as high as the button, arms of `--cw-tick`; line `border-control` |
| `primary` | amber, bold, closed box of 1 px `cw-accent-line` (needed in light: amber on white is 1.6:1, the box is 17:1). Hover and active change the amber. Focus adds 2 px of the text colour inside, or the amber ring would melt into the amber button |
| `ghost` | no ground; brackets one line high (17 px), 2 px from the edge |
| `danger` | secondary and ghost: red text and, on hover, red lines. Primary: solid red; hover and active underline the word and add a line |
| `xs`, `sm`, `md`, `lg` | 20, 20, 30, 40. `xs` has 1 cell at the sides, `lg` has 3 |
| `button-label` | goes on to a next line: `white-space: normal`, `overflow-wrap: anywhere`, `text-wrap-style: balance`. Next to an icon it starts at the icon |
| `button-icon` | as high as one line |
| `loading`, `button-spinner` | label stays in place but invisible, spinner in the middle, cursor `progress` |
| `disabled` | no ground, brackets and text in `text-disabled`, not bold |
| hit area | `::after` makes it at least `target-size` high. Fields and select triggers have it too |
| `ButtonLink` | a link that looks like a button: an `<a>` with the slot `button`, a variant, a tone and a size. Never disabled or busy. So no rule may ask for the element `button` |
| `icon-button` | always 4 cells: bracket, icon, bracket. `xs` 3, `lg` 5. Rounded **up** to whole cells: on touch 54 px, not 48. `secondary`, `primary` and `pressed` use the big brackets or the box. Loading, disabled, focus as above |

The brackets are seven layers of one `background`, not characters and not borders. So they take no room and are not read out:

```css
background:
  linear-gradient(var(--_line) 0 0) left top / min(var(--_tick), 100%) 1px no-repeat,
  /* right top, left bottom, right bottom: the same */
  linear-gradient(var(--_line) 0 0) left / 1px 100% no-repeat,
  linear-gradient(var(--_line) 0 0) right / 1px 100% no-repeat,
  var(--_face);
```

### 7.3 `field`, `text-field`, `select`

| Slot, value or state | Recipe |
|---|---|
| `field`, `vertical` | the label is cut into the top edge of the box. Box 40 px = half a line, the value, half a line. Compact 30, touch 48 |
| `field-label` | `text-secondary`; ground is `--cw-ground`, which each surface sets, so the gap in the line is never the wrong colour. Long label: more lines, the last one sits in the edge |
| `field-required` | red `*`, one cell after the label |
| `field-control`, `field-description` | description right below the box, 2 cells in, `text-secondary` |
| `field-error`, `field-error-text` | square with `!`, then the text, both red |
| `field`, `horizontal` | label at the left, one third; no gap in the line; box as high as a control |
| `field` `disabled`, `invalid` | label in `text-disabled` or red |
| `text-field`, `form` | 1 px `border-control`, ground `--cw-ground`, 2 cells inside (search and `xs`: 1) |
| `cell` | fills the table cell, no box; focus is 2 px `selection-cell` inside |
| `chip` | looks like a quiet button, grows with its value from 6 to 32 characters |
| `text-field-prefix`, `-suffix` | `text-secondary`, 1 cell away |
| `text-field-clear` | small cross, 2 cells |
| `kind="search"` | magnifier at the start |
| placeholder | the colour comes from the token `text-placeholder` in `ui`. A design has no `::placeholder` rule (A2). When disabled the input sets that token to `currentcolor` |
| sizes | as buttons |
| `focus` | ring instead of the line |
| `invalid` | 2 px red. With focus: amber ring, red line outside |
| `readonly` | no box, one `separator` line below |
| `disabled` | dotted box, no ground |
| `select-trigger` | the same box and the same states; `hover` grey ground, `active` darker, open as `hover` until it has the focus, or nobody sees where the focus is |
| `select-value`, `select-icon` | placeholder in `text-placeholder`; triangle, points up while open |
| `select-positioner`, `select-popup` | hangs on the field and shares its line (`margin-block-start: -5px`, because the distance of 4 px is fixed: gap 7). No shadow |
| `select-list` | at most 12 rows |
| `select-group`, `-label` | name with a line that runs to the edge |
| `select-item`, `-indicator`, `-text`, `-description` | tick in cells 2 and 3, text from cell 5; description on a line of its own |
| `highlighted` / `selected` / `disabled` | plate / tick and bold / `text-disabled` |
| `select-scroll-arrow` | one line high, triangle |
| `menu`, `menu-positioner` | a box as the list of a select, at least 24 cells wide, 4 px below its button |
| `menu-item` | min `row-md`, on touch 48. `highlighted` is the plate, `danger` red (on the plate `rev-danger`), `disabled` in `text-disabled` |
| `menu-item-icon`, `-label`, `-shortcut`, `-indicator` | icon `text-secondary`; the name goes on below itself; keys at the end in `text-secondary`; a tick at the end when `checked` |
| `menu-separator`, `menu-group`, `menu-group-label` | a line from edge to edge / half a line apart / name with a line that runs to the edge |

### 7.4 Navigation and frame

| Slot, value or state | Recipe |
|---|---|
| `sidebar`, `sidebar-section`, `sidebar-list` | a tree. The trunk is a 1 px line in cell 3, a branch of 1.5 cells to each page, the last one ends the trunk |
| `sidebar-section-label` | bold; a corner where the trunk starts |
| `sidebar-section-toggle` | triangle in place of the corner. The whole line folds the section |
| `sidebar-item` | min `--cw-nav-row`, 1 cell padding. `hover`, `active` grey; `focus` ring; `disabled` text only |
| `selected` | plate, with an amber cell in front of it |
| `sidebar-item-icon`, `-label`, `-badge` | icon `text-secondary`; label goes on below itself; badge at the end, amber on the plate |
| tone `warning`, `danger` | icon, name and badge in `warning-text` or `danger-text`, on the plate in `rev-warning` or `rev-danger` |
| `struck` | one thin line through the name, in its own colour. The reason, for example "Cancelled", is hidden text of `ui` |
| rail | not used: a closed sidebar is gone (`@unstyled rail`) |
| `breadcrumbs`, `-list`, `-item`, `-link`, `-separator`, `-back` | `text-secondary` with slashes, also one at the end. Without room for the whole path only the way back, with an arrow (`-back`); `ui` does that. Hover underlines. Focus inside the box, or the next crumb covers it. `selected` in full text colour |
| `toolbar`, `icon` / `primaryLabel`, `label` | no gap / 1 cell between buttons |
| a toggle with words that is on | `accent-tint`, amber text, closed box |
| `toolbar-group`, `-separator` | brackets touch and form cells / 1 px line, one line high |
| `tooltip`, `-positioner`, `-shortcut` | plate without bold, at most 40 characters wide, shortcut in amber. Shown after 400 ms, 4 px away |
| `app-shell` and its layout slots | `canvas` |
| `app-shell-bar`, `-row`, `-side`, `-part` | rows of 40, the row of views as high as its buttons. Status line at the bottom on `chrome` |
| `app-shell-title` | the plate: half a line above and below, amber cell at its start |
| `app-shell-subtitle` | `text-secondary`, then a double line up to the actions |
| `app-shell-brand`, `-brand-icon` | bold; icon in `brand` |
| `app-shell-pane`, `-pane-scroll` | 1 px line between panes; thin scrollbars |
| `app-shell-resizer` | nothing at rest; 3 px grey on `hover`, `text` while `active`, amber with dark edge on `focus` |
| `app-shell-content`, `page` / `flush` | margins of `--cw-margin` / a line on top |
| `app-shell-main`, `-skip-link` | scrolls / amber, bold |
| `app-shell-drawer`, `-backdrop`, `-bar`, `-title` | double line on the open side, `scrim`, bar with a line below, bold title |

### 7.5 Dialogs, forms, text

| Slot, value or state | Recipe |
|---|---|
| `dialog` | double line in `text`: a border plus an outline 2 px outside it. Forced colours keep both. 48, 64 or 96 characters wide (`sm`, `md`, `lg`) |
| `dialog-header`, `-title` | title cut into the double line, on `overlay` |
| close button | `[x]` in the same edge, at the end |
| `dialog-description`, `-body`, `-footer` | half a line apart; buttons at the end; below 600 px they share the width |
| `dialog-backdrop`, `-viewport` | `scrim`, one line of margin |
| `confirm-dialog` | 56 characters. `neutral`: double line in `text`. `danger`: double line in red |
| `confirm-dialog-icon`, `-title`, `-description`, `-body`, `-error`, `-footer` | icon, then title on the same line; text over the full width; error with the `!` square. Title **inside** the box, because it is a question and may be long |
| `confirm-dialog-backdrop`, `-viewport` | as dialog |
| `form-section`, `-header`, `-title`, `-description` | 1 px box with the bold title in its edge |
| `form-section-body` | two columns as soon as each has room for 32 characters, else one |
| `form-section-footer` | buttons at the end |
| `form` | no look: it is `structural` |
| `text`, `body` / `label` | 14/20 / the same |
| `caption` | `text-secondary`, same size |
| `heading` | bold, with a line that runs to the edge |
| `title` | the plate. A tone takes its `rev` colour there: the normal ones reach only 1.2 to 2.6 on it (MEASURED by the tests of the repo) |
| `code` | ground `sunken`, same font, so only the ground tells |
| `reading` | 16/24 cell, at most 68 characters |
| tones | the `-text` colour of the tone. A tone needs a mark or a word: the app gives it |
| `design-root`, `portal-scope` | font, tracking, ligatures off, `caret-shape: block` where it exists, selected text in amber at 60% / 32% |

**The root of a scope needs `:scope`.** The page, a `design-root`, the `app-shell` and the `portal-scope` each carry `data-design`, so each is the root of its own scope and the limit of the one around it. A rule that starts with `[data-slot='app-shell']` or `[data-narrow]` alone then matches nothing (MEASURED in Chromium), and `pnpm check` does not see it. Write `:scope[data-slot='app-shell']`, or name the root before a nested `&`.

**Write `text-wrap-style`, not `text-wrap`.** `text-wrap: pretty` also switches wrapping on again and undoes `truncate` (MEASURED here). Cupertino and Switchyard use the shorthand too, but repeat a rule for `[data-truncate]` at the end of `text.css`, so they are fine (MEASURED). `pnpm check` refuses the short form after A9.

## 8. The six weak points

| Weak point | Answer | Proof |
|---|---|---|
| A title that leads without a second size | A plate of two lines in reverse video with an amber cell, alone on the page with that look, on the same line as the path of the eye from the open page in the tree. We rejected letters of double size (a second size), an amber plate (looks like the main button) and wide letters (off the grid) | all three pages |
| Whole cells, three densities, three browsers | Tracking makes the letter fit the cell, instead of the other way round. Sizes in half lines. `round(up, …)` for the touch target | part 1, measured |
| Quiet buttons that are overlooked | Ground plus full-height brackets for secondary. Only ghost has none. The box closes in relaxed, on touch and with more contrast | controls sheet, first box |
| Long Dutch and German labels | Wrapping everywhere, `hyphens: auto`, only for words from 14 letters. Fields have the full width for their label, because it stands in the edge | "Aansprakelijkheidsverzekering voor particulieren en gezinnen", "Arbeitsunfähigkeitsbescheinigungen" |
| Forms for consumers | Relaxed density: full boxes, 40 px controls, one amber button over the full width, one column of at most 60 characters | "Your trip" on the controls sheet |
| Decoration and screen readers | Lines are CSS, icons are SVG, marks have empty alt text | the accessibility tree of the ferry page has no drawing character (MEASURED) |

Two honest limits. Next to a sans, this design needs 20 to 25% more width; a page with many columns shows fewer of them. And a shop for the general public will always look unusual in it: use another design there.

## 9. Recipes: what is not built yet

Short, for the builder. States that are not named follow 7.1. *new* = drawn in the pictures.

### Batch 1: choice and value

| Component | Recipe |
|---|---|
| `Checkbox` *new* | 3 cells: `[ ]`, drawn as small brackets. Checked: amber ground, tick. Mixed: a short bar. Invalid: red brackets. `md` and `sm` are the same size |
| `RadioGroup` *new* | 3 cells: `( )`, two curves. Checked: solid dot. As cards: boxes with the radio in the first cells, chosen one 2 px `text` |
| `CheckboxGroup`, `Fieldset` | box with the name in its edge; `joined`: rows split by lines |
| `Switch` *new* | 5 cells, a box; the thumb is 2 cells. Off: grey thumb at the start. On: amber track, dark thumb at the end |
| `Toggle`, `ToggleGroup` | button that keeps its box while pressed; in a group the boxes share lines |
| `SegmentedControl` | cells in one box; the chosen one is a plate |
| `TextArea` | field of 3 lines or more; the ground has no lines |
| `NumberField` | value right-aligned, `[-][+]` at the end; `scrub`: the label can be dragged |
| `Slider` *new* | 1 px line, 4 px filled part, thumb of 1 cell amber with a dark line. Steps are cells when there are fewer than 60 |
| `Label` | as `field-label`, without the gap |

### Batch 2: popups, menus, tabs

| Component | Recipe |
|---|---|
| `Kbd` | text in small brackets, `text-secondary` |
| `Popover`, `HoverCard`, `InfoTip` | 1 px box on `overlay`, title in the edge; no arrow |
| `ContextMenu`, submenus | as `menu` in 7.3. The row that opened a submenu stays a plate |
| `Drawer` | as the app drawer; double line on the open side |
| `Toast` | box of 48 characters at the bottom end, mark of its tone in cell 2, 2 px line in the tone at its start |
| `Tabs` *new* | names on a line; the open one is a box without a bottom, bold, 2 px amber on top. Vertical: as the sidebar tree |
| `ScrollArea` | thin bar, 1 cell wide on hover; no fade, a line at a cut edge |
| `ButtonGroup`, `SplitButton` | boxes that share their lines |

### Batch 3: status and surfaces

| Component | Recipe |
|---|---|
| `Separator` | 1 px `border`; with a label the line stops 1 cell before it |
| `Spinner` | 2 cells, 8 jumps |
| `Progress` *new* | whole cells: filled ones are blocks with 1 px between them, the rest dots. The number stands beside it. Ring: 8 blocks. Unknown: 4 cells that jump |
| `Meter` *new* | the same; blocks by nature. On a plate the fill is `rev-accent` |
| `Skeleton` | dots in the cells where text will come; they do not move |
| `Badge` *new* | `tint`: ground and mark, 1 cell at the sides. `outline`: brackets. `solid`: plate. `count`: a bold number. `dot`: `●` |
| `Tag` | category square of 1 cell, then the name; removable: small cross |
| `Avatar` | square, two letters, 4 cells by 2 lines. `circle` is also square here. Presence: mark at the lower end |
| `Card` | 1 px box, title in the edge; `plain` no box; `sunken` second ground; selected: 2 px `text` |
| `Item` | rows; selected as a plate |
| `EmptyState` | text at the start, not in the middle; bold line, dim line, one button |
| `Banner` | box with 1 cell of the tone at its start, mark, text |
| `Collapsible`, `Accordion` | triangle in cell 1, a line below each head |

### Batch 4: text, layout, simple tables

| Component | Recipe |
|---|---|
| `Heading` | `display`, `xl`: plate. `lg`: bold with a double line. `md`: bold with a line. `sm`: bold. All 14 px |
| `Link` | blue, always underlined; hover: grey ground; `quiet`: text colour |
| `Code` | block: box with the language in its edge |
| `BulletList` | `-`, numbers right-aligned in 3 cells, tick, icon |
| `Grid`, `Container` | columns in whole cells; prose 68, form 60 characters |
| `Image`, `AspectRatio` | box of 1 px; pictures stay pictures |
| `Table` | head `text-secondary` with a line below; no lines between rows; rows 20 or 30; numbers right |
| `DescriptionList` | name at the start, value at the end, dots between them only on hover |
| `FormattedNumber`, `RelativeTime` | digits have one width by nature |
| `CopyButton` | after a copy the word becomes "Copied", same width in cells |

### Batch 5: pick, search, command

| Component | Recipe |
|---|---|
| `InputGroup` | one box, inner lines between parts |
| `Listbox`, `Autocomplete`, `Combobox` | list of `select`; the found part is bold and underlined |
| `Highlight` | amber at 60%, as selected text |
| `TagInput` | tags in brackets, one cell between |
| `CommandPalette` | dialog with a double line, 64 characters, first line starts with `>` in amber, rows of 30, keys at the end |
| `ShortcutSheet` | two columns of name and keys |
| `Pagination` | `[<] 1 2 [3] 4 [>]`: the open page is a plate |
| `ShowMore`, `OverflowList` | link with the number: "12 more" |
| `AsyncBoundary` | one line of text with its mark in the place of the content |

### Tables, charts, canvas

**`DataTable`, `List`, `Tree`** *new*. Rows of whole lines: 20, 30, 40. No zebra, no lines between rows. Header 20 px with one line below. Two cells between columns. Sort: triangle after the name. Frozen column: 1 px line. Selected row: plate; rows that are selected together: amber tint, no lines between them. A cell that you edit: 2 px `text` (dark: amber). `BarCell`: blocks as in `Meter`. Tree lines as in the sidebar. Log: time dim, level with its mark, the line of an error on `danger-tint`. Truncated cells show the full text in a tooltip.

**Charts** *new*. One hue is enough: grey `gray-line` for what was, amber with a dark line for now or for the chosen thing. The second series is a pattern of dots on `surface` with a 1 px line, the third is hatched. Bars are 3 cells wide with 2 between, 1 px of ground between stacked parts. Lines are 2 px (`line-strong`, F1), straight or stepped, never curved; the second one is dashed. Direct names at the end of a line or bar, no legend up to 4 series. Grid: one dot per cell. More series: the categories of 3.1 in their order. Axis text 14 px with tracking. `PieChart`: slices with 2 px gaps, patterns, names with numbers beside it. `Heatmap`: cells of 2 x 1 with the value in them. `Sparkline`: 2 px line, or bars of half a cell.

**Canvas and graph.** Ground with a dot at each cell corner (8 x 20). Things move and snap to cells. Nodes are boxes with the title in the edge; status is a mark in the title. Edges are right-angled lines with solid triangles. Selection: 2 px `text`, square handles of 8 px. The minimap has solid blocks. Zoomed out below 50% names disappear, boxes stay. On a canvas that zooms the tracking must scale too, so it is given in `em` there: `-0.0286em` for 14 px.

## 10. Motion

All durations are 0, so a transition of `ui` never shows. There is **no `motion` modifier**: our token check rejects a modifier that changes nothing, and it is right. What moves: the spinner (8 jumps in 0.9 s, also with reduced motion: `ui` decides that, because "still busy" must stay visible; a slower one needs a time of its own, and `pnpm check` allows only `--ui-duration-*`, which are all 0 here) and the caret of the browser. Loading text appears in whole lines. Following a log jumps, it does not glide. Dragging follows the pointer in whole cells.

## 11. Accessibility

- **Forced colours.** Firefox drops gradients there, so our brackets would vanish. In that mode each button gets a real 1 px outline; focus is 3 px `Highlight`, 1 px away; primary, pressed, checked and selected use `Highlight` with `HighlightText`; the title gets an outline. Tested in Firefox. Chromium 161 really repaints too (backgrounds go, borders and text change colour), so the browser tests of the repo in Chromium do check this mode. **WebKit only pretends**: the media query is true, but the colours stay. The gradients of the brackets are the one difference: Chromium keeps them, Firefox drops them.
- **More contrast.** Every bracket closes and every line is in text colour.
- **Reduced motion.** Part 10.
- **Right to left.** All positions are logical. Tree, plate, brackets, resizer and drawer mirror. A pseudo-element cannot be styled with `&:dir(rtl)`: use `border-inline-start`, as we do. Numbers and times keep their order only with the right `dir` or `<bdi>` in the text, as in every design.
- **Zoom and longer text.** Height is always a minimum. A window of 1280 px at 200% shows the narrow layout.
- **Names.** No drawing character is in the accessibility tree of the ferry page. In a chart, SVG marks need `aria-hidden` and the chart needs its table.

## 12. Contrast

CALCULATED with the check of our own repo on the token files of this spec: **2530 pairs, each modifier by itself. After A1 the check also takes every two modifiers together, such as touch with more contrast: 5060 pairs, 0 below their minimum** (4.5 for text, 3 for lines and marks). First value light, second dark.

| Text or line | on `surface` | `sunken` | `hover` | `active` | `selected` | `selection-range` |
|---|---|---|---|---|---|---|
| `text` | 17.14 / 13.70 | 15.12 / 12.12 | 13.63 / 10.61 | 12.00 / 9.12 | 12.84 / 9.66 | 14.15 / 9.22 |
| `text-secondary` | 6.53 / 7.22 | 5.76 / 6.39 | 5.19 / 5.59 | 4.57 / 4.81 | 4.89 / 5.09 | 5.39 / 4.86 |
| `text-placeholder` | 6.05 / 6.07 | 5.34 / 5.37 | 4.81 / 4.70 | 4.24 / 4.04 | 4.53 / 4.28 | 4.99 / 4.09 |
| `text-tertiary` | 4.32 / 4.84 | 3.81 / 4.28 | 3.44 / 3.75 | 3.03 / 3.22 | 3.24 / 3.41 | 3.57 / 3.26 |
| `text-disabled` | 3.26 / 3.45 | 2.87 / 3.05 | 2.59 / 2.67 | 2.28 / 2.29 | 2.44 / 2.43 | 2.69 / 2.32 |
| `link` | 7.78 / 8.66 | 6.86 / 7.66 | 6.18 / 6.71 | 5.45 / 5.76 | 5.83 / 6.11 | 6.42 / 5.83 |
| `accent-text` | 6.95 / 11.71 | 6.13 / 10.36 | 5.52 / 9.07 | 4.87 / 7.79 | 5.21 / 8.26 | 5.74 / 7.88 |
| `success-text` | 6.56 / 10.04 | 5.79 / 8.88 | 5.22 / 7.77 | 4.59 / 6.68 | 4.91 / 7.08 | 5.42 / 6.76 |
| `warning-text` | 6.95 / 11.71 | 6.13 / 10.36 | 5.52 / 9.07 | 4.87 / 7.79 | 5.21 / 8.26 | 5.74 / 7.88 |
| `danger-text` | 7.19 / 7.41 | 6.34 / 6.55 | 5.71 / 5.74 | 5.03 / 4.93 | 5.38 / 5.22 | 5.93 / 4.99 |
| `info-text` | 7.78 / 8.66 | 6.86 / 7.66 | 6.18 / 6.71 | 5.45 / 5.76 | 5.83 / 6.11 | 6.42 / 5.83 |
| `border` | 4.32 / 4.84 | 3.81 / 4.28 | 3.44 / 3.75 | 3.03 / 3.22 | 3.24 / 3.41 | 3.57 / 3.26 |
| `border-control` | 4.32 / 4.84 | 3.81 / 4.28 | 3.44 / 3.75 | 3.03 / 3.22 | 3.24 / 3.41 | 3.57 / 3.26 |
| `focus` | 17.14 / 11.71 | 15.12 / 10.36 | 13.63 / 9.07 | 12.00 / 7.79 | 12.84 / 8.26 | 14.15 / 7.88 |

| Pair | Light / dark |
|---|---|
| `on-accent` on `accent` | 10.67 / 11.71 |
| `on-accent` on `accent-hover` | 12.04 / 13.22 |
| `on-accent` on `accent-active` | 8.56 / 9.40 |
| `accent` on `surface` | 1.61 / 11.71 |
| `accent-line` on `surface` | 17.14 / 11.71 |
| `on-brand` on `brand` | 17.14 / 13.70 |
| `on-success` on `success` | 6.56 / 10.04 |
| `on-warning` on `warning` | 6.95 / 7.70 |
| `on-danger` on `danger` | 7.19 / 7.41 |
| `on-info` on `info` | 7.78 / 8.66 |
| `success-text` on `success-tint` | 5.45 / 7.35 |
| `warning-text` on `warning-tint` | 6.16 / 8.86 |
| `danger-text` on `danger-tint` | 5.80 / 5.91 |
| `info-text` on `info-tint` | 6.31 / 6.58 |
| `accent-text` on `accent-tint` | 6.16 / 8.86 |
| `on-selection-focused` on `selection-focused` | 17.14 / 13.70 |
| `on-selection-unfocused` on `selection-unfocused` | 6.53 / 6.07 |
| `selection-focused` on `surface` | 17.14 / 13.70 |
| `selection-unfocused` on `surface` | 6.53 / 6.07 |
| `selection-cell` on `surface` | 17.14 / 11.71 |
| `rev-secondary` on `selection-focused` | 10.31 / 7.14 |
| `rev-line` on `selection-focused` | 5.26 / 4.76 |
| `rev-accent` on `selection-focused` | 10.67 / 6.75 |
| `rev-success` on `selection-focused` | 9.15 / 6.67 |
| `rev-warning` on `selection-focused` | 10.67 / 6.75 |
| `rev-danger` on `selection-focused` | 7.78 / 6.58 |
| `rev-info` on `selection-focused` | 7.89 / 7.31 |
| `separator` on `surface` | 1.61 / 1.64 |

| Category | `-on-fill` on `-fill` | `-line` on `surface` | `-text` on `-muted` |
|---|---|---|---|
| `blue` | 7.78 / 8.66 | 5.50 / 5.84 | 6.31 / 6.58 |
| `orange` | 6.71 / 9.17 | 4.41 / 5.73 | 6.09 / 7.67 |
| `teal` | 7.00 / 10.50 | 4.64 / 6.23 | 5.77 / 7.68 |
| `yellow` | 10.67 / 11.71 | 3.96 / 6.11 | 6.16 / 8.86 |
| `purple` | 8.26 / 8.25 | 5.75 / 4.74 | 6.56 / 6.46 |
| `pink` | 7.79 / 9.05 | 4.96 / 5.47 | 6.27 / 6.97 |
| `green` | 6.56 / 10.04 | 4.36 / 6.17 | 5.45 / 7.35 |
| `gray` | 6.53 / 7.22 | 4.32 / 5.12 | 6.47 / 6.91 |

Allowed below 4.5: `text-tertiary` and `text-disabled`, which the contract forbids for information. Below 3 and not needed to recognise a control: `separator` 1.6 / 1.6, and amber on white 1.6, which always has its dark box. The placeholder of a select while you hold the mouse button down is 4.2 / 4.0. We accept that.

`tokens/contrast.json`, our own pairs. The public ones come from `ui`. `hover` always has `surface` under it, because it is transparent on touch:

```json
{
  "pairs": [
    {"text": "cw.rev-secondary", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-accent", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-success", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-warning", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-danger", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-info", "grounds": ["ui.color.selection-focused"], "minimum": 4.5},
    {"text": "cw.rev-line", "grounds": ["ui.color.selection-focused"], "minimum": 3},
    {"text": "ui.color.text", "grounds": ["ui.color.selection-range"], "minimum": 4.5},
    {"text": "ui.color.text-secondary", "grounds": ["ui.color.selection-range"], "minimum": 4.5},
    {"text": "ui.color.success-text", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 4.5},
    {"text": "ui.color.success-text", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 4.5},
    {"text": "ui.color.success-text", "grounds": ["ui.color.surface", "ui.color.selected"], "minimum": 4.5},
    {"text": "ui.color.warning-text", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 4.5},
    {"text": "ui.color.warning-text", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 4.5},
    {"text": "ui.color.warning-text", "grounds": ["ui.color.surface", "ui.color.selected"], "minimum": 4.5},
    {"text": "ui.color.danger-text", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 4.5},
    {"text": "ui.color.danger-text", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 4.5},
    {"text": "ui.color.danger-text", "grounds": ["ui.color.surface", "ui.color.selected"], "minimum": 4.5},
    {"text": "ui.color.info-text", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 4.5},
    {"text": "ui.color.info-text", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 4.5},
    {"text": "ui.color.info-text", "grounds": ["ui.color.surface", "ui.color.selected"], "minimum": 4.5},
    {"text": "ui.color.border", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.border", "grounds": ["ui.color.sunken"], "minimum": 3},
    {"text": "ui.color.border-control", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.border-control", "grounds": ["ui.color.sunken"], "minimum": 3},
    {"text": "ui.color.border-control", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 3},
    {"text": "ui.color.border-control", "grounds": ["ui.color.surface", "ui.color.active"], "minimum": 3},
    {"text": "ui.color.border-control", "grounds": ["ui.color.surface", "ui.color.selected"], "minimum": 3},
    {"text": "cw.accent-line", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "cw.accent-line", "grounds": ["ui.color.sunken"], "minimum": 3},
    {"text": "ui.color.selection-cell", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.selection-focused", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.selection-unfocused", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.danger", "grounds": ["ui.color.surface"], "minimum": 3},
    {"text": "ui.color.text-placeholder", "grounds": ["ui.color.sunken"], "minimum": 4.5},
    {"text": "ui.color.text-placeholder", "grounds": ["ui.color.surface", "ui.color.hover"], "minimum": 4.5}
  ]
}
```

## 13. What the shared contract lacks

All changes are general. [contract-changes.md](contract-changes.md) puts the gaps of all designs together and decides. **Closed there before this design is built:** 1 (A2), 2 (A1), 10 (A6), 11 (A9). Later: 3 (E1), 4 (F1 and F2, without `tracking-ui`), 6 (C5), 8 (C3), 9 (E2, as a rule and not as a token). Rejected, and CSS does it: 5, 7.

| No. | Gap | Where | Change | Weight |
|---|---|---|---|---|
| 1 | **Placeholder text is too light in Firefox, in every design.** Firefox 162 paints no `::placeholder` rule that stands inside `@scope`. The browser's own look wins: 54% of the text colour. `getComputedStyle` still reports our colour, so a test that reads styles passes. MEASURED with the real CSS: Cupertino paints `#8A8A8A` (3.5:1) in place of `#707070`, Switchyard `#848381` in place of `#77726D`, Cellwork `#838483` in place of `#666B65` (our value at that moment) | every `packages/design-*/src/text-field.css`; `packages/ui/src/structure.css` | One rule outside all scopes in `structure.css`: `[data-slot='text-field-input']::placeholder { color: var(--ui-color-text-placeholder); opacity: 1 }`. A design changes the token on the input if it wants another colour. Tested in our copy: right in all three browsers. Test pixels, not styles. Same for later parts with a placeholder | High |
| 2 | **Density beats touch.** `[data-design][data-density='compact']` is stronger than `[data-design]` inside `@media (pointer: coarse)`. MEASURED in our copy on a touch screen: buttons of 20 px with compact and 40 with relaxed, instead of 48. Found by Pebblework too (its gap 10) | `tools/design-build/src/tokens.ts`, line 22 | Put the extra attribute in `:where()`, as Pebblework proposes. We tested another way with the same result: `[data-design='x'][data-density]` as the selector of `pointer`. Add a test for compact and relaxed with touch | High |
| 3 | Row heights in the plan are pixels (20, 24, 28, 32, 40). A row must be whole lines here. Same as G4 | `docs/research/components.md`, `List`, `Tree`, `DataTable`, `MatrixGrid`, `PivotTable` and the rest of G4 | `rowHeight?: 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'` from `--ui-row-*`. Default `--ui-row` | High, before batch 8 |
| 4 | Charts need patterns, dashes, direct names, line widths and **letter spacing** from the design. `ui` draws that text itself, and without the tracking a label is 5% too wide and off the grid. Extends G2 and G3 | `packages/ui/src/design/tokens.ts`, `definition.ts` | Options `chart.seriesMark` and `chart.seriesLabels`; tokens `line-thin`, `line-regular`, `line-strong`, and `tracking-ui` (a dimension, 0 for most designs) | High, before batch 13 |
| 5 | A space token is one number for across and down. A design with a cell that is not square must override `Stack` by hand, and later `Grid` and `Container` | `packages/ui/src/structure.css`, rules of `stack`, later `grid` | Read `column-gap` from `--ui-space-inline-*` with the normal token as fallback: `var(--ui-space-inline-md, var(--ui-space-md))`. Optional tokens, so no design has to change | Medium, before batch 4 |
| 6 | A title in the edge needs the title to be the first child of its box. Dialog, Field and FormSection do that | `Card`, `Popover`, `ChartFrame`, `Fieldset`, `Code` in `components.md` | Write it down as a rule for components with a title: header first, and a slot of its own for the title | Medium |
| 7 | The distance between a select and its list is fixed at 4 px. We join them with a negative margin | `packages/ui/src/select/select.tsx`, `sideOffset={4}` | Option `select.offset` in `DesignOptions`, next to `overlapTrigger`; later for `Menu` and `Combobox` too | Low |
| 8 | The list item of the sidebar has no slot, so tree lines must select `li` | `packages/ui/src/sidebar/sidebar.tsx`, `sidebar.spec.ts` | Slot `sidebar-list-item`. The later `Tree` needs one too | Low |
| 9 | Status and dim text on a selected row have no public token. We use private ones and map them. A chart, icon or cell drawn by the app on such a row cannot read them | `packages/ui/src/design/tokens.ts` | `color-on-selection-focused-secondary`. Write the rule down: a design maps the public status tokens again inside a selected row, and components read only public tokens there | Low |
| 10 | The path repeats the page title. We hide the last crumb with CSS and leave a slash at the end | `packages/ui/src/app-shell/app-shell.tsx`; C1 and C3 of linear.md | `appShell.breadcrumbs: 'parents'` (A6). C3 of linear.md as first written was not enough: it only looked at a path and a title in the same row, and ours stand in two | Low |
| 11 | A design can undo `truncate` without a message, by `text-wrap` in its own CSS. Both designs repair it by hand | `packages/ui/src/structure.css`, `[data-truncate]`; `tools/design-build/src/check-designs.ts` | Let `pnpm check` ask for `text-wrap-style`, or test `truncate` in each design | Low |
| 12 | **Three tests of the repo want movement**: `tokens.test.ts` looks for `@media (prefers-reduced-motion: reduce)`, and `design-provider.test.tsx` wants a time above 0 ("movement stops", `useResolvedTokens`). Here every time is 0, and the token check refuses a `motion` modifier that changes nothing. So these tests fail for this design (MEASURED) | `tests/tools/tokens.test.ts`, `tests/components/design-provider.test.tsx` | Let the tests read the times of the design first: with all times 0, assert that nothing moves in both settings | High, with the package |

Already planned and needed: the states `checked`, `indeterminate`, `dragging`, `target`, `empty` and `complete`, and `data-selection-edge` for selected neighbours in a virtual list (linear.md, part 9).

**Solved without a change:** title without a size, brackets, closed boxes for consumers, touch in whole cells, forced colours.

## 14. Visual rubric

0 = no, 1 = partly, 2 = yes. 42 checks, 84 points. Pass is 90% (76), with **no zero on a bold item**. Look at 1440x900 in light and dark at 2x, 390 px with touch, and all three densities.

**Grid**

1. **Every run of Latin text is a whole number of cells wide, in three browsers and at ratios 1, 1.25, 1.5 and 2.**
2. **All rows and controls are whole half lines high.**
3. Text of neighbouring boxes sits on the same lines.
4. Columns of numbers line up digit by digit, also in bold rows.
5. **On one page there is one text size. Only reading text has 16/24.**
6. Bold text does not move what comes after it.
7. Icons take two cells and stand in the middle of the line.

**Lines and boxes**

8. **No radius, shadow or blur anywhere.** The radio button is the only curve.
9. Each box has its title in the top edge, with one cell of ground on both sides.
10. The gap behind a title has the colour of its ground, also in dialogs and on `sunken`.
11. Only dialogs, drawers and the title line are double.
12. Corners meet: no gap and no double line where two boxes touch.
13. Tree lines connect, and end at the last page.

**Order on the page**

14. **In a blurred picture the page title is the first thing you see, the main button the second.**
15. Title plate and selected page look like family.
16. **At most one amber button per area.**
17. The status line is one ground over sidebar and content.
18. The path does not show the title twice.
19. At 820 px nothing is cut and nothing sticks out.

**Controls**

20. **Someone who does not know terminals points at every button on the page.**
21. Quiet buttons have ground and brackets; ghosts have brackets only.
22. **Hover, focus and selected are three looks. Put together, all three are visible.**
23. The ring is visible on an amber button, on a plate and on a grey ground, in both modes.
24. Active closes the box.
25. A disabled control has no ground.
26. Read only, disabled and wrong fields differ without colour.
27. The open select shares one line with its list.
28. Relaxed and touch have full boxes.

**Text and languages**

29. **No name is cut in buttons, menus, labels and navigation. Try "Zahlungsbestätigung herunterladen" in 256 px.**
30. A wrapped label keeps its icon beside it.
31. A long label of a field does not cover its value.
32. Mirrored, everything is at the other side, with the tree lines connected.
33. Arabic letters join.

**Data**

34. Compact shows at least 35 rows on 1440x900 without the header bars.
35. A selected row keeps its status readable, with mark and word.
36. **Charts can be read in grey: pattern or name, not only colour.**
37. Load bars are whole cells, and the number stands beside them.

**Access**

38. **All contrast pairs pass, with the check of the repo.**
39. **A screen reader reads no bracket, line or triangle.**
40. In forced colours every button has an edge and every selection is visible (Chromium and Firefox; WebKit does not repaint).
41. With more contrast all brackets are closed.
42. **No name, logo, theme or picture of a company or program.**

We did not give our own pictures a total: the score must come from someone who did not draw them. What we already know is not a 2: 3 (a field of 40 px next to a button of 30 px), 14 (next to a large amber button the title is a close second) and 37 (blocks are rounded to a whole cell, so the number beside them is needed).

## 15. Order of work

1. The contract changes A1 to A9, with their ADR (decision 6 of the owner). Without them the layout of part 6 does not compile.
2. Package, tokens and `contrast.json` from parts 3, 4 and 12. Then `pnpm gen`.
3. `design-root`, `text`, `button`, `icon-button`. Look at the kit in three browsers before going on: the grid is right here or nowhere.
4. `text-field`, `field`, `select`, `menu`, `form-section`, dialogs.
5. `sidebar`, `breadcrumbs`, `toolbar`, `tooltip`, `app-shell`.
6. A test for the grid: check 1 and 2 of the rubric in the three browsers. It belongs to this design, not to `ui`. Ours was 25 lines: walk over all text nodes, measure with a `Range`, compare with the cell.
7. The rubric, by someone who did not build it.

## 16. Limits

- A package in a scratch copy, not in the repo: `pnpm run ci` as a whole was not run.
- *New* components are drawings with invented markup.
- Hyphens: German words were split at a syllable in Chromium, WebKit and Firefox on a Mac. Other systems need a word list for the language. Without one, a word breaks at any letter. Safari does not know `hyphenate-limit-chars` (ASSUMED), so there also shorter words may split.
- Windows, Linux, real phones and real screen readers: not tested. Text on Windows is often drawn at whole pixels; -0.4 px of tracking may look uneven at ratio 1 there. If so, the plan is `font-size: 13.3333px` without tracking, which gives 7.998 to 8.000 px.
- The rules for what is not built are ASSUMED until someone draws them.

## 17. Sources

npm registry: [`@fontsource/jetbrains-mono`](https://www.npmjs.com/package/@fontsource/jetbrains-mono), [`@fontsource-variable/jetbrains-mono`](https://www.npmjs.com/package/@fontsource-variable/jetbrains-mono). [MDN browser compatibility data](https://github.com/mdn/browser-compat-data) for `content`. WCAG 2.2, [2.5.8 Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). All else: our own measurements and `packages/ui/src`.

## Appendix A. The CSS that made the pictures

Complete: these files passed `checkDesign`. Token values are in parts 3 and 4, so `tokens.gen.css` is left out. To save room the wrapper of each file is written once:

```css
@layer components {
  @scope ([data-design='cellwork']) to (:scope [data-design]) {
    /* the rules of the file */
  }
}
```

### design-root.css

```css
:scope:is(:root, [data-slot='design-root'], [data-slot='portal-scope'], [data-slot='app-shell']) {
  --cw-ground: var(--ui-color-surface);

  color: var(--ui-color-text);
  font-family: var(--ui-font-ui);
  font-size: var(--ui-text-ui-md);
  font-style: normal;
  font-synthesis: none;
  font-weight: var(--ui-weight-regular);
  font-variant: normal;
  font-variant-ligatures: none;
  line-height: var(--ui-leading-ui-md);
  /* JetBrains Mono is 0.6 em wide. This brings every character to a whole cell. */
  letter-spacing: var(--cw-tracking);
  text-align: start;
  text-transform: none;
  accent-color: var(--ui-color-accent);
  caret-color: auto;
  cursor: auto;
  scrollbar-color: var(--ui-color-border-control) transparent;
  -webkit-font-smoothing: auto;
  -webkit-tap-highlight-color: transparent;
}

/* Joined scripts come from another font. Less space between letters would push them over each other. */
:lang(ar, fa, ur, he, yi, syr, hi, bn, th) {
  letter-spacing: normal;
}

:scope:root,
:scope[data-slot='design-root'][data-painted] {
  background: var(--ui-color-canvas);
}

::selection {
  background: var(--ui-color-text-selection);
}

/* The space tokens count half lines. Across, the same names count cells. */
[data-slot='stack'][data-direction='row'] {
  column-gap: calc(2 * var(--cw-cell));

  &[data-gap='none'] {
    column-gap: 0;
  }

  &:is([data-gap='xs'], [data-gap='sm']) {
    column-gap: var(--cw-cell);
  }

  &[data-gap='xl'] {
    column-gap: calc(3 * var(--cw-cell));
  }

  &[data-gap='2xl'] {
    column-gap: calc(4 * var(--cw-cell));
  }
}

[data-icon='spinner'] {
  animation-timing-function: steps(8);
}
```

### text.css

```css
[data-slot='text'] {
  color: var(--ui-color-text);
  overflow-wrap: break-word;

  &[data-variant='body'] {
    text-wrap-style: pretty;
  }

  &[data-variant='caption'] {
    color: var(--ui-color-text-secondary);
  }

  &[data-variant='label'] {
    font-weight: var(--ui-weight-regular);
  }

  /* Bold with a line that runs to the edge. */
  &[data-variant='heading'] {
    display: flex;
    gap: var(--cw-cell);
    align-items: center;
    font-weight: var(--ui-weight-strong);

    &::after {
      flex: 1;
      min-inline-size: calc(2 * var(--cw-cell));
      border-block-start: 1px solid var(--ui-color-border);
      content: '';
    }
  }

  /* The same plate as the title in the bar. */
  &[data-variant='title'] {
    inline-size: fit-content;
    padding: var(--cw-half) calc(2 * var(--cw-cell)) var(--cw-half) var(--cw-cell);
    border-inline-start: var(--cw-cell) solid var(--ui-color-accent);
    background: var(--ui-color-selection-focused);
    color: var(--ui-color-on-selection-focused);
    font-weight: var(--ui-weight-strong);

    /* A tone keeps its meaning on the plate, in the colours of the other side. */
    --ui-color-text-secondary: var(--cw-rev-secondary);
    --ui-color-accent-text: var(--cw-rev-accent);
    --ui-color-success-text: var(--cw-rev-success);
    --ui-color-warning-text: var(--cw-rev-warning);
    --ui-color-danger-text: var(--cw-rev-danger);
  }

  &[data-variant='code'] {
    inline-size: fit-content;
    background: var(--ui-color-sunken);
  }

  /* The reading cell: 9 by 24. */
  &[data-variant='reading'] {
    max-inline-size: 68ch;
    font-size: var(--ui-text-reading-md);
    letter-spacing: var(--cw-reading-tracking);
    line-height: var(--ui-leading-reading-md);
    text-wrap-style: pretty;
  }

  &[data-tone='default'] {
    font-style: normal;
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

### button.css

```css
[data-slot='button'] {
  --_face: var(--ui-color-sunken);
  --_line: var(--ui-color-border-control);
  --_text: var(--ui-color-text);
  --_tick: var(--cw-tick);
  --_height: var(--ui-control-md);

  gap: var(--cw-cell);
  min-block-size: var(--_height);
  padding: calc((var(--_height) - var(--cw-line)) / 2) calc(2 * var(--cw-cell));
  background:
    linear-gradient(var(--_line) 0 0) left top / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right top / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left bottom / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right bottom / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left / 1px 100% no-repeat,
    linear-gradient(var(--_line) 0 0) right / 1px 100% no-repeat,
    var(--_face);
  color: var(--_text);
  cursor: pointer;
  text-align: center;
  user-select: none;

  &:is(:hover, [data-look='hover']) {
    --_face: linear-gradient(var(--ui-color-hover) 0 0) var(--ui-color-sunken);
    --_line: var(--_text);
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-active);
    --_line: var(--_text);
    --_tick: 100%;
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    box-shadow: 0 0 0 3px var(--ui-color-focus);
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }

  /* A target of 20 px is too small to hit. This makes it 24 px without a change to the eye. */
  &::after {
    position: absolute;
    inset-block: min(0px, (100% - var(--ui-target-size)) / 2);
    inset-inline: 0;
    content: '';
  }
}

[data-slot='button'][data-variant='primary'] {
  --_face: var(--ui-color-accent);
  --_line: var(--cw-accent-line);
  --_text: var(--ui-color-on-accent);
  --_tick: 100%;

  font-weight: var(--ui-weight-strong);

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-accent-hover);
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-accent-active);
  }

  /* An amber ring on an amber button needs a line between them, in the dark most of all. */
  &:is(:focus-visible, [data-look='focus']) {
    box-shadow: 0 0 0 3px var(--ui-color-focus), inset 0 0 0 2px var(--_text);
  }

  &[data-tone='danger'] {
    --_face: var(--ui-color-danger);
    --_line: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);

    &:is(:hover, :active, [data-look='hover'], [data-look='active']) {
      --_line: var(--ui-color-text);
      text-decoration: underline;
    }
  }
}

[data-slot='button'][data-variant='ghost'] {
  --_face: linear-gradient(transparent 0 0);
  --_inset: 2px;

  background:
    linear-gradient(var(--_line) 0 0) left var(--_inset) top calc(50% - 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) top calc(50% - 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left var(--_inset) top calc(50% + 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) top calc(50% + 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left var(--_inset) center / 1px 17px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) center / 1px 17px no-repeat,
    var(--_face);

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-active);
  }
}

[data-slot='button'][data-size='xs'] {
  --_height: var(--ui-control-xs);

  padding-inline: var(--cw-cell);
}

[data-slot='button'][data-size='sm'] {
  --_height: var(--ui-control-sm);
}

[data-slot='button'][data-size='lg'] {
  --_height: var(--ui-control-lg);

  padding-inline: calc(3 * var(--cw-cell));
}

[data-slot='button-icon'] {
  block-size: var(--cw-line);
}

/* Two lines of text start next to their icon. */
[data-slot='button-icon'] + [data-slot='button-label'] {
  text-align: start;
}

/* Never cut: long words go on the next line and the button grows by one line. */
[data-slot='button-label'] {
  overflow: visible;
  overflow-wrap: anywhere;
  text-wrap-style: balance;
  white-space: normal;
}

[data-slot='button'][data-disabled]:not([data-loading]) {
  --_face: linear-gradient(transparent 0 0);
  --_line: var(--ui-color-text-disabled);
  --_text: var(--ui-color-text-disabled);
  --_tick: var(--cw-tick);

  cursor: default;
  font-weight: var(--ui-weight-regular);
  text-decoration: none;
}

[data-slot='button'][data-loading] {
  cursor: progress;

  > :is([data-slot='button-label'], [data-slot='button-icon']) {
    opacity: 0;
  }
}

[data-slot='button-spinner'] {
  color: inherit;
}

@media (forced-colors: active) {
  [data-slot='button'] {
    --_line: ButtonText;

    /* The brackets are gradients, and Firefox drops those here. A real line takes over. */
    outline: 1px solid ButtonText;
    outline-offset: -1px;

    &:is(:focus-visible, [data-look='focus']) {
      outline: 3px solid Highlight;
      outline-offset: 1px;
    }

    &[data-variant='primary']:not([data-disabled]) {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    &[data-disabled]:not([data-loading]) {
      --_line: GrayText;

      outline-color: GrayText;

      color: GrayText;
    }
  }
}
```

### icon-button.css

```css
/* Always four cells: bracket, icon of two cells, bracket. */
[data-slot='icon-button'] {
  --_face: linear-gradient(transparent 0 0);
  --_line: var(--ui-color-border-control);
  --_text: var(--ui-color-text);
  --_tick: var(--cw-tick);
  --_height: var(--ui-control-md);
  --_width: max(4 * var(--cw-cell), round(up, var(--ui-target-size), var(--cw-cell)));
  --_inset: calc((var(--_width) - 4 * var(--cw-cell)) / 2 + 2px);

  position: relative;
  inline-size: var(--_width);
  block-size: var(--_height);
  background:
    linear-gradient(var(--_line) 0 0) left var(--_inset) top calc(50% - 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) top calc(50% - 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left var(--_inset) top calc(50% + 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) top calc(50% + 8px) / 4px 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left var(--_inset) center / 1px 17px no-repeat,
    linear-gradient(var(--_line) 0 0) right var(--_inset) center / 1px 17px no-repeat,
    var(--_face);
  color: var(--_text);
  cursor: pointer;

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-hover);
    --_line: var(--_text);
  }

  &:is(:active, [data-look='active']) {
    --_face: var(--ui-color-active);
    --_line: var(--_text);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    box-shadow: 0 0 0 3px var(--ui-color-focus);
  }

  &[data-tone='danger'] {
    --_text: var(--ui-color-danger-text);
  }

  &[data-pressed] {
    --_face: var(--ui-color-accent-tint);
    --_line: var(--ui-color-accent-text);
    --_text: var(--ui-color-accent-text);
  }

  &::after {
    position: absolute;
    inset-block: min(0px, (100% - var(--ui-target-size)) / 2);
    inset-inline: 0;
    content: '';
  }
}

[data-slot='icon-button']:is([data-variant='secondary'], [data-variant='primary'], [data-pressed]) {
  background:
    linear-gradient(var(--_line) 0 0) left top / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right top / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left bottom / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) right bottom / min(var(--_tick), 100%) 1px no-repeat,
    linear-gradient(var(--_line) 0 0) left / 1px 100% no-repeat,
    linear-gradient(var(--_line) 0 0) right / 1px 100% no-repeat,
    var(--_face);
}

[data-slot='icon-button'][data-variant='secondary']:not([data-pressed], :hover, :active, [data-look='hover'], [data-look='active']) {
  --_face: var(--ui-color-sunken);
}

[data-slot='icon-button'][data-pressed] {
  --_tick: 100%;
}

[data-slot='icon-button'][data-variant='primary'] {
  --_face: var(--ui-color-accent);
  --_line: var(--cw-accent-line);
  --_text: var(--ui-color-on-accent);
  --_tick: 100%;

  &:is(:hover, [data-look='hover']) {
    --_face: var(--ui-color-accent-hover);
  }

  &:is(:active, [data-look='active'], [data-pressed]) {
    --_face: var(--ui-color-accent-active);
  }

  &[data-tone='danger'] {
    --_face: var(--ui-color-danger);
    --_line: var(--ui-color-danger);
    --_text: var(--ui-color-on-danger);
  }
}

[data-slot='icon-button'][data-size='xs'] {
  --_height: var(--ui-control-xs);
  --_width: max(3 * var(--cw-cell), round(up, var(--ui-target-size), var(--cw-cell)));
  --_inset: 0px;
}

[data-slot='icon-button'][data-size='sm'] {
  --_height: var(--ui-control-sm);
}

[data-slot='icon-button'][data-size='lg'] {
  --_height: var(--ui-control-lg);
  --_width: max(5 * var(--cw-cell), round(up, var(--ui-target-size), var(--cw-cell)));
}

[data-slot='icon-button-icon'] {
  block-size: var(--cw-line);
}

[data-slot='icon-button'][data-disabled]:not([data-loading]) {
  --_face: linear-gradient(transparent 0 0);
  --_line: var(--ui-color-text-disabled);
  --_text: var(--ui-color-text-disabled);

  cursor: default;
}

[data-slot='icon-button'][data-loading] {
  cursor: progress;
}

@media (forced-colors: active) {
  [data-slot='icon-button'] {
    --_line: ButtonText;

    /* The brackets are gradients, and Firefox drops those here. A real line takes over. */
    outline: 1px solid ButtonText;
    outline-offset: -1px;

    &:is([data-pressed], [data-variant='primary']):not([data-disabled]) {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    &:is(:focus-visible, [data-look='focus']) {
      outline: 3px solid Highlight;
      outline-offset: 1px;
    }

    &[data-disabled]:not([data-loading]) {
      --_line: GrayText;

      outline-color: GrayText;

      color: GrayText;
    }
  }
}
```

### field.css

```css
/* The label is the title of the box: it sits in the top edge, on the ground of whatever is around it. */
[data-slot='field'] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;

  &:is([data-appearance='cell'], [data-appearance='chip']) {
    block-size: 100%;
  }
}

/* In a cell or chip `ui` hides the label, and it must stay hidden. */
[data-slot='field-label']:not([data-visually-hidden]) {
  position: relative;
  z-index: 1;
  justify-self: start;
  margin-block-end: calc(-1 * var(--cw-half));
  margin-inline: var(--cw-cell) calc(2 * var(--cw-cell));
  padding-inline: var(--cw-cell);
  background: var(--cw-ground);
  color: var(--ui-color-text-secondary);
  hyphenate-limit-chars: 14 5 5;
  hyphens: auto;
  overflow-wrap: anywhere;

  [data-slot='field']:focus-within > & {
    color: var(--ui-color-text);
    font-weight: var(--ui-weight-strong);
  }
}

[data-slot='field-required'] {
  margin-inline-start: var(--cw-cell);
  color: var(--ui-color-danger-text);
  font-weight: var(--ui-weight-strong);
}

[data-slot='field-description'],
[data-slot='field-error'] {
  margin-inline: calc(2 * var(--cw-cell)) 0;
  color: var(--ui-color-text-secondary);
  text-wrap-style: pretty;
}

[data-slot='field-error'] {
  display: flex;
  gap: var(--cw-cell);
  color: var(--ui-color-danger-text);

  > [data-slot='icon'] {
    block-size: var(--cw-line);
  }
}

[data-slot='field-error-text'] {
  min-inline-size: 0;
}

[data-slot='field'][data-orientation='vertical']:not([data-appearance='cell'], [data-appearance='chip'])
  > [data-slot='field-control']
  > :is([data-slot='text-field'], [data-slot='select-trigger']) {
  min-block-size: var(--cw-field);
  padding-block: calc(var(--cw-half) - 1px) max(0px, var(--cw-field) - var(--cw-line) - var(--cw-half) - 1px);
}

[data-slot='field'][data-orientation='horizontal']:not([data-appearance='cell'], [data-appearance='chip']) {
  grid-template-columns: minmax(14ch, 1fr) minmax(0, 2fr);
  column-gap: calc(2 * var(--cw-cell));

  > [data-slot='field-label'] {
    margin: calc((var(--ui-control-md) - var(--cw-line)) / 2) 0 0;
    padding: 0;
    background: none;
  }

  > :not([data-slot='field-label']) {
    grid-column: 2;
  }

  > :is([data-slot='field-description'], [data-slot='field-error']) {
    margin-inline: 0;
  }
}

[data-slot='field'][data-disabled] > [data-slot='field-label'] {
  color: var(--ui-color-text-disabled);
}

[data-slot='field'][data-invalid] > [data-slot='field-label'] {
  color: var(--ui-color-danger-text);
}

[data-slot='field-control'] {
  grid-column: 1;
}
```

### text-field.css

```css
[data-slot='text-field'] {
  --_edge: var(--ui-color-border-control);
  --_height: var(--ui-control-md);

  position: relative;
  min-block-size: var(--_height);
  padding-inline: calc(2 * var(--cw-cell) - 1px);
  border: 1px solid var(--_edge);
  background: var(--cw-ground);
  color: var(--ui-color-text);
  cursor: text;
  isolation: isolate;

  /* The pointer target may be larger than the picture: 48 px for a finger. */
  &:not([data-appearance='cell'])::after {
    position: absolute;
    z-index: -1;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }

  &:is(:focus-within, [data-look='focus']) {
    border-color: transparent;
    outline: 2px solid var(--ui-color-accent);
    outline-offset: -1px;
    box-shadow: 0 0 0 2px var(--ui-color-focus);
  }
}

[data-slot='text-field'][data-size='xs'] {
  --_height: var(--ui-control-xs);

  padding-inline: calc(var(--cw-cell) - 1px);
}

[data-slot='text-field'][data-size='sm'] {
  --_height: var(--ui-control-sm);
}

[data-slot='text-field'][data-size='lg'] {
  --_height: var(--ui-control-lg);
}

[data-slot='text-field-input'] {
  block-size: calc(var(--cw-line) - 2px);
  /* Not on the scope: a design inside this one would inherit it. */
  caret-shape: block;
  outline: none;
}

[data-slot='text-field-prefix'] {
  margin-block: -1px;
  margin-inline-end: var(--cw-cell);
  color: var(--ui-color-text-secondary);
}

[data-slot='text-field-suffix'] {
  margin-block: -1px;
  margin-inline-start: var(--cw-cell);
  color: var(--ui-color-text-secondary);
}

[data-slot='text-field-clear'] {
  position: relative;
  inline-size: calc(2 * var(--cw-cell));
  block-size: calc(var(--cw-line) - 2px);
  margin-inline-start: var(--cw-cell);
  color: var(--ui-color-text-secondary);
  cursor: pointer;

  &::after {
    position: absolute;
    inset: calc((100% - var(--ui-target-size)) / 2);
    content: '';
  }

  &:hover {
    background: var(--ui-color-hover);
    color: var(--ui-color-text);
  }
}

[data-slot='text-field'][data-kind='search'] {
  padding-inline-start: calc(var(--cw-cell) - 1px);
}

[data-slot='text-field'][data-appearance='cell'] {
  min-block-size: 100%;
  padding-inline: var(--cw-cell);
  border: 0;
  background: none;

  &:is(:focus-within, [data-look='focus']) {
    outline: 2px solid var(--ui-color-selection-cell);
    outline-offset: -2px;
    box-shadow: none;
  }
}

[data-slot='text-field'][data-appearance='chip'] {
  --_line: var(--_edge);

  flex: none;
  inline-size: auto;
  max-inline-size: 100%;
  padding-inline: calc(var(--cw-cell) - 1px);
  border-color: transparent;
  background:
    linear-gradient(var(--_line) 0 0) left top / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right top / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) left bottom / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right bottom / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) left / 1px 100% no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right / 1px 100% no-repeat border-box,
    var(--_face, var(--ui-color-sunken));

  > [data-slot='text-field-input'] {
    field-sizing: content;
    min-inline-size: 6ch;
    max-inline-size: 32ch;
  }
}

/* Nothing to fill in: no box, one line below. */
[data-slot='text-field'][data-readonly] {
  border-color: transparent;
  border-block-end-color: var(--ui-color-separator);
}

[data-slot='text-field'][data-disabled] {
  border-style: dotted;
  color: var(--ui-color-text-disabled);
  cursor: default;

  > * {
    color: inherit;
  }

  > [data-slot='text-field-input'] {
    --ui-color-text-placeholder: currentcolor;
  }
}

[data-slot='text-field']:is([data-invalid], :has(> [data-invalid])) {
  --_edge: var(--ui-color-danger);

  outline: 1px solid var(--_edge);
  outline-offset: -2px;

  &:is(:focus-within, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    outline-offset: -1px;
    box-shadow: 0 0 0 2px var(--_edge);
  }
}

@media (forced-colors: active) {
  [data-slot='text-field'] {
    &:is(:focus-within, [data-look='focus']) {
      outline-color: Highlight;
    }

    &[data-disabled] {
      border-color: GrayText;
      color: GrayText;
    }

    &:is([data-invalid], :has(> [data-invalid])) {
      border-width: 2px;
    }
  }
}
```

### select.css

```css
[data-slot='select-trigger'] {
  --_edge: var(--ui-color-border-control);
  --_height: var(--ui-control-md);

  position: relative;
  gap: var(--cw-cell);
  min-block-size: var(--_height);
  padding-inline: calc(2 * var(--cw-cell) - 1px) calc(var(--cw-cell) - 1px);
  border: 1px solid var(--_edge);
  background: var(--cw-ground);
  color: var(--ui-color-text);
  cursor: pointer;
  user-select: none;

  /* The pointer target may be larger than the picture: 48 px for a finger. */
  &:not([data-appearance='cell'])::after {
    position: absolute;
    inset: min(0px, (100% - var(--ui-target-size)) / 2 - 1px) 0;
    content: '';
  }

  &:is(:hover, [data-popup-open], [data-look='hover']) {
    --_edge: var(--ui-color-text);

    background: linear-gradient(var(--ui-color-hover) 0 0) var(--cw-ground);
  }

  &:is(:active, [data-look='active']) {
    --_edge: var(--ui-color-text);

    background: var(--ui-color-active);
  }

  &:is(:focus-visible, [data-look='focus']) {
    border-color: transparent;
    outline: 2px solid var(--ui-color-accent);
    outline-offset: -1px;
    box-shadow: 0 0 0 2px var(--ui-color-focus);
  }
}

[data-slot='select-value'] {
  margin-block: -1px;

  [data-placeholder] > & {
    color: var(--ui-color-text-placeholder);
  }
}

[data-slot='select-icon'] {
  block-size: calc(var(--cw-line) - 2px);
  color: var(--ui-color-text-secondary);

  [data-popup-open] > & {
    rotate: 180deg;
  }
}

[data-slot='select-trigger'][data-size='xs'] {
  --_height: var(--ui-control-xs);

  padding-inline-start: calc(var(--cw-cell) - 1px);
}

[data-slot='select-trigger'][data-size='sm'] {
  --_height: var(--ui-control-sm);
}

[data-slot='select-trigger'][data-size='lg'] {
  --_height: var(--ui-control-lg);
}

[data-slot='select-trigger'][data-appearance='cell'] {
  min-block-size: 100%;
  padding-inline: var(--cw-cell);
  border: 0;

  &:is(:focus-visible, [data-look='focus']) {
    outline-color: var(--ui-color-selection-cell);
    outline-offset: -2px;
    box-shadow: none;
  }
}

[data-slot='select-trigger'][data-appearance='chip'] {
  --_line: var(--_edge);

  inline-size: auto;
  max-inline-size: 100%;
  padding-inline: calc(var(--cw-cell) - 1px);
  border-color: transparent;
  background:
    linear-gradient(var(--_line) 0 0) left top / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right top / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) left bottom / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right bottom / min(var(--cw-tick), 100%) 1px no-repeat border-box,
    linear-gradient(var(--_line) 0 0) left / 1px 100% no-repeat border-box,
    linear-gradient(var(--_line) 0 0) right / 1px 100% no-repeat border-box,
    var(--_face, var(--ui-color-sunken));
}

[data-slot='select-trigger'][data-readonly] {
  border-color: transparent;
  border-block-end-color: var(--ui-color-separator);
  background: none;
  cursor: default;

  > [data-slot='select-icon'] {
    visibility: hidden;
  }
}

[data-slot='select-trigger'][data-disabled] {
  --_edge: var(--ui-color-text-disabled);

  border-style: dotted;
  background: none;
  color: var(--ui-color-text-disabled);
  cursor: default;

  > :is([data-slot='select-value'], [data-slot='select-icon']) {
    color: inherit;
  }
}

[data-slot='select-trigger'][data-invalid] {
  --_edge: var(--ui-color-danger);

  outline: 1px solid var(--_edge);
  outline-offset: -2px;

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    outline-offset: -1px;
    box-shadow: 0 0 0 2px var(--_edge);
  }
}

/* ---- The list ---- */

[data-slot='select-positioner'] {
  outline: none;
}

[data-slot='select-popup'] {
  min-inline-size: var(--anchor-width);
  padding-block: calc(var(--cw-half) - 1px);
  border: 1px solid var(--ui-color-border);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  outline: none;

  /* The list hangs on the field: line against line, and it never covers the field. `ui` leaves 4 px. */
  &[data-side='bottom'] {
    margin-block-start: -4px;
  }

  &[data-side='top'] {
    margin-block-end: -4px;
  }

  &:is([data-size='xs'], [data-size='sm']) {
    padding-block: 0;
  }
}

[data-slot='select-list'] {
  max-block-size: min(12 * var(--ui-row-md), var(--available-height));
  outline: none;
  scroll-padding-block: var(--cw-line);
  scrollbar-width: thin;
}

[data-slot='select-group'] + [data-slot='select-group'] {
  margin-block-start: var(--cw-half);
}

/* A group name with a line that runs to the edge. */
[data-slot='select-group-label'] {
  display: flex;
  gap: var(--cw-cell);
  align-items: center;
  padding-inline: var(--cw-cell) 0;
  color: var(--ui-color-text-secondary);

  &::after {
    flex: 1;
    border-block-start: 1px solid var(--ui-color-border);
    content: '';
  }
}

[data-slot='select-item'] {
  display: grid;
  grid-template-columns: calc(2 * var(--cw-cell)) minmax(0, 1fr);
  column-gap: var(--cw-cell);
  align-content: center;
  min-block-size: var(--cw-nav-row);
  padding-inline: var(--cw-cell) calc(2 * var(--cw-cell));
  outline: none;
  cursor: default;
  user-select: none;

  &[data-selected] {
    font-weight: var(--ui-weight-strong);
  }

  &[data-highlighted] {
    --ui-color-text: var(--ui-color-on-selection-focused);
    --ui-color-text-secondary: var(--cw-rev-secondary);
    --ui-color-text-tertiary: var(--cw-rev-line);
    --ui-color-border: var(--cw-rev-line);
    --ui-color-border-control: var(--cw-rev-line);
    --ui-color-accent-text: var(--cw-rev-accent);
    --ui-color-success-text: var(--cw-rev-success);
    --ui-color-warning-text: var(--cw-rev-warning);
    --ui-color-danger-text: var(--cw-rev-danger);
    --ui-color-info-text: var(--cw-rev-info);

    background: var(--ui-color-selection-focused);
    color: var(--ui-color-on-selection-focused);
  }

  &[data-disabled] {
    color: var(--ui-color-text-disabled);
  }
}

[data-slot='select-item-indicator'] {
  grid-area: 1 / 1;
  display: inline-flex;
  align-items: center;
  block-size: var(--cw-line);
  visibility: hidden;

  [data-selected] > & {
    visibility: visible;
  }
}

[data-slot='select-item-text'] {
  grid-area: 1 / 2;
  hyphenate-limit-chars: 14 5 5;
  hyphens: auto;
  overflow-wrap: anywhere;
}

[data-slot='select-item-description'] {
  grid-area: 2 / 2;
  color: var(--ui-color-text-secondary);
  font-weight: var(--ui-weight-regular);

  [data-disabled] > & {
    color: inherit;
  }
}

[data-slot='select-scroll-arrow'] {
  block-size: var(--cw-line);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text-secondary);
}

@media (forced-colors: active) {
  [data-slot='select-trigger'] {
    &:is(:focus-visible, [data-look='focus']) {
      outline-color: Highlight;
    }

    &[data-disabled] {
      border-color: GrayText;
      color: GrayText;
    }

    &[data-invalid] {
      border-width: 2px;
    }
  }

  [data-slot='select-item'][data-highlighted] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;

    > * {
      color: inherit;
    }
  }

  [data-slot='select-item'][data-disabled] {
    color: GrayText;
  }
}
```

### menu.css

```css
[data-slot='menu-positioner'] {
  outline: none;
}

[data-slot='menu'] {
  min-inline-size: calc(24 * var(--cw-cell));
  padding-block: calc(var(--cw-half) - 1px);
  border: 1px solid var(--ui-color-border);
  background: var(--ui-color-overlay);
  color: var(--ui-color-text);
  outline: none;
  scrollbar-width: thin;
}

[data-slot='menu-item'] {
  gap: var(--cw-cell);
  min-block-size: var(--cw-nav-row);
  padding-inline: calc(2 * var(--cw-cell));
  outline: none;
  cursor: pointer;
  user-select: none;

  &[data-tone='danger'] {
    color: var(--ui-color-danger-text);
  }

  /* The plate, as in the list of a select. */
  &[data-highlighted]:not([data-disabled]) {
    --ui-color-text: var(--ui-color-on-selection-focused);
    --ui-color-text-secondary: var(--cw-rev-secondary);
    --ui-color-danger-text: var(--cw-rev-danger);

    background: var(--ui-color-selection-focused);

    &:not([data-tone='danger']) {
      color: var(--ui-color-on-selection-focused);
    }
  }

  &[data-disabled] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: default;
  }
}

/* The tick stands at the end, where it does not push the names to the side. */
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

/* A name is never cut. It goes on below itself. */
[data-slot='menu-item-label'] {
  padding-inline-end: calc(2 * var(--cw-cell));
  hyphenate-limit-chars: 14 5 5;
  hyphens: auto;
}

[data-slot='menu-item-shortcut'] {
  color: var(--ui-color-text-secondary);

  [data-disabled] > & {
    color: inherit;
  }
}

[data-slot='menu-separator'] {
  block-size: 1px;
  margin-block: calc(var(--cw-half) / 2) calc(var(--cw-half) / 2 - 1px);
  background: var(--ui-color-border);
}

[data-slot='menu-group'] + [data-slot='menu-group'] {
  margin-block-start: var(--cw-half);
}

/* A group name with a line that runs to the edge. */
[data-slot='menu-group-label'] {
  display: flex;
  gap: var(--cw-cell);
  align-items: center;
  padding-inline: calc(2 * var(--cw-cell)) 0;
  color: var(--ui-color-text-secondary);

  &::after {
    flex: 1;
    border-block-start: 1px solid var(--ui-color-border);
    content: '';
  }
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

### form-section.css

```css
/* A drawn box. Its title is cut into the top edge, so the box starts half a line below its own top. */
[data-slot='form-section'] {
  display: flex;
  flex-direction: column;
  margin-block-start: var(--cw-half);
  border: 1px solid var(--ui-color-border);
  background: var(--ui-color-surface);
}

[data-slot='form-section-header'] {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-block-start: calc(-1 * var(--cw-half) - 1px);
  padding-inline: var(--cw-cell);
}

[data-slot='form-section-title'] {
  padding-inline: var(--cw-cell);
  background: var(--cw-ground);
  font-weight: var(--ui-weight-strong);
  overflow-wrap: anywhere;
}

[data-slot='form-section-description'] {
  max-inline-size: 72ch;
  padding: var(--cw-half) var(--cw-cell) 0;
  color: var(--ui-color-text-secondary);
  text-wrap-style: pretty;
}

/* Two columns as soon as each has room for 30 characters. */
[data-slot='form-section-body'] {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(max(min(100%, 32 * var(--cw-cell)), 50% - var(--cw-cell)), 1fr));
  gap: var(--cw-half) calc(2 * var(--cw-cell));
  padding: var(--cw-half) var(--cw-cell) var(--cw-half);
}

[data-slot='form-section-footer'] {
  display: flex;
  flex-wrap: wrap;
  gap: var(--cw-half) var(--cw-cell);
  align-items: center;
  justify-content: flex-end;
  padding: 0 var(--cw-cell) var(--cw-half);
  color: var(--ui-color-text-secondary);
}
```

### dialog.css

```css
[data-slot='dialog-backdrop'] {
  background: var(--ui-color-scrim);
}

[data-slot='dialog-viewport'] {
  container: cw-dialog / inline-size;
  padding: var(--cw-line);
}

/* The double line. An outline draws the outer one, so it takes no room and forced colours keep it. */
[data-slot='dialog'] {
  --_line: var(--ui-color-text);

  inline-size: min(64 * var(--cw-cell), 100%);
  max-block-size: 100%;
  border: 1px solid var(--_line);
  outline: 1px solid var(--_line);
  outline-offset: 2px;
  background: var(--ui-color-overlay);
  box-shadow: 0 0 0 3px var(--ui-color-overlay);
  color: var(--ui-color-text);
}

[data-slot='dialog'][data-size='sm'] {
  inline-size: min(48 * var(--cw-cell), 100%);
}

[data-slot='dialog'][data-size='lg'] {
  inline-size: min(96 * var(--cw-cell), 100%);
}

[data-slot='dialog-header'] {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-start;
  margin-block-start: calc(-1 * var(--cw-half) - 1px);
  padding-inline: var(--cw-cell);
}

[data-slot='dialog-title'] {
  /* Covers both lines. */
  position: relative;
  z-index: 1;
  max-inline-size: calc(100% - 5 * var(--cw-cell));
  padding-inline: var(--cw-cell);
  background: var(--ui-color-overlay);
  font-weight: var(--ui-weight-strong);
  overflow-wrap: anywhere;
}

[data-slot='dialog-description'] {
  padding: var(--cw-half) var(--cw-cell) 0;
  color: var(--ui-color-text-secondary);
  text-wrap-style: pretty;
}

[data-slot='dialog-body'] {
  padding: var(--cw-half) var(--cw-cell);
  scrollbar-width: thin;
}

[data-slot='dialog-footer'] {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: var(--cw-half) var(--cw-cell);
  justify-content: flex-end;
  padding: var(--cw-half) calc(2 * var(--cw-cell)) var(--cw-line);
}

/* `[x]` in the top edge. */
[data-slot='dialog'] > [data-slot='icon-button']:last-child {
  position: absolute;
  z-index: 1;
  inset-block-start: calc(var(--ui-control-sm) / -2 - 1px);
  inset-inline-end: var(--cw-cell);

  &:not(:hover, :active) {
    background-color: var(--ui-color-overlay);
  }
}

@container cw-dialog (inline-size < 600px) {
  [data-slot='dialog-footer'] > * {
    flex: 1 1 auto;
  }
}
```

### confirm-dialog.css

```css
[data-slot='confirm-dialog-backdrop'] {
  background: var(--ui-color-scrim);
}

[data-slot='confirm-dialog-viewport'] {
  container: cw-confirm-dialog / inline-size;
  padding: var(--cw-line);
}

/* The double line. An outline draws the outer one, so it takes no room and forced colours keep it. */
[data-slot='confirm-dialog'] {
  display: grid;
  /* Title, body, error, buttons. Only the body gives way and scrolls. */
  grid-template: auto minmax(0, 1fr) auto auto / auto minmax(0, 1fr);
  inline-size: min(56 * var(--cw-cell), 100%);
  padding: calc(var(--cw-half) - 1px) calc(2 * var(--cw-cell) - 1px) var(--cw-line);
  overflow: hidden auto;
  max-block-size: 100%;
  border: 1px solid var(--_line);
  outline: 1px solid var(--_line);
  outline-offset: 2px;
  background: var(--ui-color-overlay);
  box-shadow: 0 0 0 3px var(--ui-color-overlay);
  color: var(--ui-color-text);
}

[data-slot='confirm-dialog'][data-tone='neutral'] {
  --_line: var(--ui-color-text);
}

[data-slot='confirm-dialog'][data-tone='danger'] {
  --_line: var(--ui-color-danger);
}

[data-slot='confirm-dialog-icon'] {
  grid-area: 1 / 1;
  block-size: var(--cw-line);
  margin-inline-end: var(--cw-cell);

  [data-tone='danger'] > & {
    color: var(--ui-color-danger-text);
  }
}

[data-slot='confirm-dialog-title'] {
  grid-area: 1 / 2;
  font-weight: var(--ui-weight-strong);
  overflow-wrap: anywhere;
}

[data-slot='confirm-dialog-description'],
[data-slot='confirm-dialog-error'] {
  margin-block-start: var(--cw-half);
}

[data-slot='confirm-dialog-description'] {
  color: var(--ui-color-text-secondary);
  text-wrap-style: pretty;
}

/* Two pixels of room, or the scroll edge cuts the focus ring of the field. */
[data-slot='confirm-dialog-body'] {
  grid-area: 2 / 1 / auto / -1;
  margin: calc(var(--cw-half) - 2px) -2px -2px;
  padding: 2px;
}

[data-slot='confirm-dialog-body'] > * + [data-slot='field'] {
  margin-block-start: var(--cw-half);
}

[data-slot='confirm-dialog-error'] {
  grid-area: 3 / 1 / auto / -1;
  display: flex;
  gap: var(--cw-cell);
  color: var(--ui-color-danger-text);

  > [data-slot='icon'] {
    block-size: var(--cw-line);
  }
}

[data-slot='confirm-dialog-footer'] {
  grid-area: 4 / 1 / auto / -1;
  display: flex;
  flex-wrap: wrap;
  gap: var(--cw-half) var(--cw-cell);
  justify-content: flex-end;
  margin-block-start: var(--cw-line);
}

@container cw-confirm-dialog (inline-size < 600px) {
  [data-slot='confirm-dialog-footer'] > * {
    flex: 1 1 auto;
  }
}
```

### toolbar.css

```css
[data-slot='toolbar'] {
  justify-content: flex-start;

  &:is([data-display='label'], [data-display='primaryLabel']) {
    gap: var(--cw-half) var(--cw-cell);
  }

  &[data-display='icon'] {
    gap: 0;
  }
}

/* Joined: the brackets of neighbours touch and make cells. */
[data-slot='toolbar-group'] {
  gap: 0;

  > :is([data-slot='button'], [data-slot='icon-button']):focus-visible {
    z-index: 1;
  }
}

[data-slot='toolbar-separator'] {
  flex: none;
  inline-size: 1px;
  block-size: var(--cw-line);
  margin-inline: calc(var(--cw-cell) / 2) calc(var(--cw-cell) / 2 - 1px);
  background: var(--ui-color-border);

  @media (forced-colors: active) {
    background: CanvasText;
  }
}

[data-slot='toolbar'] [data-slot='button'][data-pressed] {
  --_face: var(--ui-color-accent-tint);
  --_line: var(--ui-color-accent-text);
  --_text: var(--ui-color-accent-text);
  --_tick: 100%;

  @media (forced-colors: active) {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
```

### tooltip.css

```css
[data-slot='tooltip-positioner'] {
  pointer-events: none;
}

/* Reverse video, so it cannot be mistaken for a menu. */
[data-slot='tooltip'] {
  display: flex;
  gap: calc(2 * var(--cw-cell));
  max-inline-size: min(40 * var(--cw-cell), var(--available-width));
  padding-inline: var(--cw-cell);
  background: var(--ui-color-selection-focused);
  color: var(--ui-color-on-selection-focused);

  @media (forced-colors: active) {
    border: 1px solid CanvasText;
  }
}

[data-slot='tooltip-shortcut'] {
  flex: none;
  color: var(--cw-rev-accent);
}
```

### breadcrumbs.css

```css
[data-slot='breadcrumbs'] {
  color: var(--ui-color-text-secondary);
}

[data-slot='breadcrumbs-list'] {
  gap: var(--cw-cell);
}

[data-slot='breadcrumbs-item'] {
  gap: var(--cw-cell);

  &[data-selected] {
    color: var(--ui-color-text);
  }
}

[data-slot='breadcrumbs-link'] {
  min-inline-size: calc(3 * var(--cw-cell));
  padding-block: calc((var(--ui-target-size) - var(--cw-line)) / 2);

  &:is(:hover, [data-look='hover']) {
    color: var(--ui-color-text);
    text-decoration: underline;
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
    color: var(--ui-color-text);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    outline-offset: -2px;
    box-shadow: 0 0 0 1px var(--ui-color-focus);
  }
}

/* The arrow back, when there is room for one step only: `ui` then shows just the level above. */
[data-slot='breadcrumbs-back'] {
  margin-block-start: -2px;
  margin-inline-end: var(--cw-cell);
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: calc(2 * var(--cw-cell));
    block-size: calc(2 * var(--cw-cell));
  }
}

[data-slot='breadcrumbs-separator'] {
  color: var(--ui-color-text-tertiary);

  > [data-slot='icon'] {
    inline-size: var(--cw-cell);

    > svg {
      inline-size: calc(2 * var(--cw-cell));
      flex: none;
    }
  }
}

@media (forced-colors: active) {
  [data-slot='breadcrumbs-link'] {
    text-decoration: underline;
  }
}
```

### sidebar.css

```css
/* @unstyled rail: a closed sidebar is gone, a tree without names says nothing */

/* A tree drawn with lines: a corner or a triangle at the name of a section, a branch for each page. */
[data-slot='sidebar'] {
  display: flex;
  flex-direction: column;
  gap: var(--cw-line);
  padding: var(--cw-half) var(--cw-cell) var(--cw-line);
}

[data-slot='sidebar-section'] {
  min-inline-size: 0;
}

[data-slot='sidebar-section-label'] {
  position: relative;
  gap: var(--cw-cell);
  min-block-size: var(--cw-nav-row);
  padding-inline: var(--cw-cell);
  font-weight: var(--ui-weight-strong);

  &:not(:has([data-slot='sidebar-section-toggle']))::before {
    flex: none;
    align-self: end;
    inline-size: var(--cw-cell);
    block-size: calc(var(--cw-nav-row) / 2);
    margin-inline-start: var(--cw-cell);
    border-block-start: 1px solid var(--ui-color-border);
    border-inline-start: 1px solid var(--ui-color-border);
    content: '';
  }
}

[data-slot='sidebar-section-toggle'] {
  position: relative;
  order: -1;
  inline-size: calc(2 * var(--cw-cell));
  block-size: var(--cw-line);
  margin-inline-start: 0;
  cursor: pointer;

  /* The whole line folds the section, not only the small triangle. */
  &::after {
    position: absolute;
    inset-block: calc((var(--cw-line) - var(--cw-nav-row)) / 2);
    inset-inline: calc(-1 * var(--cw-cell)) calc(-20 * var(--cw-cell));
    content: '';
  }

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: 2px solid var(--ui-color-accent);
    box-shadow: 0 0 0 3px var(--ui-color-focus);
  }
}

[data-slot='sidebar-list'] {
  > li {
    position: relative;
    padding-inline-start: calc(4 * var(--cw-cell));

    /* The trunk, in the middle of the third cell. */
    &::before {
      position: absolute;
      inset-block: 0;
      inset-inline-start: calc(2 * var(--cw-cell));
      border-inline-start: 1px solid var(--ui-color-border);
      content: '';
    }

    &:last-child::before {
      inset-block-end: calc(100% - var(--cw-nav-row) / 2);
    }

    /* The branch. */
    &::after {
      position: absolute;
      inset-block-start: calc(var(--cw-nav-row) / 2);
      inset-inline-start: calc(2 * var(--cw-cell));
      inline-size: calc(1.5 * var(--cw-cell));
      border-block-start: 1px solid var(--ui-color-border);
      content: '';
    }
  }
}

[data-slot='sidebar-item'] {
  position: relative;
  gap: var(--cw-cell);
  align-items: flex-start;
  min-block-size: var(--cw-nav-row);
  padding: calc((var(--cw-nav-row) - var(--cw-line)) / 2) var(--cw-cell);
  cursor: pointer;
  user-select: none;

  &:is(:hover, [data-look='hover']) {
    background: var(--ui-color-hover);
  }

  &:is(:active, [data-look='active']) {
    background: var(--ui-color-active);
  }

  /* You are here: reverse video, with the amber cell in front. */
  &[data-selected] {
    --ui-color-text: var(--ui-color-on-selection-focused);
    --ui-color-text-secondary: var(--cw-rev-secondary);
    --ui-color-text-tertiary: var(--cw-rev-line);
    --ui-color-border: var(--cw-rev-line);
    --ui-color-border-control: var(--cw-rev-line);
    --ui-color-accent-text: var(--cw-rev-accent);
    --ui-color-success-text: var(--cw-rev-success);
    --ui-color-warning-text: var(--cw-rev-warning);
    --ui-color-danger-text: var(--cw-rev-danger);
    --ui-color-info-text: var(--cw-rev-info);

    background: var(--ui-color-selection-focused);
    color: var(--ui-color-text);
    font-weight: var(--ui-weight-strong);

    &::before {
      position: absolute;
      z-index: 1;
      inset-block: 0;
      inset-inline-start: calc(-1 * var(--cw-cell));
      border-inline-start: var(--cw-cell) solid var(--ui-color-accent);
      content: '';
    }
  }

  &:is(:focus-visible, [data-look='focus']) {
    z-index: 2;
    outline: 2px solid var(--ui-color-accent);
    box-shadow: 0 0 0 3px var(--ui-color-focus);
  }

  &[data-disabled] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: default;
  }
}

[data-slot='sidebar-item-icon'] {
  block-size: var(--cw-line);
  color: var(--ui-color-text-secondary);

  [data-disabled] > & {
    color: inherit;
  }
}

/* A name is never cut. It goes on below itself. */
[data-slot='sidebar-item-label'] {
  hyphenate-limit-chars: 14 5 5;
  hyphens: auto;
  overflow: visible;
  overflow-wrap: anywhere;
  white-space: normal;
}

[data-slot='sidebar-item-badge'] {
  color: var(--ui-color-text-secondary);

  [data-selected] > & {
    color: var(--ui-color-accent-text);
  }

  [data-disabled] > & {
    color: inherit;
  }
}

/* Late or lost: the words in the colour of a terminal. On the plate the names above point to its own colours. */
[data-slot='sidebar-item'][data-tone='warning']:not([data-disabled]) {
  color: var(--ui-color-warning-text);
}

[data-slot='sidebar-item'][data-tone='danger']:not([data-disabled]) {
  color: var(--ui-color-danger-text);
}

[data-slot='sidebar-item']:is([data-tone='warning'], [data-tone='danger'])
  > :is([data-slot='sidebar-item-icon'], [data-slot='sidebar-item-badge']) {
  color: inherit;
}

/* Cancelled: one thin line through the name, which can still be read. */
[data-slot='sidebar-item'][data-struck] s {
  text-decoration: line-through 1px;
}

@media (forced-colors: active) {
  [data-slot='sidebar-item'] {
    &[data-selected] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;

      > * {
        color: inherit;
      }

      &::before {
        border-color: CanvasText;
      }
    }

    &[data-disabled] {
      color: GrayText;
    }
  }
}
```

### app-shell.css

```css
:scope[data-slot='app-shell'] {
  background: var(--ui-color-canvas);
}

/* Three cells of margin are too much on a phone. */
:scope[data-narrow] {
  --cw-margin: var(--cw-cell);
}

[data-slot='app-shell-skip-link'] {
  padding: calc((var(--ui-control-md) - var(--cw-line)) / 2) calc(2 * var(--cw-cell));
  background: var(--ui-color-accent);
  color: var(--ui-color-on-accent);
  font-weight: var(--ui-weight-strong);

  &:is(:focus, [data-look='focus']) {
    outline: 1px solid var(--ui-color-focus);
  }
}

/* ---- Bars ---- */

[data-slot='app-shell-row'] {
  gap: calc(2 * var(--cw-cell));
  min-block-size: var(--ui-toolbar-height);
}

[data-slot='app-shell-side'] {
  gap: calc(2 * var(--cw-cell));
}

[data-slot='app-shell-bar'] {
  padding-inline: var(--cw-margin);

  &[data-region='contentBar'] {
    gap: var(--cw-bar-gap);
    padding-block: var(--cw-half);
  }

  /* Views and view options: as high as their buttons. */
  > [data-slot='app-shell-row']:has([data-part='views'], [data-part='viewActions']) {
    min-block-size: 0;
  }

  &[data-region='sidebarBar'] {
    padding: var(--cw-half) var(--cw-cell) 0 calc(2 * var(--cw-cell));
  }

  /* The status line: one ground from edge to edge, at the bottom of the window. */
  &:is([data-region='sidebarFooter'], [data-region='contentFooter']) {
    background: var(--ui-color-chrome);
  }

  &[data-region='sidebarFooter'] {
    padding-inline: calc(2 * var(--cw-cell));
  }

  &[data-region='pageHeader'] {
    gap: var(--cw-half);
    padding-block-start: var(--cw-half);

    > [data-slot='app-shell-row'] {
      min-block-size: 0;
    }

    > [data-slot='app-shell-row']:not(:has([data-part='views'], [data-part='viewActions'])) > [data-slot='app-shell-side'],
    [data-part='actions'],
    [data-part='search'] {
      flex: 1 1 auto;
    }

    [data-part='actions'] > [data-slot='toolbar'] {
      flex: 1;

      /* They grow and never shrink: what has no room must go into "More". */
      > [data-slot='button'] {
        flex: 1 0 auto;
      }

      > [data-slot='toolbar-separator'] {
        display: none;
      }
    }
  }
}

:scope[data-narrow] > [data-slot='app-shell-body'] [data-region='contentBar'] {
  padding: 0 var(--cw-margin) 0 0;
  border-block-end: 1px solid var(--ui-color-border);
}

[data-slot='app-shell-part'] {
  /* `ui` lets the search give way before a name is cut, down to its smallest width. */
  &[data-part='search'] {
    min-inline-size: calc(16 * var(--cw-cell));
    max-inline-size: calc(36 * var(--cw-cell));

    [data-region='pageHeader'] & {
      max-inline-size: none;
    }
  }

  /* The title is a plate in reverse video, two lines high. A double line runs from it to the actions. */
  &[data-part='title'] {
    flex: 1 1 auto;
    flex-direction: row;
    align-items: center;
    gap: calc(2 * var(--cw-cell));

    &::after {
      flex: 1;
      min-inline-size: calc(2 * var(--cw-cell));
      block-size: 4px;
      border: solid var(--ui-color-border);
      border-width: 1px 0;
      content: '';
    }
  }
}

[data-region='pageHeader'] [data-part='title'] {
  flex-direction: column;
  align-items: stretch;
  gap: var(--cw-half);

  &::after {
    display: none;
  }
}

[data-slot='app-shell-title'] {
  flex: 0 1 auto;
  padding: var(--cw-half) calc(2 * var(--cw-cell)) var(--cw-half) var(--cw-cell);
  border-inline-start: var(--cw-cell) solid var(--ui-color-accent);
  background: var(--ui-color-selection-focused);
  color: var(--ui-color-on-selection-focused);
  font-weight: var(--ui-weight-strong);

  [data-region='pageHeader'] & {
    overflow-wrap: anywhere;
    white-space: normal;
  }
}

/* Gives way before the title does. */
[data-slot='app-shell-subtitle'] {
  flex: 0 99999 auto;
  min-inline-size: 0;
  color: var(--ui-color-text-secondary);
}

[data-slot='app-shell-brand'] {
  gap: var(--cw-cell);
  font-weight: var(--ui-weight-strong);
}

[data-slot='app-shell-brand-icon'] {
  color: var(--ui-color-brand);
}

/* ---- Panes ---- */

[data-slot='app-shell-pane'] {
  background: var(--ui-color-sidebar);

  &[data-pane='sidebar'] {
    border-inline-end: 1px solid var(--ui-color-border);
  }

  &[data-pane='inspector'] {
    border-inline-start: 1px solid var(--ui-color-border);
  }
}

[data-slot='app-shell-pane-scroll'] {
  scrollbar-width: thin;

  [data-pane='inspector'] > &,
  [data-side='end'] > & {
    padding: var(--cw-half) calc(2 * var(--cw-cell)) var(--cw-line);
  }
}

[data-slot='app-shell-resizer'] {
  &::after {
    position: absolute;
    inset-block: 0;
    inset-inline-start: -2px;
    inline-size: 3px;
    content: '';
  }

  &:is(:hover, [data-look='hover'])::after {
    background: var(--ui-color-border-control);
  }

  &:is(:active, [data-dragging], [data-look='active'])::after {
    background: var(--ui-color-text);
  }

  &:is(:focus-visible, [data-look='focus']) {
    outline: none;

    &::after {
      background: var(--ui-color-accent);
      box-shadow: 0 0 0 1px var(--ui-color-focus);
    }
  }
}

/* ---- Content ---- */

[data-slot='app-shell-main'] {
  scroll-padding-block-start: var(--ui-sticky-offset);
  scrollbar-width: thin;
}

[data-slot='app-shell-content'][data-content='page'] {
  padding: 0 var(--cw-margin) var(--ui-pane-padding);
}

/* The first box needs room for its title when nothing but the page header is above it. */
[data-region='pageHeader'] + [data-slot='app-shell-content'][data-content='page'] {
  padding-block-start: var(--cw-half);
}

[data-slot='app-shell-content'][data-content='flush'] {
  border-block-start: 1px solid var(--ui-color-border);
}

/* ---- Drawers ---- */

[data-slot='app-shell-drawer-backdrop'] {
  background: var(--ui-color-scrim);
}

[data-slot='app-shell-drawer'] {
  border-inline-end: 1px solid var(--ui-color-text);
  background: var(--ui-color-overlay);
  box-shadow: 0 0 0 2px var(--ui-color-overlay), 0 0 0 3px var(--ui-color-text);
  color: var(--ui-color-text);
  outline: none;
}

[data-slot='app-shell-drawer-bar'] {
  min-block-size: var(--ui-toolbar-height);
  padding-inline: calc(2 * var(--cw-cell)) 0;
  border-block-end: 1px solid var(--ui-color-border);
}

[data-slot='app-shell-drawer-title'] {
  font-weight: var(--ui-weight-strong);
}

@media (forced-colors: active) {
  [data-slot='app-shell-title'] {
    outline: 1px solid CanvasText;
  }

  [data-slot='app-shell-resizer']:is(:active, [data-dragging], :focus-visible, [data-look='focus'])::after {
    background: Highlight;
    forced-color-adjust: none;
  }
}
```

## Appendix B. The icons

```tsx
import type { IconName, IconSet } from '@helico-tech/ui';

/** Two cells wide on a 16 px grid. Drawn, not typed: a font may miss a character, and a screen reader never reads these. */
const fill = (d: string) => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <path d={d} fillRule="evenodd" />
  </svg>
);
const line = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="square">
    <path d={d} />
  </svg>
);

const icons: Record<IconName, React.ReactNode> = {
  back: line('M9.5 4 5.5 8l4 4'),
  forward: line('m6.5 4 4 4-4 4'),
  breadcrumbSeparator: line('M10.5 3 5.5 13'),
  check: line('m3.5 8.5 3 3 6-7'),
  clear: line('m5 5 6 6m0-6-6 6'),
  close: line('m4.5 4.5 7 7m0-7-7 7'),
  danger: fill('M2 2h12v12H2zM7.1 4v5h1.8V4zm0 6.2V12h1.8v-1.8z'),
  disclosure: fill('M5 3.5v9L12 8z'),
  scrollDown: fill('M3.5 5h9L8 12z'),
  scrollUp: fill('M3.5 11h9L8 4z'),
  selectArrow: fill('M3.5 5h9L8 12z'),
  menu: line('M3 4h10M3 8h10M3 12h10'),
  search: line('M7 3.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5M10 10l3 3'),
  sidebar: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M2.75 3.75h10.5v8.5H2.75z" />
      <path d="M3 4h3.5v8H3z" fill="currentColor" stroke="none" />
    </svg>
  ),
  inspector: (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M2.75 3.75h10.5v8.5H2.75z" />
      <path d="M9.5 4H13v8H9.5z" fill="currentColor" stroke="none" />
    </svg>
  ),
  more: fill('M2 6.5h3v3H2zM6.5 6.5h3v3h-3zM11 6.5h3v3h-3z'),
  /* Eight blocks in a ring. The design turns it in eight steps, so it jumps from place to place as in a terminal. */
  spinner: (
    <svg viewBox="0 0 16 16" fill="currentColor">
      <path d="M7 1h2v3H7z" />
      <path d="M11.2 3.4l1.4 1.4-1.8 1.8-1.4-1.4z" opacity=".25" />
      <path d="M12 7h3v2h-3z" opacity=".25" />
      <path d="M10.8 9.4l1.8 1.8-1.4 1.4-1.8-1.8z" opacity=".25" />
      <path d="M7 12h2v3H7z" opacity=".25" />
      <path d="M5.2 9.4l1.4 1.4-1.8 1.8-1.4-1.4z" opacity=".5" />
      <path d="M1 7h3v2H1z" opacity=".7" />
      <path d="M4.8 3.4l1.8 1.8-1.4 1.4-1.8-1.8z" opacity=".85" />
    </svg>
  ),
};
export const cellworkIcons: IconSet = icons;
```
