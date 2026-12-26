import AppKit
import SwiftUI

// MARK: capture of whole windows

func dbl(_ o: NSObject, _ sel: String) -> Double? {
    let s = NSSelectorFromString(sel)
    guard o.responds(to: s), let m = class_getInstanceMethod(type(of: o), s), String(cString: method_getTypeEncoding(m)!).hasPrefix("d") else { return nil }
    typealias G = @convention(c) (AnyObject, Selector) -> Double
    return unsafeBitCast(method_getImplementation(m), to: G.self)(o, s)
}

func windowRadius(_ w: NSWindow) -> CGFloat {
    let q = NSSelectorFromString("_effectiveCornerRadii") // private; menus report their radius only here
    if w.responds(to: q), let r = w.perform(q)?.takeUnretainedValue() as? NSViewCornerRadii, r.topLeft > 0 { return r.topLeft }
    if let r = w.contentView?.superview?.effectiveCornerRadii { return r.topLeft }
    return CGFloat(dbl(w, "_cornerRadius") ?? 0)
}

/// Drop shadow and rim as AppKit hands them to WindowServer (private `shadowParameters`, read only).
func windowShadow(_ w: NSWindow) -> [String: Any] {
    let q = NSSelectorFromString("shadowParameters")
    guard w.hasShadow, w.responds(to: q), let d = w.perform(q)?.takeUnretainedValue() as? [String: NSNumber] else { return [:] }
    return Dictionary(uniqueKeysWithValues: d.map { ($0.key.replacingOccurrences(of: "com.apple.WindowShadow", with: "").replacingOccurrences(of: "Inctive", with: "Inactive"), r4(CGFloat(truncating: $0.value)) as Any) })
}

