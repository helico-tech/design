# UI survey: creative, spatial and timeline tools

Researched 2026-12-26. `000-owner-decisions.md` is binding. Page numbers 01 to 15 refer to `complex-pages.md`. `mac-apps.md` in this folder also covers the media timeline and the spreadsheet; this file agrees with it, uses the same component names, and adds to it.

**Labels.** VERIFIED facts are marked by how they were checked: **[V]** read in the linked source or seen in the linked image, **[M]** measured in pixels from an image or in the DOM of a public demo, **[T]** tested in a throwaway prototype (Chrome headless, this Mac). ASSUMED is **[A]**: a proposal or judgement. Page layouts, data sizes and new component names are [A] unless marked.

---

## 1. Result

**15 candidates, 10 distinct interaction models, 6 new pages.** From simpler to harder:

| # | Page | Complexity | What no other page proves |
|---|---|---|---|
| 1 | **Operations map** (seat plan as second data set) | 6 | A surface where the data cannot be moved, only looked at and picked; the visible area is a filter; app controls float over content that is not ours |
| 2 | **Pivot explorer** | 7 | Building a view by dropping fields into roles; tables with several header levels on both axes |
| 3 | **Workflow editor** | 8 | Things that are *connected*; real form controls inside a zoomed surface |
| 4 | **Spreadsheet** | 8 | Selection as rectangles of cells; one text edited in two places; formulas |
| 5 | **Project planner** (Gantt + workload) | 9 | A tree table and a time chart that share rows; one edit that moves 40 other items |
| 6 | **Media timeline** (with curves) | 10 | A clock at 60 Hz, linked scrolling, trimming, forced dark area |

- **If only three are built:** 3, 4, 6. Each needs its own engine.
- **Best value for the consumer projects [A]:** 3. Two are agent or console apps, and page 13 already needs `ServiceMap`.
- **Merge:** whiteboard and image editor into 15, curves into the media timeline, seat plan into the map, notebook into 14.
- **Skip:** 3D/CAD and pixel painting. They are hard, but the hard part is not a component library.
- **Already specified:** design canvas (15) and code editor (14).

## 2. Which interaction models are really distinct?

The test: *what does a drag mean, and what must stay true while it runs?* If two tools give the same answer, they are one model.

| Model | Axes | A drag means | Must stay true | Tools | Page |
|---|---|---|---|---|---|
| **A. Free plane** | x and y, continuous, equal zoom | Move or resize anything, anywhere | Handles keep their size, snapping, stacking order | Figma, Excalidraw, floor plan designer | 15 |
| **B. Graph** | Position is only layout | **From a port: make a relation** | Types match, no forbidden cycle, edges follow nodes | ComfyUI, React Flow | new |
| **C. Time tracks** | x continuous, y is a lane; only x zooms | Move, trim or split in time | Ruler, playhead and lanes agree; clock runs | Final Cut Pro, Logic Pro, AudioMass | new |
| **D. Dependent schedule** | x is calendar time, y is a **tree row** | Move a task, **others follow** | Row left = row right; working days; constraints | Bryntum, DHTMLX | new |
| **E. Function curve** | x and y continuous, **zoomed separately** | Move a point or its tangent | One value for each x | Blender Graph Editor, tone curves | in C |
| **F. Cell lattice** | Both discrete, both huge | Extend a rectangle, or fill | One active cell inside the range; frozen edges | IronCalc, Univer | new |
| **G. Role assignment** | None: named slots | **Give a field a job** | The result is derived, never edited | Tableau, Perspective, PivotTable.js | new |
| **H. Fixed picture** | x and y, continuous | Move the camera only | Selection equals the linked list | kepler.gl, QGIS, seats.io | new |
| **I. Block flow** | y, blocks of any height | Reorder blocks | Command mode and edit mode never mix | JupyterLab, marimo | in 14 |
| **J. Orbit** | 3D camera | Turn the view, or move along one axis | Depth, axis lock | Blender, three.js editor | skip |

Pixel painting (Photopea brush) would be K. It is skipped for the same reason as J: everything new happens inside the bitmap.

**C and D look the same and are not.** Both have rows and bars on a time axis. In C the clip is the truth and time runs. In D the date is *calculated* from links, calendars and people, so a drag is a request with side effects, which needs a preview and an undo as one step. They should share the axis code, not the component.

**Three engines carry all of it [A].** Build engines, then pages:

