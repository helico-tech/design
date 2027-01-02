'use client';

import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { flushSync } from 'react-dom';
import type { comboboxSpec } from '../combobox/combobox.spec';
import type { ChoiceOption } from '../core/choice-option';
import { useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { isForInputMethod } from '../core/keys';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import {
  flatOptions,
  lineOf,
  OptionContent,
  type OptionGroup,
  isGroup,
  OptionList,
  OptionStatus,
  searchOptions,
  useLoadedOptions,
  useOpenNews,
} from '../option-list/option-list';

type Entry = ChoiceOption | OptionGroup;

export interface TagInputProps
  extends
    Omit<
      React.ComponentProps<'input'>,
      'children' | 'className' | 'defaultValue' | 'list' | 'name' | 'onChange' | 'size' | 'style' | 'type' | 'value'
    >,
    FieldFrameOptions {
  /** All tags that people see, also the ones that `validate` calls wrong. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /**
   * Says what is wrong with a tag, or nothing. A wrong one stays, so that people see it in twenty pasted addresses, and a
   * form does not go out with it.
   */
  validate?: (tag: string) => string | null | undefined;
  /** No more tags than this. */
  maxTags?: number;
  /** Suggestions, or groups of them. The `value` becomes the tag and people see its `label`. */
  items?: readonly Entry[];
  /** Asks for suggestions for the words in the field, as in an `Autocomplete`. */
  loadItems?: (query: string, signal: AbortSignal) => Promise<readonly Entry[]>;
  /**
   * Which source `loadItems` asks, when that can change: the id of a customer, for example. With another one the old
   * suggestions go away and it asks again. Another function alone does nothing.
   */
  source?: string;
  /** Name in a submitted form. There is one entry for each tag. */
  name?: string;
  defaultOpen?: boolean;
  /** People see the list come or go. There is none as long as there are no suggestions. */
  onOpenChange?: (open: boolean) => void;
}

const none: readonly never[] = [];
const same = (text: string): string => text.normalize().toLowerCase();
const clean = (text: string): string => text.trim().replaceAll(/\s+/g, ' ');

/** The suggestions that are not in the field yet. */
const without = (entries: readonly Entry[], tags: ReadonlySet<string>): readonly Entry[] =>
  entries.flatMap((entry): readonly Entry[] => {
    if (!isGroup(entry)) return tags.has(same(entry.value)) ? [] : [entry];
    const options = entry.options.filter(({ value }) => !tags.has(same(value)));
    return options.length > 0 ? [{ ...entry, options }] : [];
  });

/**
 * Several short texts that people make up: addresses, labels, words to look for. Enter, a comma, leaving the field and
 * sending the form make a tag, and a pasted list becomes many. To choose out of a list use `Combobox` with `multiple`. Put
 * it in a `Field`, or give it `aria-label`. It has a message of its own below it, so it does not go in an `InputGroup`.
 */
export function TagInput({
  value: valueProp,
  defaultValue,
  onValueChange,
  validate,
  maxTags = Infinity,
  items,
  loadItems,
  source,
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
  defaultOpen = false,
  onOpenChange,
  onBlur,
  onKeyDown,
  onPaste,
  ref,
  ...props
}: TagInputProps): React.ReactElement {
  const { portal, strings } = useDesign();
  const locale = useLocale();
  const field = React.useContext(FieldContext);
  const messageId = React.useId();
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [hidden, setHidden] = React.useState<HTMLInputElement | null>(null);
  const highlighted = React.useRef(false);
  const [text, setText] = React.useState('');
  const [wanted, setWanted] = React.useState(defaultOpen);
  const [hasMark, setMark] = React.useState(false);
  /** Why the last text did not become a tag. */
  const [refusal, setRefusal] = React.useState('');
  const [said, setSaid] = React.useState('');
  const [tags, setTags, reset] = useFormValue<readonly string[]>(valueProp, defaultValue, none, (next) =>
    onValueChange?.([...next]),
  );
  useFormReset(input, () => {
    reset();
    setText('');
    setRefusal('');
    setMark(false);
    setWanted(false);
  });

  const loaded = useLoadedOptions<Entry>(loadItems, text, wanted, source);
  const [seen, setSeen] = React.useState<ReadonlyMap<string, string>>(new Map());
  const all = loadItems ? loaded.entries : (items ?? none);
  const known = flatOptions(all);
  const labelOf = (tag: string): string => seen.get(tag) ?? known.find(({ value }) => value === tag)?.label ?? tag;
  const chosen = new Set(tags.map(same));
  const entries = without(loadItems ? all : searchOptions(all, text), chosen);
  const options = flatOptions(entries);
  const isRequired = required ?? field?.required ?? false;
  const isFull = tags.length >= maxTags;
  const open = wanted && options.length > 0 && !isFull;
  useOpenNews(open, onOpenChange);
  // The same list as long as it says the same: for Base UI another one is a change, which takes messages away.
  const shown = JSON.stringify(tags.map((tag) => ({ value: tag, label: labelOf(tag) })));
  const selected = React.useMemo(() => JSON.parse(shown) as { value: string; label: string }[], [shown]);

  // One line for each reason, with all tags that have it.
  const wrong = new Map<string, string[]>();
  const wrongTags = new Set<string>();
  for (const { value, label } of selected) {
    const reason = validate?.(value);
    if (!reason) continue;
    wrong.set(reason, [...(wrong.get(reason) ?? []), label]);
    wrongTags.add(value);
  }
  const wrongLines = [...wrong].map(([reason, labels]) => fill(strings.tagWrong, { names: labels.join(', '), reason }));
  const lines = refusal ? [...wrongLines, refusal] : wrongLines;
  const describedBy = useDescribedBy(ownDescribedBy, lines.length > 0 && messageId);
  /** A text that could not become a tag is not in the value, so a form must not go out as if it was. */
  const obstacle = [...wrongLines, ...(text && refusal ? [refusal] : [])].join('. ');

  /** Makes tags of these texts and suggestions. What does not fit any more stays in the field as text. */
  const add = (given: readonly (ChoiceOption | string)[], rest = ''): void => {
    const next = [...tags];
    const names: string[] = [];
    const repeated: string[] = [];
    const left: string[] = [];
    const have = new Set(chosen);
    const labels = new Map(seen);
    for (const item of given) {
      const one = clean(typeof item === 'string' ? item : item.label);
      if (one === '') continue;
      // Who types the whole name of a suggestion means that one.
      const option =
        typeof item === 'string'
          ? known.find((its) => !its.disabled && [its.value, its.label].some((words) => same(words) === same(one)))
          : item;
      const tag = option?.value ?? one;
      if (have.has(same(tag))) repeated.push(one);
      else if (next.length >= maxTags) left.push(one);
      else {
        have.add(same(tag));
        next.push(tag);
        names.push(option?.label ?? tag);
        if (option) labels.set(tag, option.label);
      }
    }
    const why = [
      ...repeated.map((one) => fill(strings.tagRepeated, { text: one })),
      ...(left.length > 0 ? [fill(strings.tagLimit, { count: numberFormatter(locale).format(maxTags) })] : []),
    ].join('. ');
    const reasons = names.flatMap((label, index) => {
      const reason = validate?.(next[tags.length + index]!);
      return reason ? [fill(strings.tagWrong, { names: label, reason })] : [];
    });
    setSeen(labels);
    setTags(next);
    setText([...left, ...(rest ? [rest] : [])].join(', '));
    setRefusal(why);
    setMark(false);
    setSaid(
      [...(names.length > 0 ? [fill(strings.tagsAdded, { names: names.join(', ') })] : []), ...reasons, why]
        .filter(Boolean)
        .join('. '),
    );
  };
  /** Only texts that did not fit have a comma in the field. They are still as many as they were. */
  const addDraft = (): void => add(text.split(','));
  const addBeforeSubmit = React.useEffectEvent((event: SubmitEvent): void => {
    const sent = hidden?.form;
    if (!sent || event.target !== sent || !text.trim() || disabled || readOnly) return;
    flushSync(addDraft);
    // The browser has looked at the fields before this event, and does not know the new tags. `Form` still does that.
    const { submitter } = event;
    const isFree = submitter !== null && 'formNoValidate' in submitter && submitter.formNoValidate === true;
    if (sent.noValidate || isFree || sent.reportValidity()) return;
    event.preventDefault();
    event.stopPropagation();
  });
  React.useEffect(() => {
    if (!hidden) return;
    const { ownerDocument } = hidden;
    // Before all others, because they read what is in the form.
    const listen = (event: SubmitEvent): void => addBeforeSubmit(event);
    ownerDocument.addEventListener('submit', listen, { capture: true });
    return () => ownerDocument.removeEventListener('submit', listen, { capture: true });
  }, [hidden]);
  const remove = (gone: readonly string[]): void => {
    setTags(tags.filter((tag) => !gone.includes(tag)));
    setRefusal('');
    setMark(false);
    setSaid(fill(strings.tagRemoved, { names: gone.map(labelOf).join(', ') }));
  };

  const message = (isSaidAlready: boolean): React.ReactElement => (
    <div id={messageId} data-slot="tag-input-message" data-visually-hidden={isSaidAlready ? '' : undefined}>
      <Icon name="danger" />
      <span>{lines.join('. ')}</span>
    </div>
  );

  return (
    <div data-slot="tag-input">
      <BaseCombobox.Root<ChoiceOption, true>
        items={options}
        filter={null}
        multiple
        value={selected}
        onValueChange={(next) => {
          const values = new Set(next.map(({ value }) => value));
          const gone = tags.filter((tag) => !values.has(tag));
          if (gone.length > 0) remove(gone);
          else add(next.filter(({ value }) => !tags.includes(value)));
        }}
        isItemEqualToValue={(a, b) => a.value === b.value}
        itemToStringLabel={({ label }) => label}
        itemToStringValue={({ value }) => value}
        inputValue={text}
        onInputValueChange={(next, { reason }) => {
          if (reason !== 'input-change') return;
          setMark(false);
          const parts = next.split(',');
          if (parts.length > 1) {
            add(parts.slice(0, -1), parts.at(-1)!.trimStart());
            setWanted(false);
            return;
          }
          setText(next);
          setRefusal('');
        }}
        onItemHighlighted={(option) => {
          highlighted.current = option !== undefined;
        }}
        inputRef={setHidden}
        name={name}
        form={form}
        disabled={disabled}
        readOnly={readOnly}
        // A text that is not a tag yet becomes one when the form goes out, so nothing is missing.
        required={isRequired && text.trim() === ''}
        open={open}
        onOpenChange={(next, details) => {
          // Who takes one often takes more.
          if (!next && details.reason === 'item-press') {
            details.cancel();
            return;
          }
          setWanted(next);
        }}
      >
        <Obstacle input={hidden} message={obstacle} />
        <FieldFrame
          kind="tags"
          input={input}
          size={size}
          appearance={appearance}
          invalid={invalid || wrong.size > 0}
          disabled={ownDisabled}
          readOnly={readOnly}
          className={className}
          style={style}
          data-look={look}
        >
          <BaseCombobox.Chips
            data-slot={'combobox-chips' satisfies (typeof comboboxSpec.slots)[number]}
            data-size={controlSize}
          >
            {selected.map(({ value, label }, index) => (
              <BaseCombobox.Chip
                key={value}
                data-slot="combobox-chip"
                data-invalid={wrongTags.has(value) ? '' : undefined}
                data-marked={hasMark && index === selected.length - 1 ? '' : undefined}
              >
                <span data-slot="combobox-chip-label">{label}</span>
                {disabled || readOnly ? null : (
                  <BaseCombobox.ChipRemove
                    data-slot="combobox-chip-remove"
                    aria-label={fill(strings.remove, { name: label })}
                  >
                    <Icon name="close" />
                  </BaseCombobox.ChipRemove>
                )}
              </BaseCombobox.Chip>
            ))}
            <BaseCombobox.Input
              {...props}
              ref={(element) => {
                setInput(element);
                if (typeof ref === 'function') return ref(element);
                if (ref) ref.current = element;
              }}
              data-slot="combobox-input"
              placeholder={tags.length > 0 ? undefined : placeholder}
              aria-invalid={invalid || wrong.size > 0 || undefined}
              aria-required={isRequired || undefined}
              aria-describedby={describedBy}
              onBlur={(event) => {
                onBlur?.(event);
                setMark(false);
                // Who goes to another window comes back to go on typing.
                if (event.currentTarget !== document.activeElement && text && !readOnly) addDraft();
              }}
              onPaste={(event) => {
                onPaste?.(event);
                if (event.defaultPrevented || readOnly) return;
                const pasted = event.clipboardData.getData('text/plain').trim();
                if (!/[,;\r\n\t]/.test(pasted)) return;
                event.preventDefault();
                // The browser would put a list of lines in the field as one long word.
                const { selectionStart, selectionEnd, value } = event.currentTarget;
                const whole = value.slice(0, selectionStart ?? 0) + pasted + value.slice(selectionEnd ?? value.length);
                add(whole.split(/[,;\r\n\t]+/));
                setWanted(false);
              }}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                // Base UI looks at Backspace before that, and takes the last tag away.
                if (isForInputMethod(event)) event.preventBaseUIHandler();
                if (event.defaultPrevented || disabled || readOnly || isForInputMethod(event)) return;
                // Base UI empties a closed field with Escape, and all tags with it.
                if (event.key === 'Escape' && !open) event.preventBaseUIHandler();
                if (event.key === 'Enter' && text.trim() && !(open && highlighted.current)) {
                  event.preventDefault();
                  event.preventBaseUIHandler();
                  addDraft();
                  setWanted(false);
                }
                if (event.key === 'Backspace' && event.currentTarget.value === '') {
                  event.preventBaseUIHandler();
                  const last = tags.at(-1);
                  // Who holds the key down empties the text, and not all tags after it.
                  if (last === undefined || event.repeat) return;
                  if (hasMark) remove([last]);
                  else {
                    setMark(true);
                    setSaid(fill(strings.tagMarked, { name: labelOf(last) }));
                  }
                } else if (hasMark) setMark(false);
              }}
            />
          </BaseCombobox.Chips>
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
              <OptionStatus state="ready" count={options.length} query={text} />
              <OptionList entries={entries} about={text}>
                {(option, place) => (
                  <BaseCombobox.Item
                    key={option.value}
                    {...place}
                    data-slot="option"
                    value={option}
                    disabled={option.disabled}
                  >
                    <OptionContent option={option} query={text} />
                  </BaseCombobox.Item>
                )}
              </OptionList>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
      {lines.length === 0 ? null : field ? (
        // After a submit the `Field` says the same, at the place of its errors.
        <BaseField.Validity>{({ error }) => message(error !== '' && error === obstacle)}</BaseField.Validity>
      ) : (
        message(false)
      )}
      <output data-visually-hidden="">{said}</output>
    </div>
  );
}

/**
 * Keeps a form from going out. In the root and not beside it, so that the input knows it before Base UI asks: effects of
 * what is inside run first. The input itself comes later in the root, so it is state and not a ref.
 */
function Obstacle({ input, message }: { input: HTMLInputElement | null; message: string }): React.ReactElement | null {
  React.useLayoutEffect(() => input?.setCustomValidity(message), [input, message]);
  return null;
}
