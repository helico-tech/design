# Build plan for batch 3: popups, reading and finding

2026-12-27. For the agents that build it. Read this file, `AGENTS.md`, ADR 3 and your own group in part 8. You need no other
agent.

**The base is done.** Every component of this batch is in the repo with its behaviour, its contract, a complete kit page and
first tests. What is missing is the look in each of the six designs: the files `packages/design-*/src/<name>.css` are there and
empty. The code is the truth: where this file and the code differ, trust the code and correct this file. The types below come
from the source, without its comments.

**No WebKit on this Mac**, also not for one test. Use Chromium, and Firefox for a second opinion.

**Labels.** VERIFIED: run in Chromium by this plan. SPEC: from `docs/research`. ASSUMED: judgement; change it when it looks
wrong. All looks below are SPEC or ASSUMED; look at `.shots/idea-<design>-*.png` first.

**Short names.** Cup Cupertino, Swi Switchyard, Lam Lampblack, Peb Pebblework, Rul Rulingpen, Cel Cellwork.

## 1. What is built

| Group | Parts |
|---|---|
| Shared (done) | the ground of all layers, keys, search, page numbers, the list of options, 40 words, 2 icons, 4 pictures |
| A. Popups and actions | `Popover`, `InfoTip`, `HoverCard`, `ContextMenu`, `Drawer`, `Toast`, `Tabs`, `ButtonGroup`, `SplitButton`, `Kbd`, and the new parts of `Menu` |
| B. Reading and finding | `SiteShell`, `Prose`, `Container`, `Grid`, `Image`, `AspectRatio`, `Code`, `BulletList`, `CopyButton`, `VisuallyHidden`, `Highlight`, `Pagination`, `Combobox`, `CommandPalette`, and the shared `option-list` |
| Join | the pages Blog, Article and Browse, old places that use the new parts, the full `ci` |

**Order.** A and B at the same time, then Join. B starts with `option-list`, `highlight` and `code`, because others show them.

## 2. Decisions

1. **One ground for all that floats.** Its element has `data-layer`: `panel` (popover, hover card), `list` (menu, select,
   combobox), `modal` (dialog, palette), `drawer`, `note` (toast) or `backdrop`. `layer.css` of a design draws surface, edge,
   shadow and motion for each, once. **It is written for all six.** Its rules are in `:where()`, so every rule on a slot wins:
   a component file only adds room, sizes and what is different on purpose. Menu, Select, Dialog and ConfirmDialog use it
   already, and look exactly as before (VERIFIED: 311,040 computed values in six designs, wide, on a phone and in forced
   colours, in light only, none different). `Tooltip` and the drawer of `AppShell` keep their own.
2. **No new option in `DesignOptions`.** The place of toasts, the arrow of a popover and the character of `SiteShell` are all
   CSS on slots. ADR 3 says why.
3. **`Mod+K` is how keys are written.** `core/keys.ts` turns them into what stands on the keyboard and into words.
4. **One search**: `core/match.ts`, for `Combobox`, `CommandPalette` and `Highlight`. So what is found is also what is marked.
5. **Long lists grow, and are not virtual.** 100 rows, and 100 more near the end. Find in the page, a screen reader and rows of
   any height then keep working.
6. **`Prose` styles elements by name**, in one selector that stops at every component. The contract lists them (`elements`).
7. **Shapes come from an SVG and not from a `style`**, for `Image` and `AspectRatio`.
8. **A drawer on a phone is always a sheet at the bottom.** One behaviour, no prop.
9. **`Select` takes `ChoiceOption`** as batch 1 asked. `SelectOption` is another name for it. An `icon` shows in its list, not in
   the closed field. Slot `select-item-icon` has a look in all six.
10. **`Menu` got what others need**: `MenuRadioGroup`, `MenuRadioItem`, `MenuSub`, `MenuLinkItem`, and keys written as `Mod+P`.
    Group A gives `menu-item-arrow` and the state `open` (the row whose submenu is open) a look.

## 3. Traps

| Trap | Answer |
|---|---|
| `transform` of a drawer and a toast follows the finger | a design moves them with `translate`, as `layer.css` does |
| A menu draws a transparent border and a shadow | in forced colours the border shows by itself. Keep it transparent, do not remove it |
| The cross of a drawer is last in the DOM, for the focus | without a look it stands at the bottom left. Put it in the corner with `position: absolute`, and keep room for it in the header |
| Base UI makes everything outside an open popup silent for a screen reader, also toasts | a message about something in a dialog belongs in the dialog |
| A chip cannot be found by role while the list of its `Combobox` is open | close the list first in a test. With a mouse it works all the time |
| `FieldFrame` sets a height per size in each design | with `data-kind='tags'` it must be the least height: `block-size: auto; min-block-size: ...`. The rule in `structure.css` loses from the design |
| A wide table in `Prose` is `display: block` | it has its own scroll. Check that a screen reader still says "table" |
| The keys of a palette are heard by the whole page | `hotkey` takes Mod+K away from the browser. One palette per app |
| `CommandPalette` closes before `onSelect` | so a dialog that a command opens gets the focus. Do not open one before |
| A disabled last step of `Pagination` with links has no address | it stays an `<a>` with `role="link"`, so the focus stays |
| A copy in a frame of the kit is refused | the kit forces `complete`; "Real use" is the real one |
| Targets under 24 px | every tab and arrow of a split button. Without looks `smoke.spec.ts` fails on these. Page numbers, the buttons in a `Combobox` and the links of the site have the least size in `structure.css` |
| `ForceLook` of the kit takes `loading` and `complete` too | it puts these back when a component takes them away, and never does that with `data-look` |

## 4. Shared, done

| What | For |
|---|---|
| `layer/` | `layerProps(kind)` and `LayerArrow`. Not exported to apps |
| `option-list/` | `OptionList`, `OptionContent`, `OptionStatus`, `useLoadedOptions`. Rows of `Combobox` and `CommandPalette`. Not exported. **B gives it a look first** |
| `core/keys.ts`, `core/key-caps.tsx` | `showKeys`, `matchesKeys`, `KeyCaps`. `Kbd`, `Tooltip`, `Menu`, palette |
| `core/match.ts` | `foldText`, `matchWords`, `searchIn`. Accents, capitals, letters as `ß` and `ø`. Best match first |
| `core/page-numbers.ts` | the seven places of `Pagination` |
| `core/scroll-part.tsx` | a part that scrolls and has a tab stop when nothing in it has one. Dialog, Drawer, Popover |
| `DesignProvider platform` | `apple` or `other`, for the HTML of a server |
| Contract | `everywhere` (an axis on elements of others, such as `data-layer`) and `elements` (HTML without slots) in `component-spec.ts`. `pnpm check` knows both |
| Icons | `copy`, `picture`, in all six |
| `apps/showcase/public/pictures/` | `ferry`, `harbour`, `crane`, `chart`: invented SVG drawings of 1600 by 900. In a page: `` `${import.meta.env.BASE_URL}pictures/ferry.svg` `` |

