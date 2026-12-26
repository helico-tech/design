# Example UIs: the final ladder

Curated 2026-12-26 from `complex-pages.md` and the five files in `ui-survey/`. `000-owner-decisions.md` is binding. Names and stack follow `00-synthesis.md`. Reviewed and corrected the same day; section 12 lists the changes.

**Labels.** VERIFIED: seen or measured, with the source or image named. ASSUMED: proposal or judgement. **All page designs, data sizes, density targets, component names and scores here are ASSUMED unless marked.** Survey numbers keep the label they have in their own file.

**Short names.** *Cu* = Cupertino. *Sy* = Switchyard, the Cloudflare-inspired design. Page ids are names, as in `00-synthesis.md`. *Old 13* = page 13 in `complex-pages.md`.

---

## 1. Result

- **26 pages in five tiers, plus 4 test pages.** Each page has one source and is rendered in every design.
- They cover 61 of the 67 capabilities we listed: 91% by count, 94% by our weights. Not covered: block editing, formulas, a map as filter, calculated dates, a two-step machine command, automatic layout of a query plan. No project needs one of them today (section 8).
- **One page source can give a Mac anatomy and a web dashboard anatomy.** VERIFIED in a prototype in Chromium and WebKit (section 2).
- **Not all 26 are needed at once.** Natural stops: after wave 3 with **13 pages** (blog, settings, mail, chat, dashboards, canvas) or after wave 4 with **17**. Section 7.

| Page id | Page | Complexity | Old | Change | What it proves that easier pages do not |
|---|---|---|---|---|---|
| **1** | **Simple** | | | | |
| `sign-in` | Sign in | 1 | 04 | kept | Real form behaviour, and states the browser owns (autofill, one-time code) |
| `article` | Article, with a heavy reference text | 2 | 01 | changed | Styling plain HTML we do not control; print |
| `pricing` | Pricing | 2 | 03 | changed | Display type, site navigation, a table that becomes another control on a phone |
| `todo` | To-do list | 3 | - | new | The first app frame; a list that is itself the editor; an accent colour per list |
| **2** | **Moderate** | | | | |
| `browse` | Browse and search | 3 | 02 | changed | Facets, matched text, cards of unequal height, two views on one result |
| `settings` | Settings, members and roles | 4, matrix 6 | 06 | changed | Setting rows; then a role matrix saved as one reviewed change |
| `docs` | Documentation and API reference | 4 | 05 | changed | Three linked scroll areas; dark panels in a light page |
| `registration` | Registration, payment, invoice | 5 | - | new | A long form with memory; a table over several sheets of paper |
| `media-library` | Media library and player | 5 | - | new | Controls on top of pictures nobody chose; playback that survives navigation |
| **3** | **Work apps** | | | | |
| `back-office` | Customer back office | 6 | 07 | changed | First data grid; the record page; an action you can do only once |
| `files` | File browser | 6 | 08 | kept | One selection in four views; 2D selection; upload queue |
| `board` | Issue tracker | 7 | 09 | changed | Fields as chips; four views on one dataset |
| `calendar` | Calendar | 7 | 10 | kept | Time as a surface: overlaps, zones, clock change |
| `mail` | Mail | 7 | 11 | changed | Three panes over 50,000 items; untrusted HTML; a floating composer |
| `team-chat` | Team chat | 7 | - | new | History that loads both ways, rows of unknown height, five regions |
| **4** | **Dense** | | | | |
| `agent-chat` | Agent workspace | 8 | proposed 16 | new | Content that grows while you read; approval; panels generated from our parts |
| `analytics` | Analytics and pivot explorer | 8 | 12 | changed | 12 linked panels; building a view by giving fields a role |
| `code-editor` | Code editor | 8 | 14 | kept | Nested splits and tabs around a surface that is not ours |
| `observability` | Observability | 8 | 13 | changed | A million rows, live, with alerts; colour only for trouble |
| `flowsheet` | Patient flowsheet | 8 | - | new | Time as columns; missing, late, corrected and abnormal must all look different |
| **5** | **Extreme** | | | | |
| `data-grid` | Database studio | 9 | - | new | Every field also exists as a table cell; ranges; columns unknown until run time |
| `traces` | Trace and profile explorer | 9 | 13 (part) | new | 80,000 labelled boxes under one zoomable axis; four linked views |
| `trading-desk` | Trading desk | 9 | - | new | Hundreds of numbers changing in place while the user reads and types |
| `workflow` | Workflow editor | 9 | - | new | Things that are connected; real controls inside a zoomed surface |
| `design-canvas` | Design canvas, with board mode | 10 | 15 | changed | Free movement, snapping, mixed values, live cursors |
| `media-timeline` | Media timeline | 10 | - | new | A 60 Hz clock beside a normal app; move, trim and split in time |

Test pages: `kit` (component states), `torture`, `compare` (designs side by side), `foundations` (section 5).

### What this file replaces

| Section of `complex-pages.md` | Status |
|---|---|
| 1 to 3: technical choices, evidence | Valid |
| 4: rules for every page | Valid, with the additions in 4.1 below |
| **5: the pages, and its coverage table** | **Replaced** by sections 1, 3, 4 and 6 here. The key lists with sources stay the reference for keys. Its intro now says "written once", but several layouts below it still describe two pages; 2.3 lists them |
| 6: component inventory | Valid as a base, with the corrections in section 9 |
| 7, 8: demo data, tests | Valid, extended in 4 and 5 |
| **9: build order** | **Replaced** by section 7 |

It also refines the page list in `00-synthesis.md` section 5. Section 7 names each difference and the reason.

---

## 2. One page source, two anatomies

### 2.1 The rule

A page says **what** it has. The shared shell component places it. The design tells the shell **where**, as data plus CSS.

```tsx
// apps/showcase/src/pages/observability.tsx: no design name appears here
<AppShell
  density="dense"
  account={<AccountSwitcher />} breadcrumbs={crumbs} nav={<MainNav />}
  title="Logs" subtitle="84,120 events in the last 3 hours"
  views={views} search={<QueryBar />} actions={[exportCmd, saveViewCmd]}
  accessory={<FilterChips />} inspector={<EventDetail />} statusBar={<LiveStatus />}
>
  <LogView store={store} />
</AppShell>
```

```ts
// packages/design-cupertino: data only, no component code
appShell: { regions: [['nav'], ['toolbar', ['title','views','actions','search']],
                      ['accessory'], ['main'], ['inspector'], ['statusBar']] }
// packages/design-switchyard
appShell: { regions: [['banner', ['account','breadcrumbs','search','actions']], ['nav'],
                      ['page', ['title','views','accessory']], ['main'], ['inspector'], ['statusBar']] }
```

`regions` replaces the option `appShell.titleIn` of `00-synthesis.md`; 2.2 shows why one switch is not enough. **The code is already ahead of this sketch:** `packages/ui/src/design/shell-layout.ts` has the same idea as `ShellLayout`, and checks that each part has exactly one place. Use its names. When read on 2026-12-26 it had no place yet for `views`, `accessory`, `list`, `statusBar` and `bottomPanel`, which the pages below need, and its `omit` list lets a design drop a part. Allow `omit` only for `brand`; anything else breaks G2.

A third design adds its own list and CSS. The component package does not change.

| The page gives | Cupertino | Switchyard |
|---|---|---|
| `nav` | Full-height sidebar to the top edge, 220 wide, grey, optional classic blur | Sidebar below the top bar, 256 wide, flat, hairline |
| `title`, `subtitle` | In the solid 52 px toolbar, 13 px bold with an 11 px second line | Page header: 24 px title. In dense pages folded into one row |
| `breadcrumbs`, `account` | Breadcrumbs folded to the last item, the rest in its menu; account in the sidebar footer | Top bar, 56 px (48 dense). Same `Breadcrumbs`, folded later |
| `views` | In the toolbar, looks like a segmented control | In the page header, looks like tabs. **One component with one role** (`tablist`) in both |
| `actions`, `search` | Bordered buttons and a 22 px search field at the trailing end; the rest in a `>>` menu | Buttons and field in the top bar or page header |
| `list` (middle column) | Own toolbar segment above the list | Panel with its own header row |
| `inspector` | 270 wide, flush | 300 wide, panel |
| Bars and panels over content (`FloatingPanel`, player bar, canvas tools) | Solid, thin edge, soft shadow. **No blur**: only sidebar and menus may blur (owner decision 5) | Solid, hairline |
| `Dialog` | Sheet attached to the window area | Centred over the page |
| `Select` | Menu opens over the control | Menu opens below |
| Form group | Grouped box, label left, control right | Card with title and description |
| Below 700 px | Panes push and go back; dialogs become sheets | Same behaviour, other look |

Shells: `FocusShell`, one centred task (`sign-in`); `SiteShell` with document scroll (`article`, `pricing`, `browse`, `docs`, `registration`); `AppShell` for all others.

- **Cupertino draws no fake window** and no traffic lights in the pages; `macos-hig.md` section 8 advises against it. Drop `trafficLights` from `AppShell`. The inactive-window look stays, by `data-window="inactive"`.
- **Websites in Cupertino** use `SiteShell`: 17 px reading type, a solid header with a hairline, no window frame. This matches the recommendation in `00-synthesis.md` (open choice 7).
- **No Liquid Glass anywhere** (owner decision 5). Where an older text still mentions glass or capsules, read: solid toolbar, bordered controls.

### 2.2 Prototype result

VERIFIED: plain HTML and CSS, Playwright, 1440 x 900, Chromium and WebKit gave the same numbers. Cu uses the macOS 15 values of `00-synthesis.md` section 3, Sy those of `cloudflare.md`. The prototype is in scratch, not in the repo.

| Test | Cu | Sy |
|---|---|---|
| Same page parts, other regions | yes | yes |
| 24 px rows visible, page header **unfolded** | 31 | **25** |
| 24 px rows visible, page header **folded** (dense) | 31 | **31** |
| Default density: Cu 24 px rows, Sy 32 px rows | 31 | 19 |
| Text items in view, dense | 203 | 206 |
| Set of buttons, links and fields by accessible name | equal | equal |
| ARIA snapshot of `main` | equal | equal |
| ARIA snapshot of the whole page | differs: regions have another order, the breadcrumb text was hidden in Cu | |

