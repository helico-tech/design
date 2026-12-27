'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { ContextMenu } from '../context-menu/context-menu';
import type { StatusProps } from '../core/status';
import { Icon } from '../icons/icon';
import { Tooltip } from '../tooltip/tooltip';
import { SidebarContext } from './sidebar-context';

function moveFocus(event: React.KeyboardEvent<HTMLElement>): void {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step === undefined || !(event.target instanceof HTMLElement)) return;
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      '[data-slot="sidebar-item"]:not([aria-disabled="true"]), [data-slot="sidebar-section-toggle"]',
    ),
  ];
  const index = stops.indexOf(event.target);
  if (index === -1) return;
  event.preventDefault();
  stops[index + step]?.focus();
}

export interface SidebarProps extends Omit<React.ComponentProps<'nav'>, 'aria-label'> {
  /** For screen readers, for example "Main". */
  label: string;
}

/** The main navigation of an app: sections with items. Arrow keys move between items. */
export function Sidebar({ label, onKeyDown, ...props }: SidebarProps): React.ReactElement {
  const { rail } = React.useContext(SidebarContext);
  return (
    // Only moves the focus between the links inside it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <nav
      {...props}
      aria-label={label}
      data-slot="sidebar"
      data-rail={rail ? '' : undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) moveFocus(event);
      }}
    />
  );
}

export interface SidebarSectionProps {
  /** Sentence case, one or two words. */
  title?: string;
  /** Lets the user fold it. */
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function SidebarSection({
  title,
  collapsible = false,
  defaultOpen = true,
  children,
}: SidebarSectionProps): React.ReactElement {
  const { rail } = React.useContext(SidebarContext);
  const labelId = React.useId();
  const list = (
    <ul data-slot="sidebar-list" role="list" aria-labelledby={title ? labelId : undefined}>
      {children}
    </ul>
  );
  if (!title) return <div data-slot="sidebar-section">{list}</div>;
  // In a strip of icons there is no room for the title, so a folded section would be lost.
  if (!collapsible || rail) {
    return (
      <div data-slot="sidebar-section">
        <div data-slot="sidebar-section-label" id={labelId}>
          {title}
        </div>
        {list}
      </div>
    );
  }
  return (
    <Collapsible.Root data-slot="sidebar-section" defaultOpen={defaultOpen}>
      <div data-slot="sidebar-section-label">
        <span id={labelId}>{title}</span>
        <Collapsible.Trigger data-slot="sidebar-section-toggle" aria-labelledby={labelId}>
          <Icon name="disclosure" />
        </Collapsible.Trigger>
      </div>
      <Collapsible.Panel render={list} />
    </Collapsible.Root>
  );
}

export interface SidebarItemProps extends Omit<useRender.ComponentProps<'a'>, 'children'>, StatusProps {
  /** The name. Plain text, because it is also the tooltip when only the icon shows. */
  children: string;
  /** Always give one when the design may collapse the sidebar to a strip of icons. */
  icon?: React.ReactNode;
  /** The page that is open. */
  selected?: boolean;
  /** A count or a short status. */
  badge?: React.ReactNode;
  disabled?: boolean;
  /**
   * What people can do with it, as in a `Menu`. It opens with the other button, the menu key or a long press. Nothing on
   * the screen says so, so the same actions must also stand elsewhere.
   */
  menu?: React.ReactNode;
  /** For routers: `render={<Link to="/plans" />}`. Without `href` and `render` it is a button. */
  render?: useRender.ComponentProps<'a'>['render'];
}

export function SidebarItem({
  children,
  icon,
  selected = false,
  badge,
  tone = 'neutral',
  struck,
  disabled = false,
  menu,
  render,
  href,
  onClick,
  ...props
}: SidebarItemProps): React.ReactElement {
  const { rail, onChoose } = React.useContext(SidebarContext);
  const hasBadge = badge !== undefined;
  const isLink = href !== undefined || render !== undefined;
  const ownProps: Record<string, unknown> = {
    ...(isLink ? { href: disabled ? undefined : href } : { type: 'button' }),
    'aria-current': selected ? 'page' : undefined,
    'aria-disabled': disabled || undefined,
    'data-slot': 'sidebar-item',
    'data-tone': tone,
    'data-struck': struck ? '' : undefined,
    'data-selected': selected ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
    onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
      onChoose?.();
    },
    children: (
      <>
        {icon ? <span data-slot="sidebar-item-icon">{icon}</span> : null}
        <span data-slot="sidebar-item-label" data-visually-hidden={rail && icon ? '' : undefined}>
          {struck ? (
            <>
              {/* The space keeps two words for screen readers. */}
              <s>{children}</s> <span data-visually-hidden="">{struck}</span>
            </>
          ) : (
            children
          )}
        </span>
        {hasBadge && !rail ? <span data-slot="sidebar-item-badge">{badge}</span> : null}
        {/* A strip of icons has no room for it. It can be the only words for what the colour of the icon says. */}
        {hasBadge && rail ? <span data-visually-hidden="">{badge}</span> : null}
      </>
    ),
  };
  const element = useRender({
    defaultTagName: isLink ? 'a' : 'button',
    render,
    props: mergeProps<'a'>(ownProps, props),
  });
  const item = (
    <>
      {rail ? (
        <Tooltip
          content={
            <>
              {children}
              {struck ? `, ${struck}` : null}
              {hasBadge ? <>, {badge}</> : null}
            </>
          }
          side="inline-end"
          describes={false}
        >
          {element}
        </Tooltip>
      ) : (
        element
      )}
    </>
  );
  if (!menu) return <li>{item}</li>;
  return (
    <ContextMenu items={menu} render={<li />}>
      {item}
    </ContextMenu>
  );
}
