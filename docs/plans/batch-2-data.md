# Build plan for batch 2: status, tables and facts

2026-12-26. For the agents that build it. Read this file, `AGENTS.md` and your own group in part 7. You need no other agent.

**The base is done.** Every component of this batch is in the repo with its behaviour, its contract, a kit page and first
tests. What is missing is the look in each of the six designs. The code is the truth: where this file and the code differ,
trust the code and correct this file. The types below come from the source, without its comments.

**No WebKit on this Mac**, also not for one test. Use Chromium, and Firefox for a second opinion.

**Labels.** VERIFIED: run in Chromium by this plan. SPEC: from `docs/research`. ASSUMED: judgement; change it when it looks
wrong. All looks below are SPEC or ASSUMED; look at `.shots/idea-<design>-*.png` first.

**Short names.** Cup Cupertino, Swi Switchyard, Lam Lampblack, Peb Pebblework, Rul Rulingpen, Cel Cellwork.

## 1. What is built

| Group | Parts |
|---|---|
| Shared (done) | tones and statuses, language and time zone, part of a range, clock, words, 19 icons, colours of categories, CSS budget |
| A. Status | `Badge`, `Tag`, `StatusIcon`, `Meter`, `Progress`, `Spinner`, `Skeleton`, `Avatar`, `Banner`, `EmptyState` |
| B. Facts | `Table`, `DescriptionList`, `FormattedNumber`, `RelativeTime`, `Card`, `Separator`, `Heading`, `Link`, `Collapsible`, `Accordion`, `ScrollArea` |
| Join | the pages Departures and Fleet, old places that use the new parts, the full `ci` |

**Order.** A and B at the same time, then Join.

## 2. Decisions

1. **One place for status**: `core/status.ts`. `Tone` is neutral, info, success, warning, danger. `toneSigns` gives each an
   icon and a word, `statusSigns` gives each of the ten statuses a tone, an icon and a word. `Badge`, `StatusIcon`, `Banner`
   and `Meter` read it. `StatusTone` and `StatusProps` of rows stay as they were, and `Table` and `DescriptionList` use them.
   So colour is never the only sign, unless an app takes the glyph away with `icon={null}`.
2. **What an icon tells is an attribute and not an axis**: `status` of `StatusIcon`, `kind` of `EmptyState`. The kit test
asks
   that each value of an axis changes the CSS, and here the glyph does the work.
3. **Values go to CSS as `--ui-part`, from 0 to 1**, not as a width. A design then draws a bar, whole cells or a dimension
line
   without a prop. `usePart` sets it again after the start of React, because a strict content policy blocks the `style` of a
   server and React does not notice. VERIFIED.
4. **Colours of categories**: whatever has `data-color` gets `--ui-category-fill`, `-on-fill`, `-line`, `-muted` and `-text`
   from `structure.css`. A design reads these and never writes eight rules.
5. **`DesignProvider` has `locale` and `timeZone`.** Inside it every number and time follows them, also `NumberField` and
   `Slider`. Without them the browser decides, and the HTML of a server is English until React has started. An app with a
   server gives both.
6. **Table has data, not children.** Only so can it sort, make blocks on a phone, and stay the same for `DataTable`.
7. **`Accordion` reuses the slots of `Collapsible`**, so a design draws that row once.
8. **The weight of CSS is a budget per component**, in `tools/design-build/src/budget.ts` and nowhere else: 3600 bytes, plus
   575 for each component, after compression. With 31 components that is the old limit of 21 kB; with the 52 of now it is
   about 32.7 kB. One component alone may be 2400, with two exceptions that say why. A new component needs no change there.
   Raise a number only with a reason in the file. Tip: put rules that several slots share in one `:is()`.

## 3. Traps

| Trap | Answer |
|---|---|
| Base UI puts a hidden letter in a meter and in progress, hidden by a style that a strict policy blocks | `structure.css` hides it. The label has the same role, so the rule skips what has a slot |
| Base UI gives the indicator a width by style, which wins from CSS | the component takes it away; use `--ui-part` |
| `hidden="until-found"` is no `display: none` | `structure.css` leaves it out of the reset; padding on the panel would show when it is closed |
| The panel of an open part is measured in pixels | only the height moves, with `--ui-duration-*`; no padding or border on the panel |
| `StatusIcon` ends in `-icon`, as slots of glyphs do | `structure.css` gives it its own size back; do not write rules for `[data-slot$='-icon']` |
| A `tr` cannot be a place for `position: absolute` in every browser | the row is pressed by code; no `::after` over a row |
| `scrollWidth` rounds up in WebKit, and Tab skips buttons there | compare with a pixel of room; use `pressTab()` |
| `rerender` of a test drops the design | `renderAgainIn` in `tests/support/render.tsx` keeps it |
| An `alert` that is there from the start is not heard | show the `Banner` when it happens, do not hide it with CSS |
| `valueOf` is a method of every object in TypeScript | the string is called `ofTotal` |
| Head cells that stay need an opaque ground, also when hovered | take `surface` or `canvas`, not a tint alone |

Private tokens that are there already: Peb `--pb-badge`, `--pb-on-badge`, `--pb-status-stone` (28, compact 20); Cup
`--cup-row-stripe`; Cel `--cw-rev-ground`. Their contrast is in `tokens/contrast.json`. Other private tokens: each group adds
its own, at the end of the group of the design in the file, so that the two do not meet. A status text on a new ground needs
a
pair in `contrast.json`.

