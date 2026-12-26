# Synthesis: what we build, what is still open, what can go wrong

2026-12-26. Result of a completeness review of all files in this folder, `ui-survey/` and `tools/native-reference`.
Order of authority: `000-owner-decisions.md`, then `macos-15.md` for everything Cupertino, then this file, then the rest.

Labels: **[R]** re-checked by this review (npm, GitHub, docs, pixels or a prototype). **[S]** taken from a source file, not repeated. **[A]** judgement.

## 1. Decided stack

| Topic | Decision | Status |
|---|---|---|
| Architecture | One component package `ui` + one design package per look (section 2) | Follows owner decision 4; core idea prototyped [R] |
| Behaviour | `@base-ui/react` 1.10.0 (MIT) | [R] |
| Component CSS | Plain CSS on slots, in cascade layers, scoped by `[data-design]` | [S] tested against Tailwind; scope and portals [R] |
| Tailwind 4 | Optional bridge file for the app's own markup, never inside components. No `cva` | [S] |
| Tokens | DTCG 2025.10 JSON, Terrazzo 2.11.0, own emitter with `light-dark()` | Spec current, Style Dictionary issue 1590 still open [R] |
| Tables, lists | `@tanstack/react-table` 9.3.8 (**v9 API**), `@tanstack/react-virtual` 3.15.4 | [R] versions |
| Charts | Own SVG marks on d3-scale 4.0.3, d3-shape 3.2.1, d3-array 3.2.5; min/max reduction per pixel column. No ECharts, no uPlot | [S] measured |
| Canvas, node graph | Own engine: Canvas 2D scene, DOM layer for nodes, SVG overlay. tldraw may not be used in production without a key [R] | [S] |
| Panes, dates, drag | `react-resizable-panels` 4.28.1; `date-fns` 4.4.0 + `react-day-picker` 10.0.3; `@atlaskit/pragmatic-drag-and-drop` 4.0.2 | [R] versions |
| Code, rich text | CodeMirror 6 in a shadow root; Tiptap 3.35.3 with `injectCSS: false`. Both optional entries | [S] |
| Icons | Lucide 1.96.0 (ISC) behind our own names for icons *inside* components; app icons are `ReactNode` | [R] licence |
| Fonts | Cupertino: `-apple-system` stack. Switchyard: Inter + Geist Mono (OFL) | [R] licences |
| Build | tsdown 0.23.12 (unbundled ESM, React Compiler) -> lightningcss 1.33.0 -> `publint --strict` last | [S] |
| Language, lint | TypeScript 7.1.2; oxlint 1.99.0 + oxfmt. `typescript-eslint` 8.77 stops at TS <6.1 [R] | |
| Repo tools | pnpm 12 workspace with catalog and `allowBuilds`; `pnpm change` / `pnpm version -r` | Commands exist [R]; release not run |
| Tests | Storybook 11.1.0 through Vitest 5.1.2 (Chromium + WebKit), Playwright 1.66.1 for pages, axe | [S] ran together |
| Distribution | shadcn registry in this private repo for public apps; GitHub Packages for private apps later. No git dependencies | Section 6 |

62 packages were checked with `npm view`: versions and licences match the files, except drag and drop, which `best-practices.md` had as 2.1.10 (fixed).

## 2. The architecture contract

This is the largest correction. `best-practices.md` and `complex-pages.md` planned one component package per design, with other prop names and pages written twice. That contradicts owner decision 4. Both are rewritten.

```
packages/ui                  all components, props, DOM, data-slot names, behaviour; no visual CSS
packages/ui/src/core         hooks and pure logic (selection, grid, tree, canvas, time axis, commands)
packages/design-cupertino    tokens, one CSS file per component, icons, motion, options
packages/design-switchyard   same shape
apps/showcase                pages written once; ?design=cupertino|switchyard
tools/native-reference       Mac measurements      tools/fidelity   scoring loop
```

```ts
// exported by packages/ui, implemented by every design package
export interface DesignDefinition {
  id: string;
  icons: Record<IconName, React.ReactNode>;        // closed list used inside components
  options: {                                       // every key required, so TypeScript finds a gap
    select: { overlapTrigger: boolean };           // Mac pop-up button vs dropdown
    dialog: { presentation: 'sheet' | 'center' };
    appShell: { titleIn: 'toolbar' | 'pageHeader' };
    density: 'compact' | 'regular' | 'relaxed';    // default only
    // add a key only when CSS on slots cannot do it
  };
}
```

