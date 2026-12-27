# Build plan for batch 4: tables, lists and panes

2026-12-27. For the agents that build it. Read this file, `AGENTS.md`, `docs/plans/faster-css.md` and your own group in part 8.
**You make looks: start with part 10**, and then read the parts in 5 and 6 about your components. You need no other agent.

**The behaviour is done.** All 13 components are in the repo with their behaviour, their contract, a complete kit page and
tests. What is missing is the look in each of the six designs (the files `packages/design-*/src/<name>.css` are there and
empty). The code is the truth: where this file and the code differ, trust the code and correct this file. The types below come from the source, without its comments.

**No WebKit on this Mac**, also not for one test. Use Chromium, and Firefox for a second opinion.

**Labels.** VERIFIED: run in Chromium by this plan. SPEC: from `docs/research`. ASSUMED: judgement; change it when it looks wrong.
What is said about looks below is ASSUMED.

## 1. What is built

| Entry | Parts |
|---|---|
| `@helico-tech/ui/table` | `DataTable`, `ColumnPicker` |
| `@helico-tech/ui/list` | `List` |
| `@helico-tech/ui/tree` | `Tree`, `SortableList` |
| `@helico-tech/ui/split-view` | `SplitView` |
| `@helico-tech/ui` | `BulkActionBar`, `FilterBar`, `SavedViews`, `DisplayOptions`, `SidePanel`, `StatusBar`, `FacetList`, and the functions of a selection: `only`, `everything`, `nothing`, `hasId`, `withIds`, `countIds`, `forNewQuestion` |

An app that has no table does not load the code of one: the main entry has neither of the two new packages. `pnpm gen:component <name> table` puts a component in an entry, and
makes the entry when it is new. Build, check, registry and kit find entries by themselves.

**Order.** The behaviour (A and B) and its join are done. Next: the looks, `data-table.css` first, because `./list` and the bars
stand beside it. Then the pages of part 7.

## 2. Decisions

1. **TanStack Table is not used.** The research named it (`components.md` batch 7). Measured (VERIFIED, median of 9 in Node, under
   load, so upper limits; milliseconds, TanStack Table 9.3.8 against our own `sort-rows.ts` and `lines.ts`):

   | Rows | as they are | by a number | by a word | groups |
   |---|---|---|---|---|
   | 5,000 | 5.0 / 0.3 | 13.1 / 1.7 | 21.1 / 11.7 | 3.6 / 0.2 |
   | 100,000 | 77.2 / 9.8 | 631.5 / 225.7 | 1706 / 1288 | 335.3 / 19.6 |

   It is 18.5 kB after compression with what we need, ours is 1.0 kB. Its model of a selection has no "all but these", and
   its features stop where our hard part starts: focus, virtual rows and keys.
2. **TanStack Virtual is used** (3.15.4, MIT, 13.4 kB). It measures rows of any height and keeps the place when rows come above.
   We only use its numbers: rows stand in the normal flow with empty room between them, so a table stays a table.
3. **react-resizable-panels is not used.** 18.5 kB, a new version almost every other day, and 9 `style` attributes in the HTML of a
   server, which a strict content policy blocks. `core/divider.tsx` is the line that `AppShell` already had.
4. **pragmatic-drag-and-drop is used** (4.0.2, Apache-2.0, 7.1 kB), without its package for hitboxes. It sets styles through the
   CSSOM only. Both packages are `dependencies` of `ui`. Only `./table` and `./tree` load it, and only `./table`, `./list` and `./tree` load TanStack Virtual.
5. **One core.** Selection, lines, sorting, keys, focus, virtual rows and order are in `core/` and shared by `DataTable`, `List`,
   `Tree` and `SortableList` (part 4).
6. **"All" is one flag.** `{ mode: 'include' | 'exclude', ids }`. All 5,000 is `exclude` without ids, and "all on this page" is
   `include` with 50 ids. They cannot be the same value. A selection keeps ids, so it survives sort and filter. When people ask
   something else, "all" ends: call `forNewQuestion`.
7. **The focus is always in the page.** The row with the focus is never taken out, wherever people scroll. When its row is
   deleted, the one that takes its place gets the focus, and the last resort is the table itself. (VERIFIED in Chromium by
   tests, and once in Firefox for table, list and tree.)
8. **A `DataTable` on a phone** is a `Table` on a phone: below 36rem of its own width each row is a block, with the name, one fact
   `aside` and the others below. Columns with `hideInBlocks` are left out, because 24 facts per row are no list: people find them
   in the row that opens. `narrow="table"` keeps the columns and only the name stays in view. The menus of the columns are not
   there: `ColumnPicker` and `DisplayOptions` do the same.
9. **`AppShell` does not change** (ADR 2). A status bar, a filter strip and a column with a list are `header`, `footer` and panes
   of a `SplitView` in `content="flush"`. So there is nothing for six designs to place.
10. **All filters and views are plain data** that an app keeps, in the address with `useQueryState`.

## 3. Traps

| Trap | Answer |
|---|---|
| **A `+` or `~` with nothing named in front of it makes every table slow.** Chromium keeps a list of what could stand there. For `* + x`, `:not(:empty) + x` or `h2 + x` that is every element, so each row that comes makes it look at all cells again: 63 ms per step of scrolling in place of 6 (VERIFIED) | write a slot in front. `fence.ts` now adds the mark `[data-slot]` itself where a rule has a slot, and turns `* + *` into "not the first one". Names of elements without a slot are still slow |
| Every `[data-slot] + [data-slot]` anywhere in a design is asked for each row that comes, because the browser keeps this by the name of the attribute | rows come in parts of four, in an element **without** `data-slot`. Never give these parts a slot, and never put a row directly in the scroller |
| `:nth-child` for stripes | a part has an even number of rows, so 2n is right. 3n is not |
| `[data-slot='table-body']` | is not in a virtual table |
| A frozen cell without a ground | the other columns show through it. Also on hover, selected and `current` |
| `role="grid"` with `aria-expanded` on a row | not allowed: only a `treegrid`. axe finds it |
| A hidden "status" for screen readers beside something wide | made a phone scroll sideways. `data-visually-hidden="status"` is fixed to the window |
| The menu of a drag handle | a menu opens when the button goes down, and that is where a drag starts. `DragHandle` opens it with the click |
| A drag ends when its element leaves the page | the dragged row is in `keep`, as the one with the focus |
| Alt with an arrow | also opens a menu button. `DragHandle` hears the key first |
| A frame of the kit takes the focus while it loads | in a test wait until the frames are there, or open the scene by itself. Two frames with an open field take it from each other all the time |
| `renderItem`, `columns` or `getRowId` made in the render | works, but every row is drawn again. Keep `columns` outside the component |

