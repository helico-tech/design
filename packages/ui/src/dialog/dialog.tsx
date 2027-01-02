'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { LayerBoundary } from '../core/boundaries';
import { FocusKeeper, useFocusAfterDialog } from '../core/focus';
import { ScrollPart } from '../core/scroll-part';
import { useFirstFocus } from '../core/use-first-focus';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import type { dialogSpec } from './dialog.spec';

export type DialogSize = (typeof dialogSpec.axes.size)[number];

export interface DialogProps {
  /** Names the task, for example "Add domain". */
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons, in reading order: cancel first, the main action last. Use `DialogClose` for the ones that only close. */
  footer?: React.ReactNode;
  /** A button that opens it. Focus returns there. */
  trigger?: React.ReactElement;
  size?: DialogSize;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs once the opening or closing transition is complete. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** `false` keeps it open on a press outside, for a form that would lose input. Escape still closes it. */
  dismissible?: boolean;
  /** Gets the focus. Default: the first control. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /** Gets the focus when it closes, for example what the dialog has made. Default: what had the focus before. */
  finalFocus?: React.RefObject<HTMLElement | null>;
}

/**
 * A short task on top of the page. Keep it mounted and use `open`; do not render it conditionally, or it cannot
 * animate out and return the focus. For a yes or no question use `ConfirmDialog`.
 */
export function Dialog({
  title,
  description,
  children,
  footer,
  trigger,
  size = 'md',
  open,
  defaultOpen,
  onOpenChange,
  onOpenChangeComplete,
  dismissible = true,
  initialFocus,
  finalFocus,
}: DialogProps): React.ReactElement {
  const { design, portal, strings } = useDesign();
  const { presentation, closeButton } = design.options.dialog;
  const firstFocus = useFirstFocus(initialFocus);
  const focusAfter = useFocusAfterDialog(firstFocus.ref);
  return (
    <BaseDialog.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
      onOpenChangeComplete={onOpenChangeComplete}
      disablePointerDismissal={!dismissible}
    >
      {trigger ? <BaseDialog.Trigger render={trigger} /> : null}
      <BaseDialog.Portal container={portal}>
        <BaseDialog.Backdrop {...layerProps('backdrop')} data-slot="dialog-backdrop" />
        <BaseDialog.Viewport data-slot="dialog-viewport" data-presentation={presentation}>
          <BaseDialog.Popup
            {...layerProps('modal')}
            data-slot="dialog"
            data-size={size}
            data-presentation={presentation}
            {...firstFocus}
            finalFocus={finalFocus ?? focusAfter.finalFocus}
          >
            <FocusKeeper backRef={focusAfter.backRef} />
            <LayerBoundary>
              <div data-slot="dialog-header">
                <BaseDialog.Title data-slot="dialog-title">{title}</BaseDialog.Title>
                {description ? (
                  <BaseDialog.Description data-slot="dialog-description" render={<div />}>
                    {description}
                  </BaseDialog.Description>
                ) : null}
              </div>
              {children ? <ScrollPart slot="dialog-body">{children}</ScrollPart> : null}
              {footer ? <div data-slot="dialog-footer">{footer}</div> : null}
              {closeButton ? (
                // Last in the DOM, so that the first field gets the focus and not this button.
                <BaseDialog.Close
                  render={<IconButton label={strings.close} icon={<Icon name="close" />} size="sm" tooltip={false} />}
                />
              ) : null}
            </LayerBoundary>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

/** A button that closes the dialog around it. */
export function DialogClose(props: ButtonProps): React.ReactElement {
  return <BaseDialog.Close render={<Button {...props} />} />;
}
