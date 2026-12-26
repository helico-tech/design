'use client';

import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import * as React from 'react';
import { useDesign } from '../design/provider';

export interface TooltipProps {
  /** Short plain text. For anything with a control in it, use a popover. */
  content: React.ReactNode;
  /** One focusable element. It receives the event handlers and the ref. */
  children: React.ReactElement;
  /** Keys that do the same, for example `⌘S`. */
  shortcut?: string;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  /**
   * Tooltips are for the eye only. By default a text tooltip is also given to screen readers as the description of the
   * control. Turn it off when the control already has the same words as its name.
   */
  describes?: boolean;
  disabled?: boolean;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** `⌘⇧P` is three keys and `Ctrl+K` two, with a plus between them that is no key. */
function Keys({ shortcut }: { shortcut: string }): React.ReactElement {
  const parts = shortcut.match(/[⌘⌥⇧⌃]|[^⌘⌥⇧⌃+]+|\+/gu) ?? [];
  return (
    <kbd data-slot="tooltip-shortcut">
      {parts.map((part, index) =>
        part === '+' && index > 0 && index < parts.length - 1 ? (
          part
        ) : (
          // oxlint-disable-next-line react/no-array-index-key -- Keys never change their order.
          <kbd key={index} data-slot="tooltip-key">
            {part}
          </kbd>
        ),
      )}
    </kbd>
  );
}

/** Explains a control on hover and keyboard focus. Never the only place for something that people must know. */
export function Tooltip({
  content,
  children,
  shortcut,
  side = 'bottom',
  describes = true,
  disabled = false,
  defaultOpen,
  open,
  onOpenChange,
}: TooltipProps): React.ReactElement {
  const { design, portal } = useDesign();
  const description = describes && !disabled && typeof content === 'string' ? content : undefined;
  return (
    <BaseTooltip.Root
      disabled={disabled}
      defaultOpen={defaultOpen}
      open={open}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
    >
      <BaseTooltip.Trigger render={children} {...(description ? { 'aria-description': description } : {})} />
      <BaseTooltip.Portal container={portal}>
        <BaseTooltip.Positioner
          data-slot="tooltip-positioner"
          side={side}
          sideOffset={design.options.tooltip.offset}
          collisionPadding={8}
        >
          <BaseTooltip.Popup data-slot="tooltip">
            {content}
            {shortcut ? <Keys shortcut={shortcut} /> : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
