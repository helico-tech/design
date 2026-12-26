# Survey: content and transaction UIs (complexity 1-4)

Researched 2026-12-26. Takes `000-owner-decisions.md` as binding: one component library on Base UI, pages written once, rendered in every design.

Labels
- **[M]** measured by us: headless Chromium 161, 1440 x 900, light, logged out, on the live page. "Visible" means inside the first viewport unless a scroll position is given.
- **[V]** verified in the linked source, or seen in the linked official image.
- **[T]** tested in our own small prototype.
- **[A]** assumption or judgement.

Third-party screenshots are not in the repo; the URLs are in section 7.

---

## 1. Result

16 candidates. 7 pages remain, of which 2 are new and 1 replaces an existing page.

| # | Page | Level | Status against `complex-pages.md` | The one thing only this page proves |
|---|---|---|---|---|
| 1 | **Sign in** | 1 | Keep 04 | Browser-owned UI: autofill, password manager, passkey, one-time code |
| 2 | **Article** (short post and heavy reference entry) | 1-2 | Keep 01, add a second fixture | Styling content we do not control: long text, citations, floats, a table wider than the page |
| 3 | **Invoice** (screen and paper) | 2 | **New** | The second output medium: page breaks, tokens on paper |
| 4 | **Pricing** | 2 | Keep 03, narrow it | Display type, site navigation, and a table that changes shape on a phone |
| 5 | **Browse and search** | 3 | **Replaces 02 Blog index** | The result set is the page: facets, counts, highlighting, uneven cards, two views on one dataset |
| 6 | **Documentation** (guide, API reference, changelog) | 3 | Keep 05, add two routes | Three scroll areas that follow each other, and a dark island in a light page |
| 7 | **Registration and payment** | 4 | **New**, takes over wizard and checkout | A long form with memory: branches, repeats, live total, error summary, review, a foreign iframe |

Merged or skipped

| Candidate | Verdict | Where it goes |
|---|---|---|
| Blog index | merge | 5. Same card grid, without the facets |
| Search results | merge | 5. The list view of the same page |
| Product catalogue | merge | 5. The grid view of the same page |
| Changelog | merge | 6. `Prose` + `Timeline` rail |
| Checkout | merge | 7. The last two steps |
| Product configurator | merge | 7. The "options change the price" step |
| Profile | merge | 07 Contacts (card), 12 Analytics (heatmap) |
| Status page | merge | 13 Observability; `UptimeBar` and `Timeline` are parts, not a page |
| Discussion thread | merge | 09 Issue tracker, `ActivityFeed` with nesting |
| Long-form magazine | **skip** | Only its figure breakout moves to 2 |

**Which are near duplicates?** Three clusters:

1. *Card grid with filters:* blog index = catalogue = search results. The difference is a `view` prop and the fields shown.
2. *Prose with a side rail:* article = changelog entry = documentation guide = legal text. Only the API reference adds something (linked panes).
3. *Long form with a summary:* checkout = wizard = configurator = onboarding. Only the steps differ.

Sign in, invoice and pricing are in no cluster.

---

## 2. What the numbers say

### 2.1 Density in the first viewport [M]

| Page | Text items | Characters | Controls | Font sizes on page | Page height (screens) |
|---|---|---|---|---|---|
| GitHub sign in | 16 | 248 | 14 | 3 | 1.0 |
| Linear pricing | 51 | 688 | 14 | 9 | 7.2 |
| Algolia shop demo | 48 | 806 | 17 | 9 | 2.6 |
| GitHub profile | 103 | 835 | 47 | 7 | 1.6 |
| Cloudflare blog article | 45 | 1,021 | 49 | 11 | 10.9 |
| GitHub repository search | 143 | 1,428 | 66 | 6 | 2.1 |
| Apple developer docs | 89 | 1,581 | 60 | 12 | 8.9 |
| Hacker News search | 281 | 2,716 | 123 | 5 | 1.6 |
| Cloudflare plans | 167 | 2,869 | 62 | 9 | 7.8 |
| Wikipedia, Solar System | 209 | 2,969 | 108 | 24 | 49.8 |
| Stripe API reference | **519** | 3,377 | 53 | 7 | own scroll areas |
| Cloudflare docs | 204 | 3,796 | 176 | 12 | 95.8 |
| EUR-Lex regulation (scrolled) | 40 | **5,573** | 20 | 13 | 92.8 |