/// Renders the frame view (titlebar included), masked with the window's own corner radius. Outside = transparent.
/// The WindowServer drop shadow and rim are not part of the layer tree and so are not in the image.
func captureWindow(_ w: NSWindow, _ id: String, _ scheme: Scheme, note: String = "", layers: inout [String: Any]) -> [String: Any] {
    let frame = w.contentView!.superview!, full = frame.bounds.size, radius = windowRadius(w)
    let cache = cacheDisplayImage(frame)
    layers[id] = dumpLayer(frame.layer!, in: frame.layer!) ?? [:]
    let bg = scheme.resolve(.windowBackgroundColor)!.cgColor
    let raw = LayerRenderer.render(frame.layer?.sublayers ?? [], size: full, background: bg)
    let c = CGContext(data: nil, width: raw.width, height: raw.height, bitsPerComponent: 8, bytesPerRow: 0, space: sRGB, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    let r = CGRect(x: 0, y: 0, width: raw.width, height: raw.height)
    c.addPath(Path(roundedRect: r, cornerRadius: radius * 2, style: .continuous).cgPath); c.clip(); c.draw(raw, in: r)
    let file = "windows/\(scheme.id)/\(id).png"
    writePNG(c.makeImage()!, file)
    var e: [String: Any] = ["id": id, "kind": "window", "scheme": scheme.id, "file": file, "scale": 2, "imageSizePt": size(full), "cornerRadius": r4(radius), "shadow": windowShadow(w), "state": "active", "backdrop": "window", "note": note]
    if let cache, cache.width == raw.width { e["cacheDisplayDiff"] = diff(raw, over(cache, bg)) }
    return e
}

// MARK: sample content

struct Row { let name, date, size, kind, icon: String }
let rows: [Row] = [
    .init(name: "Annual Report.pages", date: "12 Dec 2026 at 09:41", size: "2.4 MB", kind: "Pages Document", icon: "doc.richtext"),
    .init(name: "Budget.numbers", date: "11 Dec 2026 at 17:20", size: "840 KB", kind: "Numbers Spreadsheet", icon: "tablecells"),
    .init(name: "Design", date: "10 Dec 2026 at 08:02", size: "--", kind: "Folder", icon: "folder"),
    .init(name: "Icon.sketch", date: "9 Dec 2026 at 14:35", size: "12.8 MB", kind: "Sketch Document", icon: "scribble"),
    .init(name: "Keynote.key", date: "8 Dec 2026 at 11:11", size: "48.1 MB", kind: "Keynote Presentation", icon: "chart.bar.doc.horizontal"),
    .init(name: "Notes.txt", date: "7 Dec 2026 at 22:47", size: "4 KB", kind: "Plain Text Document", icon: "doc.text"),
    .init(name: "Photos", date: "6 Dec 2026 at 16:03", size: "--", kind: "Folder", icon: "folder"),
    .init(name: "Screen Recording.mov", date: "5 Dec 2026 at 10:29", size: "310 MB", kind: "QuickTime Movie", icon: "film"),
    .init(name: "Todo.md", date: "4 Dec 2026 at 13:58", size: "2 KB", kind: "Markdown Document", icon: "doc.plaintext"),
    .init(name: "Website", date: "3 Dec 2026 at 09:15", size: "--", kind: "Folder", icon: "folder"),
]
let sideItems: [(String, String?)] = [("Favorites", nil), ("Inbox", "tray"), ("Recents", "clock"), ("Documents", "doc"), ("Downloads", "arrow.down.circle"), ("Locations", nil), ("Drive", "icloud"), ("Network", "network"), ("Tags", nil), ("Work", "tag"), ("Home", "tag")]

func cell(_ t: String, _ icon: String?, color: NSColor? = nil) -> NSTableCellView {
    let c = NSTableCellView(), l = NSTextField(labelWithString: t); l.lineBreakMode = .byTruncatingTail
    if let color { l.textColor = color }
    c.textField = l; c.addSubview(l); l.translatesAutoresizingMaskIntoConstraints = false
    var lead = c.leadingAnchor, gap: CGFloat = 0
    if let icon { let i = NSImageView(image: symbol(icon)); c.imageView = i; c.addSubview(i); i.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([i.leadingAnchor.constraint(equalTo: c.leadingAnchor), i.widthAnchor.constraint(equalToConstant: 18), i.centerYAnchor.constraint(equalTo: c.centerYAnchor)]); lead = i.trailingAnchor; gap = 6 }
    NSLayoutConstraint.activate([l.leadingAnchor.constraint(equalTo: lead, constant: gap), l.trailingAnchor.constraint(lessThanOrEqualTo: c.trailingAnchor), l.centerYAnchor.constraint(equalTo: c.centerYAnchor)])
    return c
}

final class TableData: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    func numberOfRows(in t: NSTableView) -> Int { rows.count }
    func tableView(_ t: NSTableView, viewFor c: NSTableColumn?, row r: Int) -> NSView? {
        let x = rows[r]
        switch c?.identifier.rawValue { case "name": return cell(x.name, x.icon); case "date": return cell(x.date, nil, color: .secondaryLabelColor); case "size": return cell(x.size, nil, color: .secondaryLabelColor); default: return cell(x.kind, nil, color: .secondaryLabelColor) }
    }
}
final class SideData: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    func numberOfRows(in t: NSTableView) -> Int { sideItems.count }
    func tableView(_ t: NSTableView, isGroupRow r: Int) -> Bool { sideItems[r].1 == nil }
    func tableView(_ t: NSTableView, viewFor c: NSTableColumn?, row r: Int) -> NSView? { cell(sideItems[r].0, sideItems[r].1) }
}
struct MailRow { let from, subject, body, time: String }
let mails: [MailRow] = (0..<8).map { i in
    let f = ["Ada Lovelace", "Grace Hopper", "Alan Turing", "Katherine Johnson", "Linus Pauling", "Marie Curie", "Edsger Dijkstra", "Barbara Liskov"]
    return .init(from: f[i], subject: ["Notes on the engine", "Compiler status", "Machine review", "Trajectory numbers", "Bond draft", "Lab schedule", "Structured review", "Substitution"][i], body: "The attached summary covers the open points from last week and the next steps we agreed on.", time: "\(9 + i):0\(i)")
}
final class MailData: NSObject, NSTableViewDataSource, NSTableViewDelegate {
    func numberOfRows(in t: NSTableView) -> Int { mails.count }
    func tableView(_ t: NSTableView, viewFor c: NSTableColumn?, row r: Int) -> NSView? {
        let m = mails[r], c = NSTableCellView()
        func l(_ s: String, _ f: NSFont, _ col: NSColor, lines: Int = 1) -> NSTextField { let x = NSTextField(labelWithString: s); x.font = f; x.textColor = col; x.maximumNumberOfLines = lines; x.cell?.wraps = lines > 1; x.lineBreakMode = lines > 1 ? .byWordWrapping : .byTruncatingTail; x.translatesAutoresizingMaskIntoConstraints = false; c.addSubview(x); return x }
        let a = l(m.from, .preferredFont(forTextStyle: .headline), .labelColor), t = l(m.time, .preferredFont(forTextStyle: .subheadline), .secondaryLabelColor)
        let s = l(m.subject, .preferredFont(forTextStyle: .subheadline), .labelColor), b = l(m.body, .preferredFont(forTextStyle: .subheadline), .secondaryLabelColor, lines: 2)
        b.setContentCompressionResistancePriority(.defaultLow, for: .horizontal); c.textField = a
        NSLayoutConstraint.activate([a.leadingAnchor.constraint(equalTo: c.leadingAnchor, constant: 8), a.topAnchor.constraint(equalTo: c.topAnchor, constant: 8), t.trailingAnchor.constraint(equalTo: c.trailingAnchor, constant: -4), t.firstBaselineAnchor.constraint(equalTo: a.firstBaselineAnchor), s.leadingAnchor.constraint(equalTo: a.leadingAnchor), s.topAnchor.constraint(equalTo: a.bottomAnchor, constant: 2), b.leadingAnchor.constraint(equalTo: a.leadingAnchor), b.trailingAnchor.constraint(equalTo: t.trailingAnchor), b.topAnchor.constraint(equalTo: s.bottomAnchor, constant: 2)])
        return c
    }
}
let tableData = TableData(), sideData = SideData(), mailData = MailData()

