# Build plan for batch 5: charts and dashboard parts

2026-12-27. For the agents that build it. Read this file, `AGENTS.md` and your own group in part 5 or 6. You need no other
agent.

**The base is done.** Every component of this batch is in the repo with its behaviour, its contract, a complete kit page and
first tests. What is missing is the look in each of the six designs: the files `packages/design-*/src/<name>.css` are there and
empty. The code is the truth: where this file and the code differ, trust the code and correct this file. The types below come
from the source, without its comments.

**No WebKit on this Mac**, also not for one test. Use Chromium, and Firefox for a second opinion.

**Labels.** VERIFIED: run in Chromium by this plan. SPEC: from `docs/research` or an owner decision. ASSUMED: judgement; change
it when it looks wrong. All looks below are ASSUMED unless they say otherwise.

**Short names.** Cup Cupertino, Swi Switchyard, Lam Lampblack, Peb Pebblework, Rul Rulingpen, Cel Cellwork.

## 1. What is built

| Group | Parts |
|---|---|
| Shared (done) | colours of data with a check for colour blind people, a dash, a texture and a shape for each colour, reducing, stacking and steps as pure functions, a store for the crosshair, 34 words, 5 icons, two new entries of the package |
| A. Charts with axes | `ChartFrame`, `TimeSeriesChart`, `BarChart`, `Histogram`, `ScatterChart`, `PieChart` |
| B. Parts of a dashboard | `Sparkline`, `Stat`, `BarList`, `StatusGrid`, `RangeIndicator`, `Heatmap`, `FunnelChart`, `PanelGrid` |
| Join | the page Analytics, the tab Metrics of Observability, the full `ci` |

**Entries.** `@helico-tech/ui/chart` has everything in a `ChartFrame`, and only it needs d3 (a test says so).
`@helico-tech/ui/board` has `PanelGrid`. `Sparkline`, `Stat`, `BarList`, `StatusGrid` and `RangeIndicator` are in the main entry.

**Order.** `chart-frame.css` first: `Heatmap` and `FunnelChart` of B stand in it. B starts with the parts outside a chart
meanwhile, `Stat` and `BarList` first. Then Join.

## 2. Decisions

1. **Our own drawing on two small packages.** `d3-scale` 4.0.3 and `d3-shape` 3.2.1: ISC, no install scripts, no DOM and no
   `style`, so a strict content policy has nothing to say. The whole of `./chart` adds 32 kB after compression to an app that
   already has the main entry (VERIFIED). Their types are not in our props. For `PanelGrid` no package: HTML5 drag, which
   `pragmatic-drag-and-drop` builds on, cannot size a panel, and pointer events do both with a finger too.
2. **`ChartFrame` has everything around the data, and marks only draw.** Size, scales, axes, grid, legend, crosshair, tooltip,
   choosing a part, thresholds, loading, empty, error, and the same data as a table and in words. A chart gives it a `readout`,
   and the tooltip, the table and the voice then say the same.
3. **A filled mark is a box of HTML, a line is SVG.** Bars, areas, slices and cells are `div`s, cut with `clip-path` where they
   are not a rectangle. So a design uses CSS as everywhere: `background`, `mask`, `border-radius`. **No new option in
   `DesignOptions`** (VERIFIED with rough looks, taken out again: a hatched area in Rul with
   `background: var(--ui-category-texture)`, blocks of one cell in Cel with `mask: repeating-linear-gradient(...)`, thick lines
   and round ends in Peb with `stroke-width` and `border-radius`).
4. **Colours of data are public and mean the same everywhere.** A series has the colour of its place in the whole list, or its
   own `color`. Six at most, then grey. Marks use `--ui-category-line`, which has 3:1 on every ground; `-fill` does not. A
   status (`danger`, `success`, `warning`, `info`) is a colour too, for data that means good or bad.
   New tokens in all six designs, light and dark: `color-sequential-1` to `-6`, `color-diverging-1` to `-7`, and
   `color-on-...` for a number on each. `pnpm check` measures them (`tools/design-build/src/data-colors.ts`): neighbours in
   the order of the series, steps that go one way, and the two sides of the middle, for all colours and for three kinds of
   colour blindness.
5. **Never by colour alone.** Colours that are no neighbours are too close for some people in several designs: blue and purple,
   orange and yellow, teal and pink (VERIFIED). So each colour also has a shape at the end of its line, in the legend, in the
   tooltip and on the crosshair; `--ui-category-dash` for a line; `--ui-category-texture` for a ground. A design may use dash
   and texture always. **It must** use them in print, in forced colours and with `prefers-contrast: more`.
6. **A gap is a gap.** `null`, `NaN` and a time that is missing (with `interval`) break a line, and are never zero. A value
   between two gaps is a dot. What is not complete yet is dashed from the last sure value on, and the words say so.
