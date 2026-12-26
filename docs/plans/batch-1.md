# Build plan for batch 1: choices, switches, numbers and long text

2026-12-26. For the agents that build it. Read this file, `AGENTS.md` and your own group in part 9. You need no other agent.

**Labels.** VERIFIED: compiled, or run in Chromium and WebKit in a scratch copy, by this plan. SPEC: from
`docs/research` (`components.md`, `macos-15.md`, `linear.md`, `cloudflare.md`, `contract-changes.md`). ASSUMED: judgement;
change it when it looks wrong. Everything in the type blocks and in the appendices is VERIFIED to compile together.

**Short names.** Cup Cupertino, Swi Switchyard, Lam Lampblack.

**Drafts.** Every type here comes from a working draft of all parts, without looks. While the scratch folder lasts, the whole
change is `/private/tmp/claude-501/s/307584083683/scratchpad/round2/plan-batch-1/drafts.patch`, with the tests in
`repo/tests/components/batch1-probe.test.tsx` beside it. Use it as a start, not as the truth: the plan and the present repo win.

## 1. What is built

| Group | Parts |
|---|---|
| Shared | Six new states, `ChoiceOption`, disabled by a fieldset, one field frame, appearance `plain`, new words and icons |
| A. Choices | `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch` |
| B. Pressed and segments | `Toggle`, `ToggleGroup`, `SegmentedControl`; pulled forward: `Item`, `FocusShell` |
| C. Typed | `TextArea`, `NumberField`, looks of `plain` in the field frame and in `Select` |
| D. Groups and slider | `Slider`, `Label`, `Fieldset`, upgrades of `Field` and `FormSection` |

**Order.** Step 0 (one agent, all shared files) → A, B, C and D at the same time → step 5 (one agent, shared tests, fidelity,
the full `ci`). Contract changes A1 to A9 and Lampblack must be in before step 0. If Lampblack is not there yet, leave its
CSS out and say so: the component is then not done (rule 2 of `AGENTS.md`).

## 2. Decisions of this plan

1. **One field frame is a part of its own.** `TextField`, `TextArea` and `NumberField` draw the same `<FieldFrame>` with the
   slot `field-frame`. The slot `text-field` goes away. Why: a rule in `text-field.css` does not reach a `TextArea` that an app
   installs alone, because the registry leaves that file out. Without a shared part each design writes about 130 lines of frame
   again for each of about ten later fields. Apps cannot import it.
2. **Groups take `items`, not children.** No public part `RadioOption`. `ChoiceOption` has an icon and a description, which is
   enough for cards. A part can come later without breaking anything.
3. **A label lies over the whole row** (`::after` in `structure.css`), so a card needs no click code. Links in a description
   stand above it.
4. **`stepper`, `scrubLabel` in place of `controls: stepper/scrub/none`.** Which buttons people see is a look, so a design hides
   or moves them with CSS. An app only says that a stepper makes no sense in this place, or that a short name in the field can
   be dragged. The label of a `Field` **cannot** be the drag handle, as the catalogue wants for Lam: the drag part of Base UI
   must stand inside the number field, and that label stands outside.
5. **No `scale: 'log'` for `Slider` now.** No page of the first wave needs it, and Base UI would send the inner value with a
   form. It can be added later without a break.
6. **`readOnly` does not exist on `Slider`, `Toggle` and `ToggleGroup`.** Base UI has none for them. Show a value as text there.
7. **Callbacks give only the value**, as `Select` does. A value that is a list is `readonly` going in.
8. **`CheckboxGroup required` means at least one.** Neither the browser nor Base UI knows that rule. While nothing is on, only
   the first box is `required`, so the form stops, gives the focus to it and shows the message of the browser (VERIFIED).
9. **A sum is on only with `expression`.** The first Enter gives the result, the second sends the form. A sum that is not
   finished falls back to the last number when people leave the field.
10. **A `Toggle` in a `Toolbar` is `ToolbarButton pressed`**, which exists. `Toggle` does not join the arrow keys of a toolbar.

## 3. Traps of Base UI 1.10.0

Each one cost this plan a failed test or was read in the source. Do not trust memory here.

| Trap | What to do |
|---|---|
| `Field.Item`, `Field.Label` and `Field.Description` **throw** outside a `Field.Root` | Use `ChoiceRow` and `useChoiceIds` (appendix A) |
| In a `Field` the hidden inputs of all options get the **same id**, the one of the field, unless a `Field.Item` stands between | The same `ChoiceRow` does it |
| `<fieldset disabled>` does not reach the controls of Base UI: they look and answer as if they were on | `useDisabled()` in every control |
| No control goes back on `reset` of a form | `useControlled` with `useFormReset`, as `Select` does |
| `invalid` only comes from a `Field` | Write `data-invalid` and `aria-invalid` yourself for the prop |
| `CheckboxGroup` has no `name`, `required` or `readOnly` | Give them to each box |
| `CheckboxGroup` does not take its name from a fieldset, `RadioGroup` does | `FieldsetContext` |
| `NumberField` says "Number field", "Increase" and "Decrease" in English | Override with `strings` |
| `NumberField` refuses each character that is no part of a number | `event.preventBaseUIHandler()` in `onKeyDown` and `onChange` (appendix C) |
| On blur `NumberField` reads the text from before the sum | Hold the event back, put in the result, send `focusout` again (appendix C) |
| `step` is only checked on submit when `min` is there too; then 18.5 with `step={1}` stops the form | Say it in the kit page; `step="any"` turns it off |
| `ScrubAreaCursor` goes to `document.body`, outside our scope | Do not draw it. WebKit has no pointer lock; dragging works without |
| `Slider thumbAlignment="edge"` writes a script into the page, which our content policy blocks | `"edge-client-only"` |
| The two thumbs of a range say "start range" and "end range" in English | `getAriaLabel` and `getAriaValueText` |
| The focus of a slider is on an input in the thumb | CSS: `:focus-within` or `:has(:focus-visible)`, never `:focus-visible` on the thumb |
| `Toggle` in a group ignores its own `pressed` and needs `value` | The group owns the value |
| A disabled `Toggle` cannot hold the focus, so its tooltip never opens | Do not explain with a tooltip why it is off |
| Enter does not press a checkbox but sends the form; a radio answers only to Space | Leave it: this is right |
| `Fieldset.Legend` is a `div`, and names the fieldset by id | Pass our own id, so that groups can use it |

## 4. Step 0: the shared files

One agent, first, alone. Nobody else touches these files afterwards. Work in this order and keep every existing test green.

### 4.1 Core

| File | Change |
|---|---|
| `packages/ui/src/core/component-spec.ts` | States `complete`, `dragging`, `empty`, `indeterminate`, `target` (`checked` exists) |
| `tools/design-build/src/check-designs.ts` | `stateSelectors` for the five: `[data-<name>]` each. Add `--ui-thumb-size`, `--ui-thumb-start` to the list of variables that code sets. One test per state is not needed; one that a rule for `dragging` is asked for is |
| `packages/ui/src/core/choice-option.ts` | New (appendix A). `Select` moves to it in batch 2 (C2): its `description` is a `string` today |
| `packages/ui/src/core/disabled-context.ts` | New (appendix A). `Button`, `IconButton`, `Select`, `TextField` and `Field` use `useDisabled` for their `disabled` |
| `packages/ui/src/core/choice-row.tsx` | New (appendix A) |
| `packages/ui/src/core/control-size.tsx` | `ChoiceSize` and `useChoiceSize`: `xs` and `sm` give `sm`, the others `md` |
| `packages/ui/src/fieldset/fieldset-context.ts` | New: `FieldsetContext`, the id of the legend |
| `packages/ui/src/core/boundaries.tsx` | `LayerBoundary` also resets `DisabledContext` to `false`, `FieldAppearanceContext` to `'form'` and `FieldsetContext` to `undefined` |
| `packages/ui/src/index.ts` | By `gen:component`. Then: remove `./field-frame`, export the types `ChoiceOption` and `ChoiceSize` |

`design/definition.ts` does **not** change: no component of this batch needs an option. So `tests/support/plain-design.ts` and
`tests/fixtures/third-design.ts` stay as they are.

### 4.2 Words and icons

`design/strings.ts`, with the English text:

| Key | Text | Used by |
|---|---|---|
| `characterCount` | `{count} of {max} characters` | `TextArea` |
| `decrease`, `increase` | Decrease, Increase | `NumberField` |
| `mixed` | Mixed | `NumberField` |
| `numberField` | Number field | `NumberField` |
| `optional` | optional | `Label` |
| `rangeEnd`, `rangeStart` | `{label}, end` and `{label}, start` | `Slider` |
| `selectAll` | Select all | `CheckboxGroup` |

`icons/icon-names.ts` and `create-icons.tsx` (Lucide geometry): `checkMixed` (`M5 12h14`), `decrease` (`M5 12h14`), `increase`
(`M5 12h14`, `M12 5v14`). Cup draws its own: `checkMixed` like its `check`, line 2.75; `decrease` and `increase` are a chevron
down and up on a 16 grid, `m5 6.5 3 3 3-3` and `m5 9.5 3-3 3 3`, line 1.5 (ASSUMED). Swi and Lam use the shared ones.

### 4.3 The field frame

1. `pnpm gen:component field-frame`, then `field-frame.tsx` and its spec from appendix B. `index.ts` of the folder exports only
   the type `FieldFrameOptions`.
2. `TextField` draws `<FieldFrame>` in place of its `div`. Its props are the same as before. Its spec keeps only the slots
   `text-field-prefix`, `text-field-input`, `text-field-suffix`, `text-field-clear`, with empty `axes` and `states`.
3. In each design: move every rule with `[data-slot='text-field']` from `text-field.css` to `field-frame.css` and rename the
   slot. **Also the ones for `data-kind`**: a rule in `text-field.css` that names only the frame makes the registry stop with
   "is only about other components" (VERIFIED). The rules for prefix, input, suffix and clear stay.
4. Heights of the frame must not hold for `[data-kind='area']`, or a text area cannot grow (VERIFIED in Cup and Swi).
5. Tests and tools that look for the old slot: `tests/components/{field,text-field,design-provider,boundaries,pixels}.test.tsx`,
   `tests/e2e/touch.spec.ts` (two places), `tools/fidelity/page/cases.tsx` (three cases).

**Proof that nothing moved:** `pnpm fidelity` gives the same scores, and the kit page of `text-field` gives the same pixels
before and after, in every design, light and dark.

### 4.4 `Field` learns what its control is

`registerButtonControl` becomes `registerControl(kind)`, and controls call one hook:

```ts
export type FieldAppearance = 'cell' | 'chip' | 'form' | 'plain';
export type ControlKind = 'button' | 'checkbox' | 'group' | 'switch' | 'text';
export function useFieldControl(kind: ControlKind): FieldContextValue | null;
export const FieldAppearanceContext: React.Context<FieldAppearance>; // default 'form', set by a joined Fieldset
```

| Kind | Who | A click on the label of the `Field` |
|---|---|---|
| `text` | `TextField`, `TextArea`, `NumberField` (they do not call the hook) | Focuses |
| `button` | `Select` | Focuses, does not open |
| `checkbox`, `switch` | `Checkbox`, `Switch` without a `label` of their own | Switches it |
| `group` | `CheckboxGroup`, `RadioGroup`, `SegmentedControl`, `Slider`, and `Checkbox` and `Switch` **with** a `label` | Nothing |

For `button` and `group` the label is a `div`. `Field` writes the kind as `data-control`. In `field.spec.ts` it is an attribute
in the `optional` list, and `appearance` gets the value `plain`. `Field.appearance` is now `own ?? FieldAppearanceContext`.

