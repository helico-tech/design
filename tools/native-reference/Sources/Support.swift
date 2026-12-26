import AppKit
import Metal
import QuartzCore

// MARK: windows

/// A window that draws as key/main without the app being active. It is never ordered on screen
/// (except by AppKit itself for menus), so a run does not steal focus or flash windows.
class RefWindow: NSWindow {
    var drawsActive = true
    override var isKeyWindow: Bool { drawsActive }
    override var isMainWindow: Bool { drawsActive }
    override var canBecomeKey: Bool { true }
    @objc var hasKeyAppearance: Bool { drawsActive }
    @objc var hasMainAppearance: Bool { drawsActive }
}

func makeWindow(_ size: NSSize, style: NSWindow.StyleMask = [.borderless], scheme: Scheme, active: Bool = true) -> RefWindow {
    let w = RefWindow(contentRect: NSRect(origin: NSPoint(x: 100, y: 100), size: size), styleMask: style, backing: .buffered, defer: false)
    w.drawsActive = active
    w.animationBehavior = .none
    w.isReleasedWhenClosed = false
    w.appearance = scheme.appearance
    return w
}

func spin(_ s: TimeInterval) { RunLoop.current.run(until: Date().addingTimeInterval(s)) }

// MARK: schemes

struct Scheme: Hashable {
    let id: String
    let name: NSAppearance.Name
    /// `NSAppearance(named: .accessibilityHighContrast…)` silently returns the normal appearance while the system
    /// setting is off, so ask AppKit's private factory for the increased-contrast variant.
    var appearance: NSAppearance {
        guard id.contains("HighContrast") else { return NSAppearance(named: name)! }
        let s = NSSelectorFromString(isDark ? "_darkAquaAppearanceWithAccessibility:" : "_aquaAppearanceWithAccessibility:")
        typealias F = @convention(c) (AnyObject, Selector, Bool) -> NSAppearance
        let m = class_getClassMethod(NSAppearance.self, s)!
        return unsafeBitCast(method_getImplementation(m), to: F.self)(NSAppearance.self, s, true)
    }
    var isDark: Bool { id.lowercased().contains("dark") }
    static let light = Scheme(id: "light", name: .aqua)
    static let dark = Scheme(id: "dark", name: .darkAqua)
    static let lightHC = Scheme(id: "lightHighContrast", name: .accessibilityHighContrastAqua)
    static let darkHC = Scheme(id: "darkHighContrast", name: .accessibilityHighContrastDarkAqua)
    static let vibrantLight = Scheme(id: "vibrantLight", name: .vibrantLight)
    static let vibrantDark = Scheme(id: "vibrantDark", name: .vibrantDark)
    func resolve(_ c: NSColor) -> NSColor? {
        var out: NSColor?
        appearance.performAsCurrentDrawingAppearance { out = NSColor(cgColor: c.cgColor)?.usingColorSpace(.extendedSRGB) }
        return out
    }
}

// MARK: colour + json helpers

let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!

func r4(_ v: CGFloat) -> Double { v.isFinite ? (Double(v) * 10000).rounded() / 10000 : 0 }

func hex(_ c: NSColor) -> String {
    func b(_ v: CGFloat) -> Int { Int((min(max(v, 0), 1) * 255).rounded()) }
    return String(format: "#%02X%02X%02X", b(c.redComponent), b(c.greenComponent), b(c.blueComponent))
}

func css(_ c: NSColor) -> String {
    c.alphaComponent >= 0.9995 ? hex(c) : "\(hex(c)) / \(r4(c.alphaComponent))"
}

func css(_ c: CGColor?) -> String? {
    guard let c, let n = NSColor(cgColor: c)?.usingColorSpace(.extendedSRGB) else { return nil }
    return css(n)
}

func rect(_ r: CGRect) -> [Double] { [r4(r.minX), r4(r.minY), r4(r.width), r4(r.height)] }
func size(_ s: CGSize) -> [Double] { [r4(s.width), r4(s.height)] }

let root = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "output")

