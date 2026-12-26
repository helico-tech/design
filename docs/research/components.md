# Component catalogue

2026-12-26. One list of all components, in build order. It replaces the inventory in `complex-pages.md` 6.2 to 6.9 and the "New" lists in `example-uis.md` where they differ. The same data for tools: `component-catalogue.json`.

**Labels.** VERIFIED: counted by script or read in the source on this date. ASSUMED: our judgement. Section 14 says which is which. For components that do not exist yet, props, looks, priority and order are ASSUMED.

## 1. Result

- **239 components: 17 exist, 222 to build in 20 batches.** A batch has 4 to 14 components and needs only earlier batches (checked by script).
- **All 68 shadcn/ui components are covered.** 63 have a direct counterpart; 5 are merged into another part, with the reason in section 3. 10 of the 68 are built today.
- **All 40 Base UI components are used.** 9 are in use today.
- **General primitives come first.** Batches 1 to 5 are 64 general parts. After batch 8 all priority 1 needs of the real projects are met, after batch 14 priority 2, after batch 19 priority 3.
- **Looking for a name from another library?** Section 13 lists 321 other names and what we use for them.
- Two missing layout parts blocked us: pages may not have own CSS, but `Grid` and `Container` had no row in any inventory. They are in batch 4.
- The largest real gap was `Item`, the row with picture, title, text and actions. 11 of 20 libraries have it. Also new: `Listbox`, `Autocomplete`, `InfoTip`, `OverflowList`, `RelativeTime`, `ShowMore`, `FileButton`, `SwatchPicker`.

| Batch | Name | Components | Priority | Tier |
|---|---|---|---|---|
| 0 | Built | 17 | - | Built |
| 1 | Choice and value controls | 12 | P1 | General primitives |
| 2 | Popups, menus and tabs | 12 | P1 | General primitives |
| 3 | Status, surfaces and disclosure | 14 | P1 | General primitives |
| 4 | Text, layout and simple tables | 14 | P1 | General primitives |
| 5 | Pick, search and command | 12 | P1 | General primitives |
| 6 | Complete forms | 12 | P1 | Composites |
| 7 | App frame and navigation | 13 | P1 | Frame and navigation |
| 8 | Lists, trees and data tables | 14 | P1 | Data and lists |
| 9 | Dates and times | 8 | P2 | Composites |
| 10 | Files, pictures and colour | 13 | P2 | Composites |
| 11 | Reading and code | 12 | P2 | Reading, code and conversation |
| 12 | Conversation and agents | 11 | P2 | Reading, code and conversation |
| 13 | Charts and dashboard parts | 13 | P2 | Charts and live data |
| 14 | Live data, time and traces | 10 | P2 | Charts and live data |
| 15 | Work apps | 11 | P3 | Work apps and special tools |
| 16 | Commerce, site and start-up | 8 | P3 | Work apps and special tools |
| 17 | Extreme data | 8 | P4 | Work apps and special tools |
| 18 | Canvas and design tools | 12 | P3 | Work apps and special tools |
| 19 | Workflow graph | 4 | P3 | Work apps and special tools |
| 20 | Media and timeline | 9 | P4 | Work apps and special tools |

**Priority.** P1: general primitive, or priority 1 in `consumers.md` section 8. P2: priority 2 there, or used by several kinds of page. P3: priority 3 there, or for one or two kinds of page. P4: one special page, or none yet. This is judgement, not calculated; the page waves are in section 10. To build: P1 89, P2 53, P3 53, P4 26.

## 2. Component, option or pattern

| It is a... | When | Example |
|---|---|---|
| **Component** | It has own behaviour, keys, or a look that a design must draw. Own folder, `*.spec.ts`, one CSS file per design | `Combobox`, `Item` |
| **Part** | Only makes sense inside one component. Exported with the name in front, as the code does today (`DialogClose`, `SidebarItem`), not `Dialog.Close` | `ChartLegend`, `GraphNode` |
| **Option** | Same meaning and same data, other form. It is a prop | `Progress shape="ring"`, `Field lockedReason`, `RadioGroup appearance="card"`, `DatePicker granularity="month"` |
| **Design choice** | Only the look differs. Never in app code | Bubble or row in `Message`, stripes, where the select list opens |
| **Pattern** | Can be made from existing components without CSS. Shown in the showcase, not exported | Transfer list, workspace switcher |

**Rules for the API**, taken from the built components: data as `items` where possible; `label` is required where there is no visible text; `size` and `appearance` are left out to follow the container; every text-like field has `appearance` with `form`, `cell` and `chip`; parts only where data is not enough. This answers the two loudest complaints about shadcn: hard to update, and many parts to wire by hand (survey, single voices).

**Preview parts of Base UI** (Listbox, PasswordField, filtering in Select and Menu) stay inside our files, so a change upstream stays inside one file. A lint rule should forbid imports from `@base-ui/react/internals/*` and `unstable-*`.

### Names settled

Numbers: how many of 20 surveyed libraries use exactly this name (VERIFIED by script on the lists of the survey). Names of built components stay.

| We use | Instead of | Why |
|---|---|---|
| `HoverCard` | PreviewCard | 5 libraries against 1 (coss); PreviewCard is also the Base UI name |
| `Collapsible` | Disclosure | Base UI and shadcn; 6 against 3 |
| `Avatar + AvatarGroup` | AvatarStack | 6 against 2 |
| `Dropzone` | FileDrop | 6 against 0 |
| `Calendar` | MiniMonth | 12 libraries. Events live in EventCalendar |
| `DescriptionList` | KeyValueList | 3 against 0 |
| `Stat` | Metric | 3 against 0; a metric is the data, a stat is the tile |
| `Timeline` | EventTimeline, ActivityFeed | 8 libraries. Tracks and clips are TrackTimeline |
| `DataTable` | DataGrid, TreeGrid | Owner decision 4 names it; shadcn too; 4 against 5 libraries |
| `Menu` | DropdownMenu | 12 against 2 |
| `EmptyState` | Empty | 6 against 4 |
| `Drawer` | Sheet, SnapSheet | 10 against 7 |
| `Banner` | Alert, Callout | 7 against 8, but on a Mac an alert is a dialog |
| `Questionnaire` | QuestionForm | shadcn; no other name in use |
| `Steps` | Stepper, Wizard | 2 against 6. Kept, because Stepper is a number control on a Mac |
| `Composer` | PromptComposer, CommentComposer | One field for chat, comments and agents |
| `SplitView` | Resizable, Splitter | 1 against 2 and 3. Kept: it is in our core and docs |
| `Board` | Kanban | 0 against 5. Kept: all our pages say board |
| `TagInput` | RecipientField, InviteField, TagsInput | Kumo name; one component |
| `List` | VirtualList, GroupedList, MessageList | 9 libraries. Bullets are BulletList |
| `CommandPalette` | Command | Says what it is; Kumo has it too |

## 3. shadcn/ui, one by one

VERIFIED: 65 items in the live registry index (`ui.shadcn.com/r/index.json`, read again for this file and for the review; the full Base UI registry holds the same 65), plus 3 that are only docs pages (Data Table, Date Picker, Typography). None is left out. **Bold** = merged, not one to one.

| shadcn/ui | Ours | State | Remark |
|---|---|---|---|
| accordion | `Accordion` | batch 3 |  |
| alert | `Banner` | batch 3 | Name: on a Mac an alert is a dialog. Banner adds success, warning and info |
| alert-dialog | `ConfirmDialog` | built | Adds async confirm, error text and typing the name |
| aspect-ratio | `AspectRatio` | batch 4 |  |
| attachment | `Attachment` | batch 10 | Also the upload list |
| avatar | `Avatar` | batch 3 |  |
| badge | `Badge` | batch 3 | Tag is apart, because people can remove or click it |
| breadcrumb | `Breadcrumbs` | built | Collapsed middle items come in batch 2 |
| **bubble** | `Message` | batch 12 | Bubble or plain row is the choice of the design, so app code must not name it |
| button | `Button` | built | IconButton is apart, because it needs a name. The link look is Link appearance="button" |
| button-group | `ButtonGroup` | batch 2 | SplitButton is a ready component |
| calendar | `Calendar` | batch 9 | Also months, quarters and years |
| card | `Card` | batch 3 |  |
| carousel | `Carousel` | batch 10 | CSS scroll snap instead of embla |
| chart | `ChartFrame` | batch 13 | Own SVG charts instead of recharts; ready charts instead of 70 examples; pie and donut are `PieChart`; no radar or radial |
| checkbox | `Checkbox` | batch 1 | CheckboxGroup adds select all |
| code-block | `CodeBlock` | batch 11 |  |
| collapsible | `Collapsible` | batch 3 |  |
| combobox | `Combobox` | batch 5 |  |
| command | `CommandPalette` | batch 5 | Base UI autocomplete instead of cmdk; also inline |
| context-menu | `ContextMenu` | batch 2 |  |
| data-table | `DataTable` | batch 8 | A guide in shadcn, a ready component here |
| date-picker | `DatePicker` | batch 9 | A guide in shadcn; ours adds DateField, TimeField, ranges |
| dialog | `Dialog` | built |  |
| **direction** | `DesignProvider` | built | It is the direction prop of the provider |
| drawer | `Drawer` | batch 2 |  |
| dropdown-menu | `Menu` | batch 2 | Short name used by Base UI and 12 of 20 libraries |
| empty | `EmptyState` | batch 3 | Also errors and no access |
| field | `Field` | built | Fieldset and FormSection are ready parts |
| form | `Form` | batch 6 | On Base UI Form, not tied to react-hook-form; shadcn left that too |
| hover-card | `HoverCard` | batch 2 | Was PreviewCard in our files |
| input | `TextField` | built |  |
| input-group | `InputGroup` | batch 5 |  |
| input-otp | `OtpField` | batch 6 | Base UI instead of input-otp |
| item | `Item` | batch 3 |  |
| kbd | `Kbd` | batch 2 |  |
| label | `Label` | batch 1 |  |
| marker | `Marker` | batch 12 |  |
| menubar | `Menubar` | batch 7 |  |
| message | `Message` | batch 12 |  |
| message-scroller | `Transcript` | batch 12 | Adds virtual rows for 100,000 messages |
| **native-select** | `Select` | batch 5 | An option of Select for phones, so there is one name for one job |
| navigation-menu | `NavigationMenu` | batch 7 |  |
| pagination | `Pagination` | batch 5 | Computes the page numbers itself |
| popover | `Popover` | batch 2 |  |
| progress | `Progress` | batch 3 | Also a ring |
| questionnaire | `Questionnaire` | batch 12 | Was QuestionForm in our files |
| radio-group | `RadioGroup` | batch 1 | Also as cards |
| resizable | `SplitView` | batch 7 | Same package; adds saved sizes and folding |
| scroll-area | `ScrollArea` | batch 2 |  |
| select | `Select` | built |  |
| separator | `Separator` | batch 3 |  |
| **sheet** | `Drawer` | batch 2 | Sheet and Drawer do one job; on a Mac a sheet is a dialog. Drawer has a side |
| sidebar | `Sidebar` | built | The strip of icons exists; nested items and row action come in batch 2 |
| skeleton | `Skeleton` | batch 3 |  |
| slider | `Slider` | batch 1 |  |
| **sonner** | `Toast` | batch 2 | One toast is enough; shadcn moved to its own Toast for Base UI too |
| spinner | `Spinner` | batch 3 |  |
| switch | `Switch` | batch 1 |  |
| table | `Table` | batch 4 |  |
| tabs | `Tabs` | batch 2 |  |
| textarea | `TextArea` | batch 1 | Grows with its text |
| toast | `Toast` | batch 2 |  |
| toggle | `Toggle` | batch 1 |  |
| toggle-group | `ToggleGroup` | batch 1 | SegmentedControl is the form with exactly one choice |
| tooltip | `Tooltip` | built |  |
| trace | `ActivityTrace` | batch 12 | Longer name, because Trace also means a request trace in observability |
| typography | `Text`, `Heading`, `Link`, `Code`, `BulletList`, `Prose` | batch 11 | A page of classes in shadcn, components here |

**The five merged ones:** Bubble, Direction, Native Select, Sheet, Sonner. **The one real gap:** of the 70 chart examples, 31 are pie, radar or radial. Pie and donut are `PieChart` (owner decision 7); radar and radial are not built.

| Other shadcn material | Count | Ours |
|---|---|---|
| AI Elements patterns | 21 | Chain of Thought: ActivityTrace; Chat: pattern: Transcript, Message, Composer; Checkpoint: Marker kind="checkpoint"; Confirmation: ApprovalRequest; Context: pattern: HoverCard, Meter; File Tree: Tree; Inline Citation: Citation; Message: Message, Markdown; Model Selector: Combobox or Menu; Plan: ActivityTrace; Prompt Input: Composer; Queue: ActivityTrace; Reasoning: ActivityTrace; Sources: Citation (CitationList); Stack Trace: StackTrace; Subagent: ActivityTrace, nested; Suggestion: PromptSuggestions; Task: ActivityTrace; Terminal: LogView or CodeBlock; Test Results: pattern: ActivityTrace, CodeBlock; Tool: ActivityTrace |
| Helpers: hooks use-mobile and use-highlighted-code, function utils | 3 | Not needed: components follow the width of their container; CodeBlock takes a highlight function; no Tailwind classes to join |
| Styles and guides: shimmer, scroll-fade, Typeset | 3 | Loading state of ActivityTrace and Marker; ScrollArea fade; Prose |
| Chart examples: area, bar, line, tooltip | 39 | TimeSeriesChart, BarChart, ChartTooltip |
| Chart examples: pie, radar, radial | 31 | PieChart for pie and donut (owner decision 7). Radar and radial are NOT built |
| Blocks: dashboard, login, signup, sidebar | 27 | Showcase pages and patterns; the 16 sidebars are a test list for Sidebar |

Extra packages of shadcn that we do not need: `cmdk`, `embla-carousel-react`, `input-otp`, `recharts`, `sonner`, `next-themes`, `@shadcn/react` (VERIFIED in the registry index).

## 4. The batches

How to read the tables. **Look** gives Cupertino / Switchyard / Lampblack (the Linear-inspired design). **Pages**: normal text is named in the page plans, *italic* is our proposal, "all" means every app page. The JSON file has dependencies, own work and replaced names per component.

### Batch 0: Built (17)

