'use client';

import * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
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
  if (isPhone) return <PanelInDrawer open={open} {...props} />;
  return open ? <PanelBeside {...props} /> : null;
}

function PanelInDrawer({ open, ...props }: SidePanelProps): React.ReactElement {
  const { onClose, title, description, actions, children, footer, side: _, size: __, ...rest } = props;
  /** The row that opened it. In a narrow `SplitView` the focus leaves that row before the drawer looks where it was. */
  const cameFrom = React.useRef<Element | null>(null);
  const wasOpen = React.useRef(false);
  React.useLayoutEffect(() => {
    if (open && !wasOpen.current) cameFrom.current = document.activeElement;
    wasOpen.current = open;
  }, [open]);
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={description}
      footer={footer}
      finalFocus={() => {
        const back = cameFrom.current;
        return back instanceof HTMLElement && back.isConnected && back !== document.body ? back : true;
      }}
    >
      {/* What the app gives to the panel, such as a `ref`, an `id` or `onFocus`, belongs to its content here. */}
      <section {...rest}>
        {hasContent(actions) ? <div data-slot="side-panel-actions">{actions}</div> : null}
        {children}
      </section>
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
  onFocus,
  ref,
  ...props
}: Omit<SidePanelProps, 'open'>): React.ReactElement {
  const { strings } = useDesign();
  const titleId = React.useId();
  const panelRef = React.useRef<HTMLElement>(null);
  /** Where people were before they came in here: the panel can stay open while they go to another row. */
  const cameFrom = React.useRef<Element | null>(null);

  // It takes no focus when it opens: people go on in the list. When they close it from inside, they are back there.
  React.useLayoutEffect(() => {
    cameFrom.current = document.activeElement;
    const element = panelRef.current;
    return () => {
      // It is still in the page here.
      if (!element?.contains(document.activeElement)) return;
      queueMicrotask(() => {
        if (element.isConnected || document.activeElement !== document.body) return;
        const back = cameFrom.current;
        if (back instanceof HTMLElement && back.isConnected) back.focus();
      });
    };
  }, []);
  // When that is gone too. After the effect above, which goes first.
  const lastRef = useFocusAfterRemoval(ref);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape works from everything in it.
    <aside
      aria-labelledby={titleId}
      {...props}
      ref={(element) => {
        panelRef.current = element;
        lastRef.current = element;
      }}
      data-slot="side-panel"
      data-side={side}
      data-size={size}
      onFocus={(event) => {
        onFocus?.(event);
        const { relatedTarget, currentTarget } = event;
        if (relatedTarget && !currentTarget.contains(relatedTarget)) cameFrom.current = relatedTarget;
      }}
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