func scroll(_ t: NSView) -> NSScrollView { let s = NSScrollView(); s.documentView = t; s.hasVerticalScroller = true; s.scrollerStyle = .overlay; s.drawsBackground = !(t is NSTableView && (t as! NSTableView).style == .sourceList); return s }

func sidebarTable() -> NSTableView {
    let t = NSTableView(); t.style = .sourceList; t.headerView = nil; t.floatsGroupRows = false; t.rowSizeStyle = .default // follows the system sidebar icon size
    let c = NSTableColumn(identifier: .init("s")); c.resizingMask = .autoresizingMask; t.addTableColumn(c)
    t.dataSource = sideData; t.delegate = sideData; t.reloadData(); return t
}
func fileTable(_ style: NSTableView.Style = .automatic) -> NSTableView {
    let t = NSTableView(); t.style = style; t.usesAlternatingRowBackgroundColors = true; t.allowsMultipleSelection = true
    for (i, n, w) in [("name", "Name", 230.0), ("date", "Date Modified", 170), ("size", "Size", 80), ("kind", "Kind", 160)] { let c = NSTableColumn(identifier: .init(i)); c.title = n; c.width = w; t.addTableColumn(c) }
    t.tableColumns[0].sortDescriptorPrototype = NSSortDescriptor(key: "name", ascending: true); t.sortDescriptors = [t.tableColumns[0].sortDescriptorPrototype!]
    t.dataSource = tableData; t.delegate = tableData; t.reloadData(); return t
}
func mailTable() -> NSTableView {
    let t = NSTableView(); t.style = .inset; t.headerView = nil; t.rowHeight = 72; t.gridStyleMask = .solidHorizontalGridLineMask
    let c = NSTableColumn(identifier: .init("m")); c.resizingMask = .autoresizingMask; t.addTableColumn(c)
    t.dataSource = mailData; t.delegate = mailData; t.reloadData(); return t
}

final class VC: NSViewController { let v: NSView; init(_ v: NSView) { self.v = v; super.init(nibName: nil, bundle: nil) }; required init?(coder: NSCoder) { fatalError() }; override func loadView() { view = v } }