Two things it taught us:

1. **CSS alone is not enough.** With one DOM order and only `grid-area` differences, focus in Sy jumped from "Save view" up to the search field in the top bar. When the shell renders regions in the order the design gives, that jump is gone. So the region order is design data, not only CSS. That answers gap 2 of `00-synthesis.md` in part.
2. **Web chrome costs 6 rows of data.** A dense page needs a folded header in Sy, otherwise it shows 19% fewer rows.

Rule from this: **a shell may move a control or put it in a menu, but never drop it.**

Not tested: overflow menu, panes on a phone (the prototype only hid them), a three-pane toolbar, React itself.

### 2.3 What may differ, and what may not

| May differ per design | Must be equal |
|---|---|
| Colour, type, radius, material, line, shadow, motion | Props, events, behaviour, keyboard map |
| Region order, default pane widths, default density | Which commands exist and what they are called |
| Placement of popups and dialogs, and so the order in which `Tab` visits the regions | Focus order inside a region, ARIA roles, announcements |
| Edge shape, bubble or full-width row, zebra or hairline | **Row pitch in `dense`**, column alignment, meaning of status |

**Still to correct in `complex-pages.md`:**

| Text there | Now |
|---|---|
| 07: three columns in Cu, table in Sy | One `DataGrid` page (`back-office`). Letter index lists move to `kit` |
| 08: `Return` renames in Cu, opens in Sy | One keymap: `Enter` opens, `F2` renames. An app can pass `enterKey="rename"`; a design cannot |
| 11: `J`, `K`, `E`, `R`, `#` only in Sy | The same keys in both |
| 11: composer is a window in Cu, docked in Sy | One `FloatingWindow`; the start position is a design option |
| 07: type to find only in Cu | In both |
| 06: other layout per design | One `FormSection`/`FormRow` page. Instant or saved is decided per group by the page |
| 6.4: `PageHeader` (Cf) and `TitleToolbar` (Cu) as two parts; `active` and `trafficLights` only in Cu | Both become slots of `AppShell`; no prop exists in only one design |

---

## 3. How the pages were chosen

1. 39 candidates came from the surveys and `complex-pages.md`, after removing doubles.
2. We listed 67 capabilities, for example "cell ranges" or "history that loads both ways". Weight 3, 2 or 1 follows the priorities in `consumers.md` section 8.
3. A script picked the candidate with the most new weight per unit of cost, again and again.
4. We then corrected the list by hand for the owner's requests, consumers and contrast between the designs.

Costs, weights and the mapping are judgement; the script only makes the choice consistent. To see how fragile it is, we changed all weights at random by up to 50%, 1,000 times, and looked at the first 15 picks:

| In the first 15 | Pages |
|---|---|
| Over 80% of runs | `todo`, `docs`, `observability`, `traces`, `media-library`, `settings`, `agent-chat`, `browse`, `sign-in` |
| 50 to 75% | `registration`, `board`, `data-grid`, `back-office`, `pricing`, `files` |
| 15 to 40% | `code-editor`, `flowsheet`, `mail`, `trading-desk`, `article`, `team-chat` |
| Under 5% | `media-timeline`, `analytics`, `workflow`, `design-canvas` |

Repeated by the review with other random numbers: same groups; only `files` sits on the border (49%).

The last group is expensive for what it adds. `analytics` and `design-canvas` stay because the owner asked for dashboards and a Figma-like canvas; `workflow` because a project has a flow graph; `media-timeline` is the weakest page and comes last.

**What the script showed, also where it is uncomfortable**

- `sign-in`, `article`, `back-office` and `mail` have **no capability that only they prove**. They stay because: `sign-in` and `article` are the cheapest proof of two designs, and the owner asked for simple blog pages. `back-office` brings the first data grid, record page, one-time action and upload together. `mail` was asked for, and is the first page with three panes and a virtual list; sandboxed foreign HTML is its own subject, which our coarse list does not show.
- `calendar` never reached the first 15, because the small *Booking* page covers the same coarse capability for less. We kept the calendar: a month grid alone fits in `kit`.
- *Access admin* added one weight point as a page of its own. Its matrix became a second route of `settings`.
- *Contacts* and *Payments* together were one good page: `back-office`.
- *Process control room* had one capability left once alerts were in `observability` and ranges in `flowsheet`. Its best idea, a screen without colour when all is well, is now a check for every page (G9).
- Old 13 was too large for one page. Its trace view joined the profiler in `traces`.

---

## 4. The pages

### 4.1 Rules for all pages

`complex-pages.md` section 4 applies (states, keys, budgets). Additional URL parameters: `&design=cupertino|switchyard|plain` `&density=` `&window=active|inactive`.

**One invented world**, so fixtures are shared: *Veldhaven Ferries*, a ferry company with a ticket system. People: Ines Achterberg, Tomasz Wilk, Amara Nwosu, Yuki Hoshino, ليلى حداد, Bram Oosterling, Sofie Lindqvist-Børgesen. Domains end in `.example`. Names were invented and not checked against registers.

**Density targets** are for 1440 x 900 at 100%, default panes. *Rows* are fully visible rows. *Texts* are visible text items, counted by script. Two numbers mean Cu / Sy.

**Row heights.** Five steps with the same values in every design: 20, 24, 28, 32, 40 px. A design chooses its default step (Cu 24, Sy 32 in tables). A dense page fixes the step (24, or 20 for order books, flame levels and file lists), so no design can loosen it. Code lines are 18 to 20 px.

On touch screens targets grow to 44 px.

**What is counted.** *Texts* are DOM text nodes in the viewport, as in the surveys, so coloured code counts each span. Labels drawn on canvas are invisible to that script: canvas components report their number of drawn labels to a test hook.

**Targets against real products.** The review compared the density targets with the products in `ui-survey/`, and calculated for the row-based pages whether they fit in 900 px under both frames (Cu: toolbar 52; Sy: top bar 48 and folded header 40). These eight were below the real product: Numbers of real products are VERIFIED in the survey files; † means measured or counted again by the review.

| Page | Real product | Target before | Target now |
|---|---|---|---|
| `docs`, API route | Stripe: 519 texts | 400 | **500** |
| `browse` | Hacker News search: 281 texts, 19 full rows of 42 px † | 14 rows, 200 texts | **16 rows, 220 texts**. Lower on purpose: facets and a site header take the room |
| `article`, reference | Wikipedia: 232 texts † | 180 | **220** |
| `code-editor` | Xcode: 39 lines † | 34 | **36** |
| `flowsheet` | NEWS2 paper chart: 24 time columns | 14 columns, 308 cells | **20 columns, 440 cells**, at least 130 filled |
| `data-grid` | IronCalc: 28 x 15 = 420 cells | 28 x 9 = 250 | **28 x 11 = 308** with sidebar, **28 x 15 = 420** without |
| `trading-desk`, 1920 x 1080 | Binance: 449 texts, 221 numbers | 400 and 200 | **450 and 220** |
| `media-timeline` | Logic Pro: 20 tracks †, about 100 clips | 14 tracks, 80 clips; **does not fit** below a viewer | **20 tracks, 100 clips** without viewer; **11 tracks, 60 clips** below a viewer of 300 px |

**General checks.** Every page must pass all of them, in every design. *CI* runs on each change. *Hand* is done once per page and design, by a person or by an agent that sees only the picture. Thresholds are ASSUMED.

| Check | Passes when | How |
|---|---|---|
| G1 one source | No design name, no colour, no `.css` and no `style` except variables in `pages/` | CI, lint |
| G2 same function | Same set of controls by accessible name in all designs, with menus and folded breadcrumbs opened; ARIA snapshot of `main` is equal | CI |
| G3 focus order | `Tab` enters each region once; the order inside a region is equal in all designs | CI |
| G4 density | Dense pages: visible rows differ by at most 1 between designs, and reach the target | CI |
| G5 reflow | No sideways page scroll at 390 px and at 200% zoom | CI |
| G6 access | axe: no violation; text 4.5:1, controls 3:1, light and dark | CI |
| G7 speed | Budgets of `00-synthesis.md` section 5 | CI, Chromium |
| G8 not a recolour | 10 crops of 400 x 300 px, picked by script, in greyscale, one shared font, no brand text: the reviewer names the design in at least 9. Guessing between two designs reaches that in 1% of cases | Hand |
| G9 quiet | With nothing wrong, no pixel above OKLCH chroma 0.06 outside accent, selection, focus, brand mark, category colours and user data. The page marks the last two with `data-user-color` | CI, picture |
| G10 grey | Every status has its own icon shape or text, not only a colour | CI on the DOM; one look in greyscale |
| G11 clean | Strict CSP `style-src 'self'`, no console error, layout shift 0 | CI |
| G12 state | Reload and Back restore selection, filters and tab. Switching the design does too | CI |
| G13 keys | The main flow below works without a mouse; the focused element is in view and has a visible ring at each step | CI, plus one look |

**Keys.** `Escape` has one meaning everywhere: close the top layer, then clear the selection. Page meanings come only after that, and only where the page says so. Keys that the browser also uses (`Mod+D`, `Mod+B`) are caught only while the component has focus.

Only extra checks are listed per page. "New" lists components that `complex-pages.md` section 6 lacks.

### 4.2 Tier 1: simple

#### `sign-in`: Sign in (1)
- **Scenario:** staff portal of Veldhaven Ferries. Email, then password or passkey, then a six-digit code; also "forgot password".
- **Anatomy:** `FocusShell`: mark, title, two fields, primary button, divider, two provider buttons, legal links.
- **Data and density:** 1 account; at most 20 texts and 14 controls (GitHub: 16 and 14, VERIFIED in `content.md`; 17 and 15 when the review counted). Fields 21 / 36 px.
- **Components:** `Form`, `Field`, `TextField`, `PasswordField`, `OtpField`, `Checkbox`, `Button`, `Banner`, `Separator`, `Link`. **New:** `FocusShell`, `StrengthMeter`, `StepTransition`, `ProviderButton`.
- **Per design:** Cu a compact panel with small controls; Sy a card on a dotted ground.
- **States:** wrong password, blocked with countdown, caps lock, expired code, network error, autofilled.
- **Main keys:** type email, `Enter`, password, `Enter`, paste the code: signed in.
- **Pass if:** pasting `482 913` fills six cells; focus goes to the first error and it is announced; the button keeps its width while loading; autofilled fields keep 4.5:1 in light and dark (by hand in Chrome and Safari; a test cannot trigger real autofill in both); `autocomplete` values are right, including `one-time-code`.

