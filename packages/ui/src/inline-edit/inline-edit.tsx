'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { isForInputMethod } from '../core/keys';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { TextArea } from '../text-area/text-area';
import { TextField } from '../text-field/text-field';
import type { inlineEditSpec } from './inline-edit.spec';

type Reason = string | null | undefined;

export interface InlineEditProps extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children' | 'defaultValue'> {
  /** What the text is, such as "Name of the file". Screen readers say it. */
  label: string;
  value: string;
  /**
   * Saves it. The app gives the new `value`. With a promise the field waits, and one that is refused keeps the field open with
   * the words of people in it. Give a text, now or later, to say why it was not saved.
   */
  // oxlint-disable-next-line typescript/no-invalid-void-type -- Most of them give nothing.
  onCommit: (value: string) => Promise<Reason | void> | Reason | void;
  /** People gave up with Escape. */
  onCancel?: () => void;
  /** Says what is wrong with a text, or nothing. Asked before `onCommit`. */
  validate?: (value: string) => Reason;
  /** What is selected at the start: `[0, 6]` for "report" in "report.pdf". Without it that is everything. */
  selectRange?: (value: string) => readonly [start: number, end: number];
  /** Text of more lines. Enter makes a line, and Ctrl or Command with Enter saves. */
  multiline?: boolean;
  /**
   * `press`: a press on the words. `keys`: F2, Enter or a double press, for words in a row or on a canvas where a press
   * chooses. `button`: a button beside them, for words that people also copy. F2 works everywhere.
   */
  trigger?: (typeof inlineEditSpec.axes.trigger)[number];
  /** Another look of the value, while nobody edits it. */
  children?: React.ReactNode;
  /** When there is no text. */
  placeholder?: string;
  maxLength?: number;
  /** For an app that also starts it from a menu: "Rename". */
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  size?: ControlSize;
  disabled?: boolean;
}

/**
 * Text that people change in its place: the name of a file, a title, a label on a canvas. Enter and leaving the field save,
 * Escape gives up. In a form use `TextField`: this saves by itself.
 */
export function InlineEdit({
  label,
  value,
  onCommit,
  onCancel,
  validate,
  selectRange,
  multiline = false,
  trigger = 'press',
  children,
  placeholder = label,
  maxLength,
  editing: editingProp,
  defaultEditing = false,
  onEditingChange,
  size,
  disabled: ownDisabled,
  ...props
}: InlineEditProps): React.ReactElement {
  const { strings } = useDesign();
  const controlSize = useControlSize(size);
  const disabled = useDisabled(ownDisabled);
  const [isEditing, setEditing] = useControlled(editingProp, defaultEditing, onEditingChange);
  const editing = isEditing && !disabled;
  const hintId = React.useId();
  const start = React.useRef<HTMLButtonElement>(null);

  // The editor is gone in the same render, and the focus with it. It was there when people used the keys.
  const hadFocus = React.useRef(false);
  const close = (isInside: boolean): void => {
    hadFocus.current = isInside;
    setEditing(false);
  };
  React.useLayoutEffect(() => {
    if (editing || !hadFocus.current) return;
    hadFocus.current = false;
    start.current?.focus({ preventScroll: true });
  }, [editing]);

  const words = children ?? (value === '' ? placeholder : value);
  const shared = {
    ...props,
    'data-slot': 'inline-edit',
    'data-trigger': trigger,
    'data-size': controlSize,
    'data-multiline': multiline ? '' : undefined,
  };
  if (editing) {
    return (
      // A field of its own, or a form around it would take its text and its errors.
      <BaseField.Root {...shared} data-editing="">
        <FieldContext value={null}>
          <Editor
            label={label}
            value={value}
            onCommit={onCommit}
            onCancel={onCancel}
            validate={validate}
            selectRange={selectRange}
            multiline={multiline}
            maxLength={maxLength}
            size={controlSize}
            onClose={close}
          />
        </FieldContext>
      </BaseField.Root>
    );
  }

  const onF2 = (event: React.KeyboardEvent): void => {
    if (event.key !== 'F2' || event.defaultPrevented) return;
    event.preventDefault();
    setEditing(true);
  };
  const valueProps = {
    'data-slot': 'inline-edit-value',
    'data-empty': value === '' && !children ? '' : undefined,
  };
  return (
    <div {...shared}>
      {trigger === 'button' ? (
        <>
          <span {...valueProps}>{words}</span>
          <IconButton
            ref={start}
            size={controlSize}
            label={fill(strings.editName, { name: label })}
            icon={<Icon name="edit" />}
            disabled={disabled}
            onClick={() => setEditing(true)}
            onKeyDown={onF2}
          />
        </>
      ) : (
        <>
          <button
            {...valueProps}
            ref={start}
            type="button"
            disabled={disabled}
            aria-describedby={hintId}
            // 0 is a press with the keys or from a screen reader.
            onClick={({ detail }) => (trigger === 'press' || detail === 0) && setEditing(true)}
            onDoubleClick={() => setEditing(true)}
            onKeyDown={onF2}
          >
            {words}
          </button>
          <span id={hintId} hidden>
            {fill(strings.editName, { name: label })}
          </span>
        </>
      )}
    </div>
  );
}

