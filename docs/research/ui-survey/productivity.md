# Survey: productivity and SaaS UIs

Researched 2026-12-26. `000-owner-decisions.md` is binding: one component library on Base UI, pages written once, rendered in every design.

Labels
- **[M]** VERIFIED by measuring the live page: headless Chrome, 1440 x 900, light, logged out. CSS pixels.
- **[I]** VERIFIED in an official image. Sizes in the image are only turned into CSS pixels where the scale is known; if not, it says so.
- **[V]** VERIFIED in the linked text source.
- **[A]** ASSUMED, or our judgement.

No accounts were used and no third-party images are in the repo. Links are in section 7.

---

## 1. Result

17 candidates: 8 include, 7 merge, 2 skip. Order is build value, not complexity.

| Rank | Page | Complexity | What only this page proves |
|---|---|---|---|
| 1 | **Agent chat with artifact panel** | 8 | Content that grows while you read it: streaming, anchoring, tool states, approval, generated UI in our own components |
| 2 | **Database grid** | 9 | Every form control also has to exist as a cell: display, focused, editing, invalid. Linked records, grouping, footers |
| 3 | **Access admin**: members, role matrix, audit log | 6 | A dense matrix of inherited three-state values, sticky on both axes, saved as one reviewed change |
| 4 | **Payments back office** | 6 | The record page: facts, money, timeline, related tables; an action you cannot undo, with a deadline |
| 5 | **Team chat** | 7 | History that loads in both directions with rows of unknown height, and a second conversation beside it |
| 6 | **Booking page** | 3 | A date grid and time slots alone, in the smallest useful page; three panes that become steps on a phone |
| 7 | **Workflow builder** | 9 | Design components inside a zoomed canvas, with edges, ports, and popups that must not scale |
| 8 | **Block document** | 9 | Menus anchored to a text caret, block handles, and components living inside an editable text |

**Where to cut.** Ranks 1-4 are the strong set. 5 is justified by real use: two consumers are team chats (`consumers.md`). 6 is cheap. **7 and 8 are expensive; build them last.** `consumers.md` lists the flow graph at priority 3 and says nobody needs a WYSIWYG editor, so 8 is the first to drop.

| Candidate | Verdict | Goes to |
|---|---|---|
| Issue tracker (Linear, Plane) | merge | 09, with the additions in 4.1 |
| Roadmap timeline (Linear, Plane) | merge | 09 as a view. Time axis shared with the media timeline in `mac-apps.md` |
| CRM (Attio) | merge | Table to 2, board to 09, record page to 4 |
| Support inbox (Intercom) | merge | 5: its details pane gives the five-region layout |
| Email triage (Superhuman) | merge | 11: split inbox tabs and one-key triage |
| Deploy dashboard (Vercel) | merge | 13: live build, facets, log rows |
| Multi-view list (Slack Lists, Notion database) | merge | 2 |
| Checkout (Stripe) | skip here | Covered by "Registration and payment" in `content.md` |
| Notification or triage inbox (Linear) | skip | A two-line list with a detail pane. 11 already proves it harder |

**Overlap to settle.** `mac-apps.md` proposes a spreadsheet. It and rank 2 need the same grid engine. Build **one** page: the database grid, plus range selection, fill and freeze from the spreadsheet. Leave formulas out **[A]**.

---

## 2. What we looked at