## 4. Group A: status and messages

### 4.1 Badge

A short status or a count of something else. Nobody can press it. A `tone` brings the glyph of `core/status.ts` in the looks
`tint`, `outline` and `solid`. A dot and a count have none, so their words must say it. A number is written with `Intl`;
`max` makes 128 into 99+; `label` replaces what people hear.

```ts
interface BadgeProps extends React.ComponentProps<'span'> {
  children: React.ReactNode;
  appearance?: Axes['appearance'][number];
  tone?: Axes['tone'][number];
  icon?: React.ReactNode;
  max?: number;
  label?: string;
  size?: ChoiceSize;
}
```

- Slots: `badge`, `badge-dot`, `badge-icon`, `badge-label`
- Axes: `appearance` tint, outline, solid, dot, count; `tone` neutral, info, success, warning, danger; `size` md, sm (the
  first is the default)
- States: none
- The same everywhere: one line, cut off at the end of its place.
- Designs: Cup: a count is grey text without a pill, a status is a dot and a word. Swi: pill of 12/16 in a tint, dot of 7 px
  with a ring. Lam: chip of 24, a pill with a dot. Peb: pill of 20, 12/600, `--pb-badge` for a count. Rul: icon and word
  without a box, a count in a balloon in mono 12. Cel: tint, outline as brackets, solid as a plate, count bold, dot as ●.
- Tests that are there: glyph, language, `max`, hidden words, size of the container, cut words.
- Left out: closing (that is `Tag`), pulse, position on another element.

### 4.2 Tag, TagGroup

A value that people give, filter by or take away. The words are a button only with `onClick`, and the cross is a button
beside it, never inside it. Delete and Backspace do the same as the cross; a key that people hold removes one. In a group
the focus goes to the same button of the next tag, else of the one before it, else to the group, also when the tag goes much
later because a server had to answer. When the whole group goes, the focus goes on to what comes next in the page
(`core/focus.ts`, also in `Banner` and `EmptyState`). `selected` says `aria-pressed`, so it needs `onClick`. With `onClick`,
`aria-*` goes to the button.

```ts
interface TagProps extends Omit<React.ComponentProps<'span'>, 'children' | 'color' | 'onClick'> {
  children: string;
  color?: CategoryName;
  icon?: React.ReactNode;
  onRemove?: () => void;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  selected?: boolean;
  disabled?: boolean;
  size?: ChoiceSize;
}
interface TagGroupProps extends Omit<React.ComponentProps<'div'>, 'aria-label'> {
  label: string;
}
```

- Slots: `tag`, `tag-button`, `tag-mark`, `tag-icon`, `tag-label`, `tag-remove`, `tag-group`
- Axes: `size` md, sm (the first is the default)
- States: hover, active, focus, disabled, selected
- Attributes: `color`. A design may ignore them
- The same everywhere: group wraps, with rows so far apart that no cross covers another (a design with higher tags can set a
  smaller `row-gap`: height of the tag plus gap is at least `--ui-target-size`); the words are cut, the cross never. The box
  of `tag-remove` is as large as `--ui-target-size` and adds nothing to the height of the tag, so it can be higher than the
  tag: draw hover and focus on its icon, or on a `::before` of the size that you want. `tag-button::after` is the place that
  a finger can hit.
- Designs: colour comes from `--ui-category-*` (part 2). Cup: rounded box of the control. Swi and Lam: pill with a dot. Peb:
  height of `control-xs`, corner 0.3 of it. Rul: box of 24 with a strip of 8 px in the colour. Cel: a square of one cell and
  the word. `selected` must also show without colour: a check, a border or a plate.
- Tests that are there: focus after removing, keyboard, pressed, disabled, colour.
- Left out: a number for tags without room, editing in place, dragging.

### 4.3 StatusIcon

A shape, a colour and a word. Work: `backlog`, `todo`, `active`, `review`, `done`, `cancelled`. Level: `ok`, `late`,
`failed`, `off`. The table in `core/status.ts` gives each its tone, icon and word. Without visible words the word is hidden
text. `label` is what people hear, also in place of words that they see (`+35`). `status` is an attribute and not an axis,
because the glyph tells one from the other.

```ts
interface StatusIconProps extends React.ComponentProps<'span'> {
  status: Status;
  children?: React.ReactNode;
  label?: string;
  tone?: Tone;
  size?: ChoiceSize;
}
```

- Slots: `status-icon`, `status-icon-mark`, `status-icon-label`
- Axes: `tone` neutral, info, success, warning, danger; `size` md, sm (the first is the default)
- States: none
- Attributes: `status`. A design may ignore them
- The same everywhere: mark of `icon-md` (`sm`: `icon-sm`), the words on the baseline of the text around it.
- Designs: Cup and Swi: a dot is not enough, keep the shapes. Lam: circle that fills. Peb: soft shapes of its own for the
  mark, `--pb-status-stone` where the mark stands on a stone. Rul: line icons. Cel: ● good, ▲ look, ✕ wrong, ◇ off, ◆
  information (drawn in `icons.tsx`). Cancelled is a circle with a line through it, because the cross is what failed. Rul: a
  triangle is danger, a pencil is a warning, so nobody has to tell them apart by colour. Other shapes go in `icons` of the
  design, not in CSS.
