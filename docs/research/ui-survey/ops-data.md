# UI survey: information-heavy operations and data

Researched 2026-12-26. `000-owner-decisions.md` is binding. Page numbers 01 to 15 refer to `complex-pages.md`.

Labels: **[V]** verified in the linked source or seen in the linked image or public demo. **[M]** measured, from the running page or in pixels from the linked image. **[A]** assumption or judgement. Page proposals, data sizes and prop sketches are **[A]**.

## 1. Result

16 candidates; images or running pages of 25 real interfaces looked at. **Five new pages. Eight merge into existing pages. Three are skipped.**

| Order | New page | Complexity | Model interfaces | What no simpler page proves |
|---|---|---|---|---|
| 1 | **Query workbench** | 7 | PEV2, SSMS | Columns nobody knew at build time; a tree with aligned numbers and bars in the cells; a run that takes time and can be cancelled |
| 2 | **Patient flowsheet** | 7 | OpenMRS, NEWS2 chart | Time runs along the columns; sparse, irregular, unit-bound values; abnormal, missing, old and corrected must all look different |
| 3 | **Process control room** | 8 | Ignition, ISA high-performance displays | Quiet by default, colour only for trouble; alarm life cycle; positions that never move |
| 4 | **Profiler** | 9 | speedscope, Perfetto, Chrome DevTools | Tens of thousands of labelled boxes under one zoomable axis, with four linked views |
| 5 | **Trading desk** | 9 | Binance, Kraken Pro, Hyperliquid, TWS | Hundreds of numbers changing in place while the user reads, points and types; linked panels in a layout the user arranges |

- **If only two are built: 2 and 5.** The flowsheet is the hardest static table, the trading desk the hardest moving one.
- **For the current consumers, 1 and 4 matter most.** The observability console and the agent app are closest to them.
- **All five share about nine new building blocks** (section 5). Build those in the library; the pages are then mostly composition.
- **Overlap with `mac-apps.md`:** its Media timeline and this Profiler need the same track viewport. Build one `TimelineViewport`. The profiler is read-only with very many marks, the media page edits few marks. If only one can be built, let the viewport decide: start with the profiler, it needs no editing model.

## 2. What makes dense screens readable

Each technique has evidence and a consequence for a library with several designs.

| # | Technique | Evidence | Rule for the library [A] |
|---|---|---|---|
| 1 | **Tabular figures and alignment** | Hyperliquid sets `lining-nums tabular-nums`; 75 of 84 plain numbers visible [M]. Binance: 0 of 221 by style [M]; its font may have equal digits anyway [A] | `NumberCell` owns this, never the page. Align on the decimal point, fixed decimals per column, unit in the header |
| 2 | **Small row pitch, few sizes** | Order book rows 20, 22, 25 px; log rows 24; flame rows 20; plan rows 22.6 [M]. Binance puts 388 of 449 visible texts in 12 px [M] | A third density, `dense` (20 to 24 px, 11 to 12 px text), beside the 28 to 32 px default. Pointer only: touch goes back to 44 px |
| 3 | **Colour only for the exception** | ISA: bright colour is "used to draw attention to abnormal situations, not show normal ones" [V]. Dash0's pod map: healthy is grey, only warning and critical have colour [V] | "Normal" has no colour. No green "Running" badge in every row. Ignition's own demo does the opposite, and its green carries no message [V] |
| 4 | **Never colour alone** | ISA: alarms get "a redundantly coded (shape, color, text) element" [V]. OpenMRS adds arrows, one to three by severity, and bold [V] | `RangeFlag` and `AlarmBadge` take a level and draw shape, text and colour together |
| 5 | **Bars inside the cell** | PEV2 draws a grey bar behind the number; speedscope a 2 px line under it; order books a depth bar behind the row [V] | `BarCell` in `DataGrid`. Bar is neutral; colour stays free for a warning |
| 6 | **Position instead of reading** | ISA: "Humans intuitively understand analog depictions"; a bar with its normal range beats a bare number [V] | `RangeIndicator`: linear, with normal band, limits, target and value. Fits the owner's "no gauge" rule |
| 7 | **Linked selection** | Wireshark: row, protocol field and exact bytes select each other [V]. tar1090: map, table and detail panel [V] | One `SelectionScope` shared by panels. Selected, hovered and focused are three looks that can overlap |
| 8 | **Overview above, detail below** | DevTools, Perfetto and speedscope all have a small full-range strip with a movable window [V] | `OverviewBrush` belongs to the viewport, not to each page |
| 9 | **Small multiples on one axis** | Perfetto gives each CPU one 30 px lane [M]; Honeycomb gives each field one small chart, selection against baseline [V] | Same scale and same width by default. A chart must work at 24 px high without axis |
| 10 | **Say how old it is** | OpenMRS: "Overdue: These vitals are 7 days old", in the header [V] | `StaleMark` on a value, not only on a panel |
| 11 | **Grouping with lines and space, not cards** | Perfetto, Wireshark, DevTools: 1 px lines, no boxes [V]. Grafana: boxes with 16 to 40 px of frame each [V] | `Panel` needs a `flush` form: shared 1 px lines, no radius, no gap. This is where the two designs must agree on structure |
| 12 | **Let the user freeze the picture** | PagerDuty: pausing stops new incidents; updates to visible ones continue [V] | Three separate behaviours: insert, update, reorder. A hovered or focused table never reorders |

