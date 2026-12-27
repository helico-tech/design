'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { numberFormatter, useLocale } from '../core/locale';
import { type Status, statusSigns } from '../core/status';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { StatusIcon } from '../status-icon/status-icon';
import type { statusGridSpec } from './status-grid.spec';

export interface StatusCell {
  id: string;
  /** What or when: "Engine 4", "12 December". */
  label: string;
  status: Status;
  /** One more fact: "14 min of trouble". */
  detail?: string;
}

export interface StatusGroup {
  id: string;
  /** Leave it out when there is only one group. */
  title?: string;
  cells: readonly StatusCell[];
}

export interface StatusGridProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** What the blocks are: "Engines of the fleet". */
  label: string;
  groups: readonly StatusGroup[];
  size?: (typeof statusGridSpec.axes.size)[number];
  /** The id of the open cell. */
  selected?: string | null;
  /** Makes each block a button. Without it people can still go through them and read them. */
  onSelect?: (id: string) => void;
}

/** Below each other. The browser knows how many blocks there are in a row. */
function below(cells: readonly HTMLElement[], index: number, step: 1 | -1): number {
  const own = cells[index]!.getBoundingClientRect();
  const middle = own.left + own.width / 2;
  let best = index;
  let distance = Number.POSITIVE_INFINITY;
  for (const [other, cell] of cells.entries()) {
    const box = cell.getBoundingClientRect();
    const down = (box.top - own.top) * step;
    if (down < own.height / 2) continue;
    const away = down * 1000 + Math.abs(box.left + box.width / 2 - middle);
    if (away < distance) [best, distance] = [other, away];
  }
  return best;
}

/**
 * Many states at once: 400 engines, or 90 days of a service. Each is a small block, and what is wrong has a sign and not
 * only a colour. For a few things use `StatusIcon`, for states with facts beside them a `Table`.
 */
export function StatusGrid({
  label,
  groups,
  size = 'md',
  selected = null,
  onSelect,
  ...props
}: StatusGridProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const locale = useLocale();
  const [reached, setReached] = React.useState<string | null>(null);
  const all = groups.flatMap(({ cells }) => cells);
  const counts = new Map<Status, number>();
  for (const { status } of all) counts.set(status, (counts.get(status) ?? 0) + 1);
  // One stop for the whole grid: where people were, or the open one, or the first.
  const known = (id: string | null): boolean => id !== null && all.some((cell) => cell.id === id);
  const stop = known(reached) ? reached : known(selected) ? selected : all[0]?.id;
  const shown = all.find(({ id }) => id === reached);
  const word = (status: Status): string => strings[statusSigns[status].word];

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-slot="status-grid-cell"]')];
    const index = cells.findIndex((cell) => cell === event.target);
    if (index === -1) return;
    const [next, previous] = direction === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    let to: number;
    if (event.key === next) to = index + 1;
    else if (event.key === previous) to = index - 1;
    else if (event.key === 'ArrowDown') to = below(cells, index, 1);
    else if (event.key === 'ArrowUp') to = below(cells, index, -1);
    else if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = cells.length - 1;
    else return;
    event.preventDefault();
    cells[to]?.focus();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The keys are of the blocks in it.
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
      role="group"
      aria-label={label}
      {...props}
      data-slot="status-grid"
      data-size={size}
      onPointerLeave={(event) => {
        props.onPointerLeave?.(event);
        if (!event.currentTarget.contains(document.activeElement)) setReached(null);
      }}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!event.defaultPrevented) onKeyDown(event);
      }}
    >
      {groups.map(({ id: groupId, title, cells }) => (
        <div key={groupId} data-slot="status-grid-group">
          {hasContent(title) ? <div data-slot="status-grid-title">{title}</div> : null}
          <ul role="list" aria-label={title ?? label} data-slot="status-grid-cells">
            {cells.map(({ id, label: name, status, detail }) => {
              const { tone, icon } = statusSigns[status];
              const own = {
                'aria-label': [name, word(status), detail].filter(Boolean).join(', '),
                tabIndex: id === stop ? 0 : -1,
                onFocus: () => setReached(id),
                onPointerEnter: () => setReached(id),
                'data-slot': 'status-grid-cell',
                'data-tone': tone,
                'data-status': status,
                'data-selected': id === selected ? '' : undefined,
              } as const;
              // Good is most of them, and a sign on all would hide the ones that need somebody.
              const sign =
                status === 'ok' ? null : (
                  <span data-slot="status-grid-sign" aria-hidden="true">
                    <Icon name={icon} />
                  </span>
                );
              return (
                <li key={id}>
                  {onSelect ? (
                    <button type="button" aria-pressed={id === selected} onClick={() => onSelect(id)} {...own}>
                      {sign}
                    </button>
                  ) : (
                    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A coloured block, and not a file.
                    <span role="img" {...own}>
                      {sign}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {/* How many there are of each, or the words of one block. Both keep their room, so nothing moves. */}
      <div data-slot="status-grid-foot">
        <div data-slot="status-grid-summary" aria-hidden={shown ? true : undefined}>
          {[...counts].map(([status, count]) => (
            <StatusIcon key={status} status={status}>
              {`${numberFormatter(locale).format(count)} ${word(status)}`}
            </StatusIcon>
          ))}
        </div>
        {shown ? (
          // The block itself has the same words, for people who hear them.
          <div data-slot="status-grid-detail" aria-hidden="true">
            <StatusIcon status={shown.status}>
              {[shown.label, word(shown.status), shown.detail].filter(Boolean).join(' · ')}
            </StatusIcon>
          </div>
        ) : null}
      </div>
    </div>
  );
}
