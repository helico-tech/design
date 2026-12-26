# More designs: six candidates

**Update, same day:** all six are now drawn on the same example screen, light and dark: `.shots/idea-<name>-light.png` and `-dark.png` (not in git). They are still pictures, not library code. Correction from drawing: Libre Franklin has no tabular figures, so Latefinal uses Public Sans.

2026-12-26. Answer to: "Can you find some other design systems we might implement? Material maybe? And something wildly different."

**VERIFIED** = read at the source, or calculated, on this date. **ASSUMED** = our judgement. No design here is built or drawn yet, so every look and every "all day" verdict is ASSUMED. We calculated about 100 colour pairs from the briefs: text is at least 4.5:1 and control edges at least 3:1, in light and dark. Row lines and drawing grids are lighter on purpose and never mark a control. Mixed states, such as a hover on a selected row, still need the normal contrast check when a design is built.

## 1. Result

- **Material: yes.** Not a copy, but our own design on its rules. It stresses the contract most of the two established ones.
- **Wildly different: Rulingpen first.** An app as a technical drawing: white lines on blue at night, blue on white by day.
- Each finalist makes structure with another means. That is why these six, and not six colour schemes:

| Working name | Inspired by | Structure comes from | Kind | Data tables | Work on the contract |
|---|---|---|---|---|---|
| **Pebblework** | Material 3 Expressive | Tinted areas and round shapes that change | Established | Fair, needs own compact size | Most |
| **Stonecourse** | Carbon (IBM) | Flat grey layers | Established | Excellent | Little |
| **Rulingpen** | Technical drawings, blueprints | Line weight and line type | Wild | Very good | Medium: charts, line widths |
| **Cellwork** | Text terminals | A character grid | Wild | Excellent for text and logs | Medium: row sizes, charts |
| **Latefinal** | Newspapers | Type and rules | Wild | Excellent | Little |
| **Puttywork** | Desktops of the 1990s | Hard light and dark edges | Wild | Very good | Little |

For comparison: Cupertino uses materials and soft shadow, Switchyard outlined sheets, Lampblack one inset panel.

**Advice**

1. Finish Lampblack first. It is the agreed third design, and its shell changes C1 to C3 (`linear.md`, part 9) help most of these too.
2. Make one still page of all six, with the same content, in light and dark. The owner picks from pictures, not from text.
3. Then build one established and one wild design. Our choice: Pebblework and Rulingpen. Safest pair for dense work: Stonecourse and Latefinal.
4. Fix gaps G2 to G4 below **now**, because they are cheap before batches 8 and 13 and expensive after.

Cost: every design needs its tokens, 16 glyphs and one CSS file for each of the 239 components, and every later component costs one file more. Six more designs would make each new component about three times as much styling work as today's three.

## 2. What the contract cannot do yet

Read in `packages/ui/src`, `tools/design-build/src/tokens.ts` and the catalogue on this date (VERIFIED). The changes are proposals.

| No. | Gap | Needed by | Proposal |
|---|---|---|---|
| **G1** | On a narrow screen the sidebar is always a drawer. `NavRail` can stand at the bottom, but the app chooses that with a prop | Pebblework | Option `appShell.narrowNavigation: 'drawer' \| 'bottomBar'` |
| **G2** | A chart series can differ by colour only: there is no token or option for dash or pattern. A design may not use `url()`, so it cannot bring an SVG pattern | Rulingpen, Cellwork, Latefinal; people who are colour-blind in every design | `ui` draws a small fixed set of dashes and patterns. Option `chart.seriesMark: 'color' \| 'pattern'` and `chart.seriesLabels: 'legend' \| 'direct'`. Before batch 13 |
| **G3** | Line widths are not public tokens. Charts, canvas and graph draw their own lines and cannot follow the design | Rulingpen, Cellwork, Latefinal | Tokens `line-thin`, `line-regular`, `line-strong`. Before batch 13 |
| **G4** | The catalogue plans `DataTable rowHeight` as pixels: 32, 20, 24, 28, 40. An app that asks for 28 breaks a design with 24, 32, 40, 48, 64 | Stonecourse, Pebblework, Cellwork | Use the names that the tokens already have: `xs` to `xl`. The same for `List`, `Tree`, `MatrixGrid`, `PivotTable`, `Flowsheet`, `TraceWaterfall` and `FlameGraph`. Before batch 8 |
| **G5** | An easing token can only be a cubic Bezier. A real spring needs CSS `linear()` | Pebblework | Not urgent. The default spring overshoots only 1.5% and the fast one 9.5% (calculated), so a Bezier curve is close enough to start |
| **G6** | App icons come from the app. A design can change their size and line, not their drawing | Cellwork, Puttywork, Pebblework | Accept it. The showcase uses thin line icons, and each design sets size and stroke in CSS |