**How a design may differ, in this order:** token, CSS on slots (including grid areas and order), option, icon. Never a prop, never another component name.

**Prototype [R]:** one page with `Select` and `Dialog` from one source file, shown in two designs in one document, the second forced dark. Chromium 161 and WebKit 27.2, `style-src 'self'`. Pop-up over the button is exact to 0.0 px in Cupertino; the dropdown opens below in Switchyard; portals keep design and scheme; no CSP or console errors. **Not proven:** `AppShell`, `Sidebar`, `Toolbar`, `DataGrid`. Prove `AppShell` in the first week, because a unified Mac toolbar and a web page header differ most.

Rules that need a check in CI:

1. `ui` contains no colour, font or radius. Designs contain no React component that apps import.
2. A generated `slots.json` lists component, slots, variants, sizes and states. Each design must have a CSS file and a screenshot for each one. This is the "complete in every design" check.
3. Showcase pages contain no CSS, no raw style, and never read the design id.
4. A small fake third design lives in the tests and must build without a change in `ui`.
5. No raw colour outside token files; no `cloudflare`, `kumo` or `workers` string in shipped packages.

### Names, fixed once

| Thing | Name | Replaces |
|---|---|---|
| Design scope | `data-design`, on `<html>` in an app, on the provider element in the showcase | |
| Light, dark | `data-scheme="light\|dark"`, only sets `color-scheme` | `data-mode`, `data-theme` |
| Inactive window | `data-window="inactive"`, set by `AppShell` | `data-window-inactive` |
| Transparency | `data-transparency="reduced"`, makes sidebar and menus opaque | |
| Public tokens | `--ui-*`, a fixed typed list; private ones `--cup-*`, `--sy-*` | |
| Package names | `@helico-tech/ui`, `design-cupertino`, `design-switchyard` | `@helico-tech/cupertino` |

Consumers that switch with `data-theme` or `data-mode` need no change: tokens only follow `color-scheme`.

### Tokens the contract must have from day one

The page surveys found these independently. Adding them later would change every component.

- **Two type ramps:** `ui` (13 px in Cupertino, 14 in Switchyard) and `reading` (16 to 17 px).
- **Five row heights,** for example 20, 24, 28, 32, 40, readable by the virtualiser. Not two densities.
- **Size from the container:** small inside grids, tracks and nodes; regular elsewhere; 44 px targets for touch.
- **Field `appearance="form" | "cell" | "chip"`.** Decide before the first field is built.
- **Local accent and local scheme:** a list colour, or a dark panel in a light page, including its menus.
- **Status, accent and brand are separate groups.** Orange never means "warning" by accident.
- **Selection has four looks:** focused, unfocused, range tint, active-cell outline.
- **Eight categorical colours** with fill, text on fill, line and muted. Charts use six of them at most.
- **A print layer:** `color-scheme: light`, no blur, no fixed overlays.
- **`--ui-sticky-offset`** for stacked sticky bars.

### Colour tokens and JavaScript: conflict settled by test [R]

`best-practices.md` said never register colour tokens with `@property`; `complex-pages.md` said register all of them for the canvas. In both engines a registered `light-dark()` token stays light inside a nested dark area, so **do not register**. Read colours with one hook, `useResolvedTokens()`: a hidden child with `color: var(--token)`, then `getComputedStyle`. It works in both engines and follows nested schemes. Do not pass `light-dark()` to a canvas: Chromium accepts it, WebKit does not.

## 3. Cupertino

**`macos-15.md` was written after this section and wins wherever they differ.** The values below are corrected to match it; take exact recipes, safe references and the review rubric from there.

Owner decision 5 arrived during this review: **no Liquid Glass, the target is macOS 15 Sequoia.** `macos-hig.md` and most of `native-probe.md` describe macOS 27, so both now start with a table or note on what still counts.

### The reference set: `tools/native-reference/output/legacy-sdk15`

It is AppKit 27 drawing the old style, not a real Mac with macOS 15. I looked at the windows and 24 controls and measured pixels.

