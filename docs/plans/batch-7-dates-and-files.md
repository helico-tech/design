# Build plan for batch 7: dates and files

Batches 9 and 10 of `docs/research/components.md` (21 components) and the page Files. Each row there says what the component is,
its parts, axes and the three first looks. This file only says what was decided on top of it. Where they differ, this file wins.

Order: behaviour in three tracks, join, looks in six designs, the tests of the kit pages, the page, review, repair.

## 1. For all of them

- Use what is there before something new: `FieldFrame`, `InputGroup`, `Popover`, `Dialog`, `Select`, `Listbox`, `OptionList`, `ToggleGroup`,
  `Slider`, `NumberField`, `Progress`, `EmptyState`, `Skeleton`, `useLineFocus`, `useVirtualLines`, `useChoice`, `useFormValue` with
  `useFormReset`, `useFocusAfterRemoval`, `StatusProps`, `LayerBoundary`. No new package, unless this file names it.
- Values go along in a native form (`name`), and a reset gives the first value back. Words come from `strings`.
- What the review of batch 6 found, and is checked first now:
  - A late answer never changes a newer value, and nothing happens after an unmount. An app may write a function inline: its identity
    starts nothing.
  - Focus is never lost when a part goes away, and Escape closes only the nearest thing.
  - Home, End, paste and an input method (IME) work in each text. Names such as `constructor` are only names: use `Map`.
  - A `ResizeObserver` does not watch an element whose size it sets: WebKit reports a loop.
  - Nothing smaller than 24 x 24 px to press, 44 for a finger. Two states never look the same, also in forced colours.
  - The kit page shows focus with `data-look`. An axis is only for what looks different; the rest goes in `attributes`.
  - In tests: after a size change `settleSize()`, and no positions of a text range (WebKit rounds them).

## 2. Track A: dates (entry `./date`)

Values are text, never a `Date`: a day is `2026-03-29`, a month `2026-03`, a quarter `2026-Q1`, a year `2026`, a time `09:41`, a day with a time
`2026-03-29T09:41`. That is the time on the wall of `timeZone`. A range is `{ from, to }`, both days included. `core/day.ts` counts with days in
UTC, without a package. What needs an instant goes through one function in `core` that knows the zone, with the hour that comes twice and the
one that never comes (29 March 2026 in Europe). `chart-frame/time-ticks.ts` already counts with zones: share it, do not write it twice. The names
of months and days, their order, 12 or 24 hours and the first day of the week come from `Intl`. The calendar is the Gregorian one.
`now` is a prop, for tests and for a page with a fixed clock, and nothing reads the clock while it draws on a server.

| Component | Decided |
| --- | --- |
| `Calendar` | A `grid` for the keyboard: arrows, Home, End, Page Up and Down, with Shift for a year. One Tab stop. `disabled` is a function or a list. `marks` are dots with words for a screen reader. Says the month when it changes |
| `DateField` | Parts as `spinbutton`, in the order of the locale. Typing goes on to the next part by itself. Paste takes ISO and the format of the locale. A date that cannot be, such as 31 February, stays and says so; it is never changed in silence |
| `TimeField` | The same parts. `options` adds a list of times. A time that never comes on that day is an error with words |
| `DatePicker` | A `DateField` with a button that opens a `Calendar`. Typing and choosing are the same value. On a phone the calendar is a sheet |
| `DateRangePicker` | Two fields and one calendar. The second press before the first turns them around. `presets` are functions of `now` |
| `TimeRangePicker` | For a whole page: "Last 3 hours" stays relative in the value, so a link stays right. Step back and forward, and live |
| `SlotPicker` | Times by day, in a zone that is written out. A slot that is gone stays in its place and says so. New slots do not move what people press |
| `RecurrenceEditor` | The value is a rule of iCalendar (`FREQ=WEEKLY;BYDAY=TU`) as an object and as text. It writes the rule as a sentence, and the next three dates. What it does not understand it keeps and shows, and never throws away |

## 3. Track B: files, pictures and colour

| Component | Decided |
| --- | --- |
| `FileButton` | A button with a real file input, that a form can also send. The same file can be chosen twice in a row |
| `Dropzone` | Drop, paste and press give the same `onFiles`, and refused files `onReject` with the reason in words. A drag over a child does not flicker. `scope="page"` shows only while files are dragged. An area always has a button; a page shows one of its own, which opens the chooser with `inputRef` |
| `Attachment` | Takes `StatusProps` and a progress. A name is cut in the middle and keeps its extension. Progress is said now and then, not with each percent. Retry and remove do not lose the focus |
| `ImageField` | Value is a file or an address. Frees its object URLs. Opens `ImageCropper` in a dialog when `crop` is set |
| `ImageCropper` | The frame is moved and sized with pointer, two fingers, keys and numbers. `onCrop` gives the rectangle in pixels of the picture, and a helper makes a `Blob`. Follows the rotation in the file |
| `FileIcon` | Kinds and not brands: folder, picture, sound, video, text, table, slides, code, archive, font, unknown. By type or extension. Own drawings. The name of the kind is words for a screen reader when it stands alone |
| `Carousel` | Scroll snap of the browser. Never moves by itself. A slide out of sight is no Tab stop. Buttons at the ends are off, and do not lose the focus |
| `SwatchPicker` | A radio group: each colour has a name, and the chosen one a mark that is seen on each colour |
| `ColorPicker` | Area and sliders with keys; each says its value in words. Text takes hex, rgb, hsl and oklch. The value is text in `format`. The eyedropper only where the browser has one |
| `ColorField` | `FieldFrame` with a swatch and a text. Opens `ColorPicker`. A wrong text stays and says why |
| `CompareSlider` | A `slider` with keys. Both layers keep their own alternative text |

Colours that people choose are data and no tokens: they come in through a variable on the element, never as a colour in `ui` or in a design.

## 4. Track C: many files

| Component | Decided |
| --- | --- |
| `CollectionGrid` | Entry `./list`. Two-way keys with `useChoice` and the same choosing as `List` and `DataTable`. 10,000 things, only the visible ones in the page. A box drawn with the pointer chooses, and scrolls at the edges; Escape gives the old choice back. Typing a name goes there. A rename in place is `InlineEdit`. `masonry` is left out: no page needs it |
| `QuickLook` | Space opens and closes it from a `CollectionGrid`, `List`, `Tree` or `DataTable`. There Ctrl+Space and a press with Ctrl or Command choose, and Space alone does so in the cell of a box. Arrows go to the next one and the choice behind it follows. `mode="peek"` does not take the focus, `dialog` does. `renderPreview` can be late: an old preview never comes over a newer one |

## 5. Page: Files

`/files`, by `docs/research/complex-pages.md` 08 and `docs/research/example-uis.md`. Invented data: 25,000 entries, one folder with 10,000, made when needed.
Views as list (`DataTable` or `Tree`), icons and gallery. The choice is the same in all views, and the folder, the view and the open file are in the
address. Upload of 200 files with one that fails, a name that exists, a folder without permission. `ColumnBrowser` comes in a later round.

## 6. When is a track done

Specs, kit pages and tests for each component, in every design and `plain`, with `pnpm check` failing only on missing looks. All component tests
of the track pass in Chromium and in WebKit (Docker). Every test that types does so without waiting first.
