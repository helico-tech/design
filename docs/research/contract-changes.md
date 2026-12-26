# Changes to the shared contract for all six designs

2026-12-26. One list, made from part 9 of `linear.md` (C1 to C10), `more-designs.md` (G1 to G6) and the gaps in
`pebblework.md` (P1 to P10), `rulingpen.md` (R1 to R5) and `cellwork.md` (W1 to W11).

**Labels.** VERIFIED: seen in the code, in a script or in pixels by this review. SPEC: taken from another file here, not
repeated. ASSUMED: judgement. "Today" is the code of 2026-12-26; other agents are changing it.

**Size.** S: one or two files in `ui` or the tools, few or no lines per design. M: a new slot, axis or option with CSS in
every design.

**Short names.** Cup Cupertino, Swi Switchyard, Lam Lampblack, Peb Pebblework, Rul Rulingpen, Cel Cellwork.

## 0. Summary

- **Done since this review:** A1 to A9. What was built differently from the text here is in
  `docs/adr/0002-the-frame-of-an-app-in-six-designs.md`. The rest is open.
- None of the gaps was closed when this was written (VERIFIED).
- **Nine changes come before Lampblack.** Two of them (A1, A2) are defects that people see today in Cupertino and
  Switchyard.
- Every change to the 18 built components gets dearer with each design: it costs CSS in 2 designs now and in 6 later.
  That is why A3 to A8 come first, also those that Lampblack does not need itself.
- Part 6 lists what is rejected, mostly because CSS or a rule solves it.
- The three new specs are good: each defines all 165 public tokens and styles all 103 slots, and their layouts are
  complete. They do have mistakes (part 7). One of them breaks the build: a colour pair of Pebblework.

| No. | Change | From | When | Size |
|---|---|---|---|---|
| **A1** | Touch, contrast and accent win from density | P10, W2 | Before Lampblack | S |
| **A2** | Placeholder colour that Firefox paints | W1 | Before Lampblack | M |
| **A3** | A closed sidebar never loses its parts | P1, C7 | Before Lampblack | S |
| **A4** | Shell parts `views` and `viewActions`; `omit` is limited | C1 | Before Lampblack | M |
| **A5** | `toolbarDisplay: 'primaryLabel'`; `primary` is never dropped | C2, P2, R (C2) | Before Lampblack | M |
| **A6** | The page name stands once | C3, W10 | Before Lampblack | S |
| **A7** | `tone` and `struck` on a sidebar item | R1 | Before Lampblack | M |
| **A8** | Two small hooks in the shell | P7, P8 | Before Lampblack | S |
| **A9** | `pnpm check` refuses `text-wrap:` | W11 | Before Lampblack | S |
| **B1** | The value of a meter survives forced colours | R5 | Before batch 1 | S |
| **B2** | Quiet field `appearance="plain"` | C10 | Before batch 1 | M |
| **C1** | One `Shortcut` type, drawn as keys, also on `Button` | C4, C4b | Before batch 2 | M |
| **C2** | Icons in the shared option type | C6 | Before batch 2 | M |
| **C3** | Nested sidebar items and row actions | C5, W8 | Before batch 2 | M |
| **C4** | `marker` and `selectedIcon` | C9, P9 | Before batch 2 | S |
| **C5** | Rule: the title comes first, in its own slot | W6 | Before batch 2 | S |
| **C6** | Actions that do not fit go into a menu | rest of R (C2) | In batch 2 | M |
| **D1** | Shell part `destinations` | G1, P4 | Before batch 7 | M |
| **D2** | Shell region `footer` | R2 | Before batch 7 | S |
| **E1** | Row heights are names, not pixels | G4, P3, W3 | Before batch 8 | S |
| **E2** | Rule for text on a selected row | W9 | Before batch 8 | S |
| **F1** | Line widths are tokens | G3, part of W4 | Before batch 13 | S |
| **F2** | Chart series by pattern, and names at the line | G2, part of W4 | Before batch 13 | M |
| **F3** | Colours for amounts and for two directions | C8, P6 | Before batch 13 | M |
| **L1** | Closed sidebar with names under the icons | P5 | With Pebblework | S |

## 1. Before the next design is built

### A1. Touch, contrast and accent win from density

**Defect today, VERIFIED** in Chromium with a coarse pointer. The generator writes `[data-design][data-density='compact']`,
which is stronger than `[data-design]` inside `@media (pointer: coarse)`. Heights in px:

| Design | Setting | Today | After |
|---|---|---|---|
| Cup | `row` compact | 20 | 44 |
| Swi | `control-md` / `row` compact | 32 / 32 | 44 / 48 |
| Peb | `control-md` / `row` compact | 32 / 28 | 48 / 48 |
| Rul | `control-md` / `row` compact | 28 / 28 | 44 / 48 |
| Cel | `control-md` / `row` compact | 20 / 20 | 48 / 48 |

