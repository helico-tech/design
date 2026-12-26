'use client';

import { AlertDialog } from '@base-ui/react/alert-dialog';
import * as React from 'react';
import { Button, type ButtonTone } from '../button/button';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { Icon } from '../icons/icon';
import { TextField } from '../text-field/text-field';

export interface ConfirmDialogProps {
  /** The question, with the name of the thing: "Delete the project “Atlas”?" */
  title: React.ReactNode;
  /** What will happen, and whether it can be undone. */
  description?: React.ReactNode;
  /** A verb, never "OK" or "Yes". */
  confirmText: string;
  cancelText?: string;
  /** `danger` when something is lost. The focus then starts on cancel. */
  tone?: ButtonTone;
  icon?: React.ReactNode;
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The user must type this text first. For actions that destroy much and cannot be undone. */
  requireTyping?: string;
  /**
   * Closes the dialog when it returns. With a promise the button shows progress; when the promise fails, the dialog
   * stays open and shows the message of the error.
   */
  onConfirm: () => Promise<void> | void;
}

/** Asks before an action that is hard to undo. Can only be closed with its buttons or Escape. */
export function ConfirmDialog({
  title,
  description,
  confirmText,
  cancelText,
  tone = 'neutral',
  icon,
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  requireTyping,
  onConfirm,
}: ConfirmDialogProps): React.ReactElement {
  const { portal, strings } = useDesign();
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange);
  const [typed, setTyped] = React.useState('');
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const confirmRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const blocked = requireTyping !== undefined && typed !== requireTyping;

  const changeOpen = (next: boolean): void => {
    // Closing while the action runs would hide whether it worked.
    if (pending && !next) return;
    if (next) {
      setTyped('');
      setError(null);
    }
    setOpen(next);
  };

  const confirm = async (): Promise<void> => {
    if (blocked || pending) return;
    setError(null);
    try {
      const result = onConfirm();
      if (result instanceof Promise) {
        setPending(true);
        await result;
      }
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setPending(false);
    }
  };

  let initialFocus: React.RefObject<HTMLElement | null> = confirmRef;
  if (requireTyping !== undefined) initialFocus = inputRef;
  else if (tone === 'danger') initialFocus = cancelRef;

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => changeOpen(next)}>
      {trigger ? <AlertDialog.Trigger render={trigger} /> : null}
      <AlertDialog.Portal container={portal}>
        <AlertDialog.Backdrop data-slot="confirm-dialog-backdrop" />
        <AlertDialog.Viewport data-slot="confirm-dialog-viewport">
          <AlertDialog.Popup data-slot="confirm-dialog" data-tone={tone} initialFocus={initialFocus}>
            {icon ? (
              <div data-slot="confirm-dialog-icon" aria-hidden="true">
                {icon}
              </div>
            ) : null}
            <AlertDialog.Title data-slot="confirm-dialog-title">{title}</AlertDialog.Title>
            {description ? (
              <AlertDialog.Description data-slot="confirm-dialog-description">{description}</AlertDialog.Description>
            ) : null}
            {requireTyping === undefined ? null : (
              <div data-slot="confirm-dialog-body">
                <Field label={strings.typeToConfirm.replace('{text}', requireTyping)} orientation="vertical">
                  <TextField
                    ref={inputRef}
                    value={typed}
                    onValueChange={setTyped}
                    disabled={pending}
                    autoComplete="off"
                    spellCheck={false}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void confirm();
                    }}
                  />
                </Field>
              </div>
            )}
            {error ? (
              <div data-slot="confirm-dialog-error" role="alert">
                <Icon name="danger" />
                {error}
              </div>
            ) : null}
            <div data-slot="confirm-dialog-footer">
              <AlertDialog.Close render={<Button ref={cancelRef} disabled={pending} />}>
                {cancelText ?? strings.cancel}
              </AlertDialog.Close>
              <Button
                ref={confirmRef}
                variant="primary"
                tone={tone}
                loading={pending}
                disabled={blocked}
                onClick={() => void confirm()}
              >
                {confirmText}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
