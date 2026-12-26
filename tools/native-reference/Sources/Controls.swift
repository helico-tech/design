import AppKit

let controlSizes: [(String, NSControl.ControlSize)] = [("mini", .mini), ("small", .small), ("regular", .regular), ("large", .large), ("extraLarge", .extraLarge)]

struct Spec {
    var id: String            // "<control>.<variant>.<size>.<state>"
    var control: String, variant: String, size: String, state: String
    var width: CGFloat? = nil, height: CGFloat? = nil
    var active = true
    var backdrop = "window"   // window | stripes
    var focus = false
    var settle: TimeInterval = 0.06
    var make: () -> NSView
}

func symbol(_ n: String) -> NSImage { NSImage(systemSymbolName: n, accessibilityDescription: nil)! }

func button(_ t: String, _ f: (NSButton) -> Void = { _ in }) -> NSButton { let b = NSButton(title: t, target: nil, action: nil); f(b); return b }
func iconButton(_ s: String, _ f: (NSButton) -> Void = { _ in }) -> NSButton { let b = NSButton(image: symbol(s), target: nil, action: nil); f(b); return b }
func popup(pullsDown: Bool = false) -> NSPopUpButton {
    let p = NSPopUpButton(frame: .zero, pullsDown: pullsDown); p.addItems(withTitles: ["Automatic", "Light", "Dark"]); return p
}
func segmented(_ mode: NSSegmentedControl.SwitchTracking = .selectOne) -> NSSegmentedControl {
    let s = NSSegmentedControl(labels: ["Day", "Week", "Month"], trackingMode: mode, target: nil, action: nil)
    if mode == .selectOne { s.selectedSegment = 0 }; return s
}
func slider(_ v: Double = 0.5, ticks: Int = 0) -> NSSlider { let s = NSSlider(value: v, minValue: 0, maxValue: 1, target: nil, action: nil); s.numberOfTickMarks = ticks; return s }
func glass(_ style: NSGlassEffectView.Style, radius: CGFloat = 20, tint: NSColor? = nil) -> NSView {
    let g = NSGlassEffectView(); g.style = style; g.cornerRadius = radius; g.tintColor = tint
    let holder = NSView(), l = NSTextField(labelWithString: "Glass"); holder.addSubview(l); l.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([l.centerXAnchor.constraint(equalTo: holder.centerXAnchor), l.centerYAnchor.constraint(equalTo: holder.centerYAnchor)])
    g.contentView = holder; return g
}

