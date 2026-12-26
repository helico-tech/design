# Hillclimbing UI fidelity with an agent loop

Date 2026-12-26. Prototyped on macOS 27.3 (26C62), Xcode 27.3, Node 26.15.1. **[V]** = measured in the prototype or read from the cited source. **[A]** = assumption or judgement, not tested.

> **Owner decision 5: no Liquid Glass, target macOS 15.** The method below stays. The reference set becomes `tools/native-reference/output/legacy-sdk15`; numbers in section 3 are macOS 27 values. Tested in review: a first CSS version of the macOS 15 push button already has a mean error of 0.74/255 (max 11) in WebKit against that set, the blue default button 2.12 (max 20). The gradient and shadow still need the numeric fit.

## 1. Decisions

1. **Reference = real AppKit, rendered by a small Swift tool.** Never hand-made PNGs or web images. It runs offscreen, takes no focus, covers light/dark x active/inactive, and gave byte-identical PNGs over two runs. [V]
2. **WebKit is the fidelity engine; Chromium is a second, separately baselined engine.** A CSS button in Playwright WebKit matches native `NSButton` text almost exactly (mean dE00 0.03, SSIM 0.9998). Chromium has a permanent floor of 0.74 from different glyph positioning. [V]
3. **Do not use a pixel-diff percentage as the score.** pixelmatch and odiff at threshold 0.1 both report 0.000 for a button whose background was removed. [V]
4. **Score five separate axes** (size, radius, fill, detail, edge), subtract the engine noise floor, combine with a p=3 norm so the worst axis dominates.
5. **Order of work: numeric fit, then vision review, then agent edit.** Coordinate descent over CSS values took the switch from 60.4 to 83.7 in 183 renders at 62 ms each, with no model call. [V]
6. **Ratchet per case and per axis**, compared with the baseline on the target branch, so editing the file in a PR does not hide a drop. [V]
7. **Accessibility wins over fidelity where they conflict**, as a recorded exception. The native default button (white on `rgb(0,123,255)`) has contrast 3.97 and fails axe AA. [V]

## 2. Versions (npm view, 2026-12-26) [V]

| Package | Version | Use |
|---|---|---|
| playwright / @playwright/test | 1.66.1 | Chrome for Testing 161.0.8219.4, WebKit 27.2 |
| sharp | 0.35.6 | decode, sheets |
| ssim.js | 5.0.1 | diagnostic only; v5 changed the default to Gaussian, old thresholds do not carry over |
| pixelmatch | 8.0.0 | diagnostic only; v8 uses OKLab HyAB distance |
| odiff-bin | 4.5.1 | not needed; close to pixelmatch in nearly every case |
| culori | 4.0.2 | cross-check for CIEDE2000 |
| @axe-core/playwright | 4.14.1 | a11y gate |
| web-vitals | 6.2.3 | INP |
| @tanstack/react-virtual | 3.15.4 | table prototype |
| size-limit | 14.3.0 | optional; esbuild + zlib brotli is enough |

**Trap [V]:** Playwright 1.66.1 bundles its own older YIQ pixelmatch (`rgb2y`, `35215` in `playwright-core/lib`). `toHaveScreenshot({threshold})` and standalone pixelmatch 8 are therefore different scales. Playwright's default is 0.2 ([docs](https://playwright.dev/docs/test-snapshots)), looser than the 0.1 shown blind below.

## 3. Native references

### What works [V]

| Method | Result |
|---|---|
| `NSView.cacheDisplay` | Exact geometry, transparent background, but **no layer shadow** (switch and slider knob) |
| `CGWindowListCreateImage` on own offscreen window (via `dlsym`; removed from the SDK) | Full composite with shadows. **Chosen for scoring** |
| `CGSHWCaptureWindowList` (private) | nil for most offscreen borderless windows. Skip |
| ScreenCaptureKit | Failed with -3811 while the display was asleep and locked. Not tested awake |

Keep both files: `.ws.png` for scoring, `.cache.png` for reading alpha. The tool also writes `meta.json` with frame, alignment rect, baseline and font, so size is compared as numbers instead of guessed from pixels.

### Pitfalls hit

1. **Captured windows came out about 2% too small** (54 pt button measured 53 pt, blurred). Cause: the window-open animation. A 3 s wait did not help; `window.animationBehavior = .none` fixed it. Seen with the display asleep; the awake case is untested. **Always assert that PNG size equals canvas x 2.** [V]
2. **Everything rendered in the inactive (grey) look.** Overriding `isKeyWindow` is not enough. Overriding `_hasActiveAppearance`, `_hasKeyAppearance`, `hasKeyAppearance`, `hasMainAppearance`, `_hasActiveControls`, `_hasMainAppearance` fixed it. Private API: dev tool only, may break on an OS update. [V]
3. **Colour is off by up to 2/255** through the display profile (accent 0,122,255 reads 2,121,255; `cacheDisplay` gives 0,123,255). Take token colours from `NSColor`/`cacheDisplay`, not from the composite. [V]
4. **Focus rings do not appear** on focused controls in this mode. Workaround that works: draw with `NSFocusRingPlacement.only.set()` and fill the path. Measured: 3.5 pt band, 3 pt outside and 0.5 pt inside the control. **Corrected by review:** the colour read here, (0.102, 0.663, 1, 0.498), is the *dark* value, so `rgb(141,212,255)` on white is wrong. Light is `rgb(0 103 244 / .498)`, which gives `#80B3FA` on white (`colors.json`, and the pixels of `button.push.regular.focused.png`). `tools/native-reference` captures real focus rings, so this workaround is no longer needed.
5. The user's accent colour, appearance and accessibility settings leak in. Store them with the OS build in `meta.json`. [A]
6. Vibrancy (classic sidebar and menu blur) over content was not tested. Expect it to depend on the backdrop; give it a fixed backdrop image and mainly vision review. [A]

### Measured values, macOS 27.3, light, regular size [V]