func writeJSON(_ o: Any, _ path: String) {
    let u = root.appendingPathComponent(path)
    try! FileManager.default.createDirectory(at: u.deletingLastPathComponent(), withIntermediateDirectories: true)
    try! JSONSerialization.data(withJSONObject: o, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]).write(to: u)
}

func writePNG(_ i: CGImage, _ path: String) {
    let u = root.appendingPathComponent(path)
    try! FileManager.default.createDirectory(at: u.deletingLastPathComponent(), withIntermediateDirectories: true)
    let rep = NSBitmapImageRep(cgImage: i)
    rep.size = NSSize(width: Double(i.width) / 2, height: Double(i.height) / 2) // 144 dpi
    try! rep.representation(using: .png, properties: [:])!.write(to: u)
}

// MARK: rendering

/// Renders real AppKit layer trees with Core Animation's own renderer (the code WindowServer runs),
/// in process and without a display. CABackdropLayer / glassBackground work here; cacheDisplay drops them.
enum LayerRenderer {
    static let device = MTLCreateSystemDefaultDevice()!
    static let queue = device.makeCommandQueue()!

    /// `layers` are moved out of their view hierarchy: the views are unusable afterwards.
    static func render(_ layers: [CALayer], size: CGSize, background: CGColor?, backdrop: CALayer? = nil, scale: CGFloat = 2) -> CGImage {
        let W = Int((size.width * scale).rounded()), H = Int((size.height * scale).rounded())
        let td = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm, width: W, height: H, mipmapped: false)
        td.usage = [.renderTarget, .shaderRead, .shaderWrite]
        td.storageMode = .shared
        let tex = device.makeTexture(descriptor: td)!
        let r = CARenderer(mtlTexture: tex, options: [kCARendererColorSpace: sRGB, kCARendererMetalCommandQueue: queue])
        let top = CALayer(), host = CALayer()
        CATransaction.begin(); CATransaction.setDisableActions(true)
        top.frame = CGRect(x: 0, y: 0, width: W, height: H)
        host.anchorPoint = .zero; host.position = .zero
        host.bounds = CGRect(origin: .zero, size: size)
        host.transform = CATransform3DMakeScale(scale, scale, 1)
        host.backgroundColor = background
        if let backdrop { backdrop.frame = host.bounds; host.addSublayer(backdrop) }
        for l in layers { l.removeFromSuperlayer(); host.addSublayer(l) }
        top.addSublayer(host)
        r.layer = top
        r.bounds = top.bounds
        CATransaction.commit(); CATransaction.flush()
        for _ in 0..<3 {
            r.beginFrame(atTime: CACurrentMediaTime(), timeStamp: nil)
            r.addUpdate(r.bounds); r.render(); r.endFrame()
            spin(0.02)
        }
        let cb = queue.makeCommandBuffer()!; cb.commit(); cb.waitUntilCompleted()
        // texture row 0 is the bottom row (y-up root), so flip while reading back
        var px = [UInt8](repeating: 0, count: W * H * 4), out = px
        tex.getBytes(&px, bytesPerRow: W * 4, from: MTLRegionMake2D(0, 0, W, H), mipmapLevel: 0)
        for y in 0..<H { out.replaceSubrange((H - 1 - y) * W * 4..<(H - y) * W * 4, with: px[y * W * 4..<(y + 1) * W * 4]) }
        let ctx = CGContext(data: &out, width: W, height: H, bitsPerComponent: 8, bytesPerRow: W * 4, space: sRGB,
                            bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        return ctx.makeImage()!
    }
}

/// Second, independent capture path. No glass, no backdrop blur; used as cross-check.
func cacheDisplayImage(_ v: NSView) -> CGImage? {
    guard let rep = v.bitmapImageRepForCachingDisplay(in: v.bounds) else { return nil }
    v.cacheDisplay(in: v.bounds, to: rep)
    return rep.converting(to: .sRGB, renderingIntent: .relativeColorimetric)?.cgImage
}

