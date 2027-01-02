'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import * as React from 'react';
import type { ButtonTone } from '../button/button';
import { isOpeningPress, useEarlyKeys } from '../core/early-keys';
import { KeyCaps, useShownKeys } from '../core/key-caps';
import { useFocusAfterMenu } from '../core/focus';
import { useFocusWhenMarked } from '../core/use-focus-when-marked';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';

export interface MenuProps {
  /** A `Button` or `IconButton` that opens it. */
  trigger: React.ReactElement;
  /** `MenuItem`, `MenuLinkItem`, `MenuCheckboxItem`, `MenuRadioGroup`, `MenuSub`, `MenuGroup` and `MenuSeparator`. */
  children: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  /** The edge of the trigger that the menu lines up with. */
  align?: 'center' | 'end' | 'start';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * The layer of every menu: of a button, of a right click and of an item that opens another menu. `Positioner` is the part
 * of Base UI that knows where. Not for apps.
 */
export function MenuLayer({
  Positioner = BaseMenu.Positioner,
  opener,
  list,
  children,
  ...place
}: React.ComponentProps<typeof BaseMenu.Positioner> & {
  Positioner?: React.ComponentType<React.ComponentProps<typeof BaseMenu.Positioner>>;
  /** The button that it opens from. */
  opener?: React.RefObject<Element | null>;
  /** From `useEarlyKeys`. */
  list?: React.Ref<HTMLDivElement>;
}): React.ReactElement {
  const { portal } = useDesign();
  return (
    <BaseMenu.Portal container={portal}>
      <Positioner collisionPadding={8} {...place} data-slot="menu-positioner">
        <BaseMenu.Popup ref={list} {...layerProps('list')} data-slot="menu">
          <FocusKeeper opener={opener} />
          {children}
        </BaseMenu.Popup>
      </Positioner>
    </BaseMenu.Portal>
  );
}

function FocusKeeper({ opener }: { opener: React.RefObject<Element | null> | undefined }): null {
  useFocusAfterMenu(() => opener?.current);
  return null;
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
  const button = React.useRef<HTMLButtonElement>(null);
  const early = useEarlyKeys<HTMLDivElement>();
  return (
    <BaseMenu.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next, details) => {
        // A mouse opens and closes it when the button goes down. Safari leaves `pointerdown` out of the first press after a
        // drag, and Base UI then takes the click of that press for a second one. A click of the keyboard has no `detail`.
        const { event, reason } = details;
        if (!next && reason === 'trigger-press' && event.type === 'click' && (event as MouseEvent).detail > 0) {
          details.cancel();
          return;
        }
        if (next) early.start();
        onOpenChange?.(next);
      }}
    >
      <BaseMenu.Trigger
        ref={button}
        render={trigger}
        onMouseDown={(event) => {
          if (isOpeningPress(event)) early.start(event.currentTarget);
        }}
      />
      <MenuLayer opener={button} list={early.list} side={side} align={align} sideOffset={4}>
        {children}
      </MenuLayer>
    </BaseMenu.Root>
  );
}

export interface MenuItemProps {
  'aria-current'?: React.AriaAttributes['aria-current'];
  /** A verb. Plain text, because people can type it to get there. */
  children: string;
  icon?: React.ReactNode;
  /** `danger` only when the action destroys something. */
  tone?: ButtonTone;
  /** Shown at the end: `Mod+P`, as in a `Kbd`. The app listens for the keys. */
  shortcut?: string;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent) => void;
}

function Shortcut({ keys: text }: { keys: string }): React.ReactElement {
  const { keys, joint, spoken } = useShownKeys(text);
  return (
    <>
      <kbd data-slot="menu-item-shortcut" aria-hidden="true">
        <KeyCaps keys={keys} joint={joint} slot="menu-item-key" />
      </kbd>
      <span data-visually-hidden=""> {spoken}</span>
    </>
  );
}

