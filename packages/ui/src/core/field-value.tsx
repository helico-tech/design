import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';

/** What the group around the parts of a control gets from the `Field` around it. */
export interface FieldGroup {
  labelledBy: string | undefined;
  describedBy: string | undefined;
  /** After a submit, or after people left it. */
  invalid: boolean;
  onFocus: () => void;
  onBlur: () => void;
}

export interface FieldValueProps {
  /** What the form sends. */
  value: string;
  name: string | undefined;
  required: boolean;
  disabled: boolean;
  /** Keeps the form from going out, in place of the words of the browser. */
  obstacle?: string;
  /** A click on the label, or a form that misses something, wants the focus here. */
  focus: () => void;
  /** For a control that listens to the reset of its form. */
  inputRef?: React.Ref<HTMLInputElement>;
  /** Put the hidden input inside the positioned root of the control. */
  children: (group: FieldGroup, input: React.ReactNode) => React.ReactElement;
}

/**
 * The value of a control with more than one part, in an input that nobody sees. It makes that control one field for a form and
 * for `Field`, with its label, its errors and the checks of the browser.
 */
export function FieldValue({
  value,
  name,
  required,
  disabled,
  obstacle = '',
  focus,
  inputRef,
  children,
}: FieldValueProps): React.ReactElement {
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  return (
    <BaseField.Control
      ref={inputRef}
      value={value}
      name={name}
      required={required}
      disabled={disabled}
      render={({
        ref,
        onFocus,
        onBlur,
        'aria-labelledby': labelledBy,
        'aria-describedby': describedBy,
        'aria-invalid': invalid,
        ...props
      }) => {
        // Base UI reads the value from the element of the event.
        const tell = (type: 'blur' | 'focus'): void => {
          if (!input) return;
          const event = { currentTarget: input, target: input, type } as unknown as React.FocusEvent<HTMLInputElement>;
          if (type === 'focus') onFocus?.(event);
          else onBlur?.(event);
        };
        return children(
          {
            labelledBy,
            describedBy,
            invalid: invalid === true || invalid === 'true',
            onFocus: () => tell('focus'),
            onBlur: () => tell('blur'),
          },
          <>
            <input
              {...props}
              ref={(element) => {
                setInput(element);
                if (typeof ref === 'function') return ref(element);
                if (ref) ref.current = element;
              }}
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
              data-visually-hidden=""
              onFocus={focus}
            />
            <Obstacle input={input} message={obstacle} />
          </>,
        );
      }}
    />
  );
}

/** Inside the control, so that the input has the message before Base UI asks: effects of what is inside run first. */
function Obstacle({ input, message }: { input: HTMLInputElement | null; message: string }): React.ReactElement | null {
  React.useLayoutEffect(() => input?.setCustomValidity(message), [input, message]);
  return null;
}
