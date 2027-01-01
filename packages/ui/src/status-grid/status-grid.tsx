'use client';

import * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
import { useOwnElement } from '../core/use-own-element';
import { hasContent } from '../core/has-content';
import { numberFormatter, useLocale } from '../core/locale';
import { type Status, statusSigns } from '../core/status';
import { createStore, type Store, usePicked } from '../core/store';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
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
  /** The id of the open cell. With `onSelect` give it always, `null` for none: people then hear which one is open. */
  selected?: string | null;
  /** Makes each block a button. Without it people can still go through them and read them. */
  onSelect?: (id: string) => void;
}

/** The block under the pointer, and the one that the keys are at. Only the line below the blocks draws again for them. */
interface Reached {
  pointer: string | null;
  keys: string | null;
}

/** What needs somebody comes first. The order does not depend on which block is first today. */
const statusOrder: readonly Status[] = [
  'failed',
  'late',
  'active',
  'review',
  'todo',
  'backlog',
  'cancelled',
  'off',
  'done',
  'ok',
];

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
  selected,
  onSelect,
  ref,
  ...props
}: StatusGridProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const [reached] = React.useState(() => createStore<Reached>({ pointer: null, keys: null }));
  const [last, setLast] = React.useState<string | null>(null);
  const all = groups.flatMap(({ cells }) => cells);
  // One stop for the whole grid: where people were, or the open one, or the first.
  const known = new Map(all.map(({ id }, index) => [id, index]));
  const [root, setRoot] = useOwnElement(ref);
  const stop = [last, selected].find((id) => typeof id === 'string' && known.has(id)) ?? all[0]?.id;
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
      ref={setRoot}
      data-slot="status-grid"
      data-size={size}
      onPointerLeave={(event) => {
        props.onPointerLeave?.(event);
        // A finger always leaves, and then people begin to read.
        if (event.pointerType !== 'touch') reached.set({ pointer: null });
      }}
      onBlur={(event) => {
        props.onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) reached.set({ keys: null });
      }}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!event.defaultPrevented) onKeyDown(event);
      }}
    >
      {groups.map(({ id: groupId, title, cells }) => (
        <div key={groupId} data-slot="status-grid-group">
          {hasContent(title) ? <div data-slot="status-grid-title">{title}</div> : null}
          <ul role="list" aria-label={title || label} data-slot="status-grid-cells">
            {cells.map(({ id, label: name, status, detail }) => {
              const { tone, icon } = statusSigns[status];
              const own = {
                'aria-label': [name, word(status), detail].filter(Boolean).join(', '),
                tabIndex: id === stop ? 0 : -1,
                onFocus: (event: React.FocusEvent) => {
                  setLast(id);
                  // After a press with the mouse the line would stay at this block, also when the pointer is gone.
                  if (event.currentTarget.matches(':focus-visible')) reached.set({ keys: id, pointer: null });
                },
                onPointerEnter: () => reached.set({ pointer: id }),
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
                <CellItem
                  key={id}
                  focusNext={() => {
                    const remaining = root?.querySelectorAll<HTMLElement>('[data-slot="status-grid-cell"]');
                    return remaining?.[Math.min(known.get(id)!, remaining.length - 1)];
                  }}
                >
                  {onSelect ? (
                    <button
                      type="button"
                      aria-pressed={selected === undefined ? undefined : id === selected}
                      onClick={() => onSelect(id)}
                      {...own}
                    >
                      {sign}
                    </button>
                  ) : (
                    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A coloured block, and not a file.
                    <span role="img" {...own}>
                      {sign}
                    </span>
                  )}
                </CellItem>
              );
            })}
          </ul>
        </div>
      ))}
      {all.length === 0 ? (
        <EmptyState title={strings.chartEmpty} icon={null} />
      ) : (
        <Foot cells={all} reached={reached} />
      )}
    </div>
  );
}

function CellItem({
  children,
  focusNext,
}: {
  children: React.ReactNode;
  focusNext: () => HTMLElement | undefined;
}): React.ReactElement {
  const ref = useFocusAfterRemoval<HTMLLIElement>(undefined, focusNext);
  return <li ref={ref}>{children}</li>;
}

/** How many there are of each, or the words of one block. Both keep their room, so nothing below the grid moves. */
function Foot({ cells, reached }: { cells: readonly StatusCell[]; reached: Store<Reached> }): React.ReactElement {
  const { strings } = useDesign();
  const write = numberFormatter(useLocale());
  const id = usePicked(reached, ({ pointer, keys }) => pointer ?? keys);
  const shown = id === null ? undefined : cells.find((cell) => cell.id === id);
  const word = (status: Status): string => strings[statusSigns[status].word];
  const wordsOf = ({ label, status, detail }: StatusCell): string =>
    [label, word(status), detail].filter(Boolean).join(' · ');
  const counts = new Map<Status, number>();
  let longest = '';
  for (const cell of cells) {
    counts.set(cell.status, (counts.get(cell.status) ?? 0) + 1);
    const words = wordsOf(cell);
    if (words.length > longest.length) longest = words;
  }
  return (
    <div data-slot="status-grid-foot">
      <div data-slot="status-grid-summary" aria-hidden={shown ? true : undefined}>
        {statusOrder
          .filter((status) => counts.has(status))
          .map((status) => (
            <StatusIcon key={status} status={status}>
              {`${write.format(counts.get(status)!)} ${word(status)}`}
            </StatusIcon>
          ))}
      </div>
      {/* The block itself has the same words, for people who hear them. The first line is never seen: it is the most room. */}
      <div data-slot="status-grid-detail" aria-hidden="true">
        <StatusIcon status="ok">{longest}</StatusIcon>
        {shown ? <StatusIcon status={shown.status}>{wordsOf(shown)}</StatusIcon> : null}
      </div>
    </div>
  );
}