Characters are counted for every text item that touches the viewport, so a paragraph cut by the edge counts whole; syntax highlighting splits code into many items. The three Cloudflare pages were measured with their cookie banner open, which adds roughly 400 characters (docs: 3,796 with, 3,354 without).

"Simple" content pages are not low in density. The first real information load in the ladder is a documentation page, not a dashboard.

### 2.2 Reading type [M]

| Source | Size / line height | Column | Characters per line (median paragraph) |
|---|---|---|---|
| Apple developer docs | 17 / 25 | 820 | 92 |
| Linear changelog | 17 / 27.2 | 624 | 68 |
| Cloudflare docs | 16 / 28 | 648 | 72 |
| Cloudflare blog | 16 / 28 | 715 | 87 |
| Pudding essay | 16 / 28 | 630 | 72 |
| Wikipedia | 16 / 26 | 912 | 88 |
| arXiv HTML paper | 16 / 24 | 800 | 103 |
| Stripe API reference | 14 / 22 | 503 | 67 |
| GOV.UK | 19 / 25 | 722 | 66 |

Consequences:
- **Reading text is 16-17 px in both source worlds, while both use smaller text for controls.** Every design needs two ramps: `ui` and `reading`. One scale with a multiplier will not do: line height goes from about 1.3 to 1.5-1.75.
- `Prose` takes a `measure` in `ch`, not a pixel width. 60-75 is right for articles; reference pages accept up to about 90.

### 2.3 Row pitch [M]

| Thing | Pitch |
|---|---|
| Cloudflare docs side navigation | 33 px |
| Hacker News result (title + meta line) | 42 px, 20 in view |
| Linear plan matrix row | 44 px |
| Cloudflare docs table row | 46 px median |
| Cloudflare plans table row | 53 px median |
| Wikipedia data table row | 59 px median |
| GitHub uptime bar | 3 px bar, 5 px pitch, 34 px high, 90 per component |

---

## 3. The seven pages

### 3.1 Sign in (level 1)

- **Seen:** GitHub and Cloudflare sign in. Apple's was measured only.
- **Anatomy [V]:** mark, title, two fields, primary button, divider, provider buttons, passkey link, legal links. GitHub has 3 font sizes and 40 px fields [M]. Cloudflare puts three provider buttons in one row, then a full-width SSO button, with a reveal button in the password field. Our bot-like browser was refused there, which showed a useful state: error text between checkbox and a disabled button.
- **Real `autocomplete` values [M]:** GitHub `username` + `current-password`; Cloudflare `email` + `current-password`.
- **What it proves:** every pixel state that the browser owns. Autofill colours, the password manager icon on top of our suffix button, a paste over six one-time-code cells, `:user-invalid`, focus on load.
- **Between designs:** Cupertino is a panel with small controls, the Cloudflare-like design a card. Same markup, so it is the cheapest test of "one page, two designs".
- **Components:** `Form`, `Field`, `TextField`, `PasswordField`, `OtpField`, `Checkbox`, `Button`, `Banner`, `Separator` with a label, `Link`.
- **Missing:** `StrengthMeter` and `StepTransition` (named on page 04, absent from inventory section 6), `ProviderButton` (fixed third-party colours that a theme may not change).

### 3.2 Article (level 1, heavy fixture level 2)