| Product | Image or live page | Density |
|---|---|---|
| Airtable | Live public base [M] | Row 32, text 13. 23 rows x 8 columns next to a 396 px chart panel. 2,654 DOM nodes |
| Grist | Live public CRM template [M] | Row 23, text 13. About 25 rows. Table, record card and related table linked in one page |
| Notion | Live public page [M], help images [I] | Body 16/24. One-line table row 37, header 34, cell text 14. 11 property types across |
| Attio | Marketing page with real DOM [M] | Table row 36, text 14/20. Property label 12/16. Record page: 8 tabs with counts |
| Linear | Marketing page with real DOM [M], docs images [I] | Sidebar row 28, text 13/16, section label 12 |
| Zulip (public, open source; stands in for Slack) | Live public channel [M] | Sidebar row 27.4. Message rows 72 to 394 high; 150 messages are 27,753 px. 6 rows visible |
| Slack | Help images [I] | Wireframes only. Anatomy yes, sizes no |
| AI Elements, shadcn/ui | Live demos [M] | Tool row 48, text 14. Input box 134 high. Transcript is `role="log"` |
| Vercel | Docs images [I] | Log row 30.9, 17 rows, if the 2932 px image is 2x **[A]** |
| Stripe | Homepage graphic [I], docs text [V] | Table drawn at row pitch of about 32. A marketing drawing, not the product |
| WorkOS | Docs image, 1439 px wide [I] | Audit row 61, two lines. Only 6 rows filled |
| GitHub | Docs table [M] | Role matrix of 97 rows x 6 roles, about 580 cells. Sticky header |
| Grist access rules | Help image [I] | Rule tables: columns, condition, permission toggles, memo |
| n8n | Live template preview [M] | 14 nodes fit in a 772 x 520 frame, with labels then unreadable |
| Cal.com | Live booking page [M] | Day cell 59 x 59, slot 239 x 38 with a pitch of 46, text 14. 30 slots |
| Intercom | Product image [I] | Five regions side by side. Scale unknown |
| Plane | Product image [I] | 4 columns, 15 whole cards, 6 to 10 properties per card. Scale unknown |
| Superhuman | Product image [I] | One-line rows, four split tabs with counts. Scale unknown |

Three observations:

1. **Row heights form three groups:** 23-24 (Grist, logs), 27-32 (sidebars, Airtable, Vercel), 36-40 (Attio, Notion). `density` needs three real steps, and a design picks the default. Row height must be a token that the virtualiser can read, never a number in a page.
2. **The market is weak on grid accessibility.** The Airtable and Grist pages contain no element with `role="grid"`, `row` or `gridcell` in their default state [M]. Grist has a switch for "screen reader improvements" (`Shift+F4`) [V]. Our `DataGrid` should not copy that: semantics on by default.
3. **Airtable draws frozen columns as a second pane** [M]: 49 `.dataRow` elements for 23 records. Our plan (sticky cells in one CSS grid row) keeps one row per record, which is easier for hover, selection and screen readers. Test it early with 50 columns **[A]**.

---

## 3. The pages to include

Common rules (URL parameters, state matrix, keys, budgets) from `complex-pages.md` section 4 apply. Sizes of test data are proposals **[A]**.

### 3.1 Agent chat with artifact panel (8)

**Real:** AI Elements chatbot, IDE and tool demos; shadcn/ui Message Scroller, Trace and Questionnaire; Linear's Workbench.

**Anatomy.** Sidebar with sessions and their state, some nested | transcript with composer | resizable artifact panel (document, table, chart, code, form) with versions.

**Interactions**
- Streaming with a scroll contract. shadcn/ui states it well [V]: never move the reader against their intent. A new turn is placed near the top with a slice of the old one above it. The view follows only while the reader is at the live edge. Scrolling, selecting text or using the keyboard releases it.
- Tool call states seen in the demo [M]: pending, awaiting approval, responded, running, completed, error. Plus denied and cancelled **[A]**.
- Approve or reject in place. Focus must not jump there while someone types.
- Stop, retry, edit an earlier message, branch, queue the next message, attach files, choose a model.
- Artifact opens from the transcript, can be edited, and has versions.

**Test data.** 400 turns; one answer of 6,000 words at 80 tokens/s; 60 tool calls, one with 2 MB of output; half-finished Markdown (open code fence, half a table).

**Reviewer checks.** No jump when a code block closes or an image loads. Selected text survives streaming. The screen reader hears finished sentences, not tokens. Highlighting does not re-run over the whole message per token. A generated panel has no style of its own, so changing the design changes it too.

**Two designs.** Cupertino can use bubbles for the user and plain text for the agent; Cloudflare-like can use a full-width log with bordered tool rows. Same parts, different internal layout. This is a good test of the owner rule that a design may change layout but not props.

**Components.** `AppShell`, `Sidebar`, `SplitView`, `CodeBlock`, `DiffView`, `Prose`, `DataGrid`, `TimeSeriesChart`, `JsonTree`, `Tabs`, `Menu`, `Banner`.
**Missing.** `MessageScroller`, `Message`, `StreamingMarkdown`, `PromptComposer`, `AttachmentChip`, `ToolCall`, `ActivityTrace`, `ApprovalRequest`, `QuestionForm`, `SourceList`, `InlineCitation`, `ArtifactPanel`, `VersionPicker`, `ModelPicker`, `UsageMeter`, `JumpToLatest`, `ShimmerText`.