| Control | Size (pt) | Notes |
|---|---|---|
| Push button | h 24 (Cancel w 66, Save w 54) | 13 px, weight 400, baseline 7 from bottom, fill about black 7.5%, radius about 6 |
| Large push button | h 28 | capsule |
| Switch | 54 x 24 | knob 32 x 20, inset 2; best-fit shadow `0 2.5px 30px rgb(0 0 0/.14)` |
| Segmented, text field | h 24 | |
| Checkbox | 16 | |
| Slider | h 16 | |

## 4. Which metrics match perception

31 variants per engine (21 button, 10 switch), each with a severity label 0 to 3 that **I assigned before measuring**. Not a human study. [V for numbers, A for labels]

### Spearman correlation with the label

| Metric | Button WebKit | Button Chromium | Switch WebKit |
|---|---|---|---|
| pixelmatch 0.1 | 0.45 | 0.46 | 0.88 |
| odiff 0.1 | 0.44 | 0.46 | 0.85 |
| pixelmatch 0.02 + AA | 0.72 | 0.74 | **-0.01** |
| 1 - SSIM | 0.69 | 0.73 | 0.74 |
| mean dE00 | 0.62 | 0.64 | 0.85 |
| dE00 p95 | 0.52 | 0.62 | 0.89 |
| dE00 after blur, p95 | 0.53 | 0.61 | **0.93** |
| edge chamfer | 0.66 | 0.67 | 0.70 |
| **composite (section 5)** | **0.84** | **0.84** | 0.85 |

The composite tolerances were chosen on this same data, so 0.84 is optimistic. On the switch, blurred dE p95 alone did better (10 samples).

### Blind spots (WebKit)

| Change | pixelmatch 0.1 | SSIM | mean dE00 | Caught by |
|---|---|---|---|---|
| none | 0.000 | 1.000 | 0.03 | |
| radius 6 to 10 | **0.000** | 0.989 | 0.15 | radius axis |
| radius 6 to 0 | **0.000** | 0.993 | 0.10 | radius axis |
| background removed | **0.000** | 0.963 | 3.66 | edge, fill |
| fill 7.5% to 14% black | **0.000** | 0.987 | 3.54 | fill |
| weight 400 to 500 | 0.004 | 0.991 | 1.31 | detail |
| switch turned green | 0.559 | 0.982 | 37.5 | fill (SSIM nearly blind) |

### Noise

| Source | Result [V] |
|---|---|
| Same page twice, same engine | byte-identical |
| WebKit vs native | mean dE 0.03 |
| Chromium vs native | mean dE 0.74, text only; none of five launch flags tried changed it |
| `-webkit-font-smoothing: antialiased` | makes WebKit worse: 0.03 to 0.76. **Do not set it** |
| `font-optical-sizing: none` | WebKit 4.26. Do not set it |
| Component shifted 0.25 / 0.5 / 1 css px | dE 1.44 / 2.92 / 6.01 |

**Alignment:** use the same canvas (native frame + 20 pt padding, integer origin) and compare without alignment. A 0.5 px shift costs more than a wrong font weight, so placement must be right by construction. Use the +/-4 px search only to *report* "content is shifted by x,y", never to correct the score silently.

**Corner shape:** `corner-shape: superellipse()` is supported in both engines [V]. For the switch, plain circular (k=1) scored best: 83.6 against 75.8 at k=1.1. For the button, r=6 circular and r=8 k=1.5 differ by 0.005 dE, which is not a real difference. Use plain `border-radius`.

## 5. Score

```
n_k   = max(0, error_k - floor_k) / tol_k
score = 100 * exp(-0.7 * (sum n_k^3)^(1/3))
```

| Axis | Error | floor/tol WebKit | floor/tol Chromium |
|---|---|---|---|
| size | sum of abs x, y, w, h, device px, **DOM rect vs meta.json** | 0 / 2 | 0 / 2 |
| radius | difference in radius from missing corner area, device px | 0.5 / 3 | 0.5 / 3 |
| fill | median dE00 after 1.5 px blur, over ink | 0.35 / 2.5 | 0.5 / 2.5 |
| detail | mean dE00 over ink | 0.1 / 3 | 0.8 / 3 |
| edge | symmetric chamfer distance of Sobel edges, device px | 0.01 / 0.25 | 0.03 / 0.25 |

In the prototype the size axis used the known CSS size of each variant; reading it with `getBoundingClientRect` is still to be written.

"Ink" = pixels that differ from the background in either image. Without it, padding dilutes every number.

Scores seen (WebKit button): severity 0: 97 to 100. Severity 1: 52 to 77. Severity 2: 4 to 72. Severity 3: 0 to 36. Classes overlap, so read `worst` and the axes, not only the total. Chromium is softer: weight 500 still gets 86.8.

**Targets [A, from the ranges above]**

| Case | WebKit target | Merge rule |
|---|---|---|
| Opaque control (button, field, checkbox, segmented) | 95 | no drop |
| Control with shadow (switch, slider) | 85, then raise | no drop |
| Glass, sidebar, toolbar | none | vision rubric |
| Chromium, all | no target | no drop on own baseline |

**Optimiser:** use the raw sum of `n_k` as objective, not the exponential score, which is flat when far away. Halve the steps when no axis improves. Round the result to a sensible token afterwards and accept a drop below 1 point; do not commit values like `0.007` alpha that only fit noise.

## 6. Vision review

Sheet per case: reference, candidate, abs diff x8, at 6x nearest-neighbour. Seen in the prototype: the x8 diff makes corner errors and Chromium glyph shifts obvious that are hard to see side by side. [V]

**Vision proposes, numbers decide.** Reading the switch sheet I concluded that native uses continuous corners. The numeric test refuted it (section 4). Never apply a visual hypothesis without a score check. [V]