### 4.5 Specs, layout and empty files

1. `pnpm gen:component` for `checkbox`, `checkbox-group`, `radio-group`, `switch`, `toggle`, `toggle-group`,
   `segmented-control`, `text-area`, `number-field`, `slider`, `label`, `fieldset`, `item`, `focus-shell`, one after the other.
   This makes the files of all groups and edits `index.ts` and each `styles.css`.
2. Put in the specs of part 5, `slots.json` with `pnpm gen`, and the layout of appendix D in `structure.css`.
3. The generated kit pages and tests pass `children`, so most of them **do not compile** once the props are right (VERIFIED).
   Replace each with the smallest use that compiles.
4. Commit nothing. Report that `pnpm typecheck`, `pnpm test components` and `pnpm lint` pass, and that `pnpm check` fails only
   for looks and variants that are missing.

### 4.6 Private tokens

All in this step, so that no group edits a token file. Raw colours are light / dark. `gen` tells when a name is missing.

**Cup** (SPEC `macos-15.md` 2, unless marked). For the shipping accent use the darker `--cup-accent-from` and `-to`, which exist.

| Token | Light | Dark |
|---|---|---|
| `cup.check` (box and dot, off) | `#fff` | `#5f5f5f` (middle of the gradient `#515151` to `#6c6c6c`; ASSUMED one colour is enough) |
| `cup.check-press` | `#f2f2f2` | `#7c7c7c` |
| `cup.check-off` (disabled) | `#f6f6f6` | `#494949` |
| `cup.edge-check` | inset 0 0 0 .5px black 14%, inset 0 .5px .5px black 8%, inset 0 .5px 2px black 13% | inset 0 0 0 .5px white 12% (ASSUMED) |
| `cup.switch` / `cup.switch-off` | `#d4d4d4` / `#e5e5e5` | `#474747` / `#383838` |
| `cup.switch-on-off` (on and disabled) | `#80b9f6` | `#245385` |
| `cup.switch-on-inactive` | `#b0b0b0` | `#656565` |
| `cup.knob` / `cup.knob-off` | `#fff` / `#f6f6f6` | `#ccc` / `#656565` |
| `cup.edge-knob` | 0 0 0 .5px black 5%, 0 .5px 1.5px black 22% | the same |
| `cup.slider-rest` | `#e0e0e0` | `#474747` |
| `cup.slider-inactive` (fill without focus of the window) | `#d4d4d4` | `#5a5a5a` |
| `cup.slider-knob` / `cup.slider-knob-off` | `#fff` / `#f6f6f6` | `#999` / `#4c4c4c` |
| `cup.tick` | `#c9c9c9` | `#5b5b5b` |
| `cup.segment-track` | `#e0e0e0` | `#3c3c3c` |
| `cup.segment` | `#fff` | `#6d6d6d` |
| `cup.segment-divider` | `#c9c9c9` | `#333` |
| `cup.stepper-divider` | `#d6d6d6` | `#555` |

`contrast-more`: `cup.edge-check`, `cup.edge-knob` and an edge of the switch become 1 px `cup.strong-line`.
`window-inactive`: `cup.switch-on` follows `cup.switch-on-inactive`; box and dot get the off look with a mark in `text`.
`contrast.json`: white on `accent-to`; `text` on `cup.segment-track` and `cup.segment`; `text-secondary` on both.

**Swi.** One token: `sy.thumb`, the raised segment. Light: `oklch(1 0 0)`; dark: `oklch(0.36 0.006 60)`, because there the
colour of a control is too close to the track (ASSUMED). Pairs for `contrast.json`: `text` on `sy.thumb`, `text-secondary` on
`ui.color.sunken`. The rest exists: `sy.inverse`, `sy.on-inverse`, `sy.control`, `sy.danger-line`.

**Lam.** None. It uses `--lb-fill`, `--lb-fill-hover` and `--lb-fill-active` of `linear.md`.

## 5. Every component

How to read the looks: px, for a mouse. On touch each target is at least `--ui-target-size` (44), by a larger row or by an
invisible `::after`, and boxes grow as given. `border-control` means `--ui-color-border-control`, `cup.check` means `--cup-check`,
`accent-from` in Cup means `--cup-accent-from`, `13/16` is size and line height, `r5` a radius. Focus is the ring of the design unless it says otherwise: Cup 3.5 px at -0.5,
Swi 2 px `focus` at offset 2, Lam 2 px at offset 2 on filled parts and -2 on rows (SPEC).

Every component, in every design:

- **Right to left:** logical properties only. No glyph here turns around.
- **Disabled:** `text-disabled` and the disabled ground of the design. Never `opacity`.
- **Read-only:** no ground, a `separator` edge, normal text. The value stays readable, and it still gets the focus.
- **Forced colours (B1):** what shows the value is an element of its own. Fill it with `CanvasText` and
  `forced-color-adjust: none`, or draw it with a border. Focus `Highlight`, disabled `GrayText`.

---

### 5.1 Checkbox (group A)

```ts
export interface CheckboxRowProps extends Omit<
  React.ComponentProps<typeof BaseCheckbox.Root>,
  'children' | 'className' | 'nativeButton' | 'render' | 'style'
> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  size: ChoiceSize;
  invalid?: boolean;
  className?: string;
  style?: React.CSSProperties;
  'data-look'?: string;
}

export interface CheckboxProps extends Omit<
  CheckboxRowProps,
  'icon' | 'inputRef' | 'onCheckedChange' | 'parent' | 'ref' | 'size'
> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Some of the things that it stands for are on. A click makes it checked. It is a look: the value stays `checked`. */
  indeterminate?: boolean;
  /** Stands beside the box, and a click on it counts. Leave it out in a `Field`, which has a label already. */
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
  ref?: React.Ref<HTMLElement>;
}
```

`CheckboxRow` is the same without state, for `CheckboxGroup`. It stands in `checkbox.tsx` and is **not** exported from
`index.ts`. Do not give it a file of its own: the registry only adds `checkbox.css` to an item that has `checkbox.tsx`, so the
group would arrive without its boxes (VERIFIED).

**Contract** (`checkbox.spec.ts`)

```ts
{
  name: 'checkbox',
  slots: ['checkbox', 'checkbox-box', 'checkbox-mark', 'checkbox-icon', 'checkbox-label', 'checkbox-description'],
  axes: { size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked', 'indeterminate'],
}
```

**DOM.** `checkbox` (`ChoiceRow`, has `data-size`, `data-look`, `data-disabled`) > `checkbox-box` (`Checkbox.Root`, has the role
and all value states) > `checkbox-mark` (`Checkbox.Indicator keepMounted`), then `checkbox-icon`, `checkbox-label` (a `label`),
`checkbox-description`. Without `label` only the box.

**Behaviour.** Space switches. Enter sends the form. `indeterminate` gives `aria-checked="mixed"` and the icon `checkMixed`; a
click makes it checked, and the app takes `indeterminate` away. Read-only keeps the focus and does not change. The name in a
form is the one of the `Field`, else `name`. A native label click works, because the input is a real checkbox.

| | Cup | Swi | Lam |
|---|---|---|---|
| Box md / sm / touch | 14 r3.5 / 12 r2.5 / 22 r5.5 (SPEC, touch ASSUMED) | 16 r4 / 14 r4 / 20 r5 | 14 r4 / 12 r4 / 20 r5 |
| Off | `cup.check`, `cup.edge-check` | `sy.control`, 1 px ring `border-control` | `raised`, 1 px inset `border-control` |
| On, mixed | Gradient `accent-from` to `-to`, white mark 10 | `sy.inverse`, mark `sy.on-inverse` 12. **Not blue** (SPEC) | `accent`, mark `on-accent` 10 |
| Hover | Nothing: `@unstyled hover: a Mac shows only another pointer` | Ring `text-secondary` | Ground `color-hover` |
| Active | `cup.check-press`; on: `accent-press-*` | Ground `active` | `lb-fill-active` |
| Invalid | 1 px `danger-text` around it | Ring `sy.danger-line` | Edge `danger-text` |
| Label | 13/16, gap 6 | 14/20, gap 8 | 13/18, gap 8 |
| Description | 11/14 `text-secondary`, 2 below | 13/18 `text-secondary`, 2 below | 12/16 `text-secondary`, 2 below |

Motion: Swi and Lam fade the mark in `duration-fast`; Cup has none.

**Tests.** Pointer on box, on label, on description. Space. Controlled and uncontrolled, and a parent that says no. Reset.
`mixed`. Read-only. In a `Field`: name, help, error, `required` stops the form. With its own `label` in a `Field`: the name is its
own. A link in the description does not switch it.

**Kit.** Matrix size and value (off, on, mixed) by rest, hover, active, focus, invalid, read-only, disabled. A panel with label
and description. A panel with long words at 240.

---

### 5.2 CheckboxGroup (group A)

```ts
export interface CheckboxGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseCheckboxGroup>,
  'allValues' | 'children' | 'defaultValue' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly ChoiceOption<Value>[];
  /** The values that are on, in the order of `items`. */
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
  /** Puts a box above the others that switches all of them. `true` uses the words "Select all". */
  selectAll?: boolean | string;
  /** `card` gives each option a box of its own, for options with a description. */
  appearance?: Axes['appearance'][number];
  orientation?: Axes['orientation'][number];
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  /** At least one must be on. */
  required?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** Name in a submitted form. In a `Field` with a `name` it is not needed. */
  name?: string;
}
```

**Contract** (`checkbox-group.spec.ts`)

```ts
{
  name: 'checkbox-group',
  slots: ['checkbox-group', 'checkbox-group-all'],
  axes: { appearance: ['list', 'card'], orientation: ['vertical', 'horizontal'] },
  states: ['disabled', 'invalid'],
}
```

**DOM.** `checkbox-group` (`role="group"`) > `checkbox-group-all` > a `checkbox`; then one `checkbox` for each item.

**Behaviour.** Each box is a tab stop, as on every platform. The value keeps the order of `items`, not the order of clicks.
`selectAll` is mixed while some are on; disabled options keep their value; it is not sent with the form. In a form the value is
a list. `required`: decision 8. Name: `Field`, else `aria-label`, else the legend of the `Fieldset`.

| | Cup | Swi | Lam |
|---|---|---|---|
| List, vertical | Gap 6, no frame; below `selectAll` 20 to the inside | Gap 10; 24 to the inside | Rows of 32, no gap; 22 to the inside |
| List, horizontal | Gap 16 | Gap 20 | Gap 16 |
| Card | r6, `cup.card`, padding 10, gap 8 | r8, `surface`, ring `border`, padding 12 14, gap 8; hover ring `border-control` | r8, `lb-fill`, padding 10 12, gap 6; hover `lb-fill-hover` |
| Card that is on | 2 px `accent` edge | 2 px `sy.inverse` ring | `lb-fill-active` and 1 px `accent` edge |
| Invalid | The boxes show it, the group adds nothing | the same | the same |

A card that is on is `[data-slot='checkbox-group'][data-appearance='card'] > [data-slot='checkbox']:has([data-checked])`.

**Tests.** Click, Space, `selectAll` from none, some and all, with one disabled option. Order of the value. Reset. The form gets a
list. `required` stops the form, focuses the first box, and lets it go after any choice. Names from `Field`, from `Fieldset`.

**Kit.** Appearance by orientation; with `selectAll`; invalid, disabled, read-only; cards with descriptions at 320.

---

### 5.3 RadioGroup (group A)