**Private tokens.** None were added. Use what is there: `--cup-menu-tint`, `--cup-panel-tint`, `--cup-backdrop`;
`--sy-inverse`, `--sy-on-inverse`; `--lb-overlay-high`, `--lb-on-edge`; `--pb-tonal`, `--pb-on-tonal`, `--pb-ease-spring`;
`--rp-line-strong`, `--rp-line-regular`, `--rp-ground`, `--rp-hatch`, `--rp-strip`; `--cw-cell`, `--cw-line`, `--cw-half`,
`--cw-rev-*`. A new one needs a pair in `tokens/contrast.json` when text or a line lies on it.

## 5. Group A: popups and actions

### 5.1 Popover

A small panel at a button, with anything in it: a filter, a few facts, a short form. The page behind it keeps working. For an
explanation use `InfoTip`, for a list of actions `Menu`, for something people must answer `Dialog`. `PopoverClose` is a
`Button` that closes it.

```ts
interface PopoverProps {
  trigger: React.ReactElement;
  title?: React.ReactNode;
  'aria-label'?: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  align?: 'center' | 'end' | 'start';
  size?: (typeof popoverSpec.axes.size)[number];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialFocus?: React.RefObject<HTMLElement | null>;
}
```

- Slots: `popover-positioner`, `popover`, `popover-header`, `popover-title`, `popover-description`, `popover-body`,
  `popover-footer`. Without a look of their own: `popover-positioner`.
- Axes: `size` md, sm, lg (the first is the default)
- Keyboard and screen reader: Enter or Space on the trigger opens. The focus goes to the first field, under a finger to the
  panel itself. Escape and a press beside it close, and the focus goes back. It is a `dialog` with the title as its name;
  without a title give `aria-label`.
- The same everywhere: never larger than the window. Only the body scrolls, and a long text in it gets a tab stop.
- Designs: Cup: 13 px, padding 16, with the arrow (`layer-arrow`). Swi: a ring and a shadow, no arrow. Lam: no arrow, 300 ms
  scale from the trigger. Peb: `radius-lg`, padding 16. Rul: 2 px frame, title on a line of its own. Cel: 1 px box, the title
  in the upper edge, rows of whole cells. Widths of `size`: about 240, 320 and 400.
- Tests that are there: keyboard, focus and back, close button, long text.
- Left out: opening by hover (that is `HoverCard`), a modal popover.

### 5.2 InfoTip

The small "i" beside a label. It opens on a press and not on hover, so it also works with a finger. Its text can have a link.
It is a `Popover` of size `sm`, so it has no look of its own besides the button.

```ts
interface InfoTipProps extends Omit<React.ComponentProps<'button'>, 'children' | 'type'> {
  label: string;
  children: React.ReactNode;
  side?: PopoverProps['side'];
}
```

- Slots: `info-tip`
- States: hover, active, focus, open
- Keyboard and screen reader: a button with the name "About {label}". The panel has the same name.
- The same everywhere: in the line of the text. The area to press is at least 24 px, larger than the drawing. It is `::after`
  in `structure.css`: a design must not use `::after` of the button for something else.
- Designs: the button is quiet, 14 to 16 px, `color-text-secondary`. Cel writes `(i)` in three cells. Rul draws a circle of
  1 px. All others use the icon `info`.
- Tests that are there: press, name, link inside, nothing on hover or focus.
- Left out: `Field` with an `info` prop. The Join task may add it when a page needs it.

### 5.3 HoverCard

A look at what is behind a link, for a pointer: a person, a ship, the first lines of a story. **Never the only way to
something**: with a finger or with the keyboard alone people follow the link and see the same there.

```ts
interface HoverCardProps {
  trigger: React.ReactElement;
  children: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  align?: 'center' | 'end' | 'start';
  delay?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
```

- Slots: `hover-card-positioner`, `hover-card`, `hover-card-body`. Without a look of their own: `hover-card-positioner`,
  `hover-card-body`, which scrolls in a small window.
- Keyboard and screen reader: Base UI opens it on hover after a delay (`delay`, 600 ms) and also when the link has the focus.
  A screen reader hears only the link, which must be enough.
- The same everywhere: never larger than the window (the design limits it to about 320), stays open while the pointer goes to it.
- Designs: the ground of `panel` with its own room, and nothing more. Only Cup shows the arrow.
- Tests that are there: comes under the pointer, goes away, the link stays a link.
- Left out: a card at something that is no link.

### 5.4 ContextMenu

The menu of the other mouse button on a part of the page. `items` are those of `Menu`: `MenuItem`, `MenuCheckboxItem`,
`MenuRadioGroup`, `MenuSub`, `MenuLinkItem`, `MenuSeparator`. What is in it must also be somewhere else, because many people do
not know that it exists.

```ts
interface ContextMenuProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  items: React.ReactNode;
  children?: React.ReactNode;
  render?: useRender.ComponentProps<'div'>['render'];
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}
```

- Slots: `context-menu`
- States: open
- Keyboard and screen reader: the menu key or Shift+F10 on something in the part, a long press with a finger. Inside it is a
  `Menu`.
- The same everywhere: the part is `display: block` and has no look.
- Designs: only the state `open`: which row or card the menu is about. Cup: a ring of 2 px in the accent, as Finder does.
  Others: `color-hover`, or the frame a step stronger.
- When an item takes the part away, such as "Delete", the keyboard goes on at the next stop behind it. `Menu` does the same
  (`useFocusAfterMenu`), so the menu of a table row and of the sidebar too.
- Tests that are there: right button, arrow keys, state `open`, attributes on the part, an item that takes its row away.
- `rowMenu` of `Table` opens it per row.

### 5.5 Drawer

A panel at the edge of the window: details, filters, a menu on a phone. **On a window of up to 640 px every drawer is a sheet
at the bottom**, also when the app asked for a side. `data-side` says where it is and not what was asked for. A finger can
pull it away. `DrawerClose` closes it.

```ts
type DrawerSide = (typeof drawerSpec.axes.side)[number];
interface DrawerProps extends Omit<DialogProps, 'size'> {
  side?: DrawerSide;
  size?: (typeof drawerSpec.axes.size)[number];
}
```

- Slots: `drawer-backdrop`, `drawer-viewport`, `drawer`, `drawer-handle`, `drawer-header`, `drawer-title`,
  `drawer-description`, `drawer-body`, `drawer-footer`. Without a look of their own: `drawer-backdrop`, `drawer-viewport`.
- Axes: `side` end, start, bottom; `size` md, sm, lg (the first is the default)
- Attributes: `swiping` (a design may ignore it)
- Keyboard and screen reader: as `Dialog`. The focus starts at the first field, not at the cross, which is last in the DOM. The
  bar to pull is hidden for a screen reader, because Escape and the cross do the same. With `dismissible={false}` it is not
  there, and a finger that pulls lets the drawer go back to its place.
- The same everywhere: header and footer stay, the body scrolls (`ScrollPart`, shared with `Dialog`). `transform` follows the
  finger, so **a design moves it in and out with `translate`**, which is in `layer.css`. In a window under 20rem high, such as
  a page at 400%, all of it scrolls, and so do a dialog and a popover: else title and buttons leave no room for each other.
- `finalFocus` may be a function, as in Base UI.
- Designs: put the cross at the end of the header with `position: absolute`. Cup: full height without round corners, sheet with
  12 px corners. Swi: hairline and shadow. Lam: 8 px from the edges, radius 12. Peb: `radius-xl`, a bar of 32 by 4 to pull.
  Rul: 2 px line at the free side. Cel: a double line at the open side. Widths of `size` about 320, 400 and 560.