function Content({
  children,
  icon,
  shortcut,
}: Pick<MenuItemProps, 'children' | 'icon' | 'shortcut'>): React.ReactElement {
  return (
    <>
      {icon ? (
        <span data-slot="menu-item-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span data-slot="menu-item-label">{children}</span>
      {shortcut ? <Shortcut keys={shortcut} /> : null}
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
      aria-current={props['aria-current']}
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

export interface MenuLinkItemProps extends Omit<MenuItemProps, 'disabled' | 'tone'> {
  href?: string;
  /** For routers: `render={<Link to="/ships" />}`. */
  render?: React.ReactElement;
}

/** Goes to another place. A real link, so people can open it in a new tab. */
export function MenuLinkItem({ href, render, ...props }: MenuLinkItemProps): React.ReactElement {
  // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/anchor-is-valid -- Base UI gives it both.
  const marked = useFocusWhenMarked(render ?? <a />);
  return (
    <BaseMenu.LinkItem
      {...(marked as object)}
      data-slot="menu-item"
      data-tone="neutral"
      label={props.children}
      aria-current={props['aria-current']}
      href={href}
      closeOnClick
      onClick={props.onClick}
    >
      <Content {...props} />
    </BaseMenu.LinkItem>
  );
}

export interface MenuRadioGroupProps {
  /** Above the items. Without it the group needs `aria-label`. */
  label?: string;
  'aria-label'?: string;
  value: string;
  onValueChange: (value: string) => void;
  /** `MenuRadioItem`s. */
  children: React.ReactNode;
}

/** One of a few, such as the order of a list. For a value of a form use `Select`. */
export function MenuRadioGroup({
  label,
  'aria-label': name,
  value,
  onValueChange,
  children,
}: MenuRadioGroupProps): React.ReactElement {
  const id = React.useId();
  return (
    <BaseMenu.RadioGroup
      data-slot="menu-group"
      aria-label={label ? undefined : name}
      aria-labelledby={label ? id : undefined}
      value={value}
      onValueChange={(next) => onValueChange(next)}
    >
      {label ? (
        <div data-slot="menu-group-label" id={id} role="presentation">
          {label}
        </div>
      ) : null}
      {children}
    </BaseMenu.RadioGroup>
  );
}

export interface MenuRadioItemProps extends Omit<MenuItemProps, 'tone'> {
  value: string;
}

export function MenuRadioItem({ value, ...props }: MenuRadioItemProps): React.ReactElement {
  const marked = useFocusWhenMarked();
  return (
    <BaseMenu.RadioItem
      {...marked}
      data-slot="menu-item"
      data-tone="neutral"
      label={props.children}
      value={value}
      closeOnClick
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <BaseMenu.RadioItemIndicator data-slot="menu-item-indicator" keepMounted>
        <Icon name="check" />
      </BaseMenu.RadioItemIndicator>
      <Content {...props} />
    </BaseMenu.RadioItem>
  );
}

export interface MenuSubProps {
  /** The words of the item that opens it. */
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Open together with the menu around it. */
  defaultOpen?: boolean;
  /** The same as in a `Menu`. */
  children: React.ReactNode;
}

/** An item that opens a menu beside it. One level deep, and never the only place of something that people use often. */
export function MenuSub({ label, icon, disabled, defaultOpen, children }: MenuSubProps): React.ReactElement {
  const marked = useFocusWhenMarked();
  const early = useEarlyKeys<HTMLDivElement>();
  return (
    <BaseMenu.SubmenuRoot
      defaultOpen={defaultOpen}
      onOpenChange={(next, { event }) => {
        // Under the mouse it opens without taking the focus.
        if (next && event.type === 'keydown') early.start();
      }}
    >
      <BaseMenu.SubmenuTrigger {...marked} data-slot="menu-item" data-tone="neutral" label={label} disabled={disabled}>
        <Content icon={icon}>{label}</Content>
        <span data-slot="menu-item-arrow">
          <Icon name="disclosure" />
        </span>
      </BaseMenu.SubmenuTrigger>
      <MenuLayer list={early.list}>{children}</MenuLayer>
    </BaseMenu.SubmenuRoot>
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