## 4. Shared, done

| What | For |
|---|---|
| `core/id-set.ts`, `use-choice.ts`, `selection-status.tsx` | what is chosen or open; presses, Shift, Mod+A; says how many. A range that starts where nobody can choose (the name of a group, a row that is off or gone) starts at the first row after it. "All" is never about a row that nobody can choose |
| `core/lines.ts` | rows, groups, children and details as one flat list of lines with levels |
| `core/sort-rows.ts` | a stable sort: numbers, dates, words in the language of the page, empty values last. `Table` uses it too |
| `core/line-keys.ts`, `use-line-focus.ts` | one tab stop, arrows, pages, typing to find, cells, controls in a row, focus that is not lost |
| `core/use-virtual-lines.ts` | which lines are in the page. Up to 50 lines all of them are, so that find in the page works |
| `core/one-tab-stop.ts` | one stop for 24 names of columns |
| `core/order.ts`, `use-drag-lines.ts`, `drag-handle.tsx` | order and places in a tree; dragging; the button with the Move menu; `useMoved` says where something went |
| `core/divider.tsx` | the line between panes. `AppShell` uses it |
| `core/use-phone.ts` | taken out of `Drawer` |
| `FormattedNumber decimalRoom` | keeps the room of digits that are not there, so that points stand below each other with 0, 2 and 3 digits (VERIFIED) |
| `core/pressed-line.ts` | whether a press is on a row or on something in it. Not when people mark words to copy them. `Table`, `DataTable`, `List` and `Tree` use it |
| `core/more-button.tsx` | "Load more" and "Try again" below a list. When it goes away the keys go on at the last row |
| `core/show-chosen.ts`, `use-printing.ts` | brings the chosen tab or view into sight; all lines on paper |
| Words and icons | 69 words in one block of `strings.ts`; the icons `columns`, `display`, `drag`, `exclude`, `filter`, `pin` in all six |
| `structure.css` | the section "Tables, lists and panes for work" |
| Tools | entries of the package from `package.json`; `gen:component <name> <entry>`; the marks in `fence.ts`; a name such as `data-table` is no longer read as an attribute by `check` |
| Rules in designs | four for speed, with the same result: `segmented-control.css` of Cupertino and Cellwork, `toolbar.css` and `prose.css` of Cellwork. Something named now stands before their `+`. And two in `table.css` of Lampblack: its sort button is wider than its words, and would lie below the menu of the column |
| Showcase | `data/customers.ts` (5,000 customers, 24 columns, 8 currencies), `data/places.ts`, `parts/customer-columns.tsx`, `ForceLook` with `before`, `after` and `inside`, a `Specimen` of 420 px high |

**No private token was added.** A new one needs a pair in `tokens/contrast.json` when text or a line lies on it.

**How fast `DataTable` is.** VERIFIED: one design (Switchyard, with the looks of `Table`), production build, headless Chromium, 1440 by
900, 24 columns. The computer was busy (load 17 to 28), so these are upper limits.

| Milliseconds | 5,000 rows | 5,000, processor 4 times slower | 100,000, 4 times slower |
|---|---|---|---|
| One step of 120 px: all work | 11 to 13 | 47 to 55 | 47 to 51 |
| of which style | 5 to 6 | 21 to 24 | 22 to 23 |
| One arrow key | 4 to 5 | 23 to 24 | 28 to 31 |
| Sort by a word | 144 to 178 | 574 to 735 | 1168 to 1300 |

Before the marks in `fence.ts` one step was 70 and 290 to 300. **The goal of 8 ms for a frame at 4 times slower is not reached.** What is
left is the price of new cells: about 60 elements in a row of 24 columns. The looks add to it: measure again when `data-table.css`
is there, with one design. Ideas in order: fewer elements in a cell, no `:has()` in a cell, virtual columns.
A sort of 100,000 rows by a word is slow in the browser: sort on the server.

## 5. Group A: tables and what stands above them

**The behaviour is done.** What is left is the look in each design. Two tests ask for it and fail until it is there:
`forced-tables.test.tsx` (chosen, `current`, where something lands, a filter without a value, the edge of a floating bar)
and "What stays in view" in `data-table-columns.test.tsx` (opaque grounds).

### 5.1 DataTable

A table for work: thousands of rows that people sort, choose, open and change. For up to about 500 rows that people only
read or open use `Table`: it is lighter and needs no height. `DataTable` draws the slots of `Table` (`table`,
`table-grid`, `table-head-cell`, `table-row`, `table-cell` and so on), so **it already has the looks of a table in all
six designs**. `data-table.css` only adds what a `Table` does not have.

```ts
interface DataTableProps<Row> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  label: string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  getRowId: (row: Row) => string;
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  sortRows?: boolean;
  columnState?: ColumnState;
  defaultColumnState?: ColumnState;
  onColumnStateChange?: (state: ColumnState) => void;
  groups?: DataTableGroups<Row>;
  getChildren?: (row: Row) => readonly Row[] | null | undefined;
  canOpen?: (row: Row) => boolean;
  renderDetail?: (row: Row) => React.ReactNode;
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
  selectable?: boolean | ((row: Row) => boolean);
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  rowHref?: (row: Row) => string | undefined;
  onRowPress?: (row: Row, event: React.MouseEvent) => void;
  current?: string | null;
  rowMenu?: (row: Row) => React.ReactNode;
  rowStatus?: (row: Row) => StatusProps | undefined;
  onCellEdit?: (row: Row, column: string, value: string) => Promise<string | void> | string | void;
  rowHeight?: Attributes['row-height'][number];
  lines?: (typeof dataTableSpec.axes.lines)[number];
  fill?: boolean;
  narrow?: Attributes['narrow'][number];
  loading?: boolean;
  empty?: React.ReactNode;
  total?: number;
  more?: 'failed' | 'loading' | 'ready';
  onMore?: () => void;
}

interface DataTableGroups<Row> {
  of: (row: Row) => string;
  label?: (group: string, rows: readonly Row[]) => React.ReactNode;
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
}

interface DataTableColumn<Row> extends Omit<TableColumn<Row>, 'hideBelow' | 'width'> {
  size?: number;
  minSize?: number;
  grow?: boolean;
  hideInBlocks?: boolean;
  edit?: ColumnEdit<Row>;
}

interface ColumnEdit<Row> {
  value: (row: Row) => string;
  check?: (value: string, row: Row) => string | undefined;
  field?: (props: CellFieldProps<Row>) => React.ReactNode;
}

interface ColumnState {
  order?: readonly string[];
  hidden?: readonly string[];
  frozen?: string | null;
  sizes?: Readonly<Record<string, number>>;
}
```