- Tests that are there: side, right to left, sheet on a phone, focus and back, footer, a finger that may not pull it away, no
  keys on the screen after a touch, a window of 320 by 256, and a pull with a finger in
  `tests/e2e/touch.spec.ts`. Not tested: the keys of a real phone over a field in a sheet.
- Left out: a drawer at the top, heights that it stops at (snap points), a drawer that is part of the page (that is the
  inspector of `AppShell`).

### 5.6 Toast

A short message about something that has just happened. `toast('Saved')` works everywhere, also outside React and before the
page is there. One `<Toaster />` stands in the app, inside `DesignProvider`. `createToastQueue` makes another queue, for tests
or a second window. A neutral toast has no glyph, the others have the one of `core/status.ts`.
**Never the only place of an error**: a toast that says "Not saved" goes with a `Banner` or a message at the field.

```ts
interface ToastAction {
  label: string;
  onClick: () => void;
}
interface ToastOptions {
  id?: string;
  tone?: Tone;
  description?: React.ReactNode;
  action?: ToastAction;
  duration?: number | 'stay';
  onClose?: () => void;
}
interface ToastPromiseOptions<Value> {
  loading: string;
  success: After<Value>;
  error: After<unknown>;
}
interface ToastQueue {
  (title: string, options?: ToastOptions): string;
  close: (id?: string) => void;
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>;
}
interface ToasterProps {
  queue?: ToastQueue;
  limit?: number;
}
```

- Slots: `toast-viewport`, `toast`, `toast-icon`, `toast-text`, `toast-title`, `toast-description`, `toast-action`,
  `toast-close`. Without a look of their own: `toast-text`.
- Axes: `tone` neutral, info, success, warning, danger (the first is the default)
- States: loading
- Attributes: `limited` (a design may ignore it); `swiping` (a design may ignore it)
- `toast.promise(work, { loading, success, error })` gives the same promise back and changes one message. When people closed
  it before the end, only an error comes back. When `success` or `error` of the app throws, the message closes and the app
  hears of the mistake.
- Time: 5 seconds and longer for a long text or an action. It stops under the pointer, with the focus and in a window behind
  another one. `danger` stays until people close it, and a screen reader says it at once. `Infinity`, and a number that is too
  large for the clock of a browser, stay too.
- `limit` is 3. Older ones wait out of view, and their time begins when people can see them.
- Put the `Toaster` in the app and not in a page: the messages in it go when it goes, without `onClose`.
- Keyboard and screen reader: F6 goes to the messages and back, Tab through them, Escape closes the message and not the dialog
  under it. The list has the name "Messages".
- The same everywhere: only the messages take the pointer, not the area around them. It moves under a finger with `transform`.
- **The place is CSS, and no option**: `inset` on `toast-viewport`, and `column-reverse` when the newest one is at the bottom.
- Designs: Cup: top right, comes from the side, no colour but the glyph. Swi: bottom right, radius 12, ring in the colour of the
  tone. Lam: 384 px bottom right, neutral. Peb: bottom middle, the other way round (`note` in `layer.css`), at least 48 high, a
  pill when it is one line. Rul: bottom right above the title block, 1 px frame with a hatched strip in the tone. Cel: 48 cells
  bottom right, 2 px line in the tone at the start.
- Tests that are there: outside React, before the page, action once, time for words and an action, time of a message that
  waits, `danger` and `Infinity` stay, promise, F6 and back, Escape above a dialog, a long action on a phone.
- Left out: toasts that lie on a pile, a close button for all, a history.

### 5.7 Tabs, TabLinks

Parts of one thing, of which people see one: the facts, the cargo and the log of a ship. `TabLinks` are the same row when each
part is a page with its own address. It is a `nav` with links, and not a list of tabs.

**When to use which:**

| | |
|---|---|
| `Tabs` | other content about the same thing, with a panel for each |
| `TabLinks` | the same, and each has an address |
| `SegmentedControl` | the same things in another way (list or cards), or a choice in a form. No panel |
| `views` of `AppShell` | views of a whole page. The design decides where they stand |

```ts
interface TabWords {
  label: string;
  icon?: React.ReactNode;
  count?: number;
}
interface TabItem<Value extends string = string> extends TabWords {
  value: Value;
  panel: React.ReactNode;
  disabled?: boolean;
}
interface TabsProps<Value extends string = string> extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> {
  items: readonly TabItem<Value>[];
  label: string;
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  keepMounted?: boolean;
}
interface TabLinkItem extends TabWords {
  href?: string;
  render?: useRender.ComponentProps<'a'>['render'];
  current?: boolean;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}
interface TabLinksProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  items: readonly TabLinkItem[];
  label: string;
}
```

- Slots: `tabs`, `tabs-list`, `tab`, `tab-icon`, `tab-label`, `tab-count`, `tabs-indicator`, `tabs-panel`. Without a look of
  their own: `tabs-indicator`.
- States: hover, active, focus, disabled, selected
- Attributes: `overflow-start` (a design may ignore it); `overflow-end` (a design may ignore it)
- Keyboard and screen reader: Tab goes to the open tab, arrows go to the others and open them at once.
  Then Tab goes to the panel. `keepMounted` keeps what people typed in a panel that is closed.
- Too many: the row scrolls, the open one stays in view with 32 px of its neighbours, and `data-overflow-start` and `-end` say where there is more. No menu
  "More", because people then lose their place. When the counts come later the open one stays in view, unless people scrolled.
- When the app takes away the tab that has the focus, the open one gets it.
- The same everywhere: one line, never two. `tabs-indicator` has `--active-tab-*` for a mark that moves. `TabLinks` have none,
  so a design must show the open one without it too.
- Designs: Cup: a segmented bezel in the middle. Swi: 2 px underline. Lam: free pills of 28. Peb: quiet pills, the open one in
  lime with 600. Rul: folder tabs, the open one has no bottom line. Cel: names on a line, the open one in a box without a bottom
  and 2 px amber on top. A count is `tab-count`: secondary, tabular.
- Tests that are there: arrows, names with a count, disabled, in view with 20 tabs and with counts that come later, a tab that
  is wider than the list, one that goes away, links.
- Left out: vertical tabs, sizes, arrows that do not open (for panels that load slowly), closing and moving a tab (that is an app with documents, a later batch).

### 5.8 ButtonGroup, ButtonGroupText

Buttons that belong together. `attached` joins them to one shape; `attached={false}` only puts them near each other.

```ts
interface ButtonGroupProps extends Omit<React.ComponentProps<'div'>, 'aria-label'> {
  label: string;
  orientation?: (typeof buttonGroupSpec.axes.orientation)[number];
  attached?: boolean;
}
```

- Slots: `button-group`, `button-group-text`
- Axes: `orientation` horizontal, vertical (the first is the default)
- Attributes: `attached`
- Keyboard and screen reader: a `group` with a name. Each button keeps its own tab stop. A row where the arrows walk is a
  `Toolbar`, and one where something stays on is a `ToggleGroup`.