/** It is made again each time, so it always starts with the value of now. */
function Editor({
  label,
  value,
  onCommit,
  onCancel,
  validate,
  selectRange,
  multiline,
  maxLength,
  size,
  onClose,
}: Pick<InlineEditProps, 'label' | 'maxLength' | 'onCancel' | 'onCommit' | 'selectRange' | 'validate' | 'value'> & {
  multiline: boolean;
  size: ControlSize;
  onClose: (hadFocus: boolean) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const errorId = React.useId();
  const input = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [text, setText] = React.useState(value);
  const [isSaving, setSaving] = React.useState(false);
  /** Why it was not saved. */
  const [error, setError] = React.useState('');
  /** Not the state: leaving the field can come in the same moment as Enter. */
  const isBusy = React.useRef(false);

  const begin = React.useEffectEvent(() => {
    const element = input.current;
    element?.focus({ preventScroll: true });
    element?.setSelectionRange(...(selectRange?.(value) ?? [0, value.length]));
    element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  React.useLayoutEffect(() => begin(), []);

  /** What is saved can be done after this editor is gone. Then there may be another one, with other words in it. */
  const isGone = React.useRef(false);
  React.useLayoutEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  const close = (): void => onClose(input.current !== null && input.current === document.activeElement);
  const settle = (reason: string): void => {
    isBusy.current = false;
    setSaving(false);
    setError(reason);
  };
  const save = async (): Promise<void> => {
    if (isBusy.current) return;
    if (text === value) {
      close();
      return;
    }
    const wrong = validate?.(text);
    if (wrong) {
      setError(wrong);
      return;
    }
    isBusy.current = true;
    setError('');
    try {
      let answer = onCommit(text);
      if (answer instanceof Promise) {
        setSaving(true);
        answer = await answer;
        if (isGone.current) return;
      }
      settle(answer ?? '');
      if (!answer) close();
    } catch {
      settle(strings.saveFailed);
    }
  };

  const shared = {
    size,
    appearance: 'plain',
    'aria-label': label,
    'aria-describedby': error ? errorId : undefined,
    'aria-busy': isSaving || undefined,
    invalid: error !== '',
    readOnly: isSaving,
    maxLength,
    value: text,
    onValueChange: (next: string) => {
      setText(next);
      setError('');
    },
    onBlur: ({ currentTarget }: React.FocusEvent) => {
      // Who goes to another window comes back to go on typing.
      if (currentTarget !== document.activeElement) void save();
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (isForInputMethod(event)) return;
      if (event.key === 'Escape') {
        // Nobody can take back what is on its way. And a dialog around it stays open.
        event.preventDefault();
        event.stopPropagation();
        if (isBusy.current) return;
        onCancel?.();
        close();
      } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        // The key that started it can still be down.
        if (!event.repeat) void save();
      }
    },
  } as const;
  const spinner = isSaving ? (
    <span data-slot="inline-edit-spinner">
      <Icon name="spinner" />
    </span>
  ) : undefined;
  return (
    <>
      {multiline ? (
        <>
          <TextArea {...shared} ref={input} minRows={1} />
          {spinner}
        </>
      ) : (
        <TextField {...shared} ref={input} autoComplete="off" suffix={spinner} />
      )}
      {error ? (
        <div id={errorId} data-slot="inline-edit-error">
          <Icon name="danger" />
          <span>{error}</span>
        </div>
      ) : null}
      <output data-visually-hidden="">{isSaving ? strings.saving : error}</output>
    </>
  );
}