```ts
export interface RadioGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseRadioGroup>,
  'children' | 'defaultValue' | 'inputRef' | 'onValueChange' | 'render' | 'value'
> {
  items: readonly ChoiceOption<Value>[];
  value?: Value | null;
  /** Leave it out to start without a choice. A choice cannot be taken back, so offer "None" if that is an answer. */
  defaultValue?: Value | null;
  onValueChange?: (value: Value) => void;
  /** `card` gives each option a box of its own, for options with a description or a picture. */
  appearance?: Axes['appearance'][number];
  orientation?: Axes['orientation'][number];
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
}
```

**Contract** (`radio-group.spec.ts`)

```ts
{
  name: 'radio-group',
  slots: [
    'radio-group',
    'radio-option',
    'radio-dot',
    'radio-mark',
    'radio-option-icon',
    'radio-option-label',
    'radio-option-description',
  ],
  axes: { appearance: ['list', 'card'], orientation: ['vertical', 'horizontal'], size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
}
```

**DOM.** `radio-group` > `radio-option` (`ChoiceRow`, `data-checked`, `data-disabled`) > `radio-dot` (`Radio.Root`) >
`radio-mark` (`keepMounted`); then icon, label, description.

**Behaviour.** One tab stop: the chosen option, or the first. Arrow keys move **and** choose; they go around and skip disabled
options; left and right turn in right to left. Space chooses. No Home and End. Without a value nothing is chosen, and `required`
then stops the form. Read-only: focus moves, the value does not.

| | Cup | Swi | Lam |
|---|---|---|---|
| Dot md / sm / touch | 14, mark 6 / 12, mark 5 / 22, mark 9 | 16, mark 6 / 14, mark 6 / 20, mark 8 | 14, mark 6 / 12, mark 5 / 20, mark 8 |
| Off, on, hover, active, invalid | As the checkbox, round | As the checkbox, round; on `sy.inverse` | As the checkbox, round |
| List gap | 6 | 10 | 0, rows of 32 |
| Card | As `CheckboxGroup`. With an icon: picture on top, r6, dot and label below; chosen: 3 px `accent` ring around the picture | Dot at the start, r8, ring; chosen: 2 px `sy.inverse` ring | **No dot:** the dot is visually hidden but stays in the page; chosen: 1 px `accent` edge and `lb-fill-active` |

Lam hides the dot with `clip-path: inset(50%)` and `position: absolute`, not with `display: none`: it has the role and the
focus. The ring then goes around the card: `[data-slot='radio-option']:has(:focus-visible)`.

**Tests.** Arrow keys in both directions and in right to left, over a disabled option. Click anywhere in a card. A link in the
description. Reset to a value and to nothing. Form value, `required`. Names from `Field`, `Fieldset`, `aria-label`.

**Kit.** List by orientation and state; cards with description; cards with a picture, horizontal, at 480; both sizes.

---

### 5.4 Switch (group A)

```ts
export interface SwitchProps extends Omit<
  React.ComponentProps<typeof BaseSwitch.Root>,
  'children' | 'className' | 'inputRef' | 'nativeButton' | 'onCheckedChange' | 'render' | 'style'
> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Stands beside the switch, and a click on it counts. Leave it out in a `Field`, which has a label already. */
  label?: React.ReactNode;
  description?: React.ReactNode;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
  className?: string;
  style?: React.CSSProperties;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}
```

**Contract** (`switch.spec.ts`)

```ts
{
  name: 'switch',
  slots: ['switch', 'switch-track', 'switch-thumb', 'switch-label', 'switch-description'],
  axes: { size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
}
```

**DOM.** `switch` (`ChoiceRow`) > `switch-track` (`Switch.Root`) > `switch-thumb`; then label and description.

**Behaviour.** Space and Enter switch: it is no form choice but an action, and Base UI does both. It sends `on` with a form.
Read-only keeps the focus.

| | Cup | Swi | Lam |
|---|---|---|---|
| Track md / sm / touch | 38x22 / 26x15 / 51x31 (touch ASSUMED) | 42x26 / 34x20 / 51x31 | 28x16 / 24x14 / 44x26 |
| Thumb | **Round**, 20 / 13, 1 from the edge, `cup.knob` | Round, 20 / 14, 3 from the edge, `shadow-raised`; off `sy.control`, on `sy.on-inverse` | Round, 12 / 10, 2 from the edge, white |
| Off | `cup.switch` | `border-control`, which has 3:1 on the ground | `lb-fill-active` and 1 px inset `border-control` |
| On | `accent-from` to `-to` | `sy.inverse` | `accent` |
| Hover | `@unstyled` | Track 6% stronger | Track one step stronger |
| Active | Track darker, light; lighter, dark | Thumb 2 wider | nothing: `@unstyled active` |
| Motion | thumb `duration-fast` | thumb `duration-base` | none |

Swi: a **pill**, not the squircle of the original (SPEC `cloudflare.md`, "Switch"). In a settings row
(`[data-slot='form-section'] [data-orientation='horizontal']`) Cup takes the sm size, 26x15, as System Settings does.

**B1 pixel test:** in forced colours at the value on, at least 60% of the thumb is `CanvasText` or `Highlight`, and on differs
from off by more than the place of the thumb.

**Tests.** Click on track and label, Space, Enter. Controlled and refused. Reset, form value. In a `Field`: the label switches it.
Read-only, disabled by a `Fieldset`. Thumb at the other end in right to left.

**Kit.** Size and value by state; with label and description; in a `FormSection`.

---

### 5.5 Toggle (group B)

```ts
export interface ToggleProps extends Omit<
  React.ComponentProps<typeof BaseToggle>,
  'aria-label' | 'children' | 'nativeButton' | 'onPressedChange' | 'render'
> {
  /** Names what is on, such as "Bold". It does not change with the state: a screen reader says "pressed" itself. */
  label: string;
  icon?: React.ReactNode;
  /** Shows the words beside the icon. Without them they are in a tooltip. */
  showLabel?: boolean;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  variant?: Axes['variant'][number];
  /** Leave it out to follow the container. */
  size?: ControlSize;
}
```

**Contract** (`toggle.spec.ts`)

```ts
{
  name: 'toggle',
  slots: ['toggle', 'toggle-icon', 'toggle-label'],
  axes: { variant: ['ghost', 'secondary'], size: ['md', 'xs', 'sm', 'lg'] },
  states: ['hover', 'active', 'focus', 'disabled', 'pressed'],
  /** On a toggle that shows no words: it is as wide as it is high. */
  attributes: { 'icon-only': [] },
}
```

**DOM.** One `button`: `toggle` > `toggle-icon`, `toggle-label`. Without visible words it has `aria-label`, `data-icon-only` and a
`Tooltip`.

**Behaviour.** Space and Enter. `aria-pressed`. No value in a form.

| | Cup | Swi | Lam |
|---|---|---|---|
| Size md / xs / sm / lg | Heights and padding of `Button` in the same design | the same | 28 / 20 / 24 / 32, pill |
| Ghost, rest | No ground, `text-secondary` icon | No ground | No ground, `text-secondary` |
| Secondary, rest | As a push button | As a secondary button | `lb-fill` |
| Pressed | `cup.tile`, text `accent-text` in ghost; `cup.face-press` in secondary | `accent-tint`, `accent-text` | `lb-fill-active`, `text` |
| Hover, active | Active only: `cup.tile` | `hover`, `active` | `lb-fill-hover`, `lb-fill-active` |

Pressed must not rest on colour alone: the grounds differ, and forced colours give `Highlight` with `HighlightText`.

**Tests.** Click, Space, Enter, controlled and refused. The name does not change. Tooltip only without words. Width equals height
with only an icon.

**Kit.** Variant by state, off and on; sizes; icon, icon with words, words.

---

### 5.6 ToggleGroup (group B)

```ts
export interface ToggleGroupProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseToggleGroup>,
  'aria-label' | 'children' | 'defaultValue' | 'loopFocus' | 'onValueChange' | 'orientation' | 'render' | 'value'
> {
  /** What the group is about, for screen readers. */
  label: string;
  /** An option with an icon shows only the icon, and its label as a tooltip. */
  items: readonly ChoiceOption<Value>[];
  /** Always a list, also when only one can be on. */
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
  /** Lets more than one be on at the same time. */
  multiple?: boolean;
  /** Shows the words beside the icons. */
  showLabels?: boolean;
  variant?: ToggleProps['variant'];
  /** Leave it out to follow the container. */
  size?: ControlSize;
}
```

**Contract** (`toggle-group.spec.ts`)

```ts
{
  name: 'toggle-group',
  slots: ['toggle-group'],
  axes: { variant: ['ghost', 'secondary'], size: ['md', 'xs', 'sm', 'lg'] },
  states: ['disabled'],
}
```

**DOM.** `toggle-group` (`role="group"`) > one `toggle` for each item.

**Behaviour.** One tab stop. Arrow keys move without choosing and go around; Home and End work; right to left turns them. Off is
possible. `value` is a list also when only one can be on. No value in a form.

| | Cup | Swi | Lam |
|---|---|---|---|
| Shape | One push body, 20 high, r5; dividers 1x11 `cup.segment-divider`, hidden beside a pressed one | One ring around all, r8, 1 px dividers `separator` | Separate pills, 4 apart |
| Pressed | `accent-from` to `-to`, white text (SPEC: several on take the accent) | `accent-tint`, `accent-text` | `lb-fill-active` |
| Ghost | Without the body, 2 apart | the same | the same |

First and last take the corners: `:first-child`, `:last-child` with logical radii.

**Tests.** Arrow keys, Home, End, right to left. One and several. Disabled group and disabled item. One tab stop.

**Kit.** Variant by size; one and several on; icons, words, both.

---

### 5.7 SegmentedControl (group B)

```ts
export interface SegmentedControlProps<Value extends string = string> extends Omit<
  React.ComponentProps<typeof BaseRadioGroup>,
  'children' | 'defaultValue' | 'inputRef' | 'onValueChange' | 'render' | 'value'
> {
  /** Two to five options with one or two words. An option with an icon shows only the icon. */
  items: readonly ChoiceOption<Value>[];
  value?: Value;
  /** The first option that is not disabled, if you leave it out: one is always on. */
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  /** Shows the words beside the icons. */
  showLabels?: boolean;
  /** Fills the width of its place, with segments of the same width. */
  fullWidth?: boolean;
  /** Leave it out to follow the container. */
  size?: SegmentedControlSize;
  invalid?: boolean;
}
```

**Contract** (`segmented-control.spec.ts`)

```ts
{
  name: 'segmented-control',
  slots: ['segmented-control', 'segmented-control-thumb', 'segment', 'segment-icon', 'segment-label'],
  axes: { size: ['md', 'sm', 'lg'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'readonly', 'checked'],
  attributes: { 'full-width': [] },
  /** `structure.css` gives it the width. */
  optional: ['full-width'],
}
```

**DOM.** `segmented-control` (`RadioGroup`) > `segmented-control-thumb`, then `segment` (`Radio.Root`) > `segment-icon`,
`segment-label`. `use-thumb.ts` measures the chosen segment and writes `--ui-thumb-start` and `--ui-thumb-size` on the control.
It writes them on the element, because React would draw the control again for each pixel. VERIFIED in right to left.

**Behaviour.** As `RadioGroup`: arrow keys choose, one tab stop, a value in a form. One is always on: without `defaultValue` the
first option that is not disabled. The view changes at once, so people who go past an option with the keys see it: do not use it
for something slow.

