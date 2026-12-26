import AppKit

/// Reports itself as active with our window as key, so controls and focus rings draw in their active state
/// while the user's frontmost app stays frontmost.
final class RefApp: NSApplication {
    static var key: NSWindow?
    override var isActive: Bool { RefApp.key != nil }
    override var keyWindow: NSWindow? { RefApp.key }
    override var mainWindow: NSWindow? { RefApp.key }
}

// usage: native-reference <outdir> <colors|accent ID VALUE|typography|metrics|controls [filter]|windows|transient|materials|manifest>
let mode = CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "colors"
let arg = CommandLine.arguments.count > 3 ? CommandLine.arguments[3] : ""
if mode == "accent", let v = CommandLine.arguments.last.flatMap(Int.init) { // volatile domain: this process only, never saved
    UserDefaults.standard.setVolatileDomain(["AppleAccentColor": v], forName: UserDefaults.argumentDomain)
}
let app = RefApp.shared
app.setActivationPolicy(.accessory)

switch mode {
case "colors": dumpColors()
case "accent": dumpAccent(arg)
case "typography": dumpTypography()
case "metrics": writeJSON(windowMetrics(), "window-metrics.json")
case "materials": measureMaterials()
case "controls":
    var manifest: [[String: Any]] = [], metrics: [String: Any] = [:]
    // No increased-contrast images: controls read the system setting, not the appearance, so they would be wrong.
    for s in [Scheme.light, .dark] {
        var layers: [String: Any] = [:]
        for spec in catalog() where arg.isEmpty || spec.id.contains(arg) {
            let e = capture(spec, s, layers: &layers)
            manifest.append(e)
            if s == .light, spec.state == "normal" || spec.state == "on" {
                metrics["\(spec.control).\(spec.variant).\(spec.size)"] = ["intrinsic": e["intrinsic"]!, "renderedSize": Array((e["controlRectPt"] as! [Double])[2...]), "alignmentInsetsTRBL": e["alignmentInsets"]!, "firstBaselineFromTop": e["firstBaselineFromTop"]!, "facesWHRadiusFill": faces(layers[spec.id] as? [String: Any] ?? [:])]
            }
        }
        writeJSON(layers, "layers/controls-\(s.id).json")
    }
    writeJSON(manifest, "manifest-controls.json"); writeJSON(metrics, "control-metrics.json")
case "windows", "transient":
    var manifest: [[String: Any]] = []
    for s in [Scheme.light, .dark] {
        var layers: [String: Any] = [:]
        manifest += mode == "windows" ? captureWindows(s, layers: &layers) : captureTransient(s, layers: &layers)
        writeJSON(layers, "layers/\(mode)-\(s.id).json")
    }
    writeJSON(manifest, "manifest-\(mode).json")
case "manifest": // merge the partial manifests, record the environment, and fail on missing or blank images
    var all: [[String: Any]] = []
    for part in ["controls", "windows", "transient"] {
        guard let d = try? Data(contentsOf: root.appendingPathComponent("manifest-\(part).json")), let a = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] else { continue }
        all += a; try? FileManager.default.removeItem(at: root.appendingPathComponent("manifest-\(part).json"))
    }
    var bad: [String] = []
    for e in all {
        let f = e["file"] as! String
        guard let i = NSBitmapImageRep(data: (try? Data(contentsOf: root.appendingPathComponent(f))) ?? Data())?.cgImage else { bad.append(f + " (missing)"); continue }
        var px = [UInt8](repeating: 0, count: i.width * i.height * 4)
        CGContext(data: &px, width: i.width, height: i.height, bitsPerComponent: 8, bytesPerRow: i.width * 4, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!.draw(i, in: CGRect(x: 0, y: 0, width: i.width, height: i.height))
        if !stride(from: 4, to: px.count, by: 4).contains(where: { px[$0] != px[0] || px[$0 + 1] != px[1] || px[$0 + 2] != px[2] }) { bad.append(f + " (blank)") }
    }
    let v = ProcessInfo.processInfo.operatingSystemVersion
    writeJSON(["environment": ["macOS": "\(v.majorVersion).\(v.minorVersion).\(v.patchVersion)", "linkedSDK": arg, "capturedAt": ISO8601DateFormatter().string(from: Date()), "renderer": "CARenderer (Metal, in process)", "colorSpace": "sRGB", "scale": 2, "accentHex": hex(Scheme.light.resolve(.controlAccentColor)!), "reduceTransparency": NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency, "increaseContrast": NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast], "entries": all], "manifest.json")
    print("\(all.count) images, \(bad.count) bad", bad.joined(separator: "\n"))
    exit(bad.isEmpty && !all.isEmpty ? 0 : 1)
default: print("unknown mode \(mode)"); exit(2)
}
