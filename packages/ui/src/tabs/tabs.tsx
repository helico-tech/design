'use client';

import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { numberFormatter, useLocale } from '../core/locale';
import { markOverflow } from '../core/overflow-marks';
import { useControlled } from '../core/use-controlled';

export interface TabWords {
  label: string;
  icon?: React.ReactNode;
  /** How many there are behind it. */
  count?: number;
}

export interface TabItem<Value extends string = string> extends TabWords {
  value: Value;
  panel: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps<Value extends string = string> extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> {
  items: readonly TabItem<Value>[];
  /** What the tabs are about, for example "Crossing SK 112". */
  label: string;
  value?: Value;
  /** The first one that is not disabled, if you leave it out. */
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  /** Panels that are closed keep what people typed in them. */
  keepMounted?: boolean;
}

function Words({ label, icon, count }: TabWords): React.ReactElement {
  const locale = useLocale();
  return (
    <>
      {hasContent(icon) ? (
        <span data-slot="tab-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span data-slot="tab-label">{label}</span>
      {count === undefined ? null : <span data-slot="tab-count"> {numberFormatter(locale).format(count)}</span>}
    </>
  );
}

/** How much of its neighbour stays in view beside the open tab, so that people see that there is more and can press it. */
const peek = 32;

function showOpenTab(list: HTMLElement): void {
  const open = list.querySelector('[data-selected]');
  if (!open) return;
  // Not `scrollIntoView`: that also scrolls the page.
  const box = list.getBoundingClientRect();
  const tab = open.getBoundingClientRect();
  let hidden = Math.min(0, tab.left - peek - box.left) + Math.max(0, tab.right + peek - box.right);
  // It has no room for both ends: then the first words.
  if (tab.width + 2 * peek > box.width)
    hidden = getComputedStyle(list).direction === 'rtl' ? tab.right - box.right : tab.left - box.left;
  if (hidden !== 0) list.scrollBy({ left: hidden, behavior: 'instant' });
}

/**
 * Tabs that do not fit scroll. Says at which ends there are more, and keeps the open one in view. `tabs` has the names of all
 * of them, because one that comes or goes changes what fits, and not the size of the list. Tabs also grow, when their counts
 * come. The open one then stays in view too, unless people went to look at others.
 */
function useScrollingList(list: HTMLElement | null, value: string | undefined, tabs: string): void {
  /** Where we left it. Anywhere else is where people scrolled to. */
  const placeRef = React.useRef(0);
  const isMovedRef = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!list) return;
    const update = (): void => {
      if (Math.abs(list.scrollLeft - placeRef.current) > 1) isMovedRef.current = true;
      markOverflow(list);
    };
    markOverflow(list);
    list.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver((entries) => {
      if (!isMovedRef.current || entries.some(({ target }) => target === list)) {
        showOpenTab(list);
        placeRef.current = list.scrollLeft;
      }
      markOverflow(list);
    });
    observer.observe(list);
    for (const tab of list.children) observer.observe(tab);
    return () => {
      list.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [list, tabs]);
  React.useLayoutEffect(() => {
    if (!list) return;
    showOpenTab(list);
    placeRef.current = list.scrollLeft;
    isMovedRef.current = false;
  }, [list, value]);
}

interface TabProps {
  item: TabItem;
  selected: boolean;
  list: HTMLElement | null;
}

function Tab({ item, selected, list }: TabProps): React.ReactElement {
  // The app can take a tab away while the keyboard is on it.
  const tab = useFocusAfterRemoval<HTMLElement>(undefined, () => list?.querySelector<HTMLElement>('[data-selected]'));
  return (
    <BaseTabs.Tab
      ref={tab}
      value={item.value}
      disabled={item.disabled}
      data-slot="tab"
      data-selected={selected ? '' : undefined}
    >
      <Words {...item} />
    </BaseTabs.Tab>
  );
}

/**
 * Parts of one thing that people look at one at a time: the facts, the cargo and the crew of a crossing. When each part has
 * an address of its own use `TabLinks`. To show the same things in another way, such as a list or a map, use
 * `SegmentedControl`, and for the views of a whole page `views` of `AppShell`.
 */
export function Tabs<Value extends string = string>({
  items,
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  keepMounted = false,
  ...props
}: TabsProps<Value>): React.ReactElement {
  const first = items.find((item) => !item.disabled)?.value;
  const [chosen, setValue] = useControlled<Value | undefined>(valueProp, defaultValue ?? first, (next) => {
    if (next !== undefined) onValueChange?.(next);
  });
  // The open one can go away. Then the first one opens, or there would be tabs and nothing under them.
  const value = items.some((item) => item.value === chosen) || valueProp !== undefined ? chosen : first;
  // A press gives the tab the focus first, which already opens it, and then comes the click. A parent that needs time, such as
  // a router, would hear the same wish twice.
  const asked = React.useRef<unknown>(undefined);
  const forget = (): void => {
    asked.current = undefined;
  };
  const [list, setList] = React.useState<HTMLElement | null>(null);
  useScrollingList(list, value, items.map((item) => item.value).join('\n'));
  return (
    <BaseTabs.Root
      {...props}
      value={value ?? null}
      onValueChange={(next, { event }) => {
        if (event.type === 'click' && asked.current === next) return;
        asked.current = next;
        setValue(next as Value);
      }}
      data-slot="tabs"
    >
      <BaseTabs.List
        ref={setList}
        data-slot="tabs-list"
        aria-label={label}
        activateOnFocus
        onPointerDownCapture={forget}
        onKeyDownCapture={forget}
      >
        {items.map((item) => (
          <Tab key={item.value} item={item} selected={item.value === value} list={list} />
        ))}
        <BaseTabs.Indicator data-slot="tabs-indicator" />
      </BaseTabs.List>
      {items.map((item) => (
        <BaseTabs.Panel key={item.value} value={item.value} keepMounted={keepMounted} data-slot="tabs-panel">
          {item.panel}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}

export interface TabLinkItem extends TabWords {
  href?: string;
  /** For routers: `render={<Link to="/crew" />}`. */
  render?: useRender.ComponentProps<'a'>['render'];
  /** The page that is open. */
  current?: boolean;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

export interface TabLinksProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  items: readonly TabLinkItem[];
  label: string;
}

function TabLink({ label, icon, count, current, render, href, onClick }: TabLinkItem): React.ReactElement {
  // Each by its name: an item of the app can have more fields, and those do not belong in the page.
  const ownProps: Record<string, unknown> = {
    href,
    onClick,
    'data-slot': 'tab',
    'data-selected': current ? '' : undefined,
    'aria-current': current ? 'page' : undefined,
    children: <Words label={label} icon={icon} count={count} />,
  };
  return useRender({ defaultTagName: 'a', render, props: ownProps });
}

/** Tabs that are pages. They look the same, and are links: people can open one in a new window and go back. */
export function TabLinks({ items, label, ...props }: TabLinksProps): React.ReactElement {
  const [list, setList] = React.useState<HTMLElement | null>(null);
  useScrollingList(list, items.find((item) => item.current)?.label, items.map((item) => item.label).join('\n'));
  return (
    <nav {...props} aria-label={label} data-slot="tabs">
      <div ref={setList} data-slot="tabs-list">
        {items.map((item) => (
          <TabLink key={item.label} {...item} />
        ))}
      </div>
    </nav>
  );
}