- Slots: `data-table`, `data-table-space`, `data-table-menu`, `data-table-resizer`, `data-table-select`,
  `data-table-indent`, `data-table-toggle`, `data-table-group`, `data-table-group-name`, `data-table-group-count`,
  `data-table-detail`, `data-table-editor`, `data-table-problem`, `data-table-more`. Without a look of their own:
  `data-table-space`.
- Axes: `lines` rows, grid, none (the first is the default). States: hover, active, focus, selected, open, loading,
  empty, dragging, target, invalid. Attributes that need a look: `current`; `frozen` inner, edge; `edge` before, after;
  `editable`. Attributes that a design may ignore: `shifted`, `index`, `side`, `align`, `aside`, `label`, `narrow`,
  `popup-open`, `pressable`, `row-header`, `row-height`, `sorted`, `sticky`, `fill`, `struck`, `tone`, `wide`.
- Behaviour: only the rows on the screen are in the page, from 51 rows on. Sorting is done here, or by a server with
  `sortRows={false}`. The columns have the size that people gave them, and never one of their content; one column
  (`grow`) takes the room that is left. Frozen columns take at most half of the width. `columnState`, `sort`, `open` and
  `selection` are plain data, controlled or not. Rows are closed at the start (`open`), and groups are open
  (`groups.open`, by name): they are two values. An edit that is saving can fail, and then the field stays with the
  reason; an answer that comes after people began another edit is ignored, so an app also says a failure in a `Toast`. The text
  in an open field stays when rows come in above it. An error is `empty` with `EmptyState kind="error"`. More rows are asked
  for near the end, and by a button after a failure. People drag a column by its name. A press beside the name opens the row,
  but not in a cell that people can change: there a press gives the focus, and a double press or Enter opens the field. On
  paper all rows are drawn, up to 1,000: for more an app offers a file.
- Keyboard and screen reader: two stops for Tab: the names of the columns and the rows. Up, Down, PageUp, PageDown, Home
  and End go over the rows, Mod+Home and Mod+End to the first and the last one from any cell. Right goes into the cells,
  Left back to the row; in a tree or with groups they first open and close. All of this mirrors from right to left.
  Space chooses, Shift+Space chooses a range, Mod+A all rows that show, Escape gives the choice up. Enter opens the row,
  or changes the cell; F2 does the same in a cell. Letters go to the row whose name starts with them. The menu of a
  column sorts, moves, makes wider and narrower, freezes and hides, so nothing needs a pointer. How many are chosen is
  said, also when that is everything. It is a `grid`, and a `treegrid` with groups, children or details. `aria-rowcount`
  has all rows, also those on the server, and is -1 when groups or details make that unknown. An app hears a key first, with
  `onKeyDown`, and `preventDefault` keeps it from the table. When the button for more goes away, the keys go on at the last row.
- The same everywhere: scrolling, sizes, what stays in view, the least size of targets, the blocks of a phone.
- A design decides: opaque grounds for what stays in view (`[data-frozen]`, the head and the foot: rows go below them),
  a line or a shadow at `frozen="edge"` when `shifted`, the lines of `lines`, `current` beside `selected`, the button
  and the edge of a column, the line of a group, the field in a cell, the reason below it. **A virtual table has no
  `table-body`**: its `tbody`s have no slot. A rule that starts with `[data-slot="table-body"]` does not reach it, so
  write `[data-slot="table-grid"] > tbody`. No sibling rule between rows or cells.
- Kit page: complete: many rows, each `lines`, groups, rows in rows, a detail, each state, loading, empty, error, more
  rows, and scenes for a cell in change, a refused value and the menu of a column.
- Left out: choosing a range of cells, copying cells, sorting by more columns, groups in groups, a foot for each group,
  virtual columns (24 are fine, above 30 hide some).

### 5.2 ColumnPicker

The button that says which columns show, and in which order. Its value is the `columnState` of the table, so both always
say the same. On a phone it takes the place of the menus of the columns. In `./table`.

```ts
interface ColumnPickerProps<Row> {
  columns: readonly DataTableColumn<Row>[];
  value: ColumnState;
  onValueChange: (value: ColumnState) => void;
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
```

- Slots: `column-picker`, `column-picker-item`, `column-picker-handle`.
- No axes. States: hover, dragging, target. Attributes that need a look: `edge` before, after.
- Behaviour: the column with the name of the row cannot be hidden. "Reset" gives everything back, also sizes and what
  stays in view.
- Keyboard and screen reader: a `dialog` with a list of boxes. Alt with Up and Down on the handle moves a column, and so
  does its menu. The new place is said.
- A design decides: a row with its handle, the line where a dragged one lands (`target` with `edge`), the one that is
  dragged.
- Kit page: complete, each state in a scene, because the list is in a layer.
- Left out: search in the columns: 24 can be read. Freezing is in the menu of a column.

### 5.3 BulkActionBar

What people can do with everything they chose. It shows while something is chosen. **It is where "all on this page" and
"all 5,000" must not be confused**, so it says a number, and "Select all 5,000" is a step of its own.

```ts
interface BulkActionBarProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  selection: IdSet;
  total: number;
  elsewhere?: number;
  onClear: () => void;
  onSelectAll?: () => void;
  children: React.ReactNode;
  placement?: (typeof bulkActionBarSpec.axes.placement)[number];
}
```

- Slots: `bulk-action-bar`, `bulk-action-bar-count`, `bulk-action-bar-actions`.
- Axes: `placement` floating, inline (the first is the default). States: none.
- Behaviour: `elsewhere` says how many of the chosen ones the filter hides now. What has no room goes into a menu, as in
  `Toolbar`. When the bar goes away while the focus is in it, the focus does not fall to the page, and neither when "Select
  all" goes away. On a phone the actions go below the number.
- Keyboard and screen reader: a `group` with the number as its name, and the actions in a `Toolbar`. The list itself
  says the number when it changes, so it is not heard twice.