Published support: WebVR reports 96% agreement between a rubric-based multimodal judge and human preference ([arXiv 2603.13391](https://arxiv.org/abs/2603.13391); abstract only, method not checked).

Protocol **[A: the automated judge call was not prototyped]**:

- Fresh context, not the agent that wrote the CSS. Do not show it the score.
- Yes/no questions with evidence, not a 0 to 100 mark. `claude -p --json-schema` can enforce the shape (flag exists [V]).
- Add two controls to each batch: reference vs itself (must pass) and a known perturbation such as `r+4` (must fail). Discard the batch if either is wrong.
- Three votes, majority. A failure opens a task; it does not block a merge.

```json
{"case":"switch-on.light.active","checks":[
 {"id":"silhouette","pass":true,"evidence":""},
 {"id":"fill-colour","pass":true,"evidence":""},
 {"id":"text-weight-baseline","pass":true,"evidence":""},
 {"id":"shadow-border","pass":false,"evidence":"halo wider below the knob"},
 {"id":"state-is-distinct","pass":true,"evidence":""}],
 "hypothesis":"reduce shadow blur","param":"--switch-shadow-blur"}
```

Full pages have no native reference. Use Playwright regression screenshots, the rubric (hierarchy, density, alignment, "would this pass as a Mac app") and the gates below. For native page references, build small AppKit fixtures; do not screenshot real Mail or Finder, which contain private data.

## 7. Interaction checks

Tested in both engines. [V]

| Finding | Consequence |
|---|---|
| WebKit `Tab` skips buttons (only the input got focus); `Alt+Tab` reaches all | Use `Alt+Tab` in WebKit tests |
| `document.hasFocus()` stays `true` for a background page | Inactive window cannot be tested through real focus. Drive it with an attribute, `data-window="inactive"`, set by the app shell |
| `:active` stays on when the pointer is dragged off a held button | Native un-highlights [A]. Use pointer events and `data-pressed` if you want this |
| `Enter` toggles a `<button role=switch>` | Native uses Space only [A]. Keep the web behaviour |
| `:focus-visible` matches after `locator.focus()` | Ring screenshots are simple |
| `emulateMedia` works for contrast, forced-colors, reduced motion, colour scheme | Run each case in all of them |

Per component assert: rest, hover, pressed, focus, disabled and inactive are pairwise different; the ring is present and not clipped; keyboard map; focus returns after a popover closes.

## 8. Non-visual gates

### 100k-row grid prototype (8 columns, 1200x800, DSF 2) [V]

| Run | Mount ms | Key ms | Sort click ms | DOM nodes |
|---|---|---|---|---|
| Chromium, virtual, 100k | 13 | 16 | 56 | 325 |
| Chromium 4x throttle, virtual, 100k | 72 | 24 | **240** | 325 |
| WebKit, virtual, 100k | 53 | 16 | 24 | 325 |
| Chromium, **naive 10k** (control) | 423 | 48 | 384 | 90,028 |
| Chromium 4x, **naive 10k** (control) | 2023 | 224 | 1256 | 90,028 |

One run each, so treat as indicative. Scroll at p95 (earlier run, patterned data): 16.8 ms Chromium, 21 ms WebKit; these are rAF gaps, so they show main-thread stalls, not blank rows or compositor problems.

- **Use random data.** With patterned values the 4x sort interaction showed 56 ms; with hashed values 240 ms.
- INP "good" is 200 ms or less ([web.dev](https://web.dev/articles/inp)). Lab INP only covers the interactions you script. The 4x sort fails it, so sort in a worker or cache the sort keys.
- Event Timing exists in both engines; long-animation-frame only in Chromium.

| Gate | Budget [A] |
|---|---|
| Key navigation, 100k, 4x | 50 ms |
| Sort / filter, 100k, 4x | 200 ms |
| Scroll p95 frame, Chromium | 20 ms |
| Mount, 100k, 4x | 150 ms |
| DOM nodes in grid | 1,500 |
| Bundle per component entry, brotli, React external | baseline + 5% |
| axe `wcag2a, wcag2aa, wcag21aa, wcag22aa` | 0, except listed exceptions |

Take the median of 5 runs for timings. Bundle today: grid page 73.8 kB brotli with React, 14.8 kB with React external (web-vitals and the virtualiser included). [V]

**axe:** the virtual grid had 0 violations. The native accent button fails contrast (3.97 of 4.5). White on `rgb(0,110,230)` passes (4.80), but that is also the native *pressed* colour. Use `#0064E1` light / `#0059D1` dark (5.37 / 6.27), Apple's own fill for white text on a selected row. Options: ship the darker accent by default, or keep native and switch under `prefers-contrast: more`. I recommend the darker fill for text-bearing controls and native blue for the switch, checkbox and slider. Record the lower fill score as an exception.

## 9. Repo layout

**Changed by review:** do not add a second reference tool. `tools/native-reference` already renders 526 captures with box, baseline and layer data, including glass and focus rings; read `manifest.json` (`controlRectPt`, `imageSizePt`, `firstBaselineFromTop`). Checked: a CSS push button in Playwright WebKit matches its `button.push.regular.normal.png` with a mean error of 0.08/255 (max 4) once the label is placed 0.25 px to the right. Without that offset it is 4.7 (max 101). Cause: the native width is 64.5 pt and the capture rounds it to 65. Use `intrinsic` from the manifest, not the rounded width, to place text.

```
tools/fidelity/
  # references: ../native-reference/output (JSON in git, PNGs see 00-synthesis.md)
  cases.ts                   # id -> story URL, native id, params, target
  capture.mjs metrics.mjs score.mjs review.mjs fit.mjs ratchet.mjs
  baselines/webkit.json chromium.json perf.json size.json
  exceptions.json            # {case, axis, reason}
  out/                       # git-ignored sheets and candidates
tests/{interaction,a11y,perf,pages}/
```

Baseline entry: `{ref: <sha256 of the PNG>, score, e:{axis: value}, slack:{axis: value}}`.

### Loop

```
1 pick the case with the largest (target - score)
2 fit.mjs over its CSS variables
3 still below target -> review.mjs sheet -> vision rubric -> one hypothesis
4 agent makes one edit, reruns the case + every case sharing the changed token
5 keep only if no case drops and the interaction and axe gates pass; else revert
6 ratchet --update, commit
stop: target reached, or 3 attempts without +0.5 -> log the residual and move on
```

The agent must not edit `refs/`, `baselines/` (except through `--update`), tolerances or `exceptions.json`. That is the easiest way to cheat the score. Put a check on it in CI.

### CI

| Job | Where |
|---|---|
| axe, interaction, size, Chromium perf | `ubuntu-latest`, every PR |
| fidelity | this Mac before push; optionally a macOS runner for PRs that touch UI |

- There is no `macos-27` label. The `xcode-27` image runs **macOS 27.0.1**, not 27.3 ([image readme](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md)). [V]
- macOS standard runners cost $0.062 per minute, Linux 2-core $0.006 ([pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)). [V]
- Linux has no SF font, so it cannot score fidelity. [A]
- First check on a macOS runner: render the same cases and compare with local. If they differ, keep a separate baseline per OS build.
- When macOS updates, regenerate into a new `refs/` folder. The ratchet prints "reference changed" instead of failing.

## 10. Risks and open points

- Severity labels are one reviewer's opinion. Rank about 30 pairs blind yourself and refit tolerances.
- Tolerances were tuned on two controls in light mode at one size.
- The switch stops at 83.7: a thin edge difference remains around the whole outline, cause unknown.
- Glass, popovers, menus, sidebars and window chrome are not covered.
- The native tool depends on private selectors and a removed API.
- CIEDE2000 implementation: 10 of 10 Sharma vectors tried match to 4 decimals. [V]

## Appendix: prototype code (as run)

Dependencies: `playwright sharp pixelmatch ssim.js @axe-core/playwright`. Paths are relative to the prototype folder.

### refgen.swift
`swiftc -O refgen.swift -o refgen && ./refgen refs`

```swift
import AppKit
import CoreGraphics
// usage: refgen <outdir>
final class KeyWindow: NSWindow { // force active look without stealing focus
  var fakeKey = true
  override var isKeyWindow: Bool { fakeKey }
  override var isMainWindow: Bool { fakeKey }
  override var canBecomeKey: Bool { true }
  @objc(_hasActiveAppearance) func hc1() -> Bool { fakeKey }
  @objc(_hasKeyAppearance) func hc2() -> Bool { fakeKey }
  @objc(hasKeyAppearance) func hc3() -> Bool { fakeKey }
  @objc(hasMainAppearance) func hc4() -> Bool { fakeKey }
  @objc(_hasActiveControls) func hc5() -> Bool { fakeKey }
  @objc(_hasMainAppearance) func hc6() -> Bool { fakeKey }
}
let out = CommandLine.arguments[1]
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
print("screenCaptureAccess:", CGPreflightScreenCaptureAccess())
print("accent:", NSColor.controlAccentColor.usingColorSpace(.sRGB)!)
typealias CGWLCI = @convention(c) (CGRect, UInt32, UInt32, UInt32) -> Unmanaged<CGImage>?
let sym = dlsym(dlopen(nil, RTLD_LAZY), "CGWindowListCreateImage")
print("CGWindowListCreateImage symbol:", sym != nil)
let cgwl = sym.map { unsafeBitCast($0, to: CGWLCI.self) }

func mk(_ id: String) -> NSView {
  switch id {
  case "button-default": let b = NSButton(title: "Save", target: nil, action: nil); b.bezelStyle = .push; b.keyEquivalent = "\r"; return b
  case "button-push": let b = NSButton(title: "Cancel", target: nil, action: nil); b.bezelStyle = .push; return b
  case "button-pressed": let b = NSButton(title: "Cancel", target: nil, action: nil); b.bezelStyle = .push; b.highlight(true); return b
  case "button-disabled": let b = NSButton(title: "Cancel", target: nil, action: nil); b.bezelStyle = .push; b.isEnabled = false; return b
  case "button-large": let b = NSButton(title: "Continue", target: nil, action: nil); b.bezelStyle = .push; b.controlSize = .large; return b
  case "switch-on": let s = NSSwitch(); s.state = .on; return s
  case "switch-off": let s = NSSwitch(); s.state = .off; return s
  case "checkbox-on": let b = NSButton(checkboxWithTitle: "Show hidden files", target: nil, action: nil); b.state = .on; return b
  case "textfield": let t = NSTextField(string: "Hello world"); t.setFrameSize(NSSize(width: 180, height: t.intrinsicContentSize.height)); return t
  case "segmented": let s = NSSegmentedControl(labels: ["Day","Week","Month"], trackingMode: .selectOne, target: nil, action: nil); s.selectedSegment = 1; return s
  case "slider": let s = NSSlider(value: 0.4, minValue: 0, maxValue: 1, target: nil, action: nil); s.setFrameSize(NSSize(width: 180, height: s.intrinsicContentSize.height)); return s
  default: fatalError(id)
  }
}
let ids = ["button-default","button-push","button-pressed","button-disabled","button-large","switch-on","switch-off","checkbox-on","textfield","segmented","slider"]
let pad: CGFloat = 20
var meta: [String: Any] = [:]
func write(_ cg: CGImage, _ p: String) {
  // convert to sRGB so it matches a browser screenshot
  let ctx = CGContext(data: nil, width: cg.width, height: cg.height, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.draw(cg, in: CGRect(x: 0, y: 0, width: cg.width, height: cg.height))
  let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: p))
}
for theme in ["light","dark"] { for active in [true,false] { for id in ids {
  let v = mk(id)
  if !(v is NSTextField) && !(v is NSSlider) { v.setFrameSize(v.fittingSize) }
  let W = ceil(v.frame.width) + pad*2, H = ceil(v.frame.height) + pad*2
  let w = KeyWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false)
  w.fakeKey = active
  w.appearance = NSAppearance(named: theme == "dark" ? .darkAqua : .aqua)
  w.colorSpace = .sRGB
  w.hasShadow = false; w.animationBehavior = .none
  w.backgroundColor = theme == "dark" ? NSColor(srgbRed: 0.118, green: 0.118, blue: 0.118, alpha: 1) : .white
  let c = NSView(frame: NSRect(x: 0, y: 0, width: W, height: H)); c.wantsLayer = true
  v.setFrameOrigin(NSPoint(x: pad, y: pad)); c.addSubview(v)
  w.contentView = c
  w.setFrameOrigin(NSPoint(x: -20000, y: -20000))
  w.orderFrontRegardless()
  c.layoutSubtreeIfNeeded(); w.displayIfNeeded()
  RunLoop.current.run(until: Date().addingTimeInterval(0.25))
  let key = "\(id).\(theme).\(active ? "active" : "inactive")"
  if theme=="light" && active { print(id,"win",w.frame.size,"content",c.frame.size,"ctl",v.frame, "expected",W,H) }
  // A: cacheDisplay
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(W*2), pixelsHigh: Int(H*2), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: W, height: H)
  c.cacheDisplay(in: c.bounds, to: rep)
  write(rep.cgImage!, "\(out)/\(key).cache.png")
  // B: window server composite of our OWN window
  if let f = cgwl, let img = f(.null, 1 << 3, UInt32(w.windowNumber), 1 << 0)?.takeRetainedValue() {
    write(img, "\(out)/\(key).ws.png")
    if id == "button-default" { print(key, "ws size", img.width, img.height, "cs", img.colorSpace?.name ?? "nil" as CFString) }
  } else if id == "button-default" { print(key, "ws capture nil") }
  let a = v.alignmentRect(forFrame: v.frame)
  var m: [String: Any] = ["frame": [v.frame.minX, H - v.frame.maxY, v.frame.width, v.frame.height],
     "alignmentRect": [a.minX, H - a.maxY, a.width, a.height], "canvas": [W, H],
     "baselineFromBottom": v.baselineOffsetFromBottom, "scale": w.backingScaleFactor]
  if let ct = v as? NSControl, let f = ct.font { m["font"] = [f.fontName, f.pointSize] as [Any] }
  meta[key] = m
  w.orderOut(nil)
}}}
let d = try! JSONSerialization.data(withJSONObject: meta, options: [.prettyPrinted, .sortedKeys])
try! d.write(to: URL(fileURLWithPath: "\(out)/meta.json"))
```

### capture.mjs

```js
import { chromium, webkit } from 'playwright';
export const engines = { chromium, webkit };
export async function open(engine, opts={}) {
  const browser = await engines[engine].launch(opts.launch);
  const ctx = await browser.newContext({ deviceScaleFactor: 2, colorScheme: opts.theme ?? 'light', reducedMotion: 'reduce', viewport: { width: 400, height: 200 } });
  const page = await ctx.newPage();
  return { browser, page };
}
export const base = (w,h,bg='#fff') => `html,body{margin:0;background:${bg}}#stage{position:relative;width:${w}px;height:${h}px;overflow:hidden}#c{position:absolute;left:20px;top:20px}
*{box-sizing:border-box}#c{font:400 13px/16px -apple-system,BlinkMacSystemFont,system-ui;-webkit-font-smoothing:var(--fs,auto);color:rgba(0,0,0,.85)}`;
export async function shot(page, {w,h,bg,css,html,screenshot}) {
  await page.setContent(`<!doctype html><style>${base(w,h,bg)}${css}</style><div id=stage><div id=c>${html}</div></div>`);
  await page.evaluate(()=>document.fonts.ready);
  return page.locator('#stage').screenshot({ animations:'disabled', caret:'hide', scale:'device', ...screenshot });
}
```

### metrics.mjs

```js
import sharp from 'sharp';
import pixelmatch from 'pixelmatch';
import { ssim } from 'ssim.js';
export async function load(src, bg='#fff') {
  const { data, info } = await sharp(src).flatten({ background: bg }).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), width: info.width, height: info.height };
}
const lut = new Float64Array(256).map((_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
export function toLab(img) { // D65 CIELAB, Float32 triples
  const n = img.width * img.height, o = new Float32Array(n * 3), d = img.data;
  for (let i = 0; i < n; i++) { const r = lut[d[i*4]], g = lut[d[i*4+1]], b = lut[d[i*4+2]];
    const x = f((.4123908*r+.3575843*g+.1804808*b)/.95047), y = f(.2126390*r+.7151687*g+.0721923*b), z = f((.0193308*r+.1191948*g+.9505322*b)/1.08883);
    o[i*3] = 116*y-16; o[i*3+1] = 500*(x-y); o[i*3+2] = 200*(y-z); }
  return o;
}
export function de2000(L1,a1,b1,L2,a2,b2) {
  const R=Math.PI/180, C1=Math.hypot(a1,b1), C2=Math.hypot(a2,b2), Cm=((C1+C2)/2)**7, G=.5*(1-Math.sqrt(Cm/(Cm+6103515625)));
  const A1=(1+G)*a1, A2=(1+G)*a2, c1=Math.hypot(A1,b1), c2=Math.hypot(A2,b2);
  const h=(a,b)=>{ if(!a&&!b) return 0; const t=Math.atan2(b,a)/R; return t<0?t+360:t; };
  const h1=h(A1,b1), h2=h(A2,b2), dL=L2-L1, dC=c2-c1; let dh=0;
  if(c1*c2){ dh=h2-h1; if(dh>180) dh-=360; else if(dh<-180) dh+=360; }
  const dH=2*Math.sqrt(c1*c2)*Math.sin(dh/2*R), Lm=(L1+L2)/2, cm=(c1+c2)/2;
  let hm=h1+h2; if(c1*c2){ hm = Math.abs(h1-h2)<=180 ? hm/2 : hm<360 ? (hm+360)/2 : (hm-360)/2; }
  const T=1-.17*Math.cos((hm-30)*R)+.24*Math.cos(2*hm*R)+.32*Math.cos((3*hm+6)*R)-.2*Math.cos((4*hm-63)*R);
  const c7=cm**7, Rt=-2*Math.sqrt(c7/(c7+6103515625))*Math.sin(60*Math.exp(-(((hm-275)/25)**2))*R);
  const Sl=1+.015*(Lm-50)**2/Math.sqrt(20+(Lm-50)**2), Sc=1+.045*cm, Sh=1+.015*cm*T;
  return Math.sqrt((dL/Sl)**2+(dC/Sc)**2+(dH/Sh)**2+Rt*(dC/Sc)*(dH/Sh));
}
// ink = pixel visibly different from the canvas background (taken from corner)
export function inkMask(lab, w, h, t=1.5) { const m=new Uint8Array(w*h); for(let i=0;i<w*h;i++) m[i]=Math.hypot(lab[i*3]-lab[0],lab[i*3+1]-lab[1],lab[i*3+2]-lab[2])>t?1:0; return m; }
export function bbox(m,w,h){ let x0=w,y0=h,x1=-1,y1=-1; for(let y=0;y<h;y++)for(let x=0;x<w;x++) if(m[y*w+x]){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } return x1<0?null:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}; }
export function edges(lab,w,h){ const g=new Float32Array(w*h); for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){ const L=(dx,dy)=>lab[((y+dy)*w+x+dx)*3]; const gx=L(1,-1)+2*L(1,0)+L(1,1)-L(-1,-1)-2*L(-1,0)-L(-1,1), gy=L(-1,1)+2*L(0,1)+L(1,1)-L(-1,-1)-2*L(0,-1)-L(1,-1); g[y*w+x]=Math.hypot(gx,gy)/8; } return g; }
function dt(mask,w,h){ // chamfer distance transform, 3-4 / 3
  const D=new Float32Array(w*h).fill(1e6); for(let i=0;i<w*h;i++) if(mask[i]) D[i]=0;
  const s=Math.SQRT2; for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,v=D[i]; if(x)v=Math.min(v,D[i-1]+1); if(y){v=Math.min(v,D[i-w]+1); if(x)v=Math.min(v,D[i-w-1]+s); if(x<w-1)v=Math.min(v,D[i-w+1]+s);} D[i]=v;}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){let i=y*w+x,v=D[i]; if(x<w-1)v=Math.min(v,D[i+1]+1); if(y<h-1){v=Math.min(v,D[i+w]+1); if(x)v=Math.min(v,D[i+w-1]+s); if(x<w-1)v=Math.min(v,D[i+w+1]+s);} D[i]=v;} return D; }
