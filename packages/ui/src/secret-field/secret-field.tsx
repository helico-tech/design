'use client';

import { Input as BaseInput } from '@base-ui/react/input';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { CopyButton } from '../copy-button/copy-button';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';
import type { textFieldSpec } from '../text-field/text-field.spec';

export interface SecretFieldProps
  extends
    Omit<
      React.ComponentProps<'input'>,
      | 'children'
      | 'defaultValue'
      | 'name'
      | 'onChange'
      | 'onCopy'
      | 'required'
      | 'size'
      | 'type'
      | 'value'
      | keyof FieldFrameOptions
    >,
    Omit<FieldFrameOptions, 'invalid' | 'readOnly'> {
  /**
   * The secret, or a function that gets it when people ask to see or copy it. With a function the browser does not have it
   * before that, and nobody finds it in the code of the page. Keep the function the same as long as the secret is: another
   * one is another secret, and the field hides what it showed (`useCallback`).
   */
  value: string | (() => Promise<string> | string);
  /** A button that copies it, also while it is hidden. */
  copyable?: boolean;
  /** After it was copied. */
  onCopy?: () => void;
  /**
   * Adds a button that makes a new secret. The app asks first if the old one stops working. With a promise the field waits
   * for it. After that the app gives the new one in `value`, and it is hidden.
   */
  onRotate?: () => Promise<void> | void;
}

/** Always as many, or people would know how long the secret is. */
const dots = '•'.repeat(12);

/**
 * A token or key that the app gives to people: hidden until they ask. They can copy it without showing it. It sends nothing
 * with a form, also when the `Field` around it has a `name`. To let people type a password use `PasswordField`.
 */
export function SecretField({
  value,
  copyable = true,
  onCopy,
  onRotate,
  size,
  appearance,
  disabled,
  className,
  style,
  'data-look': look,
  'aria-describedby': ownDescribedBy,
  ref,
  ...props
}: SecretFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('text', undefined, false);
  const blocked = useDisabled(disabled || field?.disabled);
  const hiddenId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, hiddenId);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  /** The secret while people see it, and `null` when it is hidden. */
  const [shown, setShown] = React.useState<string | null>(null);
  const isShown = shown !== null;
  const [busy, setBusy] = React.useState<'renew' | 'show' | null>(null);
  const [error, setError] = React.useState('');
  const [said, setSaid] = React.useState('');
  const name = field?.name ?? props['aria-label'] ?? strings.secret;

  // People asked to see one secret. Another one is hidden from its first picture on.
  const [last, setLast] = React.useState({ value });
  if (last.value !== value) {
    setLast({ value });
    setShown(null);
    setError('');
    if (isShown) setSaid(fill(strings.concealed, { name }));
    // To renew often gives a new value before it is done.
    if (busy === 'show') setBusy(null);
  }
  /** Goes up with each other secret, so that an answer about an old one is known. */
  const turn = React.useRef(0);
  React.useLayoutEffect(
    () => () => {
      turn.current += 1;
    },
    [value],
  );

  const begin = (what: 'renew' | 'show'): void => {
    setError('');
    setSaid('');
    setBusy(what);
  };
  // The words of a server are not for people. The app can log them where it asks.
  const show = async (): Promise<void> => {
    const own = turn.current;
    begin('show');
    try {
      const secret = typeof value === 'function' ? await value() : value;
      if (own !== turn.current) return;
      setShown(secret);
      setSaid(fill(strings.revealed, { name }));
    } catch {
      if (own !== turn.current) return;
      setError(strings.loadFailed);
    }
    setBusy(null);
  };
  const renew = async (): Promise<void> => {
    begin('renew');
    try {
      await onRotate?.();
      // The function can be the same one, and give another secret from now on.
      turn.current += 1;
      setShown(null);
      setSaid(fill(strings.renewed, { name }));
    } catch {
      setError(strings.renewFailed);
    }
    setBusy(null);
  };
  /** Nothing goes to the clipboard when it is an old one by the time that it comes. */
  const copied = async (): Promise<string> => {
    const own = turn.current;
    const secret = typeof value === 'function' ? await value() : value;
    if (own !== turn.current) throw new Error('This secret was replaced while it was on its way.');
    return secret;
  };

  return (
    <div data-slot="secret-field" data-revealed={isShown ? '' : undefined}>
      <InputGroup size={size} appearance={appearance} className={className} style={style}>
        <FieldFrame kind="text" input={input} disabled={disabled} readOnly data-look={look}>
          <BaseInput
            spellCheck={false}
            autoComplete="off"
            translate="no"
            dir="auto"
            {...props}
            ref={(element: HTMLInputElement | null) => {
              setInput(element);
              if (typeof ref === 'function') return ref(element);
              if (ref) ref.current = element;
            }}
            data-slot={'text-field-input' satisfies (typeof textFieldSpec.slots)[number]}
            readOnly
            disabled={blocked}
            aria-describedby={describedBy}
            value={shown ?? dots}
            // A `Field` with a name would give it to the input, and the form would send it.
            render={(inputProps) => <input {...inputProps} name={undefined} />}
          />
        </FieldFrame>
        <InputGroupAddon>
          <IconButton
            label={fill(isShown ? strings.concealName : strings.revealName, { name })}
            icon={<Icon name={isShown ? 'hide' : 'show'} />}
            loading={busy === 'show'}
            disabled={blocked || busy !== null}
            onClick={() => {
              if (isShown) {
                setShown(null);
                setSaid(fill(strings.concealed, { name }));
              } else void show();
            }}
          />
          {copyable ? (
            <CopyButton
              value={shown ?? (typeof value === 'string' ? value : copied)}
              label={fill(strings.copyName, { name })}
              disabled={blocked || busy === 'renew'}
              onCopy={onCopy}
            />
          ) : null}
          {onRotate ? (
            <IconButton
              label={fill(strings.renewName, { name })}
              icon={<Icon name="renew" />}
              loading={busy === 'renew'}
              disabled={blocked || busy !== null}
              onClick={() => void renew()}
            />
          ) : null}
        </InputGroupAddon>
      </InputGroup>
      <span id={hiddenId} hidden>
        {isShown ? '' : fill(strings.concealed, { name })}
      </span>
      <output data-visually-hidden="">{said}</output>
      {error ? (
        <div role="alert" data-slot="secret-field-error">
          <Icon name="danger" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