#### `article`: Article (2)
- **Scenario:** "Why the 07:10 to Skarholm left early", a 2,500-word blog post. Second text with `?doc=reference`: "Ferries of the northern strait", encyclopedia style.
- **Anatomy:** `SiteShell`: header, text column, contents list, footer. Reference adds an info box, floats and notes.
- **Data:** post: 4 pictures, 3 code blocks, 1 table, 6 notes. Reference: 12,000 words, 40 headings, 340 notes, a 15-column table 1,700 px wide. Notes, headings and table match Wikipedia's Solar System pages (342 notes, 36 headings, 15 columns, 1,701 px; VERIFIED, measured again). The word count is ours: the real page has about 22,000 words with its notes and tables.
- **Density:** 60 to 75 characters per line, 16 to 17 px text; reference at least 220 texts in view.
- **Components:** `Prose`, `TableOfContents`, `CodeBlock`, `Callout`, `Table`, `PreviewCard`, `Avatar`, `Pager`. **New:** `SiteShell`, `Figure`, `Citation`, `Footnotes`, `InfoBox`, `Blockquote`, `Byline`, `ShareMenu`, `ReadingProgress`, `ReaderSettings`, `SkipLink`, sortable `Table`, print layer.
- **Per design:** reading type ramp, header, callout and quote style.
- **States:** no cover, 200-character code line, Arabic article with English code, printed.
- **Main keys:** skip link, `J`/`K` between headings, note mark to note and back.
- **Pass if:** the wide table scrolls in its own box; a component inside `Prose` looks the same as outside; printing from forced dark gives dark text on white; readable without JavaScript.

#### `pricing`: Pricing (2)
- **Scenario:** Veldhaven Pass for businesses: Deck, Cabin, Fleet, Enterprise.
- **Anatomy:** `SiteShell` with `NavigationMenu`; heading, month/year switch, 4 plan cards, comparison matrix, questions.
- **Data and density:** 40 matrix rows in 6 groups, 4 plans; matrix rows 44 px (as Linear, VERIFIED in `content.md`), 14 in view; first screen about 50 texts.
- **Components:** `Hero`, `PlanCard`, `ComparisonTable`, `SegmentedControl`, `Accordion`, `Footer`. **New:** `NavigationMenu`, `ConsentBanner`, `Money`, sticky offset stack.
- **Per design:** display type and card treatment only.
- **States:** `CHF 1.234,50`, plan not available, consent banner open.
- **Main keys:** open and leave the navigation menu, change period, jump to a plan.
- **Pass if:** prices do not move when the period changes; at 390 px the matrix shows one plan and its header is a plan selector, no sideways scroll; two sticky bars never overlap; the consent banner does not trap focus and is absent in print.

#### `todo`: To-do list (3)
- **Scenario:** Ines plans the spring dry dock of MS Halvard.
- **Anatomy:** `AppShell`: sidebar with 5 summary tiles and 8 coloured lists; one list with sections; details in a popover.
- **Data:** 300 tasks, one list of 88, 3 levels.
- **Density:** at least 24 / 18 task rows, about 90 texts.
- **Components:** `AppShell`, `Sidebar`, `Checkbox`, `Popover`, `DateField`, `ContextMenu`, `core/reorder`, `core/history`. **New:** `EditableList`, `SummaryTile`, `QuickAdd`, local accent on a container.
- **Per design:** tile and row look; the list colour tints the title in Cu and marks an edge in Sy.
- **States:** all done, empty, overdue, repeating, yellow list on white, paste of 20 lines.
- **Main keys:** `Enter` next task, `Backspace` on an empty one goes back up, `Tab`/`Shift+Tab` indent, `Alt+Up/Down` move, `Mod+Z`.
- **Pass if:** the caret keeps its column between rows; 20 pasted lines become 20 tasks and one undo; every list colour passes 4.5:1 as text; `Escape` then `Tab` leaves the list.

### 4.3 Tier 2: moderate

#### `browse`: Browse and search (3)
- **Scenario:** find a crossing or a story in the Veldhaven archive.
- **Anatomy:** `SiteShell`: search, result count, sort; facets at the left; list or grid; paging.
- **Data:** 5,000 items, 8 facets, one facet with 300 values and its own search; 48 of them are the blog index (`?type=story`, opens as cards): the simple blog page the owner asked for.
- **Density:** list 42 to 48 px per result, at least 16 in view (Hacker News search: 42 px, 19 full rows, measured again); grid 4 columns; at least 220 texts.
- **Components:** `SearchField`, `FacetList`, `FilterChips`, `Card`, `Image`, `Badge`, `Pagination`, `Select`, `SegmentedControl`, `Skeleton`, `EmptyState`, `Progress`. **New:** `Highlight`, `ResultCount`, `ActiveFilters`, `MediaCard`, `Rating`; `FacetList` with range and value search.
- **Per design:** facets as plain groups or as bordered panel; card edge or none.
- **States:** no result with suggestions, broken picture, titles of 1, 2 and 4 lines side by side, slow answer with old results kept.
- **Main keys:** `/`, type, `Tab` to a facet, `Space`, open a result, Back returns to the same place.
- **Pass if:** the count is announced once per answer, not per key; marks stay right when a title is cut; cards in a row align; Back restores query, filters and scroll.

#### `settings`: Settings, members and roles (4, second route 6)
- **Scenario:** Amara runs the company account.
- **Anatomy:** `AppShell`: searchable sidebar; route A: grouped setting rows. Route B `/members`: Members, Roles, Audit log; matrix with roles as columns.
- **Data:** A: 14 panels, 90 settings, 6 sessions. B: 1,800 members, 14 roles x 140 permissions in 12 groups = 1,960 cells, 250,000 audit events. GitHub documents 97 x 6 (VERIFIED in `productivity.md`).
- **Density:** A: at least 12 settings and 80 texts. B: 24 px rows, at least 26 rows x 14 roles = 364 cells.
- **Components:** `FormSection`, `FormRow`, `Switch`, `Select`, `RadioCards`, `Slider`, `NumberField`, `ColorField`, `ShortcutRecorder`, `TagInput`, `SaveBar`, `ConfirmDialog`, `SecretField`, `Combobox`, `Stepper`, `Meter` (storage used), `InlineCopy`, `CommandPalette`, `ShortcutSheet`, `DataGrid`, `QueryBar`, `SidePanel`. **New:** `MatrixGrid`, `TriStateCell`, `ChangeReview`, `ObjectDiff`, `InviteField`, `LockedReason`, `SessionList`, `ActorChip`.
- **Per design:** grouped boxes against stacked cards. In B both are flush grids: a direct test of the token model.
- **States:** locked by policy, one row failed to save, unsaved changes on leaving, last owner cannot be removed, inherited value.
- **Main keys:** `Mod+K` palette, `?` shortcut sheet (first page with both), `Mod+F` find a setting, change it; in B arrows move, `Space` changes, `Mod+S` opens the review, `Enter` confirms.
- **Pass if:** right edges of controls line up within 1 px; five cell values can be told apart in greyscale at 200% zoom; a cell is announced as "Refund tickets, Support, allowed, inherited from Member"; nothing is saved before "Review 7 changes"; at 390 px the matrix shows one role.

#### `docs`: Documentation and API reference (4)
- **Scenario:** Veldhaven Ticket API.
- **Anatomy:** `SiteShell` with nav tree, text, contents list. Routes: guide, API reference with a code panel per section, changelog with a date rail.
- **Data:** 180 pages in 4 levels, 460 links open in one tree, 60 parameters with 3 nested levels, 2,000 search entries.
- **Density:** API reference at least 500 texts in view (Stripe: 519 at 14/22 px, VERIFIED in `content.md`); navigation 28 to 33 px.
- **Components:** `NavTree`, `TableOfContents`, `CodeBlock`, `CodeTabs`, `PropsTable`, `Steps`, `CopyButton`, `Kbd`, `SiteHeader`, `Callout`, `CommandPalette`, `Breadcrumbs`, `Pager`, `JsonTree`, `Tag`. **New:** `ParameterList`, `EventTimeline`, `Scheme`, `VersionSelect`, `Feedback`, one language choice for all `CodeTabs`.
- **Per design:** Cu solid header and Apple web type; Sy dotted ground and hairlines. This is home ground for Sy.
- **States:** no search result, old version, deprecated parameter, 404.
- **Main keys:** `Mod+K`, type, `Enter`; arrows in the tree; copy a code block.
- **Pass if:** search answers in 50 ms; while scrolling down, the marked entry in the contents list changes once per heading and never goes back; a menu opened in the dark code panel is dark; a deep link to a parameter lands below the sticky header.

#### `registration`: Registration, payment, invoice (5)
- **Scenario:** a team registers for "Strait Forum 2027": people, tickets, a workshop slot, dietary questions, address, payment, review, invoice.
- **Anatomy:** `SiteShell`: steps, form, order summary at the side. Last route `/invoice`: document on screen and paper.
- **Data:** 7 steps, about 45 fields, up to 20 people, 3 branches, 30 workshop slots; invoice with 74 lines. An average shop checkout has 11.3 fields (Baymard, via `content.md`), so this is long on purpose.
- **Density:** at most 12 fields per step; invoice 19 to 20 two-line rows per A4 page (measured in the `content.md` prototype).
- **Components:** `Form`, `Fieldset`, `Wizard`, `FieldArray`, `RadioCards`, `Combobox`, `DateField`, `MiniMonth`, `TimezoneSelect`, `FileDrop`, `NumberField`, `Table`, `KeyValueList`. **New:** `ErrorSummary`, `FieldGroup`, `InputGroup`, `MaskedField`, `AddressFields`, `PhoneField`, `SlotPicker`, `OrderSummary`, `Totals`, `ReviewList`, `TaskList`, `PrintLayout`, `useResolvedTokens`.
- **Per design:** joined fields as one inset box or one bordered group; the summary as side panel or card.
- **States:** card refused after 3 seconds, slot taken meanwhile, file too large, saved and resumed, month without slots.
- **Main keys:** complete the form; from the review change one answer and come back to the review.
- **Pass if:** the error summary gets focus and links to each field; Back never loses input; two quick presses on Pay send one request; a mock payment frame from another origin gets resolved colours and follows a theme change; the printed table repeats its head, cuts no row and prints no overlay.

