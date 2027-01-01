'use client';

import { DirectionProvider } from '@base-ui/react/direction-provider';
import { OTPField as BaseOtpField } from '@base-ui/react/otp-field';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame } from '../field-frame/field-frame';

export interface OtpFieldProps extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'dir' | 'onChange' | 'ref'
> {
  /** How many characters the code has. */
  length?: number;
  /** `letters` also takes digits, and makes every letter a capital. */
  kind?: 'digits' | 'letters';
  /** How many boxes stand together, as on the message: `[3, 3]`. Only for the eye. */
  groups?: readonly number[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Once for each code that is complete, also when people correct one character of it. */
  onComplete?: (value: string) => void;
  /** Shows dots, for a code that somebody behind them may not see. */
  mask?: boolean;
  /** Name in a submitted form. In a `Field` with a `name` it is not needed. */
  name?: string;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Forces a look for screenshots: `hover` or `focus`. */
  'data-look'?: string;
  /** The first box. */
  ref?: React.Ref<HTMLInputElement>;
}

/** Which boxes stand together: the place of the first one of each group, but not of the first group. */
function startsOf(groups: readonly number[] = []): ReadonlySet<number> {
  const starts = new Set<number>();
  let place = 0;
  for (const size of groups) {
    if (place > 0) starts.add(place);
    place += size;
  }
  return starts;
}

/**
 * A code from a message or an app, with a box for each character. Tab stops at it once, and a paste fills all of it. Put it
 * in a `Field`, or give it `aria-label`. A screen reader hears one group with that name, and in it a text field for each
 * character. For a password or a PIN that people choose use `PasswordField`.
 */
export function OtpField({
  length = 6,
  kind = 'digits',
  groups,
  value: valueProp,
  defaultValue,
  onValueChange,
  onComplete,
  mask,
  name,
  size,
  invalid,
  disabled: ownDisabled,
  readOnly,
  required,
  'data-look': look,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  ref,
  ...props
}: OtpFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const field = React.useContext(FieldContext);
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const controlSize = useControlSize(size);
  const labelId = React.useId();
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  const [value, setValue, reset] = useFormValue(valueProp, defaultValue, '', onValueChange);
  useFormReset(root, reset);

  // After the render, so that a form that the app sends then has the code. What the app fills in is not news to it.
  const typed = React.useRef<string | null>(null);
  const change = (next: string): void => {
    typed.current = next;
    setValue(next);
  };
  const tell = React.useEffectEvent((code: string) => onComplete?.(code));
  React.useEffect(() => {
    const isNew = typed.current === value;
    typed.current = null;
    if (isNew && value.length === length) tell(value);
  }, [value, length]);

  /** A whole code is a new one, in whatever box the cursor was. Base UI would put it from that box on. */
  const pasteAll = (event: React.ClipboardEvent<HTMLInputElement>): void => {
    const signs = kind === 'digits' ? /[^0-9]/g : /[^a-z0-9]/gi;
    const code = event.clipboardData.getData('text/plain').replaceAll(signs, '').toUpperCase().slice(0, length);
    if (disabled || readOnly || code.length < length) return;
    event.preventDefault();
    flushSync(() => change(code));
    [...(root?.querySelectorAll('input') ?? [])].at(-1)?.focus();
  };

  const starts = startsOf(groups);
  const write = numberFormatter(locale);
  const named = labelledBy ?? (label === undefined ? undefined : labelId);
  return (
    // A code is read from left to right, also on a page that is not.
    <DirectionProvider direction="ltr">
      <BaseOtpField.Root
        {...props}
        ref={setRoot}
        length={length}
        validationType={kind === 'digits' ? 'numeric' : 'alphanumeric'}
        normalizeValue={kind === 'digits' ? undefined : (text) => text.toUpperCase()}
        value={value}
        onValueChange={change}
        mask={mask}
        // For the hidden input, which takes no more than `length` characters. Only the first box asks for a code.
        autoComplete="off"
        name={name}
        disabled={disabled}
        readOnly={readOnly}
        required={required ?? field?.required}
        aria-labelledby={named}
        dir="ltr"
        data-slot="otp-field"
        data-size={controlSize}
      >
        {Array.from({ length }, (_, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- A box is its place.
          <React.Fragment key={index}>
            {starts.has(index) ? <span data-slot="otp-field-separator" aria-hidden="true" /> : null}
            <FieldFrame
              kind="code"
              input={null}
              size={controlSize}
              appearance="form"
              invalid={invalid}
              disabled={disabled}
              readOnly={readOnly}
              data-look={look}
            >
              <BaseOtpField.Input
                ref={index === 0 ? ref : undefined}
                data-slot="otp-field-input"
                autoCapitalize={kind === 'digits' ? undefined : 'characters'}
                // Some phones and password managers fill in the code as it is in the message, with a space in the middle.
                {...(index === 0
                  ? { autoComplete: 'one-time-code', maxLength: 2 * length, 'aria-labelledby': named }
                  : {})}
                {...(index > 0
                  ? {
                      'aria-label': fill(strings.codePlace, {
                        place: write.format(index + 1),
                        count: write.format(length),
                      }),
                    }
                  : {})}
                onPaste={pasteAll}
                // Base UI says it only when the app does, and not when the code is missing.
                render={(inputProps, { valid }) => (
                  <input {...inputProps} aria-invalid={invalid || valid === false || undefined} />
                )}
              />
            </FieldFrame>
          </React.Fragment>
        ))}
      </BaseOtpField.Root>
      {label === undefined ? null : (
        <span id={labelId} hidden>
          {label}
        </span>
      )}
    </DirectionProvider>
  );
}