- The same everywhere: the order, and one line. Without room the words of joined buttons are cut, so keep them short.
  `attached={false}` takes another line instead.
- Designs: only the outer corners are round, the lines between them are shared, and the one with the focus lies on top. Peb
  keeps 2 px between them, with inner corners of 4. Cel shares one line of a cell. The text (`button-group-text`) has the
  ground of a sunken field.
- Tests that are there: role, name, `attached`.
- Left out: size for the whole group. Use `ControlSizeProvider`.

### 5.9 SplitButton

The usual action, and an arrow with its variants: "Save", and in the menu "Save as a copy". The first press must be right for
most people. `items` are those of `Menu`.

```ts
interface SplitButtonProps extends Omit<ButtonProps, 'variant'> {
  variant?: (typeof splitButtonSpec.axes.variant)[number];
  items: React.ReactNode;
  menuLabel?: string;
}
```

- Slots: `split-button`
- Axes: `variant` secondary, primary (the first is the default)
- States: open
- Attributes: `tone` neutral, danger (a design may ignore it)
- Keyboard and screen reader: two buttons and two tab stops. The arrow says `menuLabel` ("More options"). While `loading` the
  arrow is disabled too.
- The same everywhere: made of `Button`, `IconButton` and `Menu`, so their looks are the ground.
- Designs: one shape with a line between, as an attached `ButtonGroup`. Peb: 2 px between, inner corners 4, the arrow becomes a
  circle while the menu is open. Lam: a line of 60 % in the colour of the text. Rul and Cel: one shared line. **The arrow is at
  least 24 px wide, and tall enough in Cup and Lam**: without a look it is 13 px high there and `smoke.spec.ts` fails.
- Tests that are there: both parts, sizes, `loading`.
- Left out: a menu that changes what the first button does.

### 5.10 Kbd

Keys, written one way: `Mod+Shift+P`. `Mod` shows as the Command sign on a Mac or iPad, and as Ctrl elsewhere, each in the order
of that system. What an app wrote for one system (`Ctrl+K` or the signs themselves) stays. A screen reader hears the words.
`Tooltip`, `MenuItem` and the options of a palette show their `shortcut` or `keys` with the same code (`core/key-caps.tsx`).

```ts
interface KbdProps extends Omit<React.ComponentProps<'kbd'>, 'children'> {
  keys: string;
  size?: (typeof kbdSpec.axes.size)[number];
}
```

- Slots: `kbd`, `kbd-key`
- Axes: `size` md, sm (the first is the default)
- Attributes: `waiting` (a design may ignore it)
- **On a server** nobody knows the keyboard. With `platform` on `DesignProvider` (the app reads it from the request) the HTML
  is right at once. Without it the place is there and empty (`data-waiting`) until React runs: never the wrong keys, but the
  width can change by a few pixels.
- The same everywhere: from left to right, also in Arabic.
- Designs: `kbd-key` is one cap. Cup: plain signs, no box. Swi: a line and radius 4. Lam: a soft ground. Peb: 20 high, corner 6.
  Rul: a box of 18, mono 12. Cel: `[Ctrl K]`. A size `sm` fits in a line of 13 px.
- Tests that are there: both systems, words, tooltip, server.
- Left out: a cap that lights up when the key is pressed.

## 6. Group B: reading and finding

### 6.1 SiteShell

The frame of a website. **The document itself scrolls**, so the browser keeps the place, Find works and a phone hides its own
bars. `AppShell` stays for programs, where panes scroll.

```ts
interface SiteLinkBase {
  render?: useRender.ComponentProps<'a'>['render'];
  href?: string;
}
interface SiteLink extends SiteLinkBase {
  label: string;
  current?: boolean;
}
interface SiteBrand extends SiteLinkBase {
  name: string;
  logo?: React.ReactNode;
}
interface SiteHeading {
  id: string;
  label: string;
  level?: 2 | 3;
}
interface SiteShellProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  brand: SiteBrand;
  nav?: readonly SiteLink[];
  actions?: React.ReactNode;
  contents?: readonly SiteHeading[];
  footer?: React.ReactNode;
  note?: React.ReactNode;
  sticky?: boolean;
  children: React.ReactNode;
}
```

- Slots: `site-shell`, `site-shell-skip-link`, `site-shell-header`, `site-shell-bar`, `site-shell-brand`, `site-shell-logo`,
  `site-shell-nav`, `site-shell-link`, `site-shell-actions`, `site-shell-menu`, `site-shell-menu-list`, `site-shell-body`,
  `site-shell-aside`, `site-shell-aside-title`, `site-shell-aside-trigger`,
  `site-shell-contents`, `site-shell-contents-title`, `site-shell-contents-link`, `site-shell-main`, `site-shell-footer`,
  `site-shell-footer-content`, `site-shell-footer-brand`, `site-shell-note`. Without a look of their own: `site-shell`, `site-shell-bar`,
  `site-shell-menu`, `site-shell-body`, `site-shell-footer-content`. The skip link lies on
  the header, so it needs a ground of its own, as `app-shell-skip-link` has.
- States: hover, active, focus, selected
- Attributes: `sticky` (a design may ignore it); `level` 2, 3
- Order in the DOM: skip link, header (name, links, actions, menu), headings of the page, `main`, footer. So people hear the way
  before the text.
- The same everywhere: `ui-site` is a size container. Under 44 rem the links go in a menu, which is a `Drawer`. From 64 rem the
  headings stand beside the text (`contents`) and stick; with less room they are not there at all. The heading in view has
  `aria-current="location"`.
- With `sticky`, `--ui-site-header-size` on the shell is the height of the header, measured. The headings beside the text
  stick under it, and a heading or a field that gets the focus stops under it too. A design does not set it.
- `site-shell-footer-brand` is the name again, in front of `footer`, silent and not shown. Only Rul has a place for it: the first
  cell of the title block. In a design that shows nothing it still is the first child there, so no rule may ask for
  `:first-child`.
- When the window becomes wide enough for the links or the `aside`, their drawer closes and the focus goes to the first stop there.
- Following a link in the menu closes the menu. A long name and many links take a second line, so give the bar a least height
  and no fixed one.
- Keyboard and screen reader: the skip link is the first stop and puts the focus in `main`. `banner`, `navigation`, `main`,
  `contentinfo`. The open part has `aria-current="page"`.
- **Character without a prop or an option** (ADR 3). The slots are enough: `site-shell-bar`, `-body` and `-footer-content` are
  boxes that a design may lay out as a grid. Cup: a bar of 52 that lets the page through, links in the middle. Swi: hairline under a
  bar of 56, footer in small columns. Lam: no line, links as quiet pills, width of the text. Peb: the header is a stone that
  floats with 16 around it, the open link is a pill, the footer one large stone. Rul: a frame of 1 px around the sheet, the
  footer is the title block (cells with lines, `site-shell-note` is its last cell). Cel: a double line under the name, the
  links in brackets, the footer as a line of status.
- Tests that are there: landmarks, skip link, menu on a phone and after a link, headings only with room, what is under a header
  that stays, German names at four widths, HTML of a server, drawers that close when there is room.
- Known gap: without scripts a phone does not get the links, because the menu is a drawer. An app puts the main ones in `footer`
  too. The example pages do so.