| | Cup | Swi | Lam |
|---|---|---|---|
| Height md / sm / lg | 22 / 18 / 30 (SPEC) | 36 / 28 / 40 | 28 / 24 / 32 |
| Track | `cup.segment-track`, r6, padding 1 | `sunken`, r8, padding 3 | None |
| Thumb | `cup.segment`, r5, `cup.edge-knob` | `sy.thumb`, r6, ring `border` and `shadow-raised` | `display: none`; the segment draws itself |
| Segment | 13/16, padding 10; dividers 1x11, hidden beside the chosen one; the **same weight** when chosen | 14/20 medium, padding 12, `text-secondary`; chosen `text` | Pill, 12/16 500, padding 12, gap 6, `lb-fill`, `text-secondary`; chosen `lb-fill-active`, `text` |
| Hover | `@unstyled` | `text` | `lb-fill-hover`, `text` |
| Active | Thumb `cup.face-press` | `text` | `lb-fill-active` |
| Motion | none | Thumb slides in `duration-base` (180 ms) | none |

Lam: segments of the same width always (`flex: 1 1 0`), and a 1 px ring on the chosen one with more contrast (SPEC). The thumb
without a value has the size 0, so it is not seen. Forced colours: the thumb is `Highlight`, its label `HighlightText`.

**Tests.** Arrow keys choose, also in right to left, over a disabled one. Thumb lies on the chosen segment within 1 px, after a
change, after a resize of the page, after a change of `items`. Reset. Form value. Cannot be switched off.

**Kit.** Sizes; words, icons, both; `fullWidth` at 320; disabled option, disabled control, invalid.

---

### 5.8 TextArea (group C)

```ts
export interface TextAreaProps
  extends
    Omit<
      React.ComponentProps<'textarea'>,
      'children' | 'defaultValue' | 'onChange' | 'rows' | 'value' | keyof FieldFrameOptions
    >,
    FieldFrameOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Lines that are always there. */
  minRows?: number;
  /** Lines before it starts to scroll. */
  maxRows?: number;
  /** Grows with its text. `false` keeps `minRows` lines and lets people drag the corner. */
  autoGrow?: boolean;
  /** Shows how much of `maxLength` is used, or how many characters there are. */
  showCount?: boolean;
}
```

**Contract** (`text-area.spec.ts`)

```ts
{
  name: 'text-area',
  slots: ['text-area-input', 'text-area-count'],
  axes: {},
  states: [],
  /** On an area that keeps its height. People may drag its corner. */
  attributes: { fixed: [] },
  optional: ['fixed'],
}
```

**DOM.** `field-frame` with `data-kind="area"` > `text-area-input` (a `textarea` by `Field.Control render`), `text-area-count`.

**Behaviour.** Enter makes a line and never sends the form. It grows from `minRows` to `maxRows` by `field-sizing: content` with a
height in `lh`, then scrolls (VERIFIED in both browsers). A browser without `field-sizing` shows `minRows` lines and scrolls.
`autoGrow={false}`: `resize: vertical`. The count is read as the description when the field gets the focus, and never while
people type. `maxLength` is the one of the browser: it stops typing at the end.

| | Cup | Swi | Lam |
|---|---|---|---|
| Frame | Square well, as a text field; the scrollbar is inside | As the input, r8 | r6 |
| Text md | 13/16, padding 3 5 | 14/20, padding 8 12 | 13/18, padding 7 8 |
| Text sm / xs / lg | 11/14, 9/12, 13/16 | 13/18, 12/16, 14/20 | 12/16, 11/14, 13/18 |
| Count | 11/14 `text-secondary`, 2 from the corner | 12/16 `text-secondary`, padding 0 12 8 | 11/14 `text-secondary`, padding 0 8 6 |
| Settings row | Keeps its well: a frame that comes and goes is for one line | - | No edge in `plain` |

On touch the text is at least 16 px, or a phone zooms in.

**Tests.** 2, 3 and 4 lines high, then a scrollbar. Reset also shrinks it. Enter. Count, with and without `maxLength`. Name, help,
error, `required`. A press beside the text focuses it. `cell`, `chip` and `plain`.

**Kit.** Empty, filled, focus, invalid, read-only, disabled; sizes; count; `autoGrow={false}`; Arabic; a long word.

---

### 5.9 NumberField (group C)

```ts
export interface NumberFieldProps
  extends
    Omit<
      React.ComponentProps<typeof BaseNumberField.Input>,
      'className' | 'defaultValue' | 'max' | 'min' | 'render' | 'step' | 'style' | 'value' | keyof FieldFrameOptions
    >,
    FieldFrameOptions,
    Pick<
      React.ComponentProps<typeof BaseNumberField.Root>,
      'format' | 'largeStep' | 'locale' | 'max' | 'min' | 'name' | 'smallStep' | 'step'
    > {
  /** `null` while the field is empty. */
  value?: number | null;
  defaultValue?: number | null;
  /** While people type, step or drag. */
  onValueChange?: (value: number | null) => void;
  /** Once, when they are done: on blur, on release and on each key press that steps. For work that costs time. */
  onValueCommitted?: (value: number | null) => void;
  /** After the number, such as `min` or `%`. Screen readers hear it as a description. */
  unit?: string;
  /** Shows "Mixed" in place of `value`, when several things are selected. The first change gives all of them one value. */
  mixed?: boolean;
  /** People may type a sum, such as `100/3`. Enter or leaving the field gives the result. */
  expression?: boolean;
  /**
   * Buttons for one step up and down. On by default in a `form` field. A design may leave them out of view: the arrow keys
   * always work.
   */
  stepper?: boolean;
  /** A letter or icon inside the field that people drag sideways to change the number, for a panel with many numbers. */
  scrubLabel?: React.ReactNode;
}
```

**Contract** (`number-field.spec.ts`)

```ts
{
  name: 'number-field',
  slots: [
    'number-field',
    'number-field-input',
    'number-field-unit',
    'number-field-scrub',
    'number-field-stepper',
    'number-field-decrease',
    'number-field-increase',
  ],
  axes: { size: ['md', 'xs', 'sm', 'lg'] },
  states: ['hover', 'active', 'disabled', 'dragging', 'indeterminate'],
}
```

**DOM.** `number-field` (`NumberField.Root`) > `field-frame` with `data-kind="number"` (`number-field-scrub`,
`number-field-input`, `number-field-unit`), then `number-field-stepper` > `number-field-decrease`, `number-field-increase`. The
stepper is **outside** the frame, because it stands beside the well on a Mac. The others put it over the frame.

**Behaviour.** Arrow up and down by `step`, with Shift by `largeStep` (10), with Alt by `smallStep` (0.1). Home and End go to `min`
and `max` if they are there. Typing gives `onValueChange` at once; leaving the field cuts to `min` and `max` and formats. Empty
is `null`. The buttons repeat while held and are no tab stops, because the arrow keys do the same. The wheel does nothing. The
number is read and written in `locale`: `1,5` in Dutch. In right to left the number stays left to right, the buttons change
sides. `mixed` shows a word as placeholder, and stepping starts at `min` or 0. Sums: appendix C, decision 9. `scrubLabel`: one
`step` per pixel, `data-dragging` on the parts of Base UI meanwhile.

`postcode`, phone and card numbers are `TextField`. Say so in the kit page.

| | Cup | Swi | Lam |
|---|---|---|---|
| Frame | As a text field; text at the end in a settings row | As an input; the text in the middle when there are buttons | r6, as a text field |
| Buttons | One body 13x20 (sm 11x16, xs 9x13), r5, 4 beside the field; the increase above the decrease, 1 px `cup.stepper-divider` between; chevrons | `-` at the start and `+` at the end, inside the ring, 36 wide, 1 px `separator` | `display: none` (SPEC: no buttons), with the reason in a comment |
| Hover | `@unstyled` | Ground `hover` | on the scrub label: `text` |
| Active | The half that is pressed: `cup.face-press` | `active` | the same |
| Unit | 13 `text-secondary`, 4 before the edge | 13 `text-secondary`, no compartment | 12 `text-secondary` |
| Scrub label | 11 `text-secondary`, 14 wide | 12 `text-secondary`, 20 wide | 11 `text-secondary`, 16 wide; dragging `text` |
| `mixed` | Placeholder colour | the same | the same |
| Digits | Equal widths (`tabular-nums`) | the same | the same |

Cup: `flex-direction: column-reverse` for the stepper. Swi: the stepper gets `display: contents`, the buttons
`position: absolute`, and `number-field:has([data-slot='number-field-stepper']) [data-slot='field-frame']` a padding of 36. On
touch: Cup and Lam show no stepper (Lam) or one of 28x36 (Cup, ASSUMED), Swi 44 wide.

**Tests.** Keys with Shift and Alt, Home, End, at the ends. Buttons: click and hold. Typing outside the range, empty, letters.
Dutch comma. Unit in the description. Names of the buttons from `strings`. Sums: brackets, order of `*` and `+`, comma, `/0`, not
finished, Escape, Enter twice, blur by a click. `mixed`. Reset, also in the middle of a sum. Form value is a number. Drag of the
label in Chromium. The cases of `calculate` go in this file too.

**Kit.** Empty, filled, focus, invalid, read-only, disabled; sizes; unit; no stepper; scrub label in a row of four; mixed; sum.

---

### 5.10 Slider (group D)

```ts
export interface SliderMark {
  value: number;
  label?: string;
}

/** One number, or two for a range. */
export type SliderValue = number | readonly [number, number];

export interface SliderProps<Value extends SliderValue = number> extends Omit<
  React.ComponentProps<typeof BaseSlider.Root>,
  'children' | 'defaultValue' | 'onValueChange' | 'onValueCommitted' | 'render' | 'thumbAlignment' | 'value'
> {
  value?: Value;
  /** Without it the slider starts at `min`. Give two numbers for a range. */
  defaultValue?: Value;
  /** For each step of a drag. */
  onValueChange?: (value: Plain<Value>) => void;
  /** Once, when the person lets go. For work that costs time. */
  onValueCommitted?: (value: Plain<Value>) => void;
  /** Lines at these values, with a name if you give one. The thumb still stops at every `step`. */
  marks?: readonly SliderMark[];
  /** Shows the value beside the slider, in `format` and with `unit`. */
  showValue?: boolean;
  unit?: string;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
  invalid?: boolean;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}
```

**Contract** (`slider.spec.ts`)

```ts
{
  name: 'slider',
  slots: [
    'slider',
    'slider-control',
    'slider-track',
    'slider-indicator',
    'slider-thumb',
    'slider-marks',
    'slider-mark',
    'slider-mark-label',
    'slider-value',
  ],
  axes: { orientation: ['horizontal', 'vertical'], size: ['md', 'sm'] },
  states: ['hover', 'active', 'focus', 'disabled', 'invalid', 'dragging'],
  /** On a slider with marks. */
  attributes: { marked: [] },
}
```

**DOM.** `slider` > `slider-control` > `slider-track` > `slider-indicator`, `slider-thumb` (one or two); then `slider-marks` >
`slider-mark` > `slider-mark-label`; then `slider-value` (an `output`). `data-marked` stands on `slider`.

**Behaviour.** Left, right, up and down by `step`; Shift, Page Up and Page Down by `largeStep` (10); Home and End. Right to left
turns left and right (VERIFIED). A press on the track moves the nearest thumb there. A range: thumbs push each other
(`thumbCollisionBehavior`), and are called `Load, start` and `Load, end`. In a `Field` both have the name of the field: use
`aria-label` when the difference counts. Marks are only pictures and hidden from screen readers. `unit` and `format` are in
`aria-valuetext`. A form sends one number, or two under one name. No read-only.

