'use client';

import { PasswordFieldPreview as BasePasswordField } from '@base-ui/react/password-field';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { Icon } from '../icons/icon';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';
import { Meter, type MeterTone } from '../meter/meter';
import type { textFieldSpec } from '../text-field/text-field.spec';

export interface PasswordStrength {
  /** From 0 to `max`, by the measure of the app. */
  value: number;
  /** 4 without it. */
  max?: number;
  /** What it means, such as "Easy to guess". Always there: a colour alone says nothing to many people. */
  label: string;
  tone?: MeterTone;
}

export interface PasswordRule {
  /** "At least 12 characters". */
  label: string;
  met: boolean;
}

export interface PasswordFieldProps
  extends
    Omit<
      React.ComponentProps<typeof BasePasswordField.Input>,
      'className' | 'prefix' | 'render' | 'size' | 'style' | 'type' | keyof FieldFrameOptions
    >,
    FieldFrameOptions {
  /**
   * `current-password` to sign in and `new-password` to choose one, so that a password manager knows what to do. Without it
   * a field with `strength` or `rules` is about a new one.
   */
  autoComplete?: string;
  /** How good a new password is. Leave it out while the field is empty. */
  strength?: PasswordStrength;
  /** What a new password must have. The list says which of them it has. It stops nothing: that is for `validate` of `Field`. */
  rules?: readonly PasswordRule[];
}

/**
 * A password, with a button that shows it. A submit hides it again. For a secret that the app gives to people use
 * `SecretField`, and for a code from a message `OtpField`.
 */
export function PasswordField({
  strength,
  rules,
  autoComplete = strength || rules ? 'new-password' : 'current-password',
  size,
  appearance,
  invalid,
  disabled,
  readOnly,
  required,
  className,
  style,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  ref,
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: PasswordFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = React.useContext(FieldContext);
  const blocked = useDisabled(disabled || field?.disabled);
  const rulesId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, rules !== undefined && rulesId);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [revealed, setRevealed] = React.useState(false);
  const [hasCapsLock, setCapsLock] = React.useState(false);
  const [said, setSaid] = React.useState('');
  const name = field?.name ?? props['aria-label'] ?? strings.password;

  // The browser puts the cursor elsewhere when the field becomes another kind of field.
  const cursor = React.useRef<Parameters<HTMLInputElement['setSelectionRange']> | null>(null);
  React.useLayoutEffect(() => {
    if (cursor.current && input && input === document.activeElement) input.setSelectionRange(...cursor.current);
    cursor.current = null;
  }, [revealed, input]);

  const readCapsLock = (event: React.KeyboardEvent): void => setCapsLock(event.getModifierState('CapsLock'));
  return (
    <div data-slot="password-field">
      <BasePasswordField.Root
        disabled={blocked}
        revealed={revealed}
        onRevealedChange={(next, { reason }) => {
          if (next === revealed) return;
          cursor.current = input && [input.selectionStart, input.selectionEnd, input.selectionDirection ?? undefined];
          setRevealed(next);
          // After a submit people hear other things.
          setSaid(reason === 'none' ? fill(next ? strings.revealed : strings.concealed, { name }) : '');
        }}
      >
        <InputGroup size={size} appearance={appearance} className={className} style={style}>
          <FieldFrame
            kind="text"
            input={input}
            invalid={invalid}
            disabled={disabled}
            readOnly={readOnly}
            data-look={look}
          >
            <BasePasswordField.Input
              {...props}
              ref={(element) => {
                setInput(element);
                if (typeof ref === 'function') return ref(element);
                if (ref) ref.current = element;
              }}
              data-slot={'text-field-input' satisfies (typeof textFieldSpec.slots)[number]}
              autoComplete={autoComplete}
              readOnly={readOnly}
              required={required ?? field?.required}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              onKeyDown={(event) => {
                readCapsLock(event);
                onKeyDown?.(event);
              }}
              onKeyUp={(event) => {
                readCapsLock(event);
                onKeyUp?.(event);
              }}
              onBlur={(event) => {
                setCapsLock(false);
                onBlur?.(event);
              }}
            />
          </FieldFrame>
          <InputGroupAddon>
            <BasePasswordField.Toggle
              data-slot="password-field-toggle"
              aria-label={fill(revealed ? strings.concealName : strings.revealName, { name })}
              // The name says what it does now. Pressed as well would say the opposite.
              aria-pressed={undefined}
            >
              <span data-slot="password-field-toggle-icon">
                <Icon name={revealed ? 'hide' : 'show'} />
              </span>
              <span data-slot="password-field-toggle-word">{revealed ? strings.conceal : strings.reveal}</span>
            </BasePasswordField.Toggle>
          </InputGroupAddon>
        </InputGroup>
      </BasePasswordField.Root>
      {hasCapsLock ? (
        <div data-slot="password-field-hint" aria-hidden="true">
          <Icon name="info" />
          <span>{strings.capsLock}</span>
        </div>
      ) : null}
      <output data-visually-hidden="">{hasCapsLock ? strings.capsLock : said}</output>
      {strength ? (
        <Meter
          size="sm"
          aria-label={strings.passwordStrength}
          value={strength.value}
          max={strength.max ?? 4}
          tone={strength.tone}
          showValue="none"
          message={strength.label}
        />
      ) : null}
      {rules ? (
        // Safari forgets that a list without bullets is a list.
        // oxlint-disable-next-line jsx-a11y/no-redundant-roles
        <ul id={rulesId} role="list" data-slot="password-field-rules">
          {rules.map(({ label, met }) => (
            <li key={label} data-slot="password-field-rule" data-complete={met ? '' : undefined}>
              <Icon name={met ? 'check' : 'statusTodo'} />
              <span>
                {label}
                <span data-visually-hidden="">, {met ? strings.ruleMet : strings.ruleNotMet}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
