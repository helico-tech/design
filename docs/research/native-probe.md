# Native macOS ground truth, measured on this machine

Date 2026-12-26. macOS 27.3 (26C62), SDK 27.3, Swift 6.4.4, 2x scale, accent = default blue, sidebar icon size = medium, increased contrast and reduce transparency off.
Tool and data: `tools/native-reference/` (`./run.sh`). Every number here comes from its JSON output unless it is marked **[ASSUMED]** (my inference). Sizes are points = CSS px. `continuous` corners everywhere.

> **Owner decision 5: no Liquid Glass, target macOS 15.** Sections 5, 6 and 7.2 describe macOS 27 and are **not** the build target. Use `output/legacy-sdk15`, section 7.1 (classic blur) and the left column of section 8. Limits of that set, found in review: control faces are bitmaps, so `layers/` holds **no fill, radius or shadow** and `facesWHRadiusFill` is empty; read them from the PNGs. Window radius, the alert and all `glass` captures there are still macOS 27 style.

## 1. Short answer

- The look **is Liquid Glass**, second generation: glass only on toolbar capsules, sidebar, popovers, menus, tab-style segments. Ordinary controls are **flat translucent fills with no border, gradient or shadow**.
- Glass **can** be captured offscreen. `cacheDisplay` drops it, but `CARenderer` renders the real `glassBackground` filter in process, without a display. The screen was locked and asleep for the whole run, so WindowServer screenshots came back empty and were not used.
- 526 PNGs (light + dark) plus 522 in the macOS 15 style, with a manifest, the layer tree of every capture, colours, type, metrics and materials.
- The layer trees are worth more than the PNGs: they give exact fill, radius, shadow and blur values. Build the CSS from section 4 to 7, then use the PNGs to check it.

## 2. What is faithful and what is not

I looked at the light and dark sheets and the composite windows. "Faithful" = matches AppKit's own layer tree and looks right; none of it was compared with a live screen, because the display was asleep.

| Capture | Verdict |
|---|---|
| Buttons, checkbox, radio, switch, text/search/combo field, popup, segmented, slider, stepper, progress, box, date field, colour well, labels | Faithful, including disabled, inactive window, button/checkbox/radio pressed, and focus ring |
| `glass.*`, `button.glass*`, toolbar capsules, popover | Real glass: blur, edge light, refraction, shadow. Output is 8-bit sRGB, so highlights brighter than white are clipped |
| `browser`, `mail`, `settings`, `preferences` windows | Faithful. **Missing**: outer drop shadow and rim (values in 6.3). Message rows in `mail` are my own content, not Apple's |
| `menu` | Text, rows, selection and separators are real. The **panel material is reconstructed** with regular glass: AppKit does not put it in the layer tree. Do not tune menu glass on it |
| `alert`, `alert-critical` | Content and geometry real. **Panel background is a plain window colour**: its material is not in the layer tree either. App icon is a generic folder |
| `popover` | Panel real, but its "Done" default button is grey because the popover window was not key |
| `tabview` | **Not faithful**: the selected tab is not drawn. Use `segmented.roleTabs` |
| `scroller.overlay` | Knob missing (it is faded out when idle). `scroller.legacy` is fine |
| `button.push-*`/`glass-*` icon-only at `large`, `glassIcon` | Real, but AppKit's intrinsic height for icon-only buttons is odd (21 and 17). Use the text-button height |
| `spinner.indeterminate`, `progressBar.indeterminate` | One arbitrary animation frame; do not pixel compare |
| `datepicker.clockAndCalendar` | Real, still the pre-glass style |
| Increased contrast | **Colours only.** Controls read the system setting, so contrast images would be wrong and are not produced |
| Not captured | Hover, pressed switch/slider (synthetic clicks did not trigger it), tooltip, sheet attached to a window, window drag/resize, reduced transparency |

Cross-check: 76% of the 458 plain-background control captures differ from `cacheDisplay` in under 1% of pixels. The rest are mainly glass and focus rings, which `cacheDisplay` leaves out. Three dark "pressed accent" buttons also differ (20% of pixels, mean 4/255); I did not find the cause. The kept image equals the arithmetic of the dumped layers.

## 3. Colours

Full set: `colors.json` (light, dark, both increased-contrast, both vibrant). In the table `0 / .5` means black at 50% alpha, `255 / .5` white at 50%.

