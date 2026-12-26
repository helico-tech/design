# Cloudflare design language: research and an original derived theme

Checked 2026-12-26. Kumo source at commit `e300bc4` (2026-12-23), npm `@cloudflare/kumo@2.22.0`.
Labels: **V** = verified in source, on the live site or on npm. **A** = assumption or judgement.

## 0. Decisions

1. **Build an original theme, not a Kumo fork.** Working name **Switchyard**, token prefix `sy` (section 8). Kumo is a reference for structure, density and rules.
2. **Primitives: `@base-ui/react`** (binding, `000-owner-decisions.md`; npm latest 1.10.0, MIT). Kumo depends on `^1.9.0`, so its component structure transfers directly.
3. **Two accents, separate jobs.** Blue = interactive. Orange-family = identity and "live path" markers. Kumo product UI works this way: its `brand` fill is blue, and orange is only a text token. Cloudflare's marketing and docs sites instead make orange the primary action.
   In code, Switchyard is a **design package** for the shared `ui` components (owner decision 4), not a component library of its own. Component names and props in this file are Kumo's; ours come from `ui`.
4. **Product surfaces are quiet; decoration stays outside the app.** Dot grids, broken rails and corner nodes belong to landing pages, docs, empty states and the canvas page, not to tables and forms.
5. **Do not copy**: name, logo, cloud, flare arcs, the `kumo` prefix, brand hexes, the brand fonts, product icons, or the exact square-node page frame.
6. **Copy the process**: generated tokens, one machine-readable registry feeding docs + CLI + agent docs + lint, and lint rules that ban raw colours.

## 1. What exists

