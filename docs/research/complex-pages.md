# Showcase pages, and the components they need

Researched 2026-12-26. Labels: **[V]** verified in a primary source or with `npm view`. **[T]** tested in a throwaway prototype on this machine (Chrome 159 headless, Apple M5 Pro). **[A]** assumption or judgement.

> **Corrected on 2026-12-26 by the completeness review.** Owner decision 4 says pages are written **once** and components have one API. "Cu:" and "Cf:" below therefore describe how one component looks and arranges itself in each design, never separate page code or a second component name. The final page list and order are in `00-synthesis.md`; the pages found later are in `ui-survey/`.

Takes as given: `000-owner-decisions.md` (Base UI, web only, one library), and from `best-practices.md` one `ui` package with a CSS-free `core` entry plus one design package per look. Page layouts, budgets and prop sketches below are design proposals **[A]** unless marked otherwise.

---

## 1. Decisions

| Topic | Decision | Why |
|---|---|---|
| Table engine | `@tanstack/react-table` 9.3.8, **v9 API** | Headless, tree-shakeable, 9.4 kB gz for the core [T]. AG Grid Enterprise is commercial [V] |
| Virtualisation | `@tanstack/react-virtual` 3.15.4 | Consumers use it already; has `anchorTo: 'end'`, `followOnAppend`, `isRtl` [V] |
| Charts | **Own SVG components** on `d3-scale` + `d3-shape` + `d3-array`, always reduced to min/max per pixel column | 4 series x 100k points redraw in 5.5 ms per frame at 4x CPU throttle [T]. Tokens and `light-dark()` work directly. Clean under a strict CSP |
| ECharts, uPlot, Recharts, visx, Plot | Not used | Section 3.2 |
| Canvas | **Own engine**, Canvas 2D for shapes, SVG/DOM for selection, guides, rulers and text editing | tldraw may not be used in production without a licence key [V]. Konva draws shapes but gives no editor |
| Command palette | Base UI Autocomplete (`inline`) in a Dialog | `cmdk` depends on Radix [V] |
| Split panes | `react-resizable-panels` 4.28.1, wrapped | Keyboard support, px and % sizes, clean CSP [T] |
| Drag and drop (lists, boards, trees, files) | `@atlaskit/pragmatic-drag-and-drop` 4.0.2 + `-hitbox` 3.0.1 | 7.2 kB gz, clean CSP. `@dnd-kit/react` is 0.5.4, 38.8 kB, and injects `<style>` [T] |
| Drag with geometry (canvas, calendar, column resize, scrubbing) | One own `usePointerDrag` hook (pointer capture, threshold, Escape cancels) | Native drag cannot do live geometry |
| Dates | `date-fns` 4.4.0 + `@date-fns/tz` 1.5.0; `react-day-picker` 10.0.3 for pickers | DayPicker already depends on both; Base UI lists both as peers [V] |
| Code editor | CodeMirror 6, optional entry, **mounted in a shadow root** | In a shadow root it uses `adoptedStyleSheets`, so it passes strict CSP [T] |
| Static code highlighting | Shiki 4.8.2 at build time in the showcase | No runtime cost |
| Rich text | Tiptap 3.35.3 (`injectCSS: false`), optional entry, only for the mail composer | 130 kB gz [T]. No consumer needs it today |
| Shortcuts | Own command registry in `core` | One list feeds menus, palette, shortcut sheet and key handler |
| Demo data | Own seeded generator, no faker | Deterministic screenshots, 1M rows without objects |

---

## 2. Evidence

### 2.1 Versions and licences [V: `npm view`]

