'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';

export interface TextAreaProps
  extends
    Omit<
      React.ComponentProps<'textarea'>,
      'children' | 'defaultValue' | 'onChange' | 'rows' | 'value' | keyof FieldFrameOptions
    >,
    FieldFrameOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Lines that are always there. */
  minRows?: number;
  /** Lines before it starts to scroll. */
  maxRows?: number;
  /** Grows with its text. `false` keeps `minRows` lines and lets people drag the corner. */
  autoGrow?: boolean;
  /** Shows how much of `maxLength` is used, or how many characters there are. */
  showCount?: boolean;
}

/** Text of more than one line. Put it in a `Field`, which gives it a name; on its own it needs `aria-label`. */
export function TextArea({
  value,
  defaultValue = '',
  onValueChange,
  minRows = 3,
  maxRows = 12,
  autoGrow = true,
  showCount = false,
  maxLength,
  size,
  appearance,
  invalid,
  disabled,
  readOnly,
  required,
  className,
  style,
  ref,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  ...props
}: TextAreaProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const [input, setInput] = React.useState<HTMLTextAreaElement | null>(null);
  const [typed, setTyped] = React.useState(defaultValue);
  const countId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, showCount && countId);
  const blocked = useDisabled(disabled || field?.disabled);
  useFormReset(input, () => setTyped(defaultValue));

  // Counted as `maxLength` counts: an emoji can be more than one.
  const count = (value ?? typed).length;
  const words = (maxLength === undefined ? strings.characterTotal : strings.characterCount)
    .replace('{count}', String(count))
    .replace('{max}', String(maxLength));
  return (
    <FieldFrame
      kind="area"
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
      <BaseField.Control
        {...(props as React.ComponentProps<typeof BaseField.Control>)}
        ref={(element: HTMLElement | null) => {
          const area = element as HTMLTextAreaElement | null;
          setInput(area);
          if (area) {
            // The browser may have a text of its own: typed before React started, or kept for the button "Back".
            setTyped(area.value);
            // Not in the HTML: a strict content policy blocks styles that come with the page of a server.
            area.style.minBlockSize = autoGrow ? `${minRows}lh` : '1lh';
            area.style.maxBlockSize = autoGrow ? `${maxRows}lh` : '';
          }
          if (typeof ref === 'function') return ref(area);
          if (ref) ref.current = area;
        }}
        render={<textarea rows={minRows} />}
        data-slot="text-area-input"
        data-fixed={autoGrow ? undefined : ''}
        disabled={blocked}
        readOnly={readOnly}
        required={required ?? field?.required}
        maxLength={maxLength}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onValueChange={(next) => {
          setTyped(next);
          onValueChange?.(next);
        }}
      />
      {showCount ? (
        <span id={countId} data-slot="text-area-count">
          <span aria-hidden="true">{maxLength === undefined ? count : `${count} / ${maxLength}`}</span>
          <span data-visually-hidden="">{words}</span>
        </span>
      ) : null}
    </FieldFrame>
  );
}