Two more defects have the same cause: `accent-hover` of a local accent stays visible after a tap, and Cupertino with
`data-cup-fidelity="faithful"` ignores `prefers-contrast: more`.

**Change**, `tools/design-build/src/tokens.ts`. The extra attribute gets no weight, so the order of the blocks decides:

```ts
density: (design, context) => [{ selector: `${design}:where([data-density='${context}'])` }],
transparency: (design) => [
  { selector: `${design}:where([data-transparency='reduced'])` },
  { selector: design, media: '(prefers-reduced-transparency: reduce)' },
],
window: (design) => [{ selector: `${design}:where([data-window='inactive'])` }],
// private modifiers and accentBlocks: the same `:where()`

// After accentBlocks. A finger does not hover: after a tap `:hover` stays on.
block(
  `${selector}:where([data-accent]:not([data-accent='default']))`,
  ['--ui-color-accent-hover: var(--ui-color-accent)'],
  '(pointer: coarse)',
)
```

`:where()` alone does **not** repair the accent, although `pebblework.md` says so: the accent blocks come after the touch
block, and the touch block holds a fixed colour. The extra block is needed (VERIFIED: hover equals accent in five designs).

Also in the tools:

- `gen` reports a size that is smaller on touch than in `relaxed`. After the change such a page shrinks on a tablet. It
  happens in Pebblework and Cellwork (part 7).
- `checkContrast` tests one modifier at a time. Let it also test each pair, such as touch with more contrast. VERIFIED in
  a copy: 1.6 s for five designs, and no new failure in Cup or Swi.

| Design | What it does |
|---|---|
| Cup, Swi | Nothing. Run `pnpm gen` |
| Lam | Nothing. Never write a compact size that must hold on touch |
| Peb | Raise touch sizes to at least `relaxed` |
| Rul | Take `danger-text` out of `contrast-more`: with `data-rp-pencil="none"` it would turn red again (VERIFIED) |
| Cel | Raise touch sizes to at least `relaxed`, or accept a smaller margin on purpose |

**Effect on what exists:** compact pages on a touch screen get large controls. On a desktop nothing changes.
**Tests:** in `tests/components`, with a coarse pointer: compact and relaxed heights, hover colour of a local accent. In
`tests/tools`: private modifier with more contrast; a design whose touch size is below relaxed. **Size S.**

### A2. Placeholder colour that Firefox paints

**Defect today, VERIFIED** by pixels in Firefox 162, Chromium 161 and WebKit 27.2. Firefox does not paint a
`::placeholder` rule that stands in `@scope`; `getComputedStyle` still reports the right colour, so no test sees it.
`::before`, `::marker`, `::selection` and `::file-selector-button` in `@scope` are fine in Firefox.

| Design | Meant | Firefox today | With the change |
|---|---|---|---|
| Cup | `#707070` | `#8a8a8a`, 3.5:1 (SPEC) | `#707070` |
| Swi | `#77726d` | `#848381` | `#77726d` |
| Peb | `#5c5e50` | `#818178` | `#5c5e50` |
| Rul | `#4d6796` | `#8496b4` | `#4d6796` |
| Cel | `#5f645e` | `#838483` | `#5f645e` |

**Change**, `packages/ui/src/structure.css`, outside every `@scope`. It holds for each later input too:

```css
:where([data-slot])::placeholder {
  color: var(--ui-color-text-placeholder);
  opacity: 1;
}
```

- `tools/design-build/src/check-source.ts`: `checkUi` refuses this rule today, because `color` and `opacity` are looks
  (VERIFIED). Allow exactly these two declarations on `::placeholder`, and nothing else.
- `tools/design-build/src/check-designs.ts`: refuse `::placeholder` in a design, and say why.
- A design that wants another colour in one place sets the token on the input:
  `[data-slot='text-field-input'] { --ui-color-text-placeholder: currentColor; }` (VERIFIED in three browsers).

| Design | What it does |
|---|---|
| Cup | Removes its rules. Disabled: token to `currentColor` |
| Swi | Removes its rules. Search: token to `text-secondary`. Chip: `currentColor` |
| Lam, Peb, Rul, Cel | Leave the rule out. Set only the token |

**Effect:** pixels in Chromium and WebKit stay the same (VERIFIED). **Tests:** a pixel test in Firefox. The projects have
only Chromium and WebKit today, so add one small Firefox instance for this file, and for more of such defects.
**Size M**, because of the browser.

### A3. A closed sidebar never loses its parts

**Today (VERIFIED in code):** `withoutSidebar()` moves the parts of the sidebar into `contentBar` or `topBar`. If a layout
has neither, it returns the layout as it was, and brand, search, account and the button that opens the sidebar are gone.
On a narrow screen `sidebarBar` is never drawn, and nothing says so. All six layouts are safe, by luck.