| | Cup | Swi | Lam |
|---|---|---|---|
| Track | 4, r2, `cup.slider-rest` | 4, full, `sunken` with 1 px inset `border-control` | 4, full, `lb-fill-active` |
| Fill | `accent-from` | `sy.inverse` | `accent` |
| Thumb md / sm / touch | 20 / 16 / 28, round, `cup.slider-knob`, `cup.edge-knob` | 18 / 14 / 28, `sy.control`, 2 px ring `sy.inverse` | 12 / 10 / 24, white, `shadow-raised` |
| With marks | Thumb 8x20 r4; ticks 1x8 `cup.tick`; **no fill** (SPEC) | Dots of 4 on the track | Lines 1x6 `border-control` below |
| Mark label | 11 `text-secondary`, 4 below | 12 `text-secondary`, 6 below | 11 `text-secondary`, 4 below |
| Value | 13, tabular, 8 beside | 14, tabular, 12 beside | 12, tabular, 8 beside |
| Hover, active, dragging | `@unstyled hover`; active: thumb `cup.face-press` (ASSUMED, no capture) | Ring 4 px `accent-tint` | Thumb 14 |
| Vertical | the same, turned; the parent gives the height | | |
| Window without focus | Fill `cup.slider-inactive` | - | - |

**B1 pixel test:** forced colours, value 60: `CanvasText` fills 60% of the track, give or take one thumb.

**Tests.** All keys, in right to left and vertical. Press and drag. `onValueChange` for each step, `onValueCommitted` once. Range:
names, pushing. Unit in `aria-valuetext`. Marks at the right place. Reset. Form values. Content policy: the e2e smoke test opens
the kit page and finds no message.

**Kit.** Size by state; range; marks with names; value with unit; vertical in a scene of 160 high; 0 and 100.

---

### 5.11 Label (group D)

```ts
export interface LabelProps extends React.ComponentProps<'label'> {
  /** The `id` of the control. A click on the label focuses or presses it. */
  htmlFor: string;
  /** Shows the mark. The control needs `required` too. */
  required?: boolean;
  /** Says that the field may stay empty, in a form where most fields may not. */
  optional?: boolean;
  disabled?: boolean;
}
```

**Contract** (`label.spec.ts`)

```ts
{
  name: 'label',
  slots: ['label', 'label-required', 'label-optional'],
  axes: {},
  states: ['disabled'],
}
```

**Behaviour.** A native `label`. `htmlFor` is the `id` that the app gave to the control. That works for all of them: `Checkbox`,
`Switch` and `NumberField` put the `id` on their input (VERIFIED for all three and for the name of a `Select`). For a `Select` a click opens the list; in a
`Field` it does not. `required` shows a mark and does not set anything.

| | Cup | Swi | Lam |
|---|---|---|---|
| Text | 13/16 | 14/20 medium | 12/16 medium `text-secondary` |
| Mark | `danger-text`, 2 after | the same | the same |
| Optional | `text-secondary`, 4 after | the same, regular weight | `text-secondary` regular |

**Tests.** Click focuses a `TextField` and switches a `Checkbox`. The mark is not in the name, "optional" is.

**Kit.** Plain, required, optional, disabled; beside a `Switch`.

---

### 5.12 Fieldset (group D)

```ts
export interface FieldsetProps extends Omit<React.ComponentProps<typeof BaseFieldset.Root>, 'render'> {
  /** What the controls have in common. Also the name of a `RadioGroup` or `CheckboxGroup` in it without a `Field`. */
  legend: React.ReactNode;
  description?: React.ReactNode;
  /** About the group as a whole. A mistake in one field belongs to that field. */
  error?: React.ReactNode;
  /** Disables every control and button in it. */
  disabled?: boolean;
  /**
   * `joined` draws one box around fields that belong together, such as the parts of an address. The labels are then only for
   * screen readers, so give each field a `placeholder`.
   */
  layout?: (typeof fieldsetSpec.axes.layout)[number];
}
```

**Contract** (`fieldset.spec.ts`)

```ts
{
  name: 'fieldset',
  slots: [
    'fieldset',
    'fieldset-legend',
    'fieldset-description',
    'fieldset-body',
    'fieldset-error',
    'fieldset-error-text',
  ],
  axes: { layout: ['stacked', 'joined'] },
  states: ['disabled', 'invalid'],
}
```

**DOM.** `fieldset` > `fieldset-legend` (first, rule C5), `fieldset-description`, `fieldset-body`, `fieldset-error` >
`fieldset-error-text`. Inside the body: `DisabledContext`, `FieldsetContext`, `FieldAppearanceContext`.

**Behaviour.** `disabled` reaches every control of ours, also `Button` and `Select` (VERIFIED for twelve of them), and the browser
sends none of them. It cannot be taken back inside. `error` is about the group, is read at once (`role="alert"`) and does not mark
the fields. `joined` gives the fields the appearance `cell`, so their labels are only heard.

| | Cup | Swi | Lam |
|---|---|---|---|
| Legend | 13 semibold, 6 above the body | 14/20 medium, 8 above | 12/16 medium `text-secondary`, 6 above |
| Description | 11/14 `text-secondary`, 2 below the legend | 13/18 `text-secondary` | 12/16 `text-secondary` |
| Body, stacked | Gap 10 | Gap 20 | Gap 12 |
| Body, joined | One well: `cup.field`, `cup.edge-field`, 1 px `separator` between | One ring `border-control`, r8, `separator` between, `overflow: clip` | One 1 px inset `border-control`, r6 |
| Error | As in `Field` | As in `Field` | As in `Field` |
| Invalid | Joined: 1 px `danger-text` edge | Joined: `sy.danger-line` | Joined: `danger-text` edge |

Focus of a cell in a joined box is drawn inside the cell (`outline-offset: -2px`), so that the box does not cut it.

**Tests.** Name and description of the group. Every control disabled, and not in the form data. A dialog that opens from a disabled
fieldset works. The legend is the first child. Names a `RadioGroup` and a `CheckboxGroup` without a `Field`.

**Kit.** Both layouts, plain, with help, with error, disabled; a radio group without a field in it.

---

### 5.13 Upgrades: Field, FormSection, plain (groups C and D)

**Field** (D). Vertical, one `Checkbox`: the box stands **before** the label, help and error below the label. Vertical, one
`Switch`: the label at the start, the switch at the end. Horizontal: as every other row. The layout is in appendix D and follows
`data-control`. A design adds only the gaps: 6 (Cup), 8 (Swi, Lam). There is no new prop.

**FormSection** (D):

```ts
/** `columns` puts short fields beside each other where there is room, with the labels above them. */
layout?: 'columns' | 'rows'; // axis, default rows
```

As many columns of 14 rem as fit, one on a phone. Labels are always above. Gaps: Cup 12 and 16, no lines between, padding 10 in the
card; Swi 20 and 20; Lam 12 and 16. **Trap** (VERIFIED): the present
rules of a design for `form-section-body`, such as `display: flex` in Swi and the row lines and padding in Cup, win from the grid.
Let them hold only for `[data-layout='rows']`. Test: two columns at 720, one at 320, and the order of Tab is the order of reading.

**`plain`** (C), in `field-frame.css` and `select.css`; `Field` hides its label:

| | Cup, Swi | Lam |
|---|---|---|
| Rest | No ground, no edge, no shadow; the text starts where the text beside it starts (padding 4, margin -4) | the same |
| Hover | Ground: Cup `cup.tile`, Swi `hover` | Nothing: `@unstyled` is not possible, as other appearances have one |
| Focus | The normal ring | The normal ring |
| Invalid | 1 px line below in `danger-text`, thicker with focus | the same |
| Disabled, read-only | `text-disabled`; read-only as rest | the same |

`plain` in the size `lg` is the title of a page in Lam: 18/24, 600 (SPEC). Test in all designs and in forced colours: with focus
and with an error the pixels differ from rest.

**`hover` on the frame** is a new state for all appearances. Lam `form`: ground `color-hover` (SPEC). Cup and Swi: only `plain`.

## 6. Pulled forward

Two parts, and nothing more. Both are done in group B.

### 6.1 Item (batch 3)

**Why:** the to-do page is a list of rows, and a page may have no CSS. Without `Item` there is no row with hover, selection, a date
at the end and a level below. `Stack` gives only space. Settings need it next, for devices and sessions.

```ts
export interface ItemGroupProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** A heading above the rows. Without one, give `aria-label`. */
  title?: string;
  /** `Item`s. */
  children: React.ReactNode;
  variant?: Axes['variant'][number];
  size?: Axes['size'][number];
}

export interface ItemProps extends Omit<React.ComponentProps<'li'>, 'onClick' | 'title'> {
  /** An icon, a picture or a `Checkbox`. */
  media?: React.ReactNode;
  /** Words, or a field with the look `plain` that people edit in place. */
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Short facts at the end, such as a date. */
  meta?: React.ReactNode;
  /** `IconButton`s for this row. */
  actions?: React.ReactNode;
  /** Makes the whole row a link. The other controls in it keep working. */
  href?: string;
  /** Makes the whole row a button. */
  onClick?: (event: React.MouseEvent) => void;
  selected?: boolean;
  disabled?: boolean;
  /** An `ItemGroup` with the rows below this one. */
  children?: React.ReactNode;
}
```

**Contract** (`item.spec.ts`)

```ts
{
  name: 'item',
  slots: [
    'item-group',
    'item-group-title',
    'item-group-list',
    'item',
    'item-row',
    'item-media',
    'item-content',
    'item-title',
    'item-link',
    'item-description',
    'item-meta',
    'item-actions',
    'item-children',
  ],
  axes: { size: ['md', 'sm', 'lg'], variant: ['plain', 'outline', 'muted'] },
  states: ['hover', 'active', 'focus', 'disabled', 'selected'],
  structural: ['item-group-list', 'item-content'],
}
```

**Behaviour.** With `href` or `onClick` the title is a link or button that lies over the whole row; `media` and `actions` stand above
it and keep working (VERIFIED). Without them the row is no tab stop. A group in `children` is one level deeper. A list for
screen readers, also in Safari. No arrow keys between rows, no dragging, no thousand rows: that is `List` and `EditableList` in
batch 8.

| | Cup | Swi | Lam |
|---|---|---|---|
| Row sm / md / lg | 24 / 28 / 44 | 32 / 40 / 56 | 28 / 32 / 44 |
| Row | r5, padding 8, gap 8 | r8, padding 10, gap 10; hairline between | r6, padding 8, gap 8, inset 4; no lines |
| Hover / active | `@unstyled hover`; active `cup.tile` | `hover` / `active` | `color-hover` / `color-active` |
| Selected | `selected` | `selected` | `color-selected` |
| Title | 13/16 | 14/20 | 13/18 |
| Description, meta | 11/14 `text-secondary` | 13/18 `text-secondary` | 12/16 `text-secondary` |
| Level below | 22 to the inside | 26 | 22 |
| `outline`, `muted` | Group box `cup.card` r6 with lines / ground `cup.tile` | Ring `border` r8 / `raised` | 1 px `separator` r8 / `lb-fill` |
| Group title | 13 semibold, 16 above | 14 medium | 12 medium `text-secondary` |

**Tests.** Press on the row, on the checkbox, on an action. Link and button. Names of the lists. Tab order. Selected and disabled.
**Kit.** Size by variant; states; media, meta and actions; two levels; long words at 320.

### 6.2 FocusShell (batch 7)

**Why:** the sign-in page has one narrow column in the middle of the window. A page cannot do that without CSS, and `AppShell` is
the frame of an app that you are already in.

```ts
export interface FocusShellProps extends Omit<React.ComponentProps<'main'>, 'title'> {
  /** What people do here, as the heading of the page. */
  title: string;
  description?: React.ReactNode;
  /** The name or the mark of the app. */
  brand?: React.ReactNode;
  /** The task, usually one `Form`. */
  children: React.ReactNode;
  /** Small print under the task: links to terms, language, help. */
  legal?: React.ReactNode;
}
```

**Contract** (`focus-shell.spec.ts`)