- Tests that are there: every status has another word and another shape (six designs), own words, own tone.
- Left out: a mark that shows a percentage (that is `Progress` with `shape="ring"`).

### 4.4 Meter

An amount in a range. `limits` turns the tone; when `danger` is below `warning`, little is bad. A tone other than neutral
always has a glyph beside the value, and its word or `message` is part of `aria-valuetext`. A percentage is rounded down, so
639 of 640 is 99%. A value that is no number is empty, neutral and a dash, and people hear "No value"; a `max` that is no
number is left out. Without a visible label it needs `aria-label` (an app that forgets it gets an unnamed meter: axe finds
it).

```ts
interface MeterLimits {
  warning?: number;
  danger?: number;
}
interface MeterProps extends Omit<
  React.ComponentProps<typeof BaseMeter.Root>,
  'children' | 'getAriaValueText' | 'locale' | 'render'
> {
  value: number;
  min?: number;
  max?: number;
  label?: React.ReactNode;
  showValue?: ShownValue;
  format?: Intl.NumberFormatOptions;
  limits?: MeterLimits;
  tone?: MeterTone;
  message?: string;
  size?: ChoiceSize;
}
```

- Slots: `meter`, `meter-label`, `meter-value`, `meter-track`, `meter-indicator`, `meter-message`
- Axes: `tone` neutral, success, warning, danger; `size` md, sm (the first is the default)
- States: none
- Attributes: `labelled`. A design may ignore them
- The same everywhere: label and value above the line, or the value after the line without a label (tables). With a label it
  is a flex box and not a grid: the value goes below a label whose longest word has no room beside it. Give the spaces with
  `gap` on `meter`, never with margins on the parts. The line gets `--ui-part` from 0 to 1. The indicator has the width
  `--ui-part * 100%`.
- Designs: **bar, blocks or a dimension line is CSS on `meter-track` and `meter-indicator` only.** Cup: bar 6 high (small 3)
  with an edge, `--cup-slider-rest` and `--cup-slider-fill`. Swi: 8 px. Lam: 4 px. Peb: two stones with 2 px between, 8 high
  (small 6). Rul: dimension line, end marks on the track, a bar of 5 px. Cel: whole cells of 8 px, 12 high (small 8),
  `round(up, calc(var(--ui-part) * 100%), 8px)`, the rest dots. In a table all lines begin and end below each other, and as
  blocks they are 12 rem at most. In forced colours the indicator needs a border or `CanvasText`.
- Tests that are there: both texts are the same, language, range and no range, both directions of `limits`, message, label is
  visible.
- Left out: marks on the line, several values in one meter (a chart).

### 4.5 Progress

How far a task is; `null` when nobody knows, and so is something that is no number, such as 0 of 0. A ring is an SVG with
`pathLength=1` and the attribute `stroke-dasharray`, so no content policy blocks it.

```ts
interface ProgressProps extends Omit<
  React.ComponentProps<typeof BaseProgress.Root>,
  'children' | 'getAriaValueText' | 'locale' | 'render' | 'value'
> {
  value: number | null;
  min?: number;
  max?: number;
  label?: React.ReactNode;
  showValue?: ShownValue;
  format?: Intl.NumberFormatOptions;
  shape?: Axes['shape'][number];
  size?: Axes['size'][number];
}
```

- Slots: `progress`, `progress-label`, `progress-value`, `progress-track`, `progress-indicator`, `progress-ring`,
  `progress-ring-rest`, `progress-ring-value`
- Axes: `shape` bar, ring; `size` md, sm, lg (the first is the default)
- States: complete, indeterminate
- Attributes: `labelled`, `progressing`. A design may ignore them
- The same everywhere: a bar as `Meter`; a ring left of its words, `icon-md` large until a design says more. The ring starts
  at the top.
- Designs: stroke, width and size of the ring, the way it moves without a value. Movement uses `--ui-duration-*`; without
  movement the design shows a still pattern (Cup and Rul: hatching). Cup: 6 high (3 small). Rul: box of 10 px, hatched. Cel:
  as `Meter`.
- Tests that are there: bar and ring with a value, without, complete; no dot at 0; label is visible.
- Left out: progress of a scroll, buttons to stop (put them beside it).

### 4.6 Spinner

For a short wait. The words are there from the start with `children`, else a hidden "Loading" after `delay`. It is a
`status`, so people hear it once.

```ts
interface SpinnerProps extends React.ComponentProps<'span'> {
  children?: React.ReactNode;
  label?: string;
  size?: (typeof spinnerSpec.axes.size)[number];
  delay?: number;
}
```

- Slots: `spinner`, `spinner-label`
- Axes: `size` md, sm, lg (the first is the default)
- States: none
- Attributes: `waiting`. A design may ignore them
- The same everywhere: keeps its room while it waits.
- Designs: size of the glyph and the space to the words. The glyph turns by itself (`structure.css`, `ui-spin`); Cel turns in
  eight steps. Cup: 16, small 10, large 32.
- Tests that are there: words, delay without a jump.
- Left out: a cover over a page.

### 4.7 Skeleton

The place of what comes. A line is `1lh` high, so it is as high as a line of text. With `children` it has exactly the size
of the real thing, which is inert and invisible. A circle without `children` is as high as a line. It says nothing to a
screen reader: the part that loads has `aria-busy`.

