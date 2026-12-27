'use client';

import * as React from 'react';
import { Button } from '../button/button';
import type { ControlSize } from '../core/control-size';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface CopyButtonProps {
  /** What is copied. A function for something that is only made when people ask for it. */
  value: string | (() => Promise<string> | string);
  /** Say what it is when there are several on a page: "Copy the address". */
  label?: string;
  /** With the words beside the icon. */
  showLabel?: boolean;
  size?: ControlSize;
  disabled?: boolean;
  ref?: React.Ref<HTMLElement>;
  onCopy?: () => void;
}

/** The clipboard of the browser is only there on a safe page. This also works on the others. */
async function writeText(text: string, near: HTMLElement): Promise<void> {
  if (window.isSecureContext && 'clipboard' in navigator) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.setAttribute('data-visually-hidden', '');
  // Beside the button, because a dialog takes the focus back from everywhere else.
  near.append(field);
  field.select();
  const done = document.execCommand('copy');
  field.remove();
  if (!done) throw new Error('The browser did not copy the text.');
}

/** Copies a text that people need elsewhere: a key, an address, code. Says that it did, to the eye and to the ear. */
export function CopyButton({
  value,
  label,
  showLabel = false,
  size = 'sm',
  disabled,
  ref,
  onCopy,
}: CopyButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const root = React.useRef<HTMLSpanElement>(null);
  const [result, setResult] = React.useState<{ is: 'done' | 'failed'; count: number } | null>(null);
  React.useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setResult(null), 2000);
    return () => window.clearTimeout(timer);
  }, [result]);

  const copy = async (): Promise<void> => {
    let is: 'done' | 'failed' = 'done';
    try {
      const button = root.current;
      await writeText(typeof value === 'function' ? await value() : value, button ?? document.body);
      button?.querySelector('button')?.focus({ preventScroll: true });
      onCopy?.();
    } catch {
      is = 'failed';
    }
    setResult((last) => ({ is, count: (last?.count ?? 0) + 1 }));
  };

  const name = label ?? strings.copy;
  const said = result ? (result.is === 'done' ? strings.copied : strings.copyFailed) : '';
  const icon = <Icon name={result ? (result.is === 'done' ? 'check' : 'danger') : 'copy'} />;
  const shared = { ref, size, disabled, onClick: () => void copy() };
  return (
    <span ref={root} data-slot="copy-button" data-complete={result?.is === 'done' ? '' : undefined}>
      {showLabel ? (
        <Button {...shared} icon={icon} aria-label={name}>
          {said || name}
        </Button>
      ) : (
        <IconButton {...shared} label={name} icon={icon} />
      )}
      {/* The name of the button stays the same for the ear: a screen reader does not say a new one. */}
      <output data-visually-hidden="">{said}</output>
    </span>
  );
}
