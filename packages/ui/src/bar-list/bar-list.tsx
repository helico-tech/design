'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { extentOf } from '../core/chart/reduce';
import type { SeriesColor } from '../core/chart/series';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { partOf } from '../core/part';
import { useCssVariables } from '../core/use-css-variables';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface BarListItem {
  id: string;
  /** Its name. People hear it in the buttons beside it, so it is a string. */
  label: string;
  /** Negative values are written, but have no bar. */
  value: number | null;
  /** Only when the colour says something, as in a chart beside it. */
  color?: SeriesColor;
  /** Makes the name a link. */
  href?: string;
  /** With `onSelect` give it to each row, also as `false`: people then hear that the row is a switch. */
  selected?: boolean;
}

export interface BarListProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** What is ranked: "Bookings per route". */
  label: string;
  /** In the order that people see, so the largest first. */
  items: readonly BarListItem[];
  /** The value of a whole bar. Without it the largest one. */
  max?: number;
  format?: Intl.NumberFormatOptions;
  /** How many show before a button for the rest. */
  limit?: number;
  /** A press on a row. With `href` it runs before the link. */
  onSelect?: (id: string) => void;
  /** Buttons in each row, for a filter: only this one, or all but this one. */
  onInclude?: (id: string) => void;
  onExclude?: (id: string) => void;
}

/** Names with an amount, the largest first, and a bar to compare them. It goes well with long names. */
export function BarList({
  label,
  items,
  max: ownMax,
  format,
  limit,
  onSelect,
  onInclude,
  onExclude,
  ...props
}: BarListProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const listId = React.useId();
  const [isOpen, setOpen] = React.useState(false);
  const max = Math.max(0, ownMax ?? extentOf(items.map(({ value }) => value))?.[1] ?? 0);
  const isCut = limit !== undefined && items.length > limit;
  const shown = isCut && !isOpen ? items.slice(0, limit) : items;
  return (
    <div {...props} data-slot="bar-list">
      {items.length === 0 ? <EmptyState title={strings.chartEmpty} icon={null} /> : null}
      {items.length === 0 ? null : (
        <ol id={listId} role="list" aria-label={label} data-slot="bar-list-rows">
          {shown.map((item) => (
            <Row
              key={item.id}
              item={item}
              max={max}
              format={format}
              onSelect={onSelect}
              onInclude={onInclude}
              onExclude={onExclude}
            />
          ))}
        </ol>
      )}
      {isCut ? (
        <div data-slot="bar-list-more">
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={isOpen}
            aria-controls={listId}
            onClick={() => setOpen(!isOpen)}
          >
            {isOpen
              ? strings.showFewerItems
              : fill(strings.showAllItems, { count: numberFormatter(locale).format(items.length) })}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Row({
  item: { id, label, value, color, href, selected },
  max,
  format,
  onSelect,
  onInclude,
  onExclude,
}: Pick<BarListProps, 'format' | 'onExclude' | 'onInclude' | 'onSelect'> & {
  item: BarListItem;
  max: number;
}): React.ReactElement {
  const { strings } = useDesign();
  const bar = useCssVariables<HTMLSpanElement>({ '--ui-part': partOf(value ?? 0, 0, max) });
  // "Without Skarholm" takes this row away.
  const row = useFocusAfterRemoval<HTMLLIElement>(undefined);
  const isPressable = href !== undefined || onSelect !== undefined;
  const current = selected || undefined;
  let name: React.ReactNode = label;
  if (href !== undefined) {
    name = (
      <a href={href} onClick={() => onSelect?.(id)} aria-current={current} data-slot="bar-list-link">
        {label}
      </a>
    );
  } else if (onSelect) {
    name = (
      <button type="button" onClick={() => onSelect(id)} aria-pressed={selected} data-slot="bar-list-link">
        {label}
      </button>
    );
  }
  return (
    <li
      ref={row}
      aria-current={isPressable ? undefined : current}
      data-slot="bar-list-item"
      data-color={color}
      data-pressable={isPressable ? '' : undefined}
      data-selected={selected ? '' : undefined}
    >
      <span {...bar} data-slot="bar-list-bar" aria-hidden="true" hidden={(value ?? 0) < 0} />
      <span data-slot="bar-list-label">{name}</span>
      {onInclude || onExclude ? (
        <span data-slot="bar-list-actions">
          {onInclude ? (
            <IconButton
              size="sm"
              label={fill(strings.includeOnly, { name: label })}
              icon={<Icon name="include" />}
              onClick={() => onInclude(id)}
            />
          ) : null}
          {onExclude ? (
            <IconButton
              size="sm"
              label={fill(strings.leaveOut, { name: label })}
              icon={<Icon name="exclude" />}
              onClick={() => onExclude(id)}
            />
          ) : null}
        </span>
      ) : null}
      <span data-slot="bar-list-value">
        <FormattedNumber value={value} format={format} />
      </span>
    </li>
  );
}