- The same everywhere: floating: it sticks to the end of the list, in the middle, above the rows.
- A design decides: the ground, edge and shadow of `floating` against `inline`, and enough contrast for a danger action
  on it. A floating bar lies on rows: it needs an opaque ground.
- Kit page: complete.
- Left out: the actions themselves, and a dialog that asks: the app writes these.

### 5.4 FilterBar

The filters of a list as chips: what it is about, how it compares, with what, and a cross. Each part can be changed by
itself. All of them must be true. For values with counts beside the list use `FacetList`.

```ts
interface FilterBarProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  fields: readonly FilterField[];
  value?: readonly Filter[];
  defaultValue?: readonly Filter[];
  onValueChange?: (value: readonly Filter[]) => void;
  end?: React.ReactNode;
}

interface FilterField {
  id: string;
  label: string;
  icon?: React.ReactNode;
  kind: FilterKind;
  items?: readonly ChoiceOption[];
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly ChoiceOption[]>;
  format?: (value: string) => string;
  tests?: readonly FilterTest[];
  editor?: (props: FilterEditorProps) => React.ReactNode;
}

interface FilterEditorProps {
  values: readonly string[];
  onValuesChange: (values: readonly string[]) => void;
  label: string;
}

type FilterTest = 'contains' | 'empty' | 'is' | 'isNot' | 'less' | 'more' | 'notContains' | 'notEmpty';

interface Filter {
  field: string;
  test: FilterTest;
  values: readonly string[];
}
```

- Slots: `filter-bar`, `filter-bar-chip`, `filter-bar-field`, `filter-bar-test`, `filter-bar-value`,
  `filter-bar-remove`, `filter-bar-end`.
- No axes. States: hover, active, focus, open, invalid.
- Behaviour: the app only hears whole filters: while people choose a value, nothing changes in the list. A field that an
  app does not have any more is left out. `filtersToText` and `textToFilters` make it short for the address
  (`status.is.late,failed~mass.more.500`), and `passesFilters` applies it to rows in the browser. These three have no
  React in them, so a server can use them. They do not know the fields: an app leaves out the filters of a field that is gone
  before it asks for rows. A filter without a value says "choose a value". A number is written in the language of the page and
  kept as data. What `loadItems` found keeps its name in the chip; a value from an address has only its id until then, so
  give `format`.
- Keyboard and screen reader: each chip is a `group` with the name of its field. Each part is a button. After a chip
  goes away the focus goes to what stands beside it.
- The same everywhere: the bar wraps, a long value is cut off first and then a long name, every part is at least as large as a target.
- A design decides: a chip of four parts that reads as one thing, `open` while its popover is open, `invalid` without
  colour alone, room between the buttons (see part 9).
- Kit page: complete.
- Left out: "or" between filters, groups of filters, dates (there is no `DateField` yet: `editor` takes one).

### 5.5 SavedViews

Names for filters and display that people use again. The app keeps the views, and says with `changed` whether what
people see differs from the one that is on.

```ts
interface SavedViewsProps extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  label?: string;
  views: readonly SavedView[];
  value: string | null;
  onValueChange: (id: string) => void;
  changed?: boolean;
  onSave?: (id: string) => void;
  onSaveNew?: (name: string) => void;
  onReset?: () => void;
  onRename?: (id: string, name: string) => void;
  onDelete?: (id: string) => void;
  onShare?: (id: string) => void;
  onReorder?: (ids: readonly string[]) => void;
}

interface SavedView {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  fixed?: boolean;
}
```

- Slots: `saved-views`, `saved-views-list`, `saved-views-item`, `saved-views-count`, `saved-views-changed`.
- No axes. States: hover, active, focus, selected.
- Behaviour: save, save as a new one, back to what was saved, rename, share, move and delete are in one menu, and only
  those that the app has a function for. A `fixed` view cannot be changed.
- Keyboard and screen reader: a `group` of buttons, the one that is on has `aria-current`. The name is asked in a
  popover with a form, at the button of the menu, and that button has the focus afterwards. Where a view went is said.
- The same everywhere: the view that is on is scrolled into sight. The views scroll sideways on a phone, and the menu stays in view.
- A design decides: the view that is on, also in forced colours, the number, and the mark that it has changes: a dot
  alone is not enough.
- Kit page: complete.
- Left out: dragging a view: the menu moves it, and this keeps the package for dragging out of the main entry.
  `TabLinks` are for pages, not for views.

### 5.6 DisplayOptions

One button for how a list looks: list or board, groups, order, and what shows of each thing. Its value is plain data.
What the app leaves out does not show.

```ts
interface DisplayOptionsProps {
  value: DisplayValue;
  onValueChange: (value: DisplayValue) => void;
  layouts?: Choices;
  groupings?: Choices;
  orders?: Choices;
  properties?: Choices;
  onReset?: () => void;
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface DisplayValue {
  layout?: string;
  group?: string | null;
  order?: { by: string; direction: 'ascending' | 'descending' };
  properties?: readonly string[];
}
```

- Slots: `display-options`, `display-options-row`, `display-options-label`, `display-options-properties`.
- No axes. States: none.
- Keyboard and screen reader: a `dialog` with a name for each row. All controls in it are components that exist.
- The same everywhere: a control stands beside its label, and below it when there is no room.
- A design decides: the rows, their labels, and the properties as small `Tag`s.
- Kit page: complete.
- Left out: free fields of the app: it is a `Popover`, so an app can write its own.

## 6. Group B: lists, trees and panes

**The behaviour is done.** What is left is the look in each design. `forced-panes.test.tsx` asks for it with pixels: chosen,
`current`, `unread`, where something lands, the bar of a count and the line between panes. It fails until the looks are there.

### 6.1 List

Records below each other, up to 100,000: messages, tasks, files. The keys go through it as one thing. For a few rows
with other content use `ItemGroup`, for facts in columns `DataTable`, for things in things `Tree`. In `./list`.

```ts
interface ListProps<Item> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  label: string;
  items: readonly Item[];
  getKey: (item: Item) => string;
  renderItem: (item: Item) => ListItemContent;
  isDisabled?: (item: Item) => boolean;
  groups?: ListGroups<Item>;
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
  selectionMode?: 'multiple' | 'none' | 'single';
  boxes?: boolean;
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  onItemPress?: (item: Item) => void;
  current?: string | null;
  getText?: (item: Item) => string;
  lines?: (typeof listSpec.axes.lines)[number];
  fill?: boolean;
  holdPlace?: boolean;
  follow?: boolean;
  loading?: boolean;
  empty?: React.ReactNode;
  total?: number;
  more?: 'failed' | 'loading' | 'ready';
  onMore?: () => void;
}

interface ListItemContent extends StatusProps {
  media?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  unread?: boolean;
}

interface ListGroups<Item> {
  of: (item: Item) => string;
  label?: (group: string, items: readonly Item[]) => React.ReactNode;
  collapsible?: boolean;
}
```

