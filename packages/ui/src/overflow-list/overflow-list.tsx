'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { tabStops } from '../core/focus';
import { useRoom } from '../core/room';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { Popover } from '../popover/popover';
import type { overflowListSpec } from './overflow-list.spec';

export interface OverflowListProps<Item> extends Omit<React.ComponentProps<'ul'>, 'children'> {
  items: readonly Item[];
  /** A key that keeps its item when the order changes. */
  getKey: (item: Item) => string;
  /** Name read in the list while an item does not fit. */
  getName: (item: Item) => string;
  renderItem: (item: Item) => React.ReactNode;
  /** Contents of the popup. By default uses `renderItem`. */
  renderRest?: (items: readonly Item[]) => React.ReactNode;
  maxRows?: number;
  /** Opens the remaining items on the first fitting pass if some are hidden. */
  defaultOpen?: boolean;
  /** The end that gives way first. */
  from?: (typeof overflowListSpec.axes.from)[number];
}

/** Keeps as many items as fit, with the others in one popup. */
export function OverflowList<Item>({
  items,
  getKey,
  getName,
  renderItem,
  renderRest,
  maxRows = 1,
  defaultOpen = false,
  from = 'end',
  ref,
  ...props
}: OverflowListProps<Item>): React.ReactElement {
  const { strings, locale } = useDesign();
  const [root, setRoot] = useOwnElement(ref);
  const [hidden, setHidden] = React.useState(0);
  const [open, setOpen] = React.useState(defaultOpen);
  const popup = React.useRef<HTMLDivElement>(null);
  const fittingFocus = React.useRef<HTMLElement | null>(null);
  const count = Math.min(hidden, items.length);
  const rest = from === 'end' ? items.slice(items.length - count) : items.slice(0, count);
  const number = new Intl.NumberFormat(locale);
  const countLabel = strings.moreItems.replace('{count}', number.format(count));

  useRoom(root, {
    deferResize: true,
    reset: (list) => {
      const focused = document.activeElement;
      fittingFocus.current =
        focused instanceof HTMLElement && (list.contains(focused) || popup.current?.contains(focused)) ? focused : null;
      for (const child of list.children) child.removeAttribute('data-offstage');
      list.querySelector('[data-slot="overflow-list-more"]')?.setAttribute('data-offstage', '');
    },
    fit: (list) => {
      const parts = [...list.children] as HTMLElement[];
      const more = parts.find((part) => part.dataset.slot === 'overflow-list-more');
      const entries = parts.filter((part) => part !== more);
      const limit = Math.max(1, Math.floor(maxRows));
      const fits = (): boolean => {
        let rows = 0;
        let center = -Infinity;
        for (const part of parts) {
          if (part.hasAttribute('data-offstage')) continue;
          const { top, height } = part.getBoundingClientRect();
          const next = top + height / 2;
          if (Math.abs(next - center) <= 1) continue;
          if (++rows > limit) return false;
          center = next;
        }
        return true;
      };
      if (!more || fits()) {
        const focus = fittingFocus.current;
        if (more?.contains(focus) || popup.current?.contains(focus)) {
          const rows = renderRest ? [] : [...(popup.current?.firstElementChild?.children ?? [])];
          const index = rows.findIndex((row) => row.contains(focus));
          const row = index < 0 ? undefined : entries[(from === 'start' ? 0 : entries.length - count) + index];
          const next =
            row?.querySelector<HTMLElement>(tabStops) ??
            entries.flatMap((part) => [...part.querySelectorAll<HTMLElement>(tabStops)]).at(from === 'start' ? 0 : -1);
          (next ?? list).focus({ preventScroll: true });
        }
        if (hidden) setHidden(0);
        if (open) setOpen(false);
        return;
      }
      more.removeAttribute('data-offstage');
      const order = from === 'end' ? entries.toReversed() : entries;
      let total = 0;
      const focus = fittingFocus.current;
      if (focus && more.contains(focus) && document.activeElement !== focus) focus.focus({ preventScroll: true });
      for (const part of order) {
        part.setAttribute('data-offstage', '');
        total += 1;
        if (focus && part.contains(focus)) more.querySelector<HTMLElement>(tabStops)?.focus({ preventScroll: true });
        if (fits()) break;
      }
      if (hidden !== total) setHidden(total);
    },
  });
  const button = (
    <li role="presentation" data-slot="overflow-list-more" data-offstage="">
      <Popover
        aria-label={countLabel}
        open={open && count > 0}
        onOpenChange={setOpen}
        trigger={
          <Button aria-label={countLabel}>
            <span data-slot="overflow-list-count" aria-hidden="true">
              +{number.format(count)}
            </span>
            <span data-slot="overflow-list-probe" aria-hidden="true">
              +{number.format(items.length)}
            </span>
          </Button>
        }
      >
        <div ref={popup} data-slot="overflow-list-popup">
          {renderRest ? (
            renderRest(rest)
          ) : (
            <ul role="list">
              {rest.map((item) => (
                <li key={getKey(item)}>{renderItem(item)}</li>
              ))}
            </ul>
          )}
        </div>
      </Popover>
    </li>
  );
  return (
    <ul
      {...props}
      ref={setRoot}
      tabIndex={props.tabIndex ?? -1}
      role="list"
      data-slot="overflow-list"
      data-from={from}
      data-open={open && count > 0 ? '' : undefined}
    >
      {from === 'start' && items.length > 0 ? button : null}
      {items.map((item) => (
        <li key={getKey(item)} data-slot="overflow-list-item">
          <div data-slot="overflow-list-content">{renderItem(item)}</div>
          <span data-slot="overflow-list-name">{getName(item)}</span>
        </li>
      ))}
      {from === 'end' && items.length > 0 ? button : null}
    </ul>
  );
}