final class Bar: NSObject, NSToolbarDelegate {
    let ids: [NSToolbarItem.Identifier]; var split: NSSplitView?
    init(_ i: [String]) { ids = i.map { NSToolbarItem.Identifier($0) } }
    func toolbarDefaultItemIdentifiers(_: NSToolbar) -> [NSToolbarItem.Identifier] { ids }
    func toolbarAllowedItemIdentifiers(_: NSToolbar) -> [NSToolbarItem.Identifier] { ids }
    func toolbarSelectableItemIdentifiers(_: NSToolbar) -> [NSToolbarItem.Identifier] { ids.filter { $0.rawValue.hasPrefix("pref.") } }
    func toolbar(_: NSToolbar, itemForItemIdentifier id: NSToolbarItem.Identifier, willBeInsertedIntoToolbar: Bool) -> NSToolbarItem? {
        let i = make(id) // items without an action are dimmed, so give every one a harmless target
        for x in [i] + ((i as? NSToolbarItemGroup)?.subitems ?? []) where !(x is NSSearchToolbarItem || x is NSTrackingSeparatorToolbarItem) { x.autovalidates = false; x.target = self; x.action = #selector(noop); x.isEnabled = true }
        return i
    }
    @objc func noop() {}
    private func make(_ id: NSToolbarItem.Identifier) -> NSToolbarItem {
        let p = id.rawValue.split(separator: ":").map(String.init)
        switch p[0] {
        case "nav":
            let g = NSToolbarItemGroup(itemIdentifier: id, images: [symbol("chevron.left"), symbol("chevron.right")], selectionMode: .momentary, labels: ["Back", "Forward"], target: nil, action: nil); g.isNavigational = true; return g
        case "view": let g = NSToolbarItemGroup(itemIdentifier: id, images: ["square.grid.2x2", "list.bullet", "rectangle.split.3x1"].map(symbol), selectionMode: .selectOne, labels: ["Icons", "List", "Columns"], target: nil, action: nil); g.selectedIndex = 1; return g
        case "search": let s = NSSearchToolbarItem(itemIdentifier: id); s.preferredWidthForSearchField = 180; return s
        case "track2": return NSTrackingSeparatorToolbarItem(identifier: id, splitView: split!, dividerIndex: 1)
        case "prominent": let i = NSToolbarItem(itemIdentifier: id); i.image = symbol(p[1]); i.isBordered = true; i.style = .prominent; i.label = p[1]; return i
        default: let i = NSToolbarItem(itemIdentifier: id); i.image = symbol(p[1]); i.label = p.count > 2 ? p[2] : p[1]; i.isBordered = true; return i
        }
    }
}

func splitWindow(_ sz: NSSize, _ scheme: Scheme, title: String, subtitle: String, bar: [String], items: [(NSView, String, CGFloat)], active: Bool = true, style: NSWindow.ToolbarStyle = .unified) -> (RefWindow, Bar) {
    let w = makeWindow(sz, style: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], scheme: scheme, active: active)
    RefApp.key = active ? w : nil
    let svc = NSSplitViewController()
    for (v, kind, width) in items {
        let it = kind == "sidebar" ? NSSplitViewItem(sidebarWithViewController: VC(v)) : kind == "list" ? NSSplitViewItem(contentListWithViewController: VC(v)) : kind == "inspector" ? NSSplitViewItem(inspectorWithViewController: VC(v)) : NSSplitViewItem(viewController: VC(v))
        if width > 0 { it.minimumThickness = width; it.maximumThickness = width }
        svc.addSplitViewItem(it)
    }
    w.contentViewController = svc
    w.setContentSize(sz)
    let d = Bar(bar); d.split = svc.splitView
    let tb = NSToolbar(identifier: "ref-\(title)"); tb.delegate = d; tb.displayMode = .iconOnly
    w.title = title; w.subtitle = subtitle; w.toolbar = tb; w.toolbarStyle = style
    w.setFrame(NSRect(origin: w.frame.origin, size: sz), display: false)
    w.layoutIfNeeded(); w.displayIfNeeded(); spin(0.5)
    return (w, d)
}

struct SettingsForm: View {
    @State var a = true; @State var b = false; @State var p = 0; @State var v = 0.6; @State var t = "Mac"
    var body: some View {
        Form {
            Section { LabeledContent("Name", value: "Studio Mac"); TextField("Computer name", text: $t); LabeledContent("Storage") { Text("412 GB available") } }
            Section("Appearance") {
                Picker("Theme", selection: $p) { Text("Automatic").tag(0); Text("Light").tag(1); Text("Dark").tag(2) }
                Picker("Sidebar icon size", selection: $p) { Text("Small").tag(0); Text("Medium").tag(1); Text("Large").tag(2) }.pickerStyle(.segmented)
                Slider(value: $v) { Text("Contrast") }
            }
            Section { Toggle("Show scroll bars", isOn: $a); Toggle(isOn: $b) { Text("Reduce transparency"); Text("Replaces glass with solid backgrounds.") }
                HStack { Spacer(); Button("Reset") {}; Button("Apply") {}.buttonStyle(.borderedProminent) } } header: { Text("Behavior") } footer: { Text("Changes apply immediately.") }
        }.formStyle(.grouped)
    }
}