func catalog() -> [Spec] {
    var out: [Spec] = []
    func add(_ c: String, _ v: String = "default", _ z: String = "regular", _ s: String = "normal", w: CGFloat? = nil, h: CGFloat? = nil, active: Bool = true, bg: String = "window", focus: Bool = false, settle: TimeInterval = 0.06, _ make: @escaping () -> NSView) {
        out.append(Spec(id: [c, v, z, s].joined(separator: "."), control: c, variant: v, size: z, state: s, width: w, height: h, active: active, backdrop: bg, focus: focus, settle: settle, make: make))
    }
    func sized<V: NSControl>(_ z: NSControl.ControlSize, _ v: V) -> V {
        v.controlSize = z; v.font = .systemFont(ofSize: NSFont.systemFontSize(for: z)); return v
    }
    /// normal / disabled / inactive window, for every control
    func std(_ c: String, _ v: String = "default", w: CGFloat? = nil, h: CGFloat? = nil, bg: String = "window", _ make: @escaping () -> NSControl) {
        add(c, v, "regular", "disabled", w: w, h: h, bg: bg) { let x = make(); x.isEnabled = false; return x }
        add(c, v, "regular", "inactiveWindow", w: w, h: h, active: false, bg: bg, make)
    }

    // buttons
    let kinds: [(String, String, (NSButton) -> Void)] = [
        ("push", "window", { _ in }),
        ("default", "window", { $0.keyEquivalent = "\r" }),
        ("destructive", "window", { $0.hasDestructiveAction = true }),
        ("destructivePrimary", "window", { $0.hasDestructiveAction = true; $0.tintProminence = .primary }),
        ("tintSecondary", "window", { $0.tintProminence = .secondary }),
        ("glass", "stripes", { $0.bezelStyle = .glass }),
        ("glassProminent", "stripes", { $0.bezelStyle = .glass; $0.tintProminence = .primary }),
        ("toolbar", "window", { $0.bezelStyle = .toolbar }),
        ("accessoryBar", "window", { $0.bezelStyle = .accessoryBar; $0.setButtonType(.pushOnPushOff); $0.state = .on }),
        ("accessoryBarAction", "window", { $0.bezelStyle = .accessoryBarAction }),
        ("badge", "window", { $0.bezelStyle = .badge }),
        ("flexiblePush", "window", { $0.bezelStyle = .flexiblePush }),
        ("smallSquare", "window", { $0.bezelStyle = .smallSquare }),
        ("borderless", "window", { $0.isBordered = false }),
    ]
    for (v, bg, f) in kinds {
        for (zn, z) in controlSizes where ["push", "default", "glass", "glassProminent"].contains(v) || zn == "regular" {
            add("button", v, zn, bg: bg) { sized(z, button("Button", f)) }
        }
        add("button", v, "regular", "pressed", bg: bg) { button("Button") { f($0); $0.highlight(true) } }
        std("button", v, bg: bg) { button("Button", f) }
    }
    add("button", "push", "regular", "focused", focus: true) { button("Button") }
    for (v, bg, f) in kinds where ["push", "glass", "toolbar"].contains(v) {
        add("button", v + "Icon", bg: bg) { iconButton("square.and.arrow.up", f) }
        add("button", v + "IconText", bg: bg) { button("Share") { f($0); $0.image = symbol("square.and.arrow.up"); $0.imagePosition = .imageLeading } }
    }
    for (n, sh) in [("capsule", NSControl.BorderShape.capsule), ("roundedRectangle", .roundedRectangle), ("circle", .circle)] {
        add("button", "glass-" + n, "large", bg: "stripes") { sized(.large, iconButton("plus") { $0.bezelStyle = .glass; $0.borderShape = sh }) }
        add("button", "push-" + n, "large") { sized(.large, iconButton("plus") { $0.borderShape = sh }) }
    }
    add("button", "help") { button("") { $0.bezelStyle = .helpButton } }
    for on in [false, true] { add("button", "disclosure", "regular", on ? "on" : "off") { button("") { $0.bezelStyle = .disclosure; $0.setButtonType(.pushOnPushOff); $0.state = on ? .on : .off } } }
    add("button", "pushDisclosure") { button("") { $0.bezelStyle = .pushDisclosure; $0.setButtonType(.pushOnPushOff) } }

    // checkbox / radio / switch
    for (c, mk) in [("checkbox", { NSButton(checkboxWithTitle: "Checkbox", target: nil, action: nil) }), ("radio", { NSButton(radioButtonWithTitle: "Radio", target: nil, action: nil) })] as [(String, () -> NSButton)] {
        let states: [(String, NSControl.StateValue)] = c == "radio" ? [("off", .off), ("on", .on)] : [("off", .off), ("on", .on), ("mixed", .mixed)]
        for (sn, s) in states {
            for (zn, z) in controlSizes { add(c, "default", zn, sn) { let b = mk(); b.allowsMixedState = sn == "mixed"; b.state = s; return sized(z, b) } }
            add(c, "default", "regular", sn + "-pressed") { let b = mk(); b.allowsMixedState = sn == "mixed"; b.state = s; b.highlight(true); return b }
            std(c, sn) { let b = mk(); b.allowsMixedState = sn == "mixed"; b.state = s; return b }
        }
        add(c, "default", "regular", "focused", focus: true) { mk() }
    }
    for on in [false, true] {
        let sn = on ? "on" : "off"
        for (zn, z) in controlSizes { add("switch", "default", zn, sn, settle: 0.3) { let s = NSSwitch(); s.controlSize = z; s.state = on ? .on : .off; return s } }
        std("switch", sn) { let s = NSSwitch(); s.state = on ? .on : .off; return s }
    }
    add("switch", "default", "regular", "focused", focus: true) { let s = NSSwitch(); s.state = .on; return s }

    // text entry
    for (zn, z) in controlSizes {
        add("textfield", "default", zn, w: 160) { sized(z, NSTextField(string: "Text")) }
        add("searchfield", "default", zn, w: 180) { sized(z, NSSearchField()) }
        add("combobox", "default", zn, w: 160) { let c = NSComboBox(); c.addItems(withObjectValues: ["One", "Two"]); c.stringValue = "One"; return sized(z, c) }
    }
    add("textfield", "default", "regular", "placeholder", w: 160) { let t = NSTextField(string: ""); t.placeholderString = "Placeholder"; return t }
    add("textfield", "default", "regular", "focused", w: 160, focus: true) { NSTextField(string: "Text") }
    add("textfield", "secure", w: 160) { NSSecureTextField(string: "secret") }
    add("searchfield", "default", "regular", "filled", w: 180) { let s = NSSearchField(); s.stringValue = "Query"; return s }
    add("searchfield", "default", "regular", "focused", w: 180, focus: true) { NSSearchField() }
    std("textfield", w: 160) { NSTextField(string: "Text") }
    std("searchfield", w: 180) { NSSearchField() }
    add("tokenfield", w: 200) { let t = NSTokenField(); t.objectValue = ["Alpha", "Beta"]; return t }

    // popup / segmented / stepper / slider
    for (zn, z) in controlSizes {
        add("popup", "popup", zn) { sized(z, popup()) }
        add("popup", "pulldown", zn) { sized(z, popup(pullsDown: true)) }
        add("segmented", "selectOne", zn) { sized(z, segmented()) }
        add("stepper", "default", zn) { let s = NSStepper(); s.controlSize = z; return s }
        add("slider", "default", zn, w: 180) { let s = slider(); s.controlSize = z; return s }
        add("progressBar", "determinate", zn, w: 180) { let p = NSProgressIndicator(); p.isIndeterminate = false; p.doubleValue = 60; p.controlSize = z; return p }
        add("spinner", "indeterminate", zn) { let p = NSProgressIndicator(); p.style = .spinning; p.controlSize = z; p.startAnimation(nil); return p }
        add("spinner", "determinate", zn) { let p = NSProgressIndicator(); p.style = .spinning; p.isIndeterminate = false; p.doubleValue = 60; p.controlSize = z; return p }
    }
    std("popup", "popup") { popup() }
    add("popup", "popup", "regular", "focused", focus: true) { popup() }
    std("segmented", "selectOne") { segmented() }
    add("segmented", "selectAny") { let s = segmented(.selectAny); s.setSelected(true, forSegment: 0); s.setSelected(true, forSegment: 2); return s }
    add("segmented", "momentary") { segmented(.momentary) }
    add("segmented", "roleTabs") { let s = segmented(); s.role = .tabs; return s }
    add("segmented", "roleValueSelection") { let s = segmented(); s.role = .valueSelection; return s }
    add("segmented", "capsule") { let s = segmented(); s.borderShape = .capsule; return s }
    std("slider", w: 180) { slider() }
    add("slider", "ticks", w: 180) { slider(0.5, ticks: 5) }
    add("slider", "vertical", w: 20, h: 120) { let s = slider(); s.isVertical = true; return s }
    add("slider", "circular") { let s = slider(); s.sliderType = .circular; return s }
    add("slider", "default", "regular", "focused", w: 180, focus: true) { slider() }
    std("stepper") { NSStepper() }
    add("progressBar", "indeterminate", w: 180) { let p = NSProgressIndicator(); p.startAnimation(nil); return p }

    // misc
    add("datepicker", "textFieldAndStepper") { let d = NSDatePicker(); d.dateValue = refDate; return d }
    add("datepicker", "clockAndCalendar", settle: 0.2) { let d = NSDatePicker(); d.datePickerStyle = .clockAndCalendar; d.dateValue = refDate; return d }
    add("colorwell", "default", w: 44, h: 24) { let c = NSColorWell(); c.color = .systemOrange; return c }
    add("colorwell", "expanded", w: 64, h: 24) { let c = NSColorWell(style: .expanded); c.color = .systemOrange; return c }
    add("levelIndicator", "continuous", w: 140, h: 18) { let l = NSLevelIndicator(); l.levelIndicatorStyle = .continuousCapacity; l.maxValue = 10; l.doubleValue = 6; l.warningValue = 7; l.criticalValue = 9; return l }
    add("levelIndicator", "discrete", w: 140, h: 18) { let l = NSLevelIndicator(); l.levelIndicatorStyle = .discreteCapacity; l.maxValue = 5; l.doubleValue = 3; return l }
    add("levelIndicator", "rating") { let l = NSLevelIndicator(); l.levelIndicatorStyle = .rating; l.maxValue = 5; l.doubleValue = 3; return l }
    add("pathcontrol", w: 420) { let p = NSPathControl(); p.url = URL(fileURLWithPath: "/System/Library/Fonts"); return p }
    add("box", "primary", w: 200, h: 90) { let b = NSBox(); b.title = "Group"; return b }
    add("box", "separator", w: 200, h: 5) { let b = NSBox(); b.boxType = .separator; return b }
    add("tabview", w: 320, h: 160, settle: 0.2) { let t = NSTabView(); for n in ["General", "Advanced", "About"] { let i = NSTabViewItem(); i.label = n; i.view = NSView(); t.addTabViewItem(i) }; t.selectTabViewItem(at: 0); return t }
    for (n, st) in [("legacy", NSScroller.Style.legacy), ("overlay", .overlay)] {
        add("scroller", n, w: NSScroller.scrollerWidth(for: .regular, scrollerStyle: st), h: 160) { let s = NSScroller(frame: NSRect(x: 0, y: 0, width: 16, height: 160)); s.scrollerStyle = st; s.knobProportion = 0.4; s.doubleValue = 0.3; s.isEnabled = true; s.alphaValue = 1; return s }
    }
    add("label", "body") { NSTextField(labelWithString: "Body label") }
    add("label", "secondary") { let l = NSTextField(labelWithString: "Secondary label"); l.textColor = .secondaryLabelColor; return l }
    add("label", "link") { let l = NSTextField(labelWithString: "Link"); l.textColor = .linkColor; return l }

    // raw glass over a structured backdrop, and over the plain window
    for bg in ["stripes", "window"] {
        add("glass", "regular", "panel", bg, w: 220, h: 80, bg: bg) { glass(.regular) }
        add("glass", "clear", "panel", bg, w: 220, h: 80, bg: bg) { glass(.clear) }
        add("glass", "tinted", "panel", bg, w: 220, h: 80, bg: bg) { glass(.regular, tint: .controlAccentColor) }
        add("glass", "regular", "capsule", bg, w: 160, h: 36, bg: bg) { glass(.regular, radius: 18) }
    }
    return out
}

