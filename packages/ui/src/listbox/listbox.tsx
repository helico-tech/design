'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- The list of the browser shows no icons, groups or descriptions. */

import { Field as BaseField } from '@base-ui/react/field';
import { Select as BaseSelect } from '@base-ui/react/select';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { useDisabled } from '../core/disabled-context';
import { hasId, only } from '../core/id-set';
import { isForInputMethod } from '../core/keys';
import { isPressOn } from '../core/pressed-line';
import { useChoice } from '../core/use-choice';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useLineFocus } from '../core/use-line-focus';
import { useOwnElement } from '../core/use-own-element';
import { useVirtualLines } from '../core/use-virtual-lines';
import { useDesign } from '../design/provider';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { FieldContext, useFieldControl } from '../field/field-context';
import {
  flatOptions,
  isGroup,
  OptionContent,
  type OptionGroup,
  OptionStatus,
  searchOptions,
} from '../option-list/option-list';
import { TextField } from '../text-field/text-field';
import type { listboxSpec } from './listbox.spec';

interface ListboxCommonProps<Value extends string> extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> {
  /** Options, or groups of options. */
  items: readonly (ChoiceOption<Value> | OptionGroup<ChoiceOption<Value>>)[];
  /** `plain` is for a popup, a panel or a card that has an edge of its own. */
  frame?: (typeof listboxSpec.axes.frame)[number];
  /** Shows a field above it that makes the list shorter. What is chosen stays chosen when it is out of view. */
  searchable?: boolean;
  /** Below the list, and always in sight: a `Button`, or how many are chosen. */
  footer?: React.ReactNode;
  /** In place of "Nothing found". */
  empty?: React.ReactNode;
  /** It takes the height of its place. Without it, it is as high as its options, up to about ten of them. */
  fill?: boolean;
  /** Name in a submitted form. With several values there is one entry for each. */
  name?: string;
  disabled?: boolean;
  /** People can read and copy it, and not change it. */
  readOnly?: boolean;
  required?: boolean;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
}

export interface ListboxOneProps<Value extends string = string> extends ListboxCommonProps<Value> {
  multiple?: false;
  value?: Value | null;
  defaultValue?: Value | null;
  /**
   * The arrow keys choose too, as in a group of radio buttons. It is `null` only after a reset of the form, when
   * `defaultValue` is `null`.
   */
  onValueChange?: (value: Value | null) => void;
}

export interface ListboxSeveralProps<Value extends string = string> extends ListboxCommonProps<Value> {
  /**
   * `true`: a press puts an option in or takes it out. `modifier`: a press chooses only that one, and people add others with
   * Shift, Ctrl and Command, as in a list of files. With a finger every press adds.
   */
  multiple: 'modifier' | true;
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  /** The values in the order of the list. */
  onValueChange?: (value: Value[]) => void;
}

export type ListboxProps<Value extends string = string> = ListboxOneProps<Value> | ListboxSeveralProps<Value>;

interface OptionLine {
  option: ChoiceOption;
  /** The name of its group. */
  group: string | undefined;
  isFirst: boolean;
}

const none: readonly never[] = [];
const listOf = <Value extends string>(
  value: Value | readonly Value[] | null | undefined,
): readonly Value[] | undefined =>
  value === undefined ? undefined : value === null ? none : typeof value === 'string' ? [value] : value;

const linesOf = (entries: readonly (ChoiceOption | OptionGroup)[]): readonly OptionLine[] =>
  entries.flatMap((entry): readonly OptionLine[] =>
    isGroup(entry)
      ? entry.options.map((option, place) => ({ option, group: entry.label, isFirst: place === 0 }))
      : [{ option: entry, group: undefined, isFirst: false }],
  );

/**
 * A list that is always open, to choose one or several out of it: a time zone beside a map, the columns of a report. To
 * save room use `Select` or `Combobox`, for two to five choices `RadioGroup` or `CheckboxGroup`, and for records that people
 * open `List`. Put it in a `Field`, or give it `aria-label`.
 */