| Token | Light | Dark | Light, more contrast | Dark, more contrast |
|---|---|---|---|---|
| label | 0 / .847 | 255 / .847 | #000 | #FFF |
| secondaryLabel, placeholder | 0 / .498 | 255 / .549 | 0 / .757 | 255 / .698 |
| tertiaryLabel | 0 / .259 | 255 / .247 | 0 / .557 | 255 / .498 |
| quaternaryLabel | 0 / .098 | 255 / .098 | 0 / .349 | 255 / .298 |
| separator | 0 / .10 | 255 / .12 | same | same |
| windowBackground, controlBackground, textBackground | **#FFFFFF** | **#1E1E1E** | #FFFFFF | #202020 |
| underPageBackground | #F6F6F6 | #282828 | same | same |
| alternating row | #F4F5F5 | 255 / .047 | #EBEBEB | 255 / .098 |
| controlAccent | #007AFF | #007AFF | #0040DD | #1774DA |
| selectedContentBackground (focused row) | #0064E1 | #0059D1 | #0040DD | #1774DA |
| unemphasizedSelectedContentBackground | #DCDCDC | #464646 | same | same |
| selectedTextBackground | #B3D7FF | #3F638B | #B3C6F5 | #466280 |
| keyboardFocusIndicator | 0 103 244 / .498 | 26 169 255 / .498 | #0022AF | #469AF5 |
| link | #0068DA | #419CFF | same | same |
| systemFill 1 to 5 | 0 / .098 .078 .047 .027 .008 | 255 / same | 0 / .20 .149 .098 .047 .027 | 255 / same |