| Engine in `core` | Used by |
|---|---|
| `canvas` (exists in the plan): camera, hit test, DOM layer | 15, workflow, map, seat plan, `ServiceMap` |
| `time-axis` (new): scale, ticks, one-axis zoom around a point, lanes, snapping, linked scroll | media timeline, planner, curves, `TraceWaterfall`, `Histogram` brush |
| `lattice` (new): rows **and** columns virtual, frozen edges, ranges, nested headers | spreadsheet, pivot table, workload pane, `DataGrid` above 30 columns |

## 3. Measured density

Public demos ran at a 1440 x 900 viewport, device scale 1, so image pixels are CSS pixels. Documentation images have an unknown scale; it is given where it matters.

| Tool | Row height | Visible at once | How |
|---|---|---|---|
| Univer sheet | 17 px default row | 22 rows, 9 sheet tabs, two-row ribbon of about 30 controls | [M] demo |
| Final Cut Pro | about 21 px sidebar; clip lane about 78, audio lanes about 32 | 5 panes; about 15 clips in the main storyline, 4 titles, 4 audio clips and one music bed | [M] 1306 px doc image |
| Blender Graph Editor, Dope Sheet | 36 px in images over 2200 px wide, so **18 px if they are 2x** [A] | 15 and 23 channel rows; each row has 3 to 5 controls | [M] doc images |
| Perspective pivot | 23 px | 12 rows x 8 value columns, **3 header rows**, a 17-bar chart, a treemap of about 40 cells, 7 assigned fields in 5 slots, 11 field rows | [M] demo |
| QGIS | 19 px layers, 20 px trees | 7 regions, about 60 toolbar icons, 23 tools in a list | [M] 1654 px doc image |
| JupyterLab | 24 px files, 18 px code line | 11 cells of 62 | [M] demo |
| IronCalc | **25 px row, 90 px column**, 28 px header | 28 rows x 15 columns = 420 cells | [M] demo |
| three.js editor | 24 px outliner, 34 px properties | 9 numbers in 3 rows | [M] demo |
| ComfyUI | widget row about 24, node width about 240 (at 85% zoom, image taken as 2x [A]) | 3 nodes, 6 sockets, 6 widgets inside nodes | [M] doc image |
| Photopea | 31 px tool pitch | 19 tools, most with flyouts, 9 menus, 2 stacked panel groups with 5 tabs | [M] demo |
| Logic Pro | about 32 px per track | 13 tracks, each with name, power, M, S, volume and meter; about 40 regions | [M] 1320 px doc image |
| DHTMLX Gantt + workload | 36 px tasks, 45 px workload, 70 px per day | 15 tasks, 6 people and group rows, 13 days | [M] demo |
| Bryntum Gantt | 45 px row, 14 px text, 35 px per day | 14 tasks, 21 days | [M] demo, DOM |
| Bryntum Scheduler | 50 px row, 20 px per day | 13 people, about 45 bars | [M] demo |
| kepler.gl | 48 px layer rows, 32 px controls | 97,986 records on the map, 3 layers | [M] demo |

**So:**
- Creative tools sit at 17 to 25 px per row. Web planners sit at 36 to 50. A library needs both ends, which confirms the five row steps in `mac-apps.md`.
- Our planner should be **28 px** (regular) and 22 px (compact), about 25 tasks at 900 px height. The commercial demos are not a density target [A].

**What the web tools do underneath [M, DOM count after 16 s]**

| Tool | Nodes | Cells drawn with | Grid semantics |
|---|---|---|---|
| IronCalc | 607 | canvas | **none** |
| Univer | 886 | canvas | **none found** |
| Perspective | 1,499 | `<td>` (108) | no roles; a plain table |
| Bryntum Gantt | 1,290 | DOM | `treegrid`, 162 `gridcell` |
| DHTMLX Gantt | 1,436 | DOM | `treegrid` + `grid`, 213 `gridcell` |

Both canvas spreadsheets show no grid to a screen reader in the DOM. **Draw our cells in the DOM**: about 30 x 20 visible cells is 600 nodes, well inside the 3,000 budget of `complex-pages.md`.

---

## 4. Prototype results

### 4.1 Base UI inside a zoomed node [T]

`@base-ui/react` 1.10.0, React 19.3.1, controls inside `transform: scale(z)`:

| Zoom | Select opens under its trigger, 4 px gap | Popup width with `--anchor-width` | Slider dragged to 75% | Number scrub, 40 px |
|---|---|---|---|---|
| 0.5 | yes | 100 px | 75 | +20 |
| 0.85 | yes | 170 | 75 | +20 |
| 1 | yes | 200 | 75 | +20 |
| 2 | yes | 400 | 75 | +20 |

