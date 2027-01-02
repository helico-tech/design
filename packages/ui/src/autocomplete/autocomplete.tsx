'use client';

import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import * as React from 'react';
import type { comboboxSpec } from '../combobox/combobox.spec';
import type { ChoiceOption } from '../core/choice-option';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import {
  firstOf,
  flatOptions,
  lineOf,
  OptionContent,
  type OptionGroup,
  OptionList,
  OptionStatus,
  searchOptions,
  useLoadedOptions,
  useOpenNews,
} from '../option-list/option-list';

type Entry = ChoiceOption | OptionGroup;

export interface AutocompleteProps
  extends
    Omit<
      React.ComponentProps<'input'>,
      | 'children'
      | 'className'
      | 'defaultValue'
      | 'list'
      | 'name'
      | 'onChange'
      | 'onSelect'
      | 'size'
      | 'style'
      | 'type'
      | 'value'
    >,
    FieldFrameOptions {
  /** Suggestions, or groups of them. A press writes the `label` in the field. */
  items?: readonly Entry[];
  /**
   * Asks for suggestions for the words in the field. It is asked when people stop typing, and `signal` ends when the answer
   * is no longer wanted. The old ones stay until the new ones are there.
   */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly Entry[]>;
  /**
   * Which source `loadItems` asks, when that can change: the id of a customer, for example. With another one the old
   * suggestions go away and it asks again. Another function alone does nothing.
   */
  source?: string;
  /** The text in the field, which may be anything. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** People took a suggestion. For example to fill in the postcode that goes with a street. */
  onSelect?: (option: ChoiceOption) => void;
  /**
   * `list` shows what has the words in it. `both` also writes the suggestion in the field that the arrow keys are on.
   * `inline` does that too, and always shows all of them.
   */
  mode?: 'both' | 'inline' | 'list';
  /** No more suggestions than this. */
  limit?: number;
  /** For the keys on a phone. */
  type?: 'email' | 'search' | 'tel' | 'text' | 'url';
  /** Name in a submitted form. */
  name?: string;
  defaultOpen?: boolean;
  /** People see the list come or go. There is none as long as there are no suggestions. */
  onOpenChange?: (open: boolean) => void;
}

const none: readonly never[] = [];

/**
 * Text that may be anything, with suggestions while people type: a street, a search, the name of a ship. They never have to
 * take one. For a value out of a list use `Combobox`. Put it in a `Field`, or give it `aria-label`.
 */
export function Autocomplete({
  items,
  loadItems,
  source,
  value: valueProp,
  defaultValue,
  onValueChange,
  onSelect,
  mode = 'list',
  limit = Infinity,
  type = 'text',
  name,
  form,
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
  defaultOpen = false,
  onOpenChange,
  onBlur,
  onKeyDown,
  ref,
  ...props
}: AutocompleteProps): React.ReactElement {
  const { portal } = useDesign();
  const field = React.useContext(FieldContext);
  const describedBy = useDescribedBy(ownDescribedBy);
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [value, setValue, reset] = useFormValue(valueProp, defaultValue, '', onValueChange);
  /** People want suggestions. There is only something to open when there are any. */
  const [wanted, setWanted] = React.useState(defaultOpen);
  useFormReset(input, () => {
    reset();
    setWanted(false);
  });

  /** In `both` and `inline` the field shows the suggestion that the arrow keys are on, while `value` still has the words. */
  const written = React.useRef<ChoiceOption>(undefined);
  /** Who leaves the field with a suggestion in it, took it. Base UI would put the words back without a sound. */
  const keepWritten = (): void => {
    const option = written.current;
    written.current = undefined;
    if (!option) return;
    setValue(option.label);
    onSelect?.(option);
  };

  const loaded = useLoadedOptions<Entry>(loadItems, value, wanted, source);
  const entries = React.useMemo(() => {
    const all = loadItems ? loaded.entries : (items ?? none);
    return firstOf(loadItems || mode === 'inline' ? all : searchOptions(all, value), limit);
  }, [loadItems, loaded.entries, items, mode, value, limit]);
  const options = React.useMemo(() => flatOptions(entries), [entries]);
  const open = wanted && options.length > 0;
  useOpenNews(open, onOpenChange);
  const isLoading = wanted && loaded.state === 'loading';

  return (
    <BaseAutocomplete.Root<ChoiceOption>
      items={options}
      filter={null}
      mode={mode}
      itemToStringValue={({ label }) => label}
      value={value}
      onValueChange={(next) => setValue(next)}
      name={name}
      form={form}
      disabled={disabled}
      readOnly={readOnly}
      required={required ?? field?.required}
      open={open}
      onItemHighlighted={(option, { reason }) => {
        written.current = mode !== 'list' && !readOnly && reason === 'keyboard' ? option : undefined;
      }}
      onOpenChange={(next, { reason }) => {
        if (!next && (reason === 'outside-press' || reason === 'focus-out')) keepWritten();
        setWanted(next);
      }}
    >
      <FieldFrame
        kind={type === 'search' ? 'search' : 'text'}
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
        <BaseAutocomplete.Input
          {...props}
          ref={(element) => {
            setInput(element);
            if (typeof ref === 'function') return ref(element);
            if (ref) ref.current = element;
          }}
          type={type}
          data-slot="autocomplete-input"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onBlur={(event) => {
            onBlur?.(event);
            keepWritten();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            // Base UI empties a closed field with Escape. That key closes things, and nobody expects to lose words with it.
            if (event.key === 'Escape' && !open) event.preventBaseUIHandler();
            // Base UI puts the cursor there, and an input for an address of mail does not let it. The browser can.
            const isEdge = event.key === 'Home' || event.key === 'End';
            if (isEdge && event.currentTarget.selectionStart === null) event.preventBaseUIHandler();
          }}
        />
        {isLoading ? (
          <span data-slot="autocomplete-spinner">
            <Icon name="spinner" />
          </span>
        ) : null}
      </FieldFrame>
      <BaseAutocomplete.Portal container={portal}>
        <BaseAutocomplete.Positioner
          data-slot="combobox-positioner"
          anchor={() => lineOf(input)}
          align="start"
          sideOffset={4}
          collisionPadding={8}
        >
          <BaseAutocomplete.Popup
            {...layerProps('list')}
            data-slot={'combobox-popup' satisfies (typeof comboboxSpec.slots)[number]}
            data-size={controlSize}
          >
            {/* Only heard: how many there are. That the old ones are still there shows in the field. */}
            <OptionStatus state="ready" count={options.length} query={value} />
            <OptionList entries={entries} about={value}>
              {(option, place) => (
                <BaseAutocomplete.Item
                  key={option.value}
                  {...place}
                  data-slot="option"
                  value={option}
                  disabled={option.disabled}
                  onClick={() => {
                    // It is taken now, and not again when people leave the field.
                    written.current = undefined;
                    onSelect?.(option);
                  }}
                >
                  <OptionContent option={option} query={mode === 'inline' ? '' : value} />
                </BaseAutocomplete.Item>
              )}
            </OptionList>
          </BaseAutocomplete.Popup>
        </BaseAutocomplete.Positioner>
      </BaseAutocomplete.Portal>
    </BaseAutocomplete.Root>
  );
}