| Part | Use it? |
|---|---|
| Buttons, checkbox, radio, switch, fields, pop-up, segmented, slider, stepper, progress, tabs, toolbar, sidebar, table | Yes, they look like macOS 15 [R] |
| Window radius (16 in the set) | No. Use **10**, confirmed on genuine macOS 15.0 screenshots |
| Alert (26 corners, capsule buttons, left-aligned) | No, this is the new style [R]. Radius 10, centred content, 28 px buttons with radius 6: `macos-15.md` 2.19 |
| `glass` captures (29 light files) | No. Do not build |
| Menu, popover | Values in `macos-15.md` 2.15 and 2.16, no local pixel reference. Tooltip is mostly assumed |
| `layers/*.json` | Boxes only. Control faces are bitmaps, so fills, radii and shadows must be read from the PNGs [R] |

**The goal is reachable [R].** A first CSS version in WebKit against this set: push button mean error 0.74/255 (max 11), blue default button 2.12 (max 20). Chromium stays at 16 to 19 because it draws glyphs differently. Against the macOS 27 set the same method reached 0.08.

**The macOS 27 data itself is sound [R]:** 526 of 526 files exist and 16 controls agree with the JSON. It stays useful for semantic colours, type and row colours.

### Values [R, from pixels or JSON, light / dark]

| Thing | Value |
|---|---|
| Push button | 20 high, radius about 5, `#FFFFFF` / about `#656565`, thin edge and soft shadow |
| Default button | Gradient `#2891FF` to `#007AFF` / `#1768E6` to `#145ECE` |
| Control heights | 13, 16, 20, 28 (mini to large; extra large is also 28). Text field 21, square corners. Search 22. Segmented 22, white raised segment |
| Checkbox, switch, slider knob | 14; 38x22 with a round knob; 20 round |
| Toolbar | 52 high, bare icons, line below, `#F3F3F3` / `#363636` |
| Sidebar | `#E9E9E9` / `#282828`; rows 24, 28, 32; selection inset 10, regular weight; accent when the sidebar has focus, else `#D0D0D0` / `#414141` |
| Table | Rows 24, header 28, selection `#0064E1` / `#0059D2`, inset with rounded ends |
| Window background | `#ECECEC` / `#323232`; the settings page uses the same light value |

### Decisions

| Topic | Decision |
|---|---|
| Blur | Only the classic recipe for sidebar and menus (`native-probe.md` 7.1), subtle, with an opaque fallback. No displacement, rim light, `glass` token or option |
| Text on accent | White on the native light gradient is 3.19 to 4.02 and fails AA. Default: a darker gradient, `#0F70F0` (4.57) to `#0064E1` (5.37). The dark gradient passes (5.05 to 5.96). The native one stays as a "faithful" option |
| Secondary text | .55 alpha in light: 4.76 on white, 4.56 on the window, 4.53 on the sidebar. Native .498 gives 3.80 to 3.95 |
| Other accents | White text on the selected row fails for pink, orange, yellow, green and graphite in light. Ship blue, purple and red first |
| Corners | Plain `border-radius`. Never the `squircle` keyword |
| Page shell | Fill the viewport in real apps, no fake traffic lights. Window frame only in demos |
| Sidebar selection | As in macOS 15: accent while the sidebar has keyboard focus, grey otherwise, regular weight, coloured icon |
| Pointer targets | 20 px controls are below the 24 px of WCAG 2.2 (2.5.8) unless spacing makes up for it. Check spacing in tests; larger sizes for touch |
| Scoring | WebKit, five axes, ratchet per case (`hillclimb.md`). One reference tool |

The rubric to use is `macos-15.md` part 4. Older note on `macos-hig.md` 14: items 1 and 10 use radius 10; 2 and 4 use bare icons in a 52 px bar and 20 px spacing of the traffic lights; 20 becomes "white controls with a thin edge and soft shadow"; 21 to 23 become "no Liquid Glass anywhere; blur only in sidebar and menus"; 25 becomes "regular controls are 20 high, large 28"; 47 drops the word glass.

## 4. Second design

A design package named **Switchyard** (working name): warm neutrals, blue for action, burnt orange for identity only, tray cards, 36 px controls, 14 px text. Tokens are in `cloudflare.md` section 8. Seven contrast pairs were recomputed and agree. One gap: light placeholder text is 4.11 on `recessed` and 3.86 on `selected`; use `text-muted` there. Kumo is MIT; names, logos and brand colours are not covered by that licence.

