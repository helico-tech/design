'use client';

import { Input as BaseInput } from '@base-ui/react/input';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { isForInputMethod } from '../core/keys';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';

export interface TextFieldProps
  extends
    Omit<
      React.ComponentProps<typeof BaseInput>,
      'className' | 'prefix' | 'render' | 'size' | 'style' | 'type' | keyof FieldFrameOptions
    >,
    FieldFrameOptions {
  /** `search` has a magnifier and a clear button, and takes the search shape of the design. */
  type?: 'email' | 'password' | 'search' | 'tel' | 'text' | 'url';
  /** An icon or a few characters inside the field, such as a unit or a protocol. */
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** A button that empties the field. On by default for `search`. */
  clearable?: boolean;
}

/** React keeps its own copy of the value, so it only notices a change that goes through the native setter. */
function emptyInput(input: HTMLInputElement): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, '');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus();
}

/**
 * One line of text. Put it in a `Field`, which gives it a name; on its own it needs `aria-label`.
 */
export function TextField({
  type = 'text',
  size,
  appearance,
  prefix,
  suffix,
  clearable = type === 'search',
  invalid,
  className,
  style,
  disabled,
  readOnly,
  required,
  value,
  defaultValue,
  onValueChange,
  onKeyDown,
  ref,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  ...props
}: TextFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const describedBy = useDescribedBy(ownDescribedBy);
  const [input, setInput] = React.useState<HTMLElement | null>(null);
  const [typed, setTyped] = React.useState(String(defaultValue ?? ''));
  const filled = String(value ?? typed) !== '';
  const blocked = useDisabled(disabled || field?.disabled);
  const showClear = clearable && filled && !blocked && !readOnly;
  useFormReset(input, () => setTyped(String(defaultValue ?? '')));

  const clear = (): void => {
    if (input instanceof HTMLInputElement) emptyInput(input);
  };

  return (
    <FieldFrame
      kind={type === 'search' ? 'search' : 'text'}
      input={input}
      size={size}
      appearance={appearance}
      invalid={invalid}
      disabled={disabled}
      readOnly={readOnly}
      className={className}
      style={style}
      data-look={look}
    >
      {type === 'search' || prefix ? (
        <span data-slot="text-field-prefix">{prefix ?? <Icon name="search" />}</span>
      ) : null}
      <BaseInput
        {...props}
        ref={(element) => {
          setInput(element);
          if (typeof ref === 'function') return ref(element);
          if (ref) ref.current = element;
        }}
        type={type}
        data-slot="text-field-input"
        disabled={blocked}
        readOnly={readOnly}
        required={required ?? field?.required}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next, details) => {
          setTyped(next);
          onValueChange?.(next, details);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (isForInputMethod(event)) return;
          if (event.key !== 'Escape' || event.defaultPrevented || type !== 'search' || !showClear) return;
          // The first Escape empties the search, a second one closes the dialog around it.
          event.preventDefault();
          event.stopPropagation();
          clear();
        }}
      />
      {showClear ? (
        <button type="button" data-slot="text-field-clear" aria-label={strings.clear} tabIndex={-1} onClick={clear}>
          <Icon name="clear" />
        </button>
      ) : null}
      {suffix ? <span data-slot="text-field-suffix">{suffix}</span> : null}
    </FieldFrame>
  );
}