In packages/ui/src today.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`DesignProvider`** | Sets design, scheme, density, texts, direction and strict CSP for all components. The code also exports ControlSizeProvider: one control size for all controls inside it. | BU csp-provider, BU direction-provider | `design`, `scheme`, `density`, `accent`, `direction`, `transparency`, `strings`, `root` | -; no states | - / - / - | docs, *kit* |
| **`Icon`** | Icons that components draw themselves; the name says the meaning, the design supplies the glyph. In the source and with a spec, but not exported today. | own | `name` | -; no states | Symbols in the style of the system / 1.5 px line icons / 14 px line icons | *kit* |
| **`Text`** | Interface and reading text in the type ramp of the design. | BU use-render | `variant`, `tone`, `truncate`, `render` | variant: body, caption, label, heading, title, code, reading; tone: default, secondary, accent, success, warning, danger; no states | 13 px system font / 14 px Inter / 13 px Inter | all |
| **`Stack`** | Row or column with a gap from the design's scale. | own | `direction`, `gap`, `align`, `justify`, `wrap` | direction: column, row; gap: md, none, xs, sm, lg, xl, 2xl; align: stretch, start, center, end, baseline; justify: start, center, end, between; no states | Structural / Structural / Structural | *kit* |
| **`Button`** | Starts an action. | BU button | `variant`, `tone`, `size`, `icon`, `iconEnd`, `loading` | variant: secondary, primary, ghost; tone: neutral, danger; size: md, xs, sm, lg; hover, active, focus, disabled, loading | 20 px push button, one blue default button / 36 px, radius 8, 1 px ring / 28 px flat pill | all |
| **`IconButton`** | Button that shows only an icon and always has a name. | BU button | `label`, `icon`, `variant`, `tone`, `size`, `pressed`, `loading`, `shortcut`, `tooltip` | variant: ghost, secondary, primary; tone: neutral, danger; size: md, xs, sm, lg; hover, active, focus, disabled, loading, pressed | 28 px bare toolbar icon / Square, radius 8 / 28 px circle | all |
| **`TextField`** | One line of text, also for search. | BU input, BU field | `type`, `value`, `onValueChange`, `prefix`, `suffix`, `clearable`, `size`, `appearance`, `invalid` | appearance: form, cell, chip; kind: text, search; size: md, xs, sm, lg; focus, disabled, invalid, readonly | 19 px square well; search has radius 6 / 36 px with ring / 28 px, radius 6 | sign-in, browse, settings, registration, media-library, files, mail |
| **`Select`** | Choose one value from a short list in a popup. | BU select | SelectOption, SelectGroup; `items`, `value`, `onValueChange`, `placeholder`, `size`, `appearance`, `name` | appearance: form, cell, chip; size: md, xs, sm, lg; hover, active, focus, open, disabled, invalid, readonly, highlighted, selected | Pop-up button, list opens over it / List opens below, neutral highlight / List opens below, check at the right | browse, settings, docs, workflow |
| **`Field`** | Label, help and error around one control. | BU field | `label`, `description`, `error`, `required`, `orientation`, `appearance` | orientation: vertical, horizontal; disabled, invalid | Label left of the control in group boxes / Label above / Label above, small and grey | sign-in, settings, back-office |
| **`FormSection`** | Titled group of fields. | own | `title`, `description`, `footer` | -; no states | Grouped box with hairlines between rows / Card with header tray / Title and rows on the panel, no card | settings, back-office |
| **`Dialog`** | Task in a window above the page. | BU dialog | DialogClose; `title`, `description`, `footer`, `trigger`, `size`, `open`, `onOpenChange`, `dismissible`, `initialFocus` | size: md, sm, lg; no states | Sheet below the title bar / Centred card on a tray / Anchored near the top, grows down | back-office |
| **`ConfirmDialog`** | Question that needs an answer first. | BU alert-dialog | `title`, `description`, `confirmText`, `cancelText`, `tone`, `icon`, `requireTyping`, `onConfirm` | tone: neutral, danger; no states | 260 px alert, icon centred / Centred card / 400 px, title and icon on one line | settings, back-office, trading-desk |
| **`Tooltip`** | Name or hint on hover and focus. | BU tooltip | `content`, `shortcut`, `side`, `describes` | -; no states | Small, no arrow, under the pointer / Light surface with outline / Outlined, key caps at the right | all |
| **`Toolbar`** | Group of controls with one tab stop. | BU toolbar | ToolbarButton, ToolbarGroup, ToolbarSeparator; `label`, `display`, `size` | display: icon, label; no states | Bare icons in the 52 px bar / Buttons with words in the page header / Ghost icons in a 44 px bar | todo, files, mail, design-canvas |
| **`Breadcrumbs`** | Path to the current page. | own | `items` | -; hover, active, focus, selected | Folder path in the toolbar / Above the page title / Last crumb is the page title | browse, docs, back-office, files, code-editor, observability, traces |
| **`Sidebar`** | Main navigation of an app. | BU collapsible, own | SidebarSection, SidebarItem; `label`, `children` | -; hover, active, focus, disabled, selected | Source list on its own material, accent icons / Card colour with an edge line, 34 px rows / Same ground as the frame, no line | todo, settings, media-library, back-office, files, board, calendar, mail, team-chat, analytics, code-editor, observability, design-canvas |
| **`AppShell`** | Frame of an app: sidebar, bars, content and inspector. | BU dialog, own | `product`, `title`, `subtitle`, `breadcrumbs`, `sidebar`, `actions`, `search`, `account`, `history`, `inspector`, `content` | content: page, flush; hover, active, focus | One unified toolbar / Top bar plus page header / One inset panel with two bars | todo, settings, media-library, back-office, files, board, calendar, mail, team-chat, agent-chat, analytics, code-editor, observability, flowsheet, data-grid, traces, trading-desk, workflow, design-canvas, media-timeline |

### Batch 1: Choice and value controls (12)

Every form and settings page needs them, they need nothing else, and all but two are thin wrappers on Base UI. They also force the missing states (checked, indeterminate) into the style contract before more is built on it.

- **First, in core:** states checked, indeterminate, dragging, target, empty and complete in ComponentSpec; one shared field frame for all text-like fields.
- **Built components to extend:** `Field`: Row of label and control for a single checkbox or switch; whole choice card clickable (Base UI Field.Item). `FormSection`: layout: rows or columns.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Checkbox`** P1 | Yes or no, with a mixed state. | BU checkbox | `checked`, `onCheckedChange`, `indeterminate`, `label`, `description`, `size`, `name` | size: md, sm; hover, active, focus, disabled, invalid, readonly, checked, indeterminate | 14 px, radius 3.5, accent fill / 16 px, radius 4, dark fill / 14 px, iris fill | sign-in, todo, settings, back-office |
| **`CheckboxGroup`** P1 | Several choices from a visible set, with select all. | BU checkbox-group; Checkbox, Fieldset | `items`, `value`, `onValueChange`, `selectAll`, `orientation`, `appearance` | orientation: vertical, horizontal; appearance: list, card; disabled, invalid | Indented list, no frame / List or bordered cards / List, 32 px rows | settings, back-office |
| **`RadioGroup`** P1 | One choice from a visible set; as list or as cards. | BU radio-group, BU radio; Fieldset | RadioOption; `items`, `value`, `onValueChange`, `orientation`, `appearance` | orientation: vertical, horizontal; appearance: list, card; hover, active, focus, disabled, invalid, readonly, checked | Radio dots, cards as large thumbnails / Bordered cards with dot / Cards without dot, iris edge | settings, registration, back-office |
| **`Switch`** P1 | Setting that works at once. | BU switch | `checked`, `onCheckedChange`, `label`, `size` | size: md, sm; hover, active, focus, disabled, readonly, checked | Mini switch in form rows, round knob / 42 x 26 pill / 28 x 16 pill | settings, back-office |
| **`Toggle`** P1 | Button that stays on or off. | BU toggle | `pressed`, `onPressedChange`, `icon`, `label`, `size` | variant: ghost, secondary; size: md, xs, sm, lg; hover, active, focus, disabled, pressed | Grey fill when on / Tint fill when on / Stronger fill when on | pricing, files, mail, analytics, observability |
| **`ToggleGroup`** P1 | Set of toggles; none, one or more on. | BU toggle-group, BU toggle; Toggle | `items`, `value`, `onValueChange`, `multiple`, `size` | variant: ghost, secondary; size: md, xs, sm, lg; hover, active, focus, disabled, pressed | Joined buttons with dividers / Joined, one ring / Separate pills | pricing, files, mail, analytics |
| **`SegmentedControl`** P1 | Exactly one of two to five choices. On RadioGroup and not on ToggleGroup: there the last choice can be switched off. | BU radio-group, BU radio | `items`, `value`, `onValueChange`, `size`, `fullWidth` | size: md, sm, lg; hover, active, focus, disabled, checked | Grey track, white segment / Recessed track, sliding thumb / Pills of equal width | pricing, browse, media-library, files, board, analytics, trading-desk |
| **`TextArea`** P1 | Text of more than one line; grows with its text. | BU field, BU input | `value`, `onValueChange`, `minRows`, `maxRows`, `autoGrow`, `maxLength`, `showCount`, `appearance` | appearance: form, cell, chip; size: md, xs, sm, lg; hover, focus, disabled, invalid, readonly | Square well with inner scrollbar / Ring, resize corner / Radius 6, or no edge in detail pages | sign-in, settings |
| **`NumberField`** P1 | Number with steps, units, drag to change and sums such as 100/3. | BU number-field | `value`, `onValueChange`, `min`, `max`, `step`, `format`, `unit`, `mixed`, `expression`, `controls` | controls: stepper, scrub, none; appearance: form, cell, chip; size: md, xs, sm, lg; hover, active, focus, disabled, invalid, readonly, dragging | Field with separate 13 x 20 stepper / Plus and minus inside the ring / No buttons; label is the drag handle | settings, registration, back-office, trading-desk, workflow, design-canvas |
| **`Slider`** P1 | Choose a value or a range by dragging. | BU slider | `value`, `onValueChange`, `onValueCommitted`, `min`, `max`, `step`, `marks`, `scale`, `format`, `orientation` | orientation: horizontal, vertical; scale: linear, log; size: md, sm; hover, active, focus, disabled, dragging | 20 px knob; ticks change its shape / Thin track, ringed knob / 4 px track, small knob | settings, media-library, trading-desk, design-canvas, media-timeline |
| **`Label`** P1 | Name of a control that stands outside a Field. | own | `children`, `required`, `optional` | -; disabled | 13 px / 14 px medium / 12 px grey | sign-in, todo, settings, back-office, *kit* |
| **`Fieldset`** P1 | Group of controls with one legend; also joined into one box. | BU fieldset | `legend`, `description`, `error`, `disabled` | layout: stacked, joined; disabled, invalid | Bold legend above the box / Medium legend / Small grey legend | sign-in, settings, registration, back-office |

### Batch 2: Popups, menus and tabs (12)

At least ten later components open one of these. All sit on Base UI. Doing them together fixes one popup surface, one handle prop, one shortcut type and one overflow engine for everything after.

- **First, in core:** core/command with key sequences and one Shortcut type (gap C4 in linear.md); core/overflow; core/a11y announce; common handle and payload prop, and reason plus cancel in onOpenChange.
- **Built components to extend:** `Button`: menu (draws the arrow for a menu trigger) and shortcut. `IconButton`: marker (changed from default) and pressedIcon, for favourites. `Toolbar`: Overflow menu; link, menu and select inside. `Breadcrumbs`: Collapse the middle, menu of siblings, icon per item, render for routers. With icons it is also the path bar of files; a crumb accepts drops through render. `Dialog`: handle, close reason, nested look. `ConfirmDialog`: Third action, do not ask again, handle. `Tooltip`: One tooltip for many cells through handle; follow the pointer. `Field`: help, shown with InfoTip. `Sidebar`: Nested items, row action, loading rows. (The strip of icons exists.) `AppShell`: Use the public Drawer on phones; places for view tabs and view tools (C1, C2 in linear.md).

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Kbd`** P1 | Shows keys, per platform; lights up while held. | own | `keys`, `active` | size: md, sm; active | Plain symbols / Outlined caps / One cap per key, then between strokes | settings, docs |
| **`Popover`** P1 | Small window at a control, with any content. | BU popover | PopoverClose; `trigger`, `title`, `open`, `onOpenChange`, `side`, `align`, `modal`, `handle`, `anchor` | -; no states | Arrow, radius 10 / No arrow, ring and shadow / No arrow, no animation | all |
| **`InfoTip`** P1 | Small button that explains the thing beside it; works on touch. | BU popover; Popover | `label`, `children`, `href` | -; hover, active, focus, open | Round question mark button / Small info icon / Small grey info icon | *settings*, *analytics*, *pricing*, *flowsheet* |
| **`Menu`** P1 | List of commands behind a button. | BU menu; Kbd | MenuItem, MenuCheckboxItem, MenuRadioGroup, MenuSwatches, MenuSubmenu, MenuGroup, MenuSeparator; `trigger`, `items`, `commands`, `searchable`, `handle`, `side`, `align` | tone: neutral, danger; highlighted, disabled, checked, open | 22 px rows, accent highlight, blur / Radius 8, tint highlight / 32 px rows, no animation | todo, files, mail, code-editor, data-grid |
| **`ContextMenu`** P1 | The same commands on right click or long press. | BU context-menu; Menu | `children`, `items`, `commands` | tone: neutral, danger; highlighted, disabled, checked, open | As Menu, at the pointer / As Menu / As Menu | todo, files, mail, team-chat, code-editor, design-canvas |
| **`HoverCard`** P1 | Preview of a link on hover. Only extra information. | BU preview-card | `trigger`, `children`, `delay`, `side` | -; open | Popover look with arrow / Card with ring / Menu surface | all |
| **`Drawer`** P1 | Panel from any edge; follows the finger; can stop at set heights. | BU drawer | DrawerClose; `side`, `open`, `onOpenChange`, `title`, `footer`, `snapPoints`, `modal`, `handle` | side: end, start, bottom, top; size: md, sm, lg; dragging | Card with radius 10 below the toolbar / Edge to edge, tray look / Inset 8 px, radius 12 | media-library, back-office |
| **`Toast`** P1 | Short message that goes away, with undo. | BU toast | Toaster; `title`, `description`, `tone`, `action`, `undo`, `promise`, `timeout` | tone: neutral, success, warning, danger; anchor: window, control; loading | Notification banner, top right / Bottom right, ring in status colour / Bottom right, neutral, status by icon | back-office, mail, code-editor, trading-desk |
| **`Tabs`** P1 | Switch between panels in one place. | BU tabs; Menu | TabPanel; `items`, `value`, `onValueChange`, `orientation`, `overflow` | orientation: horizontal, vertical; overflow: menu, scroll; hover, active, focus, disabled, selected | Segmented bezel, centred / 2 px underline / Free pills | pricing, back-office, files, code-editor, traces, trading-desk |
| **`ScrollArea`** P1 | Scroll box with scrollbars and edge fade of the design. | BU scroll-area | `orientation`, `fade`, `scrollbars` | orientation: vertical, horizontal, both; fade: none, edges; hover, active | Overlay bar that fades out / Thin bar on hover / Thin bar, list fades at the edge | all |
| **`ButtonGroup`** P1 | Joins buttons, fields and menus into one block. | BU use-render | ButtonGroupText; `label`, `orientation`, `attached` | orientation: horizontal, vertical; no states | One body with dividers / Shared ring / Pills 6 px apart | files, design-canvas |
| **`SplitButton`** P1 | Main action with a menu of related ones. | BU button, BU menu; ButtonGroup, Menu | `children`, `items`, `variant`, `tone`, `size`, `loading` | variant: secondary, primary; size: md, xs, sm, lg; hover, active, focus, disabled, open, loading | Combo button with inner line / Two buttons in one ring / Pill cut in two | files, mail |

### Batch 3: Status, surfaces and disclosure (14)

Cheap, almost no behaviour, and visible on every page: loading, empty, count, person, card, row. Item is the largest real gap of our old plan (11 of 20 libraries have it).