```ts
{
  name: 'focus-shell',
  slots: [
    'focus-shell',
    'focus-shell-panel',
    'focus-shell-header',
    'focus-shell-brand',
    'focus-shell-title',
    'focus-shell-description',
    'focus-shell-body',
    'focus-shell-legal',
  ],
  axes: {},
  states: [],
}
```

One column only. `aside` and two columns wait for batch 7, and add an axis without a break. It is the `main` of the page and its
title is the `h1`. When the height is too small it scrolls and starts at the top (`safe center`).

| | Cup | Swi | Lam |
|---|---|---|---|
| Panel | Small window: 340 wide, r10, `surface`, `shadow-dialog` or the nearest token, padding 20 | Card: 400 wide, tray with r12, padding 32, on `canvas` with the dots of `sy.dot` | 320 wide, no card |
| Title | 17/22 semibold, centred | 20/28 semibold | 18/24 600, centred |
| Description | 13/16 `text-secondary` | 14/20 `text-secondary` | 13/18 `text-secondary` |
| Header to body | 16 | 24 | 24 |
| Legal | 11/14 `text-secondary`, 16 below | 13/18 | 12/16 |
| Below 480 wide | No window: the panel fills the width, padding 16 | the same | the same |

**Tests.** One `h1`, one `main`. At 320x480 the title can be reached. At 200% text nothing is cut.
**Kit.** Two scenes: short, and with everything at a small height.

## 7. The three apps

All parts per page. "Exists" is in the repo today. VERIFIED: a sketch of each page with these parts compiles.

### 7.1 Sign-in

| Exists | Batch 1 | Pulled forward |
|---|---|---|
| `Form`, `Field`, `TextField`, `Button`, `ButtonLink`, `Stack`, `Text` | `Checkbox` (stay signed in) | `FocusShell` |

| The plan of the page names | First version |
|---|---|
| `PasswordField` | `TextField type="password"`. No show button and no hint for caps lock. Password managers and `autoComplete` work |
| `OtpField`, six cells | One `TextField` with `inputMode="numeric"`, `autoComplete="one-time-code"`. `482 913` with a space is accepted. The rule "fills six cells" of the page waits for batch 6 |
| `Banner` for blocked and offline | The error of the password field: "Too many tries. Try again in 0:30." Offline: the same, at the first field |
| `Separator` with the word "or" | `Text` |
| `Link` for terms and "forgot password" | `ButtonLink variant="ghost" size="sm"` |
| `StrengthMeter`, `StepTransition`, `ProviderButton` | Left out; new steps change at once; provider buttons are `Button` without marks of companies |

### 7.2 To-do

| Exists | Batch 1 | Pulled forward |
|---|---|---|
| `AppShell`, `Sidebar`, `ToolbarButton`, `TextField`, `Select`, `IconButton`, `Tooltip`, `Field`, `Text`, `Stack`, `ConfirmDialog` | `Checkbox`, `TextArea`, `SegmentedControl`, `Fieldset`, appearance `plain` | `Item` |

| The plan of the page names | First version |
|---|---|
| `EditableList` (batch 8) | `ItemGroup` with a `Checkbox` and a `TextField appearance="plain"` in each row. Enter for the next row, Backspace in an empty one, Tab for a level and Mod+Z are code of the page |
| `Popover` for details | The inspector of `AppShell`, a drawer on a phone |
| `DateField` (batch 9) | `Select` with Today, Tomorrow, Saturday, Next week, No date |
| `ContextMenu`, `Menu` | The actions stand in the toolbar and the inspector |
| `core/reorder`, dragging | Move up and down in the toolbar |
| `SummaryTile`, `QuickAdd`, colour per list | Counts in the sidebar; the last row of each list is empty and adds |
| `Toast` with undo | A button "Undo" in the toolbar |

### 7.3 Settings (route A)

| Exists | Batch 1 | Pulled forward |
|---|---|---|
| `AppShell`, `Sidebar`, `FormSection`, `Field`, `TextField`, `Select`, `Button`, `ConfirmDialog`, `Stack`, `Text` | `Switch`, `Checkbox`, `CheckboxGroup`, `RadioGroup` as cards, `SegmentedControl`, `Slider`, `NumberField`, `TextArea`, `Fieldset`, `FormSection layout="columns"` | None |

| The plan of the page names | First version |
|---|---|
| `SaveBar` (batch 6) | Settings that work at once, or a section with a button "Save" in its `footer`. Not both in one section |
| Locked by policy | `Field disabled` and a `description` that says who can change it |
| Row that could not be saved | `Field error` with "Not saved. Try again." |
| `ColorField`, `ShortcutRecorder`, `TagInput`, `SecretField`, `Combobox`, `Meter`, `InlineCopy`, `CommandPalette` | Their settings are left out. About 60 of the 90 stay (ASSUMED) |

### 7.4 Looked at and not pulled forward

`Separator`, `Link`, `Banner`, `Popover`, `Menu`, `Badge`, `Card`, `Heading`, `PasswordField`, `OtpField`, `SaveBar`, `DateField`,
`EditableList`, `Toast`. Each has a good stand-in above. If the owner wants one more, take `Banner`: all three pages have a
message that is about no single field.

## 8. Layout that the tests must check

- Right edges of all controls in a horizontal `FormSection` lie on one line, within 1 px, in every design: `Switch`, `Select`,
  `NumberField` with its stepper, `SegmentedControl`, `Slider` with its value. This is a rule of the settings page (SPEC).
- `plain` (the bare design) has no size for a box, dot, track or thumb. Appendix D gives each one `--ui-icon-md`, or a test in
  `plain` finds an element that nobody can see (VERIFIED: it failed without).

## 9. Who does what

No two groups write one file. All paths: `packages/ui/src/<name>/`, `packages/design-*/src/<name>.css`,
`apps/showcase/src/pages/kit/<name>.tsx`, `tests/components/<name>.test.tsx`.

| | Names | Weight |
|---|---|---|
| **Step 0** | All shared files of part 4. Moves the frame rules, no new looks | 1 |
| **A. Choices** | `checkbox`, `checkbox-group`, `radio-group`, `switch` | 1.2 |
| **B. Pressed** | `toggle`, `toggle-group`, `segmented-control`, `item`, `focus-shell` | 1.2 |
| **C. Typed** | `field-frame`, `text-area`, `number-field`, `text-field`, `select` (only `plain`) | 1.2 |
| **D. Groups** | `slider`, `label`, `fieldset`, `field`, `form-section` | 1 |
| **Step 5** | Shared tests, fidelity, `AGENTS.md`, full `ci` | 0.7 |

**Files that only step 0 and step 5 may change:** `core/*`, `field/field-context.ts`, `fieldset/fieldset-context.ts`,
`structure.css`, `strings.ts`, `icons/*`, `index.ts`, `styles.css`, `tokens/*`, `design-root.css`, `check-designs.ts`,
`accessibility.test.tsx`, `form.test.tsx`, `pixels.test.tsx`, `boundaries.test.tsx`. If a group needs a change there, it makes the
smallest one, and reports it. If it needs a slot, it changes only its own spec.

**`slots.json`** is written by `pnpm gen` from all specs. Every group may run it: it gives the same file.

**While others work**, `pnpm check` and `pnpm test` also show their gaps. A group is ready when these are clean:

```bash
pnpm gen && pnpm typecheck
pnpm check 2>&1 | grep -E 'src/(checkbox|checkbox-group|radio-group|switch)\.css'   # nothing, for group A
pnpm test components/checkbox components/radio-group components/switch
pnpm lint
```

**A look of one group in the file of another.** The switch in a settings row belongs to `switch.css`, not to `form-section.css`: a
rule stands in the file of the component whose look it changes. The registry refuses it otherwise.

### Step 0, the first small step

Before the rest of part 4: the state list, `disabled-context.ts`, `choice-option.ts` and the field frame with `TextField` on it.
Run `pnpm test`, `pnpm check` and `pnpm fidelity`. This is the only change to something that people use already, so it goes alone.

### Step 5, the end

1. `tests/components/accessibility.test.tsx`: all new controls in the form `everything`.
2. `tests/components/form.test.tsx`: one form with every control. Values, reset, focus on the first error, errors of the server.
   Appendix E has a version that passes.
3. `tests/components/pixels.test.tsx`: B1 for `Switch`, `Slider`, `Checkbox`, `RadioGroup` and `SegmentedControl` in forced
   colours, in Chromium. WebKit reports the mode but does not repaint.
4. One test for rule C5: in `Fieldset`, `FormSection`, `Field`, `ItemGroup`, `Dialog` and `FocusShell` the header or title is first.
5. `tests/components/boundaries.test.tsx`: a dialog from a disabled or joined `Fieldset` is neither.
6. The right edges of part 8.
7. `AGENTS.md`: the rules B1 and C5, one line each, and "a text-like field draws `FieldFrame`".
8. `tools/fidelity`: `skip.ts` lets go of `checkbox`, `radio`, `switch`, `segmented`, `stepper` and `slider`; add faces and
   cases. Not to compare: `slider.ticks` and `slider.vertical` stay skipped; the regular stepper is drawn 19.5 high in the
   capture, ours is 20. Record scores with `--update`.
9. Pictures in `.shots/`, light and dark, for each new kit page. Look at them.
10. `pnpm run ci`.

## 10. Not known yet

- The fidelity run and the end-to-end tests were not run on the drafts: they need built designs with looks.
- Lampblack has no spec for a switch, checkbox, radio, slider or number field beyond one line each in the catalogue. Its sizes here
  are ASSUMED on its own scale. Look at them together in one picture before the group ends.
- The pressed look of the Mac slider was never captured.
- All sizes for touch are ASSUMED.
- The drafts ran in the designs `plain`, Cup and Swi, without looks. Nobody has **seen** these components yet.
- Not tried: Firefox, a real screen reader, a real phone, the drag of `scrubLabel`, a long drag of the slider (a press on the track
  works), `Slider` vertical, and the content policy of the built showcase.
- `Field.Item` in a `Field` gives each option also the help text of the field as description, so a screen reader may say it for
  each option. Base UI does that. Listen to it once.

---

## Appendix A. Core files

`packages/ui/src/core/choice-option.ts`

```ts
import type * as React from 'react';

/** One thing to choose, in every component with `items`. */
export interface ChoiceOption<Value extends string = string> {
  value: Value;
  /** Always there: it is the name of the option, also where only the icon shows. */
  label: string;
  description?: React.ReactNode;
  /** An icon, or a small picture on a card. Only decoration: the label says the same. */
  icon?: React.ReactNode;
  disabled?: boolean;
}
```

`packages/ui/src/core/disabled-context.ts`

```ts
import * as React from 'react';

/** Set by `Fieldset`. Base UI does not tell its controls that the fieldset around them is disabled. */
export const DisabledContext: React.Context<boolean> = React.createContext(false);

/** A control is disabled by its own prop or by the fieldset around it. */
export function useDisabled(disabled = false): boolean {
  return React.useContext(DisabledContext) || disabled;
}
```

`packages/ui/src/core/choice-row.tsx`