export function Listbox<Value extends string = string>({
  items,
  multiple = false,
  value: valueProp,
  defaultValue,
  onValueChange,
  frame = 'box',
  searchable = false,
  footer,
  empty,
  fill = false,
  name,
  disabled: ownDisabled,
  readOnly = false,
  required,
  invalid = false,
  id: ownId,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...props
}: ListboxProps<Value>): React.ReactElement {
  const { direction, strings } = useDesign();
  const field = useFieldControl('group', multiple ? strings.chooseAtLeastOne : undefined);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const isRequired = required ?? field?.required ?? false;
  const [root, setRoot] = useOwnElement(ref);
  const [list, setList] = React.useState<HTMLElement | null>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState('');
  const [hasFocus, setFocus] = React.useState(false);

  const all = React.useMemo(() => flatOptions<ChoiceOption>(items), [items]);
  const [value, setValue, reset] = useFormValue<readonly Value[]>(
    listOf(valueProp),
    listOf(defaultValue),
    none,
    (next) => {
      if (multiple) (onValueChange as ListboxSeveralProps<Value>['onValueChange'])?.([...next]);
      else (onValueChange as ListboxOneProps<Value>['onValueChange'])?.(next[0] ?? null);
    },
  );
  useFormReset(root, () => {
    reset();
    setQuery('');
  });

  const lines = React.useMemo(() => linesOf(searchOptions(items, query)), [items, query]);
  const groupsId = React.useId();
  const groups = [...new Set(items.flatMap((entry) => (isGroup(entry) ? [entry.label] : [])))];
  const keyAt = React.useCallback((index: number): string => lines[index]?.option.value ?? '', [lines]);
  const keys = React.useMemo(() => lines.flatMap(({ option }) => (option.disabled ? [] : [option.value])), [lines]);
  const chosen = React.useMemo(() => only(...value), [value]);
  const choice = useChoice(
    chosen,
    ({ ids }) => {
      // Also what the app chose and the list does not have: nobody took that away.
      const known = all.filter((option) => ids.has(option.value)).map((option) => option.value as Value);
      const others = value.filter((one) => ids.has(one) && !known.includes(one));
      setValue([...known, ...others]);
    },
    keys,
    multiple ? 'multiple' : 'single',
  );
  // The same list as long as the same options are in it: for Base UI another one is a change, which takes messages away.
  const sent = JSON.stringify(value);
  const several = React.useMemo(() => JSON.parse(sent) as Value[], [sent]);
  const canChoose = !disabled && !readOnly;
  const firstChosen = lines.findIndex(({ option }) => hasId(chosen, option.value));

  const { place, moveTo, register, handlers } = useLineFocus({
    count: lines.length,
    keyAt,
    direction,
    scroller: list,
    startsAt: firstChosen === -1 ? undefined : firstChosen,
    textAt: (index) => lines[index]?.option.label,
    onKey: (event, { index }) => {
      const option = lines[index]?.option;
      const { key } = event;
      if (multiple && (event.ctrlKey || event.metaKey) && key.toLowerCase() === 'a') {
        if (canChoose && choice.share !== 'all') choice.chooseShown();
        return true;
      }
      if (searchable && key === 'ArrowUp' && index === 0 && !event.shiftKey) {
        search.current?.focus();
        return true;
      }
      if (key !== ' ') return false;
      if (canChoose && option && !option.disabled)
        choice.choose(option.value, multiple ? (event.shiftKey ? 'range' : 'toggle') : 'replace');
      return true;
    },
    onMove: (index, { extend }) => {
      const option = lines[index]?.option;
      if (!canChoose || !option || option.disabled) return;
      const before = keyAt(place.index);
      if (multiple && extend) choice.choose(option.value, 'range', before);
      else if (multiple === true) choice.startAt(option.value);
      else choice.choose(option.value, 'replace');
    },
  });

  const row = useResolvedTokens(['row'])?.row ?? 32;
  const { parts, measure, isVirtual } = useVirtualLines({
    count: lines.length,
    keyAt,
    scroller: list,
    estimate: row,
    keep: [place.index],
  });
  useChosenInView(list, place.index === firstChosen && !hasFocus && query === '');

  const drawLine = (index: number): React.ReactElement | null => {
    const line = lines[index];
    if (!line) return null;
    const isActive = place.index === index;
    return (
      <Line
        key={line.option.value}
        line={line}
        index={index}
        count={lines.length}
        query={query}
        isActive={isActive}
        isHighlighted={isActive && hasFocus}
        isChosen={hasId(chosen, line.option.value)}
        groupId={line.group === undefined ? undefined : `${groupsId}-${groups.indexOf(line.group)}`}
        disabled={disabled}
        register={register}
        measure={measure}
        onPress={(event) => {
          const { value: key, disabled: isOff } = line.option;
          const before = keyAt(place.index);
          moveTo(index);
          if (!canChoose || isOff) return;
          const adds = event.ctrlKey || event.metaKey || (event.nativeEvent as PointerEvent).pointerType === 'touch';
          if (multiple && event.shiftKey) choice.choose(key, 'range', before);
          else choice.choose(key, multiple === true || (multiple && adds) ? 'toggle' : 'replace');
        }}
      />
    );
  };

  return (
    // The form part of a `Select`, without its button and its popup: it gives the values to a form and asks for one that must
    // be there. Base UI has nothing of this for a list.
    <BaseSelect.Root<Value, boolean>
      open={false}
      multiple={multiple !== false}
      value={multiple ? several : (value[0] ?? null)}
      name={name}
      disabled={disabled}
      readOnly={readOnly}
      required={isRequired}
    >
      <div
        {...props}
        ref={setRoot}
        data-slot="listbox"
        data-frame={frame}
        data-fill={fill ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-readonly={readOnly ? '' : undefined}
        data-invalid={invalid ? '' : undefined}
      >
        {searchable ? (
          // A field of its own, or it would take the name of the list and give its words to the form.
          <BaseField.Root data-slot="listbox-search" disabled={disabled}>
            <FieldContext value={null}>
              <TextField
                ref={search}
                type="search"
                aria-label={strings.search}
                value={query}
                onValueChange={setQuery}
                onKeyDown={(event) => {
                  if (isForInputMethod(event) || (event.key !== 'ArrowDown' && event.key !== 'Enter')) return;
                  // It is no field of the form, so Enter does not send it.
                  event.preventDefault();
                  if (lines.length > 0) moveTo(place.index);
                }}
              />
            </FieldContext>
          </BaseField.Root>
        ) : null}
        {searchable || lines.length === 0 ? (
          <OptionStatus state="ready" count={lines.length} query={query} empty={empty} />
        ) : null}
        <BaseSelect.Trigger
          nativeButton={false}
          ref={setList}
          id={ownId}
          // Only what a field gives it. All the rest is about a button that opens.
          render={({
            ref: triggerRef,
            id,
            onFocus,
            onBlur,
            'aria-labelledby': fieldLabel,
            'aria-describedby': fieldDescription,
            'aria-invalid': fieldInvalid,
          }) => (
            // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- One of its options has the focus.
            <div
              ref={triggerRef}
              id={id}
              role="listbox"
              aria-label={label}
              aria-labelledby={label ? undefined : (labelledBy ?? fieldLabel)}
              aria-describedby={[describedBy, fieldDescription].filter(Boolean).join(' ') || undefined}
              aria-multiselectable={multiple !== false || undefined}
              aria-required={isRequired || undefined}
              aria-readonly={readOnly || undefined}
              aria-disabled={disabled || undefined}
              aria-invalid={invalid || fieldInvalid}
              // A form that misses something puts the focus here, and an option gets it.
              tabIndex={-1}
              data-slot="option-list"
              onKeyDown={disabled ? undefined : handlers.onKeyDown}
              onFocus={(event) => {
                onFocus?.(event);
                if (event.target === event.currentTarget) {
                  if (lines.length > 0) moveTo(place.index);
                  return;
                }
                handlers.onFocus?.(event);
                setFocus(true);
              }}
              onBlur={(event) => {
                handlers.onBlur?.(event);
                if (event.currentTarget.contains(event.relatedTarget)) return;
                setFocus(false);
                onBlur?.(event);
              }}
            >
              {parts.map((part) =>
                part.kind === 'space' ? (
                  <div key={part.id} role="presentation" aria-hidden="true">
                    <div data-slot="listbox-space" style={{ height: part.size }} />
                  </div>
                ) : (
                  <div key={part.id} role={isVirtual ? 'presentation' : 'none'}>
                    {part.indexes.map(drawLine)}
                  </div>
                ),
              )}
            </div>
          )}
        />
        {groups.map((group, index) => (
          <span key={group} id={`${groupsId}-${index}`} hidden>
            {group}
          </span>
        ))}
        {footer ? <div data-slot="listbox-footer">{footer}</div> : null}
      </div>
    </BaseSelect.Root>
  );
}

/** How far the chosen option is out of sight, from the middle of the list. 0 when all of it is in sight. */
function wayToChosen(list: HTMLElement): number {
  const option = list.querySelector('[data-slot="option"][aria-selected="true"]');
  if (!option) return 0;
  const box = list.getBoundingClientRect();
  const own = option.getBoundingClientRect();
  return own.top >= box.top && own.bottom <= box.bottom ? 0 : own.top - box.top - (box.height - own.height) / 2;
}

/**
 * Brings the chosen option in sight without a scroll of the page, and keeps it there while the real heights of the lines
 * above it come in. Until people scroll themselves.
 */
function useChosenInView(list: HTMLElement | null, wanted: boolean): void {
  const wasTouched = React.useRef(false);
  React.useEffect(() => {
    if (!list) return;
    const touch = (): void => {
      wasTouched.current = true;
    };
    // A screen reader scrolls without any of the other events. What this does itself leaves the option in sight.
    const scroll = (): void => {
      if (wayToChosen(list) !== 0) touch();
    };
    const events = ['pointerdown', 'touchstart', 'wheel'];
    for (const event of events) list.addEventListener(event, touch, { passive: true });
    // Before the list draws its new lines, and goes back to the option.
    list.addEventListener('scroll', scroll, { passive: true, capture: true });
    return () => {
      for (const event of events) list.removeEventListener(event, touch);
      list.removeEventListener('scroll', scroll, { capture: true });
    };
  }, [list]);
  React.useLayoutEffect(() => {
    if (!wanted || wasTouched.current || !list) return;
    const top = wayToChosen(list);
    if (top !== 0) list.scrollBy({ top, behavior: 'instant' });
  });
}

function Line({
  line: { option, group, isFirst },
  index,
  count,
  query,
  isActive,
  isHighlighted,
  isChosen,
  groupId,
  disabled,
  register,
  measure,
  onPress,
}: {
  line: OptionLine;
  groupId: string | undefined;
  index: number;
  count: number;
  query: string;
  isActive: boolean;
  isHighlighted: boolean;
  isChosen: boolean;
  disabled: boolean;
  register: (key: string, element: HTMLElement | null) => void;
  measure: (element: HTMLElement | null) => void;
  onPress: (event: React.MouseEvent) => void;
}): React.ReactElement {
  const line = React.useRef<HTMLDivElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const { value } = option;
  React.useLayoutEffect(() => {
    register(value, row.current);
    measure(line.current);
    return () => register(value, null);
  }, [value, register, measure]);
  const isOff = disabled || option.disabled;
  return (
    <div
      ref={line}
      role="presentation"
      data-slot="listbox-line"
      data-index={index}
      data-divided={isFirst && index > 0 ? '' : undefined}
    >
      {isFirst ? (
        <div data-slot="option-group-label" aria-hidden="true">
          {group}
        </div>
      ) : null}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- `useLineFocus` hears the keys of all options. */}
      <div
        ref={row}
        role="option"
        tabIndex={disabled ? undefined : isActive ? 0 : -1}
        aria-selected={isChosen}
        aria-disabled={isOff || undefined}
        // Not an element around the group: with thousands of options only a part of it is in the page.
        aria-describedby={groupId}
        aria-posinset={index + 1}
        aria-setsize={count}
        data-slot="option"
        data-selected={isChosen ? '' : undefined}
        data-highlighted={isHighlighted ? '' : undefined}
        data-disabled={isOff ? '' : undefined}
        // A press with Shift would also mark the text between two options.
        onMouseDown={(event) => event.shiftKey && event.preventDefault()}
        onClick={(event) => !disabled && isPressOn(event.currentTarget, event) && onPress(event)}
      >
        <OptionContent option={option} query={query} selected={isChosen} />
      </div>
    </div>
  );
}