```ts
interface SkeletonProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  shape?: (typeof skeletonSpec.axes.shape)[number];
  lines?: number;
  width?: (typeof skeletonSpec.attributes.width)[number];
  children?: React.ReactNode;
}
```

- Slots: `skeleton`, `skeleton-line`
- Axes: `shape` text, block, circle (the first is the default)
- States: none
- Attributes: `width`. A design may ignore them
- The same everywhere: all sizes and widths. A design draws only.
- Designs: the colour of the bar in `skeleton-line` (lower than the line: use a background with a size), of the block and the
  circle. Lam: `color-hover`, no movement. Rul: dashed boxes. Cel: dots. Forced colours: a border, or it is gone. A `width`
  is a part of the place.
- Tests that are there: size equals the real thing to the pixel, not reachable, line height.
- Left out: shimmer as a prop.

### 4.8 Avatar, AvatarGroup

Picture, else first letters of the first and last word (one letter in Arabic script). `color="auto"` gives a name always the
same colour. `decorative` when the name stands beside it. What else an app knows about `people` stays out of the page.

```ts
interface AvatarProps extends Omit<React.ComponentProps<typeof BaseAvatar.Root>, 'children' | 'render'> {
  name: string;
  src?: string;
  size?: Axes['size'][number];
  shape?: Axes['shape'][number];
  color?: CategoryName | 'auto';
  decorative?: boolean;
}
interface AvatarGroupProps extends Omit<React.ComponentProps<'ul'>, 'aria-label' | 'children'> {
  label: string;
  people: readonly Pick<AvatarProps, 'color' | 'name' | 'src'>[];
  max?: number;
  size?: AvatarProps['size'];
  shape?: AvatarProps['shape'];
}
```

- Slots: `avatar`, `avatar-image`, `avatar-initials`, `avatar-group`, `avatar-more`
- Axes: `size` md, xs, sm, lg, xl; `shape` circle, square (the first is the default)
- States: none
- Attributes: `color`. A design may ignore them
- The same everywhere: centred, picture fills it. `avatar-more` grows with its number: +9.999 is not cut.
- Designs: the sizes xs to xl, about 16, 20, 28, 40 and 64; round and square (Cel: always square, `shape` changes the frame;
  the axis must change something). The group: a ring between two, and an overlap of 2 px at most, and none on small ones and
  squares, or the next one lies on the letters. Rul: balloon of 28. Forced colours: a border.
- Tests that are there: letters, name once, picture that fails, count in a group and never "1 more".
- Left out: presence dot (put a `StatusIcon` beside it), editing a picture.

### 4.9 Banner

A message about a page or a part, never about one field. Icon and a hidden word say the tone. `danger` is an `alert`, the
others a `status`; `live={false}` when it is always there. When its cross or a button in it takes it away, the focus goes on
to what comes next, unless the app put it elsewhere. A live region is only heard when it comes into a page that is
already there.

```ts
interface BannerProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  tone?: Axes['tone'][number];
  title: React.ReactNode;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  onDismiss?: () => void;
  placement?: Axes['placement'][number];
  live?: boolean;
}
```

- Slots: `banner`, `banner-icon`, `banner-body`, `banner-content`, `banner-title`, `banner-description`, `banner-actions`,
  `banner-dismiss`
- Axes: `tone` info, success, warning, danger, neutral; `placement` section, page (the first is the default)
- States: none
- The same everywhere: icon, words, buttons, cross in one line; the buttons go below when the words would have less than
  about 14 em, and the icon and the cross stay beside the title. Give the space between the parts with `gap` on `banner`:
  `banner-body` takes it over. Nothing sticks out at 200 px. A long button gets a second line and is not cut.
- Designs: Cup: tint with a line. Swi: tint, corner 8. Lam: line and icon. Peb: a stone in the tint. Rul: frame with a
  hatched strip. Cel: one cell in the tone. `page` goes from edge to edge without corners.
- Tests that are there: words, role, cross, narrow with long words.
- Left out: a stack of them, a time after which it goes (that is a toast).

### 4.10 EmptyState

Why there is nothing and what to do. `kind` brings an icon, and `icon={null}` leaves it out; `error` is an `alert`;
`onRetry` adds the button in front. `level` makes the title a heading. When its button takes it away, the focus goes to what
came in its place. A finger does not land in a field that way, because the keys of a phone would open.

```ts
interface EmptyStateProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  kind?: Kind;
  icon?: React.ReactNode;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  onRetry?: () => void;
  level?: 2 | 3 | 4 | 5 | 6;
  size?: (typeof emptyStateSpec.axes.size)[number];
}
```

- Slots: `empty-state`, `empty-state-icon`, `empty-state-title`, `empty-state-description`, `empty-state-actions`
- Axes: `size` md, sm, lg (the first is the default)
- States: none
- Attributes: `kind`. A design may ignore them
- The same everywhere: centred, words balanced.
- Designs: sizes and the ground of the icon. Swi: border, corner 12. Peb: icon on a stone of 96. Cel: a drawing of characters
  is not allowed, use the icon.
- Tests that are there: retry, order of the buttons, heading only when asked.
- Left out: pictures (give one as `icon`).

### 4.11 Tests for all of them