7. **Few points, but never a peak less.** Each pixel column keeps its first, lowest, highest and last value (`core/chart/reduce.ts`).
   Bars that would be under 3 px wide become one stepped ground.
8. **Zero is always in the axis of bars and areas**, or their size says something untrue. Lines may start higher. No second value
   axis and no log scale: two charts with one crosshair (`ChartSync`) are easier to read.
9. **The crosshair lives outside React.** It is a small store. A move of the pointer draws the line, the dots and the tooltip,
   and no data.
10. **One tab stop per chart**, `role="application"` with a hint. Arrows go through the places, a live region says the point
    when the keys rest. The table is always one button away.
11. **The height is known before the data**, also in the HTML of a server without styles (VERIFIED in six designs). Marks come
    when the width is measured.
12. **One `PieChart`** with `shape` `pie` or `donut`: owner decision 7. Older files that leave it out are wrong.
13. **`Heatmap` has no kinds.** A retention table and a week by hours are the same component with other data.

**Measured** in Chromium with rough looks, on a computer with a load of 11 to 20, so these are upper limits:

| What | Built showcase | `pnpm dev` |
|---|---|---|
| Draw 6 lines of 2,160 points for the first time | 33 to 43 ms | 69 to 152 ms |
| Pointer over one of 24 charts with one crosshair, and the large one | 20% of the main thread, 60 frames a second | 26% |
| 24 charts of 2 lines and 600 points, 10 new values a second | 24%, 60 frames a second | 58% |

## 3. Traps

| Trap | Answer |
|---|---|
| `chart-axis` measures its words, and the scales depend on it | give type and padding to `chart-axis` and `chart-axis-label`, never a width. The room grows and never shrinks |
| `chart-plot` is the place of the scales | no padding and no border on it. A frame is an `outline` or an inset shadow |
| Lines are in an SVG that is stretched | only `stroke`, `stroke-width`, `stroke-dasharray`, `opacity`. No filter and no marker, no text |
| `vector-effect` with `stroke-dasharray` | the dash is in pixels, also when the chart is wide. Good, and different from what books say |
| Rul uses dashes always | "not complete" then needs a second sign: thinner and lighter |
| Backgrounds are gone in forced colours | bars, areas, cells, keys and the bar of a `BarList` need `forced-color-adjust: none` with `CanvasText`, or a border. Now all of them are invisible there (VERIFIED: seen in the rough look). Use the texture, so that series differ |
| A cell of a heatmap in forced colours | `--ui-step-part` from 0 to 1: how much of the cell is full |
| `:hover` on a mark | does nothing: `chart-plot` takes the pointer. `data-dimmed` on `chart-series` and `chart-tooltip-row` says which series is meant |
| A `Stat` with `onClick` is one button by `stat-press::after` | a design must not use that `::after`. The same for `bar-list-link::after` |
| A small `IconButton` of Cup is 16 px | targets need 24 px: `panel-actions` fails in `smoke.spec.ts` until the panel has padding. `bar-list-actions` has a gap in `structure.css` |
| A value larger than its tile | a number of 11 digits stands out of a `Stat` of 176 px (VERIFIED). B: say it with `notation: 'compact'` when it does not fit, and never cut it |
| With `legend="none"` the button for the table has a line of its own | in a panel a design may put `chart-tools` in the corner |
| A page has a `style:` in it | `pnpm check` refuses `format={{ style: 'percent' }}` in a page. Formats are in `apps/showcase/src/data/formats.ts` |
| Two frames of the kit want the focus | only one page has it. `KeysOnce` in `kit/press.tsx` presses keys without it |
| The part that scrolls around a chart | hidden words are `position: absolute`. `chart` is `relative`, or a page of 390 px gets a sideways scroll. The same for every new part with such words |

## 4. Shared, done

| What | For |
|---|---|
| `core/chart/reduce.ts` | `pickPoints`, `piecesOf`, `nearestTo`, `extentOf`. Pure |
| `core/chart/stack.ts`, `steps.ts`, `series.ts` | on each other, below zero down; a value to a step of a scale; the colour of a series |
| `core/chart/shape.tsx` | a shape per colour: circle, square, triangle, diamond, triangle down, plus, hexagon, ring, and a cross for `danger` |
| `core/store.ts`, `core/use-css-variables.ts` | a small store outside React; `--ui-part` and others without a `style` in the HTML of a server |
| `chart-frame/` | `scales.ts`, `time-ticks.ts` (midnight in the zone of the page, right when the clocks change), `curve.ts`, `cursor.tsx`, `plot.tsx` (`boxStyle`, `cutStyle`, `PlotLines`, `SeriesMarks`) |
| `structure.css`, section "Charts and dashboards" | where everything stands, `--ui-category-dash`, `--ui-category-texture`, `--ui-step-fill`, `--ui-step-on-fill`, `--ui-step-part` |
| Tokens | 26 public ones in each design. No private ones |
| Icons | `chart`, `grip`, `table`, `trendUp`, `trendDown`, in all six |
| `pnpm gen:component <name> [entry]` | a component in an entry of its own. An entry is a file `packages/ui/src/<entry>.ts` and a line in `exports`; tsdown, gen, check and the registry find it |
| Tests | `tests/tools/chart-core.test.ts`, `panel-layout.test.ts`, `data-colors.test.ts`; a first test for each component; charts in `server.test.tsx` |
| `apps/showcase/src/data/metrics.ts` | invented numbers that are the same each time |