export function edgeScore(la,lb,w,h,t=1){ const ga=edges(la,w,h), gb=edges(lb,w,h); const ma=ga.map(v=>v>t?1:0), mb=gb.map(v=>v>t?1:0); const da=dt(ma,w,h), db=dt(mb,w,h);
  let na=0,nb=0,sa=0,sb=0,ha=0,hb=0; for(let i=0;i<w*h;i++){ if(ma[i]){na++;sa+=Math.min(db[i],8);if(db[i]<=1)ha++;} if(mb[i]){nb++;sb+=Math.min(da[i],8);if(da[i]<=1)hb++;} }
  const p=nb?hb/nb:1,r=na?ha/na:1; return { f1:p+r?2*p*r/(p+r):0, chamfer:((na?sa/na:0)+(nb?sb/nb:0))/2 }; }
// superellipse-agnostic radius: missing corner area of the outer silhouette. area lost at one round corner = (1-pi/4) r^2
export function cornerRadius(lab,w,h){ const bg=[lab[0],lab[1],lab[2]]; const b=bbox(inkMask(lab,w,h,3),w,h); if(!b) return null; const n=Math.min(b.w,b.h)>>1;
  const cx=b.x+n, ref=(cx+ (b.y+1)*w)*3; const D=i=>Math.hypot(lab[i]-bg[0],lab[i+1]-bg[1],lab[i+2]-bg[2]); const full=D(ref); let miss=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) miss+=1-Math.min(1,D(((b.y+y)*w+b.x+x)*3)/full); return Math.sqrt(Math.max(0,miss)/(1-Math.PI/4)); }