`tests/components/status-and-messages.test.tsx`: what an app gives arrives (ref, id, class, style, `aria-*`), size of the
place, German words at 288 and 200 px, right to left, HTML of a server, and pictures in forced colours. Its tests "the design
shows ..." (meter, bar, ring, tag that is on, skeleton, edge of an avatar) fail until a design has the look.

## 5. Group B: tables and facts

### 5.1 Table

A real HTML table. Explicit ARIA roles stand on every element, because a row that is drawn as a block loses its role in a
browser.

**Behaviour.** Sort buttons in the head, `aria-sort` on the column that sorts, ascending first. Missing values last in both
directions. `sortRows={false}` for a server. With `rowHref` or `onRowPress` the name of the row is a real link or button; a
press elsewhere in the row is sent to it with the same keys. On a row with `rowHref`, Command, Control, Shift and the middle
button open a new tab with `window.open`, because Firefox does not open one for a click that code makes. `onRowPress` hears
the first three and can stop them; it does not hear the middle button, as on a link. A press on anything that can have the
focus, in a popup, or while text in that row is selected does nothing. `aria-*` of the app goes to the `table`, other props
to the box around it.
Choosing a row draws two rows again, also when the app gives a new `onRowPress` or `sort` each time.

**Keyboard.** Tab goes through the head, then the link and the controls of each row. No arrow keys: that is a grid, for
`DataTable`.

**Selected** is one row: `aria-current` on its link. **Status of a row**: `StatusProps`, as `Item`. Colour is never enough,
so give the row a `StatusIcon` in a column with `aside`.

**Loading.** Without rows: five rows of `Skeleton` with the right height. With rows: the old ones stay, `data-loading` on the
table. **Empty**: `empty`, else an `EmptyState` with "Nothing here yet".

**Phone.** `hideBelow` leaves columns out below 60, 45 and 36 rem of the table itself (container queries, so also from a
server). Below 36 rem rows become blocks, because between 30 and 36 rem the usual columns did not fit in any design: name
and `aside` in the first line, then a line per value with the name of its column; the head keeps only its sort buttons. A
column with `hideBelow` stays away there too. `narrow="table"` keeps the columns. **No room.** Whenever the columns are
wider than the table, it gets `data-wide` and scrolls sideways by itself, and the head then does not stay with the page.
This needs React: the HTML of a server alone lets the page scroll.

```ts
interface TableSort {
  column: string;
  direction: 'ascending' | 'descending';
}
interface TableColumn<Row> {
  id: string;
  header: string;
  headerHidden?: boolean;
  cell: (row: Row) => React.ReactNode;
  align?: (typeof tableSpec.axes.align)[number];
  sortBy?: (row: Row) => Date | number | string | null | undefined;
  footer?: (rows: readonly Row[]) => React.ReactNode;
  rowHeader?: boolean;
  width?: Attributes['width'][number];
  hideBelow?: Attributes['hide-below'][number];
  aside?: boolean;
}
interface TableProps<Row> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  label: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  getRowId: (row: Row) => string;
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  sortRows?: boolean;
  rowHref?: (row: Row) => string | undefined;
  onRowPress?: (row: Row, event: React.MouseEvent) => void;
  selected?: string | null;
  rowStatus?: (row: Row) => StatusProps | undefined;
  rowHeight?: Attributes['row-height'][number];
  stickyHeader?: boolean;
  fill?: boolean;
  loading?: boolean;
  empty?: React.ReactNode;
  narrow?: Attributes['narrow'][number];
}
```

- Slots: `table`, `table-grid`, `table-head`, `table-head-cell`, `table-sort`, `table-sort-icon`, `table-body`, `table-row`,
  `table-cell`, `table-link`, `table-foot`, `table-empty`
- Axes: `align` start, end; `tone` neutral, warning, danger (the first is the default)
- States: hover, active, focus, selected, loading, struck
- Attributes: `row-height`, `narrow`, `fill`, `sticky`, `wide`, `hide-below`, `width`, `row-header`, `aside`, `label`,
  `sorted`, `pressable`. A design may ignore them
- The same everywhere: all of the above, row height `--ui-table-row` from `rowHeight` (default `--ui-row`), sticky head at
  `--ui-sticky-offset`, alignment, 40% for a column with `fill`.
- Designs: padding of cells, lines, head, foot, hover, selected, struck. The head must have an opaque ground, or rows show
  through. The focus ring goes on `table-link`. **Never a bare `:has()` and never `+` between rows.** Stripes:
  `:nth-child(even)`. On a selected row a design gives the public text, status and border tokens new values. Cup: rows 24,
  head 28 in 11 px, `--cup-row-stripe`, selection corner 5. Swi: rows 40, hairlines, head strip. Lam: no lines, line below
  the head and above the sums. Peb: head as small text, selected as a stone. Rul: head in lettering capitals 13 on a line of
  2 px, rows 36 with 1 px, numbers in mono. Cel: head secondary with a line, no lines between rows, selected as a plate
  `--cw-rev-ground`. As blocks: padding per block and a line or space between them; set the font of `td::before`.
- Tests that are there: roles at 900 and 320 px, sorting, server order, presses, links with keys, sums, alignment, hidden
  columns, blocks, sticky head, loading height, empty, 500 rows.