**Change**, `design/shell-layout.ts`, `design/definition.ts`, `app-shell/app-shell.tsx`:

```ts
export function checkShellLayout(layout: ShellLayout, situation: 'regular' | 'narrow' | 'closed'): string[];
// narrow: refuses `sidebarBar`. closed: refuses `sidebarBar` and `sidebarFooter`.

appShell: {
  /** While the sidebar is closed or absent. `null` moves its parts beside the title. */
  closed: ShellLayout | null;
}
```

`withoutSidebar()` makes a `contentBar` when there is none. The key is required and may be `null`, because every key of
`DesignOptions` is required on purpose. `closed` is used for wide screens; a narrow page without a sidebar keeps the rule.

| Design | `closed` |
|---|---|
| Cup, Swi, Peb, Rul, Cel | `null`. Swi and Peb keep a strip of icons, so only pages without a sidebar use the rule |
| Lam | Row 1: `sidebarToggle, history, breadcrumbs, title`, then `actions, inspectorToggle, account`. Row 2: `views`, then `viewActions, search`. Omits `brand` |

**Effect:** none in the two built designs, apart from the `null`. Also `tests/support/plain-design.ts` and
`tests/fixtures/third-design.ts`. **Tests:** a layout with only `pageHeader` keeps all nine parts when closed; `sidebarBar`
in a narrow layout is refused. **Size S.**

### A4. Shell parts `views` and `viewActions`

**Today (VERIFIED):** nine parts, none for the tabs of a page or its filter and display buttons. An app would put them in
the content, where they scroll away and differ per page.

**Change**, `design/shell-layout.ts`, `app-shell/app-shell.tsx`, `design/strings.ts`:

```ts
export const shellParts = [/* the nine */ 'viewActions', 'views'] as const;

/** The only parts that a design may leave out. The rest is a function of the app, and a design never removes one. */
export type OmittablePart = 'brand' | 'breadcrumbs' | 'history';
export type ShellLayout = Partial<Record<ShellRegionName, ShellRegion>> & { omit: readonly OmittablePart[] };

interface AppShellProps {
  /** Other views of the same page: `Tabs` or a `SegmentedControl`. */
  views?: React.ReactNode;
  /** `ToolbarButton`s that change how the page shows its data, such as filter and order. Not the actions of the page. */
  viewActions?: React.ReactNode;
}
// UiStrings: viewOptions: 'View options'   // names the toolbar around `viewActions`
```

The limit on `omit` is new. Without it a design could drop `search` or `account`, and that is behaviour (owner decision
4). All twelve layouts omit only these three (VERIFIED).

| Design | Regular | Narrow |
|---|---|---|
| Cup | `contentBar`: `views` in the centre, `viewActions` first at the end | Own row in `contentBar`, before search |
| Swi | `pageHeader`, row under the title | Same, before search |
| Lam | `contentBar`, row 2 | `contentBar`, row 2; search is row 3 |
| Peb | `contentBar`, row 3 | `pageHeader`, row under the title |
| Rul | `contentBar`, row 2 | `pageHeader`, row 1 |
| Cel | `contentBar`, line 3 | `pageHeader`, line under the title |

**Effect:** a row without content is not drawn, so pages that exist look the same. **Tests:** the present test "puts every
part in the place that the design chose" covers it when its page gives both props; add a `contentBar` with three rows on a
phone, and right to left. **Size M:** eight layouts (six designs, `plain`, the third design in the tests).

`Tabs` comes in batch 2. Until then the kit shows the place with a `Toolbar`.

### A5. The main action as words between icons

**Today (VERIFIED):** in `icon` display `ToolbarButton` gives `primary` to nobody, so CSS cannot draw the main action.

**Change**, one type in `design/shell-layout.ts`, used by `toolbar/toolbar.tsx`; axis in `toolbar.spec.ts`:

```ts
/** `primaryLabel`: the main action shows icon and text, all others only their icon with a tooltip. */
export type ToolbarDisplay = 'icon' | 'primaryLabel' | 'label';

axes: { display: ['icon', 'primaryLabel', 'label'] }

// ToolbarButton
const words = !icon || display === 'label' || (display === 'primaryLabel' && primary);
// as icon:  <IconButton variant={primary ? 'primary' : 'ghost'} ... />
// as words: variant = primary ? 'primary' : display === 'label' ? 'secondary' : 'ghost'
```

There is no variant per region, as `linear.md` also asks: CSS can use `[data-region]`.

| Design | What it does |
|---|---|
| Cup | Stays `icon`. **Must** draw the main action as bare as the others: a Mac toolbar has no filled button |
| Swi | Stays `label` in the page header. Its icon bar may show an accent icon button |
| Lam | `primaryLabel` in `contentBar`, `icon` when narrow |
| Peb | `label` when wide. `icon` in the phone bar, now with a filled main action |
| Rul | `label` when wide. May use `primaryLabel` and drop its CSS for 700 to 1000 px |
| Cel | `label` |