func detailText() -> NSView {
    let v = NSView(), t = NSTextField(wrappingLabelWithString: "Notes on the engine"), b = NSTextField(wrappingLabelWithString: String(repeating: "The analytical engine weaves algebraic patterns just as the loom weaves flowers and leaves. ", count: 6))
    t.font = .preferredFont(forTextStyle: .title1); b.font = .preferredFont(forTextStyle: .body)
    for x in [t, b] { v.addSubview(x); x.translatesAutoresizingMaskIntoConstraints = false; x.leadingAnchor.constraint(equalTo: v.leadingAnchor, constant: 20).isActive = true; x.trailingAnchor.constraint(equalTo: v.trailingAnchor, constant: -20).isActive = true; x.setContentCompressionResistancePriority(.defaultLow, for: .horizontal) }
    t.topAnchor.constraint(equalTo: v.safeAreaLayoutGuide.topAnchor, constant: 20).isActive = true; b.topAnchor.constraint(equalTo: t.bottomAnchor, constant: 12).isActive = true
    return v
}

func sampleMenu() -> NSMenu {
    let m = NSMenu(); m.autoenablesItems = false
    m.addItem(.sectionHeader(title: "Section"))
    m.addItem(withTitle: "New Window", action: nil, keyEquivalent: "n"); m.addItem(withTitle: "Open…", action: nil, keyEquivalent: "o")
    let sub = m.addItem(withTitle: "Open Recent", action: nil, keyEquivalent: ""); sub.submenu = NSMenu(); sub.submenu!.addItem(withTitle: "File", action: nil, keyEquivalent: "")
    m.addItem(.separator())
    let c = m.addItem(withTitle: "Show Toolbar", action: nil, keyEquivalent: ""); c.state = .on
    let d = m.addItem(withTitle: "Unavailable", action: nil, keyEquivalent: ""); d.isEnabled = false
    m.addItem(.separator())
    let i = m.addItem(withTitle: "Share", action: nil, keyEquivalent: ""); i.image = symbol("square.and.arrow.up"); i.preferredImageVisibility = .visible
    let b = m.addItem(withTitle: "Inbox", action: nil, keyEquivalent: ""); b.badge = .init(count: 3)
    return m
}

// MARK: window metrics

