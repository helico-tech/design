'use client';

import * as React from 'react';
import { DragHandle, useMoved } from '../core/drag-handle';
import { useFocusAfterRemoval } from '../core/focus';
import { type DropPlace, moveBeside, type MoveStep, placeAfterStep } from '../core/order';
import { type DragLines, type DragLinesOptions, dragProps } from '../core/reorder';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import type { sortableListSpec } from './sortable-list.spec';

export interface SortableListProps<Item> extends Omit<React.ComponentProps<'ul'>, 'children'> {
  items: readonly Item[];
  /** The same in every order. */
  getKey: (item: Item) => string;
  /** Said after a move, and before the button that moves it. */
  getName: (item: Item) => string;
  renderItem: (item: Item, index: number) => React.ReactNode;
  /** All items in their new order. Give them back in `items`, or nothing moves. */
  onReorder: (items: Item[]) => void;
  orientation?: (typeof sortableListSpec.axes.orientation)[number];
  /** Items that stay where they are have no handle. Others can still go around them. */
  canMove?: (item: Item) => boolean;
  /** Nobody can move anything now. */
  disabled?: boolean;
}

export interface SortableDragProps extends DragLinesOptions {
  children: (drag: DragLines) => React.ReactNode;
}

const steps: readonly MoveStep[] = ['up', 'down', 'first', 'last'];

/**
 * A short list that people put in order: drag the handle, press it for a menu that does the same, or use Alt with the arrow
 * keys on it. Give it `aria-label`, or a
 * `Field` with a label. For things in branches use `Tree`, and for the columns of a table `ColumnPicker`.
 */
export function SortableRows<Item>({
  Drag,
  items,
  getKey,
  getName,
  renderItem,
  onReorder,
  orientation = 'vertical',
  canMove,
  disabled: ownDisabled = false,
  ref,
  ...props
}: SortableListProps<Item> & { Drag: React.ComponentType<SortableDragProps> }): React.ReactElement {
  const { direction } = useDesign();
  const field = useFieldControl('group');
  const disabled = ownDisabled || (field?.disabled ?? false);
  const [root, setRoot] = useOwnElement(ref);
  const moved = useMoved();
  const keys = items.map(getKey);
  /** React moves the element, and the browser then takes the focus away from it. */
  const focusOn = React.useRef<string | null>(null);

  const move = (key: string, place: DropPlace): void => {
    const next = moveBeside(keys, key, place);
    if (next === keys) return;
    const byKey = new Map(items.map((item) => [getKey(item), item]));
    const item = byKey.get(key);
    if (item === undefined) return;
    focusOn.current = key;
    onReorder(next.flatMap((one) => byKey.get(one) ?? []));
    moved.say(getName(item), next.indexOf(key) + 1, next.length);
  };
  React.useLayoutEffect(() => {
    const key = focusOn.current;
    if (key === null) return;
    focusOn.current = null;
    if (document.activeElement !== document.body) return;
    const item = [...(root?.children ?? [])][keys.indexOf(key)];
    item?.querySelector<HTMLElement>('[data-slot="sortable-list-handle"] button')?.focus();
  });
  return (
    <Drag root={root} orientation={orientation} direction={direction} onDrop={move}>
      {({ drag, makeDraggable, addLine }) => (
        <>
          {/* Safari forgets that a list without bullets is a list. */}
          <ul
            {...props}
            aria-label={props['aria-label'] ?? (props['aria-labelledby'] === undefined ? field?.name : undefined)}
            ref={setRoot}
            role="list"
            data-slot="sortable-list"
            data-orientation={orientation}
          >
            {items.map((item, index) => {
              const key = keys[index]!;
              const isFree = canMove?.(item) ?? true;
              return (
                <SortableItem
                  key={key}
                  id={key}
                  drag={drag}
                  makeDraggable={isFree && !disabled ? makeDraggable : undefined}
                  addLine={addLine}
                  disabled={disabled}
                  name={isFree ? getName(item) : undefined}
                  orientation={orientation}
                  canMove={(step) => placeAfterStep(keys, key, step) !== undefined}
                  onMove={(step) => {
                    const place = placeAfterStep(keys, key, step);
                    if (place) move(key, place);
                  }}
                >
                  {renderItem(item, index)}
                </SortableItem>
              );
            })}
          </ul>
          {moved.region}
        </>
      )}
    </Drag>
  );
}

interface SortableItemProps {
  id: string;
  drag: DragLines['drag'];
  makeDraggable: DragLines['makeDraggable'] | undefined;
  addLine: DragLines['addLine'];
  disabled: boolean;
  /** Only of an item that can move. */
  name: string | undefined;
  orientation: 'horizontal' | 'vertical';
  canMove: (step: MoveStep) => boolean;
  onMove: (step: MoveStep) => void;
  children: React.ReactNode;
}

function SortableItem({
  id,
  drag,
  makeDraggable,
  addLine,
  disabled,
  name,
  orientation,
  canMove,
  onMove,
  children,
}: SortableItemProps): React.ReactElement {
  // Its content can have a button that takes it away.
  const ref = useFocusAfterRemoval<HTMLLIElement>(undefined);
  const handleRef = React.useRef<HTMLSpanElement>(null);
  const hasHandle = name !== undefined;
  React.useEffect(() => (ref.current ? addLine(id, ref.current) : undefined), [addLine, id, ref]);
  React.useEffect(
    () => (ref.current && hasHandle ? makeDraggable?.(id, ref.current, handleRef.current) : undefined),
    [makeDraggable, id, hasHandle, ref],
  );
  return (
    <li ref={ref} data-slot="sortable-list-item" data-disabled={disabled ? '' : undefined} {...dragProps(drag, id)}>
      {name === undefined ? null : (
        <DragHandle
          ref={handleRef}
          slot="sortable-list-handle"
          name={name}
          orientation={orientation}
          steps={steps}
          disabled={disabled}
          canMove={canMove}
          onMove={onMove}
        />
      )}
      <div data-slot="sortable-list-content">{children}</div>
    </li>
  );
}
