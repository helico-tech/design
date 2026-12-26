# native-reference

Measures the real macOS UI on this Mac and renders real AppKit/SwiftUI controls to @2x PNGs, so the web
"Cupertino" design can be compared against ground truth. Findings: `docs/research/native-probe.md`.

```sh
./run.sh                    # everything, about 4 minutes, replaces ./output (also removes output/legacy-sdk15)
./run.sh legacy             # same controls in the macOS 15 style, into output/legacy-sdk15
./run.sh controls switch    # only ids containing "switch"; writes a partial manifest-controls.json
```

Needs Xcode. Changes no system setting, needs no permission, does not take focus and works with the display asleep.
`transient` (menu, popover) shows two small windows for about a second per scheme; nothing else appears on screen.

| Output | Content |
|---|---|
| `manifest.json` | One entry per PNG: id, variant, size, state, scheme, `controlRectPt`, backdrop, shadow, note. `run.sh all` fails if a PNG is missing or blank |
| `controls/<scheme>/<control>.<variant>.<size>.<state>.png` | One control with 20 pt margin, sRGB, 2x |
| `windows/<scheme>/*.png` | browser, mail, settings, preferences, alerts, menu, popover |
| `layers/*.json` | Core Animation tree per capture: frame (y down), fill, radius, shadow, filter inputs. The exact recipe |
| `colors.json`, `accents/*.json` | NSColor values, 6 appearances; 8 accent colours |
| `typography.json`, `control-metrics.json`, `window-metrics.json`, `materials.json` | See the research doc |

How it works: controls live in windows that are never ordered in and that report themselves as key. Their layer tree
is moved into a `CARenderer` (Metal), which runs the same `glassBackground` and backdrop filters as WindowServer.
`cacheDisplay` drops those, so it is only used as a cross-check (`cacheDisplayDiff` in the manifest).

This uses private AppKit selectors (read only). Keep it as a dev tool; never ship it. A new macOS can break it.
The PNGs contain Apple UI and SF Symbols: use them for measuring only, not in the showcase or a package.