- **First, in core:** status tones with icon and word in one place, so colour is never the only sign.
- **Built components to extend:** `Sidebar`: Badge and Avatar in rows. `Button`: Use the exported Spinner. `Icon`: Export it for app code; today only our components can use it. `Tabs`: Count as Badge. `IconButton`: Count on the corner, for example unread notices.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Separator`** P1 | Line between content. | BU separator | `orientation`, `label` | orientation: horizontal, vertical; no states | 0.5 px / 1 px hairline / 1 px, very light | all |
| **`Spinner`** P1 | Work of unknown length. | own | `label`, `size`, `delay` | size: md, sm, lg; no states | 8 spokes / Thin ring / Thin ring, 14 px | sign-in, todo, files |
| **`Progress`** P1 | How far a task is; bar or ring. | BU progress | `value`, `max`, `label`, `showValue`, `shape`, `source` | shape: bar, ring; size: md, sm, lg; source: value, scroll; indeterminate, complete | 6 px bar, accent / 8 px track / 4 px track, ring in rows | sign-in, article, browse, files |
| **`Meter`** P1 | A level within a range, with limits; whole or in blocks. | BU meter | `value`, `min`, `max`, `thresholds`, `segments`, `label`, `format` | shape: bar, blocks; tone: neutral, success, warning, danger; no states | Level bar in blocks / 8 px track, value at the right / Thin bar, number first | sign-in, settings, files, agent-chat |
| **`Skeleton`** P1 | Grey shape while content loads. | own | `shape`, `lines`, `width` | shape: text, block, circle; no states | No shimmer / Slow shimmer / No shimmer, final positions | sign-in, browse, files, *settings* |
| **`Badge`** P1 | Small status or count; as tint, outline, dot or number. | BU use-render | `children`, `tone`, `appearance`, `icon`, `max` | appearance: tint, outline, solid, dot, count; tone: neutral, accent, success, warning, danger, info; size: md, sm; no states | Grey count without pill; status as dot and word / Pill with tint; dot with ring / Plain number; dot and word | browse, back-office, mail, team-chat, observability |
| **`Tag`** P1 | Value that people attach, filter or remove. | BU use-render | TagGroup; `children`, `color`, `icon`, `onRemove`, `onClick`, `selected` | size: md, sm; color: neutral, c1, c2, c3, c4, c5, c6, c7, c8; hover, focus, disabled, selected | Token with light fill / Rounded box with ring / 24 px pill with colour dot | settings, docs, back-office, mail, observability, data-grid |
| **`Avatar`** P1 | Picture or initials of a person or team; also in a group. | BU avatar | AvatarGroup; `name`, `src`, `size`, `shape`, `status`, `max` | size: md, xs, sm, lg, xl; shape: circle, square; status: none, online, away, busy, offline; loading | Circle, thin edge / Circle with ring / 18 px in rows, group overlaps | article, back-office, board, team-chat |
| **`Card`** P1 | Framed block for one subject; may be a link. | BU use-render | CardMedia, CardHeader, CardTitle, CardDescription, CardAction, CardFooter; `variant`, `padding`, `interactive`, `href` | variant: raised, plain, sunken; padding: md, none, sm, lg; hover, active, focus, selected | Grouped box, barely darker than the page / Sheet on a tray with header strip / Flat, 1 px line, used rarely | todo, browse, analytics |
| **`Item`** P1 | One row: picture, title, text, extra data and actions. | BU use-render | ItemGroup, ItemMedia, ItemActions; `media`, `title`, `description`, `meta`, `actions`, `href`, `size`, `variant` | size: md, sm, lg; variant: plain, outline, muted; hover, active, focus, disabled, selected | 24 px row, or 44 px in group boxes / 40 px with hairline / 44 px without lines, inset hover | settings |
| **`EmptyState`** P1 | Says why there is nothing and what to do; also for errors and no access. | own; Button | `kind`, `icon`, `title`, `description`, `action`, `onRetry` | kind: empty, no-results, error, no-access; size: md, sm, lg; no states | Grey symbol and text, no frame / Bordered box, command line to copy / Two lines of text and one button | all |
| **`Banner`** P1 | Message that stays until solved, for the page, a section or an article. | own; IconButton | `tone`, `title`, `children`, `action`, `onDismiss`, `placement`, `live` | tone: info, success, warning, danger, neutral; placement: section, page, prose; no states | Pale row with symbol / Tint fill, status text / Neutral row, coloured icon | sign-in, article, docs, mail, flowsheet |
| **`Collapsible`** P1 | One heading that opens one panel; browser search finds the closed text. | BU collapsible | `title`, `open`, `onOpenChange`, `actions` | indicator: start, end; hover, active, focus, disabled, open | Triangle before the label / Chevron at the end / Small arrow after the label | pricing, settings, code-editor |
| **`Accordion`** P1 | Stack of collapsible headings. | BU accordion; Collapsible | AccordionItem; `items`, `value`, `onValueChange`, `multiple` | -; hover, active, focus, disabled, open | Rows in one group box / Hairlines / Space only | pricing, code-editor |

### Batch 4: Text, layout and simple tables (14)

Pages may not have own CSS, so without Grid and Container no page with cards or a text column can be built within our rules. The rest is small text that every page repeats.

- **First, in core:** core/format and core/time with cached formatters and one shared timer.
- **Built components to extend:** `Text`: truncate: end, middle or a number of lines, with the full text in a tooltip. `EmptyState`: command: a command line with a CopyButton. `Stack`: Becomes a column below a width, and can hide a child there: pages may not have own CSS.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Heading`** P1 | Heading with a level apart from its size, and an anchor link. | BU use-render | `level`, `size`, `anchor`, `balance` | size: md, sm, lg, xl, display; hover, focus | System display sizes / Inter, tight above 30 px / 15 px semibold is the largest in apps | all |
| **`Link`** P1 | Link in text, or a link that looks like a button. | BU use-render | `href`, `external`, `appearance`, `tone`, `render` | appearance: inline, quiet, button; tone: accent, neutral; hover, active, focus | Accent, underline on hover / Underlined / Text colour with thin underline | all |
| **`Code`** P1 | Short code in a sentence. | own | `children` | -; no states | System mono, no box / Box with hairline / Grey fill, radius 4 | all |
| **`BulletList`** P1 | Bulleted, numbered or check list in the interface. | own | `items`, `ordered`, `marker` | marker: bullet, number, check, icon; no states | System bullets / Small dots / Dashes in grey | *pricing*, *docs* |
| **`Grid`** P1 | Columns that adapt to the width of their container. | own | GridItem; `columns`, `minItemWidth`, `gap`, `align`, `dividers` | gap: md, none, xs, sm, lg, xl; no states | Structural / Structural; hairlines between flush cells / Structural | *browse*, *pricing*, *analytics*, *media-library* |
| **`Container`** P1 | Limits the width of content and centres it. | own | `width`, `padding`, `center` | width: page, prose, form, wide, full; padding: md, none, lg; no states | Structural / Structural / Structural | pricing, *article*, *docs*, *settings* |
| **`AspectRatio`** P1 | Box with a fixed ratio. | own | `ratio`, `children` | -; no states | Structural / Structural / Structural | *browse*, *media-library*, *article* |
| **`Image`** P1 | Picture with ratio, fallback and no layout shift. | own; AspectRatio, Skeleton | `src`, `alt`, `ratio`, `fit`, `fallback`, `priority` | fit: cover, contain; radius: md, none, full; loading, empty | Radius 6 / Radius 8, hairline / Radius 6 | browse, files |
| **`Table`** P1 | Simple HTML table; no virtual rows, no grid keys. | own; ScrollArea | TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption; `density`, `stickyHeader`, `striped`, `sort`, `onSortChange` | density: regular, compact, dense; align: start, end; hover, selected | Stripes, 24 px, no lines / Hairline rows, 40 px / No lines, 36 px | article, docs, registration, back-office, analytics |
| **`DescriptionList`** P1 | Pairs of label and value to read, copy or change. | own; CopyButton | `items`, `columns`, `copyable`, `action`, `missing` | layout: rows, stacked, columns; hover | Right-aligned labels / Two columns with hairlines / Grey label column | registration, back-office, observability |
| **`FormattedNumber`** P1 | Number, money, percent or bytes with stable width; decimals line up. | own | `value`, `format`, `currency`, `unit`, `delta`, `missing`, `tone` | align: start, decimal; empty | Tabular system digits / Inter tabular / Inter tabular | pricing, back-office, analytics, observability, *trading-desk* |
| **`RelativeTime`** P1 | A time in the zone and language of the user: 3 min ago, a date, until due, or a running duration; exact time on hover. | own; Tooltip | `date`, `format`, `threshold`, `live`, `due`, `timeZone` | mode: ago, date, duration, due; no states | Plain text / Dotted underline on hover / Short form, 3m | all, *mail*, *team-chat* |
| **`CopyButton`** P1 | Copies a value; alone, beside the value or as a field. | BU button; IconButton, Tooltip | `value`, `label`, `display`, `masked` | display: icon, inline, field; hover, active, focus, disabled, complete | Icon turns into a check / Value in a mono box / Appears on hover of the value | settings, docs |
| **`VisuallyHidden`** P1 | Text only for screen readers. | own | `children` | -; no states | Structural / Structural / Structural | all |

### Batch 5: Pick, search and command (12)

Combobox is the most common part of all (19 of 20 libraries) and the most wanted in shadcn. The palette, pickers and filters are the same list engine, so they are built once, together. AsyncBoundary is here because these lists load from a server.

- **First, in core:** one option type for Select, Listbox, Combobox, Autocomplete and Menu (value, label, icon, description, keywords); preview parts of Base UI stay inside our files.
- **Built components to extend:** `Select`: Several values, search field, option icons, clear, native picker on phones as an option. `TextField`: Use the InputGroup frame; format for card and account numbers.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`InputGroup`** P1 | Field with text, icons, buttons or menus inside its border. | own; Button | InputGroupAddon, InputGroupText; `children`, `size`, `appearance`, `placement` | placement: inline, block; appearance: form, cell, chip; size: md, xs, sm, lg; focus, disabled, invalid, readonly | Buttons stand beside the well / Addons inside the ring / Addons as grey text inside | registration |
| **`OverflowList`** P1 | Shows what fits, the rest in one +3 popup. | own; Popover, Menu | `items`, `renderItem`, `renderRest`, `maxRows`, `from` | from: end, start; open | +3 as plain text / +3 as badge / +2 as pill | *board*, *mail* |
| **`ShowMore`** P1 | Cuts long content and offers the rest. | BU collapsible | `maxHeight`, `lines`, `count`, `open`, `onOpenChange` | unit: height, lines, items; open | Text button / Button on a fade / Grey text button | *team-chat*, *mail*, *agent-chat*, *browse* |
| **`Highlight`** P1 | Marks matched text, also when it is cut. | own | `text`, `query`, `ranges`, `truncate` | -; no states | Yellow find mark / Tint / Medium weight, no fill | browse |
| **`Listbox`** P1 | Visible list to choose one or more values. | BU listbox | ListboxOption, ListboxGroup; `items`, `value`, `onValueChange`, `multiple`, `footer`, `searchable` | frame: box, plain; multiple: off, toggle, modifier; highlighted, selected, disabled, focus | White box, plus and minus below / Bordered list with checks / Plain list with checks at the right | *settings*, *kit* |
| **`Autocomplete`** P1 | Free text with suggestions. | BU autocomplete; InputGroup | `items`, `loadItems`, `value`, `onValueChange`, `limit`, `mode`, `onSelect` | mode: list, both, inline; size: md, xs, sm, lg; appearance: form, cell, chip; focus, disabled, invalid, readonly, open, highlighted, loading | Combo box with arrow / List below / List below, first item marked | *browse*, *registration* |
| **`Combobox`** P1 | Search and choose one or several values from a list. | BU combobox; InputGroup, Tag | ComboboxChips; `items`, `loadItems`, `value`, `onValueChange`, `multiple`, `creatable`, `renderOption`, `limit`, `mixed`, `command` | appearance: form, cell, chip; size: md, xs, sm, lg; focus, disabled, invalid, readonly, open, highlighted, selected, loading | Field with arrow; tokens inside / Chips inside the ring / Property chip that opens a search list | settings, registration, back-office, board, calendar, agent-chat, analytics, data-grid, workflow |
| **`TagInput`** P1 | Typed text becomes tokens: tags, addresses, invitations. | BU combobox; Combobox | `value`, `onValueChange`, `validate`, `suggest`, `paste`, `maxTags`, `renderTag` | size: md, sm, lg; appearance: form, cell, chip; focus, disabled, invalid, readonly, open, highlighted | Token field, blue tokens / Chips with remove / Pills with remove | settings, mail |
| **`CommandPalette`** P1 | Search and run any command or go anywhere; in a dialog or inline. | BU autocomplete, BU dialog; Kbd, Highlight, Autocomplete | CommandList; `commands`, `modes`, `loadItems`, `recent`, `context`, `placeholder`, `open` | display: dialog, inline; highlighted, disabled, loading, empty | Spotlight size / Tray with footer / 640 px, no scrim | all |
| **`ShortcutSheet`** P1 | All shortcuts, from the command registry, with search. | BU dialog; Kbd, Dialog | `groups`, `open`, `onOpenChange` | -; no states | Two columns in a sheet / Centred dialog / Side panel | all |
| **`Pagination`** P1 | Moves through pages, records or articles; computes the numbers. | own; Select, IconButton | `page`, `pageCount`, `total`, `pageSize`, `onPageChange`, `hasNext`, `kind` | kind: numbers, simple, record, article; hover, active, focus, disabled, selected | Back and forward buttons / Numbers with page size / Arrows only | article, browse, docs, back-office |
| **`AsyncBoundary`** P1 | One switch for loading, empty, error, old and ready; also catches errors that its children throw while drawing. | own; Skeleton, EmptyState, Spinner | `status`, `skeleton`, `empty`, `error`, `onRetry`, `delay`, `updatedAt`, `onError` | status: ready, loading, refreshing, empty, error, stale; loading | Dims old content / Line on top / Line on top | all |

### Batch 6: Complete forms (12)

Finishes what sign-in and settings (wave 1) need, and the real projects list fields first. Everything it uses is ready after batch 5.

