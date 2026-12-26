import AppKit

let colorNames = """
labelColor secondaryLabelColor tertiaryLabelColor quaternaryLabelColor quinaryLabelColor linkColor placeholderTextColor \
windowFrameTextColor selectedMenuItemTextColor alternateSelectedControlTextColor headerTextColor separatorColor gridColor \
windowBackgroundColor underPageBackgroundColor controlBackgroundColor selectedContentBackgroundColor \
unemphasizedSelectedContentBackgroundColor findHighlightColor textColor textBackgroundColor textInsertionPointColor \
selectedTextColor selectedTextBackgroundColor unemphasizedSelectedTextBackgroundColor unemphasizedSelectedTextColor \
controlColor controlTextColor selectedControlColor selectedControlTextColor disabledControlTextColor \
keyboardFocusIndicatorColor scrubberTexturedBackgroundColor systemRedColor systemGreenColor systemBlueColor \
systemOrangeColor systemYellowColor systemBrownColor systemPinkColor systemPurpleColor systemGrayColor systemTealColor \
systemIndigoColor systemMintColor systemCyanColor systemFillColor secondarySystemFillColor tertiarySystemFillColor \
quaternarySystemFillColor quinarySystemFillColor controlAccentColor highlightColor shadowColor windowFrameColor
""".split(separator: " ").map(String.init)

func namedColor(_ n: String) -> NSColor? {
    let s = NSSelectorFromString(n)
    guard (NSColor.self as AnyObject).responds(to: s) else { return nil }
    return (NSColor.self as AnyObject).perform(s)?.takeUnretainedValue() as? NSColor
}

func colorEntry(_ c: NSColor?) -> [String: Any]? {
    guard let c else { return nil }
    let comps = [c.redComponent, c.greenComponent, c.blueComponent]
    var d: [String: Any] = ["hex": hex(c), "alpha": r4(c.alphaComponent), "srgb": comps.map(r4)]
    let p = comps.map { Int((min(max($0, 0), 1) * 255).rounded()) }
    d["css"] = c.alphaComponent >= 0.9995 ? hex(c).lowercased() : "rgb(\(p[0]) \(p[1]) \(p[2]) / \(r4(c.alphaComponent)))"
    if comps.contains(where: { $0 < -0.002 || $0 > 1.002 }) { d["outOfSRGB"] = true }
    return d
}

func dumpColors() {
    var out: [String: Any] = [:]
    for s in [Scheme.light, .dark, .lightHC, .darkHC, .vibrantLight, .vibrantDark] {
        var m: [String: Any] = [:]
        for n in colorNames { if let c = namedColor(n), let e = colorEntry(s.resolve(c)) { m[n.replacingOccurrences(of: "Color", with: "")] = e } }
        for (i, c) in NSColor.alternatingContentBackgroundColors.enumerated() { m["alternatingContentBackground\(i)"] = colorEntry(s.resolve(c)) }
        for (n, e) in [("pressed", NSColor.SystemEffect.pressed), ("deepPressed", .deepPressed), ("disabled", .disabled), ("rollover", .rollover)] {
            m["controlAccent.\(n)"] = colorEntry(s.resolve(.controlAccentColor.withSystemEffect(e)))
            m["control.\(n)"] = colorEntry(s.resolve(.controlColor.withSystemEffect(e)))
        }
        out[s.id] = m
    }
    writeJSON(["note": "sRGB components, straight alpha. hex excludes alpha.", "colors": out], "colors.json")
}

/// The accent is overridden for this process in main.swift.
func dumpAccent(_ id: String) {
    var out: [String: Any] = [:]
    for s in [Scheme.light, .dark] {
        var m: [String: Any] = [:]
        for n in ["controlAccentColor", "selectedContentBackgroundColor", "selectedTextBackgroundColor", "keyboardFocusIndicatorColor", "selectedControlColor", "textInsertionPointColor"] {
            m[n.replacingOccurrences(of: "Color", with: "")] = colorEntry(s.resolve(namedColor(n)!))
        }
        out[s.id] = m
    }
    writeJSON(out, "accents/\(id).json")
}