export function dE(la,lb,mask){ const v=[]; for(let i=0;i<mask.length;i++) if(mask[i]) v.push(de2000(la[i*3],la[i*3+1],la[i*3+2],lb[i*3],lb[i*3+1],lb[i*3+2])); v.sort((a,b)=>a-b); const q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))]??0; return { mean:v.reduce((a,b)=>a+b,0)/(v.length||1), p50:q(.5), p95:q(.95), n:v.length }; }
export function blur(lab,w,h,s){ const r=Math.ceil(3*s),k=[];let t=0;for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*s*s));k.push(v);t+=v} const pass=(src,dx,dy)=>{const o=new Float32Array(src.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++){let a=0;for(let i=-r;i<=r;i++){const X=Math.min(w-1,Math.max(0,x+i*dx)),Y=Math.min(h-1,Math.max(0,y+i*dy));a+=k[i+r]*src[(Y*w+X)*3+c]}o[(y*w+x)*3+c]=a/t}return o}; return pass(pass(lab,1,0),0,1); }
export function shift(img,dx,dy){ const {width:w,height:h,data}=img,o=new Uint8ClampedArray(data.length); for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=Math.min(w-1,Math.max(0,x-dx)),Y=Math.min(h-1,Math.max(0,y-dy));o.set(data.subarray((Y*w+X)*4,(Y*w+X)*4+4),(y*w+x)*4)} return {data:o,width:w,height:h}; }
export function align(A,B,max=4){ let best={dx:0,dy:0,c:Infinity}; const {width:w,height:h}=A; for(let dy=-max;dy<=max;dy++)for(let dx=-max;dx<=max;dx++){ let c=0,n=0; for(let y=max;y<h-max;y++)for(let x=max;x<w-max;x++){const i=(y*w+x)*4,j=((y-dy)*w+x-dx)*4; c+=Math.abs(A.data[i]-B.data[j])+Math.abs(A.data[i+1]-B.data[j+1])+Math.abs(A.data[i+2]-B.data[j+2]);n++} c/=n; c+=1e-6*(Math.abs(dx)+Math.abs(dy)); if(c<best.c)best={dx,dy,c}; } return best; }
export function all(A,B){ const {width:w,height:h}=A; if(w!==B.width||h!==B.height) throw Error(`size ${w}x${h} vs ${B.width}x${B.height}`);
  const la=toLab(A),lb=toLab(B),ma=inkMask(la,w,h),mb=inkMask(lb,w,h),u=ma.map((v,i)=>v|mb[i]); const ink=u.reduce((a,b)=>a+b,0);
  const pm=pixelmatch(A.data,B.data,null,w,h,{threshold:.1}), pmA=pixelmatch(A.data,B.data,null,w,h,{threshold:.02,includeAA:true});
  const bl=[1.5].map(s=>dE(blur(la,w,h,s),blur(lb,w,h,s),u))[0]; const e=edgeScore(la,lb,w,h); const sh=align(A,B);
  return { pm:pm/ink, pmStrict:pmA/ink, ssim:ssim(A,B).mssim, ssimWeber:ssim(A,B,{ssim:'weber'}).mssim, dE:dE(la,lb,u).mean, dE95:dE(la,lb,u).p95, dEblur:bl.mean, dEblur95:bl.p95, edgeF1:e.f1, chamfer:e.chamfer, bboxA:bbox(inkMask(la,w,h,3),w,h), bboxB:bbox(inkMask(lb,w,h,3),w,h), rA:cornerRadius(la,w,h), rB:cornerRadius(lb,w,h), shift:[sh.dx,sh.dy], ink };
}
```

### score.mjs

```js
import { toLab, inkMask, bbox, dE, blur, edgeScore, align } from './metrics.mjs';
// silhouette radius robust to borders
export function radius(lab,w,h,box){ const D=(x,y)=>{const i=(y*w+x)*3;return Math.hypot(lab[i]-lab[0],lab[i+1]-lab[1],lab[i+2]-lab[2])}; const {x,y}=box,n=Math.min(box.w,box.h)>>1; const c=[1,2,4,6].map(k=>D(x+n,y+k)).filter(v=>v>2); if(!c.length) return 0; const full=Math.min(...c); let miss=0; for(let j=0;j<n;j++)for(let i=0;i<n;i++) miss+=1-Math.min(1,D(x+i,y+j)/full); return Math.sqrt(Math.max(0,miss)/(1-Math.PI/4)); }
// floors f = noise measured on a known-good match, k = error at which a careful user notices (score 1/e -> see curve)
export const TOL={ webkit:{ size:[0,2], radius:[.5,3], fill:[.35,2.5], detail:[.1,3], edge:[.01,.25] }, chromium:{ size:[0,2], radius:[.5,3], fill:[.5,2.5], detail:[.8,3], edge:[.03,.25] } };
export function score(A,B,{engine='webkit',boxA,boxB}={}){ const {width:w,height:h}=A; const la=toLab(A),lb=toLab(B),ma=inkMask(la,w,h),mb=inkMask(lb,w,h),u=ma.map((v,i)=>v|mb[i]);
  const e={ size:Math.abs(boxA.w-boxB.w)+Math.abs(boxA.h-boxB.h)+Math.abs(boxA.x-boxB.x)+Math.abs(boxA.y-boxB.y), radius:Math.abs(radius(la,w,h,boxA)-radius(lb,w,h,boxB)), fill:dE(blur(la,w,h,1.5),blur(lb,w,h,1.5),u).p50, detail:dE(la,lb,u).mean, edge:edgeScore(la,lb,w,h).chamfer };
  const n={}; let s=0; for(const k in e){ const [f,t]=TOL[engine][k]; n[k]=Math.max(0,e[k]-f)/t; s+=n[k]**3; } const N=Math.cbrt(s); // p-norm: worst axis dominates, no averaging away
  return { score:+(100*Math.exp(-.7*N)).toFixed(2), worst:Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0], e, n }; }