#### `media-library`: Media library and player (5)
- **Scenario:** the Veldhaven photo and sound archive. All pictures are generated.
- **Anatomy:** `AppShell`: sidebar, shelves, edge-to-edge grid by year and month, player bar, Now Playing with queue on a ground tinted from the artwork. Selection mark, length, title and play button lie on the pictures; toolbar and player bar are solid.
- **Data:** 20,000 pictures over 6 years, 60 albums, queue of 200, 60 lyric lines.
- **Density:** 20 tiles at default zoom, 400 at the smallest; queue rows 48 px, at least 10 in view.
- **Components:** `Sidebar`, `SearchField`, `SegmentedControl`, `Slider`, `Popover`, `Drawer`. **New:** `MediaGrid`, `Shelf`, `Scrubber`, `PlayerBar`, `QueueList`, `FloatingPanel`, `Drawer` with snap heights, `core/tint`.
- **Per design:** Cu a solid bar with thin edge and soft shadow; Sy a solid strip with hairline. No blur and no floating toolbar: the survey saw those in new Photos and Music, which is the look the owner rejected. The page now separates the designs less, so it is in the last wave.
- **States:** white picture and black picture under a tile's controls, broken, still loading, item not available, 1 item in a shelf.
- **Main keys:** arrows in the grid, `Space` play, `+`/`-` zoom, `Enter` open, `Escape` back to the same tile.
- **Pass if:** text and icons on a tile keep 4.5:1 and 3:1 over a white, a black and a noisy picture; text on the tinted ground keeps 4.5:1 for 100 generated pictures; zoom keeps the picture under the pointer within 2 px; playback continues through 5 page changes; nothing on the page has `backdrop-filter` except sidebar and menus.

### 4.4 Tier 3: work apps

#### `back-office`: Customer back office (6)
- **Scenario:** support finds a customer, checks a payment, refunds a crossing and answers a dispute.
- **Anatomy:** `AppShell`: list with saved views and filter bar; `RecordPage` with facts, tabs with counts, ledger, timeline, related tables.
- **Data:** 5,000 customers x 24 columns, 20,000 payments, 12 currencies (0, 2 and 3 decimals), a timeline of 40 events, CSV of 300 rows with 11 errors.
- **Density:** 30 / 19 rows, 9 columns; record page at least 120 texts.
- **Components:** `DataGrid`, `FilterBar`, `SavedViews`, `BulkActionBar`, `Tabs`, `Badge`, `KeyValueList`, `ActivityFeed`, `Dialog`, `ConfirmDialog`, `FileDrop`, `UploadQueue`, `Toast`, `Breadcrumbs`, `Combobox` with chips (labels on a customer), `Sparkline` in a cell. **New:** `RecordPage`, `RecordPager`, `RelatedList`, `NumberCell`, `Money`, `MoneyField`, `LedgerBreakdown`, `EventTimeline`, `Deadline`, `ImportMapper`.
- **Per design:** zebra or hairline rows; facts as grouped box or card rail.
- **States:** duplicate, edit conflict, partly refunded, dispute with 3 hours left, delete 1 and delete 5,000.
- **Main keys:** `/` find, arrows, `Enter` open, `J`/`K` next record, `R` refund, `Mod+Enter` send, `Mod+Z` undo a delete.
- **Pass if:** decimal signs of one column share one x position; refund cannot be sent twice; "all on this page" and "all 5,000" cannot be confused; two currencies are never added; selection survives sort and filter.

#### `files`: File browser (6)
- **Scenario:** ship drawings and inspection photos of Veldhaven.
- **Anatomy, data, states:** as old 08: 25,000 entries, 10,000 in one folder, 12 levels.
- **Density:** list rows 20 px, at least 36 in view (Finder: 20 pt, VERIFIED in `mac-apps.md`); icon view 8 x 5.
- **Components:** `IconGrid`, `TreeGrid`, `ColumnBrowser`, `Gallery`, `PathBar`, `QuickLook`, `InlineRename`, `FileIcon`, `UploadQueue` with `Progress`, `InspectorSection`, `SplitButton`, `Toolbar`. **New:** preview pane actions, tags.
- **Per design:** Cu puts Back, path and view switch in the toolbar and stripes the list; Sy puts breadcrumbs and views in the page header and uses hairline rows. Icon grid and preview pane are placed the same.
- **Main keys:** old 08, with `Enter` open and `F2` rename in both designs. `Space` quick look, `Mod+Up` parent.
- **Pass if:** selection is the same in all four views; the marquee scrolls at the edge; middle truncation keeps the extension; folder sizes arrive later without moving rows; 200 uploads with 1 failure can be retried alone.

#### `board`: Issue tracker (7)
- **Scenario:** the software team of Veldhaven, project "Boarding app".
- **Anatomy:** `AppShell`: views list, board, roadmap and issue page on one dataset; display options; peek panel.
- **Data:** 1,200 issues, 6 columns, 400 cards in one, 6 to 10 properties per card in at most two chip rows (card up to 120 px), 18 months on the roadmap.
- **Density:** board at least 5 columns x 6 cards = 30 cards; list 28 / 32 px; roadmap 25 bars.
- **Components:** `Board`, `GroupedList`, `FilterBuilder`, `AssigneePicker`, `LabelPicker`, `ActivityFeed` with nested replies, `CommentComposer`, `RecordPage`. **New:** `ViewSwitcher`, `DisplayOptions`, field `appearance="chip"`, `RoadmapView`, `StackTrace`.
- **Per design:** card shape, column ground, chip outline or fill.
- **States:** limit exceeded, empty column, move refused and rolled back, moved by somebody else.
- **Main keys:** arrows between cards, `Enter` open, `Space` peek, `M` move, `A`/`L`/`P` set a property, `C` new.
- **Pass if:** the card lands where the gap was shown, and the gap moves only when the pointer passes the middle of a card; the Move menu does all a drag does; one card is one tab stop; the filter survives a change of view.

#### `calendar`: Calendar (7)
- **Scenario:** crew planning; Bram in Veldhaven, Yuki in Osaka.
- **Anatomy, data, states:** as old 10: 1,500 events, 9 overlapping, days of 23 and 25 hours. Add a create pane at the trailing side.
- **Density:** week view: 14 hours and at least 40 events in view.
- **Components:** `CalendarGrid`, `MonthGrid`, `YearGrid`, `MiniMonth`, `EventChip`, `RecurrenceEditor`, `DateRangePicker`, `TimeField`, `CalendarList`, `DatePicker`. **New:** none.
- **Per design:** event block fill, today marker, grid lines.
- **Main keys:** `T` today, `[`/`]` period (`Alt+Left` is Back in browsers on Windows and Linux), `Tab` next event, `Ctrl+Alt+arrows` move, `C` new.
- **Pass if:** overlaps use the free width and never cover a title; dragging snaps to 15 minutes and shows the time; one hour stays one hour over the clock change; changing one event in a series asks "this, following or all".

#### `mail`: Mail (7)
- **Scenario:** the shared inbox `crew@veldhaven.example`.
- **Anatomy:** `AppShell` with `list` slot: mailboxes, messages, conversation. Composer in a `FloatingWindow`.
- **Data, states:** as old 11: 50,000 messages, 40 mailboxes, thread of 60. Add split-inbox tabs, snooze, search groups "Top results" and "All".
- **Density:** three-line rows 64 to 80 px, at least 10 in view (Mail: about 80 pt, VERIFIED in `mac-apps.md`); one-line rows 24 px, at least 28.
- **Components:** old 11, with `Sidebar` for `SourceList`, `SplitView` for `ThreePane`, `Toast` for `UndoToast`. **New:** `CaretPopup` for recipients and mentions; `MessageRow lines`.
- **Per design:** the toolbar is cut into segments above panes in Cu, one header per pane in Sy. This is home ground for Cu.
- **Main keys:** arrows or `J`/`K`, `R` reply, `Mod+Enter` send, `E` archive, `U` unread, `/` search.
- **Pass if:** new mail does not move the row being read; archive selects the next message; unread is visible in greyscale; holding an arrow key loads only the last message; a message with its own CSS cannot change the app.

#### `team-chat`: Team chat (7)
- **Scenario:** Veldhaven operations, channel `#night-crossings`.
- **Anatomy:** `AppShell`: workspace rail, channels, messages, thread or details.
- **Data:** 200 channels, 100,000 messages in one, thread of 300, 30 reactions on one message, Arabic message in an English channel.
- **Density:** channels 28 px, at least 24 in view; at least 14 one- or two-line messages (Zulip shows 6 long ones, VERIFIED in `productivity.md`).
- **Components:** `Sidebar`, `Avatar`, `CountPill`, `Prose`, `ContextMenu`, `UploadQueue`, `QuickLook` as image viewer. **New:** `Transcript` (also `agent-chat`), `Message`, `MessageGroup`, `PromptComposer`, `AttachmentChip`, `UnreadDivider`, `DateDivider`, `ReactionBar`, `EmojiPicker`, `PresenceDot`, `TypingIndicator`, `HoverActions`, `ThreadPane`, `LinkPreview`, `WorkspaceRail`.
- **Per design:** grouped bubbles or full-width rows is a design option of `Message`.
- **States:** opened at an unread or linked message, sending failed, edited, deleted, offline.
- **Main keys:** `Alt+Up/Down` channel, `Up` edit last, `T` thread, `F6` next region, `Shift+Escape` mark as read.
- **Pass if:** a link to message 50,000 lands on it and it moves 0 px while pictures load; deleting a message repairs the group below; five regions collapse in a fixed order at 1280, 1024 and 390 px.

### 4.5 Tier 4: dense

