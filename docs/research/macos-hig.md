# macOS 27 design language for the web ("Cupertino")

Research date 2026-12-26. Target: macOS 27 "Golden Gate". `000-owner-decisions.md` (Base UI, web only) wins over anything here.

Evidence tags:

- **[HIG]** Apple Human Interface Guidelines, read as JSON from developer.apple.com on this date.
- **[APPLE]** Other Apple text: release notes, WWDC transcript, licence.
- **[MEASURED]** Read from AppKit/SwiftUI on this machine (macOS 27.3 26C62, Xcode 27.3, 2x display), or measured in Chrome 159.
- **[PRESS]** Secondary reporting, not confirmed by Apple text.
- **[ASSUMED]** My judgement. Check against a real window before you treat it as truth.

Limit of the measurements: the screen was locked, so no window screenshot could be taken. Geometry and semantic colours come straight from the framework. Pixel colours marked [MEASURED*] come from `cacheDisplay`, which does **not** composite glass, blur or window shadow. Real glass, shadows, the focus ring and the accent-coloured (key window) controls still need one screenshot session with the screen unlocked. Section 13 lists what to capture.

> **Update by the completeness review:** `tools/native-reference` later rendered real glass, focus rings, accent controls and shadows' parameters without a screen. Where this file and `native-probe.md` differ, **`native-probe.md` wins**; the values below marked *(probe)* were corrected from it and spot-checked against the PNGs. Still open: menu and alert panel material, hover, composited window shadow.

---

> **Changed by owner decision 5 (2026-12-26): no Liquid Glass, the target is macOS 15 Sequoia.** This file describes macOS 27. Read it with this table. The replacement values are in `00-synthesis.md` section 3.
>
> | Section | Still valid |
> |---|---|
> | 1 | 3, 4, 7, 9. **Not** 1, 2, 5, 6; 8 only as a normal reduced-transparency mode |
> | 2 | Background only |
> | 3 Licences, icons; 4 Type | Yes |
> | 5 Colour | Semantic text, separator, row and accent colours yes. Control surfaces (5.2) no |
> | 6 Shape; 7 Metrics | No, except title bar heights, menu row and table row heights, and the advice against `squircle` |
> | 8 Component rules | Behaviour rules yes. Capsules, glass and the 27 sidebar shape no |
> | 9 Behaviour, 10 Motion | Yes, except glass bounce |
> | 11 Liquid Glass | **No, do not build** |
> | 14 Rubric | Yes, with items 1, 2, 4, 20, 21, 22, 23, 25 and 47 replaced as listed in `00-synthesis.md` section 3 |

## 1. The decisions

1. **Target macOS 27, not 26.** Most "macOS" web kits copy Tahoe: 26 px window corners, floating inset sidebar, an icon on every menu item. All three are now wrong.
2. **Window radius 16. Sidebar flush to the window edge, full height. Toolbar 52 high with 36 high capsule groups. Body text 13/16. Push button 24 high.** These five numbers do most of the work.
3. **Do not ship SF Pro or SF Symbols.** Both licences forbid it (section 3). Use the system font stack; on a Mac it *is* SF Pro, with the correct optical size and tracking for free.
4. **Icons: Lucide** as the default set (ISC). Section 3.3.
5. **Glass is for the control layer only**: toolbar groups, sidebar, menus, popovers, alerts. Never on cards, tables, forms or page content.
6. **Glass in three tiers**: solid, blur, refraction. Design the blur tier so it looks finished on its own. Refraction only works in Chromium, and is an opt-in extra.
7. **Model the inactive window from day one.** It is a token layer, not a component detail. Almost no web kit has it, and it is the strongest "this is real" signal.
8. **Give the user a transparency setting.** Safari has no `prefers-reduced-transparency`, and macOS 27 itself has a slider for this. One attribute covers both.
9. **Behaviour matters as much as looks**: arrow cursor, no text selection in chrome, instant hover, keyboard shortcuts, type-to-select, Escape and Return.

---

## 2. What macOS 27 changed over 26

| Area | macOS 26 Tahoe | macOS 27 Golden Gate | Evidence |
|---|---|---|---|
| Window corners | About 26 for toolbar windows, different per window type | **16 for every normal window** (plain, unified, compact, preferences, utility, sheet) | [MEASURED] `_cornerRadius` = 16 for all six. The 26 figure for Tahoe is [PRESS]. One blog says 20; the measurement says 16 |
| Alerts | - | `NSAlert` keeps **26** | [MEASURED] |
| Sidebar | Glass panel floating inside the window, own rounded corners | **Extends to the window's edges**, layered effect gone, content still scrolls behind it | [APPLE] WWDC26 session 289; [MEASURED] glass view at x0 y0, full height, corner 0 |
| Sidebar selection | Regular weight | **Semibold text** on the selected row | [APPLE] session 289 |
| Sidebar icons | Monochrome | **Coloured again, only in the active app** | [HIG] June 2026 sidebar change; "active only" is [PRESS] |
| Toolbar over content | Soft fading blur | **Hard edge** by default when there is free-floating text such as the window title | [APPLE] session 289; [MEASURED] 1 device pixel line at y=52 |
| Toolbar items over the sidebar | No glass | Glass too | [APPLE] session 289 |
| Menus | Icon next to nearly every item | **Symbol icons hidden by default**; keep only where useful | [APPLE] macOS 27 release notes; [HIG] Menus, June 2026 |
| Glass material | Clearer | Diffuses more, darker edge, brighter highlight | [PRESS] MacRumors, 9to5Mac |
| Glass setting | Clear / Tinted switch | **Slider**, clear to fully tinted | [PRESS], several sources agree |
| Glass press | - | Optional subtle **bounce** on click, for controls only | [APPLE] session 289 |
| Shadows | Softer | Stronger window shadow, clearer active window | [PRESS] MacStories, MacRumors |
| Segmented control | One role | New `tabs` role with its **own appearance**, read as tabs by VoiceOver | [APPLE] release notes |
| Disabled checkbox | Tinted | **Not tinted** | [APPLE] release notes |
| Disabled default button | Stayed tinted in betas | Not tinted | [APPLE] release notes |
| Concentric corners | SwiftUI only | AppKit API too (`containerConcentric`, with a minimum radius) | [APPLE] session 289 |
| Touch | No | HIG has guidance for touch "on a Mac that supports it" (28 Oct 2026) | [HIG] Pointing devices |

The last row matters for us: hover-only controls need a second way in, such as the context menu.

---

## 3. Licensing: fonts and symbols

### 3.1 SF Pro: no

From the Apple Font licence on developer.apple.com/fonts [APPLE]:

- "You may not embed the Apple Font in any software programs or other products."
- "...you may not use the Apple Font to, create, develop, display or otherwise distribute any documentation, artwork, **website content** or any other work product."
- "you may not make the Apple Font available over a network where it could be run or used by multiple computers at the same time."

So: no `@font-face` with SF files, no copy in the repo, no CDN link. This holds in a private repo as well. Naming the system font in CSS is different: nothing is distributed, and the browser uses the font that the user's own Mac has.

