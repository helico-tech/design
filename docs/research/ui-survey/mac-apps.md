# UI survey: native Mac apps

Researched 2026-12-26. `000-owner-decisions.md` is binding; page numbers (01 to 15) refer to `complex-pages.md`.

Labels: **[V]** verified in the linked source or seen in the linked image. **[M]** measured in pixels from the linked image. **[A]** assumption or judgement.

## 1. Result

- **22 apps looked at. Six window anatomies cover them all.** The existing 15 pages already cover four.
- **Four new pages are worth building.** In order of value:

| # | Page | Complexity | Model apps | What nothing else proves |
|---|---|---|---|---|
| 1 | **Media timeline** | 10 | Final Cut Pro, Logic Pro, Instruments | Fixed track headers locked to a zoomable time axis; clips you move, trim and split; 60 Hz playhead and meters |
| 2 | **Spreadsheet** | 8 | Numbers, TablePlus grid | Selection of cells, not rows; fill; formula references; scrolling and freezing on both axes |
| 3 | **Media library and player** | 5 | Photos, Music | Controls on top of pictures nobody chose; colour taken from content; a player that survives navigation |
| 4 | **To-do list** | 3 | Reminders, Things | A list that is itself the editor. Also the missing simple *app* page |

- If only two are built: 1 and 2. If only one: 1.
- **Everything else merges into an existing page** (section 5). Mail, Finder, Calendar, Contacts, System Settings and Xcode are already pages 11, 08, 10, 07, 06 and 14.
- **One conflict to settle:** `complex-pages.md` section 5 says each page "is written twice, once per design". The owner decision says once. This file assumes **once**. So "Cu: three columns / Cf: table with side panel" (page 07) has to become one page whose *components* look different.

## 2. Window anatomies

### 2.1 What exists [V, from the images in section 7]

| Anatomy | Slots used | Apps | Existing page |
|---|---|---|---|
| **A. Single pane** | toolbar, main | Notes in its own window, Things slim mode, Reminders with hidden sidebar | 01 |
| **B. Sidebar + content** | + sidebar | Photos, Music, System Settings, Disk Utility, Reminders | 06 |
| **C. Sidebar + list + detail** | + list column | Mail, NetNewsWire, Contacts, Tower | 11 |
| **D. Workbench** | + inspector, + bottom panel, + bar under the toolbar | Xcode, Instruments, Proxyman, TablePlus, Finder with preview, Numbers, Calendar, Console, Activity Monitor | 08, 13, 14, 15 |
| **E. Track editor** | viewer above, track headers + time axis below, optional mixer | Logic Pro, Final Cut Pro, upper half of Instruments | **none** |
| **F. Immersive** | media edge to edge, controls float over it | Photos while editing, Music Now Playing | **none** |

Sheets, info windows, popovers and floating tool windows are layers on top, not anatomies. Contacts' Smart List sheet, Reminders' detail popover and Logic's Mastering Assistant window are examples [V].

### 2.2 The one shell that covers A to D

A to D are one component with slots switched on or off:

```
toolbar      leading | title + subtitle | centre (status or segmented) | trailing
accessory    jump bar / filter tokens / sheet tabs / type filter
rail | sidebar        | list column | main                 | inspector
     |                |             |----------------------|
     | sidebar footer |             | bottom panel         |
status bar
```

Missing from `AppShell` today (props are `sidebar`, `toolbar`, `inspector`, `statusBar`):

| Slot | Seen in [V] |
|---|---|
| `accessory`: a second bar under the toolbar | Xcode jump bar, Instruments filter, Numbers sheet tabs, Proxyman type filter |
| `bottomPanel` with its own header, toggled from the toolbar | Xcode, Instruments, Proxyman |
| `Sidebar.Footer`: filter field, plus, options | Xcode, Tower, Proxyman, TablePlus |
| Toolbar centre status | Xcode run destination and activity, TablePlus and Proxyman connection pill, Logic transport display |
| Pane header inside a split | Xcode debug bar, Tower diff header, Proxyman request/response |

Xcode's debug view shows four panes at once (navigator, editor, variables, console), with room for a fifth, the inspector [V].

E and F are not this shell with other content. E needs two scroll areas that share an axis; F turns the chrome into an overlay. They fit inside `main`, with `AppShell` around them.

## 3. Density, measured