- **Real library controls work inside nodes.** This was the largest risk of the workflow editor.
- The popup is in a portal, so its text stays full size while the trigger shrinks. That is right (it stays readable), but its **width follows the scaled trigger**: at 50% it was only 100 px. `Select`, `Combobox` and `Menu` need a minimum width of their own.
- Scrub speed is per screen pixel and does not change with zoom. Good.
- Below about 40% zoom, replace controls with a plain summary [A].

### 4.2 Map renderer [T, V]

| Question | Answer |
|---|---|
| MapLibre 6.23.1 without network or tiles | Works with an inline style and GeoJSON [T] |
| Under `style-src 'self'; script-src 'self'; worker-src 'self'` | Works if `setWorkerUrl` points to a same-origin file [T]; documented [V, <https://maplibre.org/maplibre-gl-js/docs/>] |
| Colours from tokens | A **registered** `<color>` token returned `rgb(...)` from `light-dark()` and MapLibre accepted it [T]. They must be pushed again when the theme changes |
| Main thread for a pan step, 100k points, 4x throttle | 0.9 ms median [T]. Worker and GPU time are not in this number |
| Size, gzip | 270 kB + 144 kB worker + 10 kB CSS [T]. `d3-geo` (Mercator + path): **9.5 kB** [T] |

**Decision [A]:** the showcase map uses `d3-geo` once to turn coordinates into plane coordinates, then our own `CanvasViewport`. It reuses the engine, needs no network, and colours are tokens. Add a MapLibre adapter only when a project needs streets.

### 4.3 Licences and sizes [V: `npm view` and licence files; sizes T]

| Package | Fact |
|---|---|
| `hyperformula` 4.0.0 | **Proprietary**: use needs a valid licence agreement. 204 kB gz. Not usable. It used to be GPL as well [A], so older advice misleads |
| `@ironcalc/wasm` 0.9.1 | MIT or Apache-2.0. WebAssembly, so a strict CSP needs an extra allowance [A] |
| `@dagrejs/dagre` 3.1.5 | MIT, 17 kB gz. Automatic layout for graphs |
| `elkjs` 0.12.2 | EPL-2.0 or GPL-3.0-or-later. Avoid |
| `@xyflow/react` 13.1.0 | MIT, 84 kB (`complex-pages.md`) |
| `perfect-freehand` 1.2.3 | MIT, 2 kB gz. Pen strokes |
| `world-atlas` 2.0.2 | ISC. Countries: 38 kB gz (110m), 230 kB (50m) |

---

## 5. The six pages

"Same page code in both designs" applies to all. What differs is only what the design package supplies.

### 5.1 Operations map (6)

**Looked at:** [kepler.gl taxi demo](https://kepler.gl/demo/nyctrips), [QGIS window](https://docs.qgis.org/latest/en/docs/user_manual/introduction/qgis_gui.html), [MapLibre clusters](https://maplibre.org/maplibre-gl-js/docs/examples/create-and-style-clusters/), [seats.io theatre](https://demo.seats.io/theater), [seats.io designer](https://www.seats.io/demos/designer).

**Anatomy**
- Left: panel with tabs (layers, filters). A layer row has drag grip, name, type, visibility, menu and an expandable settings part [V, kepler]. A time filter is a histogram with two handles [V, kepler].
- Centre: map edge to edge. Floating over it: zoom, compass, legend, scale bar, search.
- Right: list of what is visible now, linked to the map.
- Bottom: time bar with play.
- Second data set, **seat plan**: floor switch, price legend, overview inset, seat states drawn with a check mark and half-filled shapes, not only colour [V, seats.io]. One seats.io plan has 4,367 places [V].

**Interactions**

| Action | Input | Source |
|---|---|---|
| Pan 100 px; zoom in, out; by two levels | arrows; `=`, `-`; with `Shift` | [V] [MapLibre](https://maplibre.org/maplibre-gl-js/docs/API/classes/KeyboardHandler/) |
| Click a cluster zooms into it; hover list row marks the point, and back | pointer | [A] |
| Rotate and tilt | left out | [A] |

**What it proves**
- **Controls over content we do not own.** Panels with a plain blur or solid fill in Cupertino (no Liquid Glass, owner decision 5), solid hairline cards in the Cloudflare-like design, on light and dark map areas.
- **List and picture are one selection.** Moving the map filters the list; picking in the list moves the map. Page 15 has the layers tree, but there the scene is not a filter.
- **Meaning changes with zoom:** clusters, then points, then labels; for seats: sections, then rows, then seats.
- **A colour scale as data:** steps, a legend, "no data", and colours that must differ from the UI accent in both designs.
- On a phone the list becomes a sheet with three heights over the map. No other page needs that.

**Data:** 5,000 vehicles, 40 depots, 200 zones (generated), 24 hours. Seat plan: 4,000 seats, 5 floors.
**States:** no location, 800 points on one spot, nothing in view with "Zoom to results", a filter that hides the selected item, offline, seat taken by somebody else while selected.
**New:** `GeoMap`, `MapControls`, `MapPopup` (follows a moving point), `ScaleBar`, `ColorScaleLegend`, `LayerCard`, `TimeScrubber`, `SnapSheet` (`Drawer` with heights), `ClusterMark`, `SeatMap`.
**Reviewer:** popup stays on its point during pan and does not leave the window; wheel over the map does not scroll the page and wheel over the list does not zoom; everything on the map is reachable in the list.

### 5.2 Pivot explorer (7)

**Looked at:** [Perspective superstore](https://perspective-dev.github.io/gallery/superstore-overview.html), [Tableau workspace](https://help.tableau.com/current/pro/desktop/en-us/environment_workspace.htm), [Metabase editor](https://www.metabase.com/docs/latest/questions/query-builder/editor), [PivotTable.js](https://pivottable.js.org/examples/mps_agg.html).

**Anatomy**
- Field list with type icons, search, and "new calculated field".
- Slots. Perspective: Group By, Split By, Order By, Where, Columns [V]. Tableau: Columns, Rows, Filters, Marks (colour, size, label, detail, tooltip) and Pages [V].
- A field in a slot is a pill with its own menu: aggregation, sort, date level. Tableau colours pills blue and green [V]; blue is discrete and green continuous [A].
- Result: pivot table or chart, with the same slots.
- Metabase does the same as vertical steps (Data, Filter, Summarize by), each with a preview button [V]. That is the answer for a phone.

**Interactions** [V, <https://docs.salesforce.com/tableau/current/en-us/online/accessible_viz_authoring.md>]
- Drag a field to a slot. An empty slot shows a dashed place; Perspective highlights it during the drag [V, own screenshot].
- **Without a mouse (Tableau 2026.1):** context menu, *Add to* or *Move to*, choose a target, `Enter`; arrows move between targets, `Space` drops, `Escape` cancels. After adding, focus goes back to the field list; after moving, it stays on the target.
- This fits our Move-menu rule in `complex-pages.md` 3.3. The menu alone is enough; the arrow mode is optional.

**What it proves**
- **Drag where the target decides the meaning.** The same field becomes a group, a filter or a sum. Page 09 only moves cards between equal columns.
- **Header groups on both axes**, with subtotals, expand and collapse, and sticky at 3 levels. `DataGrid` has one header row.
- **Small multiples with shared axes.** Tableau's example has 12 small plots, 192 marks [V].
- Bars and colour inside number cells, for negative values too, while the text keeps its contrast. Perspective fails this visibly: dark digits on a dark blue bar [V].

**Data:** 60,000 orders, 21 fields, calculated in the browser; at most 500 x 60 result cells.
**States:** no fields yet (instructions in the slots), field not allowed here with a reason, too many columns, null group, one value, slow query with the old result kept.
**New:** `FieldList`, `FieldWell` (slot), `FieldPill`, `PivotGrid`, `CellBar`, `SmallMultiples`, `ChartTypePicker`, `ExpressionField` (shares its parser with the formula bar), `Treemap` (optional).
**Reviewer:** the result never jumps while a pill is above a slot; undo returns the whole arrangement; totals equal the sum of what is shown; the arrangement is in the URL.

### 5.3 Workflow editor (8)

**Looked at:** [ComfyUI interface](https://docs.comfy.org/interface/overview), [React Flow overview](https://reactflow.dev/examples/overview) and [stress test](https://reactflow.dev/examples/nodes/stress).

**Anatomy**
- Rail and node library at the left; canvas; inspector at the right; tabs for open workflows at the top; run bar; bottom right zoom, fit, minimap [V, ComfyUI].
- A node: title with collapse, inputs left, outputs right, **controls inside**, and optionally a preview. Port colour shows the type; ComfyUI: image blue, mask green [V].
- The selected node has a floating toolbar (delete, info, colour, collapse, bypass) and **the same values in the inspector** [V].
- Sub-flows, animated edges, edge labels and a button on the edge exist in React Flow [V].

**Interactions**

| Action | Input | Source |
|---|---|---|
| Focus next node or edge; select; clear | `Tab`; `Enter` or `Space`; `Escape` | [V] [React Flow](https://reactflow.dev/learn/advanced-use/accessibility) |
| Move the selected node; faster | arrows; with `Shift` | [V] same |
| Delete | `Delete` | [V] same |
| Connect without a mouse | **not described there** | [V] same |
| Connect: our answer | `Connect to...` on the port opens a `Combobox` with only the ports that fit | [A] |
| Drop an edge in empty space: list of nodes that fit | pointer | [V] example "Add Node On Edge Drop" exists; filtering is [A] |

**What it proves**
- **Relations as first-class objects:** selectable, labelled, with states idle, running, error and invalid. `ServiceMap` only shows them.
- **The full form kit under zoom** (section 4.1), at two sizes: small in the node, regular in the inspector, bound to one value.
- **Colour as a type system.** 8 port types must be readable without colour (shape or letter) in both designs.
- **Status on many objects at once** during a run: waiting, running, done, failed, with progress and time on each node.
- **Automatic layout with motion** that respects reduced motion.

**Why not page 15?** There an object has no relation to another and holds no controls. Why not page 13? Its map is read-only.

**Data:** 40 nodes and 60 edges normally; 450 nodes as stress, the size of React Flow's own stress example [V]; 30 node types in the library; run events 20 per second.
**States:** missing required input, cycle refused with a reason, node type not installed, run failed halfway with a jump to the node, read-only while running, two versions compared.
**Keyboard model [A]:** `Tab` through 450 nodes is no help. One tab stop for the canvas, arrows go to the nearest node in that direction, `Shift`+arrows move, and a list (outline) of nodes in order of execution.
**New:** `FlowCanvas`, `FlowNode`, `Port`, `Edge`, `EdgeLabel`, `ConnectionLine`, `NodeLibrary`, `NodeToolbar`, `NodeGroup`, `RunBar`, `RunStatus`, `FlowOutline`; core `graph` (ports, types, cycle check, layout with dagre).
**Engine [A]:** our `CanvasViewport` DOM layer, not `@xyflow/react`. Pan, zoom, selection and shortcuts then equal page 15, and `ServiceMap` uses it too.
**Reviewer:** edge always ends on the port, also while a node grows; dragging a control does not drag the node; wheel in a text field inside a node; popup under its trigger at 50% and 200%.

### 5.4 Spreadsheet (8)

**Looked at:** [IronCalc](https://app.ironcalc.com/), [Univer finance example](https://office.univer.ai/showcase/sheets/imported-personal-finance-manager). `mac-apps.md` 4.2 has Numbers and TablePlus, the page data and the states; not repeated here.

**Anatomy [V, both]:** menu or ribbon, format bar, name box with the active cell or range (`A5:I11`), `fx` bar, column and row headers that light up for the selection, frozen edges, sheet tabs at the bottom with add and menu, zoom. Fill handle on the bottom right corner of the selection.

**Seen in the images and easy to get wrong**
- The active cell inside a range has its own outline and no tint, the range has a tint, its headers change too: **three marks for one selection** [V, IronCalc].
- The selection tint lies over cell colours the *user* chose. Neither design controls the ground below it.
- Text flows over into empty neighbours but is cut at a filled one [V, Univer title].
- The editor in the cell and the formula bar show the same text [V, IronCalc].

**Interactions** [V, <https://support.google.com/docs/answer/181110>, Mac]: `Ctrl+Space` column, `Shift+Space` row, `Cmd+Enter` fill range, `Cmd+D` fill down, `Cmd+R` fill right, `Fn+F4` absolute and relative reference, ``Ctrl+` `` show formulas, `Option+Down` next sheet. The ARIA grid pattern gives the same `Ctrl+Space`, `Shift+Space`, `Ctrl+A` [V, <https://www.w3.org/WAI/ARIA/apg/patterns/grid/>].
- `Cmd+R` reloads the page if we do not catch it, and `Cmd+D` is the browser's bookmark. Both keys must be active only while the grid has focus.

**What it proves:** ranges instead of ids; two modes on one surface (typing replaces, `Enter` or double click edits, arrows mean different things in each); one text with two editors and coloured references; hairlines on whole pixels at every zoom; paste as one undo step.

**Engine [A]:** DOM cells through `lattice`. A small formula parser and dependency graph (about 25 functions) in the showcase, not in the library, because HyperFormula 4 is proprietary.
**New:** `CellGrid`, `FormulaBar`, `NameBox`, `RangeOutline`, `FillHandle`, `SheetTabs`, `SelectionSummary`, `FormatBar`, `FunctionHint`, `BorderPicker`, `NumberFormatMenu`; core `lattice`, `cell-range`, `clipboard-table`.

### 5.5 Project planner (9)

**Looked at:** [Bryntum Gantt](https://bryntum.com/products/gantt/examples/advanced/), [Gantt with resource utilisation](https://bryntum.com/products/gantt/examples/resourceutilization/), [scheduler with a large set](https://bryntum.com/products/schedulerpro/examples/bigdataset/), [DHTMLX resource histogram](https://docs.dhtmlx.com/gantt/samples/11_resources/09_resource_histogram.html).

**Anatomy [V]**
- Left: tree table (number, name, cost, start, people). Right: bars on a two-level time header (week over day), weekends shaded, project start and today as lines.
- Bar kinds: summary with end hooks, task with progress, milestone as a diamond, names inside or left of the bar.
- Links as right-angled lines with an arrow. Hover shows round ends to pull a new link from, a progress handle, and a tooltip with start, end, duration and percent.
- Below, on the **same time axis**: hours per person per day, double click to edit, over-booked days in red with "12/8" [V, DHTMLX].

**What it proves**
- **Two components, one row.** Table and chart must agree on height to the pixel while both are virtual, when a branch closes and when text wraps.
- **Lines between things that are not in the DOM.** A link must be visible when both of its tasks are scrolled away.
- **Consequences.** Moving one task moves others. Show the ghost of all moved bars and the new end date *before* release, then one undo.
- **Calendar time as a scale:** working hours, holidays, summer time, zoom from hours to quarters with a header that changes its two levels.
- **Three panes, one axis:** scroll sideways in one moves all three.

**Why not the media timeline?** Section 2: calculated versus placed, tree rows versus tracks, calendar versus seconds. It also carries the light, text-heavy look, while the media page is dark.

**Data:** 600 tasks in 5 levels, 700 links, 30 people, 18 months. Stress: 10,000 tasks (Bryntum's demo offers 10,000 events [V]).
**Keys [A]:** arrows in the tree table; `Tab` to the bar; arrows move by one unit, `Shift`+arrows change the length, `Alt`+arrows indent; `Link to...` in the menu. Bryntum claims links can be added by keyboard [V, claim in its own blog, <https://bryntum.com/blog/a-react-gantt-benchmark-for-scheduling-correctness/>].
**States:** critical path, late against the baseline, no date yet, link that would make a loop, fixed date that conflicts, person away, zoomed out until bars are 2 px, people with 30 bars on one day.
**New:** `GanttChart`, `TimeHeader`, `ScheduleBar`, `Milestone`, `DependencyLine`, `BaselineBar`, `WorkloadGrid`, `CapacityBar`, `ZoomLevelControl`; core `time-axis`, `schedule` (forward pass with working calendar).
**Reviewer:** bar edges sit exactly on day lines at every zoom; closing a branch moves both sides in the same frame; name stays visible when the bar starts off-screen; right-to-left mirrors the table and **not** time [A].

### 5.6 Media timeline with curves (10)

**Looked at:** [Final Cut Pro window](https://support.apple.com/guide/final-cut-pro/ver92bd100a/mac), [audio lanes](https://support.apple.com/guide/final-cut-pro/verb71cb913/mac), [keyframes](https://support.apple.com/guide/final-cut-pro/ver8e3f20ea/mac), [Logic Pro main window](https://support.apple.com/guide/logicpro/main-window-tracks-and-various-editors-lgcpe8314fe2/mac), [Blender Graph Editor](https://docs.blender.org/manual/en/latest/editors/graph_editor/introduction.html), [Dope Sheet](https://docs.blender.org/manual/en/latest/editors/dope_sheet/introduction.html), [AudioMass](https://audiomass.co/), [openDAW](https://opendaw.studio/).

`mac-apps.md` 4.1 specifies this page (anatomy, keys, data, states). Agreed in full. Additions:

- **Two timelines at two zooms.** Logic shows bars 17 to 81 above and 17 to 43 below, with the same playhead at another x position [V]. So the axis belongs to a *view*, not to the document, and `ChartSync` is not enough: time is shared, range is not.
- **Curve lane = model E.** One lane can open as a curve: points, tangents, own vertical zoom. Final Cut Pro shows the easing type as the **shape** of the point (diamond, circle, square, halves) [V]. Blender does the same with fewer shapes [V]. Good example of meaning without colour. This makes a separate animation page unnecessary, and the same `CurveEditor` serves easing and tone curves.
- **Colour is information the user owns.** Final Cut uses purple titles, blue video, teal effects, orange voice, green music [V]; Logic a gradient across tracks [V]. 8 categorical colours, each with readable text, waveform and selected state, in both designs.
- **Selection of time is not selection of clips.** AudioMass shows start, end and duration of a range as editable numbers [V]. Both kinds exist together.
- **Scope:** only mute, solo, volume, meter. No knobs, piano roll or plug-ins: openDAW shows about 30 knobs in one panel [V], and none would teach us anything about the library.

**New** (names from `mac-apps.md`): `Timeline`, `TrackHeader`, `Clip`, `Playhead`, `Waveform`, `LevelMeter`, `Fader`, `TransportBar`, `TimeDisplay`, `ZoomSlider`, `ChannelStrip`; from here: `CurveEditor`, `KeyframeMark`, `RangeReadout`.

---

## 6. Merged and skipped

| Candidate | Verdict | Evidence and reason |
|---|---|---|
| **Design canvas** | exists (15) | Figma: rail, left panel, canvas, right panel, **toolbar at the bottom** [V, <https://help.figma.com/hc/en-us/articles/15297425105303>]. Page 15 puts it at the top. Let `ToolPalette` take a `placement`, so both are possible |
| **Whiteboard** | merge into 15 | Excalidraw: the same plane, selection box, handles and undo, with less around it: 11 tools, nearly all with a key hint, style panel only when something is selected [V, <https://excalidraw.com/>]. New are only sticky notes, pen strokes (`perfect-freehand`, 2 kB) and arrows that hold on to a shape (from `graph`). Do it as `?mode=board` with floating panels: good test that the same parts work without `AppShell` |
| **Image editor** | merge into 15 | Photopea: tool options bar that changes with the tool, flyouts, layers with opacity and lock, history list [V, <https://www.photopea.com/>]. Take from it `ToolOptionsBar`, tool flyouts and `HistoryPanel`. Photo adjustments are in `mac-apps.md`. Brush, masks and filters are pixel work: skip |
| **Animation curves** | merge into 5.6 | Section 5.6 |
| **Seat or floor plan** | merge into 5.1 | Buyer side is model H with states per seat. Designer side is page 15: tools, layers, properties [V]. Worth taking: the **list of checks** at the side ("no duplicates", "all labelled") with a button that zooms to the problem [V]. Fits `ProblemsList` |
| **Notebook** | merge into 14 | Command and edit mode are documented: `Enter` in, `Escape` out, `Shift+Enter` runs, single letters only in command mode [V, <https://jupyter-notebook.readthedocs.io/en/stable/examples/Notebook/Notebook%20Basics.html>]. But the spreadsheet proves modes, 14 the editor, 12 the charts, and the proposed page 16 the streaming output. Add it as a file type in 14: `NotebookCell`, `CellOutput`. It is a good test of many small editors on one page. marimo also shows several columns of cells and charts in table headers [V, <https://docs.marimo.io/guides/editor_features/overview/>] |
| **Code editor** | exists (14) | Nothing to add |
| **3D and CAD** | skip | Panels are page 15 with one more number: position, rotation, scale as x, y, z [V, <https://threejs.org/editor/>]. The new part is the 3D view and its handles, drawn in WebGL and the same in every design. Take only `VectorField` (linked number fields with axis colours and a lock per axis, as in Blender [V, <https://docs.blender.org/manual/en/latest/interface/window_system/introduction.html>]) |
| **Piano roll, step sequencer, synth** | skip | One trade, no reusable part except perhaps a knob |

## 7. Missing from the inventory

Checked against `complex-pages.md` section 6. "2+" means it helps at least two pages, so build those first.

| Component | Used by | 2+ |
|---|---|---|
| core `time-axis`, `TimeHeader`, `Playhead` | 5.5, 5.6, `TraceWaterfall`, map time bar | yes |
| core `lattice` + `cell-range` | 5.2, 5.4, workload pane | yes |
| core `graph`, `Edge`, `Port` | 5.3, `ServiceMap`, whiteboard, dependency lines | yes |
| `CanvasControls` (zoom, fit, map toggle as one floating group) | 15, 5.1, 5.3 | yes |
| `FloatingPanel` over a surface, with scrim or solid ground from the design | 15 board mode, 5.1, 5.3, 5.6 | yes |
| `CurveEditor` | 5.6, easing and tone curves | yes |
| `ExpressionField` with coloured tokens | 5.2, 5.4, near to `QueryBar` | yes |
| `FieldPill`, `FieldWell` | 5.2, chart setup in 12 | yes |
| `ColorScaleLegend` | 5.1, 5.2, `Heatmap` in 12 | yes |
| `ToolOptionsBar`, `HistoryPanel`, `VectorField` | 15 | |
| `PivotGrid`, `CellBar`, `SmallMultiples` | 5.2; `CellBar` also in `DataGrid` | |
| `CellGrid`, `FormulaBar`, `NameBox`, `FillHandle`, `SheetTabs` | 5.4 | |
| `GanttChart`, `DependencyLine`, `WorkloadGrid` | 5.5 | |
| `Timeline`, `Clip`, `Waveform`, `LevelMeter`, `Fader`, `TransportBar` | 5.6 | |
| `GeoMap`, `MapPopup`, `ScaleBar`, `SeatMap`, `SnapSheet` | 5.1 | |
| `NotebookCell`, `CellOutput` | 14 | |

`BU` has no primitive for any of these. It supplies the parts inside them (menus, selects, number fields, popovers), which work under zoom (4.1).

## 8. Lessons for a library with two designs

1. **These pages take away the easy differences.** No cards, few buttons, no sidebar tiles. If the two designs still differ here, the token system is good. If not, it was only decoration.
2. **Canvas-drawn colours need resolved tokens.** CSS cannot reach a map, waveform or edge drawn on canvas. Provide one hook that reads the tokens and reports a theme change; do not let each component do it. *Corrected by review: do not register the tokens with `@property`, that breaks nested dark areas; resolve them through a hidden element with `color: var(--token)`.*
3. **One selection colour is not enough.** Needed: strong, inactive, range tint over unknown ground, outline for the active cell, and "related" (row and column headers, linked list row).
4. **A categorical set with roles.** For each of 8 colours: fill, text on fill, line, muted, selected. Used by clips, ports, tasks, layers and series.
5. **Meaning needs a shape as well.** Best examples: Final Cut's keyframe shapes, the check mark on seats. Bad example: ComfyUI's round ports that differ only in colour.
6. **Every direct manipulation has a number and a menu command.** Move, trim, connect, assign, link. This is what makes canvas pages usable with a keyboard and testable with Playwright.
7. **Outline as the accessible twin.** Layers for the canvas, list for the map, order of execution for the graph, tracks for the timeline, tree table for the plan. The spreadsheet and the pivot table are grids already.
8. **Two control sizes are needed on one screen:** small inside nodes, tracks and cells (20 to 24 px), regular in inspectors. Size must come from the container, not from a prop on every control.
9. **Popups need their own minimum width** (4.1).
10. **Playwright trap [T]:** `page.waitForFunction('text')` failed under the strict CSP and made a working page look broken. Poll with `page.evaluate(() => ...)`.

## 9. Build order

| Step | Build | Because |
|---|---|---|
| 1 | Workflow editor, directly after page 15 | Same engine; `ServiceMap` on page 13 becomes a small extra |
| 2 | Spreadsheet, then pivot explorer | `lattice` once; expression parser once |
| 3 | Project planner, then media timeline | `time-axis` first without a running clock, then with it |
| 4 | Map | Only small new parts by then |

Per page 1440 x 900 is the reference; at 390 px each page shows its outline (list, tree or form) with the surface as a second view [A].

## 10. Not checked

- WebKit, Firefox and VoiceOver: nothing here was tested in them.
- Google Sheets, Excel, Figma, Miro, Tableau and Onshape themselves: they need an account. Only public documents and images were used.
- Speed of DOM cells when both axes scroll fast. Prototype before `CellGrid` starts; the vertical-only test is in `complex-pages.md` 2.4.
- MapLibre text labels without a network: they need local glyph files.
- Keyboard use of the seats.io map: no document found.
- Whether the Blender and ComfyUI images are 2x. Their point sizes are therefore estimates.
- Base UI under zoom: only `Select`, `Slider` and the number scrub area, in Chrome. Not `Combobox`, submenus or drag inside a node.
- Phone layouts of all these tools.

Screenshots are not in the repo. Every image is behind the links above.