**Build note.** shadcn/ui now ships Message Scroller, Message, Trace, Questionnaire and more **in a Base UI version** [V], and AI Elements says it is deprecated in favour of it [V]. The headless part is `@shadcn/react` 0.3.1, MIT [V, npm]. It is 0.x, so read it as a specification and borrow tests; do not make it a dependency yet **[A]**. It leaves virtualisation to the app and uses `content-visibility` [V].

### 3.2 Database grid (9)

**Real:** Airtable, Grist, Notion database, Attio table.

**Anatomy.** Tables and saved views at the left | view bar (hide fields, filter, group, sort, row height, search) | grid with frozen first column, typed headers, summary footer | record panel. Grist adds linked panels: choosing a company changes the card and the related table [M]; checked by selecting a second row.

**Interactions**
- Cell states: idle, active, editing, invalid, saving, read-only, computed. Double-click or typing starts editing, `Enter` and `Tab` commit and move, `Escape` restores.
- Range selection, copy and paste of TSV with a preview when it is larger than the grid, fill down (`Cmd+D` in Grist [V]), undo of a paste as one step.
- Change of field type with a report of values that will not convert.
- Group by up to three fields with collapse and subtotals; drag a record to another group changes its value.
- Open a record; previous and next arrows stay in view order (seen in Airtable [M]).

**Test data.** 50,000 records, 60 fields of 16 types, 3 group levels, 2 linked tables, 8 simulated editors.

**Reviewer checks.** The editor covers the cell exactly, in every design, with no shift of a pixel in the text. Popup editors at the last column stay in view. Focus and an open editor survive scrolling the row away. Coloured tags pass contrast in light and dark for any colour the user picks.

**Two designs.** The hard part: an input in Cupertino has its own bezel and focus ring, which do not fit a 24 px cell. So every field component needs a real `appearance="cell"`, complete in each design. Page 07 with light editing will not force this.

**Components.** `DataGrid`, `ColumnPicker`, `FilterBuilder`, `SavedViews`, `Combobox`, `DateField`, `NumberField`, `Checkbox`, `Tag`, `AvatarStack`, `SidePanel`, `ContextMenu`, `BulkActionBar`.
**Missing.** `CellEditor` contract and `appearance="cell"` for all fields, `CellRange` with fill handle, `RowGroupHeader`, `SummaryRow`, `FieldTypeMenu`, `RelationField` with `RecordChip`, `RecordForm`, `RatingField`, `AttachmentCell`, `PastePreview`, `ViewSwitcher`, `SortBuilder`, `CellPresence`.

### 3.3 Access admin: members, role matrix, audit log (6)

**Real:** GitHub repository roles, Stripe user roles, Grist access rules, WorkOS audit logs, GitHub and Cloudflare audit log docs.

**Why the matrix.** GitHub documents 97 actions for 6 roles [M]. Stripe has 28 roles, each described as lists of "can" and "can't" [V], which cannot be compared side by side. A good matrix solves a real problem and is hard to draw.

**Anatomy.** Tabs: Members | Roles | Audit log. Roles: permission groups as collapsible rows, roles as columns, both headers sticky; a panel explains the value of one cell. Audit log: query bar, table, event detail with before and after.

**Interactions**
- Cell value: allowed, denied, inherited from X, not available on this plan, locked by policy. Group row shows a mixed state.
- Arrow keys move over cells, `Space` changes, header toggles a column.
- Nothing is saved until "Review 7 changes" lists each one with the number of people affected. Leaving asks.
- "View as" a person or role. Grist has this [I].
- Guards: the last owner cannot be removed; you cannot lower your own role without a warning.
- Invite many addresses by paste, with errors per address.

**Test data.** 1,800 members, 14 roles, 140 permissions in 12 groups (1,960 cells), 250,000 audit events.

**Reviewer checks.** Five cell values can be told apart without colour and at 200% zoom. The crossing row and column are marked on hover and on focus. Announced as "Refund payments, Support, allowed, inherited from Member". Rotated or narrow role headers still read. On a phone it becomes one role at a time.