- **Seen:** Cloudflare blog article at 1440 and 390 px, Wikipedia in English and Arabic, EUR-Lex, arXiv, two Pudding essays.
- **Two fixtures, one page:** `?doc=post` (2,500 words, page 01 as specified) and `?doc=reference`.
- **Why the second one [M, Wikipedia Solar System]:** 49.8 screens, 14,321 DOM nodes, 414 citation marks to 342 references, 37 headings in the first two sublevels, an information box of about 345 px with text wrapped around it, a contents list with disclosure. The sister page *List of Solar System objects by size* has 7 sortable tables; the first has **15 columns and is 1,701 px wide in a 912 px column**, with merged header cells, `±` values and citations inside the cells. The page itself scrolls sideways at 1440 px: exactly what we must prevent.
- **Interactions:** link preview on hover (320 x 390 px card on Wikipedia [M]) and on focus, citation to note and back, sort a prose table, reader settings for text size, width and colour (Wikipedia shows them as a permanent panel [V]).
- **What it proves:** `Prose` with raw semantic elements. Every other page uses our components; here the design must dress plain `h2`, `ul`, `table`, `sup`, `figure`.
- **RTL:** the Arabic page mirrors contents list, information box and tabs, and mixes Latin terms in the line [V].
- **Must be in the fixture:** float next to a heading, list and table; two footnotes in a row; a 60-character word; one formula as MathML; a breakout figure wider than the text.
- **Components:** `Prose`, `TableOfContents`, `CodeBlock`, `Callout`, `Table`, `PreviewCard`, `Avatar`, `Pager`.
- **Missing:** `Figure` with caption and breakout, `Citation` and `Footnotes`, `InfoBox` (`KeyValueList` with a picture and group heads), sortable `Table` (today only `DataGrid` sorts; an article needs a native `<table>`), `ReaderSettings`, `SkipLink`. `Blockquote`, `Byline`, `ShareMenu`, `ReadingProgress` are named on page 01 but not in the inventory.

### 3.3 Invoice, on screen and on paper (level 2)

- **Seen:** Stripe hosted invoice (official image), our own four-page A4 prototype, print output of three live sites.
- **Anatomy [V, Stripe image]:** large amount, due date, To/From/Memo facts, link to details, payment method tiles, joined card fields, pay button. Our page adds the document: parties, line table, tax lines, totals, notes. Stripe's PDF is A4 or Letter depending on locale [V].
- **Density [T]:** at 13 px with two-line rows, 18 mm margins and A4, 19 rows fit on page 1 and 20 on a full page.
- **Interactions:** print, download, expand lines, copy number, currency and locale switch. Few on purpose.
- **What it proves:** page 01 names print as a state, but none of the 15 pages has a table over several sheets. Findings from the prototype, Chromium [T]:

| Test | Result |
|---|---|
| Table head on every page | Repeats by itself, also with `position: sticky` on the cells |
| `break-inside: avoid` on rows | No row was cut |
| Dark mode from the **system** | Printed light |
| Dark mode **forced by the app** (`color-scheme: dark` on the root) | **Printed as white text on black** |
| Page numbers with `@page` margin boxes | Chrome 131+, **not Safari, not Firefox** [V, MDN data]. `@page size` works in Safari from 18.2 [V] |

- So every design needs a print layer: `color-scheme: light` in `@media print`, no shadows, materials or blur, black hairlines, and no sticky, fixed or clipped scroll areas.
- A real failure [T]: Cloudflare's plans page printed with the consent banner open gave 5 pages, of which the three we looked at held only the banner, repeated on each page. Fixed overlays must be hidden in print. That belongs in the library, not in each page.
- Two mistakes in Stripe's own official image are a good check list [V]: the amount says $107.42 but the button says $123.00, and the button text is pale on green.
- **Components:** `Table`, `KeyValueList`, `Badge`, `Button`, `CopyButton`, `Banner`.
- **Missing:** `Money` (currency, minor units, tabular figures, negative, decimal alignment), `Totals`, `PrintLayout` (page size, repeated head, `hideInPrint`, `keepTogether`), `Table.Footer` with column spans.

### 3.4 Pricing (level 2)

- **Seen:** Cloudflare plans, Linear pricing at 1440 and 390 px, Apple Mac compare.
- **Anatomy [V]:** Cloudflare: 56 px heading, product switch, 4 plan cards with the price, `/mo billed annually, or $25/mo billed monthly` wrapping to two lines, then add-ons and 94 table rows. Linear: 4 plans, matrix in groups, second sticky bar with plan names below the site header.
- **The key pattern [V]:** at 390 px Linear does not scroll the matrix sideways. It shows **one plan at a time and turns the sticky header into a plan selector**. Apple uses three selects with 66 choices each [M] as sticky column heads at full width.
- **What it proves:** display type next to 13 px text, `NavigationMenu`, two stacked sticky bars, a table that becomes a different control on a phone, and a primary action that stays primary in both designs.
- **Narrow it:** drop `LogoCloud` and the free feature sections. They are illustration, not components.
- **Between designs:** macOS has no native marketing page. Cupertino must then follow Apple's web pages, or say it covers apps only. Decide this once, see 5.1.
- **Missing:** `NavigationMenu` (Base UI has it; named on page 03 but not in the inventory), `ConsentBanner` (seen on 7 of the captured pages; non-modal, blocks nothing, keeps focus order), sticky offset stack so several sticky bars know each other's height.