func windowMetrics() -> [String: Any] {
    var out: [String: Any] = [:]
    var bars: [String: Any] = [:]
    let styles: [(String, NSWindow.ToolbarStyle?)] = [("titleOnly", nil), ("unified", .unified), ("unifiedCompact", .unifiedCompact), ("expanded", .expanded), ("preference", .preference)]
    for (n, st) in styles {
        let w = makeWindow(NSSize(width: 700, height: 400), style: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], scheme: .light); RefApp.key = w
        let d = Bar(n == "preference" ? ["pref.:gearshape:General", "pref.:lock:Privacy"] : ["item:square.and.arrow.up", "search"]); w.title = "Title"
        if let st { let t = NSToolbar(identifier: n); t.delegate = d; w.toolbar = t; w.toolbarStyle = st; t.displayMode = n == "preference" ? .iconAndLabel : .iconOnly }
        w.layoutIfNeeded(); w.displayIfNeeded(); spin(0.2)
        let H = w.frame.height
        func f(_ b: NSWindow.ButtonType) -> [Double] { let v = w.standardWindowButton(b)!, r = v.convert(v.bounds, to: nil); return [r4(r.minX), r4(H - r.maxY), r4(r.width), r4(r.height)] }
        bars[n] = ["titlebarHeight": r4(H - w.contentLayoutRect.height), "cornerRadius": r4(windowRadius(w)), "close": f(.closeButton), "minimize": f(.miniaturizeButton), "zoom": f(.zoomButton)]
        w.close()
    }
    out["titlebars"] = bars
    for (n, m) in [("utilityPanel", [.titled, .closable, .utilityWindow]), ("hudPanel", [.titled, .closable, .utilityWindow, .hudWindow]), ("borderless", [.borderless])] as [(String, NSWindow.StyleMask)] {
        let p = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 300, height: 200), styleMask: m, backing: .buffered, defer: false)
        out[n] = ["titlebarHeight": r4(p.frame.height - p.contentLayoutRect.height), "cornerRadius": r4(windowRadius(p))]
    }
    var tables: [String: Any] = [:]
    for (sn, st) in [("inset", NSTableView.Style.inset), ("fullWidth", .fullWidth), ("plain", .plain), ("sourceList", .sourceList)] {
        for (rn, rs) in [("default", NSTableView.RowSizeStyle.default), ("small", .small), ("medium", .medium), ("large", .large), ("custom", .custom)] {
            let t = st == .sourceList ? sidebarTable() : fileTable(st); t.rowSizeStyle = rs; let s = scroll(t); s.frame = NSRect(x: 0, y: 0, width: 700, height: 400)
            let w = makeWindow(s.frame.size, scheme: .light); w.contentView = s; w.layoutIfNeeded(); t.reloadData(); w.layoutIfNeeded()
            let r = t.rect(ofRow: 1), cellF = t.frameOfCell(atColumn: 0, row: 1)
            tables["\(sn).\(rn)"] = ["rowPitch": r4(t.rect(ofRow: 2).minY - r.minY), "rowHeightProperty": r4(t.rowHeight), "rowRect": rect(r), "cellRect": rect(cellF), "intercell": size(t.intercellSpacing), "headerHeight": r4(t.headerView?.frame.height ?? 0), "groupRowHeight": st == .sourceList ? r4(t.rect(ofRow: 5).height) : 0, "firstRowY": r4(t.rect(ofRow: 0).minY),
                "cellTextSize": r4((t.view(atColumn: 0, row: 1, makeIfNecessary: true) as? NSTableCellView)?.textField?.font?.pointSize ?? 0)]
            w.close()
        }
    }
    out["tables"] = tables
    // menu item heights by difference
    func h(_ build: (NSMenu) -> Void) -> CGFloat { let m = NSMenu(); build(m); return m.size.height }
    func it(_ m: NSMenu) { m.addItem(withTitle: "Item", action: nil, keyEquivalent: "") }
    let one = h(it), two = h { it($0); it($0) }
    out["menu"] = ["item": r4(two - one), "verticalPadding": r4(one - (two - one)), "separator": r4(h { it($0); $0.addItem(.separator()); it($0) } - two), "sectionHeader": r4(h { $0.addItem(.sectionHeader(title: "S")); it($0) } - one), "sampleSize": size(sampleMenu().size), "menuBarHeight": r4(NSMenu.menuBarVisible() ? (NSScreen.main.map { $0.frame.maxY - $0.visibleFrame.maxY } ?? 0) : 0), "statusBarThickness": r4(NSStatusBar.system.thickness)]
    out["scrollerWidth"] = ["overlayRegular": r4(NSScroller.scrollerWidth(for: .regular, scrollerStyle: .overlay)), "overlaySmall": r4(NSScroller.scrollerWidth(for: .small, scrollerStyle: .overlay)), "legacyRegular": r4(NSScroller.scrollerWidth(for: .regular, scrollerStyle: .legacy)), "legacySmall": r4(NSScroller.scrollerWidth(for: .small, scrollerStyle: .legacy))]
    // system spacing used by Auto Layout
    let a = NSView(), b1 = NSButton(title: "A", target: nil, action: nil), b2 = NSButton(title: "B", target: nil, action: nil)
    for b in [b1, b2] { b.translatesAutoresizingMaskIntoConstraints = false; a.addSubview(b) }
    a.frame = NSRect(x: 0, y: 0, width: 400, height: 200)
    NSLayoutConstraint.activate(NSLayoutConstraint.constraints(withVisualFormat: "H:|-[a]-[b]", options: [], metrics: nil, views: ["a": b1, "b": b2]) + NSLayoutConstraint.constraints(withVisualFormat: "V:|-[a]", options: [], metrics: nil, views: ["a": b1])); a.layoutSubtreeIfNeeded()
    out["autoLayoutSpacing"] = ["container": r4(b1.frame.minX), "sibling": r4(b2.frame.minX - b1.frame.maxX)]
    return out
}

// MARK: composite windows