**Method.** Marketing images are scaled by an unknown factor. The three window buttons are 23 pt apart on macOS 27 (measured in `macos-hig.md`), so `points = pixels x 23 / button distance`. Row pitch comes from autocorrelation of row brightness, except the Tower sidebar row and the NetNewsWire article row, which were read by eye. Counts of visible things are by eye. Check: Mail, NetNewsWire and System Settings are scaled 0.74x, 2x and 1.58x, and all three give 32 pt for the sidebar row, which equals the native measurement.

| App | Element | Pixels / button distance | **Points** | Visible in the image |
|---|---|---|---|---|
| Instruments | Top Functions row | 16.5 / 22.4 | **17** | 17 rows, 6 tracks and 13 flame levels in 1470 x 845 |
| Instruments | Trace summary row | 18.6 / not read | about 19 at 1x [A] | 25 rows x 7 number columns = 175 numbers |
| Xcode | Code line | 20.2 / 25.8 | **18** | 39 lines |
| TablePlus | Sidebar row | 18.9 / 22.9 | **19** | 39 objects |
| Finder | List row | 23.8 / 27.6 | **20** | 26 rows in about 950 x 600 |
| Xcode | Navigator row | 24.6 / 25.8 | **22** | 26 rows. The debug image gives 22 too |
| TablePlus | Data row | 23.8 / 22.9 | **24** | 25 rows, 5 columns, 6 inspector fields, 4 code lines |
| Proxyman | Request row | 22.4 / 21.1 | **24** | 15 requests + two JSON panes in about 950 x 1030 |
| Tower | Sidebar and file row | 56 / 46 | **28** | 17 sidebar rows, 2 files, about 21 diff lines |
| Photos | Adjustment section | about 29 / 21.9 | 30 | 12 sections |
| Mail, NetNewsWire, System Settings | Sidebar row | 23.7 / 17; 64 / 46; 50.4 / 36.3 | **32** | |
| Logic Pro | Track | 32.3 / 20.2 | **37** (32 if the image is 1x) | 20 tracks, 20 meters, 40 mute/solo buttons, about 100 clips (by eye) in about 1490 x 930 |
| Music | Queue row | 40 / 19 | 48 | 7 |
| Mail | Message row | about 59 / 17 | 80 | 7 |
| NetNewsWire | Article row | 170 / 46 | 85 | 11 |

The Activity Monitor and Console images are crops without window buttons, so only pixels are known (45 px and 35 px). Final Cut Pro's image has no window buttons either.

**What this means for tokens [A]:** real apps use row heights of 17, 19, 20, 22, 24, 28, 32 and 37. Two densities ("regular" and "compact") are not enough. Provide five row steps, for example `--row-xs 18`, `sm 20`, `md 24`, `lg 28`, `xl 32`, and let each design set the values.

## 4. The four new pages

Layouts, data sizes and keys without a source are proposals [A].

### 4.1 Media timeline (complexity 10)