### 3.5 Browse and search (level 3)

- **Seen:** Algolia shop demo, Hacker News search, GitHub repository search, Cloudflare blog index, GitHub and Linear changelog lists.
- **Anatomy [V]:** query, result count with time (`1,468 results (0.007 seconds)`), sort, page size, facet sidebar with counts, results, paging. GitHub adds a scope list (code 742k, issues, ...) above the facets.
- **Density:** list view 42 px per result, 20 in view [M]. Grid view 4 columns with 247 px pitch and **titles of 1, 2 and 4 lines side by side** [V, Algolia].
- **Data:** 5,000 items, 8 facets, one facet with 300 values and its own search, 20 results per page.
- **Interactions:** type and see results replace without a jump, toggle a facet, remove a filter, switch grid and list, back button restores query, filters and scroll position.
- **What it proves:** one dataset in two presentations; controls that change while they are used (facet counts); matched text marked in titles, urls and highlighted at word level without breaking truncation; loading that keeps old results; card grids that align through subgrid.
- **Why not covered by 07 Contacts or 13 Observability:** those have equal rows. Here content height is unknown and pictures load late.
- **Components:** `SearchField`, `FacetList`, `FilterChips`, `Card`, `Image`, `Badge`, `Pagination`, `Select`, `SegmentedControl`, `Skeleton`, `EmptyState`, `Money`.
- **Missing:** `Highlight` (ranges in, `<mark>` out), `ResultCount` (live region), `ActiveFilters` with "clear all", `FacetList` with range slider, search in values and "show more", `Rating` (read only), `MediaCard`.

### 3.6 Documentation (level 3)

- **Seen:** Cloudflare docs, Stripe API reference, GOV.UK, and the Cloudflare, Linear and GitHub changelogs. Apple and MDN docs were measured only.
- **Three routes, one shell:** guide (page 05 as specified), **API reference**, **changelog**.
- **API reference [M, Stripe]:** navigation 280 px with 5,168 px of content, main area of 1,160 px, plus code panels of 501 px that scroll inside it. 519 text items in view, the densest page in this survey. Text 14/22, code 12 px. Parameters are separated by hairlines, not by a table. Language selector, line numbers, copy and a dark request panel above a light response panel.
- **Guide [M, Cloudflare]:** 465 navigation links at 33 px, filter field above the tree, 449 table rows and 41 code blocks in one page of 96 screens. This is a good performance fixture.
- **Changelog [V, Linear and Cloudflare]:** a date rail with a line at the left that stays while the entry scrolls, filter tabs, and code tabs inside an entry.
- **Interactions:** palette search, scroll position follows into contents list and code panel, deep links to a parameter, expand nested object, switch language everywhere at once and remember it.
- **What it proves:** linked panes with an own scroll each; a **nested colour scheme** (dark panel in a light page), which breaks every theme that sets dark mode on the root only; status tags on a heading ("Deprecated").
- **Components:** `NavTree`, `TableOfContents`, `CodeBlock`, `CodeTabs`, `PropsTable`, `Callout`, `CommandPalette`, `Breadcrumbs`, `Pager`, `JsonTree`, `Tag`, `CopyButton`.
- **Missing:** `ParameterList` (nested, expandable), `Timeline` with a sticky date rail, `Scheme` (`<Scheme value="dark">` scope), `VersionSelect` and `Feedback` (named on page 05, not in the inventory), a shared value for all `CodeTabs`, `Heading` with badge and copy-link slot.

### 3.7 Registration and payment (level 4)

