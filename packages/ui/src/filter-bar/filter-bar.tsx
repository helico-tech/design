'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { Combobox } from '../combobox/combobox';
import type { ChoiceOption } from '../core/choice-option';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useControlled } from '../core/use-controlled';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import type { UiStrings } from '../design/strings';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuRadioGroup, MenuRadioItem } from '../menu/menu';
import { NumberField } from '../number-field/number-field';
import { Popover } from '../popover/popover';
import { Stack } from '../stack/stack';
import { TextField } from '../text-field/text-field';
import { type Filter, type FilterKind, type FilterTest, filterTests, isWholeFilter } from './filters';

/** What a field of the app gets, for a value that is no text, number or choice, such as a date. */
export interface FilterEditorProps {
  values: readonly string[];
  onValuesChange: (values: readonly string[]) => void;
  label: string;
}

export interface FilterField {
  id: string;
  label: string;
  icon?: React.ReactNode;
  kind: FilterKind;
  /** For `choice`. */
  items?: readonly ChoiceOption[];
  /** For `choice` with more options than an app can send. A value from an address has no label yet: say it with `format`. */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly ChoiceOption[]>;
  /** The words of a value in the chip. Without it the label of the option, the number as people write it, or the value. */
  format?: (value: string) => string;
  /** Leave it out for all that go with `kind`. */
  tests?: readonly FilterTest[];
  editor?: (props: FilterEditorProps) => React.ReactNode;
}

export interface FilterBarProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  fields: readonly FilterField[];
  value?: readonly Filter[];
  defaultValue?: readonly Filter[];
  /** Only with whole filters. While people still choose a value, the app hears nothing. */
  onValueChange?: (value: readonly Filter[]) => void;
  /** Behind the chips, such as "214 customers", and the button of a `SavedViews`. */
  end?: React.ReactNode;
}

const noFilters: readonly Filter[] = [];
const words: Record<FilterTest, readonly [one: keyof UiStrings, several: keyof UiStrings]> = {
  is: ['filterIs', 'filterAnyOf'],
  isNot: ['filterIsNot', 'filterNoneOf'],
  contains: ['filterContains', 'filterContains'],
  notContains: ['filterNotContains', 'filterNotContains'],
  more: ['filterMore', 'filterMore'],
  less: ['filterLess', 'filterLess'],
  empty: ['filterEmpty', 'filterEmpty'],
  notEmpty: ['filterNotEmpty', 'filterNotEmpty'],
};

const isSame = (one: Filter, other: Filter): boolean =>
  one.field === other.field && one.test === other.test && String(one.values) === String(other.values);

/**
 * The filters of a list as chips. Each part of a chip can be changed by itself. All of them must be true. The value is plain
 * data: `filtersToText` makes it short for the address. For values with counts beside the list use `FacetList`.
 */