## 3. The finalists

### 3.1 Pebblework

Tinted areas instead of lines, big round shapes that change when you press them, one leafy green made from a single seed colour. Inspired by: Material 3 Expressive (Google). Folder: `packages/design-pebblework`.

- **Why:** You asked for Material, and it is the opposite of our three quiet grey designs. It is also the only finalist made for thumbs first. Expressive is the current direction of Material 3, and the web library of Google is in maintenance mode, so a web version of our own is useful.
- **Contract:** G1: no bottom navigation bar on narrow screens, the sidebar is always a drawer. G4: table row heights must be names, not pixels. G5: springs need CSS linear(); a Bezier curve is close enough to start. Names under the icons of the closed sidebar are possible, but only by undoing data-visually-hidden in CSS, and the tooltip then repeats the name. A cleaner way is an option for a labelled rail. The floating main button and the label that moves into the field border are left out on purpose: they need other markup.
- **Effort:** Large. Most states per component of all six, because shape changes in many of them, plus a compact size that Material itself does not define well for tables, charts and canvas.
- **Risks:** Big controls cost room: without the compact size, tables and tool panels feel empty. Selected tint on the page is only 1.23:1, so each selected thing also needs a filled icon or check. Without care it looks like any Android app. Olive main colour and amber warning must stay clearly apart.
- **Rights:** Compose, the colour utilities and Material Symbols are Apache-2.0 (VERIFIED for the last two on npm). Do not use the names Google or Material, the logo, or the standard purple.

**Design brief.** **Idea:** stones that change shape when you touch them. Colour fields replace lines. **Light:** page #FBFAED, sidebar and bars #EFEEE2, cards #F5F4E7, fields and menus #EAE9DC, text #1B1C15, secondary #46483C, control edge #77786A, main fill #576421 with white, selected #DAEA98 with #404C0A, second tint #E1E6C3, third accent #3A665D, danger #BA1A1A. **Dark:** page #13140D, bars #1F2019, cards #1B1C15, menus #2A2B23, text #E4E3D7, secondary #C7C8B8, edge #919283, main fill #BECE7F with #2A3400, selected #404C0A with #DAEA98, danger #FFB4AB. **Type:** Figtree (OFL), 400 for text and 600 for labels and titles; JetBrains Mono for code. Body 14/20, field text 16/24, page title 28/36. **Shape:** buttons are pills, cards 16 px, menus 12, dialogs 28, fields 12. **Borders and depth:** no hairlines; neighbours in a list or button group stand 2 px apart, outer corners 12 and inner corners 4. Soft shadow only on menus and dialogs. **Icons:** Material Symbols Rounded, filled when selected. **Controls:** 40 px, compact 32, touch 48. Fields are filled boxes with the label above and a full #77786A outline. Switch 52 by 32 with a check in the thumb. **Selection:** tint plus a filled icon or check, never tint alone. **Focus:** 3 px outline in #576421 or #BECE7F, 2 px gap. **Shell:** no top bar. Sidebar on its own tint; closed, it is a 96 px rail with a 56 by 32 pill per icon and the name below it. Phone: navigation bar at the bottom. Large title in the page header, main action as the largest pill. **Table:** one rounded block, header in the bar tint, rows 44 (compact 36), 2 px gaps between groups only, and no shape change inside cells. **Motion:** corners go from pill to 8 px on press in 140 ms; panels move in 270 ms with 1 to 2% overshoot; colour never overshoots. Reduced motion: none.

### 3.2 Stonecourse

Square, flat and exact: grey layers, fields with one line below, buttons with their label at the left. Inspired by: Carbon (IBM), version 11. Folder: `packages/design-stonecourse`.