```tsx
import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { FieldContext } from '../field/field-context';

/**
 * Around one box, dot or switch and its own words. In a `Field`, Base UI gives every hidden input the id that the label of
 * the `Field` points to, unless a `Field.Item` stands between them. Outside a `Field` that same part throws.
 */
export function ChoiceRow({ children, ...props }: React.ComponentProps<'div'>): React.ReactElement {
  const inField = React.useContext(FieldContext) !== null;
  return inField ? <BaseField.Item {...props}>{children}</BaseField.Item> : <div {...props}>{children}</div>;
}

export interface ChoiceIds {
  /** For the element with the role. Base UI puts the `id` on its hidden input, which is what a label needs. */
  control: { id: string; 'aria-labelledby': string | undefined; 'aria-describedby': string | undefined };
  label: { id: string; htmlFor: string };
  description: { id: string };
}

/** Ties a box, dot or switch to its own words, in and outside a `Field`. */
export function useChoiceIds(
  { id, 'aria-describedby': describedBy }: { id?: string; 'aria-describedby'?: string },
  has: { label: boolean; description: boolean },
): ChoiceIds {
  const base = React.useId();
  const [controlId, labelId, descriptionId] = [id ?? `${base}-control`, `${base}-label`, `${base}-description`];
  return {
    control: {
      id: controlId,
      'aria-labelledby': has.label ? labelId : undefined,
      'aria-describedby':
        [describedBy, has.description ? descriptionId : undefined].filter(Boolean).join(' ') || undefined,
    },
    label: { id: labelId, htmlFor: controlId },
    description: { id: descriptionId },
  };
}
```

## Appendix B. The field frame

`packages/ui/src/field-frame/field-frame.spec.ts`

```ts
export const fieldFrameSpec = {
  name: 'field-frame',
  slots: ['field-frame'],
  axes: {
    appearance: ['form', 'cell', 'chip', 'plain'],
    size: ['md', 'xs', 'sm', 'lg'],
  },
  states: ['hover', 'focus', 'disabled', 'invalid', 'readonly'],
  attributes: { kind: ['text', 'search', 'area', 'number'] },
  optional: ['kind'],
} as const;
```

`packages/ui/src/field-frame/field-frame.tsx`

```tsx
import * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { type FieldAppearance, FieldContext } from '../field/field-context';

/** What every text-like field lets an app set on its frame. */
export interface FieldFrameOptions {
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Leave it out to follow the `Field`. */
  appearance?: FieldAppearance;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  /** For the frame around the input. All other props go to the input itself. */
  className?: string;
  style?: React.CSSProperties;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}

export interface FieldFrameProps extends FieldFrameOptions {
  kind: 'area' | 'number' | 'search' | 'text';
  /** A press next to the text gives it the focus. */
  input: HTMLElement | null;
  children: React.ReactNode;
}

/** The box of every field with text in it, so that a design draws it once. Not for apps. */
export function FieldFrame({
  kind,
  input,
  size,
  appearance,
  invalid,
  disabled,
  readOnly,
  className,
  style,
  'data-look': look,
  children,
}: FieldFrameProps): React.ReactElement {
  const field = React.useContext(FieldContext);
  const controlSize = useControlSize(size);
  const blocked = useDisabled(disabled || field?.disabled);
  return (
    <div
      className={className}
      style={style}
      data-slot="field-frame"
      data-kind={kind}
      data-appearance={appearance ?? field?.appearance ?? 'form'}
      data-size={controlSize}
      data-disabled={blocked ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-look={look}
      onPointerDown={(event) => {
        // React also brings presses in a dialog that was opened from inside. They are not in this frame.
        if (!(event.target instanceof Element && event.currentTarget.contains(event.target))) return;
        // The frame belongs to the field: a press next to the text must not take the focus away from it.
        if (event.target.closest('input, textarea, button, a')) return;
        event.preventDefault();
        input?.focus();
      }}
    >
      {children}
    </div>
  );
}
```

## Appendix C. Parts that are easy to get wrong

`packages/ui/src/segmented-control/use-thumb.ts`