- Left out: choosing several rows, groups, resizing, moving columns, virtual rows: `DataTable`, later. **It uses the same
  slots**: rows that are not drawn become one `tr` with a height before and after, so a design is right for both. It moves
  the row and the head cell of `table.tsx` into a shared file then, not before.

### 5.2 DescriptionList

Facts about one thing, as a `dl`. 0 is a value; nothing is a dash with a hidden "No value". `struck` says why, also when
there is no value.

```ts
interface DescriptionListItem extends StatusProps {
  label: string;
  value?: React.ReactNode;
  action?: React.ReactNode;
  key?: string;
}
interface DescriptionListProps extends Omit<React.ComponentProps<'dl'>, 'children'> {
  items: readonly DescriptionListItem[];
  layout?: (typeof descriptionListSpec.axes.layout)[number];
}
```

- Slots: `description-list`, `description-list-item`, `description-list-label`, `description-list-value`,
  `description-list-action`
- Axes: `layout` rows, stacked, columns; `tone` neutral, warning, danger (the first is the default)
- States: empty, struck
- The same everywhere: all rows share their columns (`subgrid`). The labels are as wide as the longest one, 40% at most, so
  the values begin below each other. A button stands at the end and takes no room from rows without one. A long date goes on
  below. `stacked` and `columns` put the value below.
- Designs: space, colour of the label, lines (Rul: ruled rows of 32), numbers in mono (Rul).
- Tests that are there: 0, empty, struck, long words at 240 px, straight values.
- Left out: copying a value, editing in place (use a field).

### 5.3 FormattedNumber

Any `Intl.NumberFormat` in the language of the page. `total` writes "512 of 640" with the string `ofTotal`, which may put the
whole first. No value and `NaN` are a dash; without a `total` that is a number only the value shows. A loss that rounds to
nothing is 0 and not -0.

```ts
interface FormattedNumberProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  value: number | null | undefined;
  format?: Intl.NumberFormatOptions;
  total?: number | null;
  locale?: string;
}
```

- Slots: `formatted-number`, `formatted-number-value`, `formatted-number-rest`
- States: empty
- The same everywhere: never breaks; the language of the words says which way they go, not the page.
- Designs: digits of one width, the rest (`formatted-number-rest`) lighter. The word is the same in every design; Rul may
  draw it smaller, not replace it.
- Tests that are there: language, own language, 0, missing, order of the words.
- Left out: change with a colour and an arrow (`Stat`, later). Use `signDisplay`.

### 5.4 RelativeTime

One clock for the page, every 30 seconds and when the tab comes back. Under a minute is "now"; from 7 days on it is a date.
`now` fixes the clock, for the showcase and pictures; one that is no time is ignored. A zone in `format` is that of the whole
time, also of its `title`. The HTML of a server is put right before the first paint, without a
warning. The exact time is the `title`, unless the app gives one: only a pointer finds it, so show the date itself where it
matters. "Yesterday" and "tomorrow" are dates in the zone of the page: 42 hours ago can be "1 day ago".

```ts
interface RelativeTimeProps extends Omit<React.ComponentProps<'time'>, 'children' | 'dateTime'> {
  date: Date | number | string | null | undefined;
  mode?: 'date' | 'relative';
  length?: 'long' | 'narrow' | 'short';
  threshold?: number;
  format?: Intl.DateTimeFormatOptions;
  now?: Date | number;
  timeZone?: string;
  locale?: string;
}
```

- Slots: `relative-time`
- States: empty
- The same everywhere: never breaks.
- Designs: digits of one width.
- Tests that are there: border cases, language, zone, no date, clock, server in another zone.
- Left out: durations and deadlines.

### 5.5 Card

A frame around one subject. With `href` or `onClick` the title is the link and lies over the card; other controls stand above
it. That needs a `title`. 0 is something to show, in every part. `selected` says `aria-current` without a link too, and an
`aria-label` of the app wins from the title. What is inside keeps its own looks: a component starts its private `--_name`s
again at its root.

```ts
interface CardProps extends Omit<React.ComponentProps<'div'>, 'onClick' | 'title'> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  variant?: Axes['variant'][number];
  padding?: Axes['padding'][number];
  level?: 2 | 3 | 4 | 5 | 6;
  href?: string;
  onClick?: (event: React.MouseEvent) => void;
  selected?: boolean;
}
```

- Slots: `card`, `card-header`, `card-title`, `card-link`, `card-description`, `card-actions`, `card-body`, `card-footer`
- Axes: `variant` plain, raised, sunken; `padding` md, none, sm (the first is the default)
- States: hover, active, focus, selected
- Attributes: `pressable`. A design may ignore them
- The same everywhere: title, description and actions in a head, body, foot.
- Designs: padding per axis, `none` only for the body, ground, line, shadow. Cup: `--cup-card`. Swi: tray with a head strip.
  Lam: line. Peb: stone. Rul: frame of 1 px, selected 2 px and a hatched strip. Cel: box of 1 px with the title in its edge.
- Tests that are there: group, name, pressing beside controls, selected.
- Left out: folding (put a `Collapsible` in it), pictures.

### 5.6 Separator

A line; with a word in it for "or".

```ts
interface SeparatorProps extends Omit<React.ComponentProps<typeof BaseSeparator>, 'children' | 'render'> {
  label?: string;
}
```