- Left out: a header that hides while scrolling, two levels of links, a search that is built in (put it in `actions`).

### 6.2 Prose

Styles HTML that nobody of us wrote: from Markdown or a CMS. Its elements have no `data-slot`, so a design selects them by
name. **How that fits the rules:** `prose.spec.ts` lists them in `elements`, and `pnpm check` asks for a rule for each one. The
rules reach only what has no slot and is in no component:

```css
:where([data-slot='prose'] :not([data-slot], [data-slot='prose'] [data-slot] *)) {
  &:is(h2) { ... }
}
```

`:where()` keeps it weak, `fence.ts` keeps it inside its design, and a component in the text looks as it does outside
(`prose.test.tsx` compares every element). Copy this selector from `structure.css`. Do not write `[data-slot='prose'] h2`: that
also changes a `Card` in a story.

```ts
interface ProseProps extends React.ComponentProps<'div'> {
  size?: Axes['size'][number];
  measure?: Axes['measure'][number];
}
```

- Slots: `prose`
- Axes: `size` md, sm, lg; `measure` normal, none (the first is the default)
- Elements: `h1`, `h2`, `h3`, `h4`, `p`, `a`, `strong`, `ul`, `ol`, `li`, `blockquote`, `code`, `pre`, `kbd`, `mark`, `hr`,
  `img`, `figure`, `figcaption`, `table`, `th`, `td`, `sup`, `dl`, `dt`, `dd`, `caption`,
  and the `footer` of a quote
- The same everywhere: `measure="normal"` is 60 to 75 characters (`68ch`, and in Cel 68 cells). A wide table and long code scroll in
  their own box, and get `data-overflow-start` and `-end`, as in `Tabs`. Each design says that there is more, in its `code.css`.
  The `caption` of a table stays when the table scrolls. No picture, field, key or formula is wider than the text.
- Designs: 16 px for `md`, 17 or 18 for `lg`, `sm` is the size of the controls. Line height 1.5 to 1.65. Space above a heading is
  larger than under it. Rul: headings with a line, quotes with a dimension line, tables with a frame. Cel: `#` before a heading,
  `>` before a quote, `-` before an item, all on the lines of 20. Peb: quote as a stone. `kbd`, `code`, `pre` and `mark` look as
  `Kbd`, `Code`, `CodeBlock` and `Highlight`.
- Keyboard: a table or `pre` that scrolls gets a `tabindex` by itself, because nobody can write one in HTML of a CMS.
- Code, keys and `pre` go from left to right, also in a text that does not.
- Tests that are there: a component inside, wide table, long code, keyboard, right to left, long words, where there is more, the
  whole `caption` on a phone, HTML that comes later.
- Screen reader: `display: block` on a table takes its role away in some browsers. VERIFIED in the accessibility tree of
  Chromium 161: it stays a table with rows, cells and headers. Not checked in Firefox, which gives no such tree to a test. The
  coordinator checks it in WebKit.
- Left out: cleaning the HTML. The app does that, always. Also no numbers for headings and no notes at the side.

### 6.3 Container

The width of a page or a text, in the middle.

```ts
interface ContainerProps extends useRender.ComponentProps<'div'> {
  width?: Axes['width'][number];
  padding?: Axes['padding'][number];
}
```

- Slots: `container`
- Axes: `width` page, prose, form, wide, full; `padding` md, none, lg (the first is the default)
- The same everywhere: `margin-inline: auto`, never wider than its place. `render` makes it a `section` or `article`.
- Designs: the numbers. `form` about 480, `prose` 68 characters and its padding, `page` about 1080, `wide` about 1360. Cel takes
  whole cells (60, 68, 136 and 170). The padding is at least 16 on a phone.
- Tests that are there: in the middle, another element.
- Left out: padding above and under it. Use `Stack`.

### 6.4 Grid

Things of one kind beside each other, as many as fit. It has no look: `structure.css` does all of it, with the spaces of the
design.

```ts
interface GridProps extends useRender.ComponentProps<'div'> {
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  minWidth?: Axes['min-width'][number];
  gap?: Axes['gap'][number];
  align?: Axes['align'][number];
}
```

- Slots: `grid`. It has no look: a design writes nothing.
- Axes: `columns` 3, 1, 2, 4, 5, 6; `min-width` md, xs, sm, lg; `gap` md, none, xs, sm, lg, xl; `align` stretch, start,
  center (the first is the default)
- The same everywhere: `columns` is the most, `minWidth` the least width of one. No media queries, so it is right in a panel too.
- Tests that are there: five widths, and nothing sticks out at 150 px.
- Left out: a thing that takes two columns, lines between them. The next batch may need them for a dashboard.

### 6.5 Image

A picture whose place is there before it is. `width` and `height` are its real size, or `ratio` another shape. Nothing on the
page moves when it comes, fails or is missing (`src={null}`).

```ts
interface ImageProps extends Omit<
  React.ComponentProps<'img'>,
  'alt' | 'children' | 'height' | 'src' | 'title' | 'width'
> {
  src: string | null | undefined;
  alt: string;
  width: number;
  height: number;
  ratio?: number;
  fit?: (typeof imageSpec.axes.fit)[number];
  caption?: React.ReactNode;
  flush?: boolean;
}
```

- Slots: `image`, `image-frame`, `image-picture`, `image-fallback`, `image-caption`
- Axes: `fit` cover, contain (the first is the default)
- States: loading, empty
- Attributes: `flush`
- How: the place has its shape from an empty SVG and not from a style, so it also works in HTML of a server with a strict
  content policy, before any script. VERIFIED.
- Screen reader: a picture that failed shows its `alt` as text. With `alt=""` people hear "This picture could not be loaded" only
  when nothing came.
- The same everywhere: `loading="lazy"`; give `loading="eager"` to the first picture of a page. `onLoad` and `onError` still
  arrive.
- Designs: Cup: radius 8. Swi: radius 8, a ring of 1 px at 10 %. Lam: radius 12. Peb: `radius-lg` with an inner line. Rul: frame of
  1 px, caption in mono with a line, loading and missing as the crossed empty field. Cel: a box of cells, the caption starts with
  `└`. `flush` takes frame and corners away.
- Every other prop goes to the `img`, so with `src={null}` it is not in the page, and `ref` is `null`.
- In a place under 7rem high the words of a missing picture stand without the glyph, at most four lines.
- Tests that are there: height before, during and after, broken, missing, caption, `ref`, long words, a small place, one that the
  browser has already.
- Left out: `srcSet` helpers (the attribute itself arrives), zoom, blurred first picture.

### 6.6 AspectRatio

Keeps the shape of a map, a film or a chart of somebody else. No look.

```ts
interface AspectRatioProps extends React.ComponentProps<'div'> {
  ratio: number;
}
```

- Slots: `aspect-ratio`, `aspect-ratio-size`. It has no look: a design writes nothing.
- One element in it fills it. Words that are not in an element begin at the top and do not change the shape.
- Tests that are there: shape without a `style`, content fills it, words.
- Left out: words for shapes such as "video". `16 / 9` is as clear.

### 6.7 Code, CodeBlock

`Code` is a word of a program in a sentence, `CodeBlock` several lines. An app gives text with colours as `children`; `code` stays
what is copied.