```ts
import * as React from 'react';

/**
 * Puts the place of the checked segment on the control as `--ui-thumb-start` and `--ui-thumb-size`, so that a design can
 * let one thumb slide. Directly on the element: React would draw the whole control again for each pixel.
 */
export function useThumb(control: HTMLElement | null, value: string | null): void {
  React.useLayoutEffect(() => {
    if (!control) return;
    const place = (): void => {
      const segment = control.querySelector<HTMLElement>('[role="radio"][data-checked]');
      if (!segment) {
        control.style.removeProperty('--ui-thumb-size');
        return;
      }
      const rtl = getComputedStyle(control).direction === 'rtl';
      const start = rtl ? control.clientWidth - segment.offsetLeft - segment.offsetWidth : segment.offsetLeft;
      control.style.setProperty('--ui-thumb-start', `${start}px`);
      control.style.setProperty('--ui-thumb-size', `${segment.offsetWidth}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(control);
    for (const segment of control.children) observer.observe(segment);
    return () => observer.disconnect();
  }, [control, value]);
}
```

`packages/ui/src/number-field/calculate.ts`

```ts
/** `100/3`: an operator after a number or a bracket. A minus in front only makes a number negative. */
export const isSum = (text: string): boolean => /[\d)]\s*[-+*/×÷−(]|\(/.test(text);

const priority: Readonly<Record<string, number>> = { '+': 1, '-': 1, '*': 2, '/': 2 };

/** The result of a sum with `+ - * / ( )`, or `null` when it is not finished or divides by zero. */
export function calculate(text: string, locale: Intl.LocalesArgument): number | null {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  const group = parts.find(({ type }) => type === 'group')?.value;
  const decimal = parts.find(({ type }) => type === 'decimal')?.value ?? '.';
  const plain = (group ? text.replaceAll(group, '') : text)
    .replaceAll(/\s/g, '')
    .replaceAll(decimal, '.')
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-');
  const tokens = plain.match(/\d*\.?\d+|\d+\.|[-+*/()]/g) ?? [];
  if (tokens.join('') !== plain) return null;

  let position = 0;
  const readValue = (): number => {
    const token = tokens[position];
    position += 1;
    if (token === '-') return -readValue();
    if (token === '(') {
      const result = readSum(1);
      if (tokens[position] !== ')') return Number.NaN;
      position += 1;
      return result;
    }
    return token === undefined ? Number.NaN : Number(token);
  };
  const readSum = (lowest: number): number => {
    let left = readValue();
    for (let sign = tokens[position] ?? ''; (priority[sign] ?? 0) >= lowest; sign = tokens[position] ?? '') {
      position += 1;
      const right = readSum(priority[sign]! + 1);
      if (sign === '+') left += right;
      else if (sign === '-') left -= right;
      else left = sign === '*' ? left * right : left / right;
    }
    return left;
  };
  const result = readSum(1);
  if (position < tokens.length || !Number.isFinite(result)) return null;
  return Number(result.toPrecision(12));
}
```

`packages/ui/src/number-field/number-field.tsx`, whole:

```tsx
'use client';

import { NumberField as BaseNumberField } from '@base-ui/react/number-field';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useControlled } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { Icon } from '../icons/icon';
import { calculate, isSum } from './calculate';

export interface NumberFieldProps
  extends
    Omit<
      React.ComponentProps<typeof BaseNumberField.Input>,
      'className' | 'defaultValue' | 'max' | 'min' | 'render' | 'step' | 'style' | 'value' | keyof FieldFrameOptions
    >,
    FieldFrameOptions,
    Pick<
      React.ComponentProps<typeof BaseNumberField.Root>,
      'format' | 'largeStep' | 'locale' | 'max' | 'min' | 'name' | 'smallStep' | 'step'
    > {
  /** `null` while the field is empty. */
  value?: number | null;
  defaultValue?: number | null;
  /** While people type, step or drag. */
  onValueChange?: (value: number | null) => void;
  /** Once, when they are done: on blur, on release and on each key press that steps. For work that costs time. */
  onValueCommitted?: (value: number | null) => void;
  /** After the number, such as `min` or `%`. Screen readers hear it as a description. */
  unit?: string;
  /** Shows "Mixed" in place of `value`, when several things are selected. The first change gives all of them one value. */
  mixed?: boolean;
  /** People may type a sum, such as `100/3`. Enter or leaving the field gives the result. */
  expression?: boolean;
  /**
   * Buttons for one step up and down. On by default in a `form` field. A design may leave them out of view: the arrow keys
   * always work.
   */
  stepper?: boolean;
  /** A letter or icon inside the field that people drag sideways to change the number, for a panel with many numbers. */
  scrubLabel?: React.ReactNode;
}

/** As if a person typed it, so that Base UI reads, checks and formats it like every other text. */
function typeInto(input: HTMLInputElement, text: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * A number that people type or step. Arrow keys step by `step`, with Shift by `largeStep` and with Alt by `smallStep`. For a
 * rough choice within a range use `Slider`. Not for numbers that nobody counts with, such as a postcode.
 */
export function NumberField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  onValueCommitted,
  min,
  max,
  step,
  smallStep,
  largeStep,
  format,
  locale,
  name,
  unit,
  mixed = false,
  expression = false,
  stepper,
  scrubLabel,
  placeholder,
  size,
  appearance,
  invalid,
  disabled: ownDisabled,
  readOnly,
  required,
  className,
  style,
  ref,
  onKeyDown,
  onBlur,
  onChange,
  'data-look': look,
  'aria-describedby': describedBy,
  ...props
}: NumberFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const unitId = React.useId();
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [value, setValue] = useControlled<number | null>(valueProp, defaultValue, onValueChange);
  /** The text of a sum that is not finished. Base UI only accepts characters of a number. */
  const [sum, setSum] = React.useState<string | null>(null);
  useFormReset(input, () => {
    setSum(null);
    setValue(defaultValue);
  });

  const finish = (element: HTMLInputElement): void => {
    const result = calculate(sum ?? '', locale);
    flushSync(() => {
      setSum(null);
      if (result === null) return;
      const text = new Intl.NumberFormat(locale, { maximumFractionDigits: 12, useGrouping: false }).format(result);
      typeInto(element, text);
    });
  };
  const showStepper = stepper ?? (appearance ?? field?.appearance ?? 'form') === 'form';

  return (
    <BaseNumberField.Root
      value={mixed ? null : value}
      onValueChange={(next) => setValue(next)}
      onValueCommitted={onValueCommitted && ((next) => onValueCommitted(next))}
      min={min}
      max={max}
      step={step}
      smallStep={smallStep}
      largeStep={largeStep}
      format={format}
      locale={locale}
      name={name}
      disabled={disabled}
      readOnly={readOnly}
      required={required ?? field?.required}
      className={className}
      style={style}
      data-slot="number-field"
      data-size={controlSize}
      data-indeterminate={mixed ? '' : undefined}
    >
      <FieldFrame
        kind="number"
        input={input}
        size={size}
        appearance={appearance}
        invalid={invalid}
        disabled={disabled}
        readOnly={readOnly}
        data-look={look}
      >
        {scrubLabel ? (
          <BaseNumberField.ScrubArea data-slot="number-field-scrub">{scrubLabel}</BaseNumberField.ScrubArea>
        ) : null}
        <BaseNumberField.Input
          {...props}
          {...(sum === null ? undefined : { value: sum })}
          {...(invalid ? { 'aria-invalid': true } : undefined)}
          ref={(element) => {
            setInput(element);
            if (typeof ref === 'function') return ref(element);
            if (ref) ref.current = element;
          }}
          data-slot="number-field-input"
          placeholder={mixed ? strings.mixed : placeholder}
          aria-roledescription={strings.numberField}
          aria-describedby={[describedBy, unit ? unitId : undefined].filter(Boolean).join(' ') || undefined}
          onChange={(event) => {
            onChange?.(event);
            const text = event.currentTarget.value;
            const isTypingSum = expression && isSum(text);
            if (isTypingSum) event.preventBaseUIHandler();
            setSum(isTypingSum ? text : null);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!expression || readOnly || event.defaultPrevented) return;
            const { key } = event;
            if (/^[-+*/() ×÷]$/.test(key) && !event.metaKey && !event.ctrlKey) event.preventBaseUIHandler();
            if (sum === null) return;
            event.preventBaseUIHandler();
            if (key === 'Escape') {
              event.stopPropagation();
              setSum(null);
            }
            if (key === 'Enter' || key === 'ArrowUp' || key === 'ArrowDown') {
              // The first Enter gives the result, the next one sends the form.
              event.preventDefault();
              if (calculate(sum, locale) !== null) finish(event.currentTarget);
            }
          }}
          onBlur={(event) => {
            onBlur?.(event);
            if (sum === null) return;
            // Base UI would still read the text from before the sum. It gets the same event again after the result is in.
            event.preventBaseUIHandler();
            const element = event.currentTarget;
            queueMicrotask(() => {
              finish(element);
              element.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
            });
          }}
        />
        {unit ? (
          <span id={unitId} data-slot="number-field-unit">
            {unit}
          </span>
        ) : null}
      </FieldFrame>
      {showStepper ? (
        <span data-slot="number-field-stepper">
          <BaseNumberField.Decrement data-slot="number-field-decrease" aria-label={strings.decrease}>
            <Icon name="decrease" />
          </BaseNumberField.Decrement>
          <BaseNumberField.Increment data-slot="number-field-increase" aria-label={strings.increase}>
            <Icon name="increase" />
          </BaseNumberField.Increment>
        </span>
      ) : null}
    </BaseNumberField.Root>
  );
}
```

## Appendix D. Layout for `structure.css`

Before the part "Layers". Add the words of each component (`*-label`, `*-description`, `*-title`, `fieldset-legend`,
`fieldset-error-text`) to the list there of slots that wrap.

```css
  /* ---- Choices ------------------------------------------------------------------------------------------------ */

  /* The box and its words. The label lies over the whole row, so that a click anywhere counts, also in a card. */
  [data-slot='checkbox'],
  [data-slot='radio-option'],
  [data-slot='switch'] {
    position: relative;
    display: inline-grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    max-inline-size: 100%;
  }

  :is([data-slot='checkbox'], [data-slot='radio-option']):has(> [data-slot$='-icon']) {
    grid-template-columns: auto auto minmax(0, 1fr);
  }

  :is([data-slot='checkbox-label'], [data-slot='radio-option-label'], [data-slot='switch-label'])::after {
    position: absolute;
    inset: 0;
    content: '';
  }

  /* Above the label, or a pointer could not reach them. */
  :is([data-slot='checkbox-box'], [data-slot='radio-dot'], [data-slot='switch-track']) {
    position: relative;
    z-index: 1;
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--ui-icon-md);
    block-size: var(--ui-icon-md);
  }

  :is([data-slot='checkbox-description'], [data-slot='radio-option-description'], [data-slot='switch-description']) {
    grid-column: -2 / -1;
  }

  :is([data-slot='checkbox-description'], [data-slot='radio-option-description'], [data-slot='switch-description'])
    :is(a, button) {
    position: relative;
    z-index: 1;
  }

  /* The mark stays in the page, so that a design can let it come and go. */
  [data-slot='checkbox-mark'] {
    display: inline-flex;

    &[data-unchecked]:not([data-indeterminate]) {
      visibility: hidden;
    }
  }

  [data-slot='radio-mark'][data-unchecked] {
    visibility: hidden;
  }

  [data-slot='checkbox-group'],
  [data-slot='radio-group'] {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    min-inline-size: 0;

    &[data-orientation='horizontal'] {
      flex-flow: row wrap;
    }

    &[data-orientation='horizontal'][data-appearance='card'] > * {
      flex: 1 1 0;
    }
  }

  [data-slot='toggle'],
  [data-slot='toggle-group'],
  [data-slot='segment'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
  }

  /* The thumb is under the words. It is where `use-thumb.ts` measured the checked segment. */
  [data-slot='segmented-control'] {
    position: relative;
    display: inline-flex;
    max-inline-size: 100%;

    &[data-full-width] {
      display: flex;

      > [data-slot='segment'] {
        flex: 1 1 0;
      }
    }
  }

  [data-slot='segment'] {
    position: relative;
    z-index: 1;
    flex: 0 1 auto;
    min-inline-size: 0;
  }

  [data-slot='segment-label'] {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  [data-slot='segmented-control-thumb'] {
    position: absolute;
    inset-inline-start: var(--ui-thumb-start, 0);
    inline-size: var(--ui-thumb-size, 0);
  }

  /* ---- Numbers and long text ---------------------------------------------------------------------------------- */

  [data-slot='field-frame'][data-kind='area'] {
    flex-direction: column;
    align-items: stretch;
  }

  /* `content-box`, so that a number of lines is that many lines. */
  [data-slot='text-area-input'] {
    box-sizing: content-box;
    inline-size: auto;
    overflow-y: auto;
    resize: none;
    field-sizing: content;

    &[data-fixed] {
      resize: vertical;
      field-sizing: fixed;
    }
  }

  [data-slot='text-area-count'] {
    align-self: flex-end;
  }

  [data-slot='number-field'] {
    position: relative;
    display: inline-flex;
    align-items: center;
    inline-size: 100%;
    min-inline-size: 0;
  }

  [data-slot='number-field-input'] {
    flex: 1;
    min-inline-size: 0;
  }

  [data-slot='number-field-stepper'],
  [data-slot='number-field-decrease'],
  [data-slot='number-field-increase'],
  [data-slot='number-field-unit'],
  [data-slot='number-field-scrub'] {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
  }

  [data-slot='number-field-scrub'] {
    cursor: ew-resize;
    touch-action: none;
    user-select: none;
  }

  [data-slot='slider'] {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    inline-size: 100%;

    &[data-orientation='vertical'] {
      grid-template: minmax(0, 1fr) / auto auto;
      inline-size: max-content;
      block-size: 100%;
    }
  }

  [data-slot='slider-control'] {
    display: flex;
    align-items: center;
    min-inline-size: var(--ui-target-size);
    min-block-size: var(--ui-target-size);
    touch-action: none;
    user-select: none;

    &[data-orientation='vertical'] {
      justify-content: center;
      block-size: 100%;
    }
  }

  [data-slot='slider-thumb'] {
    inline-size: var(--ui-icon-md);
    block-size: var(--ui-icon-md);
  }

  [data-slot='slider-track'] {
    inline-size: 100%;

    &[data-orientation='vertical'] {
      inline-size: auto;
      block-size: 100%;
    }
  }

  [data-slot='slider-marks'] {
    position: relative;
  }

  [data-slot='slider-mark'] {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    inline-size: 0;
    white-space: nowrap;
  }

  /* ---- Groups ------------------------------------------------------------------------------------------------- */

  [data-slot='fieldset'],
  [data-slot='fieldset-body'] {
    min-inline-size: 0;
  }

  [data-slot='fieldset'] {
    border: 0;
  }

  [data-slot='fieldset-body'] {
    display: flex;
    flex-direction: column;
  }

  /* As many columns as fit. A design chooses the space between them. */
  [data-slot='form-section'][data-layout='columns'] > [data-slot='form-section-body'] {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    align-items: start;
  }

  /* Label and switch on one line: the control is as small as it is, and the label takes the rest. */
  [data-slot='field'][data-orientation='vertical']:is([data-control='checkbox'], [data-control='switch']) {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;

    > [data-slot='field-control'] {
      grid-area: 1 / 1;
    }

    > [data-slot='field-label'] {
      grid-area: 1 / 2;
    }

    > :is([data-slot='field-description'], [data-slot='field-error']) {
      grid-column: 2;
    }
  }

  [data-slot='field'][data-orientation='vertical'][data-control='switch'] {
    grid-template-columns: minmax(0, 1fr) auto;

    > [data-slot='field-control'] {
      grid-area: 1 / 2;
    }

    > [data-slot='field-label'] {
      grid-area: 1 / 1;
    }

    > :is([data-slot='field-description'], [data-slot='field-error']) {
      grid-column: 1;
    }
  }

  /* ---- Rows and one-task pages --------------------------------------------------------------------------------- */

  [data-slot='item-row'] {
    position: relative;
    display: flex;
    align-items: center;
    min-inline-size: 0;
  }

  [data-slot='item-media'],
  [data-slot='item-meta'],
  [data-slot='item-actions'] {
    display: flex;
    flex: none;
    align-items: center;
  }

  [data-slot='item-content'] {
    flex: 1;
    min-inline-size: 0;
  }

  /* The link lies over the row. What people can press beside it stands above. */
  [data-slot='item-link']::after {
    position: absolute;
    inset: 0;
    content: '';
  }

  [data-slot='item-row'] > :is([data-slot='item-media'], [data-slot='item-actions']) {
    position: relative;
    z-index: 1;
  }

  [data-slot='focus-shell'] {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: safe center;
    min-block-size: 100dvh;
  }

  [data-contained] > [data-slot='focus-shell'] {
    overflow: auto;
    block-size: 100%;
    min-block-size: 0;
  }

  [data-slot='focus-shell-panel'] {
    display: flex;
    flex-direction: column;
    max-inline-size: 100%;
  }
```

## Appendix E. A form with everything

This passed in Chromium and WebKit, in three designs.

```tsx
const items = [
  { value: 'mail', label: 'Mail' },
  { value: 'text', label: 'Text message' },
  { value: 'post', label: 'Post', disabled: true },
] as const;

test('form values, reset, names', async () => {
  const onFormSubmit = vi.fn();
  const screen = await renderIn(
    design,
    <Form onFormSubmit={(v) => onFormSubmit(v)}>
      <Field label="Terms" name="terms">
        <Checkbox defaultChecked />
      </Field>
      <Field label="Ways" name="ways">
        <CheckboxGroup items={items} selectAll defaultValue={['mail']} />
      </Field>
      <Field label="Way" name="way">
        <RadioGroup items={items} defaultValue="mail" />
      </Field>
      <Field label="Night" name="night">
        <Switch />
      </Field>
      <Field label="View" name="view">
        <SegmentedControl items={items} />
      </Field>
      <Field label="Note" name="note">
        <TextArea defaultValue="a" showCount maxLength={20} />
      </Field>
      <Field label="Speed" name="speed">
        <NumberField defaultValue={18} min={0} max={40} unit="knots" />
      </Field>
      <Field label="Load" name="load">
        <Slider defaultValue={30} />
      </Field>
      <Button type="submit">Send</Button>
      <button type="reset">Undo</button>
    </Form>,
  );
  const send = screen.getByRole('button', { name: 'Send' });
  await screen.getByRole('checkbox', { name: 'Terms' }).click();
  await screen.getByRole('switch', { name: 'Night' }).click();
  await screen.getByText('Text message').first().click();
  await screen.getByRole('radiogroup', { name: 'Way' }).getByText('Text message').click();
  await screen.getByRole('radiogroup', { name: 'View' }).getByRole('radio', { name: 'Text message' }).click();
  await userEvent.fill(screen.getByRole('textbox', { name: 'Speed' }), '20');
  await userEvent.fill(screen.getByRole('textbox', { name: 'Note' }), 'bb');
  screen.getByRole('slider', { name: 'Load' }).element().focus();
  await userEvent.keyboard('{ArrowRight}');
  await send.click();
  await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
  const changed = onFormSubmit.mock.calls[0]![0];
  await screen.getByRole('button', { name: 'Undo' }).click();
  await settle();
  await send.click();
  await expect.poll(() => onFormSubmit.mock.calls.length).toBe(2);
  expect({ changed, reset: onFormSubmit.mock.calls[1]![0] }).toEqual({
    changed: {
      terms: false,
      ways: ['mail', 'text'],
      way: 'text',
      night: true,
      view: 'text',
      note: 'bb',
      speed: 20,
      load: 31,
    },
    reset: { terms: true, ways: ['mail'], way: 'mail', night: false, view: 'mail', note: 'a', speed: 18, load: 30 },
  });
});
```