**Effect:** `primary` starts to show in icon toolbars, so Cupertino needs one CSS rule at the same time. Every design needs
a rule for `[data-display='primaryLabel']`, or `pnpm check` fails. **Tests:** the main action keeps its name, its place in
the arrow keys and its `primary` look in all three displays; the kit page shows all three. **Size M.**

### A6. The page name stands once

**Today (VERIFIED):** the last crumb and the title are the same words. `linear.md` wants the last crumb gone when both are
in one row. That is not general enough: in Cellwork and Pebblework the path stands in the row above the title.

**Change**, `design/definition.ts`, `app-shell/app-shell.tsx`, `breadcrumbs/breadcrumbs.tsx`:

```ts
appShell: {
  /** `parents`: the path stops before the current page, because the title next to it says that name. */
  breadcrumbs: 'full' | 'parents';
}

interface BreadcrumbsProps {
  /** Set to false when a heading beside the path names the current page. All items are then links with a separator. */
  endsWithCurrent?: boolean; // default true
}
```

With `parents` the shell drops the last crumb and gives the `h1` `aria-current="page"`. If only the current page is left,
the part is empty and is not drawn. The app always gives the full path.

| Design | Value |
|---|---|
| Cup, Swi, Rul | `full`: path bar, top bar and title block stand far from the title |
| Lam, Peb, Cel | `parents`. Lam and Cel drop the CSS that hides the last crumb |

**Effect:** none in Cup and Swi. **Tests:** exactly one element with `aria-current="page"` in the page area, in both
values; one crumb draws no path. **Size S.**

### A7. A sidebar item can be late or cancelled

**Today (VERIFIED):** `SidebarItem` has an icon and a badge. The ferry page shows "cancelled" by its icon alone, so a
screen reader does not hear it. Rulingpen also cannot draw its red line.

**Change**, `sidebar/sidebar.tsx`, `sidebar.spec.ts`; the same two props later for `Item`, `ListItem`, `TreeItem` and
`TableRow`, from one type in `core`:

```ts
export interface StatusProps {
  /** Only colour. Say the same in the words, the badge or `struck`. */
  tone?: 'neutral' | 'warning' | 'danger';
  /** Strikes the text through and says why, for example "Cancelled". Screen readers hear the reason after the name. */
  struck?: string;
}
// spec: axes { tone: ['neutral', 'warning', 'danger'] }, states [..., 'struck']
// DOM: <span data-slot="sidebar-item-label"><s>Skagen 10:40</s><span data-visually-hidden="">Cancelled</span></span>
```

A plain `boolean`, as `rulingpen.md` proposes, is not enough: `<s>` alone is not read out by most screen readers (ASSUMED).

| Design | `warning` / `danger` / `struck` |
|---|---|
| Cup | Badge and icon in the status colour; text stays |
| Swi | Icon and badge in the status text colour |
| Lam | Only the icon gets the colour; its text is neutral |
| Peb | Badge in the status colour; nothing at the edge |
| Rul | Ink with a red line / red words / thin red line |
| Cel | Words in the terminal colour, reversed on a selected row |

In every design the struck text stays readable: `text-secondary` or stronger, never `text-disabled`.

**Effect:** two axis values and one state for each design to style; pages that exist do not change until the ferry page uses
it. **Tests:** the accessible name has the reason, also as a strip of icons; contrast of both tones on hover and selected.
**Size M.**

### A8. Two small hooks in the shell

`app-shell/app-shell.tsx` and `app-shell.spec.ts`:

- Slot `app-shell-brand-name` around the product name, in `structural`, with an ellipsis in `structure.css`. Today the name
  is loose text, and Pebblework hides it with `font-size: 0`.
- `data-narrow=""` on `app-shell-drawer` and `app-shell-drawer-backdrop`, as on `app-shell`. The inspector is a drawer below
  1000 px and on a phone, and a design cannot tell which (VERIFIED). List the attribute in the spec as an optional state:
  it is on `app-shell` today and in no spec.

Cup, Swi, Lam, Rul and Cel need nothing. Peb hides the name in its strip by the slot, and makes the inspector a sheet from
the bottom on a phone only. **Tests:** a long product name is cut off; the attribute is there at 600 and not at 900 px.
**Size S.**

### A9. `pnpm check` refuses `text-wrap:`

`text-wrap` also sets `text-wrap-mode` (VERIFIED: MDN), so `text-wrap: pretty` cancels the `nowrap` of `truncate`. Cupertino
and Switchyard repair this by hand. **Pebblework forgot it:** a title, heading or reading text with `truncate` runs over
many lines (VERIFIED in Chromium and WebKit; title and heading in Firefox too).