| Package | Version | Licence | | Package | Version | Licence |
|---|---|---|---|---|---|---|
| @tanstack/react-table | 9.3.8 | MIT | | tldraw | 5.7.0 | **proprietary** |
| @tanstack/react-virtual | 3.15.4 | MIT | | konva / react-konva | 10.14.0 / 19.3.2 | MIT |
| react-virtuoso | 4.18.27 | MIT | | pixi.js | 8.24.0 | MIT |
| d3-scale / d3-shape / d3-array | 4.0.3 / 3.2.1 / 3.2.5 | ISC | | @excalidraw/excalidraw | 0.18.1 | MIT |
| uplot | 1.6.32 | MIT | | @xyflow/react | 13.1.0 | MIT |
| recharts | 3.11.3 | MIT | | react-resizable-panels | 4.28.1 | MIT |
| echarts | 6.1.0 | Apache-2.0 | | @atlaskit/pragmatic-drag-and-drop | 4.0.2 | Apache-2.0 |
| @visx/* | 4.0.0 | MIT | | @dnd-kit/react (core) | 0.5.4 (6.3.1) | MIT |
| @observablehq/plot | 0.6.19 | ISC | | cmdk | 1.1.1 | MIT |
| ag-grid-community (enterprise) | 37.0.0 | MIT (Commercial) | | @tiptap/react | 3.35.3 | MIT |
| handsontable | 19.0.0 | own licence file | | lexical | 0.54.0 | MIT |
| date-fns / @date-fns/tz | 4.4.0 / 1.5.0 | MIT | | @codemirror/view / state | 6.44.5 / 6.7.6 | MIT |
| react-day-picker | 10.0.3 | MIT | | monaco-editor | 0.58.0 | MIT |
| @internationalized/date | 3.12.4 | Apache-2.0 | | shiki | 4.8.2 | MIT |
| dompurify | 3.5.2 | MPL-2.0 or Apache-2.0 | | temporal-polyfill | 1.0.9 | MIT |

- The last uPlot release is from 2025-03-14, although the repo is still active. `cmdk`: last release 2025-03.
- `@dnd-kit/core` 6.3.1 is from December 2024; development moved to `@dnd-kit/react`, still 0.x.
- CodeMirror moved from GitHub to `code.haverbeke.berlin`. The GitHub repo is archived; npm releases continue.

**tldraw licence** [V, <https://github.com/tldraw/tldraw/blob/main/LICENSE.md>, <https://tldraw.dev/community/license>]: default terms allow development only. Production needs a trial (100 days), commercial or hobby key. Hobby is non-commercial, discretionary and shows a watermark. Prices are not published. It also may not be passed on as a standalone product. Unusable for a library that other projects install.

### 2.2 Bundle size, minified + gzip, without React [T, esbuild]

| Import | kB | | Import | kB |
|---|---|---|---|---|
| react-table v9, core only / everything | 9.4 / 36.3 | | tldraw | 581 |
| react-virtual / virtuoso / virtua | 13.2 / 21.2 / 4.1 | | pixi (3 classes) | 156 |
| d3 scale + shape + array | 20.5 | | react-konva | 105 |
| visx shape + scale + axis | 27.4 | | xyflow | 84 |
| uPlot | 22.7 | | resizable-panels | 18.1 |
| lightweight-charts | 53.5 | | pragmatic + hitbox | 7.2 |
| recharts, line + bar | 131 | | @dnd-kit/react + sortable | 38.8 |
| echarts, line + bar / full | 197 / 375 | | cmdk | 23.8 |
| CodeMirror basicSetup + JS | 167 | | react-day-picker | 20.3 |
| Tiptap starter / Lexical rich | 130 / 121 | | dompurify | 13.3 |

### 2.3 Strict CSP: `style-src 'self'` [T]

One consumer enforces this. Each library was mounted on a page with that header, and dragged where relevant.

| Clean | Violates |
|---|---|
| resizable-panels, pragmatic, uPlot, Recharts, react-virtual, react-day-picker, react-konva, xyflow, Tiptap with `injectCSS: false`, CodeMirror **in a shadow root** | `@dnd-kit/react` (3 `<style>`), ECharts with its HTML tooltip (39 inline style attributes), CodeMirror in the normal document, Tiptap by default |

CodeMirror and dnd-kit also accept a nonce. ECharts with `renderMode: 'richText'` was not tested.

### 2.4 Rendering cost [T]

CPU throttled 4x. Main-thread ms per frame; 16.7 ms is the budget at 60 Hz. Raster and GPU time are not included. Safari was not measured.

**Shapes on an infinite canvas** (rounded rectangles, no text)

| Shapes | Panning at 100% | | | Zoomed out to fit all | | |
|---|---|---|---|---|---|---|
| | DOM, all mounted | SVG | Canvas 2D, culled | DOM | SVG | Canvas 2D |
| 1,000 | 1.0 | 1.0 | 0.6 | 1.1 | 1.5 | 1.4 |
| 5,000 | 1.9 | 1.9 | 0.6 | 2.0 | 4.1 | 4.4 |
| 10,000 | 2.8 | 2.5 | 0.6 | 2.4 | 7.0 | 9.0 |
| 20,000 | 5.5 | 5.3 | 0.9 | 6.0 | 16.4 | 19.9 |

- Mounting and unmounting DOM nodes while zooming is the worst option: 72 ms per frame at 20k. **A DOM layer keeps its nodes mounted** and hides them with `content-visibility` or nothing at all.
- All approaches hold up to about 5k shapes. So speed alone does not force Canvas 2D; see 3.4 for the real reasons.

**Line charts, full redraw every frame, 1000 px wide**

| Series x points | SVG raw | **SVG min/max** | Canvas min/max | uPlot |
|---|---|---|---|---|
| 4 x 2,000 | 4.2 | **3.7** | 0.7 | 2.4 |
| 4 x 20,000 | 29.1 | **4.4** | 1.6 | 6.1 |
| 4 x 100,000 | not run | **5.5** | 2.8 | 11.5 |

Reduction to min and max per pixel column makes cost depend on chart width, not on data size, and keeps every spike visible. That removes the reason for a chart library.

**Virtual list**, 100,000 rows, 24 px, 8 cells per row

| Scroll speed | Plain | `directDomUpdates` |
|---|---|---|
| 8 px/frame | 3.0 | 3.5 |
| 120 px/frame | 6.4 | 7.4 |
| 2,000 px/frame (fling) | 19.4 | 21.6 |

`directDomUpdates` gave no gain here, so leave it off. The fling exceeds the budget at 4x throttle: keep log rows to few DOM nodes.

**Filtering a columnar log store** (Node, no throttle, median of 7)

| Operation | 100k rows | 1M rows |
|---|---|---|
| Level + service filter to an index array | 0.3 ms | 0.8 ms |
| Case-insensitive substring | 4.4 ms | 49 ms |
| Regular expression | 2.6 ms | 29 ms |
| Histogram, 120 buckets x 4 levels | 0.2 ms | 1.8 ms |
| Sort by time | 6.1 ms | 84 ms |

So 100k rows need **no worker and no server**. Move text search to a worker only at 1M.

### 2.5 Browser facts that shape the pages

| Fact | Consequence |
|---|---|
| Max element height: Chrome 33,554,400 px, Safari 33,554,428 px; Firefox fails lower, around 17.9M or less. [V, <https://meyerweb.com/eric/thoughts/2025/08/07/infinite-pixels/>] | 24 px rows: 1M rows = 24M px works in Chromium and WebKit, not in Firefox. Cap at 1M; no scroll scaling needed |
| Chrome never gives a page these commands in a normal tab: new tab, new window, close tab, close window, incognito, restore tab, next/previous tab, quit. In an installed app window it reserves none. [V, Chromium `accelerator_table.cc`, `browser_command_controller.cc`] | `Cmd+N`, `Cmd+T`, `Cmd+W` cannot be the only way. Every such action needs a second key (section 4.4) |
| `getComputedStyle` returns a normal custom property as the text `light-dark(red,blue)`. If the property is registered with `syntax: '<color>'`, it returns the resolved `rgb()`, and it follows `color-scheme`. [T, Chrome] | **Do not register tokens for this.** A registered `light-dark()` token stays light inside a nested dark area, in Chromium and WebKit [T, review]. Read the colour from a hidden child with `color: var(--token)` instead; that works unregistered and follows the nested scheme. One hook in `core`: `useResolvedTokens()` |
| Trackpad pinch arrives as `wheel` with `ctrlKey` in Chromium; WebKit has its own `gesturestart/gesturechange`, not in any standard. [V for the event being WebKit-only, MDN; A for macOS behaviour] | The viewport hook handles both; test by hand in Safari |
| `Temporal` exists in Chrome 159 and Node 26 [T]; MDN calls it Baseline 2026, newly available [V] | Too new to require. Revisit in 2027 |
| INP is good at 200 ms or less [V, <https://web.dev/articles/inp>] | Our own budget is stricter, section 4.5 |
| Grid with rows missing from the DOM needs `aria-rowcount` and `aria-rowindex`; a tree needs `aria-level`, `aria-setsize`, `aria-posinset` [V, WAI-ARIA APG] | Built into `DataGrid` and `Tree`, never left to the page |

---

## 3. Technical choices in detail

### 3.1 Tables and lists

Three components, not one with forty props:

| Component | Use | Semantics |
|---|---|---|
| `Table` | Read-only or light tables, up to a few hundred rows | Native `<table>` |
| `DataGrid` | Sort, filter, resize, reorder, pin, select, edit, virtual rows and columns | `role="grid"`, CSS grid rows, one tab stop |
| `VirtualList` | Mail list, chat, logs, any single-column list | `listbox` or `log` |

TanStack Table v9 differs from v8 [V, <https://tanstack.com/table/latest/docs/framework/react/guide/migrating.md>]. Most examples and model memory show v8. The parts that matter:

```tsx
const features = tableFeatures({
  rowSortingFeature, columnSizingFeature, columnResizingFeature, columnPinningFeature, rowSelectionFeature,
  sortedRowModel: createSortedRowModel(),      // a row-model slot comes after its feature
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const table = useTable({ features, columns, data }, () => null);   // no table-wide re-render
// <table.Subscribe selector={(s) => ({ sorting: s.sorting })}>{...}</table.Subscribe>
```

Renames: `useReactTable` to `useTable`, `getState()` to `table.state`, `sortingFn` to `sortFn`, pinning `left/right` to `start/end` (good for RTL). Do not destructure row methods; they need `this`.

Rules:
- Column widths go into CSS variables on the grid root (`--col-name-size`). Resizing then changes one variable instead of rendering every cell.
- Fixed row height by default. Measured height only for logs with wrapping, and chat.
- Virtual columns only above about 30 columns.
- **Focus must survive virtualisation.** Keep the active row mounted through `rangeExtractor`, or move focus to the grid root and use `aria-activedescendant`. This is the most common defect in virtual grids.
- Selection is `{ mode: 'include' | 'exclude', ids: Set }`, so "select all 100,000" is one flag.

### 3.2 Charts

| Option | Verdict |
|---|---|
| **Own SVG on d3** | **Chosen.** Colours are CSS, text is real text, hover parts are React and Base UI. The same tooltip, legend and focus style as the rest of the design |
| ECharts | Most chart types, and Kumo uses it. But 197 kB, own text and tooltip rendering, theme through JS objects, CSP violations. Two designs would share one ECharts look |
| uPlot | Very fast and small. Canvas text, colours resolved in JS, no accessibility information in its README, no animation, no label collision handling [V]. Slower than our reduced SVG in the test |
| Recharts | 131 kB, no data reduction, less control over marks |
| visx | A thin layer over the same d3 modules; the last release is from June 2026. It adds 7 kB and a dependency without saving much |

Structure: `ChartFrame` owns size, scales, axes, grid, crosshair, tooltip, brush, legend, loading/empty/error and the data-table fallback. Marks (`Line`, `Area`, `Bars`, `Heat`) only draw. If one screen ever needs more, a canvas mark is about 5x cheaper and fits inside the same frame.

Rules:
- Reduce with min/max per pixel column in `core`: pure function, `Float64Array` in, unit tested. Never average silently.
- Missing data is a gap, never zero. Incomplete last bucket is dashed.
- One y axis. At most 6 series, then "Other". No pie, donut or gauge (owner rule in `consumers.md`).
- Crosshair is shared between charts through a `ChartSync` provider. It updates outside React state (ref + transform).
- Keyboard: the plot is focusable, arrow keys move the crosshair, a live region reads the point. "View as table" is always there.
- Streaming: append to a ring buffer; draw at most once per animation frame; stop when the tab or the chart is not visible.

### 3.3 Drag and drop

Pragmatic drag and drop uses native HTML drag. On a Mac that gives the real system drag image and works with files from Finder. It has no keyboard drag by design. Atlassian's guidance [V, <https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines/>]: offer the same outcomes in a visible menu, announce the result with old and new position, return focus to the trigger, do not build arrow-key dragging.

So every draggable thing in the library has a **Move** submenu (up, down, to list..., to position...). `core` exports `useReorder`, which returns both the drag bindings and these menu actions. A component cannot get one without the other.

### 3.4 Canvas

**Why not a library:** tldraw by licence. Konva, Pixi and Fabric solve drawing and hit testing, which is the smaller part. Selection, handles, snapping, history, text, layers, inspector and keyboard are the actual work, and they must look like the design. Excalidraw is a finished app with its own look. xyflow is good for node graphs, but is not a drawing tool.

**Layers, bottom to top**

| Layer | Technology | Contains |
|---|---|---|
| Grid, artboard shadow | Canvas 2D | Dot or pixel grid by zoom level |
| Scene | Canvas 2D, redrawn on change only | Shapes, images, text |
| Nodes (optional) | DOM in one transformed element, always mounted | React content for flow graphs and whiteboards |
| Overlay | SVG in screen pixels | Selection box, handles, guides, distances, marquee, remote cursors |
| Text editing | One positioned `contenteditable="plaintext-only"` | The text being edited |
| Chrome | Design components | Toolbar, layers, inspector, zoom menu, rulers |

Reasons for Canvas 2D in the scene, given that DOM is fast enough at 5k: sharp at every zoom without re-raster delay [A], one node to screenshot, the same code exports PNG, and no DOM size growth. The overlay stays SVG, so handles keep constant size, use tokens and can be found in tests.

**Core model** (no React, no CSS, unit tested)

```ts
type Id = string;
type Node = { id: Id; type: 'frame'|'group'|'rect'|'ellipse'|'line'|'path'|'text'|'image';
  parentId: Id | null; order: string /* fractional index */; name: string;
  x: number; y: number; w: number; h: number; rotation: number;   // relative to parent
  opacity: number; visible: boolean; locked: boolean; style: NodeStyle };
