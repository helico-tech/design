'use client';

import { Input as BaseInput } from '@base-ui/react/input';
import * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { type FieldAppearance, FieldContext } from '../field/field-context';
import { Icon } from '../icons/icon';

export interface TextFieldProps extends Omit<
  React.ComponentProps<typeof BaseInput>,
  'className' | 'prefix' | 'render' | 'size' | 'style' | 'type'
> {
  /** `search` has a magnifier and a clear button, and takes the search shape of the design. */
  type?: 'email' | 'password' | 'search' | 'tel' | 'text' | 'url';
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /** Leave it out to follow the `Field`. */
  appearance?: FieldAppearance;
  /** An icon or a few characters inside the field, such as a unit or a protocol. */
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** A button that empties the field. On by default for `search`. */
  clearable?: boolean;
  /** Marks it as wrong without a `Field` around it. */
  invalid?: boolean;
  /** For the frame around the input. All other props go to the input itself. */
  className?: string;
  style?: React.CSSProperties;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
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
  ...props
}: TextFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const controlSize = useControlSize(size);
  const [input, setInput] = React.useState<HTMLElement | null>(null);
  const [typed, setTyped] = React.useState(String(defaultValue ?? ''));
  const filled = String(value ?? typed) !== '';
  const blocked = Boolean(disabled || field?.disabled);
  const showClear = clearable && filled && !blocked && !readOnly;
  useFormReset(input, () => setTyped(String(defaultValue ?? '')));

  const clear = (): void => {
    if (input instanceof HTMLInputElement) emptyInput(input);
  };

  return (
    <div
      className={className}
      style={style}
      data-slot="text-field"
      data-kind={type === 'search' ? 'search' : 'text'}
      data-appearance={appearance ?? field?.appearance ?? 'form'}
      data-size={controlSize}
      data-disabled={blocked ? '' : undefined}
      data-readonly={readOnly ? '' : undefined}
      data-invalid={invalid ? '' : undefined}
      data-look={look}
      onPointerDown={(event) => {
        // React also brings presses in a dialog that was opened from `suffix`. They are not in this frame.
        if (!(event.target instanceof Element && event.currentTarget.contains(event.target))) return;
        // The frame belongs to the field: a press next to the text must not take the focus away from it.
        if (event.target.closest('input, button, a')) return;
        event.preventDefault();
        input?.focus();
      }}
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
        disabled={disabled}
        readOnly={readOnly}
        required={required ?? field?.required}
        aria-invalid={invalid || undefined}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next, details) => {
          setTyped(next);
          onValueChange?.(next, details);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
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
    </div>
  );
}