## 5. Group A: charts with axes

### 5.1 ChartFrame

What all charts share. Apps use it themselves only for a kind that the library does not have; the kit page does that. Every other
chart takes `ChartOptions` too.

```ts
interface ChartOptions extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  label: string;
  description?: React.ReactNode;
  height?: number | 'fill';
  legend?: Attributes['legend'][number];
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  status?: ChartStatus;
  empty?: React.ReactNode;
  onRetry?: () => void;
  view?: 'chart' | 'table';
  defaultView?: 'chart' | 'table';
  onViewChange?: (view: 'chart' | 'table') => void;
  actions?: React.ReactNode;
}
interface ChartFrameProps extends ChartOptions {
  series: readonly ChartSeries[];
  mark?: ChartMark | null | ((id: string) => ChartMark);
  x?: ChartAxis | ((series: readonly DrawnSeries[]) => ChartAxis);
  y?: ChartAxis | ((series: readonly DrawnSeries[]) => ChartAxis);
  along?: 'x' | 'y';
  places?: ArrayLike<number>;
  readout: ChartReadout;
  dots?: boolean | ((series: string, index: number) => number | null | undefined);
  crosshair?: boolean;
  legendContent?: React.ReactNode;
  tooltip?: 'all' | 'one';
  findPlace?: (point: { x: number; y: number }, plot: ChartPlot) => ChartPlace | null;
  seriesOf?: (index: number) => string;
  pointOf?: (place: ChartPlace, plot: ChartPlot) => { x: number; y: number | null };
  thresholds?: readonly ChartThreshold[];
  range?: readonly [from: number, to: number] | null;
  onRangeChange?: (range: [from: number, to: number] | null) => void;
  onSelect?: (place: ChartPlace) => void;
  children: (plot: ChartPlot) => React.ReactNode;
}
interface ChartReadout {
  count: number;
  title: string;
  nameOf: (index: number) => string;
  columns?: readonly ChartColumn[];
  valueOf: (id: string, index: number) => number | null | undefined;
  format?: Intl.NumberFormatOptions;
  noteOf?: (index: number) => string | undefined;
}
```

`ChartSync` around several charts gives them one crosshair, also from different `PanelGrid`s.

- Slots: `chart`, `chart-header`, `chart-description`, `chart-legend`, `chart-legend-item`, `chart-legend-label`,
  `chart-legend-value`, `chart-key`, `chart-key-shape`, `chart-axis`, `chart-axis-label`, `chart-plot`, `chart-grid-line`,
  `chart-series`, `chart-threshold`, `chart-threshold-label`, `chart-range`, `chart-crosshair`, `chart-dot-shape`,
  `chart-tooltip`, `chart-tooltip-title`, `chart-tooltip-row`, `chart-tooltip-label`, `chart-tooltip-value`. Without a
  look of their own: `chart-size`, `chart-view`, `chart-marks`, `chart-grid`, `chart-tools`, `chart-body`, `chart-dot`,
  `chart-table`, `chart-state`.
- Axes: `mark` line, area, bar, point: the sign of a series
- States: hover, active and focus of a legend item, focus of the plot, loading, struck, dragging. Attributes a design may use:
  `axis`, `zero`, `band`, `edge`, `dimmed`, `legend`, `status`, `tone`
- Behaviour: a press on a name in the legend hides that series, and the others keep their colour. Over a name the others step
  back. `loading` keeps the old picture; `ready` without data is `empty`. The crosshair stays at its time when a stream moves.
  Another window may take the keyboard: the place is still there when people come back.
- Pointer: the nearest place, and a tooltip beside it that stays in the window. A drag chooses a part, when the app wants it. With a
  finger a drag reads values, and the page still scrolls up and down.
- Keyboard and screen reader: arrows to the next place (mirrored from right to left), Home, End, Page Up and Down for ten. The
  other arrows choose one series. Shift and arrows choose a part, Enter takes it, or selects the place. Escape gives up one
  thing at a time. The live region says "Tue: Deck 20, Cabin 2". Nothing is said for the pointer.
- The same everywhere: tools at the end of the legend, labels that do not touch each other, the first and the last label inside
  the plot. As a table: pages of 100 rows, as high as the chart.