**Look at:** [Logic Pro main window](https://support.apple.com/guide/logicpro/what-is-logic-pro-for-mac-lgcpe9cc45dd/mac), [Logic mixer](https://www.apple.com/logic-pro/), [Final Cut Pro window](https://support.apple.com/guide/final-cut-pro/welcome/mac), [Instruments](https://developer.apple.com/xcode/).

**Anatomy**
- Top: media bin (grid of clips) and viewer.
- Transport: back, play, record, loop, time display, tempo, master meter.
- Tool bar: tool menu, snap on/off and value, horizontal and vertical zoom sliders.
- Middle: time ruler with markers and playhead. Left column of track headers (collapse, icon, on, mute, solo, volume with live meter). Right: lanes with clips, waveforms, thumbnails, fades, automation curves.
- Bottom, toggled: mixer with about 24 channel strips.
- Right: inspector for the selected clip.

**Interactions**

| Action | Input | Source |
|---|---|---|
| Play, stop, reverse; repeated press is faster | `L`, `K`, `J`; `Space` | [V] [FCP shortcuts](https://support.apple.com/guide/final-cut-pro/keyboard-shortcuts-ver90ba5929/mac) |
| One frame | `Left`, `Right` | [V] same |
| Tools select, trim, position, range, blade, hand, zoom | `A` `T` `P` `R` `B` `H` `Z` | [V] same |
| Split at playhead; all tracks | `Cmd+B`; `Shift+Cmd+B` | [V] same |
| Trim start or end to playhead | `Option+[`, `Option+]` | [V] same |
| Range in, out; marker | `I`, `O`; `M` | [V] same |
| Nudge by 1, by 10 | `,` `.`; with `Shift` | [V] same |
| Zoom to fit; in, out | `Shift+Z`; `Cmd+plus`, `Cmd+minus` (the browser also uses these) | [V] same |
| Snap on/off, also during a drag; hold for a moment only | `N` | [V] [snapping](https://support.apple.com/guide/final-cut-pro/snap-to-items-in-the-timeline-ver9f7888dc3/mac) |
| Snap targets | clip edges, playhead, skimmer, markers, keyframes, ranges | [V] same |
| Skim: pointer position previews the frame, playhead stays | `S` | [V] [skimming](https://support.apple.com/guide/final-cut-pro/skim-media-vere9ba3609/mac) |
| Smart snap: step follows ruler division and zoom | | [V] [Logic snapping](https://support.apple.com/guide/logicpro/snap-items-to-the-grid-lgcpf7c0f66a/mac) |
| Automation: points on a curve per track | drag, add, delete | [V] [automation](https://support.apple.com/guide/logicpro/automation-overview-lgcpb1a1ea03/mac) |

**What it proves**
- **Linked scrolling.** Headers scroll with lanes vertically only; the ruler scrolls with lanes horizontally only. No existing page has it.
- **One-axis zoom** from hours to frames, with ruler labels that change unit. Page 15 zooms both axes alike.
- **Two clocks.** Playhead, meters and time display change 60 times a second and must not render React. The rest must stay a normal app.
- **Forced dark.** The app area is dark while menus and dialogs still follow the design. Tests `color-scheme` on a subtree, including portals.
- **Text on many colours.** Clip names sit on 8 or more track colours. Both designs must supply a categorical set with 4.5:1 text on each.
- **Small controls.** Mute and solo are far below 24 px high in Logic [V, image]. We need a touch size and a 24 px target without losing density.
- **Accessibility of a 2D time surface.** Same answer as the canvas: tracks are a tree, clips are items with start and length in numbers, and Move and Trim exist as commands.

**Why not page 15 or `TraceWaterfall`?** The canvas has free x/y and no axis. The waterfall is read-only. Page 10 drags on a time axis, but has no zoom, tracks, split, snapping to other items or running clock.

**Data:** 40 tracks in 6 groups, 1,500 clips, 2 hours, 12 markers, generated waveforms reduced by `reduceMinMax`. Stress: 200 tracks, 10,000 clips. Logic allows 1,000 audio channel strips [V, <https://support.apple.com/en-us/111899>]. No real audio or video: a fake clock, generated peaks and gradients as frames.

**States:** playing, recording, nothing selected, mixed selection, muted and soloed, locked track, missing media, overlap refused, collapsed group with a summary lane, zoomed to one frame.

**Reviewer checks:** playhead and ruler agree at every zoom; zoom keeps the playhead in place; waveform peaks do not disappear when zoomed out; a trim shows the new length; Escape cancels a drag; names stay visible when a clip starts off-screen; reduced motion scrolls by page instead of continuously.

**New components:** `Timeline` (`TimeRuler`, `TrackList`, `TrackHeader`, `TrackLane`, `Clip`, `Playhead`, `Markers`), `Waveform`, `LevelMeter`, `Fader` (vertical slider with a dB scale), `AutomationCurve`, `TransportBar`, `TimeDisplay`, `ToolPalette` as a menu, `ZoomSlider`, `ChannelStrip`; core `timeline` (time scale, snapping, trim and split, linked scroll) and `clock`.

**Leave out:** rotary knobs (use a small slider), plug-in windows, colour scopes, piano roll, step sequencer. They are audio and film specific and test nothing more about the library.

### 4.2 Spreadsheet (complexity 8)

**Look at:** [Numbers guide](https://support.apple.com/guide/numbers/welcome/mac), [TablePlus](https://tableplus.com/).

Numbers itself is a poor density model: it is a page with small tables on it, 6 rows in the official image [V]. Take **interaction** from Numbers and **density** from TablePlus (24 pt rows).

**Anatomy:** toolbar; sheet tabs with add and reorder; name box and formula bar; grid with column letters, row numbers and frozen panes; inspector for number format, borders and conditional colour; status bar with sum, average, count of the selection.

**Interactions** [V, <https://support.apple.com/guide/numbers/keyboard-shortcuts-tana45192591/mac>]: `Tab` and `Return` next cell, with `Shift` back; `Shift`+arrows extend; `Cmd+click` add a cell; `Option+Cmd`+arrows jump to the last filled cell, with `Shift` select up to it; `=` opens the formula editor, `Option+Return` edits, `Escape` discards; `Option`+arrow inserts a row or column; in a formula `Option`+arrows pick a cell and `Cmd+K` cycles absolute and relative. Note: `Cmd+K` is our palette. `useShortcutScope` must let the formula editor win. TablePlus shows a cell outline **inside** a selected row, so row and cell selection exist together [V, image].

**What it proves**
- Selection as a list of rectangles, with an active cell inside. `core/selection` knows ids, not ranges.
- Virtual rows **and** columns with frozen panes on two sides; page 07 has 24 columns, so its "virtual above 30 columns" path is never used.
- Thousands of equal cells without row chrome. A design that relies on row padding, stripes or cards has nothing to hide behind; hairlines must meet on whole pixels in both designs.
- An editor that appears in place without moving text by a pixel, plus coloured reference tokens in text matched to coloured outlines in the grid.
- Fill handle, copy and paste as tab-separated text, undo of a 10,000-cell paste as one step.

**Data:** 3 sheets, 10,000 rows x 60 columns, 2,000 formulas, 3 conditional rules. Stress: 100,000 x 200.

**States:** error values and a circular reference, text wider than its cell, hidden columns, merged header, filtered, protected cells, paste larger than the sheet, IME typing in a cell.

**New components:** `CellGrid` (own component next to `DataGrid`, sharing `core/table` widths), `FormulaBar`, `RangeOutline`, `FillHandle`, `SheetTabs` (reuse `EditorTabs`), `SelectionSummary`; core `cell-range`, `clipboard-table`, small formula evaluator in the showcase only.

**Caution:** `consumers.md` says no project needs a spreadsheet. Build `CellGrid` as an optional entry. The reason to build it is the grid model, which a database browser or bulk editor also needs.

### 4.3 Media library and player (complexity 5)

**Look at:** [Photos](https://support.apple.com/guide/photos/get-started-pht23b129fed/mac), [Photos editing](https://support.apple.com/guide/photos/editing-basics-pht304c2ace6/mac), [Music search](https://support.apple.com/guide/music/search-for-music-mus896f20db7/mac), [Music, what's new](https://support.apple.com/guide/music/whats-new-in-apple-music-mus53b147b2f/mac).

**Anatomy:** sidebar with tiny thumbnails; shelves that scroll sideways; category tiles; edge-to-edge grid with Years / Months / All and a zoom control; player bar; Now Playing with artwork, scrubber, queue and lyrics; photo editor with adjustment sections at the right.

**What it proves**
- **Controls over unknown pictures.** The Photos toolbar floats over the grid and the title sits on it [V]. This is the real test for the classic blur panel in Cupertino (no Liquid Glass, owner decision 5) and for a flat, solid answer in the Cloudflare-like design, from the same page code.
- **Colour from content.** Music tints the whole Now Playing window from the artwork [V]. Needs a runtime tint that still gives 4.5:1 text in both designs, under strict CSP (custom property through CSSOM).
- **Scheme switch by mode.** Library is light, editor is dark in the same app [V, two images].
- **Continuous grid zoom** that keeps the item under the pointer. Page 08's `IconGrid` has an icon size, but not anchored zoom or grouping by date.
- **State outside the page:** playing goes on while the user navigates.

**Data:** 20,000 generated pictures in 6 years, 60 albums, queue of 200, lyrics of 60 lines. Pictures are generated gradients and shapes: no external images.

**Interactions:** `Space` play, `Z` 100% and fit, `Cmd+plus` / `Cmd+minus` zoom [V, [Photos shortcuts](https://support.apple.com/guide/photos/keyboard-shortcuts-and-gestures-pht9b4411b24/mac)], arrows in the grid, drag to reorder the queue.

**States:** picture still loading (average colour first), broken, very bright and very dark picture under the toolbar, no lyrics, item not available, 1 item in a shelf.

**New components:** `Shelf`, `MediaGrid` (`VirtualGrid`), `MediaTile`, `Scrubber`, `PlayerBar`, `NowPlaying`, `QueueList`, `Lyrics`, `OverlayToolbar`, `FilmstripSlider`; core `tint` (picture to accessible colour pair).

### 4.4 To-do list (complexity 3)

**Look at:** [Reminders](https://support.apple.com/guide/reminders/get-started-remne4b02adc/mac), [list and column view](https://support.apple.com/guide/reminders/view-reminders-in-lists-or-columns-remn1d887139/mac), [Things](https://culturedcode.com/things/features/).

**Anatomy:** sidebar with smart-list tiles (count, colour) and coloured lists; main column with a large title, count, collapsible sections and rows; detail in a popover from the row; list or columns view on the same data. An empty dashed row ends every section [V].

**What it proves**
- **Editing in the list itself.** Every row is a text field. `Return` makes the next one, `Backspace` on an empty row deletes it and moves the caret up [A], `Cmd+]` and `Cmd+[` indent and outdent [V, [Reminders shortcuts](https://support.apple.com/guide/reminders/keyboard-shortcuts-remn19b3424c/mac)]. On the web `Cmd+[` is Back, so `Tab` or `Alt`+arrows must also work. No existing page has a caret that travels between rows.
- **A colour per item.** Title, count and links follow the colour of the open list (orange, brown) [V]. Tests a local accent, and yellow text on white fails contrast, so the design needs a text-safe version of each.
- **The first app page.** The present order goes from sign-in to 90 settings. This one needs only sidebar, list, checkbox, popover and field.

**Data:** 8 lists, 300 tasks, one list of 88. **States:** all done, empty list, overdue, repeating, 200-character title, paste of 20 lines becomes 20 tasks, undo of complete.

**New components:** `EditableList` (rows, sections, indent, reorder), `SummaryTile`, `QuickAdd` (text to date). Uses `core/reorder` and `core/history`.

## 5. Everything else, and where it goes

| App | Verdict | What to add, and where |
|---|---|---|
| **Instruments** | merge | Page 13, new tab **Profile**: `TrackLane` read-only, `FlameGraph`, tree table with weight columns, range selection that filters the detail. Selecting a span filters all call tree views [V, [article](https://developer.apple.com/documentation/xcode/analyzing-cpu-profiles-with-call-tree-views)]. Densest native screen measured |
| **Xcode, debugging** | merge | Page 14, mode **Debug**: step controls, stack frames, variables tree with values, breakpoint gutter, current line. Navigator with 9 icon tabs = `ActivityBar` turned horizontal |
| **Xcode, agent** | merge | Supports the proposed page 16: transcript, floating composer, plan document with diagram next to it [V] |
| **Activity Monitor** | merge | Page 13, **Processes**: table that re-sorts itself on every update while selection and focus stay with the process, plus footer with small charts. Small, but the only live re-sort |
| **Console** | merge | Page 13: detail **below** the list instead of beside it; search tokens with include and exclude per field |
| **Proxyman** | merge | Page 13: request list + split request/response with tabs and JSON; pause state in the toolbar |
| **Tower** | merge | Page 14, **Source control**: stage per chunk inside `DiffView`, commit form, history with a branch graph column (`CommitGraph`) |
| **TablePlus** | merge | Page 14 or the spreadsheet: query editor over results over status, typed record inspector, NULL and EMPTY shown differently, edits waiting for save, red/orange/green connection colour. Composition of parts from 14, 4.2 and 07 |
| **Finder** | merge | Is page 08. Add preview pane with quick actions, tags, 20 pt list rows |
| **Mail** | merge | Is page 11. Add grouped search results (Top Results / All), marked matches with context, toolbar overflow `>>` |
| **NetNewsWire** | merge | Same anatomy as Mail. Shows variable-height rows with up to 3 title lines: a state of `MessageRow` |
| **Calendar** | merge | Is page 10. The app now has a permanent right pane for creating events and reminders; day view shows both |
| **Contacts** | merge | Is page 07. Smart List sheet = `FilterBuilder` in a sheet |
| **System Settings** | merge | Is page 06 |
| **Notes** | merge | Page 11 `RichTextField`: tables, checklists, attachments, live sums. A full document editor belongs to another survey |
| **Disk Utility** | skip | Only new part is a segmented capacity bar: add `Meter segments` to the inventory |

## 6. Lessons for a library with two designs

1. **Accent is local, not global.** Photos has a yellow Done, Numbers a green tab, Calendar red switches, Reminders one colour per list, Final Cut purple [V]. Components must read an accent from the nearest container, with a separate text-safe value.
2. **Scheme is local too.** Forced dark areas (4.1, 4.3) must reach their menus and tooltips, but system-like dialogs may stay light. Test portals explicitly.
3. **Five row heights**, not two (section 3).
4. **Selection has three looks:** strong accent when the list has focus, grey when another pane has it, and outline for a cell. Finder and Mail show the first two in one window [V]. All three must exist in both designs.
5. **Truncate in the middle** for names in narrow panes: Finder, TablePlus and Logic all do [V].
6. **Every dense pane has a filter at its bottom or top edge.** Make it part of the pane, not of each page.
7. **Segmented control does four jobs:** view switch, scope, mode and tabs. One component, but the toolbar version and the content version look different in Cupertino.
8. **Do not copy Apple's weak contrast.** Clip names on colour and grey labels need our own values.
9. **What Cupertino cannot win by looks alone:** the timeline and spreadsheet have almost no blur, sidebar or toolbar. If the two designs still differ clearly there, the token model is right.

## 7. Images viewed

Kept only in scratch, not in the repo. Apple guide images have unstable addresses; the page is linked.

| App | Page |
|---|---|
| Instruments, Xcode (hero, debug, agents) | <https://developer.apple.com/xcode/> |
| Instruments call tree, Top Functions | <https://developer.apple.com/documentation/xcode/analyzing-cpu-profiles-with-call-tree-views> |
| Instruments Processor Trace | <https://developer.apple.com/documentation/xcode/analyzing-cpu-usage-with-processor-trace> |
| Logic Pro | <https://www.apple.com/logic-pro/>, <https://support.apple.com/guide/logicpro/what-is-logic-pro-for-mac-lgcpe9cc45dd/mac> |
| Final Cut Pro | <https://www.apple.com/final-cut-pro/>, <https://support.apple.com/guide/final-cut-pro/welcome/mac> |
| Activity Monitor (crop) | <https://support.apple.com/guide/activity-monitor/welcome/mac> |
| Console (crop) | <https://support.apple.com/guide/console/log-messages-cnsl1012/mac> |
| Numbers | <https://support.apple.com/guide/numbers/welcome/mac> |
| Photos | <https://support.apple.com/guide/photos/get-started-pht23b129fed/mac>, <https://support.apple.com/guide/photos/editing-basics-pht304c2ace6/mac> |
| Music | <https://support.apple.com/guide/music/search-for-music-mus896f20db7/mac>, <https://support.apple.com/guide/music/whats-new-in-apple-music-mus53b147b2f/mac> |
| Finder | <https://support.apple.com/guide/mac-help/use-the-preview-pane-in-the-finder-on-mac-mchl1e4644c2/mac> |
| Mail | <https://support.apple.com/guide/mail/get-started-mlhl5094a9f2/mac> |
| Calendar | <https://support.apple.com/guide/calendar/use-reminders-icl873b9a527/mac> |
| Reminders | <https://support.apple.com/guide/reminders/get-started-remne4b02adc/mac> |
| Notes | <https://support.apple.com/guide/notes/solve-math-apda85974595/mac> |
| Contacts | <https://support.apple.com/guide/contacts/create-and-change-smart-lists-adrbk1005/mac> |
| System Settings | <https://support.apple.com/guide/mac-help/change-system-settings-mh15217/mac> |
| Disk Utility | <https://support.apple.com/guide/disk-utility/welcome/mac> |
| Things (image from 2017, still on the page) | <https://culturedcode.com/things/features/> |
| NetNewsWire 7 | <https://netnewswire.com/> |
| TablePlus | <https://tableplus.com/> |
| Proxyman | <https://proxyman.com/> |
| Tower | <https://www.git-tower.com/mac> |

NetNewsWire's image shows the older floating sidebar of macOS 26. Do not copy it; `macos-hig.md` targets 27.

## 8. Not checked

- No app was opened. Hover, motion, resize behaviour and inactive windows were not seen.
- Logic, Final Cut and Photos editing are dark in every image; whether they ignore the system setting was not verified.
- Whether 23 pt between window buttons holds for Logic, which may use an older title bar. Hence "37, or 32".
- Numbers' maximum rows and columns: not found in current Apple documentation. No image of a dense Numbers sheet or its formula editor was found.
- Clip counts in Logic are by eye.
- No prototype was built. The 60 Hz playhead, linked scrolling and a 60-column virtual grid are untested here.
- Full Activity Monitor and Console windows; Apple publishes only crops.