export function FilterBar({
  fields,
  value: valueProp,
  defaultValue = noFilters,
  onValueChange,
  end,
  ref,
  ...props
}: FilterBarProps): React.ReactElement {
  const { strings } = useDesign();
  const [value, setValue] = useControlled(valueProp, defaultValue, onValueChange);
  // The one that has no value yet. It stands in the place of the filter that it comes from, or at the end.
  const [draft, setDraft] = React.useState<{ filter: Filter; from: Filter | null } | null>(null);
  const from = draft?.from;
  // -1 when there is none, or when the app took away the one that it comes from.
  const draftAt = draft ? (from ? value.findIndex((one) => isSame(one, from)) : value.length) : -1;
  const all = draft && draftAt !== -1 ? value.toSpliced(draftAt, from ? 1 : 0, draft.filter) : value;
  // The names of values that a server gave, for the chip after the list is closed.
  const [labels] = React.useState(() => new Map<string, string>());
  const [root, setRoot] = useOwnElement(ref);
  const add = React.useRef<HTMLButtonElement>(null);
  /** The place of a chip that goes away from its own popover, or 0 for all. The focus was in what goes away. */
  const lost = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const index = lost.current;
    lost.current = null;
    if (index === null || !root) return;
    queueMicrotask(() => {
      if ((document.activeElement ?? document.body) !== document.body) return;
      const next = root.querySelectorAll('[data-slot="filter-bar-chip"]')[index]?.querySelector('button');
      (next ?? add.current)?.focus();
    });
  });
  const change = (index: number, next: Filter | null): void => {
    if (next === null) lost.current = index;
    const isDraft = index === draftAt;
    if (next && !isWholeFilter(next)) {
      setDraft({ filter: next, from: isDraft ? draft!.from : value[index]! });
      return;
    }
    if (isDraft) setDraft(null);
    if (index < value.length) setValue(value.flatMap((one, place) => (place === index ? (next ?? []) : one)));
    else if (next) setValue([...value, next]);
  };
  /** People went away without a value. So there is nothing to ask, and what they changed is as it was. */
  const leave = (index: number): void => {
    lost.current = index;
    setDraft(null);
  };
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" aria-label={strings.filterAdd} {...props} ref={setRoot} data-slot="filter-bar">
      {all.map((filter, index) => {
        const field = fields.find(({ id }) => id === filter.field);
        // An address can name a field that the app does not have any more.
        return field ? (
          <Chip
            // Two filters can be about the same field.
            // oxlint-disable-next-line react/no-array-index-key
            key={`${filter.field}-${index}`}
            field={field}
            filter={filter}
            isNew={index === value.length}
            isDraft={index === draftAt}
            labels={labels}
            onChange={(next) => change(index, next)}
            onLeave={() => leave(index)}
          />
        ) : null;
      })}
      <Menu
        trigger={
          <Button ref={add} size="sm" variant="ghost" icon={<Icon name="filter" />}>
            {strings.filterAdd}
          </Button>
        }
      >
        {fields.map(({ id, label, icon, kind, tests }) => (
          <MenuItem
            key={id}
            icon={icon}
            onClick={() =>
              setDraft({ filter: { field: id, test: (tests ?? filterTests[kind])[0] ?? 'is', values: [] }, from: null })
            }
          >
            {label}
          </MenuItem>
        ))}
      </Menu>
      {value.length > 0 ? (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            lost.current = 0;
            setDraft(null);
            setValue(noFilters);
          }}
        >
          {strings.filterClear}
        </Button>
      ) : null}
      {hasContent(end) ? <div data-slot="filter-bar-end">{end}</div> : null}
    </div>
  );
}