- **First, in core:** core/steps, shared by Steps, sign-up and Questionnaire; core/dirty for unsaved changes and the leave guard; core/reorder with its Move menu; in the main entry it drags along one line with own pointer code (FieldArray, EditorTabs, SavedViews).
- **Built components to extend:** `Field`: Show the state saving or failed for one row; lockedReason says why a control is off (policy, role or plan) and links to who can change it.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Form`** P1 | Collects values, checks them and shows server errors at the right field. | BU form; Button | `onSubmit`, `errors`, `validationMode`, `onReset`, `disabled` | -; disabled, loading | No look of its own / No look of its own / No look of its own | sign-in, settings, registration, back-office |
| **`ErrorSummary`** P1 | List of errors with links to the fields; takes the focus. | own; Banner, Link, Form | `errors`, `title` | -; focus | Text with symbol / Danger banner / Danger text, no box | registration |
| **`PasswordField`** P1 | Password with show button, caps lock hint and strength. | BU password-field; InputGroup, Meter | `value`, `onValueChange`, `strength`, `rules`, `autoComplete` | size: md, sm, lg; focus, disabled, invalid, readonly | Eye button outside the well / Eye inside the ring / Word Show | sign-in, settings |
| **`SecretField`** P1 | Token that stays hidden, can be copied without showing, and renewed. | BU password-field; CopyButton, InputGroup | `value`, `onReveal`, `onRotate`, `copyable` | appearance: form, cell; focus, disabled, readonly, loading | Dots with key symbol / Mono box with actions / Mono, actions on hover | sign-in, settings |
| **`OtpField`** P1 | Boxes for a one-time code. | BU otp-field | `length`, `value`, `onComplete`, `kind`, `mask`, `groups` | kind: digits, letters; size: md, lg; focus, disabled, invalid, complete | Square wells / 36 px ringed boxes / Joined boxes | sign-in, settings |
| **`PhoneField`** P3 | Phone number with country. | own; Combobox, InputGroup | `value`, `onValueChange`, `country`, `countries` | appearance: form, cell; size: md, sm, lg; hover, focus, disabled, invalid, readonly | Pop-up plus field / Flagless country code inside / Code as grey text | registration |
| **`SaveBar`** P1 | Shows unsaved changes and saves or resets them. | own; Button | `dirty`, `saving`, `onSave`, `onReset`, `count`, `placement` | placement: bottom, top; loading, complete | Buttons at the bottom right of the window / Sticky strip / Floating pill | settings, back-office |
| **`FieldArray`** P1 | List of repeated field groups. | own; Button, Fieldset | `items`, `onAdd`, `onRemove`, `onMove`, `min`, `max`, `renderItem` | layout: rows, cards; disabled, dragging | Plus and minus under the list / Add button below, remove per row / Quiet plus row | settings, registration, back-office |
| **`Steps`** P1 | Where you are in a task; as line, list or numbers. | own | `steps`, `current`, `onStepChange`, `orientation`, `layout` | orientation: horizontal, vertical; layout: line, list, numbers; hover, focus, disabled, complete, selected, invalid | List at the left as in an installer / Numbers on a line / Dots and words | sign-in, docs, registration, back-office |
| **`InlineEdit`** P1 | Turns text into a field in place. | BU input; TextField, TextArea | `value`, `onCommit`, `onCancel`, `validate`, `selectRange`, `multiline` | trigger: click, key, button; hover, focus, invalid, loading | Finder rename box / Ring on hover / No edge until focus | files, design-canvas |
| **`Rating`** P3 | Shows or asks a score. | BU radio-group | `value`, `onValueChange`, `max`, `allowHalf`, `readOnly`, `icon` | size: md, sm, lg; hover, focus, disabled, readonly, checked | Small stars / Stars in ochre / Stars in text colour | browse |
| **`ShortcutRecorder`** P3 | Records a key combination and warns of clashes. | own; Kbd | `value`, `onValueChange`, `conflicts`, `allowSequence` | size: md, sm; focus, disabled, invalid, active | Well with symbols / Ringed box with caps / Caps, blinking while recording | settings |

### Batch 7: App frame and navigation (13)

A resizable frame with panes is a priority 1 need of all four React projects. Site parts are here too, because article and sign-in are in the first page wave.

- **First, in core:** sticky offset stack in AppShell and SiteShell; divider look shared by AppShell and SplitView.
- **Built components to extend:** `AppShell`: Places for StatusBar, a bottom panel, a strip under the toolbar for filters and bulk actions, and a list column; same divider keys as SplitView; a thin busy line while a route loads. `Sidebar`: Footer slot; favourites section.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`SplitView`** P1 `./split-view` | Panes with dividers that can be dragged, folded and remembered. | react-resizable-panels | SplitPane; `orientation`, `storageKey`, `onLayoutChange`, `min`, `max`, `collapsible` | orientation: horizontal, vertical; hover, active, focus, dragging | 1 px line, wide invisible grip / Line with grip on hover / Gap; 2 px line on hover | mail, agent-chat, code-editor, observability, traces, media-timeline |
| **`SidePanel`** P1 | Detail beside the page, with its own URL; a drawer on phones. | own; Drawer | `open`, `onClose`, `width`, `title`, `actions` | side: end, start; dragging | Third pane with line / 300 px rail / Card inside the panel | settings, back-office, board, team-chat, agent-chat, observability, flowsheet |
| **`Inspector`** P1 | Properties of the selection in foldable groups. | own; Collapsible, Field | InspectorSection, PropertyRow; `title`, `mixed`, `empty`, `columns` | density: compact, regular; empty | Small controls, label at the right / Cards in the rail / Grey labels, values as chips | back-office, files, calendar, workflow, design-canvas, media-timeline |
| **`StatusBar`** P1 | Thin line of facts and small controls below the content. | own | StatusBarItem; `start`, `end`, `label` | -; hover, active, focus | Centred text / Mono text, dots / 11 px grey text | files, code-editor, observability, trading-desk |
| **`FloatingPanel`** P1 | Panel above the page that does not block it; may be moved, sized and minimised. | BU dialog; IconButton | `title`, `position`, `onPositionChange`, `resizable`, `minimizable`, `anchor` | anchor: window, element, selection; size: md, sm, lg; dragging, focus | Utility panel with small title bar / Card with header strip / Overlay with radius 12 | media-library, mail, design-canvas |
| **`NavRail`** P1 | Narrow strip for the top level, with counts; at the bottom on phones. | own; Tooltip, Badge | NavRailItem; `items`, `value`, `onValueChange`, `label` | side: start, end, bottom; hover, active, focus, selected | Coloured tiles / Icons with edge mark / Icons, fill when selected | files, team-chat, code-editor, observability |
| **`NavigationMenu`** P3 | Website menu with large panels. | BU navigation-menu; Link | `items`, `orientation` | orientation: horizontal, vertical; hover, focus, open, selected | Plain text, wide panel / Tray panel with hairlines / Small panel, no animation | pricing |
| **`Menubar`** P3 | Row of menus as in a desktop app. | BU menubar, BU menu; Menu | `menus`, `commands` | -; highlighted, disabled, open | 24 px bar, accent highlight / 36 px bar / 28 px pills | code-editor |
| **`TableOfContents`** P1 | Headings of the page, marks where you read. | own; Link | `items`, `activeId`, `maxLevel` | -; hover, focus, selected | Plain list / Line at the left with moving mark / Grey list, active in text colour | article, browse, docs |
| **`SiteShell`** P1 | Frame of a website: header, content, aside, footer. | own; Container, Drawer | SiteHeader, SiteFooter, SiteSection; `brand`, `nav`, `actions`, `aside`, `footer`, `sticky` | width: page, wide; open | Solid header, no window frame / Hairline rails and dots / Quiet header | article, pricing, browse, docs, registration |
| **`FocusShell`** P1 | One centred task, such as signing in; one or two columns. | own; Container | `brand`, `title`, `description`, `children`, `aside`, `legal` | columns: one, two; no states | Small window / Card on a dotted ground / Text and fields, no card | sign-in |
| **`NotificationCenter`** P2 | Past notices with unread marks behind a bell. | BU popover; Popover, Item, RelativeTime, Tabs | `items`, `unread`, `onRead`, `onReadAll`, `filter` | -; open, empty | Group boxes by day / List with tabs / Grouped list, no lines | *board*, *team-chat*, *back-office*, *observability* |
| **`EditorTabs`** P3 | Open documents: close, reorder, unsaved mark, preview. | BU tabs; Tabs, ContextMenu | `tabs`, `value`, `onClose`, `onReorder`, `overflow` | -; hover, active, focus, selected, dragging | Square 28 px document tabs / Tabs with top line / Pills with close on hover | code-editor |

### Batch 8: Lists, trees and data tables (14)

The dense data table is priority 1 in three of the real projects, and shadcn has only a guide for it. List, Tree and DataTable share selection, virtual rows and the filter parts.

- **First, in core:** core/selection; core/collection (virtual rows); core/table on TanStack v9; core/tree shaped like the open Base UI tree pull request; core/reorder between lists, on the drag package; linked selection; core/history (undo), first used by EditableList.
- **Built components to extend:** `Sidebar`: Takes a Tree or SortableList as child for deep or movable rows. It must not import them, or the main entry would need the drag package.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`List`** P1 `./list` | Large list of records: groups, selection, keys, virtual rows, load more, follow the end. | @tanstack/react-virtual, own; Item, Skeleton | ListItem, ListGroupHeader; `items`, `getKey`, `renderItem`, `groups`, `selection`, `onOpen`, `lines`, `anchor`, `follow` | rowHeight: 24, 20, 28, 32, 40; selection: none, single, multiple; hover, active, focus, selected, disabled, dragging, loading, empty | Accent row, neighbours join / Hairline rows / No lines, tinted group headers | back-office, board, mail |
| **`StatusIcon`** P1 | State of a work item or a run, by shape and colour. | own | `status`, `progress`, `label` | status: backlog, todo, active, review, done, cancelled, failed; size: md, sm; no states | Filled symbols / Outline icons / Ring that fills up | data-grid, workflow, *board*, *todo* |
| **`BulkActionBar`** P1 | Acts on all selected rows; says how many. | own; Toolbar, Menu | `count`, `total`, `onSelectAll`, `onClear`, `commands` | placement: floating, inline; no states | Strip above the list / Replaces the table header / Floating pill at the bottom | back-office, mail |
| **`Tree`** P1 `./tree` | Nested rows that open and close, with drag and lazy children. | @atlaskit/pragmatic-drag-and-drop, @atlaskit/pragmatic-drag-and-drop-hitbox, own; List | TreeItem; `items`, `getChildren`, `expanded`, `onExpandedChange`, `selection`, `onMove`, `loadChildren`, `renderItem` | rowHeight: 24, 20, 28, 32, 40; variant: plain, nav; hover, active, focus, selected, open, dragging, target, loading | Triangles, stripes / Guide lines, 32 px / Guide lines from level 2 | browse, docs, files, code-editor, flowsheet, data-grid, design-canvas, media-timeline |
| **`DataTable`** P1 `./table` | Table for work: sort, size, freeze, group, select, edit, many rows; also with nested rows. | @tanstack/react-table, @tanstack/react-virtual; List, Checkbox, ContextMenu | DataTableToolbar, BarCell, SummaryRow; `columns`, `data`, `getRowId`, `sorting`, `selection`, `columnState`, `getChildren`, `onCellEdit`, `rowCommands`, `renderDetail`, `status` | rowHeight: 32, 20, 24, 28, 40; lines: rows, grid, none; selection: none, rows, cells; hover, active, focus, selected, loading, empty, dragging, invalid, readonly | Stripes, 24 px, 11 px header / Hairlines, 40 px, header strip / No stripes, 32 px, joined selection | settings, back-office, files, agent-chat, analytics, observability, data-grid, traces, trading-desk |
| **`ColumnPicker`** P2 `./table` | Shows, hides and orders columns. | own; Popover, SortableList, Checkbox | `columns`, `value`, `onValueChange`, `onReorder` | -; dragging | Rows with check marks / Rows with grips / Property chips on or off | back-office, observability, data-grid |
| **`SortableList`** P2 `./tree` | List that people can put in order, also with keys. | @atlaskit/pragmatic-drag-and-drop, @atlaskit/pragmatic-drag-and-drop-hitbox | SortableItem, DragHandle; `items`, `onReorder`, `renderItem`, `handle`, `canDrop` | orientation: vertical, horizontal; hover, focus, dragging, target | Accent line where it lands / Grip icon, 2 px line / Grip visible on hover, 2 px line | media-library, *settings* |
| **`FilterBar`** P1 | Active filters as chips that can be changed part by part. A field can bring its own editor, so dates (./date, batch 9) need no import here. | own; Combobox, Menu | FilterChip; `fields`, `value`, `onValueChange`, `onSave` | -; hover, focus, open, invalid | Tokens in the search field / Row of ringed buttons / Blocks of four parts in a strip | browse, back-office, board, analytics |
| **`FilterBuilder`** P2 | Rules with AND and OR, with a text mode. | own; FilterBar, Select | `fields`, `value`, `onValueChange`, `textMode`, `maxDepth` | mode: rows, text; invalid, disabled | Rows with plus and minus / Card with preview line / Rows in a popover | browse, back-office, board, data-grid, workflow |
| **`FacetList`** P2 | Values with counts, to include or exclude, also with the keys = and -. | own; Checkbox, ShowMore, Slider | `facets`, `value`, `onInclude`, `onExclude`, `searchable`, `range` | -; hover, focus, selected, loading | Plain groups with checks / Bordered panel with bars / Grey counts, no lines | browse, observability |
| **`DisplayOptions`** P2 | How a list looks: layout, groups, order, visible properties. | BU popover; Popover, Select, SegmentedControl | `value`, `onValueChange`, `layouts`, `groupings`, `properties`, `onReset` | -; open | Menu with checks / Popover with form rows / Popover with chips | board |
| **`SavedViews`** P2 | Named sets of filters and display options; marks a view that was changed. | own; Tabs, Menu | `views`, `value`, `onValueChange`, `onSave`, `onShare` | -; selected, dragging | Segmented / Tabs above the table / Pills | browse, back-office, board, data-grid |
| **`Sparkline`** P1 | Tiny trend in a row, cell or tile; own SVG, so no chart package. | own | `points`, `type`, `tone`, `label` | type: line, bar, area; no states | 1.5 px line / Line with end dot / 1.5 px grey line | back-office, analytics, flowsheet |
| **`EditableList`** P2 `./tree` | List that is itself the editor: Enter adds, Tab indents, paste makes rows. | own; Checkbox, SortableList | `items`, `onChange`, `renderRow`, `levels`, `newRow` | -; focus, dragging, selected, checked | Round check marks / Rows with hairline / Rows without lines | todo |

### Batch 9: Dates and times (8)

Time picker is the most voted open request of shadcn. One granularity prop replaces about ten separate pickers. Move it before batch 7 if the todo page starts first.

- **First, in core:** core/time: ranges, zones, typed input such as next friday; no import from Base UI internals.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Calendar`** P2 `./date` | Month grid to choose a day, several or a range; also months and years. | react-day-picker, date-fns, @date-fns/tz | CalendarDay; `mode`, `value`, `onValueChange`, `granularity`, `min`, `max`, `disabled`, `weekStartsOn`, `weekNumbers`, `marks` | mode: single, multiple, range; granularity: day, month, quarter, year; hover, focus, selected, disabled | Small grid, today in red text / 36 px cells with ring / 28 px cells | registration, calendar |
| **`DateField`** P2 `./date` | Date typed in parts. | own | `value`, `onValueChange`, `min`, `max`, `granularity`, `timeZone` | appearance: form, cell, chip; size: md, xs, sm, lg; granularity: day, hour, minute; hover, focus, disabled, invalid, readonly | Segments with stepper / Segments in the ring / Segments, no edge until focus | todo, registration, calendar, analytics |
| **`TimeField`** P2 `./date` | Time typed in parts, or chosen from a list of times; 12 or 24 hours by locale. | own; DateField | `value`, `onValueChange`, `step`, `min`, `max`, `timeZone`, `options` | appearance: form, cell, chip; size: md, xs, sm, lg; hover, focus, disabled, invalid, readonly | Segments with stepper / Segments in the ring / Segments, no edge until focus | calendar, analytics |
| **`DatePicker`** P2 `./date` | Date, with or without time, from a field and a popup. | BU popover, react-day-picker; Calendar, DateField, TimeField, Popover | `value`, `onValueChange`, `granularity`, `presets`, `min`, `max`, `timeZone`, `parse` | granularity: day, minute, month, quarter, year; appearance: form, cell, chip; size: md, xs, sm, lg; hover, focus, disabled, invalid, readonly, open | Field with calendar popover / Button that opens a card / Chip | calendar, analytics |
| **`DateRangePicker`** P2 `./date` | First and last day, with presets. | BU popover, react-day-picker; DatePicker | `value`, `onValueChange`, `presets`, `min`, `max`, `months` | months: two, one; appearance: form, chip; size: md, sm, lg; hover, focus, disabled, invalid, open | Two fields / Presets left, two months right / Chip with presets first | calendar, analytics |
| **`TimeRangePicker`** P2 `./date` | Period of a whole page: last 3 hours, own range, live, step back. | BU popover; DateRangePicker, ButtonGroup | `value`, `onValueChange`, `presets`, `live`, `onShift`, `timeZone`, `limit` | size: md, sm; hover, focus, open, pressed | Pop-up with arrows / Button group with presets / Pill with key hints | analytics, observability |
| **`SlotPicker`** P4 `./date` | Free times to book, by day. | own; Calendar, RadioGroup | `slots`, `value`, `onValueChange`, `timeZone`, `duration` | -; hover, focus, selected, disabled, loading, empty | Calendar and list / Two columns of buttons / List of times | registration |
| **`RecurrenceEditor`** P3 `./date` | Repeats: every second Tuesday until May. | own; Select, NumberField, ToggleGroup, DatePicker | `value`, `onValueChange`, `start` | -; invalid | Sentence with pop-ups / Form rows / Compact rows | calendar |

### Batch 10: Files, pictures and colour (13)

Dropzone and colour picker are among the most wanted parts that shadcn does not have. Attachment is needed before the conversation batch.

- **First, in core:** core/upload (queue, retry, folder drop); core/pointer for two-axis drag.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`FileButton`** P2 | Button that opens the file dialog. | BU button; Button | `accept`, `multiple`, `folder`, `onFiles`, `children` | -; hover, active, focus, disabled, loading | Push button / Secondary button / Ghost button | *mail*, *team-chat*, *agent-chat*, *settings*, *back-office* |
| **`Dropzone`** P2 | Area that takes files by drop, paste or click. | own; FileButton | `accept`, `maxSize`, `onFiles`, `onReject`, `disabled`, `fullPage` | size: md, sm, lg; scope: area, page; hover, focus, disabled, invalid, target | Blue edge when over / Dashed line on dots / Thin dashed line | registration, back-office, files |
| **`Attachment`** P2 | File or picture with name, state and actions; also as upload list. | own; Progress, FileIcon, IconButton | AttachmentGroup; `name`, `size`, `type`, `src`, `status`, `progress`, `onRemove`, `onRetry` | status: ready, waiting, uploading, processing, failed; layout: row, tile, chip; hover, focus, selected, loading, invalid | Large file icon and name / Row with progress line / Chip or small tile | back-office, files, mail, team-chat |
| **`ImageField`** P3 | One picture in a form: drop, paste, replace, clear. | own; Dropzone, Avatar, Menu, ImageCropper | `value`, `onValueChange`, `shape`, `crop`, `maxSize` | shape: square, circle, wide; hover, focus, disabled, invalid, target, loading | Image well / Preview in a ring / Round or square preview, no edge | *settings* |
| **`ImageCropper`** P4 | Cuts a picture to a frame. | own; Slider, Dialog | `src`, `ratio`, `shape`, `zoom`, `onCrop` | shape: free, square, circle; dragging | Sheet with slider / Dialog with ratio buttons / Dialog with slider | *settings*, *design-canvas* |
| **`FileIcon`** P2 | Icon for a kind of file or folder. | own | `name`, `kind`, `size` | size: md, xs, sm, lg, xl; no states | Page with folded corner / Line icon with letters / Line icon | browse, files |
| **`Carousel`** P3 | Row of cards or slides; scroll snap, buttons, dots. | own; IconButton | CarouselItem; `label`, `itemsPerView`, `onIndexChange`, `loop`, `controls` | controls: buttons, dots, both, none; orientation: horizontal, vertical; disabled | Arrow on hover at the side / Buttons in the header / Buttons in the header | media-library, *browse* |
| **`QuickLook`** P2 | Large preview of the focused thing; arrows go to the next one. | BU dialog; Dialog, Carousel | `items`, `index`, `onIndexChange`, `renderPreview`, `zoom`, `actions` | mode: peek, dialog; loading | Quick Look window / Dialog with dark ground / Peek card, focus stays in the list | files, team-chat |
| **`CollectionGrid`** P3 `./list` | Grid of icons or pictures with two-way keys, box selection and zoom. | @tanstack/react-virtual; List, Image | CollectionItem; `items`, `renderItem`, `itemSize`, `groups`, `selection`, `layout`, `onOpen` | layout: icons, tiles, masonry, edge; hover, focus, selected, dragging, target, loading | Label under the icon, blue name / Cards with hairline / Tight tiles | media-library, files |
| **`SwatchPicker`** P2 | Choose one colour from a small set. | BU radio-group, BU radio | Swatch; `colors`, `value`, `onValueChange`, `allowNone` | shape: circle, square; size: md, sm; hover, focus, disabled, checked | Row of dots / Squares with check / Dots with ring | *todo*, *calendar*, *board*, *settings* |
| **`ColorPicker`** P2 | Colour by area, sliders, numbers, swatches or eyedropper. | BU slider, own; SwatchPicker, NumberField, Slider | ColorArea, ColorSlider; `value`, `onValueChange`, `alpha`, `format`, `swatches`, `eyedropper` | format: hex, rgb, hsl, oklch; dragging, focus | Panel with tabs / Card with inputs below / Compact, hex first | settings, design-canvas |
| **`ColorField`** P2 | Field that shows a colour and opens the picker. | BU popover; ColorPicker, Popover, TextField | `value`, `onValueChange`, `alpha`, `format`, `swatches` | appearance: form, cell, chip; size: md, xs, sm, lg; hover, focus, disabled, invalid, open | Colour well / Swatch inside the ring / Dot and hex | settings, design-canvas |
| **`CompareSlider`** P4 | Two layers with a divider: before and after. | own | `before`, `after`, `value`, `onValueChange`, `orientation` | orientation: horizontal, vertical; focus, dragging | Round knob / Line with grip / Thin line | *compare* |