System palette, light / dark: red FF383C / FF4245, orange FF8D28 / FF9230, yellow FFCC00 / FFD600, green 34C759 / 30D158, mint 00C8B3 / 00DAC3, teal 00C3D0 / 00D2E0, cyan 00C0E8 / 3CD3FE, blue 0088FF / 0091FF, indigo 6155F5 / 6D7CFF, purple CB30E0 / DB34F2, pink FF2D55 / FF375F, brown AC7F5E / B78A66, gray 8E8E93 / 98989D.
**`systemBlue` (#0088FF) is not the accent (#007AFF).** Keep two tokens.

Accents (`accents/`): control accent, light / dark; focused row, light / dark.

| Accent | Accent L / D | Focused row L / D |
|---|---|---|
| blue | 007AFF / 007AFF | 0064E1 / 0059D1 |
| purple | 953D96 / A550A7 | 7D2A7E / 803482 |
| pink | F74F9E / F74F9E | D93B86 / C93379 |
| red | E0383E / FF5257 | C4262B / D13539 |
| orange | F7821B / F7821B | D96B0A / C96003 |
| yellow | FFC726 / FFC600 | E1AC15 / D19E00 |
| green | 62BA46 / 62BA46 | 4DA033 / 43932A |
| graphite | 989898 / 8C8C8C | 808080 / 696969 |

## 4. Typography

| Style | Size / line | Weight | Emphasized | Tracking pt (built into the font) |
|---|---|---|---|---|
| largeTitle | 26 / 32 | 400 | 700 | +0.216 |
| title1 | 22 / 26 | 400 | 700 | -0.258 |
| title2 | 17 / 22 | 400 | 700 | -0.432 |
| title3 | 15 / 20 | 400 | 600 | -0.234 |
| headline | 13 / 16 | 700 | 800 | -0.076 |
| body | 13 / 16 | 400 | 600 | -0.076 |
| callout | 12 / 15 | 400 | 600 | 0 |
| subheadline | 11 / 14 | 400 | 600 | +0.065 |
| footnote | 10 / 13 | 400 | 600 | +0.117 |
| caption1 | 10 / 13 | 400 | 500 | +0.117 |
| caption2 | 10 / 13 | 500 | 600 | +0.117 |

- Tracking comes from the font's `trak` table and CoreText applies it. Do **not** repeat it as `letter-spacing` with `system-ui`; you need it only with another font (`macos-hig.md` tested this in Chrome). `trackingPtBySize` has 8 to 40.
- `refStringWidth` per style is the native width of a fixed sentence: use it as a font-metrics test in the browser.
- Font size per control size: mini 9, small 11, regular / large / extraLarge 13. Menu, title bar and button text 13; tooltip 11.

## 5. Controls

### 5.1 Size ladder (height, radius, horizontal text inset)

| | mini | small | regular | large | extraLarge |
|---|---|---|---|---|---|
| Push, default, popup, segmented | 16, r4, 8 | 20, r5, 10 | **24, r6, 12** | 28, **capsule**, 14 | 36, **capsule**, 18 |
| Glass button (text) | 13, r4 | 20, r5 | 24, r6 | 28, capsule | 36, capsule |
| Text field (inset 6) | 19, r4 | 22, r5 | 24, r6 | 24, r7 | 24, r9 |
| Combo box | 16, r4 | 20, r5 | 24, r6 | 28, r7 | 36, r9 |
| Search field (always capsule) | 16 | 20 | 24 | 28 | 36 |
| Checkbox box (r), gap to text | 12 (3.5), 4 | 14 (4.5), 4 | **16 (5.5), 6** | 18 (6.5), 6 | 18 (6.5), 6 |
| Radio ring / dot | 12 / 4 | 14 / 5 | 16 / 5 | 18 / 5 | 18 / 5 |
| Switch track; knob (inset 2, 1.5 at mini, 3 at XL) | 36x16; 21x13 | 44x20; 26x16 | **54x24; 32x20** | 64x28; 38x24 | 80x36; 47x30 |
| Slider track; knob | 4; 16x12 | 4; 18x14 | **6; 20x16** | 6; 24x20 | 6; 24x20 |
| Stepper | 13x16 | 17x20 | 20x24 | 23x28 | 30x36 |
| Progress bar track | 6 | 6 | 8 | 8 | 8 |
| Spinner (determinate is 16 at mini) | 10 | 16 | 32 | 32 | 32 |

Alignment insets are 0 for all of these: the visible shape **is** the layout box. Sibling gap 8, container margin 20 (Auto Layout defaults).
Other: help button 24 round; badge 18 capsule; group box and grouped form card r12; color well 24 capsule; date field 24.

### 5.2 Paint (black in light mode, white in dark mode)

| Element | Layers, bottom to top | Pixel result light / dark |
|---|---|---|
| Push, popup, segmented track | ink .047 + ink .03 | #ECECEC / #2F2F2F |
| ... pressed | + ink .098 | #D5D5D5 / #434343 |
| ... disabled | both layers at 50%, text tertiary | #F5F5F5 / #262626 |
| Default button | accent + accent .75 | #007AFF / #007AFF, white text |
| ... pressed | + ink .098 (**darker in light, lighter in dark**) | #006EE6 / #1987FF |
| ... inactive window or disabled | same as push | #ECECEC / #2F2F2F |
| Secondary tint | accent .05, accent text | #F2F8FF / #1D2329 |
| Checkbox, radio, switch, slider rest | ink .098 | #E6E6E6 / #343434 |
| Switch on, slider fill, selected segment | accent + ink .098 + accent .75 | #0077F9 / #067DFF |
| Selected segment, inactive window | grey | #CFCFCF / #494949 |
| Text and search field | #FFF .85 (dark #161616 .85), 1 pt border **outside** the box in ink .078, radius + 1 | #FFFFFF / #171717 |
| Knob (switch, slider) | #FFF, shadows `0 1px 2px` and `0 3px 12px`, both black .10 | |
| Segment divider | 1 x 14, r.5, ink .098 (+ plus-darker .125) | |
| Progress track / fill | ink .06 / accent | |
| Group box, form card | ink .03, row lines ink .047, inset 10 | #F7F7F7 / #252525 |

CALayer shadow radius is a Gaussian sigma; CSS blur is about twice that. So the knob is roughly `0 1px 4px rgb(0 0 0/.1), 0 3px 24px rgb(0 0 0/.1)` **[ASSUMED]** conversion, check against the PNG.

Focus ring: 3 pt band directly outside the control plus a half-point overlap, same shape (r6 becomes about r9), colour `keyboardFocusIndicator` (reads #80B3FA on white, #1C648E on dark). It shrinks into place; at 0.6 s it had settled in one probe and not in another, so captures wait 1.3 s.

Other findings: a destructive button is plain grey outside alerts; in an alert it is systemRed .5 with red text. `segmented` has two looks since 27: value selection (accent) and `role: .tabs` (white glass pill, inset 2, r4, no dividers).

## 6. Windows, lists, menus

### 6.1 Title bar (corner radius **16 for every window style**, utility panels too; alert 26, popover 20, menu 12)

| Style | Height | Close button x, y | |
|---|---|---|---|
| title only | 32 | 9, 9 | |
| unified toolbar | **52** | **19, 19** | the standard app window |
| unified compact | 40 | 12, 13 | |
| expanded | 68 | 9, 9 | title above the toolbar |
| preference tabs | 88 | 9, 9 | selected tab is a 55x48 glass tile, r8 |
| utility panel | 24 | | |

Traffic lights 14x14, **23 apart** (9 pt gap). Inactive: grey discs. Toolbar groups: 36 high, capsule r18, 8 from top and window edge, 8 between groups; single icon 36x36; selected item pill 35.5x28, r14, ink .098; group divider 1x20. Title 13 bold and subtitle 11 share the bar.

### 6.2 Sidebar and tables

- Sidebar: **full height, flush, no corner radius**, x = 0 y = 0, 0.5 pt divider in ink .10. Reads #EDEDED / #262626 over a plain window. Colour from the content next to it bleeds in softly.
- Row height by system icon size: **24 / 32 / 40**, text 11 / 13 / 15. Default is medium = 32 only if the list sets `rowSizeStyle = .default`; a plain list stays at 24. Group header 19, first row 13 down. Selection inset 10 on both sides, row icon in accent colour, selected text semibold; grey icons in an inactive window.
- Tables: row 24 (inset and full width), 17 (`plain`), header 28, column gap 17. Inset style: 10 pt side inset, text at 16, first row 5 down, stripes r8, joined selection block r8. Header has a 0.5 pt line below it.
- Scroll edge under the toolbar ("hard" style): blur 6 + window colour + 0.5 pt separator, 80 high when there is a table header (52 + 28).
- Menu: row 24, section header 24, separator 11, padding 5 top and bottom, selection inset 5 with r7 (12 - 5, concentric), text starts at 28, radius 12. Images are hidden by default since 27. Menu bar 30.
- Alert: 260 wide, content inset 20, icon 64 at **top left**, title at y 100 (13 bold), message 13 regular, **left aligned**, buttons 110x28 **capsule** (r14), 16 from the edge, 8 apart. This corrects two points in `macos-hig.md`: it describes the icon as centred and assumes r10 for the buttons.
- Scroller width 17 (overlay and legacy).

### 6.3 Shadows (what AppKit asks WindowServer for; not in the PNGs)

| | Density | Radius | Offset y | Outer rim | Inner rim |
|---|---|---|---|---|---|
| Window active, light / dark | .40 / .70 | 20 | 18 | .60 / .95 | white .10 |
| Window inactive, light / dark | .22 / .45 | 8 | 7 | .55 / .85 | white .10 / .08 |
| Popover, light / dark | .25 / .30 | 8 | 4 | .55 / .85 | white .10 |

Menus and alerts report 0; their shadow comes with the panel material. Start in CSS with `0 18px 40px rgb(0 0 0/.4), 0 0 0 .5px rgb(0 0 0/.2)` and tune by eye: how density and rim map to alpha is **[ASSUMED]**, I could not capture a composited window.

## 7. Materials

### 7.1 Classic materials (exact recipe from the layers)

blur 30 -> saturate S -> tint -> clamp (`darken` in light, `lighten` in dark).

| Material | Light: S, tint, clamp | Dark: S, tint, clamp | One-layer overlay, light / dark |
|---|---|---|---|
| menu | 2.1, #F6F6F6 .72, #EDEDED | 2.2, #282828 .70, #202020 | 231 / .765, 45 / .718 |
| popover | 2.0, #F6F6F6 .60, #F1F1F1 | 2.0, #282828 .60, #1C1C1C | 233 / .635, 45 / .616 |
| sidebar, toolTip | 2.2, #F6F6F6 .84, #E9E9E9 | 2.4, #282828 .80, #242424 | 231 / .898, 44 / .816 |
| hudWindow | 1.9, #F6F6F6 .48, #F5F5F5 | 1.6, #282828 .40, #141414 | 235 / .502, 48 / .416 |
| titlebar | 1, #FDFDFD .80 | 1, #3C3C3C .80 | same |
| headerView | 1, #FFF .80 | 1, #1E1E1E .80 | same |

The last column is a single rgba fitted on black and white backdrops; on mid grey it is off by at most 7/255. macOS 27 itself uses glass for sidebars, popovers and toolbars; these are the solid fallback for browsers without good `backdrop-filter`, and the dense option.

### 7.2 Liquid Glass (`glassBackground` filter inputs)

| Input | Regular light | Regular dark | Sidebar light / dark | Clear |
|---|---|---|---|---|
| blur; inner fill blur | 5; 8 | 5; 8 | 5; 8 | 0.75; 8 |
| fill | #FFF .50 | #202020 .50 | #FFF .20 / none | none |
| lighten / darken opacity | .9 / 0 | 0 / .9 | same as regular | 0 / 0 |
| saturation | 1.2 | 1.3 | 1.2 / 0.6 | 1.06 |
| black -> white remap | .40 -> 1.03 | .125 -> 1.125 | .40 -> 1.03 / .10 -> .50 | .125 -> 1.08 |
| edge light | .4 strength, .5 pt, vertical | same | none | same |
| ring shadow | .06, blur 5, y 8 | .06 | none | none |
| edge bend | grows with size: 12 (24 high), 18 (36), 40 (80) | same | 60 | 30 to 52 |

Glass on a flat backdrop, result grey for black / 25% / 50% / 75% / white: light **182 202 221 239 254**, dark **32 58 76 83 82**, clear 32 93 154 215 255.

- Light regular glass is well matched by `rgb(254 254 254 / .72)`. Dark regular is not linear (it caps at about 83), so use `rgb(40 40 40 / .80)` plus a `lighten`/`darken` clamp, or accept up to 19/255 error on mid greys.
- Refraction is confined to the edge. Blur + fill + 0.5 pt edge light + soft shadow gives most of the look **[ASSUMED]**; SVG displacement is optional polish.
- On plain white, glass is nearly invisible: only the hairline and shadow show. That is correct, do not add grey.

## 8. Liquid Glass (27) against the macOS 15 style, both measured here

The same sources linked as "built with SDK 15" make AppKit 27 draw the old style (`output/legacy-sdk15`). It is the compatibility rendering on 27, not a real macOS 15 machine: its windows also report r16 and alerts r26, and glass buttons lose their background there.

| | macOS 15 style | macOS 27 |
|---|---|---|
| Window background colour, light | #ECECEC | #FFFFFF |
| Push button | 20 high, white with shadow and edge | 24 high, flat translucent grey |
| Default button | blue gradient | flat accent |
| Large controls | rounded rectangle | capsule |
| Popup | white, small blue arrow cap | flat grey, black chevrons |
| Segmented | 22 high, white raised segment | 24 high, accent segment; glass only for tabs |
| Switch | 38x22, round knob | 54x24, wide capsule knob |
| Slider knob | 20 round | 20x16 capsule |
| Checkbox | 14, white with border | 16, borderless grey fill |
| Text field | 21, square corners | 24, r6 |
| Title bar; traffic light spacing | 28; 20 | 32; 23 |
| Toolbar items | bare icons, line under the bar | 36 high glass capsules |
| Sidebar row | 24 / 28 / 32 | 24 / 32 / 40 |
| Table row; menu row | 24; 24 | unchanged |

## 9. Using this for pixel comparison

1. Read `manifest.json`. For `kind: control`: page background = `windowBackground` of the scheme, place the component at `controlRectPt` in a box of `imageSizePt`, device scale 2, sRGB.
2. `backdrop: stripes`: 20 px vertical bars FF3B30 FFCC00 34C759 00C7BE 007AFF AF52DE repeating from x = 0; one 10 px black bar centred at 1/3 of the height from the top and one white bar at 2/3; bars are under the control.
3. Compare in layers: first box and radius from `layers/`, then flat colour samples (tolerance 2/255), then the full image. Mask text: Chrome and CoreText antialias differently.
4. Skip the captures marked not faithful in section 2.
5. The files are a snapshot of 27.3. Re-run after a macOS update and diff the JSON before looking at images.
6. **Licence**: the PNGs show Apple UI and SF Symbols. Keep them in this private repo for measuring; do not publish them in a package or showcase.

Size: 21 MB with the legacy set. `./run.sh` recreates everything, so `output/legacy-sdk15` (10 MB) can stay out of git.