- **Why:** The best established style for tables, forms and monitoring, with five table row heights (24, 32, 40, 48 and 64, VERIFIED) that match our five row tokens. It fits the contract almost as it is, so it is the safe choice. No other design of ours has square corners and layers without outlines.
- **Contract:** G4: the planned pixel values for table rows do not match its rows. C2 from linear.md: the main action as words between icons. A field must change its ground when it stands on another layer. A private variable set by each container solves this in CSS, so no change is needed.
- **Effort:** Medium, the smallest of the established ones. Few states, no shape changes, and measured examples exist for nearly every component.
- **Risks:** The least surprising of the six: at a glance it can look like an unfinished Switchyard. Two greys next to each other are nearly equal, so selection always needs the accent bar. Too close to IBM if we also take its blue and its font, so we take neither.
- **Rights:** Carbon code, tokens and icons are Apache-2.0 (VERIFIED). No IBM name, logo or pictograms. Our own accent and another font keep it apart.

**Design brief.** **Idea:** squared stone laid in courses. Grey layers alternate, nothing is round, one petrol accent shows what you can do. **Light:** page #FFFFFF, layer one #F2F4F5, layer two #E4E7E9, text #15181A, secondary #4E5559, field line #737C81, accent #00656F with white, selected #D3E6E8, danger #B3201F. **Dark:** page #14181A, layer one #212729, layer two #30383B, text #F1F4F5, secondary #BAC3C7, line #8B969B, accent fill #007682 with white, accent text and marks #5CC7D1, selected #17454B, danger text #FF9C96. **Type:** Public Sans 400 and 600, JetBrains Mono for code and ids (both OFL). Text 14/20, labels 12/16, page title 28/36 at weight 400: large but light. **Shape:** radius 0 everywhere, except tags and switches. **Borders and depth:** a container is a layer, not a box with a line. Menus get one shadow, 0 2px 6px at 30% black. **Icons:** thin line icons with square ends, 16 and 20 px. **Controls:** 40 px, small 32, large 48. A button label stands at the left with wide space on its right. Fields are filled and have one line, at the bottom. Dialog buttons fill the bottom edge, half each, and touch. **Selection:** tint plus a 3 px accent bar at the start edge. **Focus:** 2 px inside the box, #00656F in light and white in dark, with a 1 px inner line in the page colour, so neighbours never cover it. **Shell:** a full-width dark top bar of 48 px (#14181A in both schemes) with brand, search and account; flat sidebar on layer one; breadcrumbs and title in the page header. **Table:** the centre of this design. Header band on layer two, bold 14 px heads, rows 24, 32, 40, 48 or 64, one 1 px line between rows, no stripes. **Charts:** flat, square bars, line legend below. **Motion:** 70 to 150 ms, no bounce.

### 3.3 Rulingpen

Your app as a drawing sheet: one ink, three line widths, a title block in the corner, and real blueprint blue at night. Inspired by: Technical drawings: blue on white prints and white on blue blueprints. Folder: `packages/design-rulingpen`.

- **Why:** Our first choice for "wildly different". Light and dark both have a real example in history. It has one ink, almost no fill and no shadow, yet it stays calm and exact. It is strongest where our designs have the least character: canvas, workflow graph and charts.
- **Contract:** G2: charts need dash and pattern per series. G3: charts, canvas and graph must read line widths from tokens. The title block uses the region contentFooter with brand, breadcrumbs and account. Small captions above each value, a revision or a date have no shell part, so we leave them out. Status fills (danger, success) are ink with an icon; only errors get red.
- **Effort:** Large. Simple shapes, but each state needs its own line, bracket or hatch, and there are only two pseudo-elements per slot. Charts wait for G2 and G3.
- **Risks:** A blue screen all day may tire people: test it for a day before building it all. Lines of half a pixel must never be the only edge of a control. Hatch behind text is hard to read, so it stays in a strip beside it. Long texts and photos look out of place.
- **Rights:** Drawing conventions belong to nobody. Do not copy figures from ISO documents, and do not use the name Blueprint: that is a library of Palantir. Routed Gothic is OFL 1.1 (VERIFIED).