```

### fit.mjs (switch)

```js
import fs from 'fs'; import {open,shot} from './capture.mjs'; import {load} from './metrics.mjs'; import {score} from './score.mjs';
const meta=JSON.parse(fs.readFileSync('ref/meta.json')); const id='switch-on.light.active'; const R=await load(`ref/${id}.ws.png`); const fr=meta[id].frame.map(v=>v*2); const box={x:fr[0],y:fr[1],w:fr[2],h:fr[3]};
const {browser,page}=await open('webkit');
let p={kw:32,kr:10,b:255,g:121,s1y:1,s1b:6,s1a:.12,s2b:20,s2a:0,s2y:0}; const step={kw:1,kr:.5,b:4,g:3,s1y:1,s1b:3,s1a:.04,s2b:6,s2a:.03,s2y:2};
const css=p=>`i{display:block;position:relative;width:54px;height:24px;border-radius:12px;background:rgb(2,${p.g},${p.b})}i b{position:absolute;top:2px;right:2px;width:${p.kw}px;height:20px;border-radius:${p.kr}px;background:#fff;box-shadow:0 ${p.s1y}px ${Math.max(0,p.s1b)}px rgba(0,0,0,${Math.max(0,p.s1a)}),0 ${p.s2y}px ${Math.max(0,p.s2b)}px rgba(0,0,0,${Math.max(0,p.s2a)})}`;
let shots=0; const ev=async q=>{shots++;const png=await shot(page,{w:94,h:64,css:css(q),html:'<i><b></b></i>'});return {png,...score(R,await load(png),{boxA:box,boxB:box})}};
// objective: raw sum (smooth), NOT the exponential score (flat far away)
const obj=r=>Object.values(r.n).reduce((a,v)=>a+v,0)+r.e.detail*.2;
let best=await ev(p); console.log('start',best.score,best.worst,JSON.stringify(best.e)); const t=Date.now(); const s={...step};
for(let it=0;it<8;it++){ let imp=false; for(const k in p) for(const d of [1,-1]){ let q={...p,[k]:+(p[k]+d*s[k]).toFixed(3)}, r=await ev(q); while(obj(r)<obj(best)-1e-4){ best=r;p=q;imp=true; q={...p,[k]:+(p[k]+d*s[k]).toFixed(3)}; r=await ev(q);} } console.log('iter',it,'score',best.score,'worst',best.worst,'shots',shots,JSON.stringify(p)); if(!imp) for(const k in s) s[k]/=2; }
console.log('ms/shot',((Date.now()-t)/shots).toFixed(1),JSON.stringify(best.e)); fs.writeFileSync('study/fit-switch.png',best.png); await browser.close();
```

### review.mjs

```js
import sharp from 'sharp'; import {load} from './metrics.mjs';
// node review.mjs out.png ref cand [ref cand ...]  -> rows: REFERENCE | CANDIDATE | amplified abs diff x8, all 6x nearest
const [out,...f]=process.argv.slice(2); const S=6,rows=[]; let W=0,H=0;
for(let i=0;i<f.length;i+=2){const A=await load(f[i]),B=await load(f[i+1]);const d=Buffer.alloc(A.width*A.height*3);for(let p=0;p<A.width*A.height;p++)for(let c=0;c<3;c++)d[p*3+c]=Math.min(255,Math.abs(A.data[p*4+c]-B.data[p*4+c])*8);
 const up=async(b,o)=>sharp(b,o).resize(A.width*S,A.height*S,{kernel:'nearest'}).png().toBuffer(); rows.push([await up(f[i]),await up(f[i+1]),await up(d,{raw:{width:A.width,height:A.height,channels:3}}),A.width*S,A.height*S]);W=Math.max(W,A.width*S*3+40);H+=A.height*S+20}