- Designs: the words are small and `color-text-secondary`, numbers `tabular-nums`. The tooltip has the layer `panel` already
  and only needs room. Cup: hairlines, 11 px, a line of 2 px. Swi: 1.5 px, dotted grid. Lam: grid nearly gone, only the
  crosshair is bright. Peb: 3 px, round ends, labels of 13 px. Rul: lines of 1.5 px with dashes, areas hatched, a grid as on
  squared paper. Cel: grid on the cells, labels of whole cells, areas and bars in blocks.
- Tests that are there: height, keys, pointer, marks not drawn again, hidden series, table, range, error, empty, right to left,
  one tab stop.
- Left out: zoom with a wheel, saving as a picture, a second value axis, notes that people write in a chart.

### 5.2 TimeSeriesChart

Values over time: lines, areas and bars, also together.

```ts
interface TimeSeries extends ChartSeries {
  type?: 'area' | 'bar' | 'line';
  values?: ArrayLike<number | null>;
}
interface TimeMarker {
  time: number;
  label: string;
  tone?: (typeof timeSeriesChartSpec.attributes.tone)[number];
}
interface TimeSeriesChartProps
  extends ChartOptions, Pick<ChartFrameProps, 'onRangeChange' | 'onSelect' | 'range' | 'thresholds'> {
  times?: ArrayLike<number>;
  series: readonly TimeSeries[];
  interval?: number;
  incompleteAfter?: number;
  stacked?: boolean;
  curve?: ChartCurve;
  from?: number;
  to?: number;
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
  markers?: readonly TimeMarker[];
  buffer?: TimeBuffer;
  window?: number;
}
interface TimeBufferView {
  times: Float64Array;
  values: Readonly<Record<string, Float64Array>>;
}
```

- Slots: `time-series-area`, `time-series-bar`, `time-series-line`, `time-series-point`, `time-series-end`,
  `time-series-end-shape`, `time-series-marker`, `time-series-marker-label`.
- Attributes: `incomplete`, and `end`, `negative`, `edge`, `tone`
- `createTimeBuffer({ series, capacity })` is for values that keep coming: it lives outside React, draws at most once per frame,
  and not at all when nobody sees the chart (VERIFIED).
- Ticks and names follow `timeZone` and `locale` of the provider.
- Keyboard and screen reader: as `ChartFrame`. "not complete yet" is part of the name of such a time.
- The same everywhere: bars that belong to one time lie on each other; the words of a marker stay inside the plot.
- Designs: `time-series-line[data-incomplete]` is dashed. Bars: Peb round at the free end (`data-end`), Cel blocks, Rul
  hatched, others 2 px. An area is `--ui-category-muted`, or the line colour with little opacity.
- Tests that are there: gaps, a lone value, incomplete, bars below zero, one crosshair for two, a stream, peaks of 20,000 values,
  nothing drawn out of view.
- Left out: a small chart below it to move through time (the range does it), a band between two lines, candles.

### 5.3 BarChart

Compares things that have a name.

```ts
interface BarSeries extends ChartSeries {
  values: ArrayLike<number | null>;
}
interface BarChartProps extends ChartOptions, Pick<ChartFrameProps, 'thresholds'> {
  names: readonly string[];
  title: string;
  series: readonly BarSeries[];
  orientation?: (typeof barChartSpec.axes.orientation)[number];
  stacked?: boolean;
  showValues?: boolean;
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
  selected?: number | null;
  onSelect?: (index: number) => void;
}
```

- Slots: `bar-chart-bar`, `bar-chart-value`.
- Axes: `orientation` vertical, horizontal. States: selected. Attributes: `end`, `negative`
- Keyboard: with `horizontal` up and down go through the names, and left and right choose a series.
- The same everywhere: room between bars, and names left out when there is no room (they are in the tooltip and the table).
- Designs: as the bars of 5.2. The chosen one keeps its colour and the others step back, or it has an edge. In forced colours
  `Highlight`.
- Tests that are there: beside and on each other, below zero, a missing one, sideways, choosing with pointer and keys.
- Left out: bars that people drag, names that turn. Use `horizontal`.

### 5.4 Histogram

How many are in each bucket. The buckets come from the app, because only it has all values.

```ts
interface HistogramSeries extends ChartSeries {
  counts: ArrayLike<number>;
}
interface HistogramProps extends ChartOptions, Pick<ChartFrameProps, 'onRangeChange' | 'range'> {
  edges: ArrayLike<number>;
  title: string;
  series: readonly HistogramSeries[];
  unit?: 'number' | 'time';
  edgeFormat?: Intl.NumberFormatOptions;
  format?: Intl.NumberFormatOptions;
}
```