type Camera = { x: number; y: number; z: number };                // z from 0.02 to 256

screenToWorld(p, cam): Point;  zoomAt(cam, screenPoint, factor): Camera;  fitBounds(bounds, viewport, padding): Camera;
hitTest(scene, p, { deep, tolerance }): Id | null;                // front to back, tolerance in screen px
snap(moving: Rect, targets: Rect[], threshold): { dx, dy, guides: Guide[] };
resize(rects, handle, delta, { fromCenter, keepRatio, rotation }): Rect[];
```

- **Store:** plain external store with `useSyncExternalStore`. Camera and hover do not go through React state while a gesture runs.
- **History:** patches grouped in transactions. One drag is one undo step; typing groups by pause; selection is restored with undo. Arrow-key nudges within 500 ms merge.
- **Hit test:** a linear scan is enough. Filtering 1M rows by two fields took 0.8 ms [T]; 10k rectangles need no spatial index.
- **Snapping:** threshold 6 screen px divided by zoom. Targets are the edges and centres of visible siblings and the parent; next equal spacing; next pixel grid. Holding `Ctrl` turns it off [A for the key].
- **Gestures:** wheel pans; `Ctrl`+wheel and WebKit gesture events zoom around the pointer; space+drag and middle button pan. Register `wheel` with `{ passive: false }` and set `overscroll-behavior: none` and `touch-action: none`.
- **Accessibility:** the canvas has a name and a description. The **Layers tree is the accessible version of the scene**: everything that can be selected on the canvas can be selected, renamed, reordered, hidden and locked there, and the inspector edits geometry by number. Selection changes go to the polite live region.

### 3.5 Command registry

```ts
defineCommand({ id: 'mail.reply', title: 'Reply', group: 'Message', icon, keys: ['mod+r'], altKeys: ['r'],
  when: (ctx) => ctx.selection.length === 1, run: (ctx) => ... });