**Design brief.** **Idea:** every screen is a drawing sheet, blue on white by day and white on blue by night. Only line weight and line type make structure. **Light:** sheet #FBFCFD, desk around it #EEF2F7, ink #1F3F77 for text and lines, secondary #4A6594, row rule #8FA5C6, grid #C9D5E6, revision red #B4232A for errors only. **Dark:** sheet #1B3766, desk #162D54, overlay #24457D, ink #FFFFFF, secondary #B4CBF0, row rule #5F80B8, red #FFB3AD. **Type:** IBM Plex Sans 400 and 600 for text, 14/20; IBM Plex Mono for numbers; Routed Gothic, 12 px capitals, for captions written by the design's own parts (all OFL). **Shape:** radius 0, no shadow, no fill except the main button. **Lines:** three weights in the ratio 4:2:1: 2 px around windows, dialogs and the sheet; 1 px around controls; half a pixel, or 1 px in the row colour, between rows. Solid is normal, dashed is not available, dash-dot is a guide or drop target. **Icons:** Tabler, one 1.5 px stroke, square ends. **Controls:** 32 px, touch 44. A field label sits in a gap in the top edge of its box. Main button: solid ink with sheet-coloured text; others outline only. **Selection:** 45 degree hatch in a 12 px strip at the start of the row, a 2 px outline and bold text; never hatch behind text. **Focus:** 2 px outline at 3 px distance with four longer corner brackets. **Shell:** thin content bar with title and actions. Brand, breadcrumbs and account stand in a ruled title block at the bottom right of the content, as on a real drawing. Sidebar is a column behind a 2 px line. **Table:** 2 px line under the head, thin rows, mono numbers, no stripes. **Charts and canvas:** series differ by dash and hatch first and by tint second; a faint 8 and 40 px grid lies behind them. **Motion:** lines appear in 80 ms. Nothing moves.

### 3.4 Cellwork

Everything on a character grid: one type size, drawn boxes, inverted rows, one amber accent. Inspired by: Text terminals. Folder: `packages/design-cellwork`.

- **Why:** It takes away what every design relies on: type sizes, soft surfaces and icons. If our components still read well here, their order and wording are right. Several open kits show that people like to work this way, and logs, code, tables and agents fit it by nature.
- **Contract:** G4: rows must be whole text lines, so an app may not ask for pixels. G2 and G3: charts by dash, direct labels and line width. G6: icons from the app stay drawings between characters. Titles in the top edge of a box need the title to be the first child of its container. True for Dialog and Field today, a demand on Card, Popover and ChartFrame. All 24 text size and line height tokens get only two or three values. That is allowed, but Heading must also differ by weight and lines.
- **Effort:** Medium. Few looks, no shadow, no motion. The work is in alignment: everything must fall on whole cells in three browsers and at three densities.
- **Risks:** Not for everyone: a consumer sign-up looks strange. Fixed-width text needs more room, and Dutch or German labels cut off sooner. Selection, hover and focus must stay three different looks. Characters used as decoration must be hidden from screen readers.
- **Rights:** The genre is free. No colour theme or name of an existing terminal app. JetBrains Mono is OFL-1.1 (VERIFIED).

**Design brief.** **Idea:** the whole app lies on a character grid. One type size; boxes are drawn; colour comes from a small terminal palette. **Light:** ground #FFFFFF, second ground #F0F1EE, text #1A1C1A, dim #5A5F59, box line #767B74, hover #DFE2DB, amber #FFC24B with #1A1C1A on it, amber as text #775300, red #A8231C, green #1F6B2E, blue #1D4FA3, magenta #862C82, cyan #00636C. **Dark:** ground #101210, second #1C1F1C, text #DADDD6, dim #9A9F96, line #747A71, hover #2C312C, amber #FFC24B with #101210, red #FF7A70, green #7FD07A, blue #86B0FF, magenta #E59BE0, cyan #63D2D6. **Type:** JetBrains Mono (OFL) at 14/20 for everything. Hierarchy is bold, dim, colour and position, never size; headings are bold with a line running to the edge. Long reading text may use 16/24. **Shape:** radius 0, no shadow, no gradient. Spaces are whole cells: 8 px wide, 20 px high. **Boxes:** 1 px line with the title cut into the top edge; dialogs have a double line. **Icons:** the 16 own glyphs are characters; other icons are 16 px, 1.5 px stroke. **Controls:** one line of text in a 28 px box, touch 44. Main button amber with a dark 1 px box; others show the label between brackets drawn by the design and hidden from screen readers. Checkbox and radio are square and round brackets with x or dot. **Selection:** full reverse video, text and ground swapped. Hover is only the grey ground. **Focus:** 2 px amber outline plus a 1 px dark line outside it, so the three states stay different. **Shell:** no top bar. One text line above the content: product, path, title. Sidebar as a tree with a marker for the open page. **Table:** rows 20 px at compact and 28 normally, one line under the head, numbers right. **Charts:** bars and thin lines on whole cells, direct labels. **Motion:** none, except a caret and a stepped spinner.

