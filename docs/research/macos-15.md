# macOS 15 Sequoia look: build spec for "Cupertino"

Date 2026-12-26. Follows owner decision 5: no Liquid Glass, target is macOS 15. This file replaces every Liquid Glass or macOS 27 look value in `macos-hig.md`, `native-probe.md` and `hillclimb.md` (exact list in part 5). Points are CSS px.

## 0. Evidence and labels

Every value is **MEASURED (file)**, **SOURCED (URL)** or **ASSUMED**. In tables a label in the header or in the line above holds for the whole table unless a cell says otherwise.

| Short name | Meaning |
|---|---|
| **C:name** | `tools/native-reference/output/legacy-sdk15/`: `controls/<scheme>/<name>.png`, `windows/<scheme>/<name>.png`, `layers/`, or the JSON. AppKit 27 drawing the old style. 2x, no wallpaper tint. "C:push" means the light and dark `button.push.*` files |
| **G:Name** | A **genuine macOS 15.0 screenshot**: `https://media.512pixels.net/downloads/macos-screenshots/15/15-Sequoia-<Name>.png`, listed on [512 Pixels, Aqua Screenshot Library](https://512pixels.net/projects/aqua-screenshot-library/macos-15-sequoia/). 2x, lossless, with the window shadow as alpha. I converted the display profile to sRGB before I measured. 46 images |
| **HIG-2025** | Apple's guidelines before Liquid Glass, from the Internet Archive: `https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json` |

Three facts explain nearly every difference between C and G:

1. **Controls are right.** Push, default, pop-up, checkbox, radio, field, focus ring, help button and mini switch in C match G within about 2/255.
2. **Chrome is not.** Windows, alerts and sidebars in C still have macOS 27 geometry (part 3).
3. **Wallpaper tint.** Real windows mix in 5% (light) or 10% (dark) of the desktop colour. C has the layer but no wallpaper, so its greys are neutral and lighter. G was shot on the default dark forest wallpaper, so its greys are about 9 levels darker and slightly warm. The web has no wallpaper: this spec uses neutral greys at the brightness that people see in G.

**Weak spot:** the G set has only one dark image (`Accents-Dark-Blue`) and few dark parts. Dark accent controls come from C alone.

---

## 1. Tokens

### 1.1 Surfaces

| Token | Light | Dark | Evidence |
|---|---|---|---|
| `--window` body of settings, dialogs | `#ECECEC` | `#282828` | MEASURED. `NSColor.windowBackgroundColor` is `#ECECEC` / `#323232` (C controls). G:Settings-Sound reads `#EDECEC`, dark G:Accents-Dark-Blue `#2A2A28`. The untinted material is `#F6F6F6` / `#282828` (C:settings) |
| `--content` lists, text, tables | `#FFFFFF` | `#1E1E1E` | MEASURED (C:browser, G:Finder-Home light) |
| `--toolbar` title bar and toolbar | `#F3F3F3` | `#363636` | MEASURED (G:Finder-Home `#F3F3F3`, G:Accents-Dark-Blue `#363635`). Untinted C light is `#FDFDFD` |
| `--chrome-inactive` toolbar and sidebar of an inactive window | `#F0F0F0` opaque | `#282828` opaque | MEASURED (C:browser-inactive). G light `#E7E7E6`, dark `#2A2A28` |
| `--sidebar` opaque fallback | `#E4E4E4` | `#2A2A2A` | ASSUMED: middle of C (`#E9E9E9` / `#282828`) and G (`#E1E0DF` / `#2A2A28`) |
| `--list-pane` middle list (Notes, Mail) | `#FFFFFF` | `#212121` | MEASURED (G:Notes, G:Accents-Dark-Blue `#21211F`) |
| `--under-page` | `#F6F6F6` | `#282828` | MEASURED (`colors.json`) |
| `--panel` sheet, alert, popover, opaque fallback | `#E0E0E0` | `#2E2E2E` | Light MEASURED (G:Print footer, G:Mail-Alert `#E0E0DF`); dark ASSUMED |
| `--menu` opaque fallback | `#E4E4E4` | `#2C2C2C` | ASSUMED, near G:Contacts `#DEDDDD` / G:Accents-Dark-Blue `#292C2B`, which are tinted |

**Control test backgrounds stay `#ECECEC` / `#323232`,** because C draws all controls on those. Use them in the fidelity tests, also in dark, where the real page is `#282828`.

Never `#F5F5F7`: that is the grey of apple.com, not of the system. [ASSUMED]

### 1.2 Text, lines, fills

MEASURED (`output/colors.json`; these semantic colours did not change with the new design, and C controls render with them).

| Token | Light | Dark |
|---|---|---|
| `--label` | `rgb(0 0 0/.847)` = `#262626` on white | `rgb(255 255 255/.847)` |
| `--label-2` | `/.498` (ship `.55` for contrast, see `macos-hig.md` 5.3) | `/.549` |
| `--label-3` disabled, placeholder | `/.259` | `/.247` |
| `--label-4` | `/.098` | `/.098` |
| `--separator` | `rgb(0 0 0/.10)` | `rgb(255 255 255/.10)` (C:box.separator) |
| `--fill-1 .. 5` | black `.098 .078 .047 .027 .008` | white, same |
| `--row-stripe` | `#F4F5F5` | `rgb(255 255 255/.047)` = `#292929` |
| `--link` | `#0068DA` | `#419CFF` |
| `--text-selection` | `#B3D7FF` | `#3F638B` |

Title and toolbar text is lighter than `--label` because of vibrancy: darkest pixel `#484848` on `#F3F3F3`, so use `rgb(0 0 0/.70)`. MEASURED (G:Safari-v18-Settings, G:Finder-Home). Dark: `rgb(255 255 255/.80)` ASSUMED. Inactive title: `rgb(0 0 0/.30)` ASSUMED; dark `#6C6C6A` MEASURED (G:Accents-Dark-Blue).

### 1.3 Accent and selection

| Token | Light | Dark | Evidence |
|---|---|---|---|
| `--accent` | `#007AFF` | `#007AFF` | MEASURED (`colors.json`; G:Notes) |
| `--accent-from`, `--accent-to` default button, pop-up cap | `#2891FF`, `#007AFF` | `#1769E6`, `#145ECD` | Light MEASURED (C, G:Print `#2991FF` to `#007AFF`). Dark MEASURED (C only) |
| `--accent-press-from`, `--accent-press-to` | `#147DEB`, `#0066EB` | `#24A0F3`, `#1F92E5` | MEASURED (C:button.default) |
| `--accent-fill` slider, progress | `#0A82FF` | `#1769E6` | MEASURED (C:slider, C:progressBar) |
| `--row-selected` focused list or table | `#0064E1`, white text | `#0059D1`, white text | MEASURED (C:browser, G:Finder-Go-To and G:Force-Quit `#0064E1`) |
| `--row-selected-idle` list not focused, or inactive window | `#DCDCDC`, `--label` | `#464646`, `--label` | MEASURED (C, `colors.json`) |
| `--sidebar-selected` sidebar has focus | `#3E92FC`, white text and icon | `#2B7BE8`, white | Light MEASURED (G:Settings-Sound, G:Disk-Utility, G:Keychain-Access). Dark ASSUMED |
| `--sidebar-selected-idle` focus elsewhere | `rgb(0 0 0/.10)` | `rgb(255 255 255/.10)` | MEASURED (G:Finder-Home `#C9C9C8` on `#E1E0DF`; C `#D0D0D0` on `#E9E9E9`; C dark `#414141`) |
| `--menu-selected` | `#3E92FC`, white | `#2165D1`, white | MEASURED (G:Contacts, G:Print; G:Accents-Dark-Blue) |

White on `#3E92FC` is 3.1:1 and on the light default gradient 3.2 to 4.0. Both fail WCAG AA. Keep the decision from `00-synthesis.md`: ship the darker gradient `#0F70F0` to `#0064E1`, use `#0064E1` for menu and sidebar selection, and offer the native values as the "faithful" set. Score fidelity with the faithful set.

System hues, light / dark. SOURCED ([HIG-2025 color](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/color.json), table "macOS system colors"). These replace the 26/27 palette:

| | Default | Increased contrast | | Default | Increased contrast |
|---|---|---|---|---|---|
| red | `#FF3B30` / `#FF453A` | `#D70015` / `#FF6961` | blue | `#007AFF` / `#0A84FF` | `#0040DD` / `#409CFF` |
| orange | `#FF9500` / `#FF9F0A` | `#C93400` / `#FFB340` | indigo | `#5856D6` / `#5E5CE6` | `#3634A3` / `#7D7AFF` |
| yellow | `#FFCC00` / `#FFD60A` | `#A05A00` / `#FFD426` | purple | `#AF52DE` / `#BF5AF2` | `#AD44AB` / `#DA8FFF` |
| green | `#28CD41` / `#32D74B` | `#007D1B` / `#31DE4B` | pink | `#FF2D55` / `#FF375F` | `#D30F45` / `#FF6482` |
| mint | `#00C7BE` / `#66D4CF` | `#0C817B` / `#66D4CF` | brown | `#A2845E` / `#AC8E68` | `#7F6545` / `#B59469` |
| teal | `#59ADC4` / `#6AC4DC` | `#008299` / `#5DE6FF` | gray | `#8E8E93` / `#98989D` | `#69696E` / `#98989D` |
| cyan | `#55BEF0` / `#5AC8F5` | `#0071A4` / `#70D7FF` | | | |

### 1.4 Radii

| Element | Radius | Evidence |
|---|---|---|
| **Window, sheet, alert, popover** | **10** | MEASURED: corner fit 9.9 to 10.0 on 12 G windows, alerts, sheets, and G:Calendar popover. SOURCED: "from 10-point on previous versions of macOS to 26-point in Tahoe" ([Macworld](https://www.macworld.com/article/3296283/macos-tahoes-enormous-window-corner-radii-make-so-much-sense-now.html)). C says 16 and 26: wrong |
| Menu | 6 | MEASURED (G:Contacts, fit 6 to 6.5) |
| Menu highlight | 4 | MEASURED (G:Contacts) |
| Push, pop-up, segmented pill: mini / small / regular / large | 3 / 4 / 5 / 6 | MEASURED: fits 2.9, 3.75, 5.0, 6.0 (C:button.default) |
| Segmented track, regular | 6 | MEASURED (C:segmented.selectOne) |
| Pop-up cap | 4 | MEASURED (C, G:Safari-v18-Settings) |
| Checkbox: mini / small / regular / large | 1.5 / 2.5 / 3.5 / 4.5 | MEASURED (C:checkbox.default) |
| Text field | 0 | MEASURED (C:textfield, G:Safari-v18-Settings) |
| Search field | 6 | MEASURED (C:searchfield, G:Settings-Sound), plus or minus 1 |
| Toolbar item, selected | 6 | MEASURED (G:Finder-Home, G:Notes) |
| Sidebar and table selection, stripes | 5 | MEASURED (C, G:Finder-Home) |
| Group box, form card | 6 | MEASURED (C layers `box.primary`, `settings`; G:Settings-Sound) |
| Tooltip | 4 | ASSUMED |

Use plain `border-radius`. Apple's curve is "continuous", but at 10 px or less the difference is under 0.2 px. Never the `squircle` keyword.

### 1.5 Shadows

A CALayer shadow radius is a Gaussian sigma, so CSS blur is twice that. The first two rows were fitted on the alpha channel of G images.

| Token | Light | Dark | Evidence |
|---|---|---|---|
| `--shadow-window` | `0 18px 40px rgb(0 0 0/.40)` | same, `.70` | Light MEASURED (5 G windows, rms .005). Dark MEASURED in the AppKit request (`native-probe.md` 6.3), not in pixels |
| `--shadow-popup` menu, popover | `0 4px 16px rgb(0 0 0/.25)` | same, `.30` | Light MEASURED (G:Contacts, G:Calendar, rms .004). Dark as above |
| `--shadow-window-inactive` | `0 7px 16px rgb(0 0 0/.22)` | same, `.45` | MEASURED request only (`native-probe.md` 6.3) |
| `--rim` outer edge, add to all three | `0 0 0 .5px rgb(0 0 0/.15), 0 0 0 1px rgb(0 0 0/.05)` | `0 0 0 .5px rgb(0 0 0/.85)` | Light MEASURED (G). Dark MEASURED as near black (G:Accents-Dark-Blue), alpha ASSUMED |
| `--rim-inner` | `inset 0 .5px 0 rgb(255 255 255/.55), inset 0 1px 0 rgb(255 255 255/.2)` | `inset 0 0 0 1px rgb(255 255 255/.18), inset 0 .5px 0 rgb(255 255 255/.15)` | MEASURED (G:Finder-Home; G:Accents-Dark-Blue: `#4B4B4B` over `#1E1E1E`, `#7E7E7D` over `#363635` at the top) |

A sheet has the same shadow as a window. MEASURED (G:Print).

### 1.6 Materials: plain blur, nothing else

MEASURED (C layers, `native-probe.md` 7.1). Only for sidebar, menu, popover, tooltip and title bar. The exact native recipe is blur 30, saturate, tint, clamp; the web version is one tint over a blur.

| Material | Light tint | Dark tint | Filter | Fallback |
|---|---|---|---|---|
| Sidebar | `rgb(231 231 231/.90)` | `rgb(44 44 44/.82)` | `blur(30px) saturate(2.2)` | `--sidebar` |
| Menu | `rgb(231 231 231/.765)` | `rgb(45 45 45/.72)` | `blur(30px) saturate(2.1)` | `--menu` |
| Popover, alert | `rgb(233 233 233/.635)` | `rgb(45 45 45/.62)` | `blur(30px) saturate(2)` | `--panel` |
| Title bar, toolbar | `rgb(253 253 253/.80)` | `rgb(60 60 60/.80)` | `blur(30px)` | `--toolbar` |
| Table header | `rgb(255 255 255/.80)` | `rgb(30 30 30/.80)` | `blur(30px)` | `--content` |

```css
.material::before {               /* on ::before, so nested blur keeps working */
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit;
  background: var(--material-solid);
}
@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  :root:not([data-transparency="reduced"]) .material::before {
    background: var(--material-tint);
    -webkit-backdrop-filter: var(--material-filter); backdrop-filter: var(--material-filter);
  }
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .material::before { background: var(--material-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
[data-window="inactive"] .material-chrome::before { background: var(--chrome-inactive); -webkit-backdrop-filter: none; backdrop-filter: none; }
```

- Default for the web: **sidebar and toolbar opaque**, menu and popover blurred. A native sidebar blurs the desktop, and a page has no desktop behind it, so a blur there shows nothing. [ASSUMED]
- Inactive windows drop the see-through effect. SOURCED ([HIG-2025 windows](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/windows.json)).

### 1.7 Control sizes

MEASURED (C, all sizes; regular confirmed in G where that control appears). Height of the visible shape.

| Control | mini | small | **regular** | large |
|---|---|---|---|---|
| Push, default, pop-up, pull-down | 13 | 16 | **20** | 28 |
| Font | 9 | 11 | **13** | 13 |
| Text field: layout / visible fill | 15 / 11 | 19 / 16 | **21 / 19** | 21 / 19 |
| Search field: layout / fill | 17 / 13 | 19 / 16 | **22 / 20** | 30 / 28 |
| Segmented | 15 | 18 | **22** | 30 |
| Checkbox, radio | 10 | 12 | **14** | 16 |
| Switch, knob | 26x15, 13 | 32x18, 16 | **38x22, 20** | as regular |
| Slider knob | 13 | 16 | **20** | 20 |
| Stepper | 9x13 | 11x16 | **13x20** | as regular |
| Progress bar | 3 | 3 | **6** | 6 |
| Spinner | 10 (determinate 16) | 16 | **32** | 32 |

There is no "extra large" step on macOS 15: C draws it as large. Alert buttons are 28 high; sheet and window buttons are 20 (G:Finder-Empty-Trash, G:Print). For WCAG 2.5.8 keep 24 px spacing between targets, or use `large` on touch.

### 1.8 Window, sidebar, list metrics

| Item | Value | Evidence |
|---|---|---|
| Title bar, title only | 28 | MEASURED (C window-metrics, G:Safari-v18-Settings) |
| **Unified toolbar** | **52** | MEASURED (C, G:Finder-Home) |
| Unified compact / expanded / preference tabs / utility panel | 38 / 56 / 80 / 19 | MEASURED (C window-metrics) |
| Traffic lights | disc 12, step 20 (gap 8). First disc at x 20, y 20 in a 52 bar; x about 10, y 8 in a 28 bar | MEASURED (G:Activity-Monitor, C) |
| ... light: red, yellow, green | `#FE5F59`, `#FFC02E`, `#27CC40`; 0.5 px edge `#E14037`, `#E09D1C`, `#1CA926` | MEASURED (G) |
| ... dark | `#F75D55`, `#F6B72E`, `#29C23F`, no edge | MEASURED (G:Accents-Dark-Blue) |
| ... inactive, or a disabled light | `#D0D0D0`, edge `#AEAEAE` / `#4D4D4D` | MEASURED (G, C) |
| Window title, no subtitle, in a 52 bar | 15, semibold | MEASURED: text widths in G:Settings-Sound, G:Disk-Utility, G:Finder-Home match SF 15 semibold within 0.8 px |
| Window title with subtitle, or in a 28 bar | 13 bold; subtitle 11 regular | MEASURED (G:Activity-Monitor, G:Safari-v18-Settings) |
| Toolbar bottom line | 0.5 px `rgb(0 0 0/.15)` / `#000000` | MEASURED (C:browser, G:Finder-Home) |
| Toolbar item | 28 high hit area, about 37 to 40 wide, icon about 18, no border | MEASURED (G:Notes, G:Finder-Home). "toolbar items don't include a bezel" SOURCED ([HIG-2025 toolbars](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/toolbars.json)) |
| Sidebar rows small / medium / large | 24 / **28** / 32; text 11 / **13** / 15; icon 16 / 20 / 24 | SOURCED ([HIG-2025 sidebars](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/sidebars.json)); MEASURED (C) |
| Sidebar x positions | selection inset 10; section header text **16**; icon 19; row text 40 | MEASURED (G:Finder-Home, G:Disk-Utility) |
| Sidebar section header | 11 semibold, `--label-3` to `--label-2`, about 14 extra above a next section | MEASURED (G:Finder-Home) |
| Sidebar edge | 1 px `#D2D2D2` / `#000000`. Real light also has a 3 px soft inner shadow | MEASURED (C, G) |
| Table row / header | 24 (plain 17) / 28 | MEASURED (C) |
| Table inset style | selection inset 10, text at 16, first row 5 down, column gap 17 | MEASURED (C) |
| **Menu** item / vertical padding / separator block | **22 / 5 / 11** | MEASURED (G:Contacts, G:Print). `window-metrics.json` says 24: wrong |
| Menu text x | 24 with a check column, 14 without; shortcut 14 from the right | MEASURED (G) |
| Menu bar | 24 | MEASURED (G:Finder-Menu), plus or minus 1. C says 30: wrong |
| Alert | 260 wide | MEASURED (G:Finder-Empty-Trash, 260x236) |

### 1.9 Type and motion

- **Type:** use the scale in `macos-hig.md` 4 and `native-probe.md` 4 unchanged (13/16 body, 11/14 subheadline, 10 minimum). MEASURED there; "10 pt in macOS" as minimum SOURCED ([HIG-2025 typography](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/typography.json)).
- **Motion:** use the springs in `macos-hig.md` 10. They were read from SwiftUI on macOS 27, so for 15 they are ASSUMED. Times (all ASSUMED): menu opens at once, closes in 150 ms; popover 200 ms; sheet 300 ms from under the title bar; alert 200 ms; sidebar 250 ms; switch and segment 200 ms. Nothing on hover, press or selection.
- **Tooltip delay:** 1500 ms, SOURCED from a [single forum post](https://discussions-jp-prz.apple.com/thread/254867361), so weak; about 100 ms for a neighbour, ASSUMED.

---

## 2. Recipes per control

### 2.0 Shared parts, and how good they are

The control faces in C are bitmaps, so I read pixel columns and rows and fitted the shadows. I then rendered the main recipes in Chromium at 2x and compared with C. Text, glyph and unrelated segments were masked. Unit: levels of 255, over the control plus 3 px around it.

```css
:root {                                   /* light; tested on #ECECEC */
  --face: #FFFFFF; --face-press: #F0F0F0; --face-off: #F6F6F6;
  --edge:     0 0 0 .5px rgb(0 0 0/.05), 0 .5px 0 rgb(0 0 0/.03), 0 .5px 1.5px rgb(0 0 0/.27);
  --edge-off: 0 0 0 .5px rgb(0 0 0/.025), 0 .5px 0 rgb(0 0 0/.02), 0 .5px 1.5px rgb(0 0 0/.135);
  --edge-accent: 0 0 0 .5px rgb(0 122 255/.03), 0 .5px 0 rgb(0 122 255/.02), 0 .5px 1.5px rgb(0 122 255/.27);
  --ring: rgb(0 103 244/.498);
}
.dark {                                   /* tested on #323232 */
  --face: #656565; --face-press: #7C7C7C; --face-off: #4C4C4C;
  --edge:     0 0 0 .5px rgb(0 0 0/.09), 0 1px 1px rgb(0 0 0/.125), inset 0 .5px 0 rgb(255 255 255/.2), inset 0 1px 0 rgb(255 255 255/.04);
  --edge-off: 0 0 0 .5px rgb(0 0 0/.045), 0 1px 1px rgb(0 0 0/.06), inset 0 .5px 0 rgb(255 255 255/.085), inset 0 1px 0 rgb(255 255 255/.02);
  --edge-accent: 0 0 0 .5px rgb(0 0 0/.09), 0 1px 1px rgb(0 0 0/.2), inset 0 .5px 0 rgb(255 255 255/.3), inset 0 1px 0 rgb(255 255 255/.06);
  --ring: rgb(26 169 255/.498);
}
```

| Recipe | Mean error light / dark | 95th percentile light / dark |
|---|---|---|
| Push, regular | 0.80 / 0.35 | 4 / 2 |
| Push pressed; disabled | 1.06 / 0.39; 0.63 / 0.25 | 4 / 1; 3 / 1 |
| Default | 1.72 / 1.40 | 5 / 5 |
| Checkbox off; on | 0.81 / 1.10; 2.63 / 1.18 | 4 / 3; 10 / 6 |
| Radio off; on | 0.79 / not run; 2.32 / 3.99 | 5; 7 / 35 (dot antialiasing) |
| Switch off; on | 0.89 / 0.80; 2.55 / 1.94 | 6 / 6; 8 / 12 |
| Text field | 0.74 / 0.16 | 0 / 1 |
| Segmented, first segment | 1.32 / 1.26 | 4 / 5 |
| Slider | 0.34 / 0.07 | 2 / 0 |

The largest single errors (20 to 60, up to 90 for the radio dot) sit on corner pixels. **All shadows are inside or within 2 px of the shape.** A soft shadow that you can see as a shadow is wrong.

**Recipes not in this table were read from pixels but not rendered back.**

**Focus ring.** MEASURED (C focused files; G:Safari-v18-Settings has the same 3 px plus half a pixel geometry, with `#84ABF2` on the tinted body). A 3 px band outside the shape plus 0.5 px inside, same corner shape, on top of the shadow. Reads `#76A9F0` on `#ECECEC`, `#80B3FA` on white, `#266E98` on `#323232`.

```css
:focus-visible { outline: 3.5px solid var(--ring); outline-offset: -.5px; }
```

Its contrast is 2.2:1 on white, 2.0 on the window, 2.3 in dark. Use full alpha under `prefers-contrast: more`.

**State rules for all controls.** MEASURED (C, `inactive` files; G:Mail)

- **Inactive window:** neutral controls do not change. Accent controls lose the accent and look like the neutral ones.
- **Disabled:** fill `--face-off`, half shadow, text `--label-3`. A disabled default button is a disabled plain button.
- **Pressed:** darker in light, **lighter** in dark. Same shadow. No move, no scale.
- **Hover:** no change on bordered controls [ASSUMED; no hover capture exists].

### 2.1 Push button
MEASURED (C:button.push, G:Print, G:Safari-v18-Settings)
```css
.btn { height: 20px; padding: 0 12px; border: 0; border-radius: 5px; font: 400 13px/20px var(--font); color: var(--label); background: var(--face); box-shadow: var(--edge); }
.btn:active { background: var(--face-press); }
.btn:disabled { background: var(--face-off); box-shadow: var(--edge-off); color: var(--label-3); }
```
"Button" is 61 wide in regular. Sibling gap 12 in windows and sheets (G:Print), 8 in alerts. A destructive button in a window is a plain button. In an alert its text is red. Help button: 20 round, same paint, `?`.

### 2.2 Default button
MEASURED (C:button.default; light confirmed by G:Print, dark not confirmed)
```css
.btn[data-default] { color: #fff; background: linear-gradient(var(--accent-from), var(--accent-to)); box-shadow: var(--edge-accent); }
.btn[data-default]:active { background: linear-gradient(var(--accent-press-from), var(--accent-press-to)); }
[data-window="inactive"] .btn[data-default], .btn[data-default]:disabled { /* exactly 2.1, dark text */ }
```
The light shadow is **blue**, not grey: `#BBD5F0` directly below. In an alert: 28 high, r6, no shadow.

### 2.3 Pop-up and pull-down button
MEASURED (C:popup, G:Safari-v18-Settings)
- Body: as push, 20 high, r5, text left at 8 to 9, room for the cap at the right.
- Cap: square of **height minus 4** (16 in regular, 24 large, 12 small, 9 mini), inset 2, r4, `linear-gradient(var(--accent-from), var(--accent-to))`, `box-shadow: var(--edge-accent)`. White chevrons, 1.5 stroke: up and down for a pop-up, one down for a pull-down.
- Pressed: body `--face-press`. Disabled or inactive window: **no cap fill**, chevrons in label colour.
- Combo box: field body with r5, 20 high, same cap with one chevron.
- In settings forms (G:Settings-Sound): **no body at all**, value text right-aligned, then a 16x16 grey tile, r4, `rgb(0 0 0/.05)` / `rgb(255 255 255/.10)`, with dark up and down chevrons.

### 2.4 Text field
MEASURED (C:textfield, G:Safari-v18-Settings)
```css
.field { height: 21px; padding: 1px; }                      /* layout box; visible fill is 19 high */
.field > .well { height: 19px; padding: 0 3px; border-radius: 0; background: #fff;
  box-shadow: 0 .5px 0 rgb(0 0 0/.24), 0 0 0 .5px rgb(0 0 0/.08), 0 1px 0 rgb(0 0 0/.12); }
.dark .field > .well { background: #3C3C3C;
  box-shadow: inset 0 -.5px 0 #676767, inset 0 -1px 0 #4C4C4C, inset 0 .5px 0 #4C4C4C, inset .5px 0 0 #464646, inset -.5px 0 0 #464646, inset 0 2px 1px rgb(0 0 0/.08); }
```
Disabled: `#F6F6F6`, edge alphas halved / `#373737`. Placeholder `--label-3`. Focus: ring around the well, ring corner about 3. The caret is the accent colour. Square corners are right; do not round them.

### 2.5 Search field
MEASURED (C:searchfield; toolbar and sidebar variants G:Finder-Home, G:Settings-Sound)
- In content: 22 layout, 20 fill, r6, same edges as the text field, magnifier at the left in `--label-2`, clear button a filled grey circle.
- **In a toolbar:** 28 high, r6, **no fill**, 1 px border `#E7E7E7` / `#434343`.
- At the top of a settings sidebar: 28 high, r6, fill `rgb(0 0 0/.05)` with a thin border.
- Never a capsule.

### 2.6 Checkbox and radio
MEASURED (C:checkbox, C:radio; light confirmed in G)
```css
.check { width: 14px; height: 14px; border-radius: 3.5px; background: #fff;
  box-shadow: inset 0 0 0 .5px rgb(0 0 0/.14), inset 0 .5px .5px rgb(0 0 0/.08), inset 0 .5px 2px rgb(0 0 0/.13); }
.dark .check { background: linear-gradient(#515151, #6C6C6C); box-shadow: var(--edge); }
.check[data-checked] { background: linear-gradient(#2790FF, #027BFF); box-shadow: 0 0 0 .5px rgb(0 122 255/.02), 0 .5px 1px rgb(0 122 255/.2); }
.dark .check[data-checked] { background: linear-gradient(#177AE4, #156ECD); box-shadow: var(--edge-accent); }
.radio { border-radius: 50%; }  .radio[data-checked]::after { /* white dot, 6px, centred */ }
```

| State | Light | Dark |
|---|---|---|
| Off, pressed | `#F2F2F2` | `#7C7C7C` |
| On, pressed | `#137CEB` to `#0067EB` | `#247AF3` to `#2072E6` |
| Disabled | `#F6F6F6`, mark `#B8B8B8` | `#424242` to `#4F4F4F` |
| On, inactive window | off look, mark `#262626` | off look, mark `#E7E7E7` |

Gap to label 6. Label 13. On a popover or alert the unchecked box is a flat grey fill without a border (G:Calendar).

### 2.7 Switch
MEASURED (C:switch.default; mini confirmed by G:Settings-Accessibility)
```css
.switch { width: 38px; height: 22px; border-radius: 11px; background: #D4D4D4; box-shadow: inset 0 0 0 .5px rgb(0 0 0/.03); }
.switch::after { width: 20px; height: 20px; inset: 1px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 .5px rgb(0 0 0/.05), 0 .5px 1.5px rgb(0 0 0/.22); }
.switch[data-checked] { background: linear-gradient(#0279FA, #258EFB); }        /* lighter at the bottom */
.dark .switch { background: #474747; box-shadow: inset 0 0 0 .5px rgb(255 255 255/.14); }
.dark .switch::after { background: #CCCCCC; box-shadow: 0 .5px 1px rgb(0 0 0/.2); }
.dark .switch[data-checked] { background: linear-gradient(#156ECD, #177AE4); box-shadow: inset 0 0 0 .5px rgb(255 255 255/.17); }
```
On in an inactive window: `#B0B0B0` / `#656565`. Disabled on `#80B9F6` / `#245385`, disabled off `#E5E5E5` / `#383838`, knob `#F6F6F6` / `#656565`. Settings rows use the **mini** switch, 26x15. The knob is a circle, never a capsule.

### 2.8 Slider
MEASURED (C:slider)
- Track 4 high, r2. Fill `--accent-fill`, rest `#E0E0E0` / `#474747`, light only: `inset 0 0 0 .5px rgb(0 0 0/.03)`.
- Knob 20 round, `#FFFFFF` / `#999999`, `box-shadow: var(--edge)`.
- With ticks: knob 8x20 r4, ticks 1x8 `#C9C9C9` / `#5B5B5B`, **no accent fill**.
- Inactive fill `#D4D4D4` / `#5A5A5A`. Disabled knob `#F6F6F6` / `#4C4C4C`. The pressed slider was not captured.

### 2.9 Segmented control and tabs
MEASURED (C:segmented.selectOne, C:tabview; light confirmed by G:Settings-Sound)
```css
.segmented { height: 22px; padding: 1px; border-radius: 6px; background: #E0E0E0; box-shadow: inset 0 0 0 .5px rgb(0 0 0/.02), inset 0 0 2px rgb(0 0 0/.07); }
.dark .segmented { background: #3C3C3C; box-shadow: inset 0 0 0 .5px rgb(255 255 255/.04), inset 0 .5px 0 rgb(255 255 255/.05), inset 0 -.5px 0 rgb(255 255 255/.2); }
.segment[data-selected] { height: 20px; border-radius: 5px; background: #fff; box-shadow: var(--edge); }   /* dark #6D6D6D */
```
- Same text weight and colour for selected and not. Dividers 1x11, `#C9C9C9` / `#333333`, hidden next to the selected segment. No change in an inactive window.
- On another background use the track as ink: `rgb(0 0 0/.05)`.
- Momentary buttons: one push body, 20 high, with dividers. Multi-select: selected segments take the default gradient.
- **Tabs of a tab view:** the same control, centred on the top edge of a panel: fill `#E5E5E5` / `#383838`, 0.5 px edge `#DADADA` / `#505050`, r6.
- **Document tabs** (G:Finder window with tabs): bar 28 high, inactive tab `#E7E7E7`, active tab = toolbar colour, 1 px separators `#D5D5D5`, 11 px centred text. Square, not pills.

### 2.10 Stepper
MEASURED (C:stepper). 13x20, r5 to 6, push paint (`--face`, `--edge`), 1 px divider in the middle `#D6D6D6` / `#555555`, two chevrons in label colour. The pressed half gets `--face-press` [ASSUMED]. 4 px right of its field [ASSUMED].

### 2.11 Progress and spinner
MEASURED (C:progressBar, C:spinner)
- Bar 6 high (3 small), full radius. Fill `--accent-fill`, flat. Track `#E0E0E0` / `#474747`, light with the segmented track's inset edge. Inactive window: grey fill as the slider.
- Spinner: 8 spokes, grey, fading around the circle; 16 inline, 32 for a page, 10 in a mini row. Period 0.8 s in 8 steps [ASSUMED]. A determinate spinner is an accent ring.

### 2.12 Table and list
MEASURED (C:browser, G:Keychain-Access, G:Activity-Monitor)
- Header 28, 11 px, `--content` at 80% over a blur, or opaque; line below 1 px `#E5E5E5` / `#383838`. Column dividers 1 px `#E5E5E5`. The sorted column is semibold with a small chevron.
- Rows 24 (dense 17), 13 px, no lines between rows, stripes `--row-stripe`, r5 in the inset style, continued below the last row.
- Selection: inset 10, r5. Neighbouring selected rows join into one block, with a line `rgb(255 255 255/.10)` between them. Text white, second column white at .7 [ASSUMED].
- Not focused, or inactive window: `--row-selected-idle`, normal text colour. SOURCED: focused items use "white text and a background highlight that matches the app's accent color", unfocused "a gray background highlight" ([HIG-2025 focus](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/focus-and-selection.json)).

### 2.13 Sidebar
MEASURED (G:Finder-Home, G:Settings-Sound, G:Disk-Utility; C:browser)
- Full window height, flush at top, left and bottom. No gap, no radius of its own. The traffic lights sit on it. 1 px edge at the right.
- Row 28, selection inset 10, r5.
- **Selected text stays regular weight** (C draws semibold: a 27 trait).
- **Two selection looks:** the sidebar has keyboard focus: accent fill, white text and icon. Focus is elsewhere (the usual case in Finder and Notes): `--sidebar-selected-idle`, text `--label`, icon stays accent.
- Icons are accent coloured, dimmed in an inactive window (G:Mail). Coloured tiles 20 px, r5 in System Settings.
- Count at the right: `--label-2`, no pill.

### 2.14 Toolbar items
MEASURED (G:Notes, G:Finder-Home, G:Activity-Monitor)
- Bare icon, about 18, `rgb(0 0 0/.60)` / `rgb(255 255 255/.70)` [alpha ASSUMED]. Disabled `--label-3`.
- **Selected or pressed:** 28 high, r6, `rgb(0 0 0/.055)` / `#434343` on `#363636`. Hover: the same fill [ASSUMED].
- A view switcher in a toolbar: 28 high group, 1 px border `#E6E6E6`, selected part `#E6E6E6`.
- Group divider 1x28, `rgb(0 0 0/.12)`. Text buttons have no border by default.
- Preference tab: icon 24 above an 11 px label in a tile 55x45, r6, selected fill as above, icon and label in accent.

### 2.15 Menu
MEASURED (G:Contacts, G:Print, G:Finder-Go-Menu; dark G:Accents-Dark-Blue)
```css
.menu { padding: 5px 0; border-radius: 6px; font: 400 13px/22px var(--font); box-shadow: var(--shadow-popup), var(--rim), var(--rim-inner); }  /* + .material */
.menu-item { height: 22px; margin: 0 5px; padding: 0 9px 0 19px; border-radius: 4px; }   /* text at 24; 14 without checks */
.menu-item[data-highlighted] { background: var(--menu-selected); color: #fff; }          /* no transition */
.menu-separator { height: 1px; margin: 5px 14px; background: var(--separator); }
```
Disabled items `--label-3`. Shortcut `--label-3` to `--label-2`; white on the highlight. Section title 11 semibold `--label-2` [ASSUMED]. A pop-up menu opens over its button with the current item on top of the value.

### 2.16 Popover
MEASURED (G:Calendar). r10, popover material, `--shadow-popup` plus `--rim`, arrow 13 long with a soft flared base of about 40, same fill and rim. Content inset 16 to 20 [ASSUMED]. Dark not confirmed.

### 2.17 Tooltip
Not in C or G. Material MEASURED in the layers (same as sidebar). The rest ASSUMED: 11 px, padding 3 by 6, r4, `--rim` and `0 2px 6px rgb(0 0 0/.18)`, no arrow, below right of the pointer, no fade in.

### 2.18 Sheet
MEASURED (G:Print, G:Mail-Alert). A **separate card** with r10 and the full window shadow, centred over its parent and starting below the title bar. The parent dims by `rgb(0 0 0/.20)` (white becomes `#CCCCCC`). Only the parent window dims, not the page. SOURCED: "a cardlike view with rounded corners that floats on top of its parent window. The parent window is dimmed" ([HIG-2025 sheets](https://web.archive.org/web/20250301000000id_/https://developer.apple.com/tutorials/data/design/human-interface-guidelines/sheets.json)). Fill `--panel`; footer with a line; help left, Cancel then default at the right, 20 high, 12 apart.

### 2.19 Alert
MEASURED (G:Finder-Empty-Trash, G:Mail-Alert). **C alerts are the new style: do not use them.**

| Part | Value |
|---|---|
| Panel | 260 wide, r10, popover material or `--panel`, window shadow |
| Icon | 64, **centred**, top about 20 |
| Title | 13 bold, 16 line, **centred**, starts about y 104 |
| Message | **11** regular, 14 line, **centred** |
| Buttons | 28 high, **r6**, 16 inset, 8 apart, 110 wide each. Cancel left, default right |
| Cancel | flat `rgb(0 0 0/.11)` / `rgb(255 255 255/.12)` [dark ASSUMED], no shadow |
| Default | `linear-gradient(#2991FF, #007AFF)`, white, no shadow |
| Destructive | the grey button with red text |
| Three buttons or long labels | stacked, 228 wide, 6 apart, Cancel last after 16 |

### 2.20 Grouped form box
MEASURED (C layers `settings`, G:Settings-Sound, G:Accents-Dark-Blue)
```css
.card { border-radius: 6px; background: rgb(0 0 0/.015); box-shadow: inset 0 0 0 .5px rgb(0 0 0/.06); }
.dark .card { background: rgb(255 255 255/.015); box-shadow: inset 0 0 0 .5px rgb(255 255 255/.12); }
.card > .row { min-height: 36px; padding: 0 10px; }
.card > .row + .row { border-top: 1px solid rgb(0 0 0/.047); margin-inline: 10px; padding-inline: 0; }   /* dark: white */
```
A card is barely darker than the page (`#E9E9E8` on `#EDEDEC`), dark `#2E2E2C` on `#2A2A28`. Never white cards. Title above the card 13 semibold; 10 between cards; helper text 11 `--label-2`. Classic group box: fill `#E8E8E8` / `#353535`, edge `#DADADA` / `#4D4D4D`, r6.

### 2.21 Scrollbar
Prefer native scrolling with no styles. For demos off the Mac: legacy lane 15 wide (small 11), track `#FAFAFA` / `#3D3D3D` with an edge `#E7E7E7` / `#4F4F4F`, knob 8 wide `#C2C2C2` / `#787878`, r4. MEASURED (C:scroller.legacy). Overlay knob: 7 wide, inset 2, `rgb(0 0 0/.5)` / `rgb(255 255 255/.5)`. ASSUMED, no evidence.

### 2.22 Small parts
MEASURED (C). Disclosure triangle: bare chevron, turns 90 degrees. Level bar: 16 high, `#34C759` / `#30D158` as captured on 27, on `#DBDBDB` / `#474747`; the Sequoia green is in 1.3. Accessory bar (scope) button: 17 high; on `#C9C9C9` / `#515151`; pressed `#D4D4D4` / `#474747`. Toolbar-style bordered button: 20 high, 1 px `#E0E0E0` / `#3C3C3C`.

---

## 3. Which captures are safe

All paths under `tools/native-reference/output/legacy-sdk15/`.

### 3.1 Safe as pixel references
"Confirmed" = compared with a genuine 15.0 screenshot, within about 2/255.

| Capture | Status |
|---|---|
| `button.push`, `button.default`, `button.help` | Light confirmed. Dark plausible |
| `checkbox`, `radio`, `textfield` (also the focus ring geometry) | Light confirmed |
| `segmented.selectOne`, `switch` mini | Light confirmed |
| `popup` small and large; `combobox` | Paint confirmed. Regular: see 3.2 |
| `switch` regular, `slider`, `progressBar.determinate`, `searchfield`, `segmented.momentary`, `selectAny`, `tabview`, `box`, `scroller.legacy`, `spinner.determinate` | Not contradicted; no genuine match found |
| `windows/browser`, `mail`: positions, table rows, stripes, selection shape, title bar height, traffic lights | Confirmed |

### 3.2 Not safe

| Capture | Problem | Use instead |
|---|---|---|
| All `windows/*`: outer corners | r16 | **r10** |
| `alert`, `alert-critical` | r26, left aligned, capsule buttons, 13 px message | 2.19 |
| `browser`, `mail`: selected sidebar text | Semibold | Regular |
| ... sidebar selection colour | Only the grey variant | Add the accent variant for a focused sidebar |
| ... sidebar section header x | 8 | **16** (icon and row text x are right: 17 to 19 and 40) |
| ... toolbar and sidebar greys, light | No wallpaper tint: `#FDFDFD`, `#E9E9E9` | `#F3F3F3`, `#E4E4E4`. When you score against C, load a C theme with the untinted values |
| `settings` | Body `#F6F6F6` for the same reason; the "Apply" button is `#287DFF` to `#0164FF` | `#ECECEC`; `#2891FF` to `#007AFF` |
| `popup.*.regular`, `stepper.default.regular` | Drawn 19.3 to 19.5 high with soft edges. Genuine pop-ups are exactly 20, cap 16 (G:Safari-v18-Settings, seven of them). Stepper by analogy | 20 high. Compare paint with the large or small files |
| `window-metrics.json`: menu item 24, menu bar 30 | macOS 27 values | 22 and 24 |
| `button.glass*`, `glass.*`, `segmented.capsule`, `button.*-capsule`, `button.*-circle` | Liquid Glass or later shapes | Do not build |
| `button.tintSecondary`, `button.destructive` | Same as plain; not a style of 15 | Plain |
| `*.extraLarge` | Same as large | Ignore |
| `scroller.overlay` | Knob missing | 2.21 |
| `spinner.indeterminate`, `progressBar.indeterminate` | One random animation frame | Judge by eye |
| `levelIndicator`, `colorwell`, system hues | macOS 27 palette | 1.3 |
| All window captures | No drop shadow | 1.5 |
| Missing: menu, popover, tooltip, sheet, hover, pressed slider and switch | Not captured in this set | Part 2 |

---

## 4. Native feel rubric, macOS 15

**S** = visible in a screenshot, **L** = needs the live page. Pass = full weight, partly = half, fail = 0, not present = leave out. Result = points / possible x 100. 90 and up passes as native; 75 to 89 good; 60 to 74 "Mac-inspired"; below 60 a themed web page.

**Gates:** items 1, 9, 21, 36 and 43 cap the score at 70 if one fails. **Any trait from 4.1 also caps it at 70.** Items 49 and 50 block a release.

### 4.1 Liquid Glass traits that must not appear

| # | Trait | Quick check |
|---|---|---|
| X1 | Capsule or bubble around toolbar buttons or button groups | toolbar children: no radius above 6, no shadow |
| X2 | Sidebar as a floating inset panel with a gap or own rounded corners | sidebar box touches 3 window edges |
| X3 | Refraction, lensing, bent edges | no `url(#...)` in `backdrop-filter` or `filter`, no `feDisplacementMap` |
| X4 | Specular rim, moving highlight, bright edge line around a panel | no gradient borders, no pointer-tracking light |
| X5 | Window radius above 10, control radius above 6 | computed `border-radius` (round knobs, radios and thin bars excepted) |
| X6 | Pill-shaped push buttons, pop-ups, fields or search fields | radius below half the height |
| X7 | Concentric, very round nested corners | 10, 6, 5, 4 only |
| X8 | See-through or blurred cards, tables, forms or page content | `backdrop-filter` only on the five materials in 1.6 |
| X9 | Toolbar without a line, with content fading or blurring out under it | 0.5 px line present |
| X10 | Content scrolling visibly through a clear toolbar | text under the bar is not readable |
| X11 | Wide capsule knob on a switch or slider (54x24, 20x16) | knob width = height |
| X12 | Controls that turn into glass while pressed or dragged | compare pressed |
| X13 | Borderless flat grey push buttons as the normal button | white face with edge |
| X14 | Accent-filled selected segment in a one-choice control | white raised segment |
| X15 | Alert with left-aligned text and capsule buttons | 2.19 |
| X16 | Semibold text on the selected sidebar row | regular |
| X17 | Oversized controls: regular above 22, toolbar items 36 | measure |
| X18 | Traffic lights 14 px, 23 apart | 12, step 20 |
| X19 | Menus with r12 and 24 px rows | 6 and 22 |
| X20 | Coloured glows, gradient wallpaper to show off blur, elastic bounce on click | by eye |
| X21 | A `glass` token, prop, variant or class | search the code |

### 4.2 Checks

**A. Window and layout**

| # | Check | How | W |
|---|---|---|---|
| 1 | No fake window around a full-page app. A drawn window has radius 10 | S | 3 |
| 2 | Window shadow is large and low (18 down, blur 40) with a hairline rim; inactive clearly smaller | S | 2 |
| 3 | Lights: 12 px, step 20, first at 20 / 20 in a 52 bar; 0.5 px darker edge in light | S | 2 |
| 4 | Sidebar flush at top, left, bottom, with a 1 px line at the content side | S | 3 |
| 5 | Toolbar 52 (28 title only), solid, slightly greyer than the content, 0.5 px line below | S | 3 |
| 6 | Toolbar icons are bare; only selected or pressed ones have a grey tile, 28 high, r6 | S | 2 |
| 7 | Title 15 semibold alone, or 13 bold with an 11 px subtitle; at the left of the content pane | S | 2 |
| 8 | Panes resize; the sidebar hides and shows | L | 2 |
| 9 | In an app layout the page never scrolls, only panes do | L | 2 |
| 10 | Dense: 13 px body, rows 24 to 28, gaps 8 to 20. No 24 px card padding | S | 2 |

**B. Type and icons**

| # | Check | How | W |
|---|---|---|---|
| 11 | Body and controls 13 px, nothing below 10; at most 4 sizes on a screen | S | 3 |
| 12 | System font stack; no SF font file, no SF Symbols shipped | L | 3 |
| 13 | No `letter-spacing`, no `font-smoothing: antialiased` on system text | L | 1 |
| 14 | Hierarchy by weight and label colour, not by size | S | 2 |
| 15 | One icon family and stroke; toolbar icons about 18, row icons 16 to 20 | S | 2 |
| 16 | Title case on buttons and menus; `…` where more input follows | S | 1 |

**C. Colour and surface**

| # | Check | How | W |
|---|---|---|---|
| 17 | Three greys in order: sidebar darkest, toolbar lighter, content white (dark: content darkest) | S | 3 |
| 18 | Accent only for default action, selection, on state, links and focus | S | 2 |
| 19 | Blur only on menu, popover, tooltip, sidebar, title bar; each works as an opaque surface | S/L | 2 |
| 20 | Form cards are barely darker than the page, r6, hairline edge; no white cards with shadows | S | 2 |

**D. Controls**

| # | Check | How | W |
|---|---|---|---|
| 21 | Push button: white face, hairline edge, shadow within 2 px, 20 high, r5 | S | 3 |
| 22 | Dark push button: `#656565` with a lighter top edge | S | 2 |
| 23 | Default button: vertical blue gradient; one per window; at the right with Cancel beside it | S | 2 |
| 24 | Pop-up: white body with a small blue cap and two chevrons; opens over the current value | S/L | 2 |
| 25 | Text field: square corners, darker bottom edge, white or `#3C3C3C` | S | 2 |
| 26 | Search field: rounded rectangle, r6, not a pill | S | 1 |
| 27 | Checkbox 14 px, r3.5, inner shade at the top when off; radio with a 6 px white dot | S | 2 |
| 28 | Switch 38x22 with a round knob; mini 26x15 in settings rows. Used for settings, not as a form checkbox | S | 2 |
| 29 | Segmented: grey trough 22 high, white raised segment, regular text | S | 2 |
| 30 | Slider: 4 px track, round 20 px knob, accent fill only without ticks | S | 1 |
| 31 | Controls in one row share a baseline | S | 2 |
| 32 | Disabled is paler with dim text; pressed is darker in light, lighter in dark | S/L | 2 |

**E. Lists, menus, panels**

| # | Check | How | W |
|---|---|---|---|
| 33 | Table rows 24, header 28 at 11 px, stripes to the bottom, numbers right-aligned and tabular | S | 2 |
| 34 | Selection inset 10, r5, neighbours joined; `#0064E1` with white text when focused | S | 3 |
| 35 | Sidebar rows 28 with r5 selection, regular text, accent icons, header text at 16 | S | 2 |
| 36 | Focus decides the selection colour: focused list or sidebar accent, others grey | L | 3 |
| 37 | Menu: r6, rows 22, highlight inset 5 r4, shortcuts right, no icons by default | S | 2 |
| 38 | Sheet is a card below the title bar; only its parent dims, by 20% | S | 2 |
| 39 | Alert: 260 wide, everything centred, message 11, buttons 28 high r6 | S | 2 |

**F. Pointer and hover**

| # | Check | How | W |
|---|---|---|---|
| 40 | Arrow cursor on buttons, tabs, rows and menus; hand only on real links | L | 3 |
| 41 | Chrome text cannot be selected; content text can | L | 2 |
| 42 | No hover change on bordered buttons and rows; hover and selection never fade, zoom or lift; press shows on mouse down | L | 2 |

**G. Window state and keyboard**

| # | Check | How | W |
|---|---|---|---|
| 43 | Browser window loses focus: lights, default button, checks, switches, slider fill and selection go grey; the title dims; content text does not | L | 3 |
| 44 | Arrow keys, Shift and Command selection, `⌘A` and type-to-select work in lists | L | 3 |
| 45 | Return presses the default button, Escape closes only the top layer, focus returns to the opener | L | 3 |
| 46 | Focus ring: 3 px outside, half-transparent accent, follows the shape; lists use the row highlight instead | S/L | 2 |
| 47 | Menus open on mouse down and allow press, drag, release; submenus survive a diagonal move | L | 1 |
| 48 | Own context menu on items; tooltips late, small, without arrow; scrollbars and bounce are native | L | 2 |

**H. Access and motion**

| # | Check | How | W |
|---|---|---|---|
| 49 | Text 4.5:1 in the shipped theme, also in menus over a busy page; everything reachable by keyboard, with names | L | 3 |
| 50 | Reduced transparency, more contrast and reduced motion each give a complete interface | L | 3 |
| 51 | Motion 150 to 300 ms, no overshoot you can see, can be interrupted, none on frequent actions | L | 2 |
| 52 | At 400, 900 and 2000 px wide: sidebar collapses, toolbar overflows into `>>`, text stays readable. Targets at least 24 px or spaced to 24 | S/L | 2 |

Review four captures per page: light and dark, active and inactive.

---

## 5. What this file overrides

Everything not listed stays valid.

### `macos-hig.md`

| Place | Statement | Now |
|---|---|---|
| 1.1 | "Target macOS 27, not 26." | macOS 15 |
| 1.2 | "Window radius 16. ... Toolbar 52 high with 36 high capsule groups. ... Push button 24 high." | 10; bare icons in 52; 20. "Sidebar flush" and "Body text 13/16" stay |
| 1.5, 1.6 | "Glass is for the control layer only", "Glass in three tiers" | No glass. Blur only as in 1.6 here |
| 1.8 | "Give the user a transparency setting ... slider" | Two states: normal and reduced |
| 2 | Whole table | Background only |
| 5.1 | window-bg `#FFFFFF`; "in macOS 27 the light window background is **pure white**, not the old `#ECECEC`" | `#ECECEC` |
| 5.1 | "System hues" line; accent pressed and disabled | 1.3 here |
| 5.2 | Whole table; "Buttons in the content area have **no border and no shadow**. They are a flat grey fill. A white button with a border and shadow is the pre-2025 look." | White face, edge, shadow |
| 6.1 | Window 16, alert 26, toolbar capsule 18, sidebar and table row 8, buttons 4 / 5 / 6 / capsule, alert buttons 14, menu 12 and 7, popover 20; "Capsules (toolbar items, switches) stay capsules" | 1.4 here |
| 6.1, 6.2 | Concentric rule; `superellipse` above radius 16 | Not needed at radius 10 |
| 7.1 | Whole height table; "Switch: 36x16, 44x20, **54x24** ..."; "about 11 to 12 px on each side" stays | 1.7 here |
| 7.2 | Compact 40, plain 32; lights 14 at x 19 / 42 / 65; capsule rows; "Title 13 bold" for every case; sidebar row 32; sizes 24 / 32 / 40; section header position | 1.8 here |
| 7.3 | "item 24 high"; popover "Glass background"; alert "**top left** ... message 13, all **left-aligned**, capsule buttons"; menu text at 28 | 1.8, 2.15, 2.19 here |
| 8 Toolbars | "the capsule is the container"; "Do not mix text buttons and icon buttons in one capsule" | No container |
| 8 Scroll edge | "Otherwise soft fade" | Always a line |
| 8 Sidebars | "Selected row: rounded inset fill and semibold text" | Regular text |
| 8 Lists | "**Exception: a sidebar selection is always grey with semibold text and accent-coloured icons, also in the active window**" | Grey only while the sidebar is not focused |
| 8 Segmented | "Two looks since 27" | One look |
| 9.6 | Light and dark disc greys; "Glass becomes more solid"; `--glass-alpha` | 1.8, 1.6 here |
| 10 | "thumb becomes glass while dragged" | No |
| 11 | Whole section, except 11.5 (filter on `::before`) and the support table | Do not build |
| 12 | "Tahoe numbers ... 16", "24 regular", "Flat `#FF5F57` dots 12 px wide are the old look; they are 14 px now", "Capsule only in toolbars, switches, large buttons" | 10; 20; 12 px is right; capsule only for the switch |
| 13 | Glass in steps 1, 3, 6 | Skip |
| 14 | The whole rubric | Part 4 here |
| 15.1 | Menu, shadow and alert "need captures" | Answered here from genuine images |

### `native-probe.md`

| Place | Statement | Now |
|---|---|---|
| 1 | "The look **is Liquid Glass** ... Ordinary controls are **flat translucent fills with no border, gradient or shadow**" | Not the target |
| 3 | windowBackground `#FFFFFF`; the whole "System palette" line | `#ECECEC` / `#323232`; 1.3 here |
| 5.1, 5.2 | Both tables, including "Search field (always capsule)" | 1.7, part 2 |
| 6.1 | "corner radius **16 for every window style** ... alert 26, popover 20, menu 12"; heights 32, 40, 68, 88, 24; "Traffic lights 14x14, **23 apart**"; toolbar groups | 1.4, 1.8 here |
| 6.2 | Rows 24 / 32 / 40, "selected text semibold", stripes r8, "Menu: row 24 ... r7 ... text starts at 28, radius 12 ... Menu bar 30", alert paragraph | 1.8, 2.12 to 2.19 here |
| 6.3 | "Menus and alerts report 0" | Menu has the popover shadow, alert the window shadow (G). The active light window and popover values are **confirmed** |
| 7.2 | Liquid Glass inputs | Do not build |
| 8 | "Table row; menu row: 24; 24, unchanged"; window and alert radius remark | Menu row 22; radius 10. The rest of the "macOS 15 style" column is confirmed |
| 9 | Paths to the main set | Use `legacy-sdk15` with part 3 here |
| Note at the top | "`layers/` holds **no fill, radius or shadow**" | True for bezel controls. The settings card, materials, boxes and table parts do have usable values |

### `hillclimb.md`

| Place | Statement | Now |
|---|---|---|
| 3, "Measured values, macOS 27.3" | Push "h 24", "radius about 6"; "Large push button h 28 capsule"; switch "54 x 24, knob 32 x 20"; segmented and field 24; checkbox 16; slider 16 | 1.7 here |
| 4, corner shape | "For the switch ... for the button, r=6" as fitted parameters | Fit again against legacy-sdk15; start from part 2 |
| 5, target table | "Glass, sidebar, toolbar: none, vision rubric" | Sidebar and toolbar by part 4; no glass row |
| 9, reference folder | "`../native-reference/output`" and "`button.push.regular.normal.png` with a mean error of 0.08/255" | `../native-reference/output/legacy-sdk15`, skipping 3.2. The 0.08 is for the 27 button |
| 10 | "Glass, popovers, menus, sidebars and window chrome are not covered" | Values are now here; there are still no local pixel references for menu, popover, sheet and alert |

The contrast remark (native default button about 4:1) stays, and stays a recorded exception.

### `00-synthesis.md`, section 3 (same topic, for its next editor)

Toolbar light `#FDFDFD` becomes `#F3F3F3`; settings body `#F6F6F6` becomes `#ECECEC`; "semibold" and "Always grey" for the sidebar selection are not Sequoia; alert "Exact sizes unknown" and menu "Not checked" are answered in 2.19 and 2.15. If the owner prefers a grey sidebar selection for calm, that is a design choice, not fidelity.

---

## 6. Open points

1. **Dark accent controls** (`#1769E6` to `#145ECD`, checkbox, switch) have no genuine dark screenshot behind them. One from any macOS 11 to 15 machine would settle it.
2. **Hover, tooltip, overlay scrollbar, pressed slider and switch, motion:** no macOS 15 evidence.
3. **Inactive window shadow** comes from what AppKit 27 asks for, not from pixels.
4. **Greys depend on the wallpaper.** G has one wallpaper; another would shift light chrome by a few levels.
5. The genuine set is 15.0. I did not check later 15.x releases, but know of no redesign in them. [ASSUMED]
6. All screenshots show Apple's interface. Keep them private, measure only, ship none. I left the downloads outside the repo.
