# Build plan for batch 6: forms, search and navigation

The last 20 components of priority 1 in `docs/research/components.md` (batches 5, 6 and 7), and the page Registration. Each
row there says what the component is, its parts, axes and the three first looks. This file only says what was decided on top
of it. Where they differ, this file wins.

Order: behaviour of both tracks in parallel, join, looks in six designs, the page, review, repair.

## 1. For all of them

- Base UI has the behaviour where it has the part: `password-field`, `otp-field`, `listbox`, `autocomplete`, `combobox`,
  `dialog`, `collapsible`, `field`. Read its docs in `node_modules` first.
- A text-like field draws `FieldFrame` and takes `FieldFrameOptions`. No second box, ring or size.
- Use what is there before something new: `OptionList`, `Combobox`, `Popover`, `Menu`, `Collapsible`, `SortableList`, `Meter`,
  `CopyButton`, `Banner`, `Skeleton`, `EmptyState`, `useRoom`, `useFocusAfterRemoval`, `useFirstFocus`, `useFormValue`.
- A name in the research that the library already has under another name is not built twice.
- Values go along in a native form (`name`), and a reset of the form gives the first value back.
- Words come from `strings`, keys from `KeyCaps`.

## 2. Track A: fields

| Component | Decided |
| --- | --- |
| `InputGroup` | An addon is text, an icon, a button or a `Select`. The label names the input, and an addon that matters ("per month") is in its description. Base for the four below |
| `PasswordField` | The button says "Show" or "Hide" and keeps the cursor where it is. Strength is a number from the app and a word, never only a colour. Rules are a list that says which are met. Caps lock is a hint, not an error |
| `SecretField` | Copies without showing. Showing and renewing can be promises with a busy state. The secret is never in the HTML before people ask for it |
| `OtpField` | One paste or autofill fills all boxes, also with spaces and dashes. `onComplete` comes once per code. Screen readers hear one field |
| `Autocomplete` | The text is free: a suggestion helps and never forces. A late answer of `loadItems` never replaces a newer one |
| `TagInput` | Enter, comma and leaving the field make a tag. Paste splits at commas, semicolons and lines. A wrong one stays, and says why. Backspace marks the last tag first, and takes it away the second time |
| `Listbox` | Built on `OptionList` if that is possible. Long lists use `useVirtualLines` |
| `InlineEdit` | F2, Enter or a press starts. Enter and leaving save, Escape gives up. `onCommit` can be a promise: one save at a time, and a refusal keeps the field open with the text |
| `ErrorSummary` | Takes the focus after a submit that failed. Each link puts the focus in its field, also in a closed part, which opens. `Form` can fill it by itself |

## 3. Track B: structure

| Component | Decided |
| --- | --- |
| `OverflowList` | On `useRoom`. The button says how many are hidden, and for a screen reader the list is whole |
| `ShowMore` | Hidden text can be found with the search of the browser where it allows that. The focus stays on the button when it closes, and the page does not jump |
| `ShortcutSheet` | Opens with `?`, but never while people type. Groups come from the app. Searches names and keys |
| `AsyncBoundary` | One place for loading, empty, error, old and ready. Waits `delay` before it shows that it loads, keeps old content while it gets new, and says the change to screen readers once |
| `SaveBar` | Shows while there are changes, and hides no content or focus under it. Mod+S saves. A refusal stays in the bar. Asks before people leave only if the app says so |
| `FieldArray` | Ids come from the app, so that text stays with its row after removing and moving. Add puts the focus in the first field of the new row, remove uses `useFocusAfterRemoval`. Moving is that of `SortableList` |
| `Steps` | An ordered list with `aria-current="step"`. A step that people can go to is a button or link, and the others are text. On a phone: "Step 2 of 7" with the name |
| `Inspector` | `PropertyRow` is a `Field` with its label beside it. A mixed value is a state of its own and not an empty field |
| `FloatingPanel` | Not modal: the page behind it works. Moves and sizes with pointer and keys, and never leaves the window, also when that gets smaller. F6 goes between panel and page |
| `NavRail` | At the bottom on a phone, with at most five items and the rest under "More". Counts are in the name of the item |
| `TableOfContents` | Marks the part that people read, also the last one of a page. Links keep the address. Follows headings that come later |

## 4. Page: Registration

`/registration` in `SiteShell`, by `docs/research/example-uis.md` 4.3: 7 steps, up to 20 people, a review from which people
change one answer and come back. `DateField`, `SlotPicker`, `PhoneField`, `OrderSummary` and `PrintLayout` come in later
rounds: use `Select`, `TextField` and `DescriptionList`, and leave the invoice out.

## 5. When is a track done

Specs, kit pages and tests for each component, in every design and `plain`, with `pnpm check` failing only on missing looks. All
component tests of the track pass in Chromium and in WebKit (Docker). Every test that types does so without waiting first.