- Slots: `separator`, `separator-label`
- Axes: `orientation` horizontal, vertical (the first is the default)
- States: none
- Attributes: `labelled`. A design may ignore them
- The same everywhere: stretches in a row.
- Designs: colour and thickness; the two lines beside the word with `::before` and `::after`.
- Tests that are there: role, name, direction.
- Left out: space as a prop.

### 5.7 Heading

The level is for the page, the size for the eye. `anchor` makes it a link to itself.

```ts
interface HeadingProps extends React.ComponentProps<'h2'> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  size?: HeadingSize;
  anchor?: boolean;
}
```

- Slots: `heading`, `heading-anchor`
- Axes: `size` md, sm, lg, xl, display (the first is the default)
- States: hover, focus
- The same everywhere: balanced lines, room for a bar that stays.
- Designs: the ramps `text-ui-*` and, for `xl` and `display`, the reading ramp. The state focus is on `heading-anchor`.
- Tests that are there: level, link.
- Left out: a number or an icon before it.

### 5.8 Link

Goes elsewhere. `external` opens a window and says so with an arrow and words. `render` is for routers.

```ts
interface LinkProps extends useRender.ComponentProps<'a'> {
  appearance?: (typeof linkSpec.axes.appearance)[number];
  external?: boolean;
  render?: useRender.ComponentProps<'a'>['render'];
}
```

- Slots: `link`, `link-icon`
- Axes: `appearance` inline, quiet (the first is the default)
- States: hover, active, focus
- The same everywhere: the arrow is 0.85 em; long words break.
- Designs: `inline` must be known without its colour: an underline. `quiet` shows it on hover and focus. Rul: ink, underline
  1 px.
- Tests that are there: words, router, ref.
- Left out: a look of a button: `ButtonLink`.

### 5.9 Collapsible

The title is the button, `actions` stand beside it. The browser finds words in a closed panel (`until-found`) and opens it.

```ts
interface CollapsibleProps extends Omit<
  React.ComponentProps<typeof BaseCollapsible.Root>,
  'onOpenChange' | 'render' | 'title'
> {
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  level?: 2 | 3 | 4 | 5 | 6;
  children: React.ReactNode;
}
```

- Slots: `collapsible`, `collapsible-header`, `collapsible-trigger`, `collapsible-icon`, `collapsible-title`,
  `collapsible-meta`, `collapsible-actions`, `collapsible-panel`, `collapsible-content`
- States: hover, active, focus, disabled, open
- The same everywhere: long words break, in the title and in the panel; icon, title, `meta`, actions in a line; the icon
  turns. `meta` takes half of the room at most, and 0 shows.
- Designs: height of the row, the place of the icon (`order`), padding on `collapsible-content` and **never on the panel**,
  the ground of a hovered row, which may reach out with a shadow and never with a box (a box makes the page wider), height
  that moves: `--collapsible-panel-height` in a Collapsible, `--accordion-panel-height` in an Accordion.
- Tests that are there: open, closed, action, name of the heading, closed is 0 high.
- Left out: remembering it.

### 5.10 Accordion

Several `Collapsible` rows; one open, or `multiple`. It has the slots of `collapsible` inside, so it needs its CSS, and the
registry brings it along.

```ts
interface AccordionItem {
  value: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}
interface AccordionProps extends Omit<
  React.ComponentProps<typeof BaseAccordion.Root>,
  'children' | 'defaultValue' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly AccordionItem[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  level?: 2 | 3 | 4 | 5 | 6;
}
```

- Slots: `accordion`, `accordion-item`
- States: open, disabled
- The same everywhere: nothing of its own.
- Designs: only what is around and between the items.
- Tests that are there: one, several, disabled, headings.
- Left out: levels, dragging.

### 5.11 ScrollArea

Bars of the design. It takes the height of its parent, or less. The keyboard stops at it only when nothing in it can have
the focus now: a disabled button is no stop. `ref` is the box, `viewportRef` the part that scrolls, and `onScroll` listens
there. Pages, panes and tables do not need it.

```ts
interface ScrollAreaProps extends Omit<React.ComponentProps<typeof BaseScrollArea.Root>, 'aria-label' | 'onScroll' | 'render'> {
  scrolls?: (typeof scrollAreaSpec.attributes.scrolls)[number];
  label?: string;
  viewportRef?: React.Ref<HTMLDivElement>;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  children: React.ReactNode;
}
```

- Slots: `scroll-area`, `scroll-area-viewport`, `scroll-area-content`, `scroll-area-bar`, `scroll-area-thumb`
- Axes: none
- States: hover, active, focus
- Attributes: `orientation`, `scrolls`, `scrolling`, `hovering`, `has-overflow-x`, `has-overflow-y`, `overflow-x-start`,
  `overflow-x-end`, `overflow-y-start`, `overflow-y-end`. A design may ignore all but `orientation`
- The same everywhere: what Base UI sets by style, repeated for a strict policy. Long words break when it only goes down.
- Designs: width and look of the bar and the thumb, whether it shows only on hover, fade at an edge (`data-overflow-y-start`
  and so on). Rul: square of 6. Finger: the bar only shows, so it needs no 44 px. Forced colours: a thumb of `CanvasText`.
- Tests that are there: tab stop, height, bars per direction.
- Left out: a method that moves to a place (use `viewportRef`).