One story: register a team for a conference. Attendees, ticket options, conditional questions, a document upload, address, payment, review, confirmation. The confirmation links to the invoice of 3.3. This keeps wizard, configurator and checkout in one page with real reasons for each part.

- **Seen:** Stripe Checkout (2 official images), Stripe Appearance API image, Apple Store configurator, GOV.UK check answers, task list and error summary.
- **Size [V, Baymard, published June 2024]:** an average checkout has 5.1 steps and 11.3 form fields, while 8 would do. Our flow goes past this on purpose [A]: 7 steps, about 45 fields, up to 20 attendees, 3 branches.
- **Anatomy**
  - Checkout [V]: summary at one side, form at the other; wallet buttons in fixed brand colours; **joined fields** (name, country and street share one box with hairlines between them); payment methods as a radio list whose choice expands; shipping options as radio rows with a date.
  - Configurator [V, Apple]: sticky picture left, options right, 15 radio cards on the page of 83-280 px high [M], price in a sticky bar (that it updates is [A]), later options greyed until an earlier one is chosen.
  - Review [V, GOV.UK]: facts in rows of label, value and "Change". The task list shows the steps with "Completed" and "Incomplete".
- **Error handling [V, GOV.UK]:** a summary box at the top with the heading "There is a problem", a link to each wrong field, focus moved to the box, the same words at the field, and "Error:" in front of the page title.
- **Interactions:** back without loss, change one answer from the review and return there, add, copy and remove an attendee, save and resume, live total that is announced politely, double-click on Pay does nothing twice, server refuses a card after 3 seconds.
- **What it proves**
  1. Forms of real size: conditional parts, arrays, validation over several steps, one error summary.
  2. **A design must be readable as data.** Payment fields come from a third party, in a frame [A: common knowledge, not found in the Stripe pages we read], with its own theming. Stripe's Appearance API takes `colorPrimary`, `colorBackground`, `colorText`, `fontFamily`, `borderRadius` and so on, and **the main colour variables accept neither `var()` nor `rgba()`** [V]. So `light-dark()` tokens must be resolved to plain colours in JavaScript, again after each scheme change. Canvas code needs the same function, so write it once in `core`.
  3. Pictures of the same control in a joined group: border radius only at the outer corners, focus ring above the neighbour, one field in error.
- **Fixture:** no real provider. An own iframe on another origin that accepts the same theme object.
- **Components:** `Form`, `Field`, `Fieldset`, `Wizard`, `FieldArray`, `RadioCards`, `Combobox`, `Select`, `DateField`, `FileDrop`, `NumberField`, `Checkbox`, `Accordion`, `Banner`, `Dialog`, `KeyValueList`.
- **Missing:** `ErrorSummary`, `FieldGroup` (joined fields), `InputGroup`, `MaskedField` (card, expiry, IBAN; caret stays right), `AddressFields` (fields depend on the country), `PhoneField` (named on page 07, not in the inventory), `OrderSummary` (collapses to a bar on a phone), `QuantityStepper`, `ReviewList` (`KeyValueList` with an action per row), `TaskList`, `RadioList` with expanding content, `ThemeBridge` (`useResolvedTokens()`), `Money`, `Totals`.
- **Fits the owner's own projects?** None of the surveyed projects sells anything. The value is the form machinery, which import, onboarding and settings flows need [A].

---

## 4. Merged and skipped: reasons

| Candidate | Seen | Reason |
|---|---|---|
| **Changelog** | GitHub, Linear, Cloudflare | `Prose`, tags and filter tabs. Only the sticky date rail is new: one component |
| **Status page** | GitHub Status and its incident history | 11 components x 90 bars = 990 small targets [M] is a nice test, but of one component. Use one tab stop per bar and arrow keys. The bars differ by colour only [V], which our own rule forbids: the tooltip and the text "99.67 % uptime" must carry it. The incident history is the same `Timeline` as the changelog |
| **Profile** | GitHub | Avatar, facts, tabs, cards and a year heatmap: all exist in Contacts and Analytics |
| **Discussion** | GitHub Discussions, Hacker News | Nesting with collapse is new, but needs one prop on the activity feed of page 09. Hacker News lines are 143 characters wide [M]: what happens without a measure |
| **Magazine, scroll-told stories** | Two Pudding essays (Quanta measured only) | The quality comes from one-off drawing: up to 198 px letters [M], hand-written axis labels, own fonts. A design system that forbids one-off styling (rule 6.10) cannot and should not make it. Two designs would give two poor copies |
| **Legal text** | EUR-Lex | 93 screens and 459 long paragraphs, but the parts are those of the article. Take its numbered recitals as a list fixture |
| **Product detail** | Apple Store | A gallery with dots and arrows is the only new part. No project needs a carousel [A]. Leave it out until one does |

