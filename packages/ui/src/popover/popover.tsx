'use client';

import { Popover as BasePopover } from '@base-ui/react/popover';
import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { LayerBoundary } from '../core/boundaries';
import { hasContent } from '../core/has-content';
import { ScrollPart } from '../core/scroll-part';
import { useFirstFocus } from '../core/use-first-focus';
import { useDesign } from '../design/provider';
import { LayerArrow, layerProps } from '../layer/layer';
import type { popoverSpec } from './popover.spec';

export interface PopoverProps {
  /** A `Button` or `IconButton` that opens it. */
  trigger: React.ReactElement;
  /** Without it the popover needs `aria-label`. */
  title?: React.ReactNode;
  'aria-label'?: string;
  /** A sentence under the title. */
  description?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons in reading order, the main action last. `PopoverClose` only closes. */
  footer?: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  align?: 'center' | 'end' | 'start';
  size?: (typeof popoverSpec.axes.size)[number];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Gets the focus. Default: the first control, and after a touch the popover itself, or the keys would cover it. */
  initialFocus?: React.RefObject<HTMLElement | null>;
}

/**
 * A few controls or facts beside what they are about, such as a filter. The page behind it still works. For a list of
 * actions use `Menu`, for a task with more than a few fields `Dialog`, and for one sentence of help `InfoTip`.
 */
export function Popover({
  trigger,
  title,
  'aria-label': label,
  description,
  children,
  footer,
  side = 'bottom',
  align = 'center',
  size = 'md',
  open,
  defaultOpen,
  onOpenChange,
  initialFocus,
}: PopoverProps): React.ReactElement {
  const { portal } = useDesign();
  const firstFocus = useFirstFocus(initialFocus);
  return (
    <BasePopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
    >
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal container={portal}>
        <BasePopover.Positioner
          data-slot="popover-positioner"
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          arrowPadding={12}
        >
          <BasePopover.Popup
            {...layerProps('panel')}
            data-slot="popover"
            data-size={size}
            aria-label={hasContent(title) ? undefined : label}
            {...firstFocus}
          >
            <LayerBoundary>
              {hasContent(title) || hasContent(description) ? (
                <div data-slot="popover-header">
                  {hasContent(title) ? <BasePopover.Title data-slot="popover-title">{title}</BasePopover.Title> : null}
                  {hasContent(description) ? (
                    <BasePopover.Description data-slot="popover-description" render={<div />}>
                      {description}
                    </BasePopover.Description>
                  ) : null}
                </div>
              ) : null}
              {hasContent(children) ? <ScrollPart slot="popover-body">{children}</ScrollPart> : null}
              {hasContent(footer) ? <div data-slot="popover-footer">{footer}</div> : null}
            </LayerBoundary>
            <LayerArrow Arrow={BasePopover.Arrow} />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

/** A button that closes the popover around it. */
export function PopoverClose(props: ButtonProps): React.ReactElement {
  return <BasePopover.Close render={<Button {...props} />} />;
}