- Slots: `list`, `list-space`, `list-group`, `list-group-toggle`, `list-group-name`, `list-group-count`, `list-item`,
  `list-item-select`, `list-item-media`, `list-item-content`, `list-item-title`, `list-item-meta`,
  `list-item-description`, `list-item-actions`, `list-more`, `list-empty`. Without a look of their own: `list-space`.
- Axes: `lines` 2, 1, 3 (the first is the default). States: hover, active, focus, selected, open, disabled, loading,
  empty, struck. Attributes that need a look: `current`; `unread`; `tone` neutral, warning, danger. Attributes that a
  design may ignore: `index`, `fill`, `pressable`.
- Behaviour: groups can close (`open` has their names). `renderItem` gives data and not elements, so that every list has
  the same lines and a design can place them. Without boxes the keys choose (as in mail beside a message), with `boxes`
  they only move and a press opens. `holdPlace` keeps what people read in its place when items come above it. `follow`
  starts at the end and stays there, for a conversation; the keys start at the last row too. With one of these two only the
  rows on the screen are in the page, also of a short list. When the button "Load more" goes away, the keys go on at the
  last row. A press does not open a row when people mark its words to copy them.
- Keyboard and screen reader: one stop for Tab. Up, Down, PageUp, PageDown, Home, End. Shift chooses a range, Ctrl or
  Command with a press one more, Mod+A all (also from the name of a group), Space one, Enter opens. With boxes Escape gives the choice up. How many are chosen is said, from two on where the
  keys choose. Typing goes to an item only with `getText`: in mail a letter is a command. It is a `grid` with one cell
  in a row, because rows have buttons, which a `listbox` may not have; a `treegrid` when groups can close. "Unread" is
  said as a word.
- The same everywhere: what stands where in a row, and what is cut off.
- A design decides: the mark of `unread`, which must not be only a colour or only a weight; `current` beside `selected`;
  actions that show on hover must also show with the focus and with a finger.
- Kit page: complete.
- Speed: a list of 50,000 with three lines and `holdPlace`: 8 ms for a step of scrolling and 3 ms for a key (VERIFIED in
  Chromium, React for development, no looks yet, on a busy computer, so upper limits).
- Left out: swiping (the actions are buttons), names of groups that stay in view.

### 6.2 Tree

Things in things: files in folders, pages below pages. For two levels that stay open use `Sidebar`, for rows with
columns the `getChildren` of `DataTable`. In `./tree`.

```ts
interface TreeProps<Item> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  label: string;
  items: readonly Item[];
  getKey: (item: Item) => string;
  getName: (item: Item) => string;
  renderItem: (item: Item) => TreeItemContent;
  getChildren: (item: Item) => readonly Item[] | null | undefined;
  canOpen?: (item: Item) => boolean;
  loadChildren?: (item: Item, signal: AbortSignal) => Promise<readonly Item[]>;
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
  selectionMode?: 'multiple' | 'none' | 'single';
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  onItemPress?: (item: Item) => void;
  current?: string | null;
  isDisabled?: (item: Item) => boolean;
  onMove?: (move: TreeMove<Item>) => void;
  canMove?: (move: TreeMove<Item>) => boolean;
  variant?: (typeof treeSpec.axes.variant)[number];
  fill?: boolean;
  empty?: React.ReactNode;
}

interface TreeItemContent {
  icon?: React.ReactNode;
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}

interface TreeMove<Item> {
  item: Item;
  parent: Item | null;
  index: number;
}
```

- Slots: `tree`, `tree-space`, `tree-item`, `tree-indent`, `tree-toggle`, `tree-icon`, `tree-title`, `tree-meta`,
  `tree-actions`, `tree-handle`, `tree-problem`, `tree-empty`. Without a look of their own: `tree-space`.
- Axes: `variant` plain, nav (the first is the default). States: hover, active, focus, selected, open, dragging, target,
  disabled, loading, empty. Attributes that need a look: `edge` before, after, inside; `current`. Attributes that a
  design may ignore: `index`, `fill`, `pressable`.
- Behaviour: children can come later (`loadChildren`): asked once, with a signal, and when it fails the row says so and
  people can ask again. People move things in three ways that do the same: dragging, the menu of the handle, and Alt
  with the arrows. Nothing can go into itself. A closed branch opens when something is moved into it with the menu,
  and when people hold something over it for 0.7 seconds. The menu has only branches where `canMove` lets it go.
- Keyboard and screen reader: one stop for Tab. Right opens or goes to the first child, Left closes or goes to the
  parent, both mirrored. Letters go to a name. Alt+Up and Alt+Down move, and at the first
  and the last place of a branch out of it. It is a `treegrid` with
  levels. "Gate A: place 2 of 3" is said after each move.
- The same everywhere: one step in for each level, the button that opens, the handle.
- A design decides: a line in `tree-indent` if the design has one (there is one for each level above, and none in
  the room that a row without a button has), where a dragged one lands (`edge` before, after,
  inside), `nav` as in a `Sidebar`.
- Kit page: complete.
- Left out: changing a name in place, dragging several at once, dragging between two trees.

### 6.3 SortableList

A short list that people put in order: the stops of a crossing, the columns of a board. For up to about 100 items; it is
not virtual. In `./tree`, because it shares the package for dragging.

```ts
interface SortableListProps<Item> extends Omit<React.ComponentProps<'ul'>, 'children'> {
  items: readonly Item[];
  getKey: (item: Item) => string;
  getName: (item: Item) => string;
  renderItem: (item: Item, index: number) => React.ReactNode;
  onReorder: (items: Item[]) => void;
  orientation?: (typeof sortableListSpec.axes.orientation)[number];
  canMove?: (item: Item) => boolean;
  disabled?: boolean;
}
```

- Slots: `sortable-list`, `sortable-list-item`, `sortable-list-handle`, `sortable-list-content`.
- Axes: `orientation` vertical, horizontal (the first is the default). States: hover, focus, dragging, target, disabled.
  Attributes that need a look: `edge` before, after.