func captureWindows(_ s: Scheme, layers: inout [String: Any]) -> [[String: Any]] {
    var out: [[String: Any]] = []
    let fileBar = [NSToolbarItem.Identifier.toggleSidebar.rawValue, NSToolbarItem.Identifier.sidebarTrackingSeparator.rawValue, "nav", NSToolbarItem.Identifier.flexibleSpace.rawValue, "view", "item:square.and.arrow.up", "item:tag", "search"]
    for active in [true, false] {
        let side = sidebarTable(), files = fileTable()
        let (w, d) = splitWindow(NSSize(width: 1000, height: 600), s, title: "Documents", subtitle: "10 items", bar: fileBar, items: [(scroll(side), "sidebar", 200), (scroll(files), "content", 0)], active: active)
        side.selectRowIndexes([3], byExtendingSelection: false); files.selectRowIndexes([1, 2], byExtendingSelection: false); w.makeFirstResponder(files); w.layoutIfNeeded(); spin(0.4)
        var e = captureWindow(w, active ? "browser" : "browser-inactive", s, note: "sidebar + unified toolbar + sortable table; table is first responder", layers: &layers); e["state"] = active ? "active" : "inactiveWindow"; out.append(e); _ = d; w.close()
    }
    do {
        let side = sidebarTable(), list = mailTable()
        let bar = [NSToolbarItem.Identifier.toggleSidebar.rawValue, NSToolbarItem.Identifier.sidebarTrackingSeparator.rawValue, "item:line.3.horizontal.decrease", "track2", "item:archivebox", "item:trash", "item:arrowshape.turn.up.left", NSToolbarItem.Identifier.flexibleSpace.rawValue, "prominent:square.and.pencil", "search"]
        let (w, d) = splitWindow(NSSize(width: 1100, height: 640), s, title: "Inbox", subtitle: "8 messages", bar: bar, items: [(scroll(side), "sidebar", 200), (scroll(list), "list", 300), (detailText(), "content", 0)])
        side.selectRowIndexes([1], byExtendingSelection: false); list.selectRowIndexes([1], byExtendingSelection: false); w.makeFirstResponder(list); w.layoutIfNeeded(); spin(0.4)
        out.append(captureWindow(w, "mail", s, note: "three panes; message rows are custom content (72pt), chrome is AppKit", layers: &layers)); _ = d; w.close()
    }
    do {
        let side = sidebarTable()
        let (w, d) = splitWindow(NSSize(width: 760, height: 640), s, title: "Settings", subtitle: "", bar: [NSToolbarItem.Identifier.sidebarTrackingSeparator.rawValue, "nav"], items: [(scroll(side), "sidebar", 200), (NSHostingView(rootView: SettingsForm()), "content", 0)])
        side.selectRowIndexes([2], byExtendingSelection: false); spin(0.4)
        out.append(captureWindow(w, "settings", s, note: "SwiftUI Form(.grouped) in a split view", layers: &layers)); _ = d; w.close()
    }
    do {
        let w = makeWindow(NSSize(width: 520, height: 260), style: [.titled, .closable, .miniaturizable], scheme: s); RefApp.key = w
        let g = NSGridView(views: [[NSTextField(labelWithString: "Appearance:"), popup()], [NSTextField(labelWithString: "Name:"), { let t = NSTextField(string: "Studio Mac"); t.widthAnchor.constraint(equalToConstant: 200).isActive = true; return t }()], [NSTextField(labelWithString: "Options:"), NSButton(checkboxWithTitle: "Open windows at login", target: nil, action: nil)], [NSGridCell.emptyContentView, { let r = NSButton(radioButtonWithTitle: "Always", target: nil, action: nil); r.state = .on; return r }()], [NSTextField(labelWithString: "Volume:"), slider()]])
        g.column(at: 0).xPlacement = .trailing; g.rowAlignment = .firstBaseline
        let c = NSView(); c.addSubview(g); g.translatesAutoresizingMaskIntoConstraints = false; g.centerXAnchor.constraint(equalTo: c.centerXAnchor).isActive = true; g.topAnchor.constraint(equalTo: c.topAnchor, constant: 20).isActive = true
        w.contentView = c; w.title = "General"
        let d = Bar(["pref.:gearshape:General", "pref.:person.crop.circle:Accounts", "pref.:lock:Privacy"]); let t = NSToolbar(identifier: "prefs"); t.delegate = d; t.displayMode = .iconAndLabel; w.toolbar = t; w.toolbarStyle = .preference; t.selectedItemIdentifier = .init("pref.:gearshape:General")
        w.layoutIfNeeded(); w.displayIfNeeded(); spin(0.4)
        out.append(captureWindow(w, "preferences", s, note: "classic tabbed preference window, NSGridView form", layers: &layers)); _ = d; w.close()
    }
    for (id, style) in [("alert", NSAlert.Style.warning), ("alert-critical", .critical)] {
        let a = NSAlert(); a.alertStyle = style; a.messageText = "Delete “Annual Report”?"; a.informativeText = "This item will be deleted immediately. You can’t undo this action."
        let del = a.addButton(withTitle: "Delete"); del.hasDestructiveAction = id == "alert-critical"; a.addButton(withTitle: "Cancel"); if id == "alert" { a.showsSuppressionButton = true }
        a.window.appearance = s.appearance; a.layout(); a.window.layoutIfNeeded(); RefApp.key = a.window; a.window.displayIfNeeded(); spin(0.3)
        out.append(captureWindow(a.window, id, s, note: "NSAlert; app icon is the generic executable icon", layers: &layers))
    }
    return out
}