---

## 5. Lessons for the library

1. **Content pages are the hard case for Cupertino, not dashboards.** macOS has windows, lists and forms, but no website. Decision proposed [A]: articles, pricing, documentation and browse use one `SiteShell` with document scroll in both designs. Cupertino then takes Apple's web type (17 px reading text), glass header and controls. No fake window around a website. This differs from page 01 in `complex-pages.md`, which gives each design its own layout; that is no longer possible, because pages are written once.
2. **Pages written once means layout lives in components.** The current text "Cu: three columns, Cf: table with filter bar" (07) and "each page is written twice" conflicts with owner decision 4. Differences must move into `SiteShell`, `Wizard`, `OrderSummary` and so on, through design defaults.
3. **Two type ramps** per design, `ui` and `reading`.
4. **Four media, not two:** light, dark, print, and a nested scheme. Test each token file on all of them.
5. **Tokens must be readable in JavaScript** as resolved plain colours. Two users already: canvas and embedded frames.
6. **Raw HTML must look right.** `Prose` styles elements, not only components, and must not leak into components placed inside it.
7. **Several sticky things exist on one page** (site header, plan names, contents list, price bar). Give the shell one variable with the current offset, `--sticky-offset`, that also feeds `scroll-margin-top`.
8. **On a phone, change the control instead of shrinking the table:** plan selector instead of sideways scroll, summary bar instead of a side column.
9. **Third-party brand colours are data.** Provider and wallet buttons keep their own colours in every design; only size, radius and focus ring follow the theme.
10. **Fixed overlays disappear in print**, by default, in the library.
11. The inventory in section 6 of `complex-pages.md` does not list several parts its own pages name: `NavigationMenu`, `VersionSelect`, `Feedback`, `StrengthMeter`, `StepTransition`, `PhoneField`, `Footnote`, `Figure`, `Blockquote`, `Byline`, `ShareMenu`, `ReadingProgress`, `MediaCard`. The "no component without a page" check needs the reverse too.

### New components, in order of use

| Component | Pages | Notes |
|---|---|---|
| `Money` | 3, 4, 5, 7 | `Intl.NumberFormat`; integer minor units in; stable width |
| `ErrorSummary` | 1, 7 | Reads errors from `Form`; moves focus |
| `FieldGroup`, `InputGroup` | 1, 7 | Joined borders, focus above the neighbour |
| `Timeline` | 6, status, activity | Sticky date rail |
| `Highlight` | 5, 6, palette | Works with truncation |
| `Scheme` | 6, code in 2 | Nested colour scheme |
| `useResolvedTokens` | 7, canvas | In `core` |
| `PrintLayout` + print layer | 2, 3 | Per design |
| `NavigationMenu` | 4, 6 | Base UI part exists |
| `Totals`, `OrderSummary`, `QuantityStepper`, `ReviewList`, `TaskList` | 3, 7 | |
| `Figure`, `Citation`, `Footnotes`, `InfoBox`, sortable `Table` | 2 | |
| `ParameterList` | 6 | |
| `ActiveFilters`, `ResultCount` | 5, 07 | |
| `MaskedField`, `AddressFields`, `PhoneField` | 7, 07 | |
| `UptimeBar` | 13 | One tab stop, text beside colour |
| `ConsentBanner` | 4 | Non-modal |

Base UI 1.10.0 covers `navigation-menu`, `preview-card`, `otp-field`, `password-field`, `number-field`, `fieldset`, `form` [V, package exports]. All others in this table are our own work.

### Suggested build order in this domain [A]

Sign in, article (short), invoice, documentation, registration, browse, pricing. Registration comes before pricing because it settles the form model; pricing adds the least that other pages reuse.