- Behaviour: nothing moves until the app gives the items back in their new order. An item that cannot move has no
  handle, and others can go around it. A button in an item may take the item away: the focus goes on to the next one.
- Keyboard and screen reader: it stays a `list`. The handle is a button: a press opens a menu with up, down, first and
  last; Alt with the arrows moves it. The focus stays on the handle, and the new place is said.
- A design decides: the item that is dragged, the line where it lands, the handle at rest and under the pointer.
- Kit page: complete.
- Left out: dragging between lists: that is a board.

### 6.4 SplitView

Panes beside each other with lines that people drag, such as a list and a message. The page around it needs a height:
put it in an `AppShell` with `content="flush"`. In `./split-view`.

```ts
interface SplitViewProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  panes: readonly (SplitPane | false | null | undefined)[];
  orientation?: (typeof splitViewSpec.axes.orientation)[number];
  layout?: SplitLayout;
  defaultLayout?: SplitLayout;
  onLayoutChange?: (layout: SplitLayout) => void;
  storageKey?: string;
  shown?: string;
  defaultShown?: string;
  onShownChange?: (id: string) => void;
}

interface SplitPane {
  id: string;
  label: string;
  size?: (typeof splitViewSpec.attributes.size)[number];
  min?: number;
  max?: number;
  collapsible?: boolean;
  header?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  flush?: boolean;
}

interface SplitLayout {
  sizes?: Readonly<Record<string, number>>;
  folded?: readonly string[];
}
```

- Slots: `split-view`, `split-pane`, `split-pane-back`, `split-pane-header`, `split-pane-body`, `split-pane-footer`,
  `split-view-divider`. Without a look of their own: `split-pane`, `split-pane-body`.
- Axes: `orientation` horizontal, vertical (the first is the default). States: hover, active, focus, dragging.
  Attributes that a design may ignore: `size`, `shown`, `folded`, `side`.
- Behaviour: exactly one pane has no `size`, and takes the room that is left. `storageKey` remembers the sizes in the
  browser; what it finds there is checked. The pane without a `size` keeps its `min` (160, or 80 below each other), so
  nobody can push it away, and in a small window the others become smaller. Below 640 px of its own width one pane shows at a time, with a way back;
  `shown` is for the address. The size is set through the CSSOM, so a strict content policy does not block it and the
  HTML of a server has no `style`.
- Keyboard and screen reader: each pane is a region with a name. The line is a `separator` with a value in pixels:
  arrows, Home, End, Enter folds a `collapsible` pane, a double press gives the size of the design back. When the pane
  with the focus goes away, on a phone or because the app folds it, another one gets it.
- The same everywhere: all of the layout, one pane on a phone, and room on both sides of the line to take hold of it: 4
  px, and 12 px for a finger.
- A design decides: the line in all its states, also in forced colours; the room in a pane that is not `flush`.
- Kit page: complete.
- Left out: panes in panes as one value (put a `SplitView` in a pane), sizes in percent.

### 6.5 SidePanel

Facts and controls of what is chosen, beside the page. The page keeps working. On a phone it is a `Drawer`, with the
same props.

```ts
interface SidePanelProps extends Omit<React.ComponentProps<'aside'>, 'title'> {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  side?: (typeof sidePanelSpec.axes.side)[number];
  size?: (typeof sidePanelSpec.attributes.size)[number];
}
```

- Slots: `side-panel`, `side-panel-header`, `side-panel-title`, `side-panel-description`, `side-panel-actions`,
  `side-panel-body`, `side-panel-footer`.
- Axes: `side` end, start (the first is the default). States: none. Attributes that a design may ignore: `size`.
- Behaviour: it takes no focus when it opens: people go on in the list. When they close it from inside, the focus goes
  back to where they were last, which can be another row than the one that opened it. On a phone `ref`, `id` and the like
  go to the content of the drawer. It has no line to change its size: in a pane of a `SplitView` it takes the size of the pane.
- Keyboard and screen reader: an `aside` with its title as the name. Escape in it closes.
- The same everywhere: only the body scrolls. The title is first in the DOM, then the actions and the cross.
- A design decides: the edge on the side of the page (`side`), the room, the header. Room between the actions and the
  cross (see part 9).
- Kit page: complete, with a scene on a phone.
- Left out: several panels on top of each other, a panel over the page on a middle width.

### 6.6 StatusBar

A thin line of facts below the content: how many there are, what is chosen, whether we are connected.

```ts
interface StatusBarProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  label?: string;
  start?: React.ReactNode;
  end?: React.ReactNode;
}

interface StatusBarItemProps extends Omit<React.ComponentProps<typeof BaseButton>, 'nativeButton' | 'render'> {
  icon?: React.ReactNode;
  tone?: StatusTone;
}
```

- Slots: `status-bar`, `status-bar-start`, `status-bar-end`, `status-bar-item`, `status-bar-icon`.
- No axes. States: hover, active, focus, disabled. Attributes that need a look: `pressable`; `tone` neutral, warning,
  danger.
- Behaviour: an item with `onClick`, or as the trigger of a `Menu`, is a small button; the others are words. What has no
  room is left out as a whole, the last ones of each side first, and a button that is left out shows when the keys come to
  it. One fact that is wider than the bar ends with dots.
- Keyboard and screen reader: a `group` with a name. It says no changes by itself: news is a `Toast` or a `Banner`.
- A design decides: the height, the line above it, items that are buttons under the pointer and off, the two tones.
- Kit page: complete.
- Left out: a place of its own in `AppShell`: see decision 9.

### 6.7 FacetList

The values that are in a list, with how many of each. People keep some, or leave some out. For filters that people build
themselves use `FilterBar`. An app can have both: they are two values.

```ts
interface FacetListProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  facets: readonly Facet[];
  value?: FacetChoices;
  defaultValue?: FacetChoices;
  onValueChange?: (value: FacetChoices) => void;
  shown?: number;
}

interface Facet {
  id: string;
  label: string;
  values: readonly FacetValue[];
  searchable?: boolean;
  loading?: boolean;
}

interface FacetValue {
  value: string;
  label: string;
  count?: number | null;
}

interface FacetChoice {
  include?: readonly string[];
  exclude?: readonly string[];
}
```

- Slots: `facet-list`, `facet-list-group`, `facet-list-title`, `facet-list-values`, `facet-list-value`,
  `facet-list-label`, `facet-list-count`, `facet-list-bar`, `facet-list-exclude`, `facet-list-empty`.