**Components.** `Tabs`, `Table`, `DataGrid`, `Checkbox`, `SaveBar`, `ConfirmDialog`, `QueryBar`, `SidePanel`, `JsonTree`, `TagInput`, `Avatar`, `Banner`, `Tooltip`.
**Missing.** `PermissionMatrix` (general: `MatrixGrid`), `TriStateCell` with inherited, `ChangeReview`, `ImpersonationBar`, `ObjectDiff` (field-level before and after), `ActorChip`, `InviteField`, `LockedReason`, `SessionList`.

### 3.4 Payments back office (6)

**Real:** Stripe Dashboard (docs text; the product needs a login), Stripe homepage graphic, Attio record page.

**Anatomy.** Payments list with status tabs and totals → record page: header with amount, status and actions; ledger (gross, fee, tax, refunds, net); timeline; customer; related payments; raw events. Dispute response as a form over it.

**Interactions**
- Partial refund with a live remaining amount.
- Dispute response from the Stripe docs [V]: usually 7-21 days, can be sent **once**, cannot be edited afterwards; answers decide which evidence fields appear; evidence is marked "High impact"; progress is tracked; review comes before send. Accepting cannot be undone. So autosave, a review step and a clear point of no return are all needed.
- `J`/`K` moves to the next record without going back to the list.
- Export with a job that finishes later.

**Test data.** 20,000 payments, 12 currencies including JPY (no decimals) and BHD (three), negative and zero amounts, a payment with 40 timeline events, a deadline in 3 hours.

**Reviewer checks.** Amounts align on the decimal sign within one currency. Two currencies are never summed without saying so. Pending, failed and disputed are clear without colour. The refund button cannot run twice. The deadline shows the date, the time zone and the time left.

**Limits.** `content.md` already covers a long branching form and an invoice. This page must not repeat them: its own subject is the **record page**, the ledger and the irreversible action.

**Components.** `DataGrid`, `Tabs`, `Badge`, `KeyValueList`, `ActivityFeed`, `FilterBar`, `Dialog`, `ConfirmDialog`, `FileDrop`, `NumberField`, `Steps`, `JsonTree`, `Toast`.
**Missing.** `RecordPage` (header, facts, related sections), `Money` and `MoneyField`, `LedgerBreakdown`, `Timeline` with states, `Deadline`, `EvidenceChecklist`, `ExportJob`, `RelatedList`, `PaymentMethodIcon` slot, `RecordPager`.

### 3.5 Team chat (7)

**Real:** Zulip (measured), Slack (anatomy, keys), Intercom (details pane).

**Anatomy.** Workspace rail | channels with unread and mentions | messages with composer | thread or details pane. Intercom shows all of these at once: rail, folders, conversations, messages, details [I]. That is the most panes in this survey, so it is the best test of collapse order at 1280, 1024 and 390 px.

**Not the same as 3.1.** The agent chat grows at one end. Here you open in the middle, at the last unread message or a linked one, and load both ways. Row heights ranged from 72 to 394 px in one screen [M]. Follow-up messages by the same author lose avatar and name, so deleting one message changes its neighbour.

**Interactions.** Unread divider and "new messages" pill, jump to date, reactions, thread, edit, mention and emoji completion, typing, presence, drafts per channel, upload progress, failed send with retry. `F6` moves between sections in Slack too [V], which supports our own rule.

**Test data.** 200 channels, 100,000 messages in one, a 300-reply thread, an Arabic message in an English channel, 30 reactions on one message.

**Reviewer checks.** Opening at message 50,000 lands on it and stays there when images load. Hover actions do not move the text or cover the time. Composer growth keeps the last line visible.

**Components.** `AppShell`, `Sidebar`, `VirtualList`, `Avatar`, `CountPill`, `Prose`, `Popover`, `CommandPalette`, `ContextMenu`, `UploadQueue`, `SplitView`.
**Missing.** `ChatHistory` (two-way, shares its scroll core with `MessageScroller`), `MessageGroup`, `UnreadDivider`, `DateDivider`, `ReactionBar`, `EmojiPicker`, `MentionPopup`, `PresenceDot`, `TypingIndicator`, `HoverActions`, `ThreadPane`, `LinkPreview`, `WorkspaceRail`.