---

## 6. Not checked

- Pages behind a login, real payment pages and Stripe's live demo. Checkout is judged from official images only.
- Whether Stripe's frame can follow a scheme change without a reload.
- A real invoice PDF from a provider. Row density comes from our own prototype.
- Printing in Safari. Playwright can only write PDFs in Chromium.
- Touch, VoiceOver, and real autofill or password manager behaviour.
- Dark mode of the measured sites. All measurements are in light mode, except sites that are always dark (Linear, GitHub changelog).
- Bing, Google and Amazon. DuckDuckGo blocked the headless browser, so web search was judged from GitHub and Hacker News search.
- Booking and seat selection were not surveyed; the calendar page probably covers most of it [A].
- The live sites change. Numbers are from 2026-12-26.

---

## 7. Sources

**Live pages, measured and viewed**
- Articles: <https://blog.cloudflare.com/how-we-built-pingora-the-proxy-that-connects-cloudflare-to-the-internet/>, <https://en.wikipedia.org/wiki/Solar_System>, <https://en.wikipedia.org/wiki/List_of_Solar_System_objects_by_size>, <https://ar.wikipedia.org/wiki/المجموعة_الشمسية>, <https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng>, <https://arxiv.org/html/1706.03762v7>, <https://pudding.cool/2017/03/film-dialogue/>, <https://pudding.cool/2025/04/birthday-effect/>
- Lists and search: <https://blog.cloudflare.com/>, <https://hn.algolia.com/?q=typography>, <https://github.com/search?q=data+grid&type=repositories>, <https://instantsearchjs.netlify.app/examples/js/e-commerce/>
- Documentation and changelog: <https://developers.cloudflare.com/workers/configuration/compatibility-flags/>, <https://docs.stripe.com/api/charges/create>, <https://developers.cloudflare.com/changelog/>, <https://linear.app/changelog>, <https://github.blog/changelog/>
- Pricing and shop: <https://www.cloudflare.com/plans/>, <https://linear.app/pricing>, <https://www.apple.com/mac/compare/>, <https://www.apple.com/shop/buy-mac/macbook-pro>
- Sign in: <https://github.com/login>, <https://dash.cloudflare.com/login>
- Forms: <https://design-system.service.gov.uk/patterns/check-answers/>, <https://design-system.service.gov.uk/components/error-summary/>, <https://design-system.service.gov.uk/components/task-list/>
- Status, profile, discussion: <https://www.githubstatus.com/>, <https://www.githubstatus.com/history>, <https://github.com/torvalds>, <https://github.com/withastro/roadmap/discussions/769>, <https://news.ycombinator.com/item?id=39745700>

**Measured, not viewed:** <https://developer.apple.com/documentation/swiftui/button>, <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/grid-template-columns>, <https://www.quantamagazine.org/>, <https://account.apple.com/sign-in>, <https://www.cloudflarestatus.com/>, <https://design-system.service.gov.uk/patterns/question-pages/>

**Official images, viewed**
- Hosted checkout: <https://b.stripecdn.com/docs-statics-srv/assets/checkout-hosted-hover.6ee5a154986ffc216c034a47b7b0d65e.png>
- Checkout parts: <https://b.stripecdn.com/docs-statics-srv/assets/checkout-ui-breakdown.c80c7d5de0ab96ef9ad7e3d6f160f237.png>
- Hosted invoice: <https://b.stripecdn.com/docs-statics-srv/assets/hosted-invoice-page.3f79f6d4ded5d51047ae2b16270c2c42.png>
- Payment theming: <https://b.stripecdn.com/docs-statics-srv/assets/exampleVariables@2x.8c50d1561d5d4fbb1ac0187983ab33c0.png>

**Documents**
- Stripe Appearance API: <https://docs.stripe.com/elements/appearance-api>
- Stripe invoice page size: <https://docs.stripe.com/invoicing/customize>
- Baymard, checkout fields, 26 June 2024: <https://baymard.com/blog/checkout-flow-average-form-fields>
- `@page` support: <https://github.com/mdn/browser-compat-data/blob/main/css/at-rules/page.json>
- Base UI exports: <https://registry.npmjs.org/@base-ui/react/latest>