```css
--font-sans: -apple-system, BlinkMacSystemFont, system-ui, "Inter Variable", "Segoe UI Variable", "Segoe UI", Roboto, sans-serif;
--font-mono: ui-monospace, "SF Mono", Menlo, "Cascadia Mono", Consolas, monospace;
```

Traps:

- `ui-sans-serif`, `ui-rounded`, `ui-monospace` work in **Safari only** (MDN data 8.1.14). In Chrome, mono falls through to `"SF Mono"` if installed, otherwise Menlo.
- `system-ui` before `"Inter Variable"` means Windows gets Segoe, not Inter. That is fine. For identical test screenshots on Linux CI, force Inter with a test-only token.
- Inter (`@fontsource-variable/inter` 6.0.0, OFL-1.1) is the nearest open match, but it is **wider**. Do not tune layouts with it.

### 3.2 SF Symbols: no

Xcode and Apple SDKs Agreement, section 2.10, agreement dated 06/08/2026 [APPLE]: system-provided images "are licensed to You **solely for the purpose of developing Applications for Apple-branded products** that run on the system for which the image was provided". A website runs anywhere, so it is outside that. The HIG also forbids "confusingly similar" images in app icons, logos or trademark use.

Do not export SF Symbols to SVG. Do not use npm packages that contain extracted SF glyphs, whatever licence the package claims. Treat `framework7-icons` (MIT, last changed 2022) as doubtful for the same reason: it is drawn to mimic SF Symbols.

### 3.3 Open icon sets

Versions and licences checked with `npm view` on 2026-12-26. The fit column is [ASSUMED], from knowledge of the sets and not from a pixel comparison.

| Set | Version | Licence | Fit with SF Symbols |
|---|---|---|---|
| **lucide-react** | 1.96.0 | ISC | **Default.** Open outline, round caps, adjustable stroke, huge set, active |
| @phosphor-icons/react | 2.1.10 | MIT | Best where **filled and outline pairs** are needed. Six weights. Slightly friendlier than SF. No release since May 2025 |
| @tabler/icons-react | 3.62.0 | MIT | Good fallback for missing glyphs; close to Lucide |
| ionicons | 8.1.1 | MIT | iOS flavour, 512 grid, clumsy at 16 px |
| @heroicons/react | 2.2.0 | MIT | Too few icons |
| @remixicon/react | 4.9.0 | "Remix Icon License 1.0" | Skip: custom licence |

Rules for making Lucide look right:

- Render at 16 px in lists and menus, 18 in toolbars. Set `absoluteStrokeWidth`, otherwise the stroke shrinks with the icon.
- Start at stroke 1.5 at 16 px and 1.6 to 1.75 at 18 px. The default of 2 on a 24 grid looks heavy next to 13 px text. [ASSUMED]
- SF symbols are **sized by the text**, and their box is wider than tall for many glyphs: at 13 pt regular, `folder` is 18x14, `trash` 15x17, `gearshape` 16x16, `magnifyingglass` 16x15; at 15 pt medium, 21x17, 17x20, 19x19, 18x18 [MEASURED]. So align optically, not by a square box.
- Put icons behind our own names (`icon="trash"`), so the set can be swapped later.
- One of the owner's projects has its own 16 px, 1.5 stroke set (see `consumers.md`). If the owner likes it, it can supply this layer.

---

## 4. Typography

Built-in text styles. The HIG table and AppKit agree on every size and line height [HIG][MEASURED].

| Style | Size / line | Weight | Emphasised | Typical use |
|---|---|---|---|---|
| Large Title | 26 / 32 | 400 | 700 | Onboarding, empty states |
| Title 1 | 22 / 26 | 400 | 700 | Page title inside content |
| Title 2 | 17 / 22 | 400 | 700 | Section title |
| Title 3 | 15 / 20 | 400 | 600 | Sub-section |
| Headline | 13 / 16 | 700 | 800 | Window title, group heading, alert title |
| **Body** | **13 / 16** | 400 | 600 | Default for everything |
| Callout | 12 / 15 | 400 | 600 | Secondary explanation |
| Subheadline | 11 / 14 | 400 | 600 | Toolbar subtitle, table header, sidebar section |
| Footnote, Caption 1 | 10 / 13 | 400 | 600 / 500 | Metadata |
| Caption 2 | 10 / 13 | 500 | 600 | Badges |

- Default is 13, the minimum is **10** [HIG]. macOS has no Dynamic Type, but we should still use `rem`-based tokens so browser text size settings work.
- Menus, title bar and messages are 13; tooltips and palettes 11 [MEASURED].
- Labels use **title case for menu items and buttons**, sentence case for help text [HIG Menus].

**Measured in Chrome 159 against AppKit, same sentence, 2x:**

- Text widths match native to within 1 device pixel at 11, 13, 15, 17, 22 and 26 px. The HIG tracking table (13 pt = -0.08) is already applied by the system font. **Never add `letter-spacing` to system-font text.** Doing so applies it twice.
- `-webkit-font-smoothing: antialiased` makes text too thin. Ink compared to native at 13 px regular: default is 87%, `antialiased` is 75%. White on black: 87% against 66%. **Do not set `antialiased`.** This copy-paste line is a common reason why web text looks weak beside real Mac text.
- This was headless Chrome. Repeat once in headed Chrome and in Safari.

Numbers in tables: `font-variant-numeric: tabular-nums`. Data columns with numbers right-aligned.

---

## 5. Colour tokens

### 5.1 Semantic colours [MEASURED]

Resolved from `NSColor` into sRGB. Use these as the primitive layer.

| Token | Light | Dark |
|---|---|---|
| label | `#000` 0.847 | `#FFF` 0.847 |
| label-secondary, placeholder | `#000` 0.498 | `#FFF` 0.549 |
| label-tertiary | `#000` 0.259 | `#FFF` 0.247 |
| label-quaternary | `#000` 0.098 | `#FFF` 0.098 |
| label-quinary | `#000` 0.047 | `#FFF` 0.047 |
| control-text-disabled | `#000` 0.247 | `#FFF` 0.247 |
| window-bg, text-bg, control-bg | `#FFFFFF` | `#1E1E1E` |
| under-page-bg | `#F6F6F6` | `#282828` |
| separator | `#000` 0.10 | `#FFF` 0.12 |
| grid | `#E6E6E6` | `#1A1A1A` |
| row-alternate | `#F4F5F5` | `#FFF` 0.047 |
| fill 1 / 2 / 3 / 4 / 5 | `#000` 0.098 / 0.078 / 0.047 / 0.027 / 0.008 | `#FFF`, same alphas |
| accent | `#007AFF` | `#007AFF` |
| accent, pressed (`NSColor` effect; a pressed default **button** renders `#006EE6` / `#1987FF`) | `#005CD7` | `#2EA8FF` |
| accent, disabled | `#007AFF` 0.35 | `#007AFF` 0.50 |
| selection (key window) | `#0064E1`, text white | `#0059D1`, text white |
| selection (not key) | `#DCDCDC`, text black | `#464646`, text white |
| text-selection | `#B3D7FF` | `#3F638B` |
| link | `#0068DA` | `#419CFF` |
| focus-ring | `#0067F4` 0.498 | `#1AA9FF` 0.498 |
| find-highlight | `#FFFF00` | `#FFFF00` |