**Share with 3.1:** `Message`, `PromptComposer`, `AttachmentChip`, `JumpToLatest`. Build 3.1 first, and design these parts for both.

### 3.6 Booking page (3)

**Real:** Cal.com.

**Anatomy.** Card of 1040 x 490 centred on an empty page [M]: event facts and time zone | month grid | time slots. Then a short form, then confirmation.

**Why include such a small page.** `complex-pages.md` first shows a date grid inside a full calendar (10) or a dashboard (12). When it fails there, nobody can see why. This is also the only page where a three-pane layout becomes a **sequence of steps** on a phone, with Back.

**Interactions.** Arrow keys in the month grid, `PageUp`/`PageDown` for months, unavailable days focusable with a reason, slot turns into "Confirm" in place, time zone change recomputes days and slots, 12/24 hours.

**States.** Month without slots with "next available", slot taken while filling the form, a slot on the next day in the visitor's zone, the hour that does not exist at the clock change, week starting on Sunday.

**Reviewer checks.** Available and unavailable differ by more than colour. Cal.com's emoji on holidays hide the day number [M]; do not copy that. Changing month does not change the card's height.

**Components.** `MiniMonth`, `TimezoneSelect`, `Avatar`, `Form`, `Field`, `ToggleGroup`, `Button`, `Card`, `EmptyState`.
**Missing.** `SlotPicker`, `DayAvailability` state on the month grid, `StepLayout` (panes to steps), `Confirmation`, `AddToCalendar`.

### 3.7 Workflow builder (9)

**Real:** n8n, Attio workflows, AI Elements workflow.

**Anatomy.** Node palette | canvas with nodes, ports, edges, run state and zoom controls | node settings | run log.

**Not the same as 15.** Page 15 draws shapes on Canvas 2D. Here every node is a small **DOM card made of library components**, inside a scaled layer. That uncovers problems 15 cannot: menus and tooltips anchored to a scaled node must stay unscaled; text fields work at 60%; focus rings and hairlines at fractional scale; Tab order in a graph; edges that must be hittable and have a name.

**Seen.** Attio: right-angled rounded edges, run state as a badge above the node, active path in blue, the unused branch in grey [I]. n8n: main and secondary ports with different shapes and dashed edges, a warning on the node, a plus on open ports [M]. With 14 nodes fitted into 772 px, labels cannot be read [M], so nodes need a **second, simpler look when zoomed out**.

**Interactions.** Drag from a port with valid targets marked, insert a node on an edge, auto layout, copy and paste, undo, run and step through, jump to the failing node, keyboard connection through a "Connect to..." menu.

**Test data.** 40 nodes normal, 500 stress; loops; nested group; a run with an error in branch 2 of 5.

**Two designs.** Cupertino draws soft cards and curves, Cloudflare-like draws square cards on a dotted ground with right angles. So edge routing must be a design option, not hard-coded.

**Components.** `CanvasViewport` (DOM layer), `CanvasMinimap`, `ZoomMenu`, `Marquee`, `Inspector`, `ContextMenu`, `Badge`, `LogView`, `CommandPalette`, `ServiceMap`.
**Missing.** `NodeGraph`, `GraphNode`, `Port`, `Edge` with label and routing option, `ConnectionLine`, `NodePalette`, `RunStateBadge`, `ConditionBuilder` (shared with `FilterBuilder`), `ExpressionField`, `GraphOutline` (accessible list version).
**Build note.** `ServiceMap` (13) should be this component read-only. `@xyflow/react` is 13.1.0 and MIT [V]; `complex-pages.md` measured 84 kB. Extending our own canvas is still right because page 15 needs that code anyway **[A]**.

### 3.8 Block document (9)

**Real:** Notion.

**Anatomy.** Page tree | title, properties, blocks up to 6 levels | comments. An embedded database view sits in the middle of the text [M].

**What is new.** Popups anchored to a **caret or selection**: slash menu, mention list, format bar. Focus stays in the text while arrows move in the menu. Base UI's positioner takes a virtual element as `anchor` [V, 1.10.0 types], but its Autocomplete expects its own input, so list navigation from a foreign editor is probably our own work **[A, not tested]**. Also block handles in the margin, block selection next to text selection, nested drop with a line that shows the depth, and library components inside editable text.