func pixel(_ i: CGImage, _ x: Int, _ y: Int) -> [Int] {
    var p = [UInt8](repeating: 0, count: 4)
    let c = CGContext(data: &p, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    c.interpolationQuality = .none
    c.draw(i, in: CGRect(x: -x, y: y - i.height + 1, width: i.width, height: i.height))
    return p.map(Int.init)
}

// MARK: layer dump

func plain(_ v: Any?) -> Any? {
    switch v {
    case nil: return nil
    case let n as NSNumber: return r4(CGFloat(truncating: n))
    case let s as String: return s
    case let a as [Any]: return a.map { plain($0) ?? "nil" }
    case let v as NSValue:
        let t = String(cString: v.objCType)
        if t.contains("CGPoint") { return [r4(v.pointValue.x), r4(v.pointValue.y)] }
        if t.contains("CGSize") { return size(v.sizeValue) }
        if t.contains("CGRect") { return rect(v.rectValue) }
        if t.contains("CAColorMatrix") {
            var m = [Float](repeating: 0, count: 20); v.getValue(&m, size: 80)
            return m.map { r4(CGFloat($0)) }
        }
        return t
    default:
        let any = v as AnyObject
        if CFGetTypeID(any) == CGColor.typeID { return css((any as! CGColor)) ?? "?" }
        return "\(any)".prefix(120).description
    }
}

func filterInfo(_ f: Any) -> [String: Any] {
    let o = f as AnyObject
    guard let n = o.value(forKey: "name") as? String else { return ["name": "\(f)"] }
    var d: [String: Any] = ["name": n]
    if let t = o.value(forKey: "type") as? String, t != n { d["type"] = t }
    if o.responds(to: NSSelectorFromString("inputKeys")), let keys = o.value(forKey: "inputKeys") as? [String] {
        for k in keys { if let v = plain(o.value(forKey: k)) { d[k] = v } }
    }
    return d
}

/// Dumps everything a web implementation can use. `origin` accumulates so frames are in root points, y-down.
func dumpLayer(_ l: CALayer, in rootLayer: CALayer) -> [String: Any]? {
    if l.isHidden || l.opacity == 0 { return nil }
    var d: [String: Any] = ["class": "\(type(of: l))".components(separatedBy: "<")[0]]
    let f = l.convert(l.bounds, to: rootLayer)
    d["frame"] = [r4(f.minX), r4(rootLayer.bounds.height - f.maxY), r4(f.width), r4(f.height)]
    if let n = l.name, !n.hasPrefix("@") { d["name"] = n }
    if let c = css(l.backgroundColor), l.backgroundColor!.alpha > 0 { d["background"] = c }
    if l.cornerRadius > 0 { d["cornerRadius"] = r4(l.cornerRadius); d["cornerCurve"] = l.cornerCurve.rawValue }
    if l.borderWidth > 0, let c = css(l.borderColor) { d["border"] = ["width": r4(l.borderWidth), "color": c] }
    if l.shadowOpacity > 0 { d["shadow"] = ["opacity": r4(CGFloat(l.shadowOpacity)), "radius": r4(l.shadowRadius), "offset": size(l.shadowOffset), "color": css(l.shadowColor) ?? ""] }
    if l.opacity < 1 { d["opacity"] = r4(CGFloat(l.opacity)) }
    if l.contents != nil { d["hasContents"] = true }
    if let g = l as? CAGradientLayer { d["gradient"] = (g.colors ?? []).compactMap { css(($0 as! CGColor)) }; d["gradientLocations"] = g.locations ?? [] }
    if let s = l as? CAShapeLayer { d["shape"] = ["fill": css(s.fillColor) ?? "none", "stroke": css(s.strokeColor) ?? "none", "lineWidth": r4(s.lineWidth), "path": s.path.map { rect($0.boundingBoxOfPath) } ?? []] }
    if let c = l.compositingFilter { d["blend"] = "\(c)" }
    if let fs = l.filters, !fs.isEmpty { d["filters"] = fs.map(filterInfo) }
    let kids = (l.sublayers ?? []).compactMap { dumpLayer($0, in: rootLayer) }
    if !kids.isEmpty { d["children"] = kids }
    return d
}