```ts
interface CodeBlockProps extends Omit<React.ComponentProps<'div'>, 'children' | 'title'> {
  code: string;
  children?: React.ReactNode;
  title?: React.ReactNode;
  copyable?: boolean;
  wrap?: boolean;
}
```

- Slots: `code`, `code-block`, `code-block-header`, `code-block-title`, `code-block-body`, `code-block-text`. Without a look
  of their own: `code-block-text`.
- States: focus
- Attributes: `wrap` (a design may ignore it); `overflow-start` and `overflow-end` on `code-block-body`, which each design shows:
  a fade, a broken line in Rul, two dots in Cel. In forced colours Rul and Cel draw a border there. Not on paper and not with
  the focus.
- Keyboard: a block that scrolls has a tab stop.
- The same everywhere: from left to right, no line is broken unless `wrap`. Without a title the copy button has a column of its
  own beside the text, so it never lies on it. A long title takes more lines.
- Designs: Peb: mono on a sunken ground with corner 6. Rul: mono without a box in a sentence, so that it does not look like a
  field. Cel: the font is mono already, so a soft ground. Swi and Lam: `code-block` with a header line. Cup: 12 px in text of
  13. In a sentence it is about 0.92 em, so the line does not grow.
- Tests that are there: scrolls, wraps, right to left, no button, what is copied, the place of the button, where there
  is more.
- Left out: line numbers and a tool that colours. The page Docs (tier 2) asks for them.

### 6.8 BulletList

Short points in an app. For a text with lists in it use `Prose`. An item may hold another list.

```ts
interface BulletListProps extends Omit<React.ComponentProps<'ul'>, 'children' | 'ref'> {
  items: readonly React.ReactNode[];
  marker?: (typeof bulletListSpec.axes.marker)[number];
  start?: number;
  ref?: React.Ref<HTMLElement>;
}
```

- Slots: `bullet-list`, `bullet-list-item`, `bullet-list-marker`, `bullet-list-content`. Without a look of their own:
  `bullet-list-content`.
- Axes: `marker` bullet, number, check (the first is the default)
- Screen reader: a real `ul` or `ol` with `role="list"`, because Safari forgets it without a marker. The numbers are text and
  are heard, bullets and checks are hidden. So with `check` the words must say that it is included.
- The same everywhere: all markers stand in one column, so the texts after 9 and 10 stand under each other.
- Designs: Rul: short dashes, numbers in mono. Cel: `-`, and numbers in three cells. Peb: a small stone. Others a dot of 4 px.
- Tests that are there: lists in lists, `start`.
- Left out: an icon per item. That is `Item`.

### 6.9 CopyButton

Copies a text and says so. `value` may be a function, for a link that is only made when people ask. `CodeBlock` has one.

```ts
interface CopyButtonProps extends Omit<
  React.ComponentProps<'button'>,
  'aria-label' | 'children' | 'onClick' | 'onCopy' | 'ref' | 'type' | 'value'
> {
  value: string | (() => Promise<string> | string);
  label?: string;
  showLabel?: boolean;
  size?: ControlSize;
  disabled?: boolean;
  ref?: React.Ref<HTMLElement>;
  onCopy?: () => void;
}
```

- Slots: `copy-button`, `copy-button-words`. Without a look of their own: `copy-button-words`.
- States: complete
- Screen reader: an `output` says "Copied" or "Could not copy". The name of the button does not change under the finger.
- The same everywhere: "Copied" stays 2 seconds. With `showLabel` the word changes too, and the button keeps the width of the
  longest one. The size follows the container, as for other buttons.
- A function that gives a promise is copied without waiting for it, because Safari forgets the press.
- Designs: the state `complete`: another glyph (`check`) and a colour. Cel changes the word.
- Tests that are there: copies, says it, comes back, refused by the browser, a text that comes late, a page that is not safe,
  width.
- Left out: a field with the text and the button in one. `TextField` with an end slot does that.

### 6.10 VisuallyHidden

For words that only a screen reader needs. Not for a link that people must see with the focus. No look. Parts of the library use
the attribute `data-visually-hidden` for the same rule.

- Slots: `visually-hidden`. It has no look: a design writes nothing.
- Tests that are there: name, no room.
- Left out: a form that shows itself with the focus. The skip link of `SiteShell` and `AppShell` is that.

### 6.11 Highlight

Marks what people searched for. All words of `query`, in any order, with other capitals and signs: "krak" finds "Kråkvik", "strasse"
finds "Straße". `ranges` is for places from a server. `core/match.ts` has the search itself, and `Combobox` and
`CommandPalette` use it.

```ts
interface HighlightProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  text: string;
  query?: string;
  ranges?: readonly TextRange[];
}
```

- Slots: `highlight`, `highlight-mark`. Without a look of their own: `highlight`.
- The same everywhere: `mark` is in the line and has no padding, so a text is cut at the same place as without marks.
- Designs: seen without colour too: Rul 600 with an underline and never a ground, Cel an amber ground at 60 %, Peb
  `accent-tint` with corner 4, others a tint and 600. In forced colours `Mark` and `MarkText`.
- Screen reader: hears only the text.
- In forced colours `structure.css` leaves the two colours of the browser. A design with a ground of its own writes them again.
- Tests that are there: signs, letters that are two, ranges that are wrong or overlap, cut text, forced colours.
- Left out: the part around the match of a long text.

### 6.12 Pagination

Pages of a list. It computes its numbers: always seven places, so nothing moves under the pointer. With `getHref` or
`renderLink` each page is a link; else `onPageChange` opens it.

```ts
interface PaginationProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  page: number;
  pageCount?: number;
  total?: number;
  pageSize?: number;
  hasNext?: boolean;
  getHref?: (page: number) => string;
  renderLink?: (page: number) => React.ReactElement;
  onPageChange?: (page: number) => void;
}
```

- Slots: `pagination`, `pagination-list`, `pagination-page`, `pagination-gap`, `pagination-summary`, `pagination-step`.
  Without a look of their own: `pagination-list`.
- States: hover, active, focus, disabled, selected
- Attributes: `direction` previous, next (a design may ignore it); `collapsed` (a design may ignore it); `number` (a design
  may ignore it)
- Without a known end (`hasNext`) there are two steps and "Page 3". From a page that is no longer there the way back goes to the
  last one, and from one before the first the way on goes to the first. Words in the element of `renderLink` do not show.
- Keyboard and screen reader: a `nav` with a name. "Page 4", and the open one has `aria-current`. The step at the end stays and
  keeps the focus (`aria-disabled`).
- The same everywhere: without room only the steps and "Page 4 of 20" stay (`useRoom`, `data-collapsed`).
- Designs: Peb: circles, the open one a soft square. Rul: joined numbers, the open one with a 2 px frame and 600. Cel:
  `[<] 1 2 [3] 4 [>]`, the open one a plate. Swi: a joined row. Lam: quiet numbers. Cup: a joined bezel. Each at least 24 by 24.
- Tests that are there: focus at the end with buttons and with links of a router, no room, no end, a page that is not there.
- Left out: "Rows per page". That goes with `DataTable`.

### 6.13 Combobox