- No axes. States: hover, focus, selected, struck, loading, disabled.
- Behaviour: the first `shown` values show, and always those that are on or that people pressed. While counts are on their way the old ones
  stay (`loading`). A value with 0 can still be chosen, and looks as if it is off.
- Keyboard and screen reader: each facet is a `group` with a heading. A box keeps a value, the button after it leaves it
  out, and so do = and - on a value. What is left out is struck through, and its button is pressed. The button has the icon
  `exclude`.
- A design decides: the bar of a count (an element of its own: in forced colours it needs an edge or
  `forced-color-adjust`), a value that is left out, which must not be only a colour.
- Kit page: complete.
- Left out: two ends of a number: use a `Slider` beside it. Folding a facet: put it in a `Collapsible`.

## 7. Join: pages that use this

Text and data are invented. Two pages in `pages/registry.ts`, from `docs/research/example-uis.md` 4.4 and `complex-pages.md`.

**Back office** (`/back-office`): support finds a customer, checks a payment, and pays a crossing back.

- `AppShell content="flush"`, in it a `SplitView`. Header of the first pane: `SavedViews`, then `FilterBar` with `ColumnPicker` and
  `DisplayOptions` in `end`. The pane: `DataTable fill` with 5,000 customers and 24 columns. Its footer: `StatusBar`.
- A row opens `SidePanel` in the second pane: `DescriptionList`, `Tabs` with counts, a small `Table` of payments. The open row is
  `current`, and in the address.
- `BulkActionBar` floats at the end of the table. Block 1, block 50 on this page, block all 5,000: three different questions.
- View, filters, order, columns and the open customer are in the address. A link gives another person the same.
- `?state=slow`, `failed`, `empty`, and an edit that is refused.
- Keys: `/` finds, arrows, Enter opens, Mod+Z takes a delete back (`Toast` with Undo).
- Passes when: the points of a column stand below each other; the selection survives sort and filter, and the bar says how many
  are hidden; two currencies are never added (the foot counts customers and no money); 30 rows in view at 1440 by 900 when
  compact; "all on this page" and "all 5,000" cannot be confused.
- Test: with keys only, filter, choose three, sort, block them, undo.

**Mail** (`/mail`): the messages of the harbour office.

- A `SplitView` of three: `Tree variant="nav"` with 40 mailboxes and counts, `List lines="3" fill holdPlace` with 50,000 messages, and
  the message. On a phone these are three pages on top of each other, with Back.
- The keys choose, and the message opens a moment after the last key, not for each message on the way.
- Archive chooses the next message. New mail does not move what people read (`holdPlace`). Unread is not only a colour.
- Drag a mailbox into another one, and the same with its menu. Reading only: a field for writing with looks is a later round.
- Test: archive three with the keyboard, move a mailbox with its menu, come back to the same width of the panes.

**Old places.**

| Where | What |
|---|---|
| Fleet | the facts of a ship in a `SidePanel`. The filters as `FilterBar`, if it does not get longer |
| Todo | the order of tasks with `SortableList` |
| Departures | stays a `Table`: 200 rows that people read |
| Settings | the order of the harbours with `SortableList` |

**Merge with the other round.** It adds `rowMenu` and `popup-open` to `Table`; `DataTable` has the same prop with the same name, and the
attribute is in its contract. It moves the widest limit of a container from 45rem to 49rem in `structure.css`: the limits of this
batch are 36rem and 40rem, and do not change. **`fence.ts` changes the CSS of every component in every design**: after the merge run the
whole component suite, `pnpm e2e` and WebKit once, and `pnpm fidelity` on the Mac of the owner.

## 8. Who owns which file

Nobody changes a file of another group. If a shared file is wrong, say so to the coordinator, or make the smallest change and
tell it in your answer.

| Owner | Files |
|---|---|
| A | `packages/ui/src/`, `packages/design-*/src/<name>.css`, `apps/showcase/src/pages/kit/` and `tests/components/` for data-table, column-picker, bulk-action-bar, filter-bar, saved-views, display-options. Also `table` there and in the designs, and `parts/customer-columns.tsx`. In `structure.css` the rules of these slots |
| B | the same for list, tree, sortable-list, split-view, side-panel, status-bar, facet-list. In `structure.css` the rules of these slots |
| Join | `apps/showcase/src/pages/*.tsx`, `pages/registry.ts`, `data/`, `tests/e2e/`, `tests/support/work-parts.tsx`, `accessibility.test.tsx`, `server.test.tsx`, `props.test.tsx`, `pixels.test.tsx`, `AGENTS.md` |
| Shared, done | `core/`, `design/`, `icons/`, `index.ts` and the files of the entries, `tools/`, `styles.css` and `icons.tsx` of each design, `kit/matrix.tsx`, `fence.test.tsx`, `lines.test.ts`, `filters.test.ts` (this one goes with A when `filters.ts` changes) |
| Both, with care | `tokens/*.json` of a design: only add. `*.gen.css` and `slots.json`: never by hand, run `pnpm gen` after a merge |

One selector in `structure.css` names slots of both groups: the least size of small buttons (`sortable-list-handle` and seven more).
`core/drag-handle.tsx` stands in `ColumnPicker` of A and in `Tree` and `SortableList` of B: its slot is of each component, its button
is an `IconButton`.

## 9. When it is done

1. `pnpm check` passes in all six designs, and `pnpm run ci` in Chromium. Now `check` fails on missing looks only (177 in each
   design, all "no rule for"), and because of them "is complete" in `check-designs.test.ts`, "is right before it is broken" in
   `check-source.test.ts`, and `third-design.test.ts`.
2. `kit-contract.spec.ts` and `smoke.spec.ts` pass for the 13 kit pages. "Shows every slot, variant and state" and "does not make a
   phone scroll sideways" do already in all six (VERIFIED). What needs a look: visible variants, chosen in forced colours, and
   room between small buttons ("target-size"): 14 tests of `smoke.spec.ts`, `display-options` and `filter-bar` in Cellwork and
   Cupertino, `facet-list`, `saved-views` and `side-panel` in Cupertino.
3. Forced colours, with pixels: the chosen row, `current`, the frozen edge, unread, the bar of a count, the line of a `SplitView`.
4. 320 px and German words for each. Right to left for the table (frozen columns), the tree and the panes.
5. A finger: open a row, drag a line, a long press for `rowMenu`, a handle. Dragging with a finger is not tested at all yet.
6. Scrolling and an arrow key in `DataTable` measured again in one design with its looks. Not slower than part 4.
7. The weight of CSS: 2.4 kB for one component after compression. `table.css` of Pebblework is already close to its own limit.
8. The coordinator runs WebKit. Look there first at: the focus in virtual rows, `position: sticky` in the foot and in frozen cells,
   dragging, folded panes, the room of a scroll bar.