### 3.5 Latefinal

The evening paper as an app: serif titles, a masthead, rules instead of cards, and tables that look printed. Inspired by: Newspapers and printed share tables. Folder: `packages/design-latefinal`.

- **Why:** The only one that works with type and white space alone, and the one that gets better with more text and numbers. Reports, documents, mail, invoices and finance fit at once. It is the calmest wild choice and the easiest to live with.
- **Contract:** G2: names at the end of a chart line instead of a legend. G3: thin ink lines in charts. A date or edition line in the masthead has no shell part; the subtitle of the page can hold it. A rule between the columns of Grid and Stack needs borders on the children until every browser has column-rule there. There is no token for a heading font. A private token is enough, because only CSS of the design uses it.
- **Effort:** Medium. Few surfaces and no icons to speak of, but much care for type: two families, many sizes, and rules that must not double up.
- **Risks:** Serif text below 14 px is weak on ordinary screens, so small labels use the sans font. Links and quiet buttons need their underline, or nobody sees them. Tool panels and canvas get little help from the style. Serif on cream is a popular look, so it needs its rules and masthead to stand out.
- **Rights:** A genre. No name, logo or blackletter title of a real newspaper, and no salmon paper. Tufte CSS is MIT (VERIFIED), and we take only ideas from it.

**Design brief.** **Idea:** the evening edition of a newspaper. Typography and rules do all the work; there are no cards. **Light:** paper #FBF8F1, sunken #F0EBDF, ink #17150F, secondary #5A554A, faint rule #BDB6A6, control edge #7E7768, link #1F4287, selected #E3DBC8, danger #8E1B1B, success #2F5D34, warning #7A4D00. **Dark:** ground #171511, raised #24211B, text #E9E3D5, secondary #B0A896, faint rule #4A453B, control edge #857D6C, link #9DB9EE, selected #3A3529, danger #F2A199, success #9CC79A, warning #E3B566. **Type:** Newsreader for titles and all reading text, Libre Franklin for labels, buttons and table numbers, IBM Plex Mono for code (all OFL). Labels 13/18, reading 17/27, page title 40/44 at weight 500, section titles 22/28. Numbers lining and tabular. **Shape:** radius 0, no shadow on the page; overlays are paper with a 1 px ink line and one soft shadow. **Rules:** 3 px over 1 px double rule under the page title, 1 px ink between sections, 1 px faint between rows, a vertical 1 px rule between columns. **Icons:** few, thin; Phosphor light, 16 px. **Controls:** 32 px, touch 44. Main button solid ink with paper text; second button 1 px ink outline; quiet button underlined text. Fields: 1 px box in the edge colour on paper. **Selection:** the #E3DBC8 ground plus a 3 px ink bar. **Focus:** 2 px link-blue outline, 2 px gap. Links are always underlined. **Shell:** a masthead across the top: large brand in the middle, search left, account right, double rule below. Sidebar in small text without icons, like a table of contents. **Table:** heads in 12 px semibold, thin rows of 32, totals under a double rule, no vertical lines. **Charts:** ink lines, one accent, names written at the line, source and figure number in italics. **Motion:** 120 ms fades only.

### 3.6 Puttywork

Raised keys, sunken fields and an aubergine title bar: you always see what you can press. Inspired by: Desktop systems of the 1990s, with colours of our own. Folder: `packages/design-puttywork`.

- **Why:** The only finalist with real depth, and it is dense and very clear. It is fun, but it works: lists, trees, menus and property panels come from this world. With our own putty and aubergine, text on the face is 10.3:1 instead of the 8.7:1 of the old grey.
- **Contract:** Almost none. Inner shadows are allowed in shadow tokens, and light and dark may differ in colour, which is all it needs. It is a good second user of the token set for an inactive window, which only Cupertino uses today. The menu bar is a component that an app must place itself; the shell has no part for it, so a page without one looks less complete. G6: icons from the app are thin lines and do not match pixel icons. Arrow buttons at the end of a scroll bar are not possible, because ScrollArea is planned without slots for them.
- **Effort:** Medium. One edge recipe serves most components. Extra work: the dark version is our invention, and forced colours remove all shadows, so each control also has a real frame.
- **Risks:** Customers may take it for a joke; best for internal tools. Too many edges in one place become noise: inside tables use thin lines. Disabled text in the old style is hard to read, so ours is flat and darker.
- **Rights:** The style is a genre, the brand is not. No Windows name, logo, pictures, sounds or fonts, no navy title bar with its blue gradient. Icons: pixelarticons (MIT, VERIFIED).