**Keys** [V]: `/` commands; `Esc` selects the block; `Cmd+A` first selects the block; `Shift+arrows` extends; `Tab` and `Shift+Tab` nest; Markdown at the start of a line (`#`, `-`, `[]`, `>`).

**Conflict to solve.** In Notion `Cmd+K` with selected text adds a link, and otherwise opens search [V]. Our global rule gives `Mod+K` to the palette. The command registry must let an inner scope win.

**Limits.** Use Tiptap, already chosen for mail, as optional entry. We make the surface, not an editor engine. No simultaneous editing.

**Test data.** 2,000 blocks, a table of 500 rows inside, a pasted Word document, mixed Arabic and English.

**Reviewer checks.** Reading and editing look the same, to the pixel. Handles never cover text on narrow screens. Undo restores the selection. The caret is visible in dark mode and inside callouts.

**Components.** `Tree`, `Prose`, `RichTextField`, `Callout`, `Disclosure`, `CodeBlock`, `Table`, `DataGrid`, `Menu`, `DatePicker`, `ActivityFeed`.
**Missing.** `BlockEditor`, `SlashMenu`, `SelectionToolbar`, `BlockHandle`, `DropLine`, `CaretPopup` in `core`, `MentionPopup`, `CommentThread` with text anchors, `PropertyList`, `PageIcon`, `CoverImage`, `Outline`.

---

## 4. What the merged candidates add

### 4.1 To page 09, Board and issue tracker
- **Five views on one dataset.** Plane's toolbar has five layout buttons, which we read as list, board, calendar, spreadsheet, timeline [I]. Linear switches list and board with `Cmd+B` and opens display options with `Shift+V` [V]. Our `Cmd+B` is the sidebar in page 14, so it must be scoped. Add `ViewSwitcher` and `DisplayOptions` (grouping, order, visible properties, "set as default").
- **Cards with 6 to 10 editable properties** [I]. Each is a control. That needs a `PropertyChip` with a small size, an empty state and a popup editor; and arrow keys inside the card so it is not 10 tab stops.
- **Issue page as a document**: title and text at the left, properties at the right, activity below. Same `RecordPage` as 3.4.
- **Timeline view** from Linear [I]: bar with name and health above it, milestones as diamonds with labels, a late part drawn dashed and red, today line, weeks and months on the axis. Zoom week to year and dependencies [V]. Component: `TimelineView`, on the time axis of the media timeline page.

### 4.2 To page 11, Mail
Split inbox as tabs with counts, a one-line row (name, tag, subject, preview) [I], snooze, and the rule that every triage key moves to the next message. One layout option on `MessageRow`: `lines="1"`.

### 4.3 To page 13, Observability
A deploy tab: status with a running clock, build steps that open as logs, deployment summary with file counts and filter chips [I]. New: `LiveDuration`, `BuildSteps`. The Vercel log page [I] confirms the planned layout of 13: facets at the left, histogram above, table with stacked source icons.

### 4.4 To page 07, Contacts
Attio's record page has highlight tiles, tabs with counts, activity and an attribute list [M]. Use `RecordPage` here too, so it is not made for payments only.

---

## 5. Consequences for the component inventory

About 90 names are missing. Do not build them as 90 separate things. Seven shared parts carry most of them:

| Part | Used by | Contents |
|---|---|---|
| `core/transcript` | 3.1, 3.5 | Anchor, follow, release, load in both directions, keep position when heights change |
| `core/caret-popup` | 3.1, 3.5, 3.8 | Virtual anchor at the caret, list navigation without moving focus |
| Field `appearance="cell"` and `"chip"` | 3.2, 09, 3.4 | One value, three looks: form, cell, chip. Complete in each design |
| `RecordPage` | 3.4, 07, 09 | Header, properties, tabs with counts, activity |
| `MatrixGrid` | 3.3 | Built on `DataGrid`'s keyboard model with two header axes |
| `ChangeReview` + `ObjectDiff` | 3.3, 3.1, 3.4 | Pending changes, before and after |
| `NodeGraph` | 3.7, 13 | DOM layer of `CanvasViewport` |