let refDate = Date(timeIntervalSince1970: 1_790_000_000)

/// Deterministic backdrop, easy to rebuild in CSS: 45 degrees is avoided on purpose.
/// 20pt vertical bars in 6 colours, 10pt tall black bar and 10pt white bar at 1/3 and 2/3 height.
let stripeColors = ["#FF3B30", "#FFCC00", "#34C759", "#00C7BE", "#007AFF", "#AF52DE"]
func cg(_ h: String) -> CGColor { let v = Int(h.dropFirst(), radix: 16)!; return CGColor(srgbRed: CGFloat(v >> 16) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1) }
func stripes(_ s: CGSize) -> CALayer {
    let l = CALayer()
    for i in 0...Int(s.width / 20) { let b = CALayer(); b.frame = CGRect(x: CGFloat(i) * 20, y: 0, width: 20, height: s.height); b.backgroundColor = cg(stripeColors[i % 6]); l.addSublayer(b) }
    for (f, c) in [(CGFloat(2) / 3, "#000000"), (CGFloat(1) / 3, "#FFFFFF")] { let b = CALayer(); b.frame = CGRect(x: 0, y: (s.height * f).rounded() - 5, width: s.width, height: 10); b.backgroundColor = cg(c); l.addSublayer(b) }
    return l
}