**Batched updates.** In 10 seconds, Binance wrote 795 DOM changes in 27 frames and Hyperliquid 2,119 in 32 [M]. That is about three bursts a second, not 60. So the problem is a burst of many cells in one frame, not the frame rate. Limits: one sample each, headless, quiet market; canvas and iframes not counted.

**Tables or graphs?** Studies of lab displays, read only as search summaries, say graphs help with trends and tables help to spot slightly abnormal values [A, <https://pmc.ncbi.nlm.nih.gov/articles/PMC2995657>, page blocked]. Offer both on one time axis.

### The conflict between the two designs

Dense pages remove what makes a design recognisable: radius, shadow, spacing, accent. What is left:

| Stays different | Must be the same |
|---|---|
| Font, figure shapes, selection look, toolbar, menus, inactive-window state, focus ring, line colour | Row pitch in `dense`, column alignment, meaning of status colours, positions, number format |

Consequences [A]:
- **Status colours are their own token group**, separate from the accent. Cloudflare-like orange as accent is too close to "warning": in dense views the accent marks selection only, or not at all.
- **Two more pairs of data colours are needed:** up/down and ask/bid. The meaning of red and green for prices differs by region, so it is an option, not a token constant.
- **Density is a property of the panel, not of the design.** Cupertino in `dense` is Activity Monitor, not System Settings.

## 3. Measured density

Page text counts exclude canvas and iframes.

| Interface | Viewport or image | Rows visible | Pitch | Text | More |
|---|---|---|---|---|---|
| Binance spot | 1920 x 1080 | 17 ask + 17 bid, 11 pairs | 20 px book, 24 px list | 12 px | 449 texts, 221 plain numbers, 2,797 nodes, 7 panels [M] |
| Hyperliquid | 1440 x 900 | 11 + 11 | 25 px (row 23) | 12 px | 177 texts, 84 plain numbers, 1,337 nodes [M] |
| Kraken Pro | 1440 x 900 | 8 + 8 | 22 px | about 12 px | 4 tabbed panels; panels add tabs with "+" [M, V] |
| Perfetto | 1440 x 900 | 9 CPU lanes + 10 log rows | 30 px lane, 24 px row | 10 to 14 px | 253 texts, 4 canvases, 59 MB trace [M] |
| speedscope flame | 1440 x 900 | 38 levels | 20 px | about 10 px mono | strip of 80 px above [M] |
| speedscope table | 1440 x 900 | 43 | 20 px | about 10 px mono | 3 columns [M] |
| PEV2 grid | 1440 x 900 | 31 nodes + 3 groups | 22.6 px | 11.7 px | 375 texts, 132 plain numbers, 10,381 nodes [M] |
| Wireshark | 1066 x 792 image | 13 + 17 + 6 in three panes | 17, 17, 15 px | mono | scale assumed 1x [M] |
| Firefox network | 2026 x 739 image | 10 | 24 px | - | assumes a 2x image [M] |
| Ignition dashboard | 1440 x 900 | 9 filters, 8 tanks, 19 pumps | 22, 28, 38 px | 12.8 px | 200 texts [M] |
| Ignition process overview | 1440 x 900 | about 45 devices | - | 9 to 15 px | 217 texts, 4,007 nodes, 141 SVGs [M] |
| Ignition alarms | 1440 x 900 | 22 | 30 px | 14 px | 7 filter chips [M] |
| tar1090 | 1366 x 768 image | 32 | 19 px | - | 8 columns, 215 aircraft [M] |
| OpenMRS results | 4140 x 2466 image | 18 results | 32 px | - | assumes a 2x image [M] |
| NEWS2 paper chart | 1 page A4 | 59 value bands x 24 time columns | - | - | [M] |
| PagerDuty console | 1451 x 719 image | 6 | 77 px | - | has a density switch [M] |
| Grafana Kubernetes | 1920 x 1080 | 5 table rows, 6 numbers, 2 charts | 36 px | 12 to 14 px | 72 texts [M] |

Reading it: **trading and plan pages show 2.5 to 6 times more text items than the Grafana page, and at least 7 times more plain numbers** (84 to 221 against 12), partly on smaller screens. Axis labels drawn on canvas are not counted. The smallest row in our research files so far is 24 px (`consumers.md`), so these pages need one step below it.

## 4. The five new pages

Each is one page with one source; only the components differ per design.

### 4.1 Query workbench (complexity 7)

**Seen** [V]
- PEV2: tabs Plan, Grid, Raw, Query, Stats. The plan is a node graph with a tree list at the left; the list switches its bar between time, rows, estimation, cost and buffers. The Grid is a tree with numbers *left* and names right, so numbers stay aligned at every depth.
- SSMS: Results, Messages, Execution plan. Arrow thickness shows row count; every node says "290 of 505 (57%)", actual against estimated.

**Layout [A]**: schema tree; editor with tabs; below it Results, Plan, Messages; status bar with rows, time and connection.

- **Data:** 60 tables, 900 columns; result of 100,000 rows x 40 columns with unknown types; plan with 120 nodes.
- **Interactions:** run the selection (`Mod+Enter`), cancel (`Escape` in the result), sort, resize, copy cells or rows as text or JSON, pick a plan node and see its line in the SQL, change what the bars show.
- **States:** running with elapsed time, cancelled with part of the rows, error with a position in the SQL, no rows, statement without rows, row limit reached, connection lost, very long text or JSON in one cell, 300 columns.
- **Reviewer:** NULL, empty text and zero look different; numbers right and text left, decided by type; a new result does not jump the panes; the same plan node is selected in graph, tree and SQL.
- **Uses:** `CodeEditor`, `Tree`, `DataGrid`, `TreeGrid`, `SplitView`, `CanvasViewport` (DOM layer), `JsonTree`.
- **Missing:** `BarCell`, `NullValue`, `NodeGraph` with automatic layout, `RunStatus`, cell value viewer.
- **Why not page 07, 08 or 14:** they know their columns; their trees have no numbers; nothing there runs for 40 seconds.

### 4.2 Patient flowsheet (complexity 7)

**Seen** [V]
- OpenMRS chart: identity banner, strip of eight vitals with age warning, tree filter with counts, results with reference range, switch "Individual tests / Over time". Empty groups stay visible but disabled, with "(0)".
- "Over time" in its source: header in three levels (year, day, time), first column sticky, panel headers sticky, value cell coloured for `low`, `high`, `critically`, `off scale`, each with arrows. The image of this view was not found; layout is from `grouped-timeline.scss`.
- NEWS2 chart: value bands as rows, time as columns, the score repeated in a middle column and the row labels repeated at the right edge, so the eye never travels more than half a page.

**Layout [A]**: identity banner that never scrolls away; tree filter; flowsheet; on the same time axis above it, small charts and medication lanes; entry panel at the right.

- **Data:** 90 rows in 9 groups, 400 time columns in 6 weeks with irregular gaps, 70% of cells empty, 12 medication lanes, 2,000 events.
- **Interactions:** scroll both ways with frozen header and names, collapse groups, change column step (each reading, hour, 4 hours, day), enter a column of values, open one cell for author and history, pin rows into a chart.
- **States:** not measured, measured but pending, corrected, wrong unit, out of physical range, critical and not yet seen, overdue, two readings in one minute, day of 23 hours.
- **Reviewer:** missing is never zero; every value has a unit within reach; time gaps are visible, equal columns may not suggest equal time; the arrow flags remain without colour; header and body never drift by a pixel; a printed page repeats headers.
- **Uses:** `DataGrid` with virtual columns, `Tree`, `TimeSeriesChart`, `Sparkline`, `SidePanel`, `StaleMark`.
- **Missing:** `Flowsheet` (pivoted grid with multi-level column heads and sticky groups), `RangeFlag`, `ReferenceRange`, `EventLanes`, `IdentityBanner`, `SmallMultiples`.
- **Why not a spreadsheet page:** there each cell stands alone and columns are equal. Here the columns are time, and charts must line up with them.
- **Rule:** invent patients and ranges, and show "Demo data, not for clinical use". The RCP asks that its NEWS2 charts are not modified [V, search summary], so do not copy that chart.

### 4.3 Process control room (complexity 8)

**Seen** [V]
- Ignition water plant: overview with pipes and about 45 devices; filter detail with five linear indicators that show value, normal range and target; alarm table with "Active, Unacknowledged", "Active, Acknowledged", "Cleared, Unacknowledged" and shelving; separate Off/Auto mode and setpoint fields.
- ISA level 1 images: almost only greys; one red element visible from across the room; trends with the normal range drawn in.
- PagerDuty console: live switch, filter chips, bulk actions, resizable side panel that remembers its width.

**Layout [A]**: alarm banner with counts by priority; plant diagram; selected device at the right with indicators, trend and controls; alarm list at the bottom. One full-screen form for a wall display, readable from 5 metres.

- **Data:** 120 devices, 600 signals, update once a second; 200 alarms, a flood of 80 in 10 seconds.
- **Interactions:** acknowledge one or all visible, shelve with reason and time, jump from alarm to device and back, change a setpoint in two steps, take manual control, compare trends.
- **States:** signal lost (last value plus mark), bad quality, device in manual or maintenance, alarm returned to normal before anyone saw it, command sent but not confirmed, command refused, read-only operator.
- **Reviewer:** with no alarms the screen shows no saturated colour in *either* design; nothing moves except values; a flood does not steal focus and announces a summary, not 80 messages; the critical command cannot fire by a stray `Enter`; blinking stops with reduced motion and never carries meaning alone.
- **Uses:** `DataGrid`, `StreamChart`, `FilterChips`, `SidePanel`, `ConfirmDialog`, `NumberField`, `ActivityFeed`, `CanvasViewport` (DOM layer).
- **Missing:** `RangeIndicator`, `AlarmList` and `AlarmBanner` with life cycle, `SetpointField` (edit, confirm, pending, confirmed), `SignalValue` with quality, `Diagram` with symbols and connectors.
- **Why not page 13:** there everything has a colour already. This is the test that status, accent and brand are really separate in the token model.

### 4.4 Profiler (complexity 9)

**Seen** [V]
- speedscope: one file in three views: Time Order, Left Heavy, Sandwich (callers and callees). Keys `1`, `2`, `3`, `+`, `-`, `0`, arrows and `WASD` for panning.
- Chrome DevTools: overview with two handles, collapsible tracks, tabs Summary, Bottom-Up, Call Tree, Event Log. Zoom steps form breadcrumbs. Two gesture sets: "Classic" zooms with the wheel, "Modern" scrolls with it.
- Perfetto: grouped tracks, pinned tracks, log table below that shares the time axis.
- Datadog: the same trace as flame, waterfall, list and map; "Color by" service; share per service in the legend with small bars.

**Layout [A]**: recording toolbar; overview; tracks (network, screenshots, main thread, workers, counters); tabs with tree tables below.

- **Data:** 30 s, 80,000 boxes in 12 tracks, depth 60; 400 network requests; 3 counters.
- **Interactions:** zoom around the pointer, pan, drag a range, step to parent, child and neighbour with arrows, search with next and previous, collapse a track, hide a function, colour by category, module or duration.
- **States:** boxes narrower than 1 px, recording cut off, unfinished box, names of 300 characters, no result in the selected range, two recordings compared.
- **Reviewer:** labels cut in the middle and never drawn over the edge; very small boxes merge into one mark instead of disappearing; label contrast passes on every category colour, both schemes; selecting in the tree shows the box and the other way round; zoom to 1 microsecond stays exact; the bottom-up table is the accessible form of the picture.
- **Uses:** `TraceWaterfall`, `TreeGrid`, `Tabs`, `SplitView`, `ChartFrame`, `Breadcrumbs`.
- **Missing:** `TimelineViewport`, `Track`, `FlameGraph`, `OverviewBrush`, `WaterfallCell`, canvas text cache with truncation.
- **Why not page 13:** its waterfall is a list with one span per row, 2,000 in total. That is a table with bars. A flame graph packs many boxes in one row, so it needs its own drawing, hit testing, keyboard model and zoom.

### 4.5 Trading desk (complexity 9)

**Seen** [V]
- All three: order book with depth bars, spread row in the middle, candle chart with volume, order form, tabs with orders and positions, strip with day values.
- Kraken: every panel has tabs and a "+" to add one. Hyperliquid: connection state at the bottom left; status and totals under the form. Binance: three book layouts, step size for price grouping, ticker strip.
- TWS: windows in the same colour group follow the same instrument, colours map to numbered groups [A: read as a search summary of the IBKR FAQ and API docs; the pages refuse automated reading].

**Layout [A]**: watchlist, chart, order book, trades, order form, positions. Panels dock, stack as tabs, resize, and carry a link colour plus number.

- **Data:** 500 instruments, book with 2 x 200 levels, 2,000 cell changes a second in bursts of 3 to 10, 50,000 candles, 40 open orders. Invented instruments.
- **Interactions:** click a price to fill the form, change grouping, move through the watchlist with arrows while linked panels follow, drag an order line in the chart, cancel orders, save and restore a layout.
- **States:** connection lost (values stay, marked, orders blocked), market closed, crossed or empty book, price with 2 and with 8 decimals, order partly filled, rejected order, form filled with a price that has since moved.
- **Reviewer:** nothing shifts when a number gets a digit more; the change flash is short, off with reduced motion, and never the only sign; the row under the pointer does not move between press and release; the order form never changes its own value; screen reader gets a summary on request, not a stream; DOM work per burst under 8 ms at 4x throttle; saved layout survives a design switch.
- **Uses:** `DataGrid`, `Tabs`, `SegmentedControl`, `NumberField`, `Slider`, `TimeSeriesChart`, `Toast`, `StatusBar`.
- **Missing:** `DockLayout` (split, tabs, drag, restore, keyboard move), `PanelLink`, `LiveValue`, `OrderBook`, `CandlestickChart`, `NumberCell` with decimal alignment.
- **Why not page 13:** log rows are added once and never change. Here the same cells change again and again, order changes too, and the user acts on them.
- **Not a real broker look:** invented name, invented prices, "Simulated" visible at all times.

## 5. Shared building blocks

Not in the inventory of `complex-pages.md` section 6. Ordered by the number of pages that use them, existing pages included.

| Block | Pages | Notes [A] |
|---|---|---|
| `NumberCell`, `LiveValue`, `SignalValue` | all five, 07, 12, 13 | One family: format, alignment, unit, NULL or missing, age, quality, change flash |
| `density="dense"` and `Panel variant="flush"` | all five, 13, 14 | Token set per design, same pitch in all |
| `SelectionScope` | all five, 13, 15 | Shared hover, selected and focus ids between panels, without re-rendering them |
| `BarCell`, `WaterfallCell` | 4.1, 4.4, 4.5, 12, 13 | Neutral bar behind or under the text; `label` for screen readers |
| `RangeIndicator`, `RangeFlag`, `ReferenceRange` | 4.2, 4.3, 12 | Normal band, limits, target. Replaces every gauge |
| `TimelineViewport`, `Track`, `OverviewBrush` | 4.2, 4.4, 13, media timeline | One time axis; fixed track heads; canvas or DOM content |
| `DockLayout`, `PanelLink` | 4.5, 14 | Built on `react-resizable-panels` + drag library. The keyboard form is a "Move panel" menu |
| `Diagram` / `NodeGraph` | 4.1, 4.3, `ServiceMap` | DOM nodes and SVG lines on `CanvasViewport`; layout function supplied by the page |
| `AlarmList`, `AlarmBanner` | 4.3, incident work | State machine in `core`: active or cleared, acknowledged or not, shelved until |

Only page-specific: `Flowsheet`, `OrderBook`, `CandlestickChart`, `FlameGraph`, `SetpointField`, `EventLanes`.

Base UI offers none of these [V, exports listed in `consumers.md` section 8]; they are own work. `RangeIndicator` can reuse its Meter semantics [A].

## 6. Merged into existing pages

| Candidate | Seen [V] | Goes to | What to add there |
|---|---|---|---|
| **Cloudflare zone and security dashboard** | Sampled logs: row opens in place, with facts in three grouped blocks; rows of 54 px in the docs image | 12, 13 | `DataGrid.renderDetail` with a two-column `KeyValueList`. It is home ground for the second design, so it is the best page to compare with the original, but it stresses nothing new |
| **Grafana metrics dashboard** | Collapsible rows, variables, 6 big numbers, state timeline, status history | 12 | `StateTimeline`; dashboard variables; full-screen form |
| **Datadog trace and APM** | Flame, waterfall, list, map of one trace | 13, and 4.4 | Same selection in all four tabs; "Color by" |
| **Honeycomb outliers** | 2D heatmap with free selection; one small chart per field, selection in yellow against baseline in blue | 13 | Heatmap brush in two directions; `SmallMultiples` sorted by difference |
| **Sentry issue** | Fixed header with counts, event stepper, stack trace with changed lines, breadcrumbs, side rail | 09 detail | `StackTrace`; "jump to section" bar |
| **Kubernetes console** | Dash0: pods as dots in nested groups, healthy grey; detail with Overview, Metrics, Logs, Traces, YAML. Headlamp: plain table, 45 px rows | 13 | `StatusGrid` with groups and a table twin |
| **Network inspector** (DevTools, Firefox, Wireshark) | 8 columns plus time bars; summary in the status bar. Wireshark adds tree and bytes | 13, and 4.4 network track | `WaterfallCell`. Byte view (`HexView`) only as an optional component: the linked selection is tested in 4.1 and 4.4 |
| **Security operations and incidents** (Elastic, PagerDuty) | Elastic: 1,005 fields to choose from, 11.7 M hits, rows with their own drawing for each event type | 13 (investigate), 4.3 (alarm handling) | Rows with different renderers and heights; `ColumnPicker` with 1,000 fields |

Skipped:

| Candidate | Reason |
|---|---|
| **Live map: air traffic, fleet** (tar1090) | Technically interesting: moving labels that must not overlap, synced with a table. But the new part is a map engine and map data, not the component library; without it, a table with a detail panel remains. Revisit when a consumer needs maps |
| **Flight strips** | Electronic strips sort into bays: page 09 with other cards |
| **Terminal dashboards** (k9s and similar) | No consumer needs a terminal (`consumers.md` section 8); looks are fixed by the character grid. Not looked at |

## 7. Ladder

| Complexity | Existing | From this survey |
|---|---|---|
| 5 to 6 | 07, 08, 12 | - |
| 7 | 11, 13 | Query workbench, Patient flowsheet |
| 8 | 14 | Process control room |
| 9 to 10 | 15 | Profiler, Trading desk |

Build order [A]: number cells, dense tokens and flush panels first, tested on page 13. Then 4.1, 4.2, 4.3, 4.4, 4.5. Numbers for existing pages are my own judgement.

**Checks to add to the page tests [A]**
- *Quiet test:* control room without alarms: no pixel above a set saturation, apart from the focus ring and selection.
- *Grey test:* every page in greyscale; all statuses can still be told apart.
- *Column test:* the decimal points of a column share one x position, in both designs.
- *Burst test:* 600 cells change in one frame while a menu is open and a field has focus; nothing else moves.
- *Density parity:* the same page shows the same number of rows in both designs, within one row.

## 8. Not checked

- No logged-in product: no real Cloudflare dashboard, Datadog, Honeycomb, PagerDuty or hospital system. Those are from docs images, which are often old (the Cloudflare one shows 2022) or cropped.
- TWS was not seen; its linking is known only from search summaries.
- The OpenMRS "Over time" view was not seen as an image. NEWS2 was seen.
- ADS-B live map: the site asks for human verification, so only the project's own screenshot was used.
- Update rates are one 10 second sample per site.
- 2x image scale for Firefox and OpenMRS and 1x for Wireshark are assumed.
- No library was tested for docking, graph layout or 80,000 labelled boxes on canvas. That needs a prototype before 4.4 and 4.5 are planned.
- Demo pages and screenshots were taken in dark mode where that is the site's default; light mode of the trading sites was not looked at.

## 9. Sources

Looked at as images or running pages (screenshots stay in the scratch directory, not in the repo):

- Binance <https://www.binance.com/en/trade/BTC_USDT?type=spot>, Kraken Pro <https://pro.kraken.com/app/trade/btc-usd>, Hyperliquid <https://app.hyperliquid.xyz/trade>
- Perfetto with its Android example <https://ui.perfetto.dev/>, speedscope with its example <https://www.speedscope.app/>
- Chrome DevTools performance <https://developer.chrome.com/docs/devtools/performance/reference>
- PEV2 1.25.0, run locally with a built-in sample plan <https://github.com/dalibo/pev2/releases>
- SSMS plan <https://learn.microsoft.com/en-us/sql/relational-databases/performance/display-an-actual-execution-plan>
- Ignition public demo <https://demo.ia.io/data/perspective/client/water-treatment-demo>
- ISA level 1 displays <https://www.isa.org/web/acom/article/modern-dcs-graphics-level-1-overview-displays>
- OpenMRS <https://openmrs.org/openmrs-3/>, results viewer PRs [2828](https://github.com/openmrs/openmrs-esm-patient-chart/pull/2828), [2050](https://github.com/openmrs/openmrs-esm-patient-chart/pull/2050), [3374](https://github.com/openmrs/openmrs-esm-patient-chart/pull/3374)
- NEWS2 chart 3 <https://www.rcp.ac.uk/media/eczf5mvm/news2-chart-3_news-observation-chart_2022_0_0.pdf>
- Grafana Play: [Kubernetes cluster](https://play.grafana.org/d/efa86fd1d0c121a26444b636a3f509a8/kubernetes-compute-resources-cluster), [state timeline](https://play.grafana.org/d/qD-rVv6Mz/state-timeline-and-status-history)
- Wireshark <https://www.wireshark.org/docs/wsug_html_chunked/ChUseMainWindowSection.html>, Firefox network monitor <https://firefox-source-docs.mozilla.org/devtools-user/network_monitor/request_list/index.html>
- Datadog trace view <https://docs.datadoghq.com/tracing/trace_explorer/trace_view/>, Honeycomb <https://docs.honeycomb.io/investigate/analyze/identify-outliers/>
- Sentry <https://docs.sentry.io/product/issues/issue-details/>, Elastic Timeline <https://www.elastic.co/docs/solutions/security/investigate/timeline>
- Cloudflare Security Analytics <https://developers.cloudflare.com/waf/analytics/security-analytics/>
- PagerDuty <https://docs.pagerduty.com/ai-automation/aiops/operations-console>, Dash0 <https://www.dash0.com/>, Headlamp <https://headlamp.dev/>
- tar1090 <https://github.com/wiedehopf/tar1090>, electronic flight strips <https://commons.wikimedia.org/wiki/Category:Flight_progress_strips>

Read as text:

- ISA, The high performance HMI <https://www.isa.org/web/acom/article/the-high-performance-hmi>
- speedscope keys <https://github.com/jlfwong/speedscope>
- OpenMRS timeline styles <https://github.com/openmrs/openmrs-esm-patient-chart/tree/main/packages/esm-patient-tests-app/src/test-results/grouped-timeline>
- Wireshark panes <https://www.wireshark.org/docs/wsug_html_chunked/ChUsePacketListPaneSection.html>
- Only as search summaries: IBKR window linking <https://www.interactivebrokers.com/support/faq/content/link-unlink-tws-windows-together-34485128>, lab display study <https://pmc.ncbi.nlm.nih.gov/articles/PMC2995657>, NEWS2 conditions <https://www.rcp.ac.uk/resources/national-early-warning-score-news-2/>