Note: in macOS 27 the light window background is **pure white**, not the old `#ECECEC`. Pressed gets darker in light mode and **lighter** in dark mode.

System hues (light / dark): red `#FF383C`/`#FF4245`, orange `#FF8D28`/`#FF9230`, yellow `#FFCC00`/`#FFD600`, green `#34C759`/`#30D158`, mint `#00C8B3`/`#00DAC3`, teal `#00C3D0`/`#00D2E0`, cyan `#00C0E8`/`#3CD3FE`, blue `#0088FF`/`#0091FF`, indigo `#6155F5`/`#6D7CFF`, purple `#CB30E0`/`#DB34F2`, pink `#FF2D55`/`#FF375F`, brown `#AC7F5E`/`#B78A66`, gray `#8E8E93`/`#98989D`.

System blue (`#0088FF`) is **not** the accent (`#007AFF`). Keep them separate.

### 5.2 Control surfaces [MEASURED*]

| Part | Light | Dark |
|---|---|---|
| Push button, pop-up, segmented track *(probe)* | `#ECECEC` | `#2F2F2F` |
| Segmented, selected, active window *(probe)* | accent `#0077F9` | `#067DFF` |
| Segmented, selected, inactive window *(probe)* | `#CFCFCF` | `#494949` |
| Segmented divider | `#B4B4B4` | `#646464` |
| Text field fill | `#FFFFFF` | `#161616` |
| Text field border (1 px) | `#D9D9D9` | not sampled |
| Slider filled / rest (neutral state) | `#C5C5C5` / `#E6E6E6` | `#515151` / `#343434` |
| Progress fill / track | `#0279FF` / `#F0F0F0` | `#0279FF` / `#303030` |
| Progress fill, inactive window | `#AAAAAA` | `#AAAAAA` |
| Table header line | `#E5E5E5` | `#383838` |
| Toolbar bottom line | `#E5E5E5` | `#2E2E2E` |
| Toolbar capsule fill / hairline (no blur drawn) | `#FBFBFB` / `#C9C9C9` | `#1C1C1C` / `#0D0D0D` |

Buttons in the content area have **no border and no shadow**. They are a flat grey fill. A white button with a border and shadow is the pre-2025 look.

### 5.3 Contrast: where Apple's values fail WCAG AA

| Pair | Ratio | What to do |
|---|---|---|
| label on white / on `#1E1E1E` | 14.9 / 12.2 | Fine |
| secondary on white | **3.95** | Below 4.5. Ship 0.55 alpha (about 4.7) as our default; keep 0.498 in a "faithful" token |
| secondary on `#1E1E1E` | 5.9 | Fine |
| tertiary on white / dark | 1.9 / 2.3 | Disabled or decorative only, never information |
| white on accent `#007AFF` | **4.02** | Use `#0064E1` (5.4) for buttons with 13 px text, or accept for bold large text only |
| white on selection `#0064E1` / `#0059D1` | 5.4 / 6.3 | Fine |
| focus ring over white / dark | **2.2 / 2.6** | Below 3:1. Use full alpha for the ring when `prefers-contrast: more`; consider it always |
| system red as text on white | 3.6 | Darken for text |

HIG asks for 4.5:1 up to 17 pt, or at least a higher-contrast scheme with Increase Contrast on [HIG]. The high-contrast colours are in `native-probe.md` section 3 and `colors.json` (accent becomes `#0040DD` / `#1774DA`, secondary label .757 / .698).

**Accent choices (added by review):** white text on the focused-row colour of the other accents fails AA in light mode for pink 4.27, orange 3.47, yellow 2.08, green 3.29 and graphite 3.95 (dark also fails for orange, yellow and green). Purple 8.39 and red 5.74 pass. So a changeable accent needs its own text colour or a darker fill per accent, checked by the token test.

---

## 6. Shape

### 6.1 Radii

| Element | Radius | Evidence |
|---|---|---|
| Window, sheet, panel | 16 | [MEASURED] |
| Alert | 26 | [MEASURED] |
| Toolbar capsule group | 18 (half of 36) | [MEASURED] |
| Sidebar row selection | 8, continuous curve, inset 10 from the sidebar edge | [MEASURED] |
| Table row (inset style) | 8, inset 10 *(probe)* | [MEASURED] |
| Push button, pop-up, segmented | mini 4, small 5, regular 6, large and extra large capsule *(probe)* | [MEASURED] |
| Alert buttons (28 high, 16 inset in a 26 corner) | 14, capsule *(probe)* | [MEASURED] |
| Menu; highlighted item | 12 with 5 padding; 7 *(probe)* | [MEASURED] |
| Popover | 20 *(probe)* | [MEASURED] |

**Concentric rule** [HIG][APPLE]: inner radius = outer radius - gap, never below a minimum. In CSS:

```css
.child { border-radius: max(var(--radius-min, 4px), calc(var(--container-radius) - var(--container-inset))); }
```

Set `--container-radius` and `--container-inset` on each container. Capsules (toolbar items, switches) stay capsules.

### 6.2 Continuous corners in CSS

Apple's corners are "continuous". I fitted CSS `superellipse()` to the exact path from SwiftUI `RoundedRectangle(style: .continuous)` [MEASURED]:

| CSS | Largest error at radius 16 |
|---|---|
| `border-radius: 16px` | 0.22 px |
| `border-radius: calc(16px * 1.23); corner-shape: superellipse(1.37)` | **0.05 px** |
| `border-radius: 16px; corner-shape: squircle` | **2.5 px, clearly wrong** |

Conclusions:

- A normal `border-radius` is already close. Nobody will spot 0.2 px on a control.
- **Never use the `squircle` keyword** for this. It is far too square.
- Use the fitted form only on radius 16 and up, as progressive enhancement. Support: Chrome 139, Safari 27.3, Firefox preview only (MDN data 8.1.14).

```css
@supports (corner-shape: superellipse(1.37)) {
  .window { border-radius: calc(var(--radius-window) * 1.23); corner-shape: superellipse(1.37); }
}
```

Do not add JavaScript squircle libraries (`@squircle-js/react`, `figma-squircle`): they clip shadows and cost layout work for no visible gain.

---

## 7. Metrics

### 7.1 Controls [MEASURED]

Height per `controlSize`, in points = CSS px.

| Control | mini | small | **regular** | large | extra large |
|---|---|---|---|---|---|
| Push button, pop-up, segmented, stepper | 16 | 20 | **24** | 28 | 36 |
| Text field | 19 | 22 | **24** | 24 | 24 |
| Search field *(probe)* | 16 | 20 | **24** | 28 | 36 |
| Combo box | 16 | 20 | **24** | 28 | 36 |
| Checkbox, radio | 12 | 14 | **16** | 18 | 18 |
| Slider knob, width x height *(probe)* | 16x12 | 18x14 | **20x16** | 24x20 | 24x20 |
| Spinner | 10 | 16 | **32** | 32 | 32 |
| Font size | 9 | 11 | **13** | 13 | 13 |