**Change**, `check-designs.ts`: refuse `text-wrap`, ask for `text-wrap-style`. Cup replaces 10 lines and Swi 7, in five
files each, and both can drop the repair. Peb replaces 4, Rul 3, Lam and Cel none. **Tests:** `truncate` on every variant of
`Text`, in every design. **Size S.**

## 2. Before batch 1 and batch 2

The states `checked`, `indeterminate`, `dragging`, `target`, `empty` and `complete` are already planned for batch 1. All
three new designs count on them.

### B1. A value survives forced colours (before batch 1)

VERIFIED: with `forced-colors: active` a bar made of a background is gone in Chromium and Firefox, and a bar made of a
border stays. WebKit reports the mode but does not repaint, so test this in Chromium.

**Change:** a rule in `AGENTS.md` and a test, no new API. The value of `Meter`, `Progress`, `Slider`, `Switch`,
`RangeIndicator` and `BarList` is an element of its own. In forced colours each design fills it with a border or with
`forced-color-adjust: none` and `CanvasText`. All six designs do the same. **Test:** a pixel test at 60% per component and
design. **Size S.**

### B2. A quiet field (before batch 1)

The type `FieldAppearance` in `field/field-context.ts` gets `'plain'`: no edge at rest, a visible focus ring, an invalid state that does not need the
edge. It is for a title or a comment that people edit in place. `Textarea`, `NumberField` and `Combobox` get it for free if
it is there before batch 1.

Files: `field`, `text-field`, `select` with their specs. Cup, Swi, Peb: ground on hover, normal ring. Lam: nothing on
hover. Rul: thin line below on hover. Cel: brackets only with focus. **Effect:** one more value for two components.
**Tests:** focus and invalid are visible in every design and in forced colours. **Size M**, low weight. Skip it if no page of
the first wave needs it.

### C1. One `Shortcut` type

**Today (VERIFIED):** `shortcut` is one string in one `kbd`. `Button` has none, `ToolbarButton` drops it when it shows words,
and `aria-keyshortcuts` is nowhere in `ui`.

```ts
/** Strokes after each other, each with its keys. `[['Mod', 'K']]` is one stroke, `[['G'], ['P']]` is G and then P. */
export type Shortcut = readonly (readonly string[])[];
```

- `packages/ui/src/core/shortcut.ts`: the type, the key signs per platform, and `ariaKeyShortcuts(shortcut)`.
- `Button`, `IconButton`, `ToolbarButton`, `Tooltip`, later `MenuItem`: `shortcut?: Shortcut`, drawn by the new `Kbd`.
  `Button` shows it in a tooltip.
- `aria-keyshortcuts` only for **one** stroke. In the W3C text a space parts shortcuts that each work alone (VERIFIED,
  WAI-ARIA 1.2), so `G P` would say "G or P". MDN describes the space as a sequence. For a sequence, put the words in the
  description instead.

| Design | Look |
|---|---|
| Cup | Plain signs without caps |
| Swi | Outlined caps |
| Lam | One cap per key, "then" between strokes |
| Peb | 20 px high, corner 6, tinted ground |
| Rul | 18 px box with a light edge, mono |
| Cel | Text in small brackets; amber in a tooltip |

**Effect:** a type change for `shortcut` in the showcase; nothing is published, so no old form is kept. **Tests:** the
attribute for one stroke and its absence for two; Mac and other signs. **Size M.**

### C2. Icons in the shared option type

`SelectOption`, and later the options of `Combobox`, `Menu` and `Listbox`, become one type in `core` with
`icon?: React.ReactNode`. It moves from batch 5 to batch 2, because `Menu` needs it. New slots `select-item-icon` and
`select-value-icon`. Each design gives both a size and a colour: Cup, Swi, Peb and Rul `text-secondary`, Lam the category
colour, Cel two cells wide. **Effect:** none without icons. **Tests:** the icon is not in the name; list and trigger show
the same one. **Size M.**

### C3. Nested sidebar items and row actions

```ts
interface SidebarItemProps {
  /** `SidebarItem`s one level deeper. The item gets a button of its own that folds them. */
  items?: React.ReactNode;
  defaultExpanded?: boolean;
  /** One button at the end of the row, reachable with the keyboard. */
  action?: { label: string; icon: React.ReactNode; onClick: () => void };
}
interface SidebarSectionProps { action?: SidebarItemProps['action'] }
```

Slots `sidebar-list-item` (structural), `sidebar-item-toggle`, `sidebar-item-action`; `data-level` is a number, so CSS
reads it from `--_level`. Deeper or movable trees use `Tree` (batch 8). The strip of icons shows only level 1.

Cup: disclosure triangle, 16 px in. Swi: angle at the end. Lam: guide line under the icon. Peb: indented pill. Rul: tree of
thin lines. Cel: `├` and `└`, now on a slot and not on `li`. The action is visible on hover and focus, and always on touch:
the same in each design. **Effect:** three slots to style. **Tests:** arrow keys pass a folded branch; a parent of the open
page starts open; the button is not inside the link. **Size M.**