## 10. What the makers of the looks must know

**State now** (VERIFIED, without looks). `pnpm check` says 177 problems in each design (176 in Lampblack), all "no rule for". Because
of them these fail, and nothing else does:

| Test | How many | What it asks for |
|---|---|---|
| `forced-tables.test.tsx` | 48, 8 in each design | chosen, `current`, the view that is on, `invalid`, where something lands, the edge of a floating bar |
| `forced-panes.test.tsx` | 72, 12 in each design | chosen, `current`, `unread`, where something lands, the bar of a count, the line between panes |
| `data-table-columns.test.tsx`, "What stays in view" | 4: only two designs pass now | an opaque ground for `[data-frozen]` and the foot |
| Tools: "is complete", `check-source`, `third-design` | 8 | that `check` passes |

Do not change these tests to fit a look. The two files with forced colours only run in Chromium.

**What is there already.** `structure.css` has where things stand, what scrolls, what is cut off and the least size of targets. A
design adds colour, room (`padding`, `gap`), type, lines and motion. Do not set again: `position`, `z-index`, `overflow`, `display` or a
size where it is set there. If one of them is wrong, say so, because it is wrong for six designs.

**Rules for rows** (`DataTable`, `List`, `Tree`), which are not all in the page:

1. **No `margin` on a row or a group, and no `gap` between rows.** The script measures the box of a row, and does not count a margin: the
   list would jump while people scroll. Use `padding`, or a border in the row.
2. **No rule about the neighbour of a row** (`+`, `~`, `:first-child`, `:last-child`): rows stand in parts of four, so it is wrong at
   each part, and slow. A line between rows is a border of each row. Stripes with `:nth-child(2n)` are right.
3. **No transition of a height**, and no `:has()` in a cell or a row: rows come and go at each step of scrolling.
4. A row may have any height. The list measures it.

**The focus: nine places, and `check` asks for only one of them.** Look at each with the keyboard:

| Where | What has the focus |
|---|---|
| `DataTable`, a row | `[data-slot='table-row']`. In a `Table` a row never has it, so no design has a look for it yet |
| a cell | `[data-slot='table-cell']`, also in the head of a row |
| the name of a group | `[data-slot='data-table-group']` |
| a row with details | **a `tr` without a slot**: `[data-slot='data-table-detail']` is the cell in it. Write `[data-slot='data-table'] tr:focus-visible` once for all rows |
| in the head | `table-sort`, `data-table-menu`, `data-table-resizer` |
| `List`, `Tree` | `list-item`, `list-group`, `tree-item`, and their toggles |
| `FilterBar`, `SavedViews` | each part of a chip, each view |
| `SplitView` | `split-view-divider` |
| `StatusBar` | an item with `pressable` |

**A ring must lie inside.** Cells, names of columns, lists, trees, the row of views and the status bar cut off what is outside them:
`outline-offset` below zero, or an inset shadow. A shadow is gone in forced colours, so there an `outline` is needed.

**Grounds in a `DataTable`.** `[data-frozen]`, the head and the foot lie on rows. Each needs an opaque ground, and it must be the ground
of the row that it is in: at rest, `hover`, `data-selected`, `data-current`, `data-popup-open`, `struck`, and each with another. A colour
that lets the ground through goes on top of an opaque one, as a `background-image` or with `color-mix`. `frozen="edge"` shows a line
only when the table is `shifted`.

**Several states on one row.** These come together in the pages of part 7, and people must see each of them: `selected` with `current`,
`unread` with `selected`, `current` with the focus, and `target` on a chosen row. In forced colours too: the tests look at one state at
a time, so nobody tests them together. `selected` gives new values to the public text, status and border tokens, as in `table.css`.

**Small things that are easy to miss.**

- The sort button and the menu share the head of a column, and the menu always shows. If a design gives `table-sort` a negative margin
  or a wider box, its `max-inline-size` must leave `--ui-target-size` for the menu. `table.css` of Lampblack does this.
- `data-table-problem` hangs below its cell, over other rows: it is a layer and needs a ground, an edge and a shadow.
- `tree-indent` stands once for each level above. The room of a row without a button is a `span` without a slot, so no line is drawn there.
- `list-item-actions` and `tree-actions` that show with the pointer must also show with the focus in the row, while a menu of them is open,
  and on `(hover: none)`. Hide the buttons in them (`> *`) and not the slot: the button itself has `data-popup-open`, so no `:has()` is
  needed. With `opacity`, never with `display`: the keyboard must find them, and the words beside them must not jump.
- `facet-list-bar` has only its width. The design gives its height and colour. It is an element, so give it a border or
  `forced-color-adjust: none` in forced colours.
- `split-view-divider` has no size: without one it is not there. Its `::after` is the place to take hold of, 4 px wider on each side, and
  12 px for a finger. Draw with `::before`.
- A chip of a filter: its parts stand against each other. The room between two chips, and between small buttons in `display-options`,
  `facet-list`, `saved-views` and `side-panel`, comes from the design. `smoke.spec.ts` asks for it ("target-size").
- `decrease` is the half of a stepper in Cupertino, and `noAccess` is a lock. For "leave out" use `exclude`.
- The words of these states are there for people who hear the page: "Unread", the reason of a struck row, "Show more". A design never
  brings them into sight.

**The weight.** `budget.ts` gives a component 2,400 bytes alone after compression, and 525 for each one in the whole. `data-table.css`
does not repeat `table.css`. `pnpm build` says when it is too much.

**In this order for each design:** `data-table`, `list`, `tree` with `sortable-list` and `column-picker` (one line where things land, for
all of them), `filter-bar` with `saved-views`, `split-view` with `side-panel` and `status-bar`, `facet-list`, `bulk-action-bar`,
`display-options`. After each one: `pnpm check <id>`, its kit page in `/compare?page=kit/<name>` in light and dark, forced
colours, 320 px, right to left. At the end `kit-contract` and `smoke` for the 13 kit pages.

**Known, and not repaired:** in a small window where panes are squeezed, dragging one gives a few pixels back to another. The
limits of a pane do not look at the window. An app that refuses a move still hears "place 2 of 3" said.