- Slots: `histogram-bar`.
- States: selected (in the chosen part). Attributes: `end`
- A bucket that is not empty is at least 1 px high. A part always starts and ends at an edge of a bucket. `unit="time"` is the histogram above a log.
- Designs: bars touch each other, with 1 px of ground between them.
- Tests that are there: wide buckets, choosing with keys.
- Left out: making the buckets, a curve over it.

### 5.5 ScatterChart

Two measures of each thing.

```ts
interface ScatterPoint {
  id: string;
  x: number;
  y: number;
  series?: string;
  label: string;
}
interface ScatterAxis {
  label: string;
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions;
}
interface ScatterChartProps extends ChartOptions, Pick<ChartFrameProps, 'thresholds'> {
  points: readonly ScatterPoint[];
  title: string;
  series: readonly ChartSeries[];
  x: ScatterAxis;
  y: ScatterAxis;
  selected?: string | null;
  onSelect?: (point: ScatterPoint) => void;
}
```

- Slots: `scatter-point`, `scatter-point-shape`, `scatter-cloud`.
- States: selected
- More than 400 points are one path for each series (`scatter-cloud`), all circles. Fewer have the shape of their series.
- Keyboard: from left to right through the points. The pointer finds the nearest one within reach.
- Designs: about 8 px, a little see-through, with a ring of `color-surface` where they lie on each other.
- Tests that are there: nearest, order of the keys, a broken value, 2,000 points.
- Left out: a size per point, a line through them, choosing many with a frame.

### 5.6 PieChart

Parts of one whole, for two to six parts. For more, or for close values, `BarList` is better: the props say so.

```ts
interface PieSlice {
  id: string;
  label: string;
  value: number;
  color?: SeriesColor;
}
interface PieChartProps extends ChartOptions {
  slices: readonly PieSlice[];
  title: string;
  valueLabel: string;
  shape?: (typeof pieChartSpec.axes.shape)[number];
  center?: React.ReactNode;
  maxSlices?: number;
  format?: Intl.NumberFormatOptions;
  selected?: string | null;
  onSelect?: (id: string) => void;
}
```

- Slots: `pie-chart-disc`, `pie-chart-slice`, `pie-chart-center`. Without a look of their own: `pie-chart`.
- Axes: `shape` pie, donut. States: selected
- The legend has the share of each. The smallest slices become "Other".
- The same everywhere: round, from the top, clockwise also from right to left, a thin slice stays visible.
- Designs: the hole is a `mask` on `pie-chart-disc`, so its size is of the design. Cel cannot draw a circle on its grid: blocks
  over a round shape, or a mask in steps. ASSUMED; try it.
- Tests that are there: shares, "Other", choosing, the centre.
- Left out: half a circle, slices in slices, words on the slices.

## 6. Group B: parts of a dashboard

### 6.1 Sparkline

A line without axes, as large as a word or a cell of a table. It is one picture with a name, and has no tooltip.

```ts
interface SparklineProps extends Omit<React.ComponentProps<'span'>, 'children' | 'color'> {
  points: ArrayLike<number | null>;
  label: string | null;
  type?: (typeof sparklineSpec.axes.type)[number];
  color?: SeriesColor;
  min?: number;
  max?: number;
  incomplete?: boolean;
}
```

- Slots: `sparkline`, `sparkline-line`, `sparkline-area`, `sparkline-bar`, `sparkline-end`.
- Axes: `type` line, area, bar. Attributes: `color`, `incomplete`
- Reduces to 100 columns and measures nothing, so a table can have one in each row.
- Designs: 1.5 px in the colour of the text, with a dot at the end. The size is `block-size` in `em` or whole cells.
- Tests that are there: name, gap, incomplete, nothing, one value, all the same.
- Left out: a crosshair. Use `TimeSeriesChart` with `legend="none"`.

### 6.2 Stat, StatGroup

One number that matters, how it changed, and a small line.

```ts
interface StatProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onClick'> {
  label: string;
  value: React.ReactNode;
  format?: Intl.NumberFormatOptions;
  change?: number | null;
  changeFormat?: Intl.NumberFormatOptions;
  period?: string;
  better?: 'down' | 'neutral' | 'up';
  trend?: React.ReactNode;
  info?: React.ReactNode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  selected?: boolean;
  loading?: boolean;
  size?: (typeof statSpec.axes.size)[number];
}
interface StatGroupProps extends React.ComponentProps<'div'> {
  label: string;
}
```

- Slots: `stat`, `stat-label`, `stat-value`, `stat-change`, `stat-change-icon`, `stat-period`, `stat-trend`, `stat-group`.
  Without a look of their own: `stat-press`.
- Axes: `size` md, sm, lg; `tone` neutral, success, danger. States: hover, active, focus, selected, loading. Attributes: `direction`,
  `pressable`