### C4. `marker` and `selectedIcon`

- `marker?: string` on `IconButton` and `ToolbarButton`: "changed from default". The words go into the name, `data-marker`
  draws a dot (Cup, Swi, Lam, Peb), a small square (Rul) or a `*` (Cel).
- `selectedIcon?: ReactNode` on `SidebarItem`, `Tabs` and `destinations`, next to the planned `pressedIcon`. It replaces
  `iconSelected` in `pebblework.md`. Only the app can draw it. The component shows it in every design, so that no design
  has to choose.

**Tests:** name with marker; the second icon only while selected. **Size S.**

### C5. Rule: the title comes first

Write in `AGENTS.md`: a component with a title renders its header first, and the title has a slot of its own. `Dialog`,
`Field` and `FormSection` do it today (SPEC). It holds for `Popover`, `Card`, `Fieldset`, `ChartFrame` and `Code`. Rul and
Cel put the title in the edge of the box; the others get a good reading order. **Test:** one shared test on the first child.
**Size S.**

### C6. Actions that do not fit go into a menu

Already planned for `Toolbar` in batch 2 with `core/overflow`. Make it one behaviour for all designs: `ToolbarButton`s that
do not fit go into "More", the `primary` one last. A design gives no option, only the look of the button. Rulingpen can
then drop the CSS that removes icons between 700 and 1000 px. **Size M**, in batch 2.

## 3. Before batch 7 and batch 8

### D1. Shell part `destinations`

G1 proposes the option `narrowNavigation: 'bottomBar'`. That would let a design guess which places are the main ones.
Better: the app names them, the design places them.

```ts
/** The 3 to 5 main places of the app. The sidebar must have them too. */
destinations?: readonly { label: string; icon: ReactNode; selectedIcon?: ReactNode; href: string; selected?: boolean; badge?: ReactNode }[];
```

New part `destinations`, drawn by `NavRail`. `NavRail` then has no `side` for the app: `AppShell` sets it from the region.
A design may omit this part, because the sidebar has the same links. That makes it the fourth and last omittable part.

| Design | Regular | Narrow |
|---|---|---|
| Cup, Swi, Lam, Rul, Cel | Omit | Omit: menu button and drawer |
| Peb | Omit | `contentFooter`: bar at the bottom; actions move above it |

**Effect:** eight layouts name the part. **Tests:** `aria-current`; badge in the name; the last row of the content is not
covered. **Size M**, with `NavRail`. The planned `placement` of `BulkActionBar` has the same fault: the place belongs to the
design, not to the page.

### D2. Shell region `footer`

Add `'footer'` to `shellRegions`: over the full width below content and inspector, and it does not scroll. `StatusBar`
(batch 7) stands there. Rul moves its title block to it. Cel moves its status line to it, and Cup may move the path bar. Swi,
Lam and Peb do not use it. **Effect:** none until a design uses it. **Tests:** it stays below an open inspector; order of
Tab. **Size S.**

### E1. Row heights are names

`List`, `Tree`, `DataTable`, `TraceWaterfall`, `FlameGraph`, `MatrixGrid`, `PivotTable` and `Flowsheet` are planned with
`rowHeight` in pixels, with 20, 24, 28, 32 and 40 as values (VERIFIED in `components.md`). No design has those five.

```ts
/** Leave it out to follow the density. */
rowHeight?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // px from useResolvedTokens(['row-md']); default: the token `row`
```

| | `xs` | `sm` | `md` | `lg` | `xl` |
|---|---|---|---|---|---|
| Cup | 20 | 24 | 28 | 32 | 40 |
| Swi | 24 | 28 | 32 | 40 | 48 |
| Lam | 24 | 28 | 32 | 36 | 44 |
| Peb | 24 | 28 | 36 | 44 | 56 |
| Rul | 24 | 28 | 32 | 36 | 44 |
| Cel | 20 | 30 | 30 | 40 | 60 |

Cel gives `sm` and `md` the same height. That is allowed: a name promises an order, not a step.

**Work now:** change `components.md` and `component-catalogue.json`. No code exists. **Tests in batch 8:** a virtual list of
10,000 rows has the right length in each design, density and on touch. **Size S.** Keep `data-selection-edge="start | middle
| end | single"` in the same batch, as `linear.md` asks.

### E2. Text on a selected row

W9 asks for the token `color-on-selection-focused-secondary`. A rule does it without a token: **on a selected row a design
gives the public text, status and border tokens new values, and components read only public tokens there.** Cellwork
already does this for ten tokens (VERIFIED). Any icon, badge or chart inside the row is then right.