func diff(_ a: CGImage, _ b: CGImage) -> [String: Any] {
    let W = a.width, H = a.height
    func px(_ i: CGImage) -> [UInt8] {
        var p = [UInt8](repeating: 0, count: W * H * 4)
        CGContext(data: &p, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!.draw(i, in: CGRect(x: 0, y: 0, width: W, height: H)); return p
    }
    let x = px(a), y = px(b); var sum = 0, bad = 0
    for i in stride(from: 0, to: x.count, by: 4) { var m = 0; for c in 0..<3 { m = max(m, abs(Int(x[i + c]) - Int(y[i + c]))) }; sum += m; if m > 16 { bad += 1 } }
    return ["meanAbs255": r4(CGFloat(sum) / CGFloat(W * H)), "pctOver16": r4(CGFloat(bad) / CGFloat(W * H) * 100)]
}

func over(_ i: CGImage, _ bg: CGColor) -> CGImage {
    let c = CGContext(data: nil, width: i.width, height: i.height, bitsPerComponent: 8, bytesPerRow: 0, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let r = CGRect(x: 0, y: 0, width: i.width, height: i.height); c.setFillColor(bg); c.fill(r); c.draw(i, in: r); return c.makeImage()!
}

/// Radii of the shapes that make up the control face, in paint order: [w, h, radius, fill].
func faces(_ d: [String: Any]) -> [[Any]] {
    var out: [[Any]] = []
    func walk(_ n: [String: Any]) {
        if let r = n["cornerRadius"], let f = n["frame"] as? [Double], f[2] > 0 { out.append([f[2], f[3], r, n["background"] ?? (n["border"] as? [String: Any])?["color"] ?? "\(n["class"]!)"]) }
        (n["children"] as? [[String: Any]])?.forEach(walk)
    }
    walk(d); return out
}

let pad: CGFloat = 20

func capture(_ s: Spec, _ scheme: Scheme, layers: inout [String: Any]) -> [String: Any] {
    autoreleasepool {
        let v = s.make()
        let fit = v.fittingSize, intrinsic = v.intrinsicContentSize
        var sz = NSSize(width: s.width ?? max(fit.width, intrinsic.width), height: s.height ?? (intrinsic.height > 0 ? intrinsic.height : fit.height))
        if sz.height <= 0 { sz.height = 24 }; if sz.width <= 0 { sz.width = 100 }
        sz = NSSize(width: ceil(sz.width), height: ceil(sz.height))
        let full = NSSize(width: sz.width + 2 * pad, height: sz.height + 2 * pad)
        let w = makeWindow(full, scheme: scheme, active: s.active)
        RefApp.key = s.active ? w : nil
        let c = NSView(frame: NSRect(origin: .zero, size: full)); c.wantsLayer = true
        w.contentView = c
        v.frame = NSRect(x: pad, y: pad, width: sz.width, height: sz.height)
        c.addSubview(v)
        if s.focus { w.becomeKey(); w.makeFirstResponder(v); (v as? NSTextField)?.currentEditor()?.selectedRange = NSRange(location: 0, length: 0) }
        w.layoutIfNeeded(); w.displayIfNeeded()
        spin(s.focus ? 1.3 : s.settle)
        let bg = scheme.resolve(.windowBackgroundColor)!.cgColor
                let cache = cacheDisplayImage(c)
        let frameView = c.superview! // focus rings live next to the content view
        let dump = dumpLayer(v.layer!, in: v.layer!) ?? [:]
        let img = LayerRenderer.render(frameView.layer?.sublayers ?? [c.layer!], size: full, background: bg, backdrop: s.backdrop == "stripes" ? stripes(full) : nil)
        let file = "controls/\(scheme.id)/\(s.id).png"
        writePNG(img, file)
        layers[s.id] = dump
        var e: [String: Any] = ["id": s.id, "kind": "control", "control": s.control, "variant": s.variant, "controlSize": s.size, "state": s.state, "scheme": scheme.id, "file": file,
            "scale": 2, "imageSizePt": size(full), "controlRectPt": [pad, pad, sz.width, sz.height].map(r4), "backdrop": s.backdrop,
            "alignmentInsets": [v.alignmentRectInsets.top, v.alignmentRectInsets.right, v.alignmentRectInsets.bottom, v.alignmentRectInsets.left].map(r4),
            "intrinsic": size(intrinsic), "firstBaselineFromTop": r4(v.firstBaselineOffsetFromTop)]
        if let cache, s.backdrop == "window", cache.width == img.width { e["cacheDisplayDiff"] = diff(img, over(cache, bg)) }
        w.contentView = nil; w.close()
        return e
    }
}
