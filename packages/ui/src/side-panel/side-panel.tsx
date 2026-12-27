'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { ScrollPart } from '../core/scroll-part';
import { usePhone } from '../core/use-phone';
import { useDesign } from '../design/provider';
import { Drawer } from '../drawer/drawer';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import type { sidePanelSpec } from './side-panel.spec';

export interface SidePanelProps extends Omit<React.ComponentProps<'aside'>, 'title'> {
  open: boolean;
  /** The cross, Escape in the panel, or a finger that pulls the sheet of a phone away. */
  onClose: () => void;
  /** The name of what it shows. */
  title: React.ReactNode;
  description?: React.ReactNode;
  /** `IconButton`s in front of the cross. On a phone they stand above the content. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  /** Buttons in reading order, the main action last. */
  footer?: React.ReactNode;
  side?: (typeof sidePanelSpec.axes.side)[number];
  size?: (typeof sidePanelSpec.attributes.size)[number];
}

/**
 * The details of something beside the page, which still works: a row of a table, a thread. On a phone it is a `Drawer`. Give
 * what is open its own address with `useQueryState`. For facts about the whole page use the inspector of `AppShell`.
 */
export function SidePanel({ open, ...props }: SidePanelProps): React.ReactElement | null {
  const isPhone = usePhone();
  if (!isPhone) return open ? <PanelBeside {...props} /> : null;
  const { onClose, title, description, actions, children, footer } = props;
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={description}
      footer={footer}
    >
      {hasContent(actions) ? <div data-slot="side-panel-actions">{actions}</div> : null}
      {children}
    </Drawer>
  );
}

function PanelBeside({
  onClose,
  title,
  description,
  actions,
  children,
  footer,
  side = 'end',
  size = 'md',
  onKeyDown,
  ref,
  ...props
}: Omit<SidePanelProps, 'open'>): React.ReactElement {
  const { strings } = useDesign();
  const titleId = React.useId();
  const panel = React.useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => panel.current!, []);

  // It takes no focus when it opens: people go on in the list. When they close it from inside, they are back there.
  React.useLayoutEffect(() => {
    const opener = document.activeElement;
    const element = panel.current;
    return () => {
      // It is still in the page here.
      if (!element?.contains(document.activeElement)) return;
      queueMicrotask(() => {
        if (element.isConnected || document.activeElement !== document.body) return;
        if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
      });
    };
  }, []);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape works from everything in it.
    <aside
      aria-labelledby={titleId}
      {...props}
      ref={panel}
      data-slot="side-panel"
      data-side={side}
      data-size={size}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const { target, currentTarget } = event;
        // Popups are elsewhere in the page, and React still sends their keys here.
        if (!(target instanceof Node) || !currentTarget.contains(target)) return;
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.stopPropagation();
        onClose();
      }}
    >
      <div data-slot="side-panel-header">
        <h2 id={titleId} data-slot="side-panel-title">
          {title}
        </h2>
        {hasContent(description) ? <div data-slot="side-panel-description">{description}</div> : null}
        <div data-slot="side-panel-actions">
          {actions}
          <IconButton label={strings.close} icon={<Icon name="close" />} size="sm" onClick={onClose} />
        </div>
      </div>
      <ScrollPart slot="side-panel-body">{children}</ScrollPart>
      {hasContent(footer) ? <div data-slot="side-panel-footer">{footer}</div> : null}
    </aside>
  );
}