- Switch *(probe)*: 36x16, 44x20, **54x24**, 64x28, 80x36 from mini to extra large. HIG says to use a *mini* switch in grouped form rows.
- Pointer targets: 28x28 default, **20x20 minimum** on macOS [HIG Accessibility]. For touch screens add a 44 px hit area under `@media (pointer: coarse)` without growing the visible control.
- Button padding: "Button" at 13 px is 64.5 wide in regular, 68.5 large, 76.5 extra large. That is about 11 to 12 px on each side in regular.

### 7.2 Window and toolbar [MEASURED]

Real 900 x 480 `NavigationSplitView` window with unified toolbar, 220 px sidebar:

| Item | Value |
|---|---|
| Toolbar height | **52** with a normal unified toolbar; 40 unified compact; 32 plain title bar |
| Traffic lights | 14 x 14, x = 19 / 42 / 65 (23 step), top 19 in unified. Compact: x = 12, top 13. Plain title bar: x = 9, top 9 |
| Toolbar capsule | 36 high, 8 from the top, radius 18. A single icon is 36 x 36. Two icons share one capsule, 73 wide |
| Gap between capsules | 8 |
| Trailing margin | 8 |
| Title | Starts 20 px after the sidebar edge. Title 13 bold, subtitle 11, together 30 high, leading-aligned |
| Sidebar toggle | In the toolbar area **over the sidebar**. SwiftUI puts it at the right end, 8 from the edge; the AppKit probe window has it directly after the traffic lights (x 95) |
| Sidebar | x0 y0, full window height, behind the toolbar. Content starts at 52 |
| Sidebar divider | Hairline, half a point |
| Sidebar row | 32 high in SwiftUI, selection inset 10 on both sides (content inset 16) |
| Sidebar section header | 19 high, 11 px type; 13 extra space before the next section |
| Table row / header | 24 / 28 |
| Table cell inset, gap between columns | 16 from the table edge, 17 |
| Sidebar min width / inspector width | 144 / 270 fixed (AppKit defaults) |
| Resize divider | 1 pt visible [HIG]; give it an invisible grab zone of about 9 px [ASSUMED] |

Row height by system icon size is **24 / 32 / 40** with 11 / 13 / 15 px text *(probe)*; a source list that does not follow the system size stays at 24. Offer 24 / 32 / 40 as small / medium / large sidebar density, 32 as default; people can pick the size in System Settings [HIG].

### 7.3 Menus, popovers, alerts, scrollbars [MEASURED]

- **Menu**: item 24 high, separator block 11, vertical padding 5, section header 24. Type 13.
- **Popover**: arrow takes 13 px. Glass background.
- **Alert** *(probe)*: 260 wide, 64 px app icon at the **top left** (20, 20), title 13 bold at y 100, message 13, all **left-aligned**, capsule buttons 110x28, 16 inset, 8 apart. Cancel left, default right.
- **Menu text** starts at 28 from the panel edge; highlighted item inset 5 *(probe)*.
- **Overlay scrollbar**: 17 wide lane, knob 6 wide, inset 3. Legacy knob is 11.

---

## 8. Component rules

### Windows
- States: **key** (accepts input), **main**, **inactive**. Inactive windows show grey traffic lights and stop using see-through materials [HIG].
- Do not put important actions at the bottom of a window or sidebar [HIG].
- Only draw a window frame when the page really shows a window (demo, desktop shell, canvas). A normal web app should **fill the browser viewport**: sidebar, toolbar and content, no fake traffic lights. HIG warns that imitated window frames that are not perfect "make your app feel broken".

### Toolbars [HIG]
- Three zones. Leading: back, sidebar toggle, title. Centre: common actions. Trailing: inspector toggle, search, More, primary action.
- At most about three groups. Do not mix text buttons and icon buttons in one capsule.
- Icons have **no own border or background**; the capsule is the container.
- One prominent (accent-filled) action at most, at the trailing end.
- Title under 15 characters, and never the app name.
- Every toolbar command must also exist elsewhere: a menu, a shortcut, or a command palette on the web. Overflow goes to a `>>` menu automatically.
- Search sits at the trailing end, or at the top of the sidebar if it filters the sidebar.

### Scroll edge
- Under a toolbar with a title or a pinned table header: hard edge, i.e. an almost opaque toolbar with a hairline. Otherwise soft fade.
- One edge effect per pane, equal heights over panes, and only when content is actually behind it [HIG].