#### `agent-chat`: Agent workspace (8)
- **Scenario:** an agent investigates late ferries and writes a report. Nothing real is called.
- **Anatomy:** `AppShell`: sessions, transcript with composer, artifact pane (document, table, chart, code) with versions.
- **Data:** 400 turns, one answer of 6,000 words at 80 tokens a second, 60 tool calls, one with 2 MB output, 5 parallel agents.
- **Density:** collapsed tool rows 28 px (AI Elements uses 48 with its border, VERIFIED in `productivity.md`, measured again), 20 in view beside an open artifact; at least 200 texts.
- **Components:** `SplitView`, `CodeBlock`, `DiffView`, `DataGrid`, `TimeSeriesChart`, `JsonTree`, `Transcript`, `Message`, `PromptComposer`. **New:** `StreamingMarkdown`, `ToolCall`, `ActivityTrace`, `ApprovalRequest`, `QuestionForm`, `CitationList`, `ArtifactPanel`, `VersionPicker`, `ModelPicker`, `UsageMeter`, `JumpToLatest`.
- **Per design:** Cu user bubbles and plain agent text; Sy bordered rows as in a log.
- **States:** tool pending, waiting for approval, running, failed, denied, cancelled; half a table in Markdown; connection lost.
- **Main keys:** `Enter` send, `Escape` in the composer stops the answer when no layer is open, `Mod+Up` previous turn, `A`/`D` approve or deny when the request has focus, `F6` to the artifact.
- **Pass if:** scrolled up, the first visible line moves 0 px during 60 s of streaming; selected text stays selected; focus never jumps to an approval; each text put in the live region ends at the end of a sentence or block, never inside a word; a generated panel changes with the design.

#### `analytics`: Analytics and pivot explorer (8)
- **Scenario:** ticket sales and delays, 90 days, 14 routes.
- **Anatomy:** `AppShell`: time range and filters, metric strip, 12 panels, table. Route `/explore`: field list, slots (rows, columns, values, filter, colour), pivot table or chart.
- **The 12 panels:** 2 line charts, stacked areas, stacked bars, bar chart, 2 bar lists, heatmap, retention grid, funnel, state timeline, small multiples. So every chart of the inventory has a place.
- **Data:** 6 series x 2,160 points, 500 table rows; explore: 60,000 orders x 21 fields, at most 500 x 60 result cells.
- **Density:** at least 8 panels and 250 texts in view. Grafana's Kubernetes board shows 72 on a larger screen (VERIFIED in `ops-data.md`; 90 when the review counted), so this is a deliberate step up. Pivot: 24 px rows, 24 x 10 numbers.
- **Components:** all of `complex-pages.md` 6.6 except stream and trace, `PanelGrid`, `TimeRangePicker`, `FilterBar`, `DataGrid`. **New:** `FieldList`, `FieldWell`, `FieldPill`, `PivotGrid`, `BarCell`, `SmallMultiples`, `StateTimeline`, `RangeIndicator`, `ColorScaleLegend`, `Panel variant="flush"`.
- **Per design:** Sy one tray split by hairlines; Cu grouped boxes. Chart anatomy equal, data colours from the design.
- **States:** one panel failed, no previous period, today incomplete, all zero, no field chosen, too many columns.
- **Main keys:** arrows on a chart, `Shift`+arrows select a range, `Enter` zoom, Back returns; in explore "Add to..." menu.
- **Pass if:** crosshair is at the same time in all panels; a series keeps its colour when others are hidden; pivot totals equal the sum of the parts; every drag into a slot also works by menu; numbers on a `BarCell` keep 4.5:1.

#### `code-editor`: Code editor (8)
- **Scenario:** the repository of the boarding app.
- **Anatomy, data, keys, states:** as old 14: 3,000 files, a file of 50,000 lines, 40 tabs. Add staging per chunk in the diff.
- **Density:** at least 36 code lines in view with the bottom panel closed (Xcode: 39 at 18 pt); tree 22 to 24 px (Xcode: 18 and 22 pt, VERIFIED in `mac-apps.md`).
- **Components:** old 14, with `LogView` for the terminal output, `SplitView` with `EditorTabs` for `EditorGroup`, `Toast` for `Notification`, no `Minimap`. `Menubar` is used only here. **New:** `SearchPanel`, `ProblemsList`, `AppShell.bottomPanel`, `Sidebar.Footer`, `DiffView` chunk actions.
- **Per design:** syntax palette, tab shape, activity bar.
- **Main keys:** old 14; `Mod+P` files, `F6` regions, `Alt+W` close.
- **Pass if:** `Escape` then `Tab` leaves the editor; a 50,000-line file shows its first lines within 300 ms at 4x throttle; layout and caret return after reload; dividers move with arrow keys; syntax colours pass 4.5:1 in both schemes.
- **Not included:** debugger, notebook, branch graph, terminal emulation.

#### `observability`: Observability (8)
- **Scenario:** night shift, the ticket API slows down; 40 services.
- **Anatomy:** `AppShell` dense: query bar, live switch, histogram, facets, log table, event detail beside or below. Tabs: Logs, Metrics, Alerts, Services.
- **Data:** 100,000 rows at start, 1,000,000 as stress, 500 rows a second, 24 streaming charts, 200 alerts with a burst of 80 in 10 s.
- **Density:** 24 px rows, at least 26 under a 96 px histogram; at least 300 texts. Rows fit in both frames by calculation. The prototype of 2.2 had 206 texts without facets and histogram, so 300 is still to be shown.
- **Components:** old 13 without traces. **New:** `AlertList` with life cycle, `StatusGrid` with groups, `RangeIndicator`, `LiveDuration`, `SmallMultiples`.
- **Per design:** Sy is at home; Cu shows the dense look of Activity Monitor. Only type, lines, selection, toolbar and menus differ.
- **States:** query error with position, gap in data, clock skew, 40 kB line, catching up, alert cleared before anybody saw it, snoozed.
- **Main keys:** arrows, `Enter` detail, `F` follow, `=`/`-` add or exclude a value, `[`/`]` earlier or later, `A` acknowledge.
- **Pass if:** counts in histogram, facets and table agree; typing in the query stays under 100 ms at 1M rows; when not following, the first visible row does not change; with no alert open, G9 passes with 40 healthy services on screen; 80 alerts give one summary announcement and never take focus.

#### `flowsheet`: Patient flowsheet (8)
- **Scenario:** ward view, invented patient *Maren Dijkhof*, six weeks. "Demo data, not for clinical use" is always visible.
- **Anatomy:** `AppShell` dense: identity banner, group tree, flowsheet; above it charts and medication lanes on the same time columns; entry panel.
- **Data:** 90 rows in 9 groups, 400 time columns with irregular gaps, 70% of cells empty, 12 lanes, 2,000 events.
- **Density:** 24 px rows, columns of 48 px: at least 22 rows x 20 time columns = 440 cells with 160 px of charts above and the entry panel closed. With 70% empty that is about 130 values; count both.
- **Components:** `Tree`, `TimeSeriesChart`, `Sparkline`, `SidePanel`, `StaleMark`. **New:** `Flowsheet`, `core/lattice` (rows and columns virtual), `EventLanes`, `RangeFlag`, `ReferenceRange`, `IdentityBanner`, `BatchEntry`.
- **Per design:** header levels, sticky edge shadow or line, flag drawing.
- **States:** not measured, pending, corrected, wrong unit, impossible value, critical and unseen, overdue, two values in one minute.
- **Main keys:** arrows between cells, `Mod+arrows` to the next filled cell, `Enter` author and history, `N` new column, `Tab` down the entry column.
- **Pass if:** header, lanes, charts and cells of one time share one x within 1 px after scrolling both ways; missing never looks like zero; all eight states differ in greyscale; a time gap is visible as a gap; each value has its unit within reach.
- **Do not copy** the NEWS2 chart; `ops-data.md` has the note on reuse.

### 4.6 Tier 5: extreme

#### `data-grid`: Database studio (9)
- **Scenario:** the Veldhaven fleet database.
- **Anatomy:** `AppShell`: tables and saved views; editable grid with record panel; route `/query`: SQL editor above results.
- **Data:** 50,000 records, 60 fields of 16 types, 3 group levels, 2 linked tables; query result 100,000 rows x 40 columns of unknown types.
- **Density:** 24 px rows, 28 rows x 11 columns = 308 cells, and 28 x 15 = 420 with the sidebar closed, as in IronCalc. Airtable shows 23 rows at 32 px and 266 texts (VERIFIED, row height and texts measured again).
- **Components:** `DataGrid`, `ColumnPicker`, `FilterBuilder`, `SavedViews`, `Combobox`, `CodeEditor`, `JsonTree`, `Tree`. **New:** field `appearance="cell"`, `CellEditor`, cell ranges and fill handle in `DataGrid`, `core/cell-range`, `core/clipboard-table`, `RowGroupHeader`, `SummaryRow`, `FieldTypeMenu`, `RelationField`, `RecordChip`, `PastePreview`, `NullValue`, `RunStatus`, `CellViewer`.
- **Per design:** the hard part: a Mac field has its own bezel and ring, which do not fit a 24 px cell. Each design must supply a real cell form of all 16 field types.
- **States:** invalid cell, computed, read-only, waiting to save, running with cancel, stopped with part of the rows, NULL, empty text, 300 columns.
- **Main keys:** arrows, `Enter` or typing edits, `Escape` restores, `Shift`+arrows range, `Mod+C`/`Mod+V`, `Mod+D` fill down, `Mod+Enter` run.
- **Pass if:** text does not move by a pixel when editing starts, for all 16 types; a paste of 10,000 cells is one undo; an open editor survives scrolling its row away; NULL, empty and 0 look different; frozen columns stay aligned at 50 columns.