## 6. Join: pages and old places

**Old places that take the new parts** (same behaviour, fewer own drawings):

| Place | Becomes |
|---|---|
| `Sidebar`, `badge` | inside: `<Badge appearance="count" size="sm">`; the prop and the slot `sidebar-item-badge` stay as the place. On a selected row it reads public tokens |
| Departures, `Text` with an icon | `StatusIcon` with the words as children. The rule for `Text > svg` stays for apps |
| `Item`, `meta` and `media` | no change in `Item`: a page gives `Badge`, `StatusIcon` or `Avatar`. The kit page shows it |
| Departures, local `Fact` and `Load` | `DescriptionList`, two `Meter`s and `StatusIcon` in `Collapsible`s |
| "Nothing has happened yet" in the log | `EmptyState size="sm"` |

**Departures** (built). The page keeps its address, its form and its dialogs. Above the form stands a `Card` "Crossings
today" with their number and a `Table` with the five crossings ahead and the three of this morning: Time (row header),
Destination, Ship, Berth, Load (`Meter`, `total`), Status (`aside`). Berth goes below 45 rem. The times are `RelativeTime
mode="date"`. A press opens a crossing, on a phone with its details over the page. The search also filters the table. A
crossing that has left can be read and not changed. A `Banner` says that the northern terminal is closed. The inspector has
the status, a `Badge` with the berth, two `Meter`s and the facts.

**Fleet** (built: `pages/fleet.tsx`, `data/fleet.ts`), a dense page with 84 ships.

- `content="page"` and not `flush` with `fill`: on a phone the bars of a page scroll away with it, and those of `flush` stay
  and leave half a screen for the ships. The heads of the columns stay in both.
- Columns: Ship, Status, Position, Load, Crew, Inspected, Cost. Crew, Inspected and Cost go below 60 rem of the table,
  Position below 45. Inspected has no year when it is this one. The foot counts the ships and sums crew and cost of what
  shows. Home port, kind and fuel are in the inspector: with them the table was too wide beside it.
- The sidebar has the groups with their numbers. `viewActions` has the port and "Overdue". A `TagGroup` shows every filter
  that is on. The address keeps `q`, `status`, `home`, `due`, `sort` (`-cost` for the highest first) and `ship`.
- `?state=loading`, `?state=failed` and `?state=empty` show those cases. "Refresh" and "Try again" load for a moment.
- `tests/e2e/fleet.spec.ts` finds a late ship, takes filters away, recovers from a failure, and uses a phone of 320 px.

**The showcase loads the CSS of one design**, and of another one when somebody chooses it. Only the kit pages that put
designs inside each other load all (`src/designs.ts`).

The sidebar still draws its own badge. Every design has a look for it that is right on a selected row, so the change to
`Badge` waits for a reason.

## 7. Who owns which file

Nobody changes a file of another group. If a shared file is wrong, say so to the coordinator, or make the smallest change and
tell it in your answer.

| Owner | Files |
|---|---|
| A | `packages/ui/src/`, `packages/design-*/src/<name>.css`, `apps/showcase/src/pages/kit/` and `tests/components/` for badge, tag, status-icon, meter, progress, spinner, skeleton, avatar, banner, empty-state. In `structure.css` the section "Status and messages" |
| B | the same for table, description-list, formatted-number, relative-time, card, separator, heading, link, collapsible, accordion, scroll-area. In `structure.css` the section "Tables and facts" |
| Join | `pages/departures.tsx`, `pages/fleet.tsx`, `pages/registry.ts`, `data/`, `sidebar`, `item` kit page, `tests/e2e/`, `props.test.tsx`, `accessibility.test.tsx`, `server.test.tsx`, `pixels.test.tsx`, `AGENTS.md` |
| Shared, done | `core/`, `design/`, `icons/`, `index.ts`, section "Categories" of `structure.css`, `tools/`, `styles.css` and `icons.tsx` of each design |
| Both, with care | `tokens/*.json` of a design: only add. `*.gen.css` and `slots.json`: never by hand, run `pnpm gen` after a merge |

`Meter` and `Progress` of A use `FormattedNumber` of B, and `Table` of B uses `EmptyState` and `Skeleton` of A. Their props
are
settled; do not change them without telling.

**Group A may change the drawing of a status icon** in `icons.tsx` of a design; B does not touch those files.

## 8. When it is done

1. `pnpm check` passes in all six designs, and `pnpm run ci` in Chromium.
2. Forced colours: badge, tag (selected), meter, progress, avatar, skeleton, selected row, thumb. With pixels, in Chromium.
3. 320 px and German words for each component; right to left for meter, table, tag, collapsible.
4. Table: 500 rows with meters and statuses in each design with its own CSS, hovering without a delay. Without looks this
   plan measured 0.8 s for the first draw and 0.07 s for sorting, in development mode in Chromium (VERIFIED). A design may
not
   double that.
5. `tests/e2e/touch.spec.ts` and `kit-contract.spec.ts`. Today they fail for the new components only, and only where a look
is
   missing: with a finger `kit/tag` and `kit/table` (24 px high), and "people can see every variant, state and focus" for all
   21. Each kit page already shows every slot, variant and state (VERIFIED).
6. Not a separate change, but useful: when all looks are there, weigh them, and lower the numbers in `budget.ts` if there is
   room.