```

- Menus, context menu, toolbar buttons, palette and the shortcut sheet all take a `command` prop or id. Label, icon, disabled state and key hint then come from one place.
- Single-letter keys do not fire in a text field, and can be turned off (WCAG 2.1.4).
- Scopes: the innermost focused scope wins; dialogs block the outer scopes.
- `core` warns in development about reserved keys and duplicates in one scope.

### 3.6 Dates

- Store instants as epoch milliseconds, all-day events as `yyyy-MM-dd` text. Never put an all-day event in a `Date` at midnight.
- Formatting goes through `Intl.DateTimeFormat` and `Intl.RelativeTimeFormat`, cached. `date-fns` only does arithmetic. First day of the week comes from the locale.
- Showcase pages use a fixed clock, `2026-03-29T09:41:00+02:00`: that week contains the European change to summer time, so a calendar bug is visible in every screenshot.

### 3.7 Untrusted HTML mail

Sanitise with DOMPurify, then show in `<iframe sandbox>` without `allow-scripts`. Remote images are off by default with a "Load images" banner. Note: a `srcdoc` frame inherits the CSP of the page [A, from the spec; not tested], so under `style-src 'self'` inline mail styles are removed. For the showcase, serve the mail fixtures as separate files with their own headers.

---

## 4. Rules for every page

### 4.1 URL parameters

All pages read the same parameters, so tests and people can reach any state:

`?state=ready|loading|empty|error|partial|stale` `&n=<rows>` `&seed=1` `&dir=ltr|rtl` `&locale=en|de|ar|ja` `&scheme=light|dark` `&text=normal|long` `&live=0|1` `&latency=<ms>`

Real page state (selected item, tab, filter, sort, time window) is also in the URL.

### 4.2 State matrix

| State | Rule |
|---|---|
| Loading | Skeleton with the final geometry, after 200 ms only. The frame (sidebar, toolbar) never becomes a skeleton |
| Empty | Two versions: "nothing yet" with an action, and "no results" with "Clear filters" |
| Error | Inside the panel that failed, with cause and "Retry". The rest keeps working |
| Partial / stale | Old data stays, with a mark and its age |
| Offline | Banner; writes are queued or disabled, never lost |
| Overflow | Middle truncation for file names and ids, end truncation for titles, tooltip only when text is cut |
| Long text | German labels, a 300-character title, a 60-character word without spaces |
| Extreme values | 0, negative, 1,234,567,890, empty name, emoji, one item, 99+ badge |
| RTL | Logical CSS properties; sidebar and chevrons mirror; charts, code, media controls and canvas do not |
| No permission / read-only | Control is disabled but focusable, with the reason in a tooltip |
| Zoom 200%, 390 px wide, touch | Reflow without sideways page scroll; targets of 44 px |
| Reduced motion, more contrast, forced colours | Honoured |

### 4.3 What a reviewer checks on every page

1. Baselines, optical alignment and equal gaps; nothing off the spacing scale.
2. Every hover, pressed, focus-visible, disabled and selected state exists; selection looks different in an inactive window (Cupertino).
3. Whole flow without a mouse; focus is always visible and comes back after a dialog closes.
4. Nothing moves when data arrives, on hover, or when a scrollbar appears.
5. Text can be selected where it is content, not in controls.
6. Light and dark are both designed, and both pass 4.5:1.
7. Scrolling, resizing and typing stay smooth with the maximum data.
8. The words are specific: real names, plausible numbers, no "Lorem ipsum", no "Item 1".

### 4.4 Keyboard

`Mod` is Command on a Mac, else Ctrl. Global on all app pages:

| Key | Action |
|---|---|
| `Mod+K` | Command palette |
| `Mod+/` or `?` | Shortcut sheet |
| `Mod+F`, `/` | Search in the page's main list |
| `F6` / `Shift+F6` | Next / previous area |
| `Mod+,` | Settings |
| `Mod+Z`, `Shift+Mod+Z` | Undo, redo |
| `Escape` | Close the top layer, then clear selection. One step per press |

Replacements for reserved keys: new = `C` or `Alt+N`; close tab in the page = `Alt+W`; new tab in the page = `Alt+T`. In an installed app window the native keys work too. `Alt` with a letter types a character on a Mac, so match `event.code`, not `event.key`.

### 4.5 Performance budgets [A]

Measured by Playwright in Chromium with 4x CPU throttle.

| Measure | Budget |
|---|---|
| Main thread per frame while scrolling, panning, resizing | median 8 ms, p95 16 ms |
| Key press or click to next paint | p95 100 ms |
| Filter over 100k rows to next paint | 150 ms |
| DOM nodes on a page | under 3,000, independent of the data size |
| Page JS beyond the shared part, gzip | articles 0-10 kB, apps 60, dashboards 80, canvas 60, editor 200 |
| Heap after 10 minutes of streaming | growth under 10% |
| Layout shift | 0 |

The three frame-rate cases also get a manual check on a real trackpad in Safari.

---

## 5. The pages

Each page is written once and rendered in every design. "Cu" is Cupertino, "Cf" is the Cloudflare-like design; where they differ, the difference is an option of the shell or composite component. The common states from 4.2 always apply; only special ones are listed.

### 01 Blog article

- **Layout:** Cu: reader window, unified toolbar, 680 px text column. Cf: site header, article with contents list at the right, footer.
- **Components:** `Prose`, `Heading` anchors, `TableOfContents`, `Figure`, `CodeBlock`, `Callout`, `Blockquote`, `Footnote`, `Table`, `Avatar`, `Byline`, `ShareMenu`, `ReadingProgress`, `Pager`.
- **Data:** 1 article, 2,500 words, 4 images, 3 code blocks, 1 wide table, 6 footnotes.
- **Keys:** `J`/`K` next/previous heading.
- **States:** no cover image, very long title, code line of 200 characters, Arabic article with English code in it, print.
- **Reviewer:** 60-75 characters per line, vertical rhythm, table scrolls inside its box, headings are links with visible focus, readable without JS.

### 02 Blog index

- **Layout:** featured post, filter row, grid of cards, paging.
- **Components:** `Card`, `MediaCard`, `Tag`, `FilterChips`, `SearchField`, `Pagination`, `Skeleton`, `EmptyState`, `Image` with ratio and fallback.
- **Data:** 48 posts, 9 per page.
- **Keys:** only native links and fields; the whole card is a target but holds one real link.
- **States:** broken image, titles of 1 and 4 lines next to each other, no results.
- **Reviewer:** cards align per row (subgrid), no nested links, filter is in the URL, images do not shift.

### 03 Marketing and pricing

- **Layout:** hero, logo row, feature sections, price table, comparison matrix, questions, call to action, footer.
- **Components:** `Section`, `Hero`, `FeatureGrid`, `SegmentedControl` (month/year), `PlanCard`, `ComparisonTable` with sticky head, `Accordion`, `LogoCloud`, `SiteHeader` with `NavigationMenu`, `Footer`.
- **Data:** 3-4 plans, 30 rows in 5 groups.
- **States:** long currency (`CHF 1.234,50`), highlighted plan, plan not available, matrix at 390 px.
- **Reviewer:** price does not jump when the period changes (tabular numbers, stable width), sticky head works, the primary action is clear in one second.

### 04 Sign in

- **Layout:** Cu: small window with a centred panel. Cf: card on a dotted ground. Steps: email, password or passkey, code, forgotten password, sign up.
- **Components:** `Form`, `Field`, `TextField`, `PasswordField`, `OtpField`, `Checkbox`, `Button` with loading, `Banner`, `Divider`, `StepTransition`, `StrengthMeter`.
- **Keys:** Enter submits, paste fills all six code digits.
- **States:** wrong password, blocked with countdown, network error, caps lock on, autofill in both themes, expired code.
- **Reviewer:** correct `autocomplete` values incl. `one-time-code` and `webauthn`, errors are announced and focus goes to the first, autofill does not turn yellow, button keeps its width, no account enumeration in texts.

### 05 Documentation

- **Layout:** top bar with search and version, nav tree at the left, article, contents at the right.
- **Components:** `NavTree`, `Breadcrumbs`, `CodeTabs`, `CodeBlock` (copy, line marks, diff), `PropsTable`, `Callout`, `Steps`, `Kbd`, `CommandPalette` as search, `VersionSelect`, `Pager`, `CopyButton`, `Feedback`.
- **Data:** 180 pages in 4 levels, 40 props, search index of 2,000 entries.
- **Keys:** `Mod+K` search; arrows in the tree.
- **States:** no search result with suggestions, 404, old-version banner.
- **Reviewer:** search answers under 50 ms and marks matches, tree opens at the current page and keeps its scroll position, contents list follows the reading position without flicker.

### 06 Settings

- **Layout:** Cu: System Settings anatomy: searchable sidebar with icon tiles, grouped form boxes, push navigation into detail. Cf: sidebar, page header, stacked cards, danger zone.
- **Components:** `SettingsShell`, `FormSection`, `FormRow`, `Switch`, `Select`/`PopUpButton`, `RadioCards`, `Slider`, `Stepper`, `NumberField`, `ColorField`, `ShortcutRecorder`, `FileField`, `TagInput`, `SaveBar`, `ConfirmDialog`, `InlineCopy`, `SecretField`.
- **Data:** 14 panels, 90 settings, 6 sessions.
- **Keys:** `Mod+F` search settings, `Mod+S` save.
- **States:** unsaved changes with leave guard, locked by administrator, saved, partial failure of one row, search that jumps to and marks a row.
- **Reviewer:** right edges of controls line up, instant and save-button settings are not mixed on one page, label click works, destructive action asks for the name.

### 07 Contacts (create, read, update, delete)

- **Layout:** Cu: three columns: groups, list with letter headings, card. Cf: table with filter bar, side panel for detail.
- **Components:** `DataGrid`, `FilterBar`, `SavedViews`, `Inspector`/`SidePanel`, `Avatar`, `Form` with `FieldArray`, `Combobox` with chips, `PhoneField`, `BulkActionBar`, `ImportWizard` (`Stepper`, `FileDrop`, mapping table), `ConfirmDialog`, `Toast` with undo.
- **Data:** 5,000 contacts, 24 columns, CSV with 300 rows and 11 errors.
- **Keys:** `C` new, `E` edit, `Backspace` delete, arrows, `Shift`+arrows, `Mod+A`, type to find in the Cu list.
- **States:** duplicate found, edit conflict, name in Arabic or 80 characters, delete of 1 and of 5,000, form errors in a hidden tab.
- **Reviewer:** delete can be undone, focus goes to the next row after a delete, selection survives sort and filter, "all on page" and "all 5,000" are clearly different.

### 08 File browser

- **Layout:** Cu: Finder: toolbar with back/forward and view switch, sidebar, icon/list/column/gallery view, path bar, status bar, preview pane. Cf: object storage browser with breadcrumbs and prefix folders.
- **Components:** `SourceList`, `IconGrid` (2D selection, marquee), `TreeGrid`, `ColumnBrowser`, `Gallery`, `PathBar`, `StatusBar`, `QuickLook`, `ContextMenu`, `InlineRename`, `FileIcon`, `FileDrop`, `UploadQueue`, `Tabs`, `InfoPanel`, `SortMenu`.
- **Data:** 25,000 entries, one folder with 10,000, 12 levels deep, upload of 200 files.
- **Keys** [V, <https://support.apple.com/en-us/102650>]: `Cmd+1..4` view, `Space`/`Cmd+Y` Quick Look, `Cmd+Up` parent, `Cmd+Down` open, left/right close/open folder in the list, `Cmd+[`/`]` back/forward, `Cmd+I` info, `Cmd+D` duplicate, `Shift+Cmd+N` new folder (reserved in Chrome: also `Alt+Shift+N`), `Cmd+Delete` trash, `Option+Cmd+P` path bar, `Option+Cmd+S` sidebar, `Cmd+/` status bar. This last one replaces the global shortcut sheet key here; `?` stays. `Return` renames in Cu and opens in Cf.
- **States:** folder without permission, upload with one failure, name clash dialog, two names that differ only at the end, file not downloaded.
- **Reviewer:** middle truncation keeps the extension, rename selects the name without the extension, marquee scrolls at the edges, dropping on a folder opens it after a delay, selection is the same in all four views, folder sizes load later without moving rows.

### 09 Board and issue tracker

- **Layout:** toolbar (view, group, filter), columns with sticky heads, detail in a side panel; list view on the same data.
- **Components:** `Board`, `BoardColumn`, `BoardCard`, `Reorder`, `WipLimit`, `AssigneePicker`, `LabelPicker`, `PriorityIcon`, `DueDate`, `ActivityFeed`, `CommentComposer`, `GroupedList`, `FilterBuilder`, `AvatarStack`.
- **Data:** 6 columns, 1,200 cards, 400 in one column; virtual per column.
- **Keys:** arrows between cards and columns, `Enter` open, `Space` peek, `M` move menu, `A`, `L`, `P` assignee, label, priority, `X` select, `C` new.
- **States:** collapsed column, limit exceeded, empty column still accepts a drop, move refused by the server and rolled back, someone else moved the card.
- **Reviewer:** drop position is exact and the gap does not flicker, both directions auto-scroll, moving several cards shows a count, the Move menu does all a mouse can do and is announced.

### 10 Calendar

- **Layout:** mini month and calendar list, day/week/month/year, all-day row, now line, event popover, inspector.
- **Components:** `CalendarGrid` (time), `MonthGrid`, `YearGrid`, `MiniMonth`, `EventChip`, `EventPopover`, `DateField`, `TimeField`, `DateRangePicker`, `RecurrenceEditor`, `TimezoneSelect`, `CalendarList`.
- **Data:** 1,500 events a year, 30 in one day, 9 overlapping, multi-day events, series.
- **Keys** [V, <https://support.apple.com/guide/calendar/keyboard-shortcuts-ical002/mac>]: `Cmd+1..4` views, `Cmd+Left/Right` previous/next, `Cmd+T` today (reserved: `T`), `Ctrl+Option+Up/Down` move 15 minutes, `Ctrl+Option+Left/Right` move a day, `Cmd+E` edit, `Cmd+I` info, `Tab` next event.
- **States:** day with 23 or 25 hours, event across midnight, second time zone, declined and tentative, "3 more", week starting on Sunday, Monday and Saturday.
- **Reviewer:** overlaps use the free width, dragging snaps to 15 minutes and shows the time, a one-hour event stays one hour over the clock change, editing a series asks "this, following or all", now line is right after the laptop wakes.

### 11 Mail

- **Layout:** Cu: Mail anatomy: sidebar, message list, conversation, unified toolbar. Cf: same three panes in web language. Composer is a separate window in Cu and docked in Cf.
- **Components:** `ThreePane`, `SourceList` with counts, `MessageList` (`VirtualList`), `MessageRow`, `ThreadView`, `MessageCard`, `HtmlFrame`, `AttachmentStrip`, `Composer` (`RichTextField`, `RecipientField`, `FloatingWindow`), `SearchField` with tokens, `SwipeActions`, `Banner`, `UndoToast`.
- **Data:** 40 mailboxes, 50,000 messages, thread of 60, message of 2 MB HTML, 25 attachments.
- **Keys** [V, <https://support.apple.com/guide/mail/keyboard-shortcuts-mlhlb94f262b/mac>]: `Cmd+R` reply, `Shift+Cmd+R` reply all, `Shift+Cmd+F` forward, `Shift+Cmd+D` send, `Shift+Cmd+U` read/unread, `Ctrl+Cmd+A` archive, `Shift+Cmd+J` junk, `Cmd+L` filter, `Ctrl+Cmd+S` sidebar, `Shift+Cmd+A` attach. New is `Cmd+N` (reserved: `C`). Cf also has `J`, `K`, `E`, `R`, `#`.
- **States:** offline with outbox, send failed, sending with undo, several messages selected, remote images blocked, dark mode with a white newsletter, new mail while the list is scrolled, right-to-left mail inside a left-to-right app.
- **Reviewer:** new mail does not move what I am reading, archive selects the next message, unread is not shown by colour alone, list rows keep a fixed height with 1 and 3 lines of preview, pane widths are remembered, moving fast with the arrows does not load every message on the way.

