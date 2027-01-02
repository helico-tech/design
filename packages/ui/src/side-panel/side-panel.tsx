'use client';

import * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { isForInputMethod } from '../core/keys';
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
  // Only a move of an open panel changes this: true if it held focus, false if focus was outside.
  const moveFocusRef = React.useRef<boolean | null>(null);
  React.useLayoutEffect(() => {
    if (!open) moveFocusRef.current = null;
  }, [open]);
  if (isPhone) return <PanelInDrawer open={open} {...props} moveFocusRef={moveFocusRef} />;
  return open ? <PanelBeside {...props} moveFocusRef={moveFocusRef} /> : null;
}

type PanelFocus = { moveFocusRef: React.RefObject<boolean | null> };

function PanelInDrawer({ open, moveFocusRef, ...props }: SidePanelProps & PanelFocus): React.ReactElement {
  const { onClose, title, description, actions, children, footer, side: _, size: __, ref, ...rest } = props;
  const content = React.useRef<HTMLElement>(null);
  const drawer = (): HTMLElement | null | undefined => content.current?.closest<HTMLElement>('[data-slot="drawer"]');
  /** The row that opened it. In a narrow `SplitView` the focus leaves that row before the drawer looks where it was. */
  const cameFrom = React.useRef<Element | null>(null);
  const wasOpen = React.useRef(false);
  React.useLayoutEffect(
    () => () => {
      if (wasOpen.current && drawer()?.contains(document.activeElement)) moveFocusRef.current = true;
    },
    [moveFocusRef],
  );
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
      initialFocus={(type) => {
        const keep = moveFocusRef.current;
        moveFocusRef.current = null;
        if (keep === false) return false;
        if (keep === true) return drawer()?.querySelector<HTMLElement>(':scope > [data-slot="icon-button"]') ?? true;
        return type === 'touch' ? (drawer() ?? true) : true;
      }}
      finalFocus={() => {
        const back = cameFrom.current;
        return back instanceof HTMLElement && back.isConnected && back !== document.body ? back : true;
      }}
    >
      {/* What the app gives to the panel, such as a `ref`, an `id` or `onFocus`, belongs to its content here. */}
      <PanelContent {...rest} ref={ref} panelRef={content}>
        {hasContent(actions) ? <div data-slot="side-panel-actions">{actions}</div> : null}
        {children}
      </PanelContent>
    </Drawer>
  );
}

function PanelContent({
  ref,
  panelRef,
  ...props
}: React.ComponentProps<'section'> & { panelRef: React.RefObject<HTMLElement | null> }): React.ReactElement {
  React.useImperativeHandle(ref, () => panelRef.current!, [panelRef]);
  return <section {...props} ref={panelRef} />;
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
  moveFocusRef,
  ...props
}: Omit<SidePanelProps, 'open'> & PanelFocus): React.ReactElement {
  const { strings } = useDesign();
  const titleId = React.useId();
  const panelRef = React.useRef<HTMLElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  /** Where people were before they came in here: the panel can stay open while they go to another row. */
  const cameFrom = React.useRef<Element | null>(null);

  // It takes no focus when it opens: people go on in the list. When they close it from inside, they are back there.
  React.useLayoutEffect(() => {
    cameFrom.current = document.activeElement;
    const element = panelRef.current;
    // The drawer queues its own return of focus when it goes away. Take over after that.
    if (moveFocusRef.current) queueMicrotask(() => heading.current?.focus());
    moveFocusRef.current = null;
    return () => {
      // It is still in the page here.
      moveFocusRef.current = element?.contains(document.activeElement) ?? false;
      if (!moveFocusRef.current) return;
      queueMicrotask(() => {
        if (element?.isConnected || document.activeElement !== document.body) return;
        const back = cameFrom.current;
        if (back instanceof HTMLElement && back.isConnected) back.focus();
      });
    };
  }, [moveFocusRef]);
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
        if (event.key !== 'Escape' || event.defaultPrevented || isForInputMethod(event)) return;
        event.stopPropagation();
        onClose();
      }}
    >
      <div data-slot="side-panel-header">
        <h2 id={titleId} data-slot="side-panel-title" ref={heading} tabIndex={-1}>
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