#### `traces`: Trace and profile explorer (9)
- **Scenario:** why did ticket search take 4.2 s?
- **Anatomy:** `AppShell` dense: overview strip with a movable window, tracks, then linked tabs Waterfall, Flame, Call tree, Service map.
- **Data:** profile of 30 s, 80,000 boxes in 12 tracks, depth 60; trace with 2,000 spans over 26 services; 400 network requests.
- **Density:** 20 px levels, at least 20 levels plus 10 table rows; at least 300 readable labels, counted by the test hook. Perfetto shows 253 texts, speedscope 38 levels (VERIFIED in `ops-data.md`).
- **Components:** `TraceWaterfall`, `TreeGrid`, `ServiceMap`, `SplitView`, `Tabs`, `Breadcrumbs`. **New:** `core/time-axis`, `TimelineViewport`, `Track`, `OverviewBrush`, `FlameGraph`, `WaterfallCell`, `core/linked-selection`, canvas text cache.
- **Per design:** category colours and label type; geometry is equal.
- **States:** box under 1 px, recording cut off, unfinished span, name of 300 characters, no result in range.
- **Main keys:** arrows to parent, child, neighbour; `+`/`-` and `W`/`S` zoom, `A`/`D` pan, `Enter` zoom to box, `/` search, `N` next match.
- **Pass if:** selecting in one tab selects in all four; labels are cut in the middle and never pass the edge; tiny boxes merge into a mark, none disappear; labels pass 4.5:1 on all 8 colours in both schemes; zoom to 1 microsecond is exact; the table holds everything the picture shows.

#### `trading-desk`: Trading desk (9)
- **Scenario:** *Palter*, an invented exchange for ferry freight. "Simulated" is always visible.
- **Anatomy:** `AppShell` dense with `DockLayout`: watchlist, chart, order book, trades, order form, positions. Panels share an instrument by a numbered colour link.
- **Data:** 500 instruments, book of 2 x 200 levels, 2,000 cell changes a second in 3 to 10 bursts, 50,000 candles, 40 open orders.
- **Density:** 20 px book rows. At 1920 x 1080: 7 panels, at least 450 texts, 220 numbers (Binance: 449 and 221, VERIFIED in `ops-data.md`). At 1440 x 900: 6 panels, at least 280 texts (Hyperliquid: 177, measured again).
- **Components:** `DataGrid`, `Tabs`, `SegmentedControl`, `NumberField`, `Slider`, `ConfirmDialog`, `Toast`, `StatusBar`. **New:** `DockLayout`, `PanelLink`, `LiveValue`, `OrderBook`, `CandlestickChart`.
- **Per design:** nearly only type, lines, selection and panel tabs. If the designs still differ here, the tokens are good.
- **States:** connection lost, market closed, empty book, 2 and 8 decimals, partly filled, refused, price moved since it was chosen.
- **Main keys:** arrows in the watchlist, `1`..`9` panel, `B`/`S` buy or sell form, `Enter` review, `Mod+Enter` send, `Escape` cancel; "Move panel" menu.
- **Pass if:** 600 cells change in one frame while a menu is open and a field has focus, and nothing else moves; script work per burst is under 8 ms at 4x throttle; the row under the pointer stays between press and release; the form never changes its own price; a saved layout survives a design switch.

#### `workflow`: Workflow editor (9)
- **Scenario:** "When a crossing is cancelled, inform passengers".
- **Anatomy:** `AppShell`: node library, graph, inspector, run log below, zoom and minimap floating.
- **Data:** 40 nodes and 60 edges; stress 450 nodes; 30 node types, 8 port types, 20 run events a second.
- **Density:** at least 12 nodes with readable controls at 100%; controls in nodes 20 to 24 px, in the inspector 20 / 28.
- **Components:** `CanvasViewport` DOM layer, `CanvasMinimap`, `ZoomMenu`, `Marquee`, `Inspector`, `Select`, `NumberField`, `Combobox`, `LogView`, `RunStatus`. **New:** `core/graph`, `NodeGraph`, `GraphNode`, `Port`, `Edge`, `ConnectionLine`, `NodeLibrary`, `NodeToolbar`, `RunBar`, `GraphOutline`, `ConditionBuilder`, `ExpressionField`. `ServiceMap` becomes its read-only form.
- **Per design:** edge shape is an option: curves in Cu, right angles on dots in Sy.
- **States:** required input missing, loop refused with reason, unknown node type, failed halfway, read-only while running.
- **Main keys:** arrows to the nearest node, `Shift`+arrows move, `C` "Connect to...", `Enter` inspector, `Mod+Enter` run, `O` outline.
- **Pass if:** an edge always ends on its port, also while the node grows; popups at 50% and 200% open under their control and are at least 180 px wide; dragging a slider does not move the node; port types differ by shape or letter; the whole flow can be built without a mouse.

#### `design-canvas`: Design canvas, with board mode (10)
- **Scenario:** the new signs for the Veldhaven terminal. `?mode=board`: workshop board with notes.
- **Anatomy, data, keys, states:** as old 15: 600 nodes, stress 10,000, 8 live cursors. Board mode has only floating panels, no sidebars; they are solid in both designs.
- **Density:** layers 24 px, at least 28 in view; inspector at least 24 property fields; toolbar at the top or bottom (`placement`).
- **Components:** all of `complex-pages.md` 6.7, `ColorPicker`, `ScrubField`, `ButtonGroup`, `PropertyRow`. **New:** `FloatingPanel`, `CanvasControls`, `ToolOptionsBar`, `HistoryPanel`, `VectorField`, `StickyNote`, `PenStroke`, `BoundArrow`.
- **Per design:** panels, handles, guides, cursors. The drawing itself is user data and equal.
- **Main keys:** old 15; draw a frame, align two shapes, name it, undo, only by keys.
- **Pass if:** all points of old 15, and: zoom keeps the point under the pointer within 1 px; one drag is one undo; "Mixed" can be set; `100/3` and `+10` work in number fields; layers and canvas never disagree.

#### `media-timeline`: Media timeline (10)
- **Scenario:** a two-hour film about the last steam ferry. Fake clock, generated waveforms.
- **Anatomy:** `AppShell`, forced dark: media bin, viewer, transport, track headers with ruler and lanes, inspector, mixer below; one lane opens as a curve.
- **Data:** 40 tracks in 6 groups, 1,500 clips, 12 markers; stress 200 tracks, 10,000 clips.
- **Density:** tracks 32 px. Below a viewer of 300 px at least 11 tracks and 60 clips; with viewer and mixer closed at least 20 tracks and 100 clips, as in Logic Pro (20 tracks, counted twice in the image listed in `mac-apps.md`).
- **Components:** `SplitView`, `Tree`, `Slider`, `Inspector`, `ToolPalette`. **New:** `core/clock`, `TrackTimeline`, `TimeRuler`, `TrackHeader`, `Clip`, `Playhead`, `Waveform`, `LevelMeter`, `Fader`, `TransportBar`, `TimeDisplay`, `ZoomSlider`, `ChannelStrip`, `CurveEditor`.
- **Per design:** almost no cards here; type, meters, clip shape and selection must carry the difference.
- **States:** playing, recording, muted, soloed, locked track, missing media, overlap refused, zoomed to one frame.
- **Main keys:** `Space`, `J` `K` `L`, `Left`/`Right` one frame, `,` `.` move the clip, `Mod+B` split, `I`/`O` range, `N` snapping.
- **Pass if:** playhead and ruler agree at every zoom; headers and lanes never drift by a pixel; React renders 0 times per frame while playing; peaks stay visible when zoomed out; menus opened in the dark area are dark; every trim can be done by number.

---

## 5. Test pages that are not apps

#### `kit`: component state matrix, `/kit/<component>`
- One page per component: rows are variants and sizes; columns are rest, hover, pressed, focus, selected, disabled, read-only, invalid, loading, mixed. Switches for scheme, contrast, density, inactive window, forced colours.
- States are forced with `data-look`, as the owner's own kit pages do (`consumers.md` section 4).
- Also the place for isolated parts that apps hide: month grid alone, letter index list, every field as `form`, `cell` and `chip`.
- **Pass if:** every exported component has a page (compared with package exports); every cell renders in every design; states that apply to a component differ in at least 1% of the pixels of the cell; for 10 sampled controls a forced state equals the real one, driven by mouse and keyboard.

#### `torture`: text, density, overlays
- **Text:** German, Arabic, Japanese, emoji, a 300-character title, a 60-character word, `1,234,567,890.125`, empty. Each composite at 160, 240, 320 and 480 px wide, at 200% zoom and with the text spacing of [WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html).
- **Density:** every row-like component at all five row steps, with 0, 1, 2 and 10,000 items.
- **Overlays:** menu in popover in dialog; popup at all four window corners, in a scroll area, in a node scaled to 50%, in a dark island; two dialogs; toast over a dialog.
- **Pass if:** no text is cut without an ellipsis and tooltip; nothing overlaps; row pitch is exact to 0 px; every popup is fully in view, takes the scheme of its trigger, and `Escape` closes one layer per press.

#### `compare`: designs side by side, `/compare?page=observability`
- Two iframes with the same page and the same URL state. One design per document, so portals and global styles cannot mix. Scroll position, scheme and state are linked.
- Modes: side by side, slider, greyscale, one shared font, outlines, and a table of traits that differ (frame, header, selection, grouping, control shape, menu, dialog, density).
- Contact sheet: all pages in all designs, light and dark, on one page.
- **Pass if:** G2, G4 and G8 pass for every page; one keyboard script runs unchanged against all designs. A small third design, `plain`, with only tokens, minimal styles and its own region order, renders all pages **without a change in the component package**. That tests the owner's rule before a real third design exists (rule 4 of `00-synthesis.md` section 2).

#### `foundations`: all tokens
- All tokens drawn with their use: interface and reading type ramps, row steps, 4 selection looks (focused, unfocused, range, active cell), status next to accent, 8 category colours x 4 roles (fill, text on it, line, muted), sidebar and menu blur over 6 backgrounds with the opaque fallback.
- In five settings: light, dark, more contrast, print, dark island in a light page.
- **Pass if:** all allowed pairs pass contrast by calculation; status and accent keep an OKLab distance of at least 0.1 in a simulation of red, green and blue blindness (threshold ASSUMED); colours from `useResolvedTokens()` equal the painted colours, also in the dark island.

---

## 6. Coverage

### 6.1 Pages

`1` = first page **in build order** that proves it, `H` = hardest page, `x` = uses it. The marks `1` and the counts are calculated from section 7. *App shell* does not count `SiteShell`; *data grid* does not count a plain `Table`; *virtual list* means more rows than fit in the DOM. The data grid of `settings` is in route B and comes in wave 5.