### Sidebars
- At most two levels. Deeper data needs a content list between sidebar and detail [HIG].
- Selected row: rounded inset fill and semibold text. Icons in the accent colour while the window is active. Fixed icon colours only when the colour has a meaning (Mail's VIP star) [HIG].
- Never hidden by default. Offer a toolbar button plus a shortcut. Collapse by itself on narrow windows.

### Inspectors
- Trailing pane, 270 wide, toggled from the trailing side of the toolbar. Small controls, labels at 11. Shortcut `Option-Command-I` clashes with browser devtools; use another one.

### Menus
- Title case. No articles. `…` (one character) when more input is needed. Shortcut at the right in secondary colour, order **⌃⌥⇧⌘** then the key [order ASSUMED from system menus].
- Icons: for all items in a group or none; default none [HIG 2026].
- Unavailable items are dimmed, **not removed**. A menu with only disabled items still opens.
- Checkmark in a leading column for on state. One submenu level, up to about five items.
- Behaviour: open on **mouse down**, allow press-drag-release to choose, keep a safe triangle toward an open submenu, wrap or stop at the ends like native, type to select. The highlighted item uses the accent fill with white text; hover has no fade.
- Context menus list what is relevant to the item, and hide the irrelevant.
- A pop-up button shows the current value with up/down chevrons and opens **over** the button with the current item aligned to it. A pull-down opens below.

### Sheets, alerts, popovers
- A sheet is a card over its **own window**, which dims. Other windows stay usable [HIG]. On the web: scope the overlay to the window element, not always the page.
- Default button on the trailing side, Cancel on the leading side of it. `Return` = default, `Escape` and `Command-Period` = cancel. Never make Cancel the default. A destructive alert always has a Cancel button.
- Name buttons with verbs ("Delete"), not OK / Yes / No.
- One popover at a time, arrow pointing to its source, closes on outside click. Never use a popover for a warning.

### Lists and tables
- Column header click sorts; second click reverses. Columns can be resized. Zebra rows for wide tables. Hierarchies use an outline with disclosure triangles [HIG].
- **No hover background on rows.** Selection is the only row highlight.
- Selection: click, Shift-click range, Command-click toggle, drag, `Command-A`, arrow keys with Shift, Home/End, type-to-select. Focused list = accent fill and white text; unfocused = grey fill and normal text. **Exception: a sidebar selection is always grey with semibold text and accent-coloured icons, also in the active window** *(probe)*.
- Zebra stripes continue below the last row to fill the empty space (seen in the measured render).

### Forms
- Labels right-aligned to a column with a colon, or grouped boxes like System Settings with label left and control right.
- Checkbox for normal settings. Switch only to stress a setting or a whole group. Radio for 2 to 5 options, pop-up button for more [HIG].
- Changes apply at once in settings; no Save button.

### Focus
- Text and search fields: focus **ring**. Lists and collections: **highlighted row**, not a ring [HIG].
- Tab reaches text fields and lists by default; buttons and switches only when "Keyboard navigation" is on. **On the web, keep every control reachable with Tab** (accessibility), but show rings on buttons only with `:focus-visible`.
- Ring: colour from 5.1, follows the control's radius, drawn outside, appears with a short shrink. It is a 3 px band outside plus half a pixel inside, `#80B3FA` on white and `#1C648E` on dark *(probe)*.

### Segmented control or tabs
- Two looks since 27: value choice (for example text alignment) and `tabs` (switching views). Give the component a `role` prop: `radiogroup` against `tablist`.

---

## 9. Behaviour that makes or breaks it

### 9.1 Pointer [HIG]

| Situation | CSS cursor |
|---|---|
| Buttons, menus, rows, tabs, checkboxes, sidebar | **`default`** |
| Text links to a page or document | `pointer` |
| Editable or selectable text | `text` |
| Pane or column divider | `col-resize` / `row-resize` |
| Window edges | `ew-resize`, `nwse-resize` and so on |
| Pan a canvas: ready / dragging | `grab` / `grabbing` |
| Marquee on an image or canvas | `crosshair` |
| Drag with Option / not allowed | `copy` / `not-allowed` during a drag only |
| Disabled control | `default`, **never** `not-allowed` |

### 9.2 Base CSS

```css
.cupertino {
  cursor: default;
  -webkit-user-select: none; user-select: none;      /* chrome is not selectable */
  font: 400 13px/16px var(--font-sans);
  color-scheme: light dark;
  /* no letter-spacing, no -webkit-font-smoothing */
}
.cupertino :is(input, textarea, [contenteditable], [data-selectable]) { -webkit-user-select: text; user-select: text; cursor: text; }
.cupertino a[href] { cursor: pointer; }
.cupertino :is(button, [role="button"]) { -webkit-tap-highlight-color: transparent; }
.cupertino img { -webkit-user-drag: none; }
```

Mark article text, message bodies, table values that people copy, error text and identifiers as `data-selectable`. A blog page is content: it must be selectable.

### 9.3 Hover, press and time
- Filled buttons, pop-ups and checkboxes: **no hover change** in the content area. Toolbar items and borderless buttons: hover does show a subtle fill.
- Pressed state appears on mouse **down**, at once, without a transition in.
- Moving through a menu or list is **instant**. No colour transitions on hover. `transition: all .2s` everywhere is the classic web tell.
- Tooltips: delayed, 11 px, no arrow, near the pointer. Once one is shown, neighbours show quickly. Delay about 1 s first, then short [ASSUMED].

### 9.4 Scrolling
- Use **native scrolling**. No scroll-jacking and no JavaScript scrollbars.
- **Do not style scrollbars on macOS.** Any `::-webkit-scrollbar` rule turns the overlay scrollbar into an always-visible space-taking one [ASSUMED: known WebKit and Chromium behaviour, not re-tested]. The default setting is "automatic", which gives overlay bars with a trackpad.
- Test with both "always" and "automatic" scrollbars; use `scrollbar-gutter: stable` only for panes that jump.
- `overscroll-behavior: contain` on every pane keeps the bounce but stops scroll chaining. `none` kills the rubber band, so avoid it. Chrome bounces nested scrollers since about version 145 (the PSA is certain, the version number comes from one blog).
- The body itself should not scroll in an app shell: `height: 100dvh; overflow: hidden`.

### 9.5 Keyboard

| Keys | Action | Web note |
|---|---|---|
| `⌘,` | Settings | Free in Chrome, Safari takes it |
| `⌘F` / `⌥⌘F` | Find / go to search field | `⌘F` may be taken over only for a virtualised list |
| `⌘N` `⌘T` `⌘W` `⌘Q` | New, tab, close, quit | **Browser owns these.** Do not show them in a web app |
| `⌘Z` / `⇧⌘Z` | Undo / redo | |
| `⌘A` / `⇧⌘A` | Select all / none | Inside the focused list only |
| `⌘⌫` | Delete item | |
| `⌃⌘S` | Toggle sidebar | [ASSUMED] system convention |
| `Space` | Quick Look preview / press a button | |
| `Return` / `Esc` / `⌘.` | Default / cancel / cancel | |
| `⌃Tab` | Next group of controls | Browser owns it |
| `←` `→` in an outline | Collapse, expand | |

Show glyphs (⌘ ⌥ ⇧ ⌃) on a Mac and `Ctrl+` elsewhere. Bind to `metaKey` on a Mac, `ctrlKey` elsewhere.

### 9.6 Inactive window

What changes, active to inactive [MEASURED*] unless noted:

- Traffic lights: colour to pale discs with a thin edge, `#EAEAEE` in the light and `#4A4A4A` in the dark capture *(probe)*. In colour they were `#F3756C`, `#FBC533`, `#77CC52` in this uncomposited render. On hover, all three show their glyphs.
- Title: label to a clearly dimmer grey. Toolbar icons dim. Search icon stayed.
- Progress bar: accent to `#AAAAAA`. Accent-filled buttons, switches, checkboxes, sliders become **neutral grey**.
- Selection: accent with white text to `#DCDCDC` / `#464646` with normal text.
- Sidebar icons: lose colour [PRESS]. Glass becomes more solid [HIG]. The shadow is smaller [ASSUMED].
- Content text does **not** dim.

Implementation: an attribute on the window root and variable overrides, so that components never look at focus themselves.

```css
[data-window]              { --accent-fill: var(--accent); --sel-bg: #0064E1; --sel-fg: #fff; --chrome-fg: var(--label); }
[data-window="inactive"]   { --accent-fill: var(--fill-neutral); --sel-bg: #DCDCDC; --sel-fg: #000; --chrome-fg: var(--label-tertiary); --glass-alpha: 1; }
/* list not focused, window active: same grey selection */
[data-window] [role="listbox"]:not(:focus-within) { --sel-bg: #DCDCDC; --sel-fg: #000; }
```

Set it from `window` `focus` / `blur` plus `document.hasFocus()`. Ignore a blur caused by focus moving into our own iframe. Provide a `forceActive` prop for screenshots. There is no general `:window-inactive` selector for page content.

---

## 10. Motion

Spring values read from SwiftUI [MEASURED]. Mass is 1. Response equals duration.

| Name | Response | Damping ratio | Bounce | Stiffness | Damping |
|---|---|---|---|---|---|
| `spring` = `smooth` (default) | 0.5 | 1.0 | 0 | 157.9 | 25.13 |
| `snappy` | 0.5 | 0.85 | 0.15 | 157.9 | 21.36 |
| `bouncy` | 0.5 | 0.7 | 0.3 | 157.9 | 17.59 |
| `interactiveSpring` | 0.15 | 0.85 | 0.15 | - | - |
| `easeInOut` | 0.35 s | cubic-bezier(.42,0,.58,1) | | | |
| Core Animation / AppKit default | 0.25 s | | | | |

As CSS, computed from those equations. `linear()` works in Chrome 113, Safari 17.2, Firefox 112.

```css
--spring-smooth: linear(0,.067,.206,.36,.502,.622,.718,.793,.849,.892,.923,.945,.961,.973,.981,.987,.991,.994,.996,.997,1);      /* 670ms */
--spring-snappy: linear(0,.064,.205,.368,.523,.657,.764,.845,.904,.945,.972,.989,.999,1.004,1.006,1.006,1.006,1.005,1.004,1.003,1); /* 640ms; 320ms for response .25; 190ms for .15 */
--spring-bouncy: linear(0,.084,.269,.477,.666,.817,.924,.992,1.029,1.044,1.045,1.039,1.03,1.02,1.012,1.006,1.002,1,.998,.998,1);   /* 730ms */
```

The time in the comment is the settle time, not the response. A spring of 0.5 s *feels* like 0.5 s but needs 0.67 s in CSS.

What to animate. Times are [ASSUMED]; start here and compare to native video:

| Event | Motion |
|---|---|
| Menu opens | None, or under 60 ms. Closing: about 150 to 200 ms fade. A chosen item blinks once first |
| Popover | Scale from the arrow, 200 to 250 ms snappy; out about 150 ms fade |
| Sheet | 300 to 350 ms smooth |
| Alert | Slight scale 0.96 to 1 with fade, about 200 ms |
| Sidebar, inspector toggle | Width, 250 to 300 ms smooth; content resizes along |
| Switch, segmented thumb | 200 to 300 ms snappy; thumb becomes glass while dragged |
| Disclosure triangle | 90 degree rotation, 200 ms |
| Hover, list selection, focus change by arrow keys | **None** |

- HIG: avoid motion on frequent interactions; keep it brief; let people interrupt it.
- Animate `transform` and `opacity`. Never blur radius.
- `prefers-reduced-motion: reduce`: replace moves by a short cross-fade and drop bounce. Do not remove feedback.

---

## 11. Liquid Glass on the web

### 11.1 What it is
Glass has two variants. **Regular** blurs and adjusts brightness, and is right for nearly everything. **Clear** is very transparent, only over rich media, with a 35% dark layer behind it when the content is bright [HIG]. Small glass items may flip between light and dark with what is behind them; large ones such as sidebars are more opaque and do not. Prominent = tint the **background**, not the icon.

### 11.2 Browser support

MDN data 8.1.14 (17 Dec 2026) and WebKit Bugzilla, both checked today:

| Feature | Chrome | Safari | Firefox |
|---|---|---|---|
| `backdrop-filter: blur()` | 76 | 18 (9 with `-webkit-`) | 103 (some GPUs from 123) |
| `backdrop-filter: url(#svg)` rendered | **Yes** (seen working in 159) | **No**, bug 245510 open; patches posted July and Sept 2026 | No (reported) |
| `prefers-reduced-transparency` | 118 | **No** | Behind a flag |
| `prefers-contrast` | 96 | 14.1 | 101 |
| `corner-shape` | 139 | 27.3 | Preview |
| Anchor positioning | Yes | 27 | Yes, with a note |

`CSS.supports("backdrop-filter", "url(#x)")` reports true in browsers that draw nothing. Do not trust it.

### 11.3 Tiers

| Tier | When | Look |
|---|---|---|
| 0 Solid | Reduced transparency, more contrast, inactive window, print, no support | Opaque surface, hairline, small shadow |
| **1 Blur (default)** | Everywhere | Blur, saturation, high-opacity tint, edge light, dark hairline, shadow |
| 2 Refraction | Chromium, opt-in, small fixed-size controls | Tier 1 plus lens at the rim |

macOS 27 glass is **more diffuse** than 26, so a good tier 1 is closer to the real thing now than it was a year ago. The strong bent-edge look in most demos is not what a Mac toolbar shows.

### 11.4 Tier 0 and 1, tested in Chrome 159

```css
.glass { position: relative; isolation: isolate; border-radius: var(--r, 18px); }
.glass::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none;
  background: rgb(var(--glass-rgb, 255 255 255) / var(--glass-alpha, .72));
  -webkit-backdrop-filter: blur(12px) saturate(1.8);
  backdrop-filter: blur(12px) saturate(1.8);
  box-shadow:
    inset 0 0 0 .5px rgb(255 255 255 / .6),     /* light rim */
    inset 0 1px 1px  rgb(255 255 255 / .7),     /* top highlight */
    0 0 0 .5px rgb(0 0 0 / .18),                /* dark edge, new in 27 */
    0 1px 2px  rgb(0 0 0 / .06),
    0 6px 18px rgb(0 0 0 / .10);
}
:root[data-transparency="reduced"] .glass::before,
[data-window="inactive"] .glass::before { --glass-alpha: 1; backdrop-filter: none; -webkit-backdrop-filter: none; }
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .glass::before { --glass-alpha: 1; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 0 0 0 1px var(--label-secondary); }
}
```

The numbers (12 px, 1.8, .72, shadows) are [ASSUMED] starting values. Measured glass uses blur 5 plus an inner fill blur of 8 and saturation 1.2 (`native-probe.md` 7.2), so start from blur 8 to 12 and saturate 1.2 and compare with `button.glass*` and `windows/*`. Dark mode: `--glass-rgb: 40 40 40`, inner rim about .12 white, outer edge .5 black.

Suggested alpha: toolbar capsule .72, menu and popover .80 to .85, sidebar .85 to .92, alert .90.

**The user setting**: `data-transparency="clear | default | tinted | reduced"` on the root, mapped to `--glass-alpha`. It mirrors the macOS 27 slider and is the only way to serve Safari users who need less transparency.

### 11.5 Why the filter goes on `::before`
An element with `backdrop-filter`, `filter`, `opacity` below 1, a mask, `clip-path` or a blend mode becomes a *backdrop root*: glass nested inside it cannot see the page behind it. This is why a glass menu inside a glass toolbar turns muddy or transparent. With the filter on a pseudo-element, children are not inside it. Also portal menus and popovers to the body or the top layer. While fading glass in, animate opacity on the pseudo-element with care: the blur can pop.

### 11.6 Tier 2 refraction
Method, after kube.io and tested here: build a displacement map with red = x shift, green = y shift, 128 = neutral; bend only within the outer 10 to 14 px rim; feed it through `feImage` into `feDisplacementMap` with `color-interpolation-filters="sRGB"`; then `backdrop-filter: url(#lens) blur(3px) saturate(1.6)`. In Chrome 159, `url()` and `blur()` in one declaration works. Keep it in its own rule, since Firefox is reported to drop the whole declaration.

Limits: the map must match the element size in pixels, so rebuild on resize; displacement is 8-bit; cost follows area. Detect Chromium in script (`navigator.userAgentData?.brands`), not with `@supports`. A `data:` image needs `img-src data:` in a CSP, and one consumer has a strict CSP, so **tier 2 must be a separate, optional export**.

Recommendation: ship tier 0 and 1 in version one. Add tier 2 only to the switch thumb, slider thumb and a showcase page.

### 11.7 Performance and legibility
- Cost follows covered **area** and how much moves underneath, not the number of elements. Avoid blur behind a full-size, constantly updating table.
- Limit to roughly: toolbar groups, sidebar, one open menu or popover. In a canvas app, make floating panels nearly solid.
- Do not stack glass on glass.
- NN/g's criticism of iOS 26 applies directly: low contrast over busy content, floating controls that cover content, motion for its own sake, crowded targets. Test each glass surface over white, black, a photo and dense text, and require 4.5:1 for its text.

---

## 12. Why web copies look fake

From reading three public kits' source (`vite-tahoe-ui`, `liquid-glass-ui`, `liquidglass-ui`, all with 0 stars), and the behaviour lists by Evil Martians and others. Counts are plain text matches in the CSS and TypeScript.

| Tell | Seen | Fix |
|---|---|---|
| Hand cursor on buttons | 9, 32 and 41 matches in the three kits | `cursor: default` |
| No inactive window state | 0 matches for `hasFocus` or `:window-inactive` in all three | Section 9.6 |
| Tahoe numbers sold as macOS 27 | `--lg-radius-window: 26px` in a kit that says "macOS 27" | 16 |
| Controls too large | Medium button 34 high, small 28 | 24 regular |
| Pill shape everywhere | Same kit | Capsule only in toolbars, switches, large buttons |
| Hover zoom | `hover:scale-105`, `scale(1.06)` | None |
| `transition-all` | 8 and 3 matches | Only named properties, none on hover |
| `"SF Pro Display"` by name | All three | `-apple-system` picks the optical size itself |
| Glass on content cards | Common | Control layer only |
| Fractional type sizes 12.5, 11.5, 10.5 | Same kit | The styles in section 4 |

Further tells, from experience [ASSUMED]:

- Fake traffic lights on a web page that has no window. Flat `#FF5F57` dots 12 px wide are the old look; they are 14 px now.
- Purple and blue gradient wallpaper to show off the blur.
- Grey `#F5F5F7` page background from apple.com. That is the **marketing site**, not macOS.
- 16 px body text, 1.5 line height, 24 px card padding, rounded shadow cards for everything.
- Selected sidebar row in a pale blue web tint with a left bar.
- Custom scrollbars, sticky blur header with no hairline, spinners instead of instant local response.
- Buttons in the wrong order (primary left), "OK / Cancel" with no Return and Escape.
- A right-click that shows the browser menu on app rows.

---

## 13. How to climb from "similar" to "native"

1. **Unlock the screen once** and capture real windows (the terminal already has screen recording permission). Per state: light and dark; key, inactive; accent button normal, pressed, disabled; switch and checkbox on; focus ring; open menu with a highlighted item; popover; sheet; alert; sidebar with a selected row; toolbar over white, over text, over a photo. Save under `tools/native-reference`.
2. Build the same screen in the showcase at the same size and 2x.
3. Compare in this order: geometry (edges within 1 px), text position (baseline within 0.5 px), flat colours (within 2 per channel), then glass and shadow by eye in a flicker comparison. Do not use one image-difference number for glass; it punishes the right look over a different background.
4. Score with the rubric. Fix the lowest-scoring group first.
5. Freeze a component when it is right. Keep the native capture next to its visual test.
6. Repeat for each macOS release. Put all values in tokens named by role, with the macOS version in one place.

---

## 14. Native feel rubric

For a reviewer with a screenshot or a live page. **S** = visible in a screenshot. **L** = needs the live page. Weight 1 to 3.

Score each item: pass = full weight, partly = half, fail = 0, not present = leave out of both totals.
**Result = points / possible x 100.**

| Score | Meaning |
|---|---|
| 90 to 100 | Passes as native at first and second look |
| 75 to 89 | Good. A Mac user notices something after a minute |
| 60 to 74 | "Mac-inspired" |
| Below 60 | A web page with a theme |

**Gates.** If one fails, the score is capped at 70: items 1, 13, 25, 33, 41. If item 47 or 48 fails, the page cannot be released, whatever the score.

### A. Window and layout

| # | Check | How | W |
|---|---|---|---|
| 1 | No fake window frame around a full-page app. If a window is drawn, its corner radius is 16 | S | 3 |
| 2 | Traffic lights 14 px, 23 px apart, first at x 19 / y 19 with a unified toolbar | S | 2 |
| 3 | Sidebar is flush: touches top, left and bottom. No gap, no own rounded corners | S | 3 |
| 4 | Toolbar 52 high; groups are 36 high capsules, 8 apart, 8 from the edge | S | 2 |
| 5 | Toolbar and content are separated by a hairline when content scrolls under a title | S/L | 2 |
| 6 | Title 13 bold, leading-aligned next to the sidebar; subtitle 11 below it | S | 2 |
| 7 | Dividers are hairlines of about 10% black (12% white in dark), not solid grey lines | S | 1 |
| 8 | Panes resize by dragging the divider, and the sidebar can be hidden and shown | L | 2 |
| 9 | The page body never scrolls in an app layout; only panes do | L | 2 |
| 10 | Nested corners are concentric: inner radius = outer - gap | S | 2 |

### B. Type and icons

| # | Check | How | W |
|---|---|---|---|
| 11 | Body and control text is 13 px, nothing below 10 | S | 3 |
| 12 | Computed `font-family` starts with the system font; no SF font file in the network tab | L | 3 |
| 13 | No SF Pro file and no SF Symbols glyph is shipped anywhere | L | 3 |
| 14 | No `letter-spacing` and no `font-smoothing: antialiased` on system text | L | 1 |
| 15 | Hierarchy comes from weight and label colour, not from many sizes. At most 4 sizes on a screen | S | 2 |
| 16 | Icons are one family, one stroke weight, optically equal to the text beside them | S | 2 |
| 17 | Title case on buttons and menu items; `…` where more input follows | S | 1 |

### C. Colour and material

| # | Check | How | W |
|---|---|---|---|
| 18 | Content background is white / `#1E1E1E`, not tinted grey or blue-black | S | 2 |
| 19 | One accent colour, used only for the default action, selection, on-state, links and focus | S | 2 |
| 20 | Content buttons are flat grey fills: no border, gradient or shadow | S | 2 |
| 21 | Glass appears only on the control layer; none on cards, tables or forms | S | 3 |
| 22 | Glass has a dark outer hairline and a light inner rim, and diffuses what is behind it | S | 2 |
| 23 | No glass on glass; menus opened from glass bars look right | S/L | 1 |
| 24 | Dark mode is designed: surfaces get lighter with elevation, pressed gets lighter, no pure black | S | 2 |

### D. Controls and data

| # | Check | How | W |
|---|---|---|---|
| 25 | Regular controls are 24 high (28 large, 20 small). Nothing above 36 | S | 3 |
| 26 | Button, field, pop-up and segmented control in one row have equal height and baseline | S | 2 |
| 27 | Pop-up buttons show up/down chevrons and open over the current value | S/L | 1 |
| 28 | Default button is at the trailing side, Cancel directly before it, one accent button only | S | 2 |
| 29 | Table rows 24 high, header 28 with 11 px type, numbers right-aligned and tabular | S | 2 |
| 30 | Selected rows are inset with rounded corners; table and sidebar both use this | S | 2 |
| 31 | Menu items 24 high, shortcut glyphs at the right, no icons unless useful and uniform per group | S | 2 |
| 32 | Checkboxes for ordinary settings; switches only for emphasised ones | S | 1 |

### E. Pointer and hover

| # | Check | How | W |
|---|---|---|---|
| 33 | Arrow cursor on every button, tab, row and menu. Hand only on real links | L | 3 |
| 34 | Labels, buttons and sidebars cannot be text-selected by dragging; content can | L | 2 |
| 35 | Filled buttons and rows do not change on hover; toolbar items show a subtle fill | L | 2 |
| 36 | Hover and selection changes are instant; no fade, zoom or lift | L | 2 |
| 37 | Press feedback appears on mouse down | L | 1 |
| 38 | Right-click on an item opens its own context menu; in text, copy still works | L | 2 |
| 39 | Overlay scrollbars and the bounce are native; no styled scrollbars | L | 2 |
| 40 | Menus open on mouse down and allow press-drag-release; submenus survive a diagonal move | L | 1 |

### F. Window state and keyboard

| # | Check | How | W |
|---|---|---|---|
| 41 | When the browser window loses focus, accent colours, selection and title go grey | L | 3 |
| 42 | A list that is not focused shows a grey selection; a focused one the accent with white text. Sidebars are always grey | L | 2 |
| 43 | Arrow keys, Shift and Command selection, `⌘A` and type-to-select work in lists | L | 3 |
| 44 | Return triggers the default button and Escape closes the top layer only. Focus returns to the opener | L | 3 |
| 45 | Text fields show an accent focus ring outside the border that follows the radius; lists show the row highlight instead | S/L | 2 |
| 46 | Tooltips are delayed, small, without an arrow, and include the shortcut | L | 1 |

### G. Access and motion

| # | Check | How | W |
|---|---|---|---|
| 47 | Text has 4.5:1 contrast, also on glass over a busy background. All controls reachable by keyboard, with names | L | 3 |
| 48 | Reduced transparency, more contrast and reduced motion each give a complete, solid interface | L | 3 |
| 49 | Transitions use springs of 0.2 to 0.5 s response, can be interrupted, and never delay input | L | 2 |
| 50 | No motion on frequent actions such as hover, selection, tab change by key or opening a menu | L | 2 |
| 51 | Hit targets are at least 20 px, 28 preferred; 44 on touch. Hover-only controls have another way in | L | 1 |
| 52 | At 400 px, 900 px and 2000 px wide the layout is still sensible: sidebar collapses, toolbar overflows, text columns stay readable | S/L | 2 |

Reviewer output: item number, result, one line of evidence (measured value or element), and the fix. Measure in devtools rather than guess from pixels. Check the page in light and dark, active and inactive: four captures per page.

Quick script for the live checks:

```js
const vis = [...document.querySelectorAll('button,[role=button],[role=tab],[role=option],[role=menuitem],summary')];
({
  handCursor: vis.filter(e => getComputedStyle(e).cursor === 'pointer').length,
  tooTall: vis.filter(e => e.offsetHeight > 36).length,
  selectable: vis.filter(e => getComputedStyle(e).userSelect !== 'none').length,
  transitionAll: [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return s.transitionProperty === 'all' && s.transitionDuration !== '0s'; }).length,
  glassCount: [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).backdropFilter !== 'none' || getComputedStyle(e, '::before').backdropFilter !== 'none').length,
  fontSizes: [...new Set([...document.querySelectorAll('body *')].filter(e => e.innerText?.trim()).map(e => getComputedStyle(e).fontSize))],
  bodyScrolls: document.scrollingElement.scrollHeight > innerHeight,
})
```

---

## 15. Open points

1. Menu and alert panel material, hover, and the look of composited window shadows: need captures with the screen unlocked. The rest of the first list is now in `native-probe.md`.
2. Images with Increase Contrast or Reduce Transparency on; only the colours are known.
3. Refraction in Safari 27.3 and Firefox was checked through the bug tracker and articles, not by running it here.
4. Whether `corner-shape` clips `backdrop-filter` and shadows correctly in Safari 27.3: not tested.
5. Whether a window that is drawn on a web page counts as copying Apple's trade dress is a legal question that I did not research. Safe habits: no Apple logo, no Apple app icons, no "macOS" in the product name.

---

## 16. Sources

**Apple**
- HIG pages: [Materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Windows](https://developer.apple.com/design/human-interface-guidelines/windows), [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars), [Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars), [Menus](https://developer.apple.com/design/human-interface-guidelines/menus), [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets), [Popovers](https://developer.apple.com/design/human-interface-guidelines/popovers), [Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts), [Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables), [Toggles](https://developer.apple.com/design/human-interface-guidelines/toggles), [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection), [Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards), [Pointing devices](https://developer.apple.com/design/human-interface-guidelines/pointing-devices), [Scroll views](https://developer.apple.com/design/human-interface-guidelines/scroll-views), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Color](https://developer.apple.com/design/human-interface-guidelines/color), [Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols)
- [macOS 27 release notes](https://developer.apple.com/documentation/macos-release-notes/macos-27-release-notes), [AppKit updates](https://developer.apple.com/documentation/updates/appkit), [Adopting Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass)
- [WWDC26 session 289, Modernize your AppKit app](https://developer.apple.com/videos/play/wwdc2026/289/)
- [Fonts and the font licence](https://developer.apple.com/fonts/), [Xcode and Apple SDKs Agreement](https://www.apple.com/legal/sla/docs/xcode.pdf)
- Tip: HIG pages are plain JSON at `https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json`; documentation pages also exist as `.md`.

**Web platform**
- [MDN browser compat data](https://github.com/mdn/browser-compat-data) 8.1.14, [caniuse data](https://github.com/Fyrd/caniuse), [WebKit bug 245510](https://bugs.webkit.org/show_bug.cgi?id=245510)
- [kube.io: Liquid Glass in CSS and SVG](https://kube.io/blog/liquid-glass-css-svg/), [Support, performance, fallbacks](https://liquidglassdesign.com/blog/liquid-glass-web-performance-fallbacks)
- [Chromium PSA on nested overscroll](https://groups.google.com/a/chromium.org/g/blink-dev/c/0rMc8bTNVCo), [nerdy.dev on the same](https://nerdy.dev/overscroll-effects-on-nested-scrollers-in-all-browsers)

**Reviews and criticism**
- [MacStories macOS 27 review](https://www.macstories.net/stories/macos-27-the-macstories-review/3/), [MacRumors on Liquid Glass in Golden Gate](https://macrumors.com/2026/06/09/macos-golden-gate-liquid-glass/), [MacRumors on menu icons](https://macrumors.com/2026/06/11/macos-27-golden-gate-menu-items/), [9to5Mac](https://9to5mac.com/2026/06/09/macos-27-golden-gate-includes-these-changes-that-tahoe-critics-will-appreciate/), [Cult of Mac](https://www.cultofmac.com/news/liquid-glass-changes-ios-27-macos-27)
- [NN/g: Liquid Glass Is Cracked](https://nngroup.com/articles/liquid-glass), [Evil Martians: make any app look like a macOS app](https://evilmartians.com/chronicles/how-to-make-absolutely-any-app-look-like-a-macos-app)
- Kits read: [vite-tahoe-ui](https://github.com/chicunic/vite-tahoe-ui), [liquid-glass-ui](https://github.com/2218342221/liquid-glass-ui), [liquidglass-ui](https://github.com/nitinkanish/liquidglass-ui)