Chooses by typing: a ship out of 5,000, several labels, an own word. For up to about 20 options that people know use `Select`. The box
is `FieldFrame`, the list is `option-list`.

```ts
interface ComboboxCommonProps<Value extends string>
  extends
    Omit<
      React.ComponentProps<'input'>,
      'children' | 'className' | 'defaultValue' | 'name' | 'onChange' | 'size' | 'style' | 'type' | 'value' | 'list'
    >,
    FieldFrameOptions {
  items?: readonly Entry<Value>[];
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly Entry<Value>[]>;
  knownOptions?: readonly ChoiceOption<Value>[];
  creatable?: boolean;
  empty?: React.ReactNode;
  name?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
interface ComboboxOneProps<Value extends string = string> extends ComboboxCommonProps<Value> {
  multiple?: false;
  value?: Value | null;
  defaultValue?: Value | null;
  onValueChange?: (value: Value | null) => void;
}
interface ComboboxSeveralProps<Value extends string = string> extends ComboboxCommonProps<Value> {
  multiple: true;
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
}
type ComboboxProps<Value extends string = string> = ComboboxOneProps<Value> | ComboboxSeveralProps<Value>;
```

- Slots: `combobox-chips`, `combobox-input`, `combobox-clear`, `combobox-trigger`, `combobox-chip`, `combobox-chip-label`,
  `combobox-chip-remove`, `combobox-positioner`, `combobox-popup`. Without a look of their own: `combobox-chips`,
  `combobox-positioner`.
- Axes: `size` md, xs, sm, lg (the first is the default)
- States: hover, active, focus, disabled, open
- `items` is searched here, with groups. `loadItems(query, signal)` asks a server when people stop typing for 200 ms. The old
  options stay until the new ones are there, and an old answer is never shown.
- `multiple` shows a chip per value in the field, which grows (`data-kind="tags"` of `FieldFrame`). `creatable` adds a last option
  "Add “tern”", when the server has said that it does not have it. One that they already gave stands there as chosen and off.
- Enter chooses nothing while the options are still those of the last question. While the list is open and has nothing to choose,
  it also does not send the form: that would go with the old value.
- What people type stays when the app draws again, also with a new `items` each time.
- The list stands at the line where people type, and not below the whole field: with many tags there would be no room for it.
- `onValueChange` comes only when the value is another one. That is so for every component with `useControlled`.
- An option that was chosen and stands behind the first 100 is the first one when the list opens. Else it would not be drawn.
- `form` and every `aria-*` arrive. With tags in it the field has no placeholder. While it is off or only to read there are no
  buttons to clear or remove.
- 5,000 options: 100 rows are drawn, and 100 more when people come near the end. `aria-setsize` says the real number.
  Searching 5,000 names takes less than a frame. VERIFIED for the search; the typing speed with looks is for group B to
  measure.
- Forms: `name`, `required`, `reset` and a value from the app work as in the other fields. With `multiple` there is one entry
  per value.
- Keyboard and screen reader: Down opens, arrows, Enter chooses. Escape closes and puts the old text back, and never takes
  a value away. Backspace in an empty
  field takes the last chip away. While the list is open a screen reader hears only the field and the list.
- Designs: chips as `Tag`, the popup as `select-popup`. **A chip needs a remove button of 24 px, and the frame has no fixed
  height for `tags`.** Rul: matches 600 with an underline.
- Typing in 5,000 options, measured in the development build on a busy Mac without looks: 28 to 107 ms from a key to the
  next frame, the most for the first letter. Measure again with looks.
- Tests that are there: accents, form and reset, several, own values, server, nothing found, 5,000, Escape in a dialog, arrow
  keys through the tags in both directions, long words, a value from the app, new options while people type, many tags, one
  line for tags that fit, the wait before a server is asked.
- Left out: a list without a field (that is `CommandPalette`), choosing all at once, an icon in the closed field.

### 6.14 CommandPalette

Everything an app can do, by typing. It opens with `hotkey` (Mod+K). A command runs something (`onSelect`), or opens a page of its
own (`commands`, or `loadCommands` from a server). `recent` stands on top until people type; the app keeps it.

```ts
interface Command {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  keywords?: readonly string[];
  keys?: string;
  disabled?: boolean;
  onSelect?: () => void;
  commands?: readonly CommandEntry[];
  loadCommands?: (query: string, signal: AbortSignal) => Promise<readonly CommandEntry[]>;
}
type CommandEntry = Command | OptionGroup<Command>;
interface CommandPaletteProps {
  commands: readonly CommandEntry[];
  recent?: readonly string[];
  onRun?: (command: Command) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  hotkey?: string | null;
  placeholder?: string;
  empty?: React.ReactNode;
  footer?: React.ReactNode;
}
```

- Slots: `command-palette-backdrop`, `command-palette-viewport`, `command-palette`, `command-palette-search`,
  `command-palette-icon`, `command-palette-page`, `command-palette-page-label`, `command-palette-input`,
  `command-palette-footer`. Without a look of their own: `command-palette-backdrop`, `command-palette-viewport`,
  `command-palette-page-label`.
- Enter runs nothing while the commands are still those of the last question. `recent` only knows commands of the first page.
- `keys` of a command only shows them. The app listens itself, because it works without the palette too.
- On a page of its own the field says `strings.search`, and not the `placeholder` of the first page.
- Keyboard and screen reader: a dialog with a name, the focus always in the field. Keys of `hotkey` that people hold down count
  once. Enter runs, Backspace in an empty field goes
  a page back, Escape closes all of it.
- The same everywhere: the first option is always marked. Its top edge stays where it is and it grows down.
- Designs: about 640 wide, 96 from the top; on a phone the whole width. Cup: rows of 32, large text in the field. Swi: a sunken tray
  with the footer. Lam: **no scrim**: `command-palette-backdrop` gets no ground. Peb: `radius-xl`, search 64, rows 44. Rul: frame
  of 2 px, a line under the search. Cel: a double line, 64 cells, `>` before the text, rows of 30.
- Tests that are there: keys, also held down, the order of what is found, words nobody sees, run, disabled, pages, back, server per page, recent, the focus back and in a
  dialog that a command opens, 320 px.
- Left out: ranking by use, a page with a form, a preview at the side.

## 7. Join: pages and old places

Text and data are invented, in `apps/showcase/src/data`. Three pages in `pages/registry.ts`, with links between them. Each works
at 320 px, right to left, printed, and without JavaScript as far as the text goes.

**Built, and where it differs from the text below.**

- `Blog` has 36 stories (13 on the first page, then 12), topics as `TabLinks` and no `Tag` in a card. The footer copies the
  address of the page: there is no feed.
- `Article` has 1,900 words, because the owner asked for 1,500 to 2,500. There is no `?doc=reference` and no `?` for the
  keys, and no `HoverCard` in the text. The kit page of `Prose` shows the wide table. An address with a story that is not there
  says so, and does not show another one.
- `Browse` finds 36 stories and 4,964 crossings. A crossing opens in a `Drawer` (`?open=`), a story is a page. Below 480 px
  the order stands in the drawer with the filters.
- `ui` got what these pages missed: `media` of a `Card`, `aside` of a `SiteShell` with `SiteAsideTrigger`, `rowMenu` of a
  `Table`, `menu` of a `SidebarItem`, and `footer` of a quote and `caption` in `Prose`. All are complete in six designs.