| Page | Form | Read | App shell | Cmds | Virtual list | Data grid | Tree | Drag | Dates | Time axis | Rich text | Chart | Live | Surface | Colour context | Only this page proves |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `sign-in` | 1 | | | | | | | | | | | | | | | - (first, cheapest) |
| `article` | | 1 | | | | | | | | | | | | | 1 | - (cheap, asked for) |
| `pricing` | | x | | | | | | | | | | | | | | Display type, control swap |
| `todo` | x | | 1 | 1 | | | | 1 | 1 | | | | | | x | List as editor, local accent |
| `browse` | x | x | | | | | | | | | | | | | | Facets, matched text |
| `settings` | x | | x | x | | x | | | | | | | | | | Setting rows, role matrix |
| `docs` | | H | | x | | | x | | | | | | | | x | Linked scroll, deep navigation |
| `registration` | H | | | | | | | | x | | | | | | | Long form, order, paper table |
| `media-library` | | | x | x | x | | | x | | | | | x | | H | Overlay chrome, grid zoom, playback |
| `back-office` | x | | x | x | | 1 | | x | x | | | | | | | - (first grid, first record page) |
| `files` | | | x | x | x | x | x | x | | | | | | | | 2D selection, columns |
| `board` | x | x | x | x | x | x | | x | x | x | x | | x | | x | Chips, board, roadmap |
| `calendar` | x | | x | x | | | | x | H | x | | | | | x | Day grid, overlaps |
| `mail` | x | x | x | x | 1 | | 1 | x | | | 1 | | 1 | | x | Foreign HTML (not in the script's list) |
| `team-chat` | | x | x | x | H | | | | x | | x | | x | | | Two-way history |
| `agent-chat` | x | x | x | x | x | x | x | | | | H | x | x | | x | Streaming, tools, generated UI |
| `analytics` | x | | x | x | | x | x | x | x | x | | H | | | | Panel grid, field roles |
| `code-editor` | | | x | H | x | | x | x | | | x | | | | x | Editor, nested tabs |
| `observability` | | | x | x | x | x | x | | x | 1 | | 1 | x | | x | Live store, alert life cycle |
| `flowsheet` | x | | x | x | | x | x | | x | x | | x | | | | Time as columns, data quality |
| `data-grid` | x | | x | x | x | H | x | x | x | | x | | x | | | Fields as cells, ranges |
| `traces` | | | x | x | x | x | H | x | | x | | x | | x | x | Flame graph, numbers in trees |
| `trading-desk` | x | | H | x | x | x | | x | | x | | x | H | | x | Bursts, docking |
| `workflow` | x | | x | x | | | x | x | | | x | | x | x | x | Graph, controls under zoom |
| `design-canvas` | x | | x | x | | | x | x | | | x | | x | 1H | x | Free canvas, mixed values |
| `media-timeline` | | | x | x | | | x | H | | H | | x | x | x | x | Clock, trimming, locked headers |
| Pages that use it | 16 | 8 | 20 | 21 | 11 | 11 | 13 | 15 | 10 | 8 | 8 | 7 | 11 | 4 | 15 | |

Four pages have no capability only they prove: `sign-in`, `article`, `back-office`, `mail`. Section 3 says why they stay.

### 6.2 Inventory parts that no page named

A script compared the 202 component names in `complex-pages.md` 6.2 to 6.7 with the component lists in section 4. 55 were named nowhere. Most are small parts used on every page, but some had no owner. This table gives each a page that must use it.

| Parts | Page that must show them |
|---|---|
| `IconButton`, `Text`, `Heading`, `Tooltip`, `Menu`, `Label`, `ScrollArea`, `VisuallyHidden`, `Surface`, `TruncatedText`, `Spinner`, `Toolbar` | All app pages; first in `todo` |
| `Code`, `CopyButton`, `Kbd`, `Steps`, `SiteHeader` | `docs`; `Kbd` first in `settings` |
| `CommandPalette` (was only on `docs`), `ShortcutSheet`, `InlineCopy`, `Stepper`, `Meter`, `RadioGroup`, `CheckboxGroup`, `Disclosure`, `TextArea` | `settings` |
| `Progress` | `browse` (search running), `files` (uploads) |
| `AsyncBoundary`, `ErrorState`, `StatusDot` | `observability` |
| `BarChart`, `BarList`, `Heatmap`, `RetentionGrid`, `Funnel`, `Metric`, `MetricStrip`, `Delta`, `ChartFrame`, `ChartLegend`, `ChartTooltip` | `analytics`, as named panels |
| `AvatarStack` | `board` |
| `SplitButton` | `files` |
| `Toggle`, `ToggleGroup` | `mail`, format bar of the composer |
| `Menubar` | `code-editor` |
| `DatePicker` | `calendar` |
| `ButtonGroup`, `PropertyRow`, `MeasureOverlay`, `CanvasGrid` | `design-canvas` |
| `PageHeader`, `TitleToolbar` | Gone: parts of `AppShell` |
| `LogoCloud`, `FeatureGrid`, `Section` | **Dropped.** `pricing` was narrowed and nothing else needs them |

In the other direction the page lists named parts without an inventory row; section 9 settles them.

### 6.3 Needs of the real projects

Checked line by line against `consumers.md` section 8.

| Need | First page (wave) |
|---|---|
| Priority 1: app frame, sidebar rows, fields, menus, dialogs, palette, states | `todo`, `settings` (1). Bottom sheet: the sidebar on a phone is a `Drawer` (0) |
| Priority 1: resizable panes; dense table with inline sparkline; combobox with chips; toast; breadcrumbs; tabs | `mail`, `back-office`, `browse` (2) |
| Priority 2: message list, composer, Markdown, tiles, charts, heatmap | `agent-chat`, `team-chat`, `analytics` (3) |
| Priority 2: log view; tree; facts; timeline; meter | `observability`, `mail`, `back-office` (2), `settings` (1) |
| Priority 2: trace waterfall | `traces` (4) |
| Priority 2: stepper | `docs` (3) |
| Priority 3: date field; file drop; diff; emoji picker; image viewer; canvas | `todo` (1), `back-office` (2), `agent-chat`, `team-chat`, `design-canvas` (3) |
| Priority 3: flow graph; board; code editor | `workflow` (4), `board`, `code-editor` (5) |

Nothing is missing. Priorities 1 and 2 are complete after wave 3, except the trace waterfall.

---

## 7. Build order

The waves of `00-synthesis.md` stay. The first pages must prove both designs, each also on the ground of the other: a Mac-like page in Sy (`mail`) and a web dashboard in Cu (`observability`). Inside a wave the pages are in build order, easiest first where possible.

| Wave | Pages | Adds | Gate before going on | Pages so far | Coverage | Cost |
|---|---|---|---|---|---|---|
| 0 | `kit`, `compare`, `foundations` | `Button`, `Select`, `Dialog`, `AppShell` with `regions`, CI checks | Same slots, two anatomies in React, with overflow and phone panes | - | - | - |
| 1 | `sign-in`, `article`, `todo`, `settings` | Fields, prose, commands, menus, setting rows | G2 and G8 pass. If the pages look like recolours, fix the design model now | 4 | 17% | 7% |
| 2 | `browse`, `back-office`, `mail`, `observability` (Logs tab first), `torture` | Cards, facets, panes, virtual list, data grid, record page, dense mode, live store | Row counts equal within 1; 50,000 mails and 1M logs in budget; **`plain` renders all pages. Then freeze the design contract** | 8 | 43% | 23% |
| 3 | `docs`, `analytics`, `agent-chat`, `team-chat`, `design-canvas` | Transcript, streaming, charts, nested scheme, canvas engine | 0 px movement while streaming; 12 panels; 10,000 nodes. **Stop 1** | 13 | 57% | 44% |
| 4 | `traces`, `data-grid`, `workflow`, `trading-desk` | Time axis, linked selection, fields as cells, graph, docking | 16 field types without a pixel shift; burst test. **Stop 2** | 17 | 74% | 65% |
| 5 | `registration`, `files`, `board`, `calendar`, `code-editor`, `flowsheet`, `pricing`, `media-library`, `media-timeline`; `settings` roles; `analytics` explore | Breadth on finished parts. In this order unless a project needs one | - | 26 | 94% | 100% |

Coverage and cost are shares of our own weights, not a forecast of time. A page counts in full in the wave where it starts, also `settings` and `analytics`, whose second routes come in wave 5.

**One jump to know about:** the ladder climbs by at most one level per page, but the build order goes from level 4 (`settings`) to 6 and 7 in wave 2. That is on purpose, because the hard pages decide the contract. If wave 2 gets stuck on forms, build `registration` (5) first.

**Differences from `00-synthesis.md` section 5**

| Change | Reason |
|---|---|
| `observability` from wave 3 to 2, `analytics` from 2 to 3 | A dense log page tests the contract harder than cards with charts, and showed the row loss in 2.2. The first Sy user is that kind of app |
| `contacts` becomes `back-office` | Same grid, plus the record page and an action you can do once |
| `todo` from wave 5 to 1 | Smallest page with `AppShell`; in the first 15 in every test run |
| `browse` from wave 5 to 2 | It holds the simple blog index the owner asked for, and `observability` uses its `FacetList` |
| `docs` from wave 5 to 3 | Adds navigation tree and nested scheme for little cost |
| `team-chat` from "later or never" to wave 3 | Two of the four React consumers are team chats; it shares its hard part with `agent-chat` |
| `traces` is split from `observability` | Not extra scope: the trace view was already in that page, and is the first use of `core/time-axis` |
| `media-timeline` from wave 4 to the end | No consumer, highest cost, weakest score |
| `invoice`, `booking`, `payments`, `access admin`, `pivot` | Routes inside other pages, not pages |

- `pricing` is cheap and can move forward whenever a visible result is wanted.
- If wave 5 must shrink, cut in this order: `media-timeline`, `media-library`, `flowsheet`. No project uses them, and the owner did not ask for them.
- **First users:** the agent app (Cu) is served after wave 3, the observability console (Sy) after wave 4 with `traces`.

**Decide before the first field is built:** every field has `appearance="form" | "cell" | "chip"`. `board` and `data-grid` need it; adding it later means rewriting all fields in all designs.

**Prototype before the page is planned:**

| Risk | Page |
|---|---|
| DOM cells that scroll fast on both axes, 50 columns, frozen edges | `flowsheet`, `data-grid` |
| 80,000 labelled boxes on canvas with hit testing | `traces` |
| Docking with keyboard moves | `trading-desk` |
| List navigation from a text caret with Base UI | `mail`, `agent-chat` |
| Transcript that holds its place while heights change | `team-chat`, `agent-chat` |
| `AppShell` regions in React, with overflow and phone panes | wave 0 |

---

## 8. Left out

| Candidate | Why | Where its useful part went |
|---|---|---|
| Blog index, catalogue, search results | One page with other fields | `browse` |
| Changelog, status page | One component each | `docs`; `StatusGrid` in `observability` |
| Invoice, booking, checkout, configurator | Steps of one story | `registration`; month grid alone in `kit` |
| Contacts, payments, CRM | Same grid plus record page | `back-office` |
| Access admin | Belongs to an account's settings | `settings` route B |
| Support inbox, email triage | Layout or mode of an existing page | `team-chat`, `mail` |
| Process control room | Alerts, ranges and quiet colour are covered; what is left is a plant diagram | `observability`, `flowsheet`, G9 |
| Query workbench | Results grid is the new part | `data-grid` route `/query`, without the plan graph |
| Pivot explorer | Is how you build a dashboard panel | `analytics` route `/explore` |
| Whiteboard, image editor, curve editor | Same surface or lane | `design-canvas`, `media-timeline` |
| Notebook, debugger, git client, process monitor, HTTP proxy | Combinations of parts we have | Chunk staging in `code-editor` |
| **Reserve: spreadsheet formulas** | No project needs it; HyperFormula 4 is proprietary (VERIFIED in `creative-spatial.md`) | Ranges, fill, paste in `data-grid` |
| **Reserve: project planner** (Gantt) | Calculated dates are domain logic | Read-only roadmap in `board` |
| **Reserve: operations map** | The new part is a map engine | Snap heights in `media-library` |
| **Reserve: block document** | `consumers.md`: nobody needs a WYSIWYG editor | `CaretPopup` in `mail` and `agent-chat` |
| Magazine stories, 3D, synth panels, flight strips, terminal dashboards | Quality lies outside a component library | - |

*Reserve* means: build it when a project asks. The specifications stay in the survey files.

---

## 9. Changes to the component inventory

**One name each.** The surveys used clashing names. Use:

| Use | Instead of |
|---|---|
| `Transcript` | `MessageScroller`, `ChatHistory` |
| `EventTimeline` (dated list) / `TrackTimeline` (tracks and clips) | `Timeline`, used for three things |
| `CitationList` / `Sidebar` | `SourceList`, used for two things |
| `NodeGraph`, `GraphNode`, `Port`, `Edge` | `FlowCanvas`, `FlowNode`, `Diagram` |
| `DataGrid` with cell ranges | `CellGrid` |
| `BarCell` | `CellBar` |
| `AlertList` | `AlarmList` |
| `MatrixGrid` | `PermissionMatrix` |
| `FloatingPanel` | `OverlayToolbar`; base of `CanvasControls` |
| `Drawer` with snap heights | `SnapSheet` |

**New in `core`** (no CSS): `appearance` contract for fields, `transcript`, `caret-popup`, `linked-selection`, `lattice`, `cell-range`, `clipboard-table`, `time-axis`, `clock`, `graph`, `tint`, `alert-state`.

**New for all components**, besides the token list in `00-synthesis.md` section 2: `density="dense"` that fixes the row step, a folded page header, minimum popup width, `regions` as design data.

**Build these first, because several pages wait for them:** `AppShell` regions, `NumberCell`/`Money`/`LiveValue`, `Transcript` with `Message` and `PromptComposer`, `RecordPage`, `RangeIndicator`, `BarCell`, `FloatingPanel`, `EventTimeline`, `Highlight`, `ChangeReview`.

The remaining new parts are listed as "New" at each page. Rule in both directions: no component without a page, and no part named on a page without an inventory row. A CI check should compare exports, page lists and `kit`; the review found 55 breaks one way (6.2) and 25 the other.

**Named on old pages, but in no inventory list:**

| Name | Now |
|---|---|
| `ThreePane`, `EditorGroup` | `SplitView` (with `EditorTabs`) |
| `UndoToast`, `Notification` | `Toast` |
| `TerminalView` | `LogView` |
| `ToolBar` on the canvas | `ToolPalette` |
| `Minimap` | `CanvasMinimap`; none in the code editor |
| `NewRowsPill` | `JumpToLatest` |
| `LiveToggle` | `Toggle` |
| `SortMenu` | `Menu` |
| `InfoPanel` | `Inspector` |
| `AssigneePicker`, `LabelPicker` | `Combobox` with `appearance="chip"` |
| `LogRow`, `EventChip`, `EventPopover`, `MessageCard`, `ExportPanel` | Parts: `LogView.Row`, `CalendarGrid.Event`, `CalendarGrid.EventPopover`, `ThreadView.Message`, `Inspector.Export` |
| `Composer` (mail), `AttachmentStrip`, `SwipeActions`, `CalendarList`, `SearchPanel`, `ProblemsList` | Real components: add to the inventory |

---

## 10. Questions for the owner

1. **How far?** Stop 1 (13 pages), stop 2 (17) or all 26? Wave 5 is 35% of the cost, by our scores. Recommendation: decide after wave 2.
2. **`flowsheet` and `trading-desk`** (hospital, trading) fit none of your projects. They are here because they are the hardest dense screens. Keep them? Recommendation: yes to both, `flowsheet` late.
3. **`Enter` in the file browser.** Finder renames, the web opens. Because behaviour may not differ per design, we chose "opens". Accept this loss of Mac feel?

---

## 11. Limits

- The anatomy prototype was HTML and CSS with one page type. A three-pane app, overflow and phone navigation are not proven.
- We looked again at the survey images of Binance, Airtable and Logic Pro; row and track counts agree with the surveys. Other survey numbers were not repeated.
- No product behind a login was seen, by us or by the surveys. That includes the Cloudflare dashboard.
- Density targets come from measured references. Row counts were calculated for both frames; only the log page was drawn. Text counts are not proven for any page.
- `flowsheet` rests on images of the OpenMRS result list and on its style files. Nobody saw an image of its "over time" view.
- Mac app images show macOS 26 or 27. Take their density and structure, never their toolbars, capsules or floating bars.
- The review could not open Stripe, Binance and Kraken again (the browser stopped); it checked the survey's saved pictures of Stripe and Binance instead.
- Weights, costs and complexity are judgement; section 3 shows which pages depend on them.
- `00-synthesis.md` and owner decision 5 arrived while this file was written. The survey files were not re-read for every trace of glass.

**Sources.** Links to every interface are in the source lists of `ui-survey/content.md` 7, `mac-apps.md` 7, `productivity.md` 7, `ops-data.md` 9, and per page in `creative-spatial.md` 5. Checked by the curator: [Logic Pro](https://support.apple.com/guide/logicpro/what-is-logic-pro-for-mac-lgcpe9cc45dd/mac), [Binance spot](https://www.binance.com/en/trade/BTC_USDT?type=spot), [Airtable template](https://www.airtable.com/universe/expNULlrFct4YEIMC/mouse-colony-template?explore=true).

Checked again by the review on 2026-12-26, by measuring the page unless noted: [GitHub sign in](https://github.com/login), [Linear pricing](https://linear.app/pricing) (row 44 px), [Hacker News search](https://hn.algolia.com/?q=typography), [Wikipedia, Solar System](https://en.wikipedia.org/wiki/Solar_System) and [its size list](https://en.wikipedia.org/wiki/List_of_Solar_System_objects_by_size), [Airtable template](https://www.airtable.com/universe/expNULlrFct4YEIMC/mouse-colony-template?explore=true), [Hyperliquid](https://app.hyperliquid.xyz/trade), [AI Elements tool](https://elements.ai-sdk.dev/components/tool), [Grafana Kubernetes](https://play.grafana.org/d/efa86fd1d0c121a26444b636a3f509a8/kubernetes-compute-resources-cluster), [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/compatibility-flags/) (462 navigation links), [GitHub roles](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) (97 x 6, plus a second table of 8). Read: [Baymard](https://baymard.com/blog/checkout-flow-average-form-fields), [Stripe disputes](https://docs.stripe.com/disputes/responding), [ISA](https://www.isa.org/web/acom/article/the-high-performance-hmi), licence field of HyperFormula 4.0.0 on npm. Images: Logic Pro, Xcode, Finder (all in `mac-apps.md` 7).

---

## 12. Change log

**2026-12-26, adversarial review.** All 26 pages stay; no page was added or dropped.

| Found | Fixed |
|---|---|
| 9 of 15 columns of the coverage matrix marked the wrong first page | Matrix calculated from the build order; column meanings made strict |
| The simple blog index, which the owner asked for, came in the last wave | `browse` moved to wave 2. Stops are now 13 and 17 pages |
| `media-library` used a blurred bar over pictures in Cupertino | Solid. Only sidebar and menus may blur (owner decision 5) |
| `views` was a segmented control in one design and tabs in the other, which are different roles | One component, one role, two looks |
| Eight dense targets were below the real products; one could not fit on the screen | Raised or split; table in 4.1 |
| Checks such as "quiet", "no flicker", "sentences, not tokens" could not be tested | Given a threshold and a method, or marked as done by hand |
| 55 inventory parts had no page, 25 names on pages had no inventory row; the file said both were fine | 6.2 and section 9 |
| `Escape` had two extra meanings; `Alt+Left` is Back on Windows and Linux | Keys changed in `team-chat`, `agent-chat`, `calendar` |
| The shell sketch had been overtaken by code in `packages/ui` | 2.1 points to it and names what is missing there |
| Small errors: Wikipedia word count, Grafana count | Corrected |

Sources: 15 checked again, no wrong claim of weight found. Two live counts have moved a little since the survey.
