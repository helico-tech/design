import AppKit
import CoreText

/// Reads the font's `trak` table (track 0) and interpolates at `size`; result in points.
func tracking(_ font: NSFont) -> Double? {
    guard let data = CTFontCopyTable(font as CTFont, CTFontTableTag(kCTFontTableTrak), []) as Data? else { return nil }
    func u16(_ o: Int) -> Int { Int(data[o]) << 8 | Int(data[o + 1]) }
    func s16(_ o: Int) -> Int { let v = u16(o); return v > 32767 ? v - 65536 : v }
    func fixed(_ o: Int) -> Double { Double(Int32(bitPattern: UInt32(u16(o)) << 16 | UInt32(u16(o + 2)))) / 65536 }
    let h = u16(6); if h == 0 { return nil }
    let nTracks = u16(h), nSizes = u16(h + 2), sizeTable = Int(u16(h + 4)) << 16 | u16(h + 6)
    let sizes = (0..<nSizes).map { fixed(sizeTable + $0 * 4) }
    for t in 0..<nTracks {
        let e = h + 8 + t * 8
        guard fixed(e) == 0 else { continue }
        let off = u16(e + 6), vals = (0..<nSizes).map { Double(s16(off + $0 * 2)) }
        let s = Double(font.pointSize)
        var v = vals.last!
        if s <= sizes[0] { v = vals[0] } else {
            for i in 1..<nSizes where s <= sizes[i] { v = vals[i - 1] + (vals[i] - vals[i - 1]) * (s - sizes[i - 1]) / (sizes[i] - sizes[i - 1]); break }
        }
        return v / Double(CTFontGetUnitsPerEm(font as CTFont)) * s
    }
    return nil
}

let refString = "The quick brown fox jumps over 0123456789"

func fontInfo(_ f: NSFont) -> [String: Any] {
    let traits = f.fontDescriptor.object(forKey: .traits) as? [NSFontDescriptor.TraitKey: Any]
    let w = (traits?[.weight] as? CGFloat) ?? 0
    // AppKit weight constants -> CSS
    let map: [(NSFont.Weight, Int)] = [(.ultraLight, 100), (.thin, 200), (.light, 300), (.regular, 400), (.medium, 500), (.semibold, 600), (.bold, 700), (.heavy, 800), (.black, 900)]
    // the weight trait is 0 for .SFNS-Medium, so trust the face name first
    let faces = ["Ultralight": 100, "Thin": 200, "Light": 300, "Regular": 400, "Medium": 500, "Semibold": 600, "Bold": 700, "Heavy": 800, "Black": 900]
    let cssW = f.fontName.split(separator: "-").dropFirst().first.flatMap { faces[String($0)] } ?? map.min { abs($0.0.rawValue - w) < abs($1.0.rawValue - w) }!.1
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: refString, attributes: [.font: f]))
    var d: [String: Any] = [
        "fontName": f.fontName, "size": r4(f.pointSize), "weight": r4(w), "cssWeight": cssW,
        "ascender": r4(f.ascender), "descender": r4(f.descender), "leading": r4(f.leading),
        "capHeight": r4(f.capHeight), "xHeight": r4(f.xHeight),
        "lineHeight": r4(NSLayoutManager().defaultLineHeight(for: f)),
        "labelHeight": { let l = NSTextField(labelWithString: "Ag"); l.font = f; return r4(l.intrinsicContentSize.height) }(),
        "refStringWidth": r4(CTLineGetTypographicBounds(line, nil, nil, nil)),
    ]
    if let t = tracking(f) { d["trackingPt"] = r4(t); d["trackingEm"] = r4(t / f.pointSize) }
    return d
}

func dumpTypography() {
    let styles: [(String, NSFont.TextStyle)] = [("largeTitle", .largeTitle), ("title1", .title1), ("title2", .title2), ("title3", .title3), ("headline", .headline), ("body", .body), ("callout", .callout), ("subheadline", .subheadline), ("footnote", .footnote), ("caption1", .caption1), ("caption2", .caption2)]
    var ts: [String: Any] = [:]
    for (n, s) in styles {
        let f = NSFont.preferredFont(forTextStyle: s)
        var d = fontInfo(f)
        if let e = NSFont(descriptor: f.fontDescriptor.withSymbolicTraits(.bold), size: 0) { d["emphasized"] = fontInfo(e) }
        ts[n] = d
    }
    var roles: [String: Any] = [:]
    for (n, f) in [("system", NSFont.systemFont(ofSize: 0)), ("label", .labelFont(ofSize: 0)), ("message", .messageFont(ofSize: 0)), ("menu", .menuFont(ofSize: 0)), ("menuBar", .menuBarFont(ofSize: 0)), ("controlContent", .controlContentFont(ofSize: 0)), ("titleBar", .titleBarFont(ofSize: 0)), ("palette", .paletteFont(ofSize: 0)), ("toolTips", .toolTipsFont(ofSize: 0)), ("monospacedSystem", .monospacedSystemFont(ofSize: 12, weight: .regular)), ("monospacedDigit", .monospacedDigitSystemFont(ofSize: 13, weight: .regular)), ("userFixedPitch", .userFixedPitchFont(ofSize: 0) ?? .systemFont(ofSize: 0))] { roles[n] = fontInfo(f) }
    var sizes: [String: Any] = [:]
    for (n, s) in controlSizes { sizes[n] = r4(NSFont.systemFontSize(for: s)) }
    var track: [String: Any] = [:]
    for s in 8...40 { track["\(s)"] = tracking(.systemFont(ofSize: CGFloat(s))).map { r4($0) } ?? NSNull() }
    writeJSON(["textStyles": ts, "roles": roles, "systemFontSizeForControlSize": sizes, "smallSystemFontSize": r4(NSFont.smallSystemFontSize), "labelFontSize": r4(NSFont.labelFontSize),
               "trackingPtBySize": track, "refString": refString], "typography.json")
}
