'use client';

import * as React from 'react';
import { Button } from '../button/button';
import type { ControlSize } from '../core/control-size';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface CopyButtonProps extends Omit<
  React.ComponentProps<'button'>,
  'aria-label' | 'children' | 'onClick' | 'onCopy' | 'ref' | 'type' | 'value'
> {
  /** What is copied. A function for something that is only made when people ask for it. */
  value: string | (() => Promise<string> | string);
  /** Say what it is when there are several on a page: "Copy the address". */
  label?: string;
  /** With the words beside the icon. */
  showLabel?: boolean;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  disabled?: boolean;
  ref?: React.Ref<HTMLElement>;
  /** After the text was copied. */
  onCopy?: () => void;
}

/**
 * The clipboard of the browser is only there on a safe page. This also works on the others. Safari only copies while it
 * still knows about the press, so a text that must come first is given as a promise, and not waited for.
 */
async function write(value: Promise<string> | string, near: HTMLElement): Promise<void> {
  if (window.isSecureContext && 'clipboard' in navigator) {
    if (typeof value === 'string') await navigator.clipboard.writeText(value);
    else {
      const blob = value.then((text) => new Blob([text], { type: 'text/plain' }));
      // The browser can refuse before it has looked at the text. Then nobody else hears that this went wrong too.
      blob.catch(() => undefined);
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    }
    return;
  }
  const text = await value;
  const focused = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.setAttribute('data-visually-hidden', '');
  // Beside the button, because a dialog takes the focus back from everywhere else.
  near.append(field);
  field.select();
  const done = document.execCommand('copy');
  field.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  if (!done) throw new Error('The browser did not copy the text.');
}

/** Copies a text that people need elsewhere: a key, an address, code. Says that it did, to the eye and to the ear. */
export function CopyButton({ value, label, showLabel = false, onCopy, ...props }: CopyButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const root = React.useRef<HTMLSpanElement>(null);
  const [result, setResult] = React.useState<{ is: 'done' | 'failed'; count: number } | null>(null);
  React.useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2000);
    return () => window.clearTimeout(timer);
  }, [result]);

  const copy = async (button: HTMLElement): Promise<void> => {
    // Safari does not give it to a button that people click.
    button.focus({ preventScroll: true });
    let is: 'done' | 'failed' = 'done';
    try {
      await write(typeof value === 'function' ? value() : value, root.current ?? document.body);
    } catch {
      is = 'failed';
    }
    setResult((last) => ({ is, count: (last?.count ?? 0) + 1 }));
    // Not above: an error of the app is not one of the clipboard.
    if (is === 'done') onCopy?.();
  };

  const name = label ?? strings.copy;
  const said = result ? (result.is === 'done' ? strings.copied : strings.copyFailed) : '';
  const icon = <Icon name={result ? (result.is === 'done' ? 'check' : 'danger') : 'copy'} />;
  const shared = {
    ...props,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => void copy(event.currentTarget),
  };
  const shown = said || name;
  return (
    <span ref={root} data-slot="copy-button" data-complete={result?.is === 'done' ? '' : undefined}>
      {showLabel ? (
        <Button {...shared} icon={icon} aria-label={name}>
          <span data-slot="copy-button-words">
            <span>{shown}</span>
            {/* The others keep their place, so that the button is as wide before, during and after. */}
            {[name, strings.copied, strings.copyFailed].map((words) =>
              words === shown ? null : (
                <span key={words} aria-hidden="true">
                  {words}
                </span>
              ),
            )}
          </span>
        </Button>
      ) : (
        <IconButton {...shared} label={name} icon={icon} />
      )}
      {/* The name of the button stays the same for the ear: a screen reader does not say a new one. */}
      <output data-visually-hidden="">{said}</output>
    </span>
  );
}
