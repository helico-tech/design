import AppKit

/// Measures what a material does to a flat backdrop, then fits the CSS model
/// `backdrop-filter: saturate(s)` + overlay `rgb(c) / a`. Raw samples are kept so the fit can be redone.
func measureMaterials() {
    let probes: [(String, String)] = [("black", "#000000"), ("gray25", "#404040"), ("gray50", "#808080"), ("gray75", "#C0C0C0"), ("white", "#FFFFFF"), ("red", "#FF0000"), ("green", "#00FF00"), ("blue", "#0000FF"), ("muted", "#9C8064")]
    let mats: [(String, NSVisualEffectView.Material)] = [("titlebar", .titlebar), ("selection", .selection), ("menu", .menu), ("popover", .popover), ("sidebar", .sidebar), ("headerView", .headerView), ("sheet", .sheet), ("windowBackground", .windowBackground), ("hudWindow", .hudWindow), ("fullScreenUI", .fullScreenUI), ("toolTip", .toolTip), ("contentBackground", .contentBackground), ("underWindowBackground", .underWindowBackground), ("underPageBackground", .underPageBackground)]
    func fx(_ m: NSVisualEffectView.Material) -> () -> NSView { { let v = NSVisualEffectView(); v.material = m; v.blendingMode = .withinWindow; v.state = .active; return v } }
    var makers: [(String, () -> NSView)] = mats.map { ("material.\($0.0)", fx($0.1)) }
    for (n, st, t) in [("glass.regular", NSGlassEffectView.Style.regular, nil as NSColor?), ("glass.clear", .clear, nil), ("glass.regular.tinted", .regular, .controlAccentColor)] {
        makers.append((n, { let g = NSGlassEffectView(); g.style = st; g.tintColor = t; g.cornerRadius = 16; g.contentView = NSView(); return g }))
    }
    var out: [String: Any] = [:]
    for s in [Scheme.light, .dark] {
        var per: [String: Any] = [:]
        for (n, mk) in makers {
            var raw: [String: [Int]] = [:], filters: Any = []
            for (pn, ph) in probes {
                autoreleasepool {
                    let sz = NSSize(width: 160, height: 160), w = makeWindow(sz, scheme: s); RefApp.key = w
                    let c = NSView(frame: NSRect(origin: .zero, size: sz)); c.wantsLayer = true; w.contentView = c
                    let v = mk(); v.frame = NSRect(x: 20, y: 20, width: 120, height: 120); c.addSubview(v)
                    w.layoutIfNeeded(); w.displayIfNeeded(); spin(0.08)
                    if pn == "black" { filters = dumpLayer(v.layer!, in: v.layer!) ?? [:] }
                    let i = LayerRenderer.render([c.layer!], size: sz, background: cg(ph))
                    raw[pn] = Array(pixel(i, 160, 160)[..<3]); w.close()
                }
            }
            func f(_ k: String, _ c: Int) -> Double { Double(raw[k]![c]) / 255 }
            var fit: [String: Any] = [:]
            let gain = (0..<3).map { f("white", $0) - f("black", $0) }.reduce(0, +) / 3, a = 1 - gain
            if a > 0.01 {
                let col = (0..<3).map { Int((min(max(f("black", $0) / a, 0), 1) * 255).rounded()) }
                fit["overlay"] = "rgb(\(col[0]) \(col[1]) \(col[2]) / \(r4(a)))"
            }
            if gain > 0.02 {
                // for saturate(s): (R-G) after = s * (R-G) before, scaled by gain
                fit["saturate"] = r4((f("muted", 0) - f("muted", 2) - (f("black", 0) - f("black", 2))) / (56.0 / 255 * gain))
                fit["gray50Error255"] = r4((f("gray50", 1) - (f("black", 1) + gain * 0.502)) * 255)
            }
            per[n] = ["samples": raw, "cssFit": fit, "layers": filters]
        }
        out[s.id] = per
    }
    writeJSON(out, "materials.json")
}