**The most important finding is `appearance`.** Productivity apps show the same value in a form, in a table cell and on a card. If fields only have a form look, each of these pages will invent its own small inputs, and each design will do it differently. Decide this before the first field is built.

---

## 6. Ladder with these pages

| Level | Pages here | Existing neighbours |
|---|---|---|
| 3 | Booking | 04 Sign in, 05 Documentation |
| 6 | Payments, Access admin | 06 Settings, 07 Contacts |
| 7 | Team chat | 09 Board, 10 Calendar, 11 Mail |
| 8 | Agent chat | 12 Analytics |
| 9 | Database grid, Workflow builder, Block document | 13 Observability, 15 Canvas |

Most difficult for "two very different designs" **[A]**: 3.2 (bezel inside a cell), 3.7 (edges and node shape), 3.3 (row density against Cupertino's grouped boxes). Easiest: 3.6.

---

## 7. Sources

- Airtable: <https://www.airtable.com/universe/expNULlrFct4YEIMC/mouse-colony-template?explore=true>
- Grist: <https://templates.getgrist.com/doc/lightweight-crm>, keys <https://support.getgrist.com/keyboard-shortcuts/>, access rules <https://support.getgrist.com/access-rules/>
- Notion: <https://thomasfrank.notion.site/Database-Property-Types-in-Formulas-e7eff58d928f4b37911dda9b192485b1>, <https://www.notion.com/help/intro-to-databases>, <https://www.notion.com/help/keyboard-shortcuts>
- Attio: <https://attio.com/>
- Linear: <https://linear.app/>, <https://linear.app/docs/timeline>, <https://linear.app/docs/triage>, <https://linear.app/docs/display-options>
- Plane: <https://plane.so/> (image `/home/v7/still-work.v6.webp`)
- Zulip: <https://chat.zulip.org/#narrow/channel/137-feedback>
- Slack: <https://slack.com/help/articles/360059928654-How-to-use-Slack--your-quick-start-guide>, <https://slack.com/help/articles/27452748828179-Use-lists-in-Slack>, <https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts>
- Intercom: <https://www.intercom.com/helpdesk/inbox>
- Agent chat: <https://elements.ai-sdk.dev/examples/chatbot>, <https://elements.ai-sdk.dev/examples/ide>, <https://elements.ai-sdk.dev/components/tool>, <https://elements.ai-sdk.dev/components/confirmation>, <https://ui.shadcn.com/docs/components/base/message-scroller>, <https://ui.shadcn.com/docs/components/base/trace>, <https://ui.shadcn.com/docs/components/base/questionnaire>
- Workflow: <https://n8n.io/workflows/1954-ai-agent-chat/>, <https://n8n.io/workflows/2462-angie-personal-ai-assistant-with-telegram-voice-and-text/>, <https://elements.ai-sdk.dev/examples/workflow>
- Stripe: <https://docs.stripe.com/dashboard/basics>, <https://docs.stripe.com/disputes/responding>, <https://docs.stripe.com/disputes/how-disputes-work>, <https://docs.stripe.com/get-started/account/teams/roles>, <https://stripe.com/>, <https://checkout.stripe.dev/>
- Vercel: <https://vercel.com/docs/logs/runtime>, <https://vercel.com/docs/deployments>
- Access: <https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization>, <https://workos.com/docs/audit-logs>
- Cal.com: <https://i.cal.com/peer/15?user=peer>
- Superhuman: <https://superhuman.com/mail>

## 8. Not checked

- The logged-in products of Stripe, Slack, Linear, Superhuman, Vercel and Attio. Attio and Linear sizes come from their marketing pages, which use real DOM but may differ from the app.
- Slack's real density: help images are wireframes. Zulip is a stand-in.
- Dark mode, phone layouts and Safari for all of them.
- Streaming behaviour of the chat demos over time. We saw their final state and read the written contract.
- Keyboard and screen reader use of any of these products. The role count is a DOM query, not a test with VoiceOver.
- WorkOS's image shows events from 2022, so the product may look different now.
- Whether Base UI's Autocomplete can be driven from a foreign text editor. Test it before building 3.8.
- Performance of `MessageScroller`, and of sticky frozen columns at 50 columns.
- Form builders, spreadsheets with formulas, and video calls were not surveyed.