- Up is not always good: `better="down"` for delays. The arrow says which way, the colour whether it is good news.
- Keyboard and screen reader: "+12% against last week". A tile that is pressed is a button with `aria-pressed`.
- The same everywhere: the numbers of a `StatGroup` stand on one line, also when a label takes two.
- Designs: `StatGroup` is one strip with lines between in Swi, Rul and Cel, tiles in Cup and Peb, no ground in Lam. The number is
  `text-ui-2xl` for `md`. A selected tile needs more than a colour: an edge or a line.
- Tests that are there: good and bad news, no value, no change, button and "i" in one tile.
- To do for B: a number that is too long (part 3), German words at 320 px.
- Left out: a number that counts up.

### 6.3 BarList

The largest first, with the bar behind the words.

```ts
interface BarListItem {
  id: string;
  label: string;
  value: number | null;
  color?: SeriesColor;
  href?: string;
  selected?: boolean;
}
interface BarListProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  label: string;
  items: readonly BarListItem[];
  max?: number;
  format?: Intl.NumberFormatOptions;
  limit?: number;
  onSelect?: (id: string) => void;
  onInclude?: (id: string) => void;
  onExclude?: (id: string) => void;
}
```

- Slots: `bar-list`, `bar-list-rows`, `bar-list-item`, `bar-list-bar`, `bar-list-label`, `bar-list-link`,
  `bar-list-value`, `bar-list-actions`. Without a look of their own: `bar-list-more`.
- States: hover, focus, selected. Attributes: `color`, `pressable`
- Long names go on to a second line and are never cut. When "Without Norvik" takes a row away, the focus goes to the next one.
- The same everywhere: numbers and buttons of all rows stand below each other (`subgrid`).
- Designs: the bar is `--ui-category-muted`, or `accent-tint` without a colour. It is the ground of text, so its pair goes in
  `tokens/contrast.json` when it is private. Cel: rows of one cell high.
- Tests that are there: length, limit, no value, press, focus after a row goes.
- Left out: ordering by itself, more than one bar in a row.

### 6.4 StatusGrid

Up to a few hundred things, each a block with its status.

```ts
interface StatusCell {
  id: string;
  label: string;
  status: Status;
  detail?: string;
}
interface StatusGroup {
  id: string;
  title?: string;
  cells: readonly StatusCell[];
}
interface StatusGridProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  label: string;
  groups: readonly StatusGroup[];
  size?: (typeof statusGridSpec.axes.size)[number];
  selected?: string | null;
  onSelect?: (id: string) => void;
}
```

- Slots: `status-grid`, `status-grid-group`, `status-grid-title`, `status-grid-cells`, `status-grid-cell`,
  `status-grid-sign`, `status-grid-detail`. Without a look of their own: `status-grid-foot`, `status-grid-summary`.
- Axes: `size` md, sm, lg; `tone` neutral, success, warning, danger, info. States: hover, focus, selected. Attributes: `status`
- One line below says how many there are of each, and which one people are at. That is instead of 400 tooltips. Its room is always
  there.
- Keyboard and screen reader: one tab stop, arrows, Home, End. "Engine 5, Failed, since noon".
- Everything that is not well has a sign, so it is no matter of colour.
- Designs: `sm` about 12 px, `md` 16, `lg` 24, with 2 to 3 px between. With `onSelect` and a finger at least 24 px. **Well is quiet**
  (gate G9 of the research: no strong colour when nothing is wrong): a muted green or grey, not the full one.
- Tests that are there: one stop, keys, height, sign, count.
- Left out: more than one status for a block, a time axis. A row of days is `size="sm"` with days as labels.

### 6.5 RangeIndicator

Where a value lies in what is normal, for a table or a panel.

```ts
interface RangeIndicatorProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  value: number | null;
  min: number;
  max: number;
  low?: number;
  high?: number;
  target?: number;
  flag?: Flag;
  label?: string;
  showValue?: boolean;
  format?: Intl.NumberFormatOptions;
  size?: (typeof rangeIndicatorSpec.axes.size)[number];
}
```

- Slots: `range-indicator`, `range-indicator-label`, `range-indicator-track`, `range-indicator-band`,
  `range-indicator-target`, `range-indicator-mark`, `range-indicator-value`, `range-indicator-flag`.
- Axes: `size` md, sm; `flag` none, low, high, critical. States: empty
- Not a `Meter`: that is full or not. Screen reader: "Heart rate: 104, High, normal from 60 to 90".
- Outside its ends the mark stops at the end, and the words have the real value.
- Designs: a thin line, a thicker band, a mark that stands out from both. `critical` is not only red: the word is there and the mark
  is larger or full.
- Tests that are there: the words, the flags, the place of the band, no value.
- Left out: more than one band.

### 6.6 Heatmap

A colour for each pair of a row and a column.