## 5. Pages

**Replaced by `example-uis.md`** (26 pages, waves, acceptance checks). Its section 7 lists the differences from the text below. The budgets at the end of this section stay valid.

The surveys propose about 25 new pages on top of 15. That is too many to start with. **Page ids are names, not numbers**, because the files number them differently.

| Wave | Pages, simple to complex | Adds | Done when |
|---|---|---|---|
| 0 | One `kit` page | `Button`, `Select`, `Dialog`, `AppShell` in both designs, all CI checks, registry test | Section 2 rules pass |
| 1 | `sign-in`, `article`, `settings` | Forms, prose, shell, sidebar, menus, palette | Whole flow by keyboard |
| 2 | `contacts`, `analytics`, `mail` | Data grid, charts, split view, virtual list | 5,000 rows, 12 panels, 50,000 messages in budget |
| 3 | `agent-chat`, `observability`, `design-canvas` | Streaming, live logs and traces, canvas engine | 1M rows, 10,000 nodes |
| 4 | `data-grid`, `workflow`, `trading-desk`, `media-timeline` | Range selection, node graph, live cells and docking, time axis | Per survey |
| 5 | `todo`, `docs`, `browse`, `board`, `calendar`, `files`, `code-editor`, `pricing`, `registration`, `invoice`, `booking`, `flowsheet` | Breadth on finished parts | Pick by need |

Later or never: control room, profiler, query workbench, pivot, planner, map, payments, access admin, team chat, media library, block document.

Overlaps between the surveys, settled [A]:

| Overlap | Choice |
|---|---|
| Spreadsheet (two files) and database grid | One page `data-grid`: typed cells, ranges, fill, freeze. No formulas |
| Workflow editor specified twice, with other names | One page; component names `NodeGraph`, `GraphNode`, `Port`, `Edge` |
| Media timeline, profiler, planner | One `core/time-axis`. First use is the trace view in `observability` |
| Blog index, catalogue, search results | One page `browse` |
| "Cu: three columns, Cf: table" on `contacts` | One page with a list, grid and detail pane; the shell arranges them |

Budgets differed between `hillclimb.md` and `complex-pages.md`. Use these, Chromium at 4x throttle, median of 5 runs [A]:

| Measure | Budget |
|---|---|
| Frame while scrolling, panning, resizing | median 8 ms, p95 16 ms main thread |
| Key or click to next paint | 100 ms |
| Sort or filter 100k rows to next paint | 200 ms. A plain sort took 240 ms, so cache sort keys |
| DOM nodes | 1,500 in a grid, 3,000 on a page |

## 6. Private distribution

| Step | State |
|---|---|
| `npx shadcn@latest add <owner>/<repo>/<item>` from a **public** repo, incl. CSS file | Works, 4.24.1 [R] |
| The same from a **private** repo through `gh` | Documented; the login has the needed `repo` scope [R]; **not run** |
| `registry.json` with `include` of `registry/<design>/registry.json` | In the schema [R]; not run over GitHub |
| GitHub Packages | Needs a **classic** token with a packages scope [R]; the login has none [R]; not run |

The generator writes one item per component and design: shared `.tsx` plus that design's `.css`, into the consumer folder `@ui/ds/`. App code is the same for both designs. All four React consumers are public repos, so copied code becomes public there.

## 7. Open choices

| # | Question | Recommendation | Needed before |
|---|---|---|---|
| 1 | Licence for code copied into public apps | MIT OR Apache-2.0, like most consumers | First `shadcn add` in a consumer |
| 2 | Name of the second design | Switchyard; scoped package only, no trademark search was done | First publish |
| 3 | Native PNGs in git? | **No.** Commit the JSON (about 5 MB), ignore the PNGs, keep a zip as an asset of a private release. They show Apple UI, and git history would publish them if the repo ever opens | First commit |
| 4 | `consumers.md` describes the owner's other projects, some private | Keep out of git, or remove before the repo is opened | First commit |
| 5 | Exact Apple blue or the AA-safe blue as default for filled buttons | AA-safe, with a "faithful" option | First Button |
| 6 | Source for real macOS 15 values of window radius, alert, menu and popover | One capture run on a Mac or virtual machine with macOS 15. Until then 10 for the window, the rest marked as assumed | First `Dialog` |
| 7 | Cupertino for web pages such as `article` and `pricing` | One `SiteShell` with document scroll, reading type of 17 px, no window frame | Wave 1 |
| 8 | Which app is the first real user | The agent desktop app for Cupertino, the observability console for Switchyard | After wave 2 |