- A table hides its columns for `md` below 49rem in place of 45rem: a page of 1280 px with its details open cut off the status.
- One `Toaster` stands beside each page in `app.tsx`. Another page takes the messages of the last one away.

**Smoke test first.** `page ... mirrors itself` in `tests/e2e/smoke.spec.ts` expects a sidebar on every page that is no
`FocusShell`. A page in `SiteShell` has none. Give it a check of its own (the brand stands at the right), and do not skip it.

**Blog** (`/blog`), the simple one the owner asked for. Build it first.

- `SiteShell`, one heading, the newest story large with its picture, then 11 more as `Card` with `Image flush` in a `Grid` of
  three. Each: title, two lines, writer with `Avatar`, `RelativeTime`, a `Tag`. Then `Pagination` as links (48 stories, `?page=`).
- Titles of one, two and four lines beside each other; one story without a picture, one with a broken one. The cards of a row
  have the same height and their last lines stand on one line.
- The whole card is one link, and the tag another. `CopyButton` for the address of the feed in the footer.
- Test: open page 3 with the keyboard, open a story, come back to the same page.

**Article** (`/article`), "Why the 07:10 to Skarholm left early" (`docs/research/example-uis.md` 4.2).

- 2,500 words as HTML from Markdown in `Prose`, 4 pictures, 3 pieces of code (one with a line of 200 letters), 1 table, 6 notes.
  `contents` with its headings, writer and date above, two stories at the end.
- `?doc=reference`: "Ferries of the northern strait", with 40 headings, and a table of 15 columns that is about 1,700 px wide.
  Smaller than the 12,000 words of the research: enough to test the frame.
- A name in the text has a `HoverCard`, a term an `InfoTip`, both are components inside `Prose`. A `Banner` in it looks as it does
  outside.
- Keys: skip link, `J` and `K` to the next and last heading, a note and back with the focus. `?` shows them in a `Popover`.
- Passes when: 60 to 75 characters in a line from 768 px up (measured), text of 16 or 17 px; the wide table scrolls in its own
  box; printing from forced dark is dark on white; the HTML of a server without scripts has the whole text.

**Browse** (`/browse`), find a crossing or a story (`example-uis.md` 4.3).

- `SiteShell`, a search, the number of results, order (`Select`), list or cards (`SegmentedControl`). Filters at the left in
  `Collapsible`s, on a phone in a `Drawer` with "Show 48 results" in its footer. What is on stands above the list as a
  `TagGroup`.
- 5,000 things and 8 filters. One, the ship, has 300 values: a `Combobox multiple`. `?type=story` shows 48 as cards, and is the
  link "All stories" of the blog.
- `Highlight` in the titles, also when they are cut off. `Pagination` with links.
- States: no result, with two suggestions that work; `?state=slow` keeps the old results and says so; `?state=failed`.
- Keys: `/` goes to the search, `Mod+K` opens a `CommandPalette` with the pages, the stories and "Change order".
- Passes when: the count is said once per answer and not per key; at least 16 results in view at 1280 by 800; Back brings back
  the words, the filters and the place.

**Old places.**

| Where | What |
|---|---|
| Departures | cancelling shows a `toast` with "Undo". A row gets a `ContextMenu` with the same actions as its menu |
| Fleet | the details of a ship are `Tabs`: now, crew, service. The filters stay in the bar, where they fit at 320 px. No `SplitButton`: nothing here has one usual action |
| To-do | a list can be renamed and deleted, by its `ContextMenu` and in the bar. Deleting a list or a task shows a `toast` with "Undo" |
| All apps | `CommandPalette` with `Mod+K`, also in the menu of the account. The ship of a crossing has a `HoverCard` |
| Settings | the port is a `Combobox`. An `InfoTip` behind the description where a word needs a sentence |
| `DescriptionList` | `copyable` values with `CopyButton`, if group B says that it costs no change of props |
| `SearchField` | does not exist. `TextField type="search"` was enough for `Browse` |

## 8. Who owns which file

Nobody changes a file of another group. If a shared file is wrong, say so to the coordinator, or make the smallest change and
tell it in your answer.

| Owner | Files |
|---|---|
| A | `packages/ui/src/`, `packages/design-*/src/<name>.css`, `apps/showcase/src/pages/kit/` and `tests/components/` for popover, info-tip, hover-card, context-menu, drawer, toast, tabs, button-group, split-button, kbd. Also `menu` and `layer`, there and in the designs. In `structure.css` the section "Popups, drawers and messages" |
| B | the same for site-shell, prose, container, grid, image, aspect-ratio, code, bullet-list, copy-button, visually-hidden, highlight, pagination, combobox, command-palette, option-list. Also `field-frame.css` of each design, for `tags`. In `structure.css` the sections "Pages to read" and "Finding" |
| Join | `apps/showcase/src/pages/*.tsx`, `pages/registry.ts`, `data/`, `tests/e2e/`, `props.test.tsx`, `accessibility.test.tsx`, `server.test.tsx`, `pixels.test.tsx`, `title-first.test.tsx`, `tests/support/new-parts.tsx`, `AGENTS.md` |
| Shared, done | `core/`, `design/`, `icons/`, `index.ts`, `tools/`, `styles.css` and `icons.tsx` of each design, the print rules of `structure.css`, `public/pictures/`, `kit/matrix.tsx`, `kit/press.tsx` |
| Both, with care | `tokens/*.json` of a design: only add. `*.gen.css` and `slots.json`: never by hand, run `pnpm gen` after a merge |

`CommandPalette` of B has the layer `modal`, and `SiteShell` of B uses the `Drawer` of A. `Kbd` of A stands in the options of B,
which have their own slot (`option-key`). If A changes `layer.css`, B sees it at once: tell it.

## 9. When it is done

1. `pnpm check` passes in all six designs, and `pnpm run ci` in Chromium. Now `check` fails on missing looks only
   (187 in each design), and because of them "is complete" and "an element of a text without a look" in
   `check-designs.test.ts`, and "is right before it is broken" in `check-source.test.ts` and `third-design.test.ts`.
2. `kit-contract.spec.ts` passes. "Shows every slot, variant and state" does already for all of them (VERIFIED). What fails now is
   what needs a look: visible variants, chosen in forced colours, targets of 24 px in `smoke.spec.ts`, and whole cells in
   `cell-grid.spec.ts`.
3. Forced colours, with pixels: the chosen tab, page and option, a chip, the mark of `Highlight`, the edge of each layer.
4. 320 px and German words for each. Right to left for drawer, tabs, pagination, popover, menu.
5. A finger: pull a drawer and a toast away, press an `InfoTip`, a long press for a `ContextMenu`.
6. `Combobox` with 5,000 options in each design: a key shows its answer within 100 ms on this Mac. ASSUMED as a limit, not measured
   with looks.
7. The weight of CSS: 2400 bytes for one component after compression. `prose.css` and `site-shell.css` are the ones to watch.
8. The coordinator runs WebKit. Look there first at: F6 and Tab in toasts, `subgrid` in `BulletList`, the role of a table in
   `Prose`, scrolling in a drawer, copying.