### 12 Analytics dashboard

- **Layout:** header with time range and filters, metric strip, main chart, two rows of panels, table.
- **Components:** `PageHeader`, `TimeRangePicker`, `MetricStrip`, `Metric` with `Sparkline` and `Delta`, `TimeSeriesChart`, `BarList`, `StackedBars`, `Heatmap`, `Funnel`, `RetentionGrid`, `ChartLegend`, `Panel`, `PanelMenu`, `FilterBar`, `DataGrid`, `ExportMenu`, `PanelGrid` (drag and resize), `CompareToggle`.
- **Data:** 12 panels, 90 days by hour (2,160 points x 6 series), 500 table rows.
- **Keys:** arrows on a chart, `Shift`+arrows select a range, `D`/`W`/`M` range.
- **States:** panel fails alone, previous period missing, value 0 to 1,000,000 in one series, incomplete today, all zero, one point.
- **Reviewer:** axis steps are round and units fit, "good" and "bad" direction of a delta depends on the metric, crosshair is the same in all panels, colours stay with a series when it is filtered, drag on a chart zooms and Back returns, export equals what is visible.

### 13 Observability: logs, metrics, traces

- **Layout:** query bar, time window with live switch, histogram, facet sidebar, log table, detail panel; tabs Metrics and Traces.
- **Components:** `QueryBar` (tokens, suggestions, error position), `TimeWindow`, `LiveToggle`, `Histogram` with brush, `FacetList`, `LogView`, `LogRow`, `LevelBadge`, `JsonTree`, `KeyValueList`, `ColumnPicker`, `TraceWaterfall`, `ServiceMap`, `StatusGrid`, `StreamChart`, `NewRowsPill`, `StatusBar`.
- **Data:** 100k rows at start, 1M as the stress setting, 500 rows/s live, 40 services, 24 streaming charts, trace with 2,000 spans.
- **Store:** columns in typed arrays (`ts: Float64Array`, `level: Uint8Array`, `service: Uint8Array`, `message: string[]`), a `Uint32Array` with matching indexes, ring buffer with a fixed cap. Rows are objects only while visible.
- **Live mode:** `anchorTo: 'end'` + `followOnAppend`. Scrolling up stops following and shows "1,240 new rows". Add rows in batches once per frame. **While not following, do not evict rows**, or the reader's place moves; stop at the cap and say so.
- **Keys:** `J`/`K` or arrows, `Enter` detail, `F` follow, `Shift`+arrows select, `Mod+C` copies as text, `[`/`]` earlier/later window, `=`/`-` add/exclude the value.
- **States:** query syntax error, too many results, gap in the data, clock skew, a 40 kB log line, connection lost and catching up, wrapped lines.
- **Reviewer:** typing in the query stays fluid at 1M rows, counts in histogram, facets and table agree, time with milliseconds and time zone, selected text stays selected while streaming, link to one row works, browser stays under the heap budget after 10 minutes.

### 14 Code editor