**Design brief.** **Idea:** pressed metal and putty. What you press stands out, what you fill in lies deeper. Depth comes from hard 1 px lines, never from blur. **Light:** desk #B8B1A0, face #CFC8B8, field #FFFEFA, text #1E1B16, secondary #4A4538, frame #2A261E, bright edge #F6F2E6, dark edge #7A7363, title bar and selection #5A2C50 with white, danger #8E1616, success #1F5127, warning #6B4300. **Dark:** desk #26241F, face #3B3832, field #171613, text #EDE7DA, secondary #C6BFAF, frame #989182, bright edge #6A655A, dark edge #1B1A16, title bar and selection #8A4A7C with white, accent text #E3B3D7, danger #FFA79E. **Type:** Arimo (OFL) 13/18, bold for titles and default buttons; IBM Plex Mono for code. **Shape:** radius 0; tabs have 2 px cut corners at the top. **Edges:** a raised part has a bright line at top and start and a dark line at bottom and end, inside a 1 px frame. Pressed swaps the lines and moves the label 1 px. A field has the dark line at the top. Groups are etched: one dark and one bright line, with the title in the gap. **Depth:** menus and dialogs are raised twice, with a hard 2 px shadow. **Icons:** pixelarticons (MIT) at exactly 24 px, or simple 16 px glyphs drawn on whole pixels. **Controls:** 28 px, small 24, touch 44. The default button has a second dark frame. **Selection:** solid aubergine row with white text; grey when the window is not active. **Focus:** 1 px dotted line inside plus a 2 px text-coloured outline outside, 1 px gap. **Shell:** a coloured title bar over the content that turns grey (#A69F8E, dark #57534A) when the window is not active; toolbar with words below it; sidebar as a sunken white list. **Table:** column heads are real raised buttons, rows 24, faint grid. **Charts:** on a sunken screen, flat colours. **Motion:** none.

## 4. Rejected

| Candidate | Why not now |
|---|---|
| Concourse (station signs) | Runner-up. Clear and accessible, but it needs few items per screen, and Pebblework already covers large and touch friendly. |
| Sixteen Levels (e-paper) | Strong test, but its best ideas, hatch and icons instead of tints, are in Rulingpen. All status colours black makes charts and dashboards hard. |
| Quiet Panel (control room) | Its rule "colour only for alarms" is about what the app says, not how it looks. A design cannot enforce it. Worth using as advice for monitoring pages. |
| Triplicate (paper form) | Very good for forms, but fields that share borders need another FormSection, and media, chat and canvas have no answer. |
| Jikoku (timetable density) | Its strength is showing everything at once. That is the page, not the design. Rows of 20 px also leave no room for touch. |
| Grotesk (Swiss poster) | On a phone it becomes a plain website, and its margin column needs markup that we do not have. Latefinal already does type without boxes. |
| Faceplate (synthesiser panel) | Half of its charm is knobs, and a design may not change a slider into a knob. The look is also close to a few living makers. |
| Overprint (risograph) | Its inks fail as text colours (pink on paper is 2.8:1) and two inks cannot carry status and charts. Lovely for a poster. |
| Slab (thick black outlines) | A fashion of recent years that many kits have. Thick lines and shadows become a cage in dense tables. |
| Red Alert (film consoles) | No honest light mode, flashing and capitals hurt reading, and the examples belong to films and games. |
| GOV.UK | Best focus style of all, but no dark mode found, few parts for apps, and it must not look like a real government service. |
| Sera (shadcn/ui) | Latefinal goes further in the same direction and is our own. |
| Astryx Y2K (Meta) | Nice colour, but mostly a palette on a normal web app. It teaches the contract little. |
| Blueprint (Palantir) | Excellent for dense tools, but close to Switchyard and Lampblack. Stonecourse is as good for data and looks more different. |
| Fluent 2 (Microsoft) | Solid, but in the browser it is one more neutral app with blue. Its signature material is frosted glass, which comes near what the owner dislikes. |
| Spectrum 2 (Adobe) | Pills and near-black layers: too close to Lampblack. |
| SAP Fiori Horizon | In a table it looks like Switchyard. Adds the least. |

