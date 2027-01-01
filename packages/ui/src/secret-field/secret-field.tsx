'use client';

import { Input as BaseInput } from '@base-ui/react/input';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { CopyButton } from '../copy-button/copy-button';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FieldFrame, type FieldFrameOptions } from '../field-frame/field-frame';
import { useDescribedBy } from '../field-frame/input-group-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { InputGroup, InputGroupAddon } from '../input-group/input-group';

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
   * before that, and nobody finds it in the code of the page.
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
 * with a form, so a `Field` around it has no `name`. To let people type a password use `PasswordField`.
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
  const field = React.useContext(FieldContext);
  const blocked = useDisabled(disabled || field?.disabled);
  const hiddenId = React.useId();
  const describedBy = useDescribedBy(ownDescribedBy, hiddenId);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [isShown, setShown] = React.useState(false);
  /** What the function gave. It goes away together with the sight of it. */
  const [known, setKnown] = React.useState('');
  const [busy, setBusy] = React.useState<'renew' | 'show' | null>(null);
  const [error, setError] = React.useState('');
  const [said, setSaid] = React.useState('');
  const name = field?.name ?? props['aria-label'] ?? strings.secret;

  const hide = (): void => {
    setShown(false);
    setKnown('');
  };
  /** One thing at a time. */
  const wait = async (what: 'renew' | 'show', work: () => Promise<void> | void, failed: string): Promise<void> => {
    setError('');
    setSaid('');
    setBusy(what);
    try {
      await work();
    } catch {
      // The words of a server are not for people. The app can log them where it asks.
      setError(failed);
    }
    setBusy(null);
  };
  const show = async (): Promise<void> => {
    if (typeof value === 'function') setKnown(await value());
    setShown(true);
    setSaid(fill(strings.revealed, { name }));
  };
  const renew = async (): Promise<void> => {
    await onRotate?.();
    hide();
    setSaid(fill(strings.renewed, { name }));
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
            data-slot="text-field-input"
            readOnly
            disabled={blocked}
            aria-describedby={describedBy}
            value={isShown ? (typeof value === 'string' ? value : known) : dots}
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
                hide();
                setSaid(fill(strings.concealed, { name }));
              } else void wait('show', show, strings.loadFailed);
            }}
          />
          {copyable ? (
            <CopyButton
              value={isShown && known ? known : value}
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
              onClick={() => void wait('renew', renew, strings.renewFailed)}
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
