'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import type * as React from 'react';
import type { ButtonTone } from '../button/button';
import { useFocusWhenMarked } from '../core/use-focus-when-marked';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';

export interface MenuProps {
  /** A `Button` or `IconButton` that opens it. */
  trigger: React.ReactElement;
  /** `MenuItem`, `MenuCheckboxItem`, `MenuGroup` and `MenuSeparator`. */
  children: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  /** The edge of the trigger that the menu lines up with. */
  align?: 'center' | 'end' | 'start';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** A list of actions behind a button. To choose a value for a form, use `Select`. */
export function Menu({
  trigger,
  children,
  side = 'bottom',
  align = 'start',
  open,
  defaultOpen,
  onOpenChange,
}: MenuProps): React.ReactElement {
  const { portal } = useDesign();
  return (
    <BaseMenu.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange && ((next) => onOpenChange(next))}>
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal container={portal}>
        <BaseMenu.Positioner data-slot="menu-positioner" side={side} align={align} sideOffset={4} collisionPadding={8}>
          <BaseMenu.Popup data-slot="menu">{children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export interface MenuItemProps {
  /** A verb. Plain text, because people can type it to get there. */
  children: string;
  icon?: React.ReactNode;
  /** `danger` only when the action destroys something. */
  tone?: ButtonTone;
  /** Shown at the end, for example `⌘P`. The app listens for the keys. */
  shortcut?: string;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent) => void;
}

function Content({ children, icon, shortcut }: MenuItemProps): React.ReactElement {
  return (
    <>
      {icon ? (
        <span data-slot="menu-item-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span data-slot="menu-item-label">{children}</span>
      {shortcut ? <kbd data-slot="menu-item-shortcut">{shortcut}</kbd> : null}
    </>
  );
}

export function MenuItem(props: MenuItemProps): React.ReactElement {
  const { children, tone = 'neutral', disabled, onClick } = props;
  const marked = useFocusWhenMarked();
  return (
    <BaseMenu.Item
      {...marked}
      data-slot="menu-item"
      data-tone={tone}
      label={children}
      disabled={disabled}
      onClick={onClick}
    >
      <Content {...props} />
    </BaseMenu.Item>
  );
}

export interface MenuCheckboxItemProps extends MenuItemProps {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** Something that is on or off. The menu closes after the choice, as it does for an action. */
export function MenuCheckboxItem({ checked, onCheckedChange, ...props }: MenuCheckboxItemProps): React.ReactElement {
  const { children, tone = 'neutral', disabled, onClick } = props;
  const marked = useFocusWhenMarked();
  return (
    <BaseMenu.CheckboxItem
      {...marked}
      data-slot="menu-item"
      data-tone={tone}
      label={children}
      checked={checked}
      onCheckedChange={(next) => onCheckedChange?.(next)}
      closeOnClick
      disabled={disabled}
      onClick={onClick}
    >
      <BaseMenu.CheckboxItemIndicator data-slot="menu-item-indicator" keepMounted>
        <Icon name="check" />
      </BaseMenu.CheckboxItemIndicator>
      <Content {...props} />
    </BaseMenu.CheckboxItem>
  );
}

export interface MenuGroupProps {
  label: string;
  children: React.ReactNode;
}

/** Items about one thing, under its name. */
export function MenuGroup({ label, children }: MenuGroupProps): React.ReactElement {
  return (
    <BaseMenu.Group data-slot="menu-group">
      <BaseMenu.GroupLabel data-slot="menu-group-label">{label}</BaseMenu.GroupLabel>
      {children}
    </BaseMenu.Group>
  );
}

export function MenuSeparator(): React.ReactElement {
  return <BaseMenu.Separator data-slot="menu-separator" />;
}