Runner-up: **Concourse**. Take it if the owner wants a design for wall screens or for people in a hurry.

## 5. Claims we checked

| Claim | Outcome |
|---|---|
| Drawing standards use widths 4:2:1 | **VERIFIED** in ISO 128-20:1996, and the current ISO 128-2:2020 says the same |
| Line type can carry state | Yes, but the meaning is ours. In drawings a dashed line is a hidden edge (from a search extract of ISO 128-24), not something disabled |
| Material springs bounce | **Half true.** Only the fast one is clearly visible: 9.5% too far. Default and slow go 1.5% too far |
| Material Web is in maintenance mode | **VERIFIED**, since 2024-06-10: "new features and components are no longer planned". Releases still come (2.5.0 in 2026). Take values from Compose |
| Google says Expressive is "not M4" | **Not confirmed.** Its site needs a browser with scripts, and a search found no such text. It does not change our choice |
| Routed Gothic can be used | Licence **VERIFIED** (OFL 1.1), but it is not on Fontsource. We would add the file ourselves |
| WebTUI is a good base for a terminal look | Ideas only. It breaks words anywhere and removes every focus outline: both are wrong for us |
| WebTUI and SRCL are the proven terminal kits | There is a third: `charcell`, for React, Vue and Svelte (MIT, 0.1.1) |
| Lines between columns are easy in CSS | Only with borders on the children. `column-rule` in flex and grid is in Chrome and Edge from 149; Safari and Firefox not confirmed |
| The 1990s look: style free, brand not | The licence file of React95 says that Windows and its images belong to Microsoft (**VERIFIED**). That the style itself is free is ASSUMED. Puttywork has its own colours, type and icons |

**Names.** VERIFIED: all six are free on npm, also as a scope with `/ui`, and a web search showed no design system with the name. Small projects called Pebblework (a Minecraft mod, a student project) and CellWork exist on GitHub. Dropped because they are taken or too close: Ashlar, Whiteprint, Charcell, Drafthall, Setsquare. No trademark search was done.

**Fonts.** VERIFIED on npm as OFL-1.1: Figtree, Public Sans, IBM Plex Sans and Mono, JetBrains Mono, Newsreader, Libre Franklin, Arimo. ASSUMED: tabular numbers in Figtree, Public Sans and Libre Franklin. Check that before the first table.

## 6. Sources

Read on 2026-12-26.

- Material: [Compose tokens](https://android.googlesource.com/platform/frameworks/support/+/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/) (shape, motion, switch, buttons, colour, type), [Material Web status](https://github.com/material-components/material-web/discussions/5642), [colour utilities 0.4.0](https://www.npmjs.com/package/@material/material-color-utilities) (Apache-2.0; made the Pebblework colours from the seed #6B7F10)
- Carbon: [compiled styles 1.122.0](https://unpkg.com/@carbon/styles/css/styles.min.css), [themes](https://unpkg.com/@carbon/themes/scss/generated/_themes.scss), [motion](https://unpkg.com/@carbon/motion/es/index.js) (Apache-2.0)
- Drawings: [ISO 128-20:1996 sample](https://cdn.standards.iteh.ai/samples/1408/f62555427b87436eafe1e6abc5271860/ISO-128-20-1996.pdf), [ISO 128-2:2020 sample](https://cdn.standards.iteh.ai/samples/69129/cdf81424277f467f8bb02d94e97cd197/ISO-128-2-2020.pdf), [Routed Gothic](https://webonastick.com/fonts/routed-gothic/)
- Terminal: [WebTUI](https://github.com/webtui/webtui) 0.1.10 (MIT), [SRCL](https://github.com/internet-development/www-sacred) (MIT), [charcell](https://www.npmjs.com/package/charcell)
- Newspaper: [Tufte CSS](https://github.com/edwardtufte/tufte-css) (MIT), [gap decorations in Chrome](https://developer.chrome.com/blog/gap-decorations-stable)
- Desktop: [98.css](https://github.com/jdan/98.css) 0.1.21 (MIT), [licence of React95](https://github.com/React95/React95/blob/master/LICENSE)

Facts about the rejected candidates come from the candidate list of earlier research on the same day and were not all read again.