Cup, Cel: needed, their row is a full colour. Lam, Peb, Rul: tints, so the normal colours may pass; prove it in
`contrast.json`. Swi: only where its row is filled. **Test:** `Badge`, `StatusIcon` and `Sparkline` on a selected row,
contrast from pixels. **Size S**, one rule in `AGENTS.md`.

## 4. Before batch 13

### F1. Line widths are tokens

`design/tokens.ts`, three public tokens of type `dimension`; the list goes from 165 to 168:

| Token | Use | Cup | Swi | Lam | Peb | Rul | Cel |
|---|---|---|---|---|---|---|---|
| `line-thin` | Grid, rule, axis | 1 | 1 | 1 | 1 | 1 | 1 |
| `line-regular` | Edge of an object, connection in a graph | 1 | 1 | 1 | 1 | 1 | 1 |
| `line-strong` | Chosen edge, line of data | 2 | 2 | 2 | 2 | 2 | 2 |

Values of Rul are in its spec, the rest are ASSUMED. They start equal, but Rul already writes them as private tokens to change them. Cel planned data lines of 1.5 px and takes 2. Canvas and SVG read them with `useResolvedTokens`; `strokeWidth` in
`ui` never is a number. Batches 18 and 19 use the same tokens. Rul renames its private tokens. **Effect:** `pnpm check` asks
each design for three values. **Tests:** the present contract test. **Size S.** Do it with A1 if a token file is open anyway.

### F2. Series by pattern, names at the line

```ts
chart: {
  /** `pattern` gives each series a dash or a hatch as well as its colour. */
  seriesMark: 'color' | 'pattern';
  /** `direct` writes the name at the end of a line when there is room. */
  seriesLabels: 'legend' | 'direct';
}
```

An option, because CSS cannot make an SVG pattern and a design may not use `url()`. Conditions, so that behaviour stays the
same (owner decision 4):

1. `ui` draws six dashes and six hatches. A design does not add more. The colour is CSS of the design on
   `[data-series='1']` and so on, so Rul can draw its first series in ink.
2. A name at a line is the same button as in the legend: same name, same toggle, same keys.
3. More than four series, or no room: the legend, in every design.
4. In forced colours and with more contrast, always `pattern`, in every design.

| Design | Mark | Names |
|---|---|---|
| Cup, Swi, Lam, Peb | `color` | `legend` |
| Rul, Cel | `pattern` | `direct` |

No token for letter spacing: SVG text inherits it (VERIFIED in three browsers), and a canvas can read it from the page.
**Effect:** two keys in eight definitions. **Tests:** both options have the same roles and keys; six series can be told apart
in grey. **Size M**, inside `ChartFrame`.

### F3. Colours for amounts and for two directions

`design/tokens.ts`: `color-scale-1` to `-5` (little to much) and `color-diverge-1` to `-5` (3 is neutral). The list goes to
178.

- Step 1 has the least contrast with `surface`, in light and in dark. A value written on a step uses `text` or the page
  ground, whichever is stronger. `ui` chooses by calculation; the check asks for 4.5.
- VERIFIED: the values in `linear.md` pass on 19 of 20 steps. `diverge-2` in dark reaches only 4.46. Make it a little
  darker.
- Step 1 and the neutral step have 1.2 to 1.5 against `surface`, so a cell needs a gap, an edge or its number.

Lam has values. Cup, Swi, Peb and Cel make one scale from their accent. Rul has nothing in its spec: five steps of blue
ink (ASSUMED). **Tests:** steps get steadily darker or lighter; contrast per step. **Size M.**

## 5. Later

**L1. Names under the icons of a closed sidebar**, with Pebblework. `collapsedSidebar: 'hidden' | 'rail' | 'labelledRail'`.
In the third the name stays visible, there is no tooltip, and `data-rail="labelled"`. It must be an option: the tooltip is
made in code, and on touch there is no tooltip at all, so there an icon has no name to see. Only Peb uses it; Swi may want it
on touch. **Tests:** no tooltip, two lines of text, long names. **Size S.**

**Distance between a select and its list** (W7). Only Cellwork wants 0, and its margin works. Look again when `Menu`,
`Combobox` and `Popover` exist and a second design asks.

## 6. Rejected

| Request | Why not |
|---|---|
| R3 `lineCap` and `lineJoin` in `createIcons` | CSS on the icon does it; the spec has it working |
| R4 `layout: 'separate' \| 'joined'` on `FormSection` | How a form looks belongs to the design. A page that chooses it chooses a look. CSS can count the fields |
| W5 `--ui-space-inline-*` | Optional tokens break the closed list ("missing" would no longer be an error). Cellwork already sets `column-gap` in its CSS. Later the same for `Grid` |
| W4 `tracking-ui` | Letter spacing is inherited by SVG text; see F2 |
| W9 a token for dim text on a selection | The rule E2 is more general |
| G5 a token for springs | `linear()` in private CSS works, and Pebblework has it |
| G6 drawings of app icons per design | Accept it. Size and stroke are CSS. `selectedIcon` (C4) covers the one real need |
| G1 option `narrowNavigation` | Replaced by D1. A design would have to guess the places |
| W7 option `select.offset` | One user, and CSS works |
| C2, second half: a variant per region | CSS with `[data-region]` |
| C7 as an optional key | Accepted as a required key that may be `null` (A3) |