## 8. Gaps that would stop the work

1. `shadcn add` from the real private repo is untested. Run it right after the first push, in a Vite app and a Bun app.
2. `AppShell` under two designs is unproven. If options and CSS cannot do it, the contract needs replaceable parts per design.
3. Storybook running each story once per design is untested.
4. `core/lattice` (rows and columns virtual, frozen edges) has no prototype. Needed before wave 4.
5. No performance number exists for WebKit pages or for the real canvas scene.
6. **No local macOS 15 pixel reference exists** for the alert, menu, popover, tooltip and hover. `macos-15.md` has values for the first three, taken from genuine screenshots. The fidelity score leaves all of them out.
7. The scoring loop reads box, fill and radius from layer data for macOS 27. For the macOS 15 set it needs its own pixel reader. `./run.sh` without arguments also deletes that set, so run `./run.sh legacy` after it.
8. About 200 component names are in the inventory, and the surveys add many more. No merged list exists. Make it from wave 0 to 3 pages only.

## 9. Risks

| Risk | Effect | Answer |
|---|---|---|
| The two designs end up as recolours, because the DOM is shared | Misses the main goal | Score `settings` and `analytics` with both rubrics in wave 1 and 2; let options grow where needed |
| Scope grows faster than quality | Many half-finished parts | No component without a page; both designs done before the next one |
| Every component costs two designs x two schemes x two engines x states | Slow tests, large baselines | Small curated screenshot set; WebKit only for fidelity |
| Private AppKit calls break after a macOS update | No new references | Values are saved as JSON; the tool is only for development |
| Apple fonts, symbols or lookalike marks leak into a package | Licence breach | CI check for font files and a fixed icon list |
| The macOS 15 set is an imitation by macOS 27 and may disappear in a later macOS | Wrong or missing targets | Values are saved as JSON and PNG; compare once with a real macOS 15 |
| Registry copies drift from the source | Fixes do not arrive | Pin to tags, `add --diff`, one update note per release |
| New versions (TypeScript 7, Storybook 11, Table 9, Tiptap) are newer than most examples | Agents write old APIs | Put the rename lists in `AGENTS.md` |
| Base UI has no grid, tree, date, canvas or chart | Large own code with hard focus rules | Property tests in `core`; VoiceOver check by hand |
| Terrazzo has mainly one author | Tool may stop | Standard JSON and our own emitter |

## 10. What this review changed in the files

| File | Change |
|---|---|
| `best-practices.md` | Architecture, rules, repo layout, package names, registry layout, Storybook per design; drag-and-drop version; charts; `squircle` advice reversed; reading tokens in JavaScript |
| `complex-pages.md` | Pages written once; one component name; token registration advice reversed |
| `macos-hig.md`, `native-probe.md` | Validity notes for owner decision 5. In `macos-hig.md` also: alert layout and buttons, control radii, search field, slider and switch sizes, sidebar rows 24/32/40, segmented and inactive colours, focus ring, high-contrast colours, accent contrast |
| `hillclimb.md` | macOS 15 reference set; focus ring colour was the dark value; use the existing reference tool; accent fill; attribute name |
| `cloudflare.md`, `consumers.md`, `ui-survey/creative-spatial.md`, `ui-survey/mac-apps.md` | No glass; role of the design package, chart and canvas choice, placeholder contrast; plain CSS note; token registration |

Checked and correct: WebKit bug 245510 still open; no `prefers-reduced-transparency` in Safari; `corner-shape` from Chrome 139 and Safari 27.3; anchor positioning Baseline since 2026-12-08; the Apple font licence and Xcode agreement 2.10; tldraw terms; Kumo MIT at commit `e300bc4`; no `macos-27` runner label; runner prices.

Not repeated: bundle sizes, timing measurements, press claims about macOS 27, and the page survey measurements.
