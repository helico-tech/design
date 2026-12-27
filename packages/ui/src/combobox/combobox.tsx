'use client';

import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import * as React from 'react';
import type { ChoiceOption } from '../core/choice-option';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { foldText, searchIn } from '../core/match';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import {
  flatOptions,
  isGroup,
  OptionContent,
  type OptionGroup,
  OptionList,
  OptionStatus,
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
  /** Options that are chosen and that `items` or `loadItems` may not give, so that their label shows. */
  knownOptions?: readonly ChoiceOption<Value>[];
  /** People can also give a value of their own. Its `value` is the text that they typed. */
  creatable?: boolean;
  /** In place of "Nothing found". */
  empty?: React.ReactNode;
  /** Name in a submitted form. */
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

/** The options with the words in them, in their groups. */
function search(entries: readonly Entry<string>[], query: string): readonly Entry<string>[] {
  if (query.trim() === '') return entries;
  const find = (options: readonly ChoiceOption[]): readonly ChoiceOption[] =>
    searchIn(
      options.map((item) => ({
        item,
        texts: [item.label, item.description].filter((text) => typeof text === 'string').map(foldText),
      })),
      query,
    );
  if (!entries.some(isGroup)) return find(flatOptions(entries));
  return entries.flatMap((entry): readonly Entry<string>[] => {
    if (!isGroup(entry)) return find([entry]);
    const options = find(entry.options);
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
}

/**
 * Chooses from a list by typing: a ship out of 5,000, a person, several labels. For a list of up to about 20 that people
 * know use `Select`, and for text that may be anything `TextField`. Put it in a `Field`, or give it `aria-label`.
 */
export function Combobox<Value extends string = string>({
  items,
  loadItems,
  knownOptions,
  creatable = false,
  empty,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  size,
  appearance,
  invalid,
  disabled: ownDisabled,
  readOnly,
  required,
  className,
  style,
  'data-look': look,
  defaultOpen,
  onOpenChange,
  ref,
  ...props
}: ComboboxProps<Value>): React.ReactElement {
  const { portal, strings } = useDesign();
  const field = React.useContext(FieldContext);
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

  const loaded = useLoadedOptions<Entry<string>>(loadItems, query, open);
  const entries = React.useMemo(
    () => (loadItems ? loaded.entries : search(items ?? none, query)),
    [loadItems, loaded.entries, items, query],
  );
  const options = flatOptions(entries);
  const own = query.trim();
  const canCreate =
    creatable && own !== '' && !options.some(({ label }) => foldText(label).folded === foldText(own).folded);
  const offered = canCreate ? [...entries, { value: own, label: own }] : entries;

  // Labels of what was chosen, for when a new answer of the server has it no longer.
  const [seen, setSeen] = React.useState<Readonly<Record<string, ChoiceOption>>>({});
  const optionOf = (value: string): ChoiceOption =>
    flatOptions<ChoiceOption>(items ?? none).find((option) => option.value === value) ??
    knownOptions?.find((option) => option.value === value) ??
    seen[value] ??
    options.find((option) => option.value === value) ?? { value, label: value };
  const selected = chosen.map(optionOf);
  const choose = (next: readonly ChoiceOption[]): void => {
    setSeen((last) => ({ ...last, ...Object.fromEntries(next.map((option) => [option.value, option])) }));
    setChosen(next.map(({ value }) => value as Value));
    if (multiple) setQuery('');
  };

  return (
    <BaseCombobox.Root<ChoiceOption, boolean>
      items={flatOptions(offered)}
      filter={null}
      multiple={multiple ?? false}
      value={multiple ? selected : (selected[0] ?? null)}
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
                  <BaseCombobox.ChipRemove
                    data-slot="combobox-chip-remove"
                    aria-label={fill(strings.remove, { name: option.label })}
                  >
                    <Icon name="close" />
                  </BaseCombobox.ChipRemove>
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
            aria-invalid={invalid || undefined}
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
          anchor={() => input?.closest('[data-slot="field-frame"]') ?? null}
          align="start"
          sideOffset={4}
          collisionPadding={8}
        >
          <BaseCombobox.Popup {...layerProps('list')} data-slot="combobox-popup" data-size={controlSize}>
            <OptionStatus
              state={loaded.state}
              count={options.length + (canCreate ? 1 : 0)}
              query={query}
              empty={empty}
            />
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
                      canCreate && option.value === own && option.label === own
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
