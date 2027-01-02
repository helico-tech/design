import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { FieldContext } from '../field/field-context';
import { Icon } from '../icons/icon';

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
  children: (group: FieldGroup) => React.ReactNode;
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
        return (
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
            {children({
              labelledBy,
              describedBy,
              invalid: invalid === true || invalid === 'true',
              onFocus: () => tell('focus'),
              onBlur: () => tell('blur'),
            })}
          </>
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

/**
 * What is wrong, below the control. After a submit the `Field` says the same at the place of its errors, and then this one
 * is only there for people who hear the page.
 */
export function FieldMessage({
  id,
  text,
  obstacle,
}: {
  id: string;
  text: string;
  obstacle: string;
}): React.ReactElement {
  const field = React.useContext(FieldContext);
  const draw = (isSaidAlready: boolean): React.ReactElement => (
    <div id={id} data-slot="date-field-message" data-visually-hidden={isSaidAlready ? '' : undefined}>
      <Icon name="danger" />
      <span>{text}</span>
    </div>
  );
  return (
    <div aria-live="polite">
      {text === '' ? null : field ? (
        <BaseField.Validity>{({ error }) => draw(error !== '' && error === obstacle)}</BaseField.Validity>
      ) : (
        draw(false)
      )}
    </div>
  );
}