function Chip({
  field,
  filter,
  isNew,
  isDraft,
  labels,
  onChange,
  onLeave,
}: {
  field: FilterField;
  filter: Filter;
  isNew: boolean;
  /** The app does not know it yet, because it has no value. */
  isDraft: boolean;
  labels: Map<string, string>;
  /** `null` takes it away. */
  onChange: (filter: Filter | null) => void;
  onLeave: () => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const chip = useFocusAfterRemoval<HTMLSpanElement>(undefined);
  const [isOpen, setOpen] = React.useState(isNew);
  /** Whether the press that closes the popover is on this chip: then people want to change another part of it. */
  const isPressed = React.useRef(false);
  const isDraftOpen = isDraft && isOpen;
  React.useEffect(() => {
    if (!isDraftOpen) return;
    isPressed.current = false;
    const press = ({ target }: PointerEvent): void => {
      isPressed.current = target instanceof Node && Boolean(chip.current?.contains(target));
    };
    window.addEventListener('pointerdown', press, true);
    return () => window.removeEventListener('pointerdown', press, true);
  }, [isDraftOpen, chip]);
  const { label, icon, kind, items, format } = field;
  const tests = field.tests ?? filterTests[kind];
  const wordOf = (test: FilterTest): string => strings[words[test][filter.values.length > 1 ? 1 : 0]];
  const nameOf = (one: string): string => {
    if (format) return format(one);
    const known = items?.find(({ value }) => value === one)?.label ?? labels.get(`${field.id} ${one}`);
    if (known !== undefined || kind !== 'number' || Number.isNaN(Number(one))) return known ?? one;
    return numberFormatter(locale, { maximumFractionDigits: 20 }).format(Number(one));
  };
  const valueWords = filter.values.length === 0 ? strings.filterNoValue : filter.values.map(nameOf).join(', ');
  const hasValue = filter.test !== 'empty' && filter.test !== 'notEmpty';
  const isInvalid = !isWholeFilter(filter) && !isOpen;
  return (
    <span
      ref={chip}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
      role="group"
      aria-label={label}
      data-slot="filter-bar-chip"
      data-open={isOpen ? '' : undefined}
      data-invalid={isInvalid ? '' : undefined}
    >
      <span data-slot="filter-bar-field">
        {icon}
        <span>{label}</span>
      </span>
      <Menu
        trigger={
          <button type="button" data-slot="filter-bar-test">
            {wordOf(filter.test)}
          </button>
        }
      >
        <MenuRadioGroup
          value={filter.test}
          onValueChange={(test) => {
            const next = test as FilterTest;
            const changed = {
              ...filter,
              test: next,
              values: next === 'empty' || next === 'notEmpty' ? [] : filter.values,
            };
            onChange(changed);
            // The app hears of it when it has a value.
            if (!isDraft && !isWholeFilter(changed)) setOpen(true);
          }}
        >
          {tests.map((test) => (
            <MenuRadioItem key={test} value={test}>
              {wordOf(test)}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </Menu>
      {hasValue ? (
        <Popover
          aria-label={fill(strings.filterEdit, { name: label })}
          size="sm"
          align="start"
          open={isOpen}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next && isDraft && !isPressed.current) onLeave();
          }}
          trigger={
            <button
              type="button"
              aria-label={`${fill(strings.filterEdit, { name: label })}: ${valueWords}`}
              data-slot="filter-bar-value"
            >
              {valueWords}
            </button>
          }
        >
          <ValueEditor
            field={field}
            values={filter.values}
            labels={labels}
            nameOf={nameOf}
            onDone={(values) => {
              setOpen(false);
              if (values.length > 0) onChange({ ...filter, values });
              else if (isDraft) onLeave();
              else onChange(null);
            }}
          />
        </Popover>
      ) : null}
      <button
        type="button"
        aria-label={fill(strings.remove, { name: label })}
        data-slot="filter-bar-remove"
        onClick={() => onChange(null)}
      >
        <Icon name="close" />
      </button>
    </span>
  );
}

/** The list asks again only when people are done, not for each letter. */
function ValueEditor({
  field: { id, label, kind, items, loadItems, editor },
  values,
  labels,
  nameOf,
  onDone,
}: {
  field: FilterField;
  values: readonly string[];
  labels: Map<string, string>;
  nameOf: (value: string) => string;
  onDone: (values: readonly string[]) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const [draft, setDraft] = React.useState(values);
  const [first = ''] = draft;
  const load =
    loadItems &&
    (async (query: string, signal: AbortSignal): Promise<readonly ChoiceOption[]> => {
      const found = await loadItems(query, signal);
      for (const option of found) labels.set(`${id} ${option.value}`, option.label);
      return found;
    });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDone(draft.filter((one) => one.trim() !== ''));
      }}
    >
      <Stack gap="md">
        {editor ? (
          editor({ values: draft, onValuesChange: setDraft, label })
        ) : kind === 'choice' ? (
          <Combobox
            multiple
            aria-label={label}
            {...(items ? { items } : {})}
            // The names of what is chosen: the server only gives what fits the words.
            {...(load
              ? { loadItems: load, knownOptions: values.map((value) => ({ value, label: nameOf(value) })) }
              : {})}
            value={draft}
            onValueChange={setDraft}
          />
        ) : kind === 'number' ? (
          <NumberField
            aria-label={label}
            value={first === '' ? null : Number(first)}
            onValueChange={(next) => setDraft(next === null ? [] : [String(next)])}
          />
        ) : (
          <TextField aria-label={label} value={first} onValueChange={(next) => setDraft([next])} />
        )}
        <Stack direction="row" justify="end">
          <Button type="submit" size="sm" variant="primary">
            {strings.filterApply}
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}