### Batch 11: Reading and code (12)

Markdown, code and logs are priority 2 needs of three projects. Prose and CodeBlock are also in the article page of the first wave.

- **First, in core:** highlight is a function that the app passes in, so no highlighter is bundled; core/transcript (keep place, follow the end, add history); print layer.
- **Built components to extend:** `Banner`: Used inside Prose as a callout.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Prose`** P2 | Styles plain HTML that we do not control. | own | ProseNote, InfoBox; `children`, `size`, `measure`, `excludeSelector` | size: md, sm, lg; measure: normal, wide, none; no states | 17 px reading size / 16 px with hairlines / 15 px, quiet | article, docs, team-chat |
| **`Markdown`** P2 `./markdown` | Markdown drawn with our own components, also while it streams. Parser choice ASSUMED: use the tokens of marked and never its HTML output. Prototype first. | marked; Prose, CodeBlock, Table, Link | `children`, `streaming`, `components`, `onLink` | size: md, sm, lg; loading | As Prose / As Prose / As Prose | agent-chat |
| **`CodeBlock`** P2 | Code or terminal text with title, lines, marks, copy and tabs for languages. | own; CopyButton, Tabs, ShowMore | `code`, `lang`, `highlight`, `title`, `tabs`, `lineNumbers`, `startLine`, `highlightLines`, `maxHeight`, `wrap`, `actions` | size: md, sm; variant: code, terminal; hover, focus | Soft fill, no edge / Tray with header strip / 1 px line, small header | article, docs, agent-chat |
| **`DiffView`** P3 | Two versions of a text, side by side or in one column, with actions per part. | own; CodeBlock | DiffHunk; `before`, `after`, `mode`, `lang`, `highlight`, `onStage`, `comments` | mode: split, unified; size: md, sm; hover, selected | Soft green and red / Signs and tints / Bars at the edge | agent-chat, code-editor |
| **`JsonTree`** P2 | Structured data that opens level by level. | own; CopyButton | `value`, `defaultDepth`, `onFilter`, `search`, `copyable` | size: md, sm; hover, focus, open, selected | System mono / Syntax colours, guide lines / Grey keys | docs, back-office, agent-chat, observability, data-grid |
| **`LogView`** P2 `./list` | Log or terminal lines: level, time, follow, pause, wrap. | @tanstack/react-virtual; List | LogRow; `store`, `columns`, `follow`, `onFollowChange`, `wrap`, `highlight`, `selection`, `ansi` | density: dense, regular; wrap: off, on; hover, focus, selected, loading, empty | Console look, 20 px / Level bar at the left / Level as short word | code-editor, observability, workflow |
| **`StackTrace`** P3 | Error with its frames; own code first. | own; Collapsible, CopyButton | `error`, `frames`, `onOpenFrame`, `collapseLibraries` | -; open, hover, focus | Mono list / Card with danger line / Grey library frames | board |
| **`Figure`** P3 | Picture, table or chart with number and caption. | own; Image | `children`, `caption`, `number`, `align`, `zoom` | align: center, start, end, wide; no states | Caption centred / Caption left, hairline / Caption grey | article |
| **`Citation`** P2 | Source mark in a sentence with preview, and the list of sources. | BU preview-card; HoverCard, Link | CitationList; `number`, `source`, `href`, `items` | style: number, name; hover, focus, open | Small raised number / Numbered badge / Name in a pill | article, agent-chat |
| **`Timeline`** P2 | Dated events of a record or a project, with actors, changes and replies. | own; Avatar, RelativeTime | TimelineItem; `items`, `groupBy`, `density`, `renderItem`, `onReply` | density: regular, compact; line: on, off; open | Icons in a column / Rail with dots / Small icons, one line per event | docs, back-office, board |
| **`ParameterList`** P3 | API parameters with type, required mark and nested levels. | own; Badge, Collapsible | `items`, `defaultDepth`, `anchor` | -; open, target | Rows in a box / Hairline rows, mono names / Names and grey types | docs |
| **`PrintLayout`** P4 | Pages on paper: head, foot, page breaks, repeated table head. | own; Table | PageBreak; `size`, `margin`, `header`, `footer` | size: a4, letter; no states | White sheet with shadow / White sheet with ring / White sheet | registration |

### Batch 12: Conversation and agents (11)

Two of the four React projects are chats and one is an agent app. shadcn added these parts in 2026, so people now expect them.

- **First, in core:** core/caret-popup (needs a prototype); jump to a linked message in core/transcript.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Transcript`** P2 `./list` | Scroll area for messages that keeps its place while text streams and history loads. | @tanstack/react-virtual; ScrollArea | TranscriptItem, JumpToLatest, TypingIndicator; `items`, `getKey`, `renderItem`, `follow`, `onReachStart`, `anchorId`, `unreadCount` | -; loading | Centred date marks / Full width rows / Full width, narrow column | team-chat, agent-chat, observability |
| **`Message`** P2 | One message: author, content, state and actions. | own; Avatar, RelativeTime, Toolbar | MessageGroup, MessageActions; `author`, `time`, `align`, `status`, `actions`, `edited`, `children` | align: start, end; status: sent, sending, failed, deleted; tone: neutral, muted, danger; hover, focus, selected, target | Bubbles, tail-less / Rows with hairline / Plain text, name above | team-chat, agent-chat |
| **`Marker`** P2 | Line or note between messages: day, unread, event, checkpoint. | own | `kind`, `children`, `action`, `busy` | kind: note, date, unread, checkpoint; loading | Small centred text / Line with label / Label at the left | team-chat |
| **`Composer`** P2 | Field to write and send, with files, mentions, model and stop. | own; MentionField, Attachment, FileButton, InputGroup | ComposerActions; `value`, `onSubmit`, `onStop`, `busy`, `attachments`, `suggest`, `actions`, `placeholder`, `maxRows` | layout: stacked, inline; size: md, sm; focus, disabled, loading, target | Round field, send at the right / Card with bar below / Field with bar below, key hints | board, team-chat, agent-chat |
| **`MentionField`** P2 | Text area where @, # and / open suggestions and insert a token. | BU autocomplete, own; TextArea, Autocomplete | `value`, `onValueChange`, `triggers`, `loadItems`, `renderToken` | appearance: form, cell, chip; focus, disabled, invalid, readonly, open, highlighted | Blue tokens / Tint tokens / Tokens in accent text | mail |
| **`EmojiPicker`** P3 `./emoji` | Search and choose an emoji. | BU combobox, emojibase-data; Popover | `onSelect`, `recent`, `skinTone`, `custom` | -; highlighted, hover, empty, loading | Small popover / Card with ring / Dense grid | team-chat |
| **`ReactionBar`** P3 `./emoji` | Reactions with counts under a message. | BU toggle; EmojiPicker, OverflowList | `reactions`, `onToggle`, `onAdd`, `max` | -; hover, active, focus, pressed | Small pills at the bubble / Ringed pills / Pills | team-chat |
| **`PromptSuggestions`** P2 | Ready texts to send with one click. | own; Button, ScrollArea | `items`, `onSelect`, `layout` | layout: row, grid; hover, active, focus, disabled | Buttons in a row / Cards with icon / Plain lines | *agent-chat* |
| **`ActivityTrace`** P2 | Steps of an agent or a job: thinking, tools, plan, tests, sub-agents. | own; Collapsible, CodeBlock, JsonTree, StatusIcon | TraceStep; `steps`, `status`, `duration`, `renderDetail`, `defaultOpen`, `now` | kind: step, thinking, tool, plan, agent; status: pending, running, waiting, done, failed, cancelled; hover, focus, open, loading | Indented lines with symbols / Bordered rows as in a log / 28 px lines, grey icons | agent-chat |
| **`ApprovalRequest`** P2 | Asks to allow or refuse an action; never steals the focus. | own; Button, Kbd, CodeBlock | `title`, `detail`, `onApprove`, `onDeny`, `scopes`, `status` | status: open, approved, denied, expired; risk: normal, high; focus, loading | Box with two buttons / Banner with details / Row with key hints | agent-chat |
| **`Questionnaire`** P2 | Questions one by one, with choices or free text. | own; RadioGroup, CheckboxGroup, Steps | `questions`, `value`, `onValueChange`, `onSubmit`, `onSkip` | layout: steps, page; focus, invalid, complete | Sheet with radio buttons / Card with progress / Plain list | agent-chat |

### Batch 13: Charts and dashboard parts (13)

Stat tiles, line, bar, sparkline, meter and heatmap are priority 2 needs of three projects.

- **First, in core:** core/chart: scales, min and max per pixel column, linked crosshair; sequential and diverging colour tokens (C8 in linear.md).
- **Built components to extend:** `Card`: Panel look for dashboards, with menu and status.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`ChartFrame`** P2 `./chart` | Axes, grid, legend, tooltip, states and table fallback for every chart. | d3-scale, d3-array; Skeleton, EmptyState, Table | ChartLegend, ChartTooltip, ChartTable; `label`, `description`, `height`, `xScale`, `yScale`, `series`, `syncId`, `status`, `tableFallback` | status: ready, loading, empty, error; legend: top, bottom, none; loading, empty, hover | Light grid, 11 px labels / Dashed grid, legend with values / Value axis at the right | analytics, observability |
| **`TimeSeriesChart`** P2 `./chart` | Lines, areas and bars over time, mixed, stacked, live. | d3-shape; ChartFrame | `series`, `stacked`, `markers`, `thresholds`, `incompleteAfter`, `buffer`, `window`, `onRangeSelect` | type (per series): line, area, bar; curve: linear, step, monotone; hover, selected | Lines with light fill / 2 px lines, late data dashed / 2 px lines, no fill | agent-chat, analytics, observability, flowsheet |
| **`BarChart`** P2 `./chart` | Bars per category: grouped, stacked, negative, sideways. | d3-shape; ChartFrame | `data`, `series`, `orientation`, `stacked`, `showValues`, `format`, `onSelect` | orientation: vertical, horizontal; hover, selected | Radius 2 / Radius 2, hairline base / Others fade on hover | analytics |
| **`Histogram`** P2 `./chart` | How often values occur, with a brush. | d3-array; ChartFrame | `buckets`, `stackBy`, `brush`, `onBrushChange` | -; hover, selected, dragging | Grey bars, accent range / Bars by level / Thin bars | observability |
| **`ScatterChart`** P3 `./chart` | Points on two number axes, with percentile lines. | d3-scale; ChartFrame | `points`, `x`, `y`, `size`, `percentiles`, `onSelect`, `onBrush` | -; hover, selected | Filled dots / Ringed dots / Small dots, lines for 50 and 95 percent | *traces*, *analytics* |
| **`Heatmap`** P2 `./chart` | Values as colour in a grid; also retention tables. | d3-scale; ChartFrame | `cells`, `xLabels`, `yLabels`, `scale`, `showValues`, `format` | kind: grid, retention, calendar; hover, selected | Radius 2 cells / Flush cells with hairline / Cells with 2 px gap | analytics |
| **`FunnelChart`** P3 `./chart` | Loss from step to step. | d3-scale; ChartFrame | `steps`, `compare`, `format` | orientation: horizontal, vertical; hover | Bars with share / Bars with loss between / Bars with numbers first | analytics |
| **`PieChart`** P3 `./chart` | Shares of one whole; with a hole it is a donut, with a label in the centre. After `maxSlices` the rest becomes one slice "Other". | d3-shape; ChartFrame | `data`, `hole`, `centerLabel`, `showValues`, `maxSlices`, `format`, `onSelect` | shape: pie, donut; hover, selected | Soft slices, legend at the side / Slices with hairline gaps, legend with values / Thin ring, others fade on hover | none yet: shown in the kit |
| **`Stat`** P2 | One number with label, change and trend; also as a strip or selectable tiles. | own; FormattedNumber, InfoTip, Card | StatGroup; `label`, `value`, `format`, `delta`, `better`, `trend`, `info`, `selected`, `onClick` | size: md, sm, lg; better: up, down, neutral; hover, focus, selected, loading | Large number, grey label / Strip in one tray, split by hairlines / Number in text size, no box | todo, analytics, observability |
| **`BarList`** P2 | Ranked list with a bar behind each value; include or exclude. | own; ShowMore, FormattedNumber | `items`, `max`, `format`, `onInclude`, `onExclude`, `limit` | -; hover, focus, selected | Accent bar, light / Bar with hairline / Grey bar | analytics |
| **`StatusGrid`** P2 | Many states at once as small blocks, in groups; also uptime. | own; Tooltip | `cells`, `groups`, `onSelect`, `label` | size: sm, md, lg; hover, focus, selected | Rounded blocks / Flush blocks / Blocks with gap | observability |
| **`RangeIndicator`** P2 | Value against its normal range, limits and target; one line high. | own | `value`, `min`, `max`, `low`, `high`, `target`, `flag` | size: sm, md; flag: none, low, high, critical; no states | Level bar with ticks / Track with band / Thin line with mark | analytics, observability, flowsheet |
| **`PanelGrid`** P2 `./board` | Dashboard panels that people can move and size, in sections. | @atlaskit/pragmatic-drag-and-drop; Card, Menu | Panel, PanelSection; `layout`, `onLayoutChange`, `editable`, `columns` | variant: card, flush; dragging, target, focus, loading | Group boxes / One tray split by hairlines / Panels with 1 px line | analytics, observability |

### Batch 14: Live data, time and traces (10)

The observability app is the first Switchyard user; logs, alerts and traces are its core.

- **First, in core:** core/time-axis, core/alert-state, canvas text cache.
- **Built components to extend:** `LogView`: Histogram and facets linked through the store, not by import. `DataTable`: Waterfall cell, exported by ./trace, so ./table does not need it.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`QueryBar`** P2 | Search language with tokens, suggestions and the place of an error. | BU autocomplete, own; MentionField, Kbd | `value`, `onValueChange`, `grammar`, `suggest`, `error`, `onRun` | size: md, lg; focus, invalid, open, highlighted, loading | Search field with tokens / Mono field in the ring / Mono, inline hints | settings, observability |
| **`AlertList`** P2 `./list` | Alerts with life cycle: open, seen, snoozed, solved; groups bursts. | own; List, StatusIcon, RelativeTime, Menu | `alerts`, `onAcknowledge`, `onSnooze`, `groupBy` | status: open, acknowledged, snoozed, resolved; hover, focus, selected, loading, empty | Rows with symbol / Rows with level bar / Grouped rows | observability |
| **`LiveValue`** P3 | Value that changes often; marks the change without moving anything. | own; FormattedNumber | `value`, `format`, `previous`, `stale` | trend: none, up, down; hover | Short tint / Short tint / Short text colour | trading-desk |
| **`StateTimeline`** P3 `./chart` | States over time as coloured blocks, one row per thing. | d3-scale; ChartFrame | `rows`, `range`, `onSelect` | size: sm, md; hover, selected | Rounded blocks / Flush blocks / Blocks with gap | analytics |
| **`TimelineViewport`** P2 `./trace` | Shared time axis with zoom, pan, ruler and tracks; base of all time views. | own; ScrollArea | TimelineTrack, TimeRuler; `range`, `onRangeChange`, `tracks`, `minZoom`, `maxZoom`, `unit` | unit: time, frames, samples; dragging, focus | Ruler with small ticks / Ruler with hairlines / Ruler with labels only | traces, media-timeline |
| **`OverviewBrush`** P3 `./trace` | Small picture of the whole with a window to move. | own; TimelineViewport | `range`, `onRangeChange`, `renderOverview` | -; dragging, focus | Rounded window / Window with grips / Window with 2 px edge | traces |
| **`TraceWaterfall`** P2 `./trace` | Spans of a request as nested bars. | own; Tree, TimelineViewport | `spans`, `selection`, `onSelect`, `range`, `collapsed` | rowHeight: 24, 20, 28; hover, focus, selected, open | Rounded bars / Bars with hairline rows / Thin bars | traces |
| **`FlameGraph`** P3 `./trace` | Stacks as boxes; width is time. | own; TimelineViewport | `frames`, `selection`, `onSelect`, `search`, `direction` | direction: down, up; rowHeight: 20, 24; hover, focus, selected | Canvas; design colours / Canvas; design colours / Canvas; design colours | traces |
| **`SankeyChart`** P4 `./chart` | Flows between stages. d3-sankey brings second, old copies of d3-array and d3-shape; write the layout ourselves if it is built. | d3-sankey; ChartFrame | `nodes`, `links`, `format`, `onSelect` | -; hover, selected | Soft bands / Bands with hairline nodes / Grey bands, colour on hover | *analytics* |
| **`Treemap`** P4 `./chart` | Nested boxes sized by value. | d3-hierarchy; ChartFrame | `data`, `format`, `onZoom`, `colorBy` | -; hover, focus, selected | Radius 2 boxes / Flush boxes / Boxes with gap | *files*, *analytics* |

