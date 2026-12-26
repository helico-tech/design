# Owner decisions (binding, 2026-12-26)

These come from the repo owner. They override any recommendation in the other research files.

1. **Base UI (`@base-ui/react`) is the headless behaviour layer** for every design in this repo. Do not propose React Aria, Radix or Ark as alternatives. Where Base UI has no matching primitive, build on top of it or write our own; list those gaps explicitly.
2. **Web only for now.** No React Native, SwiftUI, Electron or Tauri targets. Native macOS code exists only in `tools/native-reference` as measurement ground truth.
3. The repo is private, for one owner. First designs: Cupertino (macOS look and feel), then one inspired by Cloudflare's design system.
4. **Top priority: a large set of ready-to-use components that work across multiple design systems.** Consequences:
   - One component library with one public API. App code imports the same `Button`, `DataTable`, `Sidebar` whatever the design; switching design must not require changing app code.
   - A design is a package that supplies tokens, component styles and, where needed, icons, motion and default options. It may change a component's look, density and internal layout, but not its props or behaviour.
   - Every component must be complete in every design. A component that works in only one design is not done; CI should check this.
   - Adding a third design must be possible without editing the component package.
   - Showcase and test pages are written once and rendered in every design.
   - Breadth matters: the component inventory should be large (primitives, composites, app shell, data, charts, canvas), but quality gates still apply per component.
5. **No Liquid Glass (2026-12-26).** The owner dislikes it. This overrides every Liquid Glass recommendation, rubric item and metric in `macos-hig.md`, `native-probe.md`, `hillclimb.md` and other files. Consequences:
   - Cupertino targets the look of **macOS 15 Sequoia**, the last release before Liquid Glass: solid unified toolbars, bordered controls with small radii, no glass capsules, no floating glass panels, no refraction or specular edges.
   - No SVG displacement, no `glass` variant or token, not even as an option.
   - The classic macOS sidebar and menu blur (plain background blur plus tint) is part of the Sequoia look and is not Liquid Glass. It stays subtle, and has an opaque fallback.
   - Fidelity is scored against the macOS 15 style captures in `tools/native-reference`, not the macOS 27 ones. Those captures are AppKit 27 in compatibility mode, so values that differ from real macOS 15 (window radius is known to) must be corrected from macOS 15 sources.
6. **Third design: one inspired by Linear (2026-12-26).** Consequences:
   - The order is Cupertino, Switchyard (Cloudflare-inspired), then the Linear-inspired design. Every component must then be complete in all three.
   - It gets its own original name. No Linear name, logo, icons, illustrations, copy or proprietary fonts in packages or the showcase.
   - It is the real test of decision 4: it must be added as a design package only. Any change it forces in `packages/ui` is a contract defect to record in an ADR.
   - It starts after the wave 0 contract is reviewed and fixed. Wave 0 agents must not build it, but must not block it either.
7. **Pie and donut charts are in the library (2026-12-26).** One component, `PieChart`, in batch 13. The rule "no pie, donut or gauge" in `consumers.md` section 4 belongs to the data pages of one project and does not limit the library. Radar, radial and gauge charts were not asked for.
8. **Batches 17 (hospital, trading, pivot) and 20 (media and timeline) are built too (2026-12-26),** although no project needs them today. The build order stays as in `components.md`: they come late, but they are not optional.
9. **Three more designs: Pebblework, Rulingpen and Cellwork (2026-12-26).** The owner saw six drawings (`more-designs.md`) and called these three "absolutely stunning". Consequences:
   - Six designs in total. The order is Cupertino, Switchyard, Lampblack, then these three.
   - Each is a design package only, under the same rules as decision 6: original name, no names, logos, fonts or artwork of the companies behind the inspiration.
   - The drawings in `.shots/idea-*` are the target for the look.
   - Puttywork: the owner finds it "also fun as a joke". Our reading: an optional extra, built last. Until the owner says otherwise it is not one of the designs that every component must support, and no work waits for it.
   - Stonecourse and Latefinal were not chosen. Their briefs stay in `more-designs.md`.