/// Menus and popovers only exist once AppKit orders them in, so this part shows small windows for under a second each.
func captureTransient(_ s: Scheme, layers outer: inout [String: Any]) -> [[String: Any]] {
    var out: [[String: Any]] = [], layers = outer
    let w = makeWindow(NSSize(width: 300, height: 200), style: [.titled], scheme: s); RefApp.key = w
    let c = NSView(); c.wantsLayer = true; w.contentView = c
    if let v = NSScreen.main?.visibleFrame { w.setFrameOrigin(NSPoint(x: v.minX + 40, y: v.maxY - 260)) } // room below, or the menu clips and scrolls
    w.orderBack(nil)
    // popover
    let p = NSPopover(), vc = VC({ let v = NSView(frame: NSRect(x: 0, y: 0, width: 220, height: 110)); let l = NSTextField(labelWithString: "Popover content"); l.frame = NSRect(x: 20, y: 60, width: 180, height: 16); let b = button("Done") { $0.keyEquivalent = "\r" }; b.frame = NSRect(x: 140, y: 20, width: 60, height: 24); v.addSubview(l); v.addSubview(b); return v }())
    vc.preferredContentSize = NSSize(width: 220, height: 110)
    p.contentViewController = vc; p.animates = false; p.appearance = s.appearance; p.show(relativeTo: NSRect(x: 100, y: 80, width: 40, height: 20), of: c, preferredEdge: .minY); spin(0.3)
    if let pw = vc.view.window { RefApp.key = pw; pw.contentView?.needsDisplay = true; spin(0.4); out.append(captureOverlay(pw, "popover", s, layers: &layers)) }
    p.close()
    // menu: tracking blocks, the timer shoots from inside and cancels
    let m = sampleMenu(); m.appearance = s.appearance
    let known = Set(NSApp.windows.map(ObjectIdentifier.init))
    let t = Timer(timeInterval: 0.7, repeats: false) { _ in
        for mw in NSApp.windows where !known.contains(ObjectIdentifier(mw)) && mw.isVisible { out.append(captureOverlay(mw, "menu", s, layers: &layers)); break }
        m.cancelTrackingWithoutAnimation()
    }
    RunLoop.current.add(t, forMode: .common)
    DispatchQueue.global().asyncAfter(deadline: .now() + 6) { m.performSelector(onMainThread: #selector(NSMenu.cancelTracking), with: nil, waitUntilDone: false, modes: [RunLoop.Mode.eventTracking.rawValue, RunLoop.Mode.common.rawValue]) }
    m.popUp(positioning: m.items[1], at: NSPoint(x: 40, y: 100), in: c)
    t.invalidate(); w.orderOut(nil); w.close()
    outer = layers
    return out
}

func captureOverlay(_ w: NSWindow, _ id: String, _ s: Scheme, layers: inout [String: Any]) -> [String: Any] {
    let v = w.contentView!.superview!, full = v.bounds.size, m: CGFloat = 20
    let dump = dumpLayer(v.layer!, in: v.layer!) ?? [:]; layers[id] = dump
    let r = windowRadius(w)
    // Menu panels get their material from WindowServer, not from a layer. Put public regular glass underneath.
    let own = !"\(dump)".contains("glassBackground")
    var under: NSWindow?
    if own { under = makeWindow(full, scheme: s); let g = NSGlassEffectView(frame: NSRect(origin: .zero, size: full)); g.cornerRadius = r; under!.contentView = g; g.wantsLayer = true; under!.layoutIfNeeded(); spin(0.2) }
    let host = CALayer(); host.frame = CGRect(x: m, y: m, width: full.width, height: full.height); if let g = under?.contentView?.layer { g.removeFromSuperlayer(); g.frame = CGRect(origin: .zero, size: full); host.addSublayer(g) }; (v.layer?.sublayers ?? []).forEach { $0.removeFromSuperlayer(); host.addSublayer($0) }
    let size2 = NSSize(width: full.width + 2 * m, height: full.height + 2 * m)
    let img = LayerRenderer.render([host], size: size2, background: s.resolve(.windowBackgroundColor)!.cgColor, backdrop: stripes(size2))
    let file = "windows/\(s.id)/\(id).png"; writePNG(img, file)
    return ["id": id, "kind": "overlay", "scheme": s.id, "file": file, "scale": 2, "imageSizePt": size(size2), "windowRectPt": [20, 20, r4(full.width), r4(full.height)], "cornerRadius": r4(r), "shadow": windowShadow(w), "backdrop": "stripes", "state": "active", "note": own ? "panel material reconstructed with NSGlassEffectView.regular; content is real" : ""]
}