const comp=[];let y=10;for(const r of rows){for(let k=0;k<3;k++)comp.push({input:r[k],left:10+k*(r[3]+10),top:y});y+=r[4]+20}
await sharp({create:{width:W,height:H,channels:3,background:'#c0c'}}).composite(comp).png().toFile(out);
```

### ratchet.mjs

Tested: drop, tampered baseline, single-axis regression, removed case (all exit 1), improvement with `--update` (exit 0). In CI: `--base origin/main`.

```js
// node ratchet.mjs current.json baseline.json [--update] [--base <git-ref>]
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [cur, base, ...a] = process.argv.slice(2); const EPS = 0.25, update = a.includes('--update'), ref = a.includes('--base') ? a[a.indexOf('--base') + 1] : null;
const now = JSON.parse(fs.readFileSync(cur)), file = fs.existsSync(base) ? JSON.parse(fs.readFileSync(base)) : {};
// CI compares with the baseline on the target branch, so editing the file in the PR cannot hide a drop
let old = file; if (ref) try { old = JSON.parse(execFileSync('git', ['show', `${ref}:${base}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { old = {}; }
const bad = [], up = [], out = structuredClone(file);
for (const [id, b] of Object.entries(old)) {
  const n = now[id]; if (!n) { bad.push(`${id}: case removed (baseline ${b.score})`); continue; }
  if (n.ref !== b.ref) { console.log(`${id}: reference changed, baseline reset needs review`); continue; }
  if (n.score < b.score - EPS) bad.push(`${id}: ${b.score} -> ${n.score}`);
  for (const k in b.e) if (n.e[k] > b.e[k] + b.slack[k]) bad.push(`${id}.${k}: ${b.e[k]} -> ${n.e[k]}`);
}
for (const [id, n] of Object.entries(now)) if (!out[id] || n.ref !== out[id].ref || n.score > out[id].score) { up.push(id); out[id] = n; }
if (bad.length) { console.error('RATCHET FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
if (up.length && update) { fs.writeFileSync(base, JSON.stringify(out, null, 2) + '\n'); console.log('raised:', up.join(', ')); }
else if (up.length) { console.error('scores improved but not recorded, run with --update:', up.join(', ')); process.exit(ref ? 1 : 0); }
console.log('ratchet ok');
```

### Focus ring reference

```swift
import AppKit
class KW: NSWindow { override var isKeyWindow: Bool { true }; @objc(_hasKeyAppearance) func a() -> Bool { true }; @objc(_hasActiveAppearance) func b() -> Bool { true }; override var canBecomeKey: Bool { true } }
class V: NSView { override func draw(_ r: NSRect) { NSColor.white.setFill(); r.fill(); NSGraphicsContext.saveGraphicsState(); NSFocusRingPlacement.only.set(); NSBezierPath(roundedRect: NSRect(x: 20, y: 20, width: 66, height: 24), xRadius: 6, yRadius: 6).fill(); NSGraphicsContext.restoreGraphicsState() } }
NSApplication.shared.setActivationPolicy(.accessory)
let w = KW(contentRect: NSRect(x: 0, y: 0, width: 106, height: 64), styleMask: .borderless, backing: .buffered, defer: false); w.animationBehavior = .none
let v = V(frame: NSRect(x: 0, y: 0, width: 106, height: 64)); w.contentView = v; w.setFrameOrigin(NSPoint(x: -20000, y: -20000)); w.orderFrontRegardless(); RunLoop.current.run(until: Date().addingTimeInterval(0.3))
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 212, pixelsHigh: 128, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!; rep.size = v.bounds.size; v.cacheDisplay(in: v.bounds, to: rep)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
print("keyboardFocusIndicatorColor", NSColor.keyboardFocusIndicatorColor.usingColorSpace(.sRGB)!)
```

### INP probe

```js
await page.evaluate(() => { window.__ev = []; new PerformanceObserver(l => {
  for (const e of l.getEntries()) if (e.interactionId) __ev.push([e.name, e.duration]);
}).observe({ type: 'event', durationThreshold: 16 }); });
// ... interact, wait 300 ms ...
const worst = await page.evaluate(() => Math.max(0, ...__ev.map(e => e[1])));
// throttle (Chromium): (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 })
```
