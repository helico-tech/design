'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { DragHandle, useMoved } from '../core/drag-handle';
import { type DropPlace, moveBeside, type MoveStep, placeAfterStep } from '../core/order';
import { dragProps, type DragLines, useDragLines } from '../core/use-drag-lines';
import { type ColumnState, type DataTableColumn, nameColumnOf, orderColumns } from '../data-table/columns';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Popover } from '../popover/popover';

export interface ColumnPickerProps<Row> {
  /** The same as those of the table. */
  columns: readonly DataTableColumn<Row>[];
  /** The `columnState` of the table. */
  value: ColumnState;
  onValueChange: (value: ColumnState) => void;
  /** In place of the button with an icon. */
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const steps: readonly MoveStep[] = ['up', 'down', 'first', 'last'];

/** Which columns a `DataTable` shows, and in which order. The menu of a column does the same for that one. */
export function ColumnPicker<Row>({
  columns,
  value,
  onValueChange,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
}: ColumnPickerProps<Row>): React.ReactElement {
  const { strings } = useDesign();
  return (
    <Popover
      title={strings.columns}
      size="sm"
      align="end"
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      trigger={trigger ?? <IconButton label={strings.columns} icon={<Icon name="columns" />} />}
      footer={
        <Button size="sm" onClick={() => onValueChange({})}>
          {strings.resetAll}
        </Button>
      }
    >
      <PickerList columns={columns} value={value} onValueChange={onValueChange} />
    </Popover>
  );
}

function PickerList<Row>({
  columns,
  value,
  onValueChange,
}: Pick<ColumnPickerProps<Row>, 'columns' | 'onValueChange' | 'value'>): React.ReactElement {
  const { direction } = useDesign();
  const [root, setRoot] = React.useState<HTMLUListElement | null>(null);
  const moved = useMoved();
  const ordered = orderColumns(columns, value.order);
  const keys = ordered.map(({ id }) => id);
  const name = nameColumnOf(columns);
  const hidden = value.hidden ?? [];
  const focusOn = React.useRef<string | null>(null);
  const move = (key: string, place: DropPlace): void => {
    const next = moveBeside(keys, key, place);
    if (next === keys) return;
    focusOn.current = key;
    onValueChange({ ...value, order: next });
    moved.say(columns.find(({ id }) => id === key)?.header ?? key, next.indexOf(key) + 1, next.length);
  };
  // The browser takes the focus away from an element that moves.
  React.useLayoutEffect(() => {
    const key = focusOn.current;
    focusOn.current = null;
    if (key === null || root?.contains(document.activeElement)) return;
    root?.children[keys.indexOf(key)]?.querySelector<HTMLElement>('[data-slot="column-picker-handle"] button')?.focus();
  });
  const { drag, addLine, makeDraggable } = useDragLines({ root, direction, onDrop: move });
  return (
    <>
      {/* Safari forgets that a list without bullets is a list. */}
      <ul ref={setRoot} role="list" data-slot="column-picker">
        {ordered.map((column) => (
          <PickerItem
            key={column.id}
            id={column.id}
            drag={drag}
            addLine={addLine}
            makeDraggable={makeDraggable}
            name={column.header}
            canMove={(step) => placeAfterStep(keys, column.id, step) !== undefined}
            onMove={(step) => {
              const place = placeAfterStep(keys, column.id, step);
              if (place) move(column.id, place);
            }}
          >
            <Checkbox
              size="sm"
              label={column.header}
              // Without its name nobody knows what a row is.
              disabled={column === name}
              checked={column === name || !hidden.includes(column.id)}
              onCheckedChange={(isShown) =>
                onValueChange({
                  ...value,
                  hidden: isShown ? hidden.filter((id) => id !== column.id) : [...hidden, column.id],
                })
              }
            />
          </PickerItem>
        ))}
      </ul>
      {moved.region}
    </>
  );
}

function PickerItem({
  id,
  drag,
  addLine,
  makeDraggable,
  name,
  canMove,
  onMove,
  children,
}: {
  id: string;
  name: string;
  canMove: (step: MoveStep) => boolean;
  onMove: (step: MoveStep) => void;
  children: React.ReactNode;
} & Pick<DragLines, 'addLine' | 'drag' | 'makeDraggable'>): React.ReactElement {
  const item = React.useRef<HTMLLIElement>(null);
  const handleRef = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    if (!item.current) return;
    const ends = [addLine(id, item.current), makeDraggable(id, item.current, handleRef.current)];
    return () => {
      for (const end of ends) end();
    };
  }, [id, addLine, makeDraggable]);
  return (
    <li ref={item} data-slot="column-picker-item" {...dragProps(drag, id)}>
      {children}
      <DragHandle
        ref={handleRef}
        slot="column-picker-handle"
        name={name}
        steps={steps}
        canMove={canMove}
        onMove={onMove}
      />
    </li>
  );
}