### Batch 15: Work apps (11)

Board, calendar, mail and editor reuse lists, menus and dates; each has at least one page. Board, code editor and diff are priority 3 needs of a real project.

- **First, in core:** code editor in a shadow root because of strict CSP.
- **Built components to extend:** `List`: Mail rows: lines, unread, swipe actions.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`PriorityIcon`** P3 | Urgent, high, medium, low or none. | own | `priority`, `label` | priority: none, low, medium, high, urgent; size: md, sm; no states | Exclamation marks / Arrows / Bars that fill | *board* |
| **`Board`** P3 `./board` | Cards in columns, moved by drag or menu; limits and sub-groups. | @atlaskit/pragmatic-drag-and-drop, @tanstack/react-virtual; SortableList, Item | BoardColumn, BoardCard; `columns`, `items`, `groupBy`, `subGroupBy`, `renderCard`, `onMove`, `limit`, `collapsed` | -; hover, focus, selected, dragging, target, loading, empty | Group boxes, white cards / Trays with sheets / Sunken columns, flat cards | board |
| **`EventCalendar`** P3 `./date` | Calendar with events: day, week, month, year. | date-fns, @date-fns/tz; Calendar, Popover | CalendarEvent; `view`, `date`, `events`, `onChange`, `onCreate`, `timeZone`, `weekStartsOn`, `step` | view: week, day, month, year; hover, focus, selected, dragging | Tinted blocks, red now line / Blocks with ring / Blocks with colour edge | calendar |
| **`RoadmapView`** P4 `./trace` | Projects as bars on a time axis with milestones. | own; TimelineViewport | `items`, `groups`, `range`, `onChange` | zoom: month, week, quarter, year; hover, focus, selected, dragging | Rounded bars / Bars with ring / Pills with diamond marks | board |
| **`RichTextField`** P3 `./rich-text` | Formatted text with format bar, bar at the selection and slash menu. Do not import the menus of @tiptap/react: they bring an own popup engine. Use FloatingPanel. | @tiptap/react, @tiptap/starter-kit; Toolbar, FloatingPanel, MentionField | `value`, `onValueChange`, `toolbar`, `placeholder`, `mentions` | toolbar: top, selection, none; focus, disabled, readonly, invalid | Format bar under the title / Bar inside the ring / Bar at the selection | mail |
| **`HtmlFrame`** P3 `./mail` | Foreign HTML, such as mail, cleaned and in a sandbox frame, without effect on the app. | dompurify, own; Banner | `html`, `allowRemote`, `onLink`, `title` | -; loading | White sheet in dark mode / White sheet in dark mode / White sheet in dark mode | mail |
| **`CodeEditor`** P3 `./code-editor` | Editing code with language support, errors and search. | codemirror, @codemirror/*; ScrollArea | `value`, `onValueChange`, `language`, `readOnly`, `diagnostics`, `onCursor` | -; focus, readonly, invalid | Xcode-like gutter / Gutter with hairline / Quiet gutter | code-editor, data-grid |
| **`FindBar`** P3 | Finds in the current view: next, previous, count, replace. | own; TextField, Highlight | `value`, `onValueChange`, `index`, `count`, `onNext`, `replace`, `scope` | mode: find, replace; focus, invalid, empty | Bar under the toolbar / Small card at the corner / Field in the view bar | *code-editor* |
| **`ColumnBrowser`** P3 `./list` | Folders as side by side columns. | own; List | `path`, `onPathChange`, `loadChildren`, `renderPreview` | -; hover, focus, selected, loading | Finder columns / Hairline columns / Columns with gap | files |
| **`RecordPage`** P2 | Page of one record: head, facts at the side, tabs, history. | own; DescriptionList, Tabs, Timeline, Pagination | RecordHeader, RecordFacts; `title`, `status`, `facts`, `tabs`, `actions`, `pager` | factsSide: end, start; loading | Facts in a group box / Facts as card rail / Facts as chips at the right | back-office, board |
| **`ChangeReview`** P3 | All changes before they are saved, per field, with undo. | own; Dialog, DescriptionList | ObjectDiff; `changes`, `onRevert`, `onConfirm`, `groupBy` | -; loading, invalid | Sheet with old and new / Dialog with two columns / List, old value struck through | settings |

### Batch 16: Commerce, site and start-up (8)

Small parts for pricing, registration, import and first use. Cheap, and visible outside the app frame.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Hero`** P3 `./marketing` | Opening of a site page: title, text, actions, picture. | own; Heading, Container, Button | `eyebrow`, `title`, `description`, `actions`, `media` | align: center, start; no states | Large system type / Dots and rails / Text left, picture below | pricing |
| **`PlanCard`** P3 `./marketing` | One plan with price, features and action. | own; Card, FormattedNumber, BulletList | `name`, `price`, `period`, `features`, `action`, `recommended`, `unavailable` | -; selected, disabled | White card / Tray with sheet / Column without card | pricing |
| **`ComparisonTable`** P3 `./marketing` | Plans by feature; becomes one plan with a selector on phones. | own; Table, Select | `groups`, `plans`, `value`, `onValueChange`, `stickyHeader` | -; hover, selected | Stripes / Hairlines / Space and group names | pricing |
| **`ConsentBanner`** P4 `./marketing` | Asks permission for cookies without blocking the page. | own; Button, Switch | `title`, `onAccept`, `onReject`, `categories` | -; open | Floating card / Strip at the bottom / Small card at the corner | pricing |
| **`OrderSummary`** P3 | Lines, taxes, discounts and total; also refunds and ledgers. | own; FormattedNumber, Collapsible | `lines`, `totals`, `currency`, `collapsible` | -; open | Group box / Card with hairlines / Plain lines | registration, back-office |
| **`ImportMapper`** P3 | Connects columns of a file to fields and shows wrong rows. | own; Dropzone, Select, Table | `columns`, `fields`, `value`, `onValueChange`, `errors`, `preview` | -; invalid | Sheet with table / Page with table / Full panel | back-office, data-grid |
| **`Tour`** P4 | Points at parts of the screen, step by step; one step is a feature hint. | BU popover; Popover, Button | `steps`, `index`, `onIndexChange`, `onFinish`, `mask` | kind: tour, hint; open | Popover with arrow / Card with step count / Card with key hints | *kit* |
| **`QrCode`** P4 `./qr` | QR code with text alternative and copy. | uqr; CopyButton | `value`, `size`, `level`, `label` | size: md, sm, lg; loading | White tile / White tile with ring / White tile | *sign-in*, *settings* |

### Batch 17: Extreme data (8)

For the hard pages: roles, database studio, pivot, hospital, trading. Needs prototypes of rows and columns that are both virtual, so it comes after the normal table is proven.

- **First, in core:** core/lattice (rows and columns virtual), core/cell-range, core/clipboard-table.
- **Built components to extend:** `DataTable`: Cell ranges, fill handle, paste, group and summary rows, 16 cell editors. Date editors come in through an editors prop from ./date, so ./table does not need the date packages.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`MatrixGrid`** P3 `./table` | Rights or options as rows and columns; cells with three to five states. | own; DataTable, Checkbox | MatrixCell; `rows`, `columns`, `value`, `onValueChange`, `groups`, `inherited` | rowHeight: 24, 28, 32; hover, focus, selected, checked, indeterminate, disabled | Check boxes in stripes / Flush cells, hairlines / Dots in cells | settings |
| **`PivotTable`** P4 `./table` | Sums by rows and columns, with totals that open. | @tanstack/react-table; DataTable | `rows`, `columns`, `values`, `data`, `format`, `onDrill` | rowHeight: 24, 20, 28; hover, focus, selected, open, loading | Stripes, bold totals / Hairlines / Group tint | analytics |
| **`FieldWell`** P4 `./tree` | Slots to build a chart or pivot from fields, by drag or menu. | @atlaskit/pragmatic-drag-and-drop; Tag, Menu, SortableList | FieldList; `fields`, `slots`, `value`, `onValueChange` | -; dragging, target, invalid | Boxes with tokens / Boxes with ringed chips / Lines with pills | analytics |
| **`DockLayout`** P4 `./split-view` | Panels that dock, stack as tabs and move by menu. | react-resizable-panels; SplitView, EditorTabs | DockPanel; `layout`, `onLayoutChange`, `panels`, `linkGroups` | -; dragging, target, focus | Tabs of 28 px / Tabs with header strip / Small pills | trading-desk |
| **`EventLanes`** P4 `./trace` | Bars and marks in lanes under the same time columns. | own; TimelineViewport | `lanes`, `events`, `range`, `onSelect` | -; hover, selected | Rounded bars / Bars with ring / Pills | flowsheet |
| **`Flowsheet`** P4 `./table` | Values by time column with irregular gaps, flags and an entry column. | own; DataTable, RangeIndicator, EventLanes | `rows`, `columns`, `values`, `onEnter`, `renderCell` | rowHeight: 24, 20, 28; hover, focus, selected, invalid, empty | Stripes / Hairlines / Groups with tint | flowsheet |
| **`OrderBook`** P4 `./table` | Buy and sell levels with depth bars. | own; LiveValue | `bids`, `asks`, `precision`, `onSelect` | layout: stacked, split; hover, selected, empty | 20 px rows / 20 px rows, hairline middle / 20 px rows | trading-desk |
| **`CandlestickChart`** P4 `./chart` | Open, high, low and close over time, with volume. | d3-scale; ChartFrame | `candles`, `range`, `volume`, `markers`, `onRangeSelect` | -; hover, selected, loading | Filled bodies / Hollow rising bodies / Thin bodies | trading-desk |

### Batch 18: Canvas and design tools (12)

One real project has an infinite canvas today. Independent of the data batches, so it can move forward.

- **First, in core:** core/canvas: camera, hit test, snapping, resize.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`CanvasViewport`** P3 `./canvas` | Endless surface with pan and zoom; shapes on canvas, controls in the DOM. | own | `scene`, `camera`, `onCameraChange`, `tool`, `renderScene`, `children`, `minZoom`, `maxZoom` | background: plain, dots, grid; dragging, focus, loading | Grey ground / Dot ground / Plain ground | observability, workflow, design-canvas |
| **`SelectionOverlay`** P3 `./canvas` | Handles, guides, distances and the selection box. | own; CanvasViewport | SnapGuides, SelectionMarquee, MeasureOverlay; `bounds`, `rotation`, `handles`, `onResize`, `onRotate`, `guides` | -; hover, dragging | Round handles / Square handles / Small square handles | workflow, design-canvas |
| **`CanvasControls`** P3 `./canvas` | Zoom, fit and page controls floating on the canvas. | own; ButtonGroup, Menu | `zoom`, `onZoomChange`, `presets`, `onFit`, `placement` | placement: bottom-end, bottom-start, top-end; hover, focus, open | Small panel / Ringed group / Pills | workflow, design-canvas |
| **`CanvasMinimap`** P3 `./canvas` | Small picture of the whole canvas. | own; CanvasViewport | `scene`, `camera`, `onCameraChange` | -; dragging | Panel / Card / Panel | workflow, design-canvas |
| **`Rulers`** P3 `./canvas` | Rulers and grid at the edge of the canvas. | own; CanvasViewport | CanvasGrid; `camera`, `selection`, `unit`, `guides` | unit: px, mm; dragging | Small ticks / Hairlines / Labels only | design-canvas |
| **`ToolPalette`** P3 `./canvas` | One active tool, with its options and keys. | BU toolbar, BU toggle-group; Toolbar, Kbd | `tools`, `value`, `onValueChange`, `options`, `placement` | placement: top, bottom, start; hover, active, focus, selected, disabled | Icons in the toolbar / Card with icons / Pill bar at the bottom | design-canvas, media-timeline |
| **`LayersPanel`** P3 `./canvas` | Layers as a tree: name, lock, hide, order. | own; Tree, InlineEdit | `scene`, `selection`, `onMove`, `onRename` | -; hover, selected, dragging | 22 px source list / 24 px rows with guides / 24 px rows | design-canvas |
| **`PaintList`** P3 `./canvas` | Fills, strokes and shadows of the selection, in order. | own; ColorField, NumberField, SortableList | `kind`, `value`, `onValueChange`, `mixed` | kind: fill, stroke, shadow; dragging, disabled | Wells and fields / Rows with ringed fields / Rows with quiet fields | design-canvas |
| **`ConstraintBox`** P3 `./canvas` | Shows and sets how a thing sticks to its parent. | own; Select | `value`, `onValueChange`, `mixed` | -; hover, focus, selected | Drawing with lines / Drawing with ring / Drawing with lines | design-canvas |
| **`FontPicker`** P3 `./canvas` | Font family and style, drawn in the font itself. | BU combobox; Combobox | `fonts`, `value`, `onValueChange`, `recent` | -; highlighted, selected, loading | List with preview / List with preview / List with preview | design-canvas |
| **`RemoteCursors`** P3 `./canvas` | Pointers and names of others. | own; CanvasViewport | `cursors`, `showNames` | -; no states | Arrow with name / Arrow with square name / Arrow with pill name | design-canvas |
| **`StickyNote`** P3 `./canvas` | Note on the board, with text, colour and arrows that stay attached. | own; CanvasViewport, Menu | BoundArrow; `value`, `onValueChange`, `color`, `author`, `size` | -; hover, focus, selected, dragging | Flat paper, soft shadow / Card with colour edge / Flat colour | design-canvas |

### Batch 19: Workflow graph (4)

A flow graph is a priority 3 need of one project. Ship the read-only graph first.

- **First, in core:** core/graph: layout, routing, checks.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`NodeGraph`** P3 `./graph` | Steps joined by lines; read-only or editable, with automatic layout. Read-only with own node content it is the service map. | own; CanvasViewport, StatusIcon | GraphNode, GraphPort, GraphEdge, ConnectionLine; `nodes`, `edges`, `renderNode`, `onConnect`, `onInsert`, `onMove`, `readOnly`, `layout`, `edgeShape`, `selection`, `onSelect` | edgeShape (design option): curve, step; status (per node and edge): idle, running, done, failed; portType: any, text, number, file; hover, focus, selected, dragging, invalid, loading | White cards, curves / Cards with header strip, right angles on dots / Flat cards with status ring, straight lines with round corners | observability, traces, workflow |
| **`NodeLibrary`** P3 `./graph` | Steps to add, by search or drag. | own; List, TextField | `items`, `groups`, `onAdd` | -; dragging, highlighted, empty | Source list with search / Cards / Palette list | workflow |
| **`GraphOutline`** P3 `./graph` | The same graph as a list, for keys and screen readers. | own; Tree | `nodes`, `edges`, `selection`, `onConnect` | -; focus, selected | Source list / Rows with guides / Plain rows | workflow |
| **`ExpressionField`** P3 | Text with variables from earlier steps, checked while typing. | BU autocomplete, own; MentionField | `value`, `onValueChange`, `variables`, `preview` | mode: fixed, expression; appearance: form, cell; focus, invalid, open, highlighted | Tokens in the well / Mono with tint tokens / Mono with accent text | workflow |

### Batch 20: Media and timeline (9)

No project needs it and it costs most, so it is last. The owner wants it built (decision 8).

- **First, in core:** core/clock, core/tint.
- **Built components to extend:** `Slider`: Marks for decibels (scale log) and a double click to reset.

| Component | What it does | Base; needs | Parts; main props | Variants; states | Look: Cupertino / Switchyard / Lampblack | Pages |
|---|---|---|---|---|---|---|
| **`Scrubber`** P4 `./media` | Place in a sound or film, with loaded part and preview. | BU slider; Slider | `value`, `duration`, `buffered`, `onSeek`, `renderPreview`, `markers` | size: sm, md; hover, focus, dragging, loading | Thin line, small knob / Track with ring / Thin line | media-library |
| **`PlayerBar`** P4 `./media` | Play, next, volume and title of what plays. | own; Scrubber, Slider, IconButton | `item`, `playing`, `onToggle`, `onNext`, `onPrevious`, `queue`, `volume` | placement: bottom, top; loading, disabled | Bar with thin edge / Strip with hairline / Strip, quiet | media-library, media-timeline |
| **`VideoPlayer`** P4 `./media` | Film with own controls, captions and speed. | own; PlayerBar, Menu | `src`, `poster`, `captions`, `controls`, `onTimeChange` | -; loading, focus, disabled | Controls on dark strip / Controls on dark strip / Controls on dark strip | *media-library*, *media-timeline* |
| **`Waveform`** P4 `./media` | Sound as a picture; peaks stay visible. | own | `peaks`, `range`, `progress`, `color` | -; no states | Filled wave / Bars / Bars | media-timeline |
| **`TimeDisplay`** P4 `./media` | Large time or frame count that can be typed. | own; InlineEdit | `value`, `format`, `onCommit` | format: time, frames, bars; focus, invalid | Mono digits in a well / Mono digits / Mono digits | media-timeline |
| **`LevelMeter`** P4 `./media` | Moving sound level with peak. | own | `source`, `min`, `max`, `channels` | orientation: vertical, horizontal; no states | Blocks / Smooth bar / Thin bar | media-timeline |
| **`ChannelStrip`** P4 `./media` | Volume, balance, mute and solo of one track. | own; Slider, Toggle, LevelMeter | `name`, `volume`, `pan`, `muted`, `solo`, `onChange` | -; selected, disabled | Narrow strip, small controls / Strip with hairlines / Strip with pills | media-timeline |
| **`TrackTimeline`** P4 `./media` | Tracks with clips: move, cut, trim, snap. | own; TimelineViewport, Tree | TrackHeader, TimelineClip, Playhead; `tracks`, `clips`, `range`, `onChange`, `snapping`, `selection` | trackHeight: 32, 24, 48; hover, selected, dragging, disabled | Rounded clips / Clips with ring / Flat clips | media-timeline |
| **`CurveEditor`** P4 `./media` | Values over time as a line with points. | own; TimelineViewport | `points`, `onChange`, `min`, `max`, `snap` | interpolation: linear, smooth, step; hover, focus, selected, dragging | Round points / Square points / Small points | media-timeline |

## 5. States to add to the style contract

`ComponentSpec` has 11 states. The new components need 6 more, or the check cannot see that a design forgot one. Number of components that use each: `checked` 10, `indeterminate` 3, `dragging` 40, `target` 12, `empty` 17, `complete` 6. Add them in batch 1.

## 6. Base UI coverage

VERIFIED against the exports of the installed `@base-ui/react` 1.10.0: 40 components, all used.

| Base UI | Ours |
|---|---|
| accordion | `Accordion` |
| alert-dialog | `ConfirmDialog` |
| autocomplete | `Autocomplete`, `CommandPalette`, `MentionField`, `QueryBar`, `ExpressionField` |
| avatar | `Avatar` |
| button | `Button`, `IconButton`, `SplitButton`, `CopyButton`, `FileButton` |
| checkbox | `Checkbox` |
| checkbox-group | `CheckboxGroup` |
| collapsible | `Sidebar`, `Collapsible`, `ShowMore` |
| combobox | `Combobox`, `TagInput`, `EmojiPicker`, `FontPicker` |
| context-menu | `ContextMenu` |
| dialog | `Dialog`, `AppShell`, `CommandPalette`, `ShortcutSheet`, `FloatingPanel`, `QuickLook` |
| drawer | `Drawer` |
| field | `TextField`, `Field`, `TextArea` |
| fieldset | `Fieldset` |
| form | `Form` |
| input | `TextField`, `TextArea`, `InlineEdit` |
| listbox | `Listbox` |
| menu | `Menu`, `SplitButton`, `Menubar` |
| menubar | `Menubar` |
| meter | `Meter` |
| navigation-menu | `NavigationMenu` |
| number-field | `NumberField` |
| otp-field | `OtpField` |
| password-field | `PasswordField`, `SecretField` |
| popover | `Popover`, `InfoTip`, `NotificationCenter`, `DisplayOptions`, `DatePicker`, `DateRangePicker`, `TimeRangePicker`, `ColorField`, `Tour` |
| preview-card | `HoverCard`, `Citation` |
| progress | `Progress` |
| radio | `RadioGroup`, `SegmentedControl`, `SwatchPicker` |
| radio-group | `RadioGroup`, `SegmentedControl`, `Rating`, `SwatchPicker` |
| scroll-area | `ScrollArea` |
| select | `Select` |
| separator | `Separator` |
| slider | `Slider`, `ColorPicker`, `Scrubber` |
| switch | `Switch` |
| tabs | `Tabs`, `EditorTabs` |
| toast | `Toast` |
| toggle | `Toggle`, `ToggleGroup`, `ReactionBar` |
| toggle-group | `ToggleGroup`, `ToolPalette` |
| toolbar | `Toolbar`, `ToolPalette` |
| tooltip | `Tooltip` |

Not in Base UI, so our own work: table, tree, virtual list, calendar, date and time fields, split panes, file drop, colour area, charts, canvas, graph, time axis.

## 7. Optional entries

Rule from `00-synthesis.md`: heavy parts sit behind their own import. Checked by script: the 157 components in the main entry pull in no package besides Base UI. Peers include what the entry needs through other parts. Versions and licences: `npm view`, today.

| Entry | Components | Peers |
|---|---|---|
| main | 157 | none |
| `./board` | PanelGrid, Board | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |
| `./canvas` | CanvasViewport, SelectionOverlay, CanvasControls, CanvasMinimap, Rulers, ToolPalette, LayersPanel, PaintList, ConstraintBox, FontPicker, RemoteCursors, StickyNote | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |
| `./chart` | ChartFrame, TimeSeriesChart, BarChart, Histogram, ScatterChart, Heatmap, FunnelChart, StateTimeline, SankeyChart, Treemap, CandlestickChart | d3-array 3.2.5 ISC, d3-hierarchy 3.1.3 ISC, d3-sankey 0.12.3 BSD-3-Clause, d3-scale 4.0.3 ISC, d3-shape 3.2.1 ISC |
| `./code-editor` | CodeEditor | @codemirror/* 6.44.5 (@codemirror/view), codemirror 6.0.2 MIT |
| `./date` | Calendar, DateField, TimeField, DatePicker, DateRangePicker, TimeRangePicker, SlotPicker, RecurrenceEditor, EventCalendar | @date-fns/tz 1.5.0 MIT, date-fns 4.4.0 MIT, react-day-picker 10.0.3 MIT |
| `./emoji` (new) | EmojiPicker, ReactionBar | emojibase-data 18.0.0 MIT (asks for emojibase as a peer) |
| `./graph` (new) | NodeGraph, NodeLibrary, GraphOutline | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |
| `./list` (new) | List, CollectionGrid, LogView, Transcript, AlertList, ColumnBrowser | @tanstack/react-virtual 3.15.4 MIT |
| `./mail` | HtmlFrame | dompurify 3.5.2 MPL-2.0 or Apache-2.0 |
| `./markdown` (new) | Markdown | marked 18.4.4 MIT |
| `./marketing` | Hero, PlanCard, ComparisonTable, ConsentBanner | none |
| `./media` (new) | Scrubber, PlayerBar, VideoPlayer, Waveform, TimeDisplay, LevelMeter, ChannelStrip, TrackTimeline, CurveEditor | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |
| `./qr` (new) | QrCode | uqr 0.1.3 MIT |
| `./rich-text` | RichTextField | @tiptap/react 3.35.3 MIT, @tiptap/starter-kit 3.35.3 |
| `./split-view` | SplitView, DockLayout | react-resizable-panels 4.28.1 MIT |
| `./table` | DataTable, ColumnPicker, MatrixGrid, PivotTable, Flowsheet, OrderBook | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-table 9.3.8 MIT, @tanstack/react-virtual 3.15.4 MIT |
| `./trace` (new) | TimelineViewport, OverviewBrush, TraceWaterfall, FlameGraph, RoadmapView, EventLanes | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |
| `./tree` | Tree, SortableList, EditableList, FieldWell | @atlaskit/pragmatic-drag-and-drop 4.0.2 Apache-2.0, @atlaskit/pragmatic-drag-and-drop-hitbox 3.0.1 Apache-2.0, @tanstack/react-virtual 3.15.4 MIT |

Differences from `complex-pages.md` 6.9: `DiffView` is in the main entry, because `agent-chat` needs it without CodeMirror. `./table` also needs the drag package, for `ColumnPicker`. `./mail` needs DOMPurify, as `complex-pages.md` 3.7 already asked. `./tree` and all that use it need the hitbox package, `./date` the zone package. `Combobox` has no virtual rows; it shows a limited number of matches, which keeps the virtual list out of the main entry.

**Headless libraries.** VERIFIED in the dependencies on npm: none of these packages brings Radix, React Aria, Ark or Headless UI. `cmdk` and `vaul`, which bring Radix, are not used. Only `@tiptap/react` has an optional popup part (bubble and floating menu, on `@floating-ui/dom`); we do not import it. `d3-sankey` brings second, old copies of `d3-array` and `d3-shape`.

## 8. Patterns, not components

| Pattern | Made of |
|---|---|
| Account menu | `Menu`, `Avatar`, `Sidebar` |
| Address fields | `Fieldset`, `TextField`, `Combobox`, `Autocomplete` |
| Agent workspace page | `AppShell`, `Transcript`, `Composer`, `SidePanel` |
| Align and spread buttons | `ButtonGroup`, `IconButton` |
| Byline of an article | `Avatar`, `Text`, `RelativeTime` |
| Combined list of settings with search | `FormSection`, `Field`, `TextField`, `Highlight` |
| Command result with undo | `Toast` |
| Date and slot booking page | `SlotPicker`, `Form`, `Steps` |
| Delete resource | `ConfirmDialog` |
| Export menu or dialog | `Menu`, `Dialog`, `RadioGroup` |
| Feature grid and logo row | `Grid`, `Item`, `Image` |
| Feedback on a page | `ToggleGroup`, `TextArea`, `Button` |
| Full value of a table cell | `SidePanel`, `JsonTree`, `CodeBlock` |
| Inbox | `List`, `SplitView`, `Tabs`, `Item` |
| Link preview | `Card`, `Item`, `Image`, `Link` |
| List of problems | `List`, `StatusIcon`, `Badge` |
| Mail thread and mail composer | `Accordion`, `Avatar`, `HtmlFrame`, `Attachment`, `FloatingPanel`, `RichTextField`, `TagInput` |
| New secret shown once | `Dialog`, `SecretField`, `CodeBlock`, `Banner` |
| Reader settings | `Popover`, `Slider`, `SegmentedControl` |
| Resource list page | `AppShell`, `Tabs`, `DataTable`, `EmptyState` |
| Run controls of a workflow or query | `Toolbar`, `Button`, `StatusIcon`, `RelativeTime` |
| Search in all files | `TextField`, `Toggle`, `Tree`, `Highlight` |
| Search result card | `Card`, `Image`, `Highlight`, `Rating` |
| Share dialog | `Dialog`, `TagInput`, `Item`, `Select`, `Switch`, `CopyButton` |
| Sign-in and sign-up pages | `FocusShell`, `Form`, `PasswordField`, `OtpField`, `Separator`, `Button` |
| Snooze and reminder menu | `Menu`, `DatePicker` |
| Theme switch and theme picker | `SegmentedControl`, `Menu`, `SwatchPicker` |
| Toolbar at a selected step or object | `FloatingPanel`, `Toolbar` |
| Transfer list | `Listbox`, `Button` |
| Tree select, cascader, move to folder | `Popover`, `Tree`, `TextField` |
| Usage of a plan or context window | `HoverCard`, `Meter`, `DescriptionList` |
| Version history of a document | `SidePanel`, `List`, `RelativeTime`, `Button` |
| Voice input button | `IconButton`, `LevelMeter` |
| Workspace switcher | `Combobox`, `Avatar`, `Sidebar` |

## 9. Not built

| What | Why |
|---|---|
| Affix, back to top | Sticky places are slots of AppShell and SiteShell. |
| AI voice parts, persona, JSX preview (AI SDK Elements) | No page or project needs them; shadcn did not rebuild them either. |
| Angle knob | NumberField with unit deg does the job on the one page that needs it. |
| Radial and radar charts, gauge | BarList, Meter, RangeIndicator and the Progress ring do the job. Pie and donut are built as PieChart (owner decision 7). |
| Floating action button, speed dial | A phone pattern that fits none of the three designs. |
| Globe and world map | In reserve by example-uis.md section 8; no page needs it and map data is large. |
| LogoCloud, FeatureGrid | Dropped before in example-uis.md 6.2. Shown as a pattern with Grid. |
| Mac system parts (menu bar extra, Dock menu, widgets) | Outside a web page; owner decision 2. |
| Marquee as moving text, animated text, tilt cards | Popular in community registries, but decoration without a use here. |
| Portal, focus trap, close button, unstyled button, empty wrapper | Base UI and IconButton already do this. An unstyled button breaks the no own styling rule. |
| Signature pad, watermark, wheel picker, on-screen number pad | At most 2 of 20 libraries each; no page or project needs them. |
| Spreadsheet formulas, block editor, terminal emulation, Gantt with calculated dates | In reserve by example-uis.md section 8: nobody needs them. |
| Toolbar customisation, tear-off popover | High cost, few users. |

## 10. When is what complete

**Needs of the real projects** (`consumers.md` section 8). "After batch" is the last batch that holds one of the listed parts.

| Need | Priority | Main parts | After batch |
|---|---|---|---|
| App frame with resizable, foldable panes | 1 | `AppShell`, `SplitView`, `SidePanel` | 7 |
| Sidebar rows with count, unread, selection | 1 | `Sidebar`, `Badge` | 3 |
| Buttons, fields, select, combobox with chips, choices, segmented | 1 | `Button`, `TextField`, `TextArea`, `Select`, `Combobox`, `Checkbox`, `RadioGroup`, `Switch`, `SegmentedControl`, `Field` | 5 |
| Menus, popover, tooltip, dialogs, sheet, toast | 1 | `Menu`, `ContextMenu`, `Popover`, `Tooltip`, `Dialog`, `ConfirmDialog`, `Drawer`, `Toast` | 2 |
| Command palette with marked matches | 1 | `CommandPalette`, `Highlight` | 5 |
| Dense data table with paging and inline sparkline | 1 | `DataTable`, `Pagination`, `Sparkline` | 8 |
| Empty, error, old data, skeleton, spinner, progress | 1 | `EmptyState`, `AsyncBoundary`, `Skeleton`, `Spinner`, `Progress` | 5 |
| Kbd, tag, badge, avatar, copy field, breadcrumbs, tabs | 1 | `Kbd`, `Tag`, `Badge`, `Avatar`, `CopyButton`, `Breadcrumbs`, `Tabs` | 4 |
| Message list, dividers, composer | 2 | `Transcript`, `Message`, `Marker`, `Composer` | 12 |
| Markdown, code, copy | 2 | `Markdown`, `CodeBlock` | 11 |
| Stat tiles, line, area, stacked bars, meter, heatmap | 2 | `Stat`, `TimeSeriesChart`, `BarChart`, `Meter`, `Heatmap` | 13 |
| Log view, trace waterfall | 2 | `LogView`, `TraceWaterfall` | 14 |
| Tree, facts, disclosure, timeline, stepper | 2 | `Tree`, `DescriptionList`, `Collapsible`, `Timeline`, `Steps` | 11 |
| Board, reorder | 3 | `Board`, `SortableList` | 15 |
| Code editor, diff, flow graph | 3 | `CodeEditor`, `DiffView`, `NodeGraph` | 19 |
| Date field, number stepper, file drop, image viewer, emoji | 3 | `DateField`, `NumberField`, `Dropzone`, `QuickLook`, `EmojiPicker` | 12 |
| Infinite canvas | 3 | `CanvasViewport`, `SelectionOverlay`, `RemoteCursors` | 18 |

**Pages.** Wave is the build order of pages in `example-uis.md` section 7. A page can start much earlier; this is when the last part named in its plan is ready. The two orders differ on purpose: here general parts come first. Where a page of waves 1 to 3 waits for one late part, move that part, not the batch. By script, for all routes of the page; `data-grid` by hand, because it waits for the cell ranges and cell editors that batch 17 adds to `DataTable`.

| Page | Wave | Parts named or proposed | Complete after batch | Last parts |
|---|---|---|---|---|
| `sign-in` | 1 | 21 | 7 | `FocusShell` |
| `article` | 1 | 14 | 11 | `Prose`, `CodeBlock`, `Figure`, `Citation` |
| `pricing` | 5 | 17 | 16 | `Hero`, `PlanCard`, `ComparisonTable`, `ConsentBanner` |
| `todo` | 1 | 21 | 13 | `Stat` |
| `browse` | 2 | 26 | 10 | `FileIcon` |
| `settings` | 1 | 51 | 17 | `MatrixGrid` |
| `docs` | 3 | 22 | 11 | `Prose`, `CodeBlock`, `JsonTree`, `Timeline`, `ParameterList` |
| `registration` | 5 | 21 | 16 | `OrderSummary` |
| `media-library` | 5 | 16 | 20 | `Scrubber`, `PlayerBar` |
| `back-office` | 2 | 49 | 16 | `OrderSummary`, `ImportMapper` |
| `files` | 5 | 31 | 15 | `ColumnBrowser` |
| `board` | 5 | 22 | 15 | `Board`, `RoadmapView`, `RecordPage` |
| `calendar` | 5 | 12 | 15 | `EventCalendar` |
| `mail` | 2 | 26 | 15 | `RichTextField`, `HtmlFrame` |
| `team-chat` | 3 | 20 | 12 | `Transcript`, `Message`, `Marker`, `Composer`, `EmojiPicker`, `ReactionBar` |
| `agent-chat` | 3 | 21 | 13 | `TimeSeriesChart` |
| `analytics` | 3 | 34 | 17 | `PivotTable`, `FieldWell` |
| `code-editor` | 5 | 20 | 15 | `CodeEditor` |
| `observability` | 2 | 34 | 19 | `NodeGraph` |
| `flowsheet` | 5 | 11 | 17 | `EventLanes`, `Flowsheet` |
| `data-grid` | 4 | 13 | 17 | `DataTable` |
| `traces` | 4 | 11 | 19 | `NodeGraph` |
| `trading-desk` | 4 | 14 | 17 | `DockLayout`, `OrderBook`, `CandlestickChart` |
| `workflow` | 4 | 16 | 19 | `NodeGraph`, `NodeLibrary`, `GraphOutline`, `ExpressionField` |
| `design-canvas` | 3 | 26 | 18 | `CanvasViewport`, `SelectionOverlay`, `CanvasControls`, `CanvasMinimap`, `Rulers`, `ToolPalette`, `LayersPanel`, `PaintList`, `ConstraintBox`, `FontPicker`, `RemoteCursors`, `StickyNote` |
| `media-timeline` | 5 | 15 | 20 | `PlayerBar`, `Waveform`, `TimeDisplay`, `LevelMeter`, `ChannelStrip`, `TrackTimeline`, `CurveEditor` |

`00-synthesis.md` says "no component without a page". Only these have just a test page: `CompareSlider`, `Tour`.

## 11. Order may change here

- Batch 9 (dates) may go before 7 and 8, and should if a normal app comes soon: 13 of 20 libraries have a date picker, and `todo`, in the first page wave, needs `DateField`. Nothing in 7 and 8 uses it.
- Batch 18 (canvas) needs `Tree` and `SortableList` from 8, `ColorField` from 10 and earlier parts only. It can move up when the canvas project starts.
- Batches 16, 17 and 20 can be delayed without effect on the real projects. 17 and 20 are not to be cut (owner decision 8).
- "Independent" means: each batch can be released alone. A batch is done when all its parts are styled in every design that exists, with a kit page and passing checks (owner decision 4). Lampblack starts after wave 0 (owner decision 6); parts built before that get its CSS then.

## 12. Questions for the owner

1. Pie and donut charts: answered, yes. `PieChart` is in batch 13 (owner decision 7). Radar, radial and gauge stay out.
2. Batches 17 and 20 (hospital, trading, media): answered, yes, build them (owner decision 8).
3. `Icon` exists but app code cannot import it. Export it, so that apps can use the icons of the design? Recommendation: yes, in batch 3.

Settled, not a question: the big table is `DataTable`. Your decision 4 uses that name; the page plans still say `DataGrid`.

## 13. Find it under another name

Left: names in our older files and in the 20 surveyed libraries (VERIFIED in the survey lists). Right: what we use. A pattern is an example in the showcase, not an export.

| You look for | Use |
|---|---|
| ChainOfThought, Reasoning, Task, Tool, ToolCall | `ActivityTrace` |
| AppShell.bottomPanel, Layout, PageHeader, SkipLink, TitleToolbar | `AppShell` |
| Backdrop, ErrorBoundary, LoadingOverlay | `AsyncBoundary` |
| AttachmentChip, AttachmentStrip, UploadQueue | `Attachment` |
| AvatarStack, Persona, PresenceDot | `Avatar` |
| CountPill, Indicator, LevelBadge, Pill, StatusDot, StatusLight | `Badge` |
| Alert, Callout, IdentityBanner | `Banner` |
| StackedBars | `BarChart` |
| Kanban, WipLimit | `Board` |
| PathBar | `Breadcrumbs` |
| ActionBar, SelectionBar, SelectionToolbar | `BulkActionBar` |
| ProviderButton | `Button` |
| MiniMonth | `Calendar` |
| ZoomMenu | `CanvasControls` |
| Minimap | `CanvasMinimap` |
| PenStroke | `CanvasViewport` |
| MediaCard, Paper, Surface, Tile | `Card` |
| Shelf | `Carousel` |
| Fader | `ChannelStrip` |
| ColorScaleLegend, SmallMultiples | `ChartFrame` |
| CodeTabs | `CodeBlock` |
| Disclosure | `Collapsible` |
| Gallery, IconGrid, Masonry, MediaGrid | `CollectionGrid` |
| ColorInput | `ColorField` |
| AssigneePicker, ComboBox, LabelPicker, ModelPicker, MultiSelect, RelationField, TimezoneSelect | `Combobox` |
| Command, Spotlight | `CommandPalette` |
| CommentComposer, PromptComposer, PromptInput | `Composer` |
| AlertDialog, Popconfirm | `ConfirmDialog` |
| Section | `Container` |
| Clipboard, InlineCopy, Snippet | `CopyButton` |
| CellEditor, CellGrid, DataGrid, NullValue, RowGroupHeader, TreeGrid, WaterfallCell | `DataTable` |
| DateTimePicker, MonthPicker, YearPicker | `DatePicker` |
| DataList, KeyValueList, ReviewList | `DescriptionList` |
| ConfigProvider, DirectionProvider, Scheme, ThemeProvider | `DesignProvider` |
| Modal | `Dialog` |
| PanelLink | `DockLayout` |
| BottomSheet, Sheet, SnapSheet | `Drawer` |
| FileDrop, FileField, FileUpload, Upload | `Dropzone` |
| QuickAdd | `EditableList` |
| Blankslate, Empty, ErrorState | `EmptyState` |
| Agenda, CalendarGrid, EventChip, EventPopover, MonthGrid, YearGrid | `EventCalendar` |
| FormRow, LockedReason | `Field` |
| FieldPill | `FieldWell` |
| FieldGroup | `Fieldset` |
| FileInput, FileTrigger | `FileButton` |
| ActiveFilters, FilterChips, ResultCount | `FilterBar` |
| ConditionBuilder | `FilterBuilder` |
| FloatingWindow, OverlayToolbar | `FloatingPanel` |
| BatchEntry | `Flowsheet` |
| Delta, FormatNumber, Money, NumberCell | `FormattedNumber` |
| Funnel | `FunnelChart` |
| SimpleGrid | `Grid` |
| RetentionGrid | `Heatmap` |
| Mark | `Highlight` |
| PreviewCard | `HoverCard` |
| ImportWizard, PastePreview | `ImportMapper` |
| Toggletip | `InfoTip` |
| Editable, InlineRename | `InlineEdit` |
| InfoPanel | `Inspector` |
| SessionList | `Item` |
| Anchor | `Link` |
| GroupedList, MessageList, MessageRow, SwipeActions, VirtualList | `List` |
| Terminal, TerminalView | `LogView` |
| StreamingMarkdown | `Markdown` |
| DateDivider, UnreadDivider | `Marker` |
| PermissionMatrix, TriStateCell | `MatrixGrid` |
| CaretPopup | `MentionField` |
| ActionMenu, Dropdown, DropdownMenu, ExportMenu, FieldTypeMenu, PanelMenu, SortMenu | `Menu` |
| Bubble, HoverActions | `Message` |
| StrengthMeter, UsageMeter | `Meter` |
| ActivityBar, BottomNavigation, WorkspaceRail | `NavRail` |
| Diagram, Edge, FlowCanvas, FlowNode, Port, ServiceMap | `NodeGraph` |
| MoneyField, NumberInput, ScrubField, Spinbutton, Stepper, VectorField | `NumberField` |
| LedgerBreakdown, Totals | `OrderSummary` |
| InputOTP, PinInput | `OtpField` |
| Overflow, TruncatedList | `OverflowList` |
| Pager, RecordPager | `Pagination` |
| FillList, ShadowEditor, StrokeEditor | `PaintList` |
| PasswordInput | `PasswordField` |
| PhoneInput | `PhoneField` |
| PivotGrid | `PivotTable` |
| TransportBar | `PlayerBar` |
| ProgressBar, ProgressCircle, ReadingProgress, RingProgress | `Progress` |
| Blockquote, Footnote, Footnotes | `Prose` |
| QuestionForm | `Questionnaire` |
| Lightbox | `QuickLook` |
| RadioCards, SelectableCard | `RadioGroup` |
| BulletChart, RangeFlag, ReferenceRange | `RangeIndicator` |
| Deadline, LiveDuration, StaleMark, Timer, Timestamp | `RelativeTime` |
| RichTextEditor | `RichTextField` |
| ViewSwitcher | `SegmentedControl` |
| NativeSelect, Picker, PopUpButton, VersionSelect | `Select` |
| Marquee | `SelectionOverlay` |
| Divider | `Separator` |
| Spoiler | `ShowMore` |
| ArtifactPanel, ThreadPane | `SidePanel` |
| CalendarList, SideNav, SourceList | `Sidebar` |
| Footer, Header, Navbar | `SiteShell` |
| RangeSlider, ZoomSlider | `Slider` |
| QueueList, Reorder | `SortableList` |
| Loader | `Spinner` |
| EditorGroup, Resizable, Splitter, ThreePane | `SplitView` |
| Center, Flex, HStack, VStack | `Stack` |
| KPI, Metric, MetricStrip, Statistic, SummaryTile | `Stat` |
| RunStatus | `StatusIcon` |
| ProgressIndicator, Stepper, StepTransition, TaskList, Wizard | `Steps` |
| ToggleSwitch | `Switch` |
| PropsTable, RelatedList | `Table` |
| ActorChip, Chip, DueDate, RecordChip, Token | `Tag` |
| InviteField, RecipientField | `TagInput` |
| Paragraph, TruncatedText, Typography | `Text` |
| Textarea | `TextArea` |
| Input, MaskedField, SearchField, TextInput | `TextField` |
| TimeInput, TimePicker | `TimeField` |
| TimeWindow | `TimeRangePicker` |
| AreaChart, ComboChart, LineChart, StreamChart | `TimeSeriesChart` |
| ActivityFeed, AuditLog, EventTimeline | `Timeline` |
| Track | `TimelineViewport` |
| Notification, Snackbar, Sonner, UndoToast | `Toast` |
| CompareToggle, LiveToggle | `Toggle` |
| ToolBar, ToolOptionsBar | `ToolPalette` |
| Coachmark | `Tour` |
| Clip | `TrackTimeline` |
| ChatHistory, MessageScroller, NewRowsPill | `Transcript` |
| FileTree, NavTree, TreeView | `Tree` |
| AddressFields | Pattern: Address fields |
| AlignBar | Pattern: Align and spread buttons |
| Byline | Pattern: Byline of an article |
| SettingsShell | Pattern: Combined list of settings with search |
| ExportPanel | Pattern: Export menu or dialog |
| FeatureGrid, LogoCloud | Pattern: Feature grid and logo row |
| Feedback | Pattern: Feedback on a page |
| CellViewer | Pattern: Full value of a table cell |
| LinkPreview | Pattern: Link preview |
| ProblemsList | Pattern: List of problems |
| ThreadView, MailComposer, MessageCard | Pattern: Mail thread and mail composer |
| ReaderSettings | Pattern: Reader settings |
| RunBar | Pattern: Run controls of a workflow or query |
| SearchPanel | Pattern: Search in all files |
| ShareMenu | Pattern: Share dialog |
| ThemeSwitcher | Pattern: Theme switch and theme picker |
| NodeToolbar | Pattern: Toolbar at a selected step or object |
| HistoryPanel, VersionPicker | Pattern: Version history of a document |
| WorkspaceSwitcher | Pattern: Workspace switcher |

## 14. How this was made, and limits

- VERIFIED by script today: shadcn registry index and docs pages; Base UI exports; package versions; the 202 names in `complex-pages.md` 6.2 to 6.7 and the names marked "New" in `example-uis.md` all have a place here (component, part, option, pattern or "not built"); no name twice; no component needs a later one.
- Taken from four surveys of the same day, not repeated: how many of 20 libraries have a part, shadcn votes, contents of the Base UI pages.
- Page names are found by text search, so a page may list a part that it only mentions. Eight wrong hits were removed by hand.
- Looks come from `macos-15.md` part 2, `cloudflare.md` part 4 and 8, and `linear.md` part 4 where those have a recipe (built parts, choices, menu, tabs, toast, table, sidebar, chart). All others are proposals, also where a number is given.
- Nothing was built or run in a browser. Risky and to be tried first: dragging in the main entry with own pointer code (`FieldArray`, `EditorTabs`), list keys from a text caret (`MentionField`), `Transcript` while heights change, rows and columns that are both virtual (batch 17), Markdown from tokens (`Markdown`).
- Not decided: size of each component in bytes. No budget per entry exists yet.

**Adversarial review, same day.** Registry, packages and page names were checked again with other scripts. Changed:

- Eleven components were options, parts or patterns by the rule of section 2. `GraphNode`, `GraphEdge` and `ServiceMap` went into `NodeGraph`; `LockedReason` into `Field`; `PathBar` into `Breadcrumbs`; `WorkspaceSwitcher`, `HistoryPanel`, `LinkPreview`, `NodeToolbar`, `RunBar` and `AlignBar` are patterns.
- Hidden dependencies: `EmptyState` needed `CopyButton` one batch too early; `Sidebar` was to use `Tree` and sorting, which would pull the drag package into the main entry; cell editors would pull the date packages into `./table`; `HtmlFrame` had no sanitiser.
- Order: `EditableList`, for a page of the first wave, moved from batch 15 to 8; `PriorityIcon`, for one late page, from 8 to 15.
- Looks that described other behaviour per design, for example free text in one design and segments in the others for `DateField`. Owner decision 4 forbids that. They now differ in look only.
- Gaps closed as options: absolute dates and time zone in `RelativeTime`, catching errors in `AsyncBoundary`, a bottom bar for phones in `NavRail`, a count on `IconButton`, a responsive `Stack`. New: section 13.
- Wrong references: names that pointed at the wrong part (project search is not `FindBar`, a list of problems is not `LogView`), names without a place (`SwipeActions`, `SourceList`), and pages that listed parts they do not use.
- Library counts in the JSON file added up other parts (`Combobox` said 20, the survey says 19).
- The name `DataTable` was an open question, but your decision 4 settles it.

**Sources.** <https://ui.shadcn.com/r/index.json>, <https://ui.shadcn.com/r/styles/base-nova/registry.json>, <https://ui.shadcn.com/r/styles/new-york-v4/registry.json>, <https://ui.shadcn.com/llms.txt>, <https://ui.shadcn.com/docs/components/base/data-table>, <https://ui.shadcn.com/docs/components/base/date-picker>, `@base-ui/react` 1.10.0 in `packages/ui/node_modules`, `npm view`, `packages/ui/src/**/*.spec.ts`, `packages/ui/slots.json`, and the files in this folder.
