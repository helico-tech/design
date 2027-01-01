'use client';

import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { isForInputMethod } from '../core/keys';
import { fill } from '../core/locale';
import { foldText } from '../core/match';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import {
  firstOnes,
  flatOptions,
  lineOf,
  OptionContent,
  type OptionGroup,
  OptionList,
  OptionStatus,
  searchOptions,
  textsOf,
  useLoadedOptions,
} from '../option-list/option-list';

type Entry<Value extends string> = ChoiceOption<Value> | OptionGroup<ChoiceOption<Value>>;

interface ComboboxCommonProps<Value extends string>
  extends
    Omit<
      React.ComponentProps<'input'>,
      'children' | 'className' | 'defaultValue' | 'name' | 'onChange' | 'size' | 'style' | 'type' | 'value' | 'list'
    >,
    FieldFrameOptions {
  /** Options, or groups of options. The component looks for the words in the labels, and in descriptions that are text. */
  items?: readonly Entry<Value>[];
  /**
   * For more options than an app can send: asks for the ones that fit the words. It is asked when people stop typing, and
   * `signal` ends when the answer is no longer wanted. The old options stay until the new ones are there.
   */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly Entry<Value>[]>;
  /**
   * Which source `loadItems` asks, when that can change: the id of a customer, for example. With another one the old
   * options go away and it asks again. Another function alone does nothing.
   */
  source?: string;
  /** Options that are chosen and that `items` or `loadItems` may not give, so that their label shows. */
  knownOptions?: readonly ChoiceOption<Value>[];
  /** People can also give a value of their own. Its `value` is the text that they typed. */
  creatable?: boolean;
  /** In place of "Nothing found". */
  empty?: React.ReactNode;
  /** Name in a submitted form. With several values there is one entry for each. */
  name?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface ComboboxOneProps<Value extends string = string> extends ComboboxCommonProps<Value> {
  multiple?: false;
  value?: Value | null;
  defaultValue?: Value | null;
  onValueChange?: (value: Value | null) => void;
}

export interface ComboboxSeveralProps<Value extends string = string> extends ComboboxCommonProps<Value> {
  /** People choose several, and each is a small tag in the field. */
  multiple: true;
  value?: readonly Value[];
  defaultValue?: readonly Value[];
  onValueChange?: (value: Value[]) => void;
}

export type ComboboxProps<Value extends string = string> = ComboboxOneProps<Value> | ComboboxSeveralProps<Value>;

const none: readonly never[] = [];
const listOf = <Value extends string>(
  value: Value | readonly Value[] | null | undefined,
): readonly Value[] | undefined =>
  value === undefined ? undefined : value === null ? none : typeof value === 'string' ? [value] : value;

/**
 * Chooses from a list by typing: a ship out of 5,000, a person, several labels. For a list of up to about 20 that people
 * know use `Select`, and for text that may be anything `TextField`. Put it in a `Field`, or give it `aria-label`.
 */
export function Combobox<Value extends string = string>({
  items,
  loadItems,
  source,
  knownOptions,
  creatable = false,
  empty,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  form,
  placeholder,
  size,
  appearance,
  invalid,
  disabled: ownDisabled,
  readOnly,
  required,
  className,
  style,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  defaultOpen,
  onOpenChange,
  onKeyDown,
  ref,
  ...props
}: ComboboxProps<Value>): React.ReactElement {
  const { portal, strings } = useDesign();
  const field = React.useContext(FieldContext);
  const describedBy = useDescribedBy(ownDescribedBy);
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [open, setOpen] = React.useState(defaultOpen ?? false);
  // What people typed. The text in the field is another thing: after a choice it is the label, and nobody searches for it.
  const [query, setQuery] = React.useState('');

  const [chosen, setChosen, reset] = useFormValue<readonly Value[]>(
    listOf(valueProp),
    listOf(defaultValue),
    none,
    (next) => {
      if (multiple) onValueChange?.([...next]);
      else onValueChange?.(next[0] ?? null);
    },
  );
  useFormReset(input, () => {
    reset();
    setQuery('');
  });

  const loaded = useLoadedOptions<Entry<string>>(loadItems, query, open, source);
  const isLoading = loaded.state === 'loading';
  // What was chosen when the list opened. Not what is chosen now: a row would jump away from under the pointer.
  const [chosenBefore, setChosenBefore] = React.useState(chosen);
  const entries = React.useMemo(() => {
    const found = loadItems ? loaded.entries : searchOptions(items ?? none, query);
    return query === '' ? firstOnes(found, ({ value }) => (chosenBefore as readonly string[]).includes(value)) : found;
  }, [loadItems, loaded.entries, items, query, chosenBefore]);
  const own = query.trim();
  // Labels of what was chosen, for when a new answer of the server has it no longer.
  const [seen, setSeen] = React.useState<Readonly<Record<string, ChoiceOption>>>({});
  const byValue = React.useMemo(
    () =>
      new Map<string, ChoiceOption>(flatOptions<ChoiceOption>(items ?? none).map((option) => [option.value, option])),
    [items],
  );
  const selected = React.useMemo(() => {
    const loadedOptions = flatOptions(loaded.entries);
    return chosen.map(
      (value) =>
        byValue.get(value) ??
        knownOptions?.find((option) => option.value === value) ??
        seen[value] ??
        loadedOptions.find((option) => option.value === value) ?? { value, label: value },
    );
  }, [chosen, byValue, knownOptions, seen, loaded.entries]);
  // Not before the server has said that it does not have it.
  const canCreate =
    creatable &&
    own !== '' &&
    !isLoading &&
    !flatOptions(entries).some((option) => textsOf(option)[0]?.folded === foldText(own).folded);
  // One that they already gave would go away with the same press that adds one. It only shows that it is there.
  const given =
    canCreate && multiple ? selected.find(({ label }) => foldText(label).folded === foldText(own).folded) : undefined;
  const { value: givenValue, label: givenLabel } = given ?? {};
  const offered = React.useMemo(() => {
    if (givenValue !== undefined && givenLabel !== undefined)
      return [...entries, { value: givenValue, label: givenLabel, disabled: true }];
    return canCreate ? [...entries, { value: own, label: own }] : entries;
  }, [canCreate, entries, own, givenValue, givenLabel]);
  // The same list as long as nothing changed. With a new one Base UI writes the label of the choice in the field again.
  const options = React.useMemo(() => flatOptions(offered), [offered]);

  // The same object as long as it says the same, also when the app makes its options again each time that it draws. With a
  // new one Base UI writes the label over what people are typing.
  const { value: oneValue, label: oneLabel } = selected[0] ?? {};
  const one = React.useMemo(
    () => (oneValue === undefined || oneLabel === undefined ? null : { value: oneValue, label: oneLabel }),
    [oneValue, oneLabel],
  );
  const choose = (next: readonly ChoiceOption[]): void => {
    setSeen((last) => ({ ...last, ...Object.fromEntries(next.map((option) => [option.value, option])) }));
    setChosen(next.map(({ value }) => value as Value));
    if (multiple) setQuery('');
  };

  return (
    <BaseCombobox.Root<ChoiceOption, boolean>
      items={options}
      filter={null}
      multiple={multiple ?? false}
      value={multiple ? selected : one}
      onValueChange={(next: ChoiceOption | ChoiceOption[] | null) =>
        choose(Array.isArray(next) ? next : next ? [next] : none)
      }
      isItemEqualToValue={(a, b) => a.value === b.value}
      itemToStringLabel={({ label }) => label}
      itemToStringValue={({ value }) => value}
      // With several values the text is only what people look for, and it goes after a choice while the list stays open.
      inputValue={multiple ? query : undefined}
      onInputValueChange={(text, { reason }) => setQuery(reason === 'input-change' ? text : '')}
      autoHighlight
      name={name}
      form={form}
      disabled={disabled}
      readOnly={readOnly}
      required={required ?? field?.required}
      open={open}
      onOpenChange={(next, details) => {
        // Who chooses several goes on choosing.
        if (multiple && !next && details.reason === 'item-press') {
          details.cancel();
          return;
        }
        if (next) setChosenBefore(chosen);
        setOpen(next);
        onOpenChange?.(next);
      }}
    >
      <FieldFrame
        kind={multiple ? 'tags' : 'text'}
        input={input}
        size={size}
        appearance={appearance}
        invalid={invalid}
        disabled={ownDisabled}
        readOnly={readOnly}
        className={className}
        style={style}
        data-look={look}
      >
        <BaseCombobox.Chips data-slot="combobox-chips" data-size={controlSize}>
          {multiple
            ? selected.map((option) => (
                <BaseCombobox.Chip key={option.value} data-slot="combobox-chip">
                  <span data-slot="combobox-chip-label">{option.label}</span>
                  {disabled || readOnly ? null : (
                    <BaseCombobox.ChipRemove
                      data-slot="combobox-chip-remove"
                      aria-label={fill(strings.remove, { name: option.label })}
                    >
                      <Icon name="close" />
                    </BaseCombobox.ChipRemove>
                  )}
                </BaseCombobox.Chip>
              ))
            : null}
          <BaseCombobox.Input
            {...props}
            ref={(element) => {
              setInput(element);
              if (typeof ref === 'function') return ref(element);
              if (ref) ref.current = element;
            }}
            data-slot="combobox-input"
            // Beside tags there is no room for it, and nobody asks any more what to choose.
            placeholder={multiple && selected.length > 0 ? undefined : placeholder}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              // Base UI looks at Backspace before that, and takes away what was chosen last.
              if (isForInputMethod(event)) event.preventBaseUIHandler();
              // Base UI empties a closed field with Escape, and all tags with it. That key closes things, and nobody
              // expects to lose something with it.
              if (event.key === 'Escape' && !open) event.preventBaseUIHandler();
              // The options are still those of the last question, so nobody means the first one. Or there is none, and a
              // form would go out with another value than the words that people see.
              const chooses = event.key === 'Enter' || (event.key === ' ' && event.currentTarget.value === '');
              if (chooses && open && (isLoading || options.every((option) => option.disabled))) {
                event.preventDefault();
                event.preventBaseUIHandler();
              }
            }}
          />
        </BaseCombobox.Chips>
        {!multiple && selected.length > 0 && !disabled && !readOnly && !(required ?? field?.required) ? (
          <BaseCombobox.Clear data-slot="combobox-clear" aria-label={strings.clear}>
            <Icon name="clear" />
          </BaseCombobox.Clear>
        ) : null}
        <BaseCombobox.Trigger
          data-slot="combobox-trigger"
          aria-label={open ? strings.hideOptions : strings.showOptions}
        >
          <Icon name="selectArrow" />
        </BaseCombobox.Trigger>
      </FieldFrame>
      <BaseCombobox.Portal container={portal}>
        <BaseCombobox.Positioner
          data-slot="combobox-positioner"
          anchor={() => lineOf(input)}
          align="start"
          sideOffset={4}
          collisionPadding={8}
        >
          <BaseCombobox.Popup {...layerProps('list')} data-slot="combobox-popup" data-size={controlSize}>
            <OptionStatus state={loaded.state} count={options.length} query={query} empty={empty} />
            <OptionList entries={offered} about={query}>
              {(option, place) => (
                <BaseCombobox.Item
                  key={option.value}
                  {...place}
                  data-slot="option"
                  value={option}
                  disabled={option.disabled}
                >
                  <OptionContent
                    selectable
                    option={
                      canCreate && !given && option.value === own && option.label === own
                        ? { label: fill(strings.createOption, { text: own }) }
                        : option
                    }
                    query={query}
                  />
                </BaseCombobox.Item>
              )}
            </OptionList>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}
