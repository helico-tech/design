'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { Combobox } from '../combobox/combobox';
import type { ChoiceOption } from '../core/choice-option';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { fill } from '../core/locale';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import type { UiStrings } from '../design/strings';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuRadioGroup, MenuRadioItem } from '../menu/menu';
import { NumberField } from '../number-field/number-field';
import { Popover } from '../popover/popover';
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
  /** For `choice` with more options than an app can send. */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly ChoiceOption[]>;
  /** The words of a value in the chip. Without it the label of the option, or the value. */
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
  // The one that has no value yet. Its place is the end.
  const [draft, setDraft] = React.useState<Filter | null>(null);
  const all = draft ? [...value, draft] : value;
  const change = (index: number, next: Filter | null): void => {
    const isDraft = index === value.length;
    if (isDraft) {
      if (next && !isWholeFilter(next)) setDraft(next);
      else {
        setDraft(null);
        if (next) setValue([...value, next]);
      }
    } else setValue(value.flatMap((one, place) => (place === index ? (next ?? []) : one)));
  };
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" aria-label={strings.filterAdd} {...props} ref={ref} data-slot="filter-bar">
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
            onChange={(next) => change(index, next)}
          />
        ) : null;
      })}
      <Menu
        trigger={
          <Button size="sm" variant="ghost" icon={<Icon name="filter" />}>
            {strings.filterAdd}
          </Button>
        }
      >
        {fields.map(({ id, label, icon, kind, tests }) => (
          <MenuItem
            key={id}
            icon={icon}
            onClick={() => setDraft({ field: id, test: (tests ?? filterTests[kind])[0] ?? 'is', values: [] })}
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
  onChange,
}: {
  field: FilterField;
  filter: Filter;
  isNew: boolean;
  /** `null` takes it away. */
  onChange: (filter: Filter | null) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const chip = useFocusAfterRemoval<HTMLSpanElement>(undefined);
  const [isOpen, setOpen] = React.useState(isNew);
  const { label, icon, kind, items, format } = field;
  const tests = field.tests ?? filterTests[kind];
  const wordOf = (test: FilterTest): string => strings[words[test][filter.values.length > 1 ? 1 : 0]];
  const nameOf = (one: string): string => format?.(one) ?? items?.find(({ value }) => value === one)?.label ?? one;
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
        {label}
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
            onChange({ ...filter, test: next, values: next === 'empty' || next === 'notEmpty' ? [] : filter.values });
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
            // People went away without a value, so there is nothing to ask.
            if (!next && isNew) onChange(null);
          }}
          trigger={
            <button
              type="button"
              aria-label={`${fill(strings.filterEdit, { name: label })}: ${filter.values.map(nameOf).join(', ')}`}
              data-slot="filter-bar-value"
            >
              {filter.values.length === 0 ? '…' : filter.values.map(nameOf).join(', ')}
            </button>
          }
        >
          <ValueEditor
            field={field}
            values={filter.values}
            onDone={(values) => {
              setOpen(false);
              onChange(values.length === 0 ? null : { ...filter, values });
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
  field: { label, kind, items, loadItems, editor },
  values,
  onDone,
}: {
  field: FilterField;
  values: readonly string[];
  onDone: (values: readonly string[]) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const [draft, setDraft] = React.useState(values);
  const [first = ''] = draft;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onDone(draft.filter((one) => one !== ''));
      }}
    >
      {editor ? (
        editor({ values: draft, onValuesChange: setDraft, label })
      ) : kind === 'choice' ? (
        <Combobox
          multiple
          aria-label={label}
          {...(items ? { items } : {})}
          {...(loadItems ? { loadItems } : {})}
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
      <Button type="submit" size="sm" variant="primary">
        {strings.filterApply}
      </Button>
    </form>
  );
}