- **Layout:** activity bar, sidebar, split editors with tabs, bottom panel, status bar.
- **Components:** `ActivityBar`, `Tree` with git marks, `EditorTabs`, `EditorGroup`, `CodeEditor`, `DiffView`, `Minimap` (optional), `SearchPanel`, `ProblemsList`, `TerminalView` (output only), `CommandPalette` with modes (`>` commands, `@` symbols, `:` line), `Breadcrumbs`, `StatusBar`, `SplitView` nested, `Notification`.
- **Data:** 3,000 files, file of 50,000 lines, 400 search hits, 120 problems.
- **Keys** [V, <https://code.visualstudio.com/docs/reference/default-keybindings>]: `Cmd+P` files, `Shift+Cmd+P` commands, `Cmd+B` sidebar, `Cmd+D` next match, `Shift+Cmd+F` search, `Shift+Cmd+O` symbol, `Ctrl+G` line, `Option+Up/Down` move line, `Shift+Cmd+K` delete line, `Cmd+/` comment. Close editor is `Alt+W`.
- **States:** unsaved file, deleted on disk, binary file, read-only, merge conflict, 40 open tabs, language without highlighting.
- **Reviewer:** Tab key can leave the editor (`Escape`, then `Tab`), layout and cursor return after reload, the 50,000-line file opens at once, sash can be moved with keys and double-click resets it, syntax colours pass contrast in both themes.
- Terminal emulation is out of scope: no consumer needs it.

### 15 Design canvas

- **Layout:** top toolbar, layers and pages at the left, canvas with rulers, inspector at the right, zoom menu.
- **Components:** `CanvasViewport`, `SelectionOverlay`, `SnapGuides`, `Marquee`, `Rulers`, `ToolBar`, `LayersPanel` (`Tree`), `Inspector`, `InspectorSection`, `ScrubField`, `ColorPicker`, `FillList`, `StrokeEditor`, `ShadowEditor`, `AlignBar`, `ConstraintBox`, `FontPicker`, `ZoomMenu`, `ContextMenu`, `RemoteCursors`, `Minimap`, `ExportPanel`.
- **Data:** 600 nodes in 8 frames as normal, 10,000 as the stress setting, 8 simulated cursors at 20 Hz.
- **Keys** [V from <https://nobledesktop.com/shortcuts/figma/mac>, not Figma's own list]: `V` `F` `R` `O` `L` `T` `P` `H` tools, `Space`+drag pan, `Shift+1` fit, `Shift+2` selection, `Cmd+0` 100%, `Cmd+D` or Option+drag duplicate, `Cmd+G` group, `Cmd+Delete` ungroup, `[`/`]` back/front, `Cmd+[`/`]` one step, `Enter` children, `Shift+Enter` parent, `Tab` next sibling, `Cmd+click` deep select, `Option+A/D/W/S/H/V` align, `Shift+Cmd+H` hide, `Shift+Cmd+L` lock, `1..9` opacity, `Cmd+\` hide panels. Arrows nudge by 1, `Shift` by 10 [V, <https://help.figma.com/hc/en-us/articles/4404575206295>].
- **States:** nothing selected, one, many with mixed values, locked, hidden, empty page, zoom 2% and 6400%, image missing, clipped content, text in edit mode, read-only viewer.
- **Reviewer:** zoom keeps the point under the pointer, handles stay the same size at each zoom, snapping also at 10% and 800%, group resize keeps proportions of rotated children, one drag is one undo, mixed values show "Mixed" and can be set, scrub field takes `100/3` and `+10`, layers and canvas never disagree, Escape cancels a running drag.

### Coverage

| Capability | First page that proves it | Hardest page |
|---|---|---|
| Typography | 01 | 05 |
| Forms and validation | 04 | 07 |
| Selection model | 07 | 08, 15 |
| Virtual rows | 07 | 13 |
| Drag and drop | 08 | 09, 15 |
| Split panes | 11 | 14 |
| Charts | 12 | 13 |
| Undo | 07 | 15 |
| Live updates | 11 | 13 |

---

## 6. Component inventory

**Layers.** `core` has hooks and pure logic without CSS. Every component has one name and one set of props in `ui`; every design styles it. A "Cu:" name in brackets is only the Mac word for it, not an export. "BU" is Base UI. The prop lists show what is special; all parts also take `className`, `ref` and native attributes. Rule: one component is one row, and its parts are written `Name.Part`.

### 6.1 `core`

| Entry | Exports |
|---|---|
| `core/selection` | `useSelection({ items, mode: 'none'\|'single'\|'multiple', behavior: 'replace'\|'toggle', value, onValueChange, getTextValue })` returns `getItemProps(id)`, `getContainerProps()`; click, Shift, Mod, arrows, type-ahead, 2D grids, marquee |
| `core/collection` | `useVirtualRows({ count, getKey, estimateSize, pinned, anchor, follow, direction })`, `useListState({ data, filter, sort })` |
| `core/table` | `useGrid({ columns, data, features, rowSelection, editing })` on TanStack v9; adds keyboard, ARIA, CSS-variable widths, persistence |
| `core/tree` | `useTree({ getChildren, expanded, onExpandedChange, selection, loadChildren })` returns a flat visible list with level, set size and position |
| `core/reorder` | `useReorder({ items, axis: 'x'\|'y'\|'grid', groups, onMove, canDrop })` returns drag bindings and `moveActions` |
| `core/pointer` | `usePointerDrag({ threshold, onStart, onMove, onEnd, onCancel })` |
| `core/split-view` | wrapper on resizable-panels: storage, collapse, reset |
| `core/command` | `defineCommand`, `CommandProvider`, `useCommand`, `useShortcutScope`, `formatKeys` |
| `core/history` | `createHistory({ apply, invert, mergeWindow })`, `transaction()` |
| `core/time` | `TimeRange` type, `parseRange('last 3h')`, `bucketFor(range, px)`, `layoutDayEvents(events)`, cached formatters |
| `core/format` | `formatNumber`, `formatBytes`, `formatDuration`, `formatDelta`, `middleTruncate` |
| `core/chart` | `useChartScales`, `reduceMinMax`, `niceTicks`, `stackSeries`, `ChartSync`, `RingBuffer` |
| `core/canvas` | model, camera, hit test, snapping, resize, `useViewport`, `createScene` |
| `core/a11y` | `LiveRegion`, `announce(text, 'polite'\|'assertive')`, `useAreaCycle` (F6), `useRovingFocus` |
| `core/log-store` | `createLogStore({ capacity, columns })`, `query()`, `histogram()`, `facets()` |

### 6.2 Primitives

| Component | Base | Key props | Pages |
|---|---|---|---|
| `Button`, `IconButton` | BU button | `variant`, `size`, `tone`, `icon`, `loading`, `command`; `IconButton` needs `label` | all |
| `ButtonGroup` | - | `attached`, `size` | 08, 15 |
| `SplitButton` | BU menu | `children`, `menu` | 11 |
| `Toggle`, `ToggleGroup`, `SegmentedControl` | BU toggle-group | `value`, `onValueChange`, `items` | 03, 08, 12 |
| `TextField`, `TextArea` | BU input | `size`, `invalid`, `prefix`, `suffix`, `clearable`, `autoGrow`, `maxRows` | 04, 06 |
| `SearchField` | BU input | `value`, `onValueChange`, `tokens`, `scopes`, `shortcut` | 02, 08, 11 |
| `PasswordField` (BU: preview), `SecretField`, `OtpField` | BU | `revealable`; `length`, `onComplete` | 04, 06 |
| `NumberField`, `Stepper`, `ScrubField` | BU number-field | `min`, `max`, `step`, `unit`, `mixed`, `expression`, `onScrub` | 06, 15 |
| `Checkbox`, `CheckboxGroup`, `RadioGroup`, `RadioCards`, `Switch` | BU | `checked`, `indeterminate`, `description` | 06, 07 |
| `Slider` | BU | `value`, `marks`, `range`, `format` | 06, 15 |
| `Select` (Cu: `PopUpButton`) | BU select | `items`, `value`, `groups`, `size` | 06 |
| `Combobox` | BU combobox | `items`, `multiple`, `creatable`, `loadItems`, `virtualized` | 07, 09 |
| `Field`, `Fieldset`, `Form`, `Label` | BU | `label`, `description`, `error`, `required`, `orientation` | 04, 06, 07 |
| `Badge`, `CountPill`, `Tag`, `StatusDot`, `LevelBadge` | - | `tone`, `icon`, `onRemove`, `max` | 07, 11, 13 |
| `Avatar`, `AvatarStack` | BU avatar | `name`, `src`, `status`, `max` | 01, 07, 09 |
| `Kbd` | - | `keys: string` | 05 |
| `Text`, `Heading`, `Link`, `Code`, `TruncatedText` | - | `variant`, `tone`, `truncate: 'end'\|'middle'`, `lines` | all |
| `Separator`, `ScrollArea`, `VisuallyHidden` | BU | `orientation`, `fade` | all |
| `Spinner`, `Progress`, `Meter`, `Skeleton` | BU | `value`, `max`, `label`, `shape`, `lines` | 04, 08 |
| `Image`, `FileIcon` | - | `ratio`, `fallback`; `name`, `kind`, `size` | 02, 08 |
| `Tooltip`, `Popover`, `PreviewCard` | BU | `content`, `side`, `delay` | all |
| `Menu`, `ContextMenu`, `Menubar` | BU | `commands` or parts: `Item`, `CheckboxItem`, `Submenu`, `Separator` | 08, 11, 14 |
| `Dialog`, `ConfirmDialog`, `Drawer` (Cu: `Sheet`, `Alert`) | BU | `open`, `size`; `tone`, `confirmText`, `requireTyping` | 07 |
| `Toast` | BU toast | `toast({ title, tone, action, undo })` | 07, 11 |
| `Tabs`, `Accordion`, `Disclosure` | BU | `items`, `value`, `closable`, `overflow: 'scroll'\|'menu'` | 03, 14 |
| `Toolbar` | BU toolbar | `Group`, `Button`, `Separator`, `overflow: 'menu'` | 08, 11, 15 |
| `Surface`, `Card` | - | `level`, `padding`, `interactive` | 02, 12 |

### 6.3 Composites

| Component | Key props | Pages |
|---|---|---|
| `CommandPalette` | `modes`, `commands`, `loadItems`, `recent`, `placeholder` | all apps |
| `ShortcutSheet` | reads the registry | all apps |
| `Prose` | `size`, `measure` | 01, 05 |
| `CodeBlock`, `CodeTabs`, `PropsTable` | `code`, `lang`, `highlightLines`, `diff`, `copy`, `wrap` | 01, 05 |
| `Callout`, `Banner` | `tone`, `title`, `action`, `onDismiss` | 01, 04, 11 |
| `TableOfContents`, `NavTree`, `Breadcrumbs`, `Pagination`, `Pager` | `items`, `activeId`, `maxItems` | 02, 05 |
| `EmptyState`, `ErrorState`, `StaleMark` | `icon`, `title`, `description`, `action`; `error`, `onRetry`; `updatedAt` | all |
| `AsyncBoundary` | `status`, `skeleton`, `empty`, `error`, `delay` | all |
| `FormSection`, `FormRow`, `SaveBar`, `FieldArray` | `title`, `footer`; `label`, `control`, `lockedReason`; `dirty`, `onSave`, `onReset` | 06, 07 |
| `TagInput`, `RecipientField` | `value`, `validate`, `suggest`, `paste` | 06, 11 |
| `DatePicker`, `DateRangePicker`, `DateField`, `TimeField`, `TimezoneSelect` | `value`, `min`, `max`, `presets`, `timeZone` | 10, 12 |
| `RecurrenceEditor` | `value: RRule`, `start` | 10 |
| `TimeRangePicker`, `TimeWindow` | `value: TimeRange`, `presets`, `live`, `onShift` | 12, 13 |
| `ColorField`, `ColorPicker` | `value`, `alpha`, `format`, `swatches`, `eyedropper` | 06, 15 |
| `ShortcutRecorder` | `value`, `conflicts` | 06 |
| `FileDrop`, `UploadQueue` | `accept`, `onFiles`; `items`, `onRetry`, `onCancel` | 07, 08 |
| `FilterBar`, `FilterChips`, `FilterBuilder`, `SavedViews` | `fields`, `value`, `onValueChange` | 02, 07, 09 |
| `QueryBar` | `value`, `grammar`, `suggest`, `error: { from, to, message }` | 13 |
| `BulkActionBar` | `count`, `total`, `onSelectAll`, `commands` | 07, 11 |
| `Steps`, `Wizard` | `steps`, `current`, `onStepChange` | 05, 07 |
| `InlineRename` | `value`, `onCommit`, `selectRange`, `validate` | 08, 15 |
| `InlineCopy`, `CopyButton` | `value`, `label` | 05, 06 |
| `ActivityFeed`, `CommentComposer` | `items`, `onSubmit`, `mentions` | 09 |
| `RichTextField` (optional entry) | `value`, `onValueChange`, `toolbar`, `placeholder` | 11 |
| `HtmlFrame` | `html`, `allowRemote`, `onLink` | 11 |
| `SiteHeader`, `Footer`, `Section`, `Hero`, `FeatureGrid`, `PlanCard`, `ComparisonTable`, `LogoCloud` (optional entry `marketing`) | content props | 03 |

### 6.4 App shell

| Component | Key props | Pages |
|---|---|---|
| `AppShell` (Cu: `Window`) | `sidebar`, `toolbar`, `inspector`, `statusBar`, `narrow: 'stack'\|'sheet'`; Cu also `active`, `trafficLights` | 06-15 |
| `Sidebar` (Cu: `SourceList`) | `items` or parts `Section`, `Item`; `badge`, `collapsible`, `onReorder` | 06-15 |
| `PageHeader` (Cf), `TitleToolbar` (Cu) | `title`, `subtitle`, `actions`, `tabs`, `breadcrumbs` | 06-15 |
| `SplitView` | `Pane { id, min, max, defaultSize, collapsible }`, `storageKey`, `orientation` | 11, 13, 14 |
| `Inspector`, `InspectorSection`, `PropertyRow` | `title`, `collapsible`, `mixed` | 07, 10, 15 |
| `SidePanel` | `open`, `width`, `onClose`, `url` | 07, 09, 13 |
| `StatusBar`, `PathBar`, `ActivityBar` | `start`, `end`, `items` | 08, 13, 14 |
| `EditorTabs` | `tabs`, `onClose`, `onReorder`, `dirty`, `preview` | 14 |
| `FloatingWindow` | `position`, `resizable`, `minimizable` | 11 |
| `PanelGrid`, `Panel` | `layout`, `onLayoutChange`, `editable`; `title`, `info`, `menu`, `status` | 12, 13 |

### 6.5 Data

| Component | Key props | Pages |
|---|---|---|
| `Table` | `Header`, `Row`, `Cell`; `density`, `stickyHeader`, `striped` | 01, 05, 12 |
| `DataGrid` | `columns`, `data`, `getRowId`, `sorting`, `selection`, `columnState`, `rowHeight`, `virtual`, `onCellEdit`, `rowCommands`, `renderDetail`, `status` | 07, 12, 13 |
| `TreeGrid` | `DataGrid` + `getChildren`, `expanded` | 08 |
| `ColumnPicker` | `columns`, `value`, `onReorder` | 07, 13 |
| `VirtualList` | `items`, `getKey`, `renderItem`, `itemHeight`, `groups`, `stickyGroups`, `anchor`, `follow` | 07, 11 |
| `MessageList`, `MessageRow`, `ThreadView` (optional entry `mail`) | `threads`, `selection`, `previewLines` | 11 |
| `GroupedList` | `groups`, `collapsed`, `renderHeader` | 09 |
| `Tree` | `items`, `getChildren`, `expanded`, `selection`, `renderItem`, `onMove`, `loadChildren` | 05, 08, 14, 15 |
| `IconGrid`, `ColumnBrowser`, `Gallery`, `QuickLook` | `items`, `iconSize`, `selection`, `onOpen`; `path`, `loadChildren` | 08 |
| `Board` | `columns`, `items`, `groupBy`, `renderCard`, `onMove`, `limit`, `collapsed` | 09 |
| `CalendarGrid`, `MonthGrid`, `YearGrid`, `MiniMonth` | `events`, `range`, `timeZone`, `weekStartsOn`, `onChange`, `onCreate`, `step` | 10 |
| `LogView` | `store`, `columns`, `follow`, `onFollowChange`, `wrap`, `highlight`, `selection` | 13, 14 |
| `FacetList` | `facets`, `value`, `counts`, `onInclude`, `onExclude` | 13 |
| `JsonTree`, `KeyValueList` | `value`, `defaultDepth`, `onFilter`; `items`, `copyable` | 07, 13 |
| `CodeEditor`, `DiffView` (optional entry `code-editor`) | `value`, `language`, `readOnly`, `diagnostics`, `onCursor`; `before`, `after`, `mode` | 14 |

### 6.6 Charts

| Component | Key props | Pages |
|---|---|---|
| `ChartFrame` | `height`, `xScale`, `yScale`, `syncId`, `status`, `label`, `description`, `tableFallback` | 12, 13 |
| `TimeSeriesChart` | `series: { id, label, color, points: { x: Float64Array, y: Float64Array } }[]`, `type: 'line'\|'area'\|'bar'`, `stacked`, `markers`, `thresholds`, `incompleteAfter`, `onRangeSelect` | 12, 13 |
| `StreamChart` | `buffer: RingBuffer`, `window`, `paused` | 13 |
| `Histogram` | `buckets`, `stackBy`, `brush`, `onBrushChange` | 13 |
| `BarChart`, `BarList` | `data`, `orientation`, `format`, `max` | 12 |
| `Sparkline` | `points`, `type`, `tone` | 12, tables |
| `Heatmap`, `RetentionGrid` | `cells`, `scale`, `xLabels`, `yLabels` | 12 |
| `Funnel` | `steps`, `compare` | 12 |
| `Metric`, `MetricStrip`, `Delta` | `label`, `value`, `format`, `delta`, `better: 'up'\|'down'`, `trend` | 12, 13 |
| `ChartLegend`, `ChartTooltip` | `items`, `hidden`, `onToggle`, `values` | 12, 13 |
| `TraceWaterfall` | `spans`, `selection`, `collapsed`, `range` | 13 |
| `StatusGrid` | `cells: { status, label }[]`, `onSelect` | 13 |
| `ServiceMap` | `nodes`, `edges`; DOM layer of `CanvasViewport` | 13 |

### 6.7 Canvas

| Component | Key props | Pages |
|---|---|---|
| `CanvasViewport` | `scene`, `camera`, `onCameraChange`, `tool`, `renderScene`, `children` (DOM layer), `minZoom`, `maxZoom` | 13, 15 |
| `SelectionOverlay`, `SnapGuides`, `Marquee`, `MeasureOverlay` | `bounds`, `rotation`, `handles`, `onResize`, `onRotate`; `guides` | 15 |
| `Rulers`, `CanvasGrid`, `CanvasMinimap` | `camera`, `selection`, `unit` | 15 |
| `ToolPalette` | `tools`, `value`, `onValueChange` | 15 |
| `LayersPanel` | `scene`, `selection`, `onMove`, `onRename` (on `Tree`) | 15 |
| `ZoomMenu` | `zoom`, `onZoom`, `presets` | 15 |
| `AlignBar`, `FillList`, `StrokeEditor`, `ShadowEditor`, `ConstraintBox`, `FontPicker` | `value`, `mixed`, `onValueChange` | 15 |
| `RemoteCursors` | `cursors: { id, name, color, x, y }[]` | 15 |

### 6.8 Not in Base UI, so our own work

Data grid, tree, tree grid, virtual list, icon grid with marquee, column browser, board, calendar grids, date and time fields, split panes (wrapped), palette shell, shortcut registry and sheet, shortcut recorder, colour picker, scrub field, file drop and queue, query bar, floating window, all charts, all canvas parts.

### 6.9 Optional entries

| Entry | Extra peers |
|---|---|
| `./table` | `@tanstack/react-table`, `@tanstack/react-virtual` |
| `./chart` | `d3-scale`, `d3-shape`, `d3-array` |
| `./date` | `react-day-picker`, `date-fns`, `@date-fns/tz` |
| `./split-view` | `react-resizable-panels` |
| `./board`, `./tree` | `@atlaskit/pragmatic-drag-and-drop`, `-hitbox` |
| `./canvas` | none |
| `./code-editor` | `codemirror`, `@codemirror/*` |
| `./rich-text` | `@tiptap/react`, `@tiptap/starter-kit` |
| `./mail`, `./marketing` | none |

### 6.10 No one-off styling

Pages may import components, `Stack`/`Grid`/`Inline` layout parts and tokens, nothing else. Enforce with a check: in `apps/showcase/src/pages/` no `.css` file, no check on the design id, no `style=` except CSS variables, no `className` with a non-layout class. A page that needs more has found a missing component or prop.

---

## 7. Demo data

- `fixtures/rng.ts`: a small seeded generator (mulberry32) and word lists in English, German, Arabic and Japanese. Same seed, same page, same screenshot.
- Data is made on demand by index where possible (`logAt(i)`), so 1M rows cost no download.
- `fixtures/server.ts`: an in-memory fake API with `latency`, `failRate` and live events. Pages use it like a real server, so loading, error and rollback are real code paths.
- No real companies, people or domains: use `example.com`, `.test` and invented names. No external images.

---

## 8. Tests per page

| Test | What |
|---|---|
| Screenshots | ready, loading, empty, error x light/dark x 1440 and 390 px; long text and RTL at 1440 px |
| Keyboard flow | One full task per page without a mouse (reply to a mail, move a card, align two shapes) |
| axe | Every state |
| Performance | Pages 07, 08, 11, 12, 13, 14, 15 against 4.5, with the numbers written to a file so a trend is visible |
| CSP | `style-src 'self'`; any violation fails |
| Pure logic | Property tests: `zoomAt` keeps the point fixed, `screenToWorld` inverts, `resize` round trips, undo of redo is identity, `reduceMinMax` keeps the extremes, day layout has no overlap, selection stays valid after deletes |

Playwright's mouse API has `wheel` but lists no pinch method [V, <https://playwright.dev/docs/api/class-mouse>]. Simulate Chromium pinch with a dispatched `WheelEvent` with `ctrlKey`. Check WebKit pinch by hand.

---

## 9. Build order

Pages pull components; no component without a page.

| Step | Pages | Adds | Done when |
|---|---|---|---|
| 1 | 01, 04 | Text, buttons, fields, form, feedback | Both designs clearly differ and pass 4.3 |
| 2 | 06 | Shell, sidebar, form rows, menus, palette, commands | Whole page works by keyboard |
| 3 | 11 | Split view, selection, virtual list, composer | 50,000 messages inside the budget |
| 4 | 07, 12 | Grid, dates, charts | 5,000 rows; 12 panels |
| 5 | 13 | Log store, live mode, traces | 1M rows; 10-minute stream |
| 6 | 15 | Canvas | 10,000 nodes |
| 7 | 02, 03, 05, 08, 09, 10, 14 | Breadth on top of finished parts | - |

Hard parts come early on purpose: mail, grid and canvas decide whether the token and state model is right. Cheap pages can wait.

An extra page, **agent chat with streaming text and generated panels**, is worth adding (specified in `ui-survey/productivity.md` 3.1): `consumers.md` shows chat in three projects, and the mail page covers only part of it (no streaming, no bottom-anchored list).

---

## 10. Not verified

- All measurements in WebKit. Chromium numbers come from a very fast Mac, throttled 4x; that is not the same as a slow machine.
- Canvas test used plain rectangles. Text, images, shadows and clipping cost more, so repeat it with the real scene at step 6.
- Pinch gestures in Safari on macOS.
- CSP inheritance of `srcdoc` mail frames.
- Pragmatic drag and drop 4 inside a virtual list with auto-scroll (the extra package was not tried).
- Figma key list comes from a third party; Figma's shortcut panel is the original.
- Focus handling of a virtual grid with VoiceOver. This needs a person.
- pnpm 12 waits 24 hours before it installs a new version (`best-practices.md`), so the newest patch versions above may resolve one lower.