```ts
interface HeatmapProps extends Omit<
  ChartOptions,
  'defaultHiddenSeries' | 'hiddenSeries' | 'onHiddenSeriesChange'
> {
  columns: readonly string[];
  rows: readonly string[];
  title: string;
  values: readonly (readonly (number | null)[])[];
  scale?: StepScale;
  min?: number;
  max?: number;
  middle?: number;
  showValues?: boolean;
  format?: Intl.NumberFormatOptions;
  selected?: HeatmapPlace | null;
  onSelect?: (place: HeatmapPlace) => void;
}
```

- Slots: `heatmap-cell`, `heatmap-value`, `heatmap-cursor`, `heatmap-scale`, `heatmap-scale-step`, `heatmap-scale-label`.
- Axes: `scale` sequential, diverging. States: empty, selected. Attributes: `step`
- Give the ground `--ui-step-fill` and the number `--ui-step-on-fill`. An `empty` cell must not look as step 1: a dashed edge.
- Numbers show where a cell has room for about four letters and one line (container query).
- Keyboard: left and right through the columns, up and down through the rows. "09, Tue: 59".
- Designs: 1 to 2 px between cells. Cel: `░▒▓█` as texture, or whole cells of colour. `heatmap-cursor` is a frame of 2 px.
- Tests that are there: steps, empty, keys, the frame, choosing.
- Left out: rows and columns that people order.

### 6.7 FunnelChart

How many go on from step to step.

```ts
interface FunnelStep {
  id: string;
  label: string;
  value: number;
  compare?: number | null;
}
interface FunnelChartProps extends Omit<
  ChartOptions,
  'defaultHiddenSeries' | 'hiddenSeries' | 'onHiddenSeriesChange'
> {
  steps: readonly FunnelStep[];
  title: string;
  valueLabel: string;
  compareLabel?: string;
  format?: Intl.NumberFormatOptions;
  onSelect?: (id: string) => void;
}
```

- Slots: `funnel-chart-bar`, `funnel-chart-compare`, `funnel-chart-value`, `funnel-chart-loss`.
- Always sideways: the names of steps are long. The number stands beside the bar and not on it, because of contrast.
- Between two bars stands what is left: "25% of the step before". A step after zero says nothing there.
- Designs: `funnel-chart-compare` is thin and quiet, behind or below its bar.
- Tests that are there: lengths, a step of zero, the table.
- Left out: a shape that gets narrower, groups side by side.

### 6.8 PanelGrid, Panel, PanelSection

A board of panels that people arrange.

```ts
interface PanelGridProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  label: string;
  layout?: readonly PanelPlace[];
  defaultLayout?: readonly PanelPlace[];
  onLayoutChange?: (layout: PanelPlace[]) => void;
  editable?: boolean;
  variant?: Variant;
  children?: React.ReactNode;
}
interface PanelProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  id: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  menu?: React.ReactNode;
  loading?: boolean;
  level?: 2 | 3 | 4 | 5 | 6;
  children?: React.ReactNode;
}
interface PanelSectionProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  title: React.ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  children?: React.ReactNode;
}
interface PanelPlace {
  id: string;
  column: number;
  row: number;
  width: number;
  height: number;
}
```

- Slots: `panel-grid`, `panel-section-title`, `panel`, `panel-header`, `panel-title`, `panel-description`,
  `panel-actions`, `panel-handle`, `panel-body`, `panel-resize`. Without a look of their own: `panel-section`.
- Axes: `variant` card, flush. States: hover, focus, dragging, loading. Attributes: `editable`, `narrow`
- 12 columns. Panels fall up, and what is in the way goes down. The app gets the layout at the end of a drag, and after each key.
  A panel without a place comes at the end.
- Three ways to the same: drag the handle or the corner, arrow keys on them, or the menu ("Move up", "Wider"). Escape ends a drag and
  puts all back. A live region says "First: column 2, row 3, 6 wide, 2 high".
- The same everywhere: the order in the page is the order that people see, so Tab goes the same way. Under 640 px one column, and nobody
  arranges it there.
- Designs: `flush` is one ground with hairlines (Swi, Rul, Cel), `card` has room between. Room between panels is `gap`: the drag reads
  it. A row is `space-3xl` × 1.5; Cel needs whole cells. The dragged panel has a shadow or a thicker edge.
- Tests that are there: places, order, keys, focus, menu, drag, Escape, one column.
- Left out: panels in two sections at once, panels on each other, undo (the app has the old layout).

## 7. Join: the pages

**Analytics** (`/analytics`), ticket sales and delays, 90 days, 14 routes (`docs/research/example-uis.md`).

- `AppShell`. In the bar the range (`Select` with 24 hours, 7 days, 90 days, and "Chosen part" after a drag) and a `Combobox multiple` for
  the routes. What is on stands as a `TagGroup`. All of it is in the address, so Back undoes a zoom.
