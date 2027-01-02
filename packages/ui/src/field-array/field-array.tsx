'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { tabStops } from '../core/focus';
import { useOwnElement } from '../core/use-own-element';
import { usePointerReorder } from '../core/use-pointer-reorder';
import { useDesign } from '../design/provider';
import { Fieldset } from '../fieldset/fieldset';
import { type SortableDragProps, SortableRows } from '../sortable-list/rows';
import type { fieldArraySpec } from './field-array.spec';

function PointerDrag({ children, ...options }: SortableDragProps): React.ReactNode {
  return children(usePointerReorder(options));
}

export interface FieldArrayItem {
  /** Kept with the same group when editing, moving and removing. Never an array index. */
  id: string;
}

export interface FieldArrayProps<Item extends FieldArrayItem> extends Omit<React.ComponentProps<'div'>, 'children'> {
  items: readonly Item[];
  /** A name for the group of fields, given to screen readers. */
  label: string;
  /** A unique name for one row, for example "Traveler 2". */
  getName: (item: Item, index: number) => string;
  /** Add an item with a new ID in this update to focus its first field. */
  onAdd: () => void;
  onRemove: (id: string) => void;
  /** Give `items` back in this order to apply the move. Leave out to disallow moving. */
  onMove?: (items: Item[]) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  layout?: (typeof fieldArraySpec.axes.layout)[number];
  /** Fields in a row. Their names and values go to the form as usual. */
  renderItem: (item: Item, index: number) => React.ReactNode;
}

/** A group of fields that people repeat, such as one for each traveler: they add, remove and move them. */
export function FieldArray<Item extends FieldArrayItem>({
  items,
  label,
  getName,
  onAdd,
  onRemove,
  onMove,
  min = 0,
  max = Infinity,
  disabled: ownDisabled,
  layout = 'rows',
  renderItem,
  ref,
  ...props
}: FieldArrayProps<Item>): React.ReactElement {
  const { strings } = useDesign();
  const disabled = useDisabled(ownDisabled);
  const [root, setRoot] = useOwnElement(ref);
  const beforeAdd = React.useRef<Set<string> | null>(null);
  const [, checkForAddedRow] = React.useReducer((attempt: number) => attempt + 1, 0);
  const names = new Map(items.map((item, index) => [item.id, getName(item, index)]));
  React.useLayoutEffect(() => {
    const before = beforeAdd.current;
    beforeAdd.current = null;
    if (!before || !root) return;
    const added = items.find(({ id }) => !before.has(id));
    if (!added) return;
    const rows = [...root.querySelectorAll<HTMLElement>('[data-slot="field-array-fields"]')].filter(
      (fields) => fields.closest('[data-slot="field-array"]') === root,
    );
    const row = rows[items.indexOf(added)];
    [...(row?.querySelectorAll<HTMLElement>(tabStops) ?? [])].find((stop) => stop.getClientRects().length)?.focus();
  });
  return (
    <div
      {...props}
      ref={setRoot}
      data-slot="field-array"
      data-layout={layout}
      data-disabled={disabled ? '' : undefined}
    >
      <SortableRows
        Drag={PointerDrag}
        items={items}
        aria-label={label}
        getKey={(item) => item.id}
        getName={(item) => names.get(item.id) ?? item.id}
        disabled={disabled}
        canMove={() => onMove !== undefined && items.length > 1}
        onReorder={(next) => onMove?.(next)}
        renderItem={(item, index) => (
          <div data-slot="field-array-row">
            <div data-slot="field-array-fields">
              <Fieldset legend={<span data-slot="field-array-name">{names.get(item.id)}</span>} disabled={disabled}>
                {renderItem(item, index)}
              </Fieldset>
            </div>
            <span data-slot="field-array-remove">
              <Button
                aria-label={strings.fieldArrayRemove.replace('{name}', () => names.get(item.id) ?? item.id)}
                disabled={disabled || items.length <= min}
                onClick={() => onRemove(item.id)}
              >
                {strings.fieldArrayRemoveButton}
              </Button>
            </span>
          </div>
        )}
      />
      <div data-slot="field-array-add">
        <Button
          disabled={disabled || items.length >= max}
          onClick={() => {
            beforeAdd.current = new Set(items.map(({ id }) => id));
            checkForAddedRow();
            onAdd();
          }}
        >
          {strings.fieldArrayAdd}
        </Button>
      </div>
    </div>
  );
}