| Thing | Status | Licence | Relevance |
|---|---|---|---|
| [cloudflare/kumo](https://github.com/cloudflare/kumo), [kumo-ui.com](https://kumo-ui.com) | Current. Repo created 2025-10-30, 4,419 stars, 2.22.0 published 2026-12-17 | MIT, (c) 2026 Cloudflare, Inc. | Main reference |
| [cloudflare/kumo-astro](https://github.com/cloudflare/kumo-astro) | Active. `@cloudflare/kumo-astro` is not on npm | MIT | Astro integration |
| [cloudflare/nimbus](https://github.com/cloudflare/nimbus) | Active, pre-1.0 | MIT | Docs framework for Astro; `--nb-*` tokens run on developers.cloudflare.com |
| [cloudflare/cloudflare-docs](https://github.com/cloudflare/cloudflare-docs) | Active | CC-BY-4.0 (as GitHub reports) | Docs content |
| [cloudflare/cf-ui](https://github.com/cloudflare/cf-ui) | **Archived**, last push 2019-04. [Announced 2016-06-08](https://blog.cloudflare.com/cf-ui/) | BSD | History only |
| `@cloudflare/component-*`, `@cloudflare/style-const` 6.1.5 | Older package family, still on npm | BSD-3-Clause | Do not use |
| [cloudflare.com/brand](https://www.cloudflare.com/brand/) | Current brand guide | Proprietary | Shows what to avoid copying |

No Cloudflare blog post announcing Kumo was found (one search; `blog.cloudflare.com/kumo/` is 404).
Cloudflare states that the Radar homepage uses the same Kumo components as its products ([changelog, 2026-10-23](https://developers.cloudflare.com/changelog/post/2026-10-23-radar-homepage-redesign/)).

## 2. Kumo architecture (V)

pnpm monorepo, ESM only, Node 24, pnpm 12.

| Package | Role |
|---|---|
| `packages/kumo` | The library |
| `packages/kumo-docs-astro` | Astro 7 docs. **Its demos are also the registry's examples** |
| `packages/kumo-figma` | Figma plugin generated from the registry (37 generators per AGENTS.md) |
| `packages/kumo-screenshot-worker` | Browser screenshots for visual regression |
| `ci/` | PR reporters: npm release, docs preview, bundle size, visual regression (pixelmatch) |

**Stack**: React 18/19, Base UI, Tailwind 4, Vite+ (`vp`: build, test, lint, format), TypeScript 5.9, Changesets, plop scaffolding.
**Runtime deps**: `@base-ui/react`, `cn`, `motion`, `react-day-picker`, `shiki` + `@shikijs/langs|themes`, `d3-geo`, `use-sync-external-store`.
**Peers**: `react`, `react-dom`, `@phosphor-icons/react`, `echarts ^6`, `zod ^4`.

Worth copying:

- **Per-component entry points** (`@cloudflare/kumo/components/button`) plus a barrel. Tests check that every export path resolves and that package.json matches the build entries.
- **`./primitives/*`**: 42 generated re-exports of Base UI, so a consumer gets the raw primitive at the version the library was tested with. List: accordion, alert-dialog, autocomplete, avatar, button, checkbox, checkbox-group, collapsible, combobox, context-menu, csp-provider, dialog, direction-provider, drawer, field, fieldset, form, input, listbox, menu, menubar, meter, navigation-menu, number-field, otp-field, password-field, popover, preview-card, progress, radio, radio-group, scroll-area, select, separator, slider, switch, tabs, toast, toggle, toggle-group, toolbar, tooltip (plus `index`).
- **`"use client"` on every chunk**; `sideEffects` lists only CSS.
- **Two CSS deliverables**: `styles` (tokens, consumer brings Tailwind) and `styles/standalone` (compiled, 176 KB raw).
- **Providers**: `LinkProvider` (router-agnostic links), `PortalProvider`, a locale provider.
- **Variants are data**: each component exports `KUMO_<NAME>_VARIANTS = { variant: { primary: { classes, description } } }` and `KUMO_<NAME>_DEFAULT_VARIANTS`. Lint enforces it; registry, Figma and docs read it.
- **Field behaviour is built in**: `label`, `description`, `error` on an input wrap it in `Field`. Missing accessible names log a dev warning. Icon-only buttons require `aria-label` by type.
- **Stacking**: popups portal to `body`; the consumer sets `isolation: isolate` on the app root. No z-index war.

Consumer setup (order matters):

```css
@source "../node_modules/@cloudflare/kumo/dist/**/*.{js,jsx,ts,tsx}";
@import "@cloudflare/kumo/styles";
@import "tailwindcss";
```

**Drift found in their source (avoid the same)**

- Tokens use `var(--color-x, fallback)`, and some fallbacks disagree with the resolved value. Dark `fill-hover` is written as 37.1% lightness but resolves to `#262626`, identical to `fill`, so that hover is invisible. **Our rule: emit literal values, no fallbacks.**
- Chart docs say 5 categorical colours; the code has 6.
- `KUMO_TEXT_STYLING` (Figma metadata) says base = 16px; the real token is 14px.
- `Text variant="success"` uses the blue link colour.
- `Switch` still uses `dark:` variants that the rules ban elsewhere.

## 3. Kumo tokens (V)

Naming: utilities are `bg-kumo-*`, `text-kumo-*`, `ring-kumo-*`. Variables are `--color-kumo-<role>` and `--text-color-kumo-<role>`. Names are roles, never hues (badge hues excepted).
Mode: `data-mode="light|dark"`; theme: `data-theme="kumo|fedramp"`. Values are emitted twice: `light-dark()` in `@theme`, and explicit per-mode rules in `@layer base`.
FedRAMP overrides just three tokens (canvas, base, hairline).

Resolved by loading the published standalone CSS in Chrome:

| Role | Light | Dark | Use |
|---|---|---|---|
| canvas | `#fbfbfb` | `#030303` | Page |
| base | `#ffffff` | `#0f0f0f` | Cards, sidebar, buttons |
| elevated | `#f8f8f8` | `#060606` | Card header strip, table stripe |
| recessed | `#f3f3f3` | `#0b0b0b` | Segmented track, dialog backdrop |
| tint | `#f5f5f5` | `#262626` | Hover, selected row |
| control | `#ffffff` | `#171717` | Inputs, menus |
| overlay | `#fbfbfb` | `#262626` | Command palette backdrop |
| fill | `#e5e5e5` | `#262626` | Tracks, inner rings |
| interact | `#d4d4d4` | `#404040` | Checked card border |
| contrast | `#060606` | `#fafafa` | Inverted; checked checkbox |
| line | `#0a0a0a` at 10% | `#333333` | Ring on shadowed surfaces |
| hairline | `#e9e9e9` | `#262626` | Ring/divider on flat surfaces |
| focus | `#0b0b0b` | `#e9e9e9` | Input focus ring, used at 50% |
| brand | `#056dff` | `#005aeb` | **Primary action (blue)** |
| brand-hover | `#1447e6` | `#1447e6` | |
| text default / strong | `#171717` / `#0a0a0a` | `#f5f5f5` / `#fafafa` | |
| text subtle | `#737373` | `#a1a1a1` | |
| text placeholder / inactive | `#a1a1a1` / `#d4d4d4` | `#737373` / `#525252` | |
| text brand | `#f6821f` | `#f6821f` | The only orange identity token |
| text link, info | `#193cb8` | `#50a2ff` | |
| text success / danger / warning | `#006045` / `#c10007` / `#bd6500` | `#a4f4cf` / `#ff6467` / `#ff8904` | |
| solid info / success | `#2b7fff` / `#009966` | `#2b7fff` / `#00d492` | Dots, icons, bars |
| solid warning / danger | `#fa8900` / `#fb2c36` | `#db6809` / `#e7000b` | |
| tint info | `#dcebff` at 45% | `#1b3b8d` at 22% | Badge, banner |
| tint success | `#dcfbe6` at 57% | `#0a552d` at 20% | |
| tint warning | `#ffe696` at 20% | `#573100` at 37% | |
| tint danger | `#ffe2e2` at 42% | `#9a0000` at 17% | |

In dark mode the *base* surface is lighter than *canvas*, *elevated* and *recessed*. "Elevated" is the strip behind the card body, not something floating above it.

| Scale | Values |
|---|---|
| Type | xs 12/16, sm 13/18.57, base **14/21**, lg 16/24, xl 20, 2xl 24, 3xl 30 (px) |
| Weight | 400, 500, 600. Never 700 |
| Radius | xs 2, sm 4, md 6, lg **8**, xl 12, full (px) |
| Spacing | 4px unit, half steps in use (6.5 = 26px, 8.5 = 34px) |
| Control heights | xs 20, sm 26, base **36**, lg 40 (px) |
| Shadow xs | `0 1px 2px 0 #0000000d` |
| Shadow sm | `0 1px 3px 0 #0000001a, 0 1px 2px -1px #0000001a` |
| Shadow md | `0 4px 6px -1px #0000001a, 0 2px 4px -2px #0000001a` |
| Shadow lg | `0 10px 15px -3px #0000001a, 0 4px 6px -4px #0000001a` |
| Motion | default 100ms; popups 150ms scale + opacity; tabs indicator 200ms; sidebar 250ms; mobile sheet 450ms `cubic-bezier(.32,.72,0,1)`; toast bump 400ms `cubic-bezier(.34,1.56,.64,1)` |

Fonts: the package sets no font. The docs site uses Inter with `-0.01em` tracking and features `cv02 cv03 cv04 calt`; mono is the system stack.

**Contrast gaps we should not inherit** (WCAG 2 ratio, computed):
placeholder 2.58 light / 3.78 dark; warning text on white 4.18; subtle text on tint 4.35; white on `#ff5e1f` 3.06; white on `#f6821f` 2.58; docs orange links on their page background 2.98.

## 4. Component recipes (V)

Enough to reproduce the feel with our own tokens.

| Component | Recipe |
|---|---|
| Button | 36px, radius 8, px 12, gap 6, 14/20 medium, shadow-xs, 1px **ring** (not border). With a leading icon, left padding drops 2px |
| Button primary, destructive | Vertical gradient from accent +15% white to accent; inset 1px top highlight (accent +30% white); ring = accent +10% black; hover lightens the top stop; disabled 50% opacity |
| Button others | secondary (default), ghost, outline, secondary-destructive |
| Input | Same heights as buttons; ring line; focus 1.5px ring at `focus` 50%; error = danger ring |
| LayerCard | The signature. Outer: radius 8, `elevated`, hairline ring. Header strip: 14 medium, *subtle* text, p 16, `-my-2`. Body: own radius 8, `base`, own ring, so it reads as a sheet lying on a tray |
| LayerCard, simple | One surface: base, radius 8, shadow-xs, line ring |
| Table | 14px, cell p 12, th semibold, bottom border `fill`, **even rows striped** with `elevated`; compact header is 12px on `elevated`; sticky columns are opaque with a 24px gradient fade; selected = `tint`; resize handle visible on hover |
| Badge | Pill, 12/16 medium, px 8 py 2, tint fill + coloured text. `appearance="dot"` = 7px dot + neutral text + hairline ring. `beta` = **dashed border** |
| Tabs segmented | Recessed track, white thumb with ring + shadow-sm that slides 200ms |
| Tabs underline | 2px `brand` indicator, hairline below |
| Switch | **Squircle, not a pill**: radius 5, or 10 with `corner-shape: squircle`; 42x26 |
| Checkbox | 16px, radius 4, checked = `contrast` (black/white), **not blue**; hit area extended by 12/8px |
| Sidebar | 260px, icon mode 57px, resizable 200-480; header 58px, footer 48px; items 34px, 13 medium, radius 8, 1px gaps; 16px icons at **40% opacity**; hover = active = `tint`; children on a 1px rail at x=19; dashed Beta pill |
| Menus, select | Radius 8, shadow-lg + line ring, item radius 4-6, py 6 px 8, highlight `tint` |
| Tooltip | Light surface (base), radius 6, 13px, shadow-md, 1px outline. Not inverted |
| LayerDialog | Tray again: `elevated`, p 6, radius 12, inner radius 8 (concentric). Drawer-based: bottom sheet with swipe on mobile, max 85dvh. Backdrop `recessed` at 80% |
| Toast | Radius 12, stacked, 0.3px ring in the status colour, `base` at 90% |
| Command palette | Tray: `elevated` shell, `base` list, 12px footer hints, highlight `fill`, max 60vh |
| Banner | Tint fill + status text, radius 8, no border |
| Meter | 8px track, full radius, 300ms width, `tabular-nums` value |
| Empty | Bordered radius 12, optional mono command line with copy button |

## 5. Component inventory (V)

Generated from `ai/component-registry.json` in the npm tarball: 54 components, 4 blocks.
"Props" leaves out children, className, id, lang and title, and shows at most 14. Enum-like props are in their own column.

| Category | Component | Enum props | Props | Parts |
|---|---|---|---|---|
| Action | Button | shape: base square circle; size: xs sm base lg; variant: primary secondary ghost destructive secondary-destructive outline | icon, loading, disabled, name, value | - |
| Action | ButtonGroup | - | - | - |
| Action | ClipboardText | size: sm base lg | text, textToCopy, masked, tooltip, labels | - |
| Action | InlineCopyText | variant: body secondary success error mono mono-secondary | labels, value, bold, truncate, disabled, name | - |
| Action | Toolbar | size: xs sm base lg | disabled, orientation, loopFocus, render | Button, Link, Input, InputGroup |
| Data Visualization | BubbleMap | - | echarts, geoJson, mapName, data, lng, lat, value, name, minRadius, maxRadius, bubbleSize, bubbleColor, bubbleBorderColor, bubbleBorderWidth | - |
| Data Visualization | Chart | - | echarts, options, optionUpdateBehavior, isDarkMode, height, aspectRatio | - |
| Data Visualization | ChoroplethMap | - | echarts, geoJson, mapName, data, name, value, nameProperty, colorRange, noDataColor, showLegend, showTooltip, valueFormat, tooltipFormatter, center | - |
| Data Visualization | GlobeMap | - | landColor, landHatchSpacing, oceanColor, markers, markerColor, markerRadius, defaultRotation, autoRotate, autoRotateSpeed, showGraticule, showTooltip, height, isDarkMode | - |
| Data Visualization | SankeyChart | - | echarts, nodes, links, height, showNodeValues, nodeLabelLayout, formatValue, tooltipFormatter, nodeWidth, nodePadding, showTooltip, defaultNodeColor, left, right | - |
| Data Visualization | TimeseriesChart | - | echarts, type, data, markers, thresholds, xAxisName, xAxisTickCount, xAxisHideLabelOverlap, xAxisTickFormat, yAxisTickFormat, yAxisTickLabelFormat, yAxisName, yAxisTickCount, yAxisMinInterval | - |
| Display | Badge | variant: primary secondary error warning success destructive info beta outline red green neutral orange purple teal teal-subtle blue; appearance: filled dot | icon | - |
| Display | Breadcrumbs | size: sm base | - | Link, Current, Separator, Clipboard |
| Display | CloudflareLogo | color: color black white; variant: glyph full | - | - |
| Display | Code | lang: ts tsx jsonc bash css | code, values | Block |
| Display | Collapsible | - | onOpenChange | Root, Trigger, Panel, DefaultTrigger, DefaultPanel |
| Display | Empty | size: sm base lg | icon, description, commandLine, contents | - |
| Display | LayerCard | - | render | Primary, Secondary |
| Display | Meter | - | customValue, label, showValue, trackClassName, indicatorClassName, value, max, min | - |
| Display | Table | layout: auto fixed; variant: default selected; sticky: left right | - | Header, Head, Row, Body, Cell, CheckCell, CheckHead, Footer, ResizeHandle |
| Display | Text | variant: heading heading1 heading2 heading3 body secondary success error mono mono-secondary; size: xs sm base lg | bold, truncate | - |
| Feedback | Banner | variant: default alert error secondary; size: base sm | icon, description, action, text | Action |
| Feedback | Loader | size: sm base lg | - | - |
| Feedback | Toasty | variant: default success error warning info | container, toastManager | - |
| Input | Autocomplete | - | items, value, open, label, required, labelTooltip, description, error | InputGroup, Content, Item, GroupLabel, Group, Separator, List, Empty, Collection |
| Input | Checkbox | variant: default error | label, labelTooltip, controlFirst, checked, indeterminate, disabled, name, required, inputRef, readOnly, uncheckedValue, value | Item, Group, Legend |
| Input | Combobox | size: xs sm base lg; inputSide: right top | items, value, label, required, labelTooltip, description, error, onValueChange, multiple, isItemEqualToValue | Content, TriggerValue, TriggerInput, TriggerMultipleWithInput, Chip, Item, Input, Empty, GroupLabel, Group, List, Collection, Trigger, Value, Icon |
| Input | DatePicker | - | - | - |
| Input | DateRangePicker | size: sm base lg; variant: default subtle | timezone, onStartDateChange, onEndDateChange | - |
| Input | Field | - | controlFirst, label, required, labelTooltip, error, description, hideLabel | - |
| Input | Input | size: xs sm base lg; variant: default error | label, labelTooltip, description, error, passwordManagerIgnore | - |
| Input | InputArea | size: xs sm base lg; variant: default error | label, labelTooltip, description, error, autoResize, minRows, maxRows, onValueChange | - |
| Input | InputGroup | size: xs sm base lg | label, description, error, required, labelTooltip, disabled | Input, Button, Addon, Suffix, Label, Description |
| Input | Label | - | showOptional, optionalLabel, tooltip, tooltipAriaLabel, htmlFor, asContent | - |
| Input | Radio | variant: default error | appearance, legend, orientation, error, description, value, disabled, controlPosition, name, required, readOnly, inputRef, defaultValue, onValueChange | Item, Group, Legend |
| Input | Select | align: start center end; positionMethod: absolute fixed; side: top bottom left right inline-end inline-start; size: xs sm base lg | alignItemWithTrigger, alignOffset, anchor, arrowPadding, collisionAvoidance, collisionBoundary, collisionPadding, disableAnchorTracking, sideOffset, sticky, render, label, hideLabel, placeholder | Option, Group, GroupLabel, Separator |
| Input | SensitiveInput | size: xs sm base lg; variant: default error | alt, autoComplete, checked, disabled, height, list, name, placeholder, readOnly, required, width, value, label, labelTooltip | - |
| Input | Slider | size: sm base | label, getAriaLabel, value, defaultValue, onValueChange, min, max, step, format, disabled | - |
| Input | Switch | variant: default neutral; size: sm base lg | label, labelTooltip, required, controlFirst, checked, disabled, transitioning, inputRef, name, readOnly, uncheckedValue, value, onClick | Item, Group, Legend |
| Input | TagInput | variant: default error | alt, autoComplete, checked, height, list, name, placeholder, readOnly, required, type, width, value, validateValue, maxValues | - |
| Layout | Grid | gap: none sm base lg; variant: 2up side-by-side 2-1 1-2 1-3up 3up 4up 6up 1-2-4up | mobileDivider | - |
| Layout | Surface | - | as, render | - |
| Navigation | CommandPalette | - | open, container, finalFocus | - |
| Navigation | Link | variant: inline current plain | to, download, href, hrefLang, media, ping, target, type, render | ExternalIcon |
| Navigation | MenuBar | - | isActive, options, optionIds | - |
| Navigation | Pagination | controls: full simple | setPage, page, perPage, totalCount, hasNextPage, labels, text | Info, PageSize, Controls, Separator |
| Navigation | Sidebar | variant: sidebar floating inset; side: left right; collapsible: icon offcanvas none | defaultOpen, open, resizable, defaultWidth, minWidth, maxWidth, contained, peekable, animationDuration, mobileBreakpoint | Provider, Header, Content, Footer, Loading, Group, GroupLabel, Menu, MenuItem, MenuButton, MenuBadge, MenuSub, MenuSubItem, MenuSubButton, Separator, Trigger, Close, Rail, ResizeHandle, MenuChevron, Collapsible, CollapsibleTrigger, CollapsibleContent, SlidingViews, SlidingView |
| Navigation | TableOfContents | - | - | Title, List, Item, Group |
| Navigation | Tabs | variant: segmented underline; size: base sm | tabs, value, selectedValue, activateOnFocus, listClassName, indicatorClassName, labels, onValueChange | - |
| Overlay | Dialog | size: base sm lg xl; role: dialog alertdialog | - | Root, Trigger, Title, Description, Close |
| Overlay | DropdownMenu | variant: default danger | - | Trigger, Portal, Positioner, Popup, Sub, SubTrigger, SubContent, Content, Item, LinkItem, CheckboxItem, RadioGroup, RadioItem, RadioItemIndicator, Label, Separator, Shortcut, Group |
| Overlay | LayerDialog | - | dismissDisabled | Root, Alert, Trigger, Content, Title, Description, Body, Separator, Action, Actions |
| Overlay | Popover | side: top bottom left right | - | Root, Trigger, Portal, Backdrop, Positioner, Popup, Arrow, Viewport, Content, Title, Description, Close |
| Overlay | Tooltip | side: top bottom left right | content | Provider |

Exported but missing from the registry: `Flow` (`Flow.Node`, `Flow.Anchor`, parallel lanes; auto-layout pipeline diagrams with pan), `SkeletonLine`, `ChartLegend`, `ChartPalette`, `CodeHighlighted` + `ShikiProvider` (from `/code`).
Deprecated: `Dialog` (use `LayerDialog`), `Surface` (use `LayerCard`), `Code`, `DateRangePicker`, heading1-3.

**Blocks** (copied into the app by the CLI): `PageHeader` (breadcrumbs, title, description, tabs, actions), `ResourceListPage`, `DeleteResource` (also a root export), `Artifacts` (repository browser with file tree, diff viewer, previews).

**Gaps for our test pages.** Kumo has no data grid with virtualisation, column menu or inline editing, no tree in the core package, no split panes, no colour picker, no canvas. Email client, big dashboards and the design canvas need our own: DataGrid (`@tanstack/react-table` 9.3.8 + `@tanstack/react-virtual` 3.15.4, both MIT), SplitPane, Tree, Inspector fields, Canvas. Choices are in `complex-pages.md` 1: own canvas engine, `react-resizable-panels`, own SVG charts (so ECharts, section 6, is reference only).

## 6. Charts (V)

- Apache ECharts 6. The **consumer passes the `echarts` instance as a prop**, so the library never bundles it and the app picks its modules.
- `Chart` (raw options), `TimeseriesChart`, `SankeyChart`, `BubbleMap`, `ChoroplethMap`, `GlobeMap` (d3-geo), `ChartLegend` (large and small items).
- `TimeseriesChart`: `type` line/bar, `gradient` (40% to 0), `incomplete` (dashed tail for partial data), `markers` (deploys), `thresholds`, brush range selection, `tooltipMode`, `tooltipMaxItems`, `tooltipFooter`, `loading`, `ariaDescription`.
- Look: 2px lines without symbols, **dashed 1px horizontal grid** at 20% of the axis text colour, axis text `#6B7280` light / `#9CA3AF` dark, no plot border.
- The raw HTML tooltip formatter is renamed `dangerousHtmlFormatter`. Copy this.
- Categorical, light: `#4290F0 #F5B647 #E8649D #8D58EE #50C3B6 #D37536` (dark differs only in yellow, `#EEB720`).
- Semantic, light: attention `#FC574A`, warning `#F8A054`, success `#00A63E`, neutral `#B9D6FF`, disabled `#CBCBCB`.
- Sequential blues: `#E1EAF4 #8EBCF6 #4290F0 #0E58B4 #03254F`, reversed for dark.
- Our palette validator fails their yellow on lightness and warns on yellow (1.8:1) and teal (2.14:1) against white. Section 8 has a set that passes.

## 7. Visual traits

### 7.1 Two dialects (V)

| | Product (dashboard, Kumo) | Public (cloudflare.com, workers, docs) |
|---|---|---|
| Primary action | Blue, radius 8, 36px | Orange `#ff5e1f`, **full pill**, 40-50px |
| Orange | Logo only | CTA, active tab bar, links, mono eyebrows, diagrams |
| Type | Inter 14 | cloudflare.com 56/55 weight 500 `-1.4px`; docs body 16/28 |
| Surfaces | Tray cards, hairlines, light shadow | Flat cells sharing 1px borders, square corners |
| Decoration | None | Dot fields, broken rails, corner nodes, dashed diagrams |

The same Kumo token names serve both: the marketing site maps `--color-kumo-brand` to its orange `--color-accent-100`. **This is the best argument for role tokens.**

### 7.2 Dashboard

Not accessed directly (login needed). Based on Cloudflare's own published screenshots: [KV, 2026-01-20](https://developers.cloudflare.com/changelog/post/2026-01-20-kv-dash-ui-homepage/), [AI section, 2026-02-19](https://developers.cloudflare.com/changelog/post/2026-02-19-ai-dashboard-experience-improvements/), [Radar, 2026-10-23](https://developers.cloudflare.com/changelog/post/2026-10-23-radar-homepage-redesign/). They may lag the live product.

- White sidebar, off-white canvas, white top bar. Account switcher, quick search with a shortcut hint, plain group labels in sentence case, collapse button at the bottom.
- Top bar: breadcrumb left, small utility actions right. Next row: segmented tabs left, one blue button right.
- Content: wide main column plus ~290px rail of small tray cards (details, next steps).
- Metric strip: one tray card split into 4-6 cells by hairlines. Label 14, value about 20 semibold, delta beside it.
- Chart card: header strip with title + info icon + segmented control, then a legend row that doubles as metric readouts (name, dot, big value), then the plot.
- Calm by restraint: almost no colour except data, status and one button.

### 7.3 Public-site decoration, measured in the DOM

| Motif | Exact construction |
|---|---|
| Dot field | SVG pattern 12x12, circle r 0.75 at centre. Inside panels 20x20 |
| Broken rail | 1px line, 16px on / 16px off: `linear-gradient(<border> 50%, transparent 50%)`, `1px 32px`. Runs down both content edges (1200px wide) |
| Corner node | 14x14 square, radius 3, 1px border, page fill, centred on each grid intersection |
| Selection handle | 8x8, radius 1.5, 1px accent border, on diagram groups |
| Dashed node | 1px dashed accent, radius 4, accent at 5-10% fill, line icon, mono label |
| Connector | 1.5px stroke, `stroke-dasharray: 5`, S-curves |
| Callout | 1px dashed frame with solid L-shaped corner brackets |
| Product colour | Dashed icon tiles: blue `#0a95ff`, green `#19e306`, pink `#ee0ddb`, purple `#9616ff` |
| Active marker | 2px bar under a tab; 4px bar beside a list item |
| Eyebrow | Mono, uppercase, orange, small, often with a prompt glyph |

Marketing tokens: bg `#fff` / `#fdfdfc`, text `#262626`, border `#f0f0f0`, accent `#ff5e1f`, accent hover `#ff7038`.
Docs tokens (`--nb-*`): bg `oklch(99% 0 0)` / dark `oklch(19.2% 0 0)`, border `oklch(92% 0 0)` / `oklch(28.5% 0 0)`, primary `oklch(68.7% .208 38.8)`, sidebar 300px, content 696px, h1 35/600/-0.025em, body Inter, code JetBrains Mono.

### 7.4 Brand guide facts

- [Colour](https://www.cloudflare.com/brand/color/): Tangerine `#F6821F`, Ruby `#FF6633`, Mango `#FBAD41`, digital orange `#FF5E1F`, digital accent `#FF7038`, dark canvas `#151414`, dark base `#1A1A1A`. Black is for type, never backgrounds.
- [Design elements](https://www.cloudflare.com/brand/design-elements/): **overlapping flare arcs with orange gradients are the core brand device.** Never use anything like them.
- [Typography](https://www.cloudflare.com/brand/typography/): FT Kunst Grotesk and Apercu Mono Pro. The live sites still name "STK Bureau Sans" in CSS. Treat all three as commercial fonts we have no licence for (**A**).

### 7.5 House rules in their agent skill ([skill.md](https://kumo-ui.com/skill.md))

14px for all content, 16+ only for headings. Sentence case. No tracking changes. No bold 700. Related text closer together. Vertical padding slightly below horizontal (px-5 py-4). **No colour transitions on hover.** Ring, not border, with shadows. Concentric radii when 8px or less apart. Icons aligned to the first text line (`h-lh`). Inline mono at 0.9em. Sticky edges get a border. Keep content width fixed while collapsing. Never nest cards. Never mount dialogs conditionally.

Adopt all of them for Switchyard, with one exception: display sizes of 30px and up may use -0.02em.

## 8. Proposed theme: Switchyard

**Idea**: a signal box for a rail yard. Warm grey instrument panel, blue levers, one burnt-orange lamp for the live route. Infrastructure clarity without cloud imagery.

### 8.1 Names

| Name | Note |
|---|---|
| **Switchyard** (recommended) | Routing metaphor, supports the diagram motif |
| Signalbox | Same world, more compact |
| Trunkline | Networks, long lines |
| Patchbay | Connectors, cables |
| Causeway | Calm, architectural |

None contains a Cloudflare mark from their [published list](https://www.cloudflare.com/trademark/). All five **unscoped** npm names are taken, so publish scoped only (`@<scope>/switchyard`). No formal trademark search was done.

### 8.2 How it differs on purpose

| Trait | Cloudflare | Switchyard |
|---|---|---|
| Neutrals | Pure grey | Warm (hue 60-75, chroma up to .010) |
| Dark canvas | `#030303` | `#0e0c0b` |
| Orange | `#ff5e1f`, `#f6821f` | Burnt `#be5527` light, `#e97d46` dark. Identity only, never a CTA |
| Blue | `#056dff` | `#2661d6`, deeper |
| Danger | Red, hue 25-27 | Crimson, hue 12, to stay clear of the orange |
| Intersection mark | 14px rounded square | 9px **diamond** |
| Rails | 16/16 broken line | Solid hairline with diamonds; dashes only on connectors |
| Primary button | Gradient + gloss | Flat fill + 1px inner highlight |
| Switch | Squircle | Pill |
| Table | Zebra | Hairline rows; zebra optional |
| CTA | Orange pill (public) | Blue, radius 8 everywhere |

### 8.3 Colour tokens

All values are in sRGB gamut and were computed by script. CSS name: `--sy-<token>`.

| Token | Light | Hex | Dark | Hex |
|---|---|---|---|---|
| `canvas` | `oklch(98.2% 0.003 75)` | #faf9f7 | `oklch(15.5% 0.004 60)` | #0e0c0b |
| `base` | `oklch(100% 0 0)` | #ffffff | `oklch(19.5% 0.005 60)` | #171413 |
| `elevated` | `oklch(96.8% 0.004 75)` | #f6f4f1 | `oklch(17.5% 0.004 60)` | #12100f |
| `recessed` | `oklch(95% 0.005 75)` | #f0eeeb | `oklch(13% 0.004 60)` | #080706 |
| `control` | `oklch(100% 0 0)` | #ffffff | `oklch(22.5% 0.006 60)` | #1e1b19 |
| `overlay` | `oklch(100% 0 0)` | #ffffff | `oklch(24% 0.006 60)` | #211f1c |
| `hover` | `oklch(95.5% 0.005 75)` | #f2f0ec | `oklch(26.5% 0.007 60)` | #282422 |
| `selected` | `oklch(92.8% 0.006 75)` | #eae7e3 | `oklch(30.5% 0.008 60)` | #322e2b |
| `inverse` | `oklch(20.5% 0.008 60)` | #1a1614 | `oklch(95.5% 0.004 75)` | #f2f0ed |
| `hairline` | `oklch(91.5% 0.005 75)` | #e5e2df | `oklch(27.5% 0.006 60)` | #2a2725 |
| `line` | `oklch(86.5% 0.007 75)` | #d5d2ce | `oklch(34.5% 0.008 60)` | #3c3835 |
| `line-strong` | `oklch(64% 0.01 75)` | #908b86 | `oklch(53% 0.01 60)` | #706b66 |
| `text` | `oklch(21.5% 0.008 60)` | #1c1916 | `oklch(94% 0.004 75)` | #edebe8 |
| `text-strong` | `oklch(14.5% 0.006 60)` | #0c0a08 | `oklch(98.5% 0.002 75)` | #fbfaf9 |
| `text-muted` | `oklch(50.5% 0.01 65)` | #69645f | `oklch(72.5% 0.008 70)` | #a9a5a1 |
| `text-placeholder` | `oklch(55.5% 0.01 65)` | #77726d | `oklch(64.5% 0.008 70)` | #918d88 |
| `text-disabled` | `oklch(72% 0.008 70)` | #a8a49f | `oklch(47% 0.008 65)` | #5e5a56 |
| `action` | `oklch(52.5% 0.19 262)` | #2661d6 | `oklch(56% 0.185 262)` | #326ddf |
| `action-hover` | `oklch(47% 0.185 262)` | #1850c0 | `oklch(52% 0.185 262)` | #2760d1 |
| `action-active` | `oklch(42% 0.17 262)` | #1043a8 | `oklch(48% 0.175 262)` | #2055be |
| `on-action` | `oklch(100% 0 0)` | #ffffff | `oklch(100% 0 0)` | #ffffff |
| `link` | `oklch(47.5% 0.185 262)` | #1952c2 | `oklch(74.5% 0.125 258)` | #7aaefb |
| `action-tint` | `oklch(95.5% 0.019 262)` | #e9f1fd | `oklch(29% 0.07 262)` | #172a4e |
| `signal` | `oklch(57.5% 0.148 42)` | #be5527 | `oklch(70% 0.15 46)` | #e97d46 |
| `signal-hover` | `oklch(52.5% 0.136 42)` | #a94a20 | `oklch(74.5% 0.138 48)` | #f28f5a |
| `on-signal` | `oklch(100% 0 0)` | #ffffff | `oklch(18% 0.02 40)` | #190f0b |
| `signal-text` | `oklch(52.5% 0.136 42)` | #a94a20 | `oklch(76.5% 0.125 48)` | #f3996a |
| `signal-tint` | `oklch(96.5% 0.018 50)` | #fef0e9 | `oklch(27% 0.046 44)` | #391f13 |
| `signal-line` | `oklch(83% 0.075 48)` | #f1b99d | `oklch(43% 0.088 44)` | #773e24 |
| `success` | `oklch(57.5% 0.13 155)` | #218f56 | `oklch(72% 0.15 155)` | #43c07a |
| `success-text` | `oklch(45.5% 0.11 155)` | #06683a | `oklch(80% 0.14 155)` | #6ad895 |
| `success-tint` | `oklch(96% 0.03 155)` | #e3f8e9 | `oklch(27% 0.045 155)` | #122d1d |
| `warning` | `oklch(72% 0.15 75)` | #da950b | `oklch(78.5% 0.145 80)` | #e9ad37 |
| `warning-text` | `oklch(48% 0.105 70)` | #835100 | `oklch(83% 0.13 82)` | #f1bf5b |
| `warning-tint` | `oklch(97% 0.035 88)` | #fff4db | `oklch(28.5% 0.045 75)` | #37270e |
| `danger` | `oklch(56% 0.2 12)` | #ce2854 | `oklch(65% 0.19 12)` | #eb5070 |
| `danger-fill` | `oklch(54% 0.195 12)` | #c52350 | `oklch(54% 0.19 12)` | #c32851 |
| `danger-text` | `oklch(49% 0.18 12)` | #ae1a44 | `oklch(77% 0.12 12)` | #f693a0 |
| `danger-tint` | `oklch(96% 0.018 12)` | #feedee | `oklch(27.5% 0.066 12)` | #42181f |
| `info` | `oklch(56% 0.118 240)` | #1d7cb2 | `oklch(70% 0.125 240)` | #49a8e4 |
| `info-text` | `oklch(47% 0.105 242)` | #106090 | `oklch(79.5% 0.1 238)` | #7cc6f5 |
| `info-tint` | `oklch(96% 0.018 240)` | #e7f4fd | `oklch(27.5% 0.045 242)` | #112a3c |
| `focus` | `oklch(52.5% 0.19 262)` | #2661d6 | `oklch(72% 0.14 262)` | #73a3fc |

Usage rules:

- `canvas` page; `base` card body, sidebar, top bar; `elevated` tray header; `recessed` tracks and wells; `control` inputs; `overlay` menus and dialogs.
- `hairline` for flat dividers and rings; `line` for rings next to a shadow; `line-strong` where the edge must be seen to identify the control (3:1).
- **Default input ring = `line-strong`**, unlike Kumo's 10% ring.
- `danger` for icons and dots, `danger-fill` behind white text.
- `signal`: active route, selected diagram node, eyebrow, brand mark, current step. Never status, never destructive, never a button.
- `text-disabled` is exempt from contrast rules; do not use it for readable text.

Checked contrast (light / dark), no failures across the tested pairs:

| Pair | Ratio |
|---|---|
| text on base | 17.50 / 15.40 |
| text-muted on base; on selected | 5.85 / 7.49; 4.75 / 5.50 |
| text-placeholder on control | 4.76 / 5.20 |
| *text-placeholder, light, on recessed / selected (added by review)* | **4.11 / 3.86: fails.** Use `text-muted` there |
| link on base | 6.94 / 8.09 |
| on-action on action | 5.58 / 4.79 |
| on-signal on signal | 4.65 / 6.72 |
| signal-text on base | 5.70 / 8.36 |
| success, warning, danger, info text on base | 6.89, 6.68, 6.93, 6.78 / 10.36, 10.77, 8.38, 9.82 |
| line-strong on control | 3.37 / 3.25 |
| focus on canvas | 5.30 / 7.78 |

Light `warning` solid is only a dot/icon colour and stays under 3:1 on white, so it always needs a label.

### 8.4 Other tokens

```css
:root {
  color-scheme: light dark;                      /* [data-mode] sets light or dark */

  /* type: OFL fonts, bundled via @fontsource-variable */
  --sy-font-sans: "Inter Variable", Inter, ui-sans-serif, system-ui, sans-serif;
  --sy-font-mono: "Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace;
  --sy-text-2xs: 11px;  --sy-leading-2xs: 16px;  /* chart ticks only */
  --sy-text-xs: 12px;   --sy-leading-xs: 16px;
  --sy-text-sm: 13px;   --sy-leading-sm: 18px;
  --sy-text-base: 14px; --sy-leading-base: 20px;
  --sy-text-lg: 16px;   --sy-leading-lg: 24px;
  --sy-text-xl: 20px;   --sy-leading-xl: 28px;
  --sy-text-2xl: 24px;  --sy-leading-2xl: 32px;
  --sy-text-3xl: 30px;  --sy-leading-3xl: 36px;
  --sy-text-4xl: 44px;  --sy-leading-4xl: 48px;  /* landing, blog title */
  --sy-weight-regular: 400; --sy-weight-medium: 500; --sy-weight-semibold: 600;
  --sy-tracking-display: -0.02em;                /* 30px and up only */

  /* shape */
  --sy-radius-xs: 2px; --sy-radius-sm: 4px; --sy-radius-md: 6px;
  --sy-radius-lg: 8px; --sy-radius-xl: 12px; --sy-radius-2xl: 14px; --sy-radius-full: 999px;

  /* spacing: 4px unit; allowed steps */
  --sy-space-0-5: 2px; --sy-space-1: 4px; --sy-space-1-5: 6px; --sy-space-2: 8px;
  --sy-space-3: 12px;  --sy-space-4: 16px; --sy-space-5: 20px; --sy-space-6: 24px;
  --sy-space-8: 32px;  --sy-space-10: 40px; --sy-space-16: 64px;

  /* sizes */
  --sy-control-xs: 20px; --sy-control-sm: 28px; --sy-control-md: 36px; --sy-control-lg: 40px;
  --sy-row-compact: 32px; --sy-row-default: 40px; --sy-row-relaxed: 48px;
  --sy-sidebar: 256px; --sy-sidebar-icon: 56px; --sy-topbar: 56px; --sy-rail: 300px;

  /* elevation: always paired with a 1px line ring */
  --sy-ring: 0 0 0 1px var(--sy-line);
  --sy-shadow-1: 0 1px 2px light-dark(oklch(20% .01 60 / .06), oklch(0% 0 0 / .40));
  --sy-shadow-2: 0 4px 12px -2px light-dark(oklch(20% .01 60 / .10), oklch(0% 0 0 / .50));
  --sy-shadow-3: 0 16px 32px -8px light-dark(oklch(20% .01 60 / .16), oklch(0% 0 0 / .60));
  --sy-scrim: light-dark(oklch(20% .01 60 / .35), oklch(0% 0 0 / .60));

  /* motion: hover colour is always instant */
  --sy-dur-fast: 120ms; --sy-dur-base: 180ms; --sy-dur-slow: 280ms;
  --sy-ease-out: cubic-bezier(.2, .8, .2, 1);
  --sy-ease-sheet: cubic-bezier(.32, .72, 0, 1);

  /* decoration */
  --sy-dot: light-dark(oklch(20% .01 60 / .13), oklch(96% .004 75 / .13));
  --sy-dot-field: radial-gradient(circle, var(--sy-dot) .75px, transparent 1px) 0 0 / 12px 12px;
  --sy-diamond: 9px; --sy-dash: 4 4;
}
[data-mode="light"] { color-scheme: light; }
[data-mode="dark"]  { color-scheme: dark; }
```

`prefers-reduced-motion`: durations go to 0 except opacity. `prefers-contrast: more`: `hairline` and `line` become `line-strong`. `forced-colors`: keep a real transparent border on ringed controls so an edge survives.

### 8.5 Chart tokens

| Slot | Light | Dark |
|---|---|---|
| 1 blue | `#2f66d6` | `#5b8bf0` |
| 2 burnt orange | `#c2551f` | `#d9692f` |
| 3 teal | `#0c8f7a` | `#1fa58d` |
| 4 ochre | `#b8861a` | `#b88a22` |
| 5 violet | `#8a4fc9` | `#a06ee0` |
| 6 rose | `#c43d6b` | `#d9557f` |

Passes the lightness, chroma, colour-blind (worst adjacent pair 11.1 light, 9.6 dark) and 3:1 checks on `#ffffff` and `#161413` (dark `base` is `#171413`). Order is fixed. **Never cycle**: a 7th series becomes "Other". Rose and ochre sit near danger and warning, so status in charts always carries a label.

- Sequential, low to high. Light: `#dde8fd #a1c2fc #6393ee #2a63d5 #0e388b`. Dark: `#182c53 #234993 #376ed9 #6f9df2 #b5cffc`.
- Grid: 1px dashed `hairline`, horizontal only. Lines 2px. Partial data dashed. Axis text `text-muted`, 11-12px, tabular numbers.

### 8.6 Proof render

A one-page dashboard specimen with these exact colours was rendered in Chrome in both modes and inspected: tray cards, metric strip, chart, table, badges, dot field and diamonds all read correctly. The specimen lives in scratch only and is not part of the repo.

## 9. Registry, CLI, agent docs, lint (V, then what we take)

**Their pipeline**: docs demos -> `demo-metadata.json` -> TypeScript prop extraction + variant objects -> `component-registry.json` (542 KB), `.md`, Zod `schemas.ts` -> docs prop tables, CLI, Figma, deprecation lint.
Registry entry: `name, type, description, importPath, category, props{type, values, descriptions, classes, default, deprecated}, examples, subComponents`; plus a `search` index by category.

| Channel | Theirs | Ours |
|---|---|---|
| CLI | `init`, `blocks`, `add <Block>`, `ls`, `doc <Name>`, `docs`, `migrate`, `ai` | `ls`, `doc`, `add` first. `migrate` when a token is first renamed |
| Install config | `kumo.json` with `blocksDir`, default `src/components/kumo` | Same idea |
| Agent docs | `ai/USAGE.md` in the package, `/llms.txt`, `/llms-full.txt`, `.md` twin of every page, `/skill.md`, `/.well-known/agent-skills/index.json` with digest | `USAGE.md` in the package + a skill file. Others come free with a static docs build |
| Contributor docs | Nested `AGENTS.md` per package | Same |
| Generated UI | `catalog` module: JSON tree validated by generated Zod schemas | Skip |

Kumo's CLI does **not** use the shadcn registry format. `best-practices.md` picks a shadcn registry plus GitHub Packages for this repo. That replaces `add`, so we need no CLI of our own at first.

**Component or block?** Content-agnostic and the same everywhere = component (versioned). A composition you expect to edit = block (copied). Use this split.

**Lint rules** (Oxlint JS plugin). `best-practices.md` recommends plain CSS inside components, not Tailwind. If that holds, apply the colour rules to CSS files (for example with Stylelint) and keep the Tailwind versions for showcase markup.

| Rule | What it does | Take it? |
|---|---|---|
| `no-primitive-colors` | Bans `bg-blue-500` etc. and any token not defined in the theme CSS | Yes, most valuable |
| `no-tailwind-dark-variant` | Bans `dark:` | Yes |
| `enforce-variant-standard` | Requires the variants + defaults exports | Yes, if variants feed the registry |
| `no-deprecated-props` | Reads deprecations from the registry | Later |
| `no-cross-package-imports` | Bans `../../other-package/src` | Yes, or use package `exports` + tsconfig |
| `no-flow-node-custom-render` | Flow-specific | No |

Add our own: no raw hex/oklch outside token files; no Cloudflare strings (`cloudflare|kumo|workers|flare`) in shipped packages.

## 10. What we may reuse

Summary of published terms, not legal advice.

| Item | Allowed? | Condition |
|---|---|---|
| Kumo code (MIT) | Yes, including private and commercial | Keep the MIT notice and copyright line with copied or substantial portions. Put them in `THIRD_PARTY_NOTICES.md` |
| `@cloudflare/kumo` as a dependency | Yes | Same. Not needed for our plan |
| General ideas: tray card, dashed beta badge, density, role tokens | Yes (**A**) | Express them our own way |
| Cloudflare or Kumo names, logos, web badges | No | Logos need written permission. The mark may not be in product names, package names or domains |
| `CloudflareLogo` component and its SVG paths | No | MIT does not grant trademark rights; do not copy the file |
| Flare arcs, cloud, brand gradient, brand palette as identity | No | Implied affiliation |
| Product icons | No | Use Phosphor (MIT, 2.1.10) or Lucide (ISC, 1.96.0) |
| Brand fonts | No | Use Inter, Geist Mono (OFL-1.1) |
| Screenshots | Not in the repo or showcase | Link instead |

The [guidelines](https://www.cloudflare.com/trademark/) allow truthful **word-form** references and forbid implying affiliation, sponsorship or endorsement.
Safe README line: "Switchyard is an independent design system. Its information density and layered cards were inspired by several infrastructure dashboards. It is not affiliated with or endorsed by any of them."
Name Cloudflare only in internal research and in the licence notices.

## 11. Reviewer rubric

Score each 0 (no), 1 (partly), 2 (yes). Pass = 90% with **no zero on a bold item**. Check in light and dark at 1440x900 unless stated.

**Identity and legal**
1. **No Cloudflare or Kumo name, logo, cloud, flare arc or product icon anywhere, including code and metadata.**
2. **No brand hex as a token: `#f6821f`, `#ff5e1f`, `#ff7038`, `#ff6633`, `#fbad41`, `#056dff`.**
3. A person shown the page without context would not think it is a Cloudflare product.
4. Warm neutrals are visible beside pure `#f5f5f5`, without looking beige.

**Colour**
5. **Blue is the only colour for interactive emphasis; at most one primary button per view region.**
6. **Orange marks only identity, live path or current step. Never status, never a button.**
7. Outside data and status, under roughly 5% of the pixels are coloured.
8. **Text meets 4.5:1, control edges and focus 3:1, including on hover and selected rows.**
9. Status always has an icon or word beside the colour.
10. Danger and signal are clearly different side by side.
11. No raw colour outside token files; no `dark:` variants.

**Surfaces and edges**
12. Tray card is right: tinted header strip, body as a separate sheet with its own radius and ring.
13. No card inside a card.
14. Rings, not borders, on shadowed surfaces; no doubled 2px edges where cells meet.
15. Concentric radii: outer = inner + padding when the gap is 8px or less.
16. Flat surfaces have no shadow; menus and dialogs have shadow plus ring.
17. Dark mode: body sheet is lighter than canvas; layers remain visible on a dim screen.

**Type**
18. **UI text is 14px, secondary 12-13px, headings 16px or more.**
19. Weights are 400, 500, 600 only.
20. Headings and labels are sentence case; uppercase only for mono eyebrows.
21. Mono is used for IDs, code, paths, commands, and for nothing decorative in the app.
22. Numbers in tables, metrics and axes are tabular; numeric columns right-aligned.

**Density and layout**
23. Controls are 36px (28px in toolbars) and share a baseline in a row.
24. At 1440x900 the dashboard shows a metric strip, one full chart and at least 5 table rows.
25. Sidebar: 34px rows, quiet icons, sentence-case groups, one obvious active row, child rail.
26. Page header order: breadcrumb, tabs, then a single primary action on the right.
27. Text blocks sit closer to their own content than to the next section.
28. Icons align to the first line of wrapped text.

**Interaction**
29. **Every control has a visible `:focus-visible` ring and works by keyboard.**
30. Hover colour changes are instant.
31. Popups animate within 120-180ms from their trigger; dialogs animate on close too.
32. Reduced motion removes movement.
33. Pointer targets are at least 24x24px, extended invisibly on checkboxes.
34. Loading uses skeletons of the final shape; no layout jump.
35. Empty, error, loading and long-text states exist for each data view.

**Data**
36. Table header stays put; sticky columns are opaque with a fade; selection and bulk actions work.
37. **10,000 rows scroll smoothly (virtualised), with keyboard focus kept.**
38. Chart grid is dashed, horizontal and faint; lines 2px; no more than 6 series.
39. Legend shows name + value; tooltip, crosshair, partial-data and threshold styles present.
40. No dual y-axis; a table view is available.

**Decoration and canvas**
41. Dot fields, diamonds and dashed connectors appear only on landing, docs, empty states and the canvas.
42. Diamonds sit exactly on line intersections, crisp at 1x and 2x.
43. Dots stay behind content and never reduce legibility.
44. Canvas: dot grid scales or fades with zoom; selection handles keep a constant screen size.

**Responsive**
45. 390px: sidebar becomes a sheet, dialogs become bottom sheets, tables scroll inside their card, no page-level sideways scroll.

## 12. Order of work

1. Token source + CSS generator (literal values, both modes) with the contrast pairs of 8.3 as a unit test.
2. `no-raw-colour` and `no-dark-variant` lint.
3. Signature set first: Button, Input, Field, LayerCard-type tray card, Badge, Tabs, Sidebar, Table, MetricStrip. Build the KV-style dashboard page with only these and score it.
4. Overlays: Menu, Select, Combobox, Tooltip, Dialog/Sheet, Toast, Command palette.
5. DataGrid, charts, SplitPane, Tree, Canvas.
6. Decoration kit: `DotField`, `NodeFrame` (diamonds), `Connector`.

## 13. Limits of this research

- The logged-in dashboard was not opened. Its description rests on published screenshots.
- radar.cloudflare.com showed a bot challenge to the headless browser; it was not bypassed. Only the published animation was used.
- Component behaviour was read from source, not tested with assistive technology.
- Test counts, bundle size per component and Figma output were not measured.

## 14. Sources

Kumo [repo](https://github.com/cloudflare/kumo), [npm](https://www.npmjs.com/package/@cloudflare/kumo), [colors](https://kumo-ui.com/colors.md), [chart colors](https://kumo-ui.com/charts/colors.md), [CLI](https://kumo-ui.com/cli.md), [components vs blocks](https://kumo-ui.com/components-vs-blocks.md), [streaming](https://kumo-ui.com/streaming.md), [llms.txt](https://kumo-ui.com/llms.txt), [skill](https://kumo-ui.com/skill.md).
Live CSS and DOM: [cloudflare.com](https://www.cloudflare.com/), [workers.cloudflare.com](https://workers.cloudflare.com/), [developers.cloudflare.com](https://developers.cloudflare.com/).
Brand: [color](https://www.cloudflare.com/brand/color/), [typography](https://www.cloudflare.com/brand/typography/), [design elements](https://www.cloudflare.com/brand/design-elements/), [trademark](https://www.cloudflare.com/trademark/).
Library versions and licences: `npm view`, 2026-12-26.
