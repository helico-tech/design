'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { hasContent } from '../core/has-content';
import { numberFormatter, useLocale } from '../core/locale';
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

/** Tabs that do not fit scroll. Says at which ends there are more, and keeps the open one in view. */
function useScrollingList(list: HTMLElement | null, value: string | undefined): void {
  React.useLayoutEffect(() => {
    if (!list) return;
    const update = (): void => {
      const { scrollWidth, clientWidth } = list;
      // Negative in right to left.
      const start = Math.abs(list.scrollLeft);
      // WebKit rounds the size of the content up, so one pixel says nothing.
      list.toggleAttribute('data-overflow-start', start > 1);
      list.toggleAttribute('data-overflow-end', scrollWidth - clientWidth - start > 1);
    };
    update();
    list.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    for (const tab of list.children) observer.observe(tab);
    return () => {
      list.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [list]);
  React.useLayoutEffect(() => {
    const open = list?.querySelector('[data-selected]');
    if (!list || !open) return;
    // Not `scrollIntoView`: that also scrolls the page.
    const box = list.getBoundingClientRect();
    const tab = open.getBoundingClientRect();
    const hidden = Math.min(0, tab.left - box.left) + Math.max(0, tab.right - box.right);
    if (hidden !== 0) list.scrollBy({ left: hidden, behavior: 'instant' });
  }, [list, value]);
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
  const [list, setList] = React.useState<HTMLElement | null>(null);
  useScrollingList(list, value);
  return (
    <BaseTabs.Root {...props} value={value ?? null} onValueChange={(next) => setValue(next as Value)} data-slot="tabs">
      <BaseTabs.List ref={setList} data-slot="tabs-list" aria-label={label} activateOnFocus>
        {items.map((item) => (
          <BaseTabs.Tab
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            data-slot="tab"
            data-selected={item.value === value ? '' : undefined}
          >
            <Words {...item} />
          </BaseTabs.Tab>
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

function TabLink({ label, icon, count, current, render, ...props }: TabLinkItem): React.ReactElement {
  const ownProps: Record<string, unknown> = {
    'data-slot': 'tab',
    'data-selected': current ? '' : undefined,
    'aria-current': current ? 'page' : undefined,
    children: <Words label={label} icon={icon} count={count} />,
  };
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(ownProps, props) });
}

/** Tabs that are pages. They look the same, and are links: people can open one in a new window and go back. */
export function TabLinks({ items, label, ...props }: TabLinksProps): React.ReactElement {
  const [list, setList] = React.useState<HTMLElement | null>(null);
  useScrollingList(list, items.find((item) => item.current)?.label);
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