- A `StatGroup` of five. A press on one shows it in the first chart.
- 12 panels in a `PanelGrid`, all in one `ChartSync`: two line charts (one with 6 series of 2,160 points), stacked areas, stacked bars,
  a bar chart, two `BarList`s that filter with `onInclude` and `onExclude`, a `Heatmap` of hours by weekday and one of who comes
  back, a `FunnelChart`, a `PieChart` of the kinds of ticket, and four small charts of one route each. Below them a `Table`.
- The state timeline of the research is not in this batch: the `StatusGrid` of 90 days takes its place in Observability.
- "Arrange" switches `editable` on. The layout is kept in the browser.
- States: `?state=failed` for one panel, `?state=slow` keeps the old picture, no period before (no change in a `Stat`), today not complete,
  all zero.
- Test: with the keys go to a chart, choose a part, press Enter; all panels have that part. Back brings the 90 days.
- Passes when: the crosshair is at the same time in all panels; a series keeps its colour when others are hidden; nothing moves when
  data comes; at least 8 panels in view at 1920 by 1080; one column at 390 px.
- `/explore`, the pivot, comes later.

**Observability, tab Metrics** (`/observability?tab=metrics`). The page itself is of another batch. If it is not there yet, this is a page with
only this tab.

- A `StatusGrid` of 40 services in 5 groups, a `StatGroup`, 24 `TimeSeriesChart`s of `legend="none"` from one `createTimeBuffer` each, in one
  `ChartSync`. `RangeIndicator` in the table of services, `Sparkline` in each row.
- A switch "Live" stops the drawing and not the data. Thresholds, releases as `markers`, one gap of 4 minutes.
- `Histogram` with `unit="time"` above the log, on the tab Logs.
- Passes when: 24 charts with 10 values a second take less than half of the main thread of the built page on this Mac (24% now, without
  the looks of the designs); with 40 services that are well nothing on the screen is loud.

**Old places.** `Fleet` may get a `StatGroup` and a `Sparkline` per ship. Not needed for this batch.

## 8. Who owns which file

Nobody changes a file of another group. If a shared file is wrong, say so to the coordinator, or make the smallest change and
tell it in your answer.

| Owner | Files |
|---|---|
| A | `packages/ui/src/`, `packages/design-*/src/<name>.css`, `apps/showcase/src/pages/kit/` and `tests/components/` for chart-frame, time-series-chart, bar-chart, histogram, scatter-chart, pie-chart. In `structure.css`, section "Charts and dashboards", the parts with these names |
| B | the same for sparkline, stat, bar-list, status-grid, range-indicator, heatmap, funnel-chart, panel-grid |
| Join | `apps/showcase/src/pages/*.tsx`, `pages/registry.ts`, `data/`, `tests/e2e/`, `props.test.tsx`, `accessibility.test.tsx`, `server.test.tsx`, `pixels.test.tsx`, `tests/support/new-parts.tsx`, `AGENTS.md` |
| Shared, done | `core/` with `core/chart/`, `design/`, `icons/`, `index.ts`, `chart.ts`, `board.ts`, `package.json`, `tools/`, `styles.css` and `icons.tsx` of each design, the dashes, textures and steps in `structure.css`, `kit/press.tsx`, `chart-core.test.ts`, `panel-layout.test.ts` |
| Both, with care | `tokens/*.json` of a design: only add. `*.gen.css` and `slots.json`: never by hand, run `pnpm gen` after a merge |

If A changes `chart-frame.css`, B sees it at once in `Heatmap` and `FunnelChart`: tell it.

## 9. When it is done

1. `pnpm check` passes in all six designs, and `pnpm run ci` in Chromium. Now `check` fails on missing looks only (150 in each design),
   and because of them "is complete" in `check-designs.test.ts`, "is right before it is broken" in `check-source.test.ts`, and
   `third-design.test.ts`. That last test does say that a design made from the contract alone styles all 535 slots.
2. `kit-contract.spec.ts` passes. "Shows every slot, variant and state" does already (VERIFIED). What fails now needs a look: visible
   variants, chosen in forced colours, and in `smoke.spec.ts` the targets of `panel-grid` in Cup.
3. Six series side by side in each design, light and dark, in forced colours, in grey and on paper: name each line without the
   colour. Pixels in Chromium for bars, areas, cells and keys in forced colours.
4. 320 px and German words for each. Right to left for all with an axis.
5. A finger: read a value in a chart and scroll the page over it, drag a panel.
6. The three measurements of part 2 again, with the looks. A `mask` or a gradient on 24 charts is what may cost.
7. The weight of CSS: 2400 bytes for one component after compression. `chart-frame.css` is the one to watch.
8. The coordinator runs WebKit. Look there first at: `clip-path` with many points, `subgrid` in `BarList`, `vector-effect` with dashes,
   `mask` on the pie, a drag in `PanelGrid`, container queries in `Heatmap`, focus after a panel moved.