## 7. Mistakes in the three new specs

How: tables and CSS were taken out of the three files by script, built as packages in a copy of the repo, and run through
`gen` and `check`. Every item is VERIFIED unless it says otherwise.

**Right in all three:** 165 of 165 public tokens; no name twice; 103 slots of 18 components with each variant and state; no
unknown slot, axis value or attribute; every part of the shell placed once; `sidebarBar` not used when narrow; all option
keys present; widths inside their ranges; the TypeScript compiles.

### Pebblework

1. **Contrast fails.** `danger-text` on `pb.tonal` with `active` is 4.38 in dark and must be 4.5. The spec tells the
   builder to check exactly this pair, but its own 4.74 is for another layer. Make `danger-text` in dark a little lighter.
2. `text-wrap` breaks `truncate` for title, heading and reading text (A9).
3. It says that `:where()` repairs `accent-hover` on touch. It does not (A1).
4. Touch is smaller than relaxed: `row` 48 and 56, `--pb-field-md` 56 and 60, `--pb-field-lg` 64 and 68,
   `--pb-control-hero` 56 and 64.
5. The text names `--pb-stone-three`, which no table and no CSS defines.
6. Six private tokens are used by no CSS yet: `badge`, `on-badge`, `canvas-ground`, `grid`, `status-stone`, `track`. Add
   them with the component that needs them.

### Rulingpen

1. The values of `pencil-none` exist only in prose, so the token file cannot be made exactly from part 3. This review
   filled them in; its contrast result for that file rests on those values.
2. After A1, one ink with more contrast turns `danger-text` red again.
3. Series 1 is 3 px in the chart text, but `line-strong` is 2 px. Choose one.
4. `R1` proposes `struck?: boolean`; use the words (A7).
5. `--rp-grid` and `--rp-grid-minor` are used by no CSS yet.
6. If the owner chooses one ink only, or red only, drop the modifier. It is the only part that needs care with A1.

### Cellwork

1. **Contrast fails as written:** 12 messages "`ui.color.hover` is see-through and needs a surface before it", on touch.
   Write the grounds as `["ui.color.surface", "ui.color.hover"]`. With that, all pairs pass.
2. Touch is smaller than relaxed: `space-md` 12 and 20, `space-xl` 24 and 30, `space-2xl` 36 and 40, `space-3xl` 72 and 80,
   `pane-padding` 24 and 30, `--cw-margin` 9 and 24.
3. It says that Chromium on a Mac only pretends in forced colours. Chromium 161 does repaint: backgrounds go and borders
   change colour. WebKit is the one that pretends. The present Chromium tests can check forced colours.
4. It says C3 of `linear.md` makes its hidden last crumb unnecessary. C3 as written does not: path and title are in
   different rows. A6 does.
5. Its fix for the placeholder fails `pnpm check` without the exception of A2.
6. Compact rows and controls of 20 px are below the 24 px target of WCAG 2.2. The spec admits it.
7. `--cw-reading-cell` and `--cw-rev-ground` are used by no CSS yet.

### In all three, and elsewhere

- They end a scope with `to ([data-design]:not([data-design='x']))`, as Switchyard does. `AGENTS.md` and Cupertino use
  `to (:scope [data-design])`. The check takes both. Choose one and let the check ask for it.
- `linear.md`: `shadow-raised` has two layers in light and one in dark. The generator refuses that. Give both schemes the
  same geometry, and only other colours.
- `linear.md`: the layouts need `views`, `viewActions`, `closed` and `breadcrumbs` after part 1.

## 8. Order of work

1. **A1, A2, A9.** Tools and defects. No design has to wait for them.
2. **A3 to A8 in one go**, with one ADR (owner decision 6). They touch the same files, and every layout changes only once.
   Update both designs, `plain-design.ts`, `third-design.ts`, the kit pages and the ferry page.
3. Repair the specs (part 7). Then build Lampblack.
4. B, C, D, E and F as the first step of their batch. E1 and the rules B1, C5 and E2 are only text: do them now.

## 9. Limits

- The changes A1 and A2 were built and measured in a scratch copy. The others are types on paper: they were not compiled.
- Looks per design in A7, B2, C1 to C4 and the values in F1 are proposals (ASSUMED) where the specs say nothing.
- Lampblack was not built from its tables. Its layouts were read, and its scale colours were calculated.
- Safari on a real iPhone, Windows and real screen readers were not tested.
