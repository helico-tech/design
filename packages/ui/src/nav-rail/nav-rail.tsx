'use client';

import * as React from 'react';
import { useControlled } from '../core/use-controlled';
import { useOwnElement } from '../core/use-own-element';
import { usePhone } from '../core/use-phone';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuLinkItem } from '../menu/menu';
import type { navRailSpec } from './nav-rail.spec';

export interface NavRailItem {
  value: string;
  /** A short name, also spoken without the icon. */
  label: string;
  icon?: React.ReactNode;
  count?: number;
  /** A destination instead of a button. The app supplies the active value for navigation. */
  href?: string;
}

export interface NavRailProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  items: readonly NavRailItem[];
  /** Name of this area of navigation, not of its active item. */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A phone docks this to the viewport bottom. */
  side?: (typeof navRailSpec.axes.side)[number];
}

/** The few main places of an app as icons with a name, along a side, and along the bottom on a phone. */
export function NavRail({
  items,
  label,
  value,
  defaultValue,
  onValueChange,
  side = 'start',
  ref,
  ...props
}: NavRailProps): React.ReactElement {
  const { strings, locale, scope } = useDesign();
  const phone = usePhone();
  const [rail, bind] = useOwnElement(ref);
  React.useLayoutEffect(() => {
    if (!phone || !rail || !scope) return;
    const measure = (): void => {
      scope.style.setProperty('--ui-nav-rail-clearance', `${rail.getBoundingClientRect().height}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => {
      observer.disconnect();
      scope.style.removeProperty('--ui-nav-rail-clearance');
      scope.removeAttribute('data-rail');
    };
  }, [phone, rail, scope]);
  // For `structure.css`. A `:has()` there would ask the whole page again for everything that changes in it. After each
  // render, because another page of the app can have a shell.
  React.useLayoutEffect(() => {
    if (!phone || !scope) return;
    scope.setAttribute('data-rail', scope.querySelector('[data-slot="app-shell-main"]') ? 'shell' : 'page');
  });
  const [active, setActive] = useControlled(value, defaultValue, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  const direct = phone && items.length > 5 ? items.slice(0, 4) : items;
  const more = items.slice(direct.length);
  const currentId = React.useId();
  const currentInMore = more.find((item) => item.value === active);
  const number = new Intl.NumberFormat(locale);
  const nameOf = ({ label: name, count }: NavRailItem): string =>
    count === undefined
      ? name
      : strings.navRailCount.replace('{name}', () => name).replace('{count}', number.format(count));

  return (
    <nav {...props} ref={bind} data-slot="nav-rail" data-side={phone ? 'bottom' : side} aria-label={label}>
      <ul role="list" data-slot="nav-rail-list">
        {direct.map((item) => {
          const { value: id, label: name, count, icon, href } = item;
          const selected = id === active;
          const part = {
            'data-slot': 'nav-rail-item',
            'data-selected': selected ? '' : undefined,
            'aria-current': selected ? ('page' as const) : undefined,
            'aria-label': nameOf(item),
          };
          const content = (
            <>
              {icon ? (
                <span data-slot="nav-rail-icon" aria-hidden="true">
                  {icon}
                </span>
              ) : null}
              <span data-slot="nav-rail-label">{name}</span>
              {count === undefined ? null : (
                <span aria-hidden="true" data-slot="nav-rail-count">
                  {number.format(count)}
                </span>
              )}
            </>
          );
          return (
            <li key={id}>
              {href !== undefined ? (
                <a {...part} href={href}>
                  {content}
                </a>
              ) : (
                <button {...part} type="button" onClick={() => setActive(id)}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
        {more.length ? (
          <li>
            <Menu
              side="top"
              align="end"
              trigger={
                <button
                  type="button"
                  data-slot="nav-rail-more"
                  data-selected={currentInMore ? '' : undefined}
                  aria-describedby={currentInMore ? currentId : undefined}
                >
                  <span data-slot="nav-rail-icon" aria-hidden="true">
                    <Icon name="more" />
                  </span>
                  <span data-slot="nav-rail-label">{strings.navRailMore}</span>
                </button>
              }
            >
              {more.map((item) =>
                item.href === undefined ? (
                  <MenuItem
                    aria-current={item.value === active ? 'page' : undefined}
                    key={item.value}
                    icon={item.icon}
                    onClick={() => setActive(item.value)}
                  >
                    {nameOf(item)}
                  </MenuItem>
                ) : (
                  <MenuLinkItem
                    aria-current={item.value === active ? 'page' : undefined}
                    key={item.value}
                    icon={item.icon}
                    href={item.href}
                  >
                    {nameOf(item)}
                  </MenuLinkItem>
                ),
              )}
            </Menu>
            {currentInMore ? (
              <span id={currentId} hidden>
                {strings.navRailCurrent.replace('{name}', () => nameOf(currentInMore))}
              </span>
            ) : null}
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
